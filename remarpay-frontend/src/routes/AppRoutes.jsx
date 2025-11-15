import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Login from "../pages/auth/Login";

import ProtectedRoute from "../components/common/ProtectedRoute";
import DashboardLayout from "../layouts/DashboardLayout";
import Dashboard from "../pages/dashboard/Dashboard";
import Profile from "../pages/shared/Profile";
import EditProfile from "../pages/shared/EditProfile";
import ChangePassword from "../pages/shared/ChangePassword";

import NewRequest from "../pages/cashier/NewRequest";
import Receipt from "../pages/dashboard/Receipt";
import CashierHistory from "../pages/cashier/CashierHistory";

import AssignedRequests from "../pages/agent/AssignedRequests";
import AgentDashboard from "../pages/agent/AgentDashboard";
import AgentHistory from "../pages/agent/AgentHistory";

import ManagerAllTransactions from "../pages/manager/AllTransactions";
import ManagerRates from "../pages/manager/ManagerRates";
import ManagerAnalytics from "../pages/manager/ManagerAnalytics";
import UsersPage from "../pages/manager/UsersPage";

import NotFound from "../pages/shared/NotFound";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Route */}
      <Route path="/login" element={<Login />} />

      {/* Protected */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<Dashboard />} />

          {/* ⚠️ FIXED: relative paths */}
          <Route path="profile" element={<Profile />} />
          <Route path="profile/edit" element={<EditProfile />} />
          <Route path="change-password" element={<ChangePassword />} />

          {/* Cashier routes */}
          <Route path="cashier/new-request" element={<NewRequest />} />
          <Route path="receipt/:id" element={<Receipt />} />
          <Route path="cashier/history" element={<CashierHistory />} />

          {/* Agent routes */}
          <Route path="agent/pending" element={<AssignedRequests />} />
          <Route path="agent" element={<AgentDashboard />} />
          <Route path="agent/history" element={<AgentHistory />} />

          {/* Manager */}
          <Route path="manager/transactions" element={<ManagerAllTransactions />} />
          <Route path="manager/rates" element={<ManagerRates />} />
          <Route path="manager/analytics" element={<ManagerAnalytics />} />
          <Route path="manager/users" element={<UsersPage />} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/login" replace />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
