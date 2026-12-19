const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  createQuotation,
  updateQuotation,
  sendQuotation,
  getQuotations,
  getQuotationById,
} = require("../controllers/quotationController");

router.get("/", protect, authorize("admin"), getQuotations);
router.get("/:id", protect, authorize("admin"), getQuotationById);
router.post("/", protect, authorize("admin"), createQuotation);
router.put("/:id", protect, authorize("admin"), updateQuotation);
router.patch("/:id/send", protect, authorize("admin"), sendQuotation);

module.exports = router;