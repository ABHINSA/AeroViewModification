import {
  FETCH_ALL_BOOKINGS_REQUEST,
  FETCH_ALL_BOOKINGS_SUCCESS,
  FETCH_ALL_BOOKINGS_FAIL,
  FETCH_MY_BOOKINGS_REQUEST,
  FETCH_MY_BOOKINGS_SUCCESS,
  FETCH_MY_BOOKINGS_FAIL,
  CREATE_BOOKING_REQUEST,
  CREATE_BOOKING_SUCCESS,
  CREATE_BOOKING_FAIL,
  UPDATE_BOOKING_STATUS_REQUEST,
  UPDATE_BOOKING_STATUS_SUCCESS,
  UPDATE_BOOKING_STATUS_FAIL,
  CANCEL_BOOKING_REQUEST,
  CANCEL_BOOKING_SUCCESS,
  CANCEL_BOOKING_FAIL,
  SET_ACTIVE_BOOKING,
  ADD_INCOMING_BOOKING,
  REMOVE_INCOMING_BOOKING,
  CLEAR_BOOKING_ERROR,
} from "../constants/BookingConstants";

const initialState = {
  bookings: [],
  myBookings: [],
  activeBooking: null,
  incomingBookings: [],
  loading: false,
  error: null,
};

export const BookingReducer = (state = initialState, action) => {
  switch (action.type) {
    case FETCH_ALL_BOOKINGS_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case FETCH_ALL_BOOKINGS_SUCCESS:
      return {
        ...state,
        loading: false,
        bookings: action.payload,
        error: null,
      };

    case FETCH_ALL_BOOKINGS_FAIL:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    case FETCH_MY_BOOKINGS_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case FETCH_MY_BOOKINGS_SUCCESS:
      return {
        ...state,
        loading: false,
        myBookings: action.payload,
        error: null,
      };

    case FETCH_MY_BOOKINGS_FAIL:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    case CREATE_BOOKING_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case CREATE_BOOKING_SUCCESS:
      return {
        ...state,
        loading: false,
        bookings: [...state.bookings, action.payload],
        myBookings: [...state.myBookings, action.payload],
        error: null,
      };

    case CREATE_BOOKING_FAIL:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    case UPDATE_BOOKING_STATUS_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case UPDATE_BOOKING_STATUS_SUCCESS:
      return {
        ...state,
        loading: false,
        bookings: state.bookings.map((booking) =>
          booking.bId === action.payload.bId
            ? { ...booking, bStatus: action.payload.status }
            : booking
        ),
        myBookings: state.myBookings.map((booking) =>
          booking.bId === action.payload.bId
            ? { ...booking, bStatus: action.payload.status }
            : booking
        ),
        activeBooking:
          state.activeBooking?.bId === action.payload.bId
            ? { ...state.activeBooking, bStatus: action.payload.status }
            : state.activeBooking,
        error: null,
      };

    case UPDATE_BOOKING_STATUS_FAIL:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    case CANCEL_BOOKING_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case CANCEL_BOOKING_SUCCESS:
      return {
        ...state,
        loading: false,
        bookings: state.bookings.map((booking) =>
          booking.bId === action.payload
            ? { ...booking, bStatus: "Cancelled" }
            : booking
        ),
        myBookings: state.myBookings.map((booking) =>
          booking.bId === action.payload
            ? { ...booking, bStatus: "Cancelled" }
            : booking
        ),
        error: null,
      };

    case CANCEL_BOOKING_FAIL:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    case SET_ACTIVE_BOOKING:
      return {
        ...state,
        activeBooking: action.payload,
      };

    case ADD_INCOMING_BOOKING:
      return {
        ...state,
        incomingBookings: [...state.incomingBookings, action.payload],
      };

    case REMOVE_INCOMING_BOOKING:
      return {
        ...state,
        incomingBookings: state.incomingBookings.filter(
          (booking) => booking.bId !== action.payload
        ),
      };

    case CLEAR_BOOKING_ERROR:
      return {
        ...state,
        error: null,
      };

    default:
      return state;
  }
};
