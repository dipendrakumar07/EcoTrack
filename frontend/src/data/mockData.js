export const MOCK_CATEGORIES = [
  {
    _id: "cat_organic",
    name: "Organic",
    description: "Food scraps, garden trimmings and other biodegradable material.",
    tags: ["Compostable"],
    frequency: "Daily",
    pickupDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    zones: ["Zone A – Andheri", "Zone B – Bandra", "Zone C – Borivali", "Zone D – Dadar"],
    hazardous: false,
  },
  {
    _id: "cat_plastic",
    name: "Plastic",
    description: "Bottles, wrappers and containers. Rinse and dry before handing over.",
    tags: ["Recyclable"],
    frequency: "Twice weekly",
    pickupDays: ["Tue", "Wed", "Fri", "Sat"],
    zones: ["Zone A – Andheri", "Zone B – Bandra", "Zone C – Borivali"],
    hazardous: false,
  },
  {
    _id: "cat_paper",
    name: "Paper",
    description: "Dry paper and cardboard. Keep it clean and flat.",
    tags: ["Recyclable"],
    frequency: "Weekly",
    pickupDays: ["Wed", "Sat"],
    zones: ["Zone A – Andheri", "Zone B – Bandra", "Zone D – Dadar"],
    hazardous: false,
  },
  {
    _id: "cat_glass",
    name: "Glass",
    description: "Bottles and jars. Wrap broken pieces in paper and label them.",
    tags: ["Recyclable"],
    frequency: "Weekly",
    pickupDays: ["Thu", "Sun"],
    zones: ["Zone B – Bandra", "Zone C – Borivali", "Zone D – Dadar"],
    hazardous: false,
  },
  {
    _id: "cat_electronic",
    name: "Electronic",
    description: "Old devices and batteries need certified handling.",
    tags: ["Hazardous"],
    frequency: "On request",
    pickupDays: ["Sat", "On request"],
    zones: ["Zone A – Andheri", "Zone C – Borivali", "Zone D – Dadar"],
    hazardous: true,
  },
];

export const MOCK_CENTERS = [
  { _id: "cen_andheri", name: "Green Hub Andheri", address: "12 MIDC Road, Andheri East", hours: "Mon-Sat 8am-6pm", phone: "022 4000 1101", accepts: ["Plastic", "Paper", "Electronic"], capacityUsed: 72, lat: 19.1197, lng: 72.8794 },
  { _id: "cen_bandra", name: "EcoCycle Bandra", address: "8 Hill Road, Bandra West", hours: "Mon-Sun 7am-7pm", phone: "022 4000 1102", accepts: ["Glass", "Plastic", "Organic"], capacityUsed: 45, lat: 19.0544, lng: 72.8286 },
  { _id: "cen_borivali", name: "Renew Point Borivali", address: "5 SV Road, Borivali West", hours: "Mon-Fri 9am-4pm", phone: "022 4000 1103", accepts: ["Paper", "Electronic"], capacityUsed: 91, lat: 19.2288, lng: 72.8541 },
];

