import React from "react";

function formatNumber(n) {
  if (n === null || n === undefined) return "-";
  const num = Number(n);
  if (!Number.isFinite(num)) return "-";
  return num.toLocaleString();
}

function formatScore(n) {
  if (n === null || n === undefined) return "-";
  const num = Number(n);
  if (!Number.isFinite(num)) return "-";
  return `${(num * 100).toFixed(1)}%`;
}

function Card({ title, value, accentClass, sub }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </div>
      <div className={`mt-2 text-2xl font-bold ${accentClass || ""}`}>
        {value}
      </div>
      {sub ? <div className="mt-1 text-xs text-slate-500">{sub}</div> : null}
    </div>
  );
}

export default function SummaryCards({ summary }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Card
        title="Total containers"
        value={formatNumber(summary?.total_containers)}
        sub="Processed in latest dataset"
      />
      <Card
        title="Critical containers"
        value={formatNumber(summary?.critical_containers)}
        accentClass="text-red-700"
        sub="Immediate attention"
      />
      <Card
        title="Low risk containers"
        value={formatNumber(summary?.low_risk_containers)}
        accentClass="text-amber-700"
        sub="Normal shipments"
      />
      <Card
        title="Average risk score"
        value={formatScore(summary?.average_risk_score)}
        accentClass="text-blue-700"
        sub="0% to 100%"
      />
    </div>
  );
}

