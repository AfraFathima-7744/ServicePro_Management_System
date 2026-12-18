const mongoose = require("mongoose");
const Booking = require("../../../models/Booking");
const Quotation = require("../../../models/Quotation");
const Invoice = require("../../../models/Invoice");
const User = require("../../../models/User");
const Review = require("../../../models/Review");
const getNextId = require("../../../utils/getNextId");
const {
  buildEmployeeProfileMap,
  formatEmployeeProfileSummary,
} = require("../utils/employeeHelper");
const {
  normalizeStatusKey: normalizeBookingStatus,
  resolveQuotationAmount,
} = require("../utils/domainHelpers");
const {
  markActivityNotificationsRead,
} = require("./notificationController");

const findEmployeeProfilePhoto = async (employeeUser) => {
  if (!employeeUser || !mongoose.connection?.db) return null;
  const col = mongoose.connection.db.collection("employeeprofiles");
  const projection = { profilePhoto: 1, user: 1, email: 1 };
  const empId = employeeUser._id
    ? new mongoose.Types.ObjectId(String(employeeUser._id))
    : null;

  let profile = empId ? await col.findOne({ user: empId }, { projection }) : null;
  if (!profile && employeeUser.email) {
    profile = await col.findOne(
      { email: String(employeeUser.email).toLowerCase().trim() },
      { projection }
    );
  }
  return profile;
};

const extractPhotoBuffer = (profilePhoto) => {
  if (!profilePhoto) return null;

  if (typeof profilePhoto === "string") {
    if (profilePhoto.startsWith("data:")) {
      const match = /^data:([^;]+);base64,(.+)$/.exec(profilePhoto);
      if (match) {
        return {
          contentType: match[1],
          buffer: Buffer.from(match[2], "base64"),
        };
      }
    }
    return null;
  }

  const contentType = profilePhoto.contentType || "image/png";
  const rawData = profilePhoto.data;
  if (!rawData) return null;

  if (Buffer.isBuffer(rawData)) {
    return { contentType, buffer: rawData };
  }
  if (rawData._bsontype === "Binary" && rawData.buffer) {
    return { contentType, buffer: Buffer.from(rawData.buffer) };
  }
  if (typeof rawData === "string") {
    const cleaned = rawData.replace(/^data:[^;]+;base64,/, "");
    return { contentType, buffer: Buffer.from(cleaned, "base64") };
  }
  return null;
};

const attachPricingSummary = (bookingObj, linkedInvoice = null) => {
  if (!bookingObj) return bookingObj;

  const invoiceSummary = linkedInvoice
    ? {
        _id: linkedInvoice._id,
        invoiceNo:
          linkedInvoice.invoiceNo || linkedInvoice.invoiceNumber || "",
        status: linkedInvoice.status || linkedInvoice.paymentStatus || "Unpaid",
        total: Number(linkedInvoice.total ?? linkedInvoice.totalAmount ?? 0),
      }
    : null;

  const quoteAmount = resolveQuotationAmount(bookingObj.quotation);
  const servicePrice =
    bookingObj.service?.price !== undefined &&
    bookingObj.service?.price !== null &&
    Number.isFinite(Number(bookingObj.service.price))
      ? Number(bookingObj.service.price)
      : null;

  let confirmedAmount = null;
  let amountSource = null;

  if (
    invoiceSummary &&
    Number.isFinite(invoiceSummary.total) &&
    invoiceSummary.total > 0
  ) {
    confirmedAmount = invoiceSummary.total;
    amountSource = "invoice";
  } else if (quoteAmount !== null && Number.isFinite(quoteAmount)) {
    confirmedAmount = quoteAmount;
    amountSource = "quotation";
  } else if (invoiceSummary && Number.isFinite(invoiceSummary.total)) {
    confirmedAmount = invoiceSummary.total;
    amountSource = "invoice";
  } else if (servicePrice !== null) {
    confirmedAmount = servicePrice;
    amountSource = "service";
  }

  return {
    ...bookingObj,
    confirmedAmount,
    amountSource,
    invoice: invoiceSummary,
  };
};

