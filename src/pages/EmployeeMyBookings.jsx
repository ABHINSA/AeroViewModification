// src/pages/EmployeeMyBookings.jsx
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import api from "../services/api";
import { toast } from "react-toastify";
import EmployeeHeader from "../components/EmployeeHeader";
import EmployeeFooter from "../components/EmployeeFooter";
import bookingWS from "../services/bookingWebSocket";
import locationWS from "../services/locationWebSocket";  // 🔴 NEW: For vehicle location updates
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

// Fetch route from OpenRouteService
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

// Route Layer Component for Modal
function ModalRouteLayer({ start, end, onRouteUpdate }) {
  const [route, setRoute] = useState([]);
  const map = useMap();

  useEffect(() => {
    if (!start || !end) {
      setRoute([]);
      onRouteUpdate(null);
      return;
    }

    (async () => {
      const result = await fetchRoute(start, end);
      if (result) {
        setRoute(result.geometry);
        onRouteUpdate({
          geometry: result.geometry,
          distance: result.distance,
          duration: result.duration,
        });
      }
    })();
  }, [start, end, map, onRouteUpdate]);

  return route.length > 0 ? (
    <Polyline positions={route} color="#3b82f6" weight={3} opacity={0.7} />
  ) : null;
}

// Location Picker for Modal
function ModalLocationPicker({ updateModal, setUpdateModal, isInProgress }) {
  const [clickCount, setClickCount] = React.useState(0);
  
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      const latF = lat.toFixed(6);
      const lngF = lng.toFixed(6);

      // If InProgress, only allow end location
      if (isInProgress) {
        setUpdateModal(prev => ({
          ...prev,
          newEndLat: latF,
          newEndLng: lngF,
        }));
      } else {
        // Allow alternating between start and end with each click
        // Odd clicks = start, Even clicks = end
        if (clickCount % 2 === 0) {
          // Set start location
          setUpdateModal(prev => ({
            ...prev,
            newStartLat: latF,
            newStartLng: lngF,
            mapCenter: [parseFloat(latF), parseFloat(lngF)],
          }));
        } else {
          // Set end location
          setUpdateModal(prev => ({
            ...prev,
            newEndLat: latF,
            newEndLng: lngF,
          }));
        }
        setClickCount(clickCount + 1);
      }
    },
  });
  return null;
}

// 🔴 NEW: Show employee-style toast with button & sound (same as driver side)
const showEmployeeStyleToast = (type, bId) => {
  // Create audio context for sound
  const playSound = (soundType) => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;

      const ctx = new AudioContext();
      const now = ctx.currentTime;

      if (soundType === "accepted") {
        // Success Sound (Positive Chime)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = "sine";
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.1); // C6

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

        osc.start(now);
        osc.stop(now + 0.5);

        // Harmony
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.connect(gain2);
        gain2.connect(ctx.destination);

        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(659.25, now); // E5
        osc2.frequency.exponentialRampToValueAtTime(1318.5, now + 0.1); // E6

        gain2.gain.setValueAtTime(0.3, now);
        gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

        osc2.start(now);
        osc2.stop(now + 0.5);

      } else {
        // Decline Sound (Negative/Error)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(440, now); // A4
        osc.frequency.linearRampToValueAtTime(220, now + 0.3); // A3

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);

        osc.start(now);
        osc.stop(now + 0.4);
      }
    } catch (e) {
      console.error("Audio play failed", e);
    }
  };

  // Show toast with button (same as EmployeeBookingAlert)
  const message = type === "accepted" 
    ? `Driver accepted hire #${bId}. You can see details on my bookings.`
    : `Driver declined hire #${bId}. Try another one.`;

  toast(
    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
      <div className="flex-1">
        <strong>{type === "accepted" ? "Booking Accepted!" : "Booking Declined"}</strong>
        <div style={{ fontSize: 12 }}>{message}</div>
      </div>
      <div className="flex gap-2">
        {type === "accepted" ? (
          <button 
            onClick={() => {
              toast.dismiss();
              // Already on my bookings page, maybe refresh or scroll to booking
              window.location.reload(); // Refresh to show updated status
            }}
            className="bg-green-600 text-white px-3 py-1 rounded"
          >
            Refresh
          </button>
        ) : (
          <button 
            onClick={() => {
              toast.dismiss();
              // Navigate back to dashboard to book another
              window.location.href = "/employee-dashboard";
            }}
            className="bg-red-600 text-white px-3 py-1 rounded"
          >
            Book Another
          </button>
        )}
      </div>
    </div>,
    { 
      autoClose: false, 
      closeButton: true, 
      position: "top-center",
      style: { minWidth: '400px' }
    }
  );

}

const EmployeeMyBookings = () => {
  const { authKey, userDetails } = useSelector((state) => state.auth);
  const [searchParams, setSearchParams] = useSearchParams();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drivers, setDrivers] = useState({});  // Cache for driver info
  const [activeFilter, setActiveFilter] = useState(searchParams.get('filter') || 'all');
  const [cancellingBookings, setCancellingBookings] = useState(new Set()); // Track which bookings are being cancelled

  // Pagination Steps
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(6);

  useEffect(() => {
    const fetchBookings = async () => {
      if (!authKey || !userDetails?.ServiceNo) return;
      try {
        const res = await api.get("/BookingDetails/GetBookingDetails");
        const data = res.data?.resultSet || [];
        // Filter bookings to show only those made by this employee
        const myBookings = data.filter(
          (b) => b.bookingSno === userDetails.ServiceNo
        );
        setBookings(myBookings.sort((a, b) => new Date(b.bookingDT) - new Date(a.bookingDT)));
        // Reset to first page whenever data loads
        setCurrentPage(1);
      } catch {
        toast.error("Failed to load bookings");
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, [authKey, userDetails]);

  // Update active filter when URL changes
  useEffect(() => {
    const filterParam = searchParams.get('filter');
    setActiveFilter(filterParam || 'all');
    setCurrentPage(1); // Reset page on filter change
  }, [searchParams]);

  // Filter bookings based on active filter
  const filteredBookings = bookings.filter((booking) => {
    if (activeFilter === 'all') return true;
    
    const status = (booking.status || '').toString().trim().toUpperCase();
    
    if (activeFilter === 'pending') {
      return status === 'P' || status === 'PENDING';
    }
    if (activeFilter === 'active') {
      return status === 'A' || status === 'ACTIVE';
    }
    if (activeFilter === 'completed') {
      return status === 'CO' || status === 'COMPLETED';
    }
    if (activeFilter === 'cancelled') {
      return status === 'C' || status === 'CANCELLED' || status === 'CANCELED' || status === 'CANCEL';
    }
    
    return true;
  });

  // Calculate Pagination Slices
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentBookings = filteredBookings.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredBookings.length / itemsPerPage);

  // ✅ WebSocket Connection for Real-Time Booking Status Updates
  useEffect(() => {
    if (!authKey || !userDetails?.ServiceNo) return;

    // Connect to WebSocket for status updates (reuse existing connection)
    if (!bookingWS.isConnected) {
      bookingWS.connectAsEmployee(authKey);
    }

    // 🔴 NEW: Listen for BOOKING STATUS updates (not just new bookings)
    const handleStatusUpdate = (message) => {
      console.log("[EmployeeMyBookings] 📊 Status update message received:", message);
      // Only show toast if this employee is the bookingSno
      if (
        message.bookingSno && userDetails?.ServiceNo &&
        message.bookingSno.toString() !== userDetails.ServiceNo.toString()
      ) {
        return; // Not for this employee
      }
      // Update the booking status in real-time if it's one of the employee's bookings
      if (message.bId && message.status) {
        setBookings(prevBookings => {
          const updated = prevBookings.map(booking => {
            if (booking.bId?.toString() === message.bId?.toString()) {
              // Handle status values: pending, active, enroute, inprogress, completed, cancel(led)
              const normalizedStatus = normalizeStatus(message.status);
              console.log(
                `[EmployeeMyBookings] ✅ Booking #${booking.bId} status updated: ${booking.status} → ${normalizedStatus}`,
                message
              );
              // Show toast notification for status change
              showStatusChangeNotification(booking.status, normalizedStatus);
              return {
                ...booking,
                status: normalizedStatus,
                dlatitude: message.dlatitude !== undefined ? message.dlatitude : booking.dlatitude,
                dlongitude: message.dlongitude !== undefined ? message.dlongitude : booking.dlongitude,
                // Update other fields if provided
                ...message,
              };
            }
            return booking;
          });
          return updated;
        });
      }
    };

    // 🔴 NEW: Use onStatusUpdate instead of onNewBooking
    const unsubscribe = bookingWS.onStatusUpdate(handleStatusUpdate);

    // Cleanup on unmount - don't disconnect, keep alive for other employee pages
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [authKey, userDetails]);

  // ✅ Helper: Normalize status values
  const normalizeStatus = (status) => {
    if (!status) return "pending";
    const s = status.toString().trim().toLowerCase();
    
    if (s === "p" || s === "pending") return "pending";
    if (s === "a" || s === "active") return "active";
    if (s === "en" || s === "enroute") return "enroute";
    if (s === "ip" || s === "inprogress" || s === "in progress") return "inprogress";
    if (s === "co" || s === "completed") return "completed";
    if (s === "c" || s === "canceled" || s === "cancelled" || s === "cancel") return "cancelled";
    
    return s;
  };

  // ✅ Show toast notification when status changes
  const showStatusChangeNotification = (oldStatus, newStatus) => {
    const messages = {
      pending: "🟡 Booking is waiting for driver acceptance",
      active: "✅ Driver has accepted your booking",
      enroute: "🚗 Driver is on the way to pickup",
      inprogress: "⏱️ Trip is in progress",
      completed: "🎉 Trip completed successfully",
      cancelled: "❌ Booking has been cancelled",
    };

    const message = messages[newStatus] || `Status updated to ${newStatus}`;
    
    // Only show if status actually changed
    if (normalizeStatus(oldStatus) !== newStatus) {
      toast.info(message, { autoClose: 5000 });
    }
  };

  // Fetch driver details to get mobile numbers
  useEffect(() => {
    const fetchDriverInfo = async () => {
      try {
        const res = await api.get("/UserDetails/GetUserDetails");
        const userList = res.data?.resultSet || [];
        const driverMap = {};
        userList.forEach((user) => {
          driverMap[user.ServiceNo] = {
            name: user.Name,
            mobile: user.MobileNo,
          };
        });
        setDrivers(driverMap);
      } catch (err) {
        console.error("Failed to fetch driver info:", err);
      }
    };
    fetchDriverInfo();
  }, [authKey]);

  const handleCancel = async (bId) => {
    if (cancellingBookings.has(bId)) return; // Prevent multiple cancellations
    if (!window.confirm("Cancel this booking?")) return;

    setCancellingBookings(prev => new Set(prev).add(bId));

    try {
      // Step 1: Find the booking to get full details
      const bookingToCancel = bookings.find(b => b.bId === bId);
      if (!bookingToCancel) {
        toast.error("Booking not found");
        return;
      }

      // Step 2: Update database via API with status "C" (Cancelled)
      const payload = [{
        ...bookingToCancel,
        status: "C",  // Cancelled
      }];
      await api.post("/BookingRegister/PostBookingDetails", payload);
      console.log("[EmployeeMyBookings] ✅ Booking cancelled in database:", bId);

      // Step 3: Send WebSocket cancellation message for ALL stages (PENDING, ACTIVE, EN ROUTE)
      // 🔴 NEW: Use same sendCancellation() method for all three stages
      setTimeout(() => {
        if (bookingWS.isReady()) {
          const cancelMsg = {
            bId: parseInt(bId),
            dSNo: bookingToCancel.dSNo,
            vId: bookingToCancel.vId,
            type: "booking_cancelled",
            action: "booking_cancelled",
            bookingSno: userDetails.ServiceNo,
          };
          bookingWS.sendCancellation(cancelMsg);
          
          // Log which stage is being cancelled
          const stageLabel = 
            bookingToCancel.status === "P" || bookingToCancel.status === "Pending" ? "PENDING" :
            bookingToCancel.status === "A" || bookingToCancel.status === "Active" ? "ACTIVE" :
            bookingToCancel.status === "EN" || bookingToCancel.status === "Enroute" ? "EN ROUTE" :
            "UNKNOWN";
          
          console.log(`[EmployeeMyBookings] 📤 Sent WS cancellation (${stageLabel} stage):`, cancelMsg);
        } else {
          console.warn("[EmployeeMyBookings] ⚠️ WebSocket not ready for cancellation:", bookingWS.ws?.readyState);
        }
      }, 100);

      // Step 4: Clear vehicle's bStatus (make it available again) - same pattern as DriverDashboard
      if (bookingToCancel.vId) {
        try {
          // Fetch vehicle details to get all required fields
          const vehicleRes = await api.get("/VehicleDetails/GetVehicleDetails");
          if (vehicleRes.data?.statusCode === 200) {
            const vehicle = vehicleRes.data.resultSet?.find(v => v.vehicleId?.toString() === bookingToCancel.vId?.toString());
            
            if (vehicle) {
              // Map vehicle type to code
              const typeCodeMap = {
                Car: "C", Van: "V", Lorry: "L", SUV: "S", Cab: "CA",
                Bus: "B", "Cherry Picker": "CH", Forklift: "F",
              };
              const vehicleTypeCode = typeCodeMap[vehicle.vehicleType] || vehicle.vehicleType;
              const statusCode = vehicle.status === "Inactive" ? "I" : vehicle.status === "Active" ? "A" : "A";
              
              // Normalize oStatus - convert "Online" to "O", else "F"
              const oStatusCode = vehicle.oStatus === "Online" ? "O" : "F";

              // Build payload to clear bStatus (set to empty string like DriverTrip does)
              const vehiclePayload = [{
                vehicleId: vehicle.vehicleId,
                vehicleType: vehicleTypeCode,
                weightCat: vehicle.weightCat || "",
                driverSno: vehicle.driverSno || "",
                status: statusCode,
                bStatus: "",  // ← Clear bStatus to empty string - make vehicle available
                oStatus: oStatusCode,  // ← Send as "O" or "F", not full word
                latitude: vehicle.latitude || "",
                longitude: vehicle.longitude || "",
              }];

              console.log("[EmployeeMyBookings] 🚗 Vehicle payload being sent:", JSON.stringify(vehiclePayload));
              await api.post("/VehicleRegister/PostVehicleDetails", vehiclePayload);
              console.log("[EmployeeMyBookings] 🚗 Cleared vehicle bStatus for vId:", bookingToCancel.vId);

              // 🔴 NEW: Send location WebSocket update immediately to show vehicle on map
              // This makes the vehicle instantly appear on all tracking dashboards
              setTimeout(() => {
                locationWS.updateDriverData({
                  vehicleId: bookingToCancel.vId,
                  vehicle_type: vehicle.vehicleType,
                  vehicleType: vehicle.vehicleType,
                  latitude: vehicle.latitude || "",
                  longitude: vehicle.longitude || "",
                  bStatus: "",  // ← Empty string = available
                  oStatus: oStatusCode,
                  status: statusCode,
                });
                if (locationWS.isReady && locationWS.isReady()) {
                  locationWS.sendLocationUpdate();
                  console.log("[EmployeeMyBookings] 📡 Sent location WS update to show vehicle on map:", bookingToCancel.vId);
                }
              }, 200);
            }
          }
        } catch (vehicleErr) {
          console.error("Failed to clear vehicle bStatus:", vehicleErr);
          // Continue even if vehicle update fails
        }
      }

      // Step 5: Update local state
      setBookings(prev => prev.map(b => b.bId === bId ? { ...b, status: "C" } : b));
      toast.success("Booking cancelled successfully");
    } catch (err) {
      console.error("Cancel failed:", err);
      toast.error("Cancel failed");
    } finally {
      setCancellingBookings(prev => {
        const newSet = new Set(prev);
        newSet.delete(bId);
        return newSet;
      });
    }
  };

  const handleTrack = async (b) => {
    try {
      // Fetch fresh booking status from API before redirecting
      const res = await api.get("/BookingDetails/GetBookingDetails");
      const bookings = res.data?.resultSet || res.data || [];
      const booking = bookings.find(bk => bk.bId?.toString() === b.bId?.toString());
      
      if (!booking) {
        toast.error("Booking not found");
        return;
      }
      
      // Normalize and check status
      const status = (booking.status || "").toString().trim().toUpperCase();
      
      // If trackable status → proceed to tracking page
      if (["A", "ACTIVE", "EN", "ENROUTE", "IP", "INPROGRESS", "IN PROGRESS"].includes(status)) {
        window.open(`/track?bId=${b.bId}`, "_blank");
        return;
      }
      
      // If not trackable → show alert and reload page
      if (["CO", "COMPLETED"].includes(status)) {
        toast.info("This booking has already been completed");
      } else if (["C", "CANCEL", "CANCELLED", "CANCELED"].includes(status)) {
        toast.warn("This booking has been cancelled");
      } else if (["P", "PENDING"].includes(status)) {
        toast.info("Booking is still pending driver acceptance");
      }
      
      // Reload page to refresh data
      window.location.reload();
      
    } catch (error) {
      console.error("Error checking booking status:", error);
      toast.error("Failed to verify booking status");
    }
  };

  const handleCall = (booking) => {
    // Try to get driver mobile from booking first, then from drivers map
    const driverMobile = booking.driverMobile || drivers[booking.dSNo]?.mobile;
    
    if (!driverMobile || driverMobile === "N/A") {
      toast.warn("Driver phone number not available");
      return;
    }
    
    // Use tel: protocol to open phone dialer
    // On mobile: Opens native phone app with number pre-filled
    // On desktop: May prompt to use calling app
    window.location.href = `tel:${driverMobile}`;
  };

  const getStatusInfo = (status) => {
    const s = normalizeStatus(status);
    
    if (s === "pending") return { label: "Pending", color: "bg-yellow-400 text-yellow-900" };
    if (s === "active") return { label: "Active", color: "bg-green-400 text-green-900" };
    if (s === "enroute") return { label: "En Route", color: "bg-blue-500 text-white" };
    if (s === "inprogress") return { label: "In Progress", color: "bg-purple-500 text-white" };
    if (s === "completed") return { label: "Completed", color: "bg-emerald-500 text-white" };
    if (s === "cancelled") return { label: "Cancelled", color: "bg-red-400 text-red-900" };
    
    return { label: status || "Unknown", color: "bg-gray-400 text-white" };
  };

  const isPending = (status) => {
    return normalizeStatus(status) === "pending";
  };
  
  const isActive = (status) => {
    return normalizeStatus(status) === "active";
  };

  const isEnRoute = (status) => {
    return normalizeStatus(status) === "enroute";
  };

  const isInProgress = (status) => {
    return normalizeStatus(status) === "inprogress";
  };

  const isCompleted = (status) => {
    return normalizeStatus(status) === "completed";
  };

  const isCancelled = (status) => {
    return normalizeStatus(status) === "cancelled";
  };

  // Update Modal State - Enhanced with search and map
  const [updateModal, setUpdateModal] = useState({
    isOpen: false,
    booking: null,
    newStartLat: "",
    newStartLng: "",
    newEndLat: "",
    newEndLng: "",
    distance: null,
    mapCenter: [6.9271, 79.8612],
    startSearch: "",
    endSearch: "",
    startSuggestions: [],
    endSuggestions: [],
    routeInfo: null,
  });

  // Calculate distance between two points
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) ** 2 + Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) * Math.sin(dLon/2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  // Open update modal
  const openUpdateModal = (booking) => {
    setUpdateModal({
      isOpen: true,
      booking,
      newStartLat: booking.slatitude,
      newStartLng: booking.slongitude,
      newEndLat: booking.elatitude,
      newEndLng: booking.elongitude,
      distance: parseFloat(booking.totalDestence) || null,
      mapCenter: [parseFloat(booking.slatitude), parseFloat(booking.slongitude)],
      startSearch: "",
      endSearch: "",
      startSuggestions: [],
      endSuggestions: [],
      routeInfo: null,
    });
  };

  // Close update modal
  const closeUpdateModal = () => {
    setUpdateModal({
      isOpen: false,
      booking: null,
      newStartLat: "",
      newStartLng: "",
      newEndLat: "",
      newEndLng: "",
      distance: null,
      mapCenter: [6.9271, 79.8612],
      startSearch: "",
      endSearch: "",
      startSuggestions: [],
      endSuggestions: [],
      routeInfo: null,
    });
  };

  // Handle start location search
  const handleStartSearch = async (query) => {
    setUpdateModal(prev => ({ ...prev, startSearch: query }));
    if (query.trim().length > 2) {
      const results = await fetchORSResults(query);
      setUpdateModal(prev => ({ ...prev, startSuggestions: results }));
    } else {
      setUpdateModal(prev => ({ ...prev, startSuggestions: [] }));
    }
  };

  // Handle end location search
  const handleEndSearch = async (query) => {
    setUpdateModal(prev => ({ ...prev, endSearch: query }));
    if (query.trim().length > 2) {
      const results = await fetchORSResults(query);
      setUpdateModal(prev => ({ ...prev, endSuggestions: results }));
    } else {
      setUpdateModal(prev => ({ ...prev, endSuggestions: [] }));
    }
  };

  // Select start suggestion
  const selectStartLocation = (feature) => {
    const [lng, lat] = feature.geometry.coordinates;
    const latF = lat.toFixed(6);
    const lngF = lng.toFixed(6);
    setUpdateModal(prev => ({
      ...prev,
      newStartLat: latF,
      newStartLng: lngF,
      startSearch: feature.properties.label || "",
      startSuggestions: [],
      mapCenter: [lat, lng],
    }));
  };

  // Select end suggestion
  const selectEndLocation = (feature) => {
    const [lng, lat] = feature.geometry.coordinates;
    const latF = lat.toFixed(6);
    const lngF = lng.toFixed(6);
    setUpdateModal(prev => ({
      ...prev,
      newEndLat: latF,
      newEndLng: lngF,
      endSearch: feature.properties.label || "",
      endSuggestions: [],
    }));
  };

  // Clear map locations
  const clearMapLocations = () => {
    setUpdateModal(prev => ({
      ...prev,
      newStartLat: "",
      newStartLng: "",
      newEndLat: "",
      newEndLng: "",
      startSearch: "",
      endSearch: "",
      startSuggestions: [],
      endSuggestions: [],
      routeInfo: null,
      mapCenter: updateModal.booking ? [parseFloat(updateModal.booking.slatitude), parseFloat(updateModal.booking.slongitude)] : [6.9271, 79.8612],
    }));
  };

  // Handle location updates in modal
  const handleModalLocationUpdate = async () => {
    if (!updateModal.booking) return;

    const { booking, newStartLat, newStartLng, newEndLat, newEndLng } = updateModal;
    const bookingStatus = booking.status?.toString().trim().toUpperCase();

    // Validate permissions
    const canChangeStart = isPending(booking.status) || isActive(booking.status) || isEnRoute(booking.status);
    const canChangeEnd = isPending(booking.status) || isActive(booking.status) || isEnRoute(booking.status) || isInProgress(booking.status);

    if (!canChangeEnd || (!canChangeStart && canChangeEnd)) {
      toast.error("Cannot update locations for this booking status");
      return;
    }

    // Validate at least one location changed
    const startChanged = newStartLat !== booking.slatitude || newStartLng !== booking.slongitude;
    const endChanged = newEndLat !== booking.elatitude || newEndLng !== booking.elongitude;

    if (!startChanged && !endChanged) {
      toast.info("No changes made");
      return;
    }

    // Check permission for start location change
    if (startChanged && !canChangeStart) {
      toast.error("Cannot change pickup location when trip is in progress");
      return;
    }

    if (!newStartLat || !newStartLng || !newEndLat || !newEndLng) {
      toast.error("Please select both locations");
      return;
    }

    try {
      // CRITICAL: Fetch latest booking from DB to get all fields correctly (EXACTLY LIKE DriverTrip)
      const res = await api.get("/BookingDetails/GetBookingDetails");
      let latestBooking = booking;
      if (res.data?.statusCode === 200) {
        const b = res.data.resultSet.find(b => b.bId?.toString() === booking.bId?.toString());
        if (b) latestBooking = b;
      }

      // Get ACTUAL ROUTE DISTANCE from OpenRouteService, not straight-line distance
      const apiKey = process.env.REACT_APP_ORS_KEY;
      let newDistance = calculateDistance(newStartLat, newStartLng, newEndLat, newEndLng); // Fallback to Haversine
      
      if (apiKey) {
        try {
          const routeUrl = `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${apiKey}&start=${newStartLng},${newStartLat}&end=${newEndLng},${newEndLat}`;
          const routeRes = await fetch(routeUrl);
          const routeData = await routeRes.json();
          const routeDistance = routeData.features?.[0]?.properties?.segments?.[0]?.distance;
          if (routeDistance) {
            newDistance = routeDistance / 1000; // Convert meters to km
          }
        } catch (err) {
          console.error("ORS route distance error, using Haversine fallback:", err);
        }
      }

      // Build update payload - Send MINIMAL fields like DriverTrip (only what changed)
      // IMPORTANT: Convert status to short code (A, EN, IP, CO) not full words
      const getStatusCode = (status) => {
        const s = status?.toString().trim().toUpperCase() || "";
        if (s === "ACTIVE" || s === "A") return "A";
        if (s === "ENROUTE" || s === "EN") return "EN";
        if (s === "INPROGRESS" || s === "IP") return "IP";
        if (s === "COMPLETED" || s === "CO") return "CO";
        if (s === "PENDING" || s === "P") return "P";
        return s; // Return as-is if not recognized
      };

      const updatePayload = [{
        bId: latestBooking.bId,  // ← Must have booking ID to identify which booking to update
        slatitude: canChangeStart ? newStartLat : latestBooking.slatitude,
        slongitude: canChangeStart ? newStartLng : latestBooking.slongitude,
        elatitude: newEndLat,
        elongitude: newEndLng,
        totalDestence: newDistance.toFixed(2),
        status: getStatusCode(latestBooking.status),  // ← Convert to SHORT CODE (A, EN, IP, CO)
        bookingSno: latestBooking.bookingSno,  // ← Keep employee ID
        vId: latestBooking.vId,  // ← Keep vehicle ID
        dSNo: latestBooking.dSNo,  // ← Keep driver ID
        bookingDT: latestBooking.bookingDT,  // ← Keep original booking date
        bsTime: latestBooking.bsTime,  // ← Keep driver start time
        beTime: latestBooking.beTime,  // ← Keep driver end time
        dlatitude: latestBooking.dlatitude,  // ← Keep driver latitude
        dlongitude: latestBooking.dlongitude,  // ← Keep driver longitude
      }];

      console.log("🚀 UPDATE PAYLOAD BEING SENT:", JSON.stringify(updatePayload, null, 2));

      const updateRes = await api.post("/BookingRegister/PostBookingDetails", updatePayload);
      
      console.log("📨 API RESPONSE:", updateRes.data);
      
      if (updateRes.data?.statusCode === 200) {
        // Show success alerts
        let alertMessage = "";
        if (startChanged && canChangeStart) alertMessage += "✅ Pickup location changed. ";
        if (endChanged) alertMessage += "✅ End location changed. ";
        alertMessage += "Driver's trip map routing will also update.";

        toast.success(alertMessage);
        closeUpdateModal();
        
        // Refresh the page to show updated data from database
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } else {
        toast.error("Update failed: " + (updateRes.data?.result || "Unknown error"));
      }
    } catch (err) {
      console.error("Update failed:", err);
      toast.error("Failed to update locations");
    }
  };

  const handleUpdate = (booking) => {
    openUpdateModal(booking);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-2xl font-bold text-indigo-700">Loading bookings...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <EmployeeHeader />

      <main className="flex-1 max-w-7xl mx-auto w-full px-3 sm:px-4 md:px-6 pt-4 sm:pt-6 md:pt-8 pb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-center text-indigo-900 mb-4 sm:mb-6">My Bookings</h1>

        {/* Filter Indicator */}
        {activeFilter !== 'all' && (
          <div className="bg-white rounded-xl shadow-md p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-lg">🔍</span>
              <div>
                <p className="text-sm text-gray-600">Showing:</p>
                <p className="text-lg font-bold text-indigo-900 capitalize">{activeFilter} Bookings ({filteredBookings.length})</p>
              </div>
            </div>
            <button
              onClick={() => {
                setSearchParams({});
                setActiveFilter('all');
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors text-sm"
            >
              ✕ Clear Filter
            </button>
          </div>
        )}

        {filteredBookings.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-xl p-8 sm:p-12 text-center">
            <p className="text-4xl sm:text-6xl mb-3 sm:mb-4">📦</p>
            <p className="text-lg sm:text-xl text-gray-600">
              {activeFilter !== 'all' 
                ? `No ${activeFilter} bookings found` 
                : 'You have no active bookings'}
            </p>
            {activeFilter !== 'all' && (
              <button
                onClick={() => {
                  setSearchParams({});
                  setActiveFilter('all');
                }}
                className="mt-4 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors"
              >
                View All Bookings
              </button>
            )}
          </div>
        ) : (
          <>
          <div className="grid grid-cols-1 gap-3 sm:gap-4 md:gap-6">
            {currentBookings.map((b) => {
              // Check if driver mobile is available from booking or drivers map
              const driverMobileNum = b.driverMobile || drivers[b.dSNo]?.mobile;
              const hasDriver = b.dSNo && driverMobileNum;
              const statusInfo = getStatusInfo(b.status);

              return (
                <div key={b.bId} className="bg-white rounded-xl shadow-lg overflow-hidden">
                  {/* Header */}
                  <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-2 sm:p-3">
                    <div className="flex justify-between items-center gap-2">
                      <h3 className="text-sm sm:text-base font-bold">#{b.bId}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${statusInfo.color}`}>
                        {statusInfo.label}
                      </span>
                    </div>
                    <p className="text-xs opacity-80 mt-0.5">
                      {new Date(b.bookingDT).toLocaleDateString()} • {new Date(b.bookingDT).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </p>
                  </div>

                  {/* Body */}
                  <div className="p-2 sm:p-3 space-y-1.5">
                    <div className="grid grid-cols-1 gap-1.5 text-xs">
                      <div className="flex gap-2 items-center">
                        <div className="w-5 h-5 bg-green-500 rounded-full flex-shrink-0 flex items-center justify-center text-white font-bold text-xs">A</div>
                        <div className="flex-1 truncate">
                          <span className="font-medium text-gray-700">Pickup: </span>
                          <span className="text-gray-600 text-xs">{parseFloat(b.slatitude).toFixed(3)}, {parseFloat(b.slongitude).toFixed(3)}</span>
                        </div>
                      </div>
                      <div className="flex gap-2 items-center">
                        <div className="w-5 h-5 bg-red-500 rounded-full flex-shrink-0 flex items-center justify-center text-white font-bold text-xs">B</div>
                        <div className="flex-1 truncate">
                          <span className="font-medium text-gray-700">Drop: </span>
                          <span className="text-gray-600 text-xs">{parseFloat(b.elatitude).toFixed(3)}, {parseFloat(b.elongitude).toFixed(3)}</span>
                        </div>
                      </div>
                    </div>

                    {b.vId && (
                      <div className="text-center pt-1 border-t">
                        <p className="text-sm font-bold text-indigo-700">{b.vId}</p>
                        <p className="text-xs text-gray-600">{b.driverName || b.dSNo || "Assigned"}</p>
                      </div>
                    )}
                  </div>

                  {/* ACTION BUTTONS — STATUS BASED */}
                  <div className="p-2 sm:p-3 bg-gray-50 border-t space-y-1.5">
                    {/* PENDING: Only CANCEL */}
                    {isPending(b.status) && (
                      <button
                        onClick={() => handleCancel(b.bId)}
                        disabled={cancellingBookings.has(b.bId)}
                        className={`w-full py-2 rounded-lg font-bold text-xs shadow-lg transition ${
                          cancellingBookings.has(b.bId)
                            ? "bg-gray-400 cursor-not-allowed"
                            : "bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white"
                        }`}
                      >
                        {cancellingBookings.has(b.bId) ? "CANCELLING..." : "❌ CANCEL"}
                      </button>
                    )}

                    {/* ACTIVE: TRACK, CALL, UPDATE, CANCEL (4 buttons) */}
                    {/* ACTIVE: TRACK, CALL, CANCEL (3 buttons) */}
                    {isActive(b.status) && (
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          onClick={() => handleTrack(b)}
                          className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-2 rounded-lg font-bold text-xs shadow-lg transition"
                        >
                          📍 TRACK
                        </button>

                        <button
                          onClick={() => handleCall(b)}
                          disabled={!hasDriver}
                          className={`py-2 rounded-lg font-bold text-xs shadow-lg transition ${
                            hasDriver
                              ? "bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
                              : "bg-gray-400 text-gray-200 cursor-not-allowed"
                          }`}
                        >
                          📞 CALL
                        </button>

                        <button
                          onClick={() => handleCancel(b.bId)}
                          disabled={cancellingBookings.has(b.bId)}
                          className={`py-2 rounded-lg font-bold text-xs shadow-lg transition ${
                            cancellingBookings.has(b.bId)
                              ? "bg-gray-400 cursor-not-allowed text-gray-200"
                              : "bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white"
                          }`}
                        >
                          {cancellingBookings.has(b.bId) ? "CANCELLING..." : "❌ CANCEL"}
                        </button>
                      </div>
                    )}

                    {/* EN ROUTE: TRACK, CALL, CANCEL (3 buttons - animated) */}
                    {isEnRoute(b.status) && (
                      <div className="space-y-1.5">
                        <div className="p-1.5 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-1.5">
                          <span className="animate-pulse text-sm">🚗</span>
                          <span className="text-xs font-semibold text-blue-700">Driver on the way!</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            onClick={() => handleTrack(b)}
                            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-2 rounded-lg font-bold text-xs shadow-lg transition"
                          >
                            📍 TRACK
                          </button>

                          <button
                            onClick={() => handleCall(b)}
                            disabled={!hasDriver}
                            className={`py-2 rounded-lg font-bold text-xs shadow-lg transition ${
                              hasDriver
                                ? "bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
                                : "bg-gray-400 text-gray-200 cursor-not-allowed"
                            }`}
                          >
                            📞 CALL
                          </button>

                          <button
                            onClick={() => handleCancel(b.bId)}
                            disabled={cancellingBookings.has(b.bId)}
                            className={`py-2 rounded-lg font-bold text-xs shadow-lg transition ${
                              cancellingBookings.has(b.bId)
                                ? "bg-gray-400 cursor-not-allowed text-gray-200"
                                : "bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white"
                            }`}
                          >
                            {cancellingBookings.has(b.bId) ? "CANCELLING..." : "❌ CANCEL"}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* IN PROGRESS: TRACK, CALL (2 buttons - no CANCEL, no UPDATE - animated) */}
                    {isInProgress(b.status) && (
                      <div className="space-y-1.5">
                        <div className="p-1.5 bg-purple-50 border border-purple-200 rounded-lg flex items-center gap-1.5">
                          <span className="animate-pulse text-sm">⏱️</span>
                          <span className="text-xs font-semibold text-purple-700">Trip in progress</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            onClick={() => handleTrack(b)}
                            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-2 rounded-lg font-bold text-xs shadow-lg transition"
                          >
                            📍 TRACK
                          </button>

                          <button
                            onClick={() => handleCall(b)}
                            disabled={!hasDriver}
                            className={`py-2 rounded-lg font-bold text-xs shadow-lg transition ${
                              hasDriver
                                ? "bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
                                : "bg-gray-400 text-gray-200 cursor-not-allowed"
                            }`}
                          >
                            📞 CALL
                          </button>
                        </div>
                      </div>
                    )}

                    {/* COMPLETED: Only CALL (animated) */}
                    {isCompleted(b.status) && (
                      <div className="space-y-1.5">
                        <div className="p-1.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-1.5">
                          <span className="text-sm">🎉</span>
                          <span className="text-xs font-semibold text-emerald-700">Completed</span>
                        </div>
                        <button
                          onClick={() => handleCall(b)}
                          disabled={!hasDriver}
                          className={`w-full py-2 rounded-lg font-bold text-xs shadow-lg transition ${
                            hasDriver
                              ? "bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
                              : "bg-gray-400 text-gray-200 cursor-not-allowed"
                          }`}
                        >
                          📞 CALL
                        </button>
                      </div>
                    )}

                    {/* CANCELLED: No buttons */}
                    {isCancelled(b.status) && (
                      <div className="text-center py-4 bg-red-50 border-l-4 border-red-400 rounded">
                        <p className="text-gray-600 font-semibold text-sm sm:text-base">❌ This booking has been cancelled</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-6">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className={`px-3 py-1 md:px-4 md:py-2 rounded-lg text-sm font-semibold transition
                  ${currentPage === 1 
                    ? "bg-gray-200 text-gray-500 cursor-not-allowed" 
                    : "bg-white text-indigo-600 border border-indigo-200 hover:bg-indigo-50 shadow-sm"
                  }`}
              >
                Previous
              </button>
              
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  // Robust sliding window logic
                  let startPage = Math.max(1, currentPage - 2);
                  // Ensure we show 5 items if available (clamp start to at most totalPages - 4)
                  if (totalPages > 5) {
                    startPage = Math.min(startPage, totalPages - 4);
                  }
                  
                  const pNum = startPage + i;
                  
                  // Double check validity
                  if (pNum <= totalPages && pNum > 0) {
                     return (
                      <button
                        key={pNum}
                        onClick={() => setCurrentPage(pNum)}
                        className={`w-8 h-8 md:w-10 md:h-10 rounded-lg text-xs md:text-sm font-bold flex items-center justify-center transition
                          ${currentPage === pNum
                            ? "bg-indigo-600 text-white shadow-md transform scale-105"
                            : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
                          }`}
                      >
                        {pNum}
                      </button>
                    );
                  }
                  return null;
                })}
              </div>

              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className={`px-3 py-1 md:px-4 md:py-2 rounded-lg text-sm font-semibold transition
                  ${currentPage === totalPages
                    ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                    : "bg-white text-indigo-600 border border-indigo-200 hover:bg-indigo-50 shadow-sm"
                  }`}
              >
                Next
              </button>
            </div>
          )}
          </>
        )}
      </main>

      {/* UPDATE LOCATION MODAL - WITH MAP AND SEARCH */}
      {updateModal.isOpen && updateModal.booking && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[95vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-6 flex justify-between items-center sticky top-0 z-[10000]">
              <h2 className="text-2xl font-bold">Update Booking Locations</h2>
              <button
                onClick={closeUpdateModal}
                className="text-3xl hover:text-red-300 transition"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Current Booking Info */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <p className="text-sm text-gray-600">Booking ID: <span className="font-bold text-indigo-600">#{updateModal.booking.bId}</span></p>
                <p className="text-sm text-gray-600">Status: <span className="font-bold">{getStatusInfo(updateModal.booking.status).label}</span></p>
              </div>

              {/* Start Location Search - Only if not InProgress */}
              {!isInProgress(updateModal.booking.status) && (
                <div className="space-y-2 relative overflow-visible">
                  <label className="block text-sm font-bold text-gray-700 relative z-0">📍 Pickup Location (Search or Click Map)</label>
                  <div className="relative z-40 overflow-visible">
                    <input
                      type="text"
                      placeholder="Search pickup location..."
                      value={updateModal.startSearch}
                      onChange={(e) => handleStartSearch(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 relative z-40"
                    />
                    {updateModal.startSuggestions && updateModal.startSuggestions.length > 0 && (
                      <div className="absolute top-full left-0 right-0 bg-white border border-gray-300 rounded-lg mt-1 max-h-48 overflow-y-auto shadow-2xl z-[9999]">
                        {updateModal.startSuggestions.map((feature, idx) => (
                          <button
                            key={idx}
                            onClick={() => selectStartLocation(feature)}
                            className="w-full text-left px-4 py-2 hover:bg-indigo-100 border-b text-sm z-[9999]"
                          >
                            {feature.properties.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {updateModal.newStartLat && updateModal.newStartLng && (
                    <p className="text-xs text-gray-600">Lat: {updateModal.newStartLat}, Lng: {updateModal.newStartLng}</p>
                  )}
                </div>
              )}

              {/* Start Location - Read-only if InProgress */}
              {isInProgress(updateModal.booking.status) && (
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">📍 Pickup Location (Fixed - Trip In Progress)</label>
                  <div className="bg-gray-100 p-3 rounded-lg border-l-4 border-orange-500">
                    <p className="text-sm text-gray-700">Lat: <span className="font-mono">{parseFloat(updateModal.booking.slatitude).toFixed(6)}</span></p>
                    <p className="text-sm text-gray-700">Lng: <span className="font-mono">{parseFloat(updateModal.booking.slongitude).toFixed(6)}</span></p>
                  </div>
                </div>
              )}

              {/* Interactive Map */}
              <div className="space-y-2 relative z-0">
                <label className="block text-sm font-bold text-gray-700 relative z-0">📌 Or Click on Map to Select Locations</label>
                <div className="h-[300px] sm:h-[400px] rounded-lg overflow-hidden border-2 border-indigo-300 shadow relative z-10">
                  <MapContainer
                    center={updateModal.mapCenter}
                    zoom={13}
                    style={{ height: "100%", width: "100%" }}
                  >
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <ModalLocationPicker updateModal={updateModal} setUpdateModal={setUpdateModal} isInProgress={isInProgress(updateModal.booking.status)} />
                    
                    {/* Start Marker */}
                    {updateModal.newStartLat && updateModal.newStartLng && (
                      <Marker position={[parseFloat(updateModal.newStartLat), parseFloat(updateModal.newStartLng)]} icon={startIcon}>
                        <Popup><strong>📍 Pickup Location</strong></Popup>
                      </Marker>
                    )}
                    
                    {/* End Marker */}
                    {updateModal.newEndLat && updateModal.newEndLng && (
                      <Marker position={[parseFloat(updateModal.newEndLat), parseFloat(updateModal.newEndLng)]} icon={endIcon}>
                        <Popup><strong>🎯 Destination</strong></Popup>
                      </Marker>
                    )}
                    
                    {/* Route */}
                    {updateModal.newStartLat && updateModal.newStartLng && updateModal.newEndLat && updateModal.newEndLng && (
                      <ModalRouteLayer
                        start={[parseFloat(updateModal.newStartLat), parseFloat(updateModal.newStartLng)]}
                        end={[parseFloat(updateModal.newEndLat), parseFloat(updateModal.newEndLng)]}
                        onRouteUpdate={(routeInfo) => setUpdateModal(prev => ({ ...prev, routeInfo }))}
                      />
                    )}
                  </MapContainer>
                </div>
                <p className="text-xs text-gray-600">
                  {!isInProgress(updateModal.booking.status) 
                    ? "Click: First = Pickup, Second = Destination"
                    : "Click: Only destination can be updated"}
                </p>
              </div>

              {/* End Location Search - Always editable - MOVED AFTER MAP */}
              <div className="space-y-2 relative overflow-visible z-0">
                <label className="block text-sm font-bold text-gray-700 relative z-0">🎯 Destination Location (Search or Click Map)</label>
                <div className="relative z-[9999] overflow-visible">
                  <input
                    type="text"
                    placeholder="Search destination..."
                    value={updateModal.endSearch}
                    onChange={(e) => handleEndSearch(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 relative z-[9999]"
                  />
                  {updateModal.endSuggestions && updateModal.endSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 bg-white border border-gray-300 rounded-lg mt-1 max-h-48 overflow-y-auto shadow-2xl z-[9999]">
                      {updateModal.endSuggestions.map((feature, idx) => (
                        <button
                          key={idx}
                          onClick={() => selectEndLocation(feature)}
                          className="w-full text-left px-4 py-2 hover:bg-indigo-100 border-b text-sm z-[9999]"
                        >
                          {feature.properties.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {updateModal.newEndLat && updateModal.newEndLng && (
                  <p className="text-xs text-gray-600">Lat: {updateModal.newEndLat}, Lng: {updateModal.newEndLng}</p>
                )}
              </div>

              {/* Clear Locations Button */}
              {(updateModal.newStartLat || updateModal.newEndLat) && (
                <div className="flex justify-center mt-4">
                  <button
                    onClick={clearMapLocations}
                    className="px-6 py-2 text-sm font-bold text-red-700 bg-red-100 rounded-lg hover:bg-red-200 transition border border-red-300"
                  >
                    🔄 Clear All Locations
                  </button>
                </div>
              )}

              {/* Distance Display */}
              {updateModal.routeInfo && (
                <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
                  <p className="text-sm text-blue-900">
                    <strong>📏 Distance:</strong> {(updateModal.routeInfo.distance / 1000).toFixed(2)} km
                  </p>
                </div>
              )}

              {/* Information Box */}
              <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
                <p className="text-sm text-blue-900">
                  {!isInProgress(updateModal.booking.status) 
                    ? "✏️ You can update both pickup and destination locations using search or map click."
                    : "⚠️ Pickup location is locked since the trip is in progress. You can only update the destination."}
                </p>
              </div>

              {/* Clear Locations Button */}
              {(updateModal.newStartLat || updateModal.newEndLat) && (
                <div className="flex justify-center">
                  <button
                    onClick={clearMapLocations}
                    className="px-4 py-2 text-sm font-medium text-red-700 bg-red-100 rounded hover:bg-red-200"
                  >
                    🔄 Clear All Locations
                  </button>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="bg-gray-50 p-6 flex gap-3 justify-end border-t sticky bottom-0 z-10">
              <button
                onClick={closeUpdateModal}
                className="px-6 py-2 rounded-lg font-bold bg-gray-300 hover:bg-gray-400 text-gray-800 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleModalLocationUpdate}
                disabled={
                  !updateModal.booking ||
                  !updateModal.newEndLat || 
                  !updateModal.newEndLng || 
                  (!isInProgress(updateModal.booking.status) && (!updateModal.newStartLat || !updateModal.newStartLng))
                }
                className={`px-6 py-2 rounded-lg font-bold transition ${
                  (!updateModal.booking ||
                   !updateModal.newEndLat || 
                   !updateModal.newEndLng || 
                   (!isInProgress(updateModal.booking.status) && (!updateModal.newStartLat || !updateModal.newStartLng)))
                    ? "bg-gray-400 text-gray-300 cursor-not-allowed"
                    : "bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white"
                }`}
              >
                ✓ Update Locations
              </button>
            </div>
          </div>
        </div>
      )}

      <EmployeeFooter />
    </div>
  );
};

export default EmployeeMyBookings;