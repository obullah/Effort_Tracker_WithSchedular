import { Alert, Box, Button, Paper, Stack, TextField, Typography } from "@mui/material";
import { useRef } from "react";

type UserListPanelProps = {
  isBusy: boolean;
  onUsersChange: (users: string) => void;
  onUpload: (file: File) => Promise<void>;
  uploadError: string;
  users: string;
  userSourceLabel: string;
};

export default function UserListPanel({
  isBusy,
  onUsersChange,
  onUpload,
  uploadError,
  users,
  userSourceLabel,
}: UserListPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const userCount = users
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean).length;

  return (
    <Paper sx={{ p: 3, borderRadius: 3 }}>
      <Stack spacing={2}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            User Source
          </Typography>
          <Typography color="text.secondary">
            Enter users manually or upload an Excel or CSV sheet. The same user set is used for
            manual reports and scheduled runs.
          </Typography>
        </Box>

        <Stack direction={{ xs: "column", lg: "row" }} spacing={2}>
          <TextField
            fullWidth
            label="Users"
            placeholder="Comma separated users or upload a file"
            value={users}
            onChange={(event) => onUsersChange(event.target.value)}
          />
          <input
            ref={fileInputRef}
            hidden
            accept=".xlsx,.xlsm,.csv,.tsv"
            type="file"
            onChange={async (event) => {
              const file = event.target.files?.[0];

              if (!file) {
                return;
              }

              await onUpload(file);
              event.target.value = "";
            }}
          />
          <Button
            variant="outlined"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
          >
            {isBusy ? "Uploading..." : "Upload User Sheet"}
          </Button>
          <Button
            component="a"
            href="/user-upload-sample.xlsx"
            variant="text"
          >
            Download Sample Sheet
          </Button>
        </Stack>

        <Typography variant="body2" color="text.secondary">
          The sample sheet includes example rows. Keep the user names or emails in the first sheet,
          then upload the same file after replacing the sample data with your real users.
        </Typography>

        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
          <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
            <Typography variant="overline" color="text.secondary">
              Active users
            </Typography>
            <Typography variant="body1">{userCount || "All users"}</Typography>
          </Paper>
          <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
            <Typography variant="overline" color="text.secondary">
              Source
            </Typography>
            <Typography variant="body1">{userSourceLabel}</Typography>
          </Paper>
        </Stack>

        {uploadError ? <Alert severity="error">{uploadError}</Alert> : null}
      </Stack>
    </Paper>
  );
}
