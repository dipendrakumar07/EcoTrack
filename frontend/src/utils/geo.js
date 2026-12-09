export const ZONE_COORDS = {
  "Zone A – Andheri": [19.1136, 72.8697],
  "Zone B – Bandra": [19.0596, 72.8295],
  "Zone C – Borivali": [19.2307, 72.8567],
  "Zone D – Dadar": [19.0178, 72.8478],
};

export const FALLBACK_CENTERS = [
  { name: "Green Hub Andheri", lat: 19.1197, lng: 72.8794, capacityUsed: 72, accepts: ["Plastic", "Paper", "Electronic"] },
  { name: "EcoCycle Bandra", lat: 19.0544, lng: 72.8286, capacityUsed: 45, accepts: ["Glass", "Plastic", "Organic"] },
  { name: "Renew Point Borivali", lat: 19.2288, lng: 72.8541, capacityUsed: 91, accepts: ["Paper", "Electronic"] },
];

export function getPickupCoords(pickup) {
  if (pickup && Number.isFinite(Number(pickup.lat)) && Number.isFinite(Number(pickup.lng))) {
    return [Number(pickup.lat), Number(pickup.lng)];
  }
  return ZONE_COORDS[pickup?.zone] || ZONE_COORDS["Zone A – Andheri"];
}

export function haversineKm([lat1, lon1], [lat2, lon2]) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

export function getNearestCenter(pickup, centers = []) {
  const list = centers.length ? centers : FALLBACK_CENTERS;
  const pCoord = getPickupCoords(pickup);
  let best = list[0];
  let bestDist = Infinity;
  for (const c of list) {
    const cLat = Number.isFinite(Number(c.lat)) ? Number(c.lat) : 19.1197;
    const cLng = Number.isFinite(Number(c.lng)) ? Number(c.lng) : 72.8794;
    const d = haversineKm(pCoord, [cLat, cLng]);
    if (d < bestDist) {
      bestDist = d;
      best = { ...c, lat: cLat, lng: cLng };
    }
  }
  return { center: best, distanceKm: bestDist };
}

export function interpolatePoint([lat1, lng1], [lat2, lng2], t) {
  return [lat1 + (lat2 - lat1) * t, lng1 + (lng2 - lng1) * t];
}

const QTY_KG_MAP = {
  "Under 5 kg": 3,
  "5–20 kg": 12,
  "20–50 kg": 35,
  "Over 50 kg": 60,
};

export function estimateBookingImpact(materials = [], quantity = "Under 5 kg") {
  const kg = QTY_KG_MAP[quantity] || 5;
  const co2 = Number((kg * 1.45).toFixed(1));
  const points = materials.length > 0 ? 50 + materials.length * 15 : 0;
  const valueInr = Math.round(kg * (materials.includes("electronic") ? 35 : materials.includes("plastic") ? 18 : 10));
  return { kg, co2, points, valueInr };
}

export function downloadICS(pickup) {
  if (!pickup) return;
  const dt = new Date(pickup.date);
  const ymd = dt.toISOString().split("T")[0].replace(/-/g, "");
  const startHour = pickup.slot?.startsWith("9") ? "090000" : pickup.slot?.startsWith("12") ? "120000" : pickup.slot?.startsWith("3") ? "150000" : "070000";
  const endHour = pickup.slot?.startsWith("9") ? "120000" : pickup.slot?.startsWith("12") ? "150000" : pickup.slot?.startsWith("3") ? "180000" : "090000";
  const uid = `ecotrack-${pickup._id}@ecotrack.local`;
  const summary = `EcoTrack Waste Pickup (${(pickup.materials || []).join(", ")})`;
  const desc = `Request ID: #${pickup._id.slice(-6).toUpperCase()}\\nZone: ${pickup.zone}\\nAddress: ${pickup.address}\\nNotes: ${pickup.notes || "None"}`;
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EcoTrack//Waste Pickup Portal//EN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTART:${ymd}T${startHour}`,
    `DTEND:${ymd}T${endHour}`,
    `SUMMARY:${summary}`,
    `LOCATION:${pickup.address}, ${pickup.zone}`,
    `DESCRIPTION:${desc}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ecotrack-pickup-${pickup._id.slice(-6).toUpperCase()}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}
