import { useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";

import Home from "../pages/public/Home";
import Services from "../pages/public/Services";
import ServiceDetails from "../pages/public/ServiceDetails";
import NotFound from "../pages/public/NotFound";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";

import Dashboard from "../pages/customer/Dashboard";
import Requests from "../pages/customer/Requests";
import Quotations from "../pages/customer/Quotations";
import Bookings from "../pages/customer/Bookings";
import Invoices from "../pages/customer/Invoices";
import CustomerReviews from "../pages/customer/CustomerReviews";

import CustomerLayout from "../components/layout/CustomerLayout";
import ProtectedRoute from "./ProtectedRoute";

import CreateRequest from "../pages/customer/CreateRequest";
import RequestDetails from "../pages/customer/RequestDetails";
import QuotationDetails from "../pages/customer/QuotationDetails";
import BookingDetails from "../pages/customer/BookingDetails";
import InvoiceDetails from "../pages/customer/InvoiceDetails";
import SubmitReview from "../pages/customer/SubmitReview";
import CustomerProfile from "../components/customer/Profile";



const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
};

const AppRoutes = () => {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>

        {/* Public */}
        <Route path="/" element={<Home />} />
        <Route path="/services" element={<Services />} />
        <Route
          path="/services/:serviceId"
          element={<ServiceDetails />}
        />

        {/* Authentication */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Customer */}
        <Route
          path="/customer"
          element={
            <ProtectedRoute allowedRoles={["customer"]}>
              <CustomerLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route
            path="dashboard"
            element={<Dashboard />}
          />

          <Route
            path="requests"
            element={<Requests />}
          />

          <Route
            path="quotations"
            element={<Quotations />}
          />

          <Route
            path="bookings"
            element={<Bookings />}
          />

          <Route
            path="invoices"
            element={<Invoices />}
          />

          <Route
            path="reviews"
            element={<CustomerReviews />}
          />

          <Route
            path="requests/new"
            element={<CreateRequest />}
          />

          <Route
            path="requests/:requestId/edit"
            element={<RequestDetails defaultEditing />}
          />

          <Route
            path="requests/:requestId"
            element={<RequestDetails />}
          />

          <Route
            path="quotations/:quotationId"
            element={<QuotationDetails />}
          />

          <Route
            path="quotations/:quotationId/respond"
            element={<QuotationDetails />}
          />

          <Route
            path="bookings/:bookingId"
            element={<BookingDetails />}
          />


          <Route
            path="invoices/:invoiceId"
            element={<InvoiceDetails />}
          />

          <Route
            path="bookings/:bookingId/review"
            element={<SubmitReview />}
          />

          <Route
            path="profile"
            element={<CustomerProfile />}
          />
        </Route>

        {/* Fallback 404 */}
        <Route path="*" element={<NotFound />} />

      </Routes>
    </BrowserRouter>
  );
};

export default AppRoutes;