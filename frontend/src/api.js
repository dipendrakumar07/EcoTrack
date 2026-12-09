import axios from "axios";
import {
  MOCK_CATEGORIES,
  MOCK_CENTERS,
  MOCK_COMPLAINTS,
  MOCK_PICKUPS,
} from "./data/mockData.js";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const isLocalApi = BASE_URL.includes("localhost") || BASE_URL.includes("127.0.0.1");
const http = axios.create({ baseURL: BASE_URL, timeout: isLocalApi ? 2500 : 45000 });

const LS_KEY = "ecotrack_standalone_db";
const REWARD_CATALOG = [
  { id: "rew_compost", title: "Organic Compost Bag (5 kg)", pointsCost: 100, prefix: "COMP", desc: "Nutrient-rich municipal compost for home plants & gardens." },
  { id: "rew_jute", title: "Reusable Jute & Cloth Bag Kit", pointsCost: 150, prefix: "JUTE", desc: "Set of 3 heavy-duty washable grocery & segregation bags." },
  { id: "rew_tax", title: "Municipal Property Rebate (₹150)", pointsCost: 250, prefix: "REBATE", desc: "Direct ₹150 credit voucher toward quarterly civic charges." },
  { id: "rew_bin", title: "Home Composting Bin (30% Off)", pointsCost: 300, prefix: "CBIN", desc: "Discount coupon for an odor-free 25L kitchen composter." },
];

function readStandalone() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage read errors
  }
  const init = {
    pickups: MOCK_PICKUPS,
    categories: MOCK_CATEGORIES,
    centers: MOCK_CENTERS,
    complaints: MOCK_COMPLAINTS,
    redemptions: [],
  };
  writeStandalone(init);
  return init;
}

function writeStandalone(db) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(db));
  } catch {
    // Ignore quota errors
  }
}

function randId() {
  return Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
}

