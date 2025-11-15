// src/layouts/DashboardLayout.jsx
import React, { useState, useRef, useEffect } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import remarLogo from "/logo.jpg";
import { FaUserCircle, FaUser, FaLock, FaSignOutAlt, FaEnvelope, FaPhone, FaMapMarkerAlt } from "react-icons/fa";

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  const username = localStorage.getItem("userName") || "User";
  const role = localStorage.getItem("userRole") || "guest";

  const BRAND = {
    green: "#041c05ff",
    gold: "#D4AF37",
  };

  const roleNavs = {
    cashier: [
      { name: "Home", to: "/dashboard" },
      { name: "New Request", to: "/dashboard/cashier/new-request" },
      { name: "Order History", to: "/dashboard/cashier/history" },
    ],
    agent: [
      { name: "Home", to: "/dashboard" },
      { name: "Pending Payments", to: "/dashboard/agent/pending" },
      { name: "Payment History", to: "/dashboard/agent/history" },
    ],
    manager: [
      { name: "Home", to: "/dashboard" },
      { name: "All Transactions", to: "/dashboard/manager/transactions" },
      { name: "Manage Users", to: "/dashboard/manager/users" },
      { name: "Rates", to: "/dashboard/manager/rates" },
      { name: "Analytics", to: "/dashboard/manager/analytics" },
    ],
    "tech-admin": [
      { name: "Home", to: "/dashboard" },
      { name: "System Settings", to: "/dashboard/admin/settings" },
      { name: "User Control", to: "/dashboard/admin/users" },
    ],
  };

  const navItems = roleNavs[role] || [];

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userName");
    window.location.href = "/login";
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative min-h-screen bg-white dark:bg-gray-900 text-black dark:text-white">
      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-64 bg-[#041c05ff] shadow-lg transition-transform duration-300 ease-in-out
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="p-4 border-b border-white/20 flex justify-between items-center">
          <img src={remarLogo} alt="RemarPay Logo" className="h-10" />
          <button
            className="text-white"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            ✖
          </button>
        </div>

        <nav className="mt-6 space-y-1 px-2">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="
                block px-4 py-2 rounded 
                text-white 
                hover:bg-[#D4AF37] hover:text-black
                transition-colors
              "
              onClick={() => setSidebarOpen(false)}
            >
              {item.name}
            </Link>
          ))}
        </nav>
      </aside>

      {/* Backdrop overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black bg-opacity-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main layout */}
      <div className="flex flex-col min-h-screen">
        {/* Topbar */}
        <header
          className="flex items-center justify-between px-6 py-4 text-white shadow z-30"
          style={{ backgroundColor: BRAND.green }}
        >
          {/* Left: Logo + Sidebar Toggle */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="text-2xl text-white hover:text-gray-200 transition-colors"
              aria-label="Toggle sidebar"
            >
              ☰
            </button>
            <img src={remarLogo} alt="Logo" className="h-8" />
          </div>

          {/* Right: User name + Profile dropdown */}
          <div
            className="flex items-center gap-3 sm:gap-4 relative"
            ref={dropdownRef}
          >
            <span className="font-medium text-sm sm:text-base tracking-wide text-white">
              {username}
            </span>

            <button
              onClick={() => setDropdownOpen((prev) => !prev)}
              className="focus:outline-none"
              aria-label="Open profile menu"
            >
              <FaUserCircle
                size={28}
                className="text-[#D4AF37] hover:opacity-90 transition-opacity"
              />
            </button>

            {dropdownOpen && (
              <div className="
                absolute right-0 top-12 w-48 
                bg-white dark:bg-gray-800 
                rounded-lg shadow-lg 
                border border-gray-200 dark:border-gray-700 
                py-2
              ">
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate("/dashboard/profile");
                  }}
                  className="
                    w-full flex items-center gap-2 px-4 py-2 text-sm
                    text-gray-700 dark:text-gray-200
                    hover:bg-gray-100 dark:hover:bg-gray-700
                    transition-colors
                  "
                >
                  <FaUser size={14} className="text-gray-500 dark:text-gray-300" />
                  View Profile
                </button>

                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate("/dashboard/change-password");
                  }}
                  className="
                    w-full flex items-center gap-2 px-4 py-2 text-sm
                    text-gray-700 dark:text-gray-200
                    hover:bg-gray-100 dark:hover:bg-gray-700
                    transition-colors
                  "
                >
                  <FaLock size={14} className="text-gray-500 dark:text-gray-300" />
                  Change Password
                </button>

                <div className="border-t border-gray-200 dark:border-gray-700 my-1" />

                <button
                  onClick={handleLogout}
                  className="
                    w-full flex items-center gap-2 px-4 py-2 text-sm 
                    text-red-600 dark:text-red-400 
                    hover:bg-red-50 dark:hover:bg-red-900/30 
                    transition-colors
                  "
                >
                  <FaSignOutAlt size={14} />
                  Logout
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Scrollable content */}
        <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900 transition-colors">
          <div className="min-h-[calc(100vh-theme(spacing.20))] p-6">
            <div className="max-w-6xl mx-auto">
              <Outlet />
            </div>
          </div>

          {/* Footer */}
          <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 mt-12">
            <div className="max-w-6xl mx-auto px-6 py-8">

              {/* Bottom Bar */}
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  © {new Date().getFullYear()} RemarX. All rights reserved.
                </p>
                <div className="flex items-center gap-6">
                  <button className="text-sm text-gray-600 dark:text-gray-400 hover:text-[#D4AF37] transition-colors">
                    Privacy Policy
                  </button>
                  <button className="text-sm text-gray-600 dark:text-gray-400 hover:text-[#D4AF37] transition-colors">
                    Terms of Service
                  </button>
                </div>
              </div>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}