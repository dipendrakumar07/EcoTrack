import { Link } from "react-router-dom";

export default function Categories() {
  return (
    <>
<div className="page-head"><div><h1>Waste Categories & Services</h1><p>Know what goes where and which services we offer.</p></div><Link className="btn" to="/booking">Book a pickup</Link></div>
<form onSubmit={(e) => e.preventDefault()} className="toolbar" action="#" method="get" role="search">
 <label htmlFor="cat-q" hidden>Search categories</label>
 <input className="search" id="cat-q" type="search" name="q" placeholder="Search waste type or item…" />
 <label htmlFor="cat-f" hidden>Service</label>
 <select id="cat-f" name="service"><option value="">All services</option><option>Doorstep pickup</option><option>Drop-off center</option><option>Bulk collection</option></select>
 <button className="btn" type="submit">Search</button>
 <div className="chips" aria-label="Quick filters"><span className="chip on">All</span><span className="chip">Recyclable</span><span className="chip">Hazardous</span><span className="chip">Compostable</span></div>
</form>
<section className="grid g3">
 <article className="card cat-card"><div className="cat-icon c-org">🌿</div><h2>Organic waste</h2><p>Food scraps, garden trimmings and other biodegradable material.</p><ul><li>Vegetable peels, leftovers</li><li>Leaves and flowers</li></ul><span className="badge">Compostable</span> <span className="badge info">Daily pickup</span><p style={{"marginTop":"14px"}}><Link className="btn sm" to="/booking">Book pickup</Link></p></article>
 <article className="card cat-card"><div className="cat-icon c-pla">🧴</div><h2>Plastic waste</h2><p>Bottles, wrappers and containers. Rinse and dry before handing over.</p><ul><li>PET and HDPE bottles</li><li>Carry bags, packaging film</li></ul><span className="badge">Recyclable</span> <span className="badge info">Twice weekly</span><p style={{"marginTop":"14px"}}><Link className="btn sm" to="/booking">Book pickup</Link></p></article>
 <article className="card cat-card"><div className="cat-icon c-pap">📄</div><h2>Paper waste</h2><p>Dry paper and cardboard. Keep it clean and flat.</p><ul><li>Newspapers, office paper</li><li>Cartons and boxes</li></ul><span className="badge">Recyclable</span> <span className="badge info">Weekly</span><p style={{"marginTop":"14px"}}><Link className="btn sm" to="/booking">Book pickup</Link></p></article>
 <article className="card cat-card"><div className="cat-icon c-gla">🍾</div><h2>Glass waste</h2><p>Bottles and jars. Wrap broken pieces in paper and label them.</p><ul><li>Bottles and jars</li><li>Not accepted: mirrors, bulbs</li></ul><span className="badge">Recyclable</span> <span className="badge warn">Weekly</span><p style={{"marginTop":"14px"}}><Link className="btn sm" to="/booking">Book pickup</Link></p></article>
 <article className="card cat-card"><div className="cat-icon c-ele">🔌</div><h2>Electronic waste</h2><p>Old devices and batteries need certified handling.</p><ul><li>Phones, chargers, cables</li><li>Batteries and small appliances</li></ul><span className="badge bad">Hazardous</span> <span className="badge warn">On request</span><p style={{"marginTop":"14px"}}><Link className="btn sm" to="/booking">Book pickup</Link></p></article>
 <article className="card" style={{"background":"var(--g50)"}}><h2>Bulk &amp; special services</h2><p style={{"margin":"8px 0 12px"}}>Furniture, construction debris or event waste? Request a bulk collection and get a quote.</p><ul className="list"><li><span className="dot"></span>Doorstep pickup</li><li><span className="dot"></span>Drop-off at recycling centers</li><li><span className="dot"></span>Bulk collection (24h notice)</li></ul></article>
</section>
    </>
  );
}
