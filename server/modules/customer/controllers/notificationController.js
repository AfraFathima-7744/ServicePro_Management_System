const mongoose = require("mongoose");
const User = require("../../../models/User");
const ServiceRequest = require("../../../models/ServiceRequest");
const Quotation = require("../../../models/Quotation");
const Booking = require("../../../models/Booking");
const Invoice = require("../../../models/Invoice");
const Review = require("../../../models/Review");
const {
  isCompletedStatus,
  populateInvoice,
  formatInvoicesWithPayments,
} = require("../utils/invoiceHelper");
const {
  normalizeStatusKey: normalizeKey,
  resolveQuotationAmount,
  isQuotationDateExpired: isExpiredDate,
} = require("../utils/domainHelpers");

const MAX_STORED_READ_KEYS = 1000;

const safeDecodeNotificationId = (raw) => {
  try {
    return decodeURIComponent(raw || "").trim();
  } catch {
    return null;
  }
};

const getNotificationTimestamp = (item) => {
  const ts = new Date(item?.createdAt || 0).getTime();
  return Number.isNaN(ts) ? 0 : ts;
};

const formatLkr = (amount) =>
  `LKR ${Number(amount || 0).toLocaleString()}`;

const getServiceTitle = (doc) =>
  doc?.service?.name || "Service Request";

const getQuotationAmount = (q) => resolveQuotationAmount(q) ?? 0;

const addRequestNotifications = (items, requests) => {
  for (const r of requests) {
    const reqRef = r.requestId || `#${String(r._id).slice(-6)}`;
    const serviceName = getServiceTitle(r);
    const st = normalizeKey(r.status);

    if (st === "submitted") {
      items.push({
        id: `request:submitted:${r._id}`,
        kind: "notice",
        category: "requests",
        title: "Service Request Submitted",
        message: `${reqRef} (${serviceName}) has been received and is queued for review.`,
        link: `/customer/requests/${r._id}`,
        actionLabel: "View Request",
        statusLabel: "Submitted",
        severity: "info",
        createdAt: r.createdAt || r.updatedAt,
      });
    } else if (st === "under_review") {
      items.push({
        id: `request:under_review:${r._id}`,
        kind: "notice",
        category: "requests",
        title: "Request Under Review",
        message: `${reqRef} (${serviceName}) is currently being assessed for a quotation.`,
        link: `/customer/requests/${r._id}`,
        actionLabel: "Track Request",
        statusLabel: "Under Review",
        severity: "info",
        createdAt: r.updatedAt || r.createdAt,
      });
    } else if (st === "cancelled") {
      items.push({
        id: `request:cancelled:${r._id}`,
        kind: r.cancellationReason ? "message" : "notice",
        category: "requests",
        title: "Service Request Cancelled",
        message: r.cancellationReason
          ? `${reqRef} (${serviceName}) was cancelled: "${r.cancellationReason}"`
          : `${reqRef} (${serviceName}) was cancelled.`,
        link: `/customer/requests/${r._id}`,
        actionLabel: "View Request",
        statusLabel: "Cancelled",
        severity: "warning",
        createdAt: r.updatedAt || r.createdAt,
      });
    }
  }
};

