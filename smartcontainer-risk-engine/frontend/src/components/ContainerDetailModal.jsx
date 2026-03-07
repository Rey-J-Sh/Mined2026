import React, { useEffect } from "react";

function Field({ label, value }) {
  return (
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="mt-0.5 break-words text-sm text-slate-900">
        {value ?? "-"}
      </div>
    </div>
  );
}

function normalizeLevel(v) {
  if (!v) return null;
  const s = String(v).toLowerCase();
  if (s.includes("critical") || s.includes("high")) return "Critical";
  if (s.includes("low")) return "Low Risk";
  return String(v);
}

function formatRiskPercent(v) {
  if (v === null || v === undefined) return "-";
  const n = Number(v);
  return Number.isFinite(n) ? `${(n * 100).toFixed(1)}%` : "-";
}

export default function ContainerDetailModal({ isOpen, onClose, container }) {
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === "Escape") onClose?.();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const riskLevel = normalizeLevel(container?.Risk_Level);
  const badgeClass =
    riskLevel === "Critical"
      ? "badge-critical"
      : riskLevel === "Low Risk"
        ? "badge-low"
        : "badge bg-slate-100 text-slate-700";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-3xl rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <div className="truncate text-lg font-semibold">
                Container {container?.Container_ID ?? "-"}
              </div>
              <span className={badgeClass}>{riskLevel ?? "Unknown"}</span>
            </div>
            <div className="mt-1 text-sm text-slate-600">
              Detailed shipment and prediction information.
            </div>
          </div>
          <button className="btn-ghost" type="button" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          <Field label="Container ID" value={container?.Container_ID} />
          <Field label="Risk %" value={formatRiskPercent(container?.Risk_Score)} />
          <Field label="Origin country" value={container?.Origin_Country} />
          <Field label="Destination port" value={container?.Destination_Port} />
          <Field label="Declared value" value={container?.Declared_Value} />
          <Field label="Declared weight" value={container?.Declared_Weight} />
          <Field label="Measured weight" value={container?.Measured_Weight} />
          <Field label="Risk level" value={riskLevel} />
        </div>

        <div className="border-t border-slate-200 p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Explanation summary
          </div>
          <div className="mt-2 whitespace-pre-wrap text-sm text-slate-800">
            {container?.Explanation_Summary ?? "-"}
          </div>
        </div>
      </div>
    </div>
  );
}

