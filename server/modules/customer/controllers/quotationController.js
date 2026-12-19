const mongoose = require("mongoose");

const Quotation = require("../../../models/Quotation");
const ServiceRequest = require("../../../models/ServiceRequest");
const Service = require("../../../models/Service");
const Booking = require("../../../models/Booking");
const getNextId = require("../../../utils/getNextId");
const {
  markActivityNotificationsRead,
} = require("./notificationController");
const {
  normalizeStatusKey,
  resolveQuotationAmount,
  isQuotationDateExpired,
  escapeRegex,
} = require("../utils/domainHelpers");

const CONVERTED_REQUEST_STATUSES = new Set([
  "booking_confirmed",
  "in_progress",
  "completed",
]);

const isQuotationConvertedToBooking = (quotation, bookedQuotationIds) => {
  if (!quotation) return false;
  if (normalizeStatusKey(quotation.status) === "accepted") {
    return true;
  }
  if (quotation._id && bookedQuotationIds?.has(String(quotation._id))) {
    return true;
  }
  const reqStatus = normalizeStatusKey(quotation.request?.status);
  return CONVERTED_REQUEST_STATUSES.has(reqStatus);
};

const checkQuotationExpiry = (quotation) => {
  const st = normalizeStatusKey(quotation.status);
  if (
    (st === "pending" || st === "sent") &&
    isQuotationDateExpired(quotation.validUntil)
  ) {
    quotation.status = "expired";
    return true;
  }

  return false;
};

/*
|--------------------------------------------------------------------------
| ADMIN - Create Quotation
|--------------------------------------------------------------------------
*/

const createQuotation = async (req, res) => {
  try {
    const {
      requestId,
      // Flat format (simple)
      amount,
      description,
      // Items format (Admin Dashboard extended format)
      items,
      discountPercent,
      taxPercent,
      terms,
      quoteId,
      validUntil,
    } = req.body || {};

    if (!requestId || !validUntil) {
      return res.status(400).json({
        success: false,
        message:
          "Request ID and validity date are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID.",
      });
    }

    const expiryDate = new Date(validUntil);

    if (Number.isNaN(expiryDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid validity date.",
      });
    }

    if (expiryDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message:
          "Quotation validity date must be in the future.",
      });
    }

    // Compute final amount — support both formats
    let finalAmount;
    let finalDescription;

    if (items && Array.isArray(items) && items.length > 0) {
      const calculated = resolveQuotationAmount({
        items,
        discountPercent,
        taxPercent,
      });
      finalAmount = calculated ?? 0;
      finalDescription =
        (typeof description === "string" && description.trim()) ||
        items
          .map((i) => `${i.description} (Qty: ${i.qty || 1} × Rs.${i.unitPrice})`)
          .join("; ");
    } else {
      const cleanDesc = typeof description === "string" ? description.trim() : "";
      if (amount === undefined || amount === null || amount === "" || !cleanDesc) {
        return res.status(400).json({
          success: false,
          message:
            "Either items[] or both amount and description are required.",
        });
      }
      finalAmount = Number(amount);
      finalDescription = cleanDesc;
    }

    if (!Number.isFinite(finalAmount) || finalAmount < 0) {
      return res.status(400).json({
        success: false,
        message: "Quotation amount must be a valid non-negative number.",
      });
    }

    const request = await ServiceRequest.findById(
      requestId
    ).populate("service");

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Service request not found.",
      });
    }

    if (!request.service?._id) {
      return res.status(400).json({
        success: false,
        message: "Service associated with this request no longer exists.",
      });
    }

    if (request.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message:
          "Cannot create a quotation for a cancelled request.",
      });
    }

    if (request.status === "completed") {
      return res.status(400).json({
        success: false,
        message:
          "Cannot create a quotation for a completed request.",
      });
    }

    const existingQuotation =
      await Quotation.findOne({
        request: requestId,
        status: { $in: ["pending", "Pending", "Sent"] },
      });

    if (existingQuotation) {
      return res.status(409).json({
        success: false,
        message:
          "A pending quotation already exists for this request.",
      });
    }

    const quotation = await Quotation.create({
      request: request._id,
      customer: request.customer,
      service: request.service._id,
      amount: finalAmount,
      description: finalDescription,
      // Store extended fields if provided
      ...(quoteId && { quoteId }),
      ...(items && { items }),
      ...(discountPercent !== undefined && { discountPercent: Number(discountPercent) }),
      ...(taxPercent !== undefined && { taxPercent: Number(taxPercent) }),
      ...(terms && { terms }),
      validUntil: expiryDate,
      status: "pending",
      createdBy: req.user._id,
    });

    request.status = "quotation_sent";
    if (!request.firstAdminActionAt) {
      request.firstAdminActionAt = new Date();
    }
    await request.save();

    const populatedQuotation =
      await Quotation.findById(
        quotation._id
      )
        .populate(
          "customer",
          "firstName lastName email phone"
        )
        .populate(
          "service",
          "name category price duration"
        )
        .populate(
          "request",
          "preferredDate preferredTime address status"
        )
        .populate(
          "createdBy",
          "firstName lastName email"
        );

    return res.status(201).json({
      success: true,
      message: "Quotation created successfully.",
      quotation: populatedQuotation,
    });
  } catch (error) {
    console.error(
      "Create quotation error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to create quotation.",
    });
  }
};

