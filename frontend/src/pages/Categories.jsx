import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api";
import { MOCK_CATEGORIES } from "../data/mockData.js";

const FALLBACK_CATEGORIES = MOCK_CATEGORIES;

const VISUALS = {
  organic: { icon: "🌿", cls: "c-org", service: "Doorstep pickup", items: ["Vegetable peels, leftovers", "Leaves and flowers"] },
  plastic: { icon: "🧴", cls: "c-pla", service: "Doorstep pickup", items: ["PET and HDPE bottles", "Carry bags, packaging film"] },
  paper: { icon: "📄", cls: "c-pap", service: "Doorstep pickup", items: ["Newspapers, office paper", "Cartons and boxes"] },
  glass: { icon: "🍾", cls: "c-gla", service: "Drop-off center", items: ["Bottles and jars", "Not accepted: mirrors, bulbs"] },
  electronic: { icon: "🔌", cls: "c-ele", service: "Drop-off center", items: ["Phones, chargers, cables", "Batteries and small appliances"] },
};

const QUICK_TAGS = ["All", "Recyclable", "Hazardous", "Compostable"];
const DAY_FILTERS = ["All days", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "On request"];
const ZONE_FILTERS = [
  "All locations",
  "Zone A – Andheri",
  "Zone B – Bandra",
  "Zone C – Borivali",
  "Zone D – Dadar",
];

const QUIZ_QUESTIONS = [
  {
    q: "Where should a greasy, food-stained pizza box go?",
    opts: ["Dry Paper Recycling", "Organic / Compost (tear off clean lid for Paper)", "Glass Bin"],
    ans: 1,
    tip: "Oil and cheese spoil paper pulp; compost greasy parts and recycle only clean cardboard.",
  },
  {
    q: "Which items are NOT accepted in regular Glass waste?",
    opts: ["Jam jars and glass bottles", "Mirrors and tube lights / bulbs", "Clean sauce bottles"],
    ans: 1,
    tip: "Mirrors and bulbs have coatings/mercury and require special handling, not standard glass recycling.",
  },
  {
    q: "How should old phone batteries and chargers be disposed?",
    opts: ["Hand over via Electronic (Hazardous) pickup", "Throw in dry plastic bin", "Mix with organic peels"],
    ans: 0,
    tip: "Batteries contain toxic metals and must go through certified E-waste channels.",
  },
  {
    q: "Before handing over plastic milk pouches or bottles, you should:",
    opts: ["Crush them while wet with milk", "Rinse and dry them", "Wrap them in wet kitchen waste"],
    ans: 1,
    tip: "Rinsing and drying prevents foul odors and keeps the recyclable batch clean.",
  },
];

export default function Categories() {
  const [searchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [service, setService] = useState("");
  const [pickupDay, setPickupDay] = useState("All days");
  const [zoneLoc, setZoneLoc] = useState("All locations");
  const [activeTag, setActiveTag] = useState("All");
  const [offlineNote, setOfflineNote] = useState("");
  const [quizAnswers, setQuizAnswers] = useState({});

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

  const enriched = categories.map((c) => {
    const fallback = MOCK_CATEGORIES.find((m) => m.name.toLowerCase() === c.name.toLowerCase());
    return {
      ...c,
      pickupDays: c.pickupDays || fallback?.pickupDays || ["Mon", "Wed", "Sat"],
      zones: c.zones || fallback?.zones || ZONE_FILTERS.slice(1),
    };
  });

  const filtered = enriched.filter((c) => {
    const key = c.name.toLowerCase();
    const meta = VISUALS[key] || { service: "Doorstep pickup", items: [] };
    const matchesQuery =
      !query.trim() ||
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      (c.description || "").toLowerCase().includes(query.toLowerCase()) ||
      meta.items.some((item) => item.toLowerCase().includes(query.toLowerCase()));
    const matchesTag = activeTag === "All" || (c.tags || []).includes(activeTag);
    const matchesService = !service || service === "Bulk collection" || meta.service === service;
    const matchesDay = pickupDay === "All days" || (c.pickupDays || []).includes(pickupDay);
    const matchesZone = zoneLoc === "All locations" || (c.zones || []).includes(zoneLoc);
    return matchesQuery && matchesTag && matchesService && matchesDay && matchesZone;
  });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Waste Categories &amp; Services</h1>
          <p>Collection-zone directory with waste category, pickup day, and location filters.</p>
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
        <label htmlFor="cat-day" hidden>Pickup Day</label>
        <select id="cat-day" value={pickupDay} onChange={(e) => setPickupDay(e.target.value)}>
          {DAY_FILTERS.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <label htmlFor="cat-zone" hidden>Location / Zone</label>
        <select id="cat-zone" value={zoneLoc} onChange={(e) => setZoneLoc(e.target.value)}>
          {ZONE_FILTERS.map((z) => (
            <option key={z} value={z}>{z}</option>
          ))}
        </select>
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
              <div style={{ marginTop: "8px", fontSize: ".8rem" }} className="muted">
                Days: {(cat.pickupDays || []).join(", ")} · Zones: {(cat.zones || []).map((z) => z.split("–")[0].trim()).join(", ")}
              </div>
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

      <section className="card" style={{ marginTop: "18px" }}>
        <div className="card-head">
          <h2>Interactive Segregation Quiz</h2>
          <span className="badge info">
            Score: {Object.entries(quizAnswers).filter(([qi, optIdx]) => QUIZ_QUESTIONS[qi].ans === optIdx).length} / {QUIZ_QUESTIONS.length}
          </span>
        </div>
        <div className="grid g2" style={{ marginBottom: 0 }}>
          {QUIZ_QUESTIONS.map((item, qi) => {
            const picked = quizAnswers[qi];
            return (
              <div className="confirm" key={item.q} style={{ marginBottom: 0 }}>
                <b style={{ display: "block", marginBottom: "8px", color: "var(--ink)" }}>
                  {qi + 1}. {item.q}
                </b>
                <div className="quiz-opts">
                  {item.opts.map((opt, oi) => {
                    const isPicked = picked === oi;
                    const cls =
                      picked === undefined
                        ? "quiz-opt"
                        : oi === item.ans
                        ? "quiz-opt right"
                        : isPicked
                        ? "quiz-opt wrong"
                        : "quiz-opt";
                    return (
                      <button
                        key={opt}
                        type="button"
                        className={cls}
                        onClick={() => setQuizAnswers({ ...quizAnswers, [qi]: oi })}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {picked !== undefined && (
                  <small className="muted" style={{ display: "block", marginTop: "8px" }}>
                    {picked === item.ans ? "Correct! " : "Tip: "}
                    {item.tip}
                  </small>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
