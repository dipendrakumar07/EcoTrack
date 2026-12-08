import { useEffect, useState } from "react";
import api from "../api";
import { calcImpact, cap } from "../utils/impact.js";

const WEEKDAYS = [
  { dayOfWeek: 2, label: "Mon" },
  { dayOfWeek: 3, label: "Tue" },
  { dayOfWeek: 4, label: "Wed" },
  { dayOfWeek: 5, label: "Thu" },
  { dayOfWeek: 6, label: "Fri" },
  { dayOfWeek: 7, label: "Sat" },
  { dayOfWeek: 1, label: "Sun" },
];

export default function Insights() {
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
        setError(err.response?.data?.error || "Could not load analytics from backend.");
      });
    return () => {
      active = false;
    };
  }, []);

  const total = stats?.total ?? 0;
  const completed = stats?.completed ?? 0;
  const activeTotal = total - (stats?.cancelled ?? 0);
  const completionPct = activeTotal > 0 ? Math.round((completed / activeTotal) * 100) : 0;
  const impact = calcImpact(pickups);

  const byMaterial = stats?.byMaterial || [];
  const totalMatCount = byMaterial.reduce((acc, m) => acc + m.count, 0);
  const topMaterial = byMaterial[0];
  const topMatPct = topMaterial && totalMatCount > 0 ? Math.round((topMaterial.count / totalMatCount) * 100) : 0;

  const byZone = stats?.byZone || [];
  const maxZoneCount = Math.max(1, ...byZone.map((z) => z.count));
  const topZone = byZone[0];

  const weekdayCounts = WEEKDAYS.map((w) => {
    const match = (stats?.byWeekday || []).find((d) => d._id === w.dayOfWeek);
    return { ...w, count: match ? match.count : 0 };
  });
  const maxDayCount = Math.max(1, ...weekdayCounts.map((d) => d.count));
  const peakDay = [...weekdayCounts].sort((a, b) => b.count - a.count)[0];

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportCSV() {
    const header = ["ID", "Name", "Phone", "Address", "Zone", "Materials", "Quantity", "Date", "Slot", "Status"];
    const rows = pickups.map((p) => [
      p._id,
      p.name,
      p.phone,
      p.address,
      p.zone,
      (p.materials || []).join(" | "),
      p.quantity || "",
      new Date(p.date).toISOString().split("T")[0],
      p.slot || "",
      p.status,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    downloadFile(csv, "ecotrack-report.csv", "text/csv;charset=utf-8;");
  }

  function exportJSON() {
    const payload = { exportedAt: new Date().toISOString(), impact, stats, pickups };
    downloadFile(JSON.stringify(payload, null, 2), "ecotrack-report.json", "application/json");
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Waste &amp; Recycling Insights</h1>
          <p>Live environmental impact and analytics computed from your permanent pickup records.</p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button type="button" className="btn ghost" onClick={exportJSON} disabled={pickups.length === 0}>
            Export JSON
          </button>
          <button type="button" className="btn" onClick={exportCSV} disabled={pickups.length === 0}>
            Export CSV report
          </button>
        </div>
      </div>

      {error && <p className="tip bad">{error}</p>}

      <section className="grid g4">
        <article className="card stat">
          <span className="stat-icon">🧴</span>
          <div>
            <small>Top category</small>
            <b>{topMaterial ? cap(topMaterial._id) : "—"}</b>
            <span className="trend">{topMaterial ? `${topMatPct}% of materials` : "No data yet"}</span>
          </div>
        </article>
        <article className="card stat">
          <span className="stat-icon info">📅</span>
          <div>
            <small>Peak pickup day</small>
            <b>{peakDay && peakDay.count > 0 ? peakDay.label : "—"}</b>
            <span className="trend">{peakDay && peakDay.count > 0 ? `${peakDay.count} request(s)` : "No data yet"}</span>
          </div>
        </article>
        <article className="card stat">
          <span className="stat-icon">🌱</span>
          <div>
            <small>Est. CO₂ avoided</small>
            <b>{impact.co2SavedKg} kg</b>
            <span className="trend">{impact.kgDiverted} kg diverted</span>
          </div>
        </article>
        <article className="card stat">
          <span className="stat-icon warn">🏆</span>
          <div>
            <small>EcoPoints earned</small>
            <b>{impact.ecoPoints}</b>
            <span className="trend">{impact.rank}</span>
          </div>
        </article>
      </section>

      <section className="grid g2">
        <article className="card">
          <div className="card-head">
            <h2>Most requested waste categories</h2>
          </div>
          {byMaterial.length === 0 ? (
            <p className="muted">Book pickups to see material distribution.</p>
          ) : (
            byMaterial.map((m) => {
              const pct = totalMatCount > 0 ? Math.round((m.count / totalMatCount) * 100) : 0;
              return (
                <div className="bar-row" key={m._id}>
                  <span>{cap(m._id)}</span>
                  <div className="progress"><i style={{ width: `${pct}%` }} /></div>
                  <b>{pct}%</b>
                </div>
              );
            })
          )}
        </article>

        <article className="card">
          <div className="card-head">
            <h2>Pickup frequency by weekday</h2>
          </div>
          <div className="bars" role="img" aria-label="Pickups by weekday">
            {weekdayCounts.map((d) => {
              const h = d.count === 0 ? 6 : Math.round((d.count / maxDayCount) * 100);
              return (
                <div
                  key={d.label}
                  style={{ height: `${h}%` }}
                  className={d.count === maxDayCount && d.count > 0 ? "alt" : ""}
                  title={`${d.label}: ${d.count}`}
                />
              );
            })}
          </div>
          <div className="bar-labels">
            {weekdayCounts.map((d) => (
              <span key={d.label}>{d.label} ({d.count})</span>
            ))}
          </div>
        </article>
      </section>

      <section className="grid g2">
        <article className="card">
          <div className="card-head">
            <h2>Request completion ratio</h2>
          </div>
          <div className="donut-wrap">
            <div className="donut" style={{ "--p": String(completionPct) }}>
              <span>{completionPct}%</span>
            </div>
            <ul className="legend">
              <li><i style={{ background: "var(--g600)" }} />Completed ({completed})</li>
              <li><i style={{ background: "var(--line)" }} />Pending / Active ({activeTotal - completed})</li>
            </ul>
          </div>
        </article>

        <article className="card">
          <div className="card-head">
            <h2>Area-wise demand</h2>
            {topZone && <span className="badge info">Top: {topZone._id.split("–")[0].trim()}</span>}
          </div>
          {byZone.length === 0 ? (
            <p className="muted">No zone demand data yet.</p>
          ) : (
            byZone.map((z) => {
              const pct = Math.round((z.count / maxZoneCount) * 100);
              return (
                <div className="bar-row" key={z._id}>
                  <span>{z._id.split("–")[0].trim()}</span>
                  <div className="progress"><i style={{ width: `${pct}%` }} /></div>
                  <b>{z.count}</b>
                </div>
              );
            })
          )}
        </article>
      </section>

      <section className="card ai-box">
        <h2>Smart sorting practices</h2>
        <p style={{ margin: "6px 0 14px" }}>
          {topMaterial
            ? `Your most booked category is ${cap(topMaterial._id)}. Follow these tips to maximize recyclability:`
            : "Follow these practices to keep your waste batches clean and recyclable:"}
        </p>
        <div className="grid g3" style={{ margin: "0" }}>
          <p><b>Rinse plastics.</b> Food residue contaminates recyclable plastic loads.</p>
          <p><b>Flatten cartons.</b> Saves bin space and speeds up doorstep pickup.</p>
          <p><b>Batch your e-waste.</b> Combine old cables and batteries in one pickup.</p>
        </div>
      </section>
    </>
  );
}
