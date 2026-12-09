const router = require("express").Router();
const store = require("../store");

router.post("/", async (req, res) => {
  try {
    res.status(201).json(await store.createPickup(req.body));
  } catch (e) {
    res.status(e.status || 400).json({ error: e.message });
  }
});

router.get("/", async (req, res) => {
  try {
    res.json(await store.listPickups({ status: req.query.status, q: req.query.q }));
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    res.json(await store.updatePickup(req.params.id, req.body));
  } catch (e) {
    res.status(e.status || 400).json({ error: e.message });
  }
});

router.patch("/:id/status", async (req, res) => {
  try {
    res.json(await store.updatePickupStatus(req.params.id, req.body.status));
  } catch (e) {
    res.status(e.status || 400).json({ error: e.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    res.json(await store.deletePickup(req.params.id));
  } catch (e) {
    res.status(e.status || 400).json({ error: e.message });
  }
});

module.exports = router;
