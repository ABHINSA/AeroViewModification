import React, { useState, useEffect } from "react";
import {
  Calendar,
  Grid,
  List,
  Search,
  Filter,
  Loader,
} from "lucide-react";
import { useScheduledBookings } from "../hooks/useScheduledBookings";
import ScheduledBookingCard from "./ScheduledBookingCard";

const ScheduledBookingList = () => {
  const { bookings, loadBookings, loading } = useScheduledBookings();
  const [viewMode, setViewMode] = useState("grid");
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("date-desc");

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const filteredBookings = bookings
    .filter((b) => {
      const matchStatus = statusFilter === "All" || b.status === statusFilter;
      const matchSearch =
        b.vehicleName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.scheduledBookingId.toLowerCase().includes(searchQuery.toLowerCase());
      return matchStatus && matchSearch;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "date-asc":
          return new Date(a.bookedDate) - new Date(b.bookedDate);
        case "date-desc":
          return new Date(b.bookedDate) - new Date(a.bookedDate);
        case "name":
          return a.vehicleName.localeCompare(b.vehicleName);
        default:
          return 0;
      }
    });

  const statuses = ["All", "Scheduled", "In-Progress", "Completed", "Cancelled"];

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-700 rounded-lg md:rounded-2xl p-4 sm:p-6 md:p-8 text-white">
        <div className="flex items-center gap-2 sm:gap-3">
          <Calendar size={28} className="flex-shrink-0" />
          <div>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold">Scheduled Bookings</h2>
            <p className="text-xs sm:text-sm md:text-base text-blue-100">View and manage your vehicle bookings</p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="space-y-3 md:space-y-4">
        {/* Search and View Toggle */}
        <div className="flex flex-col xs:flex-row gap-2 md:gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 xs:top-3 md:top-3.5 text-gray-400 flex-shrink-0" size={18} />
            <input
              type="text"
              placeholder="Search by vehicle or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-3 xs:pl-12 xs:pr-4 py-2 xs:py-3 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none text-sm xs:text-base"
            />
          </div>

          <div className="flex gap-1.5 xs:gap-2">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-2 xs:p-2.5 rounded-lg transition flex-shrink-0 ${
                viewMode === "grid"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
              title="Grid view"
            >
              <Grid size={18} />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-2 xs:p-2.5 rounded-lg transition flex-shrink-0 ${
                viewMode === "list"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
              title="List view"
            >
              <List size={18} />
            </button>
          </div>
        </div>

        {/* Filters - Mobile Responsive */}
        <div className="space-y-3 md:space-y-4">
          <div>
            <label className="block text-xs xs:text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
              <Filter size={14} /> Status
            </label>
            <div className="flex flex-wrap gap-1.5 xs:gap-2">
              {statuses.map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-2.5 xs:px-3 md:px-4 py-1.5 xs:py-2 text-xs xs:text-sm rounded-lg font-medium transition whitespace-nowrap ${
                    statusFilter === status
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs xs:text-sm font-semibold text-gray-700 mb-2">
              Sort By
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full xs:w-auto px-3 xs:px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none text-sm xs:text-base"
            >
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="name">Vehicle Name (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between bg-blue-50 rounded-lg p-3 xs:p-4 border border-blue-200">
          <p className="text-blue-900 font-semibold text-xs xs:text-sm md:text-base">
            {filteredBookings.length} booking{filteredBookings.length !== 1 ? "s" : ""} found
          </p>
          {statusFilter !== "All" && (
            <button
              onClick={() => setStatusFilter("All")}
              className="text-blue-600 hover:text-blue-700 font-semibold text-xs xs:text-sm"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Bookings Display */}
      {loading ? (
        <div className="flex items-center justify-center py-12 md:py-16">
          <div className="text-center">
            <Loader className="mx-auto text-blue-600 animate-spin mb-4" size={40} />
            <p className="text-gray-600 text-sm md:text-base">Loading bookings...</p>
          </div>
        </div>
      ) : filteredBookings.length > 0 ? (
        <div
          className={
            viewMode === "grid"
              ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 md:gap-6"
              : "space-y-3 md:space-y-4"
          }
        >
          {filteredBookings.map((booking) => (
            <ScheduledBookingCard key={booking.scheduledBookingId} booking={booking} />
          ))}
        </div>
      ) : (
        <div className="text-center py-12 md:py-16 bg-white rounded-lg md:rounded-xl">
          <div className="bg-gray-50 rounded-full w-16 h-16 xs:w-20 xs:h-20 flex items-center justify-center mx-auto mb-4">
            <Calendar className="text-gray-400" size={32} />
          </div>
          <p className="text-gray-600 text-base xs:text-lg font-semibold">No bookings found</p>
          <p className="text-gray-500 text-xs xs:text-sm mt-1">Create your first scheduled booking to get started</p>
        </div>
      )}
    </div>
  );
};

export default ScheduledBookingList;
