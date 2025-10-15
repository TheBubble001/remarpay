// src/components/charts/ChartCard.jsx
import React from "react";

const ChartCard = ({ title, children, isLoading = false, error = null }) => {
  return (
    <div className="w-full bg-white dark:bg-gray-900 shadow-md rounded-2xl p-4 sm:p-6 transition-all duration-300 hover:shadow-lg">
      {title && (
        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">
          {title}
        </h3>
      )}
      <div className="overflow-x-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-80">
            <div className="animate-pulse space-y-4 w-full">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-80 text-red-500 dark:text-red-400">
            {error}
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
};

export default ChartCard;