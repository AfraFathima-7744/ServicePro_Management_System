const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const { getBookings, getBookingById } = require("../controllers/bookingController");
const { scheduleBooking, assignEmployee } = require("../controllers/schedulingController");
const { reassignEmployee, cancelBooking, overrideStatus } = require("../controllers/bookingAdminController");

router.patch("/:id/reassign", protect, authorize("admin"), reassignEmployee);
router.patch("/:id/cancel", protect, authorize("admin"), cancelBooking);
router.patch("/:id/status", protect, authorize("admin"), overrideStatus);
router.patch("/:id/schedule", protect, authorize("admin"), scheduleBooking);
router.patch("/:id/assign", protect, authorize("admin"), assignEmployee);
router.get("/", protect, authorize("admin"), getBookings);
router.get("/:id", protect, authorize("admin"), getBookingById);

module.exports = router;