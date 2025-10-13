// src/components/DashboardCard.jsx
import { motion } from "framer-motion";

export default function DashboardCard({ title, value, icon, color, index = 0 }) {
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
        delay: index * 0.1, // staggering effect
        ease: "easeOut",
      }}
      whileHover={{
        scale: 1.03,
        y: -3,
        boxShadow: `0 6px 16px ${color}60`,
        transition: { duration: 0.2 },
      }}
      className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-lg shadow-sm px-3 py-2 sm:px-4 sm:py-3 transform transition-all"
      style={{
        boxShadow: `0 2px 4px rgba(0,0,0,0.05)`,
      }}
    >
      <div>
        <div className="text-[0.8rem] sm:text-xs text-gray-500 dark:text-gray-400">
          {title}
        </div>
        <div className="text-lg sm:text-xl font-bold" style={{ color }}>
          {formattedValue}
        </div>
      </div>
      <div className="text-xl sm:text-2xl opacity-0" style={{ color }}>
        {icon}
      </div>
    </motion.div>
  );
}
