// src/pages/cashier/CashierDashboard.jsx
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ClipboardList,
  Clock,
  CheckCircle,
  XCircle,
  Calendar,
} from "lucide-react";
import DashboardCard from "../../components/DashboardCard";
import axios from "../../api/axios";
import RateCard from "../../components/RateCard";
import QuickActions from "../../components/QuickActions";

const CashierDashboard = () => {
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    success: 0,
    cancelled: 0,
    today: 0,
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const res = await axios.get("/api/payment-requests/");
        const data = res.data;

        setStats({
          total: data.length,
          pending: data.filter((r) => r.status === "pending").length,
          success: data.filter((r) => r.is_paid === true).length,
          cancelled: data.filter((r) => r.status === "cancelled").length,
          today: data.filter(
            (r) =>
              new Date(r.created_at).toDateString() ===
              new Date().toDateString()
          ).length,
        });
      } catch (err) {
        console.error("Error fetching dashboard stats:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const summaryCards = [
    {
      title: "Total Requests",
      value: loading ? "..." : stats.total,
      icon: <ClipboardList className="w-5 h-5 text-emerald-600" />,
      color: "#10B981", // Emerald
    },
    {
      title: "Pending Payments",
      value: loading ? "..." : stats.pending,
      icon: <Clock className="w-5 h-5 text-yellow-500" />,
      color: "#F59E0B", // Amber
    },
    {
      title: "Successful",
      value: loading ? "..." : stats.success,
      icon: <CheckCircle className="w-5 h-5 text-green-500" />,
      color: "#22C55E", // Green
    },
    {
      title: "Cancelled",
      value: loading ? "..." : stats.cancelled,
      icon: <XCircle className="w-5 h-5 text-red-500" />,
      color: "#EF4444", // Red
    },
    {
      title: "Today’s Requests",
      value: loading ? "..." : stats.today,
      icon: <Calendar className="w-5 h-5 text-blue-500" />,
      color: "#3B82F6", // Blue
    },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Page Title */}
      <motion.h1
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-2xl font-bold text-gray-900 dark:text-white"
      >
        Cashier Dashboard
      </motion.h1>

      {/* Header Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {summaryCards.map((card, index) => (
          <DashboardCard
            key={index}
            title={card.title}
            value={card.value}
            icon={card.icon} // ✅ now an element, not a component reference
            color={card.color}
            index={index}
          />
        ))}
      </div>

      {/* Rate Info + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RateCard />
        <QuickActions />
      </div>
    </div>
  );
};

export default CashierDashboard;
