// src/components/DashboardCard.jsx
import { motion } from "framer-motion";
import { Tooltip } from "react-tooltip"; // optional if you use react-tooltip

export default function DashboardCard({
  title,
  value,
  icon,
  color = "#16a34a",
  index = 0,
  currency = "",
  tooltip = "",
}) {
  const formattedValue =
    typeof value === "number"
      ? value.toLocaleString(undefined, { maximumFractionDigits: 2 })
      : value ?? "0";

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        delay: index * 0.1,
        ease: "easeOut",
      }}
      whileHover={{
        scale: 1.03,
        y: -3,
        boxShadow: `0 6px 16px ${color}40`,
        transition: { duration: 0.2 },
      }}
      className="relative flex items-center justify-between bg-white dark:bg-gray-800 rounded-xl shadow-sm px-4 py-3 sm:px-5 sm:py-4 transition-all border border-gray-100 dark:border-gray-700"
      data-tooltip-id={tooltip ? `tip-${index}` : undefined}
    >
      {/* Left section: title & value */}
      <div className="min-w-0">
        <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 truncate">
          {title}
        </div>
        <div
          className="text-lg sm:text-xl font-bold truncate"
          style={{ color }}
        >
          {formattedValue}{" "}
          <span className="text-gray-500 dark:text-gray-400 text-xs font-medium">
            {currency}
          </span>
        </div>
      </div>

      {/* Right section: icon */}
      <div
        className="text-2xl sm:text-3xl opacity-80 flex-shrink-0"
        style={{ color }}
      >
        {icon}
      </div>

      {/* Tooltip (optional) */}
      {tooltip && <Tooltip id={`tip-${index}`} place="top" content={tooltip} />}
    </motion.div>
  );
}
