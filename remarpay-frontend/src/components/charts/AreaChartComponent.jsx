// src/components/charts/AreaChartComponent.jsx
import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

/**
 * AreaChartComponent
 * - Displays smooth, filled trend lines for cumulative metrics or comparisons.
 * - Matches styling with other chart components (dark mode, gradients, empty state).
 * 
 * Props:
 *  - data: Array of objects (e.g., [{ date, value1, value2 }])
 *  - dataKeys: Array of keys to plot (e.g., ['profit_dinar', 'total_converted'])
 *  - colors: Array of base colors (used for gradient fill)
 *  - labels: Array of labels for the legend
 *  - smooth: Boolean - if true, applies 'monotone' interpolation
 *  - showGradient: Boolean - enables gradient fills under lines
 */
const AreaChartComponent = ({
  data,
  dataKeys,
  colors,
  labels,
  smooth = true,
  showGradient = true,
}) => {
  // ✅ Memoize formatted data for performance
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];
    return data.map((item) => ({
      ...item,
      displayDate: new Date(item.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
    }));
  }, [data]);

  // 🧠 Custom Tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload || payload.length === 0) return null;

    return (
      <div className="bg-gray-800 dark:bg-gray-900 border border-gray-700 rounded-lg p-3 shadow-lg">
        <p className="text-yellow-400 font-semibold mb-2 text-sm">{label}</p>
        {payload.map((entry, i) => (
          <p key={i} className="text-sm" style={{ color: entry.color }}>
            {entry.name}:{" "}
            {typeof entry.value === "number"
              ? entry.value.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })
              : entry.value}
          </p>
        ))}
      </div>
    );
  };

  // 🎨 Gradient definitions
  const renderGradients = () => {
    if (!showGradient) return null;
    return (
      <defs>
        {colors.map((color, i) => (
          <linearGradient key={i} id={`areaGradient-${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.8} />
            <stop offset="95%" stopColor={color} stopOpacity={0.2} />
          </linearGradient>
        ))}
      </defs>
    );
  };

  // 🩶 Handle no data
  if (!chartData || chartData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-80 text-gray-500 dark:text-gray-400">
        <svg
          className="w-16 h-16 mb-3 opacity-50"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 15s3-3 9-3 9 3 9 3V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 19h18"
          />
        </svg>
        <p className="text-sm">No data available for the selected period</p>
      </div>
    );
  }

  // ✅ Main chart render
  return (
    <ResponsiveContainer width="100%" height={320}>
      <AreaChart
        data={chartData}
        margin={{ top: 15, right: 30, left: 10, bottom: 5 }}
      >
        {renderGradients()}

        <CartesianGrid
          strokeDasharray="3 3"
          strokeOpacity={0.3}
          className="dark:stroke-gray-700"
          vertical={false}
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
        <Legend wrapperStyle={{ paddingTop: "20px" }} />

        {dataKeys.map((key, i) => (
          <Area
            key={key}
            type={smooth ? "monotone" : "linear"}
            dataKey={key}
            stroke={colors[i]}
            fillOpacity={1}
            fill={`url(#areaGradient-${i})`}
            strokeWidth={2.5}
            name={labels[i]}
            activeDot={{ r: 5 }}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
};

export default AreaChartComponent;
