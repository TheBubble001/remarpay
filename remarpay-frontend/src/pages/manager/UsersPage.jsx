// src/pages/manager/UsersPage.jsx
import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../api/axios";
import {
  FaPlus,
  FaUserEdit,
  FaUserTimes,
  FaSearch,
  FaKey,
  FaUserCircle,
} from "react-icons/fa";
import EditUserModal from "../../components/EditUserModal";

export default function UsersPage() {
  const qc = useQueryClient();
  const roleLocal = localStorage.getItem("userRole") || "guest";

  // ✅ UI state
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [countryFilter, setCountryFilter] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // ✅ Fetch users
  const { data, isLoading, isError } = useQuery({
    queryKey: ["usersList"],
    queryFn: async () => {
      const res = await api.get("/accounts/list/");
      return res.data.results ?? res.data;
    },
    staleTime: 30_000,
  });

  const users = data ?? [];

  // ✅ Mutations
  const suspendMut = useMutation({
    mutationFn: async ({ email, action }) => {
      const res = await api.post("/accounts/suspend/", { email, action });
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["usersList"] }),
  });

  // ✅ Filter users
  const filtered = useMemo(() => {
    return users
      .filter(Boolean)
      .filter((u) => u.role !== "tech-admin")
      .filter((u) =>
        q
          ? (u.name || "").toLowerCase().includes(q.toLowerCase()) ||
            (u.email || "").toLowerCase().includes(q.toLowerCase())
          : true
      )
      .filter((u) => (roleFilter ? u.role === roleFilter : true))
      .filter((u) =>
        countryFilter ? u.assigned_country === countryFilter : true
      );
  }, [users, q, roleFilter, countryFilter]);

  // ✅ Handlers
  const handleSuspendToggle = async (user) => {
    const action = user.is_active ? "suspend" : "unsuspend";
    if (!confirm(`Are you sure you want to ${action} ${user.name}?`)) return;
    try {
      await suspendMut.mutateAsync({ email: user.email, action });
    } catch {
      alert("Failed to change user status.");
    }
  };

  // ✅ Profile modal
  const ProfileModal = ({ user, onClose }) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white dark:bg-gray-900 rounded-xl shadow-xl p-6 z-10">
        <h3 className="text-xl font-semibold mb-4">User Profile</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500">Full Name</p>
            <p className="font-medium">{user.name}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Email</p>
            <p className="font-medium">{user.email}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Phone</p>
            <p className="font-medium">{user.phone || "—"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Role</p>
            <p className="font-medium capitalize">{user.role}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Country</p>
            <p className="font-medium">{user.assigned_country || "—"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Status</p>
            <p
              className={`font-medium ${
                user.is_active ? "text-green-600" : "text-red-600"
              }`}
            >
              {user.is_active ? "Active" : "Suspended"}
            </p>
          </div>
        </div>
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );

  // ✅ Render
  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Manage Users</h2>
          <p className="text-sm text-gray-500">
            Edit, view, suspend, and manage users.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search..."
              className="pl-10 pr-3 py-2 rounded border w-64"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="p-2 rounded border"
          >
            <option value="">All roles</option>
            <option value="cashier">Cashier</option>
            <option value="agent">Agent</option>
            <option value="manager">Manager</option>
          </select>

          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="p-2 rounded border"
          >
            <option value="">All countries</option>
            <option value="nigeria">Nigeria</option>
            <option value="niger">Niger</option>
            <option value="cameroon">Cameroon</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold">Name</th>
              <th className="px-4 py-3 text-left text-xs font-semibold">Email</th>
              <th className="px-4 py-3 text-left text-xs font-semibold">Role</th>
              <th className="px-4 py-3 text-left text-xs font-semibold">Country</th>
              <th className="px-4 py-3 text-left text-xs font-semibold">Status</th>
              <th className="px-4 py-3 text-right text-xs font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="p-6 text-center">
                  Loading users…
                </td>
              </tr>
            ) : isError ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-red-600">
                  Failed to load users.
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-gray-500">
                  No users found.
                </td>
              </tr>
            ) : (
              filtered.map((u) => (
                <tr
                  key={u.id}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700/30"
                >
                  <td className="px-4 py-3">{u.name}</td>
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3 capitalize">{u.role}</td>
                  <td className="px-4 py-3">{u.assigned_country || "—"}</td>
                  <td className="px-4 py-3">
                    {u.is_active ? (
                      <span className="text-sm px-2 py-1 rounded bg-green-100 text-green-700">
                        Active
                      </span>
                    ) : (
                      <span className="text-sm px-2 py-1 rounded bg-red-100 text-red-700">
                        Suspended
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      {/* Profile */}
                      <button
                        onClick={() => {
                          setSelectedUser(u);
                          setShowProfileModal(true);
                        }}
                        title="View Profile"
                        className="px-3 py-1 rounded border text-blue-600 hover:bg-blue-50"
                      >
                        <FaUserCircle />
                      </button>

                      {/* Edit */}
                      <button
                        onClick={() => {
                          setSelectedUser(u);
                          setShowEditModal(true);
                        }}
                        title="Edit User"
                        className="px-3 py-1 rounded border text-green-600 hover:bg-green-50"
                      >
                        <FaUserEdit />
                      </button>

                      {/* Suspend */}
                      <button
                        onClick={() => handleSuspendToggle(u)}
                        title={u.is_active ? "Suspend" : "Unsuspend"}
                        className="px-3 py-1 rounded border text-red-600 hover:bg-red-50"
                      >
                        <FaUserTimes />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ✅ Edit Modal */}
      {showEditModal && selectedUser && (
        <EditUserModal
          isOpen={showEditModal}
          selectedUser={selectedUser}
          onClose={() => {
            setShowEditModal(false);
            setSelectedUser(null);
          }}
          onUpdateSuccess={() => {
            qc.invalidateQueries({ queryKey: ["usersList"] });
            setShowEditModal(false);
          }}
        />
      )}

      {/* ✅ Profile Modal */}
      {showProfileModal && selectedUser && (
        <ProfileModal
          user={selectedUser}
          onClose={() => {
            setShowProfileModal(false);
            setSelectedUser(null);
          }}
        />
      )}
    </div>
  );
}
