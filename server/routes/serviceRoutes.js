const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  getServices,
  getServiceCategories,
  getServiceById,
  getServicesAdmin,
  createService,
  updateService,
  toggleServiceStatus,
} = require("../controllers/serviceController");

router.get("/", getServices); // public
router.get("/admin/all", protect, authorize("admin"), getServicesAdmin);
router.get("/categories", getServiceCategories); // public
router.get("/:id", getServiceById); // public
router.post("/admin", protect, authorize("admin"), createService);
router.put("/admin/:id", protect, authorize("admin"), updateService);
router.patch("/admin/:id/status", protect, authorize("admin"), toggleServiceStatus);

module.exports = router;