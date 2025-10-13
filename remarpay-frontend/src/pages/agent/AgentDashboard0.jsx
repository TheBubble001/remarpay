import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "../../api/axios";
import DashboardCard from "../../components/DashboardCard";
import {
  FaMoneyBillWave,
  FaExchangeAlt,
  FaChartLine,
  FaClipboardList,
  FaClock,
  FaCheckCircle,
  FaTimesCircle,
  FaPercentage,
} from "react-icons/fa";
import dayjs from "dayjs";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";

// Fetch Agent Overview
const fetchAgentOverview = async (range, startDate, endDate) => {
  const params = { range };
  if (startDate && endDate) {
    params.start_date = startDate;
    params.end_date = endDate;
  }

  const { data } = await axios.get("/payments/agent/overview/", { params });
  return data;
};

export default function AgentDashboard() {
  const [range, setRange] = useState("all");
  const [customRange, setCustomRange] = useState({
    start: "",
    end: "",
  });

  // === ALL HOOKS MUST BE AT THE TOP ===
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["agentOverview", range, customRange],
    queryFn: () =>
      fetchAgentOverview(
        range,
        customRange.start || null,
        customRange.end || null
      ),
  });

  // === FETCH OVERVIEW DATA ===
  const { data: overview, isLoading: loadingOverview } = useQuery({
    queryKey: ["agentOverview"],
    queryFn: async () => {
      const res = await axios.get("/payments/agent/overview/");
      return res.data;
    },
    staleTime: 1000 * 60,
    refetchOnWindowFocus: false,
  });

  // === FETCH RECENT ASSIGNED REQUESTS ===
  const { data: recentData, isLoading: loadingRecent } = useQuery({
    queryKey: ["recentAssignedRequests"],
    queryFn: async () => {
      const res = await axios.get("/payments/agent/requests/?is_paid=false&page=1");
      return res.data?.results?.slice(0, 5) ?? [];
    },
    staleTime: 1000 * 60,
    refetchOnWindowFocus: false,
  });

  // NOW handle callbacks (these are fine here)
  const handleQuickRange = (selected) => {
    setRange(selected);
    setCustomRange({ start: "", end: "" });
    refetch();
  };

  const handleCustomRange = () => {
    if (customRange.start && customRange.end) {
      setRange("custom");
      refetch();
    }
  };

  // Handle loading states AFTER all hooks
  if (isLoading || loadingOverview || loadingRecent) {
    return (
      <div className="flex justify-center items-center h-[80vh] text-gray-500 dark:text-gray-400">
        Loading overview...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex justify-center items-center h-[80vh] text-red-500">
        Failed to load data.
      </div>
    );
  }

  const summary = data?.summary || {};
  const financials = data?.financials || {};
  const recent = recentData ?? [];

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* === Date Range Controls === */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-xl md:text-2xl font-semibold dark:text-white">
          Agent Dashboard
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleQuickRange("week")}
            className={`px-3 py-1 rounded-md text-sm font-medium ${
              range === "week"
                ? "bg-green-700 text-white"
                : "bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
            }`}
          >
            This Week
          </button>
          <button
            onClick={() => handleQuickRange("month")}
            className={`px-3 py-1 rounded-md text-sm font-medium ${
              range === "month"
                ? "bg-green-700 text-white"
                : "bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
            }`}
          >
            This Month
          </button>
          <button
            onClick={() => handleQuickRange("all")}
            className={`px-3 py-1 rounded-md text-sm font-medium ${
              range === "all"
                ? "bg-green-700 text-white"
                : "bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      {/* === Manual Date Range Picker === */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="date"
          value={customRange.start}
          onChange={(e) =>
            setCustomRange((prev) => ({ ...prev, start: e.target.value }))
          }
          className="border rounded-md p-2 dark:bg-gray-900 dark:border-gray-700"
        />
        <span className="text-gray-600 dark:text-gray-400">to</span>
        <input
          type="date"
          value={customRange.end}
          onChange={(e) =>
            setCustomRange((prev) => ({ ...prev, end: e.target.value }))
          }
          className="border rounded-md p-2 dark:bg-gray-900 dark:border-gray-700"
        />
        <button
          onClick={handleCustomRange}
          className="px-4 py-2 bg-green-700 text-white rounded-md hover:bg-green-800 transition-colors"
        >
          Apply
        </button>
      </div>

      {/* Overview Summary Cards */}
      <div className="mt-6 space-y-4">       
        {/* ─── First row: 6 cards in responsive grid ─── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          <DashboardCard
            title="Total Requests"
            value={summary?.total_requests}
            icon="📦"
            color="#0ea5e9"
            index={0}
          />
          <DashboardCard
            title="Pending"
            value={summary?.pending}
            icon="⏳"
            color="#facc15"
            index={1}
          />
          <DashboardCard
            title="Confirmed"
            value={summary?.confirmed}
            icon="✅"
            color="#16a34a"
            index={2}
          />
          <DashboardCard
            title="Cancelled"
            value={summary?.cancelled}
            icon="❌"
            color="#ef4444"
            index={3}
          />
          <DashboardCard
            title="Total Sent (Dinar)"
            value={financials?.total_sent_dinar}
            icon="💰"
            color="#22c55e"
            index={4}
          />
          <DashboardCard
            title="Total Converted"
            value={financials?.total_converted}
            icon="💱"
            color="#2563eb"
            index={5}
          />
        </div>

        {/* ─── Second row: stacked (2 cards) ─── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <DashboardCard
            title="Total Profit (Dinar)"
            value={financials?.total_profit_dinar}
            icon="💎"
            color="#d4af37"
            index={6}
          />
          <DashboardCard
            title="Profit Margin (%)"
            value={financials?.profit_margin_percent}
            icon="📈"
            color="#9333ea"
            index={7}
          />
        </div>
      </div>

      {/* === Recent Assigned Requests Section === */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg md:text-xl font-semibold dark:text-white">
            Recent Assigned Requests
          </h3>
          <Link
            to="/dashboard/agent/pending"
            className="text-sm text-indigo-600 hover:underline"
          >
            View all
          </Link>
        </div>

        <div className="rounded-lg border dark:border-gray-700 bg-white dark:bg-gray-900 p-4 text-gray-700 dark:text-gray-300">
          {recent.length === 0 ? (
            <p>No recent assigned requests to display 😂.</p>
          ) : (
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              <AnimatePresence>
                {recent.map((req) => (
                  <motion.li
                    key={req.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3 }}
                    className="flex items-center justify-between py-3 px-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  >
                    <div>
                      <div className="font-medium text-sm md:text-base">
                        {req.receiver_name || req.nita_office || "—"}
                      </div>
                      <div className="text-xs text-gray-500">
                        {dayjs(req.created_at).format("MMM D, YYYY h:mm A")}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-sm md:text-base">
                        {Number(req.deposit_amount_dinar).toLocaleString()} Dinar
                      </div>
                      <div
                        className={`text-xs ${
                          req.is_paid
                            ? "text-green-600 dark:text-green-400"
                            : "text-yellow-600 dark:text-yellow-400"
                        }`}
                      >
                        {req.is_paid ? "Paid" : "Pending"}
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}