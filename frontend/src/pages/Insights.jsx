import { useEffect, useState } from "react";
import api from "../api";
import { calcImpact, cap } from "../utils/impact.js";
import { SYNTHETIC_BASELINE } from "../data/mockData.js";

const WEEKDAYS = [
  { dayOfWeek: 2, label: "Mon" },
  { dayOfWeek: 3, label: "Tue" },
  { dayOfWeek: 4, label: "Wed" },
  { dayOfWeek: 5, label: "Thu" },
  { dayOfWeek: 6, label: "Fri" },
  { dayOfWeek: 7, label: "Sat" },
  { dayOfWeek: 1, label: "Sun" },
];

function mergeCounts(baseList, liveList) {
  const map = new Map();
  for (const item of baseList) map.set(item._id, (map.get(item._id) || 0) + item.count);
  for (const item of liveList) map.set(item._id, (map.get(item._id) || 0) + item.count);
  return Array.from(map.entries())
    .map(([_id, count]) => ({ _id, count }))
    .sort((a, b) => b.count - a.count);
}

export default function Insights() {
  const [stats, setStats] = useState(null);
  const [pickups, setPickups] = useState([]);
  const [useSynthetic, setUseSynthetic] = useState(true);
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
  const liveCompletionPct = activeTotal > 0 ? Math.round((completed / activeTotal) * 100) : 0;
  const simulatedRecyclingRate = useSynthetic
    ? activeTotal > 0
      ? Math.round((SYNTHETIC_BASELINE.simulatedRecyclingRate * 0.65) + (liveCompletionPct * 0.35))
      : SYNTHETIC_BASELINE.simulatedRecyclingRate
    : liveCompletionPct;

  const impact = calcImpact(pickups);

  const byMaterial = useSynthetic
    ? mergeCounts(SYNTHETIC_BASELINE.byMaterial, stats?.byMaterial || [])
    : stats?.byMaterial || [];
  const totalMatCount = byMaterial.reduce((acc, m) => acc + m.count, 0);
  const topMaterial = byMaterial[0];
  const topMatPct = topMaterial && totalMatCount > 0 ? Math.round((topMaterial.count / totalMatCount) * 100) : 0;

  const byZone = useSynthetic
    ? mergeCounts(SYNTHETIC_BASELINE.byZone, stats?.byZone || [])
    : stats?.byZone || [];
  const maxZoneCount = Math.max(1, ...byZone.map((z) => z.count));
  const topZone = byZone[0];
  const lowZone = byZone[byZone.length - 1];

  const rawWeekdays = useSynthetic
    ? mergeCounts(SYNTHETIC_BASELINE.byWeekday, stats?.byWeekday || [])
    : stats?.byWeekday || [];

  const weekdayCounts = WEEKDAYS.map((w) => {
    const match = rawWeekdays.find((d) => d._id === w.dayOfWeek);
    return { ...w, count: match ? match.count : 0 };
  });
  const maxDayCount = Math.max(1, ...weekdayCounts.map((d) => d.count));
  const peakDay = [...weekdayCounts].sort((a, b) => b.count - a.count)[0];

  // Rule-based AI Route Distribution recommendations
  const topZoneShort = topZone ? topZone._id.split("–")[0].trim() : "Zone B";
  const lowZoneShort = lowZone ? lowZone._id.split("–")[0].trim() : "Zone D";
  const topMatLabel = topMaterial ? cap(topMaterial._id) : "Plastic";
  const peakDayLabel = peakDay && peakDay.count > 0 ? peakDay.label : "Sat";

  const routeSuggestions = [
    {
      title: `Prioritize ${topZoneShort} Fleet Allocation`,
      detail: `${topZoneShort} shows peak demand (${topZone?.count || 0} requests). Assign 2 morning collection vans during 7–12 pm slots.`,
    },
    {
      title: `Scale ${peakDayLabel} Peak-Day Capacity`,
      detail: `${peakDayLabel} carries the highest weekly pickup load (${peakDay?.count || 0} requests). Pre-stage overflow dry-waste bins on Friday evening.`,
    },
    {
      title: `Consolidate ${lowZoneShort} Routes`,
      detail: `${lowZoneShort} has lighter volume (${lowZone?.count || 0} requests). Merge ${lowZoneShort} pickups into alternate-day shared loops to save ~18% fuel.`,
    },
  ];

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
      p._id, p.name, p.phone, p.address, p.zone,
      (p.materials || []).join(" | "), p.quantity || "",
      new Date(p.date).toISOString().split("T")[0], p.slot || "", p.status,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    downloadFile(csv, "ecotrack-report.csv", "text/csv;charset=utf-8;");
  }

  function exportJSON() {
    const payload = { exportedAt: new Date().toISOString(), simulatedRecyclingRate, impact, stats, routeSuggestions, pickups };
    downloadFile(JSON.stringify(payload, null, 2), "ecotrack-report.json", "application/json");
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>AI Recycling Insights</h1>
          <p>Rule-based AI analytics from synthetic volume &amp; live pickup trends for smarter route distribution.</p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className={`chip ${useSynthetic ? "on" : ""}`}
            onClick={() => setUseSynthetic((v) => !v)}
          >
            {useSynthetic ? "Synthetic + Live Data" : "Live Data Only"}
          </button>
          <button type="button" className="btn ghost sm" onClick={exportJSON}>
            Export JSON
          </button>
          <button type="button" className="btn sm" onClick={exportCSV} disabled={pickups.length === 0}>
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
          <span className="stat-icon">♻</span>
          <div>
            <small>Simulated recycling rate</small>
            <b>{simulatedRecyclingRate}%</b>
            <span className="trend">{impact.co2SavedKg} kg CO₂ saved live</span>
          </div>
        </article>
        <article className="card stat">
          <span className="stat-icon warn">📍</span>
          <div>
            <small>Highest demand area</small>
            <b style={{ fontSize: "1.25rem" }}>{topZone ? topZoneShort : "—"}</b>
            <span className="trend">{topZone ? `${topZone.count} request(s)` : "No data yet"}</span>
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
            <h2>Pickup frequency patterns</h2>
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
            <h2>Simulated recycling rate</h2>
          </div>
          <div className="donut-wrap">
            <div className="donut" style={{ "--p": String(simulatedRecyclingRate) }}>
              <span>{simulatedRecyclingRate}%</span>
            </div>
            <ul className="legend">
              <li><i style={{ background: "var(--g600)" }} />Recycled / Diverted ({simulatedRecyclingRate}%)</li>
              <li><i style={{ background: "var(--line)" }} />Landfill ({100 - simulatedRecyclingRate}%)</li>
            </ul>
          </div>
        </article>

        <article className="card">
          <div className="card-head">
            <h2>Area-wise collection demand</h2>
            {topZone && <span className="badge info">Top: {topZoneShort}</span>}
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

      <section className="card" style={{ marginBottom: "18px" }}>
        <div className="card-head">
          <h2>AI Route Distribution Recommendations</h2>
          <span className="badge">Rule-Based Optimizer</span>
        </div>
        <div className="grid g3" style={{ marginBottom: 0 }}>
          {routeSuggestions.map((rec) => (
            <div className="confirm" key={rec.title} style={{ marginBottom: 0 }}>
              <b style={{ display: "block", marginBottom: "6px" }}>{rec.title}</b>
              <p style={{ fontSize: ".88rem" }}>{rec.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card ai-box">
        <h2>Suggested sorting practices</h2>
        <p style={{ margin: "6px 0 14px" }}>
          Top material trend: {topMatLabel}. Follow these sorting practices to reduce contamination:
        </p>
        <div className="grid g3" style={{ margin: "0" }}>
          <p><b>Rinse plastics.</b> Food residue contaminates up to 14% of recyclable loads.</p>
          <p><b>Flatten cartons.</b> Saves truck bin volume during {peakDayLabel} peak pickups.</p>
          <p><b>Batch your e-waste.</b> Combine old cables and batteries in one certified pickup.</p>
        </div>
      </section>
    </>
  );
}
