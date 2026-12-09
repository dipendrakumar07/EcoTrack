const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const mongoose = require("mongoose");

const Pickup = require("./models/Pickup");
const Category = require("./models/Category");
const Center = require("./models/Center");
const Complaint = require("./models/Complaint");
const Redemption = require("./models/Redemption");

const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "db.json");
const VALID_STATUSES = ["Pending", "On the way", "Completed", "Cancelled"];
const VALID_COMPLAINT_STATUSES = ["Open", "In Progress", "Resolved"];

const DEFAULT_CATEGORIES = [
  { _id: "cat_organic", name: "Organic", description: "Food scraps and garden trimmings.", tags: ["Compostable"], frequency: "Daily", hazardous: false },
  { _id: "cat_plastic", name: "Plastic", description: "Bottles, wrappers and containers.", tags: ["Recyclable"], frequency: "Twice weekly", hazardous: false },
  { _id: "cat_paper", name: "Paper", description: "Dry paper and cardboard.", tags: ["Recyclable"], frequency: "Weekly", hazardous: false },
  { _id: "cat_glass", name: "Glass", description: "Bottles and jars.", tags: ["Recyclable"], frequency: "Weekly", hazardous: false },
  { _id: "cat_electronic", name: "Electronic", description: "Devices and batteries.", tags: ["Hazardous"], frequency: "On request", hazardous: true },
];

const DEFAULT_CENTERS = [
  { _id: "cen_andheri", name: "Green Hub Andheri", address: "12 MIDC Road, Andheri East", hours: "Mon-Sat 8am-6pm", phone: "022 4000 1101", accepts: ["Plastic", "Paper", "Electronic"], capacityUsed: 72, lat: 19.1197, lng: 72.8794 },
  { _id: "cen_bandra", name: "EcoCycle Bandra", address: "8 Hill Road, Bandra West", hours: "Mon-Sun 7am-7pm", phone: "022 4000 1102", accepts: ["Glass", "Plastic", "Organic"], capacityUsed: 45, lat: 19.0544, lng: 72.8286 },
  { _id: "cen_borivali", name: "Renew Point Borivali", address: "5 SV Road, Borivali West", hours: "Mon-Fri 9am-4pm", phone: "022 4000 1103", accepts: ["Paper", "Electronic"], capacityUsed: 91, lat: 19.2288, lng: 72.8541 },
];

const ZONE_COORDS = {
  "Zone A – Andheri": { lat: 19.1136, lng: 72.8697 },
  "Zone B – Bandra": { lat: 19.0596, lng: 72.8295 },
  "Zone C – Borivali": { lat: 19.2307, lng: 72.8567 },
  "Zone D – Dadar": { lat: 19.0178, lng: 72.8478 },
};

function resolveCoords(zone, lat, lng) {
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (Number.isFinite(numLat) && Number.isFinite(numLng) && numLat !== 0 && numLng !== 0) {
    return { lat: numLat, lng: numLng };
  }
  const base = ZONE_COORDS[zone] || ZONE_COORDS["Zone A – Andheri"];
  const jitter = () => (Math.random() - 0.5) * 0.012;
  return { lat: Number((base.lat + jitter()).toFixed(5)), lng: Number((base.lng + jitter()).toFixed(5)) };
}

const DEFAULT_COMPLAINTS = [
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
    updatedAt: new Date(Date.now() - 43200000).toISOString(),
  },
  {
    _id: "6b17d0315e1ff1140286c002",
    issueType: "Illegal Dumping",
    zone: "Zone C – Borivali",
    location: "Lane 4, Behind SV Market",
    severity: "Medium",
    description: "Construction cardboard and plastic sacks left near streetlight.",
    reporterName: "Priya Nair",
    reporterPhone: "9819445566",
    status: "Open",
    resolutionNote: "",
    createdAt: new Date(Date.now() - 36000000).toISOString(),
    updatedAt: new Date(Date.now() - 36000000).toISOString(),
  },
];

const REWARD_CATALOG = [
  { id: "rew_compost", title: "Organic Compost Bag (5 kg)", pointsCost: 100, prefix: "COMP", desc: "Nutrient-rich municipal compost for home plants & gardens." },
  { id: "rew_jute", title: "Reusable Jute & Cloth Bag Kit", pointsCost: 150, prefix: "JUTE", desc: "Set of 3 heavy-duty washable grocery & segregation bags." },
  { id: "rew_tax", title: "Municipal Property Rebate (₹150)", pointsCost: 250, prefix: "REBATE", desc: "Direct ₹150 credit voucher toward quarterly civic charges." },
  { id: "rew_bin", title: "Home Composting Bin (30% Off)", pointsCost: 300, prefix: "CBIN", desc: "Discount coupon for an odor-free 25L kitchen composter." },
];

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

