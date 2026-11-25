const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  listRegistrations,
  getRegistrationImage,
  approveRegistration,
  rejectRegistration,
} = require("../controllers/registrationAdminController");

router.use(protect, authorize("admin"));

router.get("/", listRegistrations);
router.get("/:id/image/:kind", getRegistrationImage);
router.patch("/:id/approve", approveRegistration);
router.patch("/:id/reject", rejectRegistration);

module.exports = router;