const addQuotationNotifications = (items, quotations) => {
  for (const q of quotations) {
    const qRef = q.quoteId || `QUO-${String(q._id).slice(-6).toUpperCase()}`;
    const serviceName = getServiceTitle(q);
    const st = normalizeKey(q.status);
    const effectiveStatus =
      ["pending", "sent"].includes(st) && isExpiredDate(q.validUntil)
        ? "expired"
        : st === "sent"
        ? "pending"
        : st;
    const totalAmount = getQuotationAmount(q);

    if (effectiveStatus === "pending") {
      items.push({
        id: `quotation:pending:${q._id}`,
        kind: "action",
        category: "quotations",
        title: "Quotation Ready for Response",
        message: `${qRef} for ${serviceName} (${formatLkr(totalAmount)}) is awaiting your approval.`,
        link: `/customer/quotations/${q._id}`,
        actionLabel: "Review & Respond",
        statusLabel: "Action Needed",
        severity: "action",
        createdAt: q.createdAt || q.updatedAt,
      });

      if (q.terms && String(q.terms).trim()) {
        items.push({
          id: `quotation:terms:${q._id}`,
          kind: "message",
          category: "quotations",
          title: `Quotation Note (${qRef})`,
          message: String(q.terms).trim(),
          link: `/customer/quotations/${q._id}`,
          actionLabel: "Read Terms",
          statusLabel: "Terms & Notes",
          severity: "info",
          createdAt: q.updatedAt || q.createdAt,
        });
      }
    } else if (effectiveStatus === "rejected") {
      items.push({
        id: `quotation:rejected:${q._id}`,
        kind: q.rejectionReason ? "message" : "notice",
        category: "quotations",
        title: `Quotation ${qRef} Declined`,
        message: q.rejectionReason
          ? `${serviceName} quotation declined — Reason: "${q.rejectionReason}"`
          : `${serviceName} quotation was declined.`,
        link: `/customer/quotations/${q._id}`,
        actionLabel: "View Quote",
        statusLabel: "Rejected",
        severity: "warning",
        createdAt: q.respondedAt || q.updatedAt || q.createdAt,
      });
    } else if (effectiveStatus === "expired") {
      items.push({
        id: `quotation:expired:${q._id}`,
        kind: "notice",
        category: "quotations",
        title: `Quotation ${qRef} Expired`,
        message: `Your quotation for ${serviceName} expired. Submit a new service request if you still need this service.`,
        link: `/customer/quotations/${q._id}`,
        actionLabel: "View Quote",
        statusLabel: "Expired",
        severity: "warning",
        createdAt: q.validUntil || q.updatedAt || q.createdAt,
      });
    }
  }
};

const extractEntityIdStr = (val) => {
  if (!val) return "";
  if (typeof val === "string") return val.trim();
  if (val instanceof mongoose.Types.ObjectId) return val.toString();
  if (typeof val === "object") {
    if (val._id) return String(val._id);
    if (val.id) return String(val.id);
    return "";
  }
  return String(val);
};

