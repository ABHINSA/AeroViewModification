import React, { useState } from "react";
import {
  Calendar,
  Clock,
  Truck,
  Package,
  MoreVertical,
  Edit2,
  Trash2,
  Plus,
} from "lucide-react";
import ResourceAssignmentModal from "./ResourceAssignmentModal";
import { useScheduledBookings } from "../hooks/useScheduledBookings";

const ScheduledBookingCard = ({ booking, onUpdate, onDelete }) => {
  const [showMenu, setShowMenu] = useState(false);
  const [showResourceModal, setShowResourceModal] = useState(false);
  const { removeResource, cancel } = useScheduledBookings();

  const statusColors = {
    Scheduled: "bg-blue-100 text-blue-800 border-blue-300",
    "In-Progress": "bg-green-100 text-green-800 border-green-300",
    Completed: "bg-gray-100 text-gray-800 border-gray-300",
    Cancelled: "bg-red-100 text-red-800 border-red-300",
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "Scheduled":
        return "🗓️";
      case "In-Progress":
        return "⏳";
      case "Completed":
        return "✅";
      case "Cancelled":
        return "❌";
      default:
        return "📌";
    }
  };

  const handleDeleteResource = (resourceId) => {
    removeResource(resourceId);
  };

  const handleCancelBooking = async () => {
    if (window.confirm("Are you sure you want to cancel this booking?")) {
      try {
        await cancel(booking.scheduledBookingId);
        setShowMenu(false);
      } catch (error) {
        console.error("Failed to cancel booking:", error);
      }
    }
  };

  const calculateDuration = () => {
    const [sh, sm] = booking.startTime.split(":").map(Number);
    const [eh, em] = booking.endTime.split(":").map(Number);
    const hours = eh - sh;
    const mins = em - sm;
    return `${hours}h ${Math.abs(mins)}m`;
  };

  return (
    <>
      <div className="bg-white rounded-lg md:rounded-2xl border-2 border-gray-200 shadow-md hover:shadow-lg transition-all overflow-hidden">
        {/* Header with Status */}
        <div className="bg-gradient-to-r from-blue-50 to-gray-50 px-3 sm:px-4 md:px-6 py-3 sm:py-4 md:py-5 flex justify-between items-start gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 xs:gap-3 mb-2">
              <Truck size={20} className="text-blue-600 flex-shrink-0" />
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg md:text-xl font-bold text-gray-900 truncate">
                  {booking.vehicleName || booking.vehicleId}
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 truncate">ID: {booking.scheduledBookingId}</p>
              </div>
            </div>
            <span
              className={`inline-block px-2.5 xs:px-3 py-0.5 xs:py-1 rounded-full text-xs sm:text-sm font-semibold border ${
                statusColors[booking.status] || statusColors.Scheduled
              }`}
            >
              {getStatusIcon(booking.status)} {booking.status}
            </span>
          </div>

          {/* Menu Button */}
          <div className="relative flex-shrink-0">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-1.5 xs:p-2 hover:bg-gray-200 rounded-full transition"
              title="More options"
            >
              <MoreVertical size={18} className="text-gray-600" />
            </button>
            {showMenu && (
              <div className="absolute right-0 mt-1 xs:mt-2 w-40 xs:w-48 bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden z-20 text-xs xs:text-sm">
                <button
                  onClick={() => {
                    setShowResourceModal(true);
                    setShowMenu(false);
                  }}
                  className="w-full text-left px-3 xs:px-4 py-2 xs:py-3 hover:bg-gray-50 flex items-center gap-2 text-gray-700 border-b"
                >
                  <Plus size={14} className="flex-shrink-0" /> Add Resource
                </button>
                <button
                  onClick={() => {
                    setShowMenu(false);
                  }}
                  className="w-full text-left px-3 xs:px-4 py-2 xs:py-3 hover:bg-gray-50 flex items-center gap-2 text-gray-700 border-b"
                >
                  <Edit2 size={14} className="flex-shrink-0" /> Edit
                </button>
                <button
                  onClick={handleCancelBooking}
                  className="w-full text-left px-3 xs:px-4 py-2 xs:py-3 hover:bg-red-50 flex items-center gap-2 text-red-600"
                >
                  <Trash2 size={14} className="flex-shrink-0" /> Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Booking Details */}
        <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 md:py-5 space-y-3 sm:space-y-4">
          {/* Date and Time - Responsive Grid */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 md:gap-4">
            <div className="bg-gray-50 rounded-lg p-2 xs:p-3 md:p-4">
              <p className="text-xs text-gray-600 font-semibold flex items-center gap-1">
                <Calendar size={12} /> DATE
              </p>
              <p className="text-xs xs:text-sm md:text-base font-bold text-gray-900 mt-1 truncate">{booking.bookedDate}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-2 xs:p-3 md:p-4">
              <p className="text-xs text-gray-600 font-semibold flex items-center gap-1">
                <Clock size={12} /> TIME
              </p>
              <p className="text-xs xs:text-sm md:text-base font-bold text-gray-900 mt-1 truncate">
                {booking.startTime} - {booking.endTime}
              </p>
            </div>
            <div className="bg-blue-50 rounded-lg p-2 xs:p-3 md:p-4">
              <p className="text-xs text-blue-600 font-semibold">DUR.</p>
              <p className="text-xs xs:text-sm md:text-base font-bold text-blue-900 mt-1 truncate">{calculateDuration()}</p>
            </div>
          </div>

          {/* Notes */}
          {booking.notes && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-2 xs:p-3 md:p-4">
              <p className="text-xs text-yellow-600 font-semibold">NOTES</p>
              <p className="text-xs xs:text-sm text-yellow-900 mt-1 line-clamp-2">{booking.notes}</p>
            </div>
          )}

          {/* Resources Section */}
          <div>
            <div className="flex items-center justify-between mb-2 xs:mb-3">
              <h4 className="font-semibold text-gray-900 flex items-center gap-2 text-xs xs:text-sm md:text-base">
                <Package size={14} className="text-blue-600 flex-shrink-0" />
                Resources ({booking.resources?.length || 0})
              </h4>
              {booking.status === "Scheduled" && (
                <button
                  onClick={() => setShowResourceModal(true)}
                  className="text-blue-600 hover:text-blue-700 font-semibold text-xs flex items-center gap-1"
                >
                  <Plus size={12} /> Add
                </button>
              )}
            </div>

            {booking.resources && booking.resources.length > 0 ? (
              <div className="space-y-1.5 xs:space-y-2">
                {booking.resources.map((resource) => (
                  <div
                    key={resource.resourceId}
                    className="flex items-center justify-between bg-gray-50 rounded-lg p-2 xs:p-3 border border-gray-200 text-xs xs:text-sm"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate">
                        {resource.name}
                      </p>
                      <p className="text-gray-600 truncate">
                        {resource.type} • {resource.startTime} - {resource.endTime}
                      </p>
                    </div>
                    {booking.status === "Scheduled" && (
                      <button
                        onClick={() => handleDeleteResource(resource.resourceId)}
                        className="p-1 xs:p-1.5 hover:bg-red-100 rounded transition text-red-600 flex-shrink-0 ml-1"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-xs italic">No resources assigned yet</p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-3 sm:px-4 md:px-6 py-2 xs:py-3 md:py-4 border-t border-gray-200 text-xs text-gray-600 flex flex-col xs:flex-row xs:justify-between gap-1 xs:gap-2">
          <span className="truncate">Created: {new Date(booking.createdAt).toLocaleDateString()}</span>
          <span className="truncate">Updated: {new Date(booking.updatedAt).toLocaleDateString()}</span>
        </div>
      </div>

      {/* Resource Assignment Modal */}
      <ResourceAssignmentModal
        isOpen={showResourceModal}
        booking={booking}
        onClose={() => setShowResourceModal(false)}
      />
    </>
  );
};

export default ScheduledBookingCard;
