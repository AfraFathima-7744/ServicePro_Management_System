const mongoose = require("mongoose");
const Review = require("../../../models/Review");
const Booking = require("../../../models/Booking");
const {
  buildEmployeeProfileMap,
  formatEmployeeProfileSummary,
} = require("../utils/employeeHelper");
const { isCompletedStatus } = require("../utils/domainHelpers");
const {
  markActivityNotificationsRead,
} = require("./notificationController");

const populateReview = (query) =>
  query
    .populate("customer", "firstName lastName email")
    .populate("employee", "firstName lastName email phone skills createdAt")
    .populate({
      path: "service",
      select: "name category price duration",
      populate: { path: "category", select: "name" },
    })
    .populate({
      path: "booking",
      select:
        "bookingId status preferredDate preferredTime address completedAt serviceCompletedAt service employee",
      populate: [
        {
          path: "service",
          select: "name category price duration",
          populate: { path: "category", select: "name" },
        },
        {
          path: "employee",
          select: "firstName lastName email phone skills createdAt",
        },
      ],
    });

const enrichReviewsWithEmployee = async (reviewDocs = []) => {
  if (!Array.isArray(reviewDocs) || reviewDocs.length === 0) return [];

  const rawEmployees = reviewDocs
    .map((rev) => rev.employee || rev.booking?.employee)
    .filter(Boolean);

  const employeeContext = await buildEmployeeProfileMap(rawEmployees);

  return reviewDocs.map((doc) => {
    const raw = doc.toObject ? doc.toObject() : { ...doc };
    const rawEmployee = raw.employee || raw.booking?.employee || null;
    const resolvedEmployee = formatEmployeeProfileSummary(
      rawEmployee,
      employeeContext
    );
    const resolvedService = raw.service || raw.booking?.service || null;

    return {
      ...raw,
      service: resolvedService,
      employee: resolvedEmployee || rawEmployee || null,
    };
  });
};

const formatPublicReview = (review) => ({
  _id: review._id,
  rating: review.rating,
  comment: review.comment,
  customerName: review.customer
    ? `${review.customer.firstName || ""} ${review.customer.lastName || ""}`.trim() || "Verified Customer"
    : "Verified Customer",
  serviceName: review.service?.name || "Verified Service",
  featured: Boolean(review.featured),
  createdAt: review.createdAt,
});

const submitReview = async (req, res) => {
  try {
    const { bookingId, rating, comment } = req.body || {};

    if (!bookingId || rating === undefined || rating === null || !comment) {
      return res.status(400).json({
        success: false,
        message: "Booking, rating and comment are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    const numericRating = Number(rating);

    if (
      !Number.isFinite(numericRating) ||
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Rating must be a whole number between 1 and 5.",
      });
    }

    if (typeof comment !== "string") {
      return res.status(400).json({
        success: false,
        message: "Review comment must be text.",
      });
    }

    const trimmedComment = comment.trim();

    if (trimmedComment.length < 10) {
      return res.status(400).json({
        success: false,
        message: "Review must contain at least 10 characters.",
      });
    }

    if (trimmedComment.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Review comment cannot exceed 1000 characters.",
      });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      customer: req.user._id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    if (!isCompletedStatus(booking.status)) {
      return res.status(400).json({
        success: false,
        message: "Reviews can only be submitted after service completion.",
      });
    }

    const bookingServiceId = booking.service?._id || booking.service;
    const existing = await Review.findOne({
      $or: [
        { booking: bookingId },
        ...(bookingServiceId
          ? [{ customer: req.user._id, service: bookingServiceId }]
          : []),
      ],
    })
      .populate("service", "name")
      .lean();

    if (existing) {
      const sameBooking = String(existing.booking) === String(bookingId);
      const serviceName = existing.service?.name || "this service";
      return res.status(409).json({
        success: false,
        code: "DUPLICATE_SERVICE_REVIEW",
        existingReviewId: existing._id,
        message: sameBooking
          ? "A review has already been submitted for this booking."
          : `You have already submitted a review for ${serviceName}. Only one review per service is allowed.`,
      });
    }

    const review = await Review.create({
      booking: booking._id,
      customer: req.user._id,
      employee: booking.employee || null,
      service: booking.service,
      rating: numericRating,
      comment: trimmedComment,
      status: "pending",
      reviewedAt: null,
    });

    const populated = await populateReview(Review.findById(review._id));
    const [enriched] = await enrichReviewsWithEmployee([populated]);

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully and sent to admin for approval.",
      review: enriched,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        code: "DUPLICATE_SERVICE_REVIEW",
        message: "A review has already been submitted for this booking.",
      });
    }
    console.error("Submit review error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit review.",
    });
  }
};

