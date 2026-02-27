import { useSelector, useDispatch } from "react-redux";
import { useCallback } from "react";
import {
  toggleSidebar,
  setSidebarOpen,
  openModal,
  closeModal,
  addNotification,
  removeNotification,
  clearAllNotifications,
  setGlobalLoading,
  setPageLoading,
  setFilter,
  clearFilters,
  setSearchQuery,
  clearSearchQuery,
} from "../actions/UIActions";

/**
 * Custom hook for UI state and actions
 */
export const useUI = () => {
  const dispatch = useDispatch();

  // Selectors
  const sidebarOpen = useSelector((state) => state.ui.sidebarOpen);
  const activeModal = useSelector((state) => state.ui.activeModal);
  const modalData = useSelector((state) => state.ui.modalData);
  const notifications = useSelector((state) => state.ui.notifications);
  const globalLoading = useSelector((state) => state.ui.globalLoading);
  const pageLoading = useSelector((state) => state.ui.pageLoading);
  const filters = useSelector((state) => state.ui.filters);
  const searchQuery = useSelector((state) => state.ui.searchQuery);

  // Actions
  const toggle = useCallback(() => {
    dispatch(toggleSidebar());
  }, [dispatch]);

  const setSidebar = useCallback(
    (isOpen) => {
      dispatch(setSidebarOpen(isOpen));
    },
    [dispatch]
  );

  const open = useCallback(
    (modalId, data = null) => {
      dispatch(openModal(modalId, data));
    },
    [dispatch]
  );

  const close = useCallback(() => {
    dispatch(closeModal());
  }, [dispatch]);

  const notify = useCallback(
    (message, type = "info") => {
      dispatch(addNotification(message, type));
    },
    [dispatch]
  );

  const dismissNotification = useCallback(
    (id) => {
      dispatch(removeNotification(id));
    },
    [dispatch]
  );

  const clearNotifications = useCallback(() => {
    dispatch(clearAllNotifications());
  }, [dispatch]);

  const setLoading = useCallback(
    (isLoading) => {
      dispatch(setGlobalLoading(isLoading));
    },
    [dispatch]
  );

  const setPageLoad = useCallback(
    (isLoading) => {
      dispatch(setPageLoading(isLoading));
    },
    [dispatch]
  );

  const updateFilter = useCallback(
    (key, value) => {
      dispatch(setFilter(key, value));
    },
    [dispatch]
  );

  const resetFilters = useCallback(() => {
    dispatch(clearFilters());
  }, [dispatch]);

  const setSearch = useCallback(
    (query) => {
      dispatch(setSearchQuery(query));
    },
    [dispatch]
  );

  const clearSearch = useCallback(() => {
    dispatch(clearSearchQuery());
  }, [dispatch]);

  // Helper to check if a modal is active
  const isModalOpen = useCallback(
    (modalId) => {
      return activeModal === modalId;
    },
    [activeModal]
  );

  // Helper to get a filter value
  const getFilter = useCallback(
    (key, defaultValue = null) => {
      return filters[key] !== undefined ? filters[key] : defaultValue;
    },
    [filters]
  );

  return {
    // State
    sidebarOpen,
    activeModal,
    modalData,
    notifications,
    globalLoading,
    pageLoading,
    filters,
    searchQuery,
    // Actions
    toggle,
    setSidebar,
    open,
    close,
    notify,
    dismissNotification,
    clearNotifications,
    setLoading,
    setPageLoad,
    updateFilter,
    resetFilters,
    setSearch,
    clearSearch,
    // Helpers
    isModalOpen,
    getFilter,
  };
};
