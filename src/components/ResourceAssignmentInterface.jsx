import React, { useState, useCallback } from "react";
import { Plus, Trash2, Clock, AlertCircle, CheckCircle } from "lucide-react";

// Resource types and mock data
const RESOURCE_TYPES = ["Trailer", "Crane"];

const AVAILABLE_RESOURCES = {
  Trailer: [
    { id: "TR-001", name: "Trailer A", status: "Available", capacity: "10 Tons" },
    { id: "TR-002", name: "Trailer B", status: "Busy", capacity: "15 Tons" },
    { id: "TR-003", name: "Trailer C", status: "Available", capacity: "10 Tons" },
  ],
  Crane: [
    { id: "CR-001", name: "Crane A", status: "Available", capacity: "5 Tons" },
    { id: "CR-002", name: "Crane B", status: "Busy", capacity: "10 Tons" },
    { id: "CR-003", name: "Crane C", status: "Available", capacity: "5 Tons" },
  ],
};

const ResourceAssignmentInterface = ({ bookingData, onSubmit }) => {
  const [assignedResources, setAssignedResources] = useState([]);
  const [selectedResourceType, setSelectedResourceType] = useState("");
  const [selectedResource, setSelectedResource] = useState("");
  const [resourceStartTime, setResourceStartTime] = useState(bookingData.startTime);
  const [resourceEndTime, setResourceEndTime] = useState(bookingData.endTime);
  const [timeError, setTimeError] = useState("");

  // Validate resource times
  const validateResourceTimes = useCallback(() => {
    const [startHour, startMin] = resourceStartTime.split(":").map(Number);
    const [endHour, endMin] = resourceEndTime.split(":").map(Number);
    const [bookStartHour, bookStartMin] = bookingData.startTime.split(":").map(Number);
    const [bookEndHour, bookEndMin] = bookingData.endTime.split(":").map(Number);

    const startTotalMin = startHour * 60 + startMin;
    const endTotalMin = endHour * 60 + endMin;
    const bookStartTotalMin = bookStartHour * 60 + bookStartMin;
    const bookEndTotalMin = bookEndHour * 60 + bookEndMin;

    // Check if resource time is within booking time
    if (startTotalMin < bookStartTotalMin || endTotalMin > bookEndTotalMin) {
      setTimeError("Resource time must be within booking time range");
      return false;
    }

    // Check if end time is after start time
    if (endTotalMin <= startTotalMin) {
      setTimeError("Resource end time must be after start time");
      return false;
    }

    setTimeError("");
    return true;
  }, [resourceStartTime, resourceEndTime, bookingData.startTime, bookingData.endTime]);

  const handleAddResource = () => {
    if (!selectedResourceType || !selectedResource) {
      setTimeError("Please select resource type and resource");
      return;
    }

    if (!validateResourceTimes()) {
      return;
    }

    const resource = AVAILABLE_RESOURCES[selectedResourceType].find(
      (r) => r.id === selectedResource
    );

    const newAssignment = {
      id: `${Date.now()}`,
      type: selectedResourceType,
      resource: resource,
      startTime: resourceStartTime,
      endTime: resourceEndTime,
    };

    setAssignedResources([...assignedResources, newAssignment]);

    // Reset form
    setSelectedResourceType("");
    setSelectedResource("");
    setResourceStartTime(bookingData.startTime);
    setResourceEndTime(bookingData.endTime);
    setTimeError("");
  };

  const handleRemoveResource = (id) => {
    setAssignedResources(assignedResources.filter((r) => r.id !== id));
  };

  const handleSubmitWithResources = async () => {
    const bookingWithResources = {
      ...bookingData,
      resources: assignedResources,
    };
    await onSubmit(bookingWithResources);
  };

  return (
    <div className="w-full bg-white rounded-xl md:rounded-2xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-700 p-4 sm:p-6 md:p-8">
        <h2 className="text-white text-xl sm:text-2xl md:text-3xl font-bold mb-2">
          Assign Resources
        </h2>
        <p className="text-blue-100 text-sm sm:text-base">
          Add resources (Trailer, Crane, etc.) to your booking
        </p>
        <p className="text-yellow-200 text-xs sm:text-sm mt-2 font-semibold">
          ⚠️ You must add at least one resource to continue
        </p>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-6 md:p-8 space-y-6">
        {/* Booking Details Summary */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 sm:p-5">
          <h3 className="text-gray-800 font-bold text-sm sm:text-base mb-3">
            Booking Details
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
            <div>
              <p className="text-gray-600">Vehicle</p>
              <p className="font-semibold text-gray-800">{bookingData.vehicleId}</p>
            </div>
            <div>
              <p className="text-gray-600">Date</p>
              <p className="font-semibold text-gray-800">{bookingData.bookedDate}</p>
            </div>
            <div>
              <p className="text-gray-600">Time</p>
              <p className="font-semibold text-gray-800">
                {bookingData.startTime} - {bookingData.endTime}
              </p>
            </div>
            <div>
              <p className="text-gray-600">Work Area</p>
              <p className="font-semibold text-gray-800">{bookingData.workArea}</p>
            </div>
            <div>
              <p className="text-gray-600">Priority</p>
              <p
                className={`font-semibold text-white px-2 py-0.5 rounded text-xs w-fit ${
                  bookingData.priority === "high"
                    ? "bg-red-600"
                    : bookingData.priority === "moderate"
                    ? "bg-yellow-500"
                    : "bg-green-600"
                }`}
              >
                {bookingData.priority.charAt(0).toUpperCase() + bookingData.priority.slice(1)}
              </p>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {timeError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 sm:p-4 flex items-start gap-3">
            <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
            <p className="text-red-700 text-xs sm:text-sm">{timeError}</p>
          </div>
        )}

        {/* Add Resource Section */}
        <div className="border-2 border-gray-300 rounded-lg p-4 sm:p-5 space-y-4">
          <h3 className="text-gray-800 font-bold text-sm sm:text-base">Add New Resource</h3>

          {/* Resource Type Selection */}
          <div>
            <label className="block text-gray-700 font-semibold mb-2 text-sm sm:text-base">
              Resource Type
            </label>
            <div className="flex gap-2 sm:gap-3">
              {RESOURCE_TYPES.map((type) => (
                <button
                  key={type}
                  onClick={() => {
                    setSelectedResourceType(type);
                    setSelectedResource("");
                  }}
                  className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg font-medium text-sm transition ${
                    selectedResourceType === type
                      ? "bg-blue-600 text-white"
                      : "bg-gray-200 text-gray-800 hover:bg-gray-300"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Resource Selection */}
          {selectedResourceType && (
            <div>
              <label className="block text-gray-700 font-semibold mb-2 text-sm sm:text-base">
                Select {selectedResourceType}
              </label>
              <div className="space-y-2">
                {AVAILABLE_RESOURCES[selectedResourceType].map((resource) => (
                  <button
                    key={resource.id}
                    onClick={() => setSelectedResource(resource.id)}
                    disabled={resource.status === "Busy"}
                    className={`w-full p-3 rounded-lg border-2 text-left transition ${
                      selectedResource === resource.id
                        ? "border-blue-600 bg-blue-50"
                        : resource.status === "Busy"
                        ? "border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-gray-800 text-sm">
                          {resource.name}
                        </p>
                        <p className="text-xs text-gray-600">{resource.capacity}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {resource.status === "Available" ? (
                          <CheckCircle size={20} className="text-green-600" />
                        ) : (
                          <AlertCircle size={20} className="text-red-600" />
                        )}
                        <span
                          className={`text-xs font-semibold ${
                            resource.status === "Available"
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          {resource.status}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Time Selection */}
          {selectedResource && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-700 font-semibold mb-2 text-xs sm:text-sm">
                  Start Time
                </label>
                <input
                  type="time"
                  value={resourceStartTime}
                  onChange={(e) => setResourceStartTime(e.target.value)}
                  min={bookingData.startTime}
                  max={bookingData.endTime}
                  className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-gray-700 font-semibold mb-2 text-xs sm:text-sm">
                  End Time
                </label>
                <input
                  type="time"
                  value={resourceEndTime}
                  onChange={(e) => setResourceEndTime(e.target.value)}
                  min={bookingData.startTime}
                  max={bookingData.endTime}
                  className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none text-sm"
                />
              </div>
            </div>
          )}

          {/* Add Resource Button */}
          <button
            onClick={handleAddResource}
            disabled={!selectedResource}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-2 sm:py-2.5 rounded-lg transition flex items-center justify-center gap-2 text-sm sm:text-base"
          >
            <Plus size={20} />
            Add Resource
          </button>
        </div>

        {/* Assigned Resources List */}
        {assignedResources.length > 0 && (
          <div className="space-y-3 sm:space-y-4">
            <h3 className="text-gray-800 font-bold text-sm sm:text-base">
              Assigned Resources ({assignedResources.length})
            </h3>
            <div className="space-y-2">
              {assignedResources.map((assignment) => (
                <div
                  key={assignment.id}
                  className="bg-green-50 border border-green-300 rounded-lg p-3 sm:p-4 flex items-center justify-between"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle size={18} className="text-green-600" />
                      <p className="font-semibold text-gray-800 text-sm">
                        {assignment.resource.name}
                      </p>
                      <span className="text-xs bg-green-200 text-green-800 px-2 py-0.5 rounded">
                        {assignment.type}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-600 ml-6">
                      <Clock size={14} />
                      <span>
                        {assignment.startTime} - {assignment.endTime}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveResource(assignment.id)}
                    className="p-2 hover:bg-red-100 rounded-lg transition ml-2"
                  >
                    <Trash2 size={18} className="text-red-600" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Button */}
        <div className="pt-4 border-t border-gray-200">
          <button
            onClick={handleSubmitWithResources}
            disabled={assignedResources.length === 0}
            className="w-full bg-gradient-to-r from-blue-900 to-blue-700 hover:from-blue-800 hover:to-blue-600 disabled:from-gray-400 disabled:to-gray-300 text-white font-bold py-2.5 sm:py-3 rounded-lg transition text-sm sm:text-base"
          >
            {assignedResources.length === 0 ? "Add Resources to Continue" : "Save & Complete Booking"}
          </button>
        </div>

        {/* Info Note */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4 text-xs sm:text-sm text-gray-700">
          <p>
            <strong>Note:</strong> You can add multiple resources to the same booking. Resource times
            must fall within the booking's start and end times.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ResourceAssignmentInterface;
