// src/pages/agent/AssignedRequests.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios"; // your axios instance

// Brand colors
const BRAND = {
  green: "#014421",
  gold:  "#D4AF37",
};

export default function AssignedRequests() {
  const [rows, setRows] = useState([]); // current page rows
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [meta, setMeta] = useState({ count: 0, next: null, previous: null });
  const errRef = useRef(null);

  // ---- Fetch assigned requests from DRF (paginated) ----
  const fetchAssigned = async (url = "/payments/agent/requests/") => {
    try {
      setLoading(true);
      setError("");

      // Always include the latest access token explicitly to avoid axios.js misconfig
      const access = localStorage.getItem("access");
      const res = await api.get(url, {
        headers: access ? { Authorization: `Bearer ${access}` } : {},
      });

      const data = res.data;

      // DRF paginated shape: { count, next, previous, results: [] }
      if (data && Array.isArray(data.results)) {
        setRows(data.results);
        setMeta({ count: data.count || 0, next: data.next, previous: data.previous });
      } else if (Array.isArray(data)) {
        // Non-paginated fallback (just in case pagination gets disabled)
        setRows(data);
        setMeta({ count: data.length, next: null, previous: null });
      } else {
        // Unknown shape → treat as empty
        setRows([]);
        setMeta({ count: 0, next: null, previous: null });
      }
    } catch (err) {
      console.error("❌ Error fetching assigned requests:", err);
      setRows([]);
      setMeta({ count: 0, next: null, previous: null });

      // Common helpful messages
      const msg =
        err?.response?.status === 401
          ? "You are not authorized. Please log in again."
          : err?.response?.status === 403
          ? "Forbidden. Your role or assigned country may be misconfigured."
          : err?.response?.status === 404
          ? "Endpoint not found. Check your frontend URL and backend routes."
          : err?.message || "Failed to load assigned requests.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssigned(); // initial
  }, []);

  useEffect(() => {
    if (error && errRef.current) {
      errRef.current.focus();
    }
  }, [error]);

  // ---- UI helpers ----
  const pageHasData = rows.length > 0;

  const formatDate = (iso) => {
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
  };

  // Accessible status badge
  const StatusBadge = ({ paid, canceled }) => {
    if (canceled)
      return <span className="px-2 py-1 rounded text-[10px] sm:text-xs bg-red-600 text-white">Cancelled</span>;
    if (paid)
      return <span className="px-2 py-1 rounded text-[10px] sm:text-xs bg-green-600 text-white">Paid</span>;
    return <span className="px-2 py-1 rounded text-[10px] sm:text-xs bg-amber-400 text-black">Pending</span>;
  };

  // Accessibility/ARIA: provide table caption for context
  const TableCaption = () => (
    <caption className="sr-only">
      Table of assigned payment requests filtered by your assigned country.
    </caption>
  );

  return (
    // ❗ Do NOT wrap with DashboardLayout here.
    // This component should render inside a route that already uses <DashboardLayout> with <Outlet/>.
    <div className="w-full px-4 sm:px-6 lg:px-8 mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mt-2 mb-4">
        <h1 className="text-xl sm:text-2xl font-bold" style={{ color: BRAND.green }}>
          Assigned Payment Requests
        </h1>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchAssigned()}
            className="rounded-lg px-3 py-2 text-sm font-medium border"
            style={{ borderColor: BRAND.green, color: BRAND.green }}
            aria-label="Refresh list"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div
          ref={errRef}
          tabIndex={-1}
          className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-red-700"
          role="alert"
          aria-live="assertive"
        >
          {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="rounded-xl p-4 bg-white dark:bg-gray-900 shadow">
          <SkeletonTable />
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && !pageHasData && (
        <div className="rounded-xl p-8 bg-white dark:bg-gray-900 text-center shadow">
          <p className="text-gray-700 dark:text-gray-200">No assigned requests found.</p>
          <p className="text-sm text-gray-500 mt-1">New requests will show up here automatically.</p>
        </div>
      )}

      {/* Table */}
      {!loading && !error && pageHasData && (
        <div className="rounded-2xl overflow-hidden shadow bg-white dark:bg-gray-900">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm" aria-label="Assigned requests table">
              <TableCaption />
              <thead className="text-left" style={{ backgroundColor: BRAND.green, color: "white" }}>
                <tr>
                  <Th className="w-16">#</Th>
                  <Th>Receiver</Th>
                  <Th>Amount (Dinar)</Th>
                  <Th>Date</Th>
                  <Th>Depositor</Th>
                  <Th>Status</Th>
                  <Th className="text-right pr-4">Actions</Th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {rows.map((r, idx) => (
                  <tr
                    key={r.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors"
                  >
                    <Td>{idx + 1}</Td>
                    <Td className="font-medium">{r.receiver_name || "—"}</Td>
                    <Td className="tabular-nums">
                      {r.deposit_amount_dinar
                        ? Number(r.deposit_amount_dinar).toLocaleString()
                        : "—"}
                    </Td>
                    <Td>{formatDate(r.created_at)}</Td>
                    <Td>{r.depositor_name || "—"}</Td>
                    <Td>
                      <StatusBadge paid={r.is_paid} canceled={r.is_cancelled} />
                    </Td>
                    <Td className="text-right pr-4">
                      <div className="flex justify-end gap-2">
                        {/* View receipt (re-uses cashier receipt view) */}
                        <Link
                          to={`/dashboard/receipt/${r.id}`}
                          className="inline-flex items-center rounded-lg px-3 py-2 text-xs font-semibold"
                          style={{ backgroundColor: BRAND.green, color: "white" }}
                        >
                          View
                        </Link>

                        {/* Confirm payment (we’ll implement confirm flow/page next) */}
                        {!r.is_paid && !r.is_cancelled && (
                          <Link
                            to={`/dashboard/agent/confirm/${r.id}`}
                            className="inline-flex items-center rounded-lg px-3 py-2 text-xs font-semibold"
                            style={{ border: `1px solid ${BRAND.green}`, color: BRAND.green }}
                          >
                            Confirm
                          </Link>
                        )}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Server-side pagination (DRF next/previous) */}
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
              Showing {rows.length} of {meta.count} assigned requests
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={() => meta.previous && fetchAssigned(meta.previous)}
                disabled={!meta.previous}
                className="rounded-md px-3 py-2 text-sm font-medium disabled:opacity-50"
                style={{ border: `1px solid ${BRAND.green}`, color: BRAND.green }}
                aria-label="Previous page"
              >
                Prev
              </button>
              <button
                onClick={() => meta.next && fetchAssigned(meta.next)}
                disabled={!meta.next}
                className="rounded-md px-3 py-2 text-sm font-medium disabled:opacity-50"
                style={{ border: `1px solid ${BRAND.green}`, color: BRAND.green }}
                aria-label="Next page"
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

/* ---------- Tiny presentational helpers ---------- */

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
  return <td className={`px-4 py-3 align-middle whitespace-nowrap ${className}`}>{children}</td>;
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
