import { useSelector, useDispatch } from "react-redux";
import { useCallback } from "react";
import {
  loginUser,
  logoutUser,
  registerUser,
  fetchUserDetails,
} from "../actions/AuthActions";
import { CLEAR_ERROR } from "../constants/AuthConstants";

/**
 * Custom hook for authentication state and actions
 */
export const useAuth = () => {
  const dispatch = useDispatch();

  // Selectors
  const authKey = useSelector((state) => state.auth.authKey);
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const loading = useSelector((state) => state.auth.loading);
  const userDetails = useSelector((state) => state.auth.userDetails);
  const msg = useSelector((state) => state.auth.msg);

  // Actions
  const login = useCallback(
    (serviceNo, password) => {
      return dispatch(loginUser(serviceNo, password));
    },
    [dispatch]
  );

  const logout = useCallback(() => {
    return dispatch(logoutUser());
  }, [dispatch]);

  const register = useCallback(
    (userData) => {
      return dispatch(registerUser(userData));
    },
    [dispatch]
  );

  const getUserDetails = useCallback(
    (serviceNo) => {
      return dispatch(fetchUserDetails(serviceNo));
    },
    [dispatch]
  );

  const clearError = useCallback(() => {
    dispatch({ type: CLEAR_ERROR });
  }, [dispatch]);

  // Helper to check if user has a specific role
  const hasRole = useCallback(
    (role) => {
      return userDetails?.role === role;
    },
    [userDetails]
  );

  // Helper to get user role
  const getRole = useCallback(() => {
    return userDetails?.role || null;
  }, [userDetails]);

  return {
    // State
    authKey,
    isAuthenticated,
    loading,
    userDetails,
    msg,
    // Actions
    login,
    logout,
    register,
    getUserDetails,
    clearError,
    // Helpers
    hasRole,
    getRole,
  };
};
