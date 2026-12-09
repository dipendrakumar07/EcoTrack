import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getInitials, shortZone, useProfile } from "../profile.jsx";

const ZONES = [
  "Zone A – Andheri",
  "Zone B – Bandra",
  "Zone C – Borivali",
  "Zone D – Dadar",
];

export default function Topbar() {
  const { profile, updateProfile } = useProfile();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile);
  const navigate = useNavigate();

  function handleSearch(e) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const lower = q.toLowerCase();
    if (["organic", "plastic", "paper", "glass", "electronic", "e-waste", "hazardous", "compostable", "quiz"].some((k) => lower.includes(k))) {
      navigate(`/categories?q=${encodeURIComponent(q)}`);
    } else if (["center", "hub", "andheri", "bandra", "borivali"].some((k) => lower.includes(k))) {
      navigate(`/recycling?q=${encodeURIComponent(q)}`);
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
            placeholder="Search bookings, waste types, centers…"
          />
        </form>
        <div className="topbar-right">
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
              Save your details once so pickup forms and dashboard auto-fill for you.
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
