const mongoose = require("mongoose");
const Category = require("../../../models/Category");

const SAFE_PROFILE_PROJECTION = {
  nicFrontImage: 0,
  nicBackImage: 0,
  nicNumber: 0,
  reviewedBy: 0,
  "profilePhoto.data": 0,
};

const extractEmployeeRef = (emp) => {
  if (!emp) return { idStr: "", email: "", obj: null };
  if (typeof emp === "object" && emp._id) {
    return {
      idStr: String(emp._id),
      email: emp.email ? String(emp.email).toLowerCase().trim() : "",
      obj: emp,
    };
  }
  const rawStr = String(emp).trim();
  return {
    idStr: mongoose.Types.ObjectId.isValid(rawStr) ? rawStr : "",
    email: "",
    obj: null,
  };
};

const buildEmployeeProfileMap = async (employeeValues = []) => {
  const profileByUserId = new Map();
  const profileByEmail = new Map();
  const categoryNameMap = new Map();

  if (!mongoose.connection?.db) {
    return { profileByUserId, profileByEmail, categoryNameMap };
  }

  const userObjectIds = [];
  const seenIds = new Set();
  const emails = new Set();

  for (const emp of employeeValues) {
    const { idStr, email } = extractEmployeeRef(emp);
    if (idStr && !seenIds.has(idStr)) {
      seenIds.add(idStr);
      userObjectIds.push(new mongoose.Types.ObjectId(idStr));
    }
    if (email) {
      emails.add(email);
    }
  }

  if (userObjectIds.length === 0 && emails.size === 0) {
    return { profileByUserId, profileByEmail, categoryNameMap };
  }

  const orFilters = [];
  if (userObjectIds.length > 0) {
    orFilters.push({ user: { $in: userObjectIds } });
  }
  if (emails.size > 0) {
    orFilters.push({ email: { $in: Array.from(emails) } });
  }

  try {
    const profiles = await mongoose.connection.db
      .collection("employeeprofiles")
      .find({ $or: orFilters }, { projection: SAFE_PROFILE_PROJECTION })
      .toArray();

    const categoryIds = [];
    const seenCatIds = new Set();

    for (const profile of profiles) {
      if (profile.user) {
        profileByUserId.set(String(profile.user), profile);
      }
      if (profile.email) {
        profileByEmail.set(String(profile.email).toLowerCase().trim(), profile);
      }
      if (
        profile.skillCategory &&
        mongoose.Types.ObjectId.isValid(profile.skillCategory)
      ) {
        const catStr = String(profile.skillCategory);
        if (!seenCatIds.has(catStr)) {
          seenCatIds.add(catStr);
          categoryIds.push(new mongoose.Types.ObjectId(catStr));
        }
      }
    }

    if (categoryIds.length > 0) {
      const categories = await Category.find({ _id: { $in: categoryIds } })
        .select("name")
        .lean();
      for (const cat of categories) {
        categoryNameMap.set(String(cat._id), cat.name || "");
      }
    }
  } catch (err) {
    console.error("Employee profile enrichment lookup error:", err);
  }

  return { profileByUserId, profileByEmail, categoryNameMap };
};

const formatEmployeeProfileSummary = (emp, enrichmentContext) => {
  if (!emp) return null;

  const { idStr, email, obj } = extractEmployeeRef(emp);
  if (!idStr && !obj) return null;

  const { profileByUserId, profileByEmail, categoryNameMap } =
    enrichmentContext || {};

  const profile =
    (idStr && profileByUserId?.get(idStr)) ||
    (email && profileByEmail?.get(email)) ||
    null;

  if (!obj && !profile) return null;

  let skillCategoryName = "";
  if (
    profile?.skillCategory &&
    mongoose.Types.ObjectId.isValid(profile.skillCategory)
  ) {
    skillCategoryName =
      categoryNameMap?.get(String(profile.skillCategory)) || "";
  } else if (typeof profile?.skillCategory === "string") {
    skillCategoryName = profile.skillCategory;
  }

  const uniqueSkills = [
    ...new Set(
      [
        ...(Array.isArray(obj?.skills) ? obj.skills : []),
        profile?.skill,
        ...(Array.isArray(profile?.skillGroups) ? profile.skillGroups : []),
        skillCategoryName,
      ]
        .map((s) => (typeof s === "string" ? s.trim() : ""))
        .filter(Boolean)
    ),
  ];

  const resolvedId = obj?._id || profile?.user || idStr;
  let photoUrl = "";
  if (typeof profile?.profilePhoto === "string" && profile.profilePhoto.trim()) {
    photoUrl = profile.profilePhoto.startsWith("data:")
      ? `/api/bookings/employee-photo/${resolvedId}`
      : profile.profilePhoto.trim();
  } else if (profile?.profilePhoto?.contentType && resolvedId) {
    photoUrl = `/api/bookings/employee-photo/${resolvedId}`;
  }

  return {
    _id: resolvedId,
    firstName: obj?.firstName || profile?.firstName || "",
    lastName: obj?.lastName || profile?.lastName || "",
    email: obj?.email || profile?.email || "",
    phone: obj?.phone || profile?.phone || "",
    employeeId: profile?.employeeId || "",
    verified: profile?.registrationStatus === "Approved",
    skills: uniqueSkills,
    photoUrl,
    memberSince: obj?.createdAt || profile?.createdAt || null,
  };
};

module.exports = {
  buildEmployeeProfileMap,
  formatEmployeeProfileSummary,
};
