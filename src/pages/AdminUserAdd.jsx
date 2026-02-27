import React, { useState, useEffect, useCallback, useRef } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import { UserPlus, X, Eye, EyeOff } from "lucide-react";
import Cropper from "react-easy-crop";
import Slider from "@mui/material/Slider";
import { getCroppedImg } from "../utils/cropImage";
import { defaultUserImg } from "../assets/defaultUser";

const AdminUserAdd = ({ isOpen, onClose, onSuccess }) => {
  const { authKey } = useSelector((state) => state.auth);

  /* ================= FORM STATE ================= */
  const [formData, setFormData] = useState({
    ServiceNo: "",
    Name: "",
    MobileNo: "",
    role: "E",
    status: "A",
    password: "",
    confirmPassword: "",
    file_path: null,
  });

  const [existingUsers, setExistingUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState("");
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  /* ================= IMAGE STATE ================= */
  const [previewImage, setPreviewImage] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [profileImageBlob, setProfileImageBlob] = useState(null);
  const [showCropModal, setShowCropModal] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const fileInputRef = useRef(null);

  /* ================= FETCH USERS ================= */
  useEffect(() => {
    if (!isOpen) return;

    const fetchUsers = async () => {
      try {
        const res = await axios.get(
          "https://aeroviewbackend.dockyardsoftware.com/UserDetails/GetUserDetails",
          { headers: { "auth-key": authKey } }
        );
        const users =
          res.data?.resultSet?.map((u) => u.ServiceNo?.toUpperCase()) || [];
        setExistingUsers(users);
      } catch (err) {
        console.error("Fetch users error:", err);
      }
    };
    fetchUsers();
  }, [authKey, isOpen]);

  /* ================= HANDLERS ================= */
  const handleChange = (e) => {
    const { name, value } = e.target;

    // Restrict ServiceNo and MobileNo to digits only
    if ((name === "ServiceNo" || name === "MobileNo") && !/^\d*$/.test(value)) {
      return;
    }

    // Restrict Name to alphabetic characters and spaces only
    if (name === "Name" && !/^[a-zA-Z\s]*$/.test(value)) {
      return;
    }

    setFormData((p) => ({ ...p, [name]: value }));
    setLocalError("");
    setMessage("");
  };

  const validateForm = () => {
    if (!/^\d{7}$/.test(formData.ServiceNo)) {
      setLocalError("Service Number must be exactly 7 digits");
      return false;
    }
    if (existingUsers.includes(formData.ServiceNo.toUpperCase())) {
      setLocalError("Service Number already exists");
      return false;
    }
    if (formData.Name.trim().length < 3) {
      setLocalError("Name must be at least 3 characters");
      return false;
    }
    if (!/^\d{10}$/.test(formData.MobileNo)) {
      setLocalError("Mobile Number must be 10 digits");
      return false;
    }
    if (formData.password.length < 8) {
      setLocalError("Password must be at least 8 characters");
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      setLocalError("Passwords do not match");
      return false;
    }
    return true;
  };

  /* ================= IMAGE HANDLING ================= */
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) {
      setLocalError("Please select a valid image");
      return;
    }
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewImage(reader.result);
      setShowCropModal(true);
      setZoom(1);
      setCrop({ x: 0, y: 0 });
    };
    reader.readAsDataURL(file);
  };

  const onCropComplete = useCallback((_, croppedPixels) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const applyCrop = async () => {
    try {
      const blob = await getCroppedImg(previewImage, croppedAreaPixels);
      setProfileImageBlob(blob);
      setPreviewImage(URL.createObjectURL(blob));
      setShowCropModal(false);
      setSelectedFile(null);
    } catch {
      setLocalError("Image crop failed");
    }
  };

  const cancelCrop = () => {
    setPreviewImage("");
    setProfileImageBlob(null);
    setSelectedFile(null);
    setShowCropModal(false);
  };

  /* ================= SUBMIT ================= */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setLoading(true);

    try {
      // Create FormData with all user details
      const fd = new FormData();
      fd.append("ServiceNo", formData.ServiceNo);
      fd.append("Name", formData.Name);
      fd.append("MobileNo", formData.MobileNo);
      fd.append("role", formData.role);
      fd.append("status", formData.status);
      fd.append("password", formData.password);
      fd.append("created_by", "Admin");
      fd.append("updated_by", "Admin");
      fd.append("created_date", new Date().toISOString());
      fd.append("updated_date", new Date().toISOString());

      // Add image file if available
      if (profileImageBlob) {
        const file = new File([profileImageBlob], `${formData.ServiceNo}.jpg`, {
          type: "image/jpeg",
        });
        fd.append("ImageFile", file);
      }

      // Send all data to /User/Fileupload endpoint
      const res = await axios.post(
        "https://aeroviewbackend.dockyardsoftware.com/User/Fileupload",
        fd,
        { headers: { "Content-Type": "multipart/form-data", "auth-key": authKey } }
      );

      if (res.data.statusCode === 200) {
        setMessage("✅ User registered successfully");
        if (onSuccess) onSuccess();
        setTimeout(() => {
            setMessage("");
            setFormData({
                ServiceNo: "",
                Name: "",
                MobileNo: "",
                role: "E",
                status: "A",
                password: "",
                confirmPassword: "",
                file_path: null,
            });
            setPreviewImage("");
            setProfileImageBlob(null);
            onClose();
        }, 1500);
      } else {
        setLocalError(res.data.result || "Registration failed");
      }
    } catch (err) {
      console.error(err);
      setLocalError("❌ Failed to register user");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  /* ================= UI ================= */
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 transition-opacity duration-300">
      <div className="bg-white/90 backdrop-blur-md shadow-2xl rounded-2xl p-6 max-w-md w-full border border-white/50 relative animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button 
            onClick={onClose}
            className="absolute top-3 right-3 text-gray-500 hover:text-gray-800 transition-colors"
        >
            <X size={20} />
        </button>

        <div className="flex items-center justify-center gap-2 mb-4">
            <div className="bg-blue-100 p-2 rounded-full">
                <UserPlus className="text-blue-600" size={24} />
            </div>
            <h2 className="text-xl font-bold text-gray-800">Add New User</h2>
        </div>

        {localError && <div className="bg-red-50 text-red-600 text-xs p-2 rounded-lg mb-3 text-center border border-red-100">{localError}</div>}
        {message && <div className="bg-green-50 text-green-600 text-xs p-2 rounded-lg mb-3 text-center border border-green-100">{message}</div>}

        <form onSubmit={handleSubmit} className="space-y-3">
            {/* Image */}
            <div className="flex flex-col items-center gap-2 mb-2">
              <div className="relative group">
                <img
                  src={previewImage || defaultUserImg}
                  className="w-20 h-20 rounded-full object-cover border-2 border-blue-100 shadow-sm"
                  alt="profile"
                  onError={(e) => { e.currentTarget.src = defaultUserImg; }}
                />
                <div 
                    className="absolute inset-0 bg-black/30 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                >
                    <span className="text-white text-xs font-medium">Change</span>
                </div>
                {profileImageBlob && (
                  <button
                    type="button"
                    className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600 transition-colors"
                    onClick={(e) => {
                        e.stopPropagation();
                        setPreviewImage("");
                        setProfileImageBlob(null);
                    }}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              <button 
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs text-blue-600 hover:text-blue-800 font-medium"
              >
                Upload Photo
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Service No</label>
                    <input 
                        name="ServiceNo" 
                        value={formData.ServiceNo} 
                        onChange={handleChange} 
                        placeholder="7 digits" 
                        maxLength={7} 
                        className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                    />
                </div>
                <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Mobile No</label>
                    <input 
                        name="MobileNo" 
                        value={formData.MobileNo} 
                        onChange={handleChange} 
                        placeholder="10 digits" 
                        maxLength={10} 
                        className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                    />
                </div>
            </div>

            <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Full Name</label>
                <input 
                    name="Name" 
                    value={formData.Name} 
                    onChange={handleChange} 
                    placeholder="Enter full name" 
                    className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                />
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Role</label>
                    <select name="role" value={formData.role} onChange={handleChange} className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                        <option value="S">Supervisor</option>
                        <option value="E">Employee</option>
                        <option value="EN">Engineer</option>
                        <option value="D">Driver</option>
                        <option value="A">Admin</option>
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
                    <select name="status" value={formData.status} onChange={handleChange} className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                        <option value="A">Active</option>
                        <option value="I">Inactive</option>
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                    <label className="block text-xs font-medium text-gray-700 mb-1">Password</label>
                    <div className="relative">
                        <input
                            type={showPassword ? "text" : "password"}
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="Min 8 chars"
                            className="w-full p-2 border border-gray-300 rounded-lg text-sm pr-8 focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </div>
                </div>

                <div className="relative">
                    <label className="block text-xs font-medium text-gray-700 mb-1">Confirm</label>
                    <div className="relative">
                        <input
                            type={showConfirmPassword ? "text" : "password"}
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            placeholder="Confirm"
                            className="w-full p-2 border border-gray-300 rounded-lg text-sm pr-8 focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                            {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex gap-3 mt-4 pt-2">
              <button 
                type="button" 
                onClick={onClose} 
                className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200 text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={loading} 
                className="flex-1 bg-blue-600 text-white py-2 rounded-lg shadow-md hover:bg-blue-700 text-sm font-medium transition-all transform active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {loading ? "Adding..." : "Add User"}
              </button>
            </div>
          </form>
      </div>

      {/* ================= CROP MODAL ================= */}
      {showCropModal && (
        <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-xl overflow-hidden shadow-2xl animate-in zoom-in duration-200">
            <div className="relative h-64 bg-gray-900">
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
            <div className="p-4 space-y-4">
              <div>
                <p className="text-xs text-gray-500 mb-1">Zoom</p>
                <Slider 
                    value={zoom} 
                    min={1} 
                    max={3} 
                    step={0.1} 
                    onChange={(e, v) => setZoom(v)} 
                    size="small"
                />
              </div>
              <div className="flex justify-between gap-2">
                <button 
                    onClick={cancelCrop} 
                    className="flex-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
                >
                    Cancel
                </button>
                <button
                    onClick={() => {
                      setShowCropModal(false);
                      setTimeout(() => fileInputRef.current?.click(), 100);
                    }}
                    className="flex-1 px-3 py-2 bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg text-sm font-medium hover:bg-yellow-100 transition-colors"
                  >
                    Change
                  </button>
                <button 
                    onClick={applyCrop} 
                    className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                    Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUserAdd;
