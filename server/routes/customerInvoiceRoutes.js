const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const { getMyInvoices, getInvoiceForViewer } = require("../controllers/customerInvoiceController");

router.get("/my", protect, authorize("customer"), getMyInvoices);
router.get("/:id", protect, authorize("customer", "admin"), getInvoiceForViewer);

module.exports = router;