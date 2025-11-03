// src/pages/shared/Profile.jsx
import React, { useEffect, useState } from "react";
import axios from "../../api/axios";
import { FaUserCircle } from "react-icons/fa";

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch profile data on mount
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await axios.get("/accounts/profile/");
        setProfile(response.data);
      } catch (error) {
        console.error("Error fetching profile:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <p className="text-gray-500 dark:text-gray-400 animate-pulse">
          Loading profile...
        </p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex justify-center items-center h-64">
        <p className="text-red-500">Failed to load profile data.</p>
      </div>
    );
  }

  return (
    <div className="flex justify-center mt-10">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 w-full max-w-md text-center border border-gray-200 dark:border-gray-700">
        {/* Profile picture or placeholder */}
        <div className="flex justify-center mb-6">
          {profile.profile_pic ? (
            <img
              src={profile.profile_pic}
              alt="Profile"
              className="w-24 h-24 rounded-full object-cover border-4 border-[#D4AF37]"
            />
          ) : (
            <FaUserCircle size={96} className="text-[#D4AF37]" />
          )}
        </div>

        {/* User name */}
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-1">
          {profile.name}
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 capitalize">
          {profile.role}
        </p>

        {/* Details */}
        <div className="space-y-4 text-left">
          <div>
            <label className="text-gray-500 dark:text-gray-400 text-sm">Email</label>
            <input
              type="text"
              value={profile.email}
              disabled
              className="w-full mt-1 p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="text-gray-500 dark:text-gray-400 text-sm">Phone</label>
            <input
              type="text"
              value={profile.phone || "—"}
              disabled
              className="w-full mt-1 p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="text-gray-500 dark:text-gray-400 text-sm">Joined On</label>
            <input
              type="text"
              value={new Date(profile.created_at).toLocaleDateString()}
              disabled
              className="w-full mt-1 p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 cursor-not-allowed"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
