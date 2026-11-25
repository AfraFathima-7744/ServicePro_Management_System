const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const { getBookingProgress, getProgressPhoto, getDeclinedJobs, } = require("../controllers/bookingController");

router.get("/declined", protect, authorize("admin"), getDeclinedJobs);
router.get("/:id/photo/:photoId", protect, authorize("admin"), getProgressPhoto);
router.get("/:id", protect, authorize("admin"), getBookingProgress);

module.exports = router;