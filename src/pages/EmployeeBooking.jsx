// src/pages/EmployeeBooking.jsx
import { useSelector } from "react-redux";
import React, { useState, useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import EmployeeHeader from "../components/EmployeeHeader";
import EmployeeFooter from "../components/EmployeeFooter";
import bookingWS from "../services/bookingWebSocket";
import locationWS from "../services/locationWebSocket";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMapEvents,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import RecenterButton from "../components/RecenterButton";

// Fix Leaflet default icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const startIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/684/684908.png",
  iconSize: [35, 35],
  iconAnchor: [17, 35],
  popupAnchor: [0, -35],
});
const endIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/149/149060.png",
  iconSize: [35, 35],
  iconAnchor: [17, 35],
  popupAnchor: [0, -35],
});

// ORS Geocoding helper
const fetchORSResults = async (query) => {
  const apiKey = process.env.REACT_APP_ORS_KEY;
  if (!apiKey || !query.trim()) return [];
  try {
    const url = `https://api.openrouteservice.org/geocode/search?api_key=${apiKey}&text=${encodeURIComponent(
      query
    )}&boundary.country=LK&size=5`;
    const res = await fetch(url);
    const data = await res.json();
    return data.features || [];
  } catch (err) {
    console.error("ORS search error:", err);
    return [];
  }
};

const fetchRoute = async (start, end) => {
  const apiKey = process.env.REACT_APP_ORS_KEY;
  if (!apiKey) return null;

  const url = `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${apiKey}&start=${start[1]},${start[0]}&end=${end[1]},${end[0]}`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    const feature = data.features?.[0];
    if (feature?.geometry?.coordinates && feature?.properties?.segments?.[0]) {
      const segment = feature.properties.segments[0];
      const geometry = feature.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      const distance = segment.distance;
      const duration = segment.duration;
      return { geometry, distance, duration };
    }
  } catch (e) {
    console.error("ORS route error:", e);
  }
  return null;
};

function RouteLayer({ start, end, onRouteUpdate }) {
  const [route, setRoute] = useState([]);
  const map = useMap();

  useEffect(() => {
    if (!start || !end) {
      setRoute([]);
      onRouteUpdate(null);
      return;
    }

    let isMounted = true;
    onRouteUpdate(null); // Clear previous route info while fetching

    (async () => {
      const result = await fetchRoute(start, end);
      if (isMounted) {
        if (result) {
          setRoute(result.geometry);
          onRouteUpdate({
            distance: result.distance,
            duration: result.duration,
          });
        } else {
          onRouteUpdate(null);
        }
      }
    })();

    return () => { isMounted = false; };
  }, [start, end, map, onRouteUpdate]);

  return route.length > 0 ? (
    <Polyline positions={route} color="#3b82f6" weight={5} opacity={0.8} />
  ) : null;
}

function LocationPicker({ setFormData, setMapCenter }) {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      const latF = lat.toFixed(6);
      const lngF = lng.toFixed(6);
      setFormData((prev) => {
        if (!prev.slatitude || !prev.slongitude) {
          setMapCenter([+latF, +lngF]);
          return { ...prev, slatitude: latF, slongitude: lngF };
        }
        if (!prev.elatitude || !prev.elongitude) {
          return { ...prev, elatitude: latF, elongitude: lngF };
        }
        alert("Both locations set. Tap 'Clear' to restart.");
        return prev;
      });
    },
  });
  return null;
}

