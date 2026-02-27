import React, { useState, useCallback, useEffect } from "react";
import { useSelector } from "react-redux";
import { Calendar, Clock, Truck, ArrowRight, AlertCircle, User } from "lucide-react";
import { useScheduledBookings } from "../hooks/useScheduledBookings";
import ResourceAssignmentInterface from "./ResourceAssignmentInterface";

// Vehicle type icons (matching EmployeeDashboard)
import CarIcon from "../assets/car.png";
import VanIcon from "../assets/van.png";
import BusIcon from "../assets/bus.png";
import SuvIcon from "../assets/suv.png";
import CabIcon from "../assets/cab.png";
import ForkliftIcon from "../assets/fork lift.png";
import LorryIcon from "../assets/lorry.png";
import CherryIcon from "../assets/cherry.png";

// Vehicle type code mapping (matching EmployeeDashboard) - defined outside component
const getVehicleCode = (type) => {
  if (!type) return "C";
  const t = type.toString().trim().toLowerCase();
  if (t.includes("car")) return "C";
  if (t.includes("van")) return "V";
  if (t.includes("bus")) return "B";
  if (t.includes("suv")) return "S";
  if (t.includes("cab")) return "CA";
  if (t.includes("forklift")) return "F";
  if (t.includes("cherry") || t.includes("cherry-picker")) return "CH";
  if (t.includes("lorry")) return "L";
  return "C";
};

