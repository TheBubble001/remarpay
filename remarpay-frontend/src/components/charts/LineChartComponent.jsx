// src/components/charts/LineChartComponent.jsx
import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const LineChartComponent = ({ data, dataKeys, colors, labels }) => {
  // Memoize formatted data to prevent unnecessary recalculations
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    return data.map(item => ({
      ...item,
      // Format date for better display
      displayDate: new Date(item.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
      })
    }));
  }, [data]);

  // Custom tooltip for better formatting
  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload || payload.length === 0) return null;

    return (
      <div className="bg-gray-800 dark:bg-gray-900 border border-gray-700 rounded-lg p-3 shadow-lg">
        <p className="text-yellow-400 font-semibold mb-2">{label}</p>
        {payload.map((entry, index) => (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            {entry.name}: {entry.value.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
            })}
          </p>
        ))}
      </div>
    );
  };

  // Handle empty data
  if (!chartData || chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-80 text-gray-500 dark:text-gray-400">
        No data available for the selected period
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={320}>
      <LineChart 
        data={chartData} 
        margin={{ top: 15, right: 30, left: 10, bottom: 5 }}
      >
        <CartesianGrid 
          strokeDasharray="3 3" 
          strokeOpacity={0.3}
          className="dark:stroke-gray-700" 
        />
        <XAxis 
          dataKey="displayDate" 
          tick={{ fill: "#9ca3af", fontSize: 12 }}
          tickMargin={10}
        />
        <YAxis 
          tick={{ fill: "#9ca3af", fontSize: 12 }}
          tickMargin={10}
          tickFormatter={(value) => value.toLocaleString()}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend 
          wrapperStyle={{ paddingTop: "20px" }}
          iconType="line"
        />
        {dataKeys.map((key, i) => (
          <Line
            key={key}
            type="monotone"
            dataKey={key}
            stroke={colors[i]}
            strokeWidth={2.5}
            dot={{ r: 4, strokeWidth: 2 }}
            activeDot={{ r: 6, strokeWidth: 0 }}
            name={labels[i]}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
};

export default LineChartComponent;
