const express = require("express");
const { protect, authorize } = require("../../../middleware/authMiddleware");
const { getMyInvoices, getInvoiceById } = require("../controllers/invoiceController");

const router = express.Router();

router.get("/my", protect, authorize("customer"), getMyInvoices);
router.get("/:id", protect, authorize("customer"), getInvoiceById);

module.exports = router;