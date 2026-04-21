import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

type HelpGuideDialogProps = {
  onClose: () => void;
  open: boolean;
};

const guideSteps = [
  {
    title: "Download the sample user sheet",
    body:
      "Use the Download Sample Sheet button in the User Source section. Open that Excel file and replace the sample rows with your real team members.",
  },
  {
    title: "Upload your user list",
    body:
      "Upload the filled-in Excel or CSV file. The app reads the first sheet, picks the most likely user column, and stores that user set for both manual reports and scheduled runs.",
  },
  {
    title: "Review or edit users if needed",
    body:
      "After upload, the extracted users appear in the User Source field. You can still edit the list manually if you want to add or remove people quickly.",
  },
  {
    title: "Fetch a report manually",
    body:
      "Choose a From date and To date in the report filters, then click Fetch Report. The table and summary cards will show Jira worklogs only for the active user list.",
  },
  {
    title: "Export the result",
    body:
      "When report data is visible, click Export CSV to download the current result for sharing or offline analysis.",
  },
  {
    title: "Set up weekly automation",
    body:
      "In Weekly Schedule, choose the first run date and time plus the rolling window in days, then save the schedule. The backend will run it automatically every 7 days.",
  },
  {
    title: "Let the dashboard update itself",
    body:
      "Keep the dashboard open if you want to watch results update live. The page checks for new scheduled runs in the background and refreshes the report when a new run completes.",
  },
  {
    title: "Use Run Now for quick testing",
    body:
      "If you want to verify the schedule immediately, click Run Now. It refreshes the report with the same active users and date-window rules without waiting for the next weekly run.",
  },
];

export default function HelpGuideDialog({ onClose, open }: HelpGuideDialogProps) {
  return (
    <Dialog fullWidth maxWidth="md" onClose={onClose} open={open}>
      <DialogTitle>User Guide</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Typography color="text.secondary">
            Follow these steps to start using the application right away.
          </Typography>

          {guideSteps.map((step, index) => (
            <Paper key={step.title} sx={{ p: 2.5, borderRadius: 3 }} variant="outlined">
              <Stack direction="row" spacing={2} sx={{ alignItems: "flex-start" }}>
                <Box
                  sx={{
                    minWidth: 36,
                    height: 36,
                    borderRadius: "50%",
                    display: "grid",
                    placeItems: "center",
                    bgcolor: "#0f766e",
                    color: "#fff",
                    fontWeight: 700,
                  }}
                >
                  {index + 1}
                </Box>
                <Box>
                  <Typography sx={{ fontWeight: 700, mb: 0.5 }}>{step.title}</Typography>
                  <Typography color="text.secondary">{step.body}</Typography>
                </Box>
              </Stack>
            </Paper>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} variant="contained">
          Close Guide
        </Button>
      </DialogActions>
    </Dialog>
  );
}