export const MOCK_PICKUPS = [
  {
    _id: "6b17d0315e1ff1140286d001",
    name: "Demo Resident",
    phone: "9876543210",
    address: "14 Green Park, Link Road",
    zone: "Zone A – Andheri",
    materials: ["plastic", "paper"],
    quantity: "5–20 kg",
    recurring: "Weekly",
    date: new Date(Date.now() + 86400000).toISOString(),
    slot: "7–9 am",
    notes: "Near main security gate",
    lat: 19.1152,
    lng: 72.8712,
    collectorName: "Ravi K.",
    vehicleNo: "MH-02-EC-104",
    status: "On the way",
    timeline: [
      { status: "Pending", note: "Pickup request received", at: new Date(Date.now() - 7200000).toISOString() },
      { status: "On the way", note: "Collector Ravi K. is on the way (MH-02-EC-104)", at: new Date(Date.now() - 1800000).toISOString() },
    ],
    createdAt: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    _id: "6b17d0315e1ff1140286d002",
    name: "Rohan Verma",
    phone: "9820112233",
    address: "8 Hill Road Apartments",
    zone: "Zone B – Bandra",
    materials: ["organic"],
    quantity: "Under 5 kg",
    recurring: "One-time",
    date: new Date(Date.now() - 86400000).toISOString(),
    slot: "7–9 am",
    notes: "Compost bin outside block B",
    lat: 19.0596,
    lng: 72.8295,
    collectorName: "Sana P.",
    vehicleNo: "MH-02-EC-208",
    collectedKg: 4,
    status: "Completed",
    timeline: [
      { status: "Pending", note: "Pickup request received", at: new Date(Date.now() - 172800000).toISOString() },
      { status: "Completed", note: "Waste picked up (4 kg verified)", at: new Date(Date.now() - 86400000).toISOString() },
    ],
    createdAt: new Date(Date.now() - 172800000).toISOString(),
  },
  {
    _id: "6b17d0315e1ff1140286d003",
    name: "Priya Nair",
    phone: "9819445566",
    address: "22 SV Road Towers",
    zone: "Zone C – Borivali",
    materials: ["electronic", "glass"],
    quantity: "5–20 kg",
    recurring: "Monthly",
    date: new Date(Date.now() + 172800000).toISOString(),
    slot: "9–12 pm",
    notes: "Old router and jars packed",
    lat: 19.2307,
    lng: 72.8567,
    status: "Pending",
    timeline: [{ status: "Pending", note: "Pickup request received", at: new Date(Date.now() - 3600000).toISOString() }],
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
];

export const MOCK_COMPLAINTS = [
  {
    _id: "6b17d0315e1ff1140286c001",
    issueType: "Overflowing Bin",
    zone: "Zone B – Bandra",
    location: "Near Hill Road Junction, Opp. Bus Stop",
    severity: "High",
    description: "Public dry-waste bin has been full since morning; needs urgent clearance.",
    reporterName: "Rohan Verma",
    reporterPhone: "9820112233",
    status: "In Progress",
    resolutionNote: "Dispatched compact van MH-02-EC-208.",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

export const WEEKLY_SCHEDULE = [
  { day: "Mon", waste: "Organic & Wet Waste", time: "7:00 am – 9:00 am", zone: "Zone A – Andheri", status: "Active" },
  { day: "Wed", waste: "Plastic & Dry Paper", time: "8:00 am – 11:00 am", zone: "Zone B – Bandra", status: "Scheduled" },
  { day: "Thu", waste: "Glass & Containers", time: "7:30 am – 10:30 am", zone: "Zone C – Borivali", status: "Scheduled" },
  { day: "Sat", waste: "E-Waste & Bulk Dry", time: "9:30 am – 1:00 pm", zone: "Zone D – Dadar", status: "On Request" },
];

export const RECYCLING_HIGHLIGHTS = [
  { title: "Community Recycling Target", value: "75% Goal", detail: "Zone B & Zone A lead dry-waste segregation this month." },
  { title: "Zero-Landfill E-Waste Drive", value: "100% Certified", detail: "Batteries & cables routed directly to authorized recyclers." },
  { title: "Organic Composting Loop", value: "Daily Pickup", detail: "Kitchen scraps converted into municipal garden compost." },
];

export const SYNTHETIC_BASELINE = {
  byMaterial: [
    { _id: "plastic", count: 31 },
    { _id: "organic", count: 27 },
    { _id: "paper", count: 19 },
    { _id: "glass", count: 13 },
    { _id: "electronic", count: 10 },
  ],
  byZone: [
    { _id: "Zone B – Bandra", count: 42 },
    { _id: "Zone A – Andheri", count: 34 },
    { _id: "Zone C – Borivali", count: 24 },
    { _id: "Zone D – Dadar", count: 18 },
  ],
  byWeekday: [
    { _id: 2, count: 14 }, // Mon
    { _id: 3, count: 17 }, // Tue
    { _id: 4, count: 16 }, // Wed
    { _id: 5, count: 22 }, // Thu
    { _id: 6, count: 20 }, // Fri
    { _id: 7, count: 31 }, // Sat
    { _id: 1, count: 11 }, // Sun
  ],
  simulatedRecyclingRate: 71,
};
