import {
  TOGGLE_SIDEBAR,
  SET_SIDEBAR_OPEN,
  OPEN_MODAL,
  CLOSE_MODAL,
  ADD_NOTIFICATION,
  REMOVE_NOTIFICATION,
  CLEAR_ALL_NOTIFICATIONS,
  SET_GLOBAL_LOADING,
  SET_PAGE_LOADING,
  SET_FILTER,
  CLEAR_FILTERS,
  SET_SEARCH_QUERY,
  CLEAR_SEARCH_QUERY,
} from "../constants/UIConstants";

/**
 * Toggle sidebar open/closed
 */
export const toggleSidebar = () => ({
  type: TOGGLE_SIDEBAR,
});

/**
 * Set sidebar open state
 * @param {boolean} isOpen - Whether sidebar is open
 */
export const setSidebarOpen = (isOpen) => ({
  type: SET_SIDEBAR_OPEN,
  payload: isOpen,
});

/**
 * Open a modal
 * @param {string} modalId - ID of modal to open
 * @param {Object} data - Optional data to pass to modal
 */
export const openModal = (modalId, data = null) => ({
  type: OPEN_MODAL,
  payload: { modalId, data },
});

/**
 * Close current modal
 */
export const closeModal = () => ({
  type: CLOSE_MODAL,
});

/**
 * Add a notification
 * @param {string} message - Notification message
 * @param {string} type - Notification type (info, success, warning, error)
 */
export const addNotification = (message, type = "info") => ({
  type: ADD_NOTIFICATION,
  payload: {
    id: Date.now(),
    message,
    type,
  },
});

/**
 * Remove a notification
 * @param {number} id - Notification ID
 */
export const removeNotification = (id) => ({
  type: REMOVE_NOTIFICATION,
  payload: id,
});

/**
 * Clear all notifications
 */
export const clearAllNotifications = () => ({
  type: CLEAR_ALL_NOTIFICATIONS,
});

/**
 * Set global loading state
 * @param {boolean} isLoading - Loading state
 */
export const setGlobalLoading = (isLoading) => ({
  type: SET_GLOBAL_LOADING,
  payload: isLoading,
});

/**
 * Set page loading state
 * @param {boolean} isLoading - Loading state
 */
export const setPageLoading = (isLoading) => ({
  type: SET_PAGE_LOADING,
  payload: isLoading,
});

/**
 * Set a filter value
 * @param {string} key - Filter key
 * @param {any} value - Filter value
 */
export const setFilter = (key, value) => ({
  type: SET_FILTER,
  payload: { key, value },
});

/**
 * Clear all filters
 */
export const clearFilters = () => ({
  type: CLEAR_FILTERS,
});

/**
 * Set search query
 * @param {string} query - Search query
 */
export const setSearchQuery = (query) => ({
  type: SET_SEARCH_QUERY,
  payload: query,
});

/**
 * Clear search query
 */
export const clearSearchQuery = () => ({
  type: CLEAR_SEARCH_QUERY,
});