/*
|--------------------------------------------------------------------------
| Helper: Auto-sync quotations generated by external Admin Dashboard
|--------------------------------------------------------------------------
*/
const syncAdminQuotations = async ({ customerId = null, quotationId = null } = {}) => {
  try {
    const needsSyncFilter = {
      $or: [
        { customer: { $exists: false } },
        { customer: null },
        { status: "Sent" },
        { amount: { $exists: false } },
        { amount: 0 },
        { service: { $exists: false } },
        { service: null },
      ],
    };

    let scopeFilter = needsSyncFilter;
    if (quotationId) {
      scopeFilter = { _id: quotationId, ...needsSyncFilter };
    } else if (customerId) {
      const customerRequestIds = await ServiceRequest.find({
        customer: customerId,
      }).distinct("_id");
      scopeFilter = {
        $and: [
          needsSyncFilter,
          {
            $or: [
              { customer: customerId },
              ...(customerRequestIds.length > 0
                ? [{ request: { $in: customerRequestIds } }]
                : []),
            ],
          },
        ],
      };
    }

    const unlinkedQuotes = await Quotation.find(scopeFilter);
    if (!unlinkedQuotes || unlinkedQuotes.length === 0) return;

    const requestIds = [
      ...new Set(
        unlinkedQuotes.map((q) => (q.request ? String(q.request) : "")).filter(Boolean)
      ),
    ];
    const reqDocs =
      requestIds.length > 0
        ? await ServiceRequest.find({ _id: { $in: requestIds } })
            .select("_id customer service")
            .lean()
        : [];
    const reqMap = new Map(reqDocs.map((r) => [String(r._id), r]));

    for (const q of unlinkedQuotes) {
      let changed = false;

      if (q.request) {
        const sr = reqMap.get(String(q.request));
        if (sr) {
          if (!q.customer && sr.customer) {
            q.customer = sr.customer;
            changed = true;
          }
          if (!q.service && sr.service) {
            q.service = sr.service;
            changed = true;
          }
        }
      }

      if (!q.service && Array.isArray(q.items) && q.items.length > 0) {
        const desc = typeof q.items[0]?.description === "string" ? q.items[0].description.trim() : "";
        if (desc) {
          const foundService = await Service.findOne({
            name: new RegExp(`^${escapeRegex(desc)}$`, "i"),
          }).select("_id").lean();
          if (foundService) {
            q.service = foundService._id;
            changed = true;
          }
        }
      }

      if ((!q.amount || q.amount === 0) && Array.isArray(q.items) && q.items.length > 0) {
        const computedAmount = resolveQuotationAmount({
          items: q.items,
          discountPercent: q.discountPercent,
          taxPercent: q.taxPercent,
        });
        if (computedAmount !== null && computedAmount > 0) {
          q.amount = computedAmount;
          changed = true;
        }
      }

      if (q.status === "Sent") {
        q.status = "pending";
        changed = true;
      }

      if (changed) {
        await q.save();
      }
    }
  } catch (err) {
    console.error("Auto-sync admin quotations error:", err);
  }
};

/*
|--------------------------------------------------------------------------
| CUSTOMER - Get My Quotations
|--------------------------------------------------------------------------
*/

const getMyQuotations = async (
  req,
  res
) => {
  try {
    await syncAdminQuotations({ customerId: req.user._id });

    const includeConverted = req.query.includeConverted === "true";

    const quotations = await Quotation.find({
      customer: req.user._id,
      status: { $ne: "Draft" },
    })
      .populate(
        "service",
        "name category price duration"
      )
      .populate(
        "request",
        "preferredDate preferredTime address status"
      )
      .sort({
        createdAt: -1,
      });

    const quoteIds = quotations.map((q) => q._id);
    const existingBookings =
      quoteIds.length > 0
        ? await Booking.find({ quotation: { $in: quoteIds } })
            .select("_id quotation")
            .lean()
        : [];
    const bookedQuotationIds = new Set(
      existingBookings.map((b) => String(b.quotation))
    );

    const updatedQuotations = [];
    const expiredIds = [];

    for (const quotation of quotations) {
      const converted = isQuotationConvertedToBooking(
        quotation,
        bookedQuotationIds
      );

      if (!converted && checkQuotationExpiry(quotation)) {
        expiredIds.push(quotation._id);
      }

      if (includeConverted || !converted) {
        updatedQuotations.push(quotation);
      }
    }

    if (expiredIds.length > 0) {
      await Quotation.updateMany(
        { _id: { $in: expiredIds } },
        { $set: { status: "expired" } }
      );
    }

    return res.status(200).json({
      success: true,
      count: updatedQuotations.length,
      quotations: updatedQuotations,
    });
  } catch (error) {
    console.error(
      "Get customer quotations error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to retrieve quotations.",
    });
  }
};

