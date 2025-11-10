// src/pages/manager/AllTransactios.jsx
import { useEffect, useState, useRef } from "react";
import axios from "../../api/axios";
import { FaFilter, FaTimes, FaSearch } from "react-icons/fa";
import { Link } from "react-router-dom";

const ManagerAllTransactions = () => {
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [next, setNext] = useState(null);
  const [previous, setPrevious] = useState(null);
  const [count, setCount] = useState(0);
  const [error, setError] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const filterRef = useRef(null);

  // FILTER STATE
  const [filters, setFilters] = useState({
    country: "",
    cashier: "",
    agent: "",
    status: "",
    start_date: "",
    end_date: "",
    search: "",
    group_by: "",
  });

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setShowFilters(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Build URL from filters
  const buildUrl = (filterState) => {
    let query = "/payments/manager/activities/?";
    Object.entries(filterState).forEach(([key, val]) => {
      if (val && val !== "") {
        query += `${key}=${encodeURIComponent(val)}&`;
      }
    });
    return query;
  };

  const fetchData = async (url) => {
    try {
      setLoading(true);
      const res = await axios.get(url);
      const data = res.data;
      setTransactions(data.results?.results ?? data.results ?? []);
      setNext(data.next);
      setPrevious(data.previous);
      setCount(data.count);
    } catch (err) {
      console.error(err);
      setError("Failed to load transactions.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch data whenever filters change
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchData(buildUrl(filters));
    }, 500); // Debounce for search input

    return () => clearTimeout(timeoutId);
  }, [filters]);

  const cleanUrl = (url) => url.replace(/^https?:\/\/[^/]+/, "");
  const handleNext = () => {
    if (next) fetchData(cleanUrl(next));
  };

  const handlePrevious = () => {
    if (previous) fetchData(cleanUrl(previous));
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      country: "",
      cashier: "",
      agent: "",
      status: "",
      start_date: "",
      end_date: "",
      search: "",
      group_by: "",
    });
  };

  const activeFilterCount = Object.values(filters).filter(
    (val) => val && val !== ""
  ).length;

  if (loading && transactions.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading transactions...</p>
        </div>
      </div>
    );
  }

  if (error) return <div className="p-6 text-red-500">{error}</div>;

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Header with Search and Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          All Transactions
        </h1>

        <div className="flex items-center gap-3">
          {/* Search Bar */}
          <div className="relative flex-1 sm:flex-initial">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search transactions..."
              className="w-full sm:w-64 pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent transition-all"
              value={filters.search}
              onChange={(e) => handleFilterChange("search", e.target.value)}
            />
          </div>

          {/* Filter Dropdown Button */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="relative flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
            >
              <FaFilter className="text-gray-600 dark:text-gray-300" />
              <span className="hidden sm:inline text-gray-700 dark:text-gray-200 font-medium">
                Filters
              </span>
              {activeFilterCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-[#D4AF37] text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Dropdown Panel */}
            {showFilters && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 z-50 max-h-[80vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Filter Options
                  </h3>
                  <button
                    onClick={() => setShowFilters(false)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    <FaTimes />
                  </button>
                </div>

                {/* Filter Content */}
                <div className="p-4 space-y-4">
                  {/* Country */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Country
                    </label>
                    <select
                      className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent"
                      value={filters.country}
                      onChange={(e) => handleFilterChange("country", e.target.value)}
                    >
                      <option value="">All Countries</option>
                      <option value="nigeria">Nigeria</option>
                      <option value="niger">Niger</option>
                      <option value="cameroon">Cameroon</option>
                    </select>
                  </div>

                  {/* Status */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Status
                    </label>
                    <select
                      className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent"
                      value={filters.status}
                      onChange={(e) => handleFilterChange("status", e.target.value)}
                    >
                      <option value="">All Statuses</option>
                      <option value="paid">Paid</option>
                      <option value="pending">Pending</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  {/* Date Range */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Start Date
                      </label>
                      <input
                        type="date"
                        className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent"
                        value={filters.start_date}
                        onChange={(e) => handleFilterChange("start_date", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        End Date
                      </label>
                      <input
                        type="date"
                        className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent"
                        value={filters.end_date}
                        onChange={(e) => handleFilterChange("end_date", e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Group By */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Group By
                    </label>
                    <select
                      className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent"
                      value={filters.group_by}
                      onChange={(e) => handleFilterChange("group_by", e.target.value)}
                    >
                      <option value="">No Grouping</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>

                  {/* Clear Filters Button */}
                  {activeFilterCount > 0 && (
                    <button
                      onClick={clearFilters}
                      className="w-full py-2.5 px-4 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg font-medium transition-all"
                    >
                      Clear All Filters
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Active Filters Display */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap items-center gap-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <span className="text-sm font-medium text-blue-800 dark:text-blue-300">
            Active Filters:
          </span>
          {Object.entries(filters).map(
            ([key, value]) =>
              value &&
              value !== "" && (
                <span
                  key={key}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 dark:bg-blue-800 text-blue-800 dark:text-blue-100 rounded-full text-sm font-medium"
                >
                  {key.replace("_", " ")}: {value}
                  <button
                    onClick={() => handleFilterChange(key, "")}
                    className="ml-1 hover:text-blue-600 dark:hover:text-blue-300"
                  >
                    <FaTimes size={10} />
                  </button>
                </span>
              )
          )}
          <button
            onClick={clearFilters}
            className="ml-auto text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 font-medium"
          >
            Clear All
          </button>
        </div>
      )}

      {/* Loading Indicator for Filter Changes */}
      {loading && transactions.length > 0 && (
        <div className="flex items-center justify-center py-2">
          <div className="w-6 h-6 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin"></div>
          <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">
            Updating...
          </span>
        </div>
      )}

      {/* TABLE */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <Th>ID</Th>
                <Th>Cashier</Th>
                <Th>Agent</Th>
                <Th>Country</Th>
                <Th>Amount</Th>
                <Th>Status</Th>
                <Th>Created</Th>
                <Th>Paid At</Th>
                <Th>Receipt</Th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    No transactions found. Try adjusting your filters.
                  </td>
                </tr>
              ) : (
                transactions.map((t) => (
                  <tr
                    key={t.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <Td>{t.id}</Td>
                    <Td>{t.cashier}</Td>
                    <Td>{t.agent || "—"}</Td>
                    <Td className="capitalize">{t.country}</Td>
                    <Td className="font-semibold">{t.amount}</Td>
                    <Td>
                        <StatusBadge status={t.status ? t.status.charAt(0).toUpperCase() + t.status.slice(1) : ""} />
                    </Td>
                    <Td>{formatDate(t.created_at)}</Td>
                    <Td>{t.paid_at ? formatDate(t.paid_at) : "—"}</Td>
                    <Td>
                      <Link
                        to={`/dashboard/receipt/${t.id}`}
                        className="inline-flex items-center rounded-lg px-3 py-2 text-xs font-semibold transition-opacity hover:opacity-80"
                        style={{ backgroundColor: "#014421", color: "white" }}
                      >
                        View
                      </Link>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4">
        <button
          onClick={handlePrevious}
          disabled={!previous}
          className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-medium hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          Previous
        </button>

        <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
          Total: <span className="font-bold text-gray-900 dark:text-white">{count}</span> transactions
        </p>

        <button
          onClick={handleNext}
          disabled={!next}
          className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-medium hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default ManagerAllTransactions;

const Th = ({ children }) => (
  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
    {children}
  </th>
);

const Td = ({ children, className = "" }) => (
  <td className={`px-4 py-3 text-sm text-gray-900 dark:text-gray-100 ${className}`}>
    {children}
  </td>
);

const StatusBadge = ({ status }) => {
  const base = "inline-flex px-3 py-1 rounded-full text-xs font-semibold";
  const colors = {
    Paid: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    Pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
    Cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  };

  return <span className={`${base} ${colors[status] || ""}`}>{status || "—"}</span>;
};

const formatDate = (d) => {
  try {
    return new Date(d).toLocaleString();
  } catch {
    return d;
  }
};