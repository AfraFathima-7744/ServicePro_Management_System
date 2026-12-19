const EmployeeProfile = require("../models/EmployeeProfile");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const Category = require("../models/Category");

const STATUSES = ["Pending Approval", "Approved", "Rejected"];
const IMAGE_FIELDS = {
  "nic-front": "nicFrontImage",
  "nic-back": "nicBackImage",
  photo: "profilePhoto",
};

const fail = (res, code, message) => {
  res.status(code);
  throw new Error(message);
};

const checkId = (id, res) => {
  if (!/^[a-f\d]{24}$/i.test(String(id))) fail(res, 404, "Registration not found");
};

const cleanSkills = (value, res) => {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) fail(res, 400, "Skills must be a list.");
  const out = [...new Set(value.map((s) => String(s ?? "").trim()).filter(Boolean))];
  if (out.length > 10) fail(res, 400, "At most 10 skills are allowed.");
  if (out.some((s) => s.length > 40)) fail(res, 400, "Each skill must be 40 characters or fewer.");
  return out;
};

const nextEmployeeId = async () => {
  const prefix = `EMP-${new Date().getFullYear()}-`;
  const count = await EmployeeProfile.countDocuments({ employeeId: new RegExp(`^${prefix}`) });
  return `${prefix}${String(count + 1).padStart(4, "0")}`;
};

// @route GET /api/admin/registrations?status=Pending Approval
const listRegistrations = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = STATUSES.includes(status) ? { registrationStatus: status } : {};

  const [items, countRows] = await Promise.all([
    EmployeeProfile.find(filter)
      .populate("skillCategory", "name")
      .populate("user", "isActive skills")
      .sort({ createdAt: -1 }),
    EmployeeProfile.aggregate([{ $group: { _id: "$registrationStatus", count: { $sum: 1 } } }]),
  ]);

  const byStatus = Object.fromEntries(countRows.map((r) => [r._id, r.count]));

  res.json({
    success: true,
    counts: {
      pending: byStatus["Pending Approval"] || 0,
      approved: byStatus.Approved || 0,
      rejected: byStatus.Rejected || 0,
    },
    data: items,
  });
});

// @route GET /api/admin/registrations/:id/image/:kind  (nic-front | nic-back | photo)
const getRegistrationImage = asyncHandler(async (req, res) => {
  checkId(req.params.id, res);
  const field = IMAGE_FIELDS[req.params.kind];
  if (!field) fail(res, 404, "Image not found");

  const profile = await EmployeeProfile.findById(req.params.id).select(`+${field}`);
  const image = profile?.[field];
  if (!image?.data) fail(res, 404, "Image not found");

  const safeType = /^image\/(jpeg|png|webp|gif)$/.test(image.contentType || "")
    ? image.contentType
    : "application/octet-stream";

  res.set({
    "Content-Type": safeType,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  });
  res.send(image.data);
});

// @route PATCH /api/admin/registrations/:id/approve   body: { skills? }
const approveRegistration = asyncHandler(async (req, res) => {
  checkId(req.params.id, res);
  const profile = await EmployeeProfile.findById(req.params.id);
  if (!profile) fail(res, 404, "Registration not found");
  if (profile.registrationStatus === "Approved") fail(res, 400, "This registration is already approved.");
  if (!profile.user) fail(res, 400, "This registration has no linked account.");

  const user = await User.findById(profile.user);
  if (!user) fail(res, 400, "The linked account no longer exists.");

  const skills = cleanSkills(req.body.skills, res);

    // never leave an approved employee without the skill they registered with
  const registered = (await Category.findById(profile.skillCategory).select("name").lean())?.name;
  const finalSkills = [
    ...new Set(
      (skills && skills.length ? skills : [...(user.skills || []), registered]).filter(Boolean)
    ),
  ];

  const update = {
    registrationStatus: "Approved",
    reviewedBy: req.user._id,
    reviewedAt: new Date(),
    rejectionReason: "",
  };

  let saved = null;
  for (let attempt = 0; attempt < 5 && !saved; attempt += 1) {
    if (!profile.employeeId) update.employeeId = await nextEmployeeId();
    try {
      saved = await EmployeeProfile.findByIdAndUpdate(profile._id, { $set: update }, { new: true });
    } catch (err) {
      if (err.code !== 11000) throw err; // employee ID taken, try the next number
    }
  }
  if (!saved) fail(res, 500, "Could not create an employee ID. Please try again.");

    const userUpdate = { isActive: true, skills: finalSkills };
  await User.findByIdAndUpdate(profile.user, { $set: userUpdate });

  res.json({ success: true, data: { _id: saved._id, employeeId: saved.employeeId } });
});

// @route PATCH /api/admin/registrations/:id/reject   body: { reason }
const rejectRegistration = asyncHandler(async (req, res) => {
  checkId(req.params.id, res);
  const reason = String(req.body.reason ?? "").trim();
  if (reason.length < 5) fail(res, 400, "Please give a reason of at least 5 characters.");
  if (reason.length > 500) fail(res, 400, "The reason must be 500 characters or fewer.");

  const profile = await EmployeeProfile.findById(req.params.id);
  if (!profile) fail(res, 404, "Registration not found");
  if (profile.registrationStatus !== "Pending Approval") {
    fail(res, 400, "Only pending registrations can be rejected.");
  }

  await EmployeeProfile.findByIdAndUpdate(profile._id, {
    $set: {
      registrationStatus: "Rejected",
      rejectionReason: reason,
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
    },
  });

  res.json({ success: true });
});

module.exports = {
  listRegistrations,
  getRegistrationImage,
  approveRegistration,
  rejectRegistration,
};