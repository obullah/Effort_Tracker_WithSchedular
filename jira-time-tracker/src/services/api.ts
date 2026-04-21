// services/api.ts
import axios from "axios";

export type ReportRow = {
  id: string;
  user: string;
  issue: string;
  issueKey: string;
  started: string;
  time: number;
  timeSpentSeconds: number;
  comment: string;
};

export type ReportSummary = {
  totalEntries: number;
  totalHours: number;
  users: number;
  issues: number;
};

export type ResourceSummary = {
  user: string;
  totalHours: number;
  totalEntries: number;
  totalIssues: number;
};

export type ReportResponse = {
  rows: ReportRow[];
  summary: ReportSummary;
};

export type ReportFilters = {
  users: string;
  from: string;
  to: string;
};

export type UserUploadResponse = {
  users: string[];
  count: number;
  sourceFileName: string;
};

export type ScheduleConfig = {
  id: string;
  active: boolean;
  cadence: "weekly";
  users: string;
  runAt: string;
  nextRunAt: string;
  lastRunAt: string | null;
  windowDays: number;
  runAtLabel: string;
  nextRunAtLabel: string;
  lastRunAtLabel: string;
};

export type ScheduledRun = {
  status: "success" | "error";
  reason: "scheduled" | "manual" | "catch-up";
  generatedAt: string;
  scheduledFor: string;
  range: {
    from: string;
    to: string;
  };
  summary?: ReportSummary;
  rows?: ReportRow[];
  error?: string;
  details?: unknown;
};

export type ScheduleResponse = {
  schedule: ScheduleConfig | null;
  latestRun: ScheduledRun | null;
};

export type SchedulePayload = {
  users: string;
  runAt: string;
  windowDays: number;
};

export const fetchReport = async (filters: ReportFilters) => {
  const response = await axios.post<ReportResponse>("/api/report", filters);
  return response.data;
};

export const fetchSchedule = async () => {
  const response = await axios.get<ScheduleResponse>("/api/schedule");
  return response.data;
};

export const saveSchedule = async (payload: SchedulePayload) => {
  const response = await axios.post<ScheduleResponse>("/api/schedule", payload);
  return response.data;
};

export const runScheduleNow = async () => {
  const response = await axios.post<ScheduleResponse>("/api/schedule/run-now");
  return response.data;
};

export const deleteSchedule = async () => {
  const response = await axios.delete<ScheduleResponse>("/api/schedule");
  return response.data;
};

export const uploadUsersFromSheet = async (payload: {
  fileName: string;
  contentBase64: string;
}) => {
  const response = await axios.post<UserUploadResponse>("/api/users/upload", payload);
  return response.data;
};
