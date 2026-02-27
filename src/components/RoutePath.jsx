// src/components/RoutePath.jsx
import React, { useEffect, useState, useRef } from "react";
import { Polyline, useMap } from "react-leaflet";

export default function RoutePath({ start, end, onRouteInfo }) {
  const [path, setPath] = useState([]);
  const map = useMap();
  const hasFittedRef = useRef(false);

  useEffect(() => {
    const fetchRoute = async () => {
      if (!start || !end) return;
      const apiKey = process.env.REACT_APP_ORS_KEY;
      if (!apiKey) {
        console.error("ORS API key missing");
        return;
      }

      try {
        const url = `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${apiKey}&start=${start.lng},${start.lat}&end=${end.lng},${end.lat}`;
        const res = await fetch(url);
        const data = await res.json();

        if (data.routes && data.routes.length > 0) {
          const route = data.routes[0];
          const coords = route.geometry.coordinates.map(([lng, lat]) => [
            lat,
            lng,
          ]);
          setPath(coords);

          const distanceKm = (route.summary.distance / 1000).toFixed(2);
          const durationMin = Math.round(route.summary.duration / 60);
          onRouteInfo({ distanceKm, durationMin });

          // Fit map view to route bounds (only on initial load)
          if (!hasFittedRef.current) {
            map.fitBounds(coords);
            hasFittedRef.current = true;
          }
        }
      } catch (err) {
        console.error("ORS route error:", err);
      }
    };

    fetchRoute();
  }, [start, end, map]);

  if (!path.length) return null;

  return <Polyline positions={path} color="blue" weight={5} opacity={0.7} />;
}
