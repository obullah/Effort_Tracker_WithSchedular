// components/Filters.tsx
import { Button, TextField } from "@mui/material";
import { useState } from "react";
import type { ReportFilters } from "../services/api";

type FiltersProps = {
  isLoading: boolean;
  onSearch: (filters: ReportFilters) => void | Promise<void>;
};

export default function Filters({ isLoading, onSearch }: FiltersProps) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  return (
    <div
      style={{
        display: "grid",
        gap: "12px",
        gridTemplateColumns: "repeat(2, minmax(160px, 1fr)) auto",
        alignItems: "end",
      }}
    >
      <TextField
        label="From"
        type="date"
        value={from}
        slotProps={{ inputLabel: { shrink: true } }}
        onChange={(e) => setFrom(e.target.value)}
      />
      <TextField
        label="To"
        type="date"
        value={to}
        slotProps={{ inputLabel: { shrink: true } }}
        onChange={(e) => setTo(e.target.value)}
      />
      <Button
        variant="contained"
        disabled={isLoading || !from || !to}
        onClick={() => onSearch({ users: "", from, to })}
      >
        {isLoading ? "Loading..." : "Fetch Report"}
      </Button>
    </div>
  );
}
