import { useSelector, useDispatch } from "react-redux";
import { useCallback } from "react";
import {
  fetchScheduledBookings,
  createScheduledBooking,
  updateScheduledBooking,
  cancelScheduledBooking,
  setActiveScheduledBooking,
  clearActiveScheduledBooking,
  addResourceAssignment,
  removeResourceAssignment,
  updateResourceAssignment,
  clearScheduledBookingError,
} from "../actions/ScheduledBookingActions";

/**
 * Custom hook for scheduled bookings state and actions
 */
export const useScheduledBookings = () => {
  const dispatch = useDispatch();

  // Selectors
  const bookings = useSelector((state) => state.scheduledBooking.bookings);
  const activeBooking = useSelector((state) => state.scheduledBooking.activeBooking);
  const loading = useSelector((state) => state.scheduledBooking.loading);
  const error = useSelector((state) => state.scheduledBooking.error);

  // Actions
  const loadBookings = useCallback(() => {
    return dispatch(fetchScheduledBookings());
  }, [dispatch]);

  const create = useCallback(
    (bookingData) => {
      return dispatch(createScheduledBooking(bookingData));
    },
    [dispatch]
  );

  const update = useCallback(
    (scheduledBookingId, updatedData) => {
      return dispatch(updateScheduledBooking(scheduledBookingId, updatedData));
    },
    [dispatch]
  );

  const cancel = useCallback(
    (scheduledBookingId) => {
      return dispatch(cancelScheduledBooking(scheduledBookingId));
    },
    [dispatch]
  );

  const setActive = useCallback(
    (booking) => {
      dispatch(setActiveScheduledBooking(booking));
    },
    [dispatch]
  );

  const clearActive = useCallback(() => {
    dispatch(clearActiveScheduledBooking());
  }, [dispatch]);

  const addResource = useCallback(
    (resource) => {
      dispatch(addResourceAssignment(resource));
    },
    [dispatch]
  );

  const removeResource = useCallback(
    (resourceId) => {
      dispatch(removeResourceAssignment(resourceId));
    },
    [dispatch]
  );

  const updateResource = useCallback(
    (resource) => {
      dispatch(updateResourceAssignment(resource));
    },
    [dispatch]
  );

  const clearError = useCallback(() => {
    dispatch(clearScheduledBookingError());
  }, [dispatch]);

  // Helper to get bookings by status
  const getBookingsByStatus = useCallback(
    (status) => {
      if (!status || status === "All") return bookings;
      return bookings.filter((b) => b.status === status);
    },
    [bookings]
  );

  // Helper to get upcoming bookings
  const getUpcomingBookings = useCallback(() => {
    const today = new Date().toISOString().split("T")[0];
    return bookings.filter(
      (b) => b.bookedDate >= today && b.status !== "Cancelled"
    );
  }, [bookings]);

  // Helper to get completed bookings
  const getCompletedBookings = useCallback(() => {
    return bookings.filter((b) => b.status === "Completed");
  }, [bookings]);

  // Helper to get cancelled bookings
  const getCancelledBookings = useCallback(() => {
    return bookings.filter((b) => b.status === "Cancelled");
  }, [bookings]);

  // Helper to check if time slot is available
  const isTimeSlotAvailable = useCallback(
    (vehicleId, bookedDate, startTime, endTime) => {
      return !bookings.some((b) => {
        if (b.vehicleId !== vehicleId || b.bookedDate !== bookedDate || b.status === "Cancelled") {
          return false;
        }
        const bStart = parseInt(b.startTime.replace(":", ""));
        const bEnd = parseInt(b.endTime.replace(":", ""));
        const sTime = parseInt(startTime.replace(":", ""));
        const eTime = parseInt(endTime.replace(":", ""));
        return !(eTime <= bStart || sTime >= bEnd);
      });
    },
    [bookings]
  );

  return {
    // State
    bookings,
    activeBooking,
    loading,
    error,
    // Actions
    loadBookings,
    create,
    update,
    cancel,
    setActive,
    clearActive,
    addResource,
    removeResource,
    updateResource,
    clearError,
    // Helpers
    getBookingsByStatus,
    getUpcomingBookings,
    getCompletedBookings,
    getCancelledBookings,
    isTimeSlotAvailable,
  };
};
