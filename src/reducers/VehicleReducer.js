import {
  FETCH_ALL_VEHICLES_REQUEST,
  FETCH_ALL_VEHICLES_SUCCESS,
  FETCH_ALL_VEHICLES_FAIL,
  ADD_VEHICLE_REQUEST,
  ADD_VEHICLE_SUCCESS,
  ADD_VEHICLE_FAIL,
  UPDATE_VEHICLE_REQUEST,
  UPDATE_VEHICLE_SUCCESS,
  UPDATE_VEHICLE_FAIL,
  DELETE_VEHICLE_REQUEST,
  DELETE_VEHICLE_SUCCESS,
  DELETE_VEHICLE_FAIL,
  UPDATE_VEHICLE_LOCATION,
  SET_VEHICLE_ONLINE_STATUS,
  SELECT_VEHICLE,
  CLEAR_VEHICLE_SELECTION,
  CLEAR_VEHICLE_ERROR,
} from "../constants/VehicleConstants";

const initialState = {
  vehicles: [],
  loading: false,
  error: null,
  selectedVehicle: null,
  realTimeLocations: {}, // { vehicleId: { lat, lng, timestamp } }
};

export const VehicleReducer = (state = initialState, action) => {
  switch (action.type) {
    case FETCH_ALL_VEHICLES_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case FETCH_ALL_VEHICLES_SUCCESS:
      return {
        ...state,
        loading: false,
        vehicles: action.payload,
        error: null,
      };

    case FETCH_ALL_VEHICLES_FAIL:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    case ADD_VEHICLE_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case ADD_VEHICLE_SUCCESS:
      return {
        ...state,
        loading: false,
        vehicles: [...state.vehicles, action.payload],
        error: null,
      };

    case ADD_VEHICLE_FAIL:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    case UPDATE_VEHICLE_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case UPDATE_VEHICLE_SUCCESS:
      return {
        ...state,
        loading: false,
        vehicles: state.vehicles.map((vehicle) =>
          vehicle.vId === action.payload.vId ? action.payload : vehicle
        ),
        error: null,
      };

    case UPDATE_VEHICLE_FAIL:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    case DELETE_VEHICLE_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case DELETE_VEHICLE_SUCCESS:
      return {
        ...state,
        loading: false,
        vehicles: state.vehicles.filter(
          (vehicle) => vehicle.vId !== action.payload
        ),
        error: null,
      };

    case DELETE_VEHICLE_FAIL:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    case UPDATE_VEHICLE_LOCATION:
      return {
        ...state,
        realTimeLocations: {
          ...state.realTimeLocations,
          [action.payload.vehicleId]: {
            lat: action.payload.lat,
            lng: action.payload.lng,
            timestamp: action.payload.timestamp || Date.now(),
          },
        },
      };

    case SET_VEHICLE_ONLINE_STATUS:
      return {
        ...state,
        vehicles: state.vehicles.map((vehicle) =>
          vehicle.vId === action.payload.vehicleId
            ? { ...vehicle, oStatus: action.payload.oStatus }
            : vehicle
        ),
      };

    case SELECT_VEHICLE:
      return {
        ...state,
        selectedVehicle: action.payload,
      };

    case CLEAR_VEHICLE_SELECTION:
      return {
        ...state,
        selectedVehicle: null,
      };

    case CLEAR_VEHICLE_ERROR:
      return {
        ...state,
        error: null,
      };

    default:
      return state;
  }
};
