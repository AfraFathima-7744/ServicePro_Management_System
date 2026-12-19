const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const { getMyBookings, getBookingForViewer } = require("../controllers/customerBookingController");

router.get("/my", protect, authorize("customer"), getMyBookings);
router.get("/:id", protect, authorize("customer", "admin"), getBookingForViewer);

module.exports = router;