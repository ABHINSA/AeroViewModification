// src/pages/AdminReports.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import AdminHeader from "../components/AdminHeader";

import { Loader2 } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const PAGE_SIZE = 10;

function parseDateFlexible(value) {
  if (!value && value !== 0) return null;
  if (value instanceof Date && !isNaN(value)) return value;
  if (!isNaN(value) && typeof value === "number") return new Date(value);

  const iso = new Date(value);
  if (!isNaN(iso.getTime())) return iso;

  try {
    const m = value.toString().trim();
    const dt = Date.parse(m);
    if (!isNaN(dt)) return new Date(dt);
  } catch (e) {}

  return null;
}

export default function AdminReports() {
  const [vehicles, setVehicles] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [filterVehicle, setFilterVehicle] = useState("");
  const [filterDriver, setFilterDriver] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Pagination
  const [page, setPage] = useState(1);

  // export scope
  const [exportScope, setExportScope] = useState("page");

  // Sidebar state
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const { authKey } = useSelector((state) => state.auth);

  useEffect(() => {
    let mounted = true;
    const fetchData = async () => {
      setLoading(true);
      try {
        const [vehRes, userRes, bookRes] = await Promise.all([
          axios.get(
            `https://aeroviewbackend.dockyardsoftware.com/VehicleDetails/GetVehicleDetails?auth-key=${authKey}`
          ),
          axios.get(
            `https://aeroviewbackend.dockyardsoftware.com/UserDetails/GetUserDetails?auth-key=${authKey}`
          ),
          axios.get(
            `https://aeroviewbackend.dockyardsoftware.com/BookingDetails/GetBookingDetails?auth-key=${authKey}`
          ),
        ]);

        const vehSet = vehRes.data?.resultSet || vehRes.data || [];
        const userSet = userRes.data?.resultSet || userRes.data || [];
        const bookSet = bookRes.data?.resultSet || bookRes.data || [];

        const mappedVehicles = (vehSet || []).map((v) => ({
          vehicle_id: v.vehicleId ?? v.vehicle_id ?? v.vehicleId,
          vehicle_type: v.vehicleType ?? v.vehicle_type ?? v.vehicleType,
          weight_category: v.weightCat ?? v.weight_category ?? v.weightCat,
          driver_service_no: v.driverSno ?? v.driver_service_no ?? v.driverSno,
          status: v.status ?? v.status,
          latitude: v.latitude ?? v.current_latitude ?? v.latitude,
          longitude: v.longitude ?? v.current_longitude ?? v.longitude,
        }));

        const mappedUsers = (userSet || []).map((u) => ({
          service_number: u.ServiceNo ?? u.service_number ?? u.ServiceNo,
          name: u.Name ?? u.name ?? u.Name,
          mobile: u.MobileNo ?? u.mobile_number ?? u.MobileNo,
          role: u.role ?? u.role,
          status: u.status ?? u.status,
        }));

        const mappedBookings = (bookSet || []).map((b) => {
          const bs = b.bsTime ?? b.booking_start_time ?? b.bookingStartTime ?? b.bsTime ?? "";
          const be = b.beTime ?? b.booking_end_time ?? b.bookingEndTime ?? b.beTime ?? "";
          const total = b.totalDestence ?? b.total_destence ?? b.total_distance_km ?? b.totalDistanceKm ?? 0;

          return {
            bId: b.bId ?? b.booking_id ?? b.bId,
            vehicle_id: b.vId ?? b.vehicleId ?? b.vehicle_id ?? b.vId,
            driver_service_no: b.dSNo ?? b.driverSno ?? b.driver_service_no ?? b.dSNo,
            start_latitude: b.slatitude ?? b.start_latitude ?? b.slat ?? "",
            start_longitude: b.slongitude ?? b.start_longitude ?? b.slon ?? "",
            end_latitude: b.elatitude ?? b.end_latitude ?? b.elat ?? "",
            end_longitude: b.elongitude ?? b.end_longitude ?? b.elon ?? "",
            bookingDT: b.bookingDT ?? b.bookingDT ?? b.created_date ?? "",
            booking_start_time: parseDateFlexible(bs),
            booking_end_time: parseDateFlexible(be),
            total_distance_km: parseFloat(Number(total || 0) || 0),
            status: (b.status === "A" || b.status === "Active") ? "Active" : (b.status === "I" || b.status === "Inactive" ? "Inactive" : (b.status ?? "")),
            raw: b,
          };
        });

        if (!mounted) return;
        setVehicles(mappedVehicles);
        setUsers(mappedUsers);
        setBookings(mappedBookings);
        setError("");
      } catch (err) {
        console.error("Error loading reports:", err);
        setError("Failed to load reports. Please check your API key / network.");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchData();
    return () => {
      mounted = false;
    };
  }, [authKey]);

  useEffect(() => {
    setPage(1);
  }, [filterVehicle, filterDriver, fromDate, toDate]);

  const filteredBookings = useMemo(() => {
    const from = fromDate ? new Date(fromDate + "T00:00:00") : null;
    const to = toDate ? new Date(toDate + "T23:59:59.999") : null;

    return bookings.filter((b) => {
      if (!b) return false;
      const matchVehicle = filterVehicle ? String(b.vehicle_id).toUpperCase() === String(filterVehicle).toUpperCase() : true;
      const matchDriver = filterDriver ? String(b.driver_service_no).toUpperCase() === String(filterDriver).toUpperCase() : true;

      const startTime = b.booking_start_time || parseDateFlexible(b.bookingDT);
      const afterFrom = from ? (startTime ? startTime >= from : false) : true;
      const beforeTo = to ? (startTime ? startTime <= to : false) : true;

      return matchVehicle && matchDriver && afterFrom && beforeTo;
    });
  }, [bookings, filterVehicle, filterDriver, fromDate, toDate]);

  const pageCount = Math.max(1, Math.ceil(filteredBookings.length / PAGE_SIZE));
  const currentPageBookings = filteredBookings.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Charts and totals
  const vehicleHours = useMemo(() => {
    const map = {};
    filteredBookings.forEach((b) => {
      if (!b.booking_start_time || !b.booking_end_time) return;
      const minutes = (b.booking_end_time - b.booking_start_time) / 60000;
      if (!map[b.vehicle_id]) map[b.vehicle_id] = 0;
      map[b.vehicle_id] += minutes;
    });
    return Object.keys(map).map((vid) => ({ vehicle_id: vid, hours: parseFloat((map[vid] / 60).toFixed(2)) }));
  }, [filteredBookings]);

  const driverHours = useMemo(() => {
    const map = {};
    filteredBookings.forEach((b) => {
      if (!b.booking_start_time || !b.booking_end_time) return;
      const minutes = (b.booking_end_time - b.booking_start_time) / 60000;
      if (!map[b.driver_service_no]) map[b.driver_service_no] = 0;
      map[b.driver_service_no] += minutes;
    });
    return Object.keys(map).map((d) => ({ driver: d, hours: parseFloat((map[d] / 60).toFixed(2)) }));
  }, [filteredBookings]);

  const vehicleDistance = useMemo(() => {
    const map = {};
    filteredBookings.forEach((b) => {
      const dist = Number(b.total_distance_km) || 0;
      if (!map[b.vehicle_id]) map[b.vehicle_id] = 0;
      map[b.vehicle_id] += dist;
    });
    return Object.keys(map).map((vid) => ({ vehicle_id: vid, distance: parseFloat(map[vid].toFixed(2)) }));
  }, [filteredBookings]);

  const totals = useMemo(() => {
    let totalDistance = 0;
    let totalMinutes = 0;
    filteredBookings.forEach((b) => {
      totalDistance += Number(b.total_distance_km) || 0;
      if (b.booking_start_time && b.booking_end_time) {
        totalMinutes += (b.booking_end_time - b.booking_start_time) / 60000;
      }
    });
    return { totalDistance: parseFloat(totalDistance.toFixed(2)), totalHours: parseFloat((totalMinutes / 60).toFixed(2)) };
  }, [filteredBookings]);

  const downloadPDF = (scope = exportScope) => {
    try {
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const now = new Date();
      const title = `Bookings Report - ${scope === "page" ? "Page " + page : "All Filtered"}`;
      doc.setFontSize(16);
      doc.text(title, 40, 48);

      doc.setFontSize(10);
      const filterInfo = `Generated: ${now.toLocaleString()}  •  Vehicle: ${filterVehicle || "All"}  •  Driver: ${filterDriver || "All"}  •  From: ${fromDate || "-"} To: ${toDate || "-"}`;
      doc.text(filterInfo, 40, 66);

      const summaryTop = 86;
      const cardX = 40;
      const cardY = summaryTop;
      const cardW = 520;
      const cardH = 56;

      doc.setFillColor(245, 245, 245);
      doc.rect(cardX, cardY, cardW, cardH, "F");
      doc.setFontSize(11);
      doc.text(`Records: ${scope === "page" ? currentPageBookings.length : filteredBookings.length}`, cardX + 8, cardY + 18);
      doc.text(`Total Distance (KM): ${totals.totalDistance.toFixed(2)}`, cardX + 8, cardY + 36);
      doc.text(`Total Hours: ${totals.totalHours.toFixed(2)}`, cardX + 220, cardY + 36);

      const rowsSource = scope === "page" ? currentPageBookings : filteredBookings;
      const head = [["Booking ID", "Vehicle", "Driver", "Start Time", "End Time", "Distance (KM)", "Status"]];
      const body = rowsSource.map((r) => [
        r.bId ?? "-",
        r.vehicle_id ?? "-",
        r.driver_service_no ?? "-",
        r.booking_start_time ? new Date(r.booking_start_time).toLocaleString() : "-",
        r.booking_end_time ? new Date(r.booking_end_time).toLocaleString() : "-",
        (Number(r.total_distance_km) || 0).toFixed(2),
        r.status ?? "-",
      ]);

      autoTable(doc, {
        head,
        body,
        startY: cardY + cardH + 16,
        theme: "striped",
        headStyles: { fillColor: [34, 83, 220], textColor: 255, halign: 'center' },
        styles: { fontSize: 10, cellPadding: 6 },
        columnStyles: { 0: { cellWidth: 60 }, 1: { cellWidth: 60 }, 2: { cellWidth: 60 } },
        didDrawPage: (data) => {
          const pageNumber = doc.internal.getNumberOfPages();
          doc.setFontSize(9);
          doc.text(`Page ${pageNumber}`, doc.internal.pageSize.getWidth() - 60, doc.internal.pageSize.getHeight() - 30);
        },
      });

      const fileName = `BookingsReport_${scope === "page" ? "page_" + page : "all"}.pdf`;
      doc.save(fileName);
    } catch (err) {
      console.error("PDF export error:", err);
      alert("PDF export failed. Check console for details.");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin w-12 h-12 text-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="bg-white rounded-md shadow p-6 text-center">
          <p className="text-red-600 mb-3">{error}</p>
          <p className="text-sm text-gray-600">Please check your network and API key.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-100">
      <AdminHeader sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <main
        className={`flex-1 transition-all duration-300 p-6 mt-20 md:mt-6 ${
          sidebarOpen ? "md:ml-64" : "md:ml-20"
        }`}
      >
        {/* ======================== Filters ======================== */}
        <h1 className="text-2xl font-bold text-slate-900 mb-4">Admin Reports</h1>

        <div className="bg-white rounded-2xl shadow p-4 mb-6 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="text-sm font-medium text-gray-700">Vehicle ID</label>
            <input
              type="text"
              value={filterVehicle}
              onChange={(e) => setFilterVehicle(e.target.value)}
              placeholder="e.g. F008"
              className="mt-1 block w-full border rounded p-2"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700">Driver Service No</label>
            <input
              type="text"
              value={filterDriver}
              onChange={(e) => setFilterDriver(e.target.value)}
              placeholder="e.g. 3001189"
              className="mt-1 block w-full border rounded p-2"
            />
          </div>
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="text-sm font-medium text-gray-700">From</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="mt-1 block w-full border rounded p-2"
              />
            </div>
            <div className="flex-1">
              <label className="text-sm font-medium text-gray-700">To</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="mt-1 block w-full border rounded p-2"
              />
            </div>
          </div>

          <div className="md:col-span-3 flex items-end justify-between gap-2 mt-2">
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600">Export</label>
              <select
                value={exportScope}
                onChange={(e) => setExportScope(e.target.value)}
                className="border rounded p-2"
              >
                <option value="page">Current Page</option>
                <option value="all">All Filtered</option>
              </select>
              <button
                onClick={() => downloadPDF(exportScope)}
                className="ml-2 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Download PDF
              </button>
            </div>

            <div className="text-sm text-gray-600">
              Showing <strong>{filteredBookings.length}</strong> filtered bookings.
            </div>
          </div>
        </div>

        {/* ======================== Totals ======================== */}
        <div className="bg-white rounded-2xl shadow p-4 mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-3 bg-slate-50 rounded">
            <div className="text-sm text-gray-600">Filtered Total Distance (KM)</div>
            <div className="text-2xl font-bold">{totals.totalDistance.toFixed(2)}</div>
          </div>
          <div className="p-3 bg-slate-50 rounded">
            <div className="text-sm text-gray-600">Filtered Total Working Hours</div>
            <div className="text-2xl font-bold">{totals.totalHours.toFixed(2)} h</div>
          </div>
          <div className="p-3 bg-slate-50 rounded">
            <div className="text-sm text-gray-600">Records</div>
            <div className="text-2xl font-bold">{filteredBookings.length}</div>
          </div>
        </div>

        {/* ======================== Bookings Table ======================== */}
        <div className="bg-white rounded-2xl shadow p-4 mb-6">
          <h2 className="text-lg font-semibold mb-3">Filtered Bookings</h2>

          <div className="border rounded overflow-hidden">
            <div className="max-h-[420px] overflow-y-auto overflow-x-auto">
              <table className="min-w-full table-auto">
                <thead className="bg-blue-600 text-white sticky top-0 z-10">
                  <tr>
                    <th className="px-3 py-2 text-left text-sm">Booking ID</th>
                    <th className="px-3 py-2 text-left text-sm">Vehicle ID</th>
                    <th className="px-3 py-2 text-left text-sm">Driver</th>
                    <th className="px-3 py-2 text-left text-sm">Start Time</th>
                    <th className="px-3 py-2 text-left text-sm">End Time</th>
                    <th className="px-3 py-2 text-left text-sm">Distance (KM)</th>
                    <th className="px-3 py-2 text-left text-sm">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {currentPageBookings.map((b, idx) => (
                    <tr
                      key={b.bId ?? idx}
                      className={idx % 2 === 0 ? "bg-gray-50" : ""}
                    >
                      <td className="px-3 py-2 text-sm">{b.bId ?? "-"}</td>
                      <td className="px-3 py-2 text-sm">{b.vehicle_id ?? "-"}</td>
                      <td className="px-3 py-2 text-sm">{b.driver_service_no ?? "-"}</td>
                      <td className="px-3 py-2 text-sm">{b.booking_start_time ? new Date(b.booking_start_time).toLocaleString() : "-"}</td>
                      <td className="px-3 py-2 text-sm">{b.booking_end_time ? new Date(b.booking_end_time).toLocaleString() : "-"}</td>
                      <td className="px-3 py-2 text-sm">{(Number(b.total_distance_km) || 0).toFixed(2)}</td>
                      <td className="px-3 py-2 text-sm">{b.status ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex justify-between items-center mt-2 p-2 border-t">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 disabled:opacity-50"
              >
                Prev
              </button>
              <span>
                Page {page} of {pageCount}
              </span>
              <button
                onClick={() => setPage(Math.min(pageCount, page + 1))}
                disabled={page === pageCount}
                className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* ======================== Charts ======================== */}
        <div className="bg-white rounded-2xl shadow p-4 mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <h3 className="text-sm font-semibold mb-2">Vehicle Working Hours</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={vehicleHours}>
                <XAxis dataKey="vehicle_id" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="hours" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-2">Driver Working Hours</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={driverHours}>
                <XAxis dataKey="driver" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="hours" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-2">Vehicle Distance (KM)</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={vehicleDistance}>
                <XAxis dataKey="vehicle_id" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="distance" fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </main>
    </div>
  );
}