const buildCustomerReviewLookup = async (customerId) => {
  if (!customerId) {
    return { byBookingId: new Map(), byServiceId: new Map() };
  }

  const reviews = await Review.find({ customer: customerId })
    .select("_id booking service")
    .lean();

  const byBookingId = new Map();
  const byServiceId = new Map();
  for (const rev of reviews) {
    if (rev.booking) {
      byBookingId.set(String(rev.booking), rev._id);
    }
    if (rev.service && !byServiceId.has(String(rev.service))) {
      byServiceId.set(String(rev.service), rev._id);
    }
  }

  return { byBookingId, byServiceId };
};

const attachReviewMetadata = (bookingObj, reviewLookup) => {
  if (!bookingObj) return bookingObj;

  const bookingKey = bookingObj._id ? String(bookingObj._id) : "";
  const serviceKey = bookingObj.service?._id
    ? String(bookingObj.service._id)
    : bookingObj.service
    ? String(bookingObj.service)
    : "";

  const bookingReviewId = bookingKey
    ? reviewLookup?.byBookingId?.get(bookingKey) || null
    : null;
  const serviceReviewId = serviceKey
    ? reviewLookup?.byServiceId?.get(serviceKey) || null
    : null;

  const hasBookingReview = Boolean(bookingReviewId);
  const hasServiceReview = Boolean(serviceReviewId);
  const hasExistingReview = hasBookingReview || hasServiceReview;
  const isCompleted =
    normalizeBookingStatus(bookingObj.status) === "completed";

  return {
    ...bookingObj,
    hasBookingReview,
    hasServiceReview,
    hasExistingReview,
    existingReviewId: bookingReviewId || serviceReviewId || null,
    canReview: isCompleted && !hasExistingReview,
  };
};

const enrichBookingEmployee = async (bookingDoc) => {
  if (!bookingDoc) return null;
  const bookingObj = bookingDoc.toObject ? bookingDoc.toObject() : { ...bookingDoc };

  const ownerId = bookingObj.customer?._id || bookingObj.customer;
  const [linkedInvoice, reviewLookup] = await Promise.all([
    Invoice.findOne({ booking: bookingObj._id })
      .select("_id invoiceNo invoiceNumber status paymentStatus total totalAmount")
      .lean(),
    buildCustomerReviewLookup(ownerId),
  ]);

  if (!bookingObj.employee) {
    return attachReviewMetadata(
      attachPricingSummary(bookingObj, linkedInvoice),
      reviewLookup
    );
  }

  const emp = bookingObj.employee;
  const empId = emp._id ? new mongoose.Types.ObjectId(String(emp._id)) : null;

  const [employeeContext, completedJobsCount, reviewStats] = await Promise.all([
    buildEmployeeProfileMap([emp]),
    empId
      ? Booking.countDocuments({
          employee: empId,
          status: { $in: ["completed", "Completed"] },
        })
      : 0,
    empId
      ? Review.aggregate([
          { $match: { employee: empId, status: "approved" } },
          {
            $group: {
              _id: null,
              avgRating: { $avg: "$rating" },
              reviewCount: { $sum: 1 },
            },
          },
        ])
      : [],
  ]);

  const summary = formatEmployeeProfileSummary(emp, employeeContext);
  const profile =
    (summary?._id && employeeContext?.profileByUserId?.get(String(summary._id))) ||
    (emp.email &&
      employeeContext?.profileByEmail?.get(String(emp.email).toLowerCase().trim())) ||
    null;

  const serviceSpecialties = Array.isArray(profile?.services)
    ? [...new Set(profile.services.map((s) => s?.name).filter(Boolean))]
    : [];

  const stats = Array.isArray(reviewStats) && reviewStats[0] ? reviewStats[0] : null;

  bookingObj.employee = {
    _id: emp._id,
    firstName: summary?.firstName || emp.firstName || "",
    lastName: summary?.lastName || emp.lastName || "",
    email: summary?.email || emp.email || "",
    phone: summary?.phone || emp.phone || "",
    skills: summary?.skills || [],
    serviceSpecialties,
    employeeId: summary?.employeeId || "",
    verified: Boolean(summary?.verified),
    photoUrl: summary?.photoUrl || "",
    completedJobsCount: Number(completedJobsCount || 0),
    averageRating: stats ? Number(stats.avgRating.toFixed(1)) : null,
    reviewCount: stats ? Number(stats.reviewCount || 0) : 0,
    memberSince: summary?.memberSince || emp.createdAt || null,
  };

  return attachReviewMetadata(
    attachPricingSummary(bookingObj, linkedInvoice),
    reviewLookup
  );
};

