import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useRef, useState } from "react";
import type { SchedulePayload, ScheduleResponse } from "../services/api";

type SchedulePanelProps = {
  isBusy: boolean;
  onDelete: () => Promise<void>;
  onRunNow: () => Promise<void>;
  onSave: (payload: Omit<SchedulePayload, "users">) => Promise<void>;
  scheduleState: ScheduleResponse;
  usersSummary: string;
};

const toDateTimeLocalInput = (value?: string | null) => {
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

  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const buildDefaultRunAt = () => {
  const date = new Date();
  date.setHours(date.getHours() + 1, 0, 0, 0);

  return toDateTimeLocalInput(date.toISOString());
};

const buildScheduleFormKey = (schedule: ScheduleResponse["schedule"]) => {
  if (!schedule) {
    return "no-schedule";
  }

  return [schedule.users, schedule.runAt, schedule.windowDays].join("|");
};

export default function SchedulePanel({
  isBusy,
  onDelete,
  onRunNow,
  onSave,
  scheduleState,
  usersSummary,
}: SchedulePanelProps) {
  const [runAt, setRunAt] = useState(buildDefaultRunAt);
  const [windowDays, setWindowDays] = useState("7");
  const hydratedScheduleKeyRef = useRef("");

  useEffect(() => {
    if (!scheduleState.schedule) {
      hydratedScheduleKeyRef.current = "no-schedule";
      return;
    }

    const nextScheduleKey = buildScheduleFormKey(scheduleState.schedule);

    if (hydratedScheduleKeyRef.current === nextScheduleKey) {
      return;
    }

    hydratedScheduleKeyRef.current = nextScheduleKey;
    setRunAt(toDateTimeLocalInput(scheduleState.schedule.runAt));
    setWindowDays(String(scheduleState.schedule.windowDays));
  }, [scheduleState.schedule]);

  const latestRun = scheduleState.latestRun;

  return (
    <Paper sx={{ p: 3, borderRadius: 3 }}>
      <Stack spacing={2}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Weekly Schedule
          </Typography>
          <Typography color="text.secondary">
            Choose the first run date and time once. After that, the report refreshes every 7
            days automatically using a rolling window.
          </Typography>
        </Box>

        <Stack
          direction={{ xs: "column", lg: "row" }}
          spacing={2}
          sx={{ alignItems: { xs: "stretch", lg: "end" } }}
        >
          <TextField
            label="First run"
            type="datetime-local"
            value={runAt}
            onChange={(event) => setRunAt(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ flex: 1.6 }}
          />
          <TextField
            label="Rolling window (days)"
            type="number"
            value={windowDays}
            onChange={(event) => setWindowDays(event.target.value)}
            slotProps={{ htmlInput: { min: 1, max: 90 } }}
            sx={{ flex: 1 }}
          />
          <Button
            variant="contained"
            disabled={isBusy || !runAt || !windowDays}
            onClick={() =>
              onSave({
                runAt: new Date(runAt).toISOString(),
                windowDays: Number(windowDays),
              })
            }
          >
            {isBusy ? "Saving..." : "Save Schedule"}
          </Button>
        </Stack>

        {scheduleState.schedule ? (
          <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
            <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
              <Typography variant="overline" color="text.secondary">
                Next run
              </Typography>
              <Typography variant="body1">{scheduleState.schedule.nextRunAtLabel}</Typography>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
              <Typography variant="overline" color="text.secondary">
                Last run
              </Typography>
              <Typography variant="body1">
                {scheduleState.schedule.lastRunAtLabel || "Not run yet"}
              </Typography>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
              <Typography variant="overline" color="text.secondary">
                Window
              </Typography>
              <Typography variant="body1">{scheduleState.schedule.windowDays} days</Typography>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
              <Typography variant="overline" color="text.secondary">
                Users
              </Typography>
              <Typography variant="body1">{usersSummary}</Typography>
            </Paper>
          </Stack>
        ) : null}

        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
          <Button
            variant="outlined"
            disabled={isBusy || !scheduleState.schedule}
            onClick={onRunNow}
          >
            Run Now
          </Button>
          <Button
            color="error"
            variant="outlined"
            disabled={isBusy || !scheduleState.schedule}
            onClick={onDelete}
          >
            Delete Schedule
          </Button>
        </Stack>

        {latestRun ? (
          latestRun.status === "success" ? (
            <Alert severity="success">
              Latest scheduled run covered {latestRun.range.from} to {latestRun.range.to} with{" "}
              {latestRun.summary?.totalEntries ?? 0} entries and{" "}
              {latestRun.summary?.totalHours ?? 0} hours.
            </Alert>
          ) : (
            <Alert severity="error">
              Latest scheduled run failed for {latestRun.range.from} to {latestRun.range.to}:{" "}
              {latestRun.error}
            </Alert>
          )
        ) : null}
      </Stack>
    </Paper>
  );
}
