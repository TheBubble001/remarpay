// src/pages/agent/AgentDashboard.jsx
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import api from "../../api/axios";

/**
 * AgentDashboard
 * - Small summary cards for agent
 * - Uses:
 *    GET /payments/agent/requests/            -> assigned pending (paginated) -> count
 *    GET /payments/search/?is_paid=true      -> agent-scope paid (paginated) -> count
 *    GET /payments/search/?is_cancelled=true -> agent-scope cancelled -> count
 *
 * Note: server pagination applies; counts are returned in the paginated response.
 */

const BRAND = { green: "#014421", gold: "#D4AF37" };

export default function AgentDashboard() {
  // assigned pending (agent's assigned country unpaid requests)
  const assignedQ = useQuery(["assignedRequests", 1], async () => {
    const { data } = await api.get(`/payments/agent/requests/?page=1`);
    return data;
  }, { staleTime: 1000 * 60, refetchOnWindowFocus: false });

  // paid by this agent — PaymentRequestSearchView will scope it to payment_agent=request.user for agent role
  const paidQ = useQuery(["agentPaid"], async () => {
    const { data } = await api.get(`/payments/search/?is_paid=true&page=1`);
    return data;
  }, { staleTime: 1000 * 60 });

  const cancelledQ = useQuery(["agentCancelled"], async () => {
    const { data } = await api.get(`/payments/search/?is_cancelled=true&page=1`);
    return data;
  }, { staleTime: 1000 * 60 });

  const assignedCount = assignedQ.data?.count ?? 0;
  const paidCount = paidQ.data?.count ?? 0;
  const cancelledCount = cancelledQ.data?.count ?? 0;

  // recent assigned for preview
  const recent = assignedQ.data?.results?.slice(0, 5) ?? [];

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 mx-auto">
      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card title="Assigned (Pending)" value={assignedCount} color={BRAND.green} />
        <Card title="Paid by you" value={paidCount} color="#16A34A" />
        <Card title="Cancelled" value={cancelledCount} color="#DC2626" />
      </div>

      <div className="mt-6 bg-white dark:bg-gray-900 rounded-xl p-4 shadow">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Recent Assigned Requests</h2>
          <Link to="/dashboard/agent/pending" className="text-sm text-indigo-600 hover:underline">View all</Link>
        </div>

        {recent.length === 0 ? (
          <div className="py-8 text-center text-gray-500">No recent assigned requests.</div>
        ) : (
          <ul className="space-y-3">
            {recent.map((r) => (
              <li key={r.id} className="flex items-center justify-between bg-gray-50 dark:bg-gray-800 px-3 py-2 rounded">
                <div>
                  <div className="text-sm font-medium">{r.receiver_name || r.nita_office || "—"}</div>
                  <div className="text-xs text-gray-500">{new Date(r.created_at).toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">{Number(r.deposit_amount_dinar).toLocaleString()} Dinar</div>
                  <div className="text-xs text-gray-500">{r.is_paid ? "Paid" : "Pending"}</div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Card({ title, value, color = "#014421" }) {
  return (
    <div className="rounded-xl p-4 shadow flex items-center justify-between" style={{ background: "#fff" }}>
      <div>
        <div className="text-xs text-gray-500">{title}</div>
        <div className="text-2xl font-bold" style={{ color }}>{value}</div>
      </div>
      <div className="text-3xl opacity-30" style={{ color }}>●</div>
    </div>
  );
}
