// src/components/charts/BarChartComponent.jsx
import React, { useMemo, useCallback } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  LabelList,
} from "recharts";

/**
 * BarChartComponent
 * - Reusable bar chart for grouped/single data.
 * - Includes gradient fills, hover animations, and adaptive dark mode.
 *
 * Props:
 *  - data: Array of objects (e.g., [{ date, total_converted, profit_dinar }])
 *  - dataKeys: Array of data keys to plot
 *  - colors: Array of bar colors (fallback-safe)
 *  - labels: Array of display names for the legend
 *  - stacked: Boolean — stacks bars if true
 *  - showGradient: Boolean — applies smooth gradient if true
 *  - showValues: Boolean — display value labels above bars
 *  - height: Number — chart height in pixels (default: 320)
 *  - formatValue: Function — custom value formatter (optional)
 */
const BarChartComponent = ({
  data,
  dataKeys,
  colors = ["#16a34a", "#eab308"],
  labels = [],
  stacked = false,
  showGradient = false,
  showValues = false,
  height = 320,
  formatValue,
}) => {
  // Memoized chart data to prevent redundant re-renders
  const chartData = useMemo(() => {
    if (!data?.length) return [];

    return data.map((item) => {
      const dateValue = item.date || item.displayDate || item.day;
      let displayDate = dateValue;
      try {
        const parsedDate = new Date(dateValue);
        // Check if date is valid
        if (!isNaN(parsedDate.getTime())) {
          displayDate = parsedDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          });
        }
      } catch {
        displayDate = dateValue;
      }
      return { ...item, displayDate };
    });
  }, [data]);

  // Memoized value formatter
  const defaultFormatValue = useCallback((value) => {
    if (typeof value !== "number") return value;
    return value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }, []);

  const valueFormatter = formatValue || defaultFormatValue;

  // Y-axis tick formatter - memoized for performance
  const tickFormatter = useCallback((value) => {
    if (typeof value !== "number") return value;
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
    return value.toLocaleString();
  }, []);

  // Custom Tooltip — accessible & formatted
  const CustomTooltip = useCallback(({ active, payload, label }) => {
    if (!active || !payload?.length) return null;

    return (
      <div className="bg-gray-900 border border-gray-700 rounded-lg p-3 shadow-lg min-w-[140px]">
        <p className="text-yellow-400 font-semibold mb-2 text-sm">{label}</p>
        {payload.map((entry, i) => (
          <div key={`${entry.dataKey}-${i}`} className="flex justify-between text-gray-200 text-sm mb-1 last:mb-0">
            <span className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full inline-block flex-shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              <span className="truncate">{entry.name}</span>
            </span>
            <span className="font-semibold text-white ml-3">
              {valueFormatter(entry.value)}
            </span>
          </div>
        ))}
      </div>
    );
  }, [valueFormatter]);

  // Gradient fill for smooth visuals - memoized
  const renderGradients = useMemo(() => {
    if (!showGradient) return null;
    return (
      <defs>
        {colors.map((color, i) => (
          <linearGradient key={`gradient-${i}`} id={`barGradient-${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.95} />
            <stop offset="100%" stopColor={color} stopOpacity={0.4} />
          </linearGradient>
        ))}
      </defs>
    );
  }, [showGradient, colors]);

  // Label formatter for showValues
  const labelFormatter = useCallback((val) => {
    if (typeof val !== "number") return val;
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
    if (val >= 1_000) return `${(val / 1_000).toFixed(1)}K`;
    return val.toFixed(0);
  }, []);

  // Handle empty datasets gracefully
  if (!chartData?.length) {
    return (
      <div 
        className="flex flex-col items-center justify-center text-gray-500 dark:text-gray-400"
        style={{ height: `${height}px` }}
      >
        <svg
          className="w-16 h-16 mb-3 opacity-50"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
        <p className="text-sm">No data available for this period</p>
      </div>
    );
  }

  // Render the bar chart
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={chartData}
        margin={{ top: showValues ? 20 : 10, right: 20, left: 0, bottom: 5 }}
        barGap={8}
        barCategoryGap="20%"
      >
        {renderGradients}

        <CartesianGrid 
          strokeDasharray="3 3" 
          strokeOpacity={0.2} 
          vertical={false}
          className="dark:stroke-gray-700" 
        />
        
        <XAxis
          dataKey="displayDate"
          tick={{ fill: "#9ca3af", fontSize: 12 }}
          tickMargin={10}
          axisLine={{ stroke: "#e5e7eb", strokeOpacity: 0.4 }}
        />
        
        <YAxis
          tick={{ fill: "#9ca3af", fontSize: 12 }}
          axisLine={{ stroke: "#e5e7eb", strokeOpacity: 0.4 }}
          tickMargin={10}
          tickFormatter={tickFormatter}
        />

        <Tooltip 
          content={<CustomTooltip />} 
          cursor={{ fill: "rgba(156,163,175,0.1)" }}
          animationDuration={200}
        />
        
        {/* <Legend
          wrapperStyle={{ paddingTop: "10px" }}
          iconType="circle"
          iconSize={10}
          align="center"
          verticalAlign="bottom"
        /> */}

        {dataKeys.map((key, i) => {
          const color = colors[i] || colors[0] || "#4ade80";
          const label = labels[i] || key;
          
          return (
            <Bar
              key={`bar-${key}`}
              dataKey={key}
              fill={showGradient ? `url(#barGradient-${i})` : color}
              name={label}
              radius={[8, 8, 0, 0]}
              stackId={stacked ? "stack" : undefined}
              animationDuration={800}
              animationEasing="ease-out"
              maxBarSize={90}
            >
              {/* Optional value labels */}
              {showValues && (
                <LabelList
                  dataKey={key}
                  position="top"
                  formatter={labelFormatter}
                  className="fill-gray-700 dark:fill-gray-200 text-xs font-medium"
                />
              )}
              
              {/* Hover fade effect - only for non-stacked bars */}
              {!stacked && chartData.map((_, idx) => (
                <Cell 
                  key={`cell-${key}-${idx}`} 
                  className="transition-opacity duration-200 hover:opacity-80 cursor-pointer" 
                />
              ))}
            </Bar>
          );
        })}
      </BarChart>
    </ResponsiveContainer>
  );
};

export default React.memo(BarChartComponent);