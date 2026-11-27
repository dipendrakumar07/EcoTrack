const router = require("express").Router();
const Pickup = require("../models/Pickup");

router.post("/", async (req, res) => {
  try { res.status(201).json(await Pickup.create(req.body)); }
  catch (e) { res.status(400).json({ error: e.message }); }
});
router.get("/", async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  res.json(await Pickup.find(filter).sort({ createdAt: -1 }));
});
router.patch("/:id/status", async (req, res) => {
  try {
    const p = await Pickup.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
    if (!p) return res.status(404).json({ error: "Not found" });
    res.json(p);
  } catch (e) { res.status(400).json({ error: e.message }); }
});
router.delete("/:id", async (req, res) => {
  await Pickup.findByIdAndDelete(req.params.id);
  res.json({ deleted: true });
});
module.exports = router;
