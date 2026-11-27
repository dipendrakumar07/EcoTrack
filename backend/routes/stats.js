const router = require("express").Router();
const Pickup = require("../models/Pickup");
router.get("/", async (req, res) => {
  const [total, pending, completed, byMaterial, byZone] = await Promise.all([
    Pickup.countDocuments(),
    Pickup.countDocuments({ status: "Pending" }),
    Pickup.countDocuments({ status: "Completed" }),
    Pickup.aggregate([{ $unwind: "$materials" }, { $group: { _id: "$materials", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Pickup.aggregate([{ $group: { _id: "$zone", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
  ]);
  res.json({ total, pending, completed, byMaterial, byZone });
});
module.exports = router;
