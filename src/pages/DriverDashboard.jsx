// src/pages/DriverDashboard.jsx
import React, { useState, useEffect, useRef } from "react";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  MapContainer,
  TileLayer,
  Popup,
  CircleMarker,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import RecenterButton from "../components/RecenterButton";
import L from "leaflet";
import DriverHeader from "../components/DriverHeader";
import DriverFooter from "../components/DriverFooter";
import ProfilePictureCropper from "../components/ProfilePictureCropper";
import UserDetailsOverlay from "../components/UserDetailsOverlay";
import ActiveBookingsPanel from "../components/ActiveBookingsPanel";
import HireAssistanceBubble from "../components/HireAssistanceBubble";
import { useSelector } from "react-redux";
import BookingAlertOverlay from "../components/BookingAlertOverlay";
import EmergencyAlertModal from "../components/EmergencyAlertModal"; // NEW
import api from "../services/api";
import { updateEmergency } from "../services/vehicleService"; // NEW
import { calculateDistance, estimateETA, calculateFare } from "../services/mapsService";
import signalrService from "../services/signalr"; // ← UPDATED: Now using SignalR
import locationWS from "../services/locationWebSocket"; // NEW: for driver location streaming
import bookingWS from "../services/bookingWebSocket"; // NEW: for real-time booking notifications
import chatWS from "../services/chatWebSocket"; // NEW: for real-time chat/status notifications
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { uploadProfilePicture, getProfilePictureUrl } from "../services/userService";
import { ChevronLeft, ChevronRight, AlertTriangle } from "lucide-react";
import { defaultUserImg } from "../assets/defaultUser";

// Import vehicle icons
import carIcon from "../assets/car.png";
import vanIcon from "../assets/van.png";
import busIcon from "../assets/bus.png";
import lorryIcon from "../assets/lorry.png";
import suvIcon from "../assets/suv.png";
import cabIcon from "../assets/cab.png";
import forkliftIcon from "../assets/fork lift.png";
import dockyardIcon from "../assets/dockyard.png";
import cherryIcon from "../assets/cherry.png";

// Fix Leaflet icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

const AnimatedMapCenter = ({ position }) => {
  const map = useMap();
  useEffect(() => {
    if (position && map && map._container) {
      try {
        map.flyTo(position, 16, { animate: true, duration: 1.5 });
      } catch (err) {
        console.warn("Map animation error:", err);
      }
    }
  }, [position, map]);
  return null;
};

