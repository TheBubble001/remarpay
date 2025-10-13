// src/components/charts/LineChartComponent.jsx
import React from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

/**
 * LineChartComponent.jsx
 * Reusable Line Chart for profit/conversion trends.
 * Props:
 *  - data: Array of objects with { date, value1, value2 }
 *  - dataKeys: Array of keys to plot, e.g. ['total_converted', 'profit_dinar']
 *  - colors: Array of line colors
 *  - labels: Array of labels for legend
 */
const LineChartComponent = ({ data, dataKeys, colors, labels }) => {
  return (
    <ResponsiveContainer width="100%" height={320}>
      <LineChart data={data} margin={{ top: 15, right: 20, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} />
        <XAxis dataKey="date" tick={{ fill: "#aaa" }} />
        <YAxis tick={{ fill: "#aaa" }} />
        <Tooltip
          contentStyle={{
            backgroundColor: "#1f2937",
            borderRadius: "10px",
            color: "#fff",
          }}
          labelStyle={{ color: "#facc15" }}
        />
        {dataKeys.map((key, i) => (
          <Line
            key={key}
            type="monotone"
            dataKey={key}
            stroke={colors[i]}
            strokeWidth={2}
            dot={false}
            name={labels[i]}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
};

export default LineChartComponent;
