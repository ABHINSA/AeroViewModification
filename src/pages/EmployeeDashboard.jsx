
// src/pages/EmployeeDashboard.jsx
import React, { useEffect, useState, useRef, useMemo } from "react";
import { toast } from "react-toastify";
import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap } from "react-leaflet";
import L from "leaflet";
import { Calendar } from "lucide-react";
import RecenterButton from "../components/RecenterButton";
import api from "../services/api";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import EmployeeHeader from "../components/EmployeeHeader";
import EmployeeFooter from "../components/EmployeeFooter";
import ProfilePictureCropper from "../components/ProfilePictureCropper";
import UserDetailsOverlay from "../components/UserDetailsOverlay";
import { uploadProfilePicture, getProfilePictureUrl } from "../services/userService";
import { defaultUserImg } from "../assets/defaultUser";
import { getAllBookings } from "../services/bookingService";

/* --------------------------------------------------------------
   FIX LEAFLET DEFAULT ICON
   -------------------------------------------------------------- */
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png").default,
  iconUrl: require("leaflet/dist/images/marker-icon.png").default,
  shadowUrl: require("leaflet/dist/images/marker-shadow.png").default,
});

/* --------------------------------------------------------------
   ICON IMPORTS
   -------------------------------------------------------------- */
import AllIcon from "../assets/all.png";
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
  F: ForkliftIcon,
  L: LorryIcon,
  S: SuvIcon,
  CA: CabIcon,
  B: BusIcon,
  CH: CherryIcon,
};
const SRI_LANKA_CENTER = [7.8731, 80.7718];
const SRI_LANKA_BOUNDS = [
  [5.6, 79.5],
  [10.4, 82.9],
];
const SRI_LANKA_ZOOM = 7;

const createIcon = (code, selected = false) => {
  const url = TYPE_ICONS[code] || TYPE_ICONS.C;
  return new L.Icon({
    iconUrl: url,
    iconSize: selected ? [45, 45] : [35, 35],
    iconAnchor: [selected ? 22 : 17, selected ? 45 : 35],
    popupAnchor: [0, selected ? -45 : -35],
  });
};

const getVehicleCode = (type) => {
  if (!type) return "C";
  const t = type.toString().trim().toLowerCase();
  if (t.includes("car")) return "C";
  if (t.includes("van")) return "V";
  if (t.includes("bus")) return "B";
  if (t.includes("suv")) return "S";
  if (t.includes("cab")) return "CA";
  if (t.includes("forklift")) return "F";
  if (t.includes("cherry") || t.includes("cherry-picker")) return "CH";
  if (t.includes("lorry")) return "L";
  return "C";
};

const VEHICLE_FILTERS = [
  { code: "ALL", label: "All", icon: AllIcon },
  { code: "C", label: "Car", icon: TYPE_ICONS.C },
  { code: "V", label: "Van", icon: TYPE_ICONS.V },
  { code: "B", label: "Bus", icon: TYPE_ICONS.B },
  { code: "S", label: "SUV", icon: TYPE_ICONS.S },
  { code: "CA", label: "Cab", icon: TYPE_ICONS.CA },
  { code: "F", label: "Forklift", icon: TYPE_ICONS.F },
  { code: "L", label: "Lorry", icon: TYPE_ICONS.L },
  { code: "CH", label: "Cherry-Picker", icon: TYPE_ICONS.CH },
];

function PanToVehicle({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo(position, 16, { duration: 1.2 });
  }, [position, map]);
  return null;
}

/* --------------------------------------------------------------
   MAIN COMPONENT
   -------------------------------------------------------------- */
