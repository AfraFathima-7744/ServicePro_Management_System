const path = require("path");

const routes = (file) => path.join(__dirname, "routes", file);

module.exports = (mount) => {
  mount("/api/requests", routes("requestRoutes"));
  mount("/api/quotations", routes("quotationRoutes"));
  mount("/api/bookings", routes("bookingRoutes"));
  mount("/api/reviews", routes("reviewRoutes"));
};