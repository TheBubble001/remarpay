// src/pages/agent/AgentCharts.jsx
import React from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "../../api/axios";
import ChartCard from "../../components/charts/ChartCard";
import LineChartComponent from "../../components/charts/LineChartComponent";

const AgentCharts = () => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["agent-overview"],
    queryFn: async () => {
      const res = await axios.get("/payments/agent/overview/");
      return res.data;
    },
  });

  if (isLoading)
    return (
      <div className="text-center text-gray-500 dark:text-gray-400">
        Loading charts...
      </div>
    );

  if (isError)
    return (
      <div className="text-center text-red-500 dark:text-red-400">
        Failed to load chart data.
      </div>
    );

  const trendData = data?.trend || [];

  return (
    <div className="space-y-6">
      <ChartCard title="Profit & Conversion Trend">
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
