import {
  Box,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import type { ResourceSummary } from "../services/api";

type ResourceInsightsProps = {
  data: ResourceSummary[];
  totalHours: number;
};

export default function ResourceInsights({ data, totalHours }: ResourceInsightsProps) {
  if (!data.length) {
    return null;
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h5" sx={{ fontWeight: 700 }}>
        Resource Summary
      </Typography>

      <Stack direction={{ xs: "column", lg: "row" }} spacing={2}>
        <Paper sx={{ p: 3, borderRadius: 3, flex: 1.2 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
            Hours By Resource
          </Typography>
          <Stack spacing={1.5}>
            {data.map((resource) => {
              const width = totalHours > 0 ? `${(resource.totalHours / totalHours) * 100}%` : "0%";

              return (
                <Box key={resource.user}>
                  <Stack
                    direction="row"
                    sx={{ justifyContent: "space-between", mb: 0.5, gap: 2 }}
                  >
                    <Typography sx={{ fontWeight: 600 }}>{resource.user}</Typography>
                    <Typography color="text.secondary">{resource.totalHours} hrs</Typography>
                  </Stack>
                  <Box
                    sx={{
                      height: 12,
                      borderRadius: 999,
                      bgcolor: "rgba(15, 118, 110, 0.12)",
                      overflow: "hidden",
                    }}
                  >
                    <Box
                      sx={{
                        width,
                        height: "100%",
                        borderRadius: 999,
                        background:
                          "linear-gradient(90deg, #0f766e 0%, #14b8a6 100%)",
                      }}
                    />
                  </Box>
                </Box>
              );
            })}
          </Stack>
        </Paper>

        <TableContainer component={Paper} sx={{ borderRadius: 3, flex: 1 }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Resource</TableCell>
                <TableCell align="right">Hours</TableCell>
                <TableCell align="right">Entries</TableCell>
                <TableCell align="right">Issues</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.map((resource) => (
                <TableRow key={resource.user}>
                  <TableCell>{resource.user}</TableCell>
                  <TableCell align="right">{resource.totalHours}</TableCell>
                  <TableCell align="right">{resource.totalEntries}</TableCell>
                  <TableCell align="right">{resource.totalIssues}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Stack>
    </Stack>
  );
}
