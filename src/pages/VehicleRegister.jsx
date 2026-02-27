// src/pages/VehicleRegister.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { Truck, X } from "lucide-react";

const VehicleRegister = ({ isOpen, onClose, onSuccess }) => {
  const auth = useSelector((state) => state.auth);

  const authKey =
    auth?.authKey ||
    auth?.userDetails?.authKey ||
    "HQZQpMO3WSjnurGdn4/GZLxCeuEnPB0qwoiVggtWuZc";

  const [vehicleData, setVehicleData] = useState({
    vehicleId: "",
    vehicleType: "",
    weightCat: "",
  });

  const [existingVehicles, setExistingVehicles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetch vehicle IDs
  useEffect(() => {
    if (!isOpen) return; // Only fetch when modal is open

    const fetchData = async () => {
      try {
        const vehicleRes = await axios.get(
          "https://aeroviewbackend.dockyardsoftware.com/VehicleDetails/GetVehicleDetails",
          { headers: { "auth-key": authKey } }
        );

        const vehicleList = vehicleRes.data?.resultSet || [];
        const vehicleIds = vehicleList.map((v) => v.vehicleId?.toUpperCase());

        setExistingVehicles(vehicleIds);
      } catch (err) {
        console.error("Error loading vehicles:", err);
        setExistingVehicles([]);
      }
    };

    fetchData();
  }, [authKey, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    let formattedValue = value.toUpperCase();

    // Sanitize inputs: Allow only valid characters
    if (name === "vehicleId") {
      // Allow only alphanumeric and dash for Vehicle ID
      formattedValue = formattedValue.replace(/[^A-Z0-9-]/g, "");
    } else if (name === "weightCat") {
      // Allow only alphanumeric for Weight Category
      formattedValue = formattedValue.replace(/[^A-Z0-9]/g, "");
    }

    setVehicleData((prev) => ({
      ...prev,
      [name]: formattedValue,
    }));

    setError("");
    setSuccess("");
  };

  // SUBMIT FORM
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    const enteredId = vehicleData.vehicleId.trim().toUpperCase();

    // Sri Lankan Vehicle ID Regex: Matches ABC-1234, AB-1234, 123-4567, 12-3456
    const vehicleIdRegex = /^([A-Z]{2,3}|[0-9]{2,3})-[0-9]{4}$/;

    // ===== VALIDATIONS =====
    if (!enteredId) {
      setError("❌ Vehicle ID is required.");
      setLoading(false);
      return;
    }

    if (!vehicleIdRegex.test(enteredId)) {
      setError("❌ Invalid Vehicle ID format. Use format like ABC-1234 or 12-3456.");
      setLoading(false);
      return;
    }

    if (existingVehicles.includes(enteredId)) {
      setError("❌ This Vehicle ID already exists.");
      setLoading(false);
      return;
    }

    if (!vehicleData.vehicleType) {
      setError("❌ Vehicle Type is required.");
      setLoading(false);
      return;
    }

    if (!vehicleData.weightCat) {
      setError("❌ Weight category is required.");
      setLoading(false);
      return;
    }

    if (vehicleData.weightCat.length > 3) {
      setError("❌ Weight category must be max 3 characters.");
      setLoading(false);
      return;
    }

    // FINAL PAYLOAD MATCHING DB EXACTLY
    const payload = [
      {
        vehicleId: enteredId,
        vehicleType: vehicleData.vehicleType,
        weightCat: vehicleData.weightCat.substring(0, 3),
        driverSno: "",
        status: "A",      // Active
        bStatus: "",      // ✅ EMPTY BY DEFAULT
        latitude: "0",
        longitude: "0",
        oStatus: "F",     // Offline
      },
    ];

    try {
      const response = await axios.post(
        "https://aeroviewbackend.dockyardsoftware.com/VehicleRegister/PostVehicleDetails",
        payload,
        { headers: { "Content-Type": "application/json", "auth-key": authKey } }
      );

      if (response.data.statusCode === 200) {
        setSuccess("✅ Vehicle registered successfully!");

        setVehicleData({
          vehicleId: "",
          vehicleType: "",
          weightCat: "",
        });

        if (onSuccess) onSuccess();
        setTimeout(() => {
            setSuccess("");
            onClose();
        }, 1500);
      } else {
        setError("❌ Registration failed: " + response.data.result);
      }
    } catch (err) {
      console.error("Axios Error:", err);
      setError("❌ Failed to register vehicle. Check network/API.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 transition-opacity duration-300">
      <div className="bg-white/90 backdrop-blur-md shadow-2xl rounded-2xl p-6 max-w-sm w-full border border-white/50 relative animate-in fade-in zoom-in duration-200">
        
        {/* Close Button */}
        <button 
            onClick={onClose}
            className="absolute top-3 right-3 text-gray-500 hover:text-gray-800 transition-colors"
        >
            <X size={20} />
        </button>

        <div className="flex items-center justify-center mb-4 space-x-2">
          <div className="bg-blue-100 p-2 rounded-full">
            <Truck size={24} className="text-blue-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-800">
            Add New Vehicle
          </h2>
        </div>

        {error && <div className="bg-red-50 text-red-600 text-xs p-2 rounded-lg mb-3 text-center border border-red-100">{error}</div>}
        {success && <div className="bg-green-50 text-green-600 text-xs p-2 rounded-lg mb-3 text-center border border-green-100">{success}</div>}

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* VEHICLE ID */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Vehicle ID</label>
            <input
              type="text"
              name="vehicleId"
              value={vehicleData.vehicleId}
              onChange={handleChange}
              placeholder="e.g. ABC-1234"
              required
              maxLength={8}
              className="w-full border border-gray-300 rounded-lg p-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            />
          </div>

          {/* VEHICLE TYPE */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Vehicle Type</label>
            <select
              name="vehicleType"
              value={vehicleData.vehicleType}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-lg p-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            >
              <option value="">Select Type</option>
              <option value="C">Car</option>
              <option value="F">Forklift</option>
              <option value="V">Van</option>
              <option value="L">Lorry</option>
              <option value="S">SUV</option>
              <option value="CA">Cab</option>
              <option value="B">Bus</option>
              <option value="CH">Cherry Picker</option>
            </select>
          </div>

          {/* WEIGHT CATEGORY */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Weight Category</label>
            <input
              type="text"
              name="weightCat"
              value={vehicleData.weightCat}
              onChange={handleChange}
              placeholder="Max 3 chars"
              required
              maxLength={3}
              className="w-full border border-gray-300 rounded-lg p-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            />
          </div>

          {/* BUTTONS */}
          <div className="flex gap-3 mt-4 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200 text-sm font-medium transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 text-white py-2 rounded-lg shadow-md hover:bg-blue-700 text-sm font-medium transition-all transform active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? "Registering..." : "Register"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default VehicleRegister;
