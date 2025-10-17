// src/pages/agent/AgentDashboard.jsx
import React, { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "../../api/axios";
import DashboardCard from "../../components/DashboardCard";
import {
  FaCalendarAlt,
  FaChevronDown,
  FaGlobeAmericas,
  FaMoneyBillWave,
  FaExchangeAlt,
  FaSync,
} from "react-icons/fa";
import dayjs from "dayjs";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import AgentCharts from "./AgentCharts";

// Decode JWT payload to get email
function getEmailFromAccessToken() {
  try {
    const token = localStorage.getItem("access");
    if (!token) return null;
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const payload = parts[1];
    const b64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(b64)
        .split("")
        .map(function (c) {
          return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
        })
        .join("")
    );
    const obj = JSON.parse(jsonPayload);
    return obj?.email || null;
  } catch (e) {
    return null;
  }
}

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
  const [customRange, setCustomRange] = useState({ start: "", end: "" });
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const tokenEmail = getEmailFromAccessToken();
  const storedUserName = localStorage.getItem("userName") || null;

  // Agent Overview
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["agentOverview", range, customRange],
    queryFn: () =>
      fetchAgentOverview(
        range,
        customRange.start || null,
        customRange.end || null
      ),
    staleTime: 60000,
  });

  // Recent Assigned Requests
  const { data: recentData, isLoading: loadingRecent } = useQuery({
    queryKey: ["recentAssignedRequests"],
    queryFn: async () => {
      const res = await axios.get("/payments/agent/requests/?is_paid=false&page=1");
      return res.data?.results?.slice(0, 5) ?? [];
    },
    staleTime: 60000,
    refetchOnWindowFocus: false,
  });

  // Fetch accounts list for assigned country
  const { data: usersList } = useQuery({
    queryKey: ["accountsList"],
    queryFn: async () => {
      const res = await axios.get("/accounts/list/");
      return res.data;
    },
    staleTime: 600000,
    refetchOnWindowFocus: false,
  });

  // Derive assigned country
  let assignedCountry = null;
  let matchedUser = null;
  if (usersList?.results && Array.isArray(usersList.results)) {
    if (tokenEmail) {
      matchedUser = usersList.results.find(
        (u) => u.email && u.email.toLowerCase() === tokenEmail.toLowerCase()
      );
    }
    if (!matchedUser && storedUserName) {
      matchedUser = usersList.results.find(
        (u) => u.name && u.name.toLowerCase() === storedUserName.toLowerCase()
      );
    }
    if (matchedUser) {
      assignedCountry = matchedUser.assigned_country;
    }
  }

  // Fetch latest rate for assigned country
  const { data: latestRate } = useQuery({
    queryKey: ["latestRate", assignedCountry],
    queryFn: async () => {
      const res = await axios.get(`/rates/latest/${assignedCountry}/`);
      return res.data;
    },
    enabled: !!assignedCountry,
    staleTime: 300000,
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

  // Handle custom range change
  const handleCustomRangeChange = (field, value) => {
    const newRange = { ...customRange, [field]: value };
    setCustomRange(newRange);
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

  // Loading state
  if (isLoading || loadingRecent) {
    return (
      <div className="flex flex-col justify-center items-center h-[80vh] text-gray-500 dark:text-gray-400">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mb-4"></div>
        <p className="text-sm">Loading your dashboard...</p>
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div className="flex flex-col justify-center items-center h-[80vh]">
        <div className="text-red-500 mb-4">
          <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p className="text-red-600 dark:text-red-400 font-semibold mb-2">Failed to load dashboard</p>
        <button
          onClick={() => refetch()}
          className="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  const summary = data?.summary || {};
  const financials = data?.financials || {};
  const recent = recentData ?? [];

  const prettyCountry = (c) => {
    if (!c) return "Unassigned";
    return String(c).charAt(0).toUpperCase() + String(c).slice(1);
  };

  const currencyByCountry = {
    nigeria: "NGN",
    niger: "XOF",
    cameroon: "XAF",
  };

  const marketRate = latestRate ? latestRate.market_rate : null;
  const remarRate = latestRate ? latestRate.remar_rate : null;
  const currencyCode = latestRate?.currency_code || currencyByCountry[assignedCountry] || "—";
  const spread = marketRate && remarRate ? (marketRate - remarRate).toFixed(2) : null;

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
          Agent Dashboard
        </h2>
        
        {/* Filter Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
          >
            <FaCalendarAlt className="text-green-600" />
            <span className="font-medium text-sm">{getFilterLabel()}</span>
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

      {/* Compact Info Cards */}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {/* Country & Currency Card */}
        <div className="flex items-center gap-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 shadow-sm">
          <FaGlobeAmericas className="text-green-600 flex-shrink-0" />
          <div>
            <div className="text-xs text-gray-500 dark:text-gray-400">Country</div>
            <div className="font-semibold text-gray-900 dark:text-gray-100">
              {prettyCountry(assignedCountry)} ({currencyCode})
            </div>
          </div>
        </div>

        {/* Exchange Rates Card */}
        <div className="flex items-center gap-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 shadow-sm">
          <FaExchangeAlt className="text-blue-600 flex-shrink-0" />
          <div>
            <div className="text-xs text-gray-500 dark:text-gray-400">Market / Remar Rate</div>
            <div className="font-semibold text-gray-900 dark:text-gray-100">
              {marketRate !== null ? Number(marketRate).toLocaleString() : "N/A"} / {remarRate !== null ? Number(remarRate).toLocaleString() : "N/A"}
              {spread && <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">(Spread: {spread})</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="space-y-4"
      >
        {/* First row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <DashboardCard title="Total Requests" value={summary?.total_requests} icon="📦" color="#0ea5e9" index={0} />
          <DashboardCard title="Pending" value={summary?.pending} icon="⏳" color="#facc15" index={1} />
          <DashboardCard title="Confirmed" value={summary?.confirmed} icon="✅" color="#16a34a" index={2} />
          <DashboardCard title="Cancelled" value={summary?.cancelled} icon="❌" color="#ef4444" index={3} />
          <DashboardCard title="Total Sent (Dinar)" value={financials?.total_sent_dinar} icon="💰" color="#22c55e" index={4} />
          <DashboardCard title="Total Converted" value={financials?.total_converted} icon="💱" color="#2563eb" index={5} />
        </div>

        {/* Second row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <DashboardCard title="Total Profit (Dinar)" value={financials?.total_profit_dinar} icon="💎" color="#d4af37" index={6} />
          <DashboardCard title="Profit Margin (%)" value={financials?.profit_margin_percent} icon="📈" color="#9333ea" index={7} />
        </div>
      </motion.div>

      {/* Charts Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
      >
        <AgentCharts />
      </motion.div>

      {/* Recent Requests */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1 }}
        className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <span className="text-2xl">📋</span>
            Recent Assigned Requests
          </h3>
          <Link
            to="/dashboard/agent/pending"
            className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors flex items-center gap-1"
          >
            View all
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📭</div>
            <p className="text-gray-500 dark:text-gray-400 font-medium">No recent assigned requests</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">New requests will appear here</p>
          </div>
        ) : (
          <ul className="space-y-3">
            <AnimatePresence>
              {recent.map((req, idx) => (
                <motion.li
                  key={req.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all border border-gray-200 dark:border-gray-700"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg">👤</span>
                      <div className="font-semibold text-gray-900 dark:text-white truncate">
                        {req.receiver_name || req.nita_office || "—"}
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2">
                      <FaCalendarAlt className="text-gray-400" />
                      {dayjs(req.created_at).format("MMM D, YYYY h:mm A")}
                    </div>
                  </div>
                  <div className="text-right ml-4">
                    <div className="font-bold text-lg text-gray-900 dark:text-white whitespace-nowrap">
                      {Number(req.deposit_amount_dinar).toLocaleString()} <span className="text-sm text-gray-500">DZD</span>
                    </div>
                    <div
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full mt-1 ${
                        req.is_paid
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                      }`}
                    >
                      {req.is_paid ? "✓ Paid" : "⏳ Pending"}
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </motion.div>
    </div>
  );
}