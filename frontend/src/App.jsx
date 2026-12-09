import { Routes, Route } from "react-router-dom";
import { ProfileProvider } from "./profile.jsx";
import MainLayout from "./layouts/MainLayout.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Categories from "./pages/Categories.jsx";
import Booking from "./pages/Booking.jsx";
import Recycling from "./pages/Recycling.jsx";
import LiveTracking from "./pages/LiveTracking.jsx";
import Complaints from "./pages/Complaints.jsx";
import Rewards from "./pages/Rewards.jsx";
import Insights from "./pages/Insights.jsx";
import AdminOps from "./pages/AdminOps.jsx";

export default function App() {
  return (
    <ProfileProvider>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/booking" element={<Booking />} />
          <Route path="/recycling" element={<Recycling />} />
          <Route path="/tracking" element={<LiveTracking />} />
          <Route path="/complaints" element={<Complaints />} />
          <Route path="/rewards" element={<Rewards />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/admin" element={<AdminOps />} />
        </Route>
      </Routes>
    </ProfileProvider>
  );
}
