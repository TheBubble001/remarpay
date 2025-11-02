// src/components/ui/FilterPopover.jsx
import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";

export default function FilterPopover({ params, setParams }) {
  const [open, setOpen] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setParams((p) => ({ ...p, [name]: value }));
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-900 text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-800"
      >
        <SlidersHorizontal size={16} />
        Filters
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#041c05] shadow-lg border dark:border-gray-700 rounded-md p-4 z-10">
          <div className="mb-3">
            <label className="block text-xs font-semibold mb-1">Role</label>
            <select
              name="role"
              value={params.role}
              onChange={handleChange}
              className="w-full border border-gray-300 dark:border-gray-700 rounded-md p-2 bg-white dark:bg-gray-900"
            >
              <option value="">All</option>
              <option value="cashier">Cashier</option>
              <option value="agent">Agent</option>
              <option value="manager">Manager</option>
            </select>
          </div>

          <div className="mb-3">
            <label className="block text-xs font-semibold mb-1">Country</label>
            <select
              name="country"
              value={params.country}
              onChange={handleChange}
              className="w-full border border-gray-300 dark:border-gray-700 rounded-md p-2 bg-white dark:bg-gray-900"
            >
              <option value="">All</option>
              <option value="nigeria">Nigeria</option>
              <option value="niger">Niger</option>
              <option value="cameroon">Cameroon</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Status</label>
            <select
              name="status"
              value={params.status}
              onChange={handleChange}
              className="w-full border border-gray-300 dark:border-gray-700 rounded-md p-2 bg-white dark:bg-gray-900"
            >
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
