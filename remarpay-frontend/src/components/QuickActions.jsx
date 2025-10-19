// src/components/QuickActions.jsx
import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PlusCircle, History } from "lucide-react";

const QuickActions = () => {
  const navigate = useNavigate();

  const actions = [
    {
      label: "New Payment Request",
      icon: PlusCircle,
      color: "from-green-500 to-emerald-600",
      shadow: "shadow-green-300/40",
      onClick: () => navigate("/cashier/new-request"),
    },
    {
      label: "View History",
      icon: History,
      color: "from-yellow-500 to-amber-600",
      shadow: "shadow-amber-300/40",
      onClick: () => navigate("/cashier/history"),
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="p-5 rounded-2xl shadow-md bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800"
    >
      <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-3">
        Quick Actions
      </h2>

      <div className="flex flex-col sm:flex-row gap-3">
        {actions.map((action, i) => (
          <button
            key={i}
            onClick={action.onClick}
            className={`flex items-center justify-center gap-2 px-5 py-3 w-full sm:w-auto 
              text-white font-medium rounded-xl 
              bg-gradient-to-r ${action.color} 
              hover:opacity-90 active:scale-95 
              transition-all duration-200 shadow-md ${action.shadow}
              focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 dark:focus:ring-green-400`}
          >
            {React.createElement(action.icon, { size: 18 })}
            {action.label}
          </button>
        ))}
      </div>
    </motion.div>
  );
};

export default QuickActions;
