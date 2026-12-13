import { Navigate, Route, Routes } from "react-router-dom";
import AdminLayout from "../components/layout/AdminLayout";
import AdminDashboard from "../pages/admin/AdminDashboard";
import Catalog from "../pages/admin/Catalog";
import UserManagement from "../pages/admin/Users";
import ChecklistTemplates from "../pages/admin/ChecklistTemplates";
import RequestReview from "../pages/admin/RequestReview";
import QuotationList from "../pages/admin/QuotationList";
import QuotationBuilder from "../pages/admin/QuotationBuilder";
import BookingCalendar from "../pages/admin/BookingCalendar";
import InvoiceList from "../pages/admin/InvoiceList";
import Reports from "../pages/admin/Reports";
import Registrations from "../pages/admin/Registrations"
import Reviews from "../pages/admin/Reviews";

const AdminRoutes = () => (
  <Routes>
    <Route element={<AdminLayout />}>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<AdminDashboard />} />
      <Route path="catalog" element={<Catalog />} />
      <Route path="users" element={<UserManagement />} />
      <Route path="sop-templates" element={<ChecklistTemplates />} />
      <Route path="requests" element={<RequestReview />} />
      <Route path="quotations" element={<QuotationList />} />
      <Route path="quotations/new" element={<QuotationBuilder />} />
      <Route path="quotations/:id/edit" element={<QuotationBuilder />} />
      <Route path="bookings" element={<BookingCalendar />} />
      <Route path="invoices" element={<InvoiceList />} />
      <Route path="reports" element={<Reports />} />
      <Route path="registrations" element={<Registrations />} />
      <Route path="reviews" element={<Reviews />} />
      <Route
        path="*"
        element={<p className="text-sm text-slate-500">This page does not exist.</p>}
      />
    </Route>
  </Routes>
);

export default AdminRoutes;