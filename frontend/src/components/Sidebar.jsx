import { useEffect, useState } from "react";
import { NavLink, Link } from "react-router-dom";
import axios from "axios";

const icons = {
  d: <path d="M3 12 12 3l9 9M5 10v10h14V10" />,
  c: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  b: <><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M8 2v4M16 2v4M3 10h18" /></>,
  r: <path d="M21 12a9 9 0 1 1-3-6.7M21 4v5h-5" />,
  i: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
};
const links = [
  ["/", "Dashboard", "d"],
  ["/categories", "Categories & Services", "c"],
  ["/booking", "Pickup Booking", "b"],
  ["/recycling", "Recycling & Operations", "r"],
  ["/insights", "AI Insights", "i"],
];
export const Icon = ({ name }) => (
  <svg className="i" viewBox="0 0 24 24" aria-hidden="true">{icons[name]}</svg>
);

const ROOT_API = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");

export default function Sidebar() {
  const [status, setStatus] = useState({ mode: "checking", pendingSync: 0 });

  useEffect(() => {
    let active = true;
    const check = () => {
      axios
        .get(`${ROOT_API}/`, { timeout: 3500 })
        .then((res) => {
          if (!active) return;
          setStatus({
            mode: res.data?.storageMode === "mongodb" ? "mongodb" : "local",
            pendingSync: res.data?.pendingSync || 0,
          });
        })
        .catch(() => {
          if (!active) return;
          setStatus({ mode: "offline", pendingSync: 0 });
        });
    };
    check();
    const id = setInterval(check, 20000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const dotClass =
    status.mode === "mongodb" ? "ok" : status.mode === "local" ? "local" : "off";
  const label =
    status.mode === "mongodb"
      ? "Cloud Synced (MongoDB)"
      : status.mode === "local"
      ? `Local Saved${status.pendingSync ? ` (${status.pendingSync} queued)` : ""}`
      : status.mode === "checking"
      ? "Checking sync…"
      : "Backend offline";

  return (
    <aside className="sidebar">
      <Link className="brand" to="/"><span><Icon name="r" /></span> EcoTrack</Link>
      <nav aria-label="Main navigation">
        {links.map(([to, linkLabel, icon]) => (
          <NavLink key={to} to={to} end={to === "/"} className="nav-link">
            <Icon name={icon} /> {linkLabel}
          </NavLink>
        ))}
      </nav>
      <div className="side-bottom">
        <div className="sync-pill" title="Permanent storage & sync status">
          <span className={`sync-dot ${dotClass}`} />
          <span>{label}</span>
        </div>
        <div className="side-note"><strong>Need help?</strong>Helpline 1800-000-123<br />Mon–Sat, 8am–8pm</div>
      </div>
    </aside>
  );
}
