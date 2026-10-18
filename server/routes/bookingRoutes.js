const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const { getBookings, getBookingById } = require("../controllers/bookingController");

router.get("/", protect, authorize("admin"), getBookings);
router.get("/:id", protect, authorize("admin"), getBookingById);

module.exports = router;