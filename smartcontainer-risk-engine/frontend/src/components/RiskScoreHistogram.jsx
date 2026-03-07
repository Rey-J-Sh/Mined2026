import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

const BINS = [
  { key: "0–20%", min: 0.0, max: 0.2 },
  { key: "20–40%", min: 0.2, max: 0.4 },
  { key: "40–60%", min: 0.4, max: 0.6 },
  { key: "60–80%", min: 0.6, max: 0.8 },
  { key: "80–100%", min: 0.8, max: 1.0 }
];

const COLORS = { Critical: "#dc2626", "Low Risk": "#eab308", Clear: "#22c55e" };

function toScore(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function normalizeLevel(v) {
  if (!v) return "Clear";
  const s = String(v).toLowerCase();
  if (s.includes("critical") || s.includes("high")) return "Critical";
  if (s.includes("low")) return "Low Risk";
  if (s.includes("clear")) return "Clear";
  return "Clear";
}

export default function RiskScoreHistogram({ rows }) {
  const data = useMemo(() => {
    const clearCounts = Object.fromEntries(BINS.map((b) => [b.key, 0]));
    const lowCounts = Object.fromEntries(BINS.map((b) => [b.key, 0]));
    const criticalCounts = Object.fromEntries(BINS.map((b) => [b.key, 0]));
    for (const r of rows || []) {
      const s = toScore(r?.Risk_Score);
      if (s === null) continue;
      const lvl = normalizeLevel(r?.Risk_Level);
      for (const b of BINS) {
        const inBin =
          s >= b.min && (b.key === "80–100%" ? s <= b.max : s < b.max);
        if (inBin) {
          if (lvl === "Critical") criticalCounts[b.key] += 1;
          else if (lvl === "Low Risk") lowCounts[b.key] += 1;
          else clearCounts[b.key] += 1;
          break;
        }
      }
    }
    return BINS.map((b) => ({
      range: b.key,
      Clear: clearCounts[b.key],
      "Low Risk": lowCounts[b.key],
      Critical: criticalCounts[b.key]
    }));
  }, [rows]);

  return (
    <div className="card p-4">
      <div>
        <div className="text-sm font-semibold">Risk percent distribution</div>
        <div className="text-xs text-slate-500">
          Green=Clear · Yellow=Low Risk · Red=Critical
        </div>
      </div>

      <div className="mt-4 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="range" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="Clear" stackId="a" fill={COLORS.Clear} radius={[0, 0, 0, 0]} />
            <Bar dataKey="Low Risk" stackId="a" fill={COLORS["Low Risk"]} radius={[0, 0, 0, 0]} />
            <Bar dataKey="Critical" stackId="a" fill={COLORS.Critical} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

