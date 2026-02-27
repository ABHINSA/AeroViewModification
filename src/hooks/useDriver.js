import { useSelector, useDispatch } from "react-redux";
import { useCallback } from "react";
import {
  fetchDriverProfile,
  setDriverOnlineStatus,
  updateDriverLocation,
  setAssignedVehicle,
  clearAssignedVehicle,
  setIncomingBooking,
  clearIncomingBooking,
  acceptBooking,
  declineBooking,
  setActiveHire,
  updateHireStage,
  clearActiveHire,
  startTrip,
  completeTrip,
  clearDriverError,
} from "../actions/DriverActions";

/**
 * Custom hook for driver state and actions
 */
export const useDriver = () => {
  const dispatch = useDispatch();

  // Selectors
  const profile = useSelector((state) => state.driver.profile);
  const assignedVehicle = useSelector((state) => state.driver.assignedVehicle);
  const isOnline = useSelector((state) => state.driver.isOnline);
  const currentLocation = useSelector((state) => state.driver.currentLocation);
  const incomingBooking = useSelector((state) => state.driver.incomingBooking);
  const activeHire = useSelector((state) => state.driver.activeHire);
  const hireStage = useSelector((state) => state.driver.hireStage);
  const loading = useSelector((state) => state.driver.loading);
  const error = useSelector((state) => state.driver.error);

  // Actions
  const loadProfile = useCallback(
    (serviceNo) => {
      return dispatch(fetchDriverProfile(serviceNo));
    },
    [dispatch]
  );

  const setOnlineStatus = useCallback(
    (isOnline) => {
      dispatch(setDriverOnlineStatus(isOnline));
    },
    [dispatch]
  );

  const setLocation = useCallback(
    (lat, lng) => {
      dispatch(updateDriverLocation(lat, lng));
    },
    [dispatch]
  );

  const setVehicle = useCallback(
    (vehicle) => {
      dispatch(setAssignedVehicle(vehicle));
    },
    [dispatch]
  );

  const clearVehicle = useCallback(() => {
    dispatch(clearAssignedVehicle());
  }, [dispatch]);

  const setBooking = useCallback(
    (booking) => {
      dispatch(setIncomingBooking(booking));
    },
    [dispatch]
  );

  const clearBooking = useCallback(() => {
    dispatch(clearIncomingBooking());
  }, [dispatch]);

  const accept = useCallback(
    (booking) => {
      return dispatch(acceptBooking(booking));
    },
    [dispatch]
  );

  const decline = useCallback(
    (bId) => {
      return dispatch(declineBooking(bId));
    },
    [dispatch]
  );

  const setHire = useCallback(
    (hire) => {
      dispatch(setActiveHire(hire));
    },
    [dispatch]
  );

  const setStage = useCallback(
    (stage) => {
      dispatch(updateHireStage(stage));
    },
    [dispatch]
  );

  const clearHire = useCallback(() => {
    dispatch(clearActiveHire());
  }, [dispatch]);

  const start = useCallback(
    (bId) => {
      return dispatch(startTrip(bId));
    },
    [dispatch]
  );

  const complete = useCallback(
    (bId) => {
      return dispatch(completeTrip(bId));
    },
    [dispatch]
  );

  const clearError = useCallback(() => {
    dispatch(clearDriverError());
  }, [dispatch]);

  return {
    // State
    profile,
    assignedVehicle,
    isOnline,
    currentLocation,
    incomingBooking,
    activeHire,
    hireStage,
    loading,
    error,
    // Actions
    loadProfile,
    setOnlineStatus,
    setLocation,
    setVehicle,
    clearVehicle,
    setBooking,
    clearBooking,
    accept,
    decline,
    setHire,
    setStage,
    clearHire,
    start,
    complete,
    clearError,
  };
};
