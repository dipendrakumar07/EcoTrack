const router = require("express").Router();
const Center = require("../models/Center");
router.get("/", async (req, res) => res.json(await Center.find()));
module.exports = router;
