const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const { getInvoices, getInvoiceById } = require("../controllers/invoiceController");

router.get("/", protect, authorize("admin"), getInvoices);
router.get("/:id", protect, authorize("admin"), getInvoiceById);

module.exports = router;