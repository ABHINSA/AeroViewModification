import {
  FETCH_ALL_VEHICLES_REQUEST,
  FETCH_ALL_VEHICLES_SUCCESS,
  FETCH_ALL_VEHICLES_FAIL,
  ADD_VEHICLE_REQUEST,
  ADD_VEHICLE_SUCCESS,
  ADD_VEHICLE_FAIL,
  UPDATE_VEHICLE_REQUEST,
  UPDATE_VEHICLE_SUCCESS,
  UPDATE_VEHICLE_FAIL,
  DELETE_VEHICLE_REQUEST,
  DELETE_VEHICLE_SUCCESS,
  DELETE_VEHICLE_FAIL,
  UPDATE_VEHICLE_LOCATION,
  SET_VEHICLE_ONLINE_STATUS,
  SELECT_VEHICLE,
  CLEAR_VEHICLE_SELECTION,
  CLEAR_VEHICLE_ERROR,
} from "../constants/VehicleConstants";
import { getAllVehicles, postUpdateVehicleStatus } from "../services/vehicleService";

/**
 * Fetch all vehicles from the API
 */
export const fetchAllVehicles = () => async (dispatch) => {
  dispatch({ type: FETCH_ALL_VEHICLES_REQUEST });

  try {
    const response = await getAllVehicles();
    if (response.data.statusCode === 200) {
      dispatch({
        type: FETCH_ALL_VEHICLES_SUCCESS,
        payload: response.data.resultSet || [],
      });
      return Promise.resolve(response.data.resultSet);
    } else {
      dispatch({
        type: FETCH_ALL_VEHICLES_FAIL,
        payload: response.data.result || "Failed to fetch vehicles",
      });
      return Promise.reject(response.data.result);
    }
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to fetch vehicles";
    dispatch({
      type: FETCH_ALL_VEHICLES_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Add a new vehicle
 * @param {Object} vehicleData - Vehicle data to add
 */
export const addVehicle = (vehicleData) => async (dispatch) => {
  dispatch({ type: ADD_VEHICLE_REQUEST });

  try {
    // Note: Implement add vehicle API call when available
    dispatch({
      type: ADD_VEHICLE_SUCCESS,
      payload: vehicleData,
    });
    return Promise.resolve(vehicleData);
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to add vehicle";
    dispatch({
      type: ADD_VEHICLE_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Update an existing vehicle
 * @param {Object} vehicleData - Updated vehicle data
 */
export const updateVehicle = (vehicleData) => async (dispatch) => {
  dispatch({ type: UPDATE_VEHICLE_REQUEST });

  try {
    const response = await postUpdateVehicleStatus(vehicleData);
    if (response.data.statusCode === 200) {
      dispatch({
        type: UPDATE_VEHICLE_SUCCESS,
        payload: vehicleData,
      });
      return Promise.resolve(response.data);
    } else {
      dispatch({
        type: UPDATE_VEHICLE_FAIL,
        payload: response.data.result || "Failed to update vehicle",
      });
      return Promise.reject(response.data.result);
    }
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to update vehicle";
    dispatch({
      type: UPDATE_VEHICLE_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Update vehicle in store without API call (for local/real-time updates)
 * @param {Object} vehicleData - Updated vehicle data
 */
export const updateVehicleLocal = (vehicleData) => ({
  type: UPDATE_VEHICLE_SUCCESS,
  payload: vehicleData,
});

/**
 * Delete a vehicle
 * @param {string} vId - Vehicle ID to delete
 */
export const deleteVehicle = (vId) => async (dispatch) => {
  dispatch({ type: DELETE_VEHICLE_REQUEST });

  try {
    // Note: Implement delete API call when available
    dispatch({
      type: DELETE_VEHICLE_SUCCESS,
      payload: vId,
    });
    return Promise.resolve();
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to delete vehicle";
    dispatch({
      type: DELETE_VEHICLE_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Update vehicle location (real-time from WebSocket)
 * @param {string} vehicleId - Vehicle ID
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 */
export const updateVehicleLocation = (vehicleId, lat, lng) => ({
  type: UPDATE_VEHICLE_LOCATION,
  payload: { vehicleId, lat, lng, timestamp: Date.now() },
});

/**
 * Set vehicle online status
 * @param {string} vehicleId - Vehicle ID
 * @param {string} oStatus - Online status
 */
export const setVehicleOnlineStatus = (vehicleId, oStatus) => ({
  type: SET_VEHICLE_ONLINE_STATUS,
  payload: { vehicleId, oStatus },
});

/**
 * Select a vehicle
 * @param {Object} vehicle - Vehicle to select
 */
export const selectVehicle = (vehicle) => ({
  type: SELECT_VEHICLE,
  payload: vehicle,
});

/**
 * Clear vehicle selection
 */
export const clearVehicleSelection = () => ({
  type: CLEAR_VEHICLE_SELECTION,
});

/**
 * Clear vehicle error
 */
export const clearVehicleError = () => ({
  type: CLEAR_VEHICLE_ERROR,
});
