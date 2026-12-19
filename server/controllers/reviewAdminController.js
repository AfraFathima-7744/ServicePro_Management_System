const Review = require("../models/Review");
const asyncHandler = require("../utils/asyncHandler");
const logAction = require("../utils/logAction");

const STATUSES = ["pending", "approved", "rejected"];
const MAX_FEATURED = 6; // how many reviews the website showcase can hold

const fail = (res, code, message) => {
  res.status(code);
  throw new Error(message);
};

const checkId = (id, res) => {
  if (!/^[a-f\d]{24}$/i.test(String(id))) fail(res, 404, "Review not found");
};

const sameWord = (word) => new RegExp(`^${word}$`, "i");

const populateReview = (query) =>
  query
    .populate("customer", "firstName lastName email")
    .populate("employee", "firstName lastName")
    .populate("service", "name")
    .populate("booking", "bookingId");

// @route GET /api/admin/reviews?status=pending&rating=5
const listReviews = asyncHandler(async (req, res) => {
  const { status, rating } = req.query;
  const filter = {};
  if (STATUSES.includes(status)) filter.status = sameWord(status);

  const stars = Number(rating);
  if (Number.isInteger(stars) && stars >= 1 && stars <= 5) filter.rating = stars;

  const [reviews, groups] = await Promise.all([
    populateReview(Review.find(filter).sort({ createdAt: -1 }).limit(500)),
    Review.aggregate([
      {
        $group: {
          _id: { $toLower: "$status" },
          count: { $sum: 1 },
          avg: { $avg: "$rating" },
          featured: { $sum: { $cond: ["$featured", 1, 0] } },
        },
      },
    ]),
  ]);

  const by = Object.fromEntries(groups.map((g) => [g._id, g]));

  res.json({
    success: true,
    summary: {
      pending: by.pending?.count || 0,
      approved: by.approved?.count || 0,
      rejected: by.rejected?.count || 0,
      averageRating: by.approved ? Math.round(by.approved.avg * 10) / 10 : 0,
      featured: by.approved?.featured || 0,
    },
    data: reviews,
  });
});

// @route PATCH /api/admin/reviews/:id/status   body: { status, note? }
const setStatus = asyncHandler(async (req, res) => {
  checkId(req.params.id, res);

  const status = String(req.body.status || "").toLowerCase();
  if (!STATUSES.includes(status)) fail(res, 400, "Status must be pending, approved or rejected.");

  const note = String(req.body.note ?? "").trim();
  if (note.length > 300) fail(res, 400, "The note must be 300 characters or fewer.");

  const before = await Review.findById(req.params.id).select("status");
  if (!before) fail(res, 404, "Review not found");

  const update = {
    status,
    reviewedAt: new Date(),
    moderatedBy: req.user._id,
    moderationNote: status === "rejected" ? note : "",
  };
  // only approved reviews can sit in the website showcase
  if (status !== "approved") update.featured = false;

  const review = await populateReview(
    Review.findByIdAndUpdate(req.params.id, { $set: update }, { new: true })
  );

  await logAction({
    user: req.user._id,
    module: "Review",
    recordId: review._id,
    action: `Review ${status}`,
    oldValue: String(before.status),
    newValue: status,
  });

  res.json({ success: true, data: review });
});

// @route PATCH /api/admin/reviews/:id/feature   body: { featured: true | false }
const setFeatured = asyncHandler(async (req, res) => {
  checkId(req.params.id, res);

  const review = await Review.findById(req.params.id).select("status featured");
  if (!review) fail(res, 404, "Review not found");
  if (String(review.status).toLowerCase() !== "approved") {
    fail(res, 400, "Only approved reviews can be featured on the website.");
  }

  const featured = req.body.featured === true || req.body.featured === "true";

  if (featured && !review.featured) {
    const count = await Review.countDocuments({ status: sameWord("approved"), featured: true });
    if (count >= MAX_FEATURED) {
      fail(res, 400, `The showcase holds ${MAX_FEATURED} reviews. Remove one before adding another.`);
    }
  }

  await Review.updateOne({ _id: review._id }, { $set: { featured } });

  await logAction({
    user: req.user._id,
    module: "Review",
    recordId: review._id,
    action: featured ? "Review featured" : "Review removed from showcase",
    oldValue: String(!!review.featured),
    newValue: String(featured),
  });

  res.json({ success: true, data: { _id: review._id, featured } });
});

module.exports = { listReviews, setStatus, setFeatured };