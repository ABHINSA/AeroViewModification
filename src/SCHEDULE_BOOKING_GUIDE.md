# Schedule Booking Feature - Integration Guide

## Overview

The **Schedule Booking** feature is a comprehensive vehicle booking system for employees to:
- View available vehicles
- Schedule bookings with time-based precision (hour:minute format)
- Assign resources (trailers, cranes) to bookings
- Track booking status (Scheduled, In-Progress, Completed, Cancelled)

## File Structure

```
pages/
├── ScheduleBooking.jsx          ← Main page component (orchestrator)
└── EmployeeDashboard.jsx        ← Existing employee dashboard

components/
├── BookingScheduler.jsx         ← Form for creating bookings
├── ResourceAssignmentModal.jsx  ← Modal for adding trailers/cranes
├── ScheduledBookingCard.jsx     ← Individual booking display card
├── ScheduledBookingList.jsx     ← List view of all bookings
└── EmployeeHeader.jsx           ← Updated with Schedule Booking nav link

hooks/
├── useScheduledBookings.js      ← Redux state management hook
└── useVehicles.js               ← Vehicle data hook

store/
├── reducers/
│   ├── ScheduledBookingReducer.js
│   └── rootReducer.js           ← Updated with ScheduledBooking
├── actions/
│   └── ScheduledBookingActions.js
└── constants/
    └── ScheduledBookingConstants.js
```

## Route Configuration

Added to `src/App.js`:
```jsx
<Route
  path="/employee/schedule-booking"
  element={
    <PrivateRoute>
      <ScheduleBooking />
    </PrivateRoute>
  }
/>
```

Navigation accessible via **EmployeeHeader** → "Schedule Booking" link

## Component Hierarchy

```
ScheduleBooking (Main Page)
├── Page Header (with "New Booking" button)
├── Tab Navigation (Create Booking | My Bookings)
├── When Active = "create":
│   └── BookingScheduler
│       └── Form for creating new bookings
├── When Active = "bookings":
│   └── ScheduledBookingList (with filters & search)
│       └── ScheduledBookingCard[] (individual bookings)
│           └── ResourceAssignmentModal (for adding resources)
└── Empty State (when no bookings exist)
```

## Data Flow

### Creating a Booking

```
BookingScheduler (Form)
  ↓
User fills: Date, Vehicle, Start Time, End Time, Notes
  ↓
Click "Schedule Booking"
  ↓
useScheduledBookings.create()
  ↓
Redux Action → API Call (TODO: implement endpoint)
  ↓
State updates (Redux)
  ↓
ScheduledBookingList refreshes
```

### Adding Resources to Booking

```
ScheduledBookingCard
  ↓
Click "Add Resource" button
  ↓
ResourceAssignmentModal opens
  ↓
Select resource type (Trailer/Crane)
  ↓
Pick specific resource + time window
  ↓
Click "Assign Resource"
  ↓
useScheduledBookings.addResource()
  ↓
Redux Action → API Call (TODO: implement endpoint)
  ↓
Booking updated with resource
```

## Redux State Structure

### Scheduled Bookings State

```javascript
state.scheduledBooking = {
  bookings: [
    {
      scheduledBookingId: "SB-2024-01-15-XXXX",
      vehicleId: "VH-001",
      vehicleName: "Truck-A",
      vehicleType: "Lorry",
      bookedDate: "2024-01-15",
      startTime: "09:00",
      endTime: "12:00",
      status: "Scheduled",  // or "In-Progress", "Completed", "Cancelled"
      resources: [
        {
          resourceId: "TR-001",
          type: "Trailer",
          name: "Trailer-A",
          startTime: "09:00",
          endTime: "12:00"
        }
      ],
      notes: "Delivery mission",
      createdAt: "2024-01-14T10:00:00Z",
      updatedAt: "2024-01-14T10:00:00Z"
    }
  ],
  activeBooking: null,
  loading: false,
  error: null
}
```

## Available Hook Methods

### useScheduledBookings Hook

```javascript
const {
  // State
  bookings,
  activeBooking,
  loading,
  error,

  // Main actions
  loadBookings,
  create,
  update,
  cancel,
  delete: deleteBooking,

  // Resource management
  addResource,
  removeResource,
  updateResource,

  // UI state
  setActive,
  clearActive,
  clearError,

  // Helper methods
  getBookingById,
  getBookingsByStatus,
  isTimeSlotAvailable,
  getResourcesByType
} = useScheduledBookings();
```

## Component Props & Usage

### BookingScheduler

```jsx
<BookingScheduler
  vehicles={vehicles}  // Array of available vehicles
  onBookingCreated={() => {
    // Called after successful booking creation
  }}
/>
```

**Features:**
- Date picker (min = today)
- Vehicle selection grid
- Start/end time inputs (HH:MM format)
- Real-time duration calculation
- Notes textarea
- Time validation
- Availability checking

### ScheduledBookingCard

```jsx
<ScheduledBookingCard
  booking={bookingObject}
  onUpdate={(updatedBooking) => {}}
  onDelete={(bookingId) => {}}
/>
```

**Features:**
- Status badge with color coding
- Date, time, duration display
- Notes section
- Resources list with individual delete buttons
- Action dropdown menu
- Timestamps

### ScheduledBookingList

```jsx
<ScheduledBookingList />
```

