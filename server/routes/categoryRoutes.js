const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  getCategories,
  getAllCategoriesAdmin,
  createCategory,
  updateCategory,
} = require("../controllers/categoryController");

router.get("/", getCategories); // public
router.get("/admin/all", protect, authorize("admin"), getAllCategoriesAdmin);
router.post("/admin", protect, authorize("admin"), createCategory);
router.put("/admin/:id", protect, authorize("admin"), updateCategory);

module.exports = router;