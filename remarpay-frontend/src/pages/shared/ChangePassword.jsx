import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { FaLock, FaEye, FaEyeSlash } from "react-icons/fa";

export default function ChangePassword() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Handle form inputs
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Submit handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    // Validation
    if (!form.current_password || !form.new_password || !form.confirm_password) {
      setErrorMsg("All fields are required.");
      return;
    }

    if (form.new_password !== form.confirm_password) {
      setErrorMsg("New passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem("access");
      const API_BASE = import.meta.env.VITE_API_BASE_URL;

      const response = await axios.put(
        `${API_BASE}/accounts/change-password/`,
        {
          current_password: form.current_password,
          new_password: form.new_password,
          confirm_password: form.confirm_password,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data.message) {
        setSuccessMsg("✅ Password updated successfully!");
        setTimeout(() => navigate("/dashboard/profile"), 2000);
      }
    } catch (error) {
      console.error(error);
      if (error.response?.data) {
        const data = error.response.data;
        if (typeof data === "object") {
          const firstKey = Object.keys(data)[0];
          setErrorMsg(`${firstKey}: ${data[firstKey]}`);
        } else {
          setErrorMsg(data);
        }
      } else {
        setErrorMsg("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto bg-white dark:bg-gray-800 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="h-28 bg-gradient-to-r from-[#D4AF37] to-[#F4D03F] flex items-center justify-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Change Password
          </h2>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {errorMsg && (
            <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-3 rounded-md text-sm text-center">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 p-3 rounded-md text-sm text-center">
              {successMsg}
            </div>
          )}

          {/* Current Password */}
          <div>
            <label className="flex items-center text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
              <FaLock className="mr-2 text-[#D4AF37]" /> Current Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="current_password"
                autoComplete="current-password"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
                value={form.current_password}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[#D4AF37] focus:border-[#D4AF37] transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-gray-500 dark:text-gray-300"
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div>
            <label className="flex items-center text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
              <FaLock className="mr-2 text-[#D4AF37]" /> New Password
            </label>
            <input
              type="password"
              name="new_password"
              autoComplete="new-password"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
              value={form.new_password}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[#D4AF37] focus:border-[#D4AF37] transition-all"
            />
          </div>

          {/* Confirm Password */}
          <div>
            <label className="flex items-center text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
              <FaLock className="mr-2 text-[#D4AF37]" /> Confirm New Password
            </label>
            <input
              type="password"
              name="confirm_password"
              autoComplete="new-password"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
              value={form.confirm_password}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[#D4AF37] focus:border-[#D4AF37] transition-all"
            />
            {form.confirm_password && (
              <p
                className={`text-sm mt-1 ${
                  form.new_password === form.confirm_password
                    ? "text-green-600 dark:text-green-400"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                {form.new_password === form.confirm_password
                  ? "✅ Passwords match"
                  : "❌ Passwords do not match"}
              </p>
            )}
          </div>

          {/* Submit Buttons */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#D4AF37] hover:bg-[#C19B2B] text-white font-semibold rounded-xl transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
          >
            {loading ? "Saving..." : "Update Password"}
          </button>

          <button
            type="button"
            onClick={() => navigate("/dashboard/profile")}
            className="w-full py-3 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-xl font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-all duration-200"
          >
            Cancel
          </button>
        </form>
      </div>
    </div>
  );
}
