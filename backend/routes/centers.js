const router = require("express").Router();
const store = require("../store");

router.get("/", async (req, res) => {
  try {
    res.json(await store.listCenters());
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
