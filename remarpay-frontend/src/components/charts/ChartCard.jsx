// src/components/charts/ChartCard.jsx
import React from "react";

/**
 * ChartCard Component
 * - Wrapper for all charts with loading, error, and responsive states.
 * - Fully reusable for any chart type.
 */
const ChartCard = ({
  title,
  children,
  isLoading = false,
  error = null,
  height = "h-80", // Flexible chart height (tailwind class)
}) => {
  return (
    <div className="w-full bg-white dark:bg-gray-900 shadow-md rounded-2xl p-4 sm:p-6 transition-all duration-300 hover:shadow-lg">
      {/* Header */}
      {title && (
        <header>
          <h3
            className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3"
            aria-label={`${title} Chart`}
          >
            {title}
          </h3>
        </header>
      )}

      {/* Chart Content Area */}
      <div className={`overflow-x-auto transition-opacity duration-300 ${height}`}>
        {isLoading ? (
          // Loading skeleton
          <div className="flex items-center justify-center h-full">
            <div className="animate-pulse space-y-4 w-full">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
            </div>
          </div>
        ) : error ? (
          // Error message
          <div
            className="flex items-center justify-center h-full text-red-500 dark:text-red-400"
            role="alert"
          >
            {typeof error === "string" ? error : "Failed to load chart data."}
          </div>
        ) : (
          // Render children (chart)
          <div className="h-full">{children}</div>
        )}
      </div>
    </div>
  );
};

export default ChartCard;
