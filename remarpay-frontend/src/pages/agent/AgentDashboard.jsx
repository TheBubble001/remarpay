// src/pages/agent/AgentDashboard.jsx
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import api from "../../api/axios";

const BRAND = { green: "#014421", gold: "#D4AF37" };

export default function AgentDashboard() {
  // === 1️⃣ Agent Overview Data ===
  const overviewQ = useQuery({
    queryKey: ["agentOverview"],
    queryFn: async () => {
      const { data } = await api.get("/payments/agent/overview/");
      return data;
    },
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });

  // === 2️⃣ Other Quick Counts ===
  const assignedQ = useQuery({
    queryKey: ["assignedRequests"],
    queryFn: async () => {
      const { data } = await api.get(`/payments/agent/requests/?page=1`);
      return data;
    },
    staleTime: 1000 * 60,
  });

  const paidQ = useQuery({
    queryKey: ["agentPaid"],
    queryFn: async () => {
      const { data } = await api.get(`/payments/search/?is_paid=true&page=1`);
      return data;
    },
    staleTime: 1000 * 60,
  });

  const cancelledQ = useQuery({
    queryKey: ["agentCancelled"],
    queryFn: async () => {
      const { data } = await api.get(`/payments/search/?is_cancelled=true&page=1`);
      return data;
    },
    staleTime: 1000 * 60,
  });

  // === 3️⃣ Extract Overview Data ===
  const overview = overviewQ.data;
  const summary = overview?.summary || {};
  const financials = overview?.financials || {};

  const assignedCount = assignedQ.data?.count ?? 0;
  const paidCount = paidQ.data?.count ?? 0;
  const cancelledCount = cancelledQ.data?.count ?? 0;

  const recent = assignedQ.data?.results?.slice(0, 5) ?? [];

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 mx-auto space-y-6">
      {/* === Agent Overview Summary === */}
      <section className="bg-white dark:bg-gray-900 rounded-xl shadow p-4">
        {overviewQ.isLoading ? (
          <p className="text-gray-500 text-center py-6">Loading overview...</p>
        ) : overviewQ.isError ? (
          <p className="text-red-500 text-center py-6">
            Failed to load overview.
          </p>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">
                  {overview?.country} | Summary
                </h2>
                <p className="text-sm text-gray-500">
                  Market Rate: {overview?.market_rate} | Remar Rate:{" "}
                  <span className="font-medium">{overview?.remar_rate}</span>
                </p>
              </div>
              <div className="text-sm text-gray-400 mt-2 sm:mt-0">
                Range: {overview?.filters?.range ?? "all"}
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Card title="Total Requests" value={summary.total_requests} color={BRAND.green} />
              <Card title="Pending" value={summary.pending} color="#F59E0B" />
              <Card title="Confirmed" value={summary.confirmed} color="#16A34A" />
              <Card title="Cancelled" value={summary.cancelled} color="#DC2626" />
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Card title="Total Sent (Dinar)" value={financials.total_sent_dinar} color={BRAND.gold} />
              <Card title="Total Converted" value={financials.total_converted} color={BRAND.green} />
              <Card
                title={`Profit (${financials.profit_margin_percent ?? 0}% margin)`}
                value={financials.total_profit_dinar}
                color="#16A34A"
              />
            </div>
          </>
        )}
      </section>

      {/* === Assigned / Paid / Cancelled Cards === */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card title="Assigned (Pending)" value={assignedCount} color={BRAND.green} />
        <Card title="Paid by You" value={paidCount} color="#16A34A" />
        <Card title="Cancelled" value={cancelledCount} color="#DC2626" />
      </div>

      {/* === Recent Assigned Requests === */}
      <section className="bg-white dark:bg-gray-900 rounded-xl p-4 shadow">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Recent Assigned Requests</h2>
          <Link
            to="/dashboard/agent/pending"
            className="text-sm text-indigo-600 hover:underline"
          >
            View all
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="py-8 text-center text-gray-500">
            No recent assigned requests.
          </div>
        ) : (
          <ul className="space-y-3">
            {recent.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between bg-gray-50 dark:bg-gray-800 px-3 py-2 rounded"
              >
                <div>
                  <div className="text-sm font-medium">
                    {r.receiver_name || r.nita_office || "—"}
                  </div>
                  <div className="text-xs text-gray-500">
                    {new Date(r.created_at).toLocaleString()}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">
                    {Number(r.deposit_amount_dinar).toLocaleString()} Dinar
                  </div>
                  <div className="text-xs text-gray-500">
                    {r.is_paid ? "Paid" : "Pending"}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Card({ title, value, color = "#014421" }) {
  return (
    <div
      className="rounded-xl p-4 shadow bg-gray-50 dark:bg-gray-800 flex flex-col justify-between"
    >
      <div className="text-xs text-gray-500">{title}</div>
      <div
        className="text-2xl font-bold"
        style={{ color }}
      >
        {value !== undefined && value !== null ? value.toLocaleString() : "—"}
      </div>
    </div>
  );
}
