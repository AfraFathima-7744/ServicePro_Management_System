const path = require("path");

const routes = (file) => path.join(__dirname, "routes", file);

module.exports = (mount) => {
  mount("/api/registrations", routes("registrationRoutes"));
  mount("/api/attendance", routes("attendanceRoutes"));
  mount("/api/photos", routes("jobPhotoRoutes"));
  mount("/api/checklists", routes("checklistRoutes"));
  mount("/api/notes", routes("jobNoteRoutes"));
  mount("/api/completion", routes("completionRoutes"));
  mount("/api/employee", routes("employeeJobRoutes"));
};