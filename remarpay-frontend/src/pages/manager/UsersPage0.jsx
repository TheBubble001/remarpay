// src/pages/manager/UsersPage.jsx
import { useState } from "react";
import {
  useUsers,
  useSuspendUser,
  useResetUser,
} from "../../api/hooks/useUsers";
import UserFormModal from "../../components/users/UserFormModal";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import FilterPopover from "../../components/ui/FilterPopover";

export default function UsersPage() {
  const [params, setParams] = useState({ page: 1, search: "", role: "", country: "", status: "" });
  const [selectedUser, setSelectedUser] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);

  const { data, isLoading } = useUsers(params);
  const suspendUser = useSuspendUser();
  const resetUser = useResetUser();

  const handleSearch = (e) => setParams((p) => ({ ...p, search: e.target.value, page: 1 }));

  const handlePageChange = (newPage) => setParams((p) => ({ ...p, page: newPage }));

  const handleConfirm = async () => {
    if (confirmAction?.type === "suspend") {
      await suspendUser.mutateAsync({
        user_id: confirmAction.user.id,
        suspend: !confirmAction.user.is_suspended,
      });
    } else if (confirmAction?.type === "reset") {
      await resetUser.mutateAsync(confirmAction.user.id);
      alert("Credentials reset successfully.");
    }
    setConfirmAction(null);
  };

  return (
    <div className="max-w-7xl mx-auto p-4">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-[#D4AF37]">User Management</h1>
        <button
          onClick={() => setShowModal(true)}
          className="bg-[#014421] hover:bg-[#027d4f] text-white font-medium px-4 py-2 rounded-lg transition"
        >
          + New User
        </button>
      </div>

      {/* Search + Filter row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <input
          type="text"
          placeholder="Search by name, email, or phone..."
          value={params.search}
          onChange={handleSearch}
          className="flex-1 min-w-[200px] px-3 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-[#D4AF37]"
        />
        <FilterPopover params={params} setParams={setParams} />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg shadow bg-white dark:bg-[#041c05ff]">
        {isLoading ? (
          <p className="text-center py-4">Loading...</p>
        ) : data?.results?.length ? (
          <table className="min-w-full text-sm text-gray-900 dark:text-white">
            <thead className="bg-[#014421] text-white uppercase text-xs tracking-wider">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Role</th>
                <th className="px-4 py-3 text-left">Country</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.results.map((user) => (
                <tr key={user.id} className="border-b dark:border-[#1a5233] hover:bg-gray-100 dark:hover:bg-[#027d4f] transition">
                  <td className="px-4 py-3">{user.name}</td>
                  <td className="px-4 py-3 capitalize">{user.role}</td>
                  <td className="px-4 py-3">{user.assigned_country || "-"}</td>
                  <td className="px-4 py-3">{user.email}</td>
                  <td className="px-4 py-3">
                    {user.is_suspended ? (
                      <span className="bg-red-600 text-white px-2 py-1 rounded-full text-xs">Suspended</span>
                    ) : (
                      <span className="bg-green-700 text-white px-2 py-1 rounded-full text-xs">Active</span>
                    )}
                  </td>
                  <td className="px-4 py-3 flex gap-2 flex-wrap">
                    <button
                      onClick={() => setSelectedUser(user) || setShowModal(true)}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1 rounded-md"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setConfirmAction({ type: "suspend", user })}
                      className="bg-yellow-500 hover:bg-yellow-600 text-black text-xs px-3 py-1 rounded-md"
                    >
                      {user.is_suspended ? "Unsuspend" : "Suspend"}
                    </button>
                    <button
                      onClick={() => setConfirmAction({ type: "reset", user })}
                      className="bg-gray-700 hover:bg-gray-800 text-white text-xs px-3 py-1 rounded-md"
                    >
                      Reset
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-center py-4 text-gray-500">No users found.</p>
        )}
      </div>

      {/* Pagination */}
      {data?.count > 10 && (
        <div className="flex justify-center mt-5">
          {Array.from({ length: Math.ceil(data.count / 10) }).map((_, i) => (
            <button
              key={i}
              onClick={() => handlePageChange(i + 1)}
              className={`px-3 py-1 mx-1 rounded ${
                params.page === i + 1
                  ? "bg-[#D4AF37] text-white"
                  : "bg-gray-200 dark:bg-gray-700"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Modals */}
      {showModal && (
        <UserFormModal
          user={selectedUser}
          onClose={() => setShowModal(false)}
        />
      )}

      {confirmAction && (
        <ConfirmDialog
          title={
            confirmAction.type === "suspend"
              ? `${confirmAction.user.is_suspended ? "Unsuspend" : "Suspend"} User`
              : "Reset Credentials"
          }
          message={
            confirmAction.type === "suspend"
              ? `Are you sure you want to ${
                  confirmAction.user.is_suspended ? "unsuspend" : "suspend"
                } ${confirmAction.user.name}?`
              : `Are you sure you want to reset credentials for ${confirmAction.user.name}?`
          }
          onConfirm={handleConfirm}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </div>
  );
}
