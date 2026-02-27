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

const initialState = {
  sidebarOpen: false,
  activeModal: null,
  modalData: null,
  notifications: [],
  globalLoading: false,
  pageLoading: false,
  filters: {},
  searchQuery: "",
};

export const UIReducer = (state = initialState, action) => {
  switch (action.type) {
    case TOGGLE_SIDEBAR:
      return {
        ...state,
        sidebarOpen: !state.sidebarOpen,
      };

    case SET_SIDEBAR_OPEN:
      return {
        ...state,
        sidebarOpen: action.payload,
      };

    case OPEN_MODAL:
      return {
        ...state,
        activeModal: action.payload.modalId,
        modalData: action.payload.data || null,
      };

    case CLOSE_MODAL:
      return {
        ...state,
        activeModal: null,
        modalData: null,
      };

    case ADD_NOTIFICATION:
      return {
        ...state,
        notifications: [
          ...state.notifications,
          {
            id: action.payload.id || Date.now(),
            type: action.payload.type || "info",
            message: action.payload.message,
            timestamp: Date.now(),
          },
        ],
      };

    case REMOVE_NOTIFICATION:
      return {
        ...state,
        notifications: state.notifications.filter(
          (notification) => notification.id !== action.payload
        ),
      };

    case CLEAR_ALL_NOTIFICATIONS:
      return {
        ...state,
        notifications: [],
      };

    case SET_GLOBAL_LOADING:
      return {
        ...state,
        globalLoading: action.payload,
      };

    case SET_PAGE_LOADING:
      return {
        ...state,
        pageLoading: action.payload,
      };

    case SET_FILTER:
      return {
        ...state,
        filters: {
          ...state.filters,
          [action.payload.key]: action.payload.value,
        },
      };

    case CLEAR_FILTERS:
      return {
        ...state,
        filters: {},
      };

    case SET_SEARCH_QUERY:
      return {
        ...state,
        searchQuery: action.payload,
      };

    case CLEAR_SEARCH_QUERY:
      return {
        ...state,
        searchQuery: "",
      };

    default:
      return state;
  }
};
