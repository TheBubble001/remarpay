import React, { useEffect, useState } from "react";
import api from "../../api/axios";
import { FaEye, FaRedoAlt } from "react-icons/fa";
import { useQueryClient } from "@tanstack/react-query";

const AgentHistory = () => {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ count: 0, next: null, previous: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const qc = useQueryClient();

  // 🟢 Prefetch receipt for smoother navigation
  const handlePrefetchReceipt = async (id) => {
    if (!id) return;
    await qc.prefetchQuery({
      queryKey: ["receipt", id],
      queryFn: async () => {
        const res = await api.get(`/payments/receipt/${id}/`);
        return res.data;
      },
      staleTime: 60 * 1000, // 1 minute
    });
  };

  // 🟢 Fetch agent confirmed history
  const fetchHistory = async (url = "/payments/agent/confirmed-requests/") => {
    setLoading(true);
    setError("");

    try {
      const access = localStorage.getItem("access");
      const headers = access ? { Authorization: `Bearer ${access}` } : {};
      const { data } = await api.get(url, { headers });

      // Handle both paginated and direct array responses
      if (Array.isArray(data.results)) {
        setRows(data.results);
        setMeta({
          count: data.count || 0,
          next: data.next,
          previous: data.previous,
        });
      } else if (Array.isArray(data)) {
        setRows(data);
        setMeta({ count: data.length, next: null, previous: null });
      } else {
        setRows([]);
        setMeta({ count: 0, next: null, previous: null });
      }
    } catch (err) {
      console.error("❌ Error fetching agent history:", err);
      const status = err?.response?.status;
      const msg =
        status === 401
          ? "Unauthorized. Please log in again."
          : status === 403
          ? "Access denied. Check your role or assigned country."
          : status === 404
          ? "No history data found."
          : "Failed to load agent history. Please try again later.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  return (
    <div className="p-4 md:p-6 text-[#033a44] dark:text-[#e6be8a]">
      <h1 className="text-2xl font-bold mb-6 text-center">
        Agent Payment History
      </h1>

      {/* Error Message */}
      {error && (
        <div className="text-red-600 bg-red-50 dark:bg-red-900/30 p-3 rounded mb-4 text-center">
          {error}
        </div>
      )}

      {/* Loading / Empty / Table */}
      {loading ? (
        <p className="text-center text-gray-500">Loading history...</p>
      ) : rows.length === 0 ? (
        <p className="text-center text-gray-500">No confirmed payments yet.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full border border-[#D4AF37] rounded-lg overflow-hidden text-sm">
              <thead className="bg-[#033a44] text-[#e6be8a] font-sans">
                <tr>
                  <th className="px-3 py-2 text-left">Ref ID</th>
                  <th className="px-3 py-2 text-left">Receiver</th>
                  <th className="px-3 py-2 text-left">Amount</th>
                  <th className="px-3 py-2 text-left">Country</th>
                  <th className="px-3 py-2 text-left">Paid At</th>
                  <th className="px-3 py-2 text-center">Actions</th>
                </tr>
              </thead>

              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.id}
                    className="border-t border-[#D4AF37] hover:bg-[#f9f9f9] dark:hover:bg-[#033a44]/40 transition-colors"
                  >
                    <td className="px-3 py-2">#{r.id}</td>
                    <td className="px-3 py-2">{r.receiver_name}</td>
                    <td className="px-3 py-2">
                      {r.converted_amount?.toLocaleString()}{" "}
                      {r.country === "nigeria" ? "NGN" : "XAF"}
                    </td>
                    <td className="px-3 py-2 capitalize">{r.country}</td>
                    <td className="px-3 py-2 text-xs opacity-80">
                      {r.paid_at ? new Date(r.paid_at).toLocaleString() : "—"}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <a
                        href={`/dashboard/receipt/${r.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-[#033a44] text-[#e6be8a] rounded hover:bg-green-950 transition"
                        onMouseEnter={() => handlePrefetchReceipt(r.id)}
                        onFocus={() => handlePrefetchReceipt(r.id)}
                        onClick={() =>
                          qc.setQueryData(["receipt", r.id], (prev) => prev || r)
                        }
                      >
                        <FaEye className="text-xs" /> View
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex justify-between items-center mt-4">
            <button
              onClick={() => fetchHistory(meta.previous)}
              disabled={!meta.previous}
              className={`px-3 py-1 rounded text-sm border transition ${
                meta.previous
                  ? "border-[#014421] text-[#014421] hover:bg-[#014421] hover:text-white"
                  : "border-gray-300 text-gray-400 cursor-not-allowed"
              }`}
            >
              <FaRedoAlt className="inline-block rotate-180 mr-1" /> Prev
            </button>

            <p className="text-xs text-gray-500">
              {rows.length} / {meta.count} results
            </p>

            <button
              onClick={() => fetchHistory(meta.next)}
              disabled={!meta.next}
              className={`px-3 py-1 rounded text-sm border transition ${
                meta.next
                  ? "border-[#014421] text-[#014421] hover:bg-[#014421] hover:text-white"
                  : "border-gray-300 text-gray-400 cursor-not-allowed"
              }`}
            >
              Next <FaRedoAlt className="inline-block ml-1" />
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default AgentHistory;
