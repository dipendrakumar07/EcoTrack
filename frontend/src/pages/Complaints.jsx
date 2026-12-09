import { useEffect, useState } from "react";
import api from "../api";
import { useProfile } from "../profile.jsx";
import { fmtDate } from "../utils/impact.js";

const ISSUE_TYPES = [
  "Overflowing Bin",
  "Missed Pickup",
  "Illegal Dumping",
  "Damaged Bin",
  "Hazardous Waste Alert",
];
const ZONES = ["Zone A – Andheri", "Zone B – Bandra", "Zone C – Borivali", "Zone D – Dadar"];
const SEVERITIES = ["Low", "Medium", "High", "Critical"];
const STATUS_FILTERS = ["All", "Open", "In Progress", "Resolved"];

const sevClass = (s) => (s === "Critical" || s === "High" ? "bad" : s === "Medium" ? "warn" : "info");
const statusClass = (s) => (s === "Resolved" ? "" : s === "In Progress" ? "info" : "warn");

export default function Complaints() {
  const { profile } = useProfile();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("All");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [noteDrafts, setNoteDrafts] = useState({});

  const [form, setForm] = useState({
    issueType: ISSUE_TYPES[0],
    zone: ZONES[0],
    location: "",
    severity: "Medium",
    description: "",
    reporterName: "",
    reporterPhone: "",
  });

  async function load() {
    try {
      const res = await api.get("/complaints");
      setItems(res.data);
    } catch (err) {
      setFeedback({ type: "bad", text: err.response?.data?.error || "Could not load complaints." });
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await api.post("/complaints", form);
      setFeedback({
        type: "ok",
        text: `Issue reported! Ticket ID: #${res.data._id.slice(-6).toUpperCase()}`,
      });
      setForm({
        issueType: ISSUE_TYPES[0],
        zone: ZONES[0],
        location: "",
        severity: "Medium",
        description: "",
        reporterName: "",
        reporterPhone: "",
      });
      await load();
    } catch (err) {
      setFeedback({ type: "bad", text: err.response?.data?.error || "Failed to submit issue." });
    } finally {
      setSubmitting(false);
    }
  }

  async function updateStatus(id, status) {
    try {
      const resolutionNote = noteDrafts[id] !== undefined ? noteDrafts[id] : undefined;
      await api.patch(`/complaints/${id}`, {
        status,
        ...(resolutionNote !== undefined ? { resolutionNote } : {}),
      });
      setFeedback({ type: "ok", text: `Complaint marked as "${status}".` });
      await load();
    } catch (err) {
      setFeedback({ type: "bad", text: err.response?.data?.error || "Update failed." });
    }
  }

  async function remove(id) {
    try {
      await api.delete(`/complaints/${id}`);
      setFeedback({ type: "ok", text: "Complaint deleted." });
      await load();
    } catch (err) {
      setFeedback({ type: "bad", text: err.response?.data?.error || "Delete failed." });
    }
  }

  const visible = items.filter((c) => filter === "All" || c.status === filter);
  const openCount = items.filter((c) => c.status !== "Resolved").length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Report Civic Issue &amp; Complaints</h1>
          <p>Report overflowing bins, missed pickups, or illegal dumping directly to municipal teams.</p>
        </div>
        <span className="badge warn">{openCount} active issue(s)</span>
      </div>

      <section className="grid g12">
        <article className="card">
          <div className="card-head">
            <h2>Log new issue</h2>
          </div>
          <form onSubmit={handleSubmit}>
            {feedback.text && (
              <p className={`tip ${feedback.type === "bad" ? "bad" : ""}`}>{feedback.text}</p>
            )}
            <div className="form-grid">
              <div className="field full">
                <label htmlFor="cmp-type">Issue type</label>
                <select
                  id="cmp-type"
                  value={form.issueType}
                  onChange={(e) => setForm({ ...form, issueType: e.target.value })}
                >
                  {ISSUE_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="cmp-zone">Zone</label>
                <select
                  id="cmp-zone"
                  value={form.zone}
                  onChange={(e) => setForm({ ...form, zone: e.target.value })}
                >
                  {ZONES.map((z) => (
                    <option key={z} value={z}>{z}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="cmp-sev">Severity</label>
                <select
                  id="cmp-sev"
                  value={form.severity}
                  onChange={(e) => setForm({ ...form, severity: e.target.value })}
                >
                  {SEVERITIES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="field full">
                <label htmlFor="cmp-loc">Location / Landmark</label>
                <input
                  id="cmp-loc"
                  type="text"
                  placeholder="Street, bus stop, society gate..."
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  required
                />
              </div>
              <div className="field full">
                <label htmlFor="cmp-desc">Description</label>
                <textarea
                  id="cmp-desc"
                  rows="3"
                  placeholder="Describe the waste issue..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="cmp-name">Your name</label>
                <input
                  id="cmp-name"
                  type="text"
                  placeholder="Full name"
                  value={form.reporterName}
                  onChange={(e) => setForm({ ...form, reporterName: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="cmp-phone">Phone (optional)</label>
                <input
                  id="cmp-phone"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={form.reporterPhone}
                  onChange={(e) => setForm({ ...form, reporterPhone: e.target.value })}
                />
              </div>
            </div>
            <p style={{ marginTop: "16px" }}>
              <button type="submit" className="btn" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit Issue Ticket"}
              </button>
            </p>
          </form>
        </article>

        <article className="card">
          <div className="card-head" style={{ flexWrap: "wrap", gap: "10px" }}>
            <h2>Reported tickets ({visible.length})</h2>
            <div className="chips">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`chip ${filter === st ? "on" : ""}`}
                  onClick={() => setFilter(st)}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gap: "12px" }}>
            {visible.length === 0 && <p className="muted">No complaints in "{filter}".</p>}
            {visible.map((c) => (
              <div key={c._id} className="confirm" style={{ marginBottom: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", flexWrap: "wrap", marginBottom: "6px" }}>
                  <div>
                    <b>#{c._id.slice(-6).toUpperCase()} · {c.issueType}</b>{" "}
                    <span className={"badge " + sevClass(c.severity)}>{c.severity}</span>
                  </div>
                  <span className={"badge " + statusClass(c.status)}>{c.status}</span>
                </div>
                <div style={{ fontSize: ".9rem", marginBottom: "4px" }}>
                  <strong>{c.location}</strong> ({c.zone})
                </div>
                <p style={{ fontSize: ".88rem", marginBottom: "8px" }}>{c.description}</p>
                <small className="muted" style={{ display: "block", marginBottom: "8px" }}>
                  Reported by {c.reporterName} · {fmtDate(c.createdAt)}
                  {c.resolutionNote ? ` · Note: ${c.resolutionNote}` : ""}
                </small>

                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                  {c.status !== "Resolved" && (
                    <input
                      type="text"
                      placeholder="Add team resolution note..."
                      value={noteDrafts[c._id] ?? c.resolutionNote ?? ""}
                      onChange={(e) => setNoteDrafts({ ...noteDrafts, [c._id]: e.target.value })}
                      style={{ flex: "1 1 180px", padding: "6px 10px", fontSize: ".85rem" }}
                    />
                  )}
                  {c.status === "Open" && (
                    <button type="button" className="btn ghost sm" onClick={() => updateStatus(c._id, "In Progress")}>
                      Start Work
                    </button>
                  )}
                  {c.status !== "Resolved" && (
                    <button type="button" className="btn sm" onClick={() => updateStatus(c._id, "Resolved")}>
                      Resolve
                    </button>
                  )}
                  <button type="button" className="btn danger sm" onClick={() => remove(c._id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>
    </>
  );
}
