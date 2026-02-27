import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { updateEmergency, getAllVehicles } from "../services/vehicleService";
import { getAllUsers } from "../services/userService";
import chatWS from "../services/chatWebSocket";
import EmergencyNotificationModal from "./EmergencyNotificationModal";
import { toast } from "react-toastify";

const AdminEmergencyAlert = () => {
  const { userDetails, authKey, isAuthenticated } = useSelector((state) => state.auth);
  // Change state to array to hold multiple alerts
  const [emergencyAlerts, setEmergencyAlerts] = useState([]);
  
  // Track resolving status per vehicleId
  const [resolvingIds, setResolvingIds] = useState([]);
  
  // Persist a stable session ID for this component lifecycle
  const [stableUserId, setStableUserId] = useState(null);

  // Check if user is Admin (Case insensitive)
  const role = userDetails?.role?.toLowerCase();
  const isAdmin = role === "admin" || role === "ad";

  useEffect(() => {
    if (userDetails && !stableUserId) {
        const uid = userDetails.ServiceNo || userDetails.userId || userDetails.empId || "Admin_" + Math.floor(Math.random() * 90000 + 10000);
        setStableUserId(uid);
    }
  }, [userDetails, stableUserId]);

  const enrichAlertData = async (data) => {
    // If we already have the mobile number, just return it
    if (data.mobileNo) return data;
    // If we don't have an ID to look up, return it
    if (!data.driverSno) return data;

    try {
      const users = await getAllUsers();
      const driver = users.find(u => u.ServiceNo == data.driverSno); // weak equality for string/int safety
      if (driver) {
        return {
          ...data,
          driverName: driver.Name || data.driverName,
          mobileNo: driver.MobileNo,
          role: driver.role
        };
      }
    } catch (e) {
      console.warn("Failed to fetch driver details for alert:", e);
    }
    return data;
  };

  // Check for existing emergencies on load (Persist Alert)
  useEffect(() => {
    if (!isAuthenticated || !isAdmin || !authKey) return;

    const checkActiveEmergencies = async () => {
      try {
        const vehicles = await getAllVehicles();
        // Find ALL vehicles with an active ecode
        const activeEmergencies = vehicles.filter(v => v.ecode && v.ecode.trim() !== "");
        
        if (activeEmergencies.length > 0) {
           console.log("🚨 [GlobalAdminAlert] Found active emergencies in DB:", activeEmergencies.length);
           
           // Enrich all of them in parallel
           const enrichedAlerts = await Promise.all(activeEmergencies.map(enrichAlertData));
           
           // Replace entire state with DB state (source of truth)
           // But careful not to nuke local state if WS came in between? 
           // Usually DB check is reliable.
           setEmergencyAlerts(enrichedAlerts);

           // Play sound
           try {
             setTimeout(() => {
                new Audio("https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg").play().catch(e => console.warn("Audio play failed:", e));
             }, 1000);
           } catch(e) {}
        } else {
           // No active emergencies in DB -> clear state
           setEmergencyAlerts([]);
        }
      } catch (err) {
        console.error("[GlobalAdminAlert] Failed to check active emergencies:", err);
      }
    };
    
    // Run once on mount/auth
    checkActiveEmergencies();
    
    // Set up a polling backup (every 30 seconds) just in case WS misses
    const interval = setInterval(checkActiveEmergencies, 30000);
    return () => clearInterval(interval);

  }, [authKey, isAdmin, isAuthenticated]);

  // Connect to Chat/Emergency WebSocket
  useEffect(() => {
    if (!isAuthenticated || !isAdmin || !authKey || !stableUserId) return;

    console.log("🔔 [GlobalAdminAlert] Connecting to WS as:", stableUserId);
    
    // Connect to WS
    chatWS.connect(authKey, stableUserId, "Admin");
    
    const handleWSMessage = async (msg) => {
      console.log("🔔 [GlobalAdminAlert] WS Message Received:", msg);
      
      // Accept explicit type OR structural match (has ecode that is not undefined)
      if (msg.type === "EMERGENCY_ALERT" || (msg.ecode !== undefined)) {
        // Check if fields are filled (Active Emergency) or empty (Resolved)
        if (msg.ecode || msg.ediscription) {
          // Filled -> Show Alert
          console.log("🚨 [GlobalAdminAlert] Emergency Alert Triggered:", msg);
          
          // Enrich with driver details if possible
          const enriched = await enrichAlertData(msg);
          
          setEmergencyAlerts(prev => {
              // Remove existing alert for this vehicle if any, then add new one
              const others = prev.filter(a => a.vehicleId !== msg.vehicleId);
              return [...others, enriched];
          });
          
          try {
              const audio = new Audio("https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg");
              audio.play().catch(e => console.warn(e));
          } catch(e) {}
        } else {
          // Empty -> Clear Alert for this specific vehicle
          console.log("✅ [GlobalAdminAlert] Emergency Alert Resolved/Cleared by WS for", msg.vehicleId);
          setEmergencyAlerts(prev => prev.filter(a => a.vehicleId !== msg.vehicleId));
        }
      }
    };

    const unsubscribeChat = chatWS.onMessage(handleWSMessage);

    return () => {
      if (unsubscribeChat) unsubscribeChat();
      // Do NOT disconnect, as other components might share the channel (though unlikely for Admin role)
    };
  }, [authKey, userDetails, isAdmin, isAuthenticated, stableUserId]);

  const handleResolveEmergency = async (alert) => {
    if (!alert || !alert.vehicleId) return;
    
    setResolvingIds(prev => [...prev, alert.vehicleId]);

    try {
      // 1. Clear Backend
      await updateEmergency(alert.vehicleId, "", "");
      
      // 2. Broadcast Clear to others
      chatWS.sendEmergency({
        vehicleId: alert.vehicleId,
        ecode: "",
        ediscription: "",
        driverName: alert.driverName
      });

      toast.success("Emergency Alert Acknowledged & Cleared");
      
      // Remove from local state
      setEmergencyAlerts(prev => prev.filter(a => a.vehicleId !== alert.vehicleId));

    } catch (error) {
      console.error("Failed to clear emergency:", error);
      toast.error("Failed to clear alert status.");
    } finally {
      setResolvingIds(prev => prev.filter(id => id !== alert.vehicleId));
    }
  };

  if (!isAdmin) return null;

  // Pass array to modal. If empty, modal returns null.
  return (
    <EmergencyNotificationModal 
      alerts={emergencyAlerts}
      onResolve={handleResolveEmergency}
      resolvingIds={resolvingIds}
    />
  );
};

export default AdminEmergencyAlert;
