import React, { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "../../api/axios";
import DashboardCard from "../../components/DashboardCard";
import {
  FaCalendarAlt,
  FaChevronDown,
} from "react-icons/fa";
import dayjs from "dayjs";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import AgentCharts from "./AgentCharts";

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
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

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

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle quick range selection
  const handleQuickRange = (selected) => {
    setRange(selected);
    setCustomRange({ start: "", end: "" });
    setIsDropdownOpen(false);
  };

  // Handle custom range change - auto-apply when both dates selected
  const handleCustomRangeChange = (field, value) => {
    const newRange = { ...customRange, [field]: value };
    setCustomRange(newRange);
    
    // Auto-apply when both dates are selected
    if (newRange.start && newRange.end) {
      setRange("custom");
    }
  };

  // Get label for dropdown button
  const getFilterLabel = () => {
    if (range === "week") return "This Week";
    if (range === "month") return "This Month";
    if (range === "all") return "All Time";
    if (range === "custom" && customRange.start && customRange.end) {
      return `${dayjs(customRange.start).format("MMM D")} - ${dayjs(customRange.end).format("MMM D, YYYY")}`;
    }
    return "Select Range";
  };

  // Handle loading states AFTER all hooks
  if (isLoading || loadingRecent) {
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
      {/* === Header with Filter Dropdown === */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-xl md:text-2xl font-semibold dark:text-white">
          Agent Dashboard
        </h2>

        {/* Filter Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
          >
            <FaCalendarAlt className="text-green-600" />
            <span className="font-medium">{getFilterLabel()}</span>
            <FaChevronDown className={`text-sm transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50">
              <div className="p-4 space-y-4">
                {/* Quick Range Buttons */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">
                    QUICK SELECT
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => handleQuickRange("week")}
                      className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        range === "week"
                          ? "bg-green-600 text-white"
                          : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                      }`}
                    >
                      Week
                    </button>
                    <button
                      onClick={() => handleQuickRange("month")}
                      className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        range === "month"
                          ? "bg-green-600 text-white"
                          : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                      }`}
                    >
                      Month
                    </button>
                    <button
                      onClick={() => handleQuickRange("all")}
                      className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        range === "all"
                          ? "bg-green-600 text-white"
                          : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                      }`}
                    >
                      All Time
                    </button>
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-gray-200 dark:border-gray-700"></div>

                {/* Custom Date Range */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">
                    CUSTOM RANGE
                  </label>
                  <div className="space-y-2">
                    <div>
                      <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                        From
                      </label>
                      <input
                        type="date"
                        value={customRange.start}
                        onChange={(e) => handleCustomRangeChange("start", e.target.value)}
                        className="w-full border border-gray-300 dark:border-gray-600 rounded-md p-2 text-sm bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                        To
                      </label>
                      <input
                        type="date"
                        value={customRange.end}
                        onChange={(e) => handleCustomRangeChange("end", e.target.value)}
                        className="w-full border border-gray-300 dark:border-gray-600 rounded-md p-2 text-sm bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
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

        {/* Second row: stacked (2 cards) */}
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

      {/* === Charts Section === */}
      <div className="mt-8">
        <AgentCharts />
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
            <p>No recent assigned requests to display.</p>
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