import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";

import SummaryCards from "../components/SummaryCards.jsx";
import RiskDistributionChart from "../components/RiskDistributionChart.jsx";
import RiskScoreHistogram from "../components/RiskScoreHistogram.jsx";
import WeightDiscrepancyHistogram from "../components/WeightDiscrepancyHistogram.jsx";
import TopRiskyCountriesChart from "../components/TopRiskyCountriesChart.jsx";
import InspectionPriorityPanel from "../components/InspectionPriorityPanel.jsx";
import ContainerTable from "../components/ContainerTable.jsx";
import ExportResultsButton from "../components/ExportResultsButton.jsx";

import { fetchContainers, fetchPredictions, fetchSummary } from "../services/api.js";

export default function DashboardPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [tableRows, setTableRows] = useState([]);
  const [analyticsRows, setAnalyticsRows] = useState([]);

  const cachedMeta = useMemo(() => {
    try {
      const filename = localStorage.getItem("sc_last_filename") || "";
      const lastSummary = JSON.parse(localStorage.getItem("sc_last_upload") || "{}");
      return { filename, lastSummary };
    } catch {
      return { filename: "", lastSummary: {} };
    }
  }, []);

  useEffect(() => {
    let alive = true;
    async function load() {
      setIsLoading(true);
      try {
        const [s, c, p] = await Promise.all([
          fetchSummary(),
          // Table stays performant with a 10k row cap
          fetchContainers({ limit: 10000, offset: 0 }),
          // Charts/inspection panel should reflect the full dataset
          // (up to 100k rows, which covers your 54k case).
          fetchPredictions({ limit: 100000, offset: 0 })
        ]);
        if (!alive) return;
        setSummary(s.data);
        setTableRows(c.data?.items || []);
        setAnalyticsRows(p.data?.items || []);
      } catch (err) {
        const msg =
          err?.response?.data?.detail ||
          err?.message ||
          "Failed to load dashboard data. Upload a dataset first.";
        toast.error(msg);
        if (!alive) return;
        setSummary(null);
        setTableRows([]);
        setAnalyticsRows([]);
      } finally {
        if (!alive) return;
        setIsLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="card p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xl font-semibold">Risk analytics dashboard</div>
            <div className="mt-1 text-sm text-slate-600">
              {cachedMeta.filename ? (
                <>
                  Latest dataset:{" "}
                  <span className="font-semibold text-slate-900">
                    {cachedMeta.filename}
                  </span>
                </>
              ) : (
                "Upload a dataset to view predictions and analytics."
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ExportResultsButton />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="card p-6">
          <div className="flex items-center gap-3">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
            <div>
              <div className="text-sm font-semibold">Loading dashboard…</div>
              <div className="text-xs text-slate-500">
                Fetching summary and container records
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <SummaryCards summary={summary || cachedMeta.lastSummary} />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <RiskDistributionChart rows={analyticsRows} />
        <RiskScoreHistogram rows={analyticsRows} />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <WeightDiscrepancyHistogram rows={tableRows} />
        <TopRiskyCountriesChart rows={tableRows} />
      </div>

      <InspectionPriorityPanel rows={analyticsRows} />

      <ContainerTable rows={tableRows} />
    </div>
  );
}

