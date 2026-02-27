// src/services/websocket.js
import { io } from "socket.io-client";
import { toast } from "react-toastify";

// Environment URLs (from your .env — already perfect)
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || "http://localhost:5000";
const WS_URL = process.env.REACT_APP_WS_URL || API_BASE_URL.replace(/^http/, "ws").replace(/^https/, "wss");

class DriverWebSocket {
  constructor() {
    this.socket = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 20;

    // Callbacks
    this.onBookingCallback = null;
    this.onLocationUpdateRequest = null;
  }

  connect(authKey, driverSno) {
    if (!authKey || !driverSno) {
      console.warn("WebSocket: Missing authKey or driverSno");
      return;
    }

    // Close old connection
    if (this.socket?.connected) {
      this.socket.disconnect();
    }

    console.log("Connecting WebSocket →", WS_URL);

    this.socket = io(WS_URL, {
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: 3000,
      reconnectionDelayMax: 10000,
      query: {
        authKey,
        driverSno,
        role: "driver"
      }
    });

    this.socket.on("connect", () => {
      console.log("REAL-TIME CONNECTED:", this.socket.id);
      this.reconnectAttempts = 0;
      toast.success("Live Alerts Active", {
        position: "bottom-center",
        autoClose: 2000,
        hideProgressBar: true,
      });

      // Join personal room
      this.socket.emit("join-driver-room", driverSno);
    });

    this.socket.on("disconnect", () => {
      console.log("WebSocket disconnected");
    });

    this.socket.on("connect_error", (err) => {
      console.error("WebSocket error:", err.message);
    });

    // FROM BACKEND (when supervisor adds emit later)
    this.socket.on("new-booking", (booking) => {
      console.log("NEW BOOKING FROM SERVER:", booking);
      // Removed unconditional toast to prevent broadcast leaks
      // The DriverDashboard will handle the alert with proper filtering
      this.onBookingCallback?.(booking);
    });

    // Location ping from server
    this.socket.on("location-ping", () => {
      this.onLocationUpdateRequest?.();
    });
  }

  // Set callback for booking alerts
  setOnBooking(callback) {
    this.onBookingCallback = callback;
  }

  setOnLocationPing(callback) {
    this.onLocationUpdateRequest = callback;
  }

  // FRONTEND-ONLY DIRECT TRIGGER (WORKS EVEN WITHOUT BACKEND)
  triggerBookingAlert(booking) {
    console.log("DIRECT BOOKING ALERT (Frontend-only):", booking);
    if (this.onBookingCallback) {
      this.onBookingCallback(booking);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      console.log("WebSocket manually disconnected");
    }
    this.onBookingCallback = null; // Clear callback
  }
}

// Singleton instance
const driverSocket = new DriverWebSocket();

// GLOBAL ACCESS — So EmployeeBooking.jsx can trigger alert directly
if (typeof window !== "undefined") {
  window.driverSocket = driverSocket;
}

export default driverSocket;