const addBookingNotifications = (
  items,
  bookings,
  reviewedBookingIds,
  reviewedServiceIds
) => {
  for (const b of bookings) {
    const bRef = b.bookingId || `BKG-${String(b._id).slice(-6).toUpperCase()}`;
    const serviceName = getServiceTitle(b);
    const st = normalizeKey(b.status);
    const completed = isCompletedStatus(b.status);
    const techName = b.employee
      ? `${b.employee.firstName || ""} ${b.employee.lastName || ""}`.trim()
      : "";

    if (completed) {
      const signoffState = normalizeKey(b.signoff);
      if (!b.customerSignedOff && (!signoffState || signoffState === "pending")) {
        items.push({
          id: `booking:signoff:${b._id}`,
          kind: "action",
          category: "bookings",
          title: "Confirm Work Completion",
          message: `${bRef} (${serviceName}) is marked completed. Confirm the work or flag any issue.`,
          link: `/customer/bookings/${b._id}`,
          actionLabel: "Sign Off",
          statusLabel: "Sign-Off Pending",
          severity: "action",
          createdAt: b.completedAt || b.serviceCompletedAt || b.updatedAt,
        });
      } else if (b.signoff === "Issue Flagged") {
        items.push({
          id: `booking:issue:${b._id}`,
          kind: "message",
          category: "bookings",
          title: `Issue Flagged (${bRef})`,
          message: b.signoffNote
            ? `Reported on ${serviceName}: "${b.signoffNote}"`
            : `An issue was flagged for ${serviceName}.`,
          link: `/customer/bookings/${b._id}`,
          actionLabel: "View Booking",
          statusLabel: "Issue Flagged",
          severity: "warning",
          createdAt: b.customerSignedOffAt || b.updatedAt,
        });
      } else {
        items.push({
          id: `booking:completed:${b._id}:${b.signoff || "done"}`,
          kind: "notice",
          category: "bookings",
          title: "Service Completed & Signed Off",
          message: `${bRef} (${serviceName}) is completed${b.signoff ? ` (${b.signoff})` : ""}.`,
          link: `/customer/bookings/${b._id}`,
          actionLabel: "View Summary",
          statusLabel: "Completed",
          severity: "success",
          createdAt: b.customerSignedOffAt || b.completedAt || b.updatedAt,
        });
      }

      const bookingServiceId = extractEntityIdStr(b.service);
      const alreadyReviewed =
        reviewedBookingIds.has(String(b._id)) ||
        (bookingServiceId && reviewedServiceIds?.has(bookingServiceId));

      if (!alreadyReviewed) {
        items.push({
          id: `booking:review:${b._id}`,
          kind: "action",
          category: "reviews",
          title: "Rate Your Completed Service",
          message: `Share feedback on ${serviceName}${techName ? ` by ${techName}` : ""} (${bRef}).`,
          link: `/customer/bookings/${b._id}/review`,
          actionLabel: "Leave Review",
          statusLabel: "Review Open",
          severity: "action",
          createdAt: b.completedAt || b.updatedAt,
        });
      }
    } else if (st === "in_progress") {
      items.push({
        id: `booking:in_progress:${b._id}`,
        kind: "notice",
        category: "bookings",
        title: "Service In Progress",
        message: `${techName || "Your technician"} has started work on ${bRef} (${serviceName}).`,
        link: `/customer/bookings/${b._id}`,
        actionLabel: "Track Visit",
        statusLabel: "In Progress",
        severity: "info",
        createdAt: b.serviceStartedAt || b.updatedAt,
      });
    } else if (st === "assigned" || (st === "confirmed" && techName)) {
      items.push({
        id: `booking:assigned:${b._id}:${b.employee?._id || "tech"}`,
        kind: "notice",
        category: "bookings",
        title: "Technician Assigned",
        message: `${techName || "A verified technician"} is assigned to ${bRef} (${serviceName}).`,
        link: `/customer/bookings/${b._id}`,
        actionLabel: "View Technician",
        statusLabel: "Assigned",
        severity: "info",
        createdAt: b.updatedAt || b.confirmedAt || b.createdAt,
      });
    } else if (st === "confirmed" || st === "pending") {
      items.push({
        id: `booking:${st}:${b._id}`,
        kind: "notice",
        category: "bookings",
        title: st === "confirmed" ? "Booking Confirmed" : "Booking Scheduled",
        message: `${bRef} for ${serviceName} is scheduled${b.preferredTime ? ` at ${b.preferredTime}` : ""}.`,
        link: `/customer/bookings/${b._id}`,
        actionLabel: "View Booking",
        statusLabel: st === "confirmed" ? "Confirmed" : "Pending",
        severity: "info",
        createdAt: b.confirmedAt || b.createdAt,
      });
    } else if (st === "cancelled") {
      items.push({
        id: `booking:cancelled:${b._id}`,
        kind: b.cancellationReason ? "message" : "notice",
        category: "bookings",
        title: `Booking Cancelled (${bRef})`,
        message: b.cancellationReason
          ? `${serviceName} booking cancelled: "${b.cancellationReason}"`
          : `${serviceName} booking was cancelled.`,
        link: `/customer/bookings/${b._id}`,
        actionLabel: "View Booking",
        statusLabel: "Cancelled",
        severity: "warning",
        createdAt: b.cancelledAt || b.updatedAt,
      });
    }

    if (b.notes && String(b.notes).trim()) {
      items.push({
        id: `booking:note:${b._id}`,
        kind: "message",
        category: "bookings",
        title: `Booking Note (${bRef})`,
        message: String(b.notes).trim(),
        link: `/customer/bookings/${b._id}`,
        actionLabel: "Open Booking",
        statusLabel: "Note",
        severity: "info",
        createdAt: b.createdAt || b.updatedAt,
      });
    }
  }
};

