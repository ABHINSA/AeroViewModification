import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Calendar, Plus, List, Loader } from "lucide-react";
import BookingScheduler from "../components/BookingScheduler";
import ScheduledBookingList from "../components/ScheduledBookingList";
import { useVehicles } from "../hooks/useVehicles";
import { useScheduledBookings } from "../hooks/useScheduledBookings";
import EmployeeHeader from "../components/EmployeeHeader";

const ScheduleBooking = () => {
  const navigate = useNavigate();
  const { authKey, userDetails } = useSelector((state) => state.auth);
  const { vehicles, loading: vehiclesLoading, error: vehiclesError, loadVehicles } = useVehicles();
  const { bookings, loading: bookingsLoading } = useScheduledBookings();
  const [showScheduler, setShowScheduler] = useState(false);
  const [activeTab, setActiveTab] = useState("bookings");

  useEffect(() => {
    if (!authKey) {
      navigate("/login");
    }
  }, [authKey, navigate]);

  useEffect(() => {
    if (authKey) {
      // Load vehicles when component mounts
      loadVehicles();
    }
  }, [authKey, loadVehicles]);

  if (!userDetails) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl p-8 md:p-16 shadow-xl text-center max-w-md">
          <Loader className="mx-auto mb-4 text-blue-600 animate-spin" size={40} />
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">
            Loading Your Session
          </h2>
          <p className="text-gray-600">Please wait...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-100">
      {/* Header */}
      <EmployeeHeader />

      {/* Main Content */}
      <main className="flex-1 w-full mt-16 md:mt-20">
        {/* Page Header - Improved Mobile */}
        <div className="bg-white border-b border-gray-200 sticky top-16 md:top-20 z-40 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
              <div className="flex-1">
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 flex items-center gap-2 sm:gap-3">
                  <Calendar className="text-blue-600 flex-shrink-0" size={28} />
                  <span>Schedule Booking</span>
                </h1>
                <p className="text-xs sm:text-sm text-gray-600 mt-1">
                  Book vehicles with precision timing
                </p>
              </div>
              <button
                onClick={() => {
                  setShowScheduler(!showScheduler);
                  setActiveTab("create");
                }}
                className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 active:from-blue-800 active:to-blue-900 text-white font-bold py-2.5 md:py-3 px-4 sm:px-6 rounded-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center sm:justify-start gap-2"
              >
                <Plus size={18} className="flex-shrink-0" />
                <span className="hidden xs:inline">New Booking</span>
                <span className="xs:hidden">Book</span>
              </button>
            </div>
          </div>

          {/* Tab Navigation - Mobile Friendly */}
          {showScheduler && (
            <div className="border-t border-gray-100 px-4 sm:px-6 lg:px-8">
              <div className="flex gap-1 sm:gap-2 overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                <button
                  onClick={() => setActiveTab("create")}
                  className={`whitespace-nowrap pb-3 sm:pb-4 px-3 sm:px-4 font-semibold transition-all border-b-2 ${
                    activeTab === "create"
                      ? "text-blue-600 border-blue-600"
                      : "text-gray-600 border-transparent hover:text-gray-900 hover:border-gray-300"
                  }`}
                >
                  <span className="hidden xs:inline">Create Booking</span>
                  <span className="xs:hidden">Create</span>
                </button>
                <button
                  onClick={() => setActiveTab("bookings")}
                  className={`whitespace-nowrap pb-3 sm:pb-4 px-3 sm:px-4 font-semibold transition-all border-b-2 ${
                    activeTab === "bookings"
                      ? "text-blue-600 border-blue-600"
                      : "text-gray-600 border-transparent hover:text-gray-900 hover:border-gray-300"
                  }`}
                >
                  <span className="hidden xs:inline">My Bookings</span>
                  <span className="xs:hidden">Bookings</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Content Area */}
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-4 md:py-8">
          {/* Create Booking Tab */}
          {showScheduler && activeTab === "create" && (
            <div className="w-full">
              {vehiclesLoading ? (
                <div className="bg-white rounded-xl shadow-md p-8 md:p-12 text-center">
                  <Loader className="mx-auto mb-4 text-blue-600 animate-spin" size={40} />
                  <p className="text-gray-600">Loading vehicles...</p>
                </div>
              ) : vehiclesError ? (
                <div className="bg-red-50 border border-red-200 rounded-xl p-6 md:p-8">
                  <h3 className="text-lg font-bold text-red-900 mb-2">Unable to Load Vehicles</h3>
                  <p className="text-red-700 mb-4">{vehiclesError}</p>
                  <button
                    onClick={() => window.location.reload()}
                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg"
                  >
                    Try Again
                  </button>
                </div>
              ) : (
                <BookingScheduler
                  vehicles={Array.isArray(vehicles) ? vehicles : []}
                  onBookingCreated={() => {
                    setShowScheduler(false);
                    setActiveTab("bookings");
                  }}
                />
              )}
            </div>
          )}

          {/* My Bookings Tab / Default View */}
          {!showScheduler || activeTab === "bookings" ? (
            <div className="w-full">
              {bookingsLoading ? (
                <div className="bg-white rounded-xl shadow-md p-8 md:p-12 text-center">
                  <Loader className="mx-auto mb-4 text-blue-600 animate-spin" size={40} />
                  <p className="text-gray-600">Loading your bookings...</p>
                </div>
              ) : bookings && bookings.length > 0 ? (
                <ScheduledBookingList />
              ) : (
                <div className="bg-white rounded-xl shadow-md p-8 md:p-16 text-center">
                  <div className="bg-blue-50 rounded-full w-16 h-16 md:w-20 md:h-20 flex items-center justify-center mx-auto mb-4">
                    <Calendar className="text-blue-600" size={32} />
                  </div>
                  <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">
                    No Bookings Yet
                  </h3>
                  <p className="text-gray-600 mb-6 text-sm md:text-base">
                    Start by creating your first scheduled vehicle booking
                  </p>
                  <button
                    onClick={() => {
                      setShowScheduler(true);
                      setActiveTab("create");
                    }}
                    className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 mx-auto"
                  >
                    <Plus size={20} />
                    Create Your First Booking
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </main>

      {/* Footer Spacing */}
      <div className="h-4"></div>
    </div>
  );
};

export default ScheduleBooking;
