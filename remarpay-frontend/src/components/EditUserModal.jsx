// src/components/EditUserModal.jsx
import React, { useState } from "react";
import axios from "../api/axios";
import { X } from "lucide-react";

const EditUserModal = ({ isOpen, onClose, selectedUser, onUpdateSuccess }) => {
  if (!isOpen || !selectedUser) return null;

  const [activeTab, setActiveTab] = useState("edit");
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: selectedUser.name || "",
    email: selectedUser.email || "",
    phone: selectedUser.phone || "",
    role: selectedUser.role || "",
    assigned_country: selectedUser.assigned_country || "",
  });

  const [passwords, setPasswords] = useState({
    new_password: "",
    confirm_password: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswords((prev) => ({ ...prev, [name]: value }));
  };

  // -------------------------
  // Update user info
  // -------------------------
  const handleUpdateInfo = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem("access");
      const res = await axios.put(
        `/accounts/${selectedUser.id}/update/`,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.status === 200) {
        onUpdateSuccess();
        alert("User information updated successfully!");
        onClose();
      }
    } catch (error) {
      console.error(error);
      alert("Failed to update user info.");
    } finally {
      setLoading(false);
    }
  };

  // -------------------------
  // Change user password
  // -------------------------
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.new_password !== passwords.confirm_password) {
      alert("Passwords do not match!");
      return;
    }
    setLoading(true);
    try {
      const token = localStorage.getItem("access");
      const res = await axios.patch(
        `/accounts/${selectedUser.id}/reset/`,
        { password: passwords.new_password },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.status === 200) {
        alert("Password updated successfully!");
        setPasswords({ new_password: "", confirm_password: "" });
        onClose();
      }
    } catch (error) {
      console.error(error);
      alert("Failed to change password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-lg shadow-xl p-6 relative">
        {/* Header */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-500 hover:text-red-500"
        >
          <X size={20} />
        </button>

        <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">
          Manage User — {selectedUser.name}
        </h2>

        {/* Tabs */}
        <div className="flex space-x-4 border-b border-gray-300 dark:border-gray-700 mb-4">
          <button
            onClick={() => setActiveTab("edit")}
            className={`pb-2 font-medium ${
              activeTab === "edit"
                ? "border-b-2 border-green-600 text-green-600"
                : "text-gray-500"
            }`}
          >
            Edit Info
          </button>
          <button
            onClick={() => setActiveTab("password")}
            className={`pb-2 font-medium ${
              activeTab === "password"
                ? "border-b-2 border-green-600 text-green-600"
                : "text-gray-500"
            }`}
          >
            Change Password
          </button>
        </div>

        {/* Edit Info Tab */}
        {activeTab === "edit" && (
          <form onSubmit={handleUpdateInfo} className="space-y-3">
            <div>
              <label className="block text-sm mb-1">Name</label>
              <input
                type="text"
                name="name"
                className="w-full rounded-lg border-gray-300 dark:bg-gray-800 dark:border-gray-700"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Email</label>
              <input
                type="email"
                name="email"
                className="w-full rounded-lg border-gray-300 dark:bg-gray-800 dark:border-gray-700"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Phone</label>
              <input
                type="text"
                name="phone"
                className="w-full rounded-lg border-gray-300 dark:bg-gray-800 dark:border-gray-700"
                value={formData.phone}
                onChange={handleChange}
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Role</label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full rounded-lg border-gray-300 dark:bg-gray-800 dark:border-gray-700"
              >
                <option value="cashier">Cashier</option>
                <option value="agent">Payment Agent</option>
                <option value="manager">Manager</option>
              </select>
            </div>
            {formData.role === "agent" && (
              <div>
                <label className="block text-sm mb-1">Assigned Country</label>
                <select
                  name="assigned_country"
                  value={formData.assigned_country || ""}
                  onChange={handleChange}
                  className="w-full rounded-lg border-gray-300 dark:bg-gray-800 dark:border-gray-700"
                >
                  <option value="">-- Select Country --</option>
                  <option value="nigeria">Nigeria</option>
                  <option value="niger">Niger</option>
                  <option value="cameroon">Cameroon</option>
                </select>
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition"
            >
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </form>
        )}

        {/* Change Password Tab */}
        {activeTab === "password" && (
          <form onSubmit={handleChangePassword} className="space-y-3">
            <div>
              <label className="block text-sm mb-1">New Password</label>
              <input
                type="password"
                name="new_password"
                className="w-full rounded-lg border-gray-300 dark:bg-gray-800 dark:border-gray-700"
                value={passwords.new_password}
                onChange={handlePasswordChange}
                required
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Confirm Password</label>
              <input
                type="password"
                name="confirm_password"
                className="w-full rounded-lg border-gray-300 dark:bg-gray-800 dark:border-gray-700"
                value={passwords.confirm_password}
                onChange={handlePasswordChange}
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition"
            >
              {loading ? "Changing..." : "Change Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default EditUserModal;
