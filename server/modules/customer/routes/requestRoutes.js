const express = require("express");

const {
  createRequest,
  getMyRequests,
  getRequestById,
  updateRequest,
  cancelRequest,
  getAllRequests,
  getAdminRequestById,
  updateRequestStatus,
} = require("../controllers/requestController");

const {
  protect,
  authorize,
} = require("../../../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const handleUpload = (req, res, next) => {
  upload.array("photos", 5)(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || "Failed to process photo upload.",
      });
    }
    next();
  });
};

const router = express.Router();

router.post(
  "/",
  protect,
  authorize("customer"),
  handleUpload,
  createRequest
);

router.get(
  "/my",
  protect,
  authorize("customer"),
  getMyRequests
);

router.get(
  "/",
  protect,
  authorize("admin"),
  getAllRequests
);

router.get(
  "/admin/:id",
  protect,
  authorize("admin"),
  getAdminRequestById
);

router.patch(
  "/:id/status",
  protect,
  authorize("admin"),
  updateRequestStatus
);

router.patch(
  "/:id/cancel",
  protect,
  authorize("customer"),
  cancelRequest
);

router.get(
  "/:id",
  protect,
  authorize("customer"),
  getRequestById
);

router.put(
  "/:id",
  protect,
  authorize("customer"),
  handleUpload,
  updateRequest
);

router.patch(
  "/:id",
  protect,
  authorize("customer"),
  handleUpload,
  updateRequest
);

module.exports = router;