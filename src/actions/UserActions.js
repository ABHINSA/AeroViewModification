import {
  FETCH_ALL_USERS_REQUEST,
  FETCH_ALL_USERS_SUCCESS,
  FETCH_ALL_USERS_FAIL,
  ADD_USER_REQUEST,
  ADD_USER_SUCCESS,
  ADD_USER_FAIL,
  UPDATE_USER_REQUEST,
  UPDATE_USER_SUCCESS,
  UPDATE_USER_FAIL,
  DELETE_USER_REQUEST,
  DELETE_USER_SUCCESS,
  DELETE_USER_FAIL,
  SET_USER_ONLINE_STATUS,
  CLEAR_USER_ERROR,
} from "../constants/UserConstants";
import { getAllUsers, updateUserMobileNumber } from "../services/userService";
import AuthService from "../services/AuthService";

/**
 * Fetch all users from the API
 */
export const fetchAllUsers = () => async (dispatch) => {
  dispatch({ type: FETCH_ALL_USERS_REQUEST });

  try {
    const response = await getAllUsers();
    if (response.data.statusCode === 200) {
      dispatch({
        type: FETCH_ALL_USERS_SUCCESS,
        payload: response.data.resultSet || [],
      });
      return Promise.resolve(response.data.resultSet);
    } else {
      dispatch({
        type: FETCH_ALL_USERS_FAIL,
        payload: response.data.result || "Failed to fetch users",
      });
      return Promise.reject(response.data.result);
    }
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to fetch users";
    dispatch({
      type: FETCH_ALL_USERS_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Add a new user
 * @param {Object} userData - User data to add
 */
export const addUser = (userData) => async (dispatch) => {
  dispatch({ type: ADD_USER_REQUEST });

  try {
    const response = await AuthService.PostUserDetails(userData);
    if (response.data.statusCode === 200) {
      dispatch({
        type: ADD_USER_SUCCESS,
        payload: userData,
      });
      return Promise.resolve(response.data);
    } else {
      dispatch({
        type: ADD_USER_FAIL,
        payload: response.data.result || "Failed to add user",
      });
      return Promise.reject(response.data.result);
    }
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to add user";
    dispatch({
      type: ADD_USER_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Update an existing user
 * @param {Object} userData - Updated user data
 */
export const updateUser = (userData) => async (dispatch) => {
  dispatch({ type: UPDATE_USER_REQUEST });

  try {
    // Use appropriate service method for update
    const response = await updateUserMobileNumber(
      userData.serviceNo,
      userData.mobileNumber
    );
    if (response.data.statusCode === 200) {
      dispatch({
        type: UPDATE_USER_SUCCESS,
        payload: userData,
      });
      return Promise.resolve(response.data);
    } else {
      dispatch({
        type: UPDATE_USER_FAIL,
        payload: response.data.result || "Failed to update user",
      });
      return Promise.reject(response.data.result);
    }
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to update user";
    dispatch({
      type: UPDATE_USER_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Update user in store without API call (for local updates)
 * @param {Object} userData - Updated user data
 */
export const updateUserLocal = (userData) => ({
  type: UPDATE_USER_SUCCESS,
  payload: userData,
});

/**
 * Delete a user
 * @param {string} serviceNo - Service number of user to delete
 */
export const deleteUser = (serviceNo) => async (dispatch) => {
  dispatch({ type: DELETE_USER_REQUEST });

  try {
    // Note: Implement delete API call when available
    dispatch({
      type: DELETE_USER_SUCCESS,
      payload: serviceNo,
    });
    return Promise.resolve();
  } catch (error) {
    const message =
      error.response?.data?.result ||
      error.message ||
      "Failed to delete user";
    dispatch({
      type: DELETE_USER_FAIL,
      payload: message,
    });
    return Promise.reject(error);
  }
};

/**
 * Set user online status
 * @param {string} serviceNo - Service number
 * @param {boolean} isOnline - Online status
 */
export const setUserOnlineStatus = (serviceNo, isOnline) => ({
  type: SET_USER_ONLINE_STATUS,
  payload: { serviceNo, isOnline },
});

/**
 * Clear user error
 */
export const clearUserError = () => ({
  type: CLEAR_USER_ERROR,
});
