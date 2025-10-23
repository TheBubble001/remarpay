// src/pages/cashier/CashierHistory.jsx
import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  FaSearch, 
  FaEye, 
  FaTimes, 
  FaHistory,
  FaChevronLeft,
  FaChevronRight,
  FaSortAmountDown
} from "react-icons/fa";
import api from "../../api/axios";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { motion, AnimatePresence } from "framer-motion";

dayjs.extend(relativeTime);

// Brand colors
const BRAND = {
  green: "#014421",
  gold: "#D4AF37",
};

const PAGE_SIZE = 10;

function MobileSearch({ searchTerm, setSearchTerm, setPage, BRAND }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="block sm:hidden relative">
      {/* Search Icon */}
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="p-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
      >
        <FaSearch className="text-sm" />
      </button>

      {/* Slide-in Input */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: "160px", opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="absolute right-0 top-0 overflow-hidden"
          >
            <div className="relative ml-2">
              <FaSearch className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="search"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                autoFocus
                className="pl-7 pr-3 py-1.5 text-xs border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:ring-2 focus:outline-none transition-all"
                style={{ "--tw-ring-color": BRAND.green }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function CashierHistory() {
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const qc = useQueryClient();

  // Fetch payments with React Query
  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ["cashierHistory", page],
    queryFn: async () => {
      const res = await api.get(`/payments/cashier/history/?page=${page}`);
      
      if (res.data && Array.isArray(res.data.results)) {
        return {
          results: res.data.results,
          count: res.data.count || 0,
        };
      } else if (Array.isArray(res.data)) {
        return {
          results: res.data,
          count: res.data.length,
        };
      }
      return { results: [], count: 0 };
    },
    keepPreviousData: true,
    staleTime: 30000,
  });

  const payments = data?.results || [];
  const totalCount = data?.count || 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  // Cancel mutation
  const cancelMutation = useMutation({
    mutationFn: async ({ id, reason }) => {
      return api.post(`/payments/cashier/cancel/${id}/`, { reason });
    },
    onSuccess: () => {
      qc.invalidateQueries(["cashierHistory"]);
    },
  });

  // Client-side filtering and sorting
  const filteredAndSorted = useMemo(() => {
    let filtered = [...payments];

    // Search filter
    if (searchTerm.trim()) {
      const query = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.receiver_name?.toLowerCase().includes(query) ||
          p.depositor_name?.toLowerCase().includes(query) ||
          p.depositor_phone?.toLowerCase().includes(query) ||
          String(p.id).includes(query)
      );
    }

    // Status filter
    if (statusFilter === "paid") {
      filtered = filtered.filter((p) => p.is_paid && !p.is_cancelled);
    } else if (statusFilter === "unpaid") {
      filtered = filtered.filter((p) => !p.is_paid && !p.is_cancelled);
    } else if (statusFilter === "cancelled") {
      filtered = filtered.filter((p) => p.is_cancelled);
    }

    // Sorting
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
  }, [payments, searchTerm, statusFilter, sortBy]);

  // Handle cancel
  const handleCancel = (id) => {
    const reason = prompt("Enter reason for cancellation:");
    if (!reason || !reason.trim()) return;

    if (window.confirm("Are you sure you want to cancel this payment?")) {
      cancelMutation.mutate({ id, reason });
    }
  };

  // Prefetch receipt
  const handlePrefetchReceipt = async (id) => {
    if (!id) return;
    await qc.prefetchQuery({
      queryKey: ["receipt", id],
      queryFn: async () => {
        const res = await api.get(`/payments/receipt/${id}/`);
        return res.data;
      },
      staleTime: 60000,
    });
  };

  const gotoPage = (n) => {
    if (n < 1 || n > totalPages) return;
    setPage(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 sm:p-3 rounded-xl" style={{ backgroundColor: `${BRAND.green}15` }}>
            <FaHistory style={{ color: BRAND.green, fontSize: "1.25rem" }} className="sm:text-2xl" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold" style={{ color: BRAND.green }}>
              Transaction History
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
              {totalCount} transaction{totalCount !== 1 ? "s" : ""} found
            </p>
          </div>
        </div>

        {/* Controls Row */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full">
          {/* Filters Group (Status + Sort) */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="text-sm px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                        bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 
                        focus:ring-2 focus:outline-none transition-all cursor-pointer
                        min-w-[100px] sm:min-w-[120px]"
              style={{ "--tw-ring-color": BRAND.green }}
            >
              <option value="all">All</option>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
              <option value="cancelled">Cancelled</option>
            </select>

            {/* Sort Dropdown */}
            <div className="relative">
              <FaSortAmountDown className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="pl-9 pr-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg 
                          bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 
                          focus:ring-2 focus:outline-none transition-all cursor-pointer
                          min-w-[110px] sm:min-w-[140px]"
                style={{ "--tw-ring-color": BRAND.green }}
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="amount-high">Amount: High</option>
                <option value="amount-low">Amount: Low</option>
              </select>
            </div>
          </div>

          {/* Search Input (flex-grow) */}
          <div className="flex-1 min-w-[160px] sm:min-w-[220px] md:min-w-[300px]">
            <div className="relative w-full">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
              <input
                type="search"
                placeholder="Search by receiver, depositor, phone or ID"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-300 dark:border-gray-600 
                          rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 
                          focus:ring-2 focus:outline-none transition-all"
                style={{ "--tw-ring-color": BRAND.green }}
              />
            </div>
          </div>
        </div>

        {/* Active Filters */}
        {(searchTerm || statusFilter !== "all") && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
              Filtering:
            </span>
            {searchTerm && (
              <span className="px-2.5 py-1 rounded-full text-xs font-medium" style={{ backgroundColor: `${BRAND.green}20`, color: BRAND.green }}>
                "{searchTerm}"
              </span>
            )}
            {statusFilter !== "all" && (
              <span className="px-2.5 py-1 rounded-full text-xs font-medium capitalize" style={{ backgroundColor: `${BRAND.gold}20`, color: BRAND.gold }}>
                {statusFilter}
              </span>
            )}
            <button
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("all");
              }}
              className="px-2 py-1 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-8 shadow-sm">
            <div className="animate-pulse space-y-4">
              <div className="h-10 bg-gray-200 dark:bg-gray-800 rounded w-full"></div>
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-gray-100 dark:bg-gray-800/50 rounded"></div>
              ))}
            </div>
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-red-100 dark:bg-red-900/40 rounded-lg">
                <svg className="w-5 h-5 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-red-800 dark:text-red-300 mb-1">Error Loading History</h3>
                <p className="text-sm text-red-600 dark:text-red-400">Failed to load transaction history.</p>
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !isError && filteredAndSorted.length === 0 && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center shadow-sm">
            <div className="text-6xl mb-4">📋</div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              {searchTerm || statusFilter !== "all" ? "No matching transactions" : "No transactions yet"}
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              {searchTerm || statusFilter !== "all"
                ? "Try adjusting your filters to find what you're looking for."
                : "Your transaction history will appear here."}
            </p>
            {(searchTerm || statusFilter !== "all") && (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                }}
                className="px-4 py-2 rounded-lg font-medium transition-colors"
                style={{ backgroundColor: BRAND.green, color: "white" }}
              >
                Clear Filters
              </button>
            )}
          </div>
        )}

        {/* Table */}
        {!isLoading && !isError && filteredAndSorted.length > 0 && (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead style={{ backgroundColor: BRAND.green, color: "white" }}>
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">#</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">Receiver</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">Amount (Dinar)</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">Date</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {filteredAndSorted.map((p, i) => (
                    <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="font-mono text-gray-600 dark:text-gray-400">
                          {(page - 1) * PAGE_SIZE + i + 1}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-semibold text-gray-900 dark:text-gray-100">
                          {p.receiver_name || "—"}
                        </div>
                        {p.depositor_name && (
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            From: {p.depositor_name}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                          {p.deposit_amount_dinar ? Number(p.deposit_amount_dinar).toLocaleString() : "—"}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="text-gray-900 dark:text-gray-100">
                          {dayjs(p.created_at).format("MMM D, YYYY")}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {dayjs(p.created_at).format("h:mm A")}
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        {p.is_cancelled ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300">
                            Cancelled
                          </span>
                        ) : p.is_paid ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                            Paid
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300">
                            Unpaid
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <div className="flex justify-end gap-2">
                          <Link
                            to={`/dashboard/receipt/${p.id}`}
                            onMouseEnter={() => handlePrefetchReceipt(p.id)}
                            onFocus={() => handlePrefetchReceipt(p.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-opacity hover:opacity-80"
                            style={{ backgroundColor: BRAND.green, color: "white" }}
                          >
                            <FaEye />
                            View
                          </Link>
                          {!p.is_paid && !p.is_cancelled && (
                            <button
                              onClick={() => handleCancel(p.id)}
                              disabled={cancelMutation.isLoading}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <FaTimes />
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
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
                      {Math.min(page * PAGE_SIZE, totalCount)}
                    </span>{" "}
                    of <span className="font-medium">{totalCount}</span> results
                    {(searchTerm || statusFilter !== "all") && " (filtered)"}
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
                      <FaChevronLeft className="h-3 w-3 mr-1" />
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
                      <FaChevronRight className="h-3 w-3 ml-1" />
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}