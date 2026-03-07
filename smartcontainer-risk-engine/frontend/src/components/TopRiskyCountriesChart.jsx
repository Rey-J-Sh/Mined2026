import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend
} from "recharts";

const TOP_N = 5;
const COLORS = { "Low Risk": "#eab308", Critical: "#dc2626" };

function normalizeLevel(v) {
  if (!v) return null;
  const s = String(v).toLowerCase();
  if (s.includes("critical") || s.includes("high")) return "Critical";
  if (s.includes("low")) return "Low Risk";
  return null;
}

export default function TopRiskyCountriesChart({ rows }) {
  const data = useMemo(() => {
    const byCountry = {};
    for (const r of rows || []) {
      const country = String(r?.Origin_Country ?? "").trim();
      if (!country) continue;
      if (!byCountry[country]) {
        byCountry[country] = { country, lowRisk: 0, critical: 0 };
      }
      const lvl = normalizeLevel(r?.Risk_Level);
      if (lvl === "Low Risk") byCountry[country].lowRisk += 1;
      if (lvl === "Critical") byCountry[country].critical += 1;
    }
    return Object.values(byCountry)
      .filter((d) => d.lowRisk + d.critical > 0)
      .sort((a, b) => b.lowRisk + b.critical - (a.lowRisk + a.critical))
      .slice(0, TOP_N)
      .map((d) => ({ ...d, total: d.lowRisk + d.critical }));
  }, [rows]);

  return (
    <div className="card p-4">
      <div>
        <div className="text-sm font-semibold">Top risky importers / exporters</div>
        <div className="text-xs text-slate-500">
          By origin country · Low Risk (yellow) + Critical (red) · Top {TOP_N}
        </div>
      </div>
      <div className="mt-4 h-64 w-full min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 8, right: 16, left: 4, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11 }} />
            <YAxis
              type="category"
              dataKey="country"
              width={48}
              tick={{ fontSize: 11 }}
              interval={0}
            />
            <Tooltip />
            <Legend />
            <Bar dataKey="lowRisk" name="Low Risk" stackId="a" fill={COLORS["Low Risk"]} radius={[0, 0, 0, 0]} />
            <Bar dataKey="critical" name="Critical" stackId="a" fill={COLORS.Critical} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
