// src/pages/cashier/components/QuickActions.jsx
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { FaPlusCircle, FaHistory } from "react-icons/fa";

export default function QuickActions() {
  const navigate = useNavigate();

  const actions = [
    {
      title: "New Payment Request",
      icon: <FaPlusCircle className="text-2xl sm:text-3xl text-white" />,
      bg: "bg-green-600 hover:bg-green-700",
      action: () => navigate("/cashier/new-request"),
    },
    {
      title: "View Transaction History",
      icon: <FaHistory className="text-2xl sm:text-3xl text-white" />,
      bg: "bg-yellow-600 hover:bg-yellow-700",
      action: () => navigate("/cashier/history"),
    },
  ];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 sm:p-6">
      <h2 className="text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-100 mb-3">
        Quick Actions
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {actions.map((item, i) => (
          <motion.button
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            onClick={item.action}
            className={`flex items-center justify-center gap-3 p-3 sm:p-4 text-white font-medium rounded-lg shadow-md ${item.bg} transition transform hover:scale-[1.02] active:scale-[0.98]`}
          >
            {item.icon}
            <span className="text-sm sm:text-base">{item.title}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
