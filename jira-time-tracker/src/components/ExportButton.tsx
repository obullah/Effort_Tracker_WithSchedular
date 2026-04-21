import type { ReportRow, ResourceSummary } from "../services/api";

type ExportButtonProps = {
  data: ReportRow[];
  disabled?: boolean;
  resourceSummary?: ResourceSummary[];
};

export default function ExportButton({
  data,
  disabled,
  resourceSummary = [],
}: ExportButtonProps) {
  const downloadCSV = () => {
    if (!data.length) {
      return;
    }

    const summaryRows = resourceSummary.length
      ? [
          ["Resource Summary"],
          ["User", "Total Hours", "Entries", "Issues"],
          ...resourceSummary.map((row) => [
            row.user,
            row.totalHours,
            row.totalEntries,
            row.totalIssues,
          ]),
          [""],
          ["Detailed Entries"],
        ]
      : [["Detailed Entries"]];

    const csv = [
      ...summaryRows,
      ["Date", "User", "Issue", "Time (hrs)", "Comment"],
      ...data.map((row) => [
        row.started,
        row.user,
        row.issue,
        row.time,
        row.comment.replaceAll(",", " "),
      ]),
    ]
      .map((e) => e.join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "report.csv";
    a.click();
  };

  return (
    <button onClick={downloadCSV} disabled={disabled || !data.length}>
      Export CSV
    </button>
  );
}
