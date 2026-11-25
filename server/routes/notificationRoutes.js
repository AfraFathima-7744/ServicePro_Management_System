const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const { getNotifications, markRead, markAllRead } = require("../controllers/notificationController");

router.get("/", protect, authorize("admin"), getNotifications);
router.patch("/read-all", protect, authorize("admin"), markAllRead);
router.patch("/:id/read", protect, authorize("admin"), markRead);

module.exports = router;