const addInvoiceNotifications = (items, invoices) => {
  for (const inv of invoices) {
    const invRef = inv.invoiceNo || `INV-${String(inv._id).slice(-6).toUpperCase()}`;
    const serviceName = inv.service?.name || "Service Invoice";

    if (inv.status === "Unpaid" || inv.status === "Partially Paid") {
      items.push({
        id: `invoice:due:${inv._id}:${inv.status}:${inv.balance}`,
        kind: "action",
        category: "invoices",
        title:
          inv.status === "Partially Paid"
            ? `Balance Due on ${invRef}`
            : `Invoice Payment Required (${invRef})`,
        message: `${serviceName} — ${formatLkr(inv.balance)} remaining out of ${formatLkr(inv.total)}.`,
        link: `/customer/invoices/${inv._id}`,
        actionLabel: "View Invoice",
        statusLabel: inv.status,
        severity: "action",
        createdAt: inv.createdAt || inv.updatedAt,
      });
    } else if (inv.status === "Paid") {
      items.push({
        id: `invoice:paid:${inv._id}`,
        kind: "notice",
        category: "invoices",
        title: `Payment Receipt (${invRef})`,
        message: `${serviceName} invoice (${formatLkr(inv.total)}) is settled in full.`,
        link: `/customer/invoices/${inv._id}`,
        actionLabel: "View Receipt",
        statusLabel: "Paid",
        severity: "success",
        createdAt: inv.updatedAt || inv.createdAt,
      });
    }
  }
};

const addReviewNotifications = (items, reviews) => {
  for (const rev of reviews) {
    const serviceName = getServiceTitle(rev);
    const note = rev.moderationNote ? String(rev.moderationNote).trim() : "";

    if (rev.status === "approved") {
      items.push({
        id: `review:approved:${rev._id}:${rev.featured ? "feat" : "std"}`,
        kind: "message",
        category: "reviews",
        title: rev.featured
          ? "Review Featured on Homepage!"
          : "Review Approved & Published",
        message: note
          ? `Your review for ${serviceName} is live. Admin note: "${note}"`
          : `Your ${rev.rating}-star review for ${serviceName} is now published.`,
        link: "/customer/reviews",
        actionLabel: "View Reviews",
        statusLabel: rev.featured ? "Featured" : "Approved",
        severity: "success",
        createdAt: rev.reviewedAt || rev.updatedAt || rev.createdAt,
      });
    } else if (rev.status === "rejected") {
      items.push({
        id: `review:rejected:${rev._id}`,
        kind: "message",
        category: "reviews",
        title: "Review Moderation Feedback",
        message: note
          ? `Your review for ${serviceName} was not published: "${note}"`
          : `Your review for ${serviceName} was rejected during moderation.`,
        link: "/customer/reviews",
        actionLabel: "View Reviews",
        statusLabel: "Rejected",
        severity: "warning",
        createdAt: rev.reviewedAt || rev.updatedAt || rev.createdAt,
      });
    } else {
      items.push({
        id: `review:pending:${rev._id}`,
        kind: "notice",
        category: "reviews",
        title: "Review Pending Moderation",
        message: `Your ${rev.rating}-star review for ${serviceName} is queued for admin approval.`,
        link: "/customer/reviews",
        actionLabel: "View Reviews",
        statusLabel: "Pending",
        severity: "info",
        createdAt: rev.createdAt,
      });
    }
  }
};

const addSharedDbNotifications = (items, docs, userIdStr, readSet, dismissedSet) => {
  for (const doc of docs) {
    const rawLink = typeof doc.link === "string" ? doc.link.trim() : "";
    if (rawLink.startsWith("/admin")) continue;

    const itemId = `db:${doc._id}`;
    const dismissedBy = Array.isArray(doc.dismissedBy)
      ? doc.dismissedBy.map((id) => String(id))
      : [];
    if (dismissedBy.includes(userIdStr) || dismissedSet.has(itemId)) {
      continue;
    }

    const readBy = Array.isArray(doc.readBy)
      ? doc.readBy.map((id) => String(id))
      : [];
    const isRead = readBy.includes(userIdStr) || readSet.has(itemId);

    items.push({
      id: itemId,
      kind: doc.kind === "action" || doc.kind === "message" ? doc.kind : "notice",
      category: "system",
      title: doc.title || "Account Notice",
      message: doc.message || "",
      link: rawLink || "/customer/dashboard",
      actionLabel: "Open",
      statusLabel: doc.type ? String(doc.type).replace(/_/g, " ") : "Notice",
      severity: "info",
      read: isRead,
      createdAt: doc.createdAt || doc.updatedAt || new Date(),
    });
  }
};

