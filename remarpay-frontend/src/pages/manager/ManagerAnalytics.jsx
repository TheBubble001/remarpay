// src/pages/manager/ManagerAnalytics.jsx
import React from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../api/axios";
import PieChartComponent from "../../components/charts/PieChartComponent";
import LineChartComponent from "../../components/charts/LineChartComponent";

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

  // ✅ FIXED REACT QUERY v5 SIGNATURE
  const {
    data,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["managerOverview"],
    queryFn: () => fetchOverview(),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  const summary = data?.summary ?? { total_requests: 0, paid: 0, pending: 0, cancelled: 0 };
  const perCountry = data?.per_country ?? {};
  const trend = data?.trend ?? [];

  const pieData = Object.entries(perCountry).map(([country, info]) => {
    const total = info?.summary?.total_requests ?? 0;
    return {
      name: country.charAt(0).toUpperCase() + country.slice(1),
      value: total,
    };
  });

  let trendChartData = [];
  if (Array.isArray(trend) && trend.length > 0) {
    trendChartData = trend.map((g) => ({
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
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Manager Analytics</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Overview & trends across all countries
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              className="px-3 py-2 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm"
              disabled={isFetching}
            >
              {isFetching ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <SimpleCard
            title="Total Requests"
            value={summary.total_requests ?? 0}
            subtitle="All time"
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
                  {/* If you have a LineChartComponent in your repo, you can uncomment and use it here.
                      Example usage (adjust prop names according to your LineChartComponent):
                      <LineChartComponent data={trendChartData} xKey="period" series={[{ key: 'total', name: 'Total' }, { key: 'paid', name: 'Paid' }]} />
                  */}
                  <div className="text-xs text-gray-500 mb-3">Showing grouped totals</div>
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
      </div>
    </div>
  );
}