const getMyReviews = async (req, res) => {
  try {
    const reviews = await populateReview(
      Review.find({ customer: req.user._id }).sort({ createdAt: -1 })
    );
    const enrichedReviews = await enrichReviewsWithEmployee(reviews);

    await markActivityNotificationsRead(req.user._id, "/customer/reviews");

    return res.status(200).json({
      success: true,
      count: enrichedReviews.length,
      reviews: enrichedReviews,
    });
  } catch (error) {
    console.error("Get my reviews error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve reviews.",
    });
  }
};

const getReviewById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
    }

    const review = await populateReview(Review.findById(id));

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    const ownerId = review.customer?._id || review.customer;
    if (String(ownerId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this review.",
      });
    }

    const [enriched] = await enrichReviewsWithEmployee([review]);

    return res.status(200).json({
      success: true,
      review: enriched,
    });
  } catch (error) {
    console.error("Get review details error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve review details.",
    });
  }
};

const deleteReview = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
    }

    const review = await Review.findById(id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    if (String(review.customer) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this review.",
      });
    }

    await review.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully.",
      deletedId: id,
    });
  } catch (error) {
    console.error("Delete review error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete review.",
    });
  }
};

const getApprovedReviews = async (req, res) => {
  try {
    const canAggregate = mongoose.connection?.readyState === 1;
    const aggregatePromise = canAggregate
      ? Review.aggregate([
          { $match: { status: "approved" } },
          {
            $group: {
              _id: null,
              totalReviews: { $sum: 1 },
              averageRating: { $avg: "$rating" },
            },
          },
        ])
      : Promise.resolve([]);

    const [featuredReviews, aggResult] = await Promise.all([
      populateReview(
        Review.find({ status: "approved", featured: true })
          .sort({ createdAt: -1 })
          .limit(12)
      ),
      aggregatePromise,
    ]);

    let reviews = featuredReviews;
    if (reviews.length === 0) {
      reviews = await populateReview(
        Review.find({ status: "approved" }).sort({ createdAt: -1 }).limit(12)
      );
    }

    const formattedReviews = reviews.map(formatPublicReview);
    const agg = Array.isArray(aggResult) && aggResult[0] ? aggResult[0] : null;
    const totalReviews = agg
      ? Number(agg.totalReviews || 0)
      : formattedReviews.length;
    const averageRating = agg
      ? agg.averageRating !== null && agg.averageRating !== undefined
        ? Number(Number(agg.averageRating).toFixed(1))
        : null
      : formattedReviews.length > 0
      ? Number(
          (
            formattedReviews.reduce(
              (sum, r) => sum + (Number(r.rating) || 0),
              0
            ) / formattedReviews.length
          ).toFixed(1)
        )
      : null;

    return res.status(200).json({
      success: true,
      reviews: formattedReviews,
      stats: {
        averageRating,
        totalReviews,
      },
    });
  } catch (error) {
    console.error("Get approved reviews error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve reviews.",
    });
  }
};

module.exports = {
  submitReview,
  getMyReviews,
  getReviewById,
  deleteReview,
  getApprovedReviews,
};