const buildCustomerNotifications = async (userDoc) => {
  const userId = userDoc._id;
  const userIdStr = String(userId);
  const readSet = new Set(userDoc.readNotificationKeys || []);
  const dismissedSet = new Set(userDoc.dismissedNotificationKeys || []);

  const requests = await ServiceRequest.find({ customer: userId })
    .select("-images")
    .populate("service", "name")
    .sort({ updatedAt: -1 })
    .lean();

  const requestIds = requests.map((r) => r._id);

  const [quotations, bookings, reviews, rawSharedNotifs] = await Promise.all([
    Quotation.find({
      $or: [{ customer: userId }, { request: { $in: requestIds } }],
      status: { $ne: "Draft" },
    })
      .populate("service", "name")
      .sort({ updatedAt: -1 })
      .lean(),
    Booking.find({ customer: userId })
      .populate("service", "name")
      .populate("employee", "firstName lastName")
      .sort({ updatedAt: -1 })
      .lean(),
    Review.find({ customer: userId })
      .populate("service", "name")
      .sort({ updatedAt: -1 })
      .lean(),
    mongoose.connection?.db
      ? mongoose.connection.db
          .collection("notifications")
          .find({
            $or: [{ user: userId }, { customer: userId }, { recipient: userId }],
          })
          .sort({ createdAt: -1 })
          .limit(20)
          .toArray()
      : Promise.resolve([]),
  ]);

  const bookingIds = bookings.map((b) => b._id);
  const invoiceDocs = await populateInvoice(
    Invoice.find({
      $or: [{ customer: userId }, { booking: { $in: bookingIds } }],
    }).sort({ createdAt: -1 })
  );
  const invoices = await formatInvoicesWithPayments(invoiceDocs);
  const reviewedBookingIds = new Set(
    reviews.map((r) => extractEntityIdStr(r.booking)).filter(Boolean)
  );
  const reviewedServiceIds = new Set(
    reviews.map((r) => extractEntityIdStr(r.service)).filter(Boolean)
  );

  const items = [];
  addRequestNotifications(items, requests);
  addQuotationNotifications(items, quotations);
  addBookingNotifications(items, bookings, reviewedBookingIds, reviewedServiceIds);
  addInvoiceNotifications(items, invoices);
  addReviewNotifications(items, reviews);

  if (!userDoc.phone || !String(userDoc.phone).trim()) {
    items.push({
      id: `profile:phone:${userIdStr}`,
      kind: "action",
      category: "profile",
      title: "Add Your Phone Number",
      message: "Keep your contact number updated so technicians can coordinate arrival times smoothly.",
      link: "/customer/profile",
      actionLabel: "Update Profile",
      statusLabel: "Profile Incomplete",
      severity: "action",
      createdAt: userDoc.createdAt || userDoc.updatedAt,
    });
  }

  addSharedDbNotifications(items, rawSharedNotifs, userIdStr, readSet, dismissedSet);

  const visible = items
    .filter((item) => !dismissedSet.has(item.id))
    .map((item) => ({
      ...item,
      read: typeof item.read === "boolean" ? item.read : readSet.has(item.id),
    }));

  visible.sort((a, b) => {
    const timeDiff = getNotificationTimestamp(b) - getNotificationTimestamp(a);
    if (timeDiff !== 0) return timeDiff;
    return String(b.id || "").localeCompare(String(a.id || ""));
  });

  const counts = computeNotificationCounts(visible);

  return { notifications: visible, counts };
};

const computeNotificationCounts = (items = []) => ({
  all: items.length,
  unread: items.filter((n) => !n.read).length,
  action: items.filter((n) => n.kind === "action").length,
  unreadAction: items.filter((n) => n.kind === "action" && !n.read).length,
  notice: items.filter((n) => n.kind === "notice").length,
  message: items.filter((n) => n.kind === "message").length,
});

