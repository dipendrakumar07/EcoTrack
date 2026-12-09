import { badgeClass, cap, fmtDate, QTY_KG } from "../utils/impact.js";
import { downloadICS } from "../utils/geo.js";

export default function ReceiptModal({ pickup, onClose }) {
  if (!pickup) return null;

  const shortId = pickup._id.slice(-6).toUpperCase();
  const estKg = QTY_KG[pickup.quantity] || 5;
  const estPts = 50 + (pickup.materials?.length || 1) * 15;

  return (
    <div className="modal-backdrop print-host" role="dialog" aria-modal="true" aria-label="Pickup Receipt">
      <div className="card modal-card receipt-card">
        <div className="card-head no-print">
          <h2>EcoTrack Pickup Receipt</h2>
          <button type="button" className="btn ghost sm" onClick={onClose}>Close</button>
        </div>

        <div className="receipt-box">
          <div className="receipt-top">
            <div>
              <strong style={{ fontSize: "1.15rem", color: "var(--g900)" }}>EcoTrack Municipal Waste Services</strong>
              <div className="muted" style={{ fontSize: ".85rem" }}>Official Doorstep Collection Receipt</div>
            </div>
            <span className={"badge " + badgeClass(pickup.status)}>{pickup.status}</span>
          </div>

          <hr className="receipt-hr" />

          <div className="receipt-grid">
            <div><small className="muted">Request ID</small><b>#{shortId}</b></div>
            <div><small className="muted">Scheduled Date &amp; Slot</small><b>{fmtDate(pickup.date)} · {pickup.slot || "Flexible"}</b></div>
            <div><small className="muted">Resident Name</small><b>{pickup.name}</b></div>
            <div><small className="muted">Phone Number</small><b>{pickup.phone}</b></div>
            <div style={{ gridColumn: "1 / -1" }}><small className="muted">Pickup Address &amp; Zone</small><b>{pickup.address}, {pickup.zone}</b></div>
            <div><small className="muted">Waste Materials</small><b>{(pickup.materials || []).map(cap).join(", ") || "Mixed"}</b></div>
            <div><small className="muted">Approx. / Verified Weight</small><b>{pickup.collectedKg ? `${pickup.collectedKg} kg (Verified)` : pickup.quantity || `~${estKg} kg`}</b></div>
            <div><small className="muted">Frequency</small><b>{pickup.recurring || "One-time"}</b></div>
            <div><small className="muted">Assigned Collector</small><b>{pickup.collectorName ? `${pickup.collectorName}${pickup.vehicleNo ? ` (${pickup.vehicleNo})` : ""}` : "Pending Assignment"}</b></div>
            {pickup.notes && (
              <div style={{ gridColumn: "1 / -1" }}><small className="muted">Collector Notes</small><b>{pickup.notes}</b></div>
            )}
          </div>

          <hr className="receipt-hr" />

          <div className="receipt-foot">
            <span>{pickup.status === "Completed" ? `Earned: +${estPts} EcoPoints` : `Potential Reward: +${estPts} EcoPoints on completion`}</span>
            <small className="muted">Verified Digital Record</small>
          </div>
        </div>

        <div className="no-print" style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "16px", flexWrap: "wrap" }}>
          <button type="button" className="btn ghost" onClick={() => downloadICS(pickup)}>Add to Calendar (.ics)</button>
          <button type="button" className="btn ghost" onClick={onClose}>Close</button>
          <button type="button" className="btn" onClick={() => window.print()}>Print / Save PDF</button>
        </div>
      </div>
    </div>
  );
}
