const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  getTemplates,
  getTemplateByCategory,
  createTemplate,
  updateTemplate,
} = require("../controllers/checklistTemplateController");

router.get("/", protect, authorize("admin"), getTemplates);
router.get("/category/:categoryId", protect, authorize("admin"), getTemplateByCategory);
router.post("/", protect, authorize("admin"), createTemplate);
router.put("/:id", protect, authorize("admin"), updateTemplate);

module.exports = router;