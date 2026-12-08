export const QTY_KG = {
  "Under 5 kg": 3,
  "5–20 kg": 12,
  "20–50 kg": 35,
  "Over 50 kg": 60,
};

export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const badgeClass = (status) =>
  status === "Completed" ? "" : status === "Pending" ? "warn" : status === "Cancelled" ? "bad" : "info";

export function calcImpact(pickups = []) {
  const completed = pickups.filter((p) => p.status === "Completed");
  let kgDiverted = 0;
  let ecoPoints = 0;

  for (const p of completed) {
    kgDiverted += QTY_KG[p.quantity] || 5;
    ecoPoints += 50 + (p.materials?.length || 1) * 15;
  }

  const co2SavedKg = Number((kgDiverted * 1.45).toFixed(1));
  const rank =
    ecoPoints >= 500
      ? "Zero-Waste Hero"
      : ecoPoints >= 250
      ? "Eco Champion"
      : ecoPoints >= 100
      ? "Green Guardian"
      : "Eco Starter";

  return {
    completedCount: completed.length,
    ecoPoints,
    kgDiverted,
    co2SavedKg,
    rank,
  };
}
