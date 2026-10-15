const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  getUsers,
  getUserById,
  createEmployee,
  updateEmployeeSkills,
  toggleUserStatus,
} = require("../controllers/userController");

router.get("/", protect, authorize("admin"), getUsers);
router.get("/:id", protect, authorize("admin"), getUserById);
router.post("/employee", protect, authorize("admin"), createEmployee);
router.patch("/:id/skills", protect, authorize("admin"), updateEmployeeSkills);
router.patch("/:id/status", protect, authorize("admin"), toggleUserStatus);

module.exports = router;