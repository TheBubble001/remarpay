// src/pages/CashierDashboard.jsx
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "../../api/axios";
import DashboardCard from "../../components/DashboardCard";
import PieChartComponent from "../../components/charts/PieChartComponent";
import { motion } from "framer-motion";
import {
  BarChart3,
  PieChart,
  RefreshCcw,
  ChevronDown,
  ChevronUp,
  Globe2,
} from "lucide-react";

export default function CashierDashboard() {
  const [showRates, setShowRates] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState("All");

  // Fetch overview data
  const {
    data: overview,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["cashierOverview"],
    queryFn: async () => {
      const res = await axios.get("/payments/cashier/overview/");
      return res.data;
    },
    staleTime: 30000,
    refetchInterval: 60000,
  });

  // Current summary based on selected country
  const getSummary = () => {
    if (!overview) return null;
    if (selectedCountry === "All") return overview.summary;
    return (
      overview.per_country?.[selectedCountry]?.summary || overview.summary
    );
  };

  const summary = getSummary();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-4 sm:space-y-6">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 sm:p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl">
              <svg
                className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600 dark:text-emerald-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                Cashier Dashboard
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                Monitor payment requests
              </p>
            </div>
          </div>
        </div>

        {/* COUNTRY FILTER */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <Globe2 className="w-4 h-4 flex-shrink-0" />
            <span className="font-medium hidden sm:inline">Country:</span>
          </div>
          <select
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
            className="flex-1 sm:flex-initial sm:min-w-[200px] px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-emerald-500 focus:border-transparent appearance-none cursor-pointer shadow-sm"
          >
            <option value="All">All Countries</option>
            {overview?.per_country &&
              Object.keys(overview.per_country).map((country) => (
                <option key={country} value={country}>
                  {country.charAt(0).toUpperCase() + country.slice(1)}
                </option>
              ))}
          </select>
        </div>

        {/* LOADING STATE */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-12 sm:py-16">
            <div className="inline-block animate-spin rounded-full h-10 w-10 sm:h-12 sm:w-12 border-b-2 border-emerald-600 mb-4"></div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Loading dashboard...
            </p>
          </div>
        )}

        {/* ERROR STATE */}
        {isError && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 sm:p-6">
            <p className="text-sm sm:text-base text-red-600 dark:text-red-400">
              Failed to load dashboard data.
            </p>
          </div>
        )}

        {/* MAIN DASHBOARD */}
        {!isLoading && !isError && overview && (
          <>
            {/* SUMMARY CARDS */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <DashboardCard
                title="Total Requests"
                value={summary?.total_requests || 0}
                icon="📦"
                color="#047857"
                index={0}
              />
              <DashboardCard
                title="Pending"
                value={summary?.pending || 0}
                icon="⏳"
                color="#f59e0b"
                index={1}
              />
              <DashboardCard
                title="Successful"
                value={summary?.successful || 0}
                icon="✅"
                color="#10b981"
                index={2}
              />
              <DashboardCard
                title="Cancelled"
                value={summary?.cancelled || 0}
                icon="❌"
                color="#ef4444"
                index={3}
              />
            </div>

            {/* RATES SECTION */}
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
              <button
                onClick={() => setShowRates(!showRates)}
                className="flex items-center justify-between w-full px-4 sm:px-6 py-3 sm:py-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2">
                  <Globe2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-gray-900 dark:text-gray-100">
                    Exchange Rates
                  </span>
                </h2>
                {showRates ? (
                  <ChevronUp className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                )}
              </button>

              {showRates && overview?.per_country && (
                <div className="p-4 sm:p-6 pt-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  {Object.entries(overview.per_country).map(
                    ([country, data], idx) => (
                      <motion.div
                        key={country}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="bg-gradient-to-br from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/20 p-4 rounded-lg border border-emerald-200 dark:border-emerald-800"
                      >
                        <div className="flex justify-between items-center mb-2">
                          <h3 className="font-bold capitalize text-emerald-700 dark:text-emerald-300 text-base sm:text-lg">
                            {country}
                          </h3>
                        </div>
                        <div className="space-y-1 text-sm">
                          <p className="text-gray-700 dark:text-gray-300 flex justify-between">
                            <span className="font-semibold">
                              Market: {data.rates?.market_rate || "N/A"}{" "}
                              <span className="text-emerald-300">|</span>{" "}
                              Remar: {data.rates?.remar_rate || "N/A"}
                            </span>
                          </p>
                          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium pt-1 border-t border-emerald-200 dark:border-emerald-800">
                            Spread: {data.rates?.spread || "N/A"}
                          </p>
                        </div>
                      </motion.div>
                    )
                  )}
                </div>
              )}
            </div>

            {/* ANALYTICS SECTION */}
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4 sm:p-6 shadow-sm">
              <h2 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 flex items-center gap-2 text-gray-900 dark:text-gray-100">
                <PieChart className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600 dark:text-emerald-400" />
                Orders Distribution
              </h2>

              {overview?.per_country &&
              Object.keys(overview.per_country).length > 0 ? (
                <div className="w-full h-[320px] sm:h-[360px]">
                  <PieChartComponent
                    data={Object.entries(overview.per_country).map(
                      ([country, data]) => ({
                        name:
                          country.charAt(0).toUpperCase() +
                          country.slice(1),
                        value: data.summary?.total_requests || 0,
                      })
                    )}
                    colors={[
                      "#b910b0ff",
                      "#f59e0b",
                      "#12cc15ff",
                      "#3b82f6",
                      "#8b5cf6",
                      "#ec4899",
                    ]}
                    titleKey="name"
                    valueKey="value"
                    showPercent={true}
                    innerRadius={60}
                    outerRadius={110}
                    height={340}
                  />
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                  <p className="text-sm sm:text-base">
                    No data available to display
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
