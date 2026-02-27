# Call Employee Feature Implementation

## Summary
Added a feature that allows drivers to call the employee directly during a trip, with support for SMS as well. The phone number automatically appears in the device's dial pad when the call button is clicked.

## Features Implemented

### 1. **Employee Phone Number Display in Booking Alert**
- Updated `BookingAlertOverlay.jsx` to display employee phone number when booking is received
- Shows mobile number in the overlay alongside employee name and trip details

### 2. **Call Employee Button Component** 
- Created new component: `CallEmployeeButton.jsx`
- Features:
  - **Call Button**: Opens phone dialer with employee's number (uses `tel:` protocol)
  - **SMS Button** (Optional): Opens SMS with employee (uses `sms:` protocol)
  - **Mobile Responsive**: 
    - On mobile: Shows compact "Call" text with icon
    - On desktop: Shows full "Call [Employee Name]" text
    - Buttons stack vertically on mobile, horizontally on desktop
  - **Disabled State**: Grays out buttons if phone number unavailable
  - **Clean Phone Formatting**: Removes special characters before dialing

### 3. **Integration with DriverTrip Page**
- Added employee phone number state and fetching logic
- Added `fetchEmployeePhoneNumber()` function that:
  - Gets employee's ServiceNo from booking's `bookingSno` field
  - Calls user API to fetch employee's MobileNo
  - Stores phone number in state for use in UI

### 4. **Call Button Display During Trip**
- Call button appears in two stages:
  - **At Pickup Stage** (`arrived_at_pickup`): Driver can call to confirm arrival
  - **During Trip** (`trip_started`): Driver can call employee during active trip
- Buttons are integrated seamlessly with existing action buttons
- Maintains responsive design for all screen sizes

## Technical Details

### Mobile-Responsive Design
- Uses Tailwind CSS breakpoints (`sm:`, `md:`)
- **Mobile Layout**:
  - Stacked buttons (full width)
  - Icon + text icon (compact display)
  - Touch-friendly sizing
- **Desktop Layout**:
  - Horizontal layout (Call + SMS side-by-side)
  - Full button text displayed
  - Larger icons

### API Integration
- Fetches user details from `/UserManagement/GetUserManagement` endpoint
- Uses booking's `bookingSno` field to identify employee
- Matches ServiceNo to retrieve MobileNo

### Files Modified/Created
1. **Created**: `src/components/CallEmployeeButton.jsx` - New reusable component
2. **Modified**: `src/pages/DriverTrip.jsx` - Added import, state, fetch function, and UI integration
3. **Modified**: `src/components/BookingAlertOverlay.jsx` - Added phone number display

## User Experience

### On Mobile Device
1. Driver receives booking with employee phone visible in alert overlay
2. During trip, driver can tap "Call" button (compact display)
3. Phone's native dialer opens with employee number automatically filled
4. Driver can review and confirm before calling

### On Desktop
1. Driver sees employee phone in alert overlay
2. During trip, can click "Call [Employee Name]" to open dialer
3. Can also use "SMS" option if needed

## Browser/Device Compatibility
- ✅ iOS: Opens Phone app with number
- ✅ Android: Opens Phone app with number
- ✅ Desktop: Opens dial pad (if available) or shows error
- ✅ Responsive to all screen sizes

## Future Enhancements
- Add call history tracking
- Add failed call notifications
- Add confirmation before calling
- Track call duration
- Integration with backend call logging
