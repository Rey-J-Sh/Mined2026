import React, { useMemo } from "react";
import {
  Pie,
  PieChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend
} from "recharts";

const COLORS = { Critical: "#dc2626", "Low Risk": "#eab308", Clear: "#22c55e" };

function normalizeLevel(v) {
  if (!v) return null;
  const s = String(v).toLowerCase();
  if (s.includes("critical") || s === "high" || s.includes("high")) return "Critical";
  if (s.includes("low")) return "Low Risk";
  if (s.includes("clear")) return "Clear";
  return String(v);
}

export default function RiskDistributionChart({ rows }) {
  const data = useMemo(() => {
    let critical = 0;
    let low = 0;
    let clear = 0;
    for (const r of rows || []) {
      const lvl = normalizeLevel(r?.Risk_Level);
      if (lvl === "Critical") critical += 1;
      else if (lvl === "Low Risk") low += 1;
      else if (lvl === "Clear") clear += 1;
    }
    return [
      { name: "Critical", value: critical },
      { name: "Low Risk", value: low },
      { name: "Clear", value: clear }
    ].filter((d) => d.value > 0);
  }, [rows]);

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold">Risk level distribution</div>
          <div className="text-xs text-slate-500">Critical · Low Risk · Clear</div>
        </div>
      </div>

      <div className="mt-4 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={85}
              paddingAngle={2}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={COLORS[entry.name] ?? "#94a3b8"} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