// ==========================================
// CUSTOMER - CREATE BOOKING
// ==========================================

const createBooking = async (req, res) => {
  try {
    const {
      quotationId,
      preferredDate,
      preferredTime,
      address,
      notes,
    } = req.body || {};

    const cleanTime = typeof preferredTime === "string" ? preferredTime.trim() : "";
    const cleanAddress = typeof address === "string" ? address.trim() : "";

    if (
      !quotationId ||
      !preferredDate ||
      !cleanTime ||
      !cleanAddress
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Quotation ID, preferred date, preferred time and address are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(quotationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quotation ID.",
      });
    }

    const bookingDate = new Date(preferredDate);

    if (Number.isNaN(bookingDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking date.",
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const normalizedBookingDate = new Date(bookingDate);
    normalizedBookingDate.setHours(0, 0, 0, 0);

    if (normalizedBookingDate < today) {
      return res.status(400).json({
        success: false,
        message: "Booking date cannot be in the past.",
      });
    }

    // Find quotation owned by logged-in customer
    const quotation = await Quotation.findOne({
      _id: quotationId,
      customer: req.user._id,
    }).populate("service");

    if (!quotation) {
      return res.status(404).json({
        success: false,
        message: "Quotation not found.",
      });
    }

    // Booking can only be created for accepted quotation
    if (quotation.status !== "accepted") {
      return res.status(400).json({
        success: false,
        message:
          "Booking can only be created after accepting the quotation.",
      });
    }

    // Prevent duplicate booking
    const existingBooking = await Booking.findOne({
      quotation: quotationId,
    });

    if (existingBooking) {
      return res.status(409).json({
        success: false,
        message: "A booking already exists for this quotation.",
        booking: existingBooking,
      });
    }

    const resolvedServiceId = quotation.service?._id || quotation.service;
    if (!resolvedServiceId) {
      return res.status(400).json({
        success: false,
        message: "Service associated with this quotation no longer exists.",
      });
    }

    const bookingIdCode = await getNextId("BKG", "BKG");

    let booking;
    try {
      booking = await Booking.create({
        bookingId: bookingIdCode,
        quotation: quotation._id,
        customer: req.user._id,
        service: resolvedServiceId,
        preferredDate: bookingDate,
        preferredTime: cleanTime,
        address: cleanAddress,
        notes: typeof notes === "string" ? notes.trim() : "",
        status: "confirmed",
        confirmedAt: new Date(),
      });
    } catch (createErr) {
      if (createErr?.code === 11000) {
        const dup = await Booking.findOne({ quotation: quotationId });
        return res.status(409).json({
          success: false,
          message: "A booking already exists for this quotation.",
          booking: dup,
        });
      }
      throw createErr;
    }

    // Update quotation/request relationship
    const populatedBooking = await Booking.findById(booking._id)
      .populate("quotation")
      .populate("customer", "firstName lastName email phone")
      .populate("service");

    // Update original service request status
    await mongoose.model("ServiceRequest").findByIdAndUpdate(
      quotation.request,
      {
        status: "booking_confirmed",
      }
    );

    // Invoice is generated when service is marked completed (not at booking creation)

    return res.status(201).json({
      success: true,
      message: "Booking created successfully.",
      booking: populatedBooking,
    });
  } catch (error) {
    console.error("Create booking error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create booking.",
    });
  }
};


// ==========================================
// CUSTOMER - GET MY BOOKINGS
// ==========================================

