import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api";
import ReceiptModal from "../components/ReceiptModal.jsx";
import LiveMap from "../components/LiveMap.jsx";
import { badgeClass, calcImpact, cap, fmtDate } from "../utils/impact.js";

const STATUS_FILTERS = ["All", "Completed", "Pending", "On the way", "Cancelled"];
const MATERIAL_FILTERS = ["All", "Plastic", "Paper", "Glass", "Electronic", "Organic"];

export default function Recycling() {
  const [searchParams] = useSearchParams();
  const urlQuery = (searchParams.get("q") || "").toLowerCase();

  const [centers, setCenters] = useState([]);
  const [pickups, setPickups] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [materialFilter, setMaterialFilter] = useState("All");
  const [copiedId, setCopiedId] = useState("");
  const [receiptItem, setReceiptItem] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([api.get("/centers"), api.get("/pickups")])
      .then(([cRes, pRes]) => {
        if (!active) return;
        setCenters(cRes.data);
        setPickups(pRes.data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.error || "Could not load centers and records from backend.");
      });
    return () => {
      active = false;
    };
  }, []);

  function copyCenterAddress(center) {
    const text = `${center.name}, ${center.address} (${center.phone})`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(center._id || center.name);
    setTimeout(() => setCopiedId(""), 2000);
  }

  const visibleCenters = centers
    .filter((c) => materialFilter === "All" || (c.accepts || []).includes(materialFilter))
    .filter((c) => {
      if (!urlQuery) return true;
      return (
        c.name.toLowerCase().includes(urlQuery) ||
        (c.address || "").toLowerCase().includes(urlQuery) ||
        (c.accepts || []).some((m) => m.toLowerCase().includes(urlQuery))
      );
    });

  const filteredPickups = pickups.filter(
    (p) => statusFilter === "All" || p.status === statusFilter
  );
  const impact = calcImpact(pickups);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Recycling &amp; Operations</h1>
          <p>Filter recycling drop-off centers by accepted material and review collection receipts.</p>
        </div>
        <Link className="btn" to="/booking">Book a pickup</Link>
      </div>

      {error && <p className="tip bad">{error}</p>}

      {visibleCenters.length > 0 && (
        <section className="card" style={{ marginBottom: "18px" }}>
          <div className="card-head">
            <h2>Recycling Drop-off Centers Map</h2>
            <small className="muted">Click any ♻ marker for hours, address, and capacity</small>
          </div>
          <LiveMap mode="fleet" height={270} centers={visibleCenters} pickups={[]} />
        </section>
      )}

      <div className="toolbar">
        <strong style={{ fontSize: ".9rem" }}>Filter centers by material:</strong>
        <div className="chips">
          {MATERIAL_FILTERS.map((mat) => (
            <button
              key={mat}
              type="button"
              className={`chip ${materialFilter === mat ? "on" : ""}`}
              onClick={() => setMaterialFilter(mat)}
            >
              {mat}
            </button>
          ))}
        </div>
      </div>

      <section className="grid g3">
        {visibleCenters.length === 0 && !error && (
          <p className="muted">No recycling centers match "{materialFilter}".</p>
        )}
        {visibleCenters.map((center) => {
          const cid = center._id || center.name;
          return (
            <article className="card" key={cid}>
              <div className="card-head">
                <h2>{center.name}</h2>
                <span className={`badge ${center.capacityUsed >= 85 ? "warn" : ""}`}>
                  {center.capacityUsed >= 85 ? "High Load" : "Open"}
                </span>
              </div>
              <div className="map" style={{ padding: "12px", textAlign: "center" }}>
                <div>
                  <div>{center.name}</div>
                  <small className="muted" style={{ fontWeight: 400 }}>{center.address}</small>
                </div>
              </div>
              <p>
                {center.address}
                <br />
                {center.hours} · {center.phone}
              </p>
              <p style={{ margin: "10px 0", display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {(center.accepts || []).map((mat) => (
                  <span className="badge info" key={mat}>{mat}</span>
                ))}
              </p>
              <div className="progress" aria-label={`Capacity ${center.capacityUsed}%`}>
                <i style={{ width: `${center.capacityUsed}%` }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "8px" }}>
                <small className="muted">{center.capacityUsed}% capacity used</small>
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => copyCenterAddress(center)}
                >
                  {copiedId === cid ? "Copied!" : "Copy info"}
                </button>
              </div>
            </article>
          );
        })}
      </section>

      <section className="card">
        <div className="card-head" style={{ flexWrap: "wrap", gap: "10px" }}>
          <div>
            <h2>Household collection history ({filteredPickups.length})</h2>
            <small className="muted">
              {impact.completedCount} completed · ~{impact.kgDiverted} kg diverted · {impact.ecoPoints} EcoPoints
            </small>
          </div>
          <div className="chips">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                className={`chip ${statusFilter === st ? "on" : ""}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Record</th>
                <th>Resident</th>
                <th>Date</th>
                <th>Waste type</th>
                <th>Quantity</th>
                <th>Zone</th>
                <th>Status</th>
                <th>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {filteredPickups.length === 0 ? (
                <tr>
                  <td colSpan="8">No records found for "{statusFilter}".</td>
                </tr>
              ) : (
                filteredPickups.map((p) => (
                  <tr key={p._id}>
                    <td>#{p._id.slice(-6).toUpperCase()}</td>
                    <td>{p.name}</td>
                    <td>{fmtDate(p.date)}</td>
                    <td>{p.materials.map(cap).join(", ") || "—"}</td>
                    <td>{p.quantity || "—"}</td>
                    <td>{p.zone}</td>
                    <td>
                      <span className={"badge " + badgeClass(p.status)}>{p.status}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn ghost sm"
                        onClick={() => setReceiptItem(p)}
                      >
                        Receipt
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ReceiptModal pickup={receiptItem} onClose={() => setReceiptItem(null)} />
    </>
  );
}
