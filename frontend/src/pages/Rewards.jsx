import { useEffect, useState } from "react";
import api from "../api";
import { useProfile } from "../profile.jsx";
import { fmtDate } from "../utils/impact.js";

export default function Rewards() {
  const { profile } = useProfile();
  const [data, setData] = useState({
    catalog: [],
    totalEarned: 0,
    totalSpent: 0,
    availablePoints: 0,
    redemptions: [],
  });
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [copiedCode, setCopiedCode] = useState("");
  const [showCert, setShowCert] = useState(false);

  async function load() {
    try {
      const res = await api.get("/rewards");
      setData(res.data);
    } catch (err) {
      setMsg({ type: "bad", text: err.response?.data?.error || "Could not load rewards." });
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function redeem(reward) {
    setMsg({ type: "", text: "" });
    try {
      const res = await api.post("/rewards/redeem", {
        residentName: profile.name?.trim() || "Resident",
        rewardId: reward.id,
      });
      setMsg({
        type: "ok",
        text: `Redeemed "${reward.title}"! Voucher Code: ${res.data.voucherCode}`,
      });
      await load();
    } catch (err) {
      setMsg({ type: "bad", text: err.response?.data?.error || "Could not redeem reward." });
    }
  }

  function copyCode(code) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(""), 2000);
  }

  const residentName = profile.name?.trim() || "EcoTrack Resident";

  return (
    <>
      <div className="page-head">
        <div>
          <h1>EcoRewards &amp; Green Certificates</h1>
          <p>Earn EcoPoints from every completed pickup and redeem civic vouchers or eco-kits.</p>
        </div>
        <button type="button" className="btn ghost" onClick={() => setShowCert(true)}>
          View Green Certificate
        </button>
      </div>

      {msg.text && <p className={`tip ${msg.type === "bad" ? "bad" : ""}`}>{msg.text}</p>}

      <section className="grid g3">
        <article className="card stat">
          <span className="stat-icon">🏆</span>
          <div>
            <small>Available EcoPoints</small>
            <b>{data.availablePoints}</b>
            <span className="trend">Ready to redeem</span>
          </div>
        </article>
        <article className="card stat">
          <span className="stat-icon info">♻</span>
          <div>
            <small>Lifetime Earned</small>
            <b>{data.totalEarned}</b>
            <span className="trend">50+ pts per completed pickup</span>
          </div>
        </article>
        <article className="card stat">
          <span className="stat-icon warn">🎁</span>
          <div>
            <small>Points Redeemed</small>
            <b>{data.totalSpent}</b>
            <span className="trend">{data.redemptions.length} voucher(s) claimed</span>
          </div>
        </article>
      </section>

      <h2 style={{ marginBottom: "12px" }}>Available Rewards Catalog</h2>
      <section className="grid g2">
        {data.catalog.map((item) => {
          const canAfford = data.availablePoints >= item.pointsCost;
          return (
            <article className="card" key={item.id}>
              <div className="card-head">
                <h2>{item.title}</h2>
                <span className={`badge ${canAfford ? "" : "warn"}`}>{item.pointsCost} pts</span>
              </div>
              <p style={{ marginBottom: "14px" }}>{item.desc}</p>
              <button
                type="button"
                className="btn sm"
                disabled={!canAfford}
                onClick={() => redeem(item)}
              >
                {canAfford ? "Redeem Voucher" : `Need ${item.pointsCost - data.availablePoints} more pts`}
              </button>
            </article>
          );
        })}
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Your Redeemed Vouchers ({data.redemptions.length})</h2>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Voucher Code</th>
                <th>Reward</th>
                <th>Resident</th>
                <th>Points</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.redemptions.length === 0 ? (
                <tr>
                  <td colSpan="6">No vouchers redeemed yet. Complete pickups to earn EcoPoints!</td>
                </tr>
              ) : (
                data.redemptions.map((r) => (
                  <tr key={r._id}>
                    <td><b>{r.voucherCode}</b></td>
                    <td>{r.rewardTitle}</td>
                    <td>{r.residentName}</td>
                    <td>-{r.pointsCost} pts</td>
                    <td>{fmtDate(r.createdAt)}</td>
                    <td>
                      <button type="button" className="btn ghost sm" onClick={() => copyCode(r.voucherCode)}>
                        {copiedCode === r.voucherCode ? "Copied!" : "Copy Code"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showCert && (
        <div className="modal-backdrop print-host" role="dialog" aria-modal="true" aria-label="Green Citizen Certificate">
          <div className="card modal-card receipt-card">
            <div className="card-head no-print">
              <h2>Green Citizen Certificate</h2>
              <button type="button" className="btn ghost sm" onClick={() => setShowCert(false)}>Close</button>
            </div>
            <div className="cert-box">
              <div className="muted" style={{ fontSize: ".85rem", letterSpacing: ".08em", textTransform: "uppercase" }}>
                EcoTrack Municipal Sustainability Award
              </div>
              <h2 style={{ fontSize: "1.6rem", color: "var(--g900)", margin: "10px 0" }}>
                Certificate of Green Contribution
              </h2>
              <p>Proudly presented to</p>
              <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "var(--g700)", margin: "8px 0" }}>
                {residentName}
              </div>
              <p style={{ maxWidth: "440px", margin: "0 auto 14px" }}>
                For active participation in source waste segregation and doorstep recycling in{" "}
                <strong>{profile.zone || "Municipal Zone"}</strong>, earning{" "}
                <strong>{data.totalEarned} EcoPoints</strong>.
              </p>
              <small className="muted">Issued on {fmtDate(new Date())} · Verified Digital Certificate</small>
            </div>
            <div className="no-print" style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "16px" }}>
              <button type="button" className="btn ghost" onClick={() => setShowCert(false)}>Close</button>
              <button type="button" className="btn" onClick={() => window.print()}>Print / Save PDF</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
