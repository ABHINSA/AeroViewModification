// src/pages/AdminDashboard.jsx
import React, { useEffect, useState, useCallback, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import AdminHeader from "../components/AdminHeader";
import { getAllUsers } from "../services/userService";
import { fetchUserDetails } from "../actions/AuthActions";
import { toast } from "react-toastify"; // Ensure toast is imported
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Truck, MapPin, Camera, Edit2, Save, X, Eye, EyeOff } from "lucide-react";
import Cropper from "react-easy-crop";
import Slider from "@mui/material/Slider";
import { getCroppedImg } from "../utils/cropImage";

// Vehicle icons
import CarIcon from "../assets/car.png";
import VanIcon from "../assets/van.png";
import BusIcon from "../assets/bus.png";
import SuvIcon from "../assets/suv.png";
import CabIcon from "../assets/cab.png";
import ForkliftIcon from "../assets/fork lift.png";
import LorryIcon from "../assets/lorry.png";
import CherryIcon from "../assets/cherry.png";

const TYPE_ICONS = { 
  C: CarIcon, 
  V: VanIcon, 
  B: BusIcon, 
  S: SuvIcon, 
  CA: CabIcon, 
  F: ForkliftIcon, 
  L: LorryIcon, 
  CH: CherryIcon 
};

// Fix Leaflet default marker issues
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png").default,
  iconUrl: require("leaflet/dist/images/marker-icon.png").default,
  shadowUrl: require("leaflet/dist/images/marker-shadow.png").default,
});

