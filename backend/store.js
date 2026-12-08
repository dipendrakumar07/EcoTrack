const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const mongoose = require("mongoose");

const Pickup = require("./models/Pickup");
const Category = require("./models/Category");
const Center = require("./models/Center");

const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "db.json");
const VALID_STATUSES = ["Pending", "On the way", "Completed", "Cancelled"];

const DEFAULT_CATEGORIES = [
  { _id: "cat_organic", name: "Organic", description: "Food scraps and garden trimmings.", tags: ["Compostable"], frequency: "Daily", hazardous: false },
  { _id: "cat_plastic", name: "Plastic", description: "Bottles, wrappers and containers.", tags: ["Recyclable"], frequency: "Twice weekly", hazardous: false },
  { _id: "cat_paper", name: "Paper", description: "Dry paper and cardboard.", tags: ["Recyclable"], frequency: "Weekly", hazardous: false },
  { _id: "cat_glass", name: "Glass", description: "Bottles and jars.", tags: ["Recyclable"], frequency: "Weekly", hazardous: false },
  { _id: "cat_electronic", name: "Electronic", description: "Devices and batteries.", tags: ["Hazardous"], frequency: "On request", hazardous: true },
];

const DEFAULT_CENTERS = [
  { _id: "cen_andheri", name: "Green Hub Andheri", address: "12 MIDC Road, Andheri East", hours: "Mon-Sat 8am-6pm", phone: "022 4000 1101", accepts: ["Plastic", "Paper", "Electronic"], capacityUsed: 72 },
  { _id: "cen_bandra", name: "EcoCycle Bandra", address: "8 Hill Road, Bandra West", hours: "Mon-Sun 7am-7pm", phone: "022 4000 1102", accepts: ["Glass", "Plastic", "Organic"], capacityUsed: 45 },
  { _id: "cen_borivali", name: "Renew Point Borivali", address: "5 SV Road, Borivali West", hours: "Mon-Fri 9am-4pm", phone: "022 4000 1103", accepts: ["Paper", "Electronic"], capacityUsed: 91 },
];

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

function readLocalDB() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    const initial = { pickups: [], categories: DEFAULT_CATEGORIES, centers: DEFAULT_CENTERS, pendingOps: [] };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  return {
    pickups: Array.isArray(parsed.pickups) ? parsed.pickups : [],
    categories: Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : DEFAULT_CATEGORIES,
    centers: Array.isArray(parsed.centers) && parsed.centers.length ? parsed.centers : DEFAULT_CENTERS,
    pendingOps: Array.isArray(parsed.pendingOps) ? parsed.pendingOps : [],
  };
}

function writeLocalDB(db) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

