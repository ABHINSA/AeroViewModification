// src/pages/AdminVehicles.jsx
import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { getAllVehicles } from "../services/vehicleService";
import AdminHeader from "../components/AdminHeader";
import VehicleRegister from "./VehicleRegister";
import VehicleUpdate from "./VehicleUpdate";
import { FaCar } from "react-icons/fa";
import { X } from "lucide-react";


// Helper Components for consistency with AdminUsers
const FilterInput = ({ value, onChange, placeholder }) => (
  <div className="relative">
    <input
      type="text"
      placeholder={placeholder}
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

const FilterSelect = ({ value, onChange, options, placeholder }) => (
  <div className="relative">
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full p-2 pr-8 border rounded shadow-sm appearance-none bg-white"
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt} value={opt}>{opt}</option>
      ))}
    </select>
    {/* Show Dropdown Arrow if no value */}
    {!value && (
      <div className="absolute right-3 top-3 pointer-events-none text-gray-400">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
      </div>
    )}
    {/* Show Clear X if value exists */}
    {value && (
      <X
        size={18}
        className="absolute right-2 top-2.5 cursor-pointer text-gray-500 hover:text-red-600"
        onClick={() => onChange("")}
      />
    )}
  </div>
);

const AdminVehicles = () => {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const handleClearFilters = () => {
    setSearchQuery("");
    setVehicleTypeFilter("");
    setStatusFilter("");
  };

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 10;

  const navigate = useNavigate();
  const { authKey } = useSelector((state) => state.auth);

  // Fetch Vehicles
  const fetchVehicles = useCallback(async () => {
    try {
      const data = await getAllVehicles(authKey);
      setVehicles(Array.isArray(data) ? data : []);
    } catch (err) {
      setError("❌ Failed to load vehicle data.");
    } finally {
      setLoading(false);
    }
  }, [authKey]);

  useEffect(() => {
    if (authKey) fetchVehicles();
  }, [authKey, fetchVehicles]);

  // Proper Emoji Icons
  const vehicleTypeMeta = {
    Car: { emoji: "🚗", color: "bg-blue-100 text-blue-700 border-blue-600" },
    Forklift: { emoji: "🏗️", color: "bg-yellow-100 text-yellow-700 border-yellow-600" },
    Van: { emoji: "🚐", color: "bg-green-100 text-green-700 border-green-600" },
    Lorry: { emoji: "🚚", color: "bg-orange-100 text-orange-700 border-orange-600" },
    SUV: { emoji: "🚙", color: "bg-purple-100 text-purple-700 border-purple-600" },
    Cab: { emoji: "🚕", color: "bg-indigo-100 text-indigo-700 border-indigo-600" },
    Bus: { emoji: "🚌", color: "bg-red-100 text-red-700 border-red-600" },
    "Cherry Picker": { emoji: "🚒", color: "bg-pink-100 text-pink-700 border-pink-600" },
  };

  const vehicleTypes = Object.keys(vehicleTypeMeta);
  const statusOptions = ["Active", "Inactive"];

  const statusColor = (status) =>
    status === "Active"
      ? "bg-green-100 text-green-800"
      : "bg-red-100 text-red-800";

  // Filtering
  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const textMatch =
        (v.vehicleId || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (v.vehicleType || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (v.driverSno || "").toLowerCase().includes(searchQuery.toLowerCase());

      const typeMatch =
        vehicleTypeFilter === "" || v.vehicleType === vehicleTypeFilter;

      const statusMatch =
        statusFilter === "" || v.status === statusFilter;

      return textMatch && typeMatch && statusMatch;
    });
  }, [vehicles, searchQuery, vehicleTypeFilter, statusFilter]);

  useEffect(() => setCurrentPage(1), [
    searchQuery,
    vehicleTypeFilter,
    statusFilter,
  ]);

  const indexOfLastRecord = currentPage * recordsPerPage;
  const indexOfFirstRecord = indexOfLastRecord - recordsPerPage;
  const currentRecords = filteredVehicles.slice(
    indexOfFirstRecord,
    indexOfLastRecord
  );

  const totalPages = Math.ceil(filteredVehicles.length / recordsPerPage);

  const handleAddVehicle = () => setIsRegisterModalOpen(true);
  const handleEditVehicle = (vehicleId) => {
    setSelectedVehicleId(vehicleId);
    setIsUpdateModalOpen(true);
  };
  
  // Summary Counts
  const totalCount = vehicles.length;
  const activeCount = vehicles.filter((v) => v.status === "Active").length;
  const inactiveCount = vehicles.filter((v) => v.status === "Inactive").length;

  const typeCounts = useMemo(() => {
    const counts = {};
    vehicles.forEach((v) => {
      const t = v.vehicleType;
      counts[t] = (counts[t] || 0) + 1;
    });
    return counts;
  }, [vehicles]);

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      <AdminHeader sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <main
        className={`flex-1 p-4 md:p-8 mt-20 md:mt-6 transition-all duration-300 ${
          sidebarOpen ? "md:ml-64" : "md:ml-20"
        }`}
      >
        {/* HEADER */}
