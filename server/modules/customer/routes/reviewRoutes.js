const express = require("express");
const {
  submitReview,
  getMyReviews,
  getReviewById,
  deleteReview,
  getApprovedReviews,
} = require("../controllers/reviewController");
const { protect, authorize } = require("../../../middleware/authMiddleware");

const router = express.Router();

router.get("/approved", getApprovedReviews);
router.post("/", protect, authorize("customer"), submitReview);
router.get("/my", protect, authorize("customer"), getMyReviews);
router.get("/:id", protect, authorize("customer"), getReviewById);
router.delete("/:id", protect, authorize("customer"), deleteReview);

module.exports = router;
