const router = require("express").Router();
const store = require("../store");

router.get("/", async (req, res) => {
  try {
    res.json(await store.listCenters());
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/", async (req, res) => {
  try {
    res.status(201).json(await store.createCenter(req.body));
  } catch (e) {
    res.status(e.status || 400).json({ error: e.message });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    res.json(await store.updateCenterCapacity(req.params.id, req.body.capacityUsed));
  } catch (e) {
    res.status(e.status || 400).json({ error: e.message });
  }
});

module.exports = router;
