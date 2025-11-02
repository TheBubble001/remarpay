// src/components/users/UserFormModal.jsx
import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { useCreateUser, useAssignRole } from "../../api/hooks/useUsers";

export default function UserFormModal({ user, onClose }) {
  const isEdit = Boolean(user);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "",
    assigned_country: "",
  });

  const createUser = useCreateUser();
  const assignRole = useAssignRole();

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        password: "",
        role: user.role || "",
        assigned_country: user.assigned_country || "",
      });
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.role) {
      alert("Name, Email, and Role are required.");
      return;
    }

    try {
      if (isEdit) {
        await assignRole.mutateAsync({
          id: user.id,
          payload: {
            role: form.role,
            assigned_country: form.assigned_country || null,
          },
        });
        alert("Role updated successfully!");
      } else {
        await createUser.mutateAsync(form);
        alert("User created successfully!");
      }
      onClose();
    } catch (err) {
      console.error(err);
      alert("An error occurred. Please try again.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-[#041c05] rounded-2xl w-full max-w-md p-6 shadow-lg relative animate-fadeIn">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-500 hover:text-red-600"
        >
          <X size={20} />
        </button>

        <h2 className="text-xl font-semibold text-[#D4AF37] mb-4">
          {isEdit ? "Edit User Role" : "Create New User"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              className="w-full p-2 border rounded-md bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
              disabled={isEdit}
            />
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              className="w-full p-2 border rounded-md bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
              disabled={isEdit}
            />
          </div>

          {/* Phone (only for creation) */}
          {!isEdit && (
            <div>
              <label className="block text-sm font-medium mb-1">Phone</label>
              <input
                type="text"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                className="w-full p-2 border rounded-md bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
              />
            </div>
          )}

          {/* Password (only for creation) */}
          {!isEdit && (
            <div>
              <label className="block text-sm font-medium mb-1">Password</label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                className="w-full p-2 border rounded-md bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
              />
            </div>
          )}

          {/* Role */}
          <div>
            <label className="block text-sm font-medium mb-1">Role</label>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              className="w-full p-2 border rounded-md bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
            >
              <option value="">-- Select Role --</option>
              <option value="cashier">Cashier</option>
              <option value="agent">Agent</option>
              <option value="manager">Manager</option>
            </select>
          </div>

          {/* Assigned Country (for agent only) */}
          {form.role === "agent" && (
            <div>
              <label className="block text-sm font-medium mb-1">
                Assigned Country
              </label>
              <select
                name="assigned_country"
                value={form.assigned_country}
                onChange={handleChange}
                className="w-full p-2 border rounded-md bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
              >
                <option value="">-- Select Country --</option>
                <option value="nigeria">Nigeria</option>
                <option value="niger">Niger</option>
                <option value="cameroon">Cameroon</option>
              </select>
            </div>
          )}

          <div className="flex justify-end mt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 mr-2 rounded-md border dark:border-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#014421] hover:bg-[#027d4f] text-white rounded-md"
            >
              {isEdit ? "Save Changes" : "Create User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
