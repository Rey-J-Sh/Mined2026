import React, { useState } from "react";
import { toast } from "react-toastify";

import { fetchPredictions } from "../services/api.js";

function toCsvValue(v) {
  if (v === null || v === undefined) return "";
  const s = String(v);
  if (/[",\n]/.test(s)) return `"${s.replaceAll('"', '""')}"`;
  return s;
}

function downloadTextFile({ filename, content }) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ExportResultsButton() {
  const [isExporting, setIsExporting] = useState(false);

  async function handleExport() {
    setIsExporting(true);
    try {
      // For hackathon datasets, 10k is typical. If you need more, add paging.
      const resp = await fetchPredictions({ limit: 100000, offset: 0 });
      const items = resp?.data?.items || [];
      if (!items.length) {
        toast.error("No predictions available to export.");
        return;
      }

      const header = [
        "Container_ID",
        "Risk_Score",
        "Risk_Level",
        "Explanation_Summary"
      ];
      const lines = [header.join(",")];
      for (const r of items) {
        lines.push(
          [
            toCsvValue(r?.Container_ID),
            toCsvValue(r?.Risk_Score != null ? (Number(r.Risk_Score) * 100).toFixed(1) : r?.Risk_Score),
            toCsvValue(r?.Risk_Level),
            toCsvValue(r?.Explanation_Summary)
          ].join(",")
        );
      }

      const stamp = new Date().toISOString().slice(0, 19).replaceAll(":", "-");
      downloadTextFile({
        filename: `smartcontainer_predictions_${stamp}.csv`,
        content: lines.join("\n")
      });
      toast.success("Export started.");
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        "Export failed. Please try again.";
      toast.error(msg);
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <button
      type="button"
      className="btn-primary"
      onClick={handleExport}
      disabled={isExporting}
    >
      {isExporting ? "Exporting…" : "Export Predictions (CSV)"}
    </button>
  );
}

