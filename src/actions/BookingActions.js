import {
  FETCH_ALL_BOOKINGS_REQUEST,
  FETCH_ALL_BOOKINGS_SUCCESS,
  FETCH_ALL_BOOKINGS_FAIL,
  FETCH_MY_BOOKINGS_REQUEST,
  FETCH_MY_BOOKINGS_SUCCESS,
  FETCH_MY_BOOKINGS_FAIL,
  CREATE_BOOKING_REQUEST,
  CREATE_BOOKING_SUCCESS,
  CREATE_BOOKING_FAIL,
  UPDATE_BOOKING_STATUS_REQUEST,
  UPDATE_BOOKING_STATUS_SUCCESS,
  UPDATE_BOOKING_STATUS_FAIL,
  CANCEL_BOOKING_REQUEST,
  CANCEL_BOOKING_SUCCESS,
  CANCEL_BOOKING_FAIL,
  SET_ACTIVE_BOOKING,
  ADD_INCOMING_BOOKING,
  REMOVE_INCOMING_BOOKING,
  CLEAR_BOOKING_ERROR,
} from "../constants/BookingConstants";
import { getAllBookings } from "../services/bookingService";
import AuthService from "../services/AuthService";

/**
 * Fetch all bookings from the API
 */
export const fetchAllBookings = () => async (dispatch) => {
  dispatch({ type: FETCH_ALL_BOOKINGS_REQUEST });

  try {
    const response = await getAllBookings();
    if (response.data.statusCode === 200) {
      dispatch({
        type: FETCH_ALL_BOOKINGS_SUCCESS,
        payload: response.data.resultSet || [],
      });
      return Promise.resolve(response.data.resultSet);
    } else {
      dispatch({
        type: FETCH_ALL_BOOKINGS_FAIL,
        payload: response.data.result || "Failed to fetch bookings",
      });
      return Promise.reject(response.data.result);
    }
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to fetch bookings";
    dispatch({
      type: FETCH_ALL_BOOKINGS_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Fetch bookings for a specific user
 * @param {string} serviceNo - Service number of the user
 */
export const fetchMyBookings = (serviceNo) => async (dispatch) => {
  dispatch({ type: FETCH_MY_BOOKINGS_REQUEST });

  try {
    const response = await getAllBookings();
    if (response.data.statusCode === 200) {
      // Filter bookings for this user
      const myBookings = (response.data.resultSet || []).filter(
        (booking) => booking.serviceNo === serviceNo
      );
      dispatch({
        type: FETCH_MY_BOOKINGS_SUCCESS,
        payload: myBookings,
      });
      return Promise.resolve(myBookings);
    } else {
      dispatch({
        type: FETCH_MY_BOOKINGS_FAIL,
        payload: response.data.result || "Failed to fetch bookings",
      });
      return Promise.reject(response.data.result);
    }
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to fetch bookings";
    dispatch({
      type: FETCH_MY_BOOKINGS_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Create a new booking
 * @param {Object} bookingData - Booking data to create
 */
export const createBooking = (bookingData) => async (dispatch) => {
  dispatch({ type: CREATE_BOOKING_REQUEST });

  try {
    const response = await AuthService.PostBookingDetails(bookingData);
    if (response.data.statusCode === 200) {
      dispatch({
        type: CREATE_BOOKING_SUCCESS,
        payload: { ...bookingData, bId: response.data.bId },
      });
      return Promise.resolve(response.data);
    } else {
      dispatch({
        type: CREATE_BOOKING_FAIL,
        payload: response.data.result || "Failed to create booking",
      });
      return Promise.reject(response.data.result);
    }
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to create booking";
    dispatch({
      type: CREATE_BOOKING_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Update booking status
 * @param {string} bId - Booking ID
 * @param {string} status - New status
 */
export const updateBookingStatus = (bId, status) => async (dispatch) => {
  dispatch({ type: UPDATE_BOOKING_STATUS_REQUEST });

  try {
    // Note: Implement API call when available
    dispatch({
      type: UPDATE_BOOKING_STATUS_SUCCESS,
      payload: { bId, status },
    });
    return Promise.resolve();
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to update booking status";
    dispatch({
      type: UPDATE_BOOKING_STATUS_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Update booking status locally (from WebSocket)
 * @param {string} bId - Booking ID
 * @param {string} status - New status
 */
export const updateBookingStatusLocal = (bId, status) => ({
  type: UPDATE_BOOKING_STATUS_SUCCESS,
  payload: { bId, status },
});

/**
 * Cancel a booking
 * @param {string} bId - Booking ID to cancel
 */
export const cancelBooking = (bId) => async (dispatch) => {
  dispatch({ type: CANCEL_BOOKING_REQUEST });

  try {
    // Note: Implement API call when available
    dispatch({
      type: CANCEL_BOOKING_SUCCESS,
      payload: bId,
    });
    return Promise.resolve();
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to cancel booking";
    dispatch({
      type: CANCEL_BOOKING_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Set active booking
 * @param {Object} booking - Booking to set as active
 */
export const setActiveBooking = (booking) => ({
  type: SET_ACTIVE_BOOKING,
  payload: booking,
});

/**
 * Add incoming booking (from WebSocket)
 * @param {Object} booking - Incoming booking
 */
export const addIncomingBooking = (booking) => ({
  type: ADD_INCOMING_BOOKING,
  payload: booking,
});

/**
 * Remove incoming booking
 * @param {string} bId - Booking ID to remove
 */
export const removeIncomingBooking = (bId) => ({
  type: REMOVE_INCOMING_BOOKING,
  payload: bId,
});

/**
 * Clear booking error
 */
export const clearBookingError = () => ({
  type: CLEAR_BOOKING_ERROR,
});
