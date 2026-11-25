const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema({ data: Buffer, contentType: String }, { _id: false });

const employeeProfileSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    nicNumber: { type: String, required: true, trim: true, uppercase: true },
    skillCategory: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
    nicFrontImage: { type: imageSchema, required: true, select: false },
    nicBackImage: { type: imageSchema, required: true, select: false },
    profilePhoto: { type: imageSchema, required: true, select: false },
    registrationStatus: {
      type: String,
      enum: ["Pending Approval", "Approved", "Rejected"],
      default: "Pending Approval",
    },
    rejectionReason: { type: String, trim: true },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    employeeId: { type: String, unique: true, sparse: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { collection: "employeeprofiles", timestamps: true }
);

module.exports =
  mongoose.models.EmployeeProfile || mongoose.model("EmployeeProfile", employeeProfileSchema);