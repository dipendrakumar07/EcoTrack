import { Link } from "react-router-dom";

export default function Insights() {
  return (
    <>
<div className="page-head"><div><h1>AI Recycling Insights</h1><p>Simulated analytics to help you sort better and plan pickups.</p></div><a className="btn ghost" href="#">Export report</a></div>
<section className="grid g4">
 <article className="card stat"><span className="stat-icon">🧴</span><div><small>Top category</small><b>Plastic</b><span className="trend">31% of requests</span></div></article>
 <article className="card stat"><span className="stat-icon info">📅</span><div><small>Peak pickup day</small><b>Saturday</b><span className="trend">22% of weekly load</span></div></article>
 <article className="card stat"><span className="stat-icon">♻</span><div><small>Simulated recycling rate</small><b>71%</b><span className="trend">▲ 3 pts forecast</span></div></article>
 <article className="card stat"><span className="stat-icon warn">📍</span><div><small>Highest demand area</small><b>Zone B</b><span className="trend">412 requests</span></div></article>
</section>
<section className="grid g2">
 <article className="card"><div className="card-head"><h2>Most requested waste categories</h2></div>
  <div className="bar-row"><span>Plastic</span><div className="progress"><i style={{"width":"31%"}}></i></div><b>31%</b></div>
  <div className="bar-row"><span>Organic</span><div className="progress"><i style={{"width":"27%"}}></i></div><b>27%</b></div>
  <div className="bar-row"><span>Paper</span><div className="progress"><i style={{"width":"19%"}}></i></div><b>19%</b></div>
  <div className="bar-row"><span>Glass</span><div className="progress"><i style={{"width":"13%"}}></i></div><b>13%</b></div>
  <div className="bar-row"><span>Electronic</span><div className="progress"><i style={{"width":"10%"}}></i></div><b>10%</b></div></article>
 <article className="card"><div className="card-head"><h2>Pickup frequency by weekday</h2></div>
  <div className="bars" role="img" aria-label="Pickups by weekday"><div style={{"height":"45%"}}></div><div style={{"height":"55%"}}></div><div style={{"height":"50%"}}></div><div style={{"height":"70%"}}></div><div style={{"height":"65%"}}></div><div style={{"height":"100%"}} className="alt"></div><div style={{"height":"35%"}}></div></div>
  <div className="bar-labels"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div></article>
</section>
<section className="grid g3">
 <article className="card"><div className="card-head"><h2>Simulated recycling rate</h2></div>
  <div className="donut-wrap"><div className="donut" style={{"--p":"71"}}><span>71%</span></div>
  <ul className="legend"><li><i style={{"background":"var(--g600)"}}></i>Recycled</li><li><i style={{"background":"var(--line)"}}></i>Landfill</li></ul></div></article>
 <article className="card"><div className="card-head"><h2>Area-wise demand</h2></div>
  <div className="bar-row"><span>Zone A</span><div className="progress"><i style={{"width":"62%"}}></i></div><b>318</b></div>
  <div className="bar-row"><span>Zone B</span><div className="progress"><i style={{"width":"80%"}}></i></div><b>412</b></div>
  <div className="bar-row"><span>Zone C</span><div className="progress"><i style={{"width":"48%"}}></i></div><b>247</b></div>
  <div className="bar-row"><span>Zone D</span><div className="progress"><i style={{"width":"36%"}}></i></div><b>186</b></div></article>
 <article className="card"><div className="card-head"><h2>Weekly demand heatmap</h2></div>
  <div className="heat"><span className="h2">M</span><span>T</span><span className="h2">W</span><span className="h3">T</span><span className="h3">F</span><span className="h4">S</span><span>S</span><span>1</span><span className="h2">2</span><span className="h2">3</span><span className="h3">4</span><span className="h3">5</span><span className="h4">6</span><span className="h2">7</span></div>
  <small className="muted">Darker squares show higher pickup demand.</small></article>
</section>
<section className="card ai-box">
 <h2>Suggested sorting practices</h2>
 <p style={{"margin":"6px 0 14px"}}>Based on your last 30 days (simulated).</p>
 <div className="grid g3" style={{"margin":"0"}}>
  <p><b>Rinse plastics.</b> Contamination caused 14% of rejected loads.</p>
  <p><b>Flatten cartons.</b> Saves bin space and cuts Saturday overflow.</p>
  <p><b>Batch your e-waste.</b> One monthly pickup reduces trips by 40%.</p>
 </div>
</section>
    </>
  );
}
