// src/pages/manager/UsersPage.jsx
import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../api/axios";
import { FaPlus, FaUserEdit, FaUserShield, FaUserTimes, FaSearch, FaKey } from "react-icons/fa";

/**
 * UsersPage (Manager)
 * - Uses only the provided endpoints (safe option)
 * - Create user, assign role/country, suspend/unsuspend, reset (tech-admin only), view profile (read-only)
 *
 * Notes:
 * - Reset credentials endpoint requires tech-admin permission on the backend. The Reset button
 *   will only appear when localStorage userRole === 'tech-admin'.
 * - Profile edits for arbitrary users are disabled for managers (backend lacks generic /accounts/<pk>/).
 */

const BRAND = { green: "#041c05ff", gold: "#D4AF37" };

export default function UsersPage() {
  const qc = useQueryClient();
  const roleLocal = localStorage.getItem("userRole") || "guest";
  const isTechAdmin = roleLocal === "tech-admin";

  // UI state
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [countryFilter, setCountryFilter] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);

  // 1) Fetch users
  const { data, isLoading, isError } = useQuery({
    queryKey: ["usersList"],
    queryFn: async () => {
      const res = await api.get("/accounts/list/");
      return res.data.results ?? res.data; // support both shapes
    },
    staleTime: 30_000,
  });

  const users = data ?? [];

  // 2) Mutations
  const createUserMut = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post("/accounts/register/", payload);
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["usersList"] }),
  });

  const assignRoleMut = useMutation({
    mutationFn: async ({ id, payload }) => {
      // PATCH /accounts/<pk>/assign-role/
      const res = await api.patch(`/accounts/${id}/assign-role/`, payload);
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["usersList"] }),
  });

  const suspendMut = useMutation({
    mutationFn: async ({ email, action }) => {
      const res = await api.post("/accounts/suspend/", { email, action });
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["usersList"] }),
  });

  const resetMut = useMutation({
    mutationFn: async ({ id, payload }) => {
      const res = await api.patch(`/accounts/${id}/reset/`, payload);
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["usersList"] }),
  });

  // 3) Filters (client side — small user count)
  const filtered = useMemo(() => {
    return users
      .filter(Boolean)
      .filter((u) => u !== null)
      .filter((u) => (u.role === "tech-admin" ? false : true)) // UI excludes tech-admins by default
      .filter((u) => (q ? (u.name || "").toLowerCase().includes(q.toLowerCase()) || (u.email || "").toLowerCase().includes(q.toLowerCase()) : true))
      .filter((u) => (roleFilter ? u.role === roleFilter : true))
      .filter((u) => (countryFilter ? (u.assigned_country || "") === countryFilter : true));
  }, [users, q, roleFilter, countryFilter]);

  // Helpers
  const openAssign = (user) => {
    setSelectedUser(user);
    setShowAssignModal(true);
  };

  const openProfile = (user) => {
    setSelectedUser(user);
    setShowProfileModal(true);
  };

  const openReset = (user) => {
    setSelectedUser(user);
    setShowResetModal(true);
  };

  // Handlers
  const handleCreate = async (payload, setLocalError, onDone) => {
    try {
      await createUserMut.mutateAsync(payload);
      onDone?.();
      setShowCreateModal(false);
    } catch (err) {
      setLocalError(err?.response?.data || "Failed to create user");
    }
  };

  const handleAssign = async ({ id, role, assigned_country }, setLocalError, onDone) => {
    try {
      await assignRoleMut.mutateAsync({ id, payload: { role, assigned_country } });
      onDone?.();
      setShowAssignModal(false);
    } catch (err) {
      setLocalError(err?.response?.data || "Failed to update role");
    }
  };

  const handleSuspendToggle = async (user) => {
    const action = user.is_active ? "suspend" : "unsuspend";
    if (!confirm(`Are you sure you want to ${action} ${user.name} (${user.email})?`)) return;
    try {
      await suspendMut.mutateAsync({ email: user.email, action });
      // success — query invalidated by onSuccess
    } catch (err) {
      alert("Failed to change user status");
      console.error(err);
    }
  };

  const handleReset = async ({ id, email, password }, setLocalError, onDone) => {
    try {
      await resetMut.mutateAsync({ id, payload: { email, password } });
      onDone?.();
      setShowResetModal(false);
    } catch (err) {
      setLocalError(err?.response?.data || "Failed to reset credentials");
    }
  };

  // Small components (modals)
  const Modal = ({ title, children, onClose }) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white dark:bg-gray-900 rounded-xl shadow-xl p-6 z-10">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onClose} className="text-gray-500">✖</button>
        </div>
        {children}
      </div>
    </div>
  );

  // Create user form
  const CreateUserForm = ({ onCreate, onCancel }) => {
    const [form, setForm] = useState({ name: "", email: "", phone: "", role: "cashier", password: "", confirm_password: "" });
    const [error, setError] = useState("");

    const submit = (e) => {
      e.preventDefault();
      setError("");
      if (!form.name || !form.email || !form.password || !form.confirm_password) {
        setError("Name, email and password are required.");
        return;
      }
      if (form.password !== form.confirm_password) {
        setError("Passwords do not match.");
        return;
      }
      onCreate(form, setError, () => setForm({ name: "", email: "", phone: "", role: "cashier", password: "", confirm_password: "" }));
    };

    return (
      <form onSubmit={submit} className="space-y-4">
        {error && <div className="bg-red-50 text-red-700 p-2 rounded">{String(error)}</div>}
        <div>
          <label className="block text-sm font-medium">Full name</label>
          <input value={form.name} onChange={(e)=>setForm({...form, name: e.target.value})} className="mt-1 w-full p-2 rounded border" />
        </div>
        <div>
          <label className="block text-sm font-medium">Email</label>
          <input value={form.email} onChange={(e)=>setForm({...form, email: e.target.value})} type="email" className="mt-1 w-full p-2 rounded border" />
        </div>
        <div>
          <label className="block text-sm font-medium">Phone (optional)</label>
          <input value={form.phone} onChange={(e)=>setForm({...form, phone: e.target.value})} className="mt-1 w-full p-2 rounded border" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium">Role</label>
            <select value={form.role} onChange={(e)=>setForm({...form, role: e.target.value})} className="mt-1 w-full p-2 rounded border">
              <option value="cashier">Cashier</option>
              <option value="agent">Agent</option>
              <option value="manager">Manager</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Password</label>
            <input type="password" value={form.password} onChange={(e)=>setForm({...form, password: e.target.value})} className="mt-1 w-full p-2 rounded border" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium">Confirm Password</label>
          <input type="password" value={form.confirm_password} onChange={(e)=>setForm({...form, confirm_password: e.target.value})} className="mt-1 w-full p-2 rounded border" />
        </div>

        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onCancel} className="px-4 py-2 rounded bg-gray-200">Cancel</button>
          <button type="submit" className="px-4 py-2 rounded" style={{ backgroundColor: BRAND.green, color: "white" }}>
            {createUserMut.isLoading ? "Creating..." : "Create"}
          </button>
        </div>
      </form>
    );
  };

  // Assign role form (modal)
  const AssignRoleForm = ({ user, onSave, onClose }) => {
    const [role, setRole] = useState(user?.role || "cashier");
    const [assigned_country, setAssignedCountry] = useState(user?.assigned_country || "");
    const [error, setError] = useState("");

    const submit = (e) => {
      e.preventDefault();
      setError("");
      if (role === "agent" && !assigned_country) {
        setError("Assigned country is required for agents.");
        return;
      }
      onSave({ id: user.id, role, assigned_country }, setError, () => {});
    };

    return (
      <form onSubmit={submit} className="space-y-4">
        {error && <div className="bg-red-50 text-red-700 p-2 rounded">{String(error)}</div>}
        <div>
          <label className="block text-sm font-medium">User</label>
          <div className="mt-1">{user.name} ({user.email})</div>
        </div>
        <div>
          <label className="block text-sm font-medium">Role</label>
          <select value={role} onChange={(e)=>setRole(e.target.value)} className="mt-1 w-full p-2 rounded border">
            <option value="cashier">Cashier</option>
            <option value="agent">Agent</option>
            <option value="manager">Manager</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium">Assigned Country (agents only)</label>
          <select value={assigned_country} onChange={(e)=>setAssignedCountry(e.target.value)} className="mt-1 w-full p-2 rounded border">
            <option value="">—</option>
            <option value="nigeria">Nigeria</option>
            <option value="niger">Niger</option>
            <option value="cameroon">Cameroon</option>
          </select>
        </div>

        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded bg-gray-200">Cancel</button>
          <button type="submit" className="px-4 py-2 rounded" style={{ backgroundColor: BRAND.gold, color: "black" }}>
            {assignRoleMut.isLoading ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    );
  };

  // Reset credentials form (visible only to tech-admin)
  const ResetForm = ({ user, onSave, onClose }) => {
    const [form, setForm] = useState({ email: user.email || "", password: "" });
    const [error, setError] = useState("");

    const submit = (e) => {
      e.preventDefault();
      setError("");
      if (!form.email && !form.password) {
        setError("Provide at least a new email or new password.");
        return;
      }
      onSave({ id: user.id, email: form.email, password: form.password }, setError, () => {});
    };

    return (
      <form onSubmit={submit} className="space-y-4">
        {error && <div className="bg-red-50 text-red-700 p-2 rounded">{String(error)}</div>}
        <div>
          <label className="block text-sm font-medium">Email</label>
          <input value={form.email} onChange={(e)=>setForm({...form, email: e.target.value})} className="mt-1 w-full p-2 rounded border" />
        </div>
        <div>
          <label className="block text-sm font-medium">New Password</label>
          <input type="password" value={form.password} onChange={(e)=>setForm({...form, password: e.target.value})} className="mt-1 w-full p-2 rounded border" />
        </div>

        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded bg-gray-200">Cancel</button>
          <button type="submit" className="px-4 py-2 rounded bg-red-600 text-white">
            {resetMut.isLoading ? "Saving..." : "Reset"}
          </button>
        </div>
      </form>
    );
  };

  // Profile view (read-only)
  const ProfilePanel = ({ user, onClose }) => (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className="text-xs text-gray-500">Name</div>
          <div className="font-medium">{user.name}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500">Email</div>
          <div className="font-medium">{user.email}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500">Phone</div>
          <div className="font-medium">{user.phone || "—"}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500">Role</div>
          <div className="font-medium">{user.role}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500">Assigned Country</div>
          <div className="font-medium">{user.assigned_country || "—"}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500">Joined</div>
          <div className="font-medium">{new Date(user.created_at).toLocaleDateString()}</div>
        </div>
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <button onClick={onClose} className="px-4 py-2 rounded bg-gray-200">Close</button>
      </div>
    </div>
  );

  // Render
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Manage Users</h2>
          <p className="text-sm text-gray-500">Create, assign roles/countries, suspend and reset users.</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={q} onChange={(e)=>setQ(e.target.value)} placeholder="Search name or email..." className="pl-10 pr-3 py-2 rounded border w-64" />
          </div>

          <select value={roleFilter} onChange={(e)=>setRoleFilter(e.target.value)} className="p-2 rounded border">
            <option value="">All roles</option>
            <option value="cashier">Cashier</option>
            <option value="agent">Agent</option>
            <option value="manager">Manager</option>
          </select>

          <select value={countryFilter} onChange={(e)=>setCountryFilter(e.target.value)} className="p-2 rounded border">
            <option value="">All countries</option>
            <option value="nigeria">Nigeria</option>
            <option value="niger">Niger</option>
            <option value="cameroon">Cameroon</option>
          </select>

          <button onClick={()=>setShowCreateModal(true)} className="flex items-center gap-2 px-4 py-2 rounded" style={{ backgroundColor: BRAND.green, color: "white" }}>
            <FaPlus /> Create
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold">Name</th>
              <th className="px-4 py-3 text-left text-xs font-semibold">Email</th>
              <th className="px-4 py-3 text-left text-xs font-semibold">Role</th>
              <th className="px-4 py-3 text-left text-xs font-semibold">Assigned Country</th>
              <th className="px-4 py-3 text-left text-xs font-semibold">Status</th>
              <th className="px-4 py-3 text-right text-xs font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {isLoading ? (
              <tr><td colSpan={6} className="p-6 text-center">Loading users…</td></tr>
            ) : isError ? (
              <tr><td colSpan={6} className="p-6 text-center text-red-600">Failed to load users.</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-gray-500">No users found.</td></tr>
            ) : (
              filtered.map(u => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">{u.name}</td>
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3 capitalize">{u.role}</td>
                  <td className="px-4 py-3">{u.assigned_country || "—"}</td>
                  <td className="px-4 py-3">
                    {u.is_active ? <span className="text-sm px-2 py-1 rounded bg-green-100 text-green-700">Active</span> : <span className="text-sm px-2 py-1 rounded bg-red-100 text-red-700">Suspended</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button onClick={()=>openProfile(u)} title="View profile" className="px-3 py-1 rounded border text-sm">View</button>

                      <button onClick={()=>openAssign(u)} title="Assign role / country" className="px-3 py-1 rounded border text-sm">
                        <FaUserEdit />
                      </button>

                      <button onClick={()=>handleSuspendToggle(u)} title={u.is_active ? "Suspend" : "Unsuspend"} className="px-3 py-1 rounded border text-sm">
                        <FaUserTimes />
                      </button>

                      {isTechAdmin && (
                        <button onClick={()=>openReset(u)} title="Reset credentials (tech-admin only)" className="px-3 py-1 rounded border text-sm">
                          <FaKey />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modals */}
      {showCreateModal && (
        <Modal title="Create User" onClose={()=>setShowCreateModal(false)}>
          <CreateUserForm onCreate={handleCreate} onCancel={()=>setShowCreateModal(false)} />
        </Modal>
      )}

      {showAssignModal && selectedUser && (
        <Modal title="Assign Role / Country" onClose={()=>{ setShowAssignModal(false); setSelectedUser(null); }}>
          <AssignRoleForm user={selectedUser} onSave={handleAssign} onClose={()=>{ setShowAssignModal(false); setSelectedUser(null); }} />
        </Modal>
      )}

      {showProfileModal && selectedUser && (
        <Modal title="User Profile" onClose={()=>{ setShowProfileModal(false); setSelectedUser(null); }}>
          <ProfilePanel user={selectedUser} onClose={()=>{ setShowProfileModal(false); setSelectedUser(null); }} />
        </Modal>
      )}

      {showResetModal && selectedUser && isTechAdmin && (
        <Modal title="Reset Credentials" onClose={()=>{ setShowResetModal(false); setSelectedUser(null); }}>
          <ResetForm user={selectedUser} onSave={(payload, setError, done)=>handleReset({ id: selectedUser.id, ...payload }, setError, done)} onClose={()=>{ setShowResetModal(false); setSelectedUser(null); }} />
        </Modal>
      )}
    </div>
  );
}
