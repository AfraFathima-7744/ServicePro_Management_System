const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const { getCompanyContact } = require("../controllers/companyController");

router.get("/contact", protect, authorize("admin"), getCompanyContact);

module.exports = router;