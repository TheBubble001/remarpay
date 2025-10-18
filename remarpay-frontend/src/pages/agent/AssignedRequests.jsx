// src/pages/agent/AssignedRequests.jsx
import { useState, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../api/axios";
import { toast } from "react-toastify";
import { FaSearch, FaSortAmountDown, FaSync, FaFileInvoice } from "react-icons/fa";

// Brand colors
const BRAND = {
  green: "#014421",
  gold: "#D4AF37",
};

const PAGE_SIZE = 10;

export default function AssignedRequests() {
  const [page, setPage] = useState(1);
  const [searchQ, setSearchQ] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const errRef = useRef(null);
  const qc = useQueryClient();

  // Fetcher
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
    keepPreviousData: true,
    staleTime: 30000,
    refetchOnWindowFocus: true,
  });

  // Mutation: Confirm payment
  const confirmMutation = useMutation({
    mutationFn: async (id) => {
      console.log("🟦 [MutationFn] Attempting to confirm payment for ID:", id);
      return api.patch(`/payments/agent/confirm/${id}/`, { is_paid: true });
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

  // Filter + search + sort (client-side)
  const filteredAndSorted = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    let filtered = results.filter((r) => {
      // Only show unpaid and uncancelled (already filtered by API, but double-check)
      if (r.is_paid || r.is_cancelled) return false;

      if (!q) return true;
      return (
        (r.receiver_name || "").toLowerCase().includes(q) ||
        (r.depositor_name || "").toLowerCase().includes(q) ||
        (r.depositor_phone || "").toLowerCase().includes(q) ||
        String(r.id).includes(q)
      );
    });

    // Sort
    if (sortBy === "newest") {
      filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } else if (sortBy === "oldest") {
      filtered.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    } else if (sortBy === "amount-high") {
      filtered.sort((a, b) => b.deposit_amount_dinar - a.deposit_amount_dinar);
    } else if (sortBy === "amount-low") {
      filtered.sort((a, b) => a.deposit_amount_dinar - b.deposit_amount_dinar);
    }

    return filtered;
  }, [results, searchQ, sortBy]);

  // Confirm button handler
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
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 rounded-xl" style={{ backgroundColor: `${BRAND.green}15` }}>
          <FaFileInvoice style={{ color: BRAND.green, fontSize: "1.5rem" }} />
        </div>
        <div>
          <h1 className="text-2xl font-bold" style={{ color: BRAND.green }}>
            Assigned Payment Requests
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {total} pending payment{total !== 1 ? "s" : ""} awaiting confirmation
          </p>
        </div>
      </div>

      {/* Controls Row - Search, Sort, Refresh */}
      <div className="flex items-center gap-2 mb-4">
        {/* Search */}
        <div className="relative flex-shrink-0" style={{ width: "clamp(200px, 30vw, 350px)" }}>
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
          <input
            type="search"
            placeholder="Search by receiver, depositor, phone..."
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:outline-none transition-all"
            style={{ "--tw-ring-color": BRAND.green }}
            aria-label="Search assigned requests"
          />
        </div>

        {/* Sort */}
        <div className="relative flex-shrink-0" style={{ width: "clamp(150px, 22vw, 220px)" }}>
          <FaSortAmountDown className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:outline-none transition-all appearance-none cursor-pointer"
            style={{ "--tw-ring-color": BRAND.green }}
            aria-label="Sort requests"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="amount-high">Amount: High to Low</option>
            <option value="amount-low">Amount: Low to High</option>
          </select>
        </div>

        {/* Spacer */}
        <div className="flex-1"></div>

        {/* Refresh Button */}
        <button
          onClick={() => qc.invalidateQueries(["assignedRequests"])}
          disabled={isFetching}
          className="px-4 py-2.5 text-sm font-semibold rounded-lg border-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 flex-shrink-0 hover:opacity-80"
          style={{
            borderColor: BRAND.green,
            color: BRAND.green,
            backgroundColor: "transparent",
          }}
        >
          <FaSync className={isFetching ? "animate-spin" : ""} />
          <span className="hidden sm:inline">{isFetching ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {/* Active Search Indicator */}
      {searchQ && (
        <div className="flex items-center gap-2 mb-4 -mt-2">
          <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
            Filtering:
          </span>
          <span className="px-2.5 py-1 rounded-full text-xs font-medium" style={{ backgroundColor: `${BRAND.green}20`, color: BRAND.green }}>
            "{searchQ}"
          </span>
          <button
            onClick={() => setSearchQ("")}
            className="px-2 py-1 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
          >
            Clear
          </button>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="rounded-xl p-4 bg-white dark:bg-gray-900 shadow">
          <SkeletonTable />
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div
          ref={errRef}
          tabIndex={-1}
          className="mb-4 rounded-lg border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20 p-4 text-red-700 dark:text-red-400"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <div className="p-2 bg-red-100 dark:bg-red-900/40 rounded-lg">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="font-semibold mb-1">Error Loading Requests</h3>
              <p className="text-sm">{error?.message || "Failed to load assigned requests."}</p>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && filteredAndSorted.length === 0 && (
        <div className="rounded-xl p-12 bg-white dark:bg-gray-900 text-center shadow border border-gray-200 dark:border-gray-700">
          <div className="text-6xl mb-4">📋</div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            {searchQ ? "No matching requests" : "No pending requests"}
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            {searchQ
              ? "Try adjusting your search to find what you're looking for."
              : "New payment requests will appear here automatically."}
          </p>
          {searchQ && (
            <button
              onClick={() => setSearchQ("")}
              className="px-4 py-2 rounded-lg font-medium transition-colors"
              style={{ backgroundColor: BRAND.green, color: "white" }}
            >
              Clear Search
            </button>
          )}
        </div>
      )}

      {/* Table */}
      {!isLoading && !isError && filteredAndSorted.length > 0 && (
        <div className="rounded-2xl overflow-hidden shadow-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700">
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
                {filteredAndSorted.map((r, i) => (
                  <tr
                    key={r.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors"
                  >
                    <Td>
                      <span className="font-mono text-gray-600 dark:text-gray-400">
                        {(page - 1) * PAGE_SIZE + i + 1}
                      </span>
                    </Td>
                    <Td className="font-semibold text-gray-900 dark:text-gray-100">
                      {r.receiver_name || "—"}
                    </Td>
                    <Td className="tabular-nums font-semibold text-gray-900 dark:text-gray-100">
                      {r.deposit_amount_dinar
                        ? Number(r.deposit_amount_dinar).toLocaleString()
                        : "—"}
                    </Td>
                    <Td className="text-gray-700 dark:text-gray-300">
                      {formatDate(r.created_at)}
                    </Td>
                    <Td className="text-gray-700 dark:text-gray-300">
                      {r.depositor_name || "—"}
                    </Td>
                    <Td>
                      <Badge color="amber">Pending</Badge>
                    </Td>
                    <Td className="text-right pr-4">
                      <div className="flex justify-end gap-2">
                        <Link
                          to={`/dashboard/receipt/${r.id}`}
                          className="inline-flex items-center rounded-lg px-3 py-2 text-xs font-semibold transition-opacity hover:opacity-80"
                          style={{ backgroundColor: BRAND.green, color: "white" }}
                        >
                          View
                        </Link>

                        <button
                          onClick={() => handleConfirm(r.id)}
                          disabled={confirmMutation.isLoading}
                          className="inline-flex items-center rounded-lg px-3 py-2 text-xs font-semibold border-2 transition-all hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed"
                          style={{
                            borderColor: BRAND.green,
                            color: BRAND.green,
                            backgroundColor: "white",
                          }}
                        >
                          {confirmMutation.isLoading ? (
                            <>
                              <svg
                                className="animate-spin -ml-1 mr-2 h-3 w-3"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                              >
                                <circle
                                  className="opacity-25"
                                  cx="12"
                                  cy="12"
                                  r="10"
                                  stroke="currentColor"
                                  strokeWidth="4"
                                />
                                <path
                                  className="opacity-75"
                                  fill="currentColor"
                                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                />
                              </svg>
                              Confirming...
                            </>
                          ) : (
                            "Confirm"
                          )}
                        </button>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="bg-gray-50 dark:bg-gray-800 px-4 py-3 flex items-center justify-between border-t border-gray-200 dark:border-gray-700">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => gotoPage(page - 1)}
                disabled={page === 1}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => gotoPage(page + 1)}
                disabled={page === totalPages}
                className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  Showing{" "}
                  <span className="font-medium">{(page - 1) * PAGE_SIZE + 1}</span>
                  –
                  <span className="font-medium">
                    {Math.min(page * PAGE_SIZE, total)}
                  </span>{" "}
                  of <span className="font-medium">{total}</span> results
                  {searchQ && " (filtered)"}
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                  <button
                    onClick={() => gotoPage(page - 1)}
                    disabled={page === 1}
                    className="relative inline-flex items-center px-3 py-2 rounded-l-md border text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      borderColor: BRAND.green,
                      color: BRAND.green,
                      backgroundColor: "white",
                    }}
                  >
                    Previous
                  </button>
                  <span
                    className="relative inline-flex items-center px-4 py-2 border text-sm font-medium"
                    style={{
                      borderColor: BRAND.green,
                      color: BRAND.green,
                      backgroundColor: "white",
                    }}
                  >
                    Page {page} of {totalPages}
                  </span>
                  <button
                    onClick={() => gotoPage(page + 1)}
                    disabled={page === totalPages}
                    className="relative inline-flex items-center px-3 py-2 rounded-r-md border text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      borderColor: BRAND.green,
                      color: BRAND.green,
                      backgroundColor: "white",
                    }}
                  >
                    Next
                  </button>
                </nav>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- UI Helpers ---------- */
function Th({ children, className = "" }) {
  return (
    <th
      scope="col"
      className={`px-4 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap ${className}`}
    >
      {children}
    </th>
  );
}

function Td({ children, className = "" }) {
  return (
    <td className={`px-4 py-3 align-middle whitespace-nowrap ${className}`}>
      {children}
    </td>
  );
}

function Badge({ color = "gray", children }) {
  const map = {
    green: "bg-green-600 text-white",
    red: "bg-red-600 text-white",
    amber: "bg-amber-400 text-black",
    gray: "bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
  };
  return (
    <span className={`px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-medium ${map[color]}`}>
      {children}
    </span>
  );
}

function SkeletonTable() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-6 w-48 mb-4 rounded bg-gray-200 dark:bg-gray-700" />
      <div className="space-y-3">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-12 w-full rounded bg-gray-100 dark:bg-gray-800" />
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
  const time = d.toLocaleString("en-GB", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${day} ${month} ${year}, ${time}`;
}