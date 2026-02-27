// src/pages/DriverTrip.jsx
import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { defaultUserImg } from "../assets/defaultUser";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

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
import DriverHeader from "../components/DriverHeader";
import DriverFooter from "../components/DriverFooter";
import CallEmployeeButton from "../components/CallEmployeeButton";
import HireAssistanceBubble from "../components/HireAssistanceBubble";
import { useSelector } from "react-redux";
import api from "../services/api";
import { calculateDistance, estimateETA, calculateFare } from "../services/mapsService";
import locationWS from "../services/locationWebSocket";
import trackingWS from "../services/trackingWebSocket";
import bookingWS from "../services/bookingWebSocket";  // 🔴 NEW
import chatWS from "../services/chatWebSocket"; // NEW
import EmergencyAlertModal from "../components/EmergencyAlertModal"; // NEW
import { updateEmergency } from "../services/vehicleService"; // NEW

// Fix Leaflet icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

// Function to get vehicle icon based on type (supports both codes and full names)
const getVehicleIcon = (vehicleType) => {
  const type = vehicleType?.toUpperCase()?.trim() || "C";
  let iconUrl = carIcon;
  
  // Match by code first, then by name
  if (type === "V" || type.includes("VAN")) iconUrl = vanIcon;
  else if (type === "B" || type.includes("BUS")) iconUrl = busIcon;
  else if (type === "L" || type.includes("LORRY") || type.includes("TRUCK")) iconUrl = lorryIcon;
  else if (type === "S" || type.includes("SUV")) iconUrl = suvIcon;
  else if (type === "CA" || type.includes("CAB") || type.includes("TAXI")) iconUrl = cabIcon;
  else if (type === "F" || type.includes("FORKLIFT") || type.includes("FORK")) iconUrl = forkliftIcon;
  else if (type.includes("DOCKYARD")) iconUrl = dockyardIcon;
  else if (type === "CH" || type.includes("CHERRY")) iconUrl = cherryIcon;
  else if (type === "C" || type.includes("CAR")) iconUrl = carIcon;
  
  return new L.Icon({
    iconUrl: iconUrl,
    iconSize: [45, 45],
    iconAnchor: [22, 45],
    popupAnchor: [0, -45],
  });
};

const pickupIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/684/684908.png",
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
});

const destinationIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/149/149060.png",
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
});

// Map auto-fit to show all points (only once initially)
const FitBounds = ({ bounds }) => {
  const map = useMap();
  const hasFitted = useRef(false);

  useEffect(() => {
    if (bounds && bounds.length >= 2 && !hasFitted.current) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
      hasFitted.current = true; // Only fit once
    }
  }, [bounds, map]);
  return null;
};

// Fetch route from OpenRouteService
const fetchRoute = async (start, end) => {
  const apiKey = process.env.REACT_APP_ORS_KEY;
  if (!apiKey) return null;
  try {
    const url = `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${apiKey}&start=${start[1]},${start[0]}&end=${end[1]},${end[0]}`;
    const res = await fetch(url);
    const data = await res.json();
    const coords = data.features?.[0]?.geometry?.coordinates;
    if (coords) {
      return coords.map(([lng, lat]) => [lat, lng]);
    }
  } catch (e) {
    console.error("Route fetch error:", e);
  }
  return null;
};