function readLocalDB() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    const initial = {
      pickups: [],
      categories: DEFAULT_CATEGORIES,
      centers: DEFAULT_CENTERS,
      complaints: DEFAULT_COMPLAINTS,
      redemptions: [],
      pendingOps: [],
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  return {
    pickups: Array.isArray(parsed.pickups) ? parsed.pickups : [],
    categories: Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : DEFAULT_CATEGORIES,
    centers: Array.isArray(parsed.centers) && parsed.centers.length ? parsed.centers : DEFAULT_CENTERS,
    complaints: Array.isArray(parsed.complaints) ? parsed.complaints : DEFAULT_COMPLAINTS,
    redemptions: Array.isArray(parsed.redemptions) ? parsed.redemptions : [],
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
    const [catCount, cenCount, cmpCount] = await Promise.all([
      Category.countDocuments(),
      Center.countDocuments(),
      Complaint.countDocuments(),
    ]);
    if (catCount === 0) {
      await Category.insertMany(DEFAULT_CATEGORIES.map(({ _id, ...rest }) => rest));
    }
    if (cenCount === 0) {
      await Center.insertMany(DEFAULT_CENTERS.map(({ _id, ...rest }) => rest));
    }
    if (cmpCount === 0) {
      await Complaint.insertMany(DEFAULT_COMPLAINTS.map(({ _id, ...rest }) => rest));
    }

    const db = readLocalDB();
    if (db.pendingOps.length > 0) {
      for (const op of db.pendingOps) {
        if (op.type === "create") {
          const doc = db.pickups.find((p) => String(p._id) === String(op.id));
          if (doc) {
            const { _id, ...fields } = doc;
            if (mongoose.Types.ObjectId.isValid(_id)) {
              await Pickup.updateOne({ _id }, { $setOnInsert: { _id, ...fields } }, { upsert: true });
            } else {
              await Pickup.create(fields);
            }
          }
        } else if (op.type === "updatePickup" && mongoose.Types.ObjectId.isValid(op.id)) {
          await Pickup.findByIdAndUpdate(op.id, op.patch, { runValidators: true });
        } else if (op.type === "status" && mongoose.Types.ObjectId.isValid(op.id)) {
          await Pickup.findByIdAndUpdate(op.id, { status: op.status }, { runValidators: true });
        } else if (op.type === "delete" && mongoose.Types.ObjectId.isValid(op.id)) {
          await Pickup.findByIdAndDelete(op.id);
        } else if (op.type === "createComplaint") {
          const cdoc = db.complaints.find((c) => String(c._id) === String(op.id));
          if (cdoc) {
            const { _id, ...fields } = cdoc;
            if (mongoose.Types.ObjectId.isValid(_id)) {
              await Complaint.updateOne({ _id }, { $setOnInsert: { _id, ...fields } }, { upsert: true });
            } else {
              await Complaint.create(fields);
            }
          }
        } else if (op.type === "updateComplaint" && mongoose.Types.ObjectId.isValid(op.id)) {
          await Complaint.findByIdAndUpdate(op.id, op.patch, { runValidators: true });
        } else if (op.type === "deleteComplaint" && mongoose.Types.ObjectId.isValid(op.id)) {
          await Complaint.findByIdAndDelete(op.id);
        } else if (op.type === "createRedemption") {
          const rdoc = db.redemptions.find((r) => String(r._id) === String(op.id));
          if (rdoc) {
            const { _id, ...fields } = rdoc;
            if (mongoose.Types.ObjectId.isValid(_id)) {
              await Redemption.updateOne({ _id }, { $setOnInsert: { _id, ...fields } }, { upsert: true });
            } else {
              await Redemption.create(fields);
            }
          }
        }
      }
      db.pendingOps = [];
    }

    const [allPickups, allCats, allCens, allComplaints, allRedemptions] = await Promise.all([
      Pickup.find().sort({ createdAt: -1 }).lean(),
      Category.find().lean(),
      Center.find().lean(),
      Complaint.find().sort({ createdAt: -1 }).lean(),
      Redemption.find().sort({ createdAt: -1 }).lean(),
    ]);
    db.pickups = allPickups;
    if (allCats.length) db.categories = allCats;
    if (allCens.length) db.centers = allCens;
    db.complaints = allComplaints;
    db.redemptions = allRedemptions;
    writeLocalDB(db);
    console.log(`Synced local mirror (${allPickups.length} pickups, ${allComplaints.length} complaints) with MongoDB Atlas.`);
  } catch (err) {
    console.warn("Cloud sync warning:", err.message);
  } finally {
    isSyncing = false;
  }
}

