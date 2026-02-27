// src/services/hireWebSocket.js
/**
 * WebSocket service for real-time hire tracking
 * Handles live updates for driver location, hire status changes, and stage transitions
 * 
 * Integrates with HireAssistanceBubble for Uber-like real-time experience
 */

class HireWebSocket {
  constructor() {
    this.ws = null;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.reconnectDelay = 2000;
    this.authKey = null;
    this.driverId = null;
    this.activeHireId = null;
    
    // Callbacks for component updates
    this.onLocationUpdate = null;
    this.onStageUpdate = null;
    this.onEtaUpdate = null;
    this.onErrorCallback = null;
    
    this.WS_URL = process.env.REACT_APP_HIRE_WS_URL || 
                  "wss://aeroviewbackend.dockyardsoftware.com:8095/Hire";
  }

  /**
   * Connect to hire WebSocket server
   * @param {string} authKey - Authentication token
   * @param {string} driverId - Driver ID or service number
   * @param {string} hireId - Active hire ID (optional)
   */
  connect(authKey, driverId, hireId = null) {
    if (!authKey || !driverId) {
      console.warn("[HireWS] Missing authKey or driverId");
      return;
    }

    this.authKey = authKey;
    this.driverId = driverId;
    this.activeHireId = hireId;

    if (this.ws && 
        (this.ws.readyState === WebSocket.OPEN || 
         this.ws.readyState === WebSocket.CONNECTING)) {
      console.log("[HireWS] Already connected or connecting");
      return;
    }

    this.disconnect();

    try {
      const url = this.WS_URL + "?token=" + encodeURIComponent(authKey);
      console.log("[HireWS] Connecting to:", this.WS_URL);
      this.ws = new WebSocket(url);

      this.ws.onopen = () => this.onOpen();
      this.ws.onmessage = (event) => this.onMessage(event);
      this.ws.onerror = (error) => this.onError(error);
      this.ws.onclose = () => this.onClose();
    } catch (err) {
      console.error("[HireWS] Connection failed:", err);
      this.onError(err);
    }
  }

  onOpen = () => {
    console.log("[HireWS] Connected successfully");
    this.isConnected = true;
    this.reconnectAttempts = 0;

    // Subscribe to driver's active hires
    this.subscribe({
      type: 'SUBSCRIBE',
      driverId: this.driverId,
      hireId: this.activeHireId,
    });
  };

  onMessage = (event) => {
    try {
      const message = JSON.parse(event.data);
      console.log("[HireWS] Received:", message.type, message);

      switch (message.type) {
        case 'DRIVER_LOCATION':
          this.handleLocationUpdate(message);
          break;

        case 'HIRE_STAGE_UPDATE':
          this.handleStageUpdate(message);
          break;

        case 'ETA_UPDATE':
          this.handleEtaUpdate(message);
          break;

        case 'HIRE_ACCEPTED':
          this.handleHireAccepted(message);
          break;

        case 'DRIVER_ARRIVED':
          this.handleDriverArrived(message);
          break;

        case 'TRIP_STARTED':
          this.handleTripStarted(message);
          break;

        case 'TRIP_COMPLETED':
          this.handleTripCompleted(message);
          break;

        case 'SUBSCRIPTION_ACK':
          console.log("[HireWS] Subscription confirmed");
          break;

        default:
          console.warn("[HireWS] Unknown message type:", message.type);
      }
    } catch (err) {
      console.error("[HireWS] Message parsing error:", err);
    }
  };

  onError = (error) => {
    console.error("[HireWS] WebSocket error:", error);
    if (this.onErrorCallback) {
      this.onErrorCallback(error);
    }
  };

