// src/pages/agent/AgentCharts.jsx
import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "../../api/axios";
import ChartCard from "../../components/charts/ChartCard";
import LineChartComponent from "../../components/charts/LineChartComponent";
import BarChartComponent from "../../components/charts/BarChartComponent";
import PieChartComponent from "../../components/charts/PieChartComponent";
import AreaChartComponent from "../../components/charts/AreaChartComponent";
import { RefreshCcw } from "lucide-react";

const AgentCharts = () => {
  const [dateRange, setDateRange] = useState("month");

  // Fetch data with react-query
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["agent-overview", dateRange],
    queryFn: async () => {
      const res = await axios.get("/payments/agent/overview/", {
        params: { range: dateRange },
      });
      return res.data;
    },
    staleTime: 5 * 60 * 1000, // cache for 5 minutes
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
      {/* Header & Filters */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
          Performance Analytics
        </h2>

        <div className="flex items-center gap-3">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
          >
            {filterOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {/* Manual refresh button */}
          <button
            onClick={() => refetch()}
            className="p-2 rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            title="Refresh Data"
          >
            <RefreshCcw size={16} className="text-gray-700 dark:text-gray-300" />
          </button>
        </div>
      </div>

      {/* Line Card */}
      <ChartCard
        title="Profit & Conversion Trend"
        isLoading={isLoading}
        error={isError ? error?.response?.data?.detail || error?.message : null}
      >
        {trendData.length > 0 ? (
          <LineChartComponent
            data={trendData}
            dataKeys={["total_converted", "profit_dinar"]}
            colors={["#10b981", "#facc15"]}
            labels={["Total Converted", "Profit (Dinar)"]}
          />
        ) : (
          <div className="flex items-center justify-center h-80 text-gray-500 dark:text-gray-400">
            No data available for the selected range.
          </div>
        )}
      </ChartCard>

      {/* Bar Chart */}
      <ChartCard
        title="Daily Conversion Volume"
        isLoading={isLoading}
        error={isError ? error?.message || "Failed to load chart data" : null}
      >
        <BarChartComponent
          data={trendData}
          dataKeys={["total_converted"]}
          colors={["#10b981"]}
          labels={["Total Converted"]}
        />
      </ChartCard>

      {/* Area Chart */}
      {/* <ChartCard
        title="Cumulative Profit Growth"
        isLoading={isLoading}
        error={isError ? error?.message : null}
      >
        <AreaChartComponent
          data={trendData}
          dataKeys={["total_converted", "profit_dinar"]}
          colors={["#3b82f6", "#10b981"]}
          labels={["Total Converted", "Profit (Dinar)"]}
        />
      </ChartCard> */}


      {/* Pie Chart for Request Status Breakdown */}
      <ChartCard title="Requests Status Breakdown" isLoading={isLoading} error={isError ? "Failed to load" : null}>
        <PieChartComponent
          data={[
            { name: "Pending", value: data?.summary?.pending || 0 },
            { name: "Confirmed", value: data?.summary?.confirmed || 0 },
            { name: "Cancelled", value: data?.summary?.cancelled || 0 },
          ]}
          colors={["#facc15", "#10b981", "#ef4444"]}
        />
      </ChartCard>


    </div>
  );
};

export default AgentCharts;
