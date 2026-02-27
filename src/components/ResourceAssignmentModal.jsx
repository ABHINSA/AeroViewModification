import React, { useState, useEffect } from "react";
import { X, Plus, Clock, Package } from "lucide-react";
import { useScheduledBookings } from "../hooks/useScheduledBookings";

const ResourceAssignmentModal = ({ isOpen, booking, onClose, availableResources }) => {
  const { addResource } = useScheduledBookings();
  const [resourceType, setResourceType] = useState("Trailer");
  const [selectedResource, setSelectedResource] = useState(null);
  const [startTime, setStartTime] = useState(booking?.startTime || "09:00");
  const [endTime, setEndTime] = useState(booking?.endTime || "10:00");
  const [error, setError] = useState("");

  const mockTrailers = [
    { resourceId: "TR001", name: "Trailer-001", type: "Flatbed" },
    { resourceId: "TR002", name: "Trailer-002", type: "Flatbed" },
    { resourceId: "TR003", name: "Trailer-003", type: "Refrigerated" },
  ];

  const mockCranes = [
    { resourceId: "CR001", name: "Crane-001", type: "Mobile" },
    { resourceId: "CR002", name: "Crane-002", type: "Mobile" },
    { resourceId: "CR003", name: "Crane-003", type: "Tower" },
  ];

  const resources = resourceType === "Trailer" ? mockTrailers : mockCranes;

  const validateTimes = () => {
    const [bsh, bsm] = booking?.startTime.split(":").map(Number) || [0, 0];
    const [beh, bem] = booking?.endTime.split(":").map(Number) || [0, 0];
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);

    const bstart = bsh * 60 + bsm;
    const bend = beh * 60 + bem;
    const rstart = sh * 60 + sm;
    const rend = eh * 60 + em;

    if (rstart < bstart || rend > bend) {
      setError("Resource time must be within booking time");
      return false;
    }

    if (rend <= rstart) {
      setError("Resource end time must be after start time");
      return false;
    }

    setError("");
    return true;
  };

  const handleAddResource = () => {
    if (!selectedResource || !validateTimes()) {
      return;
    }

    const newResource = {
      resourceId: selectedResource.resourceId,
      type: resourceType,
      name: selectedResource.name,
      startTime,
      endTime,
    };

    addResource(newResource);
    setSelectedResource(null);
    setStartTime(booking?.startTime || "09:00");
    setEndTime(booking?.endTime || "10:00");
    onClose();
  };

  if (!isOpen || !booking) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end md:items-center justify-center z-50">
      <div className="bg-white w-full md:w-full md:max-w-2xl rounded-t-3xl md:rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 to-blue-700 p-6 flex justify-between items-center sticky top-0 z-10">
          <div>
            <h3 className="text-white text-2xl font-bold flex items-center gap-2">
              <Package size={24} />
              Add Resource
            </h3>
            <p className="text-blue-100 text-sm mt-1">{booking.vehicleName} • {booking.bookedDate}</p>
          </div>
          <button
            onClick={onClose}
            className="bg-white/20 hover:bg-white/30 rounded-full p-2 transition"
          >
            <X size={24} className="text-white" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Booking Info */}
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <p className="text-sm text-gray-600">Booking Duration</p>
            <p className="text-lg font-semibold text-blue-900">
              {booking.startTime} - {booking.endTime}
            </p>
          </div>

          {/* Resource Type Tabs */}
          <div className="flex gap-4">
            {["Trailer", "Crane"].map((type) => (
              <button
                key={type}
                onClick={() => {
                  setResourceType(type);
                  setSelectedResource(null);
                }}
                className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${
                  resourceType === type
                    ? "bg-blue-600 text-white shadow-md"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {type}s
              </button>
            ))}
          </div>

          {/* Resource Selection */}
          <div>
            <label className="block text-gray-700 font-semibold mb-3 flex items-center gap-2">
              <Package size={18} className="text-blue-600" />
              Select {resourceType}
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-40 overflow-y-auto">
              {resources.map((resource) => (
                <div
                  key={resource.resourceId}
                  onClick={() => setSelectedResource(resource)}
                  className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                    selectedResource?.resourceId === resource.resourceId
                      ? "border-blue-600 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <p className="font-semibold text-gray-800">{resource.name}</p>
                  <p className="text-sm text-gray-600">{resource.type}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
              <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={16} />
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          {/* Time Selection */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-700 font-semibold mb-2 flex items-center gap-2">
                <Clock size={16} className="text-blue-600" />
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                min={booking?.startTime}
                max={booking?.endTime}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-2 flex items-center gap-2">
                <Clock size={16} className="text-blue-600" />
                End Time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                min={booking?.startTime}
                max={booking?.endTime}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Duration Display */}
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600">Resource Duration</p>
            <p className="text-lg font-semibold text-gray-900">
              {startTime} - {endTime}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleAddResource}
              disabled={!selectedResource}
              className="flex-1 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 disabled:from-gray-300 disabled:to-gray-200 text-white font-bold py-3 rounded-lg transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
            >
              <Plus size={20} />
              Add Resource
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResourceAssignmentModal;
