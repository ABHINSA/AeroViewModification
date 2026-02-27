// src/components/HireAssistanceBubble.jsx
// Google Maps navigation bubble for DriverTrip - EN and IP stages only
import React, { useState, useEffect, useRef, useCallback } from 'react';

const HireAssistanceBubble = ({
  tripStage = null, // "heading_to_pickup" (EN) or "trip_started" (IP)
  pickupLocation = null, // { lat, lng }
  destinationLocation = null, // { lat, lng }
  driverLocation = null, // { lat, lng }
  onEmergency = () => {},
}) => {
  // Dragging state
  const [position, setPosition] = useState({ x: window.innerWidth - 90, y: window.innerHeight - 200 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isExpanded, setIsExpanded] = useState(false);
  const [isPulsing, setIsPulsing] = useState(true);
  const bubbleRef = useRef(null);

  // Only show for EN (heading_to_pickup) or IP (trip_started) stages
  const isEnRoute = tripStage === "heading_to_pickup";
  const isInProgress = tripStage === "trip_started";
  const shouldShow = isEnRoute || isInProgress;

  // Load saved position from localStorage
  useEffect(() => {
    const savedPosition = localStorage.getItem("hire_bubble_position");
    if (savedPosition) {
      try {
        const pos = JSON.parse(savedPosition);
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

  // Handle touch/mouse start
  const handleDragStart = (e) => {
    e.preventDefault();
    e.stopPropagation();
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
      localStorage.setItem("hire_bubble_position", JSON.stringify(position));

      // Snap to edge
      const midX = window.innerWidth / 2;
      const snapX = position.x < midX ? 10 : window.innerWidth - 80;
      setPosition((prev) => ({ ...prev, x: snapX }));
      localStorage.setItem("hire_bubble_position", JSON.stringify({ ...position, x: snapX }));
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

  // Open Google Maps with correct route
  const handleOpenMaps = () => {
    let fromLat, fromLng, toLat, toLng;

    if (isEnRoute) {
      // EN stage: Driver's current location → Pickup location
      if (!driverLocation || !pickupLocation) {
        console.warn("[HireAssistanceBubble] Missing driver or pickup location for EN route");
        return;
      }
      fromLat = driverLocation.lat;
      fromLng = driverLocation.lng;
      toLat = pickupLocation.lat;
      toLng = pickupLocation.lng;
      console.log("[HireAssistanceBubble] EN stage - Route: Driver →", fromLat, fromLng, "→ Pickup →", toLat, toLng);
    } else if (isInProgress) {
      // IP stage: Pickup location → End location
      if (!pickupLocation || !destinationLocation) {
        console.warn("[HireAssistanceBubble] Missing pickup or destination location for IP route");
        return;
      }
      fromLat = pickupLocation.lat;
      fromLng = pickupLocation.lng;
      toLat = destinationLocation.lat;
      toLng = destinationLocation.lng;
      console.log("[HireAssistanceBubble] IP stage - Route: Pickup →", fromLat, fromLng, "→ Destination →", toLat, toLng);
    } else {
      return;
    }

    const fromLocation = `${fromLat},${fromLng}`;
    const toLocation = `${toLat},${toLng}`;

    const userAgent = navigator.userAgent.toLowerCase();
    const isAndroid = /android/.test(userAgent);
    const isIOS = /iphone|ipad|ipod/.test(userAgent);

    if (isAndroid) {
      // Try native Google Maps first, then fallback to web
      const nativeUrl = `google.navigation:q=${toLocation}&mode=d`;
      const fallbackUrl = `https://www.google.com/maps/dir/?api=1&origin=${fromLocation}&destination=${toLocation}&travelmode=driving`;
      
      window.location.href = nativeUrl;
      setTimeout(() => {
        window.location.href = fallbackUrl;
      }, 500);
    } else if (isIOS) {
      // Apple Maps for iOS
      const url = `maps://maps.apple.com/?saddr=${fromLocation}&daddr=${toLocation}&dirflg=d`;
      window.location.href = url;
    } else {
      // Web fallback
      const url = `https://www.google.com/maps/dir/?api=1&origin=${fromLocation}&destination=${toLocation}&travelmode=driving`;
      window.open(url, '_blank');
    }

    setIsExpanded(false);
  };

  // Handle emergency alert
  const handleEmergency = () => {
    // Directly trigger callback to show custom modal instead of browser confirm
    onEmergency();
    setIsExpanded(false);
  };

  // Get stage-specific info
  const getStageInfo = () => {
    if (isEnRoute) {
      return {
        icon: "🗺️",
        label: "To Pickup",
        color: "from-blue-500 to-indigo-600",
        description: "Navigate to pickup point",
      };
    } else if (isInProgress) {
      return {
        icon: "🛣️",
        label: "To Drop",
        color: "from-purple-500 to-pink-600",
        description: "Navigate to destination",
      };
    }
    return { icon: "🗺️", label: "Maps", color: "from-gray-500 to-gray-600", description: "" };
  };

  // Don't render if not EN or IP stage
  if (!shouldShow) {
    return null;
  }

  const stageInfo = getStageInfo();

  return (
    <>
      {/* Floating Bubble */}
      <div
        ref={bubbleRef}
        className={`fixed z-[9998] select-none touch-none ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        style={{
          left: `${position.x}px`,
          top: `${position.y}px`,
          transition: isDragging ? "none" : "left 0.3s ease-out",
        }}
        onMouseDown={handleDragStart}
        onTouchStart={handleDragStart}
      >
        {/* Main Bubble */}
        <div
          onClick={() => !isDragging && setIsExpanded(true)}
          className={`
            relative flex items-center justify-center
            w-16 h-16 rounded-full shadow-2xl
            bg-gradient-to-br ${stageInfo.color}
            border-4 border-white
            ${isPulsing ? "animate-pulse" : ""}
            transition-all duration-300 ease-out
            hover:scale-110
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

          {/* Stage badge */}
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-white text-gray-800 px-2 py-0.5 rounded-full text-[10px] font-bold shadow-lg whitespace-nowrap">
            {stageInfo.label}
          </div>
        </div>
      </div>

      {/* Modal Popup */}
      {isExpanded && (
        <div 
          className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4"
          onClick={() => setIsExpanded(false)}
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={`bg-gradient-to-r ${stageInfo.color} text-white p-4`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{stageInfo.icon}</span>
                  <div>
                    <h3 className="text-lg font-bold">Navigation</h3>
                    <p className="text-white/80 text-sm">{stageInfo.description}</p>
                  </div>
                </div>
                <button
                  className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition"
                  onClick={() => setIsExpanded(false)}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-4 space-y-3">
              {/* Route info */}
              <div className="bg-gray-50 rounded-xl p-3">
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <div className="w-0.5 h-8 bg-gray-300"></div>
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  </div>
                  <div className="flex-1">
                    <div className="text-sm">
                      <span className="text-gray-500">From: </span>
                      <span className="font-semibold text-gray-800">
                        {isEnRoute ? "Your Location" : "Pickup Point"}
                      </span>
                    </div>
                    <div className="text-sm mt-4">
                      <span className="text-gray-500">To: </span>
                      <span className="font-semibold text-gray-800">
                        {isEnRoute ? "Pickup Point" : "Destination"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Open Maps Button */}
              <button 
                className={`w-full py-4 rounded-xl bg-gradient-to-r ${stageInfo.color} text-white font-bold text-lg shadow-lg flex items-center justify-center gap-3 hover:opacity-90 transition`}
                onClick={handleOpenMaps}
              >
                <span className="text-2xl">🗺️</span>
                <span>Open Google Maps</span>
              </button>

              {/* Emergency Button */}
              <button 
                className="w-full py-3 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition"
                onClick={handleEmergency}
              >
                <span>🚨</span>
                <span>Emergency Alert</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default HireAssistanceBubble;

