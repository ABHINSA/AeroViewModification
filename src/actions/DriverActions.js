import {
  FETCH_DRIVER_PROFILE_REQUEST,
  FETCH_DRIVER_PROFILE_SUCCESS,
  FETCH_DRIVER_PROFILE_FAIL,
  SET_DRIVER_ONLINE_STATUS,
  UPDATE_DRIVER_LOCATION,
  SET_ASSIGNED_VEHICLE,
  CLEAR_ASSIGNED_VEHICLE,
  SET_INCOMING_BOOKING,
  CLEAR_INCOMING_BOOKING,
  ACCEPT_BOOKING_REQUEST,
  ACCEPT_BOOKING_SUCCESS,
  ACCEPT_BOOKING_FAIL,
  DECLINE_BOOKING_REQUEST,
  DECLINE_BOOKING_SUCCESS,
  DECLINE_BOOKING_FAIL,
  SET_ACTIVE_HIRE,
  UPDATE_HIRE_STAGE,
  CLEAR_ACTIVE_HIRE,
  START_TRIP_REQUEST,
  START_TRIP_SUCCESS,
  START_TRIP_FAIL,
  COMPLETE_TRIP_REQUEST,
  COMPLETE_TRIP_SUCCESS,
  COMPLETE_TRIP_FAIL,
  CLEAR_DRIVER_ERROR,
} from "../constants/DriverConstants";
import AuthService from "../services/AuthService";

/**
 * Fetch driver profile
 * @param {string} serviceNo - Service number
 */
export const fetchDriverProfile = (serviceNo) => async (dispatch) => {
  dispatch({ type: FETCH_DRIVER_PROFILE_REQUEST });

  try {
    const response = await AuthService.GetUserDetailsByUser(serviceNo);
    if (
      response.data.statusCode === 200 &&
      response.data.resultSet &&
      response.data.resultSet.length > 0
    ) {
      dispatch({
        type: FETCH_DRIVER_PROFILE_SUCCESS,
        payload: response.data.resultSet[0],
      });
      return Promise.resolve(response.data.resultSet[0]);
    } else {
      dispatch({
        type: FETCH_DRIVER_PROFILE_FAIL,
        payload: "Driver profile not found",
      });
      return Promise.reject("Driver profile not found");
    }
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to fetch driver profile";
    dispatch({
      type: FETCH_DRIVER_PROFILE_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Set driver online status
 * @param {boolean} isOnline - Online status
 */
export const setDriverOnlineStatus = (isOnline) => ({
  type: SET_DRIVER_ONLINE_STATUS,
  payload: isOnline,
});

/**
 * Update driver location
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 */
export const updateDriverLocation = (lat, lng) => ({
  type: UPDATE_DRIVER_LOCATION,
  payload: { lat, lng, timestamp: Date.now() },
});

/**
 * Set assigned vehicle
 * @param {Object} vehicle - Assigned vehicle
 */
export const setAssignedVehicle = (vehicle) => ({
  type: SET_ASSIGNED_VEHICLE,
  payload: vehicle,
});

/**
 * Clear assigned vehicle
 */
export const clearAssignedVehicle = () => ({
  type: CLEAR_ASSIGNED_VEHICLE,
});

/**
 * Set incoming booking (from WebSocket)
 * @param {Object} booking - Incoming booking
 */
export const setIncomingBooking = (booking) => ({
  type: SET_INCOMING_BOOKING,
  payload: booking,
});

/**
 * Clear incoming booking
 */
export const clearIncomingBooking = () => ({
  type: CLEAR_INCOMING_BOOKING,
});

/**
 * Accept a booking
 * @param {Object} booking - Booking to accept
 */
export const acceptBooking = (booking) => async (dispatch) => {
  dispatch({ type: ACCEPT_BOOKING_REQUEST });

  try {
    // Note: Implement API call when available
    dispatch({
      type: ACCEPT_BOOKING_SUCCESS,
      payload: booking,
    });
    return Promise.resolve();
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to accept booking";
    dispatch({
      type: ACCEPT_BOOKING_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Decline a booking
 * @param {string} bId - Booking ID to decline
 */
export const declineBooking = (bId) => async (dispatch) => {
  dispatch({ type: DECLINE_BOOKING_REQUEST });

  try {
    // Note: Implement API call when available
    dispatch({
      type: DECLINE_BOOKING_SUCCESS,
    });
    return Promise.resolve();
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to decline booking";
    dispatch({
      type: DECLINE_BOOKING_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Set active hire
 * @param {Object} hire - Active hire
 */
export const setActiveHire = (hire) => ({
  type: SET_ACTIVE_HIRE,
  payload: hire,
});

/**
 * Update hire stage
 * @param {string} stage - New stage (idle, pickup, in-progress, completed)
 */
export const updateHireStage = (stage) => ({
  type: UPDATE_HIRE_STAGE,
  payload: stage,
});

/**
 * Clear active hire
 */
export const clearActiveHire = () => ({
  type: CLEAR_ACTIVE_HIRE,
});

/**
 * Start a trip
 * @param {string} bId - Booking ID
 */
export const startTrip = (bId) => async (dispatch) => {
  dispatch({ type: START_TRIP_REQUEST });

  try {
    // Note: Implement API call when available
    dispatch({
      type: START_TRIP_SUCCESS,
    });
    return Promise.resolve();
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to start trip";
    dispatch({
      type: START_TRIP_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Complete a trip
 * @param {string} bId - Booking ID
 */
export const completeTrip = (bId) => async (dispatch) => {
  dispatch({ type: COMPLETE_TRIP_REQUEST });

  try {
    // Note: Implement API call when available
    dispatch({
      type: COMPLETE_TRIP_SUCCESS,
    });
    return Promise.resolve();
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to complete trip";
    dispatch({
      type: COMPLETE_TRIP_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Clear driver error
 */
export const clearDriverError = () => ({
  type: CLEAR_DRIVER_ERROR,
});