<div className="flex items-center justify-between mb-6">
  <h2 className="text-2xl font-bold text-blue-900 flex items-center gap-2">
    <FaCar className="text-blue-700" /> {/* Icon before the text */}
    Vehicle Details
  </h2>
  <button
    onClick={handleAddVehicle}
    className="bg-blue-900 hover:bg-blue-800 text-white px-4 py-2 rounded-lg shadow"
  >
    + Add Vehicle
  </button>
</div>

        {/* REGISTER MODAL */}
        <VehicleRegister 
          isOpen={isRegisterModalOpen} 
          onClose={() => setIsRegisterModalOpen(false)} 
          onSuccess={fetchVehicles}
        />

        {/* UPDATE MODAL */}
        <VehicleUpdate
          isOpen={isUpdateModalOpen}
          onClose={() => setIsUpdateModalOpen(false)}
          vehicleId={selectedVehicleId}
          onSuccess={fetchVehicles}
        />

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <SummaryCard title="Total" value={totalCount} color="border-blue-600 text-blue-700" />
          <SummaryCard title="Active" value={activeCount} color="border-green-600 text-green-700" />
          <SummaryCard title="Inactive" value={inactiveCount} color="border-red-600 text-red-700" />
        </div>

        {/* VEHICLE TYPE COUNT CARDS */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {vehicleTypes.map((type) => {
            const meta = vehicleTypeMeta[type];
            return (
              <div
                key={type}
                className={`shadow-md rounded-xl p-4 border-l-4 flex items-center gap-4 ${meta.color}`}
              >
                <div className="w-12 h-12 rounded-full bg-white/70 flex items-center justify-center text-xl">
                  {meta.emoji}
                </div>
                <div>
                  <div className="text-md font-semibold">{type}</div>
                  <div className="text-2xl font-bold">
                    {typeCounts[type] || 0}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* FILTERS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <FilterInput 
            value={searchQuery} 
            onChange={setSearchQuery} 
            placeholder="Search by Vehicle ID" 
          />
          <FilterSelect 
            value={vehicleTypeFilter} 
            onChange={setVehicleTypeFilter} 
            options={vehicleTypes} 
            placeholder="All Types" 
          />
          <FilterSelect 
            value={statusFilter} 
            onChange={setStatusFilter} 
            options={statusOptions} 
            placeholder="All Status" 
          />

          {/* FILTER SUMMARY & CLEAR BUTTON */}
          <div className="flex items-center justify-between md:col-span-4 mt-2">
             <p className="text-gray-700 font-semibold mb-0">
                Showing {filteredVehicles.length} of {vehicles.length} vehicles
             </p>
             {(searchQuery || vehicleTypeFilter || statusFilter) && (
              <button
                onClick={handleClearFilters}
                className="text-red-600 hover:text-red-800 font-semibold hover:underline text-sm flex items-center gap-1 bg-red-50 px-3 py-1 rounded"
              >
                <X size={16} /> Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* TABLE ON DESKTOP — CARD VIEW ON MOBILE */}
        {loading ? (
          <p>Loading...</p>
        ) : error ? (
          <p className="text-red-600">{error}</p>
        ) : filteredVehicles.length === 0 ? (
          <p>No vehicles found.</p>
        ) : (
          <>
            {/* DESKTOP TABLE */}
            <div className="hidden md:block overflow-x-auto overflow-y-auto max-h-[520px] bg-white border rounded-2xl shadow-lg">
              <table className="min-w-full border-collapse">
                <thead className="bg-blue-900 text-white sticky top-0">
                  <tr>
                    <th className="py-3 px-4 text-left">Vehicle ID</th>
                    <th className="py-3 px-4 text-left">Type</th>
                    <th className="py-3 px-4 text-left">Weight</th>
                    <th className="py-3 px-4 text-left">Driver No</th>
                    <th className="py-3 px-4 text-left">Status</th>
                    <th className="py-3 px-4 text-left">Booking</th>
                    <th className="py-3 px-4 text-left">Lat</th>
                    <th className="py-3 px-4 text-left">Lng</th>
                    <th className="py-3 px-4 text-left">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {currentRecords.map((v) => {
                    const meta = vehicleTypeMeta[v.vehicleType] || {};
                    return (
                      <tr
                        key={v.vehicleId}
                        className="border-t hover:bg-gray-50"
                      >
                        <td className="py-2 px-4">{v.vehicleId}</td>
                        <td className="py-2 px-4 flex items-center gap-2">
                          <span className="text-lg">{meta.emoji}</span>
                          {v.vehicleType}
                        </td>
                        <td className="py-2 px-4">{v.weightCat}</td>
                        <td className="py-2 px-4">{v.driverSno}</td>
                        <td className="py-2 px-4">
                          <span
                            className={`px-2 py-1 rounded-full text-sm font-semibold ${statusColor(
                              v.status
                            )}`}
                          >
                            {v.status}
                          </span>
                        </td>
                        <td className="py-2 px-4">{v.bStatus}</td>
                        <td className="py-2 px-4">{v.latitude}</td>
                        <td className="py-2 px-4">{v.longitude}</td>
                        <td className="py-2 px-4">
                          <button
                            onClick={() => handleEditVehicle(v.vehicleId)}
                            className="bg-green-600 hover:bg-green-500 text-white px-3 py-1 rounded-lg"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* MOBILE CARD VIEW */}
            <div className="md:hidden space-y-4">
              {currentRecords.map((v) => {
                const meta = vehicleTypeMeta[v.vehicleType];
                return (
                  <div
                    key={v.vehicleId}
                    className="bg-white rounded-xl p-4 shadow border"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="text-3xl">{meta.emoji}</div>
                      <div className="font-bold text-lg">{v.vehicleId}</div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <Info label="Type" value={v.vehicleType} />
                      <Info label="Weight" value={v.weightCat} />
                      <Info label="Driver" value={v.driverSno || "-"} />
                      <Info label="Booking" value={v.bStatus} />
                      <Info label="Latitude" value={v.latitude} />
                      <Info label="Longitude" value={v.longitude} />

                      <div className="col-span-2">
                        <span
                          className={`px-2 py-1 rounded-full ${statusColor(
                            v.status
                          )}`}
                        >
                          {v.status}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleEditVehicle(v.vehicleId)}
                      className="mt-3 w-full bg-green-600 text-white py-2 rounded-lg"
                    >
                      Edit
                    </button>
                  </div>
                );
              })}
            </div>

            {/* PAGINATION */}
            <div className="flex justify-center items-center gap-3 mt-4">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => prev - 1)}
                className={`px-4 py-2 rounded-lg text-white ${
                  currentPage === 1
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                Previous
              </button>

              <span>
                Page {currentPage} of {totalPages}
              </span>

              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((prev) => prev + 1)}
                className={`px-4 py-2 rounded-lg text-white ${
                  currentPage === totalPages
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                Next
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

// COMPONENTS
const SummaryCard = ({ title, value, color }) => (
  <div className={`bg-white p-3 rounded-xl shadow border-l-4 ${color}`}>
    <div className="text-sm font-semibold">{title}</div>
    <div className="text-2xl font-bold">{value}</div>
  </div>
);

const Info = ({ label, value }) => (
  <div>
    <p className="text-gray-500">{label}</p>
    <p className="font-semibold">{value}</p>
  </div>
);

export default AdminVehicles;
