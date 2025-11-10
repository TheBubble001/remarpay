// src/pages/manager/ManagerRates.jsx
import { useEffect, useState } from "react";
import axios from "../../api/axios";

const ManagerRates = () => {
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editValues, setEditValues] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Fetch rates
  const fetchRates = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/rates/list/");
      setRates(res.data.results || []);
    } catch (err) {
      console.error(err);
      setError("Failed to load rates.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRates();
  }, []);

  // Start editing a row
  const startEdit = (rate) => {
    setEditingId(rate.id);
    setEditValues({
      country: rate.country, // Debug
      market_rate: rate.market_rate,
      remar_rate: rate.remar_rate,
      currency_code: rate.currency_code,
    });
    setSuccessMsg(null);
    setError(null);
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingId(null);
    setEditValues({});
  };

  // Save updated rate
  const saveUpdate = async (id) => {
    try {
      setSaving(true);
      const res = await axios.put(`/rates/update/${id}/`, editValues);
      setSuccessMsg("Rate updated successfully!");
      setEditingId(null);
      fetchRates();
    } catch (err) {
      console.error(err);
      setError("Failed to update rate.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading rates...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
        Rates
      </h1>

      {/* Feedback messages */}
      {error && (
        <p className="p-3 rounded-lg bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 text-sm font-medium">
          {error}
        </p>
      )}
      {successMsg && (
        <p className="p-3 rounded-lg bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 text-sm font-medium">
          {successMsg}
        </p>
      )}

      {/* Rates Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <Th>Country</Th>
                <Th>Market Rate</Th>
                <Th>Remar Rate</Th>
                <Th>Currency</Th>
                <Th>Updated At</Th>
                <Th>Actions</Th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
              {rates.map((rate) => (
                <tr key={rate.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  
                  {/* Country */}
                  <Td className="capitalize">{rate.country}</Td>

                  {/* Market Rate */}
                  <Td>
                    {editingId === rate.id ? (
                      <input
                        type="number"
                        step="0.01"
                        className="w-28 p-1 rounded border dark:bg-gray-900 dark:border-gray-700"
                        value={editValues.market_rate}
                        onChange={(e) =>
                          setEditValues((prev) => ({
                            ...prev,
                            market_rate: e.target.value,
                          }))
                        }
                      />
                    ) : (
                      rate.market_rate
                    )}
                  </Td>

                  {/* Remar Rate */}
                  <Td>
                    {editingId === rate.id ? (
                      <input
                        type="number"
                        step="0.01"
                        className="w-28 p-1 rounded border dark:bg-gray-900 dark:border-gray-700"
                        value={editValues.remar_rate}
                        onChange={(e) =>
                          setEditValues((prev) => ({
                            ...prev,
                            remar_rate: e.target.value,
                          }))
                        }
                      />
                    ) : (
                      rate.remar_rate
                    )}
                  </Td>

                  {/* Currency Code */}
                  <Td>
                    {editingId === rate.id ? (
                      <input
                        type="text"
                        className="w-24 p-1 rounded border dark:bg-gray-900 dark:border-gray-700"
                        value={editValues.currency_code}
                        onChange={(e) =>
                          setEditValues((prev) => ({
                            ...prev,
                            currency_code: e.target.value,
                          }))
                        }
                      />
                    ) : (
                      rate.currency_code.toUpperCase()
                    )}
                  </Td>

                  {/* Updated At */}
                  <Td>{formatDate(rate.updated_at)}</Td>

                  {/* Action Buttons */}
                  <Td>
                    {editingId === rate.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => saveUpdate(rate.id)}
                          disabled={saving}
                          className="px-4 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                        >
                          {saving ? "Saving..." : "Save"}
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="px-4 py-1.5 bg-gray-300 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-400 dark:hover:bg-gray-600"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => startEdit(rate)}
                        className="px-4 py-1.5 bg-[#D4AF37] text-white rounded-lg hover:bg-[#c59c2b]"
                      >
                        Edit
                      </button>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ManagerRates;

// Helper components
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

const formatDate = (d) => {
  try {
    return new Date(d).toLocaleString();
  } catch {
    return d;
  }
};
