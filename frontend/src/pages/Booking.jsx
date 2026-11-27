import { useState, useEffect } from "react";
import api from "../api";

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const badgeClass = (status) =>
  status === "Completed" ? "" : status === "Pending" ? "warn" : status === "Cancelled" ? "bad" : "info";
const stageOf = { Pending: 1, "On the way": 2, Completed: 4 };
const stepLabels = ["Request received", "Collector assigned", "On the way", "Picked up"];

export default function Booking() {
  const [msg, setMsg] = useState("");
  const [requests, setRequests] = useState([]);

  async function loadRequests() {
    try {
      const res = await api.get("/pickups");
      setRequests(res.data);
    } catch (err) {
      setMsg("Could not load requests. Is the backend running?");
    }
  }
  useEffect(() => {
    loadRequests();
  }, []);

  async function cancelRequest(id) {
    await api.patch(`/pickups/${id}/status`, { status: "Cancelled" });
    loadRequests();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());
    data.materials = fd.getAll("materials");
    try {
      const res = await api.post("/pickups", data);
      setMsg("Booking saved! Request ID: " + res.data._id.slice(-6).toUpperCase());
      form.reset();
      loadRequests();
    } catch (err) {
      setMsg("Could not save the booking. Is the backend running?");
    }
  }

  const latest = requests[0];
  const stage = latest ? (stageOf[latest.status] ?? -1) : -1;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Pickup Booking & Tracking</h1>
          <p>Schedule a collection and follow it from request to pickup.</p>
        </div>
      </div>

      <section className="grid g21">
        <article className="card">
          <div className="card-head">
            <h2>New pickup request</h2>
          </div>
          <form onSubmit={handleSubmit}>
            {msg && <p className="tip">{msg}</p>}
            <div className="form-grid">
              <fieldset className="field full">
                <legend>Waste materials</legend>
                <div className="checks">
                  <label>
                    <input type="checkbox" name="materials" value="organic" /> Organic
                  </label>
                  <label>
                    <input type="checkbox" name="materials" value="plastic" /> Plastic
                  </label>
                  <label>
                    <input type="checkbox" name="materials" value="paper" /> Paper
                  </label>
                  <label>
                    <input type="checkbox" name="materials" value="glass" /> Glass
                  </label>
                  <label>
                    <input type="checkbox" name="materials" value="electronic" /> Electronic
                  </label>
                </div>
              </fieldset>

              <div className="field">
                <label htmlFor="name">Full name</label>
                <input id="name" name="name" type="text" placeholder="Anita Mehta" required />
              </div>
              <div className="field">
                <label htmlFor="phone">Phone number</label>
                <input id="phone" name="phone" type="tel" placeholder="+91 98765 43210" required />
              </div>
              <div className="field full">
                <label htmlFor="address">Pickup address</label>
                <input id="address" name="address" type="text" placeholder="Flat, building, street" required />
              </div>
              <div className="field">
                <label htmlFor="zone">Zone</label>
                <select id="zone" name="zone" required>
                  <option value="">Select zone</option>
                  <option>Zone A – Andheri</option>
                  <option>Zone B – Bandra</option>
                  <option>Zone C – Borivali</option>
                  <option>Zone D – Dadar</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="qty">Approx. quantity</label>
                <select id="qty" name="quantity">
                  <option>Under 5 kg</option>
                  <option>5–20 kg</option>
                  <option>20–50 kg</option>
                  <option>Over 50 kg</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="date">Preferred date</label>
                <input id="date" name="date" type="date" required />
              </div>
              <div className="field">
                <label htmlFor="slot">Time slot</label>
                <select id="slot" name="slot">
                  <option>7–9 am</option>
                  <option>9–12 pm</option>
                  <option>12–3 pm</option>
                  <option>3–6 pm</option>
                </select>
              </div>
              <div className="field full">
                <label htmlFor="notes">Notes for the collector</label>
                <textarea id="notes" name="notes" rows="3" placeholder="Gate code, bins location…"></textarea>
              </div>
            </div>
            <p style={{ marginTop: "18px" }}>
              <button className="btn" type="submit">Confirm booking</button>{" "}
              <button className="btn ghost" type="reset">Clear form</button>
            </p>
          </form>
        </article>

        <div>
          <article className="card" style={{ marginBottom: "18px" }}>
            <div className="card-head">
              <h2>Latest booking</h2>
              {latest && <span className={"badge " + badgeClass(latest.status)}>{latest.status}</span>}
            </div>
            {latest ? (
              <>
                <div className="confirm">
                  <b>{latest.materials.map(cap).join(", ") || "No material selected"}</b>
                  {" · "}
                  {fmtDate(latest.date)}, {latest.slot}
                  <br />
                  {latest.address}, {latest.zone}
                  <br />
                  <small className="muted">Request ID: {latest._id.slice(-6).toUpperCase()}</small>
                </div>
                <h3 style={{ marginBottom: "12px" }}>Tracking</h3>
                {latest.status === "Cancelled" ? (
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
                <div className="map">Live map placeholder</div>
              </>
            ) : (
              <p className="muted">No bookings yet. Fill the form to create your first pickup request.</p>
            )}
          </article>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Your open requests</h2>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Materials</th>
                <th>Date</th>
                <th>Zone</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.length === 0 && (
                <tr>
                  <td colSpan="6">No requests found.</td>
                </tr>
              )}
              {requests.map((r) => (
                <tr key={r._id}>
                  <td>{r._id.slice(-6).toUpperCase()}</td>
                  <td>{r.materials.map(cap).join(", ")}</td>
                  <td>{fmtDate(r.date)}</td>
                  <td>{r.zone}</td>
                  <td>
                    <span className={"badge " + badgeClass(r.status)}>{r.status}</span>
                  </td>
                  <td>
                    <button
                      className="btn ghost sm"
                      disabled={r.status === "Completed" || r.status === "Cancelled"}
                      onClick={() => cancelRequest(r._id)}
                    >
                      Cancel
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
