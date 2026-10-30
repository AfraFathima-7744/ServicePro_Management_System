import { Navigate, Route, Routes } from "react-router-dom";
import AdminLayout from "../components/layout/AdminLayout";
import Catalog from "../pages/admin/Catalog";

const AdminRoutes = () => (
  <Routes>
    <Route element={<AdminLayout />}>
      <Route index element={<Navigate to="catalog" replace />} />
      <Route path="catalog" element={<Catalog />} />
    </Route>
  </Routes>
);

export default AdminRoutes;