const AdminDashboard = () => {
  const { userDetails, authKey } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();

  // ===== Profile Edit State =====
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState({
    Name: "",
    MobileNo: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);

  // ===== Profile Image Update =====
  const [previewImage, setPreviewImage] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [profileImageBlob, setProfileImageBlob] = useState(null);
  const [showCropModal, setShowCropModal] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const fileInputRef = useRef(null);

  // Fetch all users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const data = await getAllUsers(authKey);
        setUsers(data);
      } catch (error) {
        console.error("Error fetching users:", error);
      } finally {
        setLoading(false);
      }
    };
    if (authKey) fetchUsers();
  }, [authKey]);

  // Initialize edit form data
  useEffect(() => {
    if (userDetails && !isEditing) {
      setEditFormData({
        Name: userDetails.Name || "",
        MobileNo: userDetails.MobileNo || "",
        password: userDetails.password || "",
      });
    }
  }, [userDetails, isEditing]);

  // Quick stats
  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.status === "Active").length;
  const inactiveUsers = totalUsers - activeUsers;
  const adminAccounts = users.filter((u) => u.role === "Admin").length;

  // Profile image url (cache-busted)
  const profileImageUrl = previewImage || (userDetails?.ServiceNo
    ? `https://aeroviewbackend.dockyardsoftware.com/User/GetUserImg?Sno=${userDetails.ServiceNo}&t=${Date.now()}`
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(userDetails?.Name || "Admin")}&background=0D8ABC&color=fff&size=128`
  );

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = () => {
      setSelectedFile(file);
      setPreviewImage(reader.result);
      setShowCropModal(true);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
    };
    reader.readAsDataURL(file);
  };

  const onCropComplete = useCallback((_, croppedPixels) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const applyCrop = useCallback(async () => {
    if (!croppedAreaPixels || !previewImage) return;
    try {
      const blob = await getCroppedImg(previewImage, croppedAreaPixels);
      setProfileImageBlob(blob);
      setPreviewImage(URL.createObjectURL(blob));
      setShowCropModal(false);
      setSelectedFile(null);
    } catch (err) {
      console.error(err);
    }
  }, [croppedAreaPixels, previewImage]);

  const cancelCrop = () => {
    setPreviewImage(`https://aeroviewbackend.dockyardsoftware.com/User/GetUserImg?Sno=${userDetails?.ServiceNo}&t=${Date.now()}`);
    setSelectedFile(null);
    setProfileImageBlob(null);
    setShowCropModal(false);
  };

  const uploadImageToServer = async (blobOrFile) => {
    const file = blobOrFile instanceof File ? blobOrFile : new File([blobOrFile], `${userDetails.ServiceNo}.jpg`, { type: "image/jpeg" });
    const fd = new FormData();
    fd.append("ServiceNo", userDetails.ServiceNo);
    fd.append("ImageFile", file);

    const uploadUrl = "https://aeroviewbackend.dockyardsoftware.com/User/Fileupload";
    const resp = await fetch(uploadUrl, {
      method: "POST",
      body: fd,
      headers: { "auth-key": authKey }
    });
    if (!resp.ok) throw new Error("Upload failed");
    alert("Profile image updated!");
    setProfileImageBlob(null);
    window.location.reload();
  };

  const handleSaveProfileImage = async () => {
    if (profileImageBlob) {
      await uploadImageToServer(profileImageBlob);
    }
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;

    // Restrict MobileNo to digits only and max 10 chars
    if (name === "MobileNo") {
      if (!/^\d*$/.test(value)) return;
      if (value.length > 10) return;
    }

    // Restrict Name to alphabetic characters and spaces only
    if (name === "Name" && !/^[a-zA-Z\s]*$/.test(value)) {
      return;
    }

    setEditFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validateEditForm = () => {
    if (!editFormData.Name.trim()) {
      alert("Name is required");
      return false;
    }
    if (editFormData.Name.trim().length < 3) {
      alert("Name must be at least 3 characters");
      return false;
    }
    if (!editFormData.MobileNo.trim()) {
      alert("Mobile Number is required");
      return false;
    }
    if (!/^\d{10}$/.test(editFormData.MobileNo)) {
      alert("Mobile Number must be 10 digits");
      return false;
    }
    if (!editFormData.password) {
      alert("Password is required");
      return false;
    }
    if (editFormData.password.length < 8) {
      alert("Password must be at least 8 characters");
      return false;
    }
    return true;
  };

  const handleUpdateProfile = async () => {
    if (!validateEditForm()) return;

    try {
      // Map role and status to short codes to avoid truncation errors
      const mapRoleToCode = (roleName) => {
        if (!roleName) return "E";
        const r = roleName.toString().toUpperCase();
        if (r === "ADMIN" || r === "A") return "A";
        if (r === "EMPLOYEE" || r === "E") return "E";
        if (r === "SUPERVISOR" || r === "S") return "S";
        if (r === "DRIVER" || r === "D") return "D";
        if (r === "ENGINEER" || r === "EN") return "EN";
        return "E"; // Default
      };

      const mapStatusToCode = (statusName) => {
        if (!statusName) return "A";
        const s = statusName.toString().toUpperCase();
        return (s === "ACTIVE" || s === "A") ? "A" : "I";
      };

      const formData = new FormData();
      formData.append("ServiceNo", userDetails.ServiceNo);
      formData.append("Name", editFormData.Name);
      formData.append("MobileNo", editFormData.MobileNo);
      formData.append("role", mapRoleToCode(userDetails.role));
      formData.append("status", mapStatusToCode(userDetails.status));
      formData.append("password", editFormData.password);
      
      if (userDetails.file_path) {
        formData.append("file_path", userDetails.file_path);
      }

      // Using User/Fileupload for details update as well
      const response = await fetch("https://aeroviewbackend.dockyardsoftware.com/User/Fileupload", {
        method: "POST",
        headers: {
          "auth-key": authKey,
          // Content-Type is inferred by the browser for FormData
        },
        body: formData,
      });

      const data = await response.json();

      if (data.statusCode === 200) {
        alert("Profile updated successfully!");
        setIsEditing(false);
        // Fetch fresh user details to update the UI
        dispatch(fetchUserDetails(userDetails.ServiceNo));
      } else {
        alert("Failed to update profile: " + (data.result || "Unknown error"));
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      alert("An error occurred while updating profile.");
    }
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      <AdminHeader sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <main className={`flex-1 transition-all duration-300 p-4 md:p-6 lg:p-8 mt-20 md:mt-6 ${sidebarOpen ? "md:ml-64" : "md:ml-20"}`}>
        
        {/* ===== QUICK ACCESS BUTTONS ===== */}
        <div className="flex flex-col md:flex-row gap-6 mb-8 justify-center items-stretch px-2">
          
          {/* Hero Vehicle Assign Button */}
          <button
            onClick={() => navigate("/admin/vehicle-assign")}
            className="group relative flex-1 max-w-2xl bg-gradient-to-br from-emerald-500 via-green-600 to-emerald-700 text-white p-1 rounded-[2rem] shadow-2xl hover:shadow-emerald-500/30 hover:scale-[1.01] active:scale-[0.99] transition-all duration-300"
          >
            {/* Inner Content with border look */}
            <div className="bg-gradient-to-br from-emerald-500 to-green-600 rounded-[1.8rem] h-full p-5 md:p-8 flex items-center justify-between gap-6 overflow-hidden relative">
              
              {/* Decorative Background Elements */}
              <div className="absolute -right-12 -top-12 w-48 h-48 bg-white/10 rounded-full blur-3xl group-hover:bg-white/20 transition-all duration-700"></div>
              <div className="absolute -left-12 -bottom-12 w-48 h-48 bg-black/10 rounded-full blur-3xl"></div>

              {/* Text Info */}
              <div className="relative z-10 flex flex-col items-start text-left">
                <span className="flex items-center gap-1.5 bg-emerald-900/20 backdrop-blur-md text-emerald-50 text-[10px] md:text-xs font-bold px-3 py-1 rounded-full mb-3 border border-emerald-400/30 uppercase tracking-wider shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-green-300 animate-pulse shadow-[0_0_8px_rgba(134,239,172,0.8)]"></span>
                  Primary Action
                </span>
                <h3 className="text-2xl md:text-4xl font-black italic tracking-wide drop-shadow-sm leading-tight">
                  ASSIGN<br/>VEHICLE
                </h3>
                <p className="text-emerald-50 text-xs md:text-sm mt-2 font-medium max-w-[200px] md:max-w-xs opacity-90 leading-relaxed">
                  Manage driver assignments, vehicle status & fleet operations
                </p>
              </div>

              {/* Animated Icon */}
              <div className="relative z-10 flex-shrink-0">
                <div className="absolute inset-0 bg-white/20 blur-xl rounded-full scale-75 group-hover:scale-110 transition-transform duration-500"></div>
                <div className="relative bg-white/20 backdrop-blur-md p-4 md:p-6 rounded-2xl border border-white/30 shadow-[inset_0_0_20px_rgba(255,255,255,0.2)] group-hover:rotate-3 group-hover:scale-105 transition-all duration-500">
                  <Truck className="w-10 h-10 md:w-16 md:h-16 text-white drop-shadow-lg" strokeWidth={1.5} />
                </div>
              </div>

              {/* "Go" Arrow indicator */}
              <div className="absolute right-5 bottom-5 opacity-40 group-hover:opacity-100 group-hover:translate-x-1.5 transition-all duration-300">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14"></path>
                  <path d="M12 5l7 7-7 7"></path>
                </svg>
              </div>
            </div>
          </button>

          {/* Secondary Quick Action: Map */}
          <button
            onClick={() => navigate("/admin/map")}
            className="group relative flex-initial w-full md:w-auto lg:min-w-[320px] bg-white/80 backdrop-blur-sm border-2 border-blue-100 hover:border-blue-400 p-6 rounded-[2rem] shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex items-center justify-center md:justify-start gap-5"
          >
            <div className="bg-blue-50 p-4 rounded-2xl group-hover:bg-blue-600 transition-colors duration-300 border border-blue-100 shadow-sm relative overflow-hidden group-hover:shadow-lg">
              <MapPin className="w-8 h-8 text-blue-600 group-hover:text-white transition-colors duration-300 relative z-10" strokeWidth={2} />
            </div>
            <div className="text-left">
              <h3 className="text-xl font-bold text-gray-800 group-hover:text-blue-900 transition-colors">Live Map</h3>
              <p className="text-gray-500 text-xs font-medium group-hover:text-blue-600/80 transition-colors mt-0.5">Real-time tracking</p>
            </div>
          </button>
        </div>

        {/* ===== ADMIN INFO + SYSTEM OVERVIEW ===== */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 mb-6">

          {/* ===== ADMINISTRATOR INFO ===== */}
          <div className="bg-white/70 backdrop-blur-md border border-white/20 rounded-2xl p-6 shadow-lg hover:scale-[1.02] transition-all relative">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-blue-900">Administrator</h2>
              {!isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="p-2 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200 transition"
                  title="Edit Profile"
                >
                  <Edit2 size={18} />
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={() => setIsEditing(false)}
                    className="p-2 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition"
                    title="Cancel"
                  >
                    <X size={18} />
                  </button>
                  <button
                    onClick={handleUpdateProfile}
                    className="p-2 bg-green-100 text-green-600 rounded-full hover:bg-green-200 transition"
                    title="Save"
                  >
                    <Save size={18} />
                  </button>
                </div>
              )}
            </div>

            {userDetails ? (
              <div className="space-y-3">
                {/* Profile Picture with Camera Icon */}
                <div className="flex justify-center mb-4 relative">
                  <img
                    src={profileImageUrl}
                    alt="Admin"
                    className="w-28 h-28 rounded-full shadow-md border-4 border-white object-cover hover:scale-105 transition-all"
                  />
                  <Camera
                    size={22}
                    className="absolute bottom-0 right-0 bg-white p-1 rounded-full cursor-pointer hover:bg-gray-200 shadow-md"
                    onClick={() => fileInputRef.current.click()}
                  />
                  <input type="file" ref={fileInputRef} accept="image/*" onChange={handleFileSelect} className="hidden" />
                </div>

                {/* Service Number (Read-only) */}
                <div className="border-b border-gray-200 pb-2">
                  <p className="text-xs font-semibold text-gray-600 uppercase">Service Number</p>
                  <p className="text-lg font-medium text-gray-800">{userDetails.ServiceNo}</p>
                </div>

                {/* Name */}
                <div className="border-b border-gray-200 pb-2">
                  <p className="text-xs font-semibold text-gray-600 uppercase">Name</p>
                  {isEditing ? (
                    <input
                      type="text"
                      name="Name"
                      value={editFormData.Name}
                      onChange={handleEditChange}
                      className="w-full p-1 border rounded mt-1"
                    />
                  ) : (
                    <p className="text-lg font-medium text-gray-800">{userDetails.Name}</p>
                  )}
                </div>

                {/* Mobile Number */}
                <div className="border-b border-gray-200 pb-2">
                  <p className="text-xs font-semibold text-gray-600 uppercase">Mobile Number</p>
                  {isEditing ? (
                    <input
                      type="text"
                      name="MobileNo"
                      value={editFormData.MobileNo}
                      onChange={handleEditChange}
                      className="w-full p-1 border rounded mt-1"
                    />
                  ) : (
                    <p className="text-lg font-medium text-gray-800">{userDetails.MobileNo}</p>
                  )}
                </div>

                {/* Password (Only visible in edit mode) */}
                {isEditing && (
                  <div className="border-b border-gray-200 pb-2">
                    <p className="text-xs font-semibold text-gray-600 uppercase">Password</p>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={editFormData.password}
                        onChange={handleEditChange}
                        className="w-full p-1 border rounded mt-1 pr-8"
                        placeholder="Enter new password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 mt-2">
                  <span className="bg-purple-100 text-purple-900 px-3 py-1 rounded font-semibold">{userDetails.role}</span>
                  <span className="bg-green-100 text-green-900 px-3 py-1 rounded font-semibold">{userDetails.status}</span>
                </div>

                {profileImageBlob && (
                  <button onClick={handleSaveProfileImage} className="mt-3 w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition">
                    Save Profile Image
                  </button>
                )}
              </div>
            ) : (
              <div className="text-center text-gray-600 py-6">Loading administrator information...</div>
            )}
          </div>

          {/* ===== SYSTEM OVERVIEW ===== */}
          <div className="bg-white/70 backdrop-blur-md border border-white/20 rounded-2xl p-6 shadow-lg hover:scale-[1.02] transition-all">
            <h2 className="text-2xl font-bold text-blue-900 mb-4">System Overview</h2>
            <div className="space-y-3">
              {[
                ["Welcome", `Welcome Admin, ${userDetails?.Name?.split(" ")[0]}!`, "bg-blue-50", "text-blue-900"],
                ["System Access", "Full administrative access granted", "bg-green-50", "text-green-900"],
                ["Capabilities", "User management, system configuration, and monitoring", "bg-amber-50", "text-amber-900"]
              ].map(([title, desc, bgClass, textClass]) => (
                <div key={title} className={`${bgClass} border-l-4 border-gray-300 px-3 py-3 rounded`}>
                  <p className="text-sm text-gray-600 mb-1">{title}</p>
                  <p className={`text-base md:text-lg font-semibold ${textClass}`}>{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ===== USER & SYSTEM MANAGEMENT ===== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 md:gap-8">
          {/* User Management */}
          <div className="bg-white/70 backdrop-blur-md border border-white/20 rounded-2xl p-6 shadow-lg hover:scale-[1.02] transition-all">
            <h2 className="text-2xl font-bold text-blue-900 mb-4">User Management</h2>
            <div className="space-y-3">
              <button onClick={() => navigate("/admin/users")} className="w-full bg-blue-900 text-white py-2 rounded-lg hover:bg-blue-800 transition">➜ View All Users</button>
              <button onClick={() => navigate("/admin/vehicle-assign")} className="w-full bg-teal-600 text-white py-2 rounded-lg hover:bg-teal-700 transition">➜ Vehicle Assign</button>
              <button onClick={() => navigate("/admin/add-user")} className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition">➜ Add New User</button>
            </div>
          </div>

          {/* System Configuration */}
          <div className="bg-white/70 backdrop-blur-md border border-white/20 rounded-2xl p-6 shadow-lg hover:scale-[1.02] transition-all">
            <h2 className="text-2xl font-bold text-blue-900 mb-4">System Configuration</h2>
            <div className="space-y-3">
              <button onClick={() => navigate("/admin/vehicles")} className="w-full bg-blue-900 text-white py-2 rounded-lg hover:bg-blue-800 transition">➜ Vehicles</button>
              <button onClick={() => navigate("/admin/bookings")} className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition">➜ Bookings</button>
              <button onClick={() => navigate("/admin/reports")} className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition">➜ View Reports</button>
              <button onClick={() => navigate("/admin/map")} className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition">➜ Map</button>
            </div>
          </div>
        </div>

        {/* ===== QUICK STATISTICS ===== */}
        <div className="mt-6 bg-white/70 backdrop-blur-md border border-white/20 rounded-2xl p-6 shadow-lg hover:scale-[1.02] transition-all">
          <h2 className="text-2xl font-bold text-blue-900 mb-4">Quick Statistics</h2>
          {loading ? (
            <p className="text-gray-600">Loading statistics...</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {[
                [totalUsers, "Total Users", "blue"],
                [activeUsers, "Active Users", "green"],
                [inactiveUsers, "Inactive Users", "amber"],
                [adminAccounts, "Admin Accounts", "purple"],
              ].map(([count, label, color]) => (
                <div key={label} className={`bg-${color}-50 border border-${color}-200 rounded-xl p-4 text-center`}>
                  <p className={`text-2xl md:text-3xl font-bold text-${color}-900`}>{count}</p>
                  <p className="text-sm md:text-base text-gray-600 mt-1">{label}</p>
                </div>
              ))}
            </div>
          )}
        </div>

      </main>

      {/* ===== CROP MODAL ===== */}
      {showCropModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="relative w-full max-w-lg bg-white rounded-lg shadow-lg overflow-hidden">
            <div style={{ position: "relative", width: "100%", height: 420 }}>
              <Cropper
                image={previewImage}
                crop={crop}
                zoom={zoom}
                aspect={1}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>
            <div className="px-4 py-3 border-t flex flex-col gap-3">
              <Slider value={zoom} min={1} max={3} step={0.1} onChange={(e, v) => setZoom(v)} />
              <div className="flex justify-between gap-3">
                <button onClick={cancelCrop} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">Cancel</button>
                <button onClick={applyCrop} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Crop & Use</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== EMERGENCY ALERT MODAL REMOVED (Moved to App.js level) ===== */}

    </div>
  );
};

export default AdminDashboard;
