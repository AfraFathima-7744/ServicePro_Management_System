const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const { getInvoices, getInvoiceById, recordPayment } = require("../controllers/invoiceController");

router.get("/", protect, authorize("admin"), getInvoices);
router.get("/:id", protect, authorize("admin"), getInvoiceById);
router.post("/:id/payments", protect, authorize("admin"), recordPayment);

module.exports = router;