const BookingScheduler = ({ vehicles, onBookingCreated }) => {
  const { userDetails } = useSelector((state) => state.auth);
  const { create, isTimeSlotAvailable, error } = useScheduledBookings();
  const [formData, setFormData] = useState({
    bookedDate: new Date().toISOString().split("T")[0],
    vehicleId: "",
    vehicleName: "",
    vehicleType: "",
    startTime: "09:00",
    endTime: "10:00",
    workArea: "", // temporary sample dropdown selection
    notes: "",
    fromLocation: "",
    toLocation: "",
    priority: "moderate",
    remark: "",
    needsResources: false,
  });
  const [timeError, setTimeError] = useState("");
  const [loading, setLoading] = useState(false);
  const [formStep, setFormStep] = useState(1); // 1 for details, 2 for vehicle/priority/remark
  const [showResourceInterface, setShowResourceInterface] = useState(false); // For resource assignment flow

  const [selectedCategory, setSelectedCategory] = useState("");

  // Icon mapping for each vehicle code
  const TYPE_ICONS = {
    C: CarIcon,
    V: VanIcon,
    F: ForkliftIcon,
    L: LorryIcon,
    S: SuvIcon,
    CA: CabIcon,
    B: BusIcon,
    CH: CherryIcon,
  };

  // Label mapping for each vehicle code
  const TYPE_LABELS = {
    C: "Car",
    V: "Van",
    F: "Forklift",
    L: "Lorry",
    S: "SUV",
    CA: "Cab",
    B: "Bus",
    CH: "Cherry-Picker",
  };

  // derive distinct vehicle categories/types from project vehicles
  const vehicleTypes = React.useMemo(() => {
    if (!vehicles || vehicles.length === 0) return [];
    
    const codes = [...new Set(vehicles.map((v) => getVehicleCode(v.vehicleType)))].filter(Boolean);
    return codes.sort((a, b) => {
      const order = ["C", "V", "B", "S", "CA", "F", "L", "CH"];
      return order.indexOf(a) - order.indexOf(b);
    });
  }, [vehicles]);

  // set default category when list loads
  useEffect(() => {
    if (vehicleTypes.length > 0 && !selectedCategory) {
      setSelectedCategory(vehicleTypes[0]);
    }
  }, [vehicleTypes]);

  // filtered vehicles by category code
  const filteredVehicles = React.useMemo(() => {
    if (!selectedCategory) return vehicles || [];
    return (vehicles || []).filter((v) => getVehicleCode(v.vehicleType) === selectedCategory);
  }, [vehicles, selectedCategory]);

  // Validate time range
  const validateTimes = useCallback(() => {
    const [startHour, startMin] = formData.startTime.split(":").map(Number);
    const [endHour, endMin] = formData.endTime.split(":").map(Number);

    const startTotalMin = startHour * 60 + startMin;
    const endTotalMin = endHour * 60 + endMin;

    if (endTotalMin <= startTotalMin) {
      setTimeError("End time must be after start time");
      return false;
    }

    setTimeError("");
    return true;
  }, [formData.startTime, formData.endTime]);

  // Check availability when inputs change
  useEffect(() => {
    if (formData.vehicleId && validateTimes()) {
      const isAvailable = isTimeSlotAvailable(
        formData.vehicleId,
        formData.bookedDate,
        formData.startTime,
        formData.endTime
      );
      if (!isAvailable) {
        setTimeError("Vehicle is not available for this time slot");
      }
    }
  }, [formData.vehicleId, formData.bookedDate, formData.startTime, formData.endTime, isTimeSlotAvailable, validateTimes]);

  const handleVehicleSelect = (vehicle) => {
    setFormData((prev) => ({
      ...prev,
      vehicleId: vehicle.vehicleId,
      vehicleName: vehicle.vehicleId, // Use vehicleId as name since vehicleNo doesn't exist
      vehicleType: vehicle.vehicleType,
    }));
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateTimes() || timeError) {
      return;
    }

    if (!formData.vehicleId) {
      setTimeError("Please select a vehicle");
      return;
    }

    // If user needs resources, show resource assignment interface
    if (formData.needsResources) {
      setShowResourceInterface(true);
      return;
    }

    // Otherwise, submit booking directly
    setLoading(true);
    try {
      const newBooking = await create(formData);
      resetFormData();
      setTimeError("");
      if (onBookingCreated) {
        onBookingCreated(newBooking);
      }
    } catch (err) {
      console.error("Booking creation failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const resetFormData = () => {
    setFormData({
      bookedDate: new Date().toISOString().split("T")[0],
      vehicleId: "",
      vehicleName: "",
      vehicleType: "",
      startTime: "09:00",
      endTime: "10:00",
      workArea: "",
      notes: "",
      fromLocation: "",
      toLocation: "",
      priority: "moderate",
      remark: "",
      needsResources: false,
    });
    setFormStep(1);
  };

  const handleResourceSubmit = async (bookingWithResources) => {
    setLoading(true);
    try {
      const newBooking = await create(bookingWithResources);
      resetFormData();
      setShowResourceInterface(false);
      setTimeError("");
      if (onBookingCreated) {
        onBookingCreated(newBooking);
      }
    } catch (err) {
      console.error("Booking creation failed:", err);
      setTimeError(err.message || "Failed to create booking with resources");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Show Resource Assignment Interface if resources are needed */}
      {showResourceInterface ? (
        <ResourceAssignmentInterface
          bookingData={formData}
          onSubmit={handleResourceSubmit}
        />
      ) : (
        /* Show Booking Scheduler Form */
        <div className="w-full bg-white rounded-xl md:rounded-2xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-700 p-4 sm:p-6 md:p-8">
        <h2 className="text-white text-xl sm:text-2xl md:text-3xl font-bold flex items-center gap-2 sm:gap-3">
          <Truck className="flex-shrink-0" size={24} />
          <span>Schedule Booking</span>
        </h2>
        <p className="text-blue-100 mt-1 text-sm sm:text-base">Create a new time-based vehicle booking</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6">
        {/* Employee info header (optional) */}
        {userDetails && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <User className="text-blue-600" size={28} />
            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-4">
              <div className="text-blue-900 font-bold text-lg sm:text-xl">
                {userDetails.Name || userDetails.name || "Employee"}
              </div>
              <div className="text-gray-700 text-sm">
                Service No: <span className="font-semibold">{userDetails.ServiceNo}</span>
              </div>
              {userDetails.department && (
                <div className="text-gray-700 text-sm">
                  Dept: <span className="font-semibold">{userDetails.department}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Error Alert */}
        {(error || timeError) && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 sm:p-4 flex items-start gap-3 animate-shake">
            <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
            <div>
              <p className="text-red-800 font-semibold text-sm sm:text-base">Booking Error</p>
              <p className="text-red-700 text-xs sm:text-sm">{error || timeError}</p>
            </div>
          </div>
        )}

        {/* ========== STEP 1: BOOKING DETAILS ========== */}
        {formStep === 1 && (
          <>
            {/* Date Selection */}
            <div>
              <label className="block text-gray-700 font-semibold mb-2 sm:mb-3 flex items-center gap-2 text-sm sm:text-base">
                <Calendar size={18} className="text-blue-600 flex-shrink-0" />
                Booking Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="bookedDate"
                value={formData.bookedDate}
                onChange={handleInputChange}
                min={new Date().toISOString().split("T")[0]}
                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none transition text-sm sm:text-base"
              />
            </div>

            {/* Time Selection - Responsive */}
            <div className="grid grid-cols-1 xs:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-gray-700 font-semibold mb-2 sm:mb-3 flex items-center gap-2 text-sm sm:text-base">
                  <Clock size={18} className="text-blue-600 flex-shrink-0" />
                  Start Time <span className="text-red-500">*</span>
                </label>
                <input
                  type="time"
                  name="startTime"
                  value={formData.startTime}
                  onChange={handleInputChange}
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none transition text-sm sm:text-base"
                />
              </div>
              <div>
                <label className="block text-gray-700 font-semibold mb-2 sm:mb-3 flex items-center gap-2 text-sm sm:text-base">
                  <Clock size={18} className="text-blue-600 flex-shrink-0" />
                  End Time <span className="text-red-500">*</span>
                </label>
                <input
                  type="time"
                  name="endTime"
                  value={formData.endTime}
                  onChange={handleInputChange}
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none transition text-sm sm:text-base"
                />
              </div>
            </div>

            {/* Work Area Selection */}
            <div>
              <label className="block text-gray-700 font-semibold mb-2 sm:mb-3 text-sm sm:text-base">
                Work Area <span className="text-red-500">*</span>
              </label>
              <select
                name="workArea"
                value={formData.workArea}
                onChange={handleInputChange}
                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none transition text-sm sm:text-base"
              >
                <option value="">-- Select Area --</option>
                <option value="Warehouse">Warehouse</option>
                <option value="Site A">Site A</option>
                <option value="Site B">Site B</option>
              </select>
            </div>

            {/* From / To Locations */}
            <div className="grid grid-cols-1 xs:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-gray-700 font-semibold mb-2 sm:mb-3 text-sm sm:text-base">From <span className="text-red-500">*</span></label>
                <select
                  name="fromLocation"
                  value={formData.fromLocation}
                  onChange={handleInputChange}
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none transition text-sm sm:text-base"
                >
                  <option value="">-- Select Place --</option>
                  <option value="Main Office">Main Office</option>
                  <option value="Warehouse">Warehouse</option>
                  <option value="Site A">Site A</option>
                </select>
              </div>
              <div>
                <label className="block text-gray-700 font-semibold mb-2 sm:mb-3 text-sm sm:text-base">To <span className="text-red-500">*</span></label>
                <select
                  name="toLocation"
                  value={formData.toLocation}
                  onChange={handleInputChange}
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none transition text-sm sm:text-base"
                >
                  <option value="">-- Select Place --</option>
                  <option value="Main Office">Main Office</option>
                  <option value="Warehouse">Warehouse</option>
                  <option value="Site A">Site A</option>
                </select>
              </div>
            </div>

            {/* Next Button - Step 1 */}
            <button
              type="button"
              onClick={() => setFormStep(2)}
              disabled={!formData.bookedDate || !formData.startTime || !formData.endTime || !formData.workArea || !formData.fromLocation || !formData.toLocation || timeError}
              className="w-full bg-gradient-to-r from-blue-900 to-blue-700 hover:from-blue-800 hover:to-blue-600 active:from-blue-900 active:to-blue-800 disabled:from-gray-400 disabled:to-gray-300 text-white font-bold py-2.5 sm:py-3 md:py-4 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg text-sm sm:text-base"
            >
              Next: Select Vehicle
            </button>
          </>
        )}

        {/* ========== STEP 2: VEHICLE & PRIORITY ========== */}
        {formStep === 2 && (
          <>
            {/* Vehicle Selection - Responsive Grid */}
            <div>
              <label className="block text-gray-700 font-semibold mb-2 sm:mb-3 flex items-center gap-2 text-sm sm:text-base">
                <Truck size={18} className="text-blue-600 flex-shrink-0" />
                Select Vehicle <span className="text-red-500">*</span>
              </label>

              {/* Duration Display */}
              <div className="bg-blue-50 rounded-lg p-3 sm:p-4 grid grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-5">
                <div>
                  <p className="text-xs sm:text-sm text-gray-600">Duration</p>
                  <p className="text-sm sm:text-lg font-semibold text-blue-900 flex items-center gap-1">
                    {formData.startTime} <ArrowRight size={14} /> {formData.endTime}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs sm:text-sm text-gray-600">Total Time</p>
                  <p className="text-sm sm:text-lg font-semibold text-blue-900">
                    {(() => {
                      const [sh, sm] = formData.startTime.split(":").map(Number);
                      const [eh, em] = formData.endTime.split(":").map(Number);
                      const hours = eh - sh;
                      const mins = em - sm;
                      return `${hours}h ${Math.abs(mins)}m`;
                    })()}
                  </p>
                </div>
              </div>

              {/* category selector buttons */}
              {vehicleTypes.length > 0 && (
                <div className="bg-white border border-gray-300 rounded-lg p-2 sm:p-3 md:p-4 shadow mb-3 sm:mb-4 flex flex-nowrap gap-1 sm:gap-1.5 justify-start overflow-x-auto">
                  {vehicleTypes.map((code) => (
                    <button
                      key={code}
                      onClick={() => {
                        setSelectedCategory(code);
                        setFormData((prev) => ({
                          ...prev,
                          vehicleId: "",
                          vehicleName: "",
                          vehicleType: "",
                        }));
                      }}
                      className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm md:text-base font-medium whitespace-nowrap flex-shrink-0 transition-all ${
                        selectedCategory === code
                          ? "bg-blue-700 text-white shadow-md"
                          : "bg-gray-200 text-gray-800 hover:bg-gray-300"
                      }`}
                    >
                      <img
                        src={TYPE_ICONS[code]}
                        alt={TYPE_LABELS[code]}
                        className="w-4 h-4 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5"
                      />
                      <span className="hidden xs:inline sm:inline">{TYPE_LABELS[code]}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-2 sm:gap-3 max-h-64 overflow-y-auto">
                {filteredVehicles && filteredVehicles.length > 0 ? (
                  filteredVehicles.map((vehicle) => (
                    <div
                      key={vehicle.vehicleId}
                      onClick={() => handleVehicleSelect(vehicle)}
                      className={`p-3 sm:p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        formData.vehicleId === vehicle.vehicleId
                          ? "border-blue-600 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <p className="font-semibold text-gray-800 text-sm sm:text-base">
                        {vehicle.vehicleId}
                      </p>
                      <p className="text-xs sm:text-sm text-gray-600">{vehicle.vehicleType || "Vehicle"}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        Status: <span className="font-semibold">{vehicle.oStatus}</span>
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 col-span-full text-center py-4 text-sm">No vehicles available</p>
                )}
              </div>
            </div>

            {/* Work Scope */}
            <div>
              <label className="block text-gray-700 font-semibold mb-2 sm:mb-3 text-sm sm:text-base">Work Scope <span className="text-red-500">*</span></label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                placeholder="Describe work scope or additional details..."
                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none transition resize-none text-sm sm:text-base"
                rows="3"
              />
            </div>

            {/* Priority Selection & Remark */}
            <div className="grid grid-cols-1 gap-3 sm:gap-4">
              {/* Priority Selection */}
              <div>
                <span className="block text-gray-700 font-semibold mb-2 sm:mb-3 text-sm sm:text-base">Priority <span className="text-red-500">*</span></span>
                <div className="flex gap-2 flex-wrap">
                  {['high','moderate','low'].map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, priority: level }))}
                      className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition ${
                        formData.priority === level
                          ? level === 'high'
                            ? 'bg-red-600 text-white'
                            : level === 'moderate'
                            ? 'bg-yellow-500 text-white'
                            : 'bg-green-600 text-white'
                          : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                      }`}
                    >
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Remark */}
              <div>
                <label className="block text-gray-700 font-semibold mb-2 sm:mb-3 text-sm sm:text-base">Remark (Optional)</label>
                <textarea
                  name="remark"
                  value={formData.remark}
                  onChange={handleInputChange}
                  placeholder="Add any remarks..."
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border-2 border-gray-200 rounded-lg focus:border-blue-600 focus:outline-none transition resize-none text-sm sm:text-base"
                  rows="2"
                />
              </div>

              {/* Resources Required */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="needsResources"
                    checked={formData.needsResources}
                    onChange={handleInputChange}
                    className="w-5 h-5 text-blue-600 bg-white border-2 border-gray-300 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer transition"
                  />
                  <span className="text-gray-700 font-semibold text-sm sm:text-base">Do you need any resources? (Trailer, Crane, etc.)</span>
                </label>
              </div>
            </div>

            {/* Back & Submit Buttons - Step 2 */}
            <div className="flex gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => setFormStep(1)}
                className="flex-1 bg-gray-400 hover:bg-gray-500 active:bg-gray-600 text-white font-bold py-2.5 sm:py-3 md:py-4 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg text-sm sm:text-base"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading || !formData.vehicleId || !formData.priority || !formData.notes}
                className="flex-1 bg-gradient-to-r from-blue-900 to-blue-700 hover:from-blue-800 hover:to-blue-600 active:from-blue-900 active:to-blue-800 disabled:from-gray-400 disabled:to-gray-300 text-white font-bold py-2.5 sm:py-3 md:py-4 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg text-sm sm:text-base"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" opacity="0.3" />
                      <path fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Creating Booking...
                  </span>
                ) : (
                  "Create Booking"
                )}
              </button>
            </div>
          </>
        )}
      </form>
        </div>
      )}
    </>
  );
};

export default BookingScheduler;