/*
|--------------------------------------------------------------------------
| CUSTOMER - Get One Quotation
|--------------------------------------------------------------------------
*/

const getQuotationById = async (
  req,
  res
) => {
  try {
    const { id } = req.params;

    if (
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid quotation ID.",
      });
    }

    await syncAdminQuotations({ quotationId: id });

    const quotation =
      await Quotation.findOne({
        _id: id,
        customer: req.user._id,
        status: { $ne: "Draft" },
      })
        .populate(
          "service",
          "name category price duration"
        )
        .populate(
          "request",
          "preferredDate preferredTime address description status"
        );

    if (!quotation) {
      return res.status(404).json({
        success: false,
        message: "Quotation not found.",
      });
    }

    if (
      checkQuotationExpiry(quotation)
    ) {
      await quotation.save();
    }

    await markActivityNotificationsRead(
      req.user._id,
      `/customer/quotations/${quotation._id}`
    );

    return res.status(200).json({
      success: true,
      quotation,
    });
  } catch (error) {
    console.error(
      "Get quotation error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to retrieve quotation.",
    });
  }
};

/*
|--------------------------------------------------------------------------
| CUSTOMER - Accept Quotation
|--------------------------------------------------------------------------
*/

const acceptQuotation = async (
  req,
  res
) => {
  try {
    const { id } = req.params;

    if (
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid quotation ID.",
      });
    }

    await syncAdminQuotations({ quotationId: id });

    const existing =
      await Quotation.findOne({
        _id: id,
        customer: req.user._id,
        status: { $ne: "Draft" },
      });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Quotation not found.",
      });
    }

    if (
      checkQuotationExpiry(existing)
    ) {
      await existing.save();

      return res.status(400).json({
        success: false,
        message:
          "This quotation has expired.",
      });
    }

    const quotation = await Quotation.findOneAndUpdate(
      {
        _id: id,
        customer: req.user._id,
        status: { $in: ["pending", "Sent"] },
      },
      {
        $set: {
          status: "accepted",
          respondedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!quotation) {
      return res.status(400).json({
        success: false,
        message:
          `Quotation cannot be accepted because its status is "${existing.status}".`,
      });
    }

    // Auto-create booking from the original request's details
    const originalRequest = await ServiceRequest.findById(quotation.request);

    if (originalRequest) {
      const existingBooking = await Booking.findOne({ quotation: quotation._id });
      if (!existingBooking) {
        const serviceId = quotation.service || originalRequest.service;

        if (serviceId && originalRequest.preferredDate && originalRequest.preferredTime && originalRequest.address) {
          const bookingIdCode = await getNextId("BKG", "BKG");
          try {
            await Booking.create({
              bookingId: bookingIdCode,
              quotation: quotation._id,
              customer: quotation.customer,
              service: serviceId,
              preferredDate: originalRequest.preferredDate,
              preferredTime: originalRequest.preferredTime,
              address: originalRequest.address,
              notes: "",
              status: "pending",
              confirmedAt: new Date(),
            });
          } catch (bookingErr) {
            if (bookingErr?.code !== 11000) {
              throw bookingErr;
            }
          }
        } else {
          console.warn(
            `acceptQuotation: skipped auto-booking for quotation ${quotation._id} — ` +
            `missing serviceId=${serviceId}, preferredDate=${originalRequest.preferredDate}, ` +
            `preferredTime=${originalRequest.preferredTime}, address=${originalRequest.address}`
          );
        }
      }

      await ServiceRequest.findByIdAndUpdate(
        quotation.request,
        { status: "booking_confirmed" }
      );
    } else {
      await ServiceRequest.findByIdAndUpdate(
        quotation.request,
        { status: "accepted" }
      );
    }

    return res.status(200).json({
      success: true,
      message:
        "Quotation accepted successfully.",
      quotation,
    });
  } catch (error) {
    console.error(
      "Accept quotation error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to accept quotation.",
    });
  }
};

/*
|--------------------------------------------------------------------------
| CUSTOMER - Reject Quotation
|--------------------------------------------------------------------------
*/

