import { useSelector, useDispatch } from "react-redux";
import { useCallback } from "react";
import {
  setCurrentPosition,
  setLocationError,
  clearLocationError,
  fetchCurrentLocation,
  startWatchingLocation,
  stopWatchingLocation,
  setMapCenter,
  setMapZoom,
  setPickupLocation,
  setDestinationLocation,
  clearRouteLocations,
} from "../actions/LocationActions";

/**
 * Custom hook for location state and actions
 */
export const useLocation = () => {
  const dispatch = useDispatch();

  // Selectors
  const currentPosition = useSelector((state) => state.location.currentPosition);
  const error = useSelector((state) => state.location.error);
  const isWatching = useSelector((state) => state.location.isWatching);
  const mapCenter = useSelector((state) => state.location.mapCenter);
  const mapZoom = useSelector((state) => state.location.mapZoom);
  const pickupLocation = useSelector((state) => state.location.pickupLocation);
  const destinationLocation = useSelector((state) => state.location.destinationLocation);

  // Actions
  const setPosition = useCallback(
    (lat, lng, accuracy) => {
      dispatch(setCurrentPosition(lat, lng, accuracy));
    },
    [dispatch]
  );

  const setError = useCallback(
    (error) => {
      dispatch(setLocationError(error));
    },
    [dispatch]
  );

  const clearError = useCallback(() => {
    dispatch(clearLocationError());
  }, [dispatch]);

  const getCurrentPosition = useCallback(() => {
    return dispatch(fetchCurrentLocation());
  }, [dispatch]);

  const startWatching = useCallback(() => {
    return dispatch(startWatchingLocation());
  }, [dispatch]);

  const stopWatching = useCallback(
    (watchId) => {
      dispatch(stopWatchingLocation(watchId));
    },
    [dispatch]
  );

  const setCenter = useCallback(
    (lat, lng) => {
      dispatch(setMapCenter(lat, lng));
    },
    [dispatch]
  );

  const setZoom = useCallback(
    (zoom) => {
      dispatch(setMapZoom(zoom));
    },
    [dispatch]
  );

  const setPickup = useCallback(
    (location) => {
      dispatch(setPickupLocation(location));
    },
    [dispatch]
  );

  const setDestination = useCallback(
    (location) => {
      dispatch(setDestinationLocation(location));
    },
    [dispatch]
  );

  const clearRoute = useCallback(() => {
    dispatch(clearRouteLocations());
  }, [dispatch]);

  return {
    // State
    currentPosition,
    error,
    isWatching,
    mapCenter,
    mapZoom,
    pickupLocation,
    destinationLocation,
    // Actions
    setPosition,
    setError,
    clearError,
    getCurrentPosition,
    startWatching,
    stopWatching,
    setCenter,
    setZoom,
    setPickup,
    setDestination,
    clearRoute,
  };
};
