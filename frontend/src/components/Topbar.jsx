export default function Topbar() {
  return (
    <header className="topbar">
      <label className="menu-btn" htmlFor="nav-toggle" aria-label="Open menu">
        <svg className="i" viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18" /></svg>
      </label>
      <form className="search" role="search" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="gs" hidden>Search</label>
        <input id="gs" type="search" name="q" placeholder="Search requests, centers, areas…" />
      </form>
      <div className="topbar-right">
        <span className="badge info">Zone B</span>
        <div className="user"><span className="avatar">AM</span><div>Anita Mehta<small>Resident</small></div></div>
      </div>
    </header>
  );
}
