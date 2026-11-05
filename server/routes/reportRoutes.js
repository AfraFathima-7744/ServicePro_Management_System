const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const { getDashboard, getReport } = require("../controllers/reportController");

router.get("/dashboard", protect, authorize("admin"), getDashboard);
router.get("/:type", protect, authorize("admin"), getReport);

module.exports = router;