const normalizeCustomerActivityPath = (rawPath) => {
  if (!rawPath || typeof rawPath !== "string") return "";
  let cleaned = rawPath.trim();
  if (/^https?:\/\//i.test(cleaned)) {
    try {
      cleaned = new URL(cleaned).pathname;
    } catch {
      // Keep raw value if URL parsing fails
    }
  }
  cleaned = cleaned.split(/[?#]/)[0].replace(/\/+$/, "").toLowerCase();
  cleaned = cleaned.replace(/^(\/customer\/requests\/[^/]+)\/edit$/, "$1");
  cleaned = cleaned.replace(/^(\/customer\/quotations\/[^/]+)\/respond$/, "$1");
  return cleaned;
};

const mergeKeys = (existingKeys, additions) => {
  const merged = new Set(existingKeys || []);
  for (const key of additions) {
    if (key) merged.add(key);
  }
  return [...merged].slice(-MAX_STORED_READ_KEYS);
};

const syncDbNotificationUserSet = async (notificationIds, field, userId) => {
  const dbObjectIds = notificationIds
    .filter((id) => typeof id === "string" && id.startsWith("db:"))
    .map((id) => id.slice(3))
    .filter((rawId) => mongoose.Types.ObjectId.isValid(rawId))
    .map((rawId) => new mongoose.Types.ObjectId(rawId));

  if (dbObjectIds.length > 0 && mongoose.connection?.db) {
    await mongoose.connection.db
      .collection("notifications")
      .updateMany(
        {
          _id: { $in: dbObjectIds },
          $or: [{ user: userId }, { customer: userId }, { recipient: userId }],
        },
        { $addToSet: { [field]: userId } }
      );
  }
};

const persistReadNotificationIds = async (userId, ids = []) => {
  const uniqueIds = [...new Set(ids.filter(Boolean))];
  if (!userId || uniqueIds.length === 0) return;

  await User.updateOne(
    { _id: userId },
    {
      $addToSet: { readNotificationKeys: { $each: uniqueIds } },
    }
  );
  await syncDbNotificationUserSet(uniqueIds, "readBy", userId);
};

const markActivityNotificationsRead = async (userId, activityPath) => {
  try {
    const normalizedTarget = normalizeCustomerActivityPath(activityPath);
    if (!userId || !normalizedTarget) {
      return {
        markedIds: [],
        notifications: [],
        counts: computeNotificationCounts([]),
      };
    }

    const userDoc = await User.findById(userId)
      .select(
        "_id phone createdAt updatedAt readNotificationKeys dismissedNotificationKeys"
      )
      .lean();

    if (!userDoc) {
      return {
        markedIds: [],
        notifications: [],
        counts: computeNotificationCounts([]),
      };
    }

    const { notifications } = await buildCustomerNotifications(userDoc);
    const matchedIds = notifications
      .filter(
        (item) =>
          !item.read &&
          normalizeCustomerActivityPath(item.link) === normalizedTarget
      )
      .map((item) => item.id);

    if (matchedIds.length > 0) {
      await persistReadNotificationIds(userId, matchedIds);
    }

    const matchedSet = new Set(matchedIds);
    const updatedNotifications = notifications.map((item) =>
      matchedSet.has(item.id) ? { ...item, read: true } : item
    );

    return {
      markedIds: matchedIds,
      notifications: updatedNotifications,
      counts: computeNotificationCounts(updatedNotifications),
    };
  } catch (error) {
    console.error("Mark activity notifications read error:", error);
    return {
      markedIds: [],
      notifications: null,
      counts: null,
    };
  }
};

const getMyNotifications = async (req, res) => {
  try {
    const userDoc = await User.findById(req.user._id)
      .select("_id phone createdAt updatedAt readNotificationKeys dismissedNotificationKeys")
      .lean();

    if (!userDoc) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const { notifications, counts } = await buildCustomerNotifications(userDoc);

    return res.status(200).json({
      success: true,
      unreadCount: counts.unread,
      counts,
      notifications,
    });
  } catch (error) {
    console.error("Get customer notifications error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve notifications.",
    });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const notificationId = safeDecodeNotificationId(req.params.id);
    if (!notificationId) {
      return res.status(400).json({
        success: false,
        message: "A valid notification ID is required.",
      });
    }

    const userExists = await User.exists({ _id: req.user._id });
    if (!userExists) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    await persistReadNotificationIds(req.user._id, [notificationId]);

    return res.status(200).json({
      success: true,
      message: "Notification marked as read.",
    });
  } catch (error) {
    console.error("Mark notification read error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to mark notification as read.",
    });
  }
};

