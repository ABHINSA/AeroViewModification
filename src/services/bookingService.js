// src/services/bookingService.js
import axios from "axios";
import { store } from "../store";

// ✅ Fetch all bookings
export const getAllBookings = async () => {
  try {
    // ✅ Get auth key from Redux store
    const state = store.getState();
    const authKey = state.auth?.authKey;

    if (!authKey) {
      console.warn("⚠️ Auth key not found. Please log in first.");
      return [];
    }

    // ✅ API call using CRA proxy (no full URL)
    const response = await axios.get("/BookingDetails/GetBookingDetails", {
      headers: {
        "auth-key": authKey, // ✅ Automatically use login token
      },
    });

    console.log("✅ Booking API Response:", response.data);

    const data = response.data;

    // ✅ Handle response formats safely
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.resultSet)) return data.resultSet;

    console.warn("⚠️ Unexpected booking response format:", data);
    return [];
  } catch (error) {
    console.error("❌ Error fetching bookings:", error);
    throw error;
  }
};
