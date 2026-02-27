import { useSelector, useDispatch } from "react-redux";
import { useCallback } from "react";
import {
  fetchAllVehicles,
  addVehicle,
  updateVehicle,
  updateVehicleLocal,
  deleteVehicle,
  updateVehicleLocation,
  setVehicleOnlineStatus,
  selectVehicle,
  clearVehicleSelection,
  clearVehicleError,
} from "../actions/VehicleActions";

/**
 * Custom hook for vehicles state and actions
 */
export const useVehicles = () => {
  const dispatch = useDispatch();

  // Selectors
  const vehicles = useSelector((state) => state.vehicles.vehicles);
  const loading = useSelector((state) => state.vehicles.loading);
  const error = useSelector((state) => state.vehicles.error);
  const selectedVehicle = useSelector((state) => state.vehicles.selectedVehicle);
  const realTimeLocations = useSelector((state) => state.vehicles.realTimeLocations);

  // Actions
  const loadVehicles = useCallback(() => {
    return dispatch(fetchAllVehicles());
  }, [dispatch]);

  const createVehicle = useCallback(
    (vehicleData) => {
      return dispatch(addVehicle(vehicleData));
    },
    [dispatch]
  );

  const editVehicle = useCallback(
    (vehicleData) => {
      return dispatch(updateVehicle(vehicleData));
    },
    [dispatch]
  );

  const editVehicleLocal = useCallback(
    (vehicleData) => {
      dispatch(updateVehicleLocal(vehicleData));
    },
    [dispatch]
  );

  const removeVehicle = useCallback(
    (vId) => {
      return dispatch(deleteVehicle(vId));
    },
    [dispatch]
  );

  const setLocation = useCallback(
    (vehicleId, lat, lng) => {
      dispatch(updateVehicleLocation(vehicleId, lat, lng));
    },
    [dispatch]
  );

  const setOnlineStatus = useCallback(
    (vehicleId, oStatus) => {
      dispatch(setVehicleOnlineStatus(vehicleId, oStatus));
    },
    [dispatch]
  );

  const select = useCallback(
    (vehicle) => {
      dispatch(selectVehicle(vehicle));
    },
    [dispatch]
  );

  const clearSelection = useCallback(() => {
    dispatch(clearVehicleSelection());
  }, [dispatch]);

  const clearError = useCallback(() => {
    dispatch(clearVehicleError());
  }, [dispatch]);

  // Helper to get real-time location for a vehicle
  const getVehicleLocation = useCallback(
    (vehicleId) => {
      return realTimeLocations[vehicleId] || null;
    },
    [realTimeLocations]
  );

  // Helper to get vehicles by type
  const getVehiclesByType = useCallback(
    (type) => {
      if (!type || type === "All") return vehicles;
      return vehicles.filter((v) => v.vType === type);
    },
    [vehicles]
  );

  // Helper to get online vehicles
  const getOnlineVehicles = useCallback(() => {
    return vehicles.filter((v) => v.oStatus === "Online");
  }, [vehicles]);

  return {
    // State
    vehicles,
    loading,
    error,
    selectedVehicle,
    realTimeLocations,
    // Actions
    loadVehicles,
    createVehicle,
    editVehicle,
    editVehicleLocal,
    removeVehicle,
    setLocation,
    setOnlineStatus,
    select,
    clearSelection,
    clearError,
    // Helpers
    getVehicleLocation,
    getVehiclesByType,
    getOnlineVehicles,
  };
};
