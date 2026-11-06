import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminRoutes from "./routes/AdminRoutes";
import ProtectedRoute from "./routes/ProtectedRoute";
import { ThemeProvider } from "./context/ThemeContext";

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
        path="/login"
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
      <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
    </Routes>
  </>
);

export default App;