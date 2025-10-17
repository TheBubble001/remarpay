// src/pages/agent/AssignedRequests.jsx
import { useState, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../api/axios";
import { toast } from "react-toastify";

// Brand colors
const BRAND = {
  green: "#014421",
  gold: "#D4AF37",
};

const PAGE_SIZE = 10;

export default function AssignedRequests() {
  const [page, setPage] = useState(1);
  const [searchQ, setSearchQ] = useState("");
  const [localFilter, setLocalFilter] = useState("all");
  const errRef = useRef(null);
  const qc = useQueryClient();

  // ✅ Fetcher using your proven logic
  const fetchAssigned = async (page = 1) => {
    const access = localStorage.getItem("access");
    const url = `/payments/agent/requests/?page=${page}`;
    const res = await api.get(url, {
      headers: access ? { Authorization: `Bearer ${access}` } : {},
    });

    const data = res.data;
    if (data && Array.isArray(data.results)) {
      return data;
    } else if (Array.isArray(data)) {
      return { count: data.length, next: null, previous: null, results: data };
    } else {
      return { count: 0, next: null, previous: null, results: [] };
    }
  };

  // React Query: Assigned requests
  const {
    data: paginated,
    isLoading,
    isError,
    error,
    isFetching,
  } = useQuery({
    queryKey: ["assignedRequests", page],
    queryFn: () => fetchAssigned(page),
    // ["assignedRequests", page], () => fetchAssigned(page), {
    keepPreviousData: true,
    staleTime: 30000,
    refetchOnWindowFocus: true,
  });

  // Mutation: Confirm payment
  // Mutation: Confirm payment
  const confirmMutation = useMutation({
    mutationFn: async (id) => {
      console.log("🟦 [MutationFn] Attempting to confirm payment for ID:", id);
      return api.patch(`/payments/agent/confirm/${id}/`, { is_paid: true });
      // ⚠️ Note: not `/agent/confirm/${id}/`
    },
    onSuccess: (data) => {
      console.log("✅ [onSuccess] Payment confirmed successfully:", data);
      toast.success("Payment confirmed successfully.");
      qc.invalidateQueries(["assignedRequests"]);
    },
    onError: (err) => {
      console.error("❌ [onError] Failed to confirm payment:", err);
      toast.error("Confirmation failed. Please try again.");
    },
  });


  // Derived data
  const results = paginated?.results ?? [];
  const total = paginated?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Filter + search (client-side)
  const filtered = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return results.filter((r) => {
      if (localFilter === "pending" && (r.is_paid || r.is_cancelled)) return false;
      if (localFilter === "paid" && !r.is_paid) return false;
      if (localFilter === "cancelled" && !r.is_cancelled) return false;

      if (!q) return true;
      return (
        (r.receiver_name || "").toLowerCase().includes(q) ||
        (r.depositor_name || "").toLowerCase().includes(q) ||
        (r.depositor_phone || "").toLowerCase().includes(q) ||
        String(r.id).includes(q)
      );
    });
  }, [results, searchQ, localFilter]);

  // ✅ Confirm button handler
  const handleConfirm = async (id) => {
    console.log("🟨 [Handler] Confirm clicked for ID:", id);

    try {
      console.log("🟦 [Handler] Triggering mutation...");
      await confirmMutation.mutateAsync(id);
      console.log("🟩 [Handler] Mutation completed successfully!");
    } catch (err) {
      console.error("❌ [Handler] Mutation threw an error:", err);
    }
  };


  const gotoPage = (n) => {
    if (n < 1 || n > totalPages) return;
    setPage(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mt-2 mb-4">
        <h1 className="text-xl sm:text-2xl font-bold" style={{ color: BRAND.green }}>
          Assigned Payment Requests
        </h1>

        <button
          onClick={() => qc.invalidateQueries(["assignedRequests"])}
          className="rounded-lg px-3 py-2 text-sm font-medium border"
          style={{ borderColor: BRAND.green, color: BRAND.green }}
        >
          Refresh
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4">
        <input
          type="search"
          placeholder="Search by receiver, depositor, phone, or id"
          value={searchQ}
          onChange={(e) => setSearchQ(e.target.value)}
          className="flex-1 px-3 py-2 border rounded-lg"
          aria-label="Search assigned requests"
        />
        <select
          value={localFilter}
          onChange={(e) => setLocalFilter(e.target.value)}
          className="mt-2 md:mt-0 px-3 py-2 border rounded-lg"
          aria-label="Filter requests"
        >
          <option value="all">All</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Loading / Error / Empty / Data states */}
      {isLoading || isFetching ? (
        <div className="rounded-xl p-4 bg-white dark:bg-gray-900 shadow">
          <SkeletonTable />
        </div>
      ) : isError ? (
        <div
          ref={errRef}
          tabIndex={-1}
          className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-red-700"
          role="alert"
        >
          {error?.message || "Failed to load assigned requests."}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl p-8 bg-white dark:bg-gray-900 text-center shadow">
          <p className="text-gray-700 dark:text-gray-200">No assigned requests found.</p>
          <p className="text-sm text-gray-500 mt-1">New requests will show up here automatically.</p>
        </div>
      ) : (
        <div className="rounded-2xl overflow-hidden shadow bg-white dark:bg-gray-900">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm" aria-label="Assigned requests table">
              <thead className="text-left" style={{ backgroundColor: BRAND.green, color: "white" }}>
                <tr>
                  <Th>#</Th>
                  <Th>Receiver</Th>
                  <Th>Amount (Dinar)</Th>
                  <Th>Date</Th>
                  <Th>Depositor</Th>
                  <Th>Status</Th>
                  <Th className="text-right pr-4">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {filtered.map((r, i) => (
                  <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors">
                    <Td>{(page - 1) * PAGE_SIZE + i + 1}</Td>
                    <Td className="font-medium">{r.receiver_name || "—"}</Td>
                    <Td className="tabular-nums">
                      {r.deposit_amount_dinar ? Number(r.deposit_amount_dinar).toLocaleString() : "—"}
                    </Td>
                    <Td>{formatDate(r.created_at)}</Td>
                    <Td>{r.depositor_name || "—"}</Td>
                    <Td>
                      {r.is_cancelled ? (
                        <Badge color="red">Cancelled</Badge>
                      ) : r.is_paid ? (
                        <Badge color="green">Paid</Badge>
                      ) : (
                        <Badge color="amber">Pending</Badge>
                      )}
                    </Td>
                    <Td className="text-right pr-4">
                      <div className="flex justify-end gap-2">
                        <Link
                          to={`/dashboard/receipt/${r.id}`}
                          className="inline-flex items-center rounded-lg px-3 py-2 text-xs font-semibold"
                          style={{ backgroundColor: BRAND.green, color: "white" }}
                        >
                          View
                        </Link>

                        {!r.is_paid && !r.is_cancelled && (
                          <>
                          {console.log("Redering Confirm button for request ID:", r.id)}
                          <button
                            onClick={() => handleConfirm(r.id)}
                            className="inline-flex items-center rounded-lg px-3 py-2 text-xs font-semibold"
                            style={{ border: `1px solid ${BRAND.green}`, color: BRAND.green }}
                          >
                            Confirm
                          </button>
                          </>
                        )}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
              Showing {(page - 1) * PAGE_SIZE + 1}–
              {Math.min(page * PAGE_SIZE, total)} of {total}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => gotoPage(page - 1)}
                disabled={page === 1}
                className="rounded-md px-3 py-2 text-sm font-medium disabled:opacity-50"
                style={{ border: `1px solid ${BRAND.green}`, color: BRAND.green }}
              >
                Prev
              </button>
              <span className="text-sm tabular-nums">{page} / {totalPages}</span>
              <button
                onClick={() => gotoPage(page + 1)}
                disabled={page === totalPages}
                className="rounded-md px-3 py-2 text-sm font-medium disabled:opacity-50"
                style={{ border: `1px solid ${BRAND.green}`, color: BRAND.green }}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- UI Helpers ---------- */
function Th({ children, className = "" }) {
  return <th scope="col" className={`px-4 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap ${className}`}>{children}</th>;
}
function Td({ children, className = "" }) {
  return <td className={`px-4 py-3 align-middle whitespace-nowrap ${className}`}>{children}</td>;
}
function Badge({ color = "gray", children }) {
  const map = {
    green: "bg-green-600 text-white",
    red: "bg-red-600 text-white",
    amber: "bg-amber-400 text-black",
    gray: "bg-gray-200 text-gray-800",
  };
  return <span className={`px-2 py-1 rounded text-[10px] sm:text-xs ${map[color]}`}>{children}</span>;
}
function SkeletonTable() {
  return (
    <div className="animate-pulse">
      <div className="h-6 w-48 mb-4 rounded" style={{ background: "#e5e7eb" }} />
      <div className="space-y-2">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-10 w-full rounded" style={{ background: "#f3f4f6" }} />
        ))}
      </div>
    </div>
  );
}
function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const day = d.toLocaleString("en-GB", { day: "2-digit" });
  const month = d.toLocaleString("en-GB", { month: "short" });
  const year = d.getFullYear();
  const time = d.toLocaleString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
  return `${day} ${month} ${year}, ${time}`;
}
// Example: 05 Aug 2023, 3:30 PM