import {
  SET_CURRENT_POSITION,
  SET_LOCATION_ERROR,
  CLEAR_LOCATION_ERROR,
  START_WATCHING_LOCATION,
  STOP_WATCHING_LOCATION,
  SET_MAP_CENTER,
  SET_MAP_ZOOM,
  SET_PICKUP_LOCATION,
  SET_DESTINATION_LOCATION,
  CLEAR_ROUTE_LOCATIONS,
} from "../constants/LocationConstants";

const initialState = {
  currentPosition: null,
  error: null,
  isWatching: false,
  mapCenter: null,
  mapZoom: 13,
  pickupLocation: null,
  destinationLocation: null,
};

export const LocationReducer = (state = initialState, action) => {
  switch (action.type) {
    case SET_CURRENT_POSITION:
      return {
        ...state,
        currentPosition: {
          lat: action.payload.lat,
          lng: action.payload.lng,
          accuracy: action.payload.accuracy,
          timestamp: action.payload.timestamp || Date.now(),
        },
        error: null,
      };

    case SET_LOCATION_ERROR:
      return {
        ...state,
        error: action.payload,
      };

    case CLEAR_LOCATION_ERROR:
      return {
        ...state,
        error: null,
      };

    case START_WATCHING_LOCATION:
      return {
        ...state,
        isWatching: true,
      };

    case STOP_WATCHING_LOCATION:
      return {
        ...state,
        isWatching: false,
      };

    case SET_MAP_CENTER:
      return {
        ...state,
        mapCenter: {
          lat: action.payload.lat,
          lng: action.payload.lng,
        },
      };

    case SET_MAP_ZOOM:
      return {
        ...state,
        mapZoom: action.payload,
      };

    case SET_PICKUP_LOCATION:
      return {
        ...state,
        pickupLocation: action.payload,
      };

    case SET_DESTINATION_LOCATION:
      return {
        ...state,
        destinationLocation: action.payload,
      };

    case CLEAR_ROUTE_LOCATIONS:
      return {
        ...state,
        pickupLocation: null,
        destinationLocation: null,
      };

    default:
      return state;
  }
};
