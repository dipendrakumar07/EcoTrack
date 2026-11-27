import { Link } from "react-router-dom";

export default function Dashboard() {
  return (
    <>
<div className="page-head"><div><h1>Waste Dashboard</h1><p>Overview of collection, requests and recycling for your area.</p></div><Link className="btn" to="/booking">Book a pickup</Link></div>
<section className="hero">
 <div><h2>Namaste, Anita! Your area is 68% recycled.</h2><p>18 pickups are pending and 5 are due today. Book a pickup or check the schedule.</p>
 <div className="hero-actions"><Link className="btn" to="/booking">Book a pickup</Link><Link className="btn ghost" to="/insights">View insights</Link></div></div>
 <div className="hero-badge"><b>12.4 t</b>collected this month</div>
</section>
<section className="grid g4" aria-label="Key statistics">
 <article className="card stat"><span className="stat-icon">♻</span><div><small>Total waste collected</small><b>12.4 t</b><span className="trend">▲ 8% this month</span></div></article>
 <article className="card stat"><span className="stat-icon warn">⏳</span><div><small>Pending pickup requests</small><b>18</b><span className="trend">5 due today</span></div></article>
 <article className="card stat"><span className="stat-icon">%</span><div><small>Recycling percentage</small><b>68%</b><span className="trend">▲ 4 pts</span></div></article>
 <article className="card stat"><span className="stat-icon info">🚚</span><div><small>Next collection</small><b>Thu</b><span className="trend">7:30 am, Zone B</span></div></article>
</section>
<section className="grid g21">
 <article className="card">
  <div className="card-head"><h2>Collection schedule</h2><Link to="/booking">Manage</Link></div>
  <div className="table-wrap"><table>
   <thead><tr><th>Day</th><th>Waste type</th><th>Time</th><th>Zone</th><th>Status</th></tr></thead>
   <tbody>
    <tr><td>Mon</td><td>Organic</td><td>7:00 am</td><td>Zone A</td><td><span className="badge">Completed</span></td></tr>
    <tr><td>Wed</td><td>Plastic &amp; Paper</td><td>8:00 am</td><td>Zone B</td><td><span className="badge warn">Today</span></td></tr>
    <tr><td>Thu</td><td>Glass</td><td>7:30 am</td><td>Zone B</td><td><span className="badge info">Scheduled</span></td></tr>
    <tr><td>Sat</td><td>Electronic</td><td>10:00 am</td><td>Zone C</td><td><span className="badge info">Scheduled</span></td></tr>
   </tbody></table></div>
 </article>
 <article className="card">
  <div className="card-head"><h2>Recycling goal</h2></div>
  <div className="donut" style={{"--p":"68"}} role="img" aria-label="68 percent recycled"><span>68%</span></div>
  <p style={{"textAlign":"center","marginTop":"12px"}}>Target: 75% by December</p>
 </article>
</section>
<section className="grid g2">
 <article className="card">
  <div className="card-head"><h2>Segregation tips</h2><Link to="/categories">All categories</Link></div>
  <p className="tip"><b>Rinse containers.</b> Food residue can spoil a whole batch of recyclables.</p>
  <p className="tip"><b>Keep wet and dry apart.</b> Wet paper cannot be recycled.</p>
  <p className="tip"><b>Never bin batteries.</b> Hand e-waste to a collection point.</p>
 </article>
 <article className="card">
  <div className="card-head"><h2>Recent activities</h2><Link to="/recycling">View history</Link></div>
  <ul className="list">
   <li><span className="dot"></span><div>Plastic pickup completed<small>Request #PK-1042 · 2 hours ago</small></div></li>
   <li><span className="dot"></span><div>Glass pickup scheduled for Thursday<small>Request #PK-1049 · Yesterday</small></div></li>
   <li><span className="dot"></span><div>E-waste dropped at Green Hub Andheri<small>Certificate issued · 2 days ago</small></div></li>
   <li><span className="dot"></span><div>Organic pickup rescheduled<small>Request #PK-1037 · 3 days ago</small></div></li>
  </ul>
 </article>
</section>
    </>
  );
}