// --- PICKUPS ---
async function createPickup(body) {
  const materials = Array.isArray(body.materials) ? body.materials : [];
  if (materials.length === 0) throw httpErr(400, "Please select at least one waste material.");
  const coords = resolveCoords(body.zone, body.lat, body.lng);
  const now = new Date().toISOString();
  const initialTimeline = [{ status: "Pending", note: "Pickup request received", at: now }];

  if (isMongoReady()) {
    const created = await Pickup.create({
      ...body,
      materials,
      lat: coords.lat,
      lng: coords.lng,
      timeline: initialTimeline,
    });
    const plain = toPlain(created);
    const db = readLocalDB();
    db.pickups = [plain, ...db.pickups.filter((p) => String(p._id) !== String(plain._id))];
    writeLocalDB(db);
    return created;
  }
  for (const field of ["name", "phone", "address", "zone", "date"]) {
    if (!body[field] || !String(body[field]).trim()) throw httpErr(400, `Path \`${field}\` is required.`);
  }
  const parsedDate = new Date(body.date);
  if (Number.isNaN(parsedDate.getTime())) throw httpErr(400, "Invalid pickup date.");
  const doc = {
    _id: crypto.randomBytes(12).toString("hex"),
    name: String(body.name).trim(),
    phone: String(body.phone).trim(),
    address: String(body.address).trim(),
    zone: String(body.zone).trim(),
    materials,
    quantity: body.quantity || "",
    recurring: body.recurring || "One-time",
    date: parsedDate.toISOString(),
    slot: body.slot || "",
    notes: body.notes || "",
    lat: coords.lat,
    lng: coords.lng,
    collectorName: body.collectorName || "",
    vehicleNo: body.vehicleNo || "",
    collectedKg: body.collectedKg ? Number(body.collectedKg) : undefined,
    timeline: initialTimeline,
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
      filter.$or = [{ name: rx }, { address: rx }, { zone: rx }, { materials: rx }, { collectorName: rx }];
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
        p.collectorName?.toLowerCase().includes(needle) ||
        (p.materials || []).some((m) => m.toLowerCase().includes(needle))
      );
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function updatePickup(id, patch) {
  const clean = {};
  if (patch.status !== undefined) {
    if (!VALID_STATUSES.includes(patch.status)) throw httpErr(400, `Invalid status: ${patch.status}`);
    clean.status = patch.status;
  }
  if (patch.collectorName !== undefined) clean.collectorName = String(patch.collectorName).trim();
  if (patch.vehicleNo !== undefined) clean.vehicleNo = String(patch.vehicleNo).trim();
  if (patch.collectedKg !== undefined && patch.collectedKg !== "") clean.collectedKg = Number(patch.collectedKg);
  if (patch.notes !== undefined) clean.notes = String(patch.notes);

  const now = new Date().toISOString();
  const timelineNote =
    clean.status === "On the way"
      ? `Collector ${clean.collectorName || "assigned"} is on the way${clean.vehicleNo ? ` (${clean.vehicleNo})` : ""}`
      : clean.status === "Completed"
      ? `Waste picked up${clean.collectedKg ? ` (${clean.collectedKg} kg verified)` : ""}`
      : clean.status === "Cancelled"
      ? "Pickup request cancelled"
      : clean.status
      ? `Status updated to ${clean.status}`
      : "";

  if (isMongoReady()) {
    const updateQuery = timelineNote
      ? { $set: clean, $push: { timeline: { status: clean.status, note: timelineNote, at: now } } }
      : { $set: clean };
    const p = await Pickup.findByIdAndUpdate(id, updateQuery, { new: true, runValidators: true }).lean();
    if (!p) throw httpErr(404, "Not found");
    const db = readLocalDB();
    db.pickups = db.pickups.map((item) => (String(item._id) === String(id) ? p : item));
    writeLocalDB(db);
    return p;
  }
  const db = readLocalDB();
  const item = db.pickups.find((p) => String(p._id) === String(id));
  if (!item) throw httpErr(404, "Not found");
  Object.assign(item, clean, { updatedAt: now });
  if (timelineNote) {
    item.timeline = Array.isArray(item.timeline) ? item.timeline : [];
    item.timeline.push({ status: clean.status, note: timelineNote, at: now });
  }
  db.pendingOps.push({ type: "updatePickup", id: String(id), patch: clean });
  writeLocalDB(db);
  return item;
}

async function updatePickupStatus(id, status) {
  return updatePickup(id, { status });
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

// --- CATEGORIES & CENTERS ---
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
  const rows = isMongoReady() ? await Center.find().lean() : readLocalDB().centers;
  return rows.map((c) => {
    if (Number.isFinite(c.lat) && Number.isFinite(c.lng)) return c;
    const match = DEFAULT_CENTERS.find((d) => d.name === c.name) || DEFAULT_CENTERS[0];
    return { ...c, lat: match.lat, lng: match.lng };
  });
}

async function createCenter(body) {
  if (!body.name || !String(body.name).trim()) throw httpErr(400, "Center name is required.");
  const coords = resolveCoords(body.zone || "Zone D – Dadar", body.lat, body.lng);
  const payload = {
    name: String(body.name).trim(),
    address: String(body.address || "").trim(),
    hours: String(body.hours || "Mon-Sat 9am-6pm").trim(),
    phone: String(body.phone || "").trim(),
    accepts: Array.isArray(body.accepts) && body.accepts.length ? body.accepts : ["Plastic", "Paper"],
    capacityUsed: Math.min(100, Math.max(0, Number(body.capacityUsed || 0))),
    lat: coords.lat,
    lng: coords.lng,
  };
  if (isMongoReady()) {
    const created = await Center.create(payload);
    const db = readLocalDB();
    db.centers.push(toPlain(created));
    writeLocalDB(db);
    return created;
  }
  const doc = { _id: crypto.randomBytes(12).toString("hex"), ...payload };
  const db = readLocalDB();
  db.centers.push(doc);
  writeLocalDB(db);
  return doc;
}

async function updateCenterCapacity(id, capacityUsed) {
  const capVal = Math.min(100, Math.max(0, Number(capacityUsed)));
  if (Number.isNaN(capVal)) throw httpErr(400, "Invalid capacity percentage.");
  if (isMongoReady()) {
    const c = await Center.findByIdAndUpdate(id, { capacityUsed: capVal }, { new: true }).lean();
    if (!c) throw httpErr(404, "Center not found");
    const db = readLocalDB();
    db.centers = db.centers.map((item) => (String(item._id) === String(id) ? c : item));
    writeLocalDB(db);
    return c;
  }
  const db = readLocalDB();
  const item = db.centers.find((c) => String(c._id) === String(id));
  if (!item) throw httpErr(404, "Center not found");
  item.capacityUsed = capVal;
  writeLocalDB(db);
  return item;
}

// --- COMPLAINTS ---
async function listComplaints({ status } = {}) {
  if (isMongoReady()) {
    const filter = status && status !== "All" ? { status } : {};
    const rows = await Complaint.find(filter).sort({ createdAt: -1 }).lean();
    if (!status || status === "All") {
      const db = readLocalDB();
      if (db.pendingOps.length === 0) {
        db.complaints = rows;
        writeLocalDB(db);
      }
    }
    return rows;
  }
  return readLocalDB()
    .complaints.filter((c) => !status || status === "All" || c.status === status)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function createComplaint(body) {
  for (const field of ["issueType", "zone", "location", "description", "reporterName"]) {
    if (!body[field] || !String(body[field]).trim()) {
      throw httpErr(400, `${field} is required.`);
    }
  }
  if (isMongoReady()) {
    const created = await Complaint.create(body);
    const plain = toPlain(created);
    const db = readLocalDB();
    db.complaints = [plain, ...db.complaints];
    writeLocalDB(db);
    return created;
  }
  const now = new Date().toISOString();
  const doc = {
    _id: crypto.randomBytes(12).toString("hex"),
    issueType: String(body.issueType).trim(),
    zone: String(body.zone).trim(),
    location: String(body.location).trim(),
    severity: body.severity || "Medium",
    description: String(body.description).trim(),
    reporterName: String(body.reporterName).trim(),
    reporterPhone: String(body.reporterPhone || "").trim(),
    status: "Open",
    resolutionNote: "",
    createdAt: now,
    updatedAt: now,
  };
  const db = readLocalDB();
  db.complaints.unshift(doc);
  db.pendingOps.push({ type: "createComplaint", id: doc._id });
  writeLocalDB(db);
  return doc;
}

async function updateComplaint(id, body) {
  const patch = {};
  if (body.status !== undefined) {
    if (!VALID_COMPLAINT_STATUSES.includes(body.status)) throw httpErr(400, "Invalid complaint status.");
    patch.status = body.status;
  }
  if (body.resolutionNote !== undefined) patch.resolutionNote = String(body.resolutionNote).trim();
  if (isMongoReady()) {
    const c = await Complaint.findByIdAndUpdate(id, patch, { new: true, runValidators: true }).lean();
    if (!c) throw httpErr(404, "Complaint not found");
    const db = readLocalDB();
    db.complaints = db.complaints.map((item) => (String(item._id) === String(id) ? c : item));
    writeLocalDB(db);
    return c;
  }
  const db = readLocalDB();
  const item = db.complaints.find((c) => String(c._id) === String(id));
  if (!item) throw httpErr(404, "Complaint not found");
  Object.assign(item, patch, { updatedAt: new Date().toISOString() });
  db.pendingOps.push({ type: "updateComplaint", id: String(id), patch });
  writeLocalDB(db);
  return item;
}

async function deleteComplaint(id) {
  if (isMongoReady()) {
    const deleted = await Complaint.findByIdAndDelete(id);
    if (!deleted) throw httpErr(404, "Complaint not found");
    const db = readLocalDB();
    db.complaints = db.complaints.filter((c) => String(c._id) !== String(id));
    writeLocalDB(db);
    return { deleted: true };
  }
  const db = readLocalDB();
  const idx = db.complaints.findIndex((c) => String(c._id) === String(id));
  if (idx === -1) throw httpErr(404, "Complaint not found");
  db.complaints.splice(idx, 1);
  db.pendingOps.push({ type: "deleteComplaint", id: String(id) });
  writeLocalDB(db);
  return { deleted: true };
}

// --- REWARDS ---
async function listRewardsData() {
  const pickups = await listPickups();
  const completed = pickups.filter((p) => p.status === "Completed");
  const totalEarned = completed.reduce((sum, p) => sum + 50 + (p.materials?.length || 1) * 15, 0);

  let redemptions;
  if (isMongoReady()) {
    redemptions = await Redemption.find().sort({ createdAt: -1 }).lean();
    const db = readLocalDB();
    if (db.pendingOps.length === 0) {
      db.redemptions = redemptions;
      writeLocalDB(db);
    }
  } else {
    redemptions = readLocalDB().redemptions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  const totalSpent = redemptions.reduce((sum, r) => sum + (r.pointsCost || 0), 0);
  return {
    catalog: REWARD_CATALOG,
    totalEarned,
    totalSpent,
    availablePoints: Math.max(0, totalEarned - totalSpent),
    redemptions,
  };
}

async function redeemReward({ residentName, rewardId }) {
  const reward = REWARD_CATALOG.find((r) => r.id === rewardId);
  if (!reward) throw httpErr(404, "Reward item not found.");
  const { availablePoints } = await listRewardsData();
  if (availablePoints < reward.pointsCost) {
    throw httpErr(400, `Not enough EcoPoints. Need ${reward.pointsCost}, available ${availablePoints}.`);
  }

  const code = `ECO-${reward.prefix}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  const payload = {
    residentName: String(residentName || "Resident").trim(),
    rewardId: reward.id,
    rewardTitle: reward.title,
    pointsCost: reward.pointsCost,
    voucherCode: code,
  };

  if (isMongoReady()) {
    const created = await Redemption.create(payload);
    const db = readLocalDB();
    db.redemptions.unshift(toPlain(created));
    writeLocalDB(db);
    return created;
  }

  const now = new Date().toISOString();
  const doc = { _id: crypto.randomBytes(12).toString("hex"), ...payload, createdAt: now, updatedAt: now };
  const db = readLocalDB();
  db.redemptions.unshift(doc);
  db.pendingOps.push({ type: "createRedemption", id: doc._id });
  writeLocalDB(db);
  return doc;
}

// --- STATS ---
async function getStats() {
  if (isMongoReady()) {
    const [total, pending, onTheWay, completed, cancelled, openComplaints, byMaterial, byZone, byWeekday] =
      await Promise.all([
        Pickup.countDocuments(),
        Pickup.countDocuments({ status: "Pending" }),
        Pickup.countDocuments({ status: "On the way" }),
        Pickup.countDocuments({ status: "Completed" }),
        Pickup.countDocuments({ status: "Cancelled" }),
        Complaint.countDocuments({ status: { $ne: "Resolved" } }),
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
    return { total, pending, onTheWay, completed, cancelled, openComplaints, byMaterial, byZone, byWeekday };
  }

  const db = readLocalDB();
  const pickups = db.pickups;
  const openComplaints = db.complaints.filter((c) => c.status !== "Resolved").length;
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
    openComplaints,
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
  updatePickup,
  updatePickupStatus,
  deletePickup,
  listCategories,
  listCenters,
  createCenter,
  updateCenterCapacity,
  listComplaints,
  createComplaint,
  updateComplaint,
  deleteComplaint,
  listRewardsData,
  redeemReward,
  getStats,
};
