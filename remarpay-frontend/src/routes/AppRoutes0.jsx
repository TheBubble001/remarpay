import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

// Public pages
import Login from "../pages/auth/Login";

// Protected components
import ProtectedRoute from "../components/common/ProtectedRoute";
import DashboardLayout from "../layouts/DashboardLayout";
import Dashboard from "../pages/dashboard/Dashboard";
import Profile from "../pages/shared/Profile";
import EditProfile from "../pages/shared/EditProfile";
import ChangePassword from "../pages/shared/ChangePassword";

// Cashier pages
import NewRequest from "../pages/cashier/NewRequest";
import Receipt from "../pages/dashboard/Receipt";
import CashierHistory from "../pages/cashier/CashierHistory";

// Agent pages
import AssignedRequests from "../pages/agent/AssignedRequests";
import AgentDashboard from "../pages/agent/AgentDashboard";
import AgentHistory from "../pages/agent/AgentHistory";

// Manger pages
import ManagerAllTransactions from "../pages/manager/AllTransactions";
import ManagerRates from "../pages/manager/ManagerRates";
import ManagerAnalytics from "../pages/manager/ManagerAnalytics";
import UsersPage from "../pages/manager/UsersPage";

// Fallback
import NotFound from "../pages/shared/NotFound";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Route */}
      <Route path="/login" element={<Login />} />

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<Dashboard />} />

          <Route path="/dashboard/profile" element={<Profile />} />
          <Route path="/dashboard/profile/edit" element={<EditProfile />} />
          <Route path="/dashboard/change-password" element={<ChangePassword />} />
          
          <Route path="cashier/new-request" element={<NewRequest />} />
          <Route path="/dashboard/receipt/:id" element={<Receipt />} />
          <Route path="cashier/history" element={<CashierHistory />} />

          {/* Agent Routes */}
          <Route path="/dashboard/agent/pending" element={<AssignedRequests />} />
          <Route path="/dashboard/agent" element={<AgentDashboard />} />
          <Route path="/dashboard/agent/history" element={<AgentHistory />} />

          <Route path="/dashboard/manager/transactions" element={<ManagerAllTransactions />} />
          <Route path="/dashboard/manager/rates" element={<ManagerRates />} />
          <Route path="/dashboard/manager/analytics" element={<ManagerAnalytics />} />
          <Route path="/dashboard/manager/users" element={<UsersPage />} />
        </Route>
      </Route>

      {/* Redirect root to login */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

