const router = require("express").Router();
const store = require("../store");

router.get("/", async (req, res) => {
  try {
    res.json(await store.listCategories({ q: req.query.q, tag: req.query.tag }));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
