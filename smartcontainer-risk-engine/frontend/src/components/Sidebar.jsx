import React from "react";
import { Link } from "react-router-dom";

function NavItem({ to, label, isActive }) {
  return (
    <Link
      to={to}
      className={[
        "flex items-center justify-between rounded-lg px-3 py-2 text-sm transition",
        isActive
          ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200"
          : "text-slate-700 hover:bg-slate-100"
      ].join(" ")}
    >
      <span className="font-medium">{label}</span>
      {isActive ? (
        <span className="rounded-full bg-blue-600/10 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
          Active
        </span>
      ) : null}
    </Link>
  );
}

export default function Sidebar({ currentPath }) {
  return (
    <aside className="hidden w-64 shrink-0 md:block">
      <div className="card p-3">
        <div className="px-1 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Navigation
        </div>
        <nav className="space-y-1">
          <NavItem
            to="/upload"
            label="Upload dataset"
            isActive={currentPath === "/upload"}
          />
          <NavItem
            to="/dashboard"
            label="Dashboard"
            isActive={currentPath === "/dashboard"}
          />
        </nav>

        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          Upload a CSV/XLSX shipment dataset to generate predictions via the backend
          gateway.
        </div>
      </div>
    </aside>
  );
}

