// src/components/charts/ChartCard.jsx
import React from "react";

/**
 * ChartCard.jsx
 * A reusable container for any chart component.
 * Provides consistent styling, padding, and optional header.
 */
const ChartCard = ({ title, children }) => {
  return (
    <div
      className="w-full bg-white dark:bg-gray-900 shadow-md rounded-2xl p-4 sm:p-6 transition-all duration-300 hover:shadow-lg"
    >
      {title && (
        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">
          {title}
        </h3>
      )}
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
};

export default ChartCard;
