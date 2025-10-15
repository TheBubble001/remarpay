// src/pages/agent/AgentCharts.jsx
import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "../../api/axios";
import ChartCard from "../../components/charts/ChartCard";
import LineChartComponent from "../../components/charts/LineChartComponent";

const AgentCharts = () => {
  const [dateRange, setDateRange] = useState("month");

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["agent-overview", dateRange],
    queryFn: async () => {
      const res = await axios.get("/payments/agent/overview/", {
        params: { range: dateRange }
      });
      return res.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
  });

  const trendData = data?.trend || [];

  const filterOptions = [
    { value: "day", label: "Last 24 Hours" },
    { value: "week", label: "Last 7 Days" },
    { value: "month", label: "Last 30 Days" },
    { value: "year", label: "Last Year" },
    { value: "all", label: "All Time" },
  ];

  return (
    <div className="space-y-6">
      {/* Date Range Filter */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
          Performance Analytics
        </h2>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600 dark:text-gray-400">
            Period:
          </label>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          >
            {filterOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Chart Card */}
      <ChartCard
        title="Profit & Conversion Trend"
        isLoading={isLoading}
        error={isError ? error?.message || "Failed to load chart data" : null}
      >
        <LineChartComponent
          data={trendData}
          dataKeys={["total_converted", "profit_dinar"]}
          colors={["#10b981", "#facc15"]}
          labels={["Total Converted", "Profit (Dinar)"]}
        />
      </ChartCard>
    </div>
  );
};

export default AgentCharts;
