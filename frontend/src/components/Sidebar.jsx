import { useEffect, useState } from "react";
import { NavLink, Link } from "react-router-dom";
import axios from "axios";

const icons = {
  d: <path d="M3 12 12 3l9 9M5 10v10h14V10" />,
  c: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  b: <><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M8 2v4M16 2v4M3 10h18" /></>,
  r: <path d="M21 12a9 9 0 1 1-3-6.7M21 4v5h-5" />,
  m: <><path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" /><circle cx="12" cy="11" r="2.2" /></>,
  f: <><path d="M12 9v4M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></>,
  g: <><path d="M20 12v10H4V12" /><path d="M2 7h20v5H2z" /><path d="M12 22V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7Zm0 0h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7Z" /></>,
  i: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  a: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" /></>,
};
const links = [
  ["/", "Waste Dashboard", "d"],
  ["/categories", "Waste Categories & Services", "c"],
  ["/booking", "Pickup Booking & Tracking", "b"],
  ["/recycling", "Recycling & Operations", "r"],
  ["/insights", "AI Recycling Insights", "i"],
  ["/tracking", "Live Fleet Map", "m"],
  ["/complaints", "Report Issue", "f"],
  ["/rewards", "EcoRewards", "g"],
  ["/admin", "Collector & Admin", "a"],
];
export const Icon = ({ name }) => (
  <svg className="i" viewBox="0 0 24 24" aria-hidden="true">{icons[name]}</svg>
);

const ROOT_API = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");
const IS_LOCAL_API = ROOT_API.includes("localhost") || ROOT_API.includes("127.0.0.1");

export default function Sidebar() {
  const [status, setStatus] = useState({ mode: "checking", pendingSync: 0 });

  useEffect(() => {
    let active = true;
    const check = () => {
      axios
        .get(`${ROOT_API}/`, { timeout: IS_LOCAL_API ? 3000 : 45000 })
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
      : "Standalone Demo (localStorage)";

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
