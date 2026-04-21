// pages/Dashboard.tsx
import { Alert, Box, Button, Paper, Stack, Typography } from "@mui/material";
import axios from "axios";
import { useEffect, useRef, useState } from "react";
import Filters from "../components/Filters";
import ExportButton from "../components/ExportButton";
import HelpGuideDialog from "../components/HelpGuideDialog";
import ReportTable from "../components/ReportTable";
import ResourceInsights from "../components/ResourceInsights";
import SchedulePanel from "../components/SchedulePanel";
import UserListPanel from "../components/UserListPanel";
import {
  deleteSchedule,
  fetchSchedule,
  fetchReport,
  runScheduleNow,
  saveSchedule,
  uploadUsersFromSheet,
  type ReportFilters,
  type ReportRow,
  type ReportSummary,
  type ResourceSummary,
  type SchedulePayload,
  type ScheduleResponse,
} from "../services/api";

const emptySummary: ReportSummary = {
  totalEntries: 0,
  totalHours: 0,
  users: 0,
  issues: 0,
};

const buildResourceSummary = (rows: ReportRow[]): ResourceSummary[] => {
  const grouped = new Map<
    string,
    { totalHours: number; totalEntries: number; issues: Set<string> }
  >();

  for (const row of rows) {
    const existing = grouped.get(row.user) || {
      totalHours: 0,
      totalEntries: 0,
      issues: new Set<string>(),
    };

    existing.totalHours += row.time;
    existing.totalEntries += 1;
    existing.issues.add(row.issueKey);
    grouped.set(row.user, existing);
  }

  return [...grouped.entries()]
    .map(([user, value]) => ({
      user,
      totalHours: Number(value.totalHours.toFixed(2)),
      totalEntries: value.totalEntries,
      totalIssues: value.issues.size,
    }))
    .sort((left, right) => right.totalHours - left.totalHours);
};

