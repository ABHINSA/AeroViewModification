import {
  FETCH_SCHEDULED_BOOKINGS_REQUEST,
  FETCH_SCHEDULED_BOOKINGS_SUCCESS,
  FETCH_SCHEDULED_BOOKINGS_FAIL,
  CREATE_SCHEDULED_BOOKING_REQUEST,
  CREATE_SCHEDULED_BOOKING_SUCCESS,
  CREATE_SCHEDULED_BOOKING_FAIL,
  UPDATE_SCHEDULED_BOOKING_REQUEST,
  UPDATE_SCHEDULED_BOOKING_SUCCESS,
  UPDATE_SCHEDULED_BOOKING_FAIL,
  CANCEL_SCHEDULED_BOOKING_REQUEST,
  CANCEL_SCHEDULED_BOOKING_SUCCESS,
  CANCEL_SCHEDULED_BOOKING_FAIL,
  SET_ACTIVE_SCHEDULED_BOOKING,
  CLEAR_ACTIVE_SCHEDULED_BOOKING,
  ADD_RESOURCE_ASSIGNMENT,
  REMOVE_RESOURCE_ASSIGNMENT,
  UPDATE_RESOURCE_ASSIGNMENT,
  CLEAR_SCHEDULED_BOOKING_ERROR,
} from "../constants/ScheduledBookingConstants";

/**
 * Fetch all scheduled bookings
 */
export const fetchScheduledBookings = () => async (dispatch) => {
  dispatch({ type: FETCH_SCHEDULED_BOOKINGS_REQUEST });

  try {
    // TODO: Replace with actual API call
    const mockBookings = [];
    dispatch({
      type: FETCH_SCHEDULED_BOOKINGS_SUCCESS,
      payload: mockBookings,
    });
    return Promise.resolve(mockBookings);
  } catch (error) {
    const message = error.message || "Failed to fetch scheduled bookings";
    dispatch({
      type: FETCH_SCHEDULED_BOOKINGS_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Create a new scheduled booking
 * @param {Object} bookingData - { vehicleId, vehicleName, vehicleType, bookedDate, startTime, endTime, notes }
 */
export const createScheduledBooking = (bookingData) => async (dispatch) => {
  dispatch({ type: CREATE_SCHEDULED_BOOKING_REQUEST });

  try {
    const date = new Date(bookingData.bookedDate);
    const scheduledBookingId = `SB-${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}-${String(
      Math.floor(Math.random() * 10000)
    ).padStart(4, "0")}`;

    const newBooking = {
      scheduledBookingId,
      ...bookingData,
      status: "Scheduled",
      resources: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    // TODO: Replace with actual API call
    dispatch({
      type: CREATE_SCHEDULED_BOOKING_SUCCESS,
      payload: newBooking,
    });
    return Promise.resolve(newBooking);
  } catch (error) {
    const message = error.message || "Failed to create booking";
    dispatch({
      type: CREATE_SCHEDULED_BOOKING_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Update a scheduled booking
 * @param {string} scheduledBookingId - Booking ID
 * @param {Object} updatedData - Updated booking data
 */
export const updateScheduledBooking = (scheduledBookingId, updatedData) => async (
  dispatch
) => {
  dispatch({ type: UPDATE_SCHEDULED_BOOKING_REQUEST });

  try {
    const updatedBooking = {
      ...updatedData,
      scheduledBookingId,
      updatedAt: Date.now(),
    };

    // TODO: Replace with actual API call
    dispatch({
      type: UPDATE_SCHEDULED_BOOKING_SUCCESS,
      payload: updatedBooking,
    });
    return Promise.resolve(updatedBooking);
  } catch (error) {
    const message = error.message || "Failed to update booking";
    dispatch({
      type: UPDATE_SCHEDULED_BOOKING_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Cancel a scheduled booking
 * @param {string} scheduledBookingId - Booking ID to cancel
 */
export const cancelScheduledBooking = (scheduledBookingId) => async (dispatch) => {
  dispatch({ type: CANCEL_SCHEDULED_BOOKING_REQUEST });

  try {
    // TODO: Replace with actual API call
    dispatch({
      type: CANCEL_SCHEDULED_BOOKING_SUCCESS,
      payload: scheduledBookingId,
    });
    return Promise.resolve();
  } catch (error) {
    const message = error.message || "Failed to cancel booking";
    dispatch({
      type: CANCEL_SCHEDULED_BOOKING_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Set active booking for editing
 * @param {Object} booking - Booking to set as active
 */
export const setActiveScheduledBooking = (booking) => ({
  type: SET_ACTIVE_SCHEDULED_BOOKING,
  payload: booking,
});

/**
 * Clear active booking
 */
export const clearActiveScheduledBooking = () => ({
  type: CLEAR_ACTIVE_SCHEDULED_BOOKING,
});

/**
 * Add resource assignment to active booking
 * @param {Object} resource - { resourceId, type, name, startTime, endTime }
 */
export const addResourceAssignment = (resource) => ({
  type: ADD_RESOURCE_ASSIGNMENT,
  payload: resource,
});

/**
 * Remove resource assignment from active booking
 * @param {string} resourceId - Resource ID to remove
 */
export const removeResourceAssignment = (resourceId) => ({
  type: REMOVE_RESOURCE_ASSIGNMENT,
  payload: resourceId,
});

/**
 * Update resource assignment in active booking
 * @param {Object} resource - { resourceId, type, name, startTime, endTime }
 */
export const updateResourceAssignment = (resource) => ({
  type: UPDATE_RESOURCE_ASSIGNMENT,
  payload: resource,
});

/**
 * Clear scheduled booking error
 */
export const clearScheduledBookingError = () => ({
  type: CLEAR_SCHEDULED_BOOKING_ERROR,
});
