const router = require("express").Router();
const Category = require("../models/Category");
router.get("/", async (req, res) => {
  const q = req.query.q ? { name: new RegExp(req.query.q, "i") } : {};
  res.json(await Category.find(q));
});
module.exports = router;
