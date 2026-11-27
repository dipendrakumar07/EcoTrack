import { NavLink, Link } from "react-router-dom";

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

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <Link className="brand" to="/"><span><Icon name="r" /></span> EcoTrack</Link>
      <nav aria-label="Main navigation">
        {links.map(([to, label, icon]) => (
          <NavLink key={to} to={to} end={to === "/"} className="nav-link">
            <Icon name={icon} /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="side-note"><strong>Need help?</strong>Helpline 1800-000-123<br />Mon–Sat, 8am–8pm</div>
    </aside>
  );
}
