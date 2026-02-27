import React, { useEffect, useState, useRef, useMemo } from "react";
import { useSelector } from "react-redux";
import api from "../services/api";
import "leaflet/dist/leaflet.css";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  CircleMarker,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import RecenterButton from "../components/RecenterButton";
import AdminHeader from "../components/AdminHeader";

// Vehicle icons
import CarIcon from "../assets/car.png";
import VanIcon from "../assets/van.png";
import BusIcon from "../assets/bus.png";
import SuvIcon from "../assets/suv.png";
import CabIcon from "../assets/cab.png";
import ForkliftIcon from "../assets/fork lift.png";
import LorryIcon from "../assets/lorry.png";
import CherryIcon from "../assets/cherry.png";

const TYPE_ICONS = {
  C: CarIcon,
  V: VanIcon,
  B: BusIcon,
  S: SuvIcon,
  CA: CabIcon,
  F: ForkliftIcon,
  L: LorryIcon,
  CH: CherryIcon,
};

const createIcon = (code, selected = false) => {
  const url = TYPE_ICONS[code] || TYPE_ICONS.C;
  return new L.Icon({
    iconUrl: url,
    iconSize: selected ? [46, 46] : [36, 36],
    iconAnchor: [selected ? 23 : 18, selected ? 46 : 36],
    popupAnchor: [0, selected ? -46 : -36],
  });
};

const getVehicleCode = (type) => {
  if (!type) return "C";
  const t = type.toString().trim().toLowerCase();
  if (t.includes("car")) return "C";
  if (t.includes("van")) return "V";
  if (t.includes("bus")) return "B";
  if (t.includes("suv")) return "S";
  if (t.includes("cab")) return "CA";
  if (t.includes("forklift")) return "F";
  if (t.includes("cherry")) return "CH";
  if (t.includes("lorry")) return "L";
  return "C";
};

const VEHICLE_FILTERS = [
  { code: "ALL", label: "All", icon: TYPE_ICONS.C },
  { code: "C", label: "Car", icon: TYPE_ICONS.C },
  { code: "V", label: "Van", icon: TYPE_ICONS.V },
  { code: "B", label: "Bus", icon: TYPE_ICONS.B },
  { code: "S", label: "SUV", icon: TYPE_ICONS.S },
  { code: "CA", label: "Cab", icon: TYPE_ICONS.CA },
  { code: "F", label: "Forklift", icon: TYPE_ICONS.F },
  { code: "L", label: "Lorry", icon: TYPE_ICONS.L },
  { code: "CH", label: "Cherry-Picker", icon: TYPE_ICONS.CH },
];

// Fix leaflet icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png").default,
  iconUrl: require("leaflet/dist/images/marker-icon.png").default,
  shadowUrl: require("leaflet/dist/images/marker-shadow.png").default,
});

// Auto-pan to selected vehicle
function PanToVehicle({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.flyTo(position, 15, { duration: 1.0 });
    }
  }, [position]);
  return null;
}

