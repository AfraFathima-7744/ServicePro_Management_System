const Notification = require("../models/Notification");
const EmployeeProfile = require("../models/EmployeeProfile");
const Booking = require("../models/Booking");
const asyncHandler = require("../utils/asyncHandler");
const { syncDeclineNotifications } = require("../services/declineService");
const backgroundJob = require("../utils/backgroundJob");

const isId = (v) => /^[a-f\d]{24}$/i.test(String(v));

const syncRegistrationNotifications = async () => {
  try {
    const pending = await EmployeeProfile.find({
      registrationStatus: "Pending Approval",
    })
      .select("firstName lastName createdAt")
      .populate("skillCategory", "name")
      .lean();

    if (!pending.length) return;

    const known = new Set(
      await Notification.distinct("refId", {
        type: "employee_registration",
        refId: { $in: pending.map((p) => String(p._id)) },
      })
    );

    for (const p of pending) {
      if (known.has(String(p._id))) continue;

      try {
        await Notification.create({
          type: "employee_registration",
          title: "New employee registration",
          message: `${p.firstName} ${p.lastName} applied to join${
            p.skillCategory?.name ? ` as ${p.skillCategory.name}` : ""
          }.`,
          link: "/admin/registrations",
          refId: String(p._id),
          createdAt: p.createdAt,
        });
      } catch (err) {
        if (err.code !== 11000) throw err;
      }
    }
  } catch (error) {
    console.error("Registration notification sync failed:", error.message);
  }
};


// Background notification sync
const kickNotificationSync = backgroundJob(
  () =>
    Promise.all([
      syncRegistrationNotifications(),
      syncDeclineNotifications(),
    ]),
  20000,
  "notification sync"
);


// Which notifications the admin has already dealt with
const findResolved = async (items) => {
  const resolved = new Set();

  const declines = items.filter(
    (n) =>
      n.type === "assignment_declined" &&
      isId(n.meta?.bookingObjectId)
  );

  if (declines.length) {
    const bookings = await Booking.find({
      _id: {
        $in: declines.map((n) => n.meta.bookingObjectId),
      },
    }).select("employee status");

    const byId = new Map(
      bookings.map((b) => [String(b._id), b])
    );

    declines.forEach((n) => {
      const b = byId.get(String(n.meta.bookingObjectId));

      const stillWaiting =
        b &&
        b.status === "Assigned" &&
        b.employee &&
        String(b.employee) === String(n.meta.employeeId);

      if (!stillWaiting) {
        resolved.add(String(n._id));
      }
    });
  }


  const regs = items.filter(
    (n) =>
      n.type === "employee_registration" &&
      isId(n.refId)
  );

  if (regs.length) {
    const profiles = await EmployeeProfile.find({
      _id: {
        $in: regs.map((n) => n.refId),
      },
    }).select("registrationStatus");

    const byId = new Map(
      profiles.map((p) => [String(p._id), p])
    );

    regs.forEach((n) => {
      const p = byId.get(String(n.refId));

      if (!p || p.registrationStatus !== "Pending Approval") {
        resolved.add(String(n._id));
      }
    });
  }

  return resolved;
};


// @route GET /api/admin/notifications
const getNotifications = asyncHandler(async (req, res) => {
  // Start sync in background without delaying response
  kickNotificationSync();

  const me = String(req.user._id);

  const [items, unreadCount] = await Promise.all([
    Notification.find().sort({ createdAt: -1 }).limit(20),
    Notification.countDocuments({
      readBy: { $ne: req.user._id },
    }),
  ]);

  const resolved = await findResolved(items);

  res.json({
    success: true,
    unreadCount,
    data: items.map((n) => ({
      _id: n._id,
      type: n.type,
      title: n.title,
      message: n.message,
      link: n.link,
      meta: n.meta || {},
      createdAt: n.createdAt,
      read: n.readBy.some(
        (id) => String(id) === me
      ),
      resolved: resolved.has(String(n._id)),
    })),
  });
});


// @route PATCH /api/admin/notifications/:id/read
const markRead = asyncHandler(async (req, res) => {
  if (!isId(req.params.id)) {
    res.status(404);
    throw new Error("Notification not found");
  }

  await Notification.updateOne(
    { _id: req.params.id },
    {
      $addToSet: {
        readBy: req.user._id,
      },
    }
  );

  res.json({ success: true });
});


// @route PATCH /api/admin/notifications/read-all
const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    {
      readBy: {
        $ne: req.user._id,
      },
    },
    {
      $addToSet: {
        readBy: req.user._id,
      },
    }
  );

  res.json({ success: true });
});


module.exports = {
  getNotifications,
  markRead,
  markAllRead,
  kickNotificationSync,
};