const router = require("express").Router();
const store = require("../store");

router.get("/", async (req, res) => {
  try {
    res.json(await store.listRewardsData());
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/redeem", async (req, res) => {
  try {
    res.status(201).json(await store.redeemReward(req.body));
  } catch (e) {
    res.status(e.status || 400).json({ error: e.message });
  }
});

module.exports = router;
