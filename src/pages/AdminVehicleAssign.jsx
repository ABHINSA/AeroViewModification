// src/pages/AdminVehicleAssign.jsx
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom"; // Added useNavigate
import axios from "axios";
import AdminHeader from "../components/AdminHeader";
import Select from "react-select";
import {
  FaCar,
  FaTruck,
  FaBus,
  FaTaxi,
  FaTruckPickup,
  FaCogs,
  FaShuttleVan,
  FaShippingFast,
  FaThLarge,
  FaTimes,
  FaWindowClose,
  FaArrowLeft, // Added Icon
} from "react-icons/fa";

const POLLING_INTERVAL = 300000; // 5 minutes

const AdminVehicleAssign = () => {
  const { authKey } = useSelector((state) => state.auth);
  const navigate = useNavigate(); // Hook

  const [vehicleId, setVehicleId] = useState("");
  const [driverId, setDriverId] = useState("");
  const [vehicle, setVehicle] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [message, setMessage] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // modal state for centered dialog (Option A)
  const [showModal, setShowModal] = useState(false);

  const typeMap = {
    C: "Car",
    F: "Forklift",
    V: "Van",
    L: "Lorry",
    S: "SUV",
    CA: "Cab",
    B: "Bus",
    CH: "Cherry Picker",
  };

  const typeIcons = {
    C: <FaCar size={22} />,
    F: <FaCogs size={22} />,
    V: <FaShuttleVan size={22} />,
    L: <FaTruckPickup size={22} />,
    S: <FaTruck size={22} />,
    CA: <FaTaxi size={22} />,
    B: <FaBus size={22} />,
    CH: <FaShippingFast size={22} />,
    ALL: <FaThLarge size={22} />,
  };

  // Maps for API codes
  const vehicleTypeCodeMap = {
    Car: "C",
    Forklift: "F",
    Van: "V",
    Lorry: "L",
    SUV: "S",
    Cab: "CA",
    Bus: "B",
    "Cherry Picker": "CH",
  };
  const statusCodeMap = { Active: "A", Inactive: "I" };
  const bookingStatusCodeMap = { Booking: "B", Pending: "P", "": "" };
  const onlineStatusCodeMap = { Online: "O", Offline: "F", "": "F" };

  // Fetch drivers
  const fetchDrivers = async () => {
    try {
      const res = await axios.get(
        "https://aeroviewbackend.dockyardsoftware.com/UserDetails/GetUserDetails",
        { headers: { "auth-key": authKey } }
      );
      const options =
        res.data?.resultSet
          ?.filter((d) => d.role === "Driver" && d.status === "Active")
          .map((d) => ({
            value: d.ServiceNo,
            label: `${d.ServiceNo} - ${d.Name}`,
            mobile: d.MobileNo,
          })) || [];
      setDrivers(options);
    } catch (err) {
      console.error(err);
      setMessage("❌ Failed to fetch drivers");
    }
  };

  // Fetch vehicles
  const fetchVehicles = async () => {
    setFetching(true);
    try {
      const res = await axios.get(
        "https://aeroviewbackend.dockyardsoftware.com/VehicleDetails/GetVehicleDetails",
        { headers: { "auth-key": authKey } }
      );
      const rawList = res.data?.resultSet || [];
      const mapped = rawList.map((v) => {
        const assignedDriver = drivers.find((d) => d.value === v.driverSno);
        return {
          ...v,
          vehicleTypeCode:
            Object.keys(typeMap).find((k) => typeMap[k] === v.vehicleType) ||
            v.vehicleType,
          driverName: assignedDriver?.label || "",
          driverMobile: assignedDriver?.mobile || "",
          oStatus: v.oStatus ? v.oStatus : "Offline",
        };
      });
      setVehicles(mapped);
      if (vehicle) {
        const updated = mapped.find((vv) => vv.vehicleId === vehicle.vehicleId);
        if (updated) {
          setVehicle(updated);
          setSelectedDriver(
            drivers.find((d) => d.value === updated.driverSno) || null
          );
        }
      }
    } catch (err) {
      console.error(err);
      setMessage("❌ Failed to fetch vehicles");
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (drivers.length) fetchVehicles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drivers]);

  useEffect(() => {
    const interval = setInterval(fetchVehicles, POLLING_INTERVAL);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drivers, vehicle]);

  // Searches
  const searchByVehicleId = () => {
    if (!vehicleId.trim()) {
      setMessage("⚠️ Enter Vehicle ID");
      return;
    }
    const found = vehicles.find(
      (v) => v.status === "Active" && v.vehicleId?.toUpperCase() === vehicleId.toUpperCase()
    );
    if (!found) {
      setVehicle(null);
      setSelectedDriver(null);
      setShowModal(false);
      setMessage("❌ Active vehicle not found");
    } else {
      handleVehicleClick(found.vehicleId, true);
    }
  };

  const searchByDriverId = () => {
    if (!driverId.trim()) {
      setMessage("⚠️ Enter Driver ID");
      return;
    }
    const found = vehicles.find(
      (v) => v.status === "Active" && v.driverSno === driverId
    );
    if (!found) {
      setVehicle(null);
      setSelectedDriver(null);
      setShowModal(false);
      setMessage("❌ No vehicle assigned to this driver");
    } else {
      handleVehicleClick(found.vehicleId, true);
    }
  };

  // Clear
  const clearVehicleFilter = () => {
    setVehicleId("");
    setVehicle(null);
    setSelectedDriver(null);
    setMessage("");
    setShowModal(false);
  };
  const clearDriverFilter = () => {
    setDriverId("");
    setVehicle(null);
    setSelectedDriver(null);
    setMessage("");
    setShowModal(false);
  };

  const getAssignedDriverIds = () =>
    vehicles
      .filter((v) => v.driverSno && v.driverSno !== "")
      .map((v) => v.driverSno);

  const getAvailableDrivers = () => {
    if (!vehicle) return [];
    const assignedDrivers = getAssignedDriverIds();
    return drivers.filter((d) => {
      if (vehicle.driverSno === d.value) return true;
      return !assignedDrivers.includes(d.value);
    });
  };

  // Load latest vehicle
  const handleVehicleClick = async (vid, openModal = false) => {
    setMessage("");
    try {
      const res = await axios.get(
        "https://aeroviewbackend.dockyardsoftware.com/VehicleDetails/GetVehicleDetails",
        { headers: { "auth-key": authKey } }
      );
      const rawList = res.data?.resultSet || [];
      const latestVehicle = rawList.find((v) => v.vehicleId === vid);
      if (!latestVehicle) {
        setMessage("❌ Vehicle not found");
        return;
      }

      const assignedDriver = drivers.find((d) => d.value === latestVehicle.driverSno) || null;
      const vehicleObj = {
        ...latestVehicle,
        vehicleTypeCode:
          Object.keys(typeMap).find((k) => typeMap[k] === latestVehicle.vehicleType) ||
          latestVehicle.vehicleType,
        driverName: assignedDriver?.label || "",
        driverMobile: assignedDriver?.mobile || "",
        oStatus: latestVehicle.oStatus ? latestVehicle.oStatus : "Offline",
      };

      setVehicle(vehicleObj);
      setSelectedDriver(assignedDriver);
      setMessage(
        vehicleObj.oStatus === "Online"
          ? "⚠️ Vehicle is ONLINE. Cannot assign/unassign driver."
          : "✅ Vehicle loaded. You can assign/unassign driver."
      );

      if (openModal) setShowModal(true);
    } catch (err) {
      console.error(err);
      setMessage("❌ Failed to fetch vehicle status");
    }
  };

  // Update assignment
  const updateDriver = async () => {
    if (!vehicle) return;
    if (vehicle.oStatus === "Online") {
      alert("❌ Cannot assign or unassign driver. Vehicle is currently ONLINE.");
      return;
    }
    if (vehicle.status !== "Active") {
      setMessage("❌ Cannot assign driver to inactive vehicles");
      return;
    }

    setLoading(true);
    setMessage("");

    const payload = [
      {
        vehicleId: vehicle.vehicleId,
        vehicleType: vehicleTypeCodeMap[vehicle.vehicleType] || vehicle.vehicleType,
        weightCat: vehicle.weightCat,
        driverSno: selectedDriver?.value || "",
        status: statusCodeMap[vehicle.status] || vehicle.status,
        bStatus: bookingStatusCodeMap[vehicle.bStatus] || vehicle.bStatus || "",
        latitude: vehicle.latitude || "0",
        longitude: vehicle.longitude || "0",
        // ensure offline when unassigned
        oStatus: selectedDriver ? (onlineStatusCodeMap[vehicle.oStatus] || "F") : "F",
      },
    ];

    try {
      const res = await axios.post(
        "https://aeroviewbackend.dockyardsoftware.com/VehicleRegister/PostVehicleDetails",
        payload,
        { headers: { "Content-Type": "application/json", "auth-key": authKey } }
      );
      if (res.data.statusCode === 200) {
        setMessage(selectedDriver ? "✅ Driver assigned successfully!" : "✅ Driver unassigned successfully!");
        await fetchVehicles();
        await handleVehicleClick(vehicle.vehicleId, true);
      } else {
        setMessage("❌ Update failed: " + (res.data.result || "Unknown error"));
      }
    } catch (err) {
      console.error(err);
      setMessage("❌ Network or API error");
    } finally {
      setLoading(false);
    }
  };

const handleTypeClick = (code) => {
  if (code === "ALL" || vehicleTypeFilter === code) {
    setVehicleTypeFilter("");
    setVehicle(null);
    setSelectedDriver(null);
    setShowModal(false);
  } else {
    setVehicleTypeFilter(code);
    // ⛔ Do NOT load vehicle or open modal
    setVehicle(null);
    setSelectedDriver(null);
    setShowModal(false);
  }
};


  const getVehicleCounts = (code) => {
    const list = code === "ALL" ? vehicles : vehicles.filter((v) => v.vehicleTypeCode === code);
    const total = list.length;
    const active = list.filter((v) => v.status === "Active").length;
    const inactive = list.filter((v) => v.status !== "Active").length;
    const assigned = list.filter((v) => v.driverSno).length;
    return { total, active, inactive, assigned };
  };

  const filteredVehicles = vehicleTypeFilter
    ? vehicles.filter((v) => v.vehicleTypeCode === vehicleTypeFilter && v.status === "Active")
    : vehicles.filter((v) => v.status === "Active");

  const closeModal = () => setShowModal(false);

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      <AdminHeader sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className={`flex-1 transition-all duration-300 p-4 md:p-8 mt-20 md:mt-6 ${sidebarOpen ? "md:ml-64" : "md:ml-20"}`}>
        
        {/* Back to Dashboard Button - Responsive & Professional */}
        <div className="max-w-6xl mx-auto mb-6">
          <button
            onClick={() => navigate("/admin/dashboard")}
            className="group flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl shadow-sm hover:shadow-md hover:border-blue-300 hover:text-blue-600 transition-all duration-200 active:scale-95 w-full sm:w-auto justify-center sm:justify-start"
          >
            <FaArrowLeft className="group-hover:-translate-x-1 transition-transform duration-200" />
            <span className="font-semibold text-sm">Back to Dashboard</span>
          </button>
        </div>

        <div className="max-w-6xl mx-auto bg-gray-200/30 backdrop-blur-md border border-white/20 rounded-3xl p-8 shadow-xl hover:scale-[1.02] transition-all">

          {/* Heading */}
          <h2 className="text-3xl font-bold text-center mb-6 flex items-center justify-center gap-3">
            <span className="p-2 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 text-white shadow">
              <FaThLarge />
            </span>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500">
              Assign / Unassign Driver
            </span>
            <span className="p-2 rounded-full bg-gradient-to-br from-green-400 to-teal-500 text-white shadow">
              <FaTruck />
            </span>
          </h2>

          {/* Vehicle ID input (inline search + clear) */}
          <div className="relative mb-4">
            <input
              type="text"
              className="w-full border rounded-lg p-2 pr-28 bg-white/50"
              placeholder="Enter Vehicle ID"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") searchByVehicleId(); }}
            />
            {vehicleId && <FaTimes className="absolute right-24 top-2.5 text-gray-500 cursor-pointer" onClick={clearVehicleFilter} />}
            <button className="absolute right-1 top-1/2 transform -translate-y-1/2 bg-blue-600 text-white px-4 py-1 rounded-lg hover:bg-blue-700" onClick={searchByVehicleId}>Search</button>
          </div>

          {/* Driver ID input */}
          <div className="relative mb-4">
            <input
              type="text"
              className="w-full border rounded-lg p-2 pr-28 bg-white/50"
              placeholder="Enter Driver ID"
              value={driverId}
              onChange={(e) => setDriverId(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") searchByDriverId(); }}
            />
            {driverId && <FaTimes className="absolute right-24 top-2.5 text-gray-500 cursor-pointer" onClick={clearDriverFilter} />}
            <button className="absolute right-1 top-1/2 transform -translate-y-1/2 bg-green-600 text-white px-4 py-1 rounded-lg hover:bg-green-700" onClick={searchByDriverId}>Search</button>
          </div>

          {/* Vehicle type buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mb-4">
            <VehicleTypeButton code="ALL" label="All Vehicles" icon={typeIcons.ALL} counts={getVehicleCounts("ALL")} active={vehicleTypeFilter === ""} onClick={() => handleTypeClick("ALL")} />
            {Object.entries(typeMap).map(([code, name]) => (
              <VehicleTypeButton key={code} code={code} label={name} icon={typeIcons[code]} counts={getVehicleCounts(code)} active={vehicleTypeFilter === code} onClick={() => handleTypeClick(code)} />
            ))}
          </div>

          {/* Refresh */}
          <div className="flex justify-center mb-4">
            <button className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-lg shadow-md hover:bg-blue-700 transition" onClick={fetchVehicles}>🔄 Refresh Vehicles</button>
          </div>

          {/* Alert */}
          <div className="text-center mb-4">
            <p className="text-sm text-yellow-800 bg-yellow-100 px-4 py-2 rounded-lg inline-block shadow">
              ⚠️ Please refresh before assigning drivers and verify the vehicle's online status.
            </p>
          </div>

          {message && <p className={`text-sm mb-4 ${message.startsWith("✅") ? "text-green-600" : "text-red-600"}`}>{message}</p>}

          {/* Vehicle list */}
          {fetching ? (
            <p className="text-center text-gray-500">Loading vehicles...</p>
          ) : filteredVehicles.length > 0 ? (
            <div className="space-y-2 mb-4 max-h-80 overflow-y-auto border p-2 rounded-lg">
              {filteredVehicles.slice(0, 10).map((v) => (
                <div
                  key={v.vehicleId}
                  className="p-3 border rounded-lg hover:bg-gray-50 cursor-pointer flex justify-between items-center"
                  onClick={() => handleVehicleClick(v.vehicleId, true)}
                >
                  <div className="flex items-center space-x-2">
                    <div className="text-lg">{typeIcons[v.vehicleTypeCode]}</div>
                    <div className="flex flex-col">
                      <span className="font-semibold text-gray-700">{v.vehicleId}</span>
                      <span className="text-gray-500">{v.vehicleType} - {v.weightCat}</span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end">
                    {v.driverSno ? (
                      <>
                        <span className={`font-semibold ${v.oStatus === "Online" ? "text-red-600" : "text-green-600"}`}>
                          {v.oStatus === "Online" ? "Online Assigned" : "Assigned"}
                        </span>
                        <span className="text-gray-700">{v.driverName} - {v.driverMobile}</span>
                      </>
                    ) : (
                      <span className="font-semibold text-red-600">Not Assigned</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500">No ACTIVE vehicles found</p>
          )}

          {/* Centered Modal (Option A) */}
          {showModal && (
            <>
              {/* overlay */}
              <div className="fixed inset-0 z-40 bg-black/40" onClick={closeModal} />
              <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
                <div className="max-w-2xl w-full bg-white rounded-2xl shadow-xl border p-6 relative">
                  <button className="absolute right-4 top-4 text-gray-600 hover:text-gray-800" onClick={closeModal} aria-label="Close">
                    <FaWindowClose size={20} />
                  </button>

                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                      {typeIcons[vehicle?.vehicleTypeCode || "ALL"]}
                    </div>
                    <div>
                      <div className="text-sm text-gray-500">Vehicle</div>
                      <div className="text-xl font-semibold">{vehicle?.vehicleId || "-"}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                    <div>
                      <div className="text-xs text-gray-500">Type</div>
                      <div className="font-semibold">{vehicle?.vehicleType || "-"}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Weight</div>
                      <div className="font-semibold">{vehicle?.weightCat || "-"}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Status</div>
                      <div className="font-semibold">{vehicle?.status || "-"}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Online Status</div>
                      <div className="font-semibold">{vehicle?.oStatus || "Offline"}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Driver</div>
                      <div className="font-semibold">{vehicle?.driverName || "-"}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Driver Mobile</div>
                      <div className="font-semibold">{vehicle?.driverMobile || "-"}</div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="text-xs text-gray-500 mb-2">Assign / Unassign Driver</div>
                    <Select
                      options={[{ value: "", label: "-- Unassign Driver --" }, ...getAvailableDrivers()]}
                      value={selectedDriver || { value: "", label: "-- Unassign Driver --" }}
                      onChange={setSelectedDriver}
                      isDisabled={vehicle?.oStatus === "Online"}
                    />
                    {vehicle?.oStatus === "Online" && (
                      <p className="text-red-600 text-sm mt-2">Cannot assign or unassign while vehicle is ONLINE.</p>
                    )}
                    <button
                      className="mt-3 w-full bg-green-600 text-white py-2 rounded-lg shadow-lg hover:bg-green-700 disabled:opacity-60"
                      onClick={updateDriver}
                      disabled={loading || vehicle?.oStatus === "Online"}
                    >
                      {loading ? "Updating..." : "Update Driver Assignment"}
                    </button>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200" onClick={closeModal}>Close</button>
                  </div>
                </div>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
};

// VEHICLE TYPE BUTTON COMPONENT
const VehicleTypeButton = ({ code, label, icon, counts, active, onClick }) => {
  const colorMap = {
    ALL: "bg-gray-200 text-gray-900",
    C: "bg-blue-200 text-blue-900",
    F: "bg-yellow-200 text-yellow-900",
    V: "bg-teal-200 text-teal-900",
    L: "bg-red-200 text-red-900",
    S: "bg-purple-200 text-purple-900",
    CA: "bg-indigo-200 text-indigo-900",
    B: "bg-green-200 text-green-900",
    CH: "bg-orange-200 text-orange-900",
  };

  const activeClass = active ? "bg-blue-600 text-white" : colorMap[code] || "bg-gray-200 text-gray-900";

  return (
    <button
      onClick={onClick}
      className={`p-4 rounded-xl shadow-md flex flex-col items-center justify-center text-center transition transform hover:scale-105 ${activeClass}`}
    >
      <div className="mb-2">{icon}</div>
      <span className="font-semibold">{label}</span>
      <div className="text-xs mt-1">
        Total: {counts.total} | <span className="text-green-600">Active: {counts.active}</span> | <span className="text-red-600">Inactive: {counts.inactive}</span>
      </div>
    </button>
  );
};

export default AdminVehicleAssign;
