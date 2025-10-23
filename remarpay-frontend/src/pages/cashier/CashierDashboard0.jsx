// src/pages/CashierDashboard.jsx
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "../../api/axios";
import DashboardCard from "../../components/DashboardCard";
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

  // Fetch overview data with React Query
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
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // Auto-refetch every minute
  });

  // Get current summary (overall or per country)
  const getSummary = () => {
    if (!overview) return null;
    if (selectedCountry === "All") return overview.summary;
    return overview.per_country?.[selectedCountry]?.summary || overview.summary;
  };

  const summary = getSummary();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-4 sm:space-y-6">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 sm:p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl">
              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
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

          {/* <div className="flex items-center gap-2 sm:gap-3">
            <motion.span
              className="text-xs sm:text-sm bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 px-2.5 sm:px-3 py-1.5 rounded-full font-medium flex items-center gap-1.5 sm:gap-2"
              animate={{ opacity: [0.7, 1, 0.7] }}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="hidden sm:inline">Live</span>
            </motion.span>
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="p-2 sm:p-2.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-50 shadow-sm"
              title="Refresh data"
            >
              <RefreshCcw
                className={`w-4 h-4 text-gray-600 dark:text-gray-400 ${
                  isFetching ? "animate-spin" : ""
                }`}
              />
            </button>
          </div> */}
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
            <p className="text-sm text-gray-500 dark:text-gray-400">Loading dashboard...</p>
          </div>
        )}

        {/* ERROR STATE */}
        {isError && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row items-start gap-3">
              <div className="p-2 bg-red-100 dark:bg-red-900/40 rounded-lg flex-shrink-0">
                <svg className="w-5 h-5 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-red-800 dark:text-red-300 mb-1 text-sm sm:text-base">
                  Error Loading Dashboard
                </h3>
                <p className="text-xs sm:text-sm text-red-600 dark:text-red-400">
                  Failed to load dashboard data. Please try again.
                </p>
                <button
                  onClick={() => refetch()}
                  className="mt-2 text-xs sm:text-sm font-medium text-red-700 dark:text-red-400 hover:underline"
                >
                  Retry
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DASHBOARD CONTENT */}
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
                  <span className="text-gray-900 dark:text-gray-100">Exchange Rates</span>
                </h2>
                {showRates ? (
                  <ChevronUp className="w-5 h-5 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                )}
              </button>

              {showRates && overview?.per_country && (
                <div className="p-4 sm:p-6 pt-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  {Object.entries(overview.per_country).map(([country, data], idx) => (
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
                        <span className="text-xs bg-emerald-600 text-white px-2 py-0.5 sm:py-1 rounded-full font-medium">
                          {data.summary?.total_requests || 0}
                        </span>
                      </div>
                      
                      
                      <div className="space-y-1 text-sm">
                        <p className="text-gray-700 dark:text-gray-300 flex justify-between">
                          <span className="text-gray-500 dark:text-gray-400"> 
                            <span className="font-bold">Market: {data.rates?.market_rate || "N/A"} <span className="text-emerald-200">|</span> Remar: {data.rates?.remar_rate || "N/A"}</span>
                          </span>
                        </p>

                        <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium pt-1 border-t border-emerald-200 dark:border-emerald-800">
                          Spread: {data.rates?.spread || "N/A"}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* RECENT REQUESTS PLACEHOLDER */}
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4 sm:p-6 shadow-sm">
              <h2 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 flex items-center gap-2">
                <span className="text-xl sm:text-2xl">📋</span>
                <span className="text-gray-900 dark:text-gray-100">Recent Payment Requests</span>
              </h2>
              <div className="text-center py-8 sm:py-12 text-gray-500 dark:text-gray-400">
                <p className="text-sm sm:text-base">Recent requests section</p>
                <p className="text-xs sm:text-sm mt-1 opacity-75">Coming soon</p>
              </div>
            </div>

            {/* ANALYTICS PLACEHOLDER */}
            <div>
              <h2 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 text-gray-900 dark:text-gray-100">
                Analytics
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 sm:p-8 flex flex-col items-center justify-center shadow-sm">
                  <BarChart3 className="w-10 h-10 sm:w-12 sm:h-12 text-emerald-600 dark:text-emerald-400 mb-2 sm:mb-3" />
                  <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 font-medium text-center">
                    Request Trends
                  </p>
                  <p className="text-xs text-gray-400 mt-1">Coming soon</p>
                </div>
                <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 sm:p-8 flex flex-col items-center justify-center shadow-sm">
                  <PieChart className="w-10 h-10 sm:w-12 sm:h-12 text-emerald-600 dark:text-emerald-400 mb-2 sm:mb-3" />
                  <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 font-medium text-center">
                    Status Distribution
                  </p>
                  <p className="text-xs text-gray-400 mt-1">Coming soon</p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}