const express = require("express");

const {
  protect,
  authorize,
} = require("../../../middleware/authMiddleware");

const {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getAllBookings,
  updateBookingStatus,
  customerSignOff,
  getEmployeePhoto,
} = require("../controllers/bookingController");

const router = express.Router();

// ==========================================
// SPECIFIC PATHS FIRST (prevent shadowing by /:id)
// ==========================================

// Technician profile photo (streamed for <img> rendering)
router.get("/employee-photo/:employeeId", getEmployeePhoto);

// Customer — list own bookings
router.get(
  "/my",
  protect,
  authorize("customer"),
  getMyBookings
);

// Customer — create booking
router.post(
  "/",
  protect,
  authorize("customer"),
  createBooking
);

// Admin — list all bookings  (GET / must come AFTER GET /my)
router.get(
  "/",
  protect,
  authorize("admin"),
  getAllBookings
);

// ==========================================
// WILDCARD PATHS LAST
// ==========================================

// Customer — booking detail
router.get(
  "/:id",
  protect,
  authorize("customer"),
  getBookingById
);

// Customer — cancel
router.patch(
  "/:id/cancel",
  protect,
  authorize("customer"),
  cancelBooking
);

// Customer — sign-off
router.patch(
  "/:id/sign-off",
  protect,
  authorize("customer"),
  customerSignOff
);

// Admin — update status
router.patch(
  "/:id/status",
  protect,
  authorize("admin"),
  updateBookingStatus
);


module.exports = router;