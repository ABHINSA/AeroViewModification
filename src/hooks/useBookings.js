import { useSelector, useDispatch } from "react-redux";
import { useCallback } from "react";
import {
  fetchAllBookings,
  fetchMyBookings,
  createBooking,
  updateBookingStatus,
  updateBookingStatusLocal,
  cancelBooking,
  setActiveBooking,
  addIncomingBooking,
  removeIncomingBooking,
  clearBookingError,
} from "../actions/BookingActions";

/**
 * Custom hook for bookings state and actions
 */
export const useBookings = () => {
  const dispatch = useDispatch();

  // Selectors
  const bookings = useSelector((state) => state.bookings.bookings);
  const myBookings = useSelector((state) => state.bookings.myBookings);
  const activeBooking = useSelector((state) => state.bookings.activeBooking);
  const incomingBookings = useSelector((state) => state.bookings.incomingBookings);
  const loading = useSelector((state) => state.bookings.loading);
  const error = useSelector((state) => state.bookings.error);

  // Actions
  const loadAllBookings = useCallback(() => {
    return dispatch(fetchAllBookings());
  }, [dispatch]);

  const loadMyBookings = useCallback(
    (serviceNo) => {
      return dispatch(fetchMyBookings(serviceNo));
    },
    [dispatch]
  );

  const create = useCallback(
    (bookingData) => {
      return dispatch(createBooking(bookingData));
    },
    [dispatch]
  );

  const updateStatus = useCallback(
    (bId, status) => {
      return dispatch(updateBookingStatus(bId, status));
    },
    [dispatch]
  );

  const updateStatusLocal = useCallback(
    (bId, status) => {
      dispatch(updateBookingStatusLocal(bId, status));
    },
    [dispatch]
  );

  const cancel = useCallback(
    (bId) => {
      return dispatch(cancelBooking(bId));
    },
    [dispatch]
  );

  const setActive = useCallback(
    (booking) => {
      dispatch(setActiveBooking(booking));
    },
    [dispatch]
  );

  const addIncoming = useCallback(
    (booking) => {
      dispatch(addIncomingBooking(booking));
    },
    [dispatch]
  );

  const removeIncoming = useCallback(
    (bId) => {
      dispatch(removeIncomingBooking(bId));
    },
    [dispatch]
  );

  const clearError = useCallback(() => {
    dispatch(clearBookingError());
  }, [dispatch]);

  // Helper to get bookings by status
  const getBookingsByStatus = useCallback(
    (status) => {
      if (!status || status === "All") return bookings;
      return bookings.filter((b) => b.bStatus === status);
    },
    [bookings]
  );

  // Helper to get pending bookings
  const getPendingBookings = useCallback(() => {
    return bookings.filter((b) => b.bStatus === "Pending");
  }, [bookings]);

  // Helper to get active bookings
  const getActiveBookings = useCallback(() => {
    return bookings.filter(
      (b) => b.bStatus === "Accepted" || b.bStatus === "In Progress"
    );
  }, [bookings]);

  // Helper to get completed bookings
  const getCompletedBookings = useCallback(() => {
    return bookings.filter((b) => b.bStatus === "Completed");
  }, [bookings]);

  return {
    // State
    bookings,
    myBookings,
    activeBooking,
    incomingBookings,
    loading,
    error,
    // Actions
    loadAllBookings,
    loadMyBookings,
    create,
    updateStatus,
    updateStatusLocal,
    cancel,
    setActive,
    addIncoming,
    removeIncoming,
    clearError,
    // Helpers
    getBookingsByStatus,
    getPendingBookings,
    getActiveBookings,
    getCompletedBookings,
  };
};