export default function EmployeeDashboard() {
  const { userDetails, authKey } = useSelector((state) => state.auth);
  const [vehicles, setVehicles] = useState([]);
  const [driverNames, setDriverNames] = useState({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  // Do not show a synthetic/default personal marker immediately.
  // Start as null and populate from geolocation when available.
  const [currentPosition, setCurrentPosition] = useState(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const [selectedVehiclePosition, setSelectedVehiclePosition] = useState(null);
  const [autocompleteList, setAutocompleteList] = useState([]);
  const [locationError, setLocationError] = useState("");
  const navigate = useNavigate();
  const searchRef = useRef();
  const [bookingInProgress, setBookingInProgress] = useState(null); // Track which vehicle is being reserved
  const [isUploadingPic, setIsUploadingPic] = useState(false);
  const [isUpdatingMobile, setIsUpdatingMobile] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [showCropper, setShowCropper] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const fileInputRef = useRef(null);
  const [isProfileDetailsVisible, setIsProfileDetailsVisible] = useState(false);

  // ← NEW: Vehicle validation state for Book Vehicle button
  const [vehicleValidationError, setVehicleValidationError] = useState("");
  const [isValidatingVehicle, setIsValidatingVehicle] = useState(false);

  // Employee details state
  const [employee, setEmployee] = useState({
    name: "",
    employeeId: "",
    mobileNo: "",
    email: "",
    profilePic: defaultUserImg,
    // Store complete user data for updates
    role: "E",
    status: "A",
    password: "",
    file_path: null,
  });

  // Booking statistics state
  const [bookingStats, setBookingStats] = useState({
    total: 0,
    active: 0,
    pending: 0,
    completed: 0,
    cancelled: 0,
  });

  // Map role to code (same as AdminUserUpdate)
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

  // Map status to code (same as AdminUserUpdate)
  const mapStatus = (s) => {
    const v = s?.toString().trim().toUpperCase();
    return v === "ACTIVE" || v === "A" ? "A" : "I";
  };

  // Fetch booking statistics
  const fetchBookingStats = async () => {
    try {
      const allBookings = await getAllBookings();
      
      // Filter bookings for current employee
      const myBookings = allBookings.filter(
        (b) => b.bookingSno === userDetails?.ServiceNo
      );

      // Calculate statistics
      const stats = {
        total: myBookings.length,
        active: myBookings.filter((b) => {
          const status = (b.status || '').toString().trim().toUpperCase();
          return status === "A" || status === "ACTIVE";
        }).length,
        pending: myBookings.filter((b) => {
          const status = (b.status || '').toString().trim().toUpperCase();
          return status === "P" || status === "PENDING";
        }).length,
        completed: myBookings.filter((b) => {
          const status = (b.status || '').toString().trim().toUpperCase();
          return status === "CO" || status === "COMPLETED";
        }).length,
        cancelled: myBookings.filter((b) => {
          const status = (b.status || '').toString().trim().toUpperCase();
          return status === "C" || status === "CANCELLED" || status === "CANCELED" || status === "CANCEL";
        }).length,
      };

      setBookingStats(stats);
    } catch (error) {
      console.error("Failed to fetch booking stats:", error);
    }
  };

  // WebSocket realtime online/offline handling
  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const WS_URL = "wss://aeroviewbackend.dockyardsoftware.com:8095/location";
  
  // Store valid drivers and vehicle assignments from database for validation
  const validDriversRef = useRef(new Set());
  const vehicleDriverMapRef = useRef(new Map()); // vehicleId -> assigned driverSno from DB

  const normalizeLatLng = (p) => ({
    latitude: p.latitude ?? p.lat ?? p.Latitude ?? p.Lat ?? null,
    longitude: p.longitude ?? p.lng ?? p.lon ?? p.Longitude ?? p.Lon ?? null,
  });

  const shouldShowVehicle = (v) => {
    if (!v) return false;
    
    const bStatus = (v.bStatus ?? v.bookingStatus ?? v.BStatus ?? "").toString().trim().toUpperCase();
    const oStatus = (v.oStatus ?? "").toString().trim().toUpperCase();
    
    // Hide if offline (oStatus = F)
    const isOffline = oStatus === "F" || oStatus === "OFFLINE";
    if (isOffline) return false;
    
    // Hide if booking in progress (bStatus = B)
    const isBooking = bStatus === "B" || bStatus === "BOOKING";
    if (isBooking) return false;
    
    // Show only if Online (oStatus = O) or empty (treat as online)
    const isOnline = oStatus === "O" || oStatus === "ONLINE" || oStatus === "";
    if (!isOnline) return false;
    
    // Check valid coordinates
    const lat = parseFloat(v.latitude);
    const lng = parseFloat(v.longitude);
    if (isNaN(lat) || isNaN(lng) || lat === 0 || lng === 0) return false;
    
    return true;
  };

  const upsertVehicleFromWs = (payload) => {
    if (!payload) return;
    const vehicleId = payload.vehicleId ?? payload.vehicle_id ?? payload.id ?? payload.VehicleId;
    if (!vehicleId) return;

    const { latitude, longitude } = normalizeLatLng(payload);

    const vehicleEntry = {
      vehicleId: vehicleId,
      driverSno: payload.driverSno ?? payload.driver_sno ?? payload.DriverSno,
      driverName: payload.driverName ?? payload.driver_name ?? payload.DriverName,
      vehicle_type: payload.vehicle_type ?? payload.vehicleType ?? payload.type,
      status: payload.status ?? payload.Status ?? "Active",
      bStatus: payload.bStatus ?? payload.bookingStatus ?? payload.BStatus,
      latitude,
      longitude,
      ...payload,
    };

    const show = shouldShowVehicle(vehicleEntry);

    setVehicles((prev) => {
      const idx = prev.findIndex((p) => p.vehicleId?.toString() === vehicleEntry.vehicleId?.toString());
      if (!show) {
        if (idx === -1) return prev;
        return prev.filter((p) => p.vehicleId?.toString() !== vehicleEntry.vehicleId?.toString());
      }
      if (idx === -1) return [...prev, vehicleEntry];
      const copy = [...prev];
      copy[idx] = { ...copy[idx], ...vehicleEntry };
      return copy;
    });

    if (vehicleEntry.driverSno && vehicleEntry.driverName) {
      setDriverNames((prev) => ({ ...prev, [vehicleEntry.driverSno]: vehicleEntry.driverName }));
    }
  };

  const removeVehicleById = (id) => {
    if (!id) return;
    setVehicles((prev) => prev.filter((p) => p.vehicleId?.toString() !== id?.toString()));
  };

  // WebSocket connect + reconnection
  useEffect(() => {
    if (!authKey) return; // only when authenticated

    let closedByUs = false;

    const handleMessage = (msg) => {
      if (!msg) return;
      console.log("[EmployeeDashboard WS] Received message:", msg); // DEBUG
      
      // handle arrays and envelopes
      if (Array.isArray(msg)) {
        msg.forEach((m) => handleMessage(m));
        return;
      }
      if (msg.payload) {
        if (Array.isArray(msg.payload)) msg.payload.forEach((m) => handleMessage(m));
        else handleMessage(msg.payload);
        return;
      }

      

      // Get vehicle ID early
      const vehicleId = msg.vehicleId ?? msg.vehicle_id ?? msg.id ?? msg.VehicleId;
      if (!vehicleId) return;

      // If this is a location_update notification, fetch latest vehicle data from API
      if (msg.type === "location_update" && vehicleId) {
        // Fetch latest vehicle data from API
        api.get("/VehicleDetails/GetVehicleDetails").then(res => {
          if (res.data?.resultSet && Array.isArray(res.data.resultSet)) {
            const vehicle = res.data.resultSet.find(v => {
              const vId = v.vehicleId ?? v.VehicleId ?? v.vehicle_id;
              return vId?.toString() === vehicleId?.toString();
            });
            if (vehicle) {
              upsertVehicleFromWs(vehicle);
            } else {
              // If vehicle not found, remove it from map
              removeVehicleById(vehicleId);
            }
          }
        }).catch(err => {
          console.error("[EmployeeDashboard] Failed to fetch vehicle after location_update:", err);
        });
        return;
      }

      // (Legacy) If backend still sends full data, keep old logic for compatibility
      const oStatus = (msg.oStatus ?? "").toString().trim().toUpperCase();
      const bStatus = (msg.bStatus ?? msg.bookingStatus ?? msg.BStatus ?? "").toString().trim().toUpperCase();

      // If offline - remove immediately
      if (oStatus === "F" || oStatus === "OFFLINE") {
        console.log("[EmployeeDashboard WS] Vehicle offline (oStatus=F):", vehicleId);
        removeVehicleById(vehicleId);
        return;
      }

      // If booking in progress - remove immediately
      if (bStatus === "B" || bStatus === "BOOKING") {
        console.log("[EmployeeDashboard WS] Vehicle booking (bStatus=B):", vehicleId);
        removeVehicleById(vehicleId);
        return;
      }

      // Only upsert if online and not booking
      if (oStatus === "O" || oStatus === "ONLINE" || oStatus === "") {
        // Has location or other vehicle data - upsert it
        const lat = msg.latitude ?? msg.lat ?? msg.Latitude;
        const lon = msg.longitude ?? msg.lng ?? msg.lon ?? msg.Longitude;
        if (lat !== undefined && lon !== undefined) {
          // Validate driver exists in database before accepting the update
          const driverSno = (msg.driverSno ?? msg.driver_sno ?? msg.DriverSno ?? "").toString().trim();
          const knownDriverForVehicle = vehicleDriverMapRef.current.get(vehicleId?.toString());
          
          // Accept update only if:
          // 1. Driver is in our known valid drivers list, OR
          // 2. Vehicle exists in our DB with this driver assigned, OR
          // 3. Vehicle exists in our DB (update from its assigned driver)
          const isDriverValid = validDriversRef.current.has(driverSno);
          const isVehicleKnown = vehicleDriverMapRef.current.has(vehicleId?.toString());
          const isDriverMatchingAssignment = knownDriverForVehicle === driverSno;
          
          if (!isDriverValid && driverSno) {
            console.warn(`[EmployeeDashboard WS] ⚠️ Rejecting update - driver ${driverSno} not found in database for vehicle ${vehicleId}`);
            return;
          }
          
          if (isVehicleKnown && knownDriverForVehicle && driverSno && !isDriverMatchingAssignment) {
            console.warn(`[EmployeeDashboard WS] ⚠️ Rejecting update - driver mismatch for ${vehicleId}: expected ${knownDriverForVehicle}, got ${driverSno}`);
            return;
          }
          
          console.log("[EmployeeDashboard WS] Upserting vehicle (online):", vehicleId);
          upsertVehicleFromWs(msg);
        }
      }
    };

    const connect = () => {
      try {
        if (wsRef.current) {
          try { wsRef.current.close(); } catch (e) {}
          wsRef.current = null;
        }

        // include token as query param if backend supports it
        const urlWithToken = WS_URL + (WS_URL.includes("?") ? "&" : "?") + "token=" + encodeURIComponent(authKey);
        console.log("[EmployeeDashboard WS] Connecting to:", WS_URL);
        const ws = new WebSocket(urlWithToken);
        wsRef.current = ws;

        ws.onopen = () => {
          reconnectAttemptsRef.current = 0;
          console.log("[EmployeeDashboard WS] ✅ Connected!");
          try { ws.send(JSON.stringify({ type: "auth", token: authKey })); } catch (e) {}
        };

        ws.onmessage = (evt) => {
          if (!evt.data) return;
          let parsed;
          try { parsed = JSON.parse(evt.data); } catch (e) { 
            console.warn("[EmployeeDashboard WS] Parse error:", e);
            return; 
          }
          handleMessage(parsed);
        };

        ws.onerror = (err) => {
          console.error("[EmployeeDashboard WS] ❌ Error:", err);
          try { ws.close(); } catch (e) {}
        };

        ws.onclose = (ev) => {
          console.log("[EmployeeDashboard WS] ⏹️ Closed");
          wsRef.current = null;
          if (closedByUs) return;
          reconnectAttemptsRef.current += 1;
          const timeout = Math.min(30000, 1000 * Math.pow(1.5, reconnectAttemptsRef.current));
          console.log(`[EmployeeDashboard WS] Reconnecting in ${timeout}ms (attempt ${reconnectAttemptsRef.current})`);
          reconnectTimerRef.current = setTimeout(connect, timeout);
        };
      } catch (err) {
        console.error("[EmployeeDashboard WS] Connection error:", err);
        reconnectAttemptsRef.current += 1;
        const timeout = Math.min(30000, 1000 * Math.pow(1.5, reconnectAttemptsRef.current));
        reconnectTimerRef.current = setTimeout(connect, timeout);
      }
    };

    connect();

    return () => {
      closedByUs = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        try { wsRef.current.close(); } catch (e) {}
        wsRef.current = null;
      }
    };
  }, [authKey]);

  // Fetch employee details
  useEffect(() => {
    const fetchEmployeeDetails = async () => {
      if (!authKey || !userDetails?.ServiceNo) return;
      try {
        const res = await api.get("/UserDetails/GetUserDetails");
        if (res.data?.resultSet) {
          const thisEmployee = res.data.resultSet.find(
            (u) => u.ServiceNo === userDetails.ServiceNo
          );
          if (thisEmployee) {
            console.log("👤 Employee found:", thisEmployee.ServiceNo, thisEmployee.Name);
            console.log("🖼️ ImageFile:", thisEmployee.ImageFile);
            console.log("📁 file_path:", thisEmployee.file_path);
            setEmployee({
              name: thisEmployee.Name || "Employee",
              employeeId: thisEmployee.ServiceNo || "",
              mobileNo: thisEmployee.MobileNo || "N/A",
              email: thisEmployee.Email || "N/A",
              profilePic: getProfilePictureUrl(thisEmployee.ServiceNo),
              // Store complete user data for updates (mapped to correct codes)
              role: mapRole(thisEmployee.role),
              status: mapStatus(thisEmployee.status),
              password: thisEmployee.password || "",
              file_path: thisEmployee.file_path || null,
            });
          }
        }
      } catch (err) {
        console.error("Failed to fetch employee details:", err);
      }
    };
    fetchEmployeeDetails();
    fetchBookingStats(); // Fetch booking statistics
  }, [authKey, userDetails?.ServiceNo]);

  // Fetch driver names and populate valid drivers set for WebSocket validation
  useEffect(() => {
    const fetchDriverNames = async () => {
      if (!authKey) return;
      try {
        const res = await api.get("/UserDetails/GetUserDetails");
        if (res.data?.resultSet) {
          const map = {};
          const validDrivers = new Set();
          res.data.resultSet.forEach(user => {
            if (user.ServiceNo) {
              const serviceNo = user.ServiceNo.toString().trim();
              map[serviceNo] = user.Name || "Driver";
              validDrivers.add(serviceNo);
            }
          });
          setDriverNames(map);
          validDriversRef.current = validDrivers;
          console.log(`[EmployeeDashboard] Loaded ${validDrivers.size} valid drivers from database`);
        }
      } catch (err) {
        console.error("Failed to fetch driver names:", err);
      }
    };
    fetchDriverNames();
  }, [authKey]);

  // Fetch vehicles - ONLY CHECK oStatus and bStatus
  useEffect(() => {
    const fetchVehicles = async () => {
      if (!authKey) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const res = await api.get("/VehicleDetails/GetVehicleDetails");
        if (res.data?.resultSet && Array.isArray(res.data.resultSet)) {
          // Build vehicle-to-driver mapping from database
          const vehicleDriverMap = new Map();
          res.data.resultSet.forEach(v => {
            const vehicleId = (v.vehicleId ?? v.VehicleId ?? v.vehicle_id ?? "").toString().trim();
            const driverSno = (v.driverSno ?? v.DriverSno ?? v.driver_sno ?? "").toString().trim();
            if (vehicleId) {
              vehicleDriverMap.set(vehicleId, driverSno);
            }
          });
          vehicleDriverMapRef.current = vehicleDriverMap;
          console.log(`[EmployeeDashboard] Loaded ${vehicleDriverMap.size} vehicle-driver assignments from database`);
          
          const visibleVehicles = res.data.resultSet.filter(v => {
            const bStatus = (v.bStatus ?? "").toString().trim().toUpperCase();
            const oStatus = (v.oStatus ?? "").toString().trim().toUpperCase();

            // Hide if offline
            const isOffline = oStatus === "F" || oStatus === "OFFLINE";
            if (isOffline) return false;

            // Hide if booking in progress
            const isBooking = bStatus === "B" || bStatus === "BOOKING";
            if (isBooking) return false;

            // Show if online and not booking
            return true;
          });
          setVehicles(visibleVehicles);
        } else {
          setVehicles([]);
        }
      } catch (err) {
        console.error("Failed to fetch vehicles:", err);
        setVehicles([]);
      } finally {
        setLoading(false);
      }
    };
    fetchVehicles();
  }, [authKey]);

  // Get user location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCurrentPosition([pos.coords.latitude, pos.coords.longitude]);
          setLocationError("");
        },
        () => setLocationError("Location access denied. Using default location."),
        { enableHighAccuracy: true }
      );
    } else {
      setLocationError("Geolocation not supported.");
    }
  }, []);

  // ← NEW: Validate vehicle availability before booking
  const validateVehicleForBooking = async (vehicleId) => {
    setIsValidatingVehicle(true);
    setVehicleValidationError("");

    try {
      // Fetch latest vehicle details from backend
      const vehicleRes = await api.get("/VehicleDetails/GetVehicleDetails");
      
      if (vehicleRes.data?.statusCode === 200) {
        // Find the selected vehicle by vehicleId
        const selectedVehicle = vehicleRes.data.resultSet.find(
          (v) => v.vehicleId === vehicleId
        );

        if (!selectedVehicle) {
          setVehicleValidationError("❌ Vehicle not found. Please try another vehicle.");
          setIsValidatingVehicle(false);
          return { isValid: false };
        }

        // Check oStatus - driver must be online
        const oStatus = (selectedVehicle.oStatus || "").toString().trim().toUpperCase();
        if (oStatus === "F" || oStatus === "OFFLINE") {
          setVehicleValidationError("🔴 Driver is offline. Please try another vehicle.");
          setIsValidatingVehicle(false);
          return { isValid: false };
        }

        // Check bStatus - driver must not be on another booking
        const bStatus = (selectedVehicle.bStatus || "").toString().trim().toUpperCase();
        if (bStatus === "B" || bStatus === "BOOKING") {
          setVehicleValidationError("🚗 Driver is already booked on another trip.");
          setIsValidatingVehicle(false);
          return { isValid: false };
        }

        // Check for pending status
        if (bStatus === "P" || bStatus === "PENDING") {
          setVehicleValidationError("⏳ Booking is pending. Please wait for driver acceptance.");
          setIsValidatingVehicle(false);
          return { isValid: false };
        }

        // All validations passed
        setIsValidatingVehicle(false);
        return { isValid: true };
      } else {
        setVehicleValidationError("Failed to verify driver. Please try again.");
        setIsValidatingVehicle(false);
        return { isValid: false };
      }
    } catch (err) {
      console.error("Validation error:", err);
      setVehicleValidationError("Error checking driver availability. Please try again.");
      setIsValidatingVehicle(false);
      return { isValid: false };
    }
  };

  const handleBook = async (vehicle) => {
    if (bookingInProgress || !vehicle?.vehicleId) return;

    setBookingInProgress(vehicle.vehicleId);

    // ← NEW: Validate vehicle availability before booking
    const validationResult = await validateVehicleForBooking(vehicle.vehicleId);
    if (!validationResult.isValid) {
      // Validation failed - show error in bubble and refresh dashboard after 3 seconds
      setTimeout(() => {
        setBookingInProgress(null);
        window.location.reload();
      }, 3000);
      return;
    }

    try {
      // Update vehicle bStatus to "P" to reserve it
      const vehiclePayload = [{
        vehicleId: vehicle.vehicleId,
        vehicleType: getVehicleCode(vehicle.vehicle_type || vehicle.vehicleType),
        weightCat: vehicle.weightCat || "",
        driverSno: vehicle.driverSno || "",
        status: "A",
        bStatus: "P",  // Mark vehicle as pending/reserved
        oStatus: "O",
        latitude: vehicle.latitude,
        longitude: vehicle.longitude,
      }];

      await api.post("/VehicleRegister/PostVehicleDetails", vehiclePayload);

      // Optimistic UI update
      setVehicles(prev => prev.map(v =>
        v.vehicleId === vehicle.vehicleId
          ? { ...v, bStatus: "P" }
          : v
      ));

      // Save to localStorage for bubble persistence
      const expiryTime = Date.now() + (100 * 1000); // 100 seconds from now
      localStorage.setItem("pending_employee_booking", JSON.stringify({
        vehicle,
        isPendingLock: true,
        expiryTime
      }));

      // Navigate with full data
      navigate("/employee/book", {
        state: {
          vehicle,
          isPendingLock: true
        }
      });

    } catch (err) {
      console.error("Failed to reserve:", err);
      alert("Vehicle already reserved by someone else!");
    } finally {
      setBookingInProgress(null);
    }
  };

  const handleProfilePictureChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      alert("Please select an image file");
      return;
    }

    // Validate file size (max 10MB for original)
    if (file.size > 10 * 1024 * 1024) {
      alert("Image size should be less than 10MB");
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
      formData.append("ServiceNo", employee.employeeId);
      formData.append("Name", employee.name);
      formData.append("MobileNo", employee.mobileNo);
      formData.append("role", employee.role);
      formData.append("status", employee.status);
      formData.append("password", employee.password || "");
      formData.append("ImageFile", croppedFile);
      
      if (employee.file_path) {
        formData.append("file_path", employee.file_path);
      }

      // Send all data to /User/Fileupload endpoint
      await api.post("/User/Fileupload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      // Update profile picture URL with timestamp to force reload
      const timestamp = Date.now();
      const newPicUrl = `${getProfilePictureUrl(employee.employeeId)}&t=${timestamp}`;
      setEmployee((prev) => ({ ...prev, profilePic: newPicUrl }));
      alert("Profile picture updated successfully!");
    } catch (err) {
      console.error("Failed to upload profile picture:", err);
      alert("Failed to update profile picture");
    } finally {
      setIsUploadingPic(false);
      setSelectedImage(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleMobileNumberUpdate = async (newMobileNumber) => {
    setIsUpdatingMobile(true);
    try {
      // Create FormData with all user details
      const formData = new FormData();
      formData.append("ServiceNo", employee.employeeId);
      formData.append("Name", employee.name);
      formData.append("MobileNo", newMobileNumber);
      formData.append("role", employee.role);
      formData.append("status", employee.status);
      formData.append("password", employee.password || "");

      if (employee.file_path) {
        formData.append("file_path", employee.file_path);
      }

      const response = await api.post("/User/Fileupload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      
      // Check if response is successful (statusCode 200)
      if (response?.data?.statusCode === 200) {
        setEmployee((prev) => ({ ...prev, mobileNo: newMobileNumber }));
        alert("Mobile number updated successfully!");
        return true;
      } else {
        throw new Error(response?.data?.message || "Update failed");
      }
    } catch (err) {
      console.error("Failed to update mobile number:", err);
      alert("Failed to update mobile number");
      throw err;
    } finally {
      setIsUpdatingMobile(false);
    }
  };

  const handlePasswordChange = async (currentPassword, newPassword) => {
    setIsUpdatingPassword(true);
    try {
      // Create FormData with all user details
      const formData = new FormData();
      formData.append("ServiceNo", employee.employeeId);
      formData.append("Name", employee.name);
      formData.append("MobileNo", employee.mobileNo);
      formData.append("role", employee.role);
      formData.append("status", employee.status);
      formData.append("password", newPassword);  // Update with new password

      if (employee.file_path) {
        formData.append("file_path", employee.file_path);
      }

      const response = await api.post("/User/Fileupload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      
      // Check if response is successful (statusCode 200)
      if (response?.data?.statusCode === 200) {
        setEmployee((prev) => ({ ...prev, password: newPassword }));
        alert("Password changed successfully!");
        return true;
      } else {
        throw new Error(response?.data?.message || "Password change failed");
      }
    } catch (err) {
      console.error("Failed to change password:", err);
      throw err;
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleCropperClose = () => {
    setShowCropper(false);
    setSelectedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const code = getVehicleCode(v.vehicle_type || v.vehicleType);
      const matchesFilter = filter === "ALL" || code === filter;
      const driverName = driverNames[v.driverSno] || "";
      const matchesSearch =
        !search ||
        (v.vehicleId?.toString().toLowerCase().includes(search.toLowerCase())) ||
        (v.driverSno?.toString().toLowerCase().includes(search.toLowerCase())) ||
        (driverName.toLowerCase().includes(search.toLowerCase()));
      return matchesFilter && matchesSearch;
    });
  }, [vehicles, filter, search, driverNames]);

  const handleSelectVehicle = (v) => {
    setSelectedVehicleId(v.vehicleId);
    const lat = parseFloat(v.latitude);
    const lng = parseFloat(v.longitude);
    const position = [
      (!isNaN(lat) && lat !== 0) ? lat : (currentPosition ? currentPosition[0] : SRI_LANKA_CENTER[0]),
      (!isNaN(lng) && lng !== 0) ? lng : (currentPosition ? currentPosition[1] : SRI_LANKA_CENTER[1]),
    ];
    setSelectedVehiclePosition(position);
  };

  // Autocomplete suggestions
  useEffect(() => {
    if (!search.trim()) {
      setAutocompleteList([]);
      return;
    }
    const timer = setTimeout(() => {
      const searchLower = search.toLowerCase();
      const suggestions = [
        // Driver SNO suggestions
        ...vehicles
          .filter(v => v.driverSno?.toString().toLowerCase().includes(searchLower))
          .map(v => ({ type: 'driverSno', value: v.driverSno, label: `Driver ID: ${v.driverSno}` })),
        // Driver Name suggestions
        ...vehicles
          .filter(v => {
            const driverName = driverNames[v.driverSno] || "";
            return driverName.toLowerCase().includes(searchLower);
          })
          .map(v => {
            const driverName = driverNames[v.driverSno] || "Driver";
            return { type: 'driverName', value: driverName, label: `Driver: ${driverName}` };
          }),
        // Vehicle ID suggestions
        ...vehicles
          .filter(v => v.vehicleId?.toString().toLowerCase().includes(searchLower))
          .map(v => ({ type: 'vehicleId', value: v.vehicleId, label: `Vehicle: ${v.vehicleId}` }))
      ];
      
      // Remove duplicates and limit to 5
      const uniqueSuggestions = [];
      const seen = new Set();
      for (const suggestion of suggestions) {
        const key = `${suggestion.type}-${suggestion.value}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueSuggestions.push(suggestion);
          if (uniqueSuggestions.length >= 5) break;
        }
      }
      
      setAutocompleteList(uniqueSuggestions);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, vehicles, driverNames]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setAutocompleteList([]);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectAutocomplete = (suggestion) => {
    setSearch(suggestion.value);
    setAutocompleteList([]);
  };

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      <EmployeeHeader />
      <main className="flex-1 px-3 sm:px-4 md:px-8 pt-12 sm:pt-16 pb-4 sm:pb-6 max-w-7xl mx-auto w-full">
        {/* Employee Profile Section - Mobile Optimized */}
        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-lg mb-4 sm:mb-6 flex items-center gap-2 sm:gap-3 md:gap-4">
          {/* Left Side: Profile Picture + Details */}
          <div className="flex flex-1 flex-row items-center gap-2 sm:gap-3 md:gap-4">
            <div className="relative flex-shrink-0">
              <img 
                src={employee.profilePic} 
                alt="Profile" 
                onClick={() => setIsProfileDetailsVisible(true)}
                className="w-16 h-16 sm:w-20 sm:h-20 md:w-22 md:h-22 rounded-full border-4 border-blue-300 object-cover cursor-pointer hover:border-blue-500 transition-all" 
                onError={(e) => { 
                  console.error("Failed to load profile picture:", employee.profilePic);
                  e.target.src = defaultUserImg; 
                }}
                onLoad={() => console.log("✅ Profile picture loaded successfully:", employee.profilePic)}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingPic}
                className="absolute bottom-0 right-0 bg-blue-600 hover:bg-blue-700 text-white rounded-full p-1.5 shadow-lg transition disabled:bg-gray-400"
                title="Change profile picture"
              >
                {isUploadingPic ? (
                  <svg className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
              <h2 className="text-lg sm:text-2xl font-bold text-blue-900 truncate">{employee.name}</h2>
              <div className="text-[10px] sm:text-xs md:text-sm text-gray-700 space-y-0.5 sm:space-y-1">
                <p className="truncate"><strong>ID:</strong> {employee.employeeId}</p>
                <p className="truncate"><strong>Mobile:</strong> {employee.mobileNo}</p>
              </div>
            </div>
          </div>
          
          {/* Right Side: Schedule Booking Button */}
          <div className="flex-shrink-0">
            <button
              onClick={() => navigate("/employee/schedule-booking")}
              className="booking-button-eye-catching relative w-full sm:w-auto bg-gradient-to-r from-blue-900 via-blue-800 to-blue-700 hover:from-blue-800 hover:via-blue-900 hover:to-blue-800 active:from-blue-700 active:via-blue-800 active:to-blue-900 text-white font-bold py-2.5 md:py-3 px-3 sm:px-6 rounded-lg shadow-lg hover:shadow-2xl transition-all flex items-center justify-center sm:justify-start gap-2 whitespace-nowrap border-2 border-blue-700"
              title="⭐ Schedule a new vehicle booking - Book Now!"
            >
              <Calendar className="flex-shrink-0 animate-pulse" size={20} />
              <span className="hidden xs:inline font-extrabold">Schedule Booking</span>
              <span className="xs:hidden font-extrabold">Book Now</span>
            </button>
          </div>
        </div>

        <div className="bg-white border border-gray-300 rounded-lg p-3 sm:p-4 md:p-6 shadow mb-3 sm:mb-4 md:mb-6">
          <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-blue-900 mb-1">
            Available Vehicles
          </h2>
          <p className="text-gray-700 text-xs sm:text-sm md:text-base">
            View available vehicles nearby and book directly.
          </p>
        </div>

        {locationError && (
          <div className="text-amber-600 text-xs sm:text-sm mb-2 bg-amber-50 border border-amber-200 rounded p-2">
            {locationError}
          </div>
        )}

        {/* Eye-Catching Search Bar */}
        <div className="mb-3 sm:mb-4 md:mb-6 relative px-1 sm:px-2 md:px-0" ref={searchRef}>
          <div className="relative">
            <label className="block text-xs sm:text-sm font-bold text-blue-900 mb-1.5 sm:mb-2 ml-0.5 sm:ml-1">
              🔍 FIND A VEHICLE
            </label>
            <div className="relative flex items-center bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 border-2 sm:border-3 border-blue-950 rounded-lg sm:rounded-xl shadow-lg sm:shadow-xl hover:shadow-xl sm:hover:shadow-2xl transition-all duration-200 sm:duration-300 transform hover:scale-102 sm:hover:scale-105">
              <svg className="absolute left-3 sm:left-4 md:left-5 w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-yellow-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
              </svg>
              <input
                type="text"
                placeholder="Search vehicle, driver ID, or driver name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 sm:pl-11 md:pl-13 lg:pl-16 pr-3 sm:pr-4 md:pr-5 py-2.5 sm:py-3 md:py-3.5 lg:py-4 bg-white bg-opacity-95 text-xs sm:text-sm md:text-base lg:text-lg font-semibold text-gray-900 placeholder-gray-600 rounded-lg sm:rounded-xl focus:outline-none focus:ring-2 sm:focus:ring-4 focus:ring-yellow-300 transition-all"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-3 sm:right-4 md:right-5 text-gray-600 hover:text-red-600 transition-colors hover:bg-red-100 rounded-full p-0.5 sm:p-1"
                  type="button"
                >
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd"></path>
                  </svg>
                </button>
              )}
            </div>
          </div>
          {autocompleteList.length > 0 && (
            <ul className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md sm:rounded-lg shadow-md sm:shadow-lg max-h-32 sm:max-h-40 overflow-auto text-xs sm:text-sm">
              {autocompleteList.map((suggestion, index) => (
                <li
                  key={`${suggestion.type}-${index}`}
                  onClick={() => handleSelectAutocomplete(suggestion)}
                  className="px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 hover:bg-blue-100 cursor-pointer border-b last:border-b-0"
                >
                  <span className="font-semibold text-blue-700">{suggestion.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Vehicle Filter Buttons - Horizontal Scroll on Mobile */}
        <div className="bg-white border border-gray-300 rounded-lg p-2 sm:p-3 md:p-4 shadow mb-3 sm:mb-4 flex flex-nowrap gap-1 sm:gap-1.5 justify-start overflow-x-auto">
          {VEHICLE_FILTERS.map((f) => (
            <button
              key={f.code}
              onClick={() => setFilter(f.code)}
              className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm md:text-base font-medium whitespace-nowrap flex-shrink-0 transition-all ${
                filter === f.code
                  ? "bg-blue-700 text-white shadow-md"
                  : "bg-gray-200 text-gray-800 hover:bg-gray-300"
              }`}
            >
              <img src={f.icon} alt={f.label} className="w-4 h-4 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5" />
              <span className="hidden xs:inline sm:inline">{f.label}</span>
            </button>
          ))}
        </div>

        {/* Map Container - Responsive Height */}
        <div className="bg-white border border-gray-300 rounded-lg shadow overflow-hidden h-60 sm:h-96 md:h-[65vh] lg:h-[70vh] relative" style={{ position: "relative", zIndex: "auto" }}>
          {loading && <div className="p-4 sm:p-6 text-center text-gray-600 text-sm sm:text-base">Loading map…</div>}

          <style>{`
            .leaflet-container { z-index: 1 !important; }
            .leaflet-popup { z-index: 2 !important; }
            .leaflet-control { z-index: 2 !important; }
          `}</style>
          <MapContainer
            center={SRI_LANKA_CENTER}
            zoom={SRI_LANKA_ZOOM}
            bounds={SRI_LANKA_BOUNDS}
            boundsOptions={{ padding: [20, 20] }}
            whenCreated={(map) => map.fitBounds(SRI_LANKA_BOUNDS, { padding: [20, 20] })}
            className="h-full w-full"
            style={{ zIndex: 1 }}
          >
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap" />
            <RecenterButton position={currentPosition} zoom={14} />
            {selectedVehiclePosition && <PanToVehicle position={selectedVehiclePosition} />}
            {currentPosition && (
              <CircleMarker center={currentPosition} radius={8} color="blue" fillColor="blue" fillOpacity={0.7}>
                <Popup>Your Location</Popup>
              </CircleMarker>
            )}

            {filteredVehicles.map((v) => {
              const code = getVehicleCode(v.vehicle_type || v.vehicleType);
              const isSelected = v.vehicleId === selectedVehicleId;
              const icon = createIcon(code, isSelected);
              const lat = parseFloat(v.latitude);
              const lng = parseFloat(v.longitude);
              const position = [
                (!isNaN(lat) && lat !== 0) ? lat : (currentPosition ? currentPosition[0] : SRI_LANKA_CENTER[0]),
                (!isNaN(lng) && lng !== 0) ? lng : (currentPosition ? currentPosition[1] : SRI_LANKA_CENTER[1]),
              ];

              const driverName = driverNames[v.driverSno] || "Driver";
              const driverId = v.driverSno || "N/A";

              // Determine if booking is allowed
              const bStatus = (v.bStatus ?? v.bookingStatus ?? v.BStatus ?? "").toString().trim().toUpperCase();
              const isPending = bStatus === "P" || bStatus === "PENDING";
              const canBook = !isPending;

              return (
                <Marker
                  key={v.vehicleId}
                  position={position}
                  icon={icon}
                  eventHandlers={{ click: () => handleSelectVehicle(v) }}
                >
                  <Popup className="popup-mobile-optimized">
                    <div className="text-center text-xs sm:text-sm max-w-xs">
                      <p className="font-semibold text-blue-900 text-sm sm:text-lg whitespace-nowrap">
                        {v.vehicleType || "Vehicle"} ({v.vehicleId || "No ID"})
                      </p>
                      <p className="text-xs sm:text-sm text-gray-700 mt-1">
                        Driver: <strong>{driverName}</strong>
                      </p>
                      <p className="text-xs sm:text-sm text-gray-600">
                        Driver ID: <strong>{driverId}</strong>
                      </p>

                      {isPending && (
                        <p className="text-amber-600 text-xs font-medium mt-2">
                          Awaiting driver acceptance...
                        </p>
                      )}

                      {/* ← NEW: Validation Error Alert Inside Bubble */}
                      {vehicleValidationError && (
                        <div className="mt-2 bg-red-50 border border-red-300 rounded p-2 animate-fadeIn">
                          <p className="text-xs font-medium text-red-700">{vehicleValidationError}</p>
                          <p className="text-[10px] text-red-600 mt-1">Reloading in 3 seconds...</p>
                        </div>
                      )}

                      <button
                        onClick={() => handleBook(v)}
                        disabled={!canBook || bookingInProgress === v.vehicleId || isValidatingVehicle}
                        className={`mt-3 w-full px-3 sm:px-4 py-2 rounded text-xs sm:text-sm font-medium transition ${
                          !canBook || bookingInProgress === v.vehicleId || isValidatingVehicle
                            ? "bg-gray-400 text-gray-200 cursor-not-allowed"
                            : "bg-green-700 text-white hover:bg-green-600 cursor-pointer"
                        }`}
                      >
                        {isValidatingVehicle
                          ? "Validating..."
                          : bookingInProgress === v.vehicleId 
                            ? "Reserving..." 
                            : canBook ? "Book Vehicle" : "Not Available"}
                      </button>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>

          {!loading && filteredVehicles.length === 0 && (
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-gray-600 text-lg font-medium">
              No available vehicles found
            </div>
          )}
        </div>

        {/* Booking Statistics Cards */}
        <div className="mt-1.5 sm:mt-2 md:mt-3 pb-1.5 sm:pb-2 md:pb-3">
          <h2 className="text-xs sm:text-sm md:text-base lg:text-lg font-bold text-gray-800 mb-1 sm:mb-1.5 md:mb-2">📊 My Booking Statistics</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1 sm:gap-1.5 md:gap-2">
            {/* Total Bookings */}
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-1.5 sm:p-2 md:p-2.5 lg:p-3 rounded-md sm:rounded-lg shadow-xs sm:shadow-sm hover:shadow-sm sm:hover:shadow-md transform hover:scale-102 sm:hover:scale-105 transition-all cursor-pointer"
              onClick={() => navigate('/employee/my-bookings')}>
              <div className="text-base sm:text-lg md:text-xl lg:text-2xl mb-0.5">📋</div>
              <p className="text-xs opacity-90">Total Bookings</p>
              <p className="text-xs sm:text-sm md:text-base lg:text-lg font-bold mt-0.5">{bookingStats.total}</p>
            </div>

            {/* Active Bookings */}
            <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-1.5 sm:p-2 md:p-2.5 lg:p-3 rounded-md sm:rounded-lg shadow-xs sm:shadow-sm hover:shadow-sm sm:hover:shadow-md transform hover:scale-102 sm:hover:scale-105 transition-all cursor-pointer"
              onClick={() => navigate('/employee/my-bookings?filter=active')}>
              <div className="text-sm sm:text-base md:text-lg lg:text-xl mb-0.5">✅</div>
              <p className="text-xs opacity-90">Active</p>
              <p className="text-xs sm:text-sm md:text-base lg:text-lg font-bold mt-0.5">{bookingStats.active}</p>
            </div>

            {/* Pending Bookings */}
            <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white p-1.5 sm:p-2 md:p-2.5 lg:p-3 rounded-md sm:rounded-lg shadow-xs sm:shadow-sm hover:shadow-sm sm:hover:shadow-md transform hover:scale-102 sm:hover:scale-105 transition-all cursor-pointer"
              onClick={() => navigate('/employee/my-bookings?filter=pending')}>
              <div className="text-sm sm:text-base md:text-lg lg:text-xl mb-0.5">⏳</div>
              <p className="text-xs opacity-90">Pending</p>
              <p className="text-xs sm:text-sm md:text-base lg:text-lg font-bold mt-0.5">{bookingStats.pending}</p>
            </div>

            {/* Completed Bookings */}
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-1.5 sm:p-2 md:p-2.5 lg:p-3 rounded-md sm:rounded-lg shadow-xs sm:shadow-sm hover:shadow-sm sm:hover:shadow-md transform hover:scale-102 sm:hover:scale-105 transition-all cursor-pointer"
              onClick={() => navigate('/employee/my-bookings?filter=completed')}>
              <div className="text-sm sm:text-base md:text-lg lg:text-xl mb-0.5">🎉</div>
              <p className="text-xs opacity-90">Completed</p>
              <p className="text-xs sm:text-sm md:text-base lg:text-lg font-bold mt-0.5">{bookingStats.completed}</p>
            </div>

            {/* Cancelled Bookings */}
            <div className="bg-gradient-to-br from-red-500 to-red-600 text-white p-1.5 sm:p-2 md:p-2.5 lg:p-3 rounded-md sm:rounded-lg shadow-xs sm:shadow-sm hover:shadow-sm sm:hover:shadow-md transform hover:scale-102 sm:hover:scale-105 transition-all cursor-pointer"
              onClick={() => navigate('/employee/my-bookings?filter=cancelled')}>
              <div className="text-sm sm:text-base md:text-lg lg:text-xl mb-0.5">❌</div>
              <p className="text-xs opacity-90">Cancelled</p>
              <p className="text-xs sm:text-sm md:text-base lg:text-lg font-bold mt-0.5">{bookingStats.cancelled}</p>
            </div>
          </div>
        </div>
      </main>

      {/* Profile Picture Cropper */}
      <ProfilePictureCropper
        isOpen={showCropper}
        onClose={handleCropperClose}
        onCropComplete={handleCropComplete}
        imageSrc={selectedImage}
      />

      {/* User Profile Details Overlay */}
      <UserDetailsOverlay
        isVisible={isProfileDetailsVisible}
        onClose={() => setIsProfileDetailsVisible(false)}
        userDetails={employee}
        userRole="Employee"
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

      <EmployeeFooter />
    </div>
  );
}