const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const { listReviews, setStatus, setFeatured } = require("../controllers/reviewAdminController");

router.use(protect, authorize("admin"));

router.get("/", listReviews);
router.patch("/:id/status", setStatus);
router.patch("/:id/feature", setFeatured);

module.exports = router;