import React, { useState, useEffect, useCallback, useRef } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import Cropper from "react-easy-crop";
import Slider from "@mui/material/Slider";
import { getCroppedImg } from "../utils/cropImage";
import { UserCircle2, X, Eye, EyeOff } from "lucide-react";
import { defaultUserImg } from "../assets/defaultUser";

const AdminUserUpdate = ({ isOpen, onClose, serviceNo, onSuccess }) => {
  const { authKey, userDetails } = useSelector((s) => s.auth);

  const [formData, setFormData] = useState({
    ServiceNo: "",
    Name: "",
    MobileNo: "",
    role: "E",
    status: "A",
    password: "",
    file_path: null,
  });

  const [previewImage, setPreviewImage] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [profileImageBlob, setProfileImageBlob] = useState(null);
  const [showCropModal, setShowCropModal] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const fileInputRef = useRef(null);

  const roles = [
    { value: "S", label: "Supervisor" },
    { value: "E", label: "Employee" },
    { value: "A", label: "Admin" },
    { value: "EN", label: "Engineer" },
    { value: "D", label: "Driver" },
  ];

  const statuses = [
    { value: "A", label: "Active" },
    { value: "I", label: "Inactive" },
  ];

  const mapRole = (r) => {
    if (!r) return "E";
    const v = r.toString().trim().toUpperCase();
    switch (v) {
      case "S":
      case "SUPERVISOR":
        return "S";
      case "E":
      case "EMPLOYEE":
        return "E";
      case "A":
      case "ADMIN":
        return "A";
      case "EN":
      case "ENGINEER":
        return "EN";
      case "D":
      case "DRIVER":
        return "D";
      default:
        return "E";
    }
  };

  const mapStatus = (s) => {
    const v = s?.toString().trim().toUpperCase();
    return v === "ACTIVE" || v === "A" ? "A" : "I";
  };

  const getUserImgUrl = (sno) =>
    `https://aeroviewbackend.dockyardsoftware.com/User/GetUserImg?Sno=${sno}`;

  useEffect(() => {
    if (!isOpen || !serviceNo) return;

    const fetchUser = async () => {
      setFetching(true);
      setMessage("");
      try {
        const res = await axios.get(
          "https://aeroviewbackend.dockyardsoftware.com/UserDetails/GetUserDetails",
          { headers: { "auth-key": authKey } }
        );
        const user = res.data?.resultSet?.find(
          (u) => u.ServiceNo?.toString().trim() === serviceNo?.toString().trim()
        );
        if (!user) {
          setMessage("❌ User not found.");
        } else {
          setFormData({
            ServiceNo: user.ServiceNo,
            Name: user.Name,
            MobileNo: user.MobileNo,
            role: mapRole(user.role),
            status: mapStatus(user.status),
            password: user.password || "",
            file_path: user.file_path || null,
          });
          setPreviewImage(getUserImgUrl(user.ServiceNo) + `&t=${Date.now()}`);
        }
      } catch (err) {
        console.error("User fetch error:", err);
        setMessage("❌ Failed to fetch user.");
      } finally {
        setFetching(false);
      }
    };

    fetchUser();
  }, [serviceNo, authKey, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    // Restrict MobileNo to digits only
    if (name === "MobileNo" && !/^\d*$/.test(value)) {
      return;
    }

    // Restrict Name to alphabetic characters and spaces only
    if (name === "Name" && !/^[a-zA-Z\s]*$/.test(value)) {
      return;
    }

    setFormData((p) => ({ ...p, [name]: value }));
    setMessage("");
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("❌ Please select an image file.");
      return;
    }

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
      setMessage("");
    } catch (err) {
      console.error("applyCrop error:", err);
      setMessage("❌ Failed to crop image.");
    }
  }, [croppedAreaPixels, previewImage]);

  const cancelCrop = () => {
    if (formData.ServiceNo) {
      setPreviewImage(getUserImgUrl(formData.ServiceNo) + `&t=${Date.now()}`);
    } else {
      setPreviewImage("");
    }
    setSelectedFile(null);
    setProfileImageBlob(null);
    setShowCropModal(false);
    setMessage("");
  };

  const uploadImageToServer = async (serviceNoLocal, blobOrFile) => {
    const file =
      blobOrFile instanceof File ? blobOrFile : new File([blobOrFile], `${serviceNoLocal}.jpg`, { type: "image/jpeg" });

    const fd = new FormData();
    fd.append("ServiceNo", serviceNoLocal);
    fd.append("ImageFile", file);

    const uploadUrl = "https://aeroviewbackend.dockyardsoftware.com/User/Fileupload";
    const resp = await axios.post(uploadUrl, fd, {
      headers: { "Content-Type": "multipart/form-data", "auth-key": authKey || "" },
    });
    return resp;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    // Mobile number validation
    if (!/^\d{10}$/.test(formData.MobileNo)) {
      setMessage("❌ Mobile number must be 10 digits.");
      setLoading(false);
      return;
    }

    // Check if driver is assigned to a vehicle
    try {
      const vehicleRes = await axios.get(
        "https://aeroviewbackend.dockyardsoftware.com/VehicleDetails/GetVehicleDetails",
        { headers: { "auth-key": authKey } }
      );
      const vehicles = vehicleRes.data?.resultSet || [];
      const assignedVehicle = vehicles.find(
        (v) =>
          v.driverSno?.toString().trim() === formData.ServiceNo?.toString().trim()
      );

      if (assignedVehicle) {
        setMessage(
          `❌ Cannot update: Driver is assigned to vehicle ${assignedVehicle.vehicleId}. Please unassign first.`
        );
        setLoading(false);
        return;
      }
    } catch (err) {
      console.error("Vehicle check error:", err);
      setMessage("❌ Failed to verify driver assignment status.");
      setLoading(false);
      return;
    }

    // Check for active bookings (Employee/Supervisor/Engineer)
    try {
      const bookingRes = await axios.get(
        "https://aeroviewbackend.dockyardsoftware.com/BookingDetails/GetBookingDetails",
        { headers: { "auth-key": authKey } }
      );
      const allBookings = bookingRes.data?.resultSet || [];
      
      // Filter for this user's bookings
      const userBookings = allBookings.filter(
        (b) => b.bookingSno?.toString().trim() === formData.ServiceNo?.toString().trim()
      );

      // Check for any active booking
      // Only allow update if status is Empty, Cancel (C), or Completed (CO)
      const activeBooking = userBookings.find((b) => {
        const s = b.status?.toString().trim().toUpperCase();
        
        if (!s) return false; // Empty status is allowed

        // Allowed terminal statuses based on user requirement
        const allowedStatuses = ["C", "CANCEL", "CO", "COMPLETED"];
        
        // Return true if the booking is "active" (i.e., NOT in the allowed list)
        return !allowedStatuses.includes(s);
      });

      if (activeBooking) {
        setMessage(
          `❌ Cannot update: User has an active booking (ID: ${activeBooking.bId}, Status: ${activeBooking.status}). Please wait until it is completed.`
        );
        setLoading(false);
        return;
      }
    } catch (err) {
      console.error("Booking check error:", err);
      setMessage("❌ Failed to verify booking status.");
      setLoading(false);
      return;
    }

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
      
      // Add existing file_path if no new image is being uploaded
      if (formData.file_path && !profileImageBlob) {
        fd.append("file_path", formData.file_path);
      }

      // Add image file if available
      if (profileImageBlob) {
        const file = new File([profileImageBlob], `${formData.ServiceNo}.jpg`, { type: "image/jpeg" });
        fd.append("ImageFile", file);
      }

      // Send all data to /User/Fileupload endpoint
      const res = await axios.post(
        "https://aeroviewbackend.dockyardsoftware.com/User/Fileupload",
        fd,
        { headers: { "Content-Type": "multipart/form-data", "auth-key": authKey || "" } }
      );

      if (res?.data?.statusCode === 200) {
        setPreviewImage(getUserImgUrl(formData.ServiceNo) + `&t=${Date.now()}`);
        setProfileImageBlob(null); // Clear the blob after successful upload
        setMessage("✅ User updated successfully.");
        if (onSuccess) onSuccess();
        setTimeout(() => {
            setMessage("");
            onClose();
        }, 1200);
      } else {
        console.error("PostUserDetails response:", res?.data);
        setMessage("❌ Update failed: " + (res?.data?.result || "Unknown"));
      }
    } catch (err) {
      console.error("Submit error:", err);
      setMessage("❌ Network or API error.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const isCurrentUser = userDetails?.ServiceNo?.toString() === formData.ServiceNo?.toString();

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
                <UserCircle2 className="text-blue-600" size={24} />
            </div>
            <h2 className="text-xl font-bold text-gray-800">Update User</h2>
        </div>

        {message && (
            <div className={`text-xs p-2 rounded-lg mb-3 text-center border ${
                message.includes("✅") 
                ? "bg-green-50 text-green-600 border-green-100" 
                : "bg-red-50 text-red-600 border-red-100"
            }`}>
              {message}
            </div>
        )}

        {fetching ? (
            <div className="text-center py-8 text-gray-500">Loading details...</div>
        ) : (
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
                            setProfileImageBlob(null);
                            setPreviewImage(getUserImgUrl(formData.ServiceNo) + `&t=${Date.now()}`);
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

                <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Service No</label>
                    <input
                        type="text"
                        name="ServiceNo"
                        value={formData.ServiceNo}
                        readOnly
                        className="w-full border border-gray-300 rounded-lg p-2 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                    />
                </div>

                <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Full Name</label>
                    <input
                        type="text"
                        name="Name"
                        value={formData.Name}
                        onChange={handleChange}
                        required
                        className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                </div>

                <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Mobile No</label>
                    <input
                        type="text"
                        name="MobileNo"
                        value={formData.MobileNo}
                        onChange={handleChange}
                        required
                        maxLength={10}
                        pattern="[0-9]{10}"
                        className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Role</label>
                        <select
                            name="role"
                            value={formData.role}
                            onChange={handleChange}
                            required
                            disabled={isCurrentUser}
                            className={`w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none ${isCurrentUser ? "bg-gray-100 cursor-not-allowed" : ""}`}
                        >
                        {roles.map((r) => (
                            <option key={r.value} value={r.value}>
                            {r.label}
                            </option>
                        ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
                        <select
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                            disabled={isCurrentUser}
                            className={`w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none ${isCurrentUser ? "bg-gray-100 cursor-not-allowed" : ""}`}
                        >
                        {statuses.map((s) => (
                            <option key={s.value} value={s.value}>
                            {s.label}
                            </option>
                        ))}
                        </select>
                    </div>
                </div>

                <div className="relative">
                    <label className="block text-xs font-medium text-gray-700 mb-1">Password</label>
                    <div className="relative">
                        <input
                            type={showPassword ? "text" : "password"}
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="Leave blank to keep current"
                            className="w-full border border-gray-300 rounded-lg p-2 text-sm pr-8 focus:ring-2 focus:ring-blue-500 outline-none"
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
                        {loading ? "Updating..." : "Update"}
                    </button>
                </div>
            </form>
        )}
      </div>

      {/* Crop modal */}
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
                objectFit="horizontal-cover"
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
                  type="button"
                >
                  Cancel
                </button>

                <button
                    onClick={() => { setShowCropModal(false); setSelectedFile(null); setTimeout(() => fileInputRef.current?.click?.(), 120); }}
                    className="flex-1 px-3 py-2 bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg text-sm font-medium hover:bg-yellow-100 transition-colors"
                    type="button"
                >
                    Change
                </button>
                <button
                    onClick={applyCrop}
                    className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                    type="button"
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

export default AdminUserUpdate;
