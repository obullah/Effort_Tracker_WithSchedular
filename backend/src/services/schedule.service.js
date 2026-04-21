const fs = require("fs");
const path = require("path");

const { fetchJiraWorklogs } = require("./jira.service");

const STORE_PATH = path.join(__dirname, "../../data/schedule-store.json");
const WEEK_IN_MS = 7 * 24 * 60 * 60 * 1000;
const SCHEDULER_HEARTBEAT_MS = 30 * 1000;

let schedulerTimeout = null;
let schedulerInterval = null;
let schedulerRunning = false;

const ensureStoreDirectory = () => {
  fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
};

const defaultState = () => ({
  schedule: null,
  latestRun: null,
});

const readState = () => {
  try {
    ensureStoreDirectory();

    if (!fs.existsSync(STORE_PATH)) {
      return defaultState();
    }

    const file = fs.readFileSync(STORE_PATH, "utf8");

    if (!file.trim()) {
      return defaultState();
    }

    return JSON.parse(file);
  } catch (error) {
    console.error("SCHEDULE READ ERROR:", error.message);
    return defaultState();
  }
};

const writeState = (state) => {
  ensureStoreDirectory();
  fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2));
};

const getState = () => {
  return readState();
};

const saveState = (partialState) => {
  const state = {
    ...defaultState(),
    ...partialState,
  };

  writeState(state);
  return state;
};

const validateScheduleInput = ({ runAt, windowDays }) => {
  if (!runAt) {
    const error = new Error("runAt is required");
    error.status = 400;
    throw error;
  }

  const scheduledDate = new Date(runAt);

  if (Number.isNaN(scheduledDate.getTime())) {
    const error = new Error("runAt must be a valid date-time");
    error.status = 400;
    throw error;
  }

  if (!windowDays || Number(windowDays) < 1 || Number(windowDays) > 90) {
    const error = new Error("windowDays must be between 1 and 90");
    error.status = 400;
    throw error;
  }

  return scheduledDate;
};

const formatLocalDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDateTimeLocal = (value) => {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day} ${hours}:${minutes}`;
};

const buildRangeForRun = (runAtIso, windowDays) => {
  const runDate = new Date(runAtIso);
  const to = new Date(runDate);
  const from = new Date(runDate);

  from.setDate(from.getDate() - (windowDays - 1));

  return {
    from: formatLocalDate(from),
    to: formatLocalDate(to),
  };
};

const normalizeUsers = (users) => {
  if (!users) {
    return "";
  }

  return String(users)
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .join(", ");
};

const toClientSchedule = (schedule) => {
  if (!schedule) {
    return null;
  }

  return {
    ...schedule,
    runAtLabel: formatDateTimeLocal(schedule.runAt),
    nextRunAtLabel: formatDateTimeLocal(schedule.nextRunAt),
    lastRunAtLabel: formatDateTimeLocal(schedule.lastRunAt),
  };
};

const clearScheduler = () => {
  if (schedulerTimeout) {
    clearTimeout(schedulerTimeout);
    schedulerTimeout = null;
  }

  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
  }
};

const clearScheduledTimeout = () => {
  if (schedulerTimeout) {
    clearTimeout(schedulerTimeout);
    schedulerTimeout = null;
  }
};

const getScheduleSnapshot = () => {
  const state = getState();

  return {
    schedule: toClientSchedule(state.schedule),
    latestRun: state.latestRun,
  };
};

const executeScheduledRun = async (
  scheduledAt,
  reason = "scheduled",
  options = { advanceSchedule: true }
) => {
  const state = getState();
  const schedule = state.schedule;

  if (!schedule || !schedule.active) {
    return getScheduleSnapshot();
  }

  const range = buildRangeForRun(scheduledAt, schedule.windowDays);

  try {
    const report = await fetchJiraWorklogs(schedule.users, range.from, range.to);
    const nextRunAt = options.advanceSchedule
      ? new Date(new Date(scheduledAt).getTime() + WEEK_IN_MS).toISOString()
      : schedule.nextRunAt;

    const updatedState = saveState({
      schedule: {
        ...schedule,
        lastRunAt: scheduledAt,
        nextRunAt,
      },
      latestRun: {
        status: "success",
        reason,
        generatedAt: new Date().toISOString(),
        scheduledFor: scheduledAt,
        range,
        summary: report.summary,
        rows: report.rows,
      },
    });

    armScheduler(updatedState.schedule);

    return {
      schedule: toClientSchedule(updatedState.schedule),
      latestRun: updatedState.latestRun,
    };
  } catch (error) {
    const nextRunAt = options.advanceSchedule
      ? new Date(new Date(scheduledAt).getTime() + WEEK_IN_MS).toISOString()
      : schedule.nextRunAt;

    const updatedState = saveState({
      schedule: {
        ...schedule,
        lastRunAt: scheduledAt,
        nextRunAt,
      },
      latestRun: {
        status: "error",
        reason,
        generatedAt: new Date().toISOString(),
        scheduledFor: scheduledAt,
        range,
        error: error.message,
        details: error.details,
      },
    });

    armScheduler(updatedState.schedule);
    throw error;
  }
};

const armScheduler = (schedule) => {
  clearScheduledTimeout();

  if (!schedule || !schedule.active || !schedule.nextRunAt) {
    return;
  }

  if (!schedulerInterval) {
    schedulerInterval = setInterval(async () => {
      if (schedulerRunning) {
        return;
      }

      const latestState = getState();
      const latestSchedule = latestState.schedule;

      if (!latestSchedule || !latestSchedule.active || !latestSchedule.nextRunAt) {
        clearScheduler();
        return;
      }

      if (new Date(latestSchedule.nextRunAt).getTime() > Date.now()) {
        return;
      }

      schedulerRunning = true;

      try {
        await executeScheduledRun(latestSchedule.nextRunAt, "scheduled");
      } catch (error) {
        console.error("SCHEDULE RUN ERROR:", error.message);
      } finally {
        schedulerRunning = false;
      }
    }, SCHEDULER_HEARTBEAT_MS);
  }

  const delay = Math.max(new Date(schedule.nextRunAt).getTime() - Date.now(), 0);

  schedulerTimeout = setTimeout(async () => {
    if (schedulerRunning) {
      return;
    }

    schedulerRunning = true;

    try {
      await executeScheduledRun(schedule.nextRunAt, "scheduled");
    } catch (error) {
      console.error("SCHEDULE RUN ERROR:", error.message);
    } finally {
      schedulerRunning = false;
    }
  }, delay);
};

const hydrateScheduler = async () => {
  const state = getState();
  const schedule = state.schedule;

  if (!schedule || !schedule.active) {
    clearScheduler();
    return;
  }

  if (new Date(schedule.nextRunAt).getTime() <= Date.now()) {
    try {
      await executeScheduledRun(schedule.nextRunAt, "catch-up");
      return;
    } catch (error) {
      console.error("SCHEDULE HYDRATE ERROR:", error.message);
      return;
    }
  }

  armScheduler(schedule);
};

const upsertSchedule = async ({ users, runAt, windowDays }) => {
  const scheduledDate = validateScheduleInput({ runAt, windowDays });
  const normalizedUsers = normalizeUsers(users);
  const schedule = {
    id: "default",
    active: true,
    cadence: "weekly",
    users: normalizedUsers,
    runAt: scheduledDate.toISOString(),
    nextRunAt: scheduledDate.toISOString(),
    lastRunAt: null,
    windowDays: Number(windowDays),
  };

  saveState({
    schedule,
    latestRun: getState().latestRun,
  });

  await hydrateScheduler();

  return getScheduleSnapshot();
};

const deleteSchedule = () => {
  clearScheduler();
  saveState({
    schedule: null,
    latestRun: null,
  });

  return getScheduleSnapshot();
};

const runScheduleNow = async () => {
  const state = getState();

  if (!state.schedule) {
    const error = new Error("No schedule configured");
    error.status = 404;
    throw error;
  }

  return executeScheduledRun(new Date().toISOString(), "manual", {
    advanceSchedule: false,
  });
};

module.exports = {
  deleteSchedule,
  getScheduleSnapshot,
  hydrateScheduler,
  runScheduleNow,
  upsertSchedule,
};
