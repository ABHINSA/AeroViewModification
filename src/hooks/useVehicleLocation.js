import { useSelector, useDispatch } from "react-redux";
import { useCallback, useEffect, useRef } from "react";
import { updateVehicleLocation } from "../actions/VehicleActions";

/**
 * Custom hook for vehicle location tracking
 */
export const useVehicleLocation = () => {
  const dispatch = useDispatch();
  const watchIdRef = useRef(null);

  // Selectors
  const realTimeLocations = useSelector((state) => state.vehicles.realTimeLocations);
  const selectedVehicle = useSelector((state) => state.vehicles.selectedVehicle);

  /**
   * Update a vehicle's location
   * @param {string} vehicleId - Vehicle ID
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   */
  const setVehicleLocation = useCallback(
    (vehicleId, lat, lng) => {
      dispatch(updateVehicleLocation(vehicleId, lat, lng));
    },
    [dispatch]
  );

  /**
   * Get location for a specific vehicle
   * @param {string} vehicleId - Vehicle ID
   * @returns {Object|null} Location object or null
   */
  const getVehicleLocation = useCallback(
    (vehicleId) => {
      return realTimeLocations[vehicleId] || null;
    },
    [realTimeLocations]
  );

  /**
   * Start watching current position and broadcast as vehicle location
   * @param {string} vehicleId - Vehicle ID to broadcast as
   * @param {Function} onLocationUpdate - Optional callback on location update
   */
  const startBroadcasting = useCallback(
    (vehicleId, onLocationUpdate) => {
      if (!navigator.geolocation) {
        console.error("Geolocation not supported");
        return null;
      }

      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          dispatch(updateVehicleLocation(vehicleId, latitude, longitude));
          if (onLocationUpdate) {
            onLocationUpdate({ lat: latitude, lng: longitude });
          }
        },
        (error) => {
          console.error("Geolocation error:", error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );

      return watchIdRef.current;
    },
    [dispatch]
  );

  /**
   * Stop broadcasting location
   */
  const stopBroadcasting = useCallback(() => {
    if (watchIdRef.current && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  /**
   * Get all vehicles with their real-time locations merged
   * @param {Array} vehicles - Array of vehicle objects
   * @returns {Array} Vehicles with merged location data
   */
  const getVehiclesWithLocations = useCallback(
    (vehicles) => {
      return vehicles.map((vehicle) => ({
        ...vehicle,
        realTimeLocation: realTimeLocations[vehicle.vId] || null,
      }));
    },
    [realTimeLocations]
  );

  return {
    // State
    realTimeLocations,
    selectedVehicle,
    // Actions
    setVehicleLocation,
    getVehicleLocation,
    startBroadcasting,
    stopBroadcasting,
    // Helpers
    getVehiclesWithLocations,
  };
};
