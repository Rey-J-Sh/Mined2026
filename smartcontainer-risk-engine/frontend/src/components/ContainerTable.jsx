import React, { useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable
} from "@tanstack/react-table";

function normalizeLevel(v) {
  if (!v) return null;
  const s = String(v).toLowerCase();
  if (s.includes("critical") || s.includes("high")) return "Critical";
  if (s.includes("low")) return "Low Risk";
  if (s.includes("clear")) return "Clear";
  return String(v);
}

function uniq(values) {
  return Array.from(new Set(values.filter(Boolean))).sort((a, b) =>
    String(a).localeCompare(String(b))
  );
}

function toScore(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function formatRiskPercent(v) {
  const n = toScore(v);
  return n != null ? `${(n * 100).toFixed(1)}%` : "-";
}

function DetailField({ label, value }) {
  return (
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-0.5 break-words text-sm text-slate-900">{value ?? "-"}</div>
    </div>
  );
}

/** Parse SHAP explanation into structured items (semicolon, pipe, or newline separated) */
function formatShapExplanation(text) {
  if (!text || typeof text !== "string") return null;
  const trimmed = text.trim();
  if (!trimmed) return null;
  const parts = trimmed
    .split(/[;|\n]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 1 ? parts : [trimmed];
}

function ExpandedRowContent({ container }) {
  const riskLevel = normalizeLevel(container?.Risk_Level);
  const badgeClass =
    riskLevel === "Critical" ? "badge-critical" : riskLevel === "Low Risk" ? "badge-low" : "badge bg-slate-200 text-slate-700";

  const shapParts = formatShapExplanation(container?.Explanation_Summary);

  return (
    <div className="bg-slate-50/80 p-4">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <span className="text-sm font-semibold text-slate-900">Container {container?.Container_ID ?? "-"}</span>
        <span className={badgeClass}>{riskLevel ?? "Unknown"}</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
        <DetailField label="Origin country" value={container?.Origin_Country} />
        <DetailField label="Destination port" value={container?.Destination_Port} />
        <DetailField label="Declared value" value={container?.Declared_Value} />
        <DetailField label="Declared weight" value={container?.Declared_Weight} />
        <DetailField label="Measured weight" value={container?.Measured_Weight} />
        <DetailField label="Risk %" value={formatRiskPercent(container?.Risk_Score)} />
      </div>
      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Risk explanation
        </div>
        {shapParts ? (
          <ul className="space-y-2 text-sm text-slate-800">
            {shapParts.map((part, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" aria-hidden />
                <span className="leading-relaxed">{part}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm italic text-slate-500">No explanation available.</p>
        )}
      </div>
    </div>
  );
}

export default function ContainerTable({ rows }) {
  const [globalFilter, setGlobalFilter] = useState("");
  const [riskFilter, setRiskFilter] = useState("");
  const [originFilter, setOriginFilter] = useState("");
  const [destFilter, setDestFilter] = useState("");
  const [expandedRowId, setExpandedRowId] = useState(null);

  const columns = useMemo(
    () => [
      {
        accessorKey: "Container_ID",
        header: "Container ID",
        cell: (info) => (
          <span className="font-semibold text-slate-900">
            {info.getValue() ?? "-"}
          </span>
        )
      },
      { accessorKey: "Origin_Country", header: "Origin" },
      { accessorKey: "Destination_Port", header: "Destination" },
      {
        accessorKey: "Risk_Score",
        header: "Risk %",
        sortingFn: (rowA, rowB, columnId) => {
          const a = toScore(rowA.getValue(columnId));
          const b = toScore(rowB.getValue(columnId));
          if (a === null && b === null) return 0;
          if (a === null) return 1;
          if (b === null) return -1;
          return a === b ? 0 : a > b ? 1 : -1;
        },
        cell: (info) => {
          const v = info.getValue();
          return (
            <span className="tabular-nums">
              {formatRiskPercent(v)}
            </span>
          );
        }
      },
      {
        accessorKey: "Risk_Level",
        header: "Risk Level",
        cell: (info) => {
          const lvl = normalizeLevel(info.getValue());
          if (lvl === "Critical") return <span className="badge-critical">Critical</span>;
          if (lvl === "Low Risk") return <span className="badge-low">Low Risk</span>;
          if (lvl === "Clear") return <span className="badge bg-slate-200 text-slate-700">Clear</span>;
          return <span className="badge bg-slate-100 text-slate-700">{lvl ?? "-"}</span>;
        }
      },
      {
        accessorKey: "Explanation_Summary",
        header: "Explanation",
        cell: (info) => (
          <span className="block max-w-[28rem] truncate text-slate-700">
            {info.getValue() ?? "-"}
          </span>
        )
      }
    ],
    []
  );

  const originOptions = useMemo(
    () => uniq((rows || []).map((r) => r?.Origin_Country)),
    [rows]
  );
  const destOptions = useMemo(
    () => uniq((rows || []).map((r) => r?.Destination_Port)),
    [rows]
  );

  const filteredData = useMemo(() => {
    const q = globalFilter.trim().toLowerCase();
    return (rows || []).filter((r) => {
      if (riskFilter && normalizeLevel(r?.Risk_Level) !== riskFilter) return false;
      if (originFilter && String(r?.Origin_Country || "") !== originFilter) return false;
      if (destFilter && String(r?.Destination_Port || "") !== destFilter) return false;
      if (!q) return true;
      const keys = ["Container_ID", "Importer_ID", "Exporter_ID"];
      return keys.some((k) => {
        const v = r?.[k];
        return v !== null && v !== undefined && String(v).toLowerCase().includes(q);
      });
    });
  }, [rows, globalFilter, riskFilter, originFilter, destFilter]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      globalFilter
    },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize: 25 }
    }
  });

  return (
    <div className="card p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="text-sm font-semibold">Container predictions</div>
          <div className="text-xs text-slate-500">
            Search, filter, sort. Double-click a row to expand details and risk explanation.
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="w-full sm:w-64">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Search
            </div>
            <input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Container / Importer / Exporter"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none ring-blue-200 focus:ring-2"
            />
          </div>

          <div className="w-full sm:w-44">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Risk level
            </div>
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none ring-blue-200 focus:ring-2"
            >
              <option value="">All</option>
              <option value="Critical">Critical</option>
              <option value="Low Risk">Low Risk</option>
            </select>
          </div>

          <div className="w-full sm:w-44">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Origin
            </div>
            <select
              value={originFilter}
              onChange={(e) => setOriginFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none ring-blue-200 focus:ring-2"
            >
              <option value="">All</option>
              {originOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-44">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Destination
            </div>
            <select
              value={destFilter}
              onChange={(e) => setDestFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none ring-blue-200 focus:ring-2"
            >
              <option value="">All</option>
              {destOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
        <div className="overflow-auto">
          <table className="min-w-full border-separate border-spacing-0">
            <thead className="bg-slate-50">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sortDir = header.column.getIsSorted();
                    return (
                      <th
                        key={header.id}
                        className="whitespace-nowrap border-b border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600"
                      >
                        <button
                          type="button"
                          className={[
                            "inline-flex items-center gap-1",
                            canSort ? "cursor-pointer select-none" : ""
                          ].join(" ")}
                          onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sortDir ? (
                            <span className="text-[10px] text-slate-400">
                              {sortDir === "asc" ? "▲" : "▼"}
                            </span>
                          ) : null}
                        </button>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row) => {
                  const original = row.original;
                  const rowKey = original?.Container_ID ?? row.id;
                  const isExpanded = expandedRowId === rowKey;
                  const lvl = normalizeLevel(original?.Risk_Level);
                  const rowClass =
                    lvl === "Critical"
                      ? "bg-red-100/70 hover:bg-red-200/70"
                      : lvl === "Low Risk"
                        ? "bg-amber-100/70 hover:bg-amber-200/70"
                        : "bg-slate-100/70 hover:bg-slate-200/70";
                  return (
                    <React.Fragment key={row.id}>
                      <tr
                        className={`${rowClass} cursor-pointer ${isExpanded ? "ring-inset ring-2 ring-blue-300" : ""}`}
                        onDoubleClick={() => setExpandedRowId(isExpanded ? null : rowKey)}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <td
                            key={cell.id}
                            className="border-b border-slate-100 px-3 py-2 text-sm text-slate-800"
                          >
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </td>
                        ))}
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td colSpan={columns.length} className="border-b border-slate-200 p-0 align-top">
                            <ExpandedRowContent container={original} />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              ) : (
                <tr>
                  <td className="px-3 py-8 text-center text-sm text-slate-500" colSpan={columns.length}>
                    No matching results.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-slate-600">
          Showing{" "}
          <span className="font-semibold text-slate-900">
            {table.getRowModel().rows.length.toLocaleString()}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-900">
            {filteredData.length.toLocaleString()}
          </span>{" "}
          results
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="text-sm text-slate-600">Rows per page</div>
          <select
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm outline-none ring-blue-200 focus:ring-2"
          >
            {[10, 25, 50, 100].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            className="btn-ghost"
            type="button"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Prev
          </button>
          <div className="text-sm text-slate-600">
            Page{" "}
            <span className="font-semibold text-slate-900">
              {table.getState().pagination.pageIndex + 1}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-slate-900">
              {table.getPageCount()}
            </span>
          </div>
          <button
            className="btn-ghost"
            type="button"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

