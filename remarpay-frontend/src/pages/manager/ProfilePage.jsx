// src/pages/manager/ProfilePage.jsx
import React, { useEffect, useState } from "react";
import axios from "../../api/axios";
import { FaUser, FaEnvelope, FaGlobe, FaBriefcase, FaCalendarAlt, FaEdit } from "react-icons/fa";

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await axios.get("/accounts/profile/");
        setProfile(data);
      } catch (err) {
        setError("Failed to load profile data.");
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  if (loading) {
    return <div className="text-center text-gray-600 dark:text-gray-300 mt-10">Loading profile...</div>;
  }

  if (error) {
    return <div className="text-center text-red-500 mt-10">{error}</div>;
  }

  return (
    <div className="max-w-3xl mx-auto bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-6 sm:p-10 border border-gray-200 dark:border-gray-700">
      {/* Header Section */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold text-[#041c05ff] dark:text-[#D4AF37]">
          My Profile
        </h2>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-[#D4AF37] text-black font-medium rounded-lg hover:opacity-90 transition-all"
        >
          <FaEdit />
          Edit Profile
        </button>
      </div>

      {/* Profile Info */}
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <FaUser className="text-[#D4AF37]" />
          <span className="font-medium">{profile?.name || "N/A"}</span>
        </div>

        <div className="flex items-center gap-3">
          <FaEnvelope className="text-[#D4AF37]" />
          <span>{profile?.email || "N/A"}</span>
        </div>

        <div className="flex items-center gap-3">
          <FaBriefcase className="text-[#D4AF37]" />
          <span className="capitalize">{profile?.role || "N/A"}</span>
        </div>

        {profile?.assigned_country && (
          <div className="flex items-center gap-3">
            <FaGlobe className="text-[#D4AF37]" />
            <span className="capitalize">{profile.assigned_country}</span>
          </div>
        )}

        <div className="flex items-center gap-3">
          <FaCalendarAlt className="text-[#D4AF37]" />
          <span>
            Joined:{" "}
            {profile?.date_joined
              ? new Date(profile.date_joined).toLocaleDateString()
              : "N/A"}
          </span>
        </div>
      </div>
    </div>
  );
}
