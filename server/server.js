require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorHandler");

connectDB();

const app = express();

app.use(cors());
app.use(express.json());

const { kickInvoiceSync } = require("./services/invoiceService");
const { kickBookingSync } = require("./services/bookingService");
const { kickNotificationSync } = require("./controllers/notificationController");

// Reading invoices starts the check in the background and answers straight away
const ensureInvoices = (req, res, next) => {
  if (req.method === "GET") kickInvoiceSync();
  next();
};

app.use("/api/admin/invoices", ensureInvoices);
app.use("/api/invoices", ensureInvoices);

app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "ServicePro API is running" });
});

// Public company details (used by the customer invoice page)
app.get("/api/contact", async (req, res) => {
  try {
    const contact = await mongoose.connection.db
      .collection("contactdetails")
      .find({ isActive: { $ne: false } })
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(1)
      .next();
    res.json({ success: true, contact: contact || null });
  } catch (error) {
    res.json({ success: true, contact: null });
  }
});

// Routes — MUST come before notFound/errorHandler
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/categories", require("./routes/categoryRoutes"));
app.use("/api/services", require("./routes/serviceRoutes"));
app.use("/api/admin/users", require("./routes/userRoutes"));
app.use("/api/admin/users", require("./routes/userRoutes"));
app.use("/api/admin/checklist-templates", require("./routes/checklistTemplateRoutes"));
app.use("/api/admin/audit-logs", require("./routes/auditLogRoutes"));
app.use("/api/admin/requests", require("./routes/requestRoutes"));
app.use("/api/admin/quotations", require("./routes/quotationRoutes"));
app.use("/api/admin/bookings", require("./routes/bookingRoutes"));
app.use("/api/admin/invoices", require("./routes/invoiceRoutes"));


app.use("/api/admin/reports", require("./routes/reportRoutes"));
app.use("/api/admin/notifications", require("./routes/notificationRoutes"));
app.use("/api/admin/registrations", require("./routes/registrationAdminRoutes"));
app.use("/api/admin/booking-progress", require("./routes/bookingProgressRoutes"));
app.use("/api/admin/reviews", require("./routes/reviewAdminRoutes"));
app.use("/api/admin/company", require("./routes/companyRoutes"));
require("./modules")(app);

// Error handling — ALWAYS LAST
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

const expireOldQuotes = require("./utils/expireQuotes");
// ...after connectDB();
setInterval(expireOldQuotes, 60 * 60 * 1000); // every hour
expireOldQuotes(); // also run once on startup

// All background checks run on one timer, one at a time, and never make a page wait
const runBackgroundChecks = () => {
  kickBookingSync();
  kickInvoiceSync();
  kickNotificationSync();
};

setInterval(runBackgroundChecks, 20 * 1000);
setTimeout(runBackgroundChecks, 5 * 1000);