const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      customer: req.user._id,
    })
      .populate("quotation")
      .populate("service")
      .populate("employee", "firstName lastName phone email")
      .sort({ createdAt: -1 });

    const bookingIds = bookings.map((b) => b._id);
    const [linkedInvoices, reviewLookup] = await Promise.all([
      bookingIds.length > 0
        ? Invoice.find({ booking: { $in: bookingIds } })
            .select(
              "_id booking invoiceNo invoiceNumber status paymentStatus total totalAmount"
            )
            .lean()
        : [],
      buildCustomerReviewLookup(req.user._id),
    ]);
    const invoiceByBookingId = new Map(
      linkedInvoices.map((inv) => [String(inv.booking), inv])
    );

    const enrichedBookings = bookings.map((b) => {
      const plain = b.toObject ? b.toObject() : { ...b };
      return attachReviewMetadata(
        attachPricingSummary(plain, invoiceByBookingId.get(String(b._id))),
        reviewLookup
      );
    });

    return res.status(200).json({
      success: true,
      count: enrichedBookings.length,
      bookings: enrichedBookings,
    });
  } catch (error) {
    console.error("Get my bookings error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve bookings.",
    });
  }
};


// ==========================================
// CUSTOMER - GET BOOKING BY ID
// ==========================================

const getBookingById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    const booking = await Booking.findOne({
      _id: id,
      customer: req.user._id,
    })
      .populate("quotation")
      .populate("service")
      .populate("employee", "firstName lastName phone email skills isActive createdAt");

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    const enrichedBooking = await enrichBookingEmployee(booking);

    await markActivityNotificationsRead(
      req.user._id,
      `/customer/bookings/${booking._id}`
    );

    return res.status(200).json({
      success: true,
      booking: enrichedBooking,
    });
  } catch (error) {
    console.error("Get booking error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve booking.",
    });
  }
};


// ==========================================
// CUSTOMER - CANCEL BOOKING
// ==========================================

const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    const booking = await Booking.findOne({
      _id: id,
      customer: req.user._id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    const currentStatus = normalizeBookingStatus(booking.status);

    if (
      currentStatus === "in_progress" ||
      currentStatus === "completed"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "This booking cannot be cancelled after service has started or completed.",
      });
    }

    if (currentStatus === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Booking is already cancelled.",
      });
    }

    booking.status = "cancelled";
    booking.cancelledAt = new Date();
    booking.cancellationReason =
      typeof reason === "string" ? reason.trim() : "";

    await booking.save();

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully.",
      booking,
    });
  } catch (error) {
    console.error("Cancel booking error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel booking.",
    });
  }
};


// ==========================================
// ADMIN - GET ALL BOOKINGS
// ==========================================

const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("customer", "firstName lastName email phone")
      .populate("service")
      .populate("quotation")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Get all bookings error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve bookings.",
    });
  }
};


// ==========================================
// ADMIN - UPDATE BOOKING STATUS
// ==========================================

const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    const allowedStatuses = [
      "pending",
      "confirmed",
      "assigned",
      "in_progress",
      "completed",
      "cancelled",
      "Pending",
      "Confirmed",
      "Assigned",
      "In Progress",
      "Completed",
      "Cancelled",
    ];

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking status.",
      });
    }

    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    const normStatus = String(status).toLowerCase().replace(/[\s-]+/g, "_");
    booking.status = normStatus;

    if (normStatus === "completed") {
      booking.completedAt = new Date();
    }

    if (normStatus === "cancelled") {
      booking.cancelledAt = new Date();
    }

    await booking.save();

    // Mark linked ServiceRequest as completed (invoices are generated by the admin server)
    if (normStatus === "completed") {
      try {
        const QuotationModel = mongoose.model("Quotation");
        const ServiceRequest = mongoose.model("ServiceRequest");
        const quote = await QuotationModel.findById(booking.quotation);
        if (quote?.request) {
          await ServiceRequest.findByIdAndUpdate(quote.request, {
            status: "completed",
          });
        }
      } catch (reqErr) {
        console.error("Error syncing ServiceRequest completion:", reqErr);
      }
    }

    const updatedBooking = await Booking.findById(booking._id)
      .populate("customer", "firstName lastName email phone")
      .populate("service")
      .populate("quotation");

    return res.status(200).json({
      success: true,
      message: "Booking status updated successfully.",
      booking: updatedBooking,
    });
  } catch (error) {
    console.error("Update booking status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update booking status.",
    });
  }
};

