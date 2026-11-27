import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar.jsx";
import Topbar from "../components/Topbar.jsx";

export default function MainLayout() {
  return (
    <>
      <input type="checkbox" id="nav-toggle" aria-label="Toggle navigation" />
      <Sidebar />
      <div className="main">
        <Topbar />
        <main className="content"><Outlet /></main>
        <footer>© 2026 EcoTrack Municipal Waste Services · MERN stack project.</footer>
      </div>
    </>
  );
}