  onClose = () => {
    console.log("[HireWS] Connection closed");
    this.isConnected = false;

    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`[HireWS] Reconnecting... Attempt ${this.reconnectAttempts}`);
      setTimeout(() => {
        this.connect(this.authKey, this.driverId, this.activeHireId);
      }, this.reconnectDelay);
    } else {
      console.error("[HireWS] Max reconnection attempts reached");
    }
  };

  // Message Handlers

  handleLocationUpdate = (message) => {
    // message: { type: 'DRIVER_LOCATION', driverId, hireId, lat, lng, timestamp }
    if (this.onLocationUpdate) {
      this.onLocationUpdate({
        lat: message.lat,
        lng: message.lng,
        timestamp: message.timestamp,
        driverId: message.driverId,
      });
    }
  };

  handleStageUpdate = (message) => {
    // message: { type: 'HIRE_STAGE_UPDATE', hireId, stage, timestamp }
    // stage: 'accepted' | 'arrived' | 'in_transit' | 'completed'
    if (this.onStageUpdate) {
      this.onStageUpdate({
        stage: message.stage,
        hireId: message.hireId,
        timestamp: message.timestamp,
      });
    }
  };

  handleEtaUpdate = (message) => {
    // message: { type: 'ETA_UPDATE', hireId, eta, distance }
    if (this.onEtaUpdate) {
      this.onEtaUpdate({
        eta: message.eta,
        distance: message.distance,
        hireId: message.hireId,
      });
    }
  };

  handleHireAccepted = (message) => {
    console.log("[HireWS] Hire accepted:", message.hireId);
    this.activeHireId = message.hireId;
    
    if (this.onStageUpdate) {
      this.onStageUpdate({
        stage: 'accepted',
        hireId: message.hireId,
        timestamp: message.timestamp,
      });
    }
  };

  handleDriverArrived = (message) => {
    console.log("[HireWS] Driver arrived at pickup:", message.hireId);
    
    if (this.onStageUpdate) {
      this.onStageUpdate({
        stage: 'arrived',
        hireId: message.hireId,
        timestamp: message.timestamp,
      });
    }
  };

  handleTripStarted = (message) => {
    console.log("[HireWS] Trip started:", message.hireId);
    
    if (this.onStageUpdate) {
      this.onStageUpdate({
        stage: 'in_transit',
        hireId: message.hireId,
        timestamp: message.timestamp,
        destinationLocation: message.destinationLocation, // Reveal destination
      });
    }
  };

  handleTripCompleted = (message) => {
    console.log("[HireWS] Trip completed:", message.hireId);
    this.activeHireId = null;
    
    if (this.onStageUpdate) {
      this.onStageUpdate({
        stage: 'completed',
        hireId: message.hireId,
        timestamp: message.timestamp,
        finalFare: message.finalFare,
      });
    }
  };

  // Public Methods

  /**
   * Subscribe to hire updates
   */
  subscribe = (data) => {
    this.send({
      type: 'SUBSCRIBE',
      driverId: data.driverId,
      hireId: data.hireId,
    });
  };

  /**
   * Send driver location to server
   */
  sendLocation = (lat, lng) => {
    this.send({
      type: 'DRIVER_LOCATION',
      driverId: this.driverId,
      hireId: this.activeHireId,
      lat,
      lng,
      timestamp: Date.now(),
    });
  };

  /**
   * Notify that driver arrived at pickup
   */
  notifyArrived = () => {
    this.send({
      type: 'DRIVER_ARRIVED',
      driverId: this.driverId,
      hireId: this.activeHireId,
      timestamp: Date.now(),
    });
  };

  /**
   * Notify that trip is starting
   */
  startTrip = () => {
    this.send({
      type: 'TRIP_STARTED',
      driverId: this.driverId,
      hireId: this.activeHireId,
      timestamp: Date.now(),
    });
  };

  /**
   * Notify that trip is completed
   */
  completeTrip = (finalFare) => {
    this.send({
      type: 'TRIP_COMPLETED',
      driverId: this.driverId,
      hireId: this.activeHireId,
      finalFare,
      timestamp: Date.now(),
    });
  };

  /**
   * Send emergency alert
   */
  sendEmergency = (details = {}) => {
    this.send({
      type: 'EMERGENCY',
      driverId: this.driverId,
      hireId: this.activeHireId,
      details,
      timestamp: Date.now(),
    });
  };

  /**
   * Generic send method
   */
  send = (data) => {
    if (!this.isConnected) {
      console.warn("[HireWS] Not connected. Message not sent:", data);
      return;
    }

    try {
      this.ws.send(JSON.stringify(data));
    } catch (err) {
      console.error("[HireWS] Send error:", err);
    }
  };

  /**
   * Disconnect WebSocket
   */
  disconnect = () => {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
    this.activeHireId = null;
  };

  /**
   * Set callback for location updates
   */
  onHireLocationUpdate = (callback) => {
    this.onLocationUpdate = callback;
  };

  /**
   * Set callback for stage updates
   */
  onHireStageUpdate = (callback) => {
    this.onStageUpdate = callback;
  };

  /**
   * Set callback for ETA updates
   */
  onHireEtaUpdate = (callback) => {
    this.onEtaUpdate = callback;
  };

  /**
   * Set callback for errors
   */
  onHireError = (callback) => {
    this.onErrorCallback = callback;
  };
}

// Export singleton instance
const hireWebSocket = new HireWebSocket();
export default hireWebSocket;
