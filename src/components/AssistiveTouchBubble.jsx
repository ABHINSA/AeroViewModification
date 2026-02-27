// src/components/AssistiveTouchBubble.jsx
// iPhone-style floating bubble for drivers to quickly return to active trip
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import api from "../services/api";

const AssistiveTouchBubble = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userDetails } = useSelector((state) => state.auth);

  // Active booking state
  const [activeBooking, setActiveBooking] = useState(null);
  const [isVisible, setIsVisible] = useState(false);

  // Dragging state
  const [position, setPosition] = useState({ x: 20, y: window.innerHeight - 150 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const bubbleRef = useRef(null);

  // Animation state
  const [isExpanded, setIsExpanded] = useState(false);
  const [isPulsing, setIsPulsing] = useState(true);

  // Check if user is a driver - role can be "driver" or "D"
  const isDriver = userDetails?.role?.toLowerCase() === "driver" || userDetails?.role === "D";
  const driverSno = userDetails?.ServiceNo || userDetails?.serviceNo;

  // Fetch active bookings for this driver
  const fetchActiveBooking = useCallback(async () => {
    console.log("[AssistiveTouchBubble] Checking - isDriver:", isDriver, "driverSno:", driverSno, "userDetails:", userDetails);
    
    if (!isDriver || !driverSno) {
      console.log("[AssistiveTouchBubble] Not a driver or no driverSno, hiding bubble");
      setIsVisible(false);
      return;
    }

    try {
      const res = await api.get("/BookingDetails/GetBookingDetails");
      const allBookings = res.data?.resultSet || [];

      console.log("[AssistiveTouchBubble] All bookings:", allBookings.length);

      // Find active booking (A, EN, IP) for this driver
      const activeStatuses = ["A", "ACTIVE", "EN", "ENROUTE", "E", "IP", "INPROGRESS", "IN PROGRESS"];
      
      const driverActiveBooking = allBookings.find((booking) => {
        const status = booking.status?.toUpperCase().trim() || "";
        const matches = booking.dSNo === driverSno && activeStatuses.includes(status);
        if (booking.dSNo === driverSno) {
          console.log("[AssistiveTouchBubble] Booking", booking.bId, "status:", status, "matches:", matches);
        }
        return matches;
      });

      if (driverActiveBooking) {
        console.log("[AssistiveTouchBubble] Found active booking:", driverActiveBooking.bId, "status:", driverActiveBooking.status);
        setActiveBooking(driverActiveBooking);
        setIsVisible(true);
        // Save to localStorage for persistence
        localStorage.setItem("driver_active_booking", JSON.stringify(driverActiveBooking));
      } else {
        console.log("[AssistiveTouchBubble] No active booking found for driver:", driverSno);
        setActiveBooking(null);
        setIsVisible(false);
        localStorage.removeItem("driver_active_booking");
      }
    } catch (err) {
      console.error("[AssistiveTouchBubble] Failed to fetch bookings:", err);
      // Try to use cached booking
      const cached = localStorage.getItem("driver_active_booking");
      if (cached) {
        try {
          setActiveBooking(JSON.parse(cached));
          setIsVisible(true);
        } catch {
          setIsVisible(false);
        }
      }
    }
  }, [isDriver, driverSno, userDetails]);

  // Load saved position from localStorage
  useEffect(() => {
    const savedPosition = localStorage.getItem("bubble_position");
    if (savedPosition) {
      try {
        const pos = JSON.parse(savedPosition);
        // Validate position is within viewport
        const maxX = window.innerWidth - 70;
        const maxY = window.innerHeight - 70;
        setPosition({
          x: Math.min(Math.max(0, pos.x), maxX),
          y: Math.min(Math.max(0, pos.y), maxY),
        });
      } catch {
        // Use default position
      }
    }
  }, []);

  // Fetch active booking on mount and periodically
  useEffect(() => {
    if (!isDriver) return;

    // Initial fetch
    fetchActiveBooking();

    // Poll every 10 seconds
    const interval = setInterval(fetchActiveBooking, 10000);

    return () => clearInterval(interval);
  }, [isDriver, fetchActiveBooking]);

  // Re-check when route changes
  useEffect(() => {
    if (isDriver) {
      fetchActiveBooking();
    }
  }, [location.pathname, isDriver, fetchActiveBooking]);

  // Handle touch/mouse start
  const handleDragStart = (e) => {
    e.preventDefault();
    const clientX = e.type === "touchstart" ? e.touches[0].clientX : e.clientX;
    const clientY = e.type === "touchstart" ? e.touches[0].clientY : e.clientY;

    setIsDragging(true);
    setDragStart({
      x: clientX - position.x,
      y: clientY - position.y,
    });
    setIsPulsing(false);
  };

  // Handle touch/mouse move
  const handleDragMove = useCallback(
    (e) => {
      if (!isDragging) return;

      const clientX = e.type === "touchmove" ? e.touches[0].clientX : e.clientX;
      const clientY = e.type === "touchmove" ? e.touches[0].clientY : e.clientY;

      const newX = clientX - dragStart.x;
      const newY = clientY - dragStart.y;

      // Keep bubble within viewport
      const maxX = window.innerWidth - 70;
      const maxY = window.innerHeight - 70;

      setPosition({
        x: Math.min(Math.max(0, newX), maxX),
        y: Math.min(Math.max(0, newY), maxY),
      });
    },
    [isDragging, dragStart]
  );

  // Handle touch/mouse end
  const handleDragEnd = useCallback(() => {
    if (isDragging) {
      setIsDragging(false);
      setIsPulsing(true);
      // Save position to localStorage
      localStorage.setItem("bubble_position", JSON.stringify(position));

      // Snap to edge
      const midX = window.innerWidth / 2;
      const snapX = position.x < midX ? 10 : window.innerWidth - 80;
      setPosition((prev) => ({ ...prev, x: snapX }));
      localStorage.setItem("bubble_position", JSON.stringify({ ...position, x: snapX }));
    }
  }, [isDragging, position]);

  // Add global event listeners for dragging
  useEffect(() => {
    if (isDragging) {
      window.addEventListener("mousemove", handleDragMove);
      window.addEventListener("mouseup", handleDragEnd);
      window.addEventListener("touchmove", handleDragMove, { passive: false });
      window.addEventListener("touchend", handleDragEnd);
    }

    return () => {
      window.removeEventListener("mousemove", handleDragMove);
      window.removeEventListener("mouseup", handleDragEnd);
      window.removeEventListener("touchmove", handleDragMove);
      window.removeEventListener("touchend", handleDragEnd);
    };
  }, [isDragging, handleDragMove, handleDragEnd]);

  // Handle bubble click - navigate to DriverTrip
  const handleBubbleClick = () => {
    if (isDragging) return; // Don't navigate if we were dragging

    if (activeBooking?.bId) {
      console.log("[AssistiveTouchBubble] Navigating to trip:", activeBooking.bId);
      navigate(`/driver-trip/${activeBooking.bId}`);
    }
  };

  // Get stage info for display
  const getStageInfo = () => {
    if (!activeBooking) return { label: "Trip", color: "from-blue-500 to-blue-600", icon: "🚗" };

    const status = activeBooking.status?.toUpperCase().trim() || "";

    if (status === "IP" || status === "INPROGRESS" || status === "IN PROGRESS") {
      return { label: "On Trip", color: "from-purple-500 to-purple-600", icon: "🚗" };
    } else if (status === "EN" || status === "ENROUTE" || status === "E") {
      return { label: "En Route", color: "from-blue-500 to-blue-600", icon: "📍" };
    } else {
      return { label: "Active", color: "from-green-500 to-green-600", icon: "✅" };
    }
  };

  // Don't render if not driver or no active booking
  if (!isDriver || !isVisible || !activeBooking) {
    return null;
  }

  const stageInfo = getStageInfo();

  return (
    <>
      {/* Floating Bubble */}
      <div
        ref={bubbleRef}
        className={`fixed z-[9999] select-none touch-none ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        style={{
          left: `${position.x}px`,
          top: `${position.y}px`,
          transition: isDragging ? "none" : "left 0.3s ease-out",
        }}
        onMouseDown={handleDragStart}
        onTouchStart={handleDragStart}
        onClick={handleBubbleClick}
        onMouseEnter={() => setIsExpanded(true)}
        onMouseLeave={() => setIsExpanded(false)}
      >
        {/* Main Bubble */}
        <div
          className={`
            relative flex items-center justify-center
            w-16 h-16 rounded-full shadow-2xl
            bg-gradient-to-br ${stageInfo.color}
            border-4 border-white
            ${isPulsing ? "animate-pulse" : ""}
            transition-all duration-300 ease-out
            ${isExpanded ? "scale-110" : "scale-100"}
          `}
        >
          {/* Pulse ring effect */}
          <div
            className={`
              absolute inset-0 rounded-full
              bg-gradient-to-br ${stageInfo.color}
              animate-ping opacity-30
            `}
          />

          {/* Icon */}
          <span className="text-2xl z-10">{stageInfo.icon}</span>

          {/* Notification badge */}
          <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center border-2 border-white">
            <span className="text-white text-xs font-bold">1</span>
          </div>
        </div>

        {/* Expanded label - shows on hover */}
        <div
          className={`
            absolute top-1/2 -translate-y-1/2
            ${position.x < window.innerWidth / 2 ? "left-20" : "right-20"}
            bg-gray-900 text-white px-3 py-2 rounded-lg shadow-lg
            whitespace-nowrap text-sm font-semibold
            transition-all duration-300
            ${isExpanded ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none"}
          `}
        >
          <div className="flex items-center gap-2">
            <span>{stageInfo.icon}</span>
            <span>{stageInfo.label}</span>
            <span className="text-gray-300">•</span>
            <span className="text-gray-300">Tap to open</span>
          </div>
          {/* Arrow */}
          <div
            className={`
              absolute top-1/2 -translate-y-1/2 w-0 h-0
              border-t-8 border-b-8 border-transparent
              ${position.x < window.innerWidth / 2 
                ? "-left-2 border-r-8 border-r-gray-900" 
                : "-right-2 border-l-8 border-l-gray-900"
              }
            `}
          />
        </div>
      </div>

      {/* Semi-transparent overlay to show active trip reminder - only on non-trip pages */}
      {!location.pathname.includes("/driver-trip") && (
        <div
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[9998] 
                     bg-black/80 text-white px-4 py-2 rounded-full
                     text-sm font-medium shadow-lg
                     animate-bounce"
          style={{ animationDuration: "2s" }}
        >
          <span className="mr-2">👆</span>
          You have an active trip! Tap the bubble to continue.
        </div>
      )}
    </>
  );
};

export default AssistiveTouchBubble;
