import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { getNearestCenter, getPickupCoords, haversineKm, interpolatePoint } from "../utils/geo.js";

function makeBadgeIcon(emoji, cls) {
  return L.divIcon({
    className: "eco-pin-wrap",
    html: `<div class="eco-pin ${cls}">${emoji}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });
}

export default function LiveMap({
  mode = "route", // "picker" | "route" | "fleet"
  height = 240,
  pickerCoords = null,
  onPickLocation = null,
  pickup = null,
  pickups = [],
  centers = [],
  progress = 0.45,
  onSelectPickup = null,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const truckMarkerRef = useRef(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const center = pickerCoords || (pickup ? getPickupCoords(pickup) : [19.1136, 72.8697]);
    const map = L.map(containerRef.current, {
      center,
      zoom: mode === "fleet" ? 11 : 13,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap",
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      truckMarkerRef.current = null;
    };
  }, []);

  // Handle click for location picker mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode !== "picker" || !onPickLocation) return;
    const onClick = (e) => {
      onPickLocation(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
    };
    map.on("click", onClick);
    return () => map.off("click", onClick);
  }, [mode, onPickLocation]);

  // Render markers & route layers
  useEffect(() => {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;
    group.clearLayers();
    truckMarkerRef.current = null;

    if (mode === "picker") {
      const coords = pickerCoords || [19.1136, 72.8697];
      L.marker(coords, { icon: makeBadgeIcon("📍", "pin-pickup") })
        .addTo(group)
        .bindPopup(`<b>Selected Pickup Location</b><br/>${coords[0]}, ${coords[1]}`);
      map.setView(coords, 14);
      return;
    }

    if (mode === "route" && pickup) {
      const pCoords = getPickupCoords(pickup);
      const { center } = getNearestCenter(pickup, centers);
      const cCoords = [center.lat, center.lng];

      L.marker(pCoords, { icon: makeBadgeIcon("🏠", "pin-pickup") })
        .addTo(group)
        .bindPopup(`<b>Pickup: ${pickup.name}</b><br/>${pickup.address}<br/>${pickup.zone}`);

      L.marker(cCoords, { icon: makeBadgeIcon("♻", "pin-center") })
        .addTo(group)
        .bindPopup(`<b>Hub: ${center.name}</b><br/>Capacity: ${center.capacityUsed}%`);

      L.polyline([cCoords, pCoords], {
        color: pickup.status === "Completed" ? "#16a34a" : "#1d4ed8",
        weight: 4,
        dashArray: pickup.status === "On the way" ? "8, 8" : undefined,
      }).addTo(group);

      if (pickup.status === "On the way" || pickup.status === "Pending") {
        const t = pickup.status === "Pending" ? 0.08 : progress;
        const truckPos = interpolatePoint(cCoords, pCoords, t);
        const remKm = haversineKm(truckPos, pCoords);
        truckMarkerRef.current = L.marker(truckPos, { icon: makeBadgeIcon("🚚", "pin-truck") })
          .addTo(group)
          .bindPopup(
            `<b>${pickup.collectorName || "EcoTrack Crew"}</b>${pickup.vehicleNo ? ` (${pickup.vehicleNo})` : ""}<br/>${remKm} km away`
          );
      }

      const bounds = L.latLngBounds([pCoords, cCoords]);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
      return;
    }

    if (mode === "fleet") {
      const pts = [];
      for (const c of centers) {
        if (!Number.isFinite(Number(c.lat)) || !Number.isFinite(Number(c.lng))) continue;
        const pos = [Number(c.lat), Number(c.lng)];
        pts.push(pos);
        L.marker(pos, { icon: makeBadgeIcon("♻", c.capacityUsed >= 85 ? "pin-warn" : "pin-center") })
          .addTo(group)
          .bindPopup(
            `<b>${c.name}</b><br/>${c.address}<br/>Capacity: <b>${c.capacityUsed}%</b><br/>Accepts: ${(c.accepts || []).join(", ")}`
          );
      }

      for (const p of pickups) {
        if (p.status === "Cancelled") continue;
        const pCoords = getPickupCoords(p);
        pts.push(pCoords);
        const { center } = getNearestCenter(p, centers);
        const cCoords = [center.lat, center.lng];
        const isSelected = pickup && pickup._id === p._id;

        const m = L.marker(pCoords, {
          icon: makeBadgeIcon(p.status === "Completed" ? "✓" : "📍", isSelected ? "pin-selected" : "pin-pickup"),
        })
          .addTo(group)
          .bindPopup(
            `<b>#${p._id.slice(-6).toUpperCase()} · ${p.name}</b><br/>Status: <b>${p.status}</b><br/>${p.zone}`
          );
        if (onSelectPickup) m.on("click", () => onSelectPickup(p._id));

        if (p.status === "On the way") {
          L.polyline([cCoords, pCoords], {
            color: isSelected ? "#15803d" : "#2563eb",
            weight: isSelected ? 4 : 2.5,
            dashArray: "6, 6",
          }).addTo(group);
          const truckPos = interpolatePoint(cCoords, pCoords, progress);
          const tm = L.marker(truckPos, { icon: makeBadgeIcon("🚚", "pin-truck") })
            .addTo(group)
            .bindPopup(
              `<b>${p.collectorName || "Collector"}</b> ${p.vehicleNo ? `(${p.vehicleNo})` : ""}<br/>Heading to #${p._id.slice(-6).toUpperCase()}`
            );
          if (onSelectPickup) tm.on("click", () => onSelectPickup(p._id));
        }
      }

      if (pts.length > 0) {
        map.fitBounds(L.latLngBounds(pts), { padding: [35, 35], maxZoom: 13 });
      }
    }
  }, [mode, pickerCoords, pickup, pickups, centers, progress]);

  return (
    <div
      ref={containerRef}
      className="leaflet-box"
      style={{ height: `${height}px`, width: "100%", borderRadius: "12px", overflow: "hidden" }}
    />
  );
}
