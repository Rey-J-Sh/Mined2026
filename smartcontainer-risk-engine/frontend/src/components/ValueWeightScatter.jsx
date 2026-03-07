import React, { useMemo } from "react";
import {
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
  ZAxis,
  Tooltip,
  ResponsiveContainer,
  Cell
} from "recharts";

function normalizeLevel(v) {
  if (!v) return "Clear";
  const s = String(v).toLowerCase();
  if (s.includes("critical") || s.includes("high")) return "Critical";
  if (s.includes("low")) return "Low Risk";
  return "Clear";
}

function toNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

const COLORS = { Critical: "#dc2626", "Low Risk": "#eab308", Clear: "#22c55e" };

export default function ValueWeightScatter({ rows }) {
  const points = useMemo(() => {
    return (rows || [])
      .map((r) => {
        const mw = toNum(r?.Measured_Weight);
        const dv = toNum(r?.Declared_Value);
        if (mw == null || dv == null) return null;
        return {
          x: mw,
          y: dv,
          Container_ID: r?.Container_ID ?? "-",
          Declared_Value: dv,
          Measured_Weight: mw,
          Risk_Percent: r?.Risk_Score != null ? (Number(r.Risk_Score) * 100).toFixed(1) + "%" : "-",
          riskLevel: normalizeLevel(r?.Risk_Level)
        };
      })
      .filter(Boolean);
  }, [rows]);

  return (
    <div className="card p-4">
      <div>
        <div className="text-sm font-semibold">Value-to-weight outlier scatter</div>
        <div className="text-xs text-slate-500">
          X = Measured_Weight · Y = Declared_Value · Red=Critical, Yellow=Low risk, Green=Clear
        </div>
      </div>
      <div className="mt-4 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
            <XAxis type="number" dataKey="x" name="Measured_Weight" tick={{ fontSize: 10 }} />
            <YAxis type="number" dataKey="y" name="Declared_Value" tick={{ fontSize: 10 }} />
            <ZAxis range={[50, 200]} />
            <Tooltip
              cursor={{ strokeDasharray: "3 3" }}
              content={({ active, payload }) => {
                if (!active || !payload?.[0]?.payload) return null;
                const p = payload[0].payload;
                return (
                  <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg">
                    <div className="text-xs font-semibold text-slate-600">Container_ID</div>
                    <div className="text-sm font-medium">{p.Container_ID}</div>
                    <div className="mt-1 text-xs text-slate-600">Declared_Value</div>
                    <div className="text-sm">{p.Declared_Value}</div>
                    <div className="mt-1 text-xs text-slate-600">Measured_Weight</div>
                    <div className="text-sm">{p.Measured_Weight}</div>
                    <div className="mt-1 text-xs text-slate-600">Risk %</div>
                    <div className="text-sm">{p.Risk_Percent}</div>
                  </div>
                );
              }}
            />
            <Scatter name="Containers" data={points}>
              {points.map((entry, i) => (
                <Cell key={i} fill={COLORS[entry.riskLevel] ?? COLORS.Clear} />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
