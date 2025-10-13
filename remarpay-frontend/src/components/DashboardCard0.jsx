// src/components/DashboardCard.jsx
export default function DashboardCard({ title, value, icon, color }) {
  // Format large numbers with commas
  const formattedValue =
    typeof value === "number"
      ? value.toLocaleString(undefined, { maximumFractionDigits: 2 })
      : value ?? "0";

  return (
    <div
      className="
        flex items-center justify-between
        bg-white dark:bg-gray-800 rounded-lg shadow-sm
        px-3 py-2 sm:px-4 sm:py-3
        transform transition-all duration-200 ease-out
        hover:scale-[1.03] hover:shadow-lg hover:-translate-y-1
      "
      style={{
        boxShadow: `0 2px 4px rgba(0,0,0,0.05)`,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = `0 6px 16px ${color}60`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = `0 2px 4px rgba(0,0,0,0.05)`;
      }}
    >
      <div>
        <div className="text-[0.7rem] sm:text-xs text-gray-500 dark:text-gray-400">
          {title}
        </div>
        <div className="text-lg sm:text-xl font-bold" style={{ color }}>
          {formattedValue}
        </div>
      </div>
      <div className="text-xl sm:text-2xl opacity-40" style={{ color }}>
        {icon}
      </div>
    </div>
  );
}
