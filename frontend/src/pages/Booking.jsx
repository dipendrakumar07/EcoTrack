import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api";
import { useProfile } from "../profile.jsx";
import ReceiptModal from "../components/ReceiptModal.jsx";
import { badgeClass, cap, fmtDate } from "../utils/impact.js";

const MATERIALS = ["organic", "plastic", "paper", "glass", "electronic"];
const ZONES = [
  "Zone A – Andheri",
  "Zone B – Bandra",
  "Zone C – Borivali",
  "Zone D – Dadar",
];
const QUANTITIES = ["Under 5 kg", "5–20 kg", "20–50 kg", "Over 50 kg"];
const RECURRING_OPTS = ["One-time", "Weekly", "Bi-weekly", "Monthly"];
const SLOTS = ["7–9 am", "9–12 pm", "12–3 pm", "3–6 pm"];
const STATUS_FILTERS = ["All", "Pending", "On the way", "Completed", "Cancelled"];

const stageOf = { Pending: 1, "On the way": 2, Completed: 4 };
const stepLabels = ["Request received", "Collector assigned", "On the way", "Picked up"];
const todayISO = () => new Date().toISOString().split("T")[0];

export default function Booking() {
  const { profile, updateProfile } = useProfile();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMat = (searchParams.get("material") || "").toLowerCase();
  const urlQuery = searchParams.get("q") || "";

  const [requests, setRequests] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [receiptItem, setReceiptItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [toast, setToast] = useState({ type: "", text: "" });
  const [searchFilter, setSearchFilter] = useState(urlQuery);
  const [statusFilter, setStatusFilter] = useState("All");

  const [form, setForm] = useState({
    materials: MATERIALS.includes(initialMat) ? [initialMat] : [],
    name: "",
    phone: "",
    address: "",
    zone: "",
    quantity: QUANTITIES[0],
    recurring: RECURRING_OPTS[0],
    date: todayISO(),
    slot: SLOTS[0],
    notes: "",
  });

  function showToast(text, type = "ok") {
    setToast({ type, text });
    setTimeout(() => setToast({ type: "", text: "" }), 3200);
  }

  useEffect(() => {
    setSearchFilter(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    if (MATERIALS.includes(initialMat)) {
      setForm((prev) =>
        prev.materials.includes(initialMat)
          ? prev
          : { ...prev, materials: [...prev.materials, initialMat] }
      );
    }
  }, [initialMat]);

  async function loadRequests() {
    setLoading(true);
    try {
      const res = await api.get("/pickups");
      setRequests(res.data);
      setSelectedId((prev) =>
        prev && res.data.some((r) => r._id === prev) ? prev : res.data[0]?._id || null
      );
    } catch (err) {
      const serverErr = err.response?.data?.error;
      setFeedback({
        type: "bad",
        text: serverErr || "Could not load requests. Please start the backend server (port 5000).",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
  }, []);

  function toggleMaterial(mat) {
    setForm((prev) => ({
      ...prev,
      materials: prev.materials.includes(mat)
        ? prev.materials.filter((m) => m !== mat)
        : [...prev.materials, mat],
    }));
  }

  function resetForm() {
    setForm({
      materials: [],
      name: "",
      phone: "",
      address: "",
      zone: "",
      quantity: QUANTITIES[0],
      recurring: RECURRING_OPTS[0],
      date: todayISO(),
      slot: SLOTS[0],
      notes: "",
    });
    if (initialMat) setSearchParams({});
  }

  function fillFromProfile() {
    setForm((prev) => ({
      ...prev,
      name: profile.name || "",
      phone: profile.phone || "",
      address: profile.address || "",
      zone: profile.zone || "",
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.materials.length === 0) {
      setFeedback({ type: "warn", text: "Please select at least one waste material before confirming." });
      return;
    }

    setSubmitting(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await api.post("/pickups", form);
      if (!profile.name?.trim()) {
        updateProfile({
          name: form.name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          zone: form.zone,
        });
      }
      const shortId = res.data._id.slice(-6).toUpperCase();
      setFeedback({ type: "ok", text: `Booking saved permanently! Request ID: #${shortId}` });
      showToast(`Pickup #${shortId} scheduled!`);
      setSelectedId(res.data._id);
      resetForm();
      await loadRequests();
    } catch (err) {
      const serverErr = err.response?.data?.error;
      const msg = serverErr || "Could not save the booking. Please verify backend server is running.";
      setFeedback({ type: "bad", text: msg });
      showToast(msg, "bad");
    } finally {
      setSubmitting(false);
    }
  }

  async function updateStatus(id, status) {
    try {
      await api.patch(`/pickups/${id}/status`, { status });
      const msg =
        status === "Completed"
          ? "Pickup completed! EcoPoints awarded."
          : `Request marked as "${status}".`;
      setFeedback({ type: "ok", text: msg });
      showToast(msg);
      await loadRequests();
    } catch (err) {
      const msg = err.response?.data?.error || "Could not update booking status.";
      setFeedback({ type: "bad", text: msg });
      showToast(msg, "bad");
    }
  }

  async function deleteRequest(id) {
    try {
      await api.delete(`/pickups/${id}`);
      setFeedback({ type: "ok", text: "Booking deleted." });
      showToast("Booking removed.");
      await loadRequests();
    } catch (err) {
      const msg = err.response?.data?.error || "Could not delete booking.";
      setFeedback({ type: "bad", text: msg });
      showToast(msg, "bad");
    }
  }

  const visibleRequests = requests
    .filter((r) => statusFilter === "All" || r.status === statusFilter)
    .filter((r) => {
      if (!searchFilter.trim()) return true;
      const needle = searchFilter.toLowerCase();
      return (
        r.name?.toLowerCase().includes(needle) ||
        r.address?.toLowerCase().includes(needle) ||
        r.zone?.toLowerCase().includes(needle) ||
        r.status?.toLowerCase().includes(needle) ||
        r.materials?.some((m) => m.toLowerCase().includes(needle)) ||
        r._id.slice(-6).toLowerCase().includes(needle)
      );
    });

  const tracked = requests.find((r) => r._id === selectedId) || requests[0];
  const stage = tracked ? (stageOf[tracked.status] ?? -1) : -1;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Pickup Booking &amp; Tracking</h1>
          <p>Schedule a collection, track progress live, and print official receipts.</p>
        </div>
      </div>

      <section className="grid g21">
        <article className="card">
          <div className="card-head">
            <h2>New pickup request</h2>
          </div>
          <form onSubmit={handleSubmit}>
            {feedback.text && (
              <p className={`tip ${feedback.type === "bad" ? "bad" : feedback.type === "warn" ? "warn" : ""}`}>
                {feedback.text}
              </p>
            )}
            <div className="form-grid">
              <fieldset className="field full">
                <legend>Waste materials *</legend>
                <div className="checks">
                  {MATERIALS.map((mat) => (
                    <label key={mat}>
                      <input
                        type="checkbox"
                        name="materials"
                        value={mat}
                        checked={form.materials.includes(mat)}
                        onChange={() => toggleMaterial(mat)}
                      />{" "}
                      {cap(mat)}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="field">
                <label htmlFor="name">Full name</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Enter your full name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="phone">Phone number</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  required
                />
              </div>
              <div className="field full">
                <label htmlFor="address">Pickup address</label>
                <input
                  id="address"
                  name="address"
                  type="text"
                  placeholder="Flat, building, street"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="zone">Zone</label>
                <select
                  id="zone"
                  name="zone"
                  value={form.zone}
                  onChange={(e) => setForm({ ...form, zone: e.target.value })}
                  required
                >
                  <option value="">Select zone</option>
                  {ZONES.map((z) => (
                    <option key={z} value={z}>{z}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="qty">Approx. quantity</label>
                <select
                  id="qty"
                  name="quantity"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                >
                  {QUANTITIES.map((q) => (
                    <option key={q} value={q}>{q}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="date">Preferred date</label>
                <input
                  id="date"
                  name="date"
                  type="date"
                  min={todayISO()}
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="slot">Time slot</label>
                <select
                  id="slot"
                  name="slot"
                  value={form.slot}
                  onChange={(e) => setForm({ ...form, slot: e.target.value })}
                >
                  {SLOTS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="field full">
                <label htmlFor="rec">Pickup frequency</label>
                <select
                  id="rec"
                  name="recurring"
                  value={form.recurring}
                  onChange={(e) => setForm({ ...form, recurring: e.target.value })}
                >
                  {RECURRING_OPTS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
              <div className="field full">
                <label htmlFor="notes">Notes for the collector</label>
                <textarea
                  id="notes"
                  name="notes"
                  rows="3"
                  placeholder="Gate code, bins location…"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            </div>
            <p style={{ marginTop: "18px", display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button className="btn" type="submit" disabled={submitting}>
                {submitting ? "Saving..." : "Confirm booking"}
              </button>
              {profile.name?.trim() && (
                <button className="btn ghost" type="button" onClick={fillFromProfile}>
                  Use saved profile
                </button>
              )}
              <button className="btn ghost" type="button" onClick={resetForm}>
                Clear form
              </button>
            </p>
          </form>
        </article>

        <div>
          <article className="card" style={{ marginBottom: "18px" }}>
            <div className="card-head">
              <h2>Selected booking</h2>
              {tracked && <span className={"badge " + badgeClass(tracked.status)}>{tracked.status}</span>}
            </div>
            {tracked ? (
              <>
                <div className="confirm">
                  <b>{tracked.materials.map(cap).join(", ") || "No material selected"}</b>
                  {" · "}
                  {fmtDate(tracked.date)}, {tracked.slot}
                  <br />
                  {tracked.name} ({tracked.phone})
                  <br />
                  {tracked.address}, {tracked.zone}
                  <br />
                  <small className="muted">
                    Request ID: #{tracked._id.slice(-6).toUpperCase()} · {tracked.quantity || "Standard"} · {tracked.recurring || "One-time"}
                  </small>
                  {tracked.collectorName && (
                    <div style={{ marginTop: "4px", fontSize: ".86rem" }}>
                      Collector: <b>{tracked.collectorName}</b> {tracked.vehicleNo ? `(${tracked.vehicleNo})` : ""}
                      {tracked.collectedKg ? ` · Verified: ${tracked.collectedKg} kg` : ""}
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                  <h3>Tracking</h3>
                  <button type="button" className="btn ghost sm" onClick={() => setReceiptItem(tracked)}>
                    View / Print Receipt
                  </button>
                </div>
                {tracked.status === "Cancelled" ? (
                  <p className="muted">This request was cancelled.</p>
                ) : (
                  <ol className="steps">
                    {stepLabels.map((label, i) => (
                      <li key={label} className={i < stage ? "done" : i === stage ? "now" : ""}>
                        <b className="mk">{i < stage ? "✓" : i + 1}</b>
                        <div>{label}</div>
                      </li>
                    ))}
                  </ol>
                )}
                <div className="map" style={{ padding: "12px", textAlign: "center" }}>
                  <div>
                    <div>Dispatch Route: {tracked.zone}</div>
                    <small className="muted" style={{ fontWeight: 400 }}>
                      {tracked.notes ? `Collector note: ${tracked.notes}` : `Slot: ${tracked.slot}`}
                    </small>
                  </div>
                </div>
              </>
            ) : (
              <p className="muted">
                {loading ? "Loading bookings..." : "No bookings yet. Fill the form to create your first pickup request."}
              </p>
            )}
          </article>
        </div>
      </section>

      <section className="card">
        <div className="card-head" style={{ flexWrap: "wrap", gap: "10px" }}>
          <h2>All pickup requests ({visibleRequests.length})</h2>
          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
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
            <input
              type="search"
              placeholder="Filter requests..."
              value={searchFilter}
              onChange={(e) => {
                setSearchFilter(e.target.value);
                if (!e.target.value && urlQuery) setSearchParams({});
              }}
              style={{ width: "190px", padding: "6px 10px" }}
            />
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Resident</th>
                <th>Materials</th>
                <th>Date</th>
                <th>Zone</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {!loading && visibleRequests.length === 0 && (
                <tr>
                  <td colSpan="7">No pickup requests found.</td>
                </tr>
              )}
              {visibleRequests.map((r) => (
                <tr
                  key={r._id}
                  className={tracked?._id === r._id ? "row-selected" : ""}
                  onClick={() => setSelectedId(r._id)}
                  style={{ cursor: "pointer" }}
                >
                  <td>#{r._id.slice(-6).toUpperCase()}</td>
                  <td>{r.name}</td>
                  <td>{r.materials.map(cap).join(", ")}</td>
                  <td>{fmtDate(r.date)}</td>
                  <td>{r.zone}</td>
                  <td>
                    <span className={"badge " + badgeClass(r.status)}>{r.status}</span>
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="actions">
                      <button
                        className="btn ghost sm"
                        type="button"
                        onClick={() => setReceiptItem(r)}
                      >
                        Receipt
                      </button>
                      {r.status === "Pending" && (
                        <button
                          className="btn ghost sm"
                          type="button"
                          onClick={() => updateStatus(r._id, "On the way")}
                        >
                          Dispatch
                        </button>
                      )}
                      {r.status === "On the way" && (
                        <button
                          className="btn sm"
                          type="button"
                          onClick={() => updateStatus(r._id, "Completed")}
                        >
                          Complete
                        </button>
                      )}
                      {(r.status === "Pending" || r.status === "On the way") && (
                        <button
                          className="btn danger sm"
                          type="button"
                          onClick={() => updateStatus(r._id, "Cancelled")}
                        >
                          Cancel
                        </button>
                      )}
                      {(r.status === "Completed" || r.status === "Cancelled") && (
                        <button
                          className="btn danger sm"
                          type="button"
                          onClick={() => deleteRequest(r._id)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {toast.text && (
        <div className={`toast ${toast.type === "bad" ? "bad" : ""}`} role="status">
          {toast.text}
        </div>
      )}

      <ReceiptModal pickup={receiptItem} onClose={() => setReceiptItem(null)} />
    </>
  );
}
