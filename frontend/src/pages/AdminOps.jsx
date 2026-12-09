import { useEffect, useState } from "react";
import api from "../api";
import { badgeClass, cap, fmtDate } from "../utils/impact.js";

const COLLECTORS = [
  { name: "Ravi K.", vehicle: "MH-02-EC-104" },
  { name: "Sana P.", vehicle: "MH-02-EC-208" },
  { name: "Vikram S.", vehicle: "MH-02-EC-311" },
  { name: "Meera T.", vehicle: "MH-02-EC-415" },
];
const ZONES = ["All Zones", "Zone A – Andheri", "Zone B – Bandra", "Zone C – Borivali", "Zone D – Dadar"];
const MATERIAL_OPTS = ["Plastic", "Paper", "Glass", "Electronic", "Organic"];

export default function AdminOps() {
  const [pickups, setPickups] = useState([]);
  const [centers, setCenters] = useState([]);
  const [zoneFilter, setZoneFilter] = useState("All Zones");
  const [assignDraft, setAssignDraft] = useState({});
  const [weightDraft, setWeightDraft] = useState({});
  const [capDraft, setCapDraft] = useState({});
  const [msg, setMsg] = useState({ type: "", text: "" });

  const [newCenter, setNewCenter] = useState({
    name: "",
    address: "",
    hours: "Mon-Sat 9am-6pm",
    phone: "",
    accepts: ["Plastic", "Paper"],
    capacityUsed: 25,
  });

  async function loadAll() {
    try {
      const [pRes, cRes] = await Promise.all([api.get("/pickups"), api.get("/centers")]);
      setPickups(pRes.data);
      setCenters(cRes.data);
      const caps = {};
      for (const c of cRes.data) caps[c._id] = c.capacityUsed;
      setCapDraft(caps);
    } catch (err) {
      setMsg({ type: "bad", text: err.response?.data?.error || "Could not load operations data." });
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function dispatchPickup(p) {
    const chosenIdx = Number(assignDraft[p._id] ?? 0);
    const col = COLLECTORS[chosenIdx] || COLLECTORS[0];
    try {
      await api.patch(`/pickups/${p._id}`, {
        status: "On the way",
        collectorName: col.name,
        vehicleNo: col.vehicle,
      });
      setMsg({ type: "ok", text: `Dispatched #${p._id.slice(-6).toUpperCase()} with ${col.name} (${col.vehicle}).` });
      await loadAll();
    } catch (err) {
      setMsg({ type: "bad", text: err.response?.data?.error || "Dispatch failed." });
    }
  }

  async function completePickup(p) {
    const kg = weightDraft[p._id] || 8;
    try {
      await api.patch(`/pickups/${p._id}`, {
        status: "Completed",
        collectedKg: Number(kg),
      });
      setMsg({ type: "ok", text: `Completed #${p._id.slice(-6).toUpperCase()} (${kg} kg logged).` });
      await loadAll();
    } catch (err) {
      setMsg({ type: "bad", text: err.response?.data?.error || "Completion failed." });
    }
  }

  async function saveCenterCapacity(c) {
    try {
      await api.patch(`/centers/${c._id}`, { capacityUsed: Number(capDraft[c._id] ?? c.capacityUsed) });
      setMsg({ type: "ok", text: `Updated ${c.name} capacity to ${capDraft[c._id]}%.` });
      await loadAll();
    } catch (err) {
      setMsg({ type: "bad", text: err.response?.data?.error || "Failed to update center." });
    }
  }

  function toggleNewCenterMat(mat) {
    setNewCenter((prev) => ({
      ...prev,
      accepts: prev.accepts.includes(mat)
        ? prev.accepts.filter((m) => m !== mat)
        : [...prev.accepts, mat],
    }));
  }

  async function addCenter(e) {
    e.preventDefault();
    try {
      await api.post("/centers", newCenter);
      setMsg({ type: "ok", text: `Added new recycling center "${newCenter.name}".` });
      setNewCenter({ name: "", address: "", hours: "Mon-Sat 9am-6pm", phone: "", accepts: ["Plastic", "Paper"], capacityUsed: 25 });
      await loadAll();
    } catch (err) {
      setMsg({ type: "bad", text: err.response?.data?.error || "Failed to add center." });
    }
  }

  const visiblePickups = pickups.filter(
    (p) => zoneFilter === "All Zones" || p.zone === zoneFilter
  );
  const pendingCount = visiblePickups.filter((p) => p.status === "Pending").length;
  const activeRouteCount = visiblePickups.filter((p) => p.status === "On the way").length;
  const totalLoggedKg = visiblePickups.reduce((sum, p) => sum + (Number(p.collectedKg) || 0), 0);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Collector &amp; Admin Operations</h1>
          <p>Assign collection vehicles, log verified weights, and manage recycling center capacity.</p>
        </div>
        <select
          value={zoneFilter}
          onChange={(e) => setZoneFilter(e.target.value)}
          style={{ width: "auto" }}
          aria-label="Filter by zone"
        >
          {ZONES.map((z) => (
            <option key={z} value={z}>{z}</option>
          ))}
        </select>
      </div>

      {msg.text && <p className={`tip ${msg.type === "bad" ? "bad" : ""}`}>{msg.text}</p>}

      <section className="grid g4">
        <article className="card stat"><span className="stat-icon warn">📋</span><div><small>Unassigned / Pending</small><b>{pendingCount}</b><span className="trend">Awaiting dispatch</span></div></article>
        <article className="card stat"><span className="stat-icon info">🚚</span><div><small>Collectors On Route</small><b>{activeRouteCount}</b><span className="trend">In progress</span></div></article>
        <article className="card stat"><span className="stat-icon">⚖</span><div><small>Verified Weight Logged</small><b>{totalLoggedKg} kg</b><span className="trend">From completed pickups</span></div></article>
        <article className="card stat"><span className="stat-icon">🏭</span><div><small>Active Centers</small><b>{centers.length}</b><span className="trend">Managed hubs</span></div></article>
      </section>

      <section className="card" style={{ marginBottom: "18px" }}>
        <div className="card-head">
          <h2>Dispatch &amp; Weight Verification Queue ({visiblePickups.length})</h2>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Resident &amp; Zone</th>
                <th>Materials</th>
                <th>Date / Slot</th>
                <th>Status</th>
                <th>Collector / Weight</th>
                <th>Operation</th>
              </tr>
            </thead>
            <tbody>
              {visiblePickups.length === 0 ? (
                <tr><td colSpan="7">No pickup requests in {zoneFilter}.</td></tr>
              ) : (
                visiblePickups.map((p) => (
                  <tr key={p._id}>
                    <td>#{p._id.slice(-6).toUpperCase()}</td>
                    <td>
                      <b>{p.name}</b>
                      <small className="muted" style={{ display: "block" }}>{p.zone}</small>
                    </td>
                    <td>{p.materials.map(cap).join(", ")}</td>
                    <td>
                      {fmtDate(p.date)}
                      <small className="muted" style={{ display: "block" }}>{p.slot}</small>
                    </td>
                    <td><span className={"badge " + badgeClass(p.status)}>{p.status}</span></td>
                    <td>
                      {p.status === "Pending" && (
                        <select
                          value={assignDraft[p._id] ?? 0}
                          onChange={(e) => setAssignDraft({ ...assignDraft, [p._id]: e.target.value })}
                          style={{ padding: "5px 8px", fontSize: ".85rem" }}
                        >
                          {COLLECTORS.map((c, idx) => (
                            <option key={c.vehicle} value={idx}>{c.name} ({c.vehicle})</option>
                          ))}
                        </select>
                      )}
                      {p.status === "On the way" && (
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <input
                            type="number"
                            min="1"
                            max="500"
                            placeholder="kg"
                            value={weightDraft[p._id] ?? 8}
                            onChange={(e) => setWeightDraft({ ...weightDraft, [p._id]: e.target.value })}
                            style={{ width: "70px", padding: "5px 8px", fontSize: ".85rem" }}
                          />
                          <small className="muted">kg ({p.collectorName || "Crew"})</small>
                        </div>
                      )}
                      {p.status === "Completed" && (
                        <small>{p.collectorName || "Assigned"} · <b>{p.collectedKg ? `${p.collectedKg} kg` : p.quantity || "Done"}</b></small>
                      )}
                      {p.status === "Cancelled" && <small className="muted">—</small>}
                    </td>
                    <td>
                      {p.status === "Pending" && (
                        <button type="button" className="btn sm" onClick={() => dispatchPickup(p)}>
                          Assign &amp; Dispatch
                        </button>
                      )}
                      {p.status === "On the way" && (
                        <button type="button" className="btn sm" onClick={() => completePickup(p)}>
                          Log kg &amp; Complete
                        </button>
                      )}
                      {(p.status === "Completed" || p.status === "Cancelled") && (
                        <span className="muted" style={{ fontSize: ".82rem" }}>Closed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid g2">
        <article className="card">
          <div className="card-head">
            <h2>Center Capacity Control</h2>
          </div>
          <div style={{ display: "grid", gap: "14px" }}>
            {centers.map((c) => {
              const val = capDraft[c._id] ?? c.capacityUsed;
              return (
                <div key={c._id} className="confirm" style={{ marginBottom: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                    <b>{c.name}</b>
                    <span className={`badge ${val >= 85 ? "warn" : ""}`}>{val}% used</span>
                  </div>
                  <div className="slider-row">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={val}
                      onChange={(e) => setCapDraft({ ...capDraft, [c._id]: e.target.value })}
                    />
                    <button type="button" className="btn ghost sm" onClick={() => saveCenterCapacity(c)}>
                      Save
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        <article className="card">
          <div className="card-head">
            <h2>Register New Recycling Center</h2>
          </div>
          <form onSubmit={addCenter}>
            <div className="form-grid">
              <div className="field full">
                <label htmlFor="nc-name">Center name</label>
                <input
                  id="nc-name"
                  type="text"
                  placeholder="e.g., Dadar Green Point"
                  value={newCenter.name}
                  onChange={(e) => setNewCenter({ ...newCenter, name: e.target.value })}
                  required
                />
              </div>
              <div className="field full">
                <label htmlFor="nc-addr">Address</label>
                <input
                  id="nc-addr"
                  type="text"
                  placeholder="Street & locality"
                  value={newCenter.address}
                  onChange={(e) => setNewCenter({ ...newCenter, address: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="nc-hrs">Hours</label>
                <input
                  id="nc-hrs"
                  type="text"
                  value={newCenter.hours}
                  onChange={(e) => setNewCenter({ ...newCenter, hours: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="nc-ph">Phone</label>
                <input
                  id="nc-ph"
                  type="tel"
                  placeholder="022 4000 1104"
                  value={newCenter.phone}
                  onChange={(e) => setNewCenter({ ...newCenter, phone: e.target.value })}
                />
              </div>
              <fieldset className="field full">
                <legend>Accepted materials</legend>
                <div className="checks">
                  {MATERIAL_OPTS.map((m) => (
                    <label key={m}>
                      <input
                        type="checkbox"
                        checked={newCenter.accepts.includes(m)}
                        onChange={() => toggleNewCenterMat(m)}
                      />{" "}
                      {m}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
            <p style={{ marginTop: "14px" }}>
              <button type="submit" className="btn sm">Add Center</button>
            </p>
          </form>
        </article>
      </section>
    </>
  );
}
