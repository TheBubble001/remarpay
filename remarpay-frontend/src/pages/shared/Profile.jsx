import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "../../api/axios";
import {
  FaUserCircle,
  FaEnvelope,
  FaPhone,
  FaCalendar,
  FaBriefcase,
} from "react-icons/fa";
import defaultAvatar from "../../assets/defaultAvatar.jpg";
const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const BRAND = {
    gold: "#D4AF37",
    green: "#041C05",
  };

  // Fetch profile data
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

  // Loading state
  if (loading)
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="text-center animate-fadeIn">
          <div
            className="w-16 h-16 border-4 border-t-transparent rounded-full mx-auto mb-4 animate-spin"
            style={{ borderColor: `${BRAND.gold}` }}
          ></div>
          <p className="text-gray-600 dark:text-gray-400 text-lg font-medium">
            Loading profile...
          </p>
        </div>
      </div>
    );

  // Error state
  if (!profile)
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-8 max-w-md text-center animate-fadeIn">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <h3 className="text-xl font-semibold text-red-800 dark:text-red-300 mb-2">
            Unable to Load Profile
          </h3>
          <p className="text-red-600 dark:text-red-400">
            Failed to load profile data. Please try again later.
          </p>
        </div>
      </div>
    );

  // Role color badges
  const getRoleBadgeColor = (role) => {
    const colors = {
      "tech-admin":
        "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
      manager:
        "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
      agent:
        "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
      cashier:
        "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    };
    return colors[role] || "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300";
  };

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 animate-fadeIn">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <header className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-2">
            My Profile
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            View your account information and details
          </p>
        </header>

        {/* Profile Card */}
        <section className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl overflow-hidden">
          {/* Gradient Header */}
          <div
            className="h-32 bg-gradient-to-r from-[#D4AF37] to-[#F4D03F] relative"
            aria-label="Profile cover background"
          >
            <div className="absolute -bottom-16 left-1/2 transform -translate-x-1/2">
              {profile.profile_pic ? (
                // <img
                //   src={profile.profile_pic}
                //   alt={`${profile.name}'s profile`}
                //   className="w-32 h-32 rounded-full object-cover border-4 border-white dark:border-gray-800 shadow-xl"
                // />
                <img
                src={
                    profile.profile_pic
                    ? (profile.profile_pic.startsWith("http")
                        ? profile.profile_pic
                        : `${BASE_URL}${profile.profile_pic}`)
                    : defaultAvatar
                }
                onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = defaultAvatar;
                }}
                alt={profile.name || "User avatar"}
                className="w-32 h-32 rounded-full object-cover border-4 border-white dark:border-gray-800 shadow-xl"
                />


              ) : (
                <div className="w-32 h-32 rounded-full border-4 border-white dark:border-gray-800 shadow-xl bg-white dark:bg-gray-700 flex items-center justify-center">
                  <FaUserCircle
                    size={120}
                    className="text-[#D4AF37]"
                    aria-label="Default user icon"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="pt-20 pb-8 px-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">
                {profile.name}
              </h2>
              <span
                className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold ${getRoleBadgeColor(
                  profile.role
                )}`}
              >
                <FaBriefcase className="mr-2" />
                {profile.role.replace("-", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
              </span>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
              {/* Email */}
              <div className="group">
                <label className="flex items-center text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
                  <FaEnvelope className="mr-2 text-[#D4AF37]" />
                  Email Address
                </label>
                <div className="bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl p-4 transition-all group-hover:border-[#D4AF37] group-hover:shadow-md">
                  <p className="text-gray-900 dark:text-gray-100 font-medium break-all">
                    {profile.email}
                  </p>
                </div>
              </div>

              {/* Phone */}
              <div className="group">
                <label className="flex items-center text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
                  <FaPhone className="mr-2 text-[#D4AF37]" />
                  Phone Number
                </label>
                <div className="bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl p-4 transition-all group-hover:border-[#D4AF37] group-hover:shadow-md">
                  <p className="text-gray-900 dark:text-gray-100 font-medium">
                    {profile.phone || (
                      <span className="text-gray-400 dark:text-gray-600 italic">
                        Not provided
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Joined Date */}
              <div className="group md:col-span-2">
                <label className="flex items-center text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
                  <FaCalendar className="mr-2 text-[#D4AF37]" />
                  Member Since
                </label>
                <div className="bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl p-4 transition-all group-hover:border-[#D4AF37] group-hover:shadow-md">
                  <p className="text-gray-900 dark:text-gray-100 font-medium">
                    {new Date(profile.created_at).toLocaleDateString("en-US", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
              </div>
            </div>

            {/* Edit Profile Button */}
            <div className="mt-8 flex justify-center">
              <button
                onClick={() => navigate("/dashboard/profile/edit")}
                className="px-6 py-3 bg-[#D4AF37] hover:bg-[#C19B2B] text-white font-semibold rounded-xl transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              >
                Edit Profile
              </button>
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 text-center border-t-4 border-[#D4AF37]">
            <div className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
              {Math.floor(
                (Date.now() - new Date(profile.created_at)) /
                  (1000 * 60 * 60 * 24)
              )}
            </div>
            <div className="text-gray-600 dark:text-gray-400 text-sm font-medium">
              Days Active
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 text-center border-t-4 border-blue-500">
            <div className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
              ✓
            </div>
            <div className="text-gray-600 dark:text-gray-400 text-sm font-medium">
              Account Verified
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 text-center border-t-4 border-green-500">
            <div className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
              Active
            </div>
            <div className="text-gray-600 dark:text-gray-400 text-sm font-medium">
              Account Status
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
