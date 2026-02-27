import {
  FETCH_DRIVER_PROFILE_REQUEST,
  FETCH_DRIVER_PROFILE_SUCCESS,
  FETCH_DRIVER_PROFILE_FAIL,
  SET_DRIVER_ONLINE_STATUS,
  UPDATE_DRIVER_LOCATION,
  SET_ASSIGNED_VEHICLE,
  CLEAR_ASSIGNED_VEHICLE,
  SET_INCOMING_BOOKING,
  CLEAR_INCOMING_BOOKING,
  ACCEPT_BOOKING_REQUEST,
  ACCEPT_BOOKING_SUCCESS,
  ACCEPT_BOOKING_FAIL,
  DECLINE_BOOKING_REQUEST,
  DECLINE_BOOKING_SUCCESS,
  DECLINE_BOOKING_FAIL,
  SET_ACTIVE_HIRE,
  UPDATE_HIRE_STAGE,
  CLEAR_ACTIVE_HIRE,
  START_TRIP_REQUEST,
  START_TRIP_SUCCESS,
  START_TRIP_FAIL,
  COMPLETE_TRIP_REQUEST,
  COMPLETE_TRIP_SUCCESS,
  COMPLETE_TRIP_FAIL,
  CLEAR_DRIVER_ERROR,
} from "../constants/DriverConstants";

const initialState = {
  profile: null,
  assignedVehicle: null,
  isOnline: false,
  currentLocation: null,
  incomingBooking: null,
  activeHire: null,
  hireStage: "idle", // idle, pickup, in-progress, completed
  loading: false,
  error: null,
};

export const DriverReducer = (state = initialState, action) => {
  switch (action.type) {
    case FETCH_DRIVER_PROFILE_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case FETCH_DRIVER_PROFILE_SUCCESS:
      return {
        ...state,
        loading: false,
        profile: action.payload,
        error: null,
      };

    case FETCH_DRIVER_PROFILE_FAIL:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    case SET_DRIVER_ONLINE_STATUS:
      return {
        ...state,
        isOnline: action.payload,
      };

    case UPDATE_DRIVER_LOCATION:
      return {
        ...state,
        currentLocation: {
          lat: action.payload.lat,
          lng: action.payload.lng,
          timestamp: action.payload.timestamp || Date.now(),
        },
      };

    case SET_ASSIGNED_VEHICLE:
      return {
        ...state,
        assignedVehicle: action.payload,
      };

    case CLEAR_ASSIGNED_VEHICLE:
      return {
        ...state,
        assignedVehicle: null,
      };

    case SET_INCOMING_BOOKING:
      return {
        ...state,
        incomingBooking: action.payload,
      };

    case CLEAR_INCOMING_BOOKING:
      return {
        ...state,
        incomingBooking: null,
      };

    case ACCEPT_BOOKING_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case ACCEPT_BOOKING_SUCCESS:
      return {
        ...state,
        loading: false,
        incomingBooking: null,
        activeHire: action.payload,
        hireStage: "pickup",
        error: null,
      };

    case ACCEPT_BOOKING_FAIL:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    case DECLINE_BOOKING_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case DECLINE_BOOKING_SUCCESS:
      return {
        ...state,
        loading: false,
        incomingBooking: null,
        error: null,
      };

    case DECLINE_BOOKING_FAIL:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    case SET_ACTIVE_HIRE:
      return {
        ...state,
        activeHire: action.payload,
      };

    case UPDATE_HIRE_STAGE:
      return {
        ...state,
        hireStage: action.payload,
      };

    case CLEAR_ACTIVE_HIRE:
      return {
        ...state,
        activeHire: null,
        hireStage: "idle",
      };

    case START_TRIP_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case START_TRIP_SUCCESS:
      return {
        ...state,
        loading: false,
        hireStage: "in-progress",
        error: null,
      };

    case START_TRIP_FAIL:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    case COMPLETE_TRIP_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case COMPLETE_TRIP_SUCCESS:
      return {
        ...state,
        loading: false,
        activeHire: null,
        hireStage: "idle",
        error: null,
      };

    case COMPLETE_TRIP_FAIL:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    case CLEAR_DRIVER_ERROR:
      return {
        ...state,
        error: null,
      };

    default:
      return state;
  }
};
