// src/App.jsx
import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// COMMON PAGES
import LoginForm from "./pages/LoginForm";
import RegistrationForm from "./pages/RegistrationForm";
import PrivateRoute from "./pages/PrivateRoute";
import RoleBasedRoute from "./pages/RoleBasedRoute";

// ADMIN PAGES
import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminUserAdd from "./pages/AdminUserAdd";
import AdminUserUpdate from "./pages/AdminUserUpdate";
import AdminVehicles from "./pages/AdminVehicles";
import VehicleRegister from "./pages/VehicleRegister";
import VehicleUpdate from "./pages/VehicleUpdate";
import AdminBooking from "./pages/AdminBooking";
import AdminVehicleAssign from "./pages/AdminVehicleAssign";
import AdminReports from "./pages/AdminReports";
import AdminMap from "./pages/AdminMap"; // ⭐ NEW PAGE YOU REQUESTED

// EMPLOYEE PAGES
import EmployeeDashboard from "./pages/EmployeeDashboard";
import EmployeeNearbyVehicles from "./pages/EmployeeNearbyVehicles";
import EmployeeBooking from "./pages/EmployeeBooking";
import EmployeeMyBookings from "./pages/EmployeeMyBookings";
import ScheduleBooking from "./pages/ScheduleBooking";

// DRIVER PAGES
import DriverDashboard from "./pages/DriverDashboard";
import DriverTrip from "./pages/DriverTrip";
import DriverMyTrips from "./pages/DriverMyTrips";

// TRACK
import TrackBooking from "./pages/TrackBooking";

// COMPONENTS - Assistive Touch Bubble for drivers
import AssistiveTouchBubble from "./components/AssistiveTouchBubble";
import BookingAssistBubble from "./components/BookingAssistBubble";
import EmployeeBookingAlert from "./components/EmployeeBookingAlert";
import AdminEmergencyAlert from "./components/AdminEmergencyAlert"; // ⭐ NEW

function App() {
  const { isAuthenticated } = useSelector((state) => state.auth);

  return (
    <>
      <ToastContainer position="top-center" autoClose={5000} hideProgressBar={false} newestOnTop={false} closeOnClick rtl={false} pauseOnFocusLoss draggable pauseOnHover theme="light" />
      {/* Assistive Touch Bubble - appears on all pages for drivers with active bookings */}
      <AssistiveTouchBubble />
      <BookingAssistBubble />
      <EmployeeBookingAlert />
      <AdminEmergencyAlert /> {/* ⭐ NEW - Global listener for Admin alerts */}
      
      <Routes>
      {/* PUBLIC ROUTES */}
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/dashboard" /> : <LoginForm />}
      />
      <Route
        path="/register"
        element={isAuthenticated ? <Navigate to="/dashboard" /> : <RegistrationForm />}
      />
      <Route path="/track" element={<TrackBooking />} />

      {/* AUTH + ROLE REDIRECT */}
      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <RoleBasedRoute />
          </PrivateRoute>
        }
      />

      {/* ==================== ADMIN ROUTES ==================== */}
      <Route
        path="/admin/dashboard"
        element={
          <PrivateRoute>
            <AdminDashboard />
          </PrivateRoute>
        }
      />

      {/* ⭐ NEW MAP ROUTE YOU ASKED TO ADD */}
     <Route
  path="/admin/map"
  element={
    <PrivateRoute>
      <AdminMap />
    </PrivateRoute>
  }
/>


      <Route
        path="/admin/users"
        element={
          <PrivateRoute>
            <AdminUsers />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/add-user"
        element={
          <PrivateRoute>
            <AdminUserAdd />
          </PrivateRoute>
        }
      />

      <Route
        path="/admin/vehicles"
        element={
          <PrivateRoute>
            <AdminVehicles />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/vehicle-register"
        element={
          <PrivateRoute>
            <VehicleRegister />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/vehicle-update/:id"
        element={
          <PrivateRoute>
            <VehicleUpdate />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/bookings"
        element={
          <PrivateRoute>
            <AdminBooking />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/vehicle-assign"
        element={
          <PrivateRoute>
            <AdminVehicleAssign />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <PrivateRoute>
            <AdminReports />
          </PrivateRoute>
        }
      />

      {/* ==================== EMPLOYEE ROUTES ==================== */}
      <Route
        path="/employee/dashboard"
        element={
          <PrivateRoute>
            <EmployeeDashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/employee/vehicles"
        element={
          <PrivateRoute>
            <EmployeeNearbyVehicles />
          </PrivateRoute>
        }
      />
      <Route
        path="/employee/book"
        element={
          <PrivateRoute>
            <EmployeeBooking />
          </PrivateRoute>
        }
      />
      <Route
        path="/employee/my-bookings"
        element={
          <PrivateRoute>
            <EmployeeMyBookings />
          </PrivateRoute>
        }
      />
      <Route
        path="/employee/schedule-booking"
        element={
          <PrivateRoute>
            <ScheduleBooking />
          </PrivateRoute>
        }
      />

      {/* ==================== DRIVER ROUTES ==================== */}
      <Route
        path="/driver/dashboard"
        element={
          <PrivateRoute>
            <DriverDashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/driver-trip/:bookingId"
        element={
          <PrivateRoute>
            <DriverTrip />
          </PrivateRoute>
        }
      />
      <Route
        path="/trip/:bookingId"
        element={
          <PrivateRoute>
            <DriverTrip />
          </PrivateRoute>
        }
      />
      <Route
        path="/driver-trip"
        element={
          <PrivateRoute>
            <DriverTrip />
          </PrivateRoute>
        }
      />
      <Route
        path="/driver/my-trips"
        element={
          <PrivateRoute>
            <DriverMyTrips />
          </PrivateRoute>
        }
      />

      {/* DEFAULT REDIRECTS */}
      <Route path="/" element={<Navigate to="/login" />} />
      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
    </>
  );
}

export default App;
