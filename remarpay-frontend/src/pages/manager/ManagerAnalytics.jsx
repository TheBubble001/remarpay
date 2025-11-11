// src/pages/manager/ManagerAnalytics.jsx
import React, { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../api/axios";
import PieChartComponent from "../../components/charts/PieChartComponent";
import LineChartComponent from "../../components/charts/LineChartComponent"; // optional, kept

const fetchOverview = async (params = {}) => {
  const { data } = await api.get("/payments/manager/overview/", { params });
  return data;
};

const SimpleCard = ({ title, value, subtitle, color = "#047857" }) => (
  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4 sm:p-5 border border-gray-100 dark:border-gray-700">
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="text-xs text-gray-500 dark:text-gray-400 truncate">{title}</div>
        <div className="text-xl font-bold mt-1" style={{ color }}>
          {typeof value === "number" ? value.toLocaleString() : value ?? "0"}
        </div>
        {subtitle && <div className="text-xs text-gray-400 mt-1">{subtitle}</div>}
      </div>
    </div>
  </div>
);

export default function ManagerAnalytics() {
  // filter params for overview
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [groupBy, setGroupBy] = useState(""); // daily | weekly | monthly

  // Hold local params object used in queryKey
  const params = useMemo(() => {
    const p = {};
    if (startDate) p.start_date = startDate;
    if (endDate) p.end_date = endDate;
    if (groupBy) p.group_by = groupBy;
    return p;
  }, [startDate, endDate, groupBy]);

  // Debounce params to avoid spamming API while user changes dates quickly
  const [debouncedParams, setDebouncedParams] = useState(params);
  useEffect(() => {
    const id = setTimeout(() => setDebouncedParams(params), 300);
    return () => clearTimeout(id);
  }, [params]);

  // ✅ React Query v5 usage with object signature and params in key
  const {
    data,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["managerOverview", debouncedParams],
    queryFn: () => fetchOverview(debouncedParams),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  // Derived data & fallbacks
  const summary = data?.summary ?? { total_requests: 0, paid: 0, pending: 0, cancelled: 0 };
  const perCountry = data?.per_country ?? {};
  const trend = data?.trend ?? [];

  // Build pie data (country distribution by total_requests)
  const pieData = useMemo(
    () =>
      Object.entries(perCountry).map(([country, info]) => ({
        name: country.charAt(0).toUpperCase() + country.slice(1),
        value: info?.summary?.total_requests ?? 0,
      })),
    [perCountry]
  );

  // Build trend chart data normalized
  const trendChartData = useMemo(() => {
    if (!Array.isArray(trend) || trend.length === 0) return [];
    return trend.map((g) => ({
      period:
        g.period && typeof g.period === "string"
          ? g.period.slice(0, 10)
          : g.period instanceof Date
          ? g.period.toISOString().slice(0, 10)
          : String(g.period),
      total: Number(g.total || 0),
      paid: Number(g.paid || 0),
      pending: Number(g.pending || 0),
      cancelled: Number(g.cancelled || 0),
      total_amount: Number(g.total_amount || 0),
    }));
  }, [trend]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Manager Analytics</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Overview & trends across all countries
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 w-full sm:w-auto">
            {/* Date filters + group by */}
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 text-sm"
                aria-label="Start date"
                title="Start date"
              />
              <span className="text-gray-400">—</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 text-sm"
                aria-label="End date"
                title="End date"
              />
              <select
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value)}
                className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 text-sm"
                aria-label="Group by"
                title="Group by"
              >
                <option value="">No grouping</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>

            <div className="flex items-center gap-2 ml-auto sm:ml-4">
              <button
                onClick={() => refetch()}
                className="px-3 py-2 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm"
                disabled={isFetching}
                aria-label="Refresh overview"
              >
                {isFetching ? "Refreshing..." : "Refresh"}
              </button>
              <button
                onClick={() => {
                  // clear filters quickly
                  setStartDate("");
                  setEndDate("");
                  setGroupBy("");
                }}
                className="px-3 py-2 rounded bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-700 text-sm"
                title="Clear filters"
              >
                Clear
              </button>
            </div>
          </div>
        </div>

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <SimpleCard
            title="Total Requests"
            value={summary.total_requests ?? 0}
            subtitle={startDate || endDate ? `Filtered` : "All time"}
            color="#047857"
          />
          <SimpleCard
            title="Paid"
            value={summary.paid ?? 0}
            subtitle="Completed payments"
            color="#10B981"
          />
          <SimpleCard
            title="Pending"
            value={summary.pending ?? 0}
            subtitle="Awaiting agent confirmation"
            color="#F59E0B"
          />
          <SimpleCard
            title="Cancelled"
            value={summary.cancelled ?? 0}
            subtitle="Requests cancelled"
            color="#EF4444"
          />
        </div>

        {/* Layout: Left charts, Right per-country */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Charts (span 2 cols on large screens) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Top: Pie (country distribution) */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm">
              <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-gray-200">
                Requests by Country
              </h3>

              {pieData.length === 0 || pieData.every((d) => d.value === 0) ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  No country data available.
                </div>
              ) : (
                <div style={{ height: 320 }}>
                  <PieChartComponent data={pieData} height={320} />
                </div>
              )}
            </div>

            {/* Trend chart */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm">
              <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-gray-200">
                Trend
              </h3>

              {trendChartData.length === 0 ? (
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  No trend data. Try choosing a date range or group_by param.
                </div>
              ) : (
                <>
                  <div className="text-xs text-gray-500 mb-3">Showing grouped totals</div>

                  {/* If you have a LineChartComponent, you can replace the table below with the chart */}
                  {/* Example (uncomment if your LineChartComponent accepts these props):
                      <LineChartComponent data={trendChartData} xKey="period" series={[{ key: 'total', name: 'Total' }, { key: 'paid', name: 'Paid' }]} />
                  */}

                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs text-gray-500 uppercase">
                          <th className="py-2 px-3">Period</th>
                          <th className="py-2 px-3">Total</th>
                          <th className="py-2 px-3">Paid</th>
                          <th className="py-2 px-3">Pending</th>
                          <th className="py-2 px-3">Cancelled</th>
                        </tr>
                      </thead>
                      <tbody>
                        {trendChartData.map((g) => (
                          <tr key={g.period} className="odd:bg-gray-50 dark:odd:bg-gray-800">
                            <td className="py-2 px-3">{g.period}</td>
                            <td className="py-2 px-3">{g.total}</td>
                            <td className="py-2 px-3">{g.paid}</td>
                            <td className="py-2 px-3">{g.pending}</td>
                            <td className="py-2 px-3">{g.cancelled}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right: Per-country summary */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm">
              <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-gray-200">
                Per Country Summary
              </h3>

              {Object.keys(perCountry).length === 0 ? (
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  No country data.
                </div>
              ) : (
                <div className="space-y-3">
                  {Object.entries(perCountry).map(([c, info]) => (
                    <div
                      key={c}
                      className="p-3 rounded-md border border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-semibold capitalize">{c}</div>
                          <div className="text-xs text-gray-500 mt-0.5">
                            Requests: {info.summary?.total_requests ?? 0}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium">
                            LD {info.total_amount?.toLocaleString?.() ?? info.total_amount}
                          </div>
                          <div className="text-xs text-gray-500">
                            Success: {info.summary?.success_rate ?? 0}%
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick actions or metadata */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 shadow-sm">
              <h4 className="text-sm font-semibold mb-2 text-gray-800 dark:text-gray-200">
                Quick Info
              </h4>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Use the Manager "All Transactions" tab to drill into activity, or
                use filters (date range/group_by) to populate the trend chart.
              </p>
            </div>
          </div>
        </div>

        {/* Loading / error handling */}
        {isLoading && (
          <div className="text-center text-sm text-gray-500 dark:text-gray-400 mt-4">
            Loading overview...
          </div>
        )}
        {isError && (
          <div className="text-center text-sm text-red-600 dark:text-red-400 mt-4">
            Failed to load analytics. Try refreshing or check your network.
          </div>
        )}
      </div>
    </div>
  );
}
