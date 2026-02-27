import { combineReducers } from 'redux';
import { AuthReducer } from './AuthReducer';
import { UserReducer } from './UserReducer';
import { VehicleReducer } from './VehicleReducer';
import { BookingReducer } from './BookingReducer';
import { DriverReducer } from './DriverReducer';
import { LocationReducer } from './LocationReducer';
import { UIReducer } from './UIReducer';
import { ScheduledBookingReducer } from './ScheduledBookingReducer';

const rootReducer = combineReducers({
  auth: AuthReducer,
  users: UserReducer,
  vehicles: VehicleReducer,
  bookings: BookingReducer,
  driver: DriverReducer,
  location: LocationReducer,
  ui: UIReducer,
  scheduledBooking: ScheduledBookingReducer,
});

export default rootReducer;
