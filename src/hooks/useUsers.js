import { useSelector, useDispatch } from "react-redux";
import { useCallback } from "react";
import {
  fetchAllUsers,
  addUser,
  updateUser,
  updateUserLocal,
  deleteUser,
  setUserOnlineStatus,
  clearUserError,
} from "../actions/UserActions";

/**
 * Custom hook for users state and actions
 */
export const useUsers = () => {
  const dispatch = useDispatch();

  // Selectors
  const users = useSelector((state) => state.users.users);
  const loading = useSelector((state) => state.users.loading);
  const error = useSelector((state) => state.users.error);
  const onlineStatus = useSelector((state) => state.users.onlineStatus);

  // Actions
  const loadUsers = useCallback(() => {
    return dispatch(fetchAllUsers());
  }, [dispatch]);

  const createUser = useCallback(
    (userData) => {
      return dispatch(addUser(userData));
    },
    [dispatch]
  );

  const editUser = useCallback(
    (userData) => {
      return dispatch(updateUser(userData));
    },
    [dispatch]
  );

  const editUserLocal = useCallback(
    (userData) => {
      dispatch(updateUserLocal(userData));
    },
    [dispatch]
  );

  const removeUser = useCallback(
    (serviceNo) => {
      return dispatch(deleteUser(serviceNo));
    },
    [dispatch]
  );

  const updateOnlineStatus = useCallback(
    (serviceNo, isOnline) => {
      dispatch(setUserOnlineStatus(serviceNo, isOnline));
    },
    [dispatch]
  );

  const clearError = useCallback(() => {
    dispatch(clearUserError());
  }, [dispatch]);

  // Helper to check if a user is online
  const isUserOnline = useCallback(
    (serviceNo) => {
      return onlineStatus[serviceNo] || false;
    },
    [onlineStatus]
  );

  return {
    // State
    users,
    loading,
    error,
    onlineStatus,
    // Actions
    loadUsers,
    createUser,
    editUser,
    editUserLocal,
    removeUser,
    updateOnlineStatus,
    clearError,
    // Helpers
    isUserOnline,
  };
};
