// src/pages/manager/ManagerDashboard.jsx
import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import DashboardCard from "../../components/DashboardCard";
import {
  FaUsers,
  FaFileInvoiceDollar,
  FaClock,
  FaCheckCircle,
  FaDollarSign,
} from "react-icons/fa";

/**
 * Manager Dashboard
 * - Summary: reuses /payments/manager/overview/ EXACTLY like ManagerAnalytics.jsx
 * - Users: reuses /accounts/list/ (paginated results)
 * - Recent transactions: reuses /payments/manager/activities/?limit=5
 *
 * Recent transactions endpoint returns a nested shape:
 *  { count, next, previous, results: { results: [ ...transactions ], total_count, grouped: [] } }
 * so we safely extract transactions from data?.results?.results
 */

/* fetch overview (same as analytics) */
const fetchOverview = async (params = {}) => {
  const { data } = await api.get("/payments/manager/overview/", { params });
  return data;
};

/* fetch users (paginated) */
const fetchUsers = async () => {
  const { data } = await api.get("/accounts/list/");
  return data; // data.count and data.results
};

/* fetch recent activities (All Transactions) */
const fetchActivities = async (params = {}) => {
  // build query similarly to your All Transactions page; here we enforce limit=5
  const q = { limit: 5, ...params };
  const { data } = await api.get("/payments/manager/activities/", { params: q });
  return data;
};

export default function ManagerDashboard() {
  const navigate = useNavigate();

  // Overview summary for transaction cards (same query key and fn style as Analytics)
  const { data: overview, isLoading: overviewLoading, isError: overviewError } = useQuery({
    queryKey: ["managerOverview", {}],
    queryFn: () => fetchOverview(),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  // Users list to compute totals
  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ["usersList"],
    queryFn: fetchUsers,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  // Recent activities (All Transactions) — we only need top 5
  const { data: activitiesData, isLoading: activitiesLoading } = useQuery({
    queryKey: ["managerActivities", { limit: 5 }],
    queryFn: () => fetchActivities({ limit: 5 }),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  // === Users counts (exact mapping for /accounts/list/ paginated response) ===
  const users = usersData?.results ?? [];
  const totalUsers = usersData?.count ?? 0;
  const totalCashiers = users.filter((u) => u.role === "cashier").length;
  const totalAgents = users.filter((u) => u.role === "agent").length;
  const totalManagers = users.filter((u) => u.role === "manager").length;

  // === Summary exactly like ManagerAnalytics.jsx (no guessing) ===
  const summary = overview?.summary ?? {
    total_requests: 0,
    paid: 0,
    pending: 0,
    cancelled: 0,
  };

  const txnTotal = summary.total_requests ?? 0;
  const txnCompleted = summary.paid ?? 0;
  const txnPending = summary.pending ?? 0;
  const txnCancelled = summary.cancelled ?? 0;
  const txnAmount = overview?.total_amount ?? 0;
  const currency = overview?.currency ?? "";

  // === Cards (uses your DashboardCard) ===
  const cards = [
    {
      title: "Total Users",
      value: totalUsers,
      icon: <FaUsers />,
      color: "#0f766e",
      index: 0,
    },
    {
      title: "Total Requests",
      value: txnTotal,
      icon: <FaFileInvoiceDollar />,
      color: "#1e3a8a",
      index: 1,
    },
    {
      title: "Pending",
      value: txnPending,
      icon: <FaClock />,
      color: "#b45309",
      index: 2,
    },
    {
      title: "Paid",
      value: txnCompleted,
      icon: <FaCheckCircle />,
      color: "#16a34a",
      index: 3,
    },
    {
      title: "Total Amount",
      value: txnAmount,
      currency,
      icon: <FaDollarSign />,
      color: "#065f46",
      index: 4,
    },
  ];

  const loading = overviewLoading || usersLoading || activitiesLoading;

  // === Recent transactions extraction (handles nested results.results) ===
  const recentTransactions = useMemo(() => {
    if (!activitiesData) return [];
    // The API returns `data.results` which itself contains `.results` array per your sample
    const maybeNested = activitiesData.results;
    if (!maybeNested) return [];
    if (Array.isArray(maybeNested)) {
      // some endpoints might return results as array directly
      return maybeNested.slice(0, 5);
    }
    // otherwise expect object containing .results array
    const inner = maybeNested.results ?? [];
    return Array.isArray(inner) ? inner.slice(0, 5) : [];
  }, [activitiesData]);

  // Helper to format date string safely
  const fmtDate = (iso) => {
    try {
      return iso ? new Date(iso).toLocaleString() : "—";
    } catch {
      return "—";
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Manager Dashboard</h1>
          <p className="text-sm text-gray-500">
            Overview and recent activity across your assigned countries.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/dashboard/cashier/new-request")}
            className="px-4 py-2 rounded bg-green-600 text-white hover:bg-green-700"
          >
            New Payment
          </button>
          <button
            onClick={() => navigate("/dashboard/manager/users")}
            className="px-4 py-2 rounded border hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Manage Users
          </button>
          <button
            onClick={() => navigate("/dashboard/manager/transactions")}
            className="px-4 py-2 rounded border hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            View All Transactions
          </button>
        </div>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((c) => (
          <DashboardCard
            key={c.title}
            title={c.title}
            value={loading ? "—" : c.value}
            icon={c.icon}
            color={c.color}
            index={c.index}
            currency={c.currency}
            tooltip={c.title}
          />
        ))}
      </div>

      {/* Recent transactions — style A (same feel as Analytics) */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Recent Transactions</h2>
          <div className="text-sm text-gray-500">
            {loading ? "Loading…" : `${recentTransactions.length} shown`}
          </div>
        </div>

        {loading ? (
          <div className="p-6 text-center">Loading dashboard…</div>
        ) : recentTransactions.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            No recent transactions available.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold">Receiver / Cashier</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold">Country</th>
                </tr>
              </thead>

              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {recentTransactions.map((t, i) => {
                  const id = t.id ?? `row-${i}`;
                  const cashier = t.cashier ?? "—";
                  const amount = t.amount ?? 0;
                  const status = (t.status ?? "unknown").toString();
                  const date = t.created_at ?? t.created ?? t.createdAt ?? "";
                  const country = t.country ?? "—";
                  const dateStr = fmtDate(date);

                  const statusClass =
                    status.toLowerCase().includes("pend")
                      ? "bg-yellow-100 text-yellow-700"
                      : status.toLowerCase().includes("paid") ||
                        status.toLowerCase().includes("succ") ||
                        status.toLowerCase().includes("complete")
                      ? "bg-green-100 text-green-700"
                      : status.toLowerCase().includes("cancel")
                      ? "bg-red-100 text-red-700"
                      : "bg-gray-100 text-gray-700";

                  return (
                    <tr key={id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium">{cashier}</div>
                      </td>
                      <td className="px-4 py-3">{Number(amount).toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <span className={`text-sm px-2 py-1 rounded ${statusClass}`}>
                          {status}
                        </span>
                      </td>
                      <td className="px-4 py-3">{dateStr}</td>
                      <td className="px-4 py-3 capitalize">{country}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Error handling */}
      {overviewError && (
        <div className="text-center text-sm text-red-600 dark:text-red-400 mt-4">
          Failed to load overview. Try refreshing the page.
        </div>
      )}
    </div>
  );
}
