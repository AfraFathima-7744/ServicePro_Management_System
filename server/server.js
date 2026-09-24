require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorHandler");

connectDB();
require("./models/Counter");
require("./models/Category");
require("./models/Service");
require("./models/ChecklistTemplate");
require("./models/Quotation");
require("./models/Booking");
require("./models/Invoice");
require("./models/Payment");
require("./models/AuditLog");
console.log("✔ All 9 models loaded successfully");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "ServicePro API is running" });
});

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});