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
      return {
        data: {
          statusCode: 401,
          resultSet: [],
          result: "Auth key missing"
        }
      };
    }

    // ✅ API call using CRA proxy (no full URL)
    const response = await axios.get("/BookingDetails/GetBookingDetails", {
      headers: {
        "auth-key": authKey, // ✅ Automatically use login token
      },
    });

    console.log("✅ Booking API Response:", response.data);

    // ✅ Return response as-is so action creator can access response.data.statusCode
    return response;
  } catch (error) {
    console.error("❌ Error fetching bookings:", error);
    throw error;
  }
};
