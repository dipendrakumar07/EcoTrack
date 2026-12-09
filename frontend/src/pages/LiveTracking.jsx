import { useEffect, useState } from "react";
import api from "../api";
import LiveMap from "../components/LiveMap.jsx";
import { badgeClass, cap, fmtDate } from "../utils/impact.js";
import { getNearestCenter, getPickupCoords, haversineKm, interpolatePoint } from "../utils/geo.js";

export default function LiveTracking() {
  const [pickups, setPickups] = useState([]);
  const [centers, setCenters] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [progress, setProgress] = useState(0.35);
  const [liveSim, setLiveSim] = useState(true);
  const [statusFilter, setStatusFilter] = useState("Active");
  const [error, setError] = useState("");

  async function loadAll() {
    try {
      const [pRes, cRes] = await Promise.all([api.get("/pickups"), api.get("/centers")]);
      setPickups(pRes.data);
      setCenters(cRes.data);
      setSelectedId((prev) =>
        prev && pRes.data.some((p) => p._id === prev)
          ? prev
          : pRes.data.find((p) => p.status === "On the way")?._id || pRes.data[0]?._id || null
      );
    } catch (err) {
      setError(err.response?.data?.error || "Could not load fleet tracking data.");
    }
  }

  useEffect(() => {
    loadAll();
    const poll = setInterval(loadAll, 15000);
    return () => clearInterval(poll);
  }, []);

  useEffect(() => {
    if (!liveSim) return;
    const timer = setInterval(() => {
      setProgress((p) => (p >= 0.94 ? 0.12 : Number((p + 0.04).toFixed(2))));
    }, 1500);
    return () => clearInterval(timer);
  }, [liveSim]);

  const filteredPickups = pickups.filter((p) => {
    if (statusFilter === "Active") return p.status === "Pending" || p.status === "On the way";
    if (statusFilter === "All") return true;
    return p.status === statusFilter;
  });

  const selected = pickups.find((p) => p._id === selectedId) || filteredPickups[0] || pickups[0];
  let liveMetrics = null;
  if (selected) {
    const pCoords = getPickupCoords(selected);
    const { center, distanceKm } = getNearestCenter(selected, centers);
    const cCoords = [center.lat, center.lng];
    const truckCoords =
      selected.status === "On the way"
        ? interpolatePoint(cCoords, pCoords, progress)
        : selected.status === "Completed"
        ? pCoords
        : cCoords;
    const remKm = haversineKm(truckCoords, pCoords);
    const etaMin = selected.status === "Completed" ? 0 : Math.max(2, Math.round((remKm / 26) * 60));
    liveMetrics = { center, totalKm: distanceKm, remKm, etaMin, pCoords, truckCoords };
  }

  const onRouteCount = pickups.filter((p) => p.status === "On the way").length;
  const pendingCount = pickups.filter((p) => p.status === "Pending").length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Live GPS Fleet &amp; Route Map</h1>
          <p>Real-time OpenStreetMap tracking of active pickup requests, collector trucks, and hubs.</p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className={`btn sm ${liveSim ? "" : "ghost"}`}
            onClick={() => setLiveSim((v) => !v)}
          >
            {liveSim ? "Live GPS Sim: ON" : "Live GPS Sim: PAUSED"}
          </button>
          <button type="button" className="btn ghost sm" onClick={loadAll}>
            Refresh Feed
          </button>
        </div>
      </div>

      {error && <p className="tip bad">{error}</p>}

      <section className="grid g4">
        <article className="card stat"><span className="stat-icon info">🚚</span><div><small>Trucks En Route</small><b>{onRouteCount}</b><span className="trend">Live GPS active</span></div></article>
        <article className="card stat"><span className="stat-icon warn">📍</span><div><small>Pending Pickups</small><b>{pendingCount}</b><span className="trend">Awaiting dispatch</span></div></article>
        <article className="card stat"><span className="stat-icon">♻</span><div><small>Active Recycling Hubs</small><b>{centers.length}</b><span className="trend">Mapped across Mumbai</span></div></article>
        <article className="card stat"><span className="stat-icon">⏱</span><div><small>Selected ETA</small><b>{liveMetrics ? (liveMetrics.etaMin === 0 ? "Arrived" : `${liveMetrics.etaMin} min`) : "—"}</b><span className="trend">{liveMetrics ? `${liveMetrics.remKm} km remaining` : "Select a pickup"}</span></div></article>
      </section>

      <section className="grid g21">
        <article className="card">
          <div className="card-head">
            <h2>Interactive Municipal Map</h2>
            <small className="muted">🏠 Pickup · 🚚 Collector · ♻ Hub</small>
          </div>
          <LiveMap
            mode="fleet"
            height={440}
            pickup={selected}
            pickups={filteredPickups}
            centers={centers}
            progress={progress}
            onSelectPickup={setSelectedId}
          />
        </article>

        <article className="card">
          <div className="card-head">
            <h2>Live Route Telemetry</h2>
            {selected && <span className={"badge " + badgeClass(selected.status)}>{selected.status}</span>}
          </div>

          {selected && liveMetrics ? (
            <>
              <div className="confirm">
                <b>#{selected._id.slice(-6).toUpperCase()} · {selected.name}</b>
                <br />
                {(selected.materials || []).map(cap).join(", ")} · {fmtDate(selected.date)}
                <br />
                {selected.address}, {selected.zone}
                <br />
                <small className="muted">
                  Nearest Hub: {liveMetrics.center.name} ({liveMetrics.totalKm} km route)
                </small>
              </div>

              <div className="telemetry-grid">
                <div className="tele-box">
                  <small className="muted">Remaining Distance</small>
                  <b>{liveMetrics.remKm} km</b>
                </div>
                <div className="tele-box">
                  <small className="muted">Estimated ETA</small>
                  <b>{liveMetrics.etaMin === 0 ? "Completed" : `${liveMetrics.etaMin} mins`}</b>
                </div>
                <div className="tele-box">
                  <small className="muted">Vehicle / Crew</small>
                  <b>{selected.collectorName || "Unassigned"}</b>
                </div>
                <div className="tele-box">
                  <small className="muted">Pickup GPS</small>
                  <b>{liveMetrics.pCoords[0].toFixed(3)}, {liveMetrics.pCoords[1].toFixed(3)}</b>
                </div>
              </div>

              <h3 style={{ margin: "14px 0 8px" }}>Timestamped Activity Log</h3>
              <ul className="list">
                {(selected.timeline && selected.timeline.length > 0
                  ? selected.timeline
                  : [{ status: selected.status, note: "Request logged", at: selected.createdAt }]
                ).map((ev, idx) => (
                  <li key={idx}>
                    <span className="dot" />
                    <div>
                      <b>{ev.status}</b> — {ev.note}
                      <small>{new Date(ev.at).toLocaleString("en-IN")}</small>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="muted">No pickups available to track yet.</p>
          )}
        </article>
      </section>

      <section className="card">
        <div className="card-head" style={{ flexWrap: "wrap", gap: "10px" }}>
          <h2>Fleet Queue ({filteredPickups.length})</h2>
          <div className="chips">
            {["Active", "Pending", "On the way", "Completed", "All"].map((st) => (
              <button
                key={st}
                type="button"
                className={`chip ${statusFilter === st ? "on" : ""}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Resident</th>
                <th>Zone</th>
                <th>Materials</th>
                <th>Collector / Vehicle</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredPickups.length === 0 ? (
                <tr><td colSpan="6">No pickups in "{statusFilter}".</td></tr>
              ) : (
                filteredPickups.map((p) => (
                  <tr
                    key={p._id}
                    className={selected?._id === p._id ? "row-selected" : ""}
                    style={{ cursor: "pointer" }}
                    onClick={() => setSelectedId(p._id)}
                  >
                    <td>#{p._id.slice(-6).toUpperCase()}</td>
                    <td>{p.name}</td>
                    <td>{p.zone}</td>
                    <td>{(p.materials || []).map(cap).join(", ")}</td>
                    <td>{p.collectorName ? `${p.collectorName} (${p.vehicleNo || "Van"})` : "Awaiting assignment"}</td>
                    <td><span className={"badge " + badgeClass(p.status)}>{p.status}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