const markNotificationsReadByActivity = async (req, res) => {
  try {
    const rawPath = req.body?.path || req.body?.activityPath || req.query?.path || "";
    const normalizedPath = normalizeCustomerActivityPath(rawPath);

    if (!normalizedPath) {
      return res.status(400).json({
        success: false,
        message: "Activity path is required.",
      });
    }

    const userExists = await User.exists({ _id: req.user._id });
    if (!userExists) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const result = await markActivityNotificationsRead(req.user._id, normalizedPath);

    return res.status(200).json({
      success: true,
      markedCount: result.markedIds.length,
      markedIds: result.markedIds,
      unreadCount: result.counts?.unread ?? 0,
      counts: result.counts,
      notifications: result.notifications || [],
    });
  } catch (error) {
    console.error("Mark notifications read by activity error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to sync notifications for activity.",
    });
  }
};

const markAllNotificationsRead = async (req, res) => {
  try {
    const userDoc = await User.findById(req.user._id)
      .select(
        "_id phone createdAt updatedAt readNotificationKeys dismissedNotificationKeys"
      )
      .lean();

    if (!userDoc) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const { notifications } = await buildCustomerNotifications(userDoc);
    const ids = notifications.map((n) => n.id);
    await persistReadNotificationIds(req.user._id, ids);

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
    });
  } catch (error) {
    console.error("Mark all notifications read error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to mark notifications as read.",
    });
  }
};

const dismissNotification = async (req, res) => {
  try {
    const notificationId = safeDecodeNotificationId(req.params.id);
    if (!notificationId) {
      return res.status(400).json({
        success: false,
        message: "A valid notification ID is required.",
      });
    }

    const userDoc = await User.findById(req.user._id).select(
      "readNotificationKeys dismissedNotificationKeys"
    );
    if (!userDoc) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    userDoc.readNotificationKeys = mergeKeys(userDoc.readNotificationKeys, [notificationId]);
    userDoc.dismissedNotificationKeys = mergeKeys(userDoc.dismissedNotificationKeys, [
      notificationId,
    ]);
    await userDoc.save();

    await syncDbNotificationUserSet([notificationId], "readBy", req.user._id);
    await syncDbNotificationUserSet([notificationId], "dismissedBy", req.user._id);

    return res.status(200).json({
      success: true,
      message: "Notification removed.",
    });
  } catch (error) {
    console.error("Dismiss notification error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to remove notification.",
    });
  }
};

const clearSeenNotifications = async (req, res) => {
  try {
    const userDoc = await User.findById(req.user._id).select(
      "_id phone createdAt updatedAt readNotificationKeys dismissedNotificationKeys"
    );

    if (!userDoc) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const { notifications } = await buildCustomerNotifications(userDoc.toObject());
    const seenIds = notifications.filter((n) => n.read).map((n) => n.id);

    if (seenIds.length > 0) {
      userDoc.dismissedNotificationKeys = mergeKeys(
        userDoc.dismissedNotificationKeys,
        seenIds
      );
      await userDoc.save();
      await syncDbNotificationUserSet(seenIds, "dismissedBy", req.user._id);
    }

    return res.status(200).json({
      success: true,
      removedCount: seenIds.length,
      message: "Seen notifications removed.",
    });
  } catch (error) {
    console.error("Clear seen notifications error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to remove seen notifications.",
    });
  }
};

module.exports = {
  getMyNotifications,
  markNotificationRead,
  markNotificationsReadByActivity,
  markAllNotificationsRead,
  dismissNotification,
  clearSeenNotifications,
  buildCustomerNotifications,
  markActivityNotificationsRead,
};
