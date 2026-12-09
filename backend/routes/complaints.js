const router = require("express").Router();
const store = require("../store");

router.get("/", async (req, res) => {
  try {
    res.json(await store.listComplaints({ status: req.query.status }));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/", async (req, res) => {
  try {
    res.status(201).json(await store.createComplaint(req.body));
  } catch (e) {
    res.status(e.status || 400).json({ error: e.message });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    res.json(await store.updateComplaint(req.params.id, req.body));
  } catch (e) {
    res.status(e.status || 400).json({ error: e.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    res.json(await store.deleteComplaint(req.params.id));
  } catch (e) {
    res.status(e.status || 400).json({ error: e.message });
  }
});

module.exports = router;
