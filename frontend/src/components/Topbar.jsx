import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import { getInitials, shortZone, useProfile } from "../profile.jsx";

const ZONES = [
  "Zone A – Andheri",
  "Zone B – Bandra",
  "Zone C – Borivali",
  "Zone D – Dadar",
];

function getInitialTheme() {
  try {
    return localStorage.getItem("ecotrack_theme") || "light";
  } catch {
    return "light";
  }
}

export default function Topbar() {
  const { profile, updateProfile } = useProfile();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile);
  const [theme, setTheme] = useState(getInitialTheme);
  const [notifOpen, setNotifOpen] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("ecotrack_theme", theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  useEffect(() => {
    let active = true;
    const loadAlerts = () => {
      Promise.all([api.get("/pickups"), api.get("/complaints"), api.get("/centers")])
        .then(([pRes, cRes, cenRes]) => {
          if (!active) return;
          const next = [];
          for (const p of pRes.data) {
            if (p.status === "On the way") {
              next.push({
                id: `p_${p._id}`,
                text: `Collector ${p.collectorName || "assigned"} is on the way (#${p._id.slice(-6).toUpperCase()})`,
                to: "/tracking",
                kind: "info",
              });
            }
          }
          for (const c of cRes.data) {
            if (c.status !== "Resolved" && (c.severity === "High" || c.severity === "Critical")) {
              next.push({
                id: `c_${c._id}`,
                text: `${c.severity} Issue: ${c.issueType} in ${shortZone(c.zone)}`,
                to: "/complaints",
                kind: "bad",
              });
            }
          }
          for (const cen of cenRes.data) {
            if (cen.capacityUsed >= 85) {
              next.push({
                id: `cen_${cen._id}`,
                text: `${cen.name} is at ${cen.capacityUsed}% capacity`,
                to: "/recycling",
                kind: "warn",
              });
            }
          }
          setAlerts(next);
        })
        .catch(() => {});
    };
    loadAlerts();
    const timer = setInterval(loadAlerts, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const lower = q.toLowerCase();
    if (["organic", "plastic", "paper", "glass", "electronic", "e-waste", "hazardous", "compostable", "quiz"].some((k) => lower.includes(k))) {
      navigate(`/categories?q=${encodeURIComponent(q)}`);
    } else if (["center", "hub", "andheri", "bandra", "borivali"].some((k) => lower.includes(k))) {
      navigate(`/recycling?q=${encodeURIComponent(q)}`);
    } else if (["map", "fleet", "gps", "track", "eta"].some((k) => lower.includes(k))) {
      navigate("/tracking");
    } else if (["bin", "issue", "complaint", "dumping", "overflow"].some((k) => lower.includes(k))) {
      navigate("/complaints");
    } else if (["reward", "voucher", "point", "certificate"].some((k) => lower.includes(k))) {
      navigate("/rewards");
    } else if (["admin", "dispatch", "collector", "truck"].some((k) => lower.includes(k))) {
      navigate("/admin");
    } else {
      navigate(`/booking?q=${encodeURIComponent(q)}`);
    }
  }

  function openEditor() {
    setDraft(profile);
    setEditing(true);
  }

  function saveProfile(e) {
    e.preventDefault();
    updateProfile(draft);
    setEditing(false);
  }

  const displayName = profile.name?.trim() || "Set Profile";

  return (
    <>
      <header className="topbar">
        <label className="menu-btn" htmlFor="nav-toggle" aria-label="Open menu">
          <svg className="i" viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18" /></svg>
        </label>
        <form className="search" role="search" onSubmit={handleSearch}>
          <label htmlFor="gs" hidden>Search</label>
          <input
            id="gs"
            type="search"
            name="q"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bookings, map, waste types, centers…"
          />
        </form>
        <div className="topbar-right">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
            title="Toggle Dark / Light Mode"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>

          <div className="notif-wrap">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setNotifOpen((v) => !v)}
              title="Live Notifications"
              aria-label="Notifications"
            >
              🔔
              {alerts.length > 0 && <span className="notif-count">{alerts.length}</span>}
            </button>
            {notifOpen && (
              <div className="card notif-pop">
                <div className="card-head" style={{ marginBottom: "8px" }}>
                  <h3>Live Alerts ({alerts.length})</h3>
                  <button type="button" className="btn ghost sm" onClick={() => setNotifOpen(false)}>Close</button>
                </div>
                {alerts.length === 0 ? (
                  <p className="muted" style={{ fontSize: ".86rem" }}>All clear! No urgent alerts.</p>
                ) : (
                  <ul className="list">
                    {alerts.map((a) => (
                      <li key={a.id}>
                        <span className="dot" />
                        <Link to={a.to} onClick={() => setNotifOpen(false)} style={{ fontSize: ".86rem" }}>
                          {a.text}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <span className="badge info">{shortZone(profile.zone)}</span>
          <button type="button" className="user user-btn" onClick={openEditor} title="Edit resident profile">
            <span className="avatar">{getInitials(profile.name)}</span>
            <div>
              {displayName}
              <small>{profile.name?.trim() ? "Resident · Edit" : "Click to set name"}</small>
            </div>
          </button>
        </div>
      </header>

      {editing && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Resident profile">
          <form className="card modal-card" onSubmit={saveProfile}>
            <div className="card-head">
              <h2>Resident Profile</h2>
              <button type="button" className="btn ghost sm" onClick={() => setEditing(false)}>Close</button>
            </div>
            <p style={{ marginBottom: "14px", fontSize: ".9rem" }}>
              Save your details once so you can quick-fill booking forms with one click.
            </p>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="prof-name">Your Name</label>
                <input
                  id="prof-name"
                  type="text"
                  placeholder="Enter your full name"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="prof-phone">Phone Number</label>
                <input
                  id="prof-phone"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                />
              </div>
              <div className="field full">
                <label htmlFor="prof-address">Default Address</label>
                <input
                  id="prof-address"
                  type="text"
                  placeholder="Flat, building, street"
                  value={draft.address}
                  onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                />
              </div>
              <div className="field full">
                <label htmlFor="prof-zone">Zone</label>
                <select
                  id="prof-zone"
                  value={draft.zone}
                  onChange={(e) => setDraft({ ...draft, zone: e.target.value })}
                >
                  {ZONES.map((z) => (
                    <option key={z} value={z}>{z}</option>
                  ))}
                </select>
              </div>
            </div>
            <div style={{ display: "flex", gap: "10px", marginTop: "18px", justifyContent: "flex-end" }}>
              <button type="button" className="btn ghost" onClick={() => setEditing(false)}>Cancel</button>
              <button type="submit" className="btn">Save Profile</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
