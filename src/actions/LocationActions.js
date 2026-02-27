import {
  SET_CURRENT_POSITION,
  SET_LOCATION_ERROR,
  CLEAR_LOCATION_ERROR,
  START_WATCHING_LOCATION,
  STOP_WATCHING_LOCATION,
  SET_MAP_CENTER,
  SET_MAP_ZOOM,
  SET_PICKUP_LOCATION,
  SET_DESTINATION_LOCATION,
  CLEAR_ROUTE_LOCATIONS,
} from "../constants/LocationConstants";
import { getCurrentLocation } from "../services/mapsService";

/**
 * Set current position
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @param {number} accuracy - Accuracy in meters
 */
export const setCurrentPosition = (lat, lng, accuracy) => ({
  type: SET_CURRENT_POSITION,
  payload: { lat, lng, accuracy, timestamp: Date.now() },
});

/**
 * Set location error
 * @param {string} error - Error message
 */
export const setLocationError = (error) => ({
  type: SET_LOCATION_ERROR,
  payload: error,
});

/**
 * Clear location error
 */
export const clearLocationError = () => ({
  type: CLEAR_LOCATION_ERROR,
});

/**
 * Fetch current location using geolocation API
 */
export const fetchCurrentLocation = () => async (dispatch) => {
  try {
    const position = await getCurrentLocation();
    dispatch({
      type: SET_CURRENT_POSITION,
      payload: {
        lat: position.lat,
        lng: position.lng,
        accuracy: position.accuracy,
        timestamp: Date.now(),
      },
    });
    return Promise.resolve(position);
  } catch (error) {
    dispatch({
      type: SET_LOCATION_ERROR,
      payload: error.message || "Failed to get location",
    });
    return Promise.reject(error);
  }
};

/**
 * Start watching location
 */
export const startWatchingLocation = () => (dispatch) => {
  if (!navigator.geolocation) {
    dispatch({
      type: SET_LOCATION_ERROR,
      payload: "Geolocation is not supported by your browser",
    });
    return null;
  }

  dispatch({ type: START_WATCHING_LOCATION });

  const watchId = navigator.geolocation.watchPosition(
    (position) => {
      dispatch({
        type: SET_CURRENT_POSITION,
        payload: {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: Date.now(),
        },
      });
    },
    (error) => {
      dispatch({
        type: SET_LOCATION_ERROR,
        payload: error.message,
      });
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    }
  );

  return watchId;
};

/**
 * Stop watching location
 * @param {number} watchId - Geolocation watch ID
 */
export const stopWatchingLocation = (watchId) => (dispatch) => {
  if (watchId && navigator.geolocation) {
    navigator.geolocation.clearWatch(watchId);
  }
  dispatch({ type: STOP_WATCHING_LOCATION });
};

/**
 * Set map center
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 */
export const setMapCenter = (lat, lng) => ({
  type: SET_MAP_CENTER,
  payload: { lat, lng },
});

/**
 * Set map zoom level
 * @param {number} zoom - Zoom level
 */
export const setMapZoom = (zoom) => ({
  type: SET_MAP_ZOOM,
  payload: zoom,
});

/**
 * Set pickup location
 * @param {Object} location - Pickup location { lat, lng, address }
 */
export const setPickupLocation = (location) => ({
  type: SET_PICKUP_LOCATION,
  payload: location,
});

/**
 * Set destination location
 * @param {Object} location - Destination location { lat, lng, address }
 */
export const setDestinationLocation = (location) => ({
  type: SET_DESTINATION_LOCATION,
  payload: location,
});

/**
 * Clear route locations (pickup and destination)
 */
export const clearRouteLocations = () => ({
  type: CLEAR_ROUTE_LOCATIONS,
});
