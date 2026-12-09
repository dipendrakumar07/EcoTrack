import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { shortZone, useProfile } from "../profile.jsx";
import { badgeClass, calcImpact, cap, fmtDate } from "../utils/impact.js";
import { RECYCLING_HIGHLIGHTS, WEEKLY_SCHEDULE } from "../data/mockData.js";

export default function Dashboard() {
  const { profile } = useProfile();
  const [stats, setStats] = useState(null);
  const [pickups, setPickups] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([api.get("/stats"), api.get("/pickups")])
      .then(([sRes, pRes]) => {
        if (!active) return;
        setStats(sRes.data);
        setPickups(pRes.data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.error || "Backend not reachable. Start backend server on port 5000.");
      });
    return () => {
      active = false;
    };
  }, []);

  const total = stats?.total ?? 0;
  const pending = (stats?.pending ?? 0) + (stats?.onTheWay ?? 0);
  const completed = stats?.completed ?? 0;
  const activeTotal = total - (stats?.cancelled ?? 0);
  const completionPct = activeTotal > 0 ? Math.round((completed / activeTotal) * 100) : 0;

  const impact = calcImpact(pickups);
  const upcoming = pickups
    .filter((p) => p.status === "Pending" || p.status === "On the way")
    .sort((a, b) => new Date(a.date) - new Date(b.date))[0];

  const greetingName = profile.name?.trim() || pickups[0]?.name || "Resident";

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Waste Dashboard</h1>
          <p>Live overview of collection requests, EcoPoints, and environmental impact.</p>
        </div>
        <Link className="btn" to="/booking">Book a pickup</Link>
      </div>

      {error && <p className="tip bad">{error}</p>}

      <section className="hero">
        <div>
          <span className="rank-pill">🌿 {impact.rank} · {impact.ecoPoints} EcoPoints</span>
          <h2>Namaste, {greetingName}!</h2>
          <p>
            {total === 0
              ? "No pickups booked yet. Schedule your first doorstep waste pickup in under a minute."
              : `${pending} active pickup(s) in queue, ${completed} completed, and ~${impact.co2SavedKg} kg CO₂ saved in ${shortZone(profile.zone)}.`}
          </p>
          <div className="hero-actions">
            <Link className="btn" to="/booking">Book a pickup</Link>
            <Link className="btn ghost" to="/tracking">Live Fleet Map</Link>
            <Link className="btn ghost" to="/rewards">EcoRewards</Link>
            <Link className="btn ghost" to="/complaints">Report Issue ({stats?.openComplaints ?? 0})</Link>
          </div>
        </div>
        <div className="hero-badge">
          <b>{impact.ecoPoints}</b>EcoPoints
        </div>
      </section>

      <section className="grid g4" aria-label="Key statistics">
        <article className="card stat">
          <span className="stat-icon">♻</span>
          <div>
            <small>Total pickup requests</small>
            <b>{total}</b>
            <span className="trend">{completed} completed</span>
          </div>
        </article>
        <article className="card stat">
          <span className="stat-icon warn">⏳</span>
          <div>
            <small>Active / pending requests</small>
            <b>{pending}</b>
            <span className="trend">{stats?.onTheWay ?? 0} on the way</span>
          </div>
        </article>
        <article className="card stat">
          <span className="stat-icon">🌱</span>
          <div>
            <small>Est. CO₂ saved</small>
            <b>{impact.co2SavedKg} kg</b>
            <span className="trend">{impact.kgDiverted} kg diverted</span>
          </div>
        </article>
        <article className="card stat">
          <span className="stat-icon info">🚚</span>
          <div>
            <small>Next pickup</small>
            <b style={{ fontSize: upcoming ? "1.15rem" : "1.4rem" }}>
              {upcoming ? fmtDate(upcoming.date) : "None"}
            </b>
            <span className="trend">
              {upcoming ? `${upcoming.slot}, ${shortZone(upcoming.zone)}` : "Schedule one now"}
            </span>
          </div>
        </article>
      </section>

      <section className="grid g21">
        <article className="card">
          <div className="card-head">
            <h2>Recent &amp; upcoming pickups</h2>
            <Link to="/booking">Manage</Link>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Waste type</th>
                  <th>Slot</th>
                  <th>Zone</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {pickups.length === 0 ? (
                  <tr>
                    <td colSpan="5">
                      No pickups yet. <Link to="/booking" style={{ color: "var(--g700)", fontWeight: 600 }}>Book your first pickup</Link>
                    </td>
                  </tr>
                ) : (
                  pickups.slice(0, 5).map((p) => (
                    <tr key={p._id}>
                      <td>{fmtDate(p.date)}</td>
                      <td>{p.materials.map(cap).join(", ") || "Mixed"}</td>
                      <td>{p.slot || "—"}</td>
                      <td>{shortZone(p.zone)}</td>
                      <td>
                        <span className={"badge " + badgeClass(p.status)}>{p.status}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className="card">
          <div className="card-head">
            <h2>Completion goal</h2>
          </div>
          <div
            className="donut"
            style={{ "--p": String(completionPct) }}
            role="img"
            aria-label={`${completionPct} percent completed`}
          >
            <span>{completionPct}%</span>
          </div>
          <p style={{ textAlign: "center", marginTop: "12px" }}>
            {completed} of {activeTotal} active requests picked up
          </p>
        </article>
      </section>

      <section className="grid g3" aria-label="Recycling highlights">
        {RECYCLING_HIGHLIGHTS.map((h) => (
          <article className="card" key={h.title}>
            <small className="muted">{h.title}</small>
            <h2 style={{ margin: "4px 0", color: "var(--g700)" }}>{h.value}</h2>
            <p style={{ fontSize: ".88rem" }}>{h.detail}</p>
          </article>
        ))}
      </section>

      <section className="grid g2">
        <article className="card">
          <div className="card-head">
            <h2>Weekly zone collection schedule</h2>
            <Link to="/categories">Zone directory</Link>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Waste type</th>
                  <th>Time</th>
                  <th>Zone</th>
                </tr>
              </thead>
              <tbody>
                {WEEKLY_SCHEDULE.map((row) => (
                  <tr key={row.day}>
                    <td><b>{row.day}</b></td>
                    <td>{row.waste}</td>
                    <td>{row.time}</td>
                    <td>{shortZone(row.zone)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="card">
          <div className="card-head">
            <h2>Segregation tips</h2>
            <Link to="/categories">All categories</Link>
          </div>
          <p className="tip"><b>Rinse containers.</b> Food residue can spoil a whole batch of recyclables.</p>
          <p className="tip"><b>Keep wet and dry apart.</b> Wet paper cannot be recycled.</p>
          <p className="tip"><b>Never bin batteries.</b> Hand e-waste to a collection point.</p>
        </article>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Recent activities</h2>
          <Link to="/recycling">View history</Link>
        </div>
        {pickups.length === 0 ? (
          <p className="muted">Activity feed will appear once you create pickup requests.</p>
        ) : (
          <ul className="list">
            {pickups.slice(0, 4).map((p) => (
              <li key={p._id}>
                <span className="dot" />
                <div>
                  {p.materials.map(cap).join(", ") || "Waste"} pickup — <b>{p.status}</b>
                  <small>
                    Request #{p._id.slice(-6).toUpperCase()} · {shortZone(p.zone)} · {fmtDate(p.date)}
                  </small>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