const DriverDashboard = () => {
  const { authKey, userDetails } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const [driver, setDriver] = useState({
    name: "",
    driverSno: "",
    vehicleId: "",
    vehicleType: "",
    mobileNo: "",
    profilePic: defaultUserImg,
    // Store complete user data for updates
    role: "D",
    status: "A",
    password: "",
    file_path: null,
  });

  const [currentVehicle, setCurrentVehicle] = useState(null);
  const [isOnline, setIsOnline] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const [vehicleLocation, setVehicleLocation] = useState({
    latitude: 6.95417,
    longitude: 79.86611,
  });
  // Track whether we have a real GPS or DB-provided location to show the personal marker
  const [hasLocationFix, setHasLocationFix] = useState(false);

  const [incomingBooking, setIncomingBooking] = useState(null);
  const incomingBookingRef = useRef(null); // 🔴 NEW: Ref to always get latest incomingBooking in callbacks
  const [isOverlayVisible, setIsOverlayVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false); // Lock buttons during async ops
  const [isProfileDetailsVisible, setIsProfileDetailsVisible] = useState(false);
  const [weatherAlert, setWeatherAlert] = useState("Loading weather...");
  const [isUploadingPic, setIsUploadingPic] = useState(false);
  
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false); // NEW
  const [isSendingEmergency, setIsSendingEmergency] = useState(false); // NEW
  const [isSosExpanded, setIsSosExpanded] = useState(false); // NEW: Sidebar SOS Toggle
  const [isUpdatingMobile, setIsUpdatingMobile] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [showCropper, setShowCropper] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const fileInputRef = useRef(null);

  // Hire Assistance Bubble States
  const [activeHire, setActiveHire] = useState(null);
  const [hireStage, setHireStage] = useState('accepted'); // accepted, arrived, in_transit
  const [pickupLocation, setPickupLocation] = useState(null);
  const [destinationLocation, setDestinationLocation] = useState(null);

  const locationInterval = useRef(null);

  // Get vehicle icon based on vehicle type
  const getVehicleIcon = (vehicleType) => {
    const type = vehicleType?.toUpperCase()?.trim() || "";
    
    // Match by code or name and return the corresponding PNG icon
    if (type === "V" || type.includes("VAN")) return vanIcon;
    if (type === "B" || type.includes("BUS")) return busIcon;
    if (type === "L" || type.includes("LORRY") || type.includes("TRUCK")) return lorryIcon;
    if (type === "S" || type.includes("SUV")) return suvIcon;
    if (type === "CA" || type.includes("CAB") || type.includes("TAXI")) return cabIcon;
    if (type === "F" || type.includes("FORKLIFT") || type.includes("FORK")) return forkliftIcon;
    if (type.includes("DOCKYARD")) return dockyardIcon;
    if (type === "CH" || type.includes("CHERRY")) return cherryIcon;
    if (type === "C" || type.includes("CAR")) return carIcon;
    
    // Default
    return carIcon;
  };

  // Map role to code (same as AdminUserUpdate)
  const mapRole = (r) => {
    if (!r) return "D";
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
        return "D";
    }
  };

  // Map status to code (same as AdminUserUpdate)
  const mapStatus = (s) => {
    const v = s?.toString().trim().toUpperCase();
    return v === "ACTIVE" || v === "A" ? "A" : "I";
  };

  // ────── ALL YOUR ORIGINAL FUNCTIONS — 100% UNTOUCHED & WORKING ──────
  const getCurrentLocation = () => {
    return new Promise((resolve) => {
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const location = {
              latitude: pos.coords.latitude.toFixed(6),
              longitude: pos.coords.longitude.toFixed(6),
            };
            console.log("📍 Current location retrieved:", location);
            // Indicate we have a live GPS fix
            setHasLocationFix(true);
            resolve(location);
          },
          () => resolve(vehicleLocation),
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
        );
      } else {
        resolve(vehicleLocation);
      }
    });
  };

  const updateVehicleInDB = async (newOStatus = null) => {
    if (!currentVehicle) return;

    const location = await getCurrentLocation();

    const typeCodeMap = {
      Car: "C", Van: "V", Lorry: "L", SUV: "S", Cab: "CA",
      Bus: "B", "Cherry Picker": "CH", Forklift: "F",
    };
    const vehicleTypeCode = typeCodeMap[currentVehicle.vehicleType] || currentVehicle.vehicleType;

    const statusCode = currentVehicle.status === "Active" ? "A" : 
                       currentVehicle.status === "Inactive" ? "I" : 
                       currentVehicle.status || "A";

    // Use provided oStatus or current isOnline state
    const oStatusValue = newOStatus || (isOnline ? "O" : "F");
    
    // Preserve bStatus - ensure empty string is sent explicitly to keep vehicle visible
    const bStatusValue = currentVehicle.bStatus === null || currentVehicle.bStatus === undefined ? "" : currentVehicle.bStatus;
    
    const payload = [{
      vehicleId: currentVehicle.vehicleId,
      vehicleType: vehicleTypeCode,
      weightCat: currentVehicle.weightCat || "",
      driverSno: currentVehicle.driverSno || "",
      status: statusCode,
      bStatus: bStatusValue,
      oStatus: oStatusValue,
      // If going offline (F), send empty lat/lng; otherwise send current location
      latitude: oStatusValue === "F" ? "" : location.latitude,
      longitude: oStatusValue === "F" ? "" : location.longitude,
    }];

    console.log("📍 Updating vehicle with oStatus:", oStatusValue, "payload:", payload);

    try {
      await api.post("/VehicleRegister/PostVehicleDetails", payload);
      setVehicleLocation({
        latitude: parseFloat(location.latitude),
        longitude: parseFloat(location.longitude),
      });
    } catch (err) {
      console.error("Failed to save location/status:", err);
    }
  };

  // Update bStatus on vehicle table - exactly same pattern as updateVehicleInDB
  const updateVehicleBookingStatus = async (newBStatus = "B") => {
    if (!currentVehicle) return;

    const location = await getCurrentLocation();

    const typeCodeMap = {
      Car: "C", Van: "V", Lorry: "L", SUV: "S", Cab: "CA",
      Bus: "B", "Cherry Picker": "CH", Forklift: "F",
    };
    const vehicleTypeCode = typeCodeMap[currentVehicle.vehicleType] || currentVehicle.vehicleType;

    const statusCode = currentVehicle.status === "Active" ? "A" : 
                       currentVehicle.status === "Inactive" ? "I" : 
                       currentVehicle.status || "A";

    // Use provided bStatus
    const bStatusValue = newBStatus;
    
    // Preserve oStatus - use current online status
    const oStatusValue = isOnline ? "O" : "F";
    
    const payload = [{
      vehicleId: currentVehicle.vehicleId,
      vehicleType: vehicleTypeCode,
      weightCat: currentVehicle.weightCat || "",
      driverSno: currentVehicle.driverSno || "",
      status: statusCode,
      bStatus: bStatusValue,
      oStatus: oStatusValue,
      latitude: location.latitude,
      longitude: location.longitude,
    }];

    console.log("📍 Updating vehicle bStatus to:", bStatusValue, "payload:", payload);

    try {
      await api.post("/VehicleRegister/PostVehicleDetails", payload);
      setCurrentVehicle({
        ...currentVehicle,
        bStatus: newBStatus,
      });
    } catch (err) {
      console.error("Failed to update vehicle booking status:", err);
    }
  };

  // NEW: Update only vehicle location (location-only API)
  const updateVehicleLocation = async () => {
    if (!currentVehicle) return;

    const location = await getCurrentLocation();

    const statusCode = currentVehicle.status === "Active" ? "A" : 
                       currentVehicle.status === "Inactive" ? "I" : 
                       currentVehicle.status || "A";

    const payload = [{
      vehicleId: currentVehicle.vehicleId,
      status: statusCode,
      latitude: location.latitude,
      longitude: location.longitude,
    }];

    console.log("📍 Updating location only:", payload);

    try {
      await api.post("/VehicleRegister/UpdateVehicleLocation", payload);
      setVehicleLocation({
        latitude: parseFloat(location.latitude),
        longitude: parseFloat(location.longitude),
      });
    } catch (err) {
      console.error("Failed to update vehicle location:", err);
    }
  };

  // Check if driver has active booking (bStatus = "B" or "Booking")
  const hasActiveBooking = currentVehicle?.bStatus === "B" || currentVehicle?.bStatus === "Booking";

  // Handle Emergency Alert
  const handleOpenEmergency = () => {
    setIsEmergencyModalOpen(true);
  };

  const handleSendEmergency = async ({ ecode, ediscription }) => {
    if (!driver.vehicleId) {
      toast.error("No vehicle assigned. Cannot send alert.");
      return;
    }

    setIsSendingEmergency(true);
    try {
      // If driver is in the middle of a booking, try to find that booking
      // so we can attach its ID to the SOS alert for the admin.
      let activeBooking = null;
      if (hasActiveBooking) {
        try {
          const res = await api.get("/BookingDetails/GetBookingDetails");
          const allBookings = res.data?.resultSet || res.data || [];
          const driverId = driver.driverSno || userDetails?.ServiceNo;
          const vehicleId = driver.vehicleId;

          const activeStatuses = [
            "A",
            "ACTIVE",
            "EN",
            "ENROUTE",
            "IP",
            "INPROGRESS",
            "IN PROGRESS",
          ];

          const candidates = allBookings.filter((b) => {
            const status = (b.status || "").toString().trim().toUpperCase();
            return (
              driverId &&
              vehicleId &&
              b.dSNo?.toString() === driverId.toString() &&
              b.vId?.toString() === vehicleId.toString() &&
              activeStatuses.includes(status)
            );
          });

          if (candidates.length > 0) {
            // Prefer the most recent by bookingDT if available
            activeBooking = [...candidates].sort((a, b) => {
              const aTime = new Date(a.bookingDT || a.bsTime || 0).getTime();
              const bTime = new Date(b.bookingDT || b.bsTime || 0).getTime();
              return bTime - aTime;
            })[0];
          }
        } catch (findErr) {
          console.error("[DriverDashboard] Failed to find active booking for SOS:", findErr);
        }
      }

      // 1. Update Backend (Database)
      await updateEmergency(driver.vehicleId, ecode, ediscription);
      
      // 2. Notify Admins via WebSocket (Real-time)
      const success = chatWS.sendEmergency({
        vehicleId: driver.vehicleId,
        ecode: ecode,
        ediscription: ediscription,
        driverName: driver.name || "Unknown Driver",
        driverSno: driver.driverSno,
        mobileNo: driver.mobileNo,
        // If we found an active booking, attach it so admin
        // can optionally cancel that booking from the SOS window.
        ...(activeBooking
          ? {
              bId: activeBooking.bId,
              bookingSno:
                activeBooking.bookingSno || activeBooking.BookingSno || "",
              bookingStatus: activeBooking.status,
            }
          : {}),
      });

      if (!success) {
        console.warn("WebSocket send failed for emergency, but DB updated.");
      }

      // If driver is NOT in the middle of a booking, we keep
      // the original behavior: force them offline after SOS.
      // When there is an active booking, we leave online status
      // unchanged so that admin can decide to cancel or just resolve.
      if (!hasActiveBooking && isOnline && currentVehicle) {
        try {
          await updateVehicleInDB("F");
          setIsOnline(false);
          setCurrentVehicle({
            ...currentVehicle,
            oStatus: "F",
          });

          try {
            locationWS.disconnect();
            console.log("[DriverDashboard] Disconnected location WS due to SOS (no active booking)");
          } catch (discErr) {
            console.warn(
              "[DriverDashboard] Failed to disconnect location WS after SOS:",
              discErr
            );
          }
        } catch (statusErr) {
          console.error(
            "[DriverDashboard] Failed to update vehicle offline status after SOS:",
            statusErr
          );
        }
      }

      toast.success("EMERGENCY ALERT SENT! Help is on the way.");
      setIsEmergencyModalOpen(false);
    } catch (error) {
      console.error("Emergency Alert Failed:", error);
      toast.error("Failed to send alert! Please call emergency services.");
    } finally {
      setIsSendingEmergency(false);
    }
  };

  const toggleOnlineStatus = async () => {
    if (!currentVehicle || isUpdatingStatus) return;

    const willBeOnline = !isOnline;

    setIsUpdatingStatus(true);

    try {
      // When trying to go ONLINE, block if there is an unresolved SOS
      // (ecode set) for this driver's vehicle. This guarantees that
      // after an SOS without a booking, the driver stays offline
      // until admin presses "Resolve & Clear".
      if (willBeOnline) {
        try {
          const res = await api.get("/VehicleDetails/GetVehicleDetails");
          const vehicles = res.data?.resultSet || res.data || [];
          const driverId = userDetails?.ServiceNo;
          const assigned = vehicles.find(
            (v) =>
              (v.vehicleId &&
                currentVehicle.vehicleId &&
                v.vehicleId.toString() ===
                  currentVehicle.vehicleId.toString()) ||
              (driverId &&
                v.driverSno &&
                v.driverSno.toString() === driverId.toString())
          );

          const hasActiveSOS = !!(
            assigned?.ecode && assigned.ecode.toString().trim() !== ""
          );

          if (hasActiveSOS) {
            toast.error(
              "You cannot go ONLINE while an emergency alert is active. Please wait until admin resolves it.",
              {
                position: "top-center",
                autoClose: 4000,
              }
            );
            return;
          }
        } catch (checkErr) {
          console.error(
            "[DriverDashboard] Failed to verify SOS status before going ONLINE:",
            checkErr
          );
          toast.error(
            "Unable to verify emergency status. Please try again in a moment.",
            {
              position: "top-center",
              autoClose: 4000,
            }
          );
          return;
        }
      }

      await updateVehicleInDB(willBeOnline ? "O" : "F");
      setIsOnline(willBeOnline);
      setCurrentVehicle({
        ...currentVehicle,
        oStatus: willBeOnline ? "O" : "F",
      });

      // NEW: Connect/disconnect location WebSocket
      if (willBeOnline) {
        // Build driver data object to send to location server
        const locationData = {
          vehicleId: currentVehicle.vehicleId,
          driverSno: currentVehicle.driverSno || userDetails?.ServiceNo,
          driverName: driver.name,
          vehicle_type: currentVehicle.vehicleType,
          latitude: vehicleLocation.latitude,
          longitude: vehicleLocation.longitude,
          status: currentVehicle.status || "Active",
          bStatus: currentVehicle.bStatus || "",
          oStatus: "O",
        };
        locationWS.connect(authKey, locationData);
        console.log("[DriverDashboard] Connected location WS (online)");
      } else {
        // Always allow disconnect and broadcast offline, even if locationPermission is false
        locationWS.disconnect();
        console.log("[DriverDashboard] Disconnected location WS (offline)");
      }

      toast.success(`You are now ${willBeOnline ? "ONLINE" : "OFFLINE"}!`, {
        position: "top-center",
        autoClose: 2500,
      });
    } catch (err) {
      toast.error("Failed to update status. Try again.");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const fetchDriverAndVehicle = async () => {
    try {
      const [userRes, vehicleRes] = await Promise.all([
        api.get("/UserDetails/GetUserDetails"),
        api.get("/VehicleDetails/GetVehicleDetails"),
      ]);

      if (userRes.data?.statusCode === 200) {
        const thisDriver = userRes.data.resultSet.find(
          (u) => u.ServiceNo === userDetails.ServiceNo
        );
        if (thisDriver) {
          console.log("👤 Driver found:", thisDriver.ServiceNo, thisDriver.Name);
          console.log("🖼️ ImageFile:", thisDriver.ImageFile);
          console.log("📁 file_path:", thisDriver.file_path);
          setDriver((prev) => ({
            ...prev,
            name: thisDriver.Name || "Driver",
            driverSno: thisDriver.ServiceNo,
            mobileNo: thisDriver.MobileNo || "N/A",
            profilePic: getProfilePictureUrl(thisDriver.ServiceNo),
            // Store complete user data for updates (mapped to correct codes)
            role: mapRole(thisDriver.role),
            status: mapStatus(thisDriver.status),
            password: thisDriver.password || "",
            file_path: thisDriver.file_path || null,
          }));
        }
      }

      if (vehicleRes.data?.statusCode === 200) {
        const assignedVehicle = vehicleRes.data.resultSet.find(
          (v) => v.driverSno === userDetails.ServiceNo
        );

        if (assignedVehicle) {
          setCurrentVehicle(assignedVehicle);

          const dbOStatus = (assignedVehicle.oStatus || "").trim();
          const online = dbOStatus === "O" || dbOStatus === "Online";
          setIsOnline(online);

          setDriver((prev) => ({
            ...prev,
            vehicleId: assignedVehicle.vehicleId,
            vehicleType: assignedVehicle.vehicleType || "Unknown",
          }));

          // Check if backend has valid coordinates
          const hasValidCoords = assignedVehicle.latitude && 
                                 assignedVehicle.longitude && 
                                 !isNaN(parseFloat(assignedVehicle.latitude)) &&
                                 !isNaN(parseFloat(assignedVehicle.longitude));

          if (hasValidCoords) {
            // Use backend coordinates (driver was online before)
            setVehicleLocation({
              latitude: parseFloat(assignedVehicle.latitude),
              longitude: parseFloat(assignedVehicle.longitude),
            });
            // Backend-provided coords are a valid location fix
            setHasLocationFix(true);
          } else {
            // No valid backend coords (driver is offline) - get device's live GPS location
            getCurrentLocation().then((liveLocation) => {
              setVehicleLocation({
                latitude: parseFloat(liveLocation.latitude),
                longitude: parseFloat(liveLocation.longitude),
              });
              console.log("📍 Offline driver - showing live GPS location:", liveLocation);
              setHasLocationFix(true);
            }).catch(() => {
              // GPS failed, use default
              setVehicleLocation({
                latitude: 6.9271,
                longitude: 79.8612,
              });
            });
          }
        }
      }
    } catch (err) {
      toast.error("Failed to load profile");
      console.error(err);
    }
  };

  const fetchWeatherAlert = async () => {
    try {
      const { latitude, longitude } = vehicleLocation;
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`;
      const res = await fetch(weatherUrl);
      const data = await res.json();
      const code = data.current_weather?.weathercode;
      const desc = {
        0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
        45: "Fog", 51: "Light drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
        71: "Light snow", 80: "Rain showers", 95: "Thunderstorm",
      }[code] || "Weather info unavailable";
      setWeatherAlert(desc);
    } catch {
      setWeatherAlert("Weather service unavailable");
    }
  };

  const handleProfilePictureChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    // Validate file size (max 10MB for original)
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image size should be less than 10MB");
      return;
    }

    // Create preview URL and open cropper
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImage(reader.result);
      setShowCropper(true);
    };
    reader.readAsDataURL(file);
  };

  const handleCropComplete = async (croppedBlob) => {
    setShowCropper(false);
    setIsUploadingPic(true);
    
    try {
      // Convert blob to file
      const croppedFile = new File([croppedBlob], "profile.jpg", { type: "image/jpeg" });
      
      // Create FormData with all user details
      const formData = new FormData();
      formData.append("ServiceNo", driver.driverSno);
      formData.append("Name", driver.name);
      formData.append("MobileNo", driver.mobileNo);
      formData.append("role", driver.role);
      formData.append("status", driver.status);
      formData.append("password", driver.password || "");
      formData.append("ImageFile", croppedFile);
      
      if (driver.file_path) {
        formData.append("file_path", driver.file_path);
      }

      // Send all data to /User/Fileupload endpoint
      await api.post("/User/Fileupload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      // Update profile picture URL with timestamp to force reload
      const timestamp = Date.now();
      const newPicUrl = `${getProfilePictureUrl(driver.driverSno)}&t=${timestamp}`;
      setDriver((prev) => ({ ...prev, profilePic: newPicUrl }));
      toast.success("Profile picture updated successfully!");
    } catch (err) {
      console.error("Failed to upload profile picture:", err);
      toast.error("Failed to update profile picture");
    } finally {
      setIsUploadingPic(false);
      setSelectedImage(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleCropperClose = () => {
    setShowCropper(false);
    setSelectedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleMobileNumberUpdate = async (newMobileNumber) => {
    setIsUpdatingMobile(true);
    try {
      // Create FormData with all user details
      const formData = new FormData();
      formData.append("ServiceNo", driver.driverSno);
      formData.append("Name", driver.name);
      formData.append("MobileNo", newMobileNumber);
      formData.append("role", driver.role);
      formData.append("status", driver.status);
      formData.append("password", driver.password || "");

      if (driver.file_path) {
        formData.append("file_path", driver.file_path);
      }

      const response = await api.post("/User/Fileupload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      
      // Check if response is successful (statusCode 200)
      if (response?.data?.statusCode === 200) {
        setDriver((prev) => ({ ...prev, mobileNo: newMobileNumber }));
        toast.success("Mobile number updated successfully!");
        return true;
      } else {
        throw new Error(response?.data?.message || "Update failed");
      }
    } catch (err) {
      console.error("Failed to update mobile number:", err);
      toast.error("Failed to update mobile number");
      throw err;
    } finally {
      setIsUpdatingMobile(false);
    }
  };

  const handlePasswordChange = async (currentPassword, newPassword) => {
    try {
      // Create FormData with all user details
      const formData = new FormData();
      formData.append("ServiceNo", driver.driverSno);
      formData.append("Name", driver.name);
      formData.append("MobileNo", driver.mobileNo);
      formData.append("role", driver.role);
      formData.append("status", driver.status);
      formData.append("password", newPassword);  // Update with new password

      if (driver.file_path) {
        formData.append("file_path", driver.file_path);
      }

      const response = await api.post("/User/Fileupload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      
      // Check if response is successful (statusCode 200)
      if (response?.data?.statusCode === 200) {
        setDriver((prev) => ({ ...prev, password: newPassword }));
        toast.success("Password changed successfully!");
        return true;
      } else {
        throw new Error(response?.data?.message || "Password change failed");
      }
    } catch (err) {
      console.error("Failed to change password:", err);
      throw err;
    }
  };

  // Update hire assistance bubble with booking data
  const updateHireAssistance = (booking) => {
    if (!booking) return;

    const pickup = {
      lat: parseFloat(booking.slatitude),
      lng: parseFloat(booking.slongitude),
    };

    const destination = {
      lat: parseFloat(booking.elatitude),
      lng: parseFloat(booking.elongitude),
    };

    const distance = calculateDistance(pickup, destination);
    const eta = estimateETA(distance);
    const fare = calculateFare(distance);

    setActiveHire({
      hireId: booking.bId,
      bookingId: booking.bId,
      status: 'accepted',
      pickupLocation: pickup,
      destinationLocation: destination,
      distance: distance,
      eta: eta,
      fare: fare,
    });

    setHireStage('accepted');
    setPickupLocation(pickup);
    setDestinationLocation(destination);
  };

  // ACCEPT & CANCEL — SAME AS BEFORE
  const handleAcceptBooking = async () => {
    if (!incomingBooking || isProcessing) return;
    setIsProcessing(true);

    try {
      // Update hire assistance bubble with booking data
      updateHireAssistance(incomingBooking);

      // Format time exactly like EmployeeBooking: YYYY-MM-DD HH:MM:SS (24-hour format)
      const now = new Date();
      const isoDate = now.toISOString().slice(0, 10);
      const timeStr = now.toTimeString().slice(0, 8);
      const bsTimeFormatted = `${isoDate} ${timeStr}`;

      // Build properly formatted payload for API
      const payload = [{
        bId: parseInt(incomingBooking.bId),
        vId: incomingBooking.vId,
        dSNo: incomingBooking.dSNo,
        slatitude: parseFloat(incomingBooking.slatitude),
        slongitude: parseFloat(incomingBooking.slongitude),
        elatitude: parseFloat(incomingBooking.elatitude),
        elongitude: parseFloat(incomingBooking.elongitude),
        status: "A",  // Active (accepted/activated)
        bookingDT: incomingBooking.bookingDT,
        bsTime: bsTimeFormatted,  // Set to current time when driver accepts (only once)
        beTime: incomingBooking.beTime || null,
        totalDestence: parseFloat(incomingBooking.totalDestence) || 0,
        dlatitude: parseFloat(incomingBooking.dlatitude || incomingBooking.slatitude),
        dlongitude: parseFloat(incomingBooking.dlongitude || incomingBooking.slongitude),
        bookingSno: incomingBooking.bookingSno || "",
      }];
      
      console.log("Accepting booking with payload:", payload);
      await api.post("/BookingRegister/PostBookingDetails", payload);

      // 🔴 NEW: Send WebSocket status update to Employee immediately
      bookingWS.sendStatusUpdate({
        bId: parseInt(incomingBooking.bId),
        status: "A",  // Active/Accepted
        vId: incomingBooking.vId,
        dSNo: incomingBooking.dSNo,
        bookingSno: incomingBooking.bookingSno, // Add employee ID for security check
        dlatitude: parseFloat(incomingBooking.dlatitude || incomingBooking.slatitude),
        dlongitude: parseFloat(incomingBooking.dlongitude || incomingBooking.slongitude),
      });

      // 🔴 NEW: Send Chat/Status update to Employee via Chat WS
      chatWS.sendStatus({
        bId: incomingBooking.bId,
        status: "A",
        message: "accepted hire look for my booking for more details",
        targetUserId: incomingBooking.bookingSno // Employee ID
      });

      console.log("[DriverDashboard] 📤 Sent WS status update: booking accepted");

      // Set vehicle bStatus to Booking (B) - same pattern as updateVehicleInDB
      await updateVehicleBookingStatus("B");

      // Emit WS update immediately so EmployeeDashboard removes vehicle from map instantly
      locationWS.updateDriverData({
        vehicleId: incomingBooking.vId,
        vehicle_type: currentVehicle?.vehicleType || "Car",
        vehicleType: currentVehicle?.vehicleType || "Car",
        latitude: currentVehicle?.latitude || "",
        longitude: currentVehicle?.longitude || "",
        bStatus: "B",  // ← Booking
        oStatus: "O",
        status: "A",
      });
      if (locationWS.isReady && locationWS.isReady()) {
        locationWS.sendLocationUpdate();
        console.log("[DriverDashboard] Emitted WS: bStatus B on accept for", incomingBooking.vId);
      }

      toast.success("Trip Accepted! Redirecting...", { position: "top-center" });

      // Navigate to trip page - only pass bId, DriverTrip will fetch fresh data
      navigate(`/driver-trip/${incomingBooking.bId}`);
    } catch (err) {
      console.error("Accept failed:", err);
      toast.error("Failed to accept trip");
      setIsProcessing(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!incomingBooking || isProcessing) return;
    setIsProcessing(true);

    try {
      // Build properly formatted payload for API - set status to "C" (Canceled)
      const payload = [{
        bId: parseInt(incomingBooking.bId),
        vId: incomingBooking.vId,
        dSNo: incomingBooking.dSNo,
        slatitude: parseFloat(incomingBooking.slatitude),
        slongitude: parseFloat(incomingBooking.slongitude),
        elatitude: parseFloat(incomingBooking.elatitude),
        elongitude: parseFloat(incomingBooking.elongitude),
        status: "C",  // Canceled
        bookingDT: incomingBooking.bookingDT,
        bsTime: incomingBooking.bsTime || null,
        beTime: incomingBooking.beTime || null,
        totalDestence: parseFloat(incomingBooking.totalDestence) || 0,
        dlatitude: parseFloat(incomingBooking.dlatitude || incomingBooking.slatitude),
        dlongitude: parseFloat(incomingBooking.dlongitude || incomingBooking.slongitude),
        bookingSno: incomingBooking.bookingSno || "",
      }];

      console.log("Declining booking with payload:", payload);
      await api.post("/BookingRegister/PostBookingDetails", payload);

      // 🔴 NEW: Send WebSocket status update to Employee immediately
      bookingWS.sendStatusUpdate({
        bId: parseInt(incomingBooking.bId),
        status: "C",  // Cancelled
        vId: incomingBooking.vId,
        dSNo: incomingBooking.dSNo,
        bookingSno: incomingBooking.bookingSno, // Add employee ID for security check
        dlatitude: parseFloat(incomingBooking.dlatitude || incomingBooking.slatitude),
        dlongitude: parseFloat(incomingBooking.dlongitude || incomingBooking.slongitude),
      });

      // 🔴 NEW: Send Chat/Status update to Employee via Chat WS
      chatWS.sendStatus({
        bId: incomingBooking.bId,
        status: "C",
        message: "canceled by driver check for another veicle",
        targetUserId: incomingBooking.bookingSno // Employee ID
      });

      console.log("[DriverDashboard] 📤 Sent WS status update: booking cancelled");

      // Reset vehicle bStatus to null/empty (make vehicle available again)
      await updateVehicleBookingStatus("");

      toast.info("Trip declined", { position: "top-center" });
      setIsOverlayVisible(false);
      setIncomingBooking(null);
    } catch (err) {
      console.error("Decline failed:", err);
      toast.error("Failed to decline");
    } finally {
      setIsProcessing(false);
    }
  };

  // INITIAL LOAD
  useEffect(() => {
    if (!authKey) return;
    fetchDriverAndVehicle();
    fetchWeatherAlert();
  }, [authKey]);

  // 🔴 NEW: Keep ref in sync with state (for use in callbacks)
  useEffect(() => {
    incomingBookingRef.current = incomingBooking;
    console.log("[DriverDashboard] 📝 incomingBookingRef updated:", incomingBooking?.bId || null);
  }, [incomingBooking]);

  // SIGNALR + BOOKING WEBSOCKET + LOCATION UPDATES (NEW & PRODUCTION READY)
  useEffect(() => {
    if (!isOnline || !authKey || !currentVehicle || !userDetails?.ServiceNo) {
      signalrService.disconnect();
      bookingWS.disconnect();
      clearInterval(locationInterval.current);
      return;
    }

    // Connect to SignalR
    signalrService.connect(authKey, userDetails.ServiceNo);

    // Connect to Booking WebSocket for real-time booking notifications
    bookingWS.connect(authKey, userDetails.ServiceNo, currentVehicle.vehicleId);

    // Connect to Chat WebSocket for status updates
    chatWS.connect(authKey, userDetails.ServiceNo, "Driver");

    // Helper function to validate and fetch actual booking ID if needed
    const processIncomingBooking = async (booking) => {
      console.log("Processing incoming booking:", booking);
      
      // Check if bId is valid (not TEMP, not undefined, is a number)
      const bIdIsValid = booking.bId && 
                         !String(booking.bId).startsWith("TEMP") && 
                         !isNaN(parseInt(booking.bId));
      
      if (bIdIsValid) {
        // Only show toast if this driver is the dSNo
        if (
          booking.dSNo && userDetails?.ServiceNo &&
          booking.dSNo.toString() === userDetails.ServiceNo.toString()
        ) {
          setIncomingBooking(booking);
          setIsOverlayVisible(true);
          toast.info(`New Trip Request #${booking.bId}`, { position: "top-center", autoClose: 6000 });
        }
      } else {
        // bId is invalid, fetch the latest pending booking for this driver
        console.log("Invalid bId, fetching actual booking from API...");
        try {
          const res = await api.get("/BookingDetails/GetBookingDetails");
          const allBookings = res.data?.resultSet || [];
          
          // Find the most recent pending booking for this driver
          const latestPendingBooking = allBookings
            .filter(b => 
              b.dSNo === userDetails.ServiceNo && 
              (b.status === "P" || b.status === "Pending")
            )
            .sort((a, b) => new Date(b.bookingDT) - new Date(a.bookingDT))[0];
          
          if (latestPendingBooking) {
            console.log("Found actual booking:", latestPendingBooking);
            const actualBooking = {
              ...booking,
              bId: latestPendingBooking.bId,
              vId: latestPendingBooking.vId,
              dSNo: latestPendingBooking.dSNo,
              slatitude: latestPendingBooking.slatitude,
              slongitude: latestPendingBooking.slongitude,
              elatitude: latestPendingBooking.elatitude,
              elongitude: latestPendingBooking.elongitude,
              totalDestence: latestPendingBooking.totalDestence,
              bookingDT: latestPendingBooking.bookingDT,
              bookingSno: latestPendingBooking.bookingSno,
              dlatitude: latestPendingBooking.dlatitude,
              dlongitude: latestPendingBooking.dlongitude,
              status: latestPendingBooking.status,
            };
            setIncomingBooking(actualBooking);
            setIsOverlayVisible(true);
            toast.info(`New Trip Request #${actualBooking.bId}`, { position: "top-center", autoClose: 6000 });
          } else {
            console.warn("No pending booking found for this driver");
            toast.warning("Booking notification received but no pending booking found", { position: "top-center" });
          }
        } catch (err) {
          console.error("Failed to fetch booking:", err);
          // Still show the booking with whatever ID we have
          setIncomingBooking(booking);
          setIsOverlayVisible(true);
          toast.info(`New Trip Request`, { position: "top-center", autoClose: 6000 });
        }
      }
    };

    // Listen for real-time booking via SignalR
    signalrService.onNewBooking((booking) => {
      // 🔴 NEW: Handle booking cancellation (from employee cancelling PENDING booking)
      if (booking.type === "booking_cancelled" || booking.action === "booking_cancelled") {
        // 🔒 SECURITY CHECK: Only process cancellation if it matches the CURRENT incoming booking
        // Use ref to get latest value (avoid stale closure)
        const currentBooking = incomingBookingRef.current;
        console.log("[DriverDashboard] 📥 SignalR cancellation. Booking bId:", booking.bId, "Current bId:", currentBooking?.bId);
        
        if (currentBooking && String(booking.bId) === String(currentBooking.bId)) {
          console.log("[DriverDashboard] ✅ SignalR cancellation matches! Dismissing overlay.");
          incomingBookingRef.current = null;
          setIncomingBooking(null);
          setIsOverlayVisible(false);
          toast.error("🚫 Booking cancelled by employee", { position: "top-center", autoClose: 4000 });
        } else {
          console.log(`[DriverDashboard] ⚠️ Ignoring SignalR cancellation for booking ${booking.bId} (Current: ${currentBooking?.bId})`);
        }
        return;
      }

      console.log("REAL-TIME BOOKING VIA SIGNALR → #", booking.bId);
      processIncomingBooking(booking);
    });

    // Listen for real-time booking via WebSocket
    bookingWS.onNewBooking((booking) => {
      // 🔴 NEW: Handle booking cancellation (from employee cancelling PENDING booking)
      if (booking.type === "booking_cancelled" || booking.action === "booking_cancelled") {
        // 🔒 SECURITY CHECK: Only process cancellation if it matches the CURRENT incoming booking
        // Use ref to get latest value (avoid stale closure)
        const currentBooking = incomingBookingRef.current;
        console.log("[DriverDashboard] 📥 Received cancellation. Booking bId:", booking.bId, "Current bId:", currentBooking?.bId);
        
        if (currentBooking && String(booking.bId) === String(currentBooking.bId)) {
          console.log("[DriverDashboard] ✅ Cancellation matches current booking! Dismissing overlay.");
          incomingBookingRef.current = null;
          setIncomingBooking(null);
          setIsOverlayVisible(false);
          toast.error("🚫 Booking cancelled by employee", { position: "top-center", autoClose: 4000 });
        } else {
          console.log(`[DriverDashboard] ⚠️ Ignoring cancellation for booking ${booking.bId} (Current: ${currentBooking?.bId})`);
        }
        return;
      }

      // Regular booking handling
      console.log("REAL-TIME BOOKING VIA WEBSOCKET → #", booking.bId);
      processIncomingBooking(booking);
    });

    // Location update every 30 seconds (using new location-only API)
    if (locationInterval.current) clearInterval(locationInterval.current);
    locationInterval.current = setInterval(() => {
      updateVehicleLocation();
    }, 30000);

    return () => {
      signalrService.disconnect();
      bookingWS.disconnect();
      if (locationInterval.current) clearInterval(locationInterval.current);
    };
  }, [isOnline, authKey, currentVehicle, userDetails?.ServiceNo]);

  // Weather refresh
  useEffect(() => {
    const timer = setTimeout(fetchWeatherAlert, 5000);
    return () => clearTimeout(timer);
  }, [vehicleLocation]);

  // NEW: When vehicle location updates while online, also update WS
  useEffect(() => {
    if (isOnline && locationWS.isReady()) {
      locationWS.updateDriverData({
        latitude: vehicleLocation.latitude,
        longitude: vehicleLocation.longitude,
      });
    }
  }, [vehicleLocation, isOnline]);

  if (!authKey) {
    return <div className="text-center py-20 text-xl">Please log in</div>;
  }

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      <DriverHeader driver={driver} isOnline={isOnline} toggleOnline={toggleOnlineStatus} />

      <main className="flex-1 px-3 sm:px-4 md:px-6 py-4 sm:py-6 md:py-8 max-w-7xl mx-auto w-full space-y-4 sm:space-y-6 md:space-y-8">

        {/* Profile + Weather */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white p-4 sm:p-5 md:p-6 rounded-xl shadow flex items-center gap-2 sm:gap-3 md:gap-4">
            {/* Left Side: Profile Picture + Details */}
            <div className="flex flex-1 flex-row items-center gap-2 sm:gap-3 md:gap-4">
              <div className="relative flex-shrink-0">
                <img 
                  src={driver.profilePic} 
                  alt="Profile" 
                  onClick={() => setIsProfileDetailsVisible(true)}
                  className="w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-full border-4 border-blue-300 object-cover cursor-pointer hover:border-blue-500 transition-all"
                  onError={(e) => { 
                    console.error("Failed to load profile picture:", driver.profilePic);
                    e.target.src = defaultUserImg; 
                  }}
                  onLoad={() => console.log("✅ Profile picture loaded successfully:", driver.profilePic)}
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingPic}
                  className="absolute bottom-0 right-0 bg-blue-600 hover:bg-blue-700 text-white rounded-full p-1 sm:p-1.5 shadow-lg transition disabled:bg-gray-400"
                  title="Change profile picture"
                >
                  {isUploadingPic ? (
                    <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-4 md:h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-4 md:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleProfilePictureChange}
                  className="hidden"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-sm sm:text-base md:text-xl lg:text-2xl font-bold text-blue-900 truncate">{driver.name}</h2>
                <div className="text-[10px] sm:text-xs md:text-sm text-gray-700 space-y-0.5 sm:space-y-1">
                  <p className="truncate"><strong>ID:</strong> {driver.driverSno}</p>
                  {driver.vehicleId ? (
                    <div className="flex items-center gap-2 bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 rounded-lg px-3 py-2 mt-1">
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] sm:text-xs font-semibold text-indigo-900 truncate">{driver.vehicleId}</p>
                        <p className="text-[9px] sm:text-[10px] text-indigo-600">{driver.vehicleType || 'Unknown'}</p>
                      </div>
                      <div className="flex-shrink-0">
                        <img 
                          src={getVehicleIcon(driver.vehicleType)} 
                          alt={`${driver.vehicleType} icon`}
                          className="w-8 h-8 sm:w-10 sm:h-10 object-contain"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="truncate text-gray-500 italic">
                      <strong>Vehicle:</strong> No Vehicle Assigned Yet
                    </p>
                  )}
                  <p className="truncate"><strong>Mobile:</strong> {driver.mobileNo}</p>
                </div>
              </div>
            </div>
            
            {/* Right Side: Online/Offline Button */}
            <div className="flex flex-col items-center justify-center flex-shrink-0">
              <span
                className={`mb-2 sm:mb-3 text-[11px] sm:text-sm font-semibold px-3 py-1 rounded-full animate-pulse ${
                  isOnline
                    ? "bg-green-100 text-green-800"
                    : "bg-gray-200 text-gray-700"
                }`}
              >
                {isOnline ? "You are now online" : "You are now offline"}
              </span>

              <button
                onClick={toggleOnlineStatus}
                disabled={isUpdatingStatus || !driver.vehicleId || (isOnline && hasActiveBooking)}
                className={`px-3 sm:px-6 md:px-8 lg:px-12 py-2 sm:py-3 md:py-4 lg:py-5 rounded-lg sm:rounded-xl md:rounded-2xl font-bold text-[10px] sm:text-sm md:text-base lg:text-xl transition-all transform shadow-lg whitespace-nowrap ${
                  !driver.vehicleId 
                    ? "bg-gray-400 cursor-not-allowed opacity-60" 
                    : (isOnline && hasActiveBooking)
                      ? "bg-gray-400 cursor-not-allowed opacity-60"
                      : isOnline 
                        ? "bg-red-600 hover:bg-red-700 hover:scale-105" 
                        : "bg-green-600 hover:bg-green-700 hover:scale-105"
                } text-white ${isUpdatingStatus ? "opacity-70 cursor-not-allowed" : ""}`}
              >
                {isUpdatingStatus ? "Updating..." : isOnline ? "GO OFFLINE" : "GO ONLINE"}
              </button>

              {!driver.vehicleId && (
                <p className="mt-2 text-xs sm:text-sm font-semibold text-red-600 bg-red-50 px-3 py-1 rounded-lg border border-red-200 animate-pulse">
                  ⚠️ Vehicle Not Assigned Yet
                </p>
              )}

              {isOnline && hasActiveBooking && (
                <p className="mt-2 text-[10px] sm:text-xs md:text-sm font-semibold text-red-600 bg-red-50 px-2 py-1 rounded-lg border border-red-200 animate-pulse text-center max-w-[180px] sm:max-w-none">
                  ⚠️ Cannot go offline during active hire
                </p>
              )}
            </div>
          </div>

          <div className="bg-gradient-to-r from-amber-50 to-orange-100 p-4 sm:p-5 md:p-6 rounded-xl shadow-lg border border-amber-200">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="text-2xl sm:text-3xl md:text-4xl">🌤️</div>
              <div className="flex-1">
                <h3 className="text-sm sm:text-base md:text-xl font-bold text-amber-900">Weather Alert</h3>
                <p className="text-xs sm:text-sm md:text-base text-amber-800 font-medium">{weatherAlert}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Live Map */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden" style={{ position: "relative", zIndex: "auto" }}>
          <div className="bg-blue-900 text-white p-3 sm:p-4">
            <h2 className="text-base sm:text-lg md:text-xl font-bold">Live Vehicle Location</h2>
          </div>
          <div style={{ height: "300px", zIndex: 1 }} className="sm:h-96 md:h-[500px]">
            <style>{`
              .leaflet-container { z-index: 1 !important; }
              .leaflet-popup { z-index: 2 !important; }
              .leaflet-control { z-index: 2 !important; }
            `}</style>
            <MapContainer
              center={[vehicleLocation.latitude, vehicleLocation.longitude]}
              zoom={16}
              style={{ height: "100%", width: "100%", zIndex: 1 }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <RecenterButton position={[vehicleLocation.latitude, vehicleLocation.longitude]} zoom={16} />
              <AnimatedMapCenter position={[vehicleLocation.latitude, vehicleLocation.longitude]} />

              {hasLocationFix && (
                <CircleMarker
                  center={[vehicleLocation.latitude, vehicleLocation.longitude]}
                  radius={14}
                  fillColor="#2563eb"
                  color="#1d4ed8"
                  weight={6}
                  opacity={1}
                  fillOpacity={0.9}
                >
                  <Popup>
                    <strong className="text-xs sm:text-sm">{driver.vehicleId}</strong><br className="hidden sm:block" />
                    <span className="text-xs sm:text-sm">{driver.vehicleType}</span><br className="hidden sm:block" />
                    <span className="text-xs sm:text-sm">Driver: {driver.name}</span>
                  </Popup>
                </CircleMarker>
              )}
            </MapContainer>
          </div>
        </div>

        {/* Active Bookings Panel
            Shows only bookings where:
            - driverSno matches this driver's service number
            - Booking status is one of: A (Active), EN (Enroute), IP (In Progress)
            Displays times: bookingDT (creation), bsTime (accepted), beTime (completed)
            Each booking shows a "Track Trip" button for quick access
        */}
        <ActiveBookingsPanel driverSno={driver.driverSno} isOnline={isOnline} />
      </main>

      {/* Real-Time Booking Overlay */}
      <BookingAlertOverlay
        isProcessing={isProcessing}
        booking={incomingBooking}
        isVisible={isOverlayVisible}
        onAccept={handleAcceptBooking}
        onCancel={handleCancelBooking}
      />

      {/* User Profile Details Overlay */}
      <UserDetailsOverlay
        isVisible={isProfileDetailsVisible}
        onClose={() => setIsProfileDetailsVisible(false)}
        userDetails={driver}
        userRole="Driver"
        fileInputRef={fileInputRef}
        onProfilePictureChange={handleProfilePictureChange}
        isUploadingPic={isUploadingPic}
        onMobileNumberUpdate={handleMobileNumberUpdate}
        isUpdatingMobile={isUpdatingMobile}
        canEditMobile={true}
        onPasswordChange={handlePasswordChange}
        isUpdatingPassword={isUpdatingPassword}
        canChangePassword={true}
      />

      {/* Profile Picture Cropper */}
      <ProfilePictureCropper
        isOpen={showCropper}
        onClose={handleCropperClose}
        onCropComplete={handleCropComplete}
        imageSrc={selectedImage}
      />

      <DriverFooter />

      {/* Emergency Alert Modal */}
      <EmergencyAlertModal
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
        onSend={handleSendEmergency}
        isSending={isSendingEmergency}
      />

      {/* EMERGENCY BUTTON - Sidebar Tab */}
      <div className="fixed right-0 top-1/2 -translate-y-1/2 z-[9999] flex flex-col items-end font-sans">
        <AnimatePresence>
          {!isSosExpanded ? (
            <motion.button
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              onClick={() => setIsSosExpanded(true)}
              className="bg-red-50 hover:bg-red-100 border-l-[3px] md:border-l-4 border-red-600 shadow-xl 
                         py-4 pl-2 pr-0.5 rounded-l-xl
                         md:py-2 md:pl-1 md:pr-0 md:rounded-l-lg 
                         flex items-center justify-center transition-colors"
              title="SOS"
            >
              <ChevronLeft className="w-5 h-5 md:w-3 md:h-3 text-red-600" />
            </motion.button>
          ) : (
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="bg-white border md:border-l-4 border-red-600 shadow-2xl rounded-l-2xl p-3 md:p-4 flex items-center gap-3 md:gap-4 mr-0"
              style={{ maxWidth: "90vw" }}
            >
              <button 
                onClick={() => setIsSosExpanded(false)}
                className="p-1.5 md:p-1 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-600 transition-colors flex-shrink-0"
              >
                <ChevronRight className="w-5 h-5 md:w-3 md:h-3" />
              </button>

              <div className="flex flex-col items-center gap-1 md:gap-2 min-w-0">
                <span className="text-[10px] md:text-sm font-bold text-red-800 uppercase tracking-wider whitespace-nowrap">Emergency</span>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleOpenEmergency}
                  className="flex h-14 w-14 md:h-16 md:w-16 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-red-700 text-white shadow-lg border-2 md:border-4 border-red-100 ring-2 md:ring-4 ring-red-500/20"
                >
                  <div className="flex flex-col items-center">
                    <AlertTriangle className="w-5 h-5 md:w-6 md:h-6 mb-0.5" />
                    <span className="text-[9px] md:text-[10px] font-black">SOS</span>
                  </div>
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Hire Assistance Bubble - Outside main for fixed positioning */}
      {activeHire && (
        <HireAssistanceBubble
          hireData={activeHire}
          driverInfo={{
            name: driver.name,
            phone: driver.mobileNo,
            rating: 4.8,
            vehicleInfo: `${driver.vehicleType} • ${driver.vehicleId}`,
            profileImage: driver.profilePic,
          }}
          driverLocation={{
            lat: vehicleLocation.latitude,
            lng: vehicleLocation.longitude,
          }}
          onCallDriver={() => {
            if (driver.mobileNo) {
              window.location.href = `tel:${driver.mobileNo}`;
            }
          }}
          onMessageDriver={() => {
            // Implement messaging feature
            toast.info("Messaging feature coming soon!");
          }}
          onEmergency={handleOpenEmergency}
          isLocationSharing={isOnline}
        />
      )}
    </div>
  );
};

export default DriverDashboard;