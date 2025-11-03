// src/pages/shared/EditProfile.jsx
import React, { useEffect, useState } from "react";
import axios from "../../api/axios";
import { useNavigate } from "react-router-dom";
import { FaArrowLeft, FaUserCircle, FaEnvelope, FaPhone, FaUser } from "react-icons/fa";

export default function EditProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  // Fetch user profile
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

  // Handle form change
  const handleChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  // Handle profile picture change
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setProfile({ ...profile, profile_pic: file });
    setPreview(URL.createObjectURL(file));
  };

  // Handle save
  const handleSave = async (e) => {
    e.preventDefault();
    setUpdating(true);
    setMessage({ type: "", text: "" });

    const formData = new FormData();
    if (profile.name) formData.append("name", profile.name);
    if (profile.email) formData.append("email", profile.email);
    if (profile.phone) formData.append("phone", profile.phone);
    if (profile.profile_pic instanceof File)
      formData.append("profile_pic", profile.profile_pic);

    try {
      const response = await axios.put("/accounts/profile/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setMessage({ type: "success", text: "Profile updated successfully!" });
      setTimeout(() => navigate("/profile"), 1500);
    } catch (error) {
      console.error(error);
      setMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          "Failed to update profile. Please try again.",
      });
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400 text-lg font-medium">
            Loading profile...
          </p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-16 text-red-500 dark:text-red-400">
        Failed to load profile data.
      </div>
    );
  }

  const isPrivileged = ["manager", "tech-admin"].includes(profile.role);

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center mb-8">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-[#D4AF37] hover:text-[#C19B2B] transition"
        >
          <FaArrowLeft className="mr-2" /> Back
        </button>
      </div>

      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6 text-center">
        Edit Profile
      </h1>

      {message.text && (
        <div
          className={`mb-6 p-4 rounded-lg text-center font-medium ${
            message.type === "success"
              ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300"
              : "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300"
          }`}
        >
          {message.text}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl p-8 space-y-6"
      >
        {/* Profile picture */}
        <div className="flex flex-col items-center">
          <div className="relative">
            {preview ? (
              <img
                src={preview}
                alt="Preview"
                className="w-32 h-32 rounded-full object-cover border-4 border-[#D4AF37]"
              />
            ) : profile.profile_pic ? (
              <img
                src={profile.profile_pic}
                alt="Current"
                className="w-32 h-32 rounded-full object-cover border-4 border-[#D4AF37]"
              />
            ) : (
              <FaUserCircle className="text-gray-400 dark:text-gray-600" size={120} />
            )}
          </div>
          <label
            htmlFor="profile_pic"
            className="mt-3 px-4 py-2 bg-[#D4AF37] hover:bg-[#C19B2B] text-white text-sm font-medium rounded-xl cursor-pointer transition"
          >
            Change Photo
          </label>
          <input
            id="profile_pic"
            name="profile_pic"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Editable fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Name */}
          <div>
            <label className="flex items-center text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
              <FaUser className="mr-2 text-[#D4AF37]" /> Full Name
            </label>
            <input
              type="text"
              name="name"
              value={profile.name || ""}
              onChange={handleChange}
              disabled={!isPrivileged}
              className={`w-full px-4 py-3 rounded-xl border ${
                isPrivileged
                  ? "border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-[#D4AF37]"
                  : "border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-900/40 cursor-not-allowed"
              } text-gray-900 dark:text-gray-100 bg-transparent transition`}
            />
          </div>

          {/* Email */}
          <div>
            <label className="flex items-center text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
              <FaEnvelope className="mr-2 text-[#D4AF37]" /> Email
            </label>
            <input
              type="email"
              name="email"
              value={profile.email || ""}
              onChange={handleChange}
              disabled={!isPrivileged}
              className={`w-full px-4 py-3 rounded-xl border ${
                isPrivileged
                  ? "border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-[#D4AF37]"
                  : "border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-900/40 cursor-not-allowed"
              } text-gray-900 dark:text-gray-100 bg-transparent transition`}
            />
          </div>

          {/* Phone */}
          <div className="sm:col-span-2">
            <label className="flex items-center text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
              <FaPhone className="mr-2 text-[#D4AF37]" /> Phone Number
            </label>
            <input
              type="tel"
              name="phone"
              value={profile.phone || ""}
              onChange={handleChange}
              placeholder="+234..."
              className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-[#D4AF37] text-gray-900 dark:text-gray-100 bg-transparent transition"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="pt-6 text-center">
          <button
            type="submit"
            disabled={updating}
            className="px-8 py-3 bg-[#D4AF37] hover:bg-[#C19B2B] text-white font-semibold rounded-xl transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5 disabled:opacity-60"
          >
            {updating ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