const DriverTrip = () => {
  const { authKey, userDetails } = useSelector((state) => state.auth);
  const { bookingId } = useParams();
  const navigate = useNavigate();

  // 🔴 REMOVED: No longer using location.state - always fetch fresh from API
  // This ensures refresh works and status is always up-to-date

  // Determine initial trip stage based on booking status - SINGLE SOURCE OF TRUTH
  const determineInitialTripStage = (bookingData) => {
    console.log("[DriverTrip] determineInitialTripStage called with:", bookingData);
    
    if (!bookingData) {
      console.log("[DriverTrip] No booking data, returning 'accepted'");
      return "accepted";
    }
    
    const status = bookingData.status?.toUpperCase()?.trim() || "";
    console.log("[DriverTrip] determineInitialTripStage - booking.status raw:", bookingData.status);
    console.log("[DriverTrip] determineInitialTripStage - booking status (uppercase, trimmed):", status);
    
    if (status === "A" || status === "ACTIVE") {
      console.log("[DriverTrip] Status is A/ACTIVE → returning 'accepted'");
      return "accepted";
    } else if (status === "EN" || status === "ENROUTE") {
      console.log("[DriverTrip] Status is EN/ENROUTE → returning 'heading_to_pickup'");
      return "heading_to_pickup";
    } else if (status === "IP" || status === "INPROGRESS" || status === "IN PROGRESS") {
      console.log("[DriverTrip] Status is IP/INPROGRESS/IN PROGRESS → returning 'trip_started'");
      return "trip_started";
    }
    
    console.log("[DriverTrip] Status not matched, defaulting to 'accepted'");
    return "accepted";
  };

  // 🔴 NEW: Loading and error states
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [booking, setBooking] = useState(null);
  const [vehicleType, setVehicleType] = useState("C"); // Vehicle type for map icon
  // Stages: accepted → heading_to_pickup → arrived_at_pickup → trip_started → completed
  const [tripStage, setTripStage] = useState("accepted");
  const [driverLocation, setDriverLocation] = useState(null);
  const [routeToPickup, setRouteToPickup] = useState([]);
  const [routeToDestination, setRouteToDestination] = useState([]);
  const [distanceToPickup, setDistanceToPickup] = useState(null);
  const [distanceToDestination, setDistanceToDestination] = useState(null);
  const [employeePhoneNumber, setEmployeePhoneNumber] = useState(null);
  const [activeHire, setActiveHire] = useState(null);
  const [hireStage, setHireStage] = useState('accepted');
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false); // NEW
  const [isSendingEmergency, setIsSendingEmergency] = useState(false); // NEW
  const lastRouteRefresh = useRef(0);

  const locationInterval = useRef(null);

  // Handle Emergency Alert
  const handleOpenEmergency = () => {
    setIsEmergencyModalOpen(true);
  };

  const handleSendEmergency = async ({ ecode, ediscription }) => {
    if (!booking?.vId) {
      toast.error("No vehicle assigned. Cannot send alert.");
      return;
    }

    setIsSendingEmergency(true);
    try {
      // 1. Update Backend (Database)
      await updateEmergency(booking.vId, ecode, ediscription);
      
      // 2. Notify Admins via WebSocket (Real-time)
      const success = chatWS.sendEmergency({
        vehicleId: booking.vId,
        ecode: ecode,
        ediscription: ediscription,
        driverName: userDetails?.Name || "Driver",
        driverSno: userDetails?.ServiceNo || "",
        mobileNo: "N/A" // Mobile not available in this context
      });

      if (!success) {
        console.warn("WebSocket send failed for emergency, but DB updated.");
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

  // Get current location
  const getCurrentLocation = () => {
    return new Promise((resolve) => {
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            resolve({
              latitude: parseFloat(pos.coords.latitude.toFixed(6)),
              longitude: parseFloat(pos.coords.longitude.toFixed(6)),
            });
          },
          () => resolve(driverLocation),
          { enableHighAccuracy: true, timeout: 10000 }
        );
      } else {
        resolve(driverLocation);
      }
    });
  };

  // Calculate distance between two points (km)
  const haversineDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) ** 2 + Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) * Math.sin(dLon/2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  // Initialize hire bubble with booking data
  const initializeHireBubble = (bookingData) => {
    if (!bookingData) return;

    const pickup = {
      lat: parseFloat(bookingData.slatitude),
      lng: parseFloat(bookingData.slongitude),
    };

    const destination = {
      lat: parseFloat(bookingData.elatitude),
      lng: parseFloat(bookingData.elongitude),
    };

    const distance = calculateDistance(pickup, destination);
    const eta = estimateETA(distance);
    const fare = calculateFare(distance);

    setActiveHire({
      hireId: bookingData.bId,
      bookingId: bookingData.bId,
      status: tripStage,
      pickupLocation: pickup,
      destinationLocation: destination,
      distance: distance,
      eta: eta,
      fare: fare,
    });

    setHireStage(tripStage);
  };

  // Update driver location and send to WebSocket
  const updateDriverLocation = async () => {
    const loc = await getCurrentLocation();
    if (!loc) return;
    
    setDriverLocation(loc);

    // Calculate distances
    if (booking) {
      const pickup = [parseFloat(booking.slatitude), parseFloat(booking.slongitude)];
      const dest = [parseFloat(booking.elatitude), parseFloat(booking.elongitude)];
      
      setDistanceToPickup(haversineDistance(loc.latitude, loc.longitude, pickup[0], pickup[1]).toFixed(1));
      setDistanceToDestination(haversineDistance(loc.latitude, loc.longitude, dest[0], dest[1]).toFixed(2));
    }

    // Update vehicle in DB and WebSocket - ONLY update location
    if (booking?.vId) {
      try {
        const payload = [{
          vehicleId: booking.vId,
          status: "A",
          latitude: loc.latitude,
          longitude: loc.longitude,
        }];
        await api.post("/VehicleRegister/UpdateVehicleLocation", payload);
        
        // Send location via WebSocket for live tracking
        if (locationWS.isReady()) {
          locationWS.updateDriverData({
            latitude: loc.latitude,
            longitude: loc.longitude,
            bStatus: "B",
          });
        }
      } catch (err) {
        console.error("Location update failed", err);
      }
    }
  };

  // Clear bStatus after trip completion so vehicle reappears on maps (use full payload shape)
  const resetVehicleBStatus = async () => {
    if (!booking?.vId) return;

    const loc = await getCurrentLocation();
    let vehicle = null;

    try {
      const res = await api.get("/VehicleDetails/GetVehicleDetails");
      if (res.data?.statusCode === 200) {
        vehicle = res.data.resultSet?.find((v) => v.vehicleId?.toString() === booking.vId?.toString());
      }
    } catch (err) {
      console.error("Failed to fetch vehicle before reset bStatus:", err.response?.data || err.message);
    }

    // Build payload similar to updateVehicleInDB/updateVehicleBookingStatus for consistency
    const typeCodeMap = {
      Car: "C", Van: "V", Lorry: "L", SUV: "S", Cab: "CA",
      Bus: "B", "Cherry Picker": "CH", Forklift: "F",
    };
    const vehicleTypeCode = typeCodeMap[vehicle?.vehicleType] || vehicle?.vehicleType || "C";
    const statusCode = vehicle?.status === "Inactive" ? "I" : vehicle?.status === "Active" ? "A" : "A";
    const oStatusValue = "O"; // keep online so it shows immediately

    const payload = [{
      vehicleId: vehicle?.vehicleId || booking.vId,
      vehicleType: vehicleTypeCode,
      weightCat: vehicle?.weightCat || "",
      driverSno: vehicle?.driverSno || userDetails?.ServiceNo || "",
      status: statusCode,
      bStatus: "", // make vehicle available
      oStatus: oStatusValue,
      latitude: loc?.latitude ?? vehicle?.latitude ?? "",
      longitude: loc?.longitude ?? vehicle?.longitude ?? "",
    }];

    try {
      await api.post("/VehicleRegister/PostVehicleDetails", payload);
      console.log("Reset bStatus to empty for vehicle", booking.vId);

      // Push real-time update so map reappears immediately with correct vehicle type
      locationWS.updateDriverData({
        vehicleId: vehicle?.vehicleId || booking.vId,
        vehicle_type: vehicle?.vehicleType || "Car", // Full name for icon
        vehicleType: vehicle?.vehicleType || "Car",
        latitude: payload[0].latitude,
        longitude: payload[0].longitude,
        bStatus: "",
        oStatus: "O",
        status: statusCode,
      });
      if (locationWS.isReady()) {
        locationWS.sendLocationUpdate();
      }
    } catch (err) {
      console.error("Failed to reset vehicle bStatus:", err.response?.data || err.message);
    }
  };

  // Fetch routes
  const loadRoutes = async () => {
    if (!booking || !driverLocation) return;

    const pickup = [parseFloat(booking.slatitude), parseFloat(booking.slongitude)];
    const dest = [parseFloat(booking.elatitude), parseFloat(booking.elongitude)];
    const driver = [driverLocation.latitude, driverLocation.longitude];

    // Route from driver to pickup
    const toPickup = await fetchRoute(driver, pickup);
    if (toPickup) setRouteToPickup(toPickup);

    // Route from pickup to destination
    const toDest = await fetchRoute(pickup, dest);
    if (toDest) setRouteToDestination(toDest);
  };

  // Recompute routes when driver moves (throttled to avoid spam)
  useEffect(() => {
    const now = Date.now();
    if (!booking || !driverLocation) return;
    if (now - lastRouteRefresh.current < 30000) return; // throttle 30s
    lastRouteRefresh.current = now;
    loadRoutes();
  }, [driverLocation?.latitude, driverLocation?.longitude, booking, tripStage]);

  // Fetch employee phone number using their ServiceNo
  const fetchEmployeePhoneNumber = async (employeeServiceNo) => {
    if (!employeeServiceNo) {
      console.log("No employee service number provided");
      setEmployeePhoneNumber(null);
      return;
    }

    try {
      const res = await api.get("/UserDetails/GetUserDetails");
      console.log("Employee data response:", res.data);
      
      if (res.data?.statusCode === 200 || Array.isArray(res.data)) {
        const employees = Array.isArray(res.data) ? res.data : res.data.resultSet || [];
        console.log("All employees:", employees);
        
        const employee = employees.find(
          (emp) => emp.ServiceNo?.toString() === employeeServiceNo?.toString()
        );
        console.log("Found employee:", employee);
        
        if (employee && employee.MobileNo) {
          console.log("Setting phone number:", employee.MobileNo);
          setEmployeePhoneNumber(employee.MobileNo);
        } else {
          console.log("No mobile number found for employee");
          setEmployeePhoneNumber(null);
        }
      }
    } catch (err) {
      console.error("Failed to fetch employee phone number:", err);
      setEmployeePhoneNumber(null);
    }
  };

  // Stage Actions
  const handleStartToPickup = async () => {
    try {
      // CRITICAL: Fetch latest booking from DB to get the correct bsTime
      const res = await api.get("/BookingDetails/GetBookingDetails");
      let latestBooking = booking;
      if (res.data?.statusCode === 200) {
        const b = res.data.resultSet.find(b => b.bId?.toString() === bookingId?.toString());
        if (b) latestBooking = b;
      }
      
      // Send update with preserved bsTime from database and new status EN (Enroute)
      const payload = [{ ...latestBooking, status: "EN" }];
      await api.post("/BookingRegister/PostBookingDetails", payload);
      setBooking(latestBooking); // Update local state
      setTripStage("heading_to_pickup");
      
      // 🔴 NEW: Send WebSocket status update to Employee immediately
      bookingWS.sendStatusUpdate({
        bId: latestBooking.bId,
        status: "EN",  // En Route
        vId: latestBooking.vId,
        dSNo: latestBooking.dSNo,
        dlatitude: driverLocation?.latitude || latestBooking.dlatitude,
        dlongitude: driverLocation?.longitude || latestBooking.dlongitude,
        targetUserId: latestBooking.bookingSno || latestBooking.BookingSno // Employee ID for filtering
      });
      console.log("[DriverTrip] 📤 Sent WS status update: heading to pickup (EN)");
      
      // Notify WebSocket of location change to EN stage
      if (driverLocation) {
        locationWS.updateDriverData({
          latitude: driverLocation.latitude,
          longitude: driverLocation.longitude,
          bStatus: "B",
          oStatus: "O",
        });
        if (locationWS.isReady()) {
          locationWS.sendLocationUpdate();
        }
      }
      
      toast.success("Started! Heading to pickup location", { position: "top-center" });
    } catch (err) {
      toast.error("Update failed");
    }
  };

  const handleArrivedAtPickup = async () => {
    try {
      // CRITICAL: Fetch latest booking from DB to get the correct bsTime
      const res = await api.get("/BookingDetails/GetBookingDetails");
      let latestBooking = booking;
      if (res.data?.statusCode === 200) {
        const b = res.data.resultSet.find(b => b.bId?.toString() === bookingId?.toString());
        if (b) latestBooking = b;
      }
      
      // Send update with preserved bsTime from database and new status IP (In Progress)
      const payload = [{ ...latestBooking, status: "IP" }];
      await api.post("/BookingRegister/PostBookingDetails", payload);
      setBooking(latestBooking); // Update local state
      setTripStage("trip_started");

      // 🔴 NEW: Send WebSocket status update to Employee immediately
      bookingWS.sendStatusUpdate({
        bId: latestBooking.bId,
        status: "IP",  // In Progress
        vId: latestBooking.vId,
        dSNo: latestBooking.dSNo,
        dlatitude: driverLocation?.latitude || latestBooking.dlatitude,
        dlongitude: driverLocation?.longitude || latestBooking.dlongitude,
        targetUserId: latestBooking.bookingSno || latestBooking.BookingSno // Employee ID for filtering
      });
      console.log("[DriverTrip] 📤 Sent WS status update: trip started (IP)");
      
      // Notify WebSocket of location change to IP stage
      if (driverLocation) {
        locationWS.updateDriverData({
          latitude: driverLocation.latitude,
          longitude: driverLocation.longitude,
          bStatus: "B",
          oStatus: "O",
        });
        if (locationWS.isReady()) {
          locationWS.sendLocationUpdate();
        }
      }
      
      toast.success("Arrived at pickup! Trip started with hire details", { position: "top-center" });
    } catch (err) {
      toast.error("Update failed");
    }
  };

  const handleStartTrip = async () => {
    try {
      // CRITICAL: Fetch latest booking from DB to get the correct bsTime
      const res = await api.get("/BookingDetails/GetBookingDetails");
      let latestBooking = booking;
      if (res.data?.statusCode === 200) {
        const b = res.data.resultSet.find(b => b.bId?.toString() === bookingId?.toString());
        if (b) latestBooking = b;
      }
      
      // Send update with preserved bsTime from database
      const payload = [{ ...latestBooking, status: "A" }];
      await api.post("/BookingRegister/PostBookingDetails", payload);
      setBooking(latestBooking); // Update local state
      setTripStage("trip_started");
      
      // Notify WebSocket of location change to trip_started stage
      if (driverLocation) {
        locationWS.updateDriverData({
          latitude: driverLocation.latitude,
          longitude: driverLocation.longitude,
          bStatus: "B",
          oStatus: "O",
        });
        if (locationWS.isReady()) {
          locationWS.sendLocationUpdate();
        }
      }
      
      toast.success("Trip started! Heading to destination", { position: "top-center" });
    } catch (err) {
      toast.error("Failed to start trip");
    }
  };

  const handleCompleteTrip = async () => {
    try {
      // Format time exactly like EmployeeBooking: YYYY-MM-DD HH:MM:SS (24-hour format)
      const now = new Date();
      const isoDate = now.toISOString().slice(0, 10);
      const timeStr = now.toTimeString().slice(0, 8);
      const beTimeFormatted = `${isoDate} ${timeStr}`;
      
      // CRITICAL: Fetch latest booking from DB to get the correct bsTime
      const res = await api.get("/BookingDetails/GetBookingDetails");
      let latestBooking = booking;
      if (res.data?.statusCode === 200) {
        const b = res.data.resultSet.find(b => b.bId?.toString() === bookingId?.toString());
        if (b) latestBooking = b;
      }
      
      // Send update with preserved bsTime and new beTime
      const payload = [{ ...latestBooking, status: "CO", beTime: beTimeFormatted }];
      await api.post("/BookingRegister/PostBookingDetails", payload);

      // 🔴 NEW: Send WebSocket status update to Employee immediately
      bookingWS.sendStatusUpdate({
        bId: latestBooking.bId,
        status: "CO",  // Completed
        vId: latestBooking.vId,
        dSNo: latestBooking.dSNo,
        dlatitude: driverLocation?.latitude || latestBooking.dlatitude,
        dlongitude: driverLocation?.longitude || latestBooking.dlongitude,
        targetUserId: latestBooking.bookingSno || latestBooking.BookingSno // Employee ID for filtering
      });
      console.log("[DriverTrip] 📤 Sent WS status update: trip completed (CO)");

      // Immediately free the vehicle so it shows on maps again
      await resetVehicleBStatus();

      toast.success("Trip Completed Successfully!", { position: "top-center", autoClose: 3000 });
      setTripStage("completed");

      setTimeout(() => {
        navigate("/driver/dashboard");
      }, 3000);
    } catch (err) {
      toast.error("Failed to complete trip");
    }
  };

  // Initial load - ALWAYS fetch from API for fresh data
  useEffect(() => {
    if (!bookingId) {
      setLoadError("No booking ID provided");
      setIsLoading(false);
      return;
    }

    const loadBooking = async () => {
      try {
        setIsLoading(true);
        setLoadError(null);
        
        console.log(`[DriverTrip] Fetching booking details for bId: ${bookingId}`);
        const res = await api.get("/BookingDetails/GetBookingDetails");
        
        if (res.data?.statusCode === 200) {
          const b = res.data.resultSet.find(b => b.bId?.toString() === bookingId?.toString());
          if (b) {
            console.log("[DriverTrip] ✅ Booking found - bId:", b.bId, "Status:", b.status, "vId:", b.vId);
            setBooking(b);
            
            // Fetch vehicle type from vehicle details API
            try {
              const vehicleRes = await api.get("/VehicleDetails/GetVehicleDetails");
              if (vehicleRes.data?.statusCode === 200) {
                const vehicle = vehicleRes.data.resultSet?.find(v => v.vehicleId?.toString() === b.vId?.toString());
                if (vehicle?.vehicleType) {
                  console.log("[DriverTrip] ✅ Vehicle type found:", vehicle.vehicleType);
                  setVehicleType(vehicle.vehicleType);
                }
              }
            } catch (vErr) {
              console.error("[DriverTrip] Failed to fetch vehicle type:", vErr);
            }
            
            // Determine correct trip stage based on LATEST booking status from DB
            const stage = determineInitialTripStage(b);
            console.log("[DriverTrip] Setting tripStage to:", stage);
            setTripStage(stage);
            initializeHireBubble(b);
            // Fetch employee phone number
            fetchEmployeePhoneNumber(b.bookingSno || b.BookingSno);
            setIsLoading(false);
          } else {
            console.error("[DriverTrip] Booking not found in API");
            setLoadError(`Booking #${bookingId} not found`);
            setIsLoading(false);
          }
        } else {
          setLoadError("Failed to load booking");
          setIsLoading(false);
        }
      } catch (err) {
        console.error("[DriverTrip] Failed to fetch booking:", err);
        setLoadError("Failed to load trip details");
        setIsLoading(false);
      }

      // Connect Chat WebSocket for Emergency Alerts
      chatWS.connect(authKey, userDetails?.ServiceNo, "Driver");
    };

    loadBooking();
  }, [bookingId]);

  // Get initial location
  useEffect(() => {
    const getInitialLocation = async () => {
      const loc = await getCurrentLocation();
      if (loc) setDriverLocation(loc);
    };
    getInitialLocation();
  }, []);

  // Start location updates and load routes
  useEffect(() => {
    // Initialize hire bubble when booking is loaded
    if (booking) {
      initializeHireBubble(booking);
    }
  }, [booking, tripStage]);
  useEffect(() => {
    if (!booking || !driverLocation) return;

    loadRoutes();
    // Update every 15 seconds to match locationWS automatic interval (prevents duplicate updates)
    locationInterval.current = setInterval(updateDriverLocation, 15000);

    // Connect location WebSocket
    if (authKey) {
      locationWS.connect(authKey, {
        vehicleId: booking.vId,
        driverSno: userDetails?.ServiceNo,
        driverName: userDetails?.Name,
        latitude: driverLocation.latitude,
        longitude: driverLocation.longitude,
        status: "Active",
        bStatus: "Booking",
        oStatus: "O",
      });
    }

    return () => {
      if (locationInterval.current) clearInterval(locationInterval.current);
    };
  }, [booking, driverLocation?.latitude]);

  // Subscribe to tracking WebSocket to reflect server-side live location
  useEffect(() => {
    if (!booking?.vId || !authKey) return;

    // Ensure tracking WS connected
    trackingWS.connect(authKey);

    const unsubscribe = trackingWS.subscribe(booking.vId, (msg) => {
      if (msg && msg.latitude != null && msg.longitude != null) {
        setDriverLocation({ latitude: msg.latitude, longitude: msg.longitude });
      }
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [booking?.vId, authKey]);

  // 🔴 Listen for booking cancellation from employee (Active/En Route stages)
  // Uses SAME pattern as DriverDashboard which is already working
  useEffect(() => {
    if (!booking?.bId || !authKey || !userDetails?.ServiceNo) return;

    console.log("[DriverTrip] 🔌 Connecting to bookingWS for cancellation listening...");
    
    // Connect to booking WebSocket (same as DriverDashboard does)
    bookingWS.connect(authKey, userDetails.ServiceNo, booking.vId);

    // Listen for cancellation - SAME pattern as DriverDashboard
    bookingWS.onNewBooking((msg) => {
      console.log("[DriverTrip] 📥 Received booking message:", msg);
      // Only show toast if this driver is the dSNo
      if (
        msg.dSNo && userDetails?.ServiceNo &&
        msg.dSNo.toString() !== userDetails.ServiceNo.toString()
      ) {
        return; // Not for this driver
      }
      // Check if this is a cancellation message
      if (msg.type === "booking_cancelled" || msg.action === "booking_cancelled") {
        // Check if it's for THIS booking
        if (msg.bId?.toString() === booking.bId?.toString()) {
          console.log("[DriverTrip] 🚫 THIS booking cancelled by employee! bId:", msg.bId);
          // Show toast
          toast.error("🚫 Hire cancelled by employee!", {
            position: "top-center",
            autoClose: 4000,
          });
          // Clear vehicle bStatus
          resetVehicleBStatus();
          // Redirect to dashboard after short delay
          setTimeout(() => {
            navigate("/driver/dashboard");
          }, 1500);
        }
      }
    });

    return () => {
      bookingWS.onNewBooking(null);
    };
  }, [booking?.bId, booking?.vId, authKey, userDetails?.ServiceNo, navigate]);

  // 🔴 NEW: Prevent page refresh during active trip stages
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      // Check if trip is in active stages (not completed or cancelled)
      const isActiveTrip = booking && 
        tripStage !== "completed" && 
        booking.status !== "C" && 
        booking.status !== "CANCELLED";

      if (isActiveTrip) {
        e.preventDefault();
        e.returnValue = "You have an active trip in progress. Are you sure you want to leave? This may affect the trip status.";
        return e.returnValue;
      }
    };

    // Add event listener
    window.addEventListener("beforeunload", handleBeforeUnload);

    // Cleanup
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [booking, tripStage]);

  // 🔴 NEW: Loading state UI
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-900 to-purple-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-white mx-auto mb-4"></div>
          <div className="text-3xl font-bold text-white">Loading Trip...</div>
          <p className="text-white/70 mt-2">Fetching latest booking data</p>
        </div>
      </div>
    );
  }

  // 🔴 NEW: Error state UI
  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-900 to-purple-900">
        <div className="text-center bg-white/10 backdrop-blur-lg p-8 rounded-3xl max-w-md">
          <div className="text-6xl mb-4">❌</div>
          <p className="text-xl font-bold text-red-400">{loadError}</p>
          <p className="text-white/70 mt-2">Please try again</p>
          <div className="flex gap-4 justify-center mt-6">
            <button 
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              🔄 Retry
            </button>
            <button 
              onClick={() => navigate("/driver/dashboard")}
              className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
            >
              ← Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Waiting for location
  if (!booking || !driverLocation) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-900 to-purple-900">
        <div className="text-center">
          <div className="text-6xl mb-4">🚗</div>
          <div className="text-3xl font-bold text-white">Getting Location...</div>
          <p className="text-white/70 mt-2">Please allow location access</p>
        </div>
      </div>
    );
  }

  const pickup = [parseFloat(booking.slatitude), parseFloat(booking.slongitude)];
  const destination = [parseFloat(booking.elatitude), parseFloat(booking.elongitude)];
  const driverPos = [driverLocation.latitude, driverLocation.longitude];

  // Determine which route to show
  const showPickupRoute = tripStage === "accepted" || tripStage === "heading_to_pickup";
  const showDestRoute = tripStage === "trip_started" || tripStage === "completed";

  // Map bounds
  const mapBounds = showPickupRoute 
    ? [driverPos, pickup]
    : [pickup, destination];

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-purple-900">
      <DriverHeader driver={{ name: userDetails?.Name || "Driver" }} isOnline={true} toggleOnline={() => {}} />

      <main className="flex-1 px-4 py-6 max-w-5xl mx-auto w-full space-y-6">

        {/* BOOKING INFO CARD */}
        <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-6 text-white border border-white/20">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold">Booking #{booking.bId}</h2>
            <span className={`px-4 py-2 rounded-full text-sm font-bold ${
              tripStage === "completed" ? "bg-green-500" :
              tripStage === "trip_started" ? "bg-blue-500" :
              "bg-yellow-500 text-yellow-900"
            }`}>
              {tripStage === "accepted" && "NEW BOOKING"}
              {tripStage === "heading_to_pickup" && "HEADING TO PICKUP"}
              {tripStage === "trip_started" && "ON TRIP"}
              {tripStage === "completed" && "COMPLETED"}
            </span>
          </div>

          {/* Employee Info */}
          <div className="bg-white/10 rounded-2xl p-4 mb-4">
            <p className="text-sm text-white/70">Requested by</p>
            <p className="text-xl font-bold">{booking.employeeName || "Employee"}</p>
            {booking.bookingSno && <p className="text-sm text-white/60">ID: {booking.bookingSno}</p>}
          </div>

          {/* From - To */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-green-500/20 rounded-2xl p-4 border-l-4 border-green-500">
              <p className="text-sm text-green-300 font-medium">📍 PICKUP LOCATION</p>
              <p className="text-lg font-bold mt-1">
                {parseFloat(booking.slatitude).toFixed(4)}, {parseFloat(booking.slongitude).toFixed(4)}
              </p>
              {distanceToPickup && (
                <p className="text-sm text-green-300 mt-1">{distanceToPickup ? Number(distanceToPickup).toFixed(2) : "..."} km away</p>
              )}
            </div>
            <div className="bg-red-500/20 rounded-2xl p-4 border-l-4 border-red-500">
              <p className="text-sm text-red-300 font-medium">🎯 DESTINATION</p>
              <p className="text-lg font-bold mt-1">
                {parseFloat(booking.elatitude).toFixed(4)}, {parseFloat(booking.elongitude).toFixed(4)}
              </p>
              {booking.totalDestence && (
                <p className="text-sm text-red-300 mt-1">Trip: {booking.totalDestence ? Number(booking.totalDestence).toFixed(2) : "..."} km</p>
              )}
            </div>
          </div>
        </div>

        {/* MAP - Responsive */}
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden" style={{ height: "300px", position: "relative", zIndex: "auto" }} onLoad={() => window.dispatchEvent(new Event('resize'))}>
          <style>{`
            .leaflet-container { z-index: 1 !important; }
            .leaflet-popup { z-index: 2 !important; }
            .leaflet-control { z-index: 2 !important; }
          `}</style>
          <MapContainer
            center={driverPos}
            zoom={14}
            style={{ height: "100%", width: "100%", zIndex: 1 }}
          >
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <FitBounds bounds={mapBounds} />

            {/* Driver Marker */}
            <Marker position={driverPos} icon={getVehicleIcon(vehicleType)}>
              <Popup>
                <strong>🚗 You are here</strong><br />
                {booking.vId}
              </Popup>
            </Marker>

            {/* Pickup Marker */}
            <Marker position={pickup} icon={pickupIcon}>
              <Popup>
                <strong>📍 Pickup Location</strong><br />
                {distanceToPickup} km away
              </Popup>
            </Marker>

            {/* Destination Marker (show after trip started) */}
            {(tripStage === "trip_started" || tripStage === "completed") && (
              <Marker position={destination} icon={destinationIcon}>
                <Popup>
                  <strong>🎯 Destination</strong><br />
                  {booking.totalDestence ? Number(booking.totalDestence).toFixed(2) : "..."} km trip
                </Popup>
              </Marker>
            )}

            {/* Route to Pickup (blue dashed) */}
            {showPickupRoute && routeToPickup.length > 0 && (
              <Polyline 
                positions={routeToPickup} 
                color="#3b82f6" 
                weight={6} 
                opacity={0.9}
                dashArray="10, 10"
              />
            )}

            {/* Route to Destination (red solid) */}
            {showDestRoute && routeToDestination.length > 0 && (
              <Polyline 
                positions={routeToDestination} 
                color="#ef4444" 
                weight={6} 
                opacity={0.9}
              />
            )}
          </MapContainer>
        </div>

        {/* ACTION BUTTONS */}
        <div className="space-y-4">
          {tripStage === "accepted" && (
            <button
              onClick={handleStartToPickup}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white py-6 rounded-2xl font-bold text-2xl shadow-2xl transition transform hover:scale-[1.02] flex items-center justify-center gap-3"
            >
              <span className="text-3xl">🚀</span>
              START - Head to Pickup
            </button>
          )}

          {tripStage === "heading_to_pickup" && (
            <div className="space-y-4">
              <CallEmployeeButton
                employeeName={booking.employeeName || "Employee"}
                employeePhone={employeePhoneNumber}
                showSMS={true}
                className="w-full"
                buttonSize="md"
              />
              <button
                onClick={handleArrivedAtPickup}
                className="w-full bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white py-6 rounded-2xl font-bold text-2xl shadow-2xl transition transform hover:scale-[1.02] flex items-center justify-center gap-3"
              >
                <span className="text-3xl">📍</span>
                I'VE ARRIVED at Pickup
              </button>
            </div>
          )}

          {tripStage === "trip_started" && (
            <div className="space-y-4">
              <CallEmployeeButton
                employeeName={booking.employeeName || "Employee"}
                employeePhone={employeePhoneNumber}
                showSMS={true}
                className="w-full"
                buttonSize="md"
              />
              <button
                onClick={handleCompleteTrip}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white py-6 rounded-2xl font-bold text-2xl shadow-2xl transition transform hover:scale-[1.02] flex items-center justify-center gap-3"
              >
                <span className="text-3xl">✅</span>
                COMPLETE TRIP
              </button>
            </div>
          )}

          {tripStage === "completed" && (
            <div className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-6 rounded-2xl font-bold text-2xl text-center shadow-2xl animate-pulse">
              <span className="text-3xl mr-2">🎉</span>
              TRIP COMPLETED SUCCESSFULLY!
            </div>
          )}
        </div>

        {/* Distance Info Bar */}
        {tripStage !== "completed" && (
          <div className="bg-white/10 backdrop-blur rounded-2xl p-4 flex justify-around text-white text-center">
            <div>
              <p className="text-sm text-white/70">To Pickup</p>
              <p className="text-2xl font-bold">{distanceToPickup ? Number(distanceToPickup).toFixed(2) : "..."} km</p>
            </div>
            <div className="border-l border-white/20 pl-8">
              <p className="text-sm text-white/70">Trip Distance</p>
              <p className="text-2xl font-bold">{booking.totalDestence ? Number(booking.totalDestence).toFixed(2) : "..."} km</p>
            </div>
          </div>
        )}
      </main>

      <DriverFooter />

      {/* Hire Assistance Bubble - Google Maps Navigation (EN and IP stages only) */}
      <HireAssistanceBubble
        tripStage={tripStage}
        pickupLocation={booking ? {
          lat: parseFloat(booking.slatitude),
          lng: parseFloat(booking.slongitude),
        } : null}
        destinationLocation={booking ? {
          lat: parseFloat(booking.elatitude),
          lng: parseFloat(booking.elongitude),
        } : null}
        driverLocation={driverLocation ? {
          lat: driverLocation.latitude,
          lng: driverLocation.longitude,
        } : null}
        onEmergency={handleOpenEmergency}
      />

      <EmergencyAlertModal
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
        onSend={handleSendEmergency}
        isSending={isSendingEmergency}
      />
    </div>
  );
};

export default DriverTrip;