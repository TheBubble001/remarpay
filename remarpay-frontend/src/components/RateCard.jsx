// src/components/RateCard.jsx
import React, { useEffect, useState } from "react";
import axios from "../api/axios";
import { motion } from "framer-motion";
import { Globe, DollarSign } from "lucide-react";

const RateCard = () => {
  const [rateInfo, setRateInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [country, setCountry] = useState(null);

  useEffect(() => {
    // Attempt to fetch user data from localStorage
    const userData = localStorage.getItem("userData");
    if (userData) {
      const parsed = JSON.parse(userData);
      setCountry(parsed.assigned_country || parsed.current_country);
    }
  }, []);

  useEffect(() => {
    if (!country) return;

    const fetchRate = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`/api/rates/latest/${country}/`);
        setRateInfo(response.data);
      } catch (error) {
        console.error("Failed to fetch rate info:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRate();
  }, [country]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="p-5 rounded-2xl shadow-md bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 flex flex-col justify-between"
    >
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
          <Globe size={20} className="text-green-600" />
          Current Market Rate
        </h2>
      </div>

      {loading ? (
        <p className="text-gray-500 dark:text-gray-400 text-sm">Loading...</p>
      ) : rateInfo ? (
        <div className="space-y-2">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            <span className="font-semibold">Country:</span>{" "}
            {rateInfo.country.charAt(0).toUpperCase() + rateInfo.country.slice(1)}
          </p>
          <p className="text-sm text-gray-700 dark:text-gray-300">
            <span className="font-semibold">Currency:</span>{" "}
            {rateInfo.currency_code}
          </p>

          <div className="flex items-center justify-between mt-3">
            <div className="flex items-center gap-2">
              <DollarSign size={16} className="text-emerald-500" />
              <span className="font-medium text-gray-700 dark:text-gray-200">
                Market Rate:
              </span>
            </div>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              {rateInfo.market_rate}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <DollarSign size={16} className="text-yellow-500" />
              <span className="font-medium text-gray-700 dark:text-gray-200">
                Remar Rate:
              </span>
            </div>
            <span className="text-yellow-600 dark:text-yellow-400 font-semibold">
              {rateInfo.remar_rate}
            </span>
          </div>
        </div>
      ) : (
        <p className="text-red-500 text-sm">No rate info available.</p>
      )}
    </motion.div>
  );
};

export default RateCard;