export default function Dashboard() {
  const [data, setData] = useState<ReportRow[]>([]);
  const [summary, setSummary] = useState<ReportSummary>(emptySummary);
  const [isLoading, setIsLoading] = useState(false);
  const [isScheduleBusy, setIsScheduleBusy] = useState(false);
  const [isUserUploadBusy, setIsUserUploadBusy] = useState(false);
  const [error, setError] = useState("");
  const [scheduleError, setScheduleError] = useState("");
  const [userUploadError, setUserUploadError] = useState("");
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [sharedUsers, setSharedUsers] = useState("");
  const [userSourceLabel, setUserSourceLabel] = useState("Manual entry");
  const [scheduleState, setScheduleState] = useState<ScheduleResponse>({
    schedule: null,
    latestRun: null,
  });
  const lastAppliedScheduledRunRef = useRef<string>("");
  const hasHydratedUsersRef = useRef(false);

  const applyScheduledRun = (response: ScheduleResponse) => {
    setScheduleState(response);

    const latestRun = response.latestRun;

    if (!latestRun) {
      return;
    }

    const runKey = `${latestRun.generatedAt}:${latestRun.scheduledFor}:${latestRun.status}`;

    if (lastAppliedScheduledRunRef.current === runKey) {
      return;
    }

    lastAppliedScheduledRunRef.current = runKey;

    if (latestRun.status === "success" && latestRun.rows) {
      setData(latestRun.rows);
      setSummary(latestRun.summary || emptySummary);
    }
  };

  useEffect(() => {
    const loadSchedule = async () => {
      try {
        const response = await fetchSchedule();
        applyScheduledRun(response);
        if (!hasHydratedUsersRef.current && response.schedule?.users) {
          setSharedUsers(response.schedule.users);
          setUserSourceLabel("Saved weekly schedule");
          hasHydratedUsersRef.current = true;
        }
      } catch (err) {
        const message = axios.isAxiosError(err)
          ? err.response?.data?.error || err.message
          : "Failed to load the weekly schedule";

        setScheduleError(message);
      }
    };

    loadSchedule();
  }, []);

  useEffect(() => {
    if (!scheduleState.schedule) {
      return;
    }

    let cancelled = false;

    const syncSchedule = async () => {
      try {
        const response = await fetchSchedule();

        if (!cancelled) {
          setScheduleError("");
          applyScheduledRun(response);
        }
      } catch (err) {
        if (cancelled) {
          return;
        }

        const message = axios.isAxiosError(err)
          ? err.response?.data?.error || err.message
          : "Failed to refresh the weekly schedule";

        setScheduleError(message);
      }
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        syncSchedule();
      }
    }, 10000);

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        syncSchedule();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [scheduleState.schedule]);

  const handleSearch = async (filters: ReportFilters) => {
    setIsLoading(true);
    setError("");

    try {
      const res = await fetchReport({ ...filters, users: sharedUsers });
      setData(res.rows);
      setSummary(res.summary);
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.error || err.message
        : "Something went wrong while loading the report";

      setData([]);
      setSummary(emptySummary);
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveSchedule = async (payload: Omit<SchedulePayload, "users">) => {
    setIsScheduleBusy(true);
    setScheduleError("");

    try {
      const response = await saveSchedule({
        ...payload,
        users: sharedUsers,
      });
      applyScheduledRun(response);
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.error || err.message
        : "Failed to save the schedule";

      setScheduleError(message);
    } finally {
      setIsScheduleBusy(false);
    }
  };

  const handleRunScheduleNow = async () => {
    setIsScheduleBusy(true);
    setScheduleError("");

    try {
      const response = await runScheduleNow();
      applyScheduledRun(response);
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.error || err.message
        : "Failed to run the schedule";

      setScheduleError(message);
    } finally {
      setIsScheduleBusy(false);
    }
  };

  const handleDeleteSchedule = async () => {
    setIsScheduleBusy(true);
    setScheduleError("");

    try {
      const response = await deleteSchedule();
      lastAppliedScheduledRunRef.current = "";
      setScheduleState(response);
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.error || err.message
        : "Failed to delete the schedule";

      setScheduleError(message);
    } finally {
      setIsScheduleBusy(false);
    }
  };

  const handleUploadUsers = async (file: File) => {
    setIsUserUploadBusy(true);
    setUserUploadError("");

    try {
      const contentBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result;
          if (typeof result === "string") {
            resolve(result.split(",")[1] || "");
            return;
          }
          reject(new Error("Failed to read the selected file"));
        };
        reader.onerror = () => reject(new Error("Failed to read the selected file"));
        reader.readAsDataURL(file);
      });

      const response = await uploadUsersFromSheet({
        fileName: file.name,
        contentBase64,
      });

      setSharedUsers(response.users.join(", "));
      setUserSourceLabel(`${response.sourceFileName} (${response.count} users)`);
      hasHydratedUsersRef.current = true;
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.error || err.message
        : err instanceof Error
          ? err.message
          : "Failed to upload the user sheet";

      setUserUploadError(message);
    } finally {
      setIsUserUploadBusy(false);
    }
  };

  const handleUsersChange = (users: string) => {
    setSharedUsers(users);
    setUserSourceLabel("Manual entry");
    setUserUploadError("");
    hasHydratedUsersRef.current = true;
  };

  const usersSummary = sharedUsers
    ? `${sharedUsers.split(",").map((value) => value.trim()).filter(Boolean).length} selected`
    : "All users";
  const resourceSummary = buildResourceSummary(data);

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top left, rgba(15, 118, 110, 0.16), transparent 28%), linear-gradient(180deg, #f7faf7 0%, #eef6f3 100%)",
        px: { xs: 2, md: 4 },
        py: { xs: 3, md: 6 },
      }}
    >
      <Box sx={{ maxWidth: 1200, mx: "auto" }}>
        <Stack spacing={3}>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
            sx={{
              alignItems: { xs: "flex-start", md: "center" },
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Typography variant="overline" color="text.secondary">
                Effort Tracker
              </Typography>
              <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                Jira Time Report
              </Typography>
              <Typography color="text.secondary">
                Filter worklogs by date and optional user list, then export the result as CSV.
              </Typography>
            </Box>
            <Button onClick={() => setIsHelpOpen(true)} variant="outlined">
              Help
            </Button>
          </Stack>

          <UserListPanel
            isBusy={isUserUploadBusy}
            onUpload={handleUploadUsers}
            onUsersChange={handleUsersChange}
            uploadError={userUploadError}
            users={sharedUsers}
            userSourceLabel={userSourceLabel}
          />

          <SchedulePanel
            isBusy={isScheduleBusy}
            onDelete={handleDeleteSchedule}
            onRunNow={handleRunScheduleNow}
            onSave={handleSaveSchedule}
            scheduleState={scheduleState}
            usersSummary={usersSummary}
          />

          {scheduleError ? <Alert severity="error">{scheduleError}</Alert> : null}

          <Paper sx={{ p: 3, borderRadius: 3 }}>
            <Stack spacing={2}>
              <Filters isLoading={isLoading} onSearch={handleSearch} />
              <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
                  <Typography variant="overline" color="text.secondary">
                    Entries
                  </Typography>
                  <Typography variant="h5">{summary.totalEntries}</Typography>
                </Paper>
                <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
                  <Typography variant="overline" color="text.secondary">
                    Hours
                  </Typography>
                  <Typography variant="h5">{summary.totalHours}</Typography>
                </Paper>
                <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
                  <Typography variant="overline" color="text.secondary">
                    Users
                  </Typography>
                  <Typography variant="h5">{summary.users}</Typography>
                </Paper>
                <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
                  <Typography variant="overline" color="text.secondary">
                    Issues
                  </Typography>
                  <Typography variant="h5">{summary.issues}</Typography>
                </Paper>
              </Stack>
              <Box>
                <ExportButton
                  data={data}
                  disabled={isLoading}
                  resourceSummary={resourceSummary}
                />
              </Box>
            </Stack>
          </Paper>

          {error ? <Alert severity="error">{error}</Alert> : null}

          <ResourceInsights data={resourceSummary} totalHours={summary.totalHours} />

          <ReportTable data={data} />
        </Stack>
      </Box>

      <HelpGuideDialog onClose={() => setIsHelpOpen(false)} open={isHelpOpen} />
    </Box>
  );
}
