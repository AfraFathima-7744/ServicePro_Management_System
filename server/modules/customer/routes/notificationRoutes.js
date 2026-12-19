const express = require("express");
const {
  getMyNotifications,
  markNotificationRead,
  markNotificationsReadByActivity,
  markAllNotificationsRead,
  dismissNotification,
  clearSeenNotifications,
} = require("../controllers/notificationController");
const { protect, authorize } = require("../../../middleware/authMiddleware");

const router = express.Router();

router.get("/my", protect, authorize("customer"), getMyNotifications);
router.patch("/read-all", protect, authorize("customer"), markAllNotificationsRead);
router.patch("/read-by-activity", protect, authorize("customer"), markNotificationsReadByActivity);
router.patch("/:id/read", protect, authorize("customer"), markNotificationRead);
router.delete("/seen", protect, authorize("customer"), clearSeenNotifications);
router.delete("/:id", protect, authorize("customer"), dismissNotification);

module.exports = router;
