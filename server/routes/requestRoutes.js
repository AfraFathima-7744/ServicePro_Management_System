const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const { getRequests, getRequestById, updateRequestStatus } = require("../controllers/requestController");

router.get("/", protect, authorize("admin"), getRequests);
router.get("/:id", protect, authorize("admin"), getRequestById);
router.patch("/:id/status", protect, authorize("admin"), updateRequestStatus);

module.exports = router;