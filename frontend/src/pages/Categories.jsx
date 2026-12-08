import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api";

const FALLBACK_CATEGORIES = [
  {
    name: "Organic",
    description: "Food scraps, garden trimmings and other biodegradable material.",
    tags: ["Compostable"],
    frequency: "Daily",
    hazardous: false,
  },
  {
    name: "Plastic",
    description: "Bottles, wrappers and containers. Rinse and dry before handing over.",
    tags: ["Recyclable"],
    frequency: "Twice weekly",
    hazardous: false,
  },
  {
    name: "Paper",
    description: "Dry paper and cardboard. Keep it clean and flat.",
    tags: ["Recyclable"],
    frequency: "Weekly",
    hazardous: false,
  },
  {
    name: "Glass",
    description: "Bottles and jars. Wrap broken pieces in paper and label them.",
    tags: ["Recyclable"],
    frequency: "Weekly",
    hazardous: false,
  },
  {
    name: "Electronic",
    description: "Old devices and batteries need certified handling.",
    tags: ["Hazardous"],
    frequency: "On request",
    hazardous: true,
  },
];

const VISUALS = {
  organic: { icon: "🌿", cls: "c-org", service: "Doorstep pickup", items: ["Vegetable peels, leftovers", "Leaves and flowers"] },
  plastic: { icon: "🧴", cls: "c-pla", service: "Doorstep pickup", items: ["PET and HDPE bottles", "Carry bags, packaging film"] },
  paper: { icon: "📄", cls: "c-pap", service: "Doorstep pickup", items: ["Newspapers, office paper", "Cartons and boxes"] },
  glass: { icon: "🍾", cls: "c-gla", service: "Drop-off center", items: ["Bottles and jars", "Not accepted: mirrors, bulbs"] },
  electronic: { icon: "🔌", cls: "c-ele", service: "Drop-off center", items: ["Phones, chargers, cables", "Batteries and small appliances"] },
};

const QUICK_TAGS = ["All", "Recyclable", "Hazardous", "Compostable"];

export default function Categories() {
  const [searchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [service, setService] = useState("");
  const [activeTag, setActiveTag] = useState("All");
  const [offlineNote, setOfflineNote] = useState("");

  useEffect(() => {
    setQuery(searchParams.get("q") || "");
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    api
      .get("/categories")
      .then((res) => {
        if (!active) return;
        setCategories(res.data.length ? res.data : FALLBACK_CATEGORIES);
      })
      .catch(() => {
        if (!active) return;
        setCategories(FALLBACK_CATEGORIES);
        setOfflineNote("Showing offline category guide (backend/database not connected).");
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = categories.filter((c) => {
    const key = c.name.toLowerCase();
    const meta = VISUALS[key] || { service: "Doorstep pickup", items: [] };
    const matchesQuery =
      !query.trim() ||
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      (c.description || "").toLowerCase().includes(query.toLowerCase()) ||
      meta.items.some((item) => item.toLowerCase().includes(query.toLowerCase()));
    const matchesTag = activeTag === "All" || (c.tags || []).includes(activeTag);
    const matchesService = !service || service === "Bulk collection" || meta.service === service;
    return matchesQuery && matchesTag && matchesService;
  });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Waste Categories &amp; Services</h1>
          <p>Know what goes where and pick a waste type to book a collection.</p>
        </div>
        <Link className="btn" to="/booking">Book a pickup</Link>
      </div>

      {offlineNote && <p className="tip warn">{offlineNote}</p>}

      <form onSubmit={(e) => e.preventDefault()} className="toolbar" role="search">
        <label htmlFor="cat-q" hidden>Search categories</label>
        <input
          className="search"
          id="cat-q"
          type="search"
          name="q"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search waste type or item…"
        />
        <label htmlFor="cat-f" hidden>Service</label>
        <select id="cat-f" name="service" value={service} onChange={(e) => setService(e.target.value)}>
          <option value="">All services</option>
          <option value="Doorstep pickup">Doorstep pickup</option>
          <option value="Drop-off center">Drop-off center</option>
          <option value="Bulk collection">Bulk collection</option>
        </select>
        <div className="chips" aria-label="Quick filters">
          {QUICK_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`chip ${activeTag === tag ? "on" : ""}`}
              onClick={() => setActiveTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      </form>

      <section className="grid g3">
        {filtered.map((cat) => {
          const key = cat.name.toLowerCase();
          const vis = VISUALS[key] || {
            icon: "♻",
            cls: "c-org",
            items: ["Standard segregated waste"],
          };
          return (
            <article className="card cat-card" key={cat._id || cat.name}>
              <div className={`cat-icon ${vis.cls}`}>{vis.icon}</div>
              <h2>{cat.name} waste</h2>
              <p>{cat.description}</p>
              <ul>
                {vis.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <span className={`badge ${cat.hazardous ? "bad" : ""}`}>
                {(cat.tags || []).join(", ") || "Recyclable"}
              </span>{" "}
              <span className="badge info">{cat.frequency || "Weekly"}</span>
              <p style={{ marginTop: "14px" }}>
                <Link className="btn sm" to={`/booking?material=${encodeURIComponent(key)}`}>
                  Book pickup
                </Link>
              </p>
            </article>
          );
        })}

        <article className="card" style={{ background: "var(--g50)" }}>
          <h2>Bulk &amp; special services</h2>
          <p style={{ margin: "8px 0 12px" }}>
            Furniture, construction debris or event waste? Request a bulk collection and leave a note for our team.
          </p>
          <ul className="list">
            <li><span className="dot" />Doorstep pickup</li>
            <li><span className="dot" />Drop-off at recycling centers</li>
            <li><span className="dot" />Bulk collection (24h notice)</li>
          </ul>
          <p style={{ marginTop: "14px" }}>
            <Link className="btn sm" to="/booking">Request bulk pickup</Link>
          </p>
        </article>
      </section>

      {filtered.length === 0 && (
        <p className="muted">No waste categories match "{query}". Try clearing your filters.</p>
      )}
    </>
  );
}
