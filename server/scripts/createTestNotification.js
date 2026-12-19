require("dotenv").config();
const mongoose = require("mongoose");
const notifyAdmins = require("../utils/notifyAdmins");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await notifyAdmins({
    type: "employee_registration",
    title: "New employee registration",
    message: "Test Employee wants to join ServicePro",
    link: "/admin/users",
    refId: `test-${Date.now()}`,
  });
  console.log("Test notification created");
  process.exit(0);
})();