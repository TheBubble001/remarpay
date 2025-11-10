import { useEffect, useState } from "react";
import axios from "../../api/axios";

const ManagerAllTransactions = () => {
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [next, setNext] = useState(null);
  const [previous, setPrevious] = useState(null);
  const [count, setCount] = useState(0);
  const [pageUrl, setPageUrl] = useState("/payments/manager/activities/");
  const [error, setError] = useState(null);

  const fetchData = async (url) => {
    try {
      setLoading(true);
      const res = await axios.get(url);

      // Your actual list is nested inside results.results
      const data = res.data;

      setTransactions(data.results.results || []);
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

  useEffect(() => {
    fetchData(pageUrl);
  }, [pageUrl]);

  const handleNext = () => {
    if (next) setPageUrl(next.replace("http://127.0.0.1:8000/api", ""));
  };

  const handlePrevious = () => {
    if (previous) setPageUrl(previous.replace("http://127.0.0.1:8000/api", ""));
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (error) return <div className="p-6 text-red-500">{error}</div>;

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-xl font-semibold">All Transactions</h1>

      <div className="overflow-x-auto">
        <table className="min-w-full border divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-100 dark:bg-gray-800">
            <tr>
              <Th>ID</Th>
              <Th>Cashier</Th>
              <Th>Agent</Th>
              <Th>Country</Th>
              <Th>Amount</Th>
              <Th>Status</Th>
              <Th>Created</Th>
              <Th>Paid At</Th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {transactions.map((t) => (
              <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                <Td>{t.id}</Td>
                <Td>{t.cashier}</Td>
                <Td>{t.agent || "—"}</Td>
                <Td className="capitalize">{t.country}</Td>
                <Td>{t.amount}</Td>
                <Td>
                  <StatusBadge status={t.status} />
                </Td>
                <Td>{formatDate(t.created_at)}</Td>
                <Td>{t.paid_at ? formatDate(t.paid_at) : "—"}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-4">
        <button
          onClick={handlePrevious}
          disabled={!previous}
          className={`px-4 py-2 rounded bg-gray-200 dark:bg-gray-700 disabled:opacity-40`}
        >
          Previous
        </button>

        <p className="text-sm opacity-70">Total: {count}</p>

        <button
          onClick={handleNext}
          disabled={!next}
          className={`px-4 py-2 rounded bg-gray-200 dark:bg-gray-700 disabled:opacity-40`}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default ManagerAllTransactions;

const Th = ({ children }) => (
  <th className="px-4 py-3 text-left text-sm font-medium">{children}</th>
);

const Td = ({ children }) => (
  <td className="px-4 py-3 text-sm">{children}</td>
);

const StatusBadge = ({ status }) => {
  const base = "px-2 py-1 rounded text-xs font-semibold";
  const colors = {
    Paid: "bg-green-600 text-white",
    Pending: "bg-yellow-500 text-white",
    Cancelled: "bg-red-600 text-white",
  };

  return <span className={`${base} ${colors[status]}`}>{status}</span>;
};

const formatDate = (d) => {
  try {
    return new Date(d).toLocaleString();
  } catch {
    return d;
  }
};