export default function EmployeeBooking() {
  const location = useLocation();
  const navigate = useNavigate();

  // Helper to get state from location or localStorage
  const getBookingState = () => {
    // If we have state from navigation, use it
    if (location.state?.vehicle) {
      return {
        vehicle: location.state.vehicle,
        // Try to sync with localStorage expiry if it exists
        expiryTime: (() => {
          try {
            const stored = localStorage.getItem("pending_employee_booking");
            if (stored) {
              const parsed = JSON.parse(stored);
              if (parsed.vehicle?.vehicleId === location.state.vehicle.vehicleId) {
                return parsed.expiryTime;
              }
            }
          } catch (e) {}
          return Date.now() + (100 * 1000);
        })()
      };
    }
    
    // Fallback to localStorage
    try {
      const stored = localStorage.getItem("pending_employee_booking");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.expiryTime > Date.now()) {
          return parsed;
        }
      }
    } catch (e) {
      console.error("Error restoring booking state:", e);
    }
    return { vehicle: {} };
  };

  const bookingState = getBookingState();
  const vehicle = bookingState.vehicle;
  const HOLD_SECONDS = 100;

  const { userDetails, authKey } = useSelector((state) => state.auth);
  
  // Initialize countdown based on real time (not component state)
  const getInitialCountdown = () => {
    if (bookingState.expiryTime) {
      const remaining = Math.max(0, Math.floor((bookingState.expiryTime - Date.now()) / 1000));
      return remaining;
    }
    return HOLD_SECONDS;
  };

  const [countdown, setCountdown] = useState(getInitialCountdown);
  
  const now = new Date();
  const formattedDate = now.toISOString().slice(0, 10);
  const formattedTime = now.toTimeString().slice(0, 8);

  const [formData, setFormData] = useState({
    bId: "",
    vId: vehicle?.vehicleId || vehicle?.vId || "",
    dSNo: vehicle?.driverSno || vehicle?.dSNo || "",
    slatitude: "",
    slongitude: "",
    elatitude: "",
    elongitude: "",
    status: "P",                    // ← FIXED: Pending
    bookingDT: `${formattedDate} ${formattedTime}`,
    bookingDate: formattedDate,
    bookingTime: formattedTime,
  });

  const [mapCenter, setMapCenter] = useState([6.9271, 79.8612]);
  const [startSearch, setStartSearch] = useState("");
  const [endSearch, setEndSearch] = useState("");
  const [startSuggestions, setStartSuggestions] = useState([]);
  const [endSuggestions, setEndSuggestions] = useState([]);
  const [routeInfo, setRouteInfo] = useState(null);

  // ← NEW: Driver's real current location (for dlatitude/dlongitude)
  const [driverCurrentLocation, setDriverCurrentLocation] = useState(null);

  // ← NEW: Booking success overlay state
  const [showBookingOverlay, setShowBookingOverlay] = useState(false);
  const [submittedBooking, setSubmittedBooking] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ← NEW: Vehicle validation state
  const [validationError, setValidationError] = useState("");
  const [isValidating, setIsValidating] = useState(false);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude.toFixed(6);
          const lng = pos.coords.longitude.toFixed(6);
          setDriverCurrentLocation({ lat, lng });  // ← This is the real driver location
          setMapCenter([+lat, +lng]);
          setFormData((prev) => ({
            ...prev,
            slatitude: prev.slatitude || lat,
            slongitude: prev.slongitude || lng,
          }));
        },
        () => console.log("Geolocation denied")
      );
    }
  }, []);

  // Connect to booking WebSocket when component mounts
  useEffect(() => {
    if (authKey) {
      bookingWS.connectAsEmployee(authKey);
    }
    // DO NOT DISCONNECT ON UNMOUNT - We need it for global alerts
    // return () => {
    //   bookingWS.disconnect();
    // };
  }, [authKey]);

  // Real-time countdown based on actual expiry time (not state)
  useEffect(() => {
    const expiryTime = bookingState.expiryTime;
    let handled = false;
    
    const timer = setInterval(() => {
      if (!expiryTime) {
        setCountdown(0);
        return;
      }
      
      const now = Date.now();
      const remaining = Math.max(0, Math.floor((expiryTime - now) / 1000));
      
      setCountdown(remaining);
      
      if (remaining <= 0 && !handled) {
        handled = true;
        console.log("Countdown expired, clearing pending lock and redirecting");
        
        // Reset vehicle bStatus to empty exactly like other flows
        (async () => {
          try {
            if (vehicle?.vehicleId) {
              const { default: api } = await import("../services/api");
              const rawType = (vehicle.vehicle_type || vehicle.vehicleType || "").toString();
              const lt = rawType.trim().toLowerCase();
              const vehicleTypeCode = lt.includes("car") ? "C" :
                                     lt.includes("van") ? "V" :
                                     lt.includes("bus") ? "B" :
                                     lt.includes("suv") ? "S" :
                                     lt.includes("cab") ? "CA" :
                                     lt.includes("forklift") ? "F" :
                                     lt.includes("cherry") ? "CH" :
                                     lt.includes("lorry") ? "L" : (rawType || "C");

              // Normalize oStatus to single-letter code (O/F) to match backend
              const oCode = (() => {
                const v = (vehicle.oStatus || "O").toString().trim().toUpperCase();
                if (v === "ONLINE" || v === "O") return "O";
                if (v === "OFFLINE" || v === "F") return "F";
                return "O";
              })();

              const payload = [{
                vehicleId: vehicle.vehicleId,
                vehicleType: vehicleTypeCode,
                weightCat: vehicle.weightCat || "",
                driverSno: vehicle.driverSno || vehicle.dSNo || "",
                status: "A",
                bStatus: "", // ← release pending lock
                oStatus: oCode,
                latitude: vehicle.latitude || "",
                longitude: vehicle.longitude || "",
              }];
              await api.post("/VehicleRegister/PostVehicleDetails", payload);
              console.log("Released pending bStatus for vehicle", vehicle.vehicleId);

              // Emit WS update so EmployeeDashboard map updates in real-time (vehicle reappears as available)
              locationWS.updateDriverData({
                vehicleId: vehicle.vehicleId,
                vehicle_type: vehicle.vehicle_type || vehicle.vehicleType || "Car",
                vehicleType: vehicle.vehicle_type || vehicle.vehicleType || "Car",
                latitude: vehicle.latitude || "6.9271",
                longitude: vehicle.longitude || "79.8612",
                bStatus: "",  // ← Released
                oStatus: "O",
                status: "A",
              });
              if (locationWS.isReady && locationWS.isReady()) {
                locationWS.sendLocationUpdate();
                console.log("[EmployeeBooking] Emitted WS release: bStatus cleared for", vehicle.vehicleId);
              }
            }
          } catch (err) {
            console.error("Failed to release pending lock on timeout:", err);
          } finally {
            localStorage.removeItem("pending_employee_booking");
            navigate("/employee-dashboard");
          }
        })();
      }
    }, 1000);
    
    return () => clearInterval(timer);
  }, [navigate, vehicle?.vehicleId, bookingState.expiryTime]);

  let searchTimeout;
  const handleSearch = async (query, type) => {
    if (!query.trim()) {
      type === "start" ? setStartSuggestions([]) : setEndSuggestions([]);
      return;
    }
    if (searchTimeout) clearTimeout(searchTimeout);
    searchTimeout = setTimeout(async () => {
      const results = await fetchORSResults(query);
      type === "start"
        ? setStartSuggestions(results)
        : setEndSuggestions(results);
    }, 300);
  };

  const selectSuggestion = (place, type) => {
    const lat = parseFloat(place.geometry.coordinates[1]).toFixed(6);
    const lng = parseFloat(place.geometry.coordinates[0]).toFixed(6);
    const name = place.properties.label;
    if (type === "start") {
      setFormData((prev) => ({ ...prev, slatitude: lat, slongitude: lng }));
      setStartSearch(name);
      setStartSuggestions([]);
      setMapCenter([+lat, +lng]);
    } else {
      setFormData((prev) => ({ ...prev, elatitude: lat, elongitude: lng }));
      setEndSearch(name);
      setEndSuggestions([]);
      setMapCenter([+lat, +lng]);
    }
  };

  const clearLocations = () => {
    setFormData((prev) => ({
      ...prev,
      slatitude: "",
      slongitude: "",
      elatitude: "",
      elongitude: "",
    }));
    setStartSearch("");
    setEndSearch("");
    setStartSuggestions([]);
    setEndSuggestions([]);
    setMapCenter([6.9271, 79.8612]);
    setRouteInfo(null);
  };

  // ← NEW: Validate vehicle availability before booking
  const validateVehicleBeforeBooking = async () => {
    setIsValidating(true);
    setValidationError("");

    try {
      const { default: api } = await import("../services/api");

      // Fetch latest vehicle details from backend
      const vehicleRes = await api.get("/VehicleDetails/GetVehicleDetails");
      
      if (vehicleRes.data?.statusCode === 200) {
        // Find the selected vehicle by vId
        const selectedVehicle = vehicleRes.data.resultSet.find(
          (v) => v.vehicleId === formData.vId || v.vId === formData.vId
        );

        if (!selectedVehicle) {
          setValidationError("❌ Vehicle not found. Please select another vehicle.");
          setIsValidating(false);
          return false;
        }

        // Check oStatus - driver must be online
        const oStatus = (selectedVehicle.oStatus || "").toString().trim().toUpperCase();
        if (oStatus === "F" || oStatus === "OFFLINE") {
          setValidationError("🔴 Driver is offline right now. Please try another vehicle.");
          setIsValidating(false);
          return false;
        }

        if (oStatus !== "O" && oStatus !== "ONLINE") {
          setValidationError("⚠️ Driver is not available. Please try another vehicle.");
          setIsValidating(false);
          return false;
        }

        // Check bStatus - driver must not be on another booking
        const bStatus = (selectedVehicle.bStatus || "").toString().trim().toUpperCase();
        if (bStatus === "B" || bStatus === "BOOKING") {
          setValidationError("🚗 Driver is currently on another trip. Please try another vehicle.");
          setIsValidating(false);
          return false;
        }

        // All validations passed
        setIsValidating(false);
        return true;
      } else {
        setValidationError("Failed to verify driver availability. Please try again.");
        setIsValidating(false);
        return false;
      }
    } catch (err) {
      console.error("Validation error:", err);
      setValidationError("Error checking driver availability. Please try again.");
      setIsValidating(false);
      return false;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return; // Prevent multiple submissions

    const { vId, dSNo, slatitude, slongitude, elatitude, elongitude } = formData;
    if (!vId || !dSNo) return alert("Vehicle / Driver missing!");
    if (!slatitude || !slongitude) return alert("Please select **Start** location.");
    if (!elatitude || !elongitude) return alert("Please select **End** location.");

    // ← MOVED: Clear the countdown bubble immediately when submit is clicked
    // This ensures bubble disappears before validation, so employee can't use it if validation fails
    localStorage.removeItem("pending_employee_booking");

    // ← NEW: Validate vehicle availability before proceeding
    const isVehicleValid = await validateVehicleBeforeBooking();
    if (!isVehicleValid) {
      // Error message is already set in state and will be displayed in UI
      // Auto-redirect after 3 seconds
      setTimeout(() => {
        navigate("/employee-dashboard");
      }, 3000);
      return;
    }

    setIsSubmitting(true);

    try {
      const { default: api } = await import("../services/api");

      const payload = [{
        vId: formData.vId,
        dSNo: formData.dSNo,
        slatitude: formData.slatitude,
        slongitude: formData.slongitude,
        elatitude: formData.elatitude,
        elongitude: formData.elongitude,
        status: "P",                                                            // ← Pending
        bsTime: null,                                                           // ← Driver sets later
        beTime: null,                                                           // ← Driver sets later
        bookingDT: formData.bookingDT,
        totalDestence: routeInfo ? (routeInfo.distance / 1000).toFixed(0) : "0",
        dlatitude: driverCurrentLocation?.lat || formData.slatitude,            // ← DRIVER'S REAL GPS
        dlongitude: driverCurrentLocation?.lng || formData.slongitude,         // ← DRIVER'S REAL GPS
        bookingSno: userDetails?.ServiceNo || "",                               // ← Employee ID who created the booking
      }];

      const res = await api.post("BookingRegister/PostBookingDetails", payload);
      if (res.status === 200) {
        console.log("Booking POST response:", res.data);

        // Extract the actual booking ID from the API response
        // The API might return the booking in different formats
        let actualBookingId = null;
        const responseData = res.data;
        
        // Try to get bId from different possible response structures
        if (responseData?.resultSet?.[0]?.bId) {
          actualBookingId = responseData.resultSet[0].bId;
        } else if (responseData?.result?.bId) {
          actualBookingId = responseData.result.bId;
        } else if (responseData?.bId) {
          actualBookingId = responseData.bId;
        } else if (responseData?.id) {
          actualBookingId = responseData.id;
        } else if (typeof responseData === 'number') {
          actualBookingId = responseData;
        } else if (responseData?.resultSet?.[0]?.BId) {
          actualBookingId = responseData.resultSet[0].BId;
        }
        
        console.log("Extracted booking ID:", actualBookingId);

        if (!actualBookingId) {
          console.warn("Could not extract booking ID from response, fetching latest booking...");
          // Fetch the latest booking to get the actual ID
          try {
            const bookingsRes = await api.get("/BookingDetails/GetBookingDetails");
            const allBookings = bookingsRes.data?.resultSet || [];
            // Find the most recent booking for this driver and employee
            const latestBooking = allBookings
              .filter(b => b.dSNo === payload[0].dSNo && b.bookingSno === payload[0].bookingSno)
              .sort((a, b) => new Date(b.bookingDT) - new Date(a.bookingDT))[0];
            
            if (latestBooking) {
              actualBookingId = latestBooking.bId;
              console.log("Found booking ID from fetch:", actualBookingId);
            }
          } catch (fetchErr) {
            console.error("Failed to fetch booking ID:", fetchErr);
          }
        }

        // ❌ Removed blocking alert - show nice overlay instead

        const savedBooking = responseData?.resultSet?.[0] || responseData?.result || null;

        const bookingForAlert = {
          bId: actualBookingId || savedBooking?.bId || savedBooking?.BId,
          vId: savedBooking?.vId || payload[0].vId,
          dSNo: savedBooking?.dSNo || payload[0].dSNo,
          employeeName: userDetails?.Name || "Employee",
          slatitude: savedBooking?.slatitude || payload[0].slatitude,
          slongitude: savedBooking?.slongitude || payload[0].slongitude,
          elatitude: savedBooking?.elatitude || payload[0].elatitude,
          elongitude: savedBooking?.elongitude || payload[0].elongitude,
          totalDestence: savedBooking?.totalDestence || (routeInfo ? (routeInfo.distance / 1000).toFixed(0) : "0"),
          bookingDT: savedBooking?.bookingDT || payload[0].bookingDT,
          status: savedBooking?.status || "P",
          bookingSno: savedBooking?.bookingSno || payload[0].bookingSno,
          dlatitude: savedBooking?.dlatitude || payload[0].dlatitude,
          dlongitude: savedBooking?.dlongitude || payload[0].dlongitude,
        };

        console.log("Booking for alert (with actual bId):", bookingForAlert);

        // FRONTEND-ONLY DIRECT ALERT → POPUP APPEARS INSTANTLY (NO BACKEND NEEDED)
        if (window.driverSocket?.triggerBookingAlert) {
          console.log("Triggering frontend-only booking alert:", bookingForAlert);
          window.driverSocket.triggerBookingAlert(bookingForAlert);
          console.log("Direct alert sent to driver (same browser context)");
        } else {
          console.warn("driverSocket not ready yet — alert will come via polling or server emit");
        }



        // Send booking via WebSocket for real-time notification to driver
        if (bookingWS.isReady()) {
          bookingWS.sendBooking(bookingForAlert);
          console.log("Booking sent via WebSocket to driver");
        } else {
          console.warn("BookingWS not connected — driver will receive via polling");
        }

        // Show booking overlay with details
        // Fetch driver name from API using driver ID
        let driverNameFromAPI = "Driver";
        try {
          const { default: api } = await import("../services/api");
          const userRes = await api.get("/UserDetails/GetUserDetails");
          if (userRes.data?.statusCode === 200 && userRes.data?.resultSet) {
            const driver = userRes.data.resultSet.find(
              (u) => u.ServiceNo === formData.dSNo || u.ServiceNo === bookingForAlert.dSNo
            );
            if (driver && driver.Name) {
              driverNameFromAPI = driver.Name;
              console.log("✅ Found driver name from API:", driverNameFromAPI);
            }
          }
        } catch (apiErr) {
          console.warn("Failed to fetch driver name from API:", apiErr);
          driverNameFromAPI = vehicle?.vehicleType || vehicle?.vehicle_type || "Vehicle";
        }

        setSubmittedBooking({
          ...bookingForAlert,
          vehicleType: vehicle?.vehicleType || vehicle?.vehicle_type || "Vehicle",
          driverName: driverNameFromAPI,
          distance: routeInfo ? (routeInfo.distance / 1000).toFixed(2) : "0",
        });
        setShowBookingOverlay(true);

        // Auto-redirect after 4 seconds
        setTimeout(() => {
          setShowBookingOverlay(false);
          clearLocations();
          navigate("/employee-dashboard");
        }, 4000);
      }
    } catch (err) {
      console.error(err);
      toast.error("Submission failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasStart = !!formData.slatitude && !!formData.slongitude;
  const hasEnd = !!formData.elatitude && !!formData.elongitude;

  // Memoize coordinates to prevent unnecessary re-renders of RouteLayer
  const startCoords = useMemo(
    () => (hasStart ? [+formData.slatitude, +formData.slongitude] : null),
    [hasStart, formData.slatitude, formData.slongitude]
  );

  const endCoords = useMemo(
    () => (hasEnd ? [+formData.elatitude, +formData.elongitude] : null),
    [hasEnd, formData.elatitude, formData.elongitude]
  );

  const formatDistance = (meters) => (meters / 1000).toFixed(1) + " km";
  const formatDuration = (seconds) => Math.round(seconds / 60) + " min";
  const holdPercent = Math.max(0, Math.min(100, (countdown / HOLD_SECONDS) * 100));

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <EmployeeHeader />
      <div className="fixed top-20 sm:top-16 md:top-20 left-0 right-0 z-[100] bg-gradient-to-r from-blue-900 via-blue-800 to-blue-700 text-white shadow-lg border-b border-blue-700/70">
        <div className="max-w-5xl mx-auto px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0">
            <span className="text-base sm:text-lg flex-shrink-0" aria-hidden>⏳</span>
            <div className="leading-tight min-w-0 flex-1">
              <p className="text-[10px] sm:text-[11px] md:text-xs uppercase tracking-wide text-blue-200 truncate">Hold in progress</p>
              <p className="text-xs sm:text-sm md:text-base font-semibold truncate">Complete booking before timer ends</p>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-[10px] sm:text-[11px] md:text-xs text-blue-200">Time left</p>
            <p className="text-lg sm:text-xl md:text-2xl font-bold">{countdown}s</p>
          </div>
        </div>
        <div className="h-0.5 sm:h-1 bg-blue-950/50">
          <div
            className="h-full bg-amber-300 transition-all duration-300 ease-linear"
            style={{ width: `${holdPercent}%` }}
            aria-hidden
          />
        </div>
      </div>
      <main className="flex-1 px-2 sm:px-4 md:px-6 pt-28 sm:pt-32 md:pt-36 pb-3 sm:pb-4 md:pb-6 max-w-5xl mx-auto w-full">
        <div className="bg-white rounded-lg shadow-md p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-5">
          <h2 className="text-base sm:text-lg md:text-2xl font-bold text-blue-900 text-center sm:text-left">
            Create Booking Request
          </h2>
          <form onSubmit={handleSubmit}>
            {/* Vehicle Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 md:gap-4 bg-gray-50 p-3 sm:p-4 rounded">
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700">
                  Vehicle ID
                </label>
                <input
                  value={formData.vId}
                  readOnly
                  className="mt-1 block w-full px-2 sm:px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-800 text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700">
                  Driver Service No
                </label>
                <input
                  value={formData.dSNo}
                  readOnly
                  className="mt-1 block w-full px-2 sm:px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-800 text-xs sm:text-sm"
                />
              </div>
            </div>

            {/* Date & Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 md:gap-4 bg-blue-50 p-3 sm:p-4 rounded">
              <div>
                <label className="block text-xs sm:text-sm font-medium text-blue-800">
                  Booking Date
                </label>
                <input
                  type="date"
                  value={formData.bookingDate}
                  readOnly
                  className="mt-1 block w-full px-2 sm:px-3 py-2 border border-blue-200 rounded-md bg-white text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs sm:text-sm font-medium text-blue-800">
                  Booking Time
                </label>
                <input
                  type="time"
                  value={formData.bookingTime}
                  readOnly
                  className="mt-1 block w-full px-2 sm:px-3 py-2 border border-blue-200 rounded-md bg-white text-xs sm:text-sm"
                />
              </div>
            </div>

            {/* SEARCH BAR - Mobile Optimized */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-3 md:gap-4 mb-3 sm:mb-4">
              <div>
                <label className="block text-xs sm:text-sm font-medium text-green-700 mb-1">
                  Start Location
                </label>
                <input
                  type="text"
                  placeholder="Search location..."
                  value={startSearch}
                  onChange={(e) => {
                    setStartSearch(e.target.value);
                    handleSearch(e.target.value, "start");
                  }}
                  className="w-full px-2 sm:px-3 py-2 text-xs sm:text-sm border border-green-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                {startSuggestions.length > 0 && (
                  <ul className="mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-40 sm:max-h-48 overflow-y-auto z-50">
                    {startSuggestions.map((s, i) => (
                      <li
                        key={i}
                        onClick={() => selectSuggestion(s, "start")}
                        className="px-2 sm:px-3 py-2 hover:bg-green-50 cursor-pointer text-xs sm:text-sm"
                      >
                        {s.properties.label}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <label className="block text-xs sm:text-sm font-medium text-blue-700 mb-1">
                  End Location
                </label>
                <input
                  type="text"
                  placeholder="Search location..."
                  value={endSearch}
                  onChange={(e) => {
                    setEndSearch(e.target.value);
                    handleSearch(e.target.value, "end");
                  }}
                  className="w-full px-2 sm:px-3 py-2 text-xs sm:text-sm border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {endSuggestions.length > 0 && (
                  <ul className="mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-40 sm:max-h-48 overflow-y-auto z-50">
                    {endSuggestions.map((s, i) => (
                      <li
                        key={i}
                        onClick={() => selectSuggestion(s, "end")}
                        className="px-2 sm:px-3 py-2 hover:bg-blue-50 cursor-pointer text-xs sm:text-sm"
                      >
                        {s.properties.label}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-green-50 p-3 sm:p-4 rounded border border-green-200 text-xs sm:text-sm">
              <h3 className="font-semibold text-green-800 mb-2 text-center sm:text-left">
                Select Locations
              </h3>
              <div className="space-y-2 text-gray-700">
                <div className="flex items-center gap-3 flex-wrap">
                  <div
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ${
                      hasStart ? "bg-green-600" : "bg-gray-400"
                    }`}
                  >
                    1
                  </div>
                  <span className={hasStart ? "font-medium text-green-700" : ""}>
                    Tap map or search for <strong>Start</strong>
                  </span>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <div
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ${
                      hasEnd ? "bg-blue-600" : "bg-gray-400"
                    }`}
                  >
                    2
                  </div>
                  <span className={hasEnd ? "font-medium text-blue-700" : ""}>
                    Tap again or search for <strong>End</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Clear Button */}
            {(hasStart || hasEnd) && (
              <div className="flex justify-center sm:justify-end">
                <button
                  type="button"
                  onClick={clearLocations}
                  className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-red-700 bg-red-100 rounded hover:bg-red-200"
                >
                  Clear All Locations
                </button>
              </div>
            )}

            {/* Map */}
            <div className="h-[50vh] sm:h-[60vh] md:h-[65vh] lg:h-[70vh] w-full rounded-lg overflow-hidden border border-gray-300 shadow relative z-0" style={{ position: "relative", zIndex: 1 }}>
              <style>{`
                .leaflet-container { z-index: 1 !important; }
                .leaflet-popup { z-index: 2 !important; }
                .leaflet-control { z-index: 2 !important; }
                .leaflet-pane { z-index: 1 !important; }
                .leaflet-overlay-pane { z-index: 1 !important; }
                .leaflet-marker-pane { z-index: 1 !important; }
                .leaflet-tile-pane { z-index: 1 !important; }
              `}</style>
              <MapContainer
                center={mapCenter}
                zoom={hasStart ? 15 : 13}
                className="h-full w-full"
                style={{ height: "100%", width: "100%", zIndex: 1 }}
              >
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <RecenterButton position={mapCenter} zoom={hasStart ? 15 : 13} />
                <LocationPicker setFormData={setFormData} setMapCenter={setMapCenter} />
                {hasStart && (
                  <Marker position={[formData.slatitude, formData.slongitude]} icon={startIcon}>
                    <Popup><strong>Start</strong> – Pickup Point</Popup>
                  </Marker>
                )}
                {hasEnd && (
                  <Marker position={[formData.elatitude, formData.elongitude]} icon={endIcon}>
                    <Popup><strong>End</strong> – Destination</Popup>
                  </Marker>
                )}
                {hasStart && hasEnd && (
                  <RouteLayer
                    start={startCoords}
                    end={endCoords}
                    onRouteUpdate={setRouteInfo}
                  />
                )}
              </MapContainer>
            </div>

            {/* Distance & Duration */}
            {routeInfo && (
              <div className="bg-blue-50 p-3 rounded-lg border border-blue-200 text-center sm:text-left">
                <p className="text-sm font-semibold text-blue-900">
                  <span className="text-blue-700">{formatDistance(routeInfo.distance)}</span> •{" "}
                  <span className="text-blue-700">{formatDuration(routeInfo.duration)}</span>
                </p>
              </div>
            )}

            {/* Submit Button */}
            <div className="flex justify-center sm:justify-end mt-6">
              <button
                type="submit"
                disabled={!hasStart || !hasEnd || !routeInfo || isSubmitting || isValidating}
                className={`w-full sm:w-auto px-6 py-3 rounded-lg font-bold text-white transition shadow-lg ${
                  hasStart && hasEnd && routeInfo && !isSubmitting && !isValidating
                    ? "bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                    : "bg-gray-400 cursor-not-allowed"
                }`}
              >
                {isValidating
                  ? "Checking Driver Availability..."
                  : isSubmitting
                    ? "Sending Request..."
                    : hasStart && hasEnd
                      ? routeInfo
                        ? "Send Booking Request"
                        : "Calculating Route..."
                      : "Complete Both Locations"}
              </button>
            </div>

            {/* ← NEW: Validation Error Alert */}
            {validationError && (
              <div className="mt-4 bg-red-50 border border-red-300 rounded-lg p-4 animate-fadeIn">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 pt-0.5">
                    <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-red-800">{validationError}</p>
                    <p className="text-xs text-red-600 mt-1">Redirecting to dashboard in 3 seconds...</p>
                  </div>
                </div>
              </div>
            )}
          </form>
        </div>
      </main>

      {/* Booking Success Overlay */}
      {showBookingOverlay && submittedBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center px-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 sm:p-8 relative animate-slideUp">
            {/* Close button */}
            <button
              onClick={() => {
                setShowBookingOverlay(false);
                clearLocations();
                navigate("/employee-dashboard");
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Success Icon */}
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>

            {/* Title */}
            <h2 className="text-2xl font-bold text-center text-gray-800 mb-2">
              Booking Request Sent!
            </h2>
            <p className="text-center text-gray-600 mb-6">
              Waiting for driver acceptance...
            </p>

            {/* Booking Details */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 space-y-3 mb-6">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Booking ID:</span>
                <span className="font-bold text-blue-700">#{submittedBooking.bId || "Pending"}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Vehicle:</span>
                <span className="font-semibold text-gray-800">{submittedBooking.vehicleType}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Driver:</span>
                <span className="font-semibold text-gray-800">{submittedBooking.driverName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Distance:</span>
                <span className="font-semibold text-gray-800">{submittedBooking.distance} km</span>
              </div>
            </div>

            {/* Loading Animation */}
            <div className="flex justify-center items-center space-x-2 mb-4">
              <div className="w-3 h-3 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: "0s" }}></div>
              <div className="w-3 h-3 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
              <div className="w-3 h-3 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }}></div>
            </div>

            {/* Auto-redirect message */}
            <p className="text-center text-sm text-gray-500">
              Redirecting to dashboard in a moment...
            </p>
          </div>
        </div>
      )}

      <EmployeeFooter />
    </div>
  );
}

{/* Add animation styles */}
<style jsx>{`
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes slideUp {
    from { transform: translateY(20px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }
  .animate-fadeIn {
    animation: fadeIn 0.3s ease-out;
  }
  .animate-slideUp {
    animation: slideUp 0.4s ease-out;
  }
`}</style>