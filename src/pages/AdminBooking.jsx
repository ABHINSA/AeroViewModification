// src/pages/AdminBooking.jsx
import React, { useEffect, useState, useRef } from "react";
import { useSelector } from "react-redux";
import { getAllBookings } from "../services/bookingService";
import api from "../services/api";
import AdminHeader from "../components/AdminHeader";
import { ClipboardList, X } from "lucide-react";

// WebSocket connection params
const BOOKING_WS_URL = "wss://aeroviewbackend.dockyardsoftware.com:8095/Booking";

// Helper Components for consistency
const FilterInput = ({ label, value, onChange }) => (
  <div className="relative">
    <input
      type="text"
      placeholder={`Filter by ${label}`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full p-2 pr-8 border rounded shadow-sm"
    />
    {value && (
      <X
        size={18}
        className="absolute right-2 top-2.5 cursor-pointer text-gray-500 hover:text-red-600"
        onClick={() => onChange("")}
      />
    )}
  </div>
);

const FilterSelect = ({ label, value, onChange, options }) => (
  <div className="relative">
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full p-2 pr-8 border rounded shadow-sm appearance-none bg-white"
    >
      <option value="">Filter by {label}</option>
      {options.map((opt) => (
        <option key={opt} value={opt}>{opt}</option>
      ))}
    </select>
    {/* Dropdown Arrow */}
    {!value && (
      <div className="absolute right-3 top-3 pointer-events-none text-gray-400">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
      </div>
    )}
    {/* Clear Button */}
    {value && (
      <X
        size={18}
        className="absolute right-2 top-2.5 cursor-pointer text-gray-500 hover:text-red-600"
        onClick={() => onChange("")}
      />
    )}
  </div>
);

const FilterDate = ({ label, value, onChange }) => (
  <div className="relative">
    <input
      type="date"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full p-2 pr-8 border rounded shadow-sm"
    />
    {/* Clear Button for Date */}
    {value && (
      <X
        size={18}
        className="absolute right-8 top-2.5 cursor-pointer text-gray-500 hover:text-red-600"
        onClick={() => onChange("")}
      />
    )}
  </div>
);

const AdminBooking = () => {
  const [bookings, setBookings] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [cancellingMap, setCancellingMap] = useState({});
  
  // WebSocket Reference
  const wsRef = useRef(null);

  // Filters
  const [bookingId, setBookingId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [driverNo, setDriverNo] = useState("");
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const [userSearch, setUserSearch] = useState(""); // Booked By filter

  const handleClearFilters = () => {
    setBookingId("");
    setVehicleId("");
    setDriverNo("");
    setStatus("");
    setDate("");
    setUserSearch("");
  };

  const { authKey } = useSelector((state) => state.auth);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  // Initialize WebSocket for real-time updates
  useEffect(() => {
    if (!authKey) return; // Wait for auth key

    // Close existing connection if any
    if (wsRef.current) {
        wsRef.current.close();
    }
    
    // Append token to URL
    const wsUrlWithToken = `${BOOKING_WS_URL}?token=${encodeURIComponent(authKey)}`;
    wsRef.current = new WebSocket(wsUrlWithToken);

    wsRef.current.onopen = () => {
      console.log("✅ AdminBooking WebSocket Connected");
      // Optional: Send a heartbeat or subscribe message if backend requires it
      // JSON.stringify({ type: "subscribe", role: "admin" })
    };

    wsRef.current.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        console.log("🔔 Real-time Booking Update:", message);
        
        // Refresh on any booking-related activity
        // Checking for common properties found in booking messages
        if (message.type || message.action || message.bId || message.bookingId) {
             console.log("🔄 Refreshing bookings table...");
             fetchAllBookings();
        }
      } catch (err) {
        console.error("WS Message Error:", err);
      }
    };

    wsRef.current.onerror = (error) => {
      console.error("❌ WebSocket Error:", error);
    };

    wsRef.current.onclose = () => {
      console.log("🔌 WebSocket Disconnected");
    };

    // Cleanup on unmount or authKey change
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [authKey]);

  const fetchAllBookings = async () => {
    try {
      const response = await getAllBookings(authKey);
      const finalData = Array.isArray(response) ? response : response?.data || [];
      // Sort: Newest first (highest ID desc or date desc) checks
      const sortedData = finalData.sort((a, b) => (b.bId || 0) - (a.bId || 0));
      setBookings(sortedData);
    } catch (err) {
      console.error("Error fetching bookings:", err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch bookings initially
  useEffect(() => {
    if (authKey) fetchAllBookings();
  }, [authKey]);

  // Normalize date for comparison
  const normalizeDate = (dt) => {
    if (!dt) return "";
    const d = new Date(dt);
    if (isNaN(d)) return "";
    return d.toISOString().split("T")[0];
  };

  // Filter bookings whenever filters or bookings change
  useEffect(() => {
    let result = bookings;

    if (bookingId.trim() !== "") {
      result = result.filter((b) => (b.bId || "").toString().includes(bookingId.trim()));
    }
    if (vehicleId.trim() !== "") {
      result = result.filter((b) => (b.vId || "").toLowerCase().includes(vehicleId.trim().toLowerCase()));
    }
    if (driverNo.trim() !== "") {
      result = result.filter((b) => (b.dSNo || "").toLowerCase().includes(driverNo.trim().toLowerCase()));
    }
    if (userSearch.trim() !== "") {
      result = result.filter((b) => (b.bookingSno || "").toLowerCase().includes(userSearch.trim().toLowerCase()));
    }
    if (status !== "") {
      result = result.filter((b) => (b.status || "") === status);
    }
    if (date !== "") {
      result = result.filter((b) => normalizeDate(b.bookingDT) === date);
    }

    setFiltered(result);
    setCurrentPage(1);
  }, [bookingId, vehicleId, driverNo, userSearch, status, date, bookings]);

  // Pagination
  const indexOfLast = currentPage * rowsPerPage;
  const indexOfFirst = indexOfLast - rowsPerPage;
  const currentBookings = filtered.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));

  const handleCancelBooking = async (booking) => {
    if (!booking || !booking.bId) return;

    if (!window.confirm(`Cancel booking ${booking.bId}?`)) return;

    setCancellingMap((prev) => ({ ...prev, [booking.bId]: true }));

    try {
      const payload = [
        {
          ...booking,
          status: "C", // backend expects code; it will map to "Cancel"
        },
      ];

      await api.post("/BookingRegister/PostBookingDetails", payload);

      // Optimistically update local state; WebSocket will also trigger a refresh
      setBookings((prev) =>
        prev.map((b) =>
          b.bId === booking.bId
            ? { ...b, status: "Cancel" }
            : b
        )
      );
    } catch (err) {
      console.error("Failed to cancel booking:", err);
      alert("Failed to cancel booking. Please try again.");
    } finally {
      setCancellingMap((prev) => {
        const copy = { ...prev };
        delete copy[booking.bId];
        return copy;
      });
    }
  };

  // Status badge color
  const statusColor = (s) => {
    switch (s) {
      case "Active":
        return "bg-green-100 text-green-800";
      case "Pending":
        return "bg-yellow-100 text-yellow-800";
      case "Completed":
        return "bg-blue-100 text-blue-800";
      case "Enroute":
        return "bg-purple-100 text-purple-800";
      case "In Progress":
        return "bg-indigo-100 text-indigo-800";
      case "Cancel":
        return "bg-red-100 text-red-800";
      case "Inactive":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Summary counts
  const totalCount = bookings.length;
  const activeCount = bookings.filter((b) => b.status === "Active").length;
  const pendingCount = bookings.filter((b) => b.status === "Pending").length;
  const completedCount = bookings.filter((b) => b.status === "Completed").length;
  const cancelledCount = bookings.filter((b) => b.status === "Cancel").length;

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      <AdminHeader sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <main
        className={`flex-1 transition-all duration-300 p-4 md:p-8 mt-20 md:mt-6 ${
          sidebarOpen ? "md:ml-64" : "md:ml-20"
        }`}
      >
        <h2 className="text-2xl font-bold text-blue-900 mb-4 flex items-center gap-2">
          <ClipboardList size={24} /> Booking Details
          <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full border border-green-200 animate-pulse">
             ● Live Updates
          </span>
        </h2>

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          <SummaryCard title="Total" value={totalCount} color="border-blue-600 text-blue-700" icon="📊" />
          <SummaryCard title="Active" value={activeCount} color="border-green-600 text-green-700" icon="✅" />
          <SummaryCard title="Pending" value={pendingCount} color="border-yellow-600 text-yellow-700" icon="⏳" />
          <SummaryCard title="Completed" value={completedCount} color="border-blue-600 text-blue-700" icon="🏁" />
          <SummaryCard title="Cancelled" value={cancelledCount} color="border-red-600 text-red-700" icon="❌" />
        </div>

        {/* FILTERS */}
        <div className="bg-white/60 p-4 rounded-xl shadow mb-4">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <FilterInput label="Booking ID" value={bookingId} onChange={setBookingId} />
            <FilterInput label="Vehicle ID" value={vehicleId} onChange={setVehicleId} />
            <FilterInput label="Driver No" value={driverNo} onChange={setDriverNo} />
            <FilterInput label="Booked By (ID)" value={userSearch} onChange={setUserSearch} />
            <FilterSelect 
              label="Status" 
              value={status} 
              onChange={setStatus} 
              options={["Active", "Pending", "Completed", "Enroute", "In Progress", "Cancel", "Inactive"]} 
            />
            <FilterDate label="Date" value={date} onChange={setDate} />
          </div>

          <div className="flex items-center justify-between mt-4 border-t pt-2">
            <div className="text-blue-900 font-semibold">
              <span>Total Bookings: {bookings.length}</span> |{" "}
              <span>Filtered Bookings: {filtered.length}</span>
            </div>
            {(bookingId || vehicleId || driverNo || userSearch || status || date) && (
              <button
                onClick={handleClearFilters}
                className="text-red-600 hover:text-red-800 font-semibold hover:underline text-sm flex items-center gap-1 bg-red-50 px-3 py-1 rounded"
              >
                <X size={16} /> Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Loading/Error */}
        {loading ? (
          <p className="text-gray-600">Loading...</p>
        ) : error ? (
          <p className="text-red-600">{error}</p>
        ) : filtered.length === 0 ? (
          <p className="text-gray-600">No bookings found.</p>
        ) : (
          <>
            {/* DESKTOP TABLE */}
            <div className="hidden md:block overflow-x-auto overflow-y-auto max-h-[520px] bg-white/70 backdrop-blur-md border border-white/20 rounded-2xl shadow-lg">
              <table className="min-w-full border-collapse">
                <thead className="bg-blue-900 text-white sticky top-0">
                  <tr>
                    <th className="py-3 px-4 text-left">Booking ID</th>
                    <th className="py-3 px-4 text-left">Vehicle ID</th>
                    <th className="py-3 px-4 text-left">Driver No</th>
                    <th className="py-3 px-4 text-left">Booked By</th>
                    <th className="py-3 px-4 text-left">Start</th>
                    <th className="py-3 px-4 text-left">End</th>
                    <th className="py-3 px-4 text-left">Status</th>
                    <th className="py-3 px-4 text-left">Date</th>
                    <th className="py-3 px-4 text-left">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {currentBookings.map((b) => (
                    <tr key={b.bId} className="border-t hover:bg-gray-50">
                      <td className="py-2 px-4">{b.bId}</td>
                      <td className="py-2 px-4">{b.vId}</td>
                      <td className="py-2 px-4">{b.dSNo}</td>
                      <td className="py-2 px-4">{b.bookingSno}</td>
                      <td className="py-2 px-4">{b.slatitude}, {b.slongitude}</td>
                      <td className="py-2 px-4">{b.elatitude}, {b.elongitude}</td>
                      <td className="py-2 px-4">
                        <span className={`px-2 py-1 rounded-full text-sm font-semibold ${statusColor(b.status)}`}>
                          {b.status}
                        </span>
                      </td>
                      <td className="py-2 px-4">{normalizeDate(b.bookingDT)}</td>
                      <td className="py-2 px-4 flex gap-2">
                        <button
                          onClick={() => setSelectedBooking(b)}
                          className="bg-blue-900 text-white px-3 py-1 rounded hover:bg-blue-700"
                        >
                          View
                        </button>
                        {b.status !== "Cancel" && b.status !== "Completed" && (
                          <button
                            onClick={() => handleCancelBooking(b)}
                            disabled={!!cancellingMap[b.bId]}
                            className={`px-3 py-1 rounded text-white ${
                              cancellingMap[b.bId]
                                ? "bg-red-300 cursor-not-allowed"
                                : "bg-red-600 hover:bg-red-700"
                            }`}
                          >
                            {cancellingMap[b.bId] ? "Cancelling..." : "Cancel"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* MOBILE CARD VIEW */}
            <div className="md:hidden space-y-4">
              {currentBookings.map((b) => (
                <div key={b.bId} className="bg-white/70 backdrop-blur-md rounded-xl p-4 shadow border">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="font-bold text-lg">{b.bId}</div>
                    <span className={`px-2 py-1 rounded-full text-sm font-semibold ${statusColor(b.status)}`}>{b.status}</span>
                  </div>
                  <Info label="Vehicle" value={b.vId} />
                  <Info label="Driver" value={b.dSNo} />
                  <Info label="Booked By" value={b.bookingSno} />
                  <Info label="Start" value={`${b.slatitude}, ${b.slongitude}`} />
                  <Info label="End" value={`${b.elatitude}, ${b.elongitude}`} />
                  <Info label="Date" value={normalizeDate(b.bookingDT)} />
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={() => setSelectedBooking(b)}
                      className="flex-1 bg-blue-900 text-white py-2 rounded hover:bg-blue-700"
                    >
                      View
                    </button>
                    {b.status !== "Cancel" && b.status !== "Completed" && (
                      <button
                        onClick={() => handleCancelBooking(b)}
                        disabled={!!cancellingMap[b.bId]}
                        className={`flex-1 py-2 rounded text-white ${
                          cancellingMap[b.bId]
                            ? "bg-red-300 cursor-not-allowed"
                            : "bg-red-600 hover:bg-red-700"
                        }`}
                      >
                        {cancellingMap[b.bId] ? "Cancelling..." : "Cancel"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* PAGINATION */}
            <div className="flex justify-center items-center gap-3 mt-4">
              <button disabled={currentPage === 1} onClick={() => setCurrentPage((p) => p - 1)} className={`px-4 py-2 rounded-lg text-white ${currentPage === 1 ? "bg-gray-300 cursor-not-allowed" : "bg-blue-900 hover:bg-blue-700"}`}>Prev</button>
              <span className="text-blue-900 font-semibold">Page {currentPage} of {totalPages}</span>
              <button disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => p + 1)} className={`px-4 py-2 rounded-lg text-white ${currentPage === totalPages ? "bg-gray-300 cursor-not-allowed" : "bg-blue-900 hover:bg-blue-700"}`}>Next</button>
            </div>
          </>
        )}

        {/* Booking Modal */}
        {selectedBooking && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
            <div className="bg-white/70 backdrop-blur-md rounded-2xl shadow-lg p-6 w-11/12 max-w-xl">
              <h3 className="text-xl font-bold text-blue-900 mb-4">Booking Details</h3>
              <div className="space-y-2 text-gray-800">
                <p><strong>Booking ID:</strong> {selectedBooking.bId}</p>
                <p><strong>Vehicle ID:</strong> {selectedBooking.vId}</p>
                <p><strong>Driver No:</strong> {selectedBooking.dSNo}</p>
                <p><strong>Booked By:</strong> {selectedBooking.bookingSno}</p>
                <p><strong>Status:</strong> {selectedBooking.status}</p>
                <p><strong>Total Distance:</strong> {selectedBooking.totalDestence} km</p>
                <p><strong>Start Location:</strong> {selectedBooking.slatitude}, {selectedBooking.slongitude}</p>
                <p><strong>End Location:</strong> {selectedBooking.elatitude}, {selectedBooking.elongitude}</p>
                <p><strong>Driver Live Location:</strong> {selectedBooking.dlatitude}, {selectedBooking.dlongitude}</p>
                <p><strong>Start Time:</strong> {selectedBooking.bsTime}</p>
                <p><strong>End Time:</strong> {selectedBooking.beTime}</p>
              </div>
              <button onClick={() => setSelectedBooking(null)} className="mt-4 w-full bg-blue-900 text-white py-2 rounded hover:bg-blue-700">Close</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

// COMPONENTS
const SummaryCard = ({ title, value, color, icon }) => (
  <div className={`bg-white p-3 rounded-xl shadow border-l-4 ${color} flex items-center gap-3`}>
    <div className="text-2xl">{icon}</div>
    <div>
      <div className="text-sm font-semibold">{title}</div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  </div>
);

const Info = ({ label, value }) => (
  <div className="flex justify-between text-sm">
    <span className="text-gray-500">{label}</span>
    <span className="font-semibold">{value}</span>
  </div>
);



export default AdminBooking;
