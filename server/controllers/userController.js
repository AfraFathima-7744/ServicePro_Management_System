const bcrypt = require("bcryptjs");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const logAction = require("../utils/logAction");

// @route GET /api/admin/users?role=employee&search=xxx
const getUsers = asyncHandler(async (req, res) => {
  const { role, search } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (search) {
    filter.$or = [
      { firstName: { $regex: search, $options: "i" } },
      { lastName: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, data: users });
});

// @route GET /api/admin/users/:id
const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  res.json({ success: true, data: user });
});

// @route POST /api/admin/users/employee
const createEmployee = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, phone, password, skills } = req.body;

    if (!/^\S+@\S+\.\S+$/.test(email)) {
    res.status(400);
    throw new Error("Please enter a valid email address.");
  }
  if (String(password).length < 6) {
    res.status(400);
    throw new Error("Password must be at least 6 characters.");
  }

  if (!firstName || !lastName || !email || !password) {
    res.status(400);
    throw new Error("First name, last name, email and password are required.");
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(409);
    throw new Error("An account with this email already exists.");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const employee = await User.create({
    firstName,
    lastName,
    email: email.toLowerCase(),
    phone,
    password: hashedPassword,
    role: "employee",
    skills: skills || [],
  });

  await logAction({
    user: req.user._id,
    module: "Users",
    recordId: employee._id.toString(),
    action: "Created",
    newValue: "employee",
  });

  res.status(201).json({
    success: true,
    data: {
      id: employee._id,
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email,
      role: employee.role,
      skills: employee.skills,
    },
  });
});

// @route PATCH /api/admin/users/:id/skills
const updateEmployeeSkills = asyncHandler(async (req, res) => {
  const { skills } = req.body;

  if (!Array.isArray(skills)) {
    res.status(400);
    throw new Error("Skills must be an array of strings.");
  }

  const user = await User.findById(req.params.id);
  if (!user || user.role !== "employee") {
    res.status(404);
    throw new Error("Employee not found");
  }

  user.skills = skills;
  await user.save();

  res.json({ success: true, data: { id: user._id, skills: user.skills } });
});

// @route PATCH /api/admin/users/:id/status
const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

    if (user.role === "admin") {
    res.status(400);
    throw new Error("Admin accounts cannot be deactivated.");
  }

  const oldStatus = user.isActive;
  user.isActive = !user.isActive;
  await user.save();

  await logAction({
    user: req.user._id,
    module: "Users",
    recordId: user._id.toString(),
    action: "Status Change",
    oldValue: oldStatus ? "active" : "inactive",
    newValue: user.isActive ? "active" : "inactive",
  });

  res.json({ success: true, data: { id: user._id, isActive: user.isActive } });
});

module.exports = { getUsers, getUserById, createEmployee, updateEmployeeSkills, toggleUserStatus };