const AdminMap = () => {
  const { authKey } = useSelector((state) => state.auth || {});

  const [sidebarOpen, setSidebarOpen] = useState(true); // <<< added sidebar

  const [vehicles, setVehicles] = useState([]);
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [currentPosition, setCurrentPosition] = useState([6.9271, 79.8612]);
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const [selectedVehiclePosition, setSelectedVehiclePosition] =
    useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const mapRef = useRef(null);
  const pollingRef = useRef(null);

  const fetchVehicles = async () => {
    try {
      const res = await api.get("/VehicleDetails/GetVehicleDetails");

      const list = res?.data?.resultSet;
      if (Array.isArray(list)) {
        const active = list.filter(
          (v) =>
            v &&
            (v.status?.toLowerCase() === "active" ||
              v.status?.toLowerCase() === "online")
        );
        setVehicles(active);
      } else {
        setVehicles([]);
      }
    } catch (err) {
      console.error("Failed to fetch vehicles:", err);
      setVehicles([]);
    } finally {
      setLoadingVehicles(false);
    }
  };

  // Fetch vehicles every 5 sec
  useEffect(() => {
    fetchVehicles();
    pollingRef.current = setInterval(fetchVehicles, 5000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [authKey]);

  // Get current user location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          setCurrentPosition([
            pos.coords.latitude,
            pos.coords.longitude,
          ]),
        () => {},
        { enableHighAccuracy: true }
      );
    }
  }, []);

  // Filters
  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const code = getVehicleCode(v.vehicle_type || v.vehicleType);
      if (filter !== "ALL" && code !== filter) return false;
      return true;
    });
  }, [vehicles, filter]);

  // Search
  const searchedVehicles = useMemo(() => {
    const q = (searchQuery || "").trim().toLowerCase();
    if (!q) return filteredVehicles;

    return filteredVehicles.filter((v) => {
      const vid = (v.vehicleId || "").toLowerCase();
      const dsno = (v.driverSno || "").toLowerCase();
      const dname = (v.driverName || "").toLowerCase();
      return vid.includes(q) || dsno.includes(q) || dname.includes(q);
    });
  }, [filteredVehicles, searchQuery]);

  useEffect(() => {
    if (searchedVehicles.length === 1) {
      const v = searchedVehicles[0];
      setSelectedVehicleId(v.vehicleId);

      const lat = parseFloat(v.latitude);
      const lng = parseFloat(v.longitude);
      setSelectedVehiclePosition([
        !isNaN(lat) && lat !== 0 ? lat : currentPosition[0],
        !isNaN(lng) && lng !== 0 ? lng : currentPosition[1],
      ]);
    }

    if (!searchQuery) {
      setSelectedVehicleId(null);
      setSelectedVehiclePosition(null);
    }
  }, [searchQuery, searchedVehicles.length]);

  const handleSelectVehicle = (v) => {
    setSelectedVehicleId(v.vehicleId);

    const lat = parseFloat(v.latitude);
    const lng = parseFloat(v.longitude);

    setSelectedVehiclePosition([
      !isNaN(lat) && lat !== 0 ? lat : currentPosition[0],
      !isNaN(lng) && lng !== 0 ? lng : currentPosition[1],
    ]);
  };

  const handleRefresh = () => {
    setFilter("ALL");
    setSearchQuery("");
    setSelectedVehicleId(null);
    setSelectedVehiclePosition(null);
    setLoadingVehicles(true);
    fetchVehicles();
  };

  const clearSearch = () => {
    setSearchQuery("");
    setSelectedVehicleId(null);
    setSelectedVehiclePosition(null);
  };

  return (
    <div className="flex min-h-screen bg-gray-100">

      {/* SIDEBAR */}
      <AdminHeader
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      <main
        className={`flex-1 transition-all duration-300 p-4 md:p-6 lg:p-8 mt-20 md:mt-6
          ${sidebarOpen ? "md:ml-64" : "md:ml-20"}`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

          {/* Left Panel */}
          <div className="lg:col-span-1 bg-white border border-gray-300 rounded-lg p-4 shadow-lg">
            <h3 className="text-lg font-semibold text-blue-900 mb-3">
              Vehicles
            </h3>

            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Vehicle ID, Driver ID or Driver Name..."
              className="w-full px-3 py-2 border rounded-md shadow-sm"
            />

            <button
              onClick={clearSearch}
              className="mt-2 px-3 py-1 bg-gray-200 rounded text-sm"
            >
              Clear
            </button>

            <button
              onClick={handleRefresh}
              className="mt-2 ml-2 px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
            >
              Refresh Map
            </button>

            <div className="mt-3 flex flex-wrap gap-2">
              {VEHICLE_FILTERS.map((f) => (
                <button
                  key={f.code}
                  onClick={() => setFilter(f.code)}
                  className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
                    filter === f.code
                      ? "bg-blue-700 text-white"
                      : "bg-gray-200 hover:bg-gray-300"
                  }`}
                >
                  <img
                    src={f.icon}
                    alt={f.label}
                    className="w-4 h-4"
                  />
                  {f.label}
                </button>
              ))}
            </div>

            {/* Vehicle List */}
            <div className="max-h-[60vh] overflow-auto mt-4">
              {loadingVehicles ? (
                <div>Loading vehicles…</div>
              ) : searchedVehicles.length === 0 ? (
                <div>No vehicles found.</div>
              ) : (
                searchedVehicles.map((v) => {
                  const code = getVehicleCode(
                    v.vehicle_type || v.vehicleType
                  );

                  const lat = parseFloat(v.latitude);
                  const lng = parseFloat(v.longitude);

                  const pos = [
                    !isNaN(lat) && lat !== 0
                      ? lat
                      : currentPosition[0],
                    !isNaN(lng) && lng !== 0
                      ? lng
                      : currentPosition[1],
                  ];

                  return (
                    <div
                      key={v.vehicleId}
                      onClick={() => handleSelectVehicle(v)}
                      className={`p-3 rounded-md mb-2 cursor-pointer border ${
                        selectedVehicleId === v.vehicleId
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <div className="font-semibold text-blue-900">
                        {v.vehicleType} • {v.vehicleId}
                      </div>

                      <div className="text-xs text-gray-600">
                        Driver: {v.driverName || v.driverSno}
                      </div>

                      <div className="text-xs text-gray-500">
                        {pos[0].toFixed(4)}, {pos[1].toFixed(4)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* MAP PANEL */}
          <div className="lg:col-span-3 bg-white border border-gray-300 rounded-lg p-4 shadow-lg">
            <h3 className="text-lg font-semibold text-blue-900 mb-3">
              Available Vehicles Map
            </h3>

            <div className="h-[70vh] rounded-lg overflow-hidden">
              <MapContainer
                center={currentPosition}
                zoom={13}
                className="h-full w-full"
                whenCreated={(map) => (mapRef.current = map)}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution="© OpenStreetMap"
                />
                <RecenterButton position={currentPosition} zoom={13} />
                {selectedVehiclePosition && (
                  <PanToVehicle position={selectedVehiclePosition} />
                )}

                <CircleMarker
                  center={currentPosition}
                  radius={7}
                  color="blue"
                  fillColor="blue"
                  fillOpacity={0.7}
                >
                  <Popup>Your Location</Popup>
                </CircleMarker>

                {searchedVehicles.map((v) => {
                  const code = getVehicleCode(
                    v.vehicle_type || v.vehicleType
                  );
                  const isSelected =
                    v.vehicleId === selectedVehicleId;
                  const icon = createIcon(code, isSelected);

                  const lat = parseFloat(v.latitude);
                  const lng = parseFloat(v.longitude);

                  const pos = [
                    !isNaN(lat) && lat !== 0
                      ? lat
                      : currentPosition[0],
                    !isNaN(lng) && lng !== 0
                      ? lng
                      : currentPosition[1],
                  ];

                  return (
                    <Marker
                      key={v.vehicleId}
                      position={pos}
                      icon={icon}
                      eventHandlers={{
                        click: () => handleSelectVehicle(v),
                      }}
                    >
                      <Popup>
                        <div className="min-w-[150px]">
                          <p className="font-semibold">
                            {v.vehicleType} ({v.vehicleId})
                          </p>
                          <p className="text-xs">
                            Driver: {v.driverName || v.driverSno}
                          </p>
                          <p className="text-xs">
                            Status: {v.status}
                          </p>
                          <p className="text-xs mt-1">
                            Lat: {pos[0].toFixed(6)}, Lng:{" "}
                            {pos[1].toFixed(6)}
                          </p>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </MapContainer>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminMap;
