import React, { useMemo } from "react";

function normalizeLevel(v) {
  if (!v) return null;
  const s = String(v).toLowerCase();
  if (s.includes("critical") || s.includes("high")) return "Critical";
  if (s.includes("low")) return "Low Risk";
  return String(v);
}

function toScore(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function formatRiskPercent(v) {
  const n = toScore(v);
  return n != null ? `${(n * 100).toFixed(1)}%` : "-";
}

function itemKey(r, idx) {
  return r?.Container_ID ? String(r.Container_ID) : `row-${idx}`;
}

function Entry({ icon, title, items, accent }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">{title}</div>
        <div className={`text-xs font-semibold ${accent}`}>{items.length}</div>
      </div>
      <div className="mt-3 space-y-2">
        {items.length ? (
          items.slice(0, 6).map((r, idx) => (
            <div
              key={itemKey(r, idx)}
              className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
            >
              <div className="mt-0.5 text-base">{icon}</div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">
                  {r?.Container_ID || "Unknown"}
                </div>
                <div className="mt-0.5 text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">
                    Risk %:
                  </span>{" "}
                  {formatRiskPercent(r?.Risk_Score)}
                </div>
                <div className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">Reason:</span>{" "}
                  {r?.Explanation_Summary || "-"}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-sm text-slate-500">No items</div>
        )}
      </div>
    </div>
  );
}

export default function InspectionPriorityPanel({ rows }) {
  const { immediate, secondary, low } = useMemo(() => {
    const immediate = [];
    const secondary = [];
    const low = [];

    for (const r of rows || []) {
      const lvl = normalizeLevel(r?.Risk_Level);
      const score = toScore(r?.Risk_Score);

      if (lvl === "Critical" || (score !== null && score >= 0.8)) {
        immediate.push(r);
      } else if (score !== null && score >= 0.5) {
        secondary.push(r);
      } else {
        low.push(r);
      }
    }

    const byScoreDesc = (a, b) => (toScore(b?.Risk_Score) ?? -1) - (toScore(a?.Risk_Score) ?? -1);
    immediate.sort(byScoreDesc);
    secondary.sort(byScoreDesc);
    low.sort(byScoreDesc);

    return { immediate, secondary, low };
  }, [rows]);

  return (
    <div className="card p-4">
      <div>
        <div className="text-sm font-semibold">Inspection priority</div>
        <div className="text-xs text-slate-500">
          Quickly triage containers for customs inspection.
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Entry
          title="Immediate inspection"
          icon="🚨"
          items={immediate}
          accent="text-red-700"
        />
        <Entry
          title="Secondary inspection"
          icon="⚠️"
          items={secondary}
          accent="text-amber-700"
        />
        <Entry
          title="Low priority"
          icon="✅"
          items={low}
          accent="text-emerald-700"
        />
      </div>
    </div>
  );
}