function fallbackHandle(method, url, body = {}) {
  const [path, qs] = url.split("?");
  const params = new URLSearchParams(qs || "");
  const db = readStandalone();

  if (method === "get" && path === "/categories") {
    const q = (params.get("q") || "").toLowerCase();
    const tag = params.get("tag");
    const rows = db.categories.filter(
      (c) =>
        (!tag || tag === "All" || (c.tags || []).includes(tag)) &&
        (!q || c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
    );
    return { data: rows };
  }

  if (method === "get" && path === "/centers") return { data: db.centers };
  if (method === "post" && path === "/centers") {
    const item = { _id: randId(), ...body, capacityUsed: Number(body.capacityUsed || 0) };
    db.centers.push(item);
    writeStandalone(db);
    return { data: item };
  }
  if (method === "patch" && path.startsWith("/centers/")) {
    const id = path.split("/")[2];
    const c = db.centers.find((x) => x._id === id);
    if (c) c.capacityUsed = Number(body.capacityUsed ?? c.capacityUsed);
    writeStandalone(db);
    return { data: c };
  }

  if (method === "get" && path === "/pickups") {
    return { data: [...db.pickups].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)) };
  }
  if (method === "post" && path === "/pickups") {
    const now = new Date().toISOString();
    const item = {
      _id: randId(),
      ...body,
      status: "Pending",
      timeline: [{ status: "Pending", note: "Pickup request received", at: now }],
      createdAt: now,
    };
    db.pickups.unshift(item);
    writeStandalone(db);
    return { data: item };
  }
  if (method === "patch" && path.startsWith("/pickups/")) {
    const id = path.split("/")[2];
    const item = db.pickups.find((x) => x._id === id);
    if (item) {
      Object.assign(item, body);
      if (body.status) {
        item.timeline = item.timeline || [];
        item.timeline.push({ status: body.status, note: `Updated to ${body.status}`, at: new Date().toISOString() });
      }
      writeStandalone(db);
    }
    return { data: item };
  }
  if (method === "delete" && path.startsWith("/pickups/")) {
    const id = path.split("/")[2];
    db.pickups = db.pickups.filter((x) => x._id !== id);
    writeStandalone(db);
    return { data: { deleted: true } };
  }

  if (method === "get" && path === "/complaints") return { data: db.complaints };
  if (method === "post" && path === "/complaints") {
    const item = { _id: randId(), ...body, status: "Open", createdAt: new Date().toISOString() };
    db.complaints.unshift(item);
    writeStandalone(db);
    return { data: item };
  }
  if (method === "patch" && path.startsWith("/complaints/")) {
    const id = path.split("/")[2];
    const item = db.complaints.find((x) => x._id === id);
    if (item) Object.assign(item, body);
    writeStandalone(db);
    return { data: item };
  }
  if (method === "delete" && path.startsWith("/complaints/")) {
    const id = path.split("/")[2];
    db.complaints = db.complaints.filter((x) => x._id !== id);
    writeStandalone(db);
    return { data: { deleted: true } };
  }

  if (method === "get" && path === "/rewards") {
    const totalEarned = db.pickups
      .filter((p) => p.status === "Completed")
      .reduce((s, p) => s + 50 + (p.materials?.length || 1) * 15, 0);
    const totalSpent = db.redemptions.reduce((s, r) => s + (r.pointsCost || 0), 0);
    return {
      data: {
        catalog: REWARD_CATALOG,
        totalEarned,
        totalSpent,
        availablePoints: Math.max(0, totalEarned - totalSpent),
        redemptions: db.redemptions,
      },
    };
  }
  if (method === "post" && path === "/rewards/redeem") {
    const reward = REWARD_CATALOG.find((r) => r.id === body.rewardId);
    const code = `ECO-${reward?.prefix || "GIFT"}-${Math.floor(1000 + Math.random() * 9000)}`;
    const item = {
      _id: randId(),
      residentName: body.residentName || "Resident",
      rewardId: reward.id,
      rewardTitle: reward.title,
      pointsCost: reward.pointsCost,
      voucherCode: code,
      createdAt: new Date().toISOString(),
    };
    db.redemptions.unshift(item);
    writeStandalone(db);
    return { data: item };
  }

  if (method === "get" && path === "/stats") {
    const pickups = db.pickups;
    const matMap = new Map();
    const zoneMap = new Map();
    const dayMap = new Map();
    let pending = 0, onTheWay = 0, completed = 0, cancelled = 0;
    for (const p of pickups) {
      if (p.status === "Pending") pending++;
      else if (p.status === "On the way") onTheWay++;
      else if (p.status === "Completed") completed++;
      else if (p.status === "Cancelled") cancelled++;
      for (const m of p.materials || []) {
        const k = m.toLowerCase();
        matMap.set(k, (matMap.get(k) || 0) + 1);
      }
      if (p.zone) zoneMap.set(p.zone, (zoneMap.get(p.zone) || 0) + 1);
      const dt = new Date(p.date);
      if (!Number.isNaN(dt.getTime())) {
        const dow = dt.getUTCDay() + 1;
        dayMap.set(dow, (dayMap.get(dow) || 0) + 1);
      }
    }
    return {
      data: {
        total: pickups.length,
        pending,
        onTheWay,
        completed,
        cancelled,
        openComplaints: db.complaints.filter((c) => c.status !== "Resolved").length,
        byMaterial: Array.from(matMap.entries()).map(([_id, count]) => ({ _id, count })).sort((a, b) => b.count - a.count),
        byZone: Array.from(zoneMap.entries()).map(([_id, count]) => ({ _id, count })).sort((a, b) => b.count - a.count),
        byWeekday: Array.from(dayMap.entries()).map(([_id, count]) => ({ _id, count })).sort((a, b) => a._id - b._id),
      },
    };
  }

  return { data: null };
}

async function requestWithFallback(method, url, body) {
  try {
    return await http[method](url, body);
  } catch (err) {
    if (!err.response) {
      return fallbackHandle(method, url, body);
    }
    throw err;
  }
}

const api = {
  get: (url) => requestWithFallback("get", url),
  post: (url, body) => requestWithFallback("post", url, body),
  patch: (url, body) => requestWithFallback("patch", url, body),
  delete: (url) => requestWithFallback("delete", url),
};

export default api;