const rejectQuotation = async (
  req,
  res
) => {
  try {
    const { id } = req.params;

    if (
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid quotation ID.",
      });
    }

    await syncAdminQuotations({ quotationId: id });

    const existing =
      await Quotation.findOne({
        _id: id,
        customer: req.user._id,
        status: { $ne: "Draft" },
      });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Quotation not found.",
      });
    }

    if (
      checkQuotationExpiry(existing)
    ) {
      await existing.save();

      return res.status(400).json({
        success: false,
        message:
          "This quotation has expired.",
      });
    }

    const rawReason = req.body?.reason;
    const reasonText = typeof rawReason === "string" ? rawReason.trim() : "";

    const quotation = await Quotation.findOneAndUpdate(
      {
        _id: id,
        customer: req.user._id,
        status: { $in: ["pending", "Sent"] },
      },
      {
        $set: {
          status: "rejected",
          respondedAt: new Date(),
          rejectionReason: reasonText,
        },
      },
      { new: true }
    );

    if (!quotation) {
      return res.status(400).json({
        success: false,
        message:
          `Quotation cannot be rejected because its status is "${existing.status}".`,
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "Quotation rejected successfully.",
      quotation,
    });
  } catch (error) {
    console.error(
      "Reject quotation error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to reject quotation.",
    });
  }
};


/*
|--------------------------------------------------------------------------
| ADMIN - Get All Quotations
|--------------------------------------------------------------------------
*/

const getAllQuotations = async (
  req,
  res
) => {
  try {
    await syncAdminQuotations();

    const quotations =
      await Quotation.find()
        .populate(
          "customer",
          "firstName lastName email phone"
        )
        .populate(
          "service",
          "name category price"
        )
        .populate(
          "request",
          "preferredDate preferredTime address status"
        )
        .populate(
          "createdBy",
          "firstName lastName email"
        )
        .sort({
          createdAt: -1,
        });

    const expiredIds = [];
    for (const quotation of quotations) {
      if (checkQuotationExpiry(quotation)) {
        expiredIds.push(quotation._id);
      }
    }

    if (expiredIds.length > 0) {
      await Quotation.updateMany(
        { _id: { $in: expiredIds } },
        { $set: { status: "expired" } }
      );
    }

    return res.status(200).json({
      success: true,
      count: quotations.length,
      quotations,
    });
  } catch (error) {
    console.error(
      "Get all quotations error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to retrieve quotations.",
    });
  }
};

/*
|--------------------------------------------------------------------------
| ADMIN - Update Quotation
|--------------------------------------------------------------------------
*/

const updateQuotation = async (
  req,
  res
) => {
  try {
    const { id } = req.params;

    if (
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid quotation ID.",
      });
    }

    const quotation =
      await Quotation.findById(id);

    if (!quotation) {
      return res.status(404).json({
        success: false,
        message: "Quotation not found.",
      });
    }

    if (
      quotation.status !== "pending"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Only pending quotations can be updated.",
      });
    }

    const {
      amount,
      description,
      validUntil,
    } = req.body || {};

    if (amount !== undefined) {
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount < 0) {
        return res.status(400).json({
          success: false,
          message:
            "Quotation amount must be a valid non-negative number.",
        });
      }

      quotation.amount = numericAmount;
    }

    if (description !== undefined) {
      if (typeof description !== "string") {
        return res.status(400).json({
          success: false,
          message: "Description must be text.",
        });
      }
      quotation.description =
        description.trim();
    }

    if (validUntil !== undefined) {
      const expiryDate =
        new Date(validUntil);

      if (
        Number.isNaN(
          expiryDate.getTime()
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid validity date.",
        });
      }

      if (
        expiryDate <= new Date()
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Validity date must be in the future.",
        });
      }

      quotation.validUntil =
        expiryDate;
    }

    await quotation.save();

    return res.status(200).json({
      success: true,
      message:
        "Quotation updated successfully.",
      quotation,
    });
  } catch (error) {
    console.error(
      "Update quotation error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to update quotation.",
    });
  }
};

/*
|--------------------------------------------------------------------------
| ADMIN - Delete Quotation
|--------------------------------------------------------------------------
*/

const deleteQuotation = async (
  req,
  res
) => {
  try {
    const { id } = req.params;

    if (
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid quotation ID.",
      });
    }

    const quotation =
      await Quotation.findById(id);

    if (!quotation) {
      return res.status(404).json({
        success: false,
        message: "Quotation not found.",
      });
    }

    if (
      quotation.status === "accepted"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Accepted quotations cannot be deleted.",
      });
    }

    await quotation.deleteOne();

    return res.status(200).json({
      success: true,
      message:
        "Quotation deleted successfully.",
    });
  } catch (error) {
    console.error(
      "Delete quotation error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to delete quotation.",
    });
  }
};

module.exports = {
  createQuotation,
  getMyQuotations,
  getQuotationById,
  acceptQuotation,
  rejectQuotation,
  getAllQuotations,
  updateQuotation,
  deleteQuotation,
};