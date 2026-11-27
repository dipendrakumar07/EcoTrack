import { Link } from "react-router-dom";

export default function Recycling() {
  return (
    <>
<div className="page-head"><div><h1>Recycling & Operations</h1><p>Find recycling centers and review your collection records.</p></div><Link className="btn" to="/booking">Book a pickup</Link></div>
<section className="grid g3">
 <article className="card"><div className="card-head"><h2>Green Hub Andheri</h2><span className="badge">Open</span></div><div className="map">Map</div><p>12 MIDC Road, Andheri East<br />Mon–Sat, 8am–6pm · 022 4000 1101</p><p style={{"margin":"10px 0"}}><span className="badge info">Plastic</span> <span className="badge info">Paper</span> <span className="badge info">E-waste</span></p><div className="progress" aria-label="Capacity 72%"><i style={{"width":"72%"}}></i></div><small className="muted">72% capacity used</small></article>
 <article className="card"><div className="card-head"><h2>EcoCycle Bandra</h2><span className="badge">Open</span></div><div className="map">Map</div><p>8 Hill Road, Bandra West<br />Mon–Sun, 7am–7pm · 022 4000 1102</p><p style={{"margin":"10px 0"}}><span className="badge info">Glass</span> <span className="badge info">Plastic</span> <span className="badge info">Organic</span></p><div className="progress" aria-label="Capacity 45%"><i style={{"width":"45%"}}></i></div><small className="muted">45% capacity used</small></article>
 <article className="card"><div className="card-head"><h2>Renew Point Borivali</h2><span className="badge warn">Closes 4pm</span></div><div className="map">Map</div><p>5 SV Road, Borivali West<br />Mon–Fri, 9am–4pm · 022 4000 1103</p><p style={{"margin":"10px 0"}}><span className="badge info">Paper</span> <span className="badge info">E-waste</span></p><div className="progress" aria-label="Capacity 91%"><i style={{"width":"91%"}}></i></div><small className="muted">91% capacity used</small></article>
</section>
<section className="card">
 <div className="card-head"><h2>Household collection history</h2><div className="chips"><span className="chip on">All</span><span className="chip">Completed</span><span className="chip">Pending</span><span className="chip">Missed</span></div></div>
 <div className="table-wrap"><table>
  <thead><tr><th>Record</th><th>Date</th><th>Waste type</th><th>Weight</th><th>Collector</th><th>Status</th></tr></thead>
  <tbody>
   <tr><td>CR-5521</td><td>16 Nov 2026</td><td>Plastic</td><td>6.2 kg</td><td>Ravi K.</td><td><span className="badge">Completed</span></td></tr>
   <tr><td>CR-5498</td><td>12 Nov 2026</td><td>Organic</td><td>9.8 kg</td><td>Sana P.</td><td><span className="badge">Completed</span></td></tr>
   <tr><td>CR-5470</td><td>09 Nov 2026</td><td>Paper</td><td>4.5 kg</td><td>Ravi K.</td><td><span className="badge">Completed</span></td></tr>
   <tr><td>CR-5455</td><td>05 Nov 2026</td><td>Glass</td><td>—</td><td>Unassigned</td><td><span className="badge warn">Pending</span></td></tr>
   <tr><td>CR-5431</td><td>01 Nov 2026</td><td>Electronic</td><td>—</td><td>Sana P.</td><td><span className="badge bad">Missed</span></td></tr>
  </tbody></table></div>
</section>
    </>
  );
}
