// src/pages/cashier/components/RecentPayments.jsx
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FaEye, FaTimes } from "react-icons/fa";
import axios from "../../../api/axios";

export default function RecentPayments() {
  const [recentPayments, setRecentPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 🔹 Fetch recent payments (latest 5–10)
    const fetchRecentPayments = async () => {
      try {
        const response = await axios.get("/payments/recent/"); // example endpoint
        setRecentPayments(response.data || []);
      } catch (error) {
        console.error("Failed to load recent payments:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRecentPayments();
  }, []);

  // 🔸 For demo (temporary placeholder until backend is ready)
  const demoData = [
    {
      id: 1,
      client_name: "John Doe",
      receiver_country: "Cameroon",
      amount: "45000",
      status: "Pending",
      date: "2025-10-17",
    },
    {
      id: 2,
      client_name: "Jane Smith",
      receiver_country: "Nigeria",
      amount: "78000",
      status: "Successful",
      date: "2025-10-16",
    },
    {
      id: 3,
      client_name: "Samuel Okoro",
      receiver_country: "Niger",
      amount: "25000",
      status: "Cancelled",
      date: "2025-10-15",
    },
  ];

  const data = recentPayments.length > 0 ? recentPayments : demoData;

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case "successful":
        return "text-green-600 bg-green-100 dark:bg-green-800/40 dark:text-green-300";
      case "pending":
        return "text-yellow-600 bg-yellow-100 dark:bg-yellow-800/40 dark:text-yellow-300";
      case "cancelled":
        return "text-red-600 bg-red-100 dark:bg-red-800/40 dark:text-red-300";
      default:
        return "text-gray-600 bg-gray-100 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 sm:p-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-100">
          Recent Payment Requests
        </h2>
        <button className="text-sm text-green-700 dark:text-green-400 hover:underline">
          View All
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">Loading...</p>
      ) : data.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          No recent payment requests found.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200">
              <tr>
                <th className="px-3 py-2">Client</th>
                <th className="px-3 py-2">Country</th>
                <th className="px-3 py-2">Amount</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((req, index) => (
                <motion.tr
                  key={req.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40"
                >
                  <td className="px-3 py-2">{req.client_name}</td>
                  <td className="px-3 py-2">{req.receiver_country}</td>
                  <td className="px-3 py-2 font-medium text-gray-800 dark:text-gray-200">
                    ₦{parseFloat(req.amount).toLocaleString()}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                        req.status
                      )}`}
                    >
                      {req.status}
                    </span>
                  </td>
                  <td className="px-3 py-2">{req.date}</td>
                  <td className="px-3 py-2 text-center">
                    <div className="flex items-center justify-center gap-3">
                      <button
                        title="View Receipt"
                        className="text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300 transition"
                      >
                        <FaEye />
                      </button>
                      <button
                        title="Cancel Payment"
                        className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 transition"
                      >
                        <FaTimes />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}