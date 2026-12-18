import { Outlet, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminRoutes from "./routes/AdminRoutes";
import AppRoutes from "./routes/AppRoutes";
import ProtectedRoute from "./routes/ProtectedRoute";
import { ThemeProvider } from "./context/ThemeContext";
import EmployeeNavigation from "./components/layout/EmployeeNavigation";
import TopBar from "./components/layout/TopBar";
import EmployeeDashboard from "./pages/employee/dashboard/Dashboard";
import Assignments from "./pages/employee/jobs/Assignments";
import JobDetails from "./pages/employee/jobs/JobDetails";
import Attendance from "./pages/employee/attendance/Attendance";
import EmployeeProfile from "./pages/employee/profile/Profile";
import EmployeeRegister from "./pages/employee/auth/Register";

const EmployeeLayout = () => (
  <div className="employee-portal min-h-screen">
    <div className="min-h-screen pb-24 lg:pb-0 lg:pl-64">
      <TopBar />
      <Outlet />
    </div>
    <EmployeeNavigation />
  </div>
);

const App = () => (
  <>
    <Toaster
      position="top-right"
      toastOptions={{
        style: {
          background: "var(--toast-bg)",
          color: "var(--toast-fg)",
          border: "1px solid var(--toast-border)",
        },
      }}
    />
    <Routes>
      <Route
        path="/admin-login"
        element={
          <ThemeProvider>
            <AdminLogin />
          </ThemeProvider>
        }
      />
      <Route
        path="/admin/*"
        element={
          <ThemeProvider>
            <ProtectedRoute>
              <AdminRoutes />
            </ProtectedRoute>
          </ThemeProvider>
        }
      />
      <Route
        path="/employee/register"
        element={
          <div className="employee-portal">
            <EmployeeRegister />
          </div>
        }
      />
      <Route
        path="/employee"
        element={
          <ProtectedRoute allowedRoles={["employee"]}>
            <EmployeeLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<EmployeeDashboard />} />
        <Route path="assignments" element={<Assignments />} />
        <Route path="assignments/:id" element={<JobDetails />} />
        <Route path="attendance" element={<Attendance />} />
        <Route path="profile" element={<EmployeeProfile />} />
      </Route>
      <Route path="*" element={<AppRoutes />} />
    </Routes>
  </>
);

export default App;