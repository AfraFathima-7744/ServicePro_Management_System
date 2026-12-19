const express = require("express");

const {
  createQuotation,
  getAllQuotations,
  getMyQuotations,
  getQuotationById,
  updateQuotation,
  deleteQuotation,
  acceptQuotation,
  rejectQuotation,
} = require("../controllers/quotationController");

const {
  protect,
  authorize,
} = require("../../../middleware/authMiddleware");

const router = express.Router();

/*
|--------------------------------------------------------------------------
| Customer routes
|--------------------------------------------------------------------------
*/

router.get(
  "/my",
  protect,
  authorize("customer"),
  getMyQuotations
);

router.patch(
  "/:id/accept",
  protect,
  authorize("customer"),
  acceptQuotation
);

router.patch(
  "/:id/reject",
  protect,
  authorize("customer"),
  rejectQuotation
);

/*
|--------------------------------------------------------------------------
| Admin routes
|--------------------------------------------------------------------------
*/

router.post(
  "/",
  protect,
  authorize("admin"),
  createQuotation
);

router.get(
  "/",
  protect,
  authorize("admin"),
  getAllQuotations
);

router.put(
  "/:id",
  protect,
  authorize("admin"),
  updateQuotation
);

router.delete(
  "/:id",
  protect,
  authorize("admin"),
  deleteQuotation
);

/*
|--------------------------------------------------------------------------
| Customer quotation details
|--------------------------------------------------------------------------
*/

router.get(
  "/:id",
  protect,
  authorize("customer"),
  getQuotationById
);

module.exports = router;