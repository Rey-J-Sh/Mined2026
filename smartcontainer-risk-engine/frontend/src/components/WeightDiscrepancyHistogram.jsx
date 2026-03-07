import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  Cell,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

const BINS = [
  { key: "-50% to -20%", min: -0.5, max: -0.2, fill: "#dc2626" },
  { key: "-20% to -10%", min: -0.2, max: -0.1, fill: "#eab308" },
  { key: "-10% to 10%", min: -0.1, max: 0.1, fill: "#22c55e" },
  { key: "10% to 20%", min: 0.1, max: 0.2, fill: "#eab308" },
  { key: "20%+", min: 0.2, max: 10, fill: "#dc2626" }
];

function toNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export default function WeightDiscrepancyHistogram({ rows }) {
  const data = useMemo(() => {
    const counts = Object.fromEntries(BINS.map((b) => [b.key, 0]));
    for (const r of rows || []) {
      const declared = toNum(r?.Declared_Weight);
      const measured = toNum(r?.Measured_Weight);
      if (declared == null || measured == null || declared <= 0) continue;
      const pct = (measured - declared) / declared;
      for (const b of BINS) {
        const inBin =
          pct >= b.min && (b.key === "20%+" ? pct <= b.max : pct < b.max);
        if (inBin) {
          counts[b.key] += 1;
          break;
        }
      }
    }
    return BINS.map((b) => ({ range: b.key, count: counts[b.key], fill: b.fill }));
  }, [rows]);

  return (
    <div className="card p-4">
      <div>
        <div className="text-sm font-semibold">Weight discrepancy distribution</div>
        <div className="text-xs text-slate-500">
          (Measured − Declared) / Declared · X = discrepancy bin, Y = container count
        </div>
      </div>
      <div className="mt-4 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="range" tick={{ fontSize: 10 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {data.map((entry) => (
                <Cell key={entry.range} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