function httpErr(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function toPlain(doc) {
  return doc && typeof doc.toObject === "function" ? doc.toObject() : doc;
}

let isSyncing = false;

async function syncOnMongoConnect() {
  if (!isMongoReady() || isSyncing) return;
  isSyncing = true;
  try {
    // 1. Auto-seed categories & centers in Atlas if empty
    const [catCount, cenCount] = await Promise.all([Category.countDocuments(), Center.countDocuments()]);
    if (catCount === 0) {
      await Category.insertMany(DEFAULT_CATEGORIES.map(({ _id, ...rest }) => rest));
    }
    if (cenCount === 0) {
      await Center.insertMany(DEFAULT_CENTERS.map(({ _id, ...rest }) => rest));
    }

    // 2. Replay any offline pending operations into MongoDB Atlas
    const db = readLocalDB();
    if (db.pendingOps.length > 0) {
      for (const op of db.pendingOps) {
        if (op.type === "create") {
          const doc = db.pickups.find((p) => p._id === op.id);
          if (doc) {
            const { _id, ...fields } = doc;
            if (mongoose.Types.ObjectId.isValid(_id)) {
              await Pickup.updateOne({ _id }, { $setOnInsert: { _id, ...fields } }, { upsert: true });
            } else {
              await Pickup.create(fields);
            }
          }
        } else if (op.type === "status" && mongoose.Types.ObjectId.isValid(op.id)) {
          await Pickup.findByIdAndUpdate(op.id, { status: op.status }, { runValidators: true });
        } else if (op.type === "delete" && mongoose.Types.ObjectId.isValid(op.id)) {
          await Pickup.findByIdAndDelete(op.id);
        }
      }
      db.pendingOps = [];
    }

    // 3. Refresh local mirror from MongoDB Atlas so offline fallback always has full permanent data
    const [allPickups, allCats, allCens] = await Promise.all([
      Pickup.find().sort({ createdAt: -1 }).lean(),
      Category.find().lean(),
      Center.find().lean(),
    ]);
    db.pickups = allPickups;
    if (allCats.length) db.categories = allCats;
    if (allCens.length) db.centers = allCens;
    writeLocalDB(db);
    console.log(`Synced local mirror (${allPickups.length} pickups) with MongoDB Atlas.`);
  } catch (err) {
    console.warn("Cloud sync warning:", err.message);
  } finally {
    isSyncing = false;
  }
}

async function createPickup(body) {
  const materials = Array.isArray(body.materials) ? body.materials : [];
  if (materials.length === 0) {
    throw httpErr(400, "Please select at least one waste material.");
  }
  if (isMongoReady()) {
    const created = await Pickup.create({ ...body, materials });
    const plain = toPlain(created);
    const db = readLocalDB();
    db.pickups = [plain, ...db.pickups.filter((p) => String(p._id) !== String(plain._id))];
    writeLocalDB(db);
    return created;
  }
  for (const field of ["name", "phone", "address", "zone", "date"]) {
    if (!body[field] || !String(body[field]).trim()) {
      throw httpErr(400, `Path \`${field}\` is required.`);
    }
  }
  const parsedDate = new Date(body.date);
  if (Number.isNaN(parsedDate.getTime())) {
    throw httpErr(400, "Invalid pickup date.");
  }
  const now = new Date().toISOString();
  const doc = {
    _id: crypto.randomBytes(12).toString("hex"),
    name: String(body.name).trim(),
    phone: String(body.phone).trim(),
    address: String(body.address).trim(),
    zone: String(body.zone).trim(),
    materials,
    quantity: body.quantity || "",
    date: parsedDate.toISOString(),
    slot: body.slot || "",
    notes: body.notes || "",
    status: VALID_STATUSES.includes(body.status) ? body.status : "Pending",
    createdAt: now,
    updatedAt: now,
  };
  const db = readLocalDB();
  db.pickups.unshift(doc);
  db.pendingOps.push({ type: "create", id: doc._id });
  writeLocalDB(db);
  return doc;
}

async function listPickups({ status, q } = {}) {
  if (isMongoReady()) {
    const filter = {};
    if (status) filter.status = status;
    if (q) {
      const rx = new RegExp(q, "i");
      filter.$or = [{ name: rx }, { address: rx }, { zone: rx }, { materials: rx }];
    }
    const rows = await Pickup.find(filter).sort({ createdAt: -1 }).lean();
    if (!status && !q) {
      const db = readLocalDB();
      if (db.pendingOps.length === 0) {
        db.pickups = rows;
        writeLocalDB(db);
      }
    }
    return rows;
  }
  const db = readLocalDB();
  const needle = q ? q.toLowerCase() : "";
  return db.pickups
    .filter((p) => !status || p.status === status)
    .filter((p) => {
      if (!needle) return true;
      return (
        p.name?.toLowerCase().includes(needle) ||
        p.address?.toLowerCase().includes(needle) ||
        p.zone?.toLowerCase().includes(needle) ||
        (p.materials || []).some((m) => m.toLowerCase().includes(needle))
      );
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function updatePickupStatus(id, status) {
  if (!VALID_STATUSES.includes(status)) {
    throw httpErr(400, `Invalid status: ${status}`);
  }
  if (isMongoReady()) {
    const p = await Pickup.findByIdAndUpdate(id, { status }, { new: true, runValidators: true }).lean();
    if (!p) throw httpErr(404, "Not found");
    const db = readLocalDB();
    db.pickups = db.pickups.map((item) => (String(item._id) === String(id) ? p : item));
    writeLocalDB(db);
    return p;
  }
  const db = readLocalDB();
  const item = db.pickups.find((p) => String(p._id) === String(id));
  if (!item) throw httpErr(404, "Not found");
  item.status = status;
  item.updatedAt = new Date().toISOString();
  db.pendingOps.push({ type: "status", id: String(id), status });
  writeLocalDB(db);
  return item;
}

async function deletePickup(id) {
  if (isMongoReady()) {
    const deleted = await Pickup.findByIdAndDelete(id);
    if (!deleted) throw httpErr(404, "Not found");
    const db = readLocalDB();
    db.pickups = db.pickups.filter((p) => String(p._id) !== String(id));
    writeLocalDB(db);
    return { deleted: true };
  }
  const db = readLocalDB();
  const idx = db.pickups.findIndex((p) => String(p._id) === String(id));
  if (idx === -1) throw httpErr(404, "Not found");
  db.pickups.splice(idx, 1);
  db.pendingOps.push({ type: "delete", id: String(id) });
  writeLocalDB(db);
  return { deleted: true };
}

async function listCategories({ q, tag } = {}) {
  if (isMongoReady()) {
    const filter = {};
    if (q) {
      const rx = new RegExp(q, "i");
      filter.$or = [{ name: rx }, { description: rx }, { tags: rx }];
    }
    if (tag && tag !== "All") filter.tags = tag;
    return Category.find(filter).lean();
  }
  const db = readLocalDB();
  const needle = q ? q.toLowerCase() : "";
  return db.categories
    .filter((c) => !tag || tag === "All" || (c.tags || []).includes(tag))
    .filter((c) => {
      if (!needle) return true;
      return (
        c.name?.toLowerCase().includes(needle) ||
        c.description?.toLowerCase().includes(needle) ||
        (c.tags || []).some((t) => t.toLowerCase().includes(needle))
      );
    });
}

async function listCenters() {
  if (isMongoReady()) {
    return Center.find().lean();
  }
  return readLocalDB().centers;
}

async function getStats() {
  if (isMongoReady()) {
    const [total, pending, onTheWay, completed, cancelled, byMaterial, byZone, byWeekday] =
      await Promise.all([
        Pickup.countDocuments(),
        Pickup.countDocuments({ status: "Pending" }),
        Pickup.countDocuments({ status: "On the way" }),
        Pickup.countDocuments({ status: "Completed" }),
        Pickup.countDocuments({ status: "Cancelled" }),
        Pickup.aggregate([
          { $unwind: "$materials" },
          { $group: { _id: { $toLower: "$materials" }, count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
        Pickup.aggregate([
          { $group: { _id: "$zone", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
        Pickup.aggregate([
          { $group: { _id: { $dayOfWeek: "$date" }, count: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ]),
      ]);
    return { total, pending, onTheWay, completed, cancelled, byMaterial, byZone, byWeekday };
  }

  const pickups = readLocalDB().pickups;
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
      const k = String(m).toLowerCase();
      matMap.set(k, (matMap.get(k) || 0) + 1);
    }
    if (p.zone) zoneMap.set(p.zone, (zoneMap.get(p.zone) || 0) + 1);
    const dt = new Date(p.date);
    if (!Number.isNaN(dt.getTime())) {
      const dow = dt.getUTCDay() + 1;
      dayMap.set(dow, (dayMap.get(dow) || 0) + 1);
    }
  }

  const toSorted = (map) =>
    Array.from(map.entries())
      .map(([_id, count]) => ({ _id, count }))
      .sort((a, b) => b.count - a.count);

  const byWeekday = Array.from(dayMap.entries())
    .map(([_id, count]) => ({ _id, count }))
    .sort((a, b) => a._id - b._id);

  return {
    total: pickups.length,
    pending,
    onTheWay,
    completed,
    cancelled,
    byMaterial: toSorted(matMap),
    byZone: toSorted(zoneMap),
    byWeekday,
  };
}

function getPendingSyncCount() {
  return readLocalDB().pendingOps.length;
}

module.exports = {
  isMongoReady,
  syncOnMongoConnect,
  getPendingSyncCount,
  createPickup,
  listPickups,
  updatePickupStatus,
  deletePickup,
  listCategories,
  listCenters,
  getStats,
};
