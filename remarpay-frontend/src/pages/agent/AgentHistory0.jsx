import React, { useEffect, useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import { 
  FaEye, 
  FaChevronLeft, 
  FaChevronRight, 
  FaHistory,
  FaSearch,
  FaFilter,
  FaCalendarAlt
} from "react-icons/fa";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);

const AgentHistory = () => {
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [countryFilter, setCountryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const qc = useQueryClient();

  // Fetch agent confirmed history with React Query
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["agentHistory", page],
    queryFn: async () => {
      const access = localStorage.getItem("access");
      const headers = access ? { Authorization: `Bearer ${access}` } : {};
      const res = await api.get(`/payments/agent/confirmed-requests/?page=${page}`, { headers });
      
      // Handle both paginated and direct array responses
      if (Array.isArray(res.data.results)) {
        return {
          results: res.data.results,
          count: res.data.count || 0,
          next: res.data.next,
          previous: res.data.previous,
        };
      } else if (Array.isArray(res.data)) {
        return {
          results: res.data,
          count: res.data.length,
          next: null,
          previous: null,
        };
      }
      return { results: [], count: 0, next: null, previous: null };
    },
    keepPreviousData: true,
    staleTime: 60000,
  });

  const rows = data?.results || [];
  const totalCount = data?.count || 0;
  const hasNext = !!data?.next;
  const hasPrevious = !!data?.previous;

  // Client-side filtering and sorting
  const filteredAndSortedRows = useMemo(() => {
    let filtered = [...rows];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.receiver_name?.toLowerCase().includes(query) ||
          r.depositor_name?.toLowerCase().includes(query) ||
          String(r.id).includes(query)
      );
    }

    // Country filter
    if (countryFilter !== "all") {
      filtered = filtered.filter((r) => r.country === countryFilter);
    }

    // Sorting
    if (sortBy === "newest") {
      filtered.sort((a, b) => new Date(b.paid_at) - new Date(a.paid_at));
    } else if (sortBy === "oldest") {
      filtered.sort((a, b) => new Date(a.paid_at) - new Date(b.paid_at));
    } else if (sortBy === "amount-high") {
      filtered.sort((a, b) => b.converted_amount - a.converted_amount);
    } else if (sortBy === "amount-low") {
      filtered.sort((a, b) => a.converted_amount - b.converted_amount);
    }

    return filtered;
  }, [rows, searchQuery, countryFilter, sortBy]);

  // Prefetch receipt for smoother navigation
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

  // Get unique countries from rows
  const availableCountries = useMemo(() => {
    const countries = new Set(rows.map((r) => r.country).filter(Boolean));
    return Array.from(countries);
  }, [rows]);

  // Get currency code by country
  const getCurrency = (country) => {
    const currencyMap = {
      nigeria: "NGN",
      niger: "XOF",
      cameroon: "XAF",
    };
    return currencyMap[country?.toLowerCase()] || "—";
  };

  // Format amount with currency
  const formatAmount = (amount, country) => {
    if (!amount) return "—";
    return `${Number(amount).toLocaleString()} ${getCurrency(country)}`;
  };

  // Handle error message
  const getErrorMessage = () => {
    const status = error?.response?.status;
    if (status === 401) return "Unauthorized. Please log in again.";
    if (status === 403) return "Access denied. Check your role or permissions.";
    if (status === 404) return "No history data found.";
    return "Failed to load payment history. Please try again.";
  };

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl">
            <FaHistory className="text-green-600 dark:text-green-400 text-xl" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Payment History
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {totalCount} confirmed payment{totalCount !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 text-sm font-medium"
        >
          <FaHistory className={isFetching ? "animate-spin" : ""} />
          {isFetching ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search */}
          <div className="relative">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              placeholder="Search by receiver, depositor, or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
            />
          </div>

          {/* Country Filter */}
          <div className="relative">
            <FaFilter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all appearance-none"
            >
              <option value="all">All Countries</option>
              {availableCountries.map((country) => (
                <option key={country} value={country}>
                  {country.charAt(0).toUpperCase() + country.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div className="relative">
            <FaCalendarAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all appearance-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="amount-high">Amount: High to Low</option>
              <option value="amount-low">Amount: Low to High</option>
            </select>
          </div>
        </div>

        {/* Active Filters Summary */}
        {(searchQuery || countryFilter !== "all") && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-200 dark:border-gray-700">
            <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
              Active filters:
            </span>
            {searchQuery && (
              <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded text-xs">
                Search: "{searchQuery}"
              </span>
            )}
            {countryFilter !== "all" && (
              <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded text-xs capitalize">
                Country: {countryFilter}
              </span>
            )}
            <button
              onClick={() => {
                setSearchQuery("");
                setCountryFilter("all");
              }}
              className="px-2 py-1 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Error State */}
      {isError && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 flex items-start gap-3">
          <div className="p-2 bg-red-100 dark:bg-red-900/40 rounded-lg">
            <svg className="w-5 h-5 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-red-800 dark:text-red-300 mb-1">Error Loading History</h3>
            <p className="text-sm text-red-600 dark:text-red-400">{getErrorMessage()}</p>
            <button
              onClick={() => refetch()}
              className="mt-2 text-sm font-medium text-red-700 dark:text-red-400 hover:underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-8">
          <div className="animate-pulse space-y-4">
            <div className="h-10 bg-gray-200 dark:bg-gray-800 rounded w-full"></div>
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-100 dark:bg-gray-800/50 rounded"></div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && filteredAndSortedRows.length === 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
          <div className="text-6xl mb-4">📋</div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            No payments found
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            {searchQuery || countryFilter !== "all"
              ? "Try adjusting your filters to see more results."
              : "Confirmed payments will appear here."}
          </p>
          {(searchQuery || countryFilter !== "all") && (
            <button
              onClick={() => {
                setSearchQuery("");
                setCountryFilter("all");
              }}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              Clear Filters
            </button>
          )}
        </div>
      )}

      {/* Table */}
      {!isLoading && !isError && filteredAndSortedRows.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Ref ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Receiver
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Country
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Paid At
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {filteredAndSortedRows.map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                  >
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="text-sm font-mono font-semibold text-gray-900 dark:text-gray-100">
                        #{r.id}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {r.receiver_name || "—"}
                      </div>
                      {r.depositor_name && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          From: {r.depositor_name}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {formatAmount(r.converted_amount, r.country)}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 capitalize">
                        {r.country || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-gray-100">
                        {r.paid_at ? dayjs(r.paid_at).format("MMM D, YYYY") : "—"}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {r.paid_at ? dayjs(r.paid_at).fromNow() : ""}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center whitespace-nowrap">
                      <Link
                        to={`/dashboard/receipt/${r.id}`}
                        onMouseEnter={() => handlePrefetchReceipt(r.id)}
                        onFocus={() => handlePrefetchReceipt(r.id)}
                        className="inline-flex items-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                      >
                        <FaEye />
                        View
                      </Link>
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
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={!hasPrevious}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={!hasNext}
                className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  Showing{" "}
                  <span className="font-medium">{filteredAndSortedRows.length}</span> of{" "}
                  <span className="font-medium">{totalCount}</span> results
                  {(searchQuery || countryFilter !== "all") && " (filtered)"}
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={!hasPrevious}
                    className="relative inline-flex items-center px-3 py-2 rounded-l-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <FaChevronLeft className="h-3 w-3" />
                    <span className="ml-2">Previous</span>
                  </button>
                  <span className="relative inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300">
                    Page {page}
                  </span>
                  <button
                    onClick={() => setPage((p) => p + 1)}
                    disabled={!hasNext}
                    className="relative inline-flex items-center px-3 py-2 rounded-r-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <span className="mr-2">Next</span>
                    <FaChevronRight className="h-3 w-3" />
                  </button>
                </nav>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgentHistory;