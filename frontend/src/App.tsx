import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Login } from "./pages/Login";
import { ProductSearch } from "./pages/ProductSearch";
import { Cart } from "./pages/Cart";
import { Checkout } from "./pages/Checkout";
import { Receipt } from "./pages/Receipt";
import { AdminReport } from "./pages/AdminReport";

export const App = () => (
  <Routes>
    <Route element={<Layout />}>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Navigate to="/products" replace />} />
        <Route path="/products" element={<ProductSearch />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/receipt/:orderId" element={<Receipt />} />
        <Route path="/admin/report" element={<AdminReport />} />
      </Route>
    </Route>
  </Routes>
);