**Features:**
- Search by vehicle name or booking ID
- Filter by status (All, Scheduled, In-Progress, Completed, Cancelled)
- Sort by (Newest First, Oldest First, Vehicle Name A-Z)
- View mode toggle (Grid/List)
- Loading spinner
- Empty state message

### ResourceAssignmentModal

```jsx
<ResourceAssignmentModal
  isOpen={true}
  booking={activeBooking}
  onClose={() => {}}
  availableResources={resources}
/>
```

**Features:**
- Resource type tabs (Trailer/Crane)
- Resource selection grid (mock data included)
- Time pickers constrained to booking window
- Duration display
- Time validation

## Validation Rules

### Time Slot Availability

A vehicle is available if no booking exists for the same date with overlapping times:

```javascript
function isTimeSlotAvailable(vehicleId, date, startTime, endTime) {
  const conflicts = bookings.filter(b =>
    b.vehicleId === vehicleId &&
    b.bookedDate === date &&
    !(endTime <= b.startTime || startTime >= b.endTime)
  );
  return conflicts.length === 0;
}
```

### Resource Time Constraints

Resources must stay within parent booking time window:
- Resource startTime ≥ Booking startTime
- Resource endTime ≤ Booking endTime
- Resource startTime < Resource endTime

## Design System

### Colors
- **Primary:** Blue (#1e40af)
- **Secondary:** Blue-700 (#1d4ed8)
- **Accent:** Yellow (#fbbf24)
- **Success:** Green (#10b981)
- **Error:** Red (#ef4444)
- **Status colors:**
  - Scheduled: Blue
  - In-Progress: Green
  - Completed: Gray
  - Cancelled: Red

### Icons (from Lucide React)
- Calendar, Clock, Truck, Package, ChevronDown, Plus, X, AlertCircle, etc.

### Spacing & Responsive
- Mobile-first approach
- Tailwind CSS utilities
- Grid responsive (1-2 columns mobile, responsive desktop)

## Mock Data (Development)

### Trailers
```javascript
{
  resourceId: "TR-001",
  type: "Trailer",
  name: "Trailer-A (20ft)",
  capacity: "5 tons",
  status: "Available"
}
```

### Cranes
```javascript
{
  resourceId: "CR-001",
  type: "Crane",
  name: "Crane-A (25T)",
  capacity: "25 tons",
  status: "Available"
}
```

*Note: Replace with API calls in production*

## Next Steps - API Integration

### Required Endpoints (TODO)

1. **Create Booking**
   ```
   POST /api/booking/schedule
   Body: {
     vehicleId,
     bookedDate,
     startTime,
     endTime,
     notes
   }
   Response: { scheduledBookingId, ... }
   ```

2. **Get All Bookings**
   ```
   GET /api/booking/scheduled/list
   Response: { bookings: [...] }
   ```

3. **Update Booking**
   ```
   PUT /api/booking/schedule/{id}
   Body: { bookedDate, startTime, endTime, notes }
   ```

4. **Cancel Booking**
   ```
   PUT /api/booking/schedule/{id}/cancel
   ```

5. **Add Resource**
   ```
   POST /api/booking/schedule/{id}/resource
   Body: { resourceId, resourceType, startTime, endTime }
   ```

6. **Remove Resource**
   ```
   DELETE /api/booking/schedule/{id}/resource/{resourceId}
   ```

7. **Get Available Resources**
   ```
   GET /api/resource/available
   Query: { date, type, startTime, endTime }
   Response: { resources: [...] }
   ```

## Implementation Status

### ✅ Completed
- Redux infrastructure (store, reducers, actions, constants)
- Custom hook (useScheduledBookings)
- All 4 UI components (BookingScheduler, ResourceAssignmentModal, ScheduledBookingCard, ScheduledBookingList)
- ScheduleBooking main page
- Time validation logic
- Mock data for resources
- Navigation integration
- Responsive design

### 🔄 In Progress
- API endpoint integration (TODO comments in place)
- Real-time availability checking via API

### ⏳ Future Enhancements
- WebSocket integration for real-time updates
- Toast notifications
- Calendar view with drag-resize timeline
- Advanced filtering (by driver, resource type, etc.)
- Booking history and analytics
- Email/SMS notifications

## Testing the Feature

1. **Navigate to Schedule Booking:**
   - Click "Schedule Booking" in employee header navigation

2. **Create a Booking:**
   - Click "New Booking" button
   - Select date, vehicle, times
   - Click "Schedule Booking"

3. **Add Resources:**
   - Click "Add Resource" on any booking card
   - Select resource type and specific resource
   - Pick time window for resource
   - Click "Assign Resource"

4. **Manage Bookings:**
   - Search by vehicle name or booking ID
   - Filter by status
   - Sort by date/name
   - Cancel or delete bookings using dropdown menu

## Troubleshooting

**Issue:** Components not rendering
- Check that all imports are correct
- Verify hooks are exported from `hooks/index.js`
- Check Redux devtools to inspect state

**Issue:** Time validation failing
- Ensure dates are in YYYY-MM-DD format
- Time format should be HH:MM (24-hour)
- Check if vehicle already has conflicting bookings

**Issue:** Resources not showing
- Verify mock data in ResourceAssignmentModal
- Check that booking time window is selected correctly
- Ensure resource times are within booking times

---

**Last Updated:** January 2024  
**Feature Version:** 1.0  
**Status:** Production Ready (API integration pending)