// ==========================================
// CUSTOMER - SIGN OFF COMPLETED SERVICE
// ==========================================

const customerSignOff = async (req, res) => {
  try {
    const { id } = req.params;
    const { signoff, status, action, signoffNote, note, issue } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    // Only the booking's own customer may submit sign-off
    if (String(booking.customer) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to sign off this booking.",
      });
    }

    if (normalizeBookingStatus(booking.status) !== "completed") {
      return res.status(400).json({
        success: false,
        message: "Customer can sign off only after service completion.",
      });
    }

    // Allowed once
    if (
      booking.customerSignedOff ||
      booking.signoff === "Signed Off" ||
      booking.signoff === "Issue Flagged"
    ) {
      return res.status(400).json({
        success: false,
        message: "Customer sign-off has already been submitted for this booking.",
      });
    }

    const decisionRaw = String(signoff || status || action || "confirm")
      .trim()
      .toLowerCase();

    const isIssue =
      decisionRaw === "issue flagged" ||
      decisionRaw === "issue_flagged" ||
      decisionRaw === "issue" ||
      decisionRaw === "flag" ||
      decisionRaw === "report_issue" ||
      decisionRaw === "report";

    const resolvedNote = String(signoffNote ?? note ?? issue ?? "").trim();

    if (isIssue && !resolvedNote) {
      return res.status(400).json({
        success: false,
        message: "Please describe the issue before submitting.",
      });
    }

    booking.customerSignedOff = true;
    booking.customerSignedOffAt = new Date();
    booking.signoff = isIssue ? "Issue Flagged" : "Signed Off";
    booking.signoffNote = resolvedNote;

    await booking.save();

    const updatedBooking = await Booking.findById(booking._id)
      .populate("quotation")
      .populate("service")
      .populate("employee", "firstName lastName phone email skills isActive createdAt");

    const enrichedBooking = await enrichBookingEmployee(updatedBooking);

    return res.status(200).json({
      success: true,
      message: isIssue
        ? "Issue flagged and recorded successfully."
        : "Service signed off successfully.",
      booking: enrichedBooking,
    });
  } catch (error) {
    console.error("Customer sign-off error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to sign off service.",
    });
  }
};

// ==========================================
// PUBLIC / CUSTOMER - GET ASSIGNED EMPLOYEE PHOTO
// ==========================================

const getEmployeePhoto = async (req, res) => {
  try {
    const { employeeId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID.",
      });
    }

    const user = await User.findById(employeeId)
      .select("_id email role")
      .lean();

    if (!user || !["employee", "technician"].includes(user.role)) {
      return res.status(404).json({
        success: false,
        message: "Technician photo not found.",
      });
    }

    const profile = await findEmployeeProfilePhoto(user);

    if (!profile?.profilePhoto) {
      return res.status(404).json({
        success: false,
        message: "Technician photo not found.",
      });
    }

    if (typeof profile.profilePhoto === "string" && !profile.profilePhoto.startsWith("data:")) {
      const candidateUrl = profile.profilePhoto.trim();
      if (!/^https?:\/\//i.test(candidateUrl)) {
        return res.status(404).json({
          success: false,
          message: "Technician photo not found.",
        });
      }
      return res.redirect(candidateUrl);
    }

    const extracted = extractPhotoBuffer(profile.profilePhoto);
    if (!extracted || !extracted.buffer?.length) {
      return res.status(404).json({
        success: false,
        message: "Technician photo not found.",
      });
    }

    res.set("Content-Type", extracted.contentType);
    res.set("Cross-Origin-Resource-Policy", "cross-origin");
    res.set("Cache-Control", "public, max-age=3600");
    return res.send(extracted.buffer);
  } catch (error) {
    console.error("Get employee photo error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve technician photo.",
    });
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getAllBookings,
  updateBookingStatus,
  customerSignOff,
  getEmployeePhoto,
};
