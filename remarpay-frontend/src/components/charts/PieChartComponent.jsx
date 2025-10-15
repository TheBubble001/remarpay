// src/components/charts/PieChartComponent.jsx
import React, { useMemo, useCallback, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  Tooltip,
  Sector,
} from "recharts";

/**
 * PieChartComponent
 * - Displays proportional data (e.g., status distribution, profit ratio, etc.)
 * - Fully reusable and matches LineChart/BarChart styling.
 * - Includes hover effects, animations, and interactive features.
 * 
 * Props:
 *  - data: Array of objects, e.g. [{ name: 'Pending', value: 10 }]
 *  - colors: Array of colors (auto loops if fewer than data items)
 *  - titleKey: Key for item labels (default: "name")
 *  - valueKey: Key for numeric values (default: "value")
 *  - showPercent: Boolean - show percentage labels inside slices (default: true)
 *  - innerRadius: inner radius for donut look (default: 60)
 *  - outerRadius: outer radius (default: 100)
 *  - height: Number - chart height in pixels (default: 320)
 *  - showActiveShape: Boolean - expand slice on hover (default: true)
 *  - formatValue: Function - custom value formatter (optional)
 */
const PieChartComponent = ({
  data = [],
  colors = ["#10b981", "#f59e0b", "#ef4444", "#3b82f6", "#8b5cf6", "#ec4899"],
  titleKey = "name",
  valueKey = "value",
  showPercent = true,
  innerRadius = 60,
  outerRadius = 100,
  height = 320,
  showActiveShape = true,
  formatValue,
}) => {
  const [activeIndex, setActiveIndex] = useState(null);

  // ✅ Memoize data to avoid unnecessary recalculations
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    // Calculate total for percentage calculations
    const total = data.reduce((sum, item) => sum + (item[valueKey] || 0), 0);
    
    return data.map((item, index) => ({
      ...item,
      fill: colors[index % colors.length],
      percentage: total > 0 ? ((item[valueKey] || 0) / total) * 100 : 0,
    }));
  }, [data, colors, valueKey]);

  // Memoized value formatter
  const defaultFormatValue = useCallback((value) => {
    if (typeof value !== "number") return value;
    return value.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  }, []);

  const valueFormatter = formatValue || defaultFormatValue;

  // 🎨 Enhanced Custom Tooltip with percentage
  const CustomTooltip = useCallback(({ active, payload }) => {
    if (!active || !payload || payload.length === 0) return null;
    const item = payload[0].payload;
    const name = item[titleKey];
    const value = item[valueKey];
    const percentage = item.percentage;

    return (
      <div className="bg-gray-900 border border-gray-700 rounded-lg p-3 shadow-lg min-w-[140px]">
        <div className="flex items-center gap-2 mb-2">
          <span
            className="w-3 h-3 rounded-full flex-shrink-0"
            style={{ backgroundColor: item.fill }}
          />
          <p className="text-yellow-400 font-semibold text-sm">{name}</p>
        </div>
        <div className="space-y-1">
          <p className="text-gray-200 text-sm">
            <span className="text-gray-400">Value:</span>{" "}
            <span className="font-semibold text-white">{valueFormatter(value)}</span>
          </p>
          <p className="text-gray-200 text-sm">
            <span className="text-gray-400">Share:</span>{" "}
            <span className="font-semibold text-white">{percentage.toFixed(1)}%</span>
          </p>
        </div>
      </div>
    );
  }, [titleKey, valueKey, valueFormatter]);

  // 🎯 Active shape renderer for hover effect
  const renderActiveShape = useCallback((props) => {
    const {
      cx, cy, innerRadius, outerRadius, startAngle, endAngle,
      fill, payload, percent
    } = props;

    return (
      <g>
        <Sector
          cx={cx}
          cy={cy}
          innerRadius={innerRadius}
          outerRadius={outerRadius + 10}
          startAngle={startAngle}
          endAngle={endAngle}
          fill={fill}
          style={{ filter: "drop-shadow(0 4px 6px rgba(0, 0, 0, 0.3))" }}
        />
        <Sector
          cx={cx}
          cy={cy}
          startAngle={startAngle}
          endAngle={endAngle}
          innerRadius={outerRadius + 12}
          outerRadius={outerRadius + 16}
          fill={fill}
          opacity={0.3}
        />
        {showPercent && (
          <text
            x={cx}
            y={cy}
            dy={-10}
            textAnchor="middle"
            className="fill-gray-700 dark:fill-gray-200 font-semibold text-lg"
          >
            {payload[titleKey]}
          </text>
        )}
        {showPercent && (
          <text
            x={cx}
            y={cy}
            dy={15}
            textAnchor="middle"
            className="fill-gray-600 dark:fill-gray-300 text-2xl font-bold"
          >
            {`${(percent * 100).toFixed(1)}%`}
          </text>
        )}
      </g>
    );
  }, [titleKey, showPercent]);

  // 🧠 Label rendering for non-active slices
  const renderLabel = useCallback(({ name, percent, cx, cy, midAngle, innerRadius, outerRadius }) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    // Only show label if percentage is significant (>5%)
    if (percent < 0.05) return null;

    return (
      <text
        x={x}
        y={y}
        className="fill-white text-xs font-semibold"
        textAnchor={x > cx ? "start" : "end"}
        dominantBaseline="central"
        style={{ 
          textShadow: "0 1px 2px rgba(0,0,0,0.8)",
          pointerEvents: "none"
        }}
      >
        {showPercent ? `${(percent * 100).toFixed(0)}%` : name}
      </text>
    );
  }, [showPercent]);

  // Mouse event handlers
  const onPieEnter = useCallback((_, index) => {
    setActiveIndex(index);
  }, []);

  const onPieLeave = useCallback(() => {
    setActiveIndex(null);
  }, []);

  // 🩶 Handle empty data
  if (!chartData || chartData.length === 0) {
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
          <circle cx="12" cy="12" r="10" strokeWidth="2" />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 6v6l4 2"
          />
        </svg>
        <p className="text-sm">No data available for the selected period</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Tooltip content={<CustomTooltip />} />
        <Legend 
          wrapperStyle={{ paddingTop: "20px" }}
          iconType="circle"
          iconSize={10}
        />
        <Pie
          data={chartData}
          dataKey={valueKey}
          nameKey={titleKey}
          cx="50%"
          cy="50%"
          innerRadius={innerRadius}
          outerRadius={outerRadius}
          paddingAngle={2}
          labelLine={false}
          label={!showActiveShape ? renderLabel : false}
          activeIndex={showActiveShape ? activeIndex : undefined}
          activeShape={showActiveShape ? renderActiveShape : undefined}
          onMouseEnter={showActiveShape ? onPieEnter : undefined}
          onMouseLeave={showActiveShape ? onPieLeave : undefined}
          animationBegin={0}
          animationDuration={800}
          animationEasing="ease-out"
        >
          {chartData.map((entry, index) => (
            <Cell
              key={`cell-${entry[titleKey]}-${index}`}
              fill={entry.fill}
              className="transition-opacity duration-300 hover:opacity-90 cursor-pointer"
              style={{
                filter: activeIndex === index && showActiveShape 
                  ? "brightness(1.1)" 
                  : "none"
              }}
            />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
};

export default React.memo(PieChartComponent);