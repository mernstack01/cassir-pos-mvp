import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { useCartStore } from "../store/cartStore";

export const Layout = () => {
  const { user, logout } = useAuthStore();
  const lineCount = useCartStore((state) => state.lines.length);
  const navigate = useNavigate();

  const signOut = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink className="brand" to="/">Cassir POS</NavLink>
        {user && (
          <nav>
            <NavLink to="/products">Products</NavLink>
            <NavLink to="/cart">Cart <ShoppingCart size={16} /> {lineCount}</NavLink>
            {user.role === "admin" && <NavLink to="/admin/report">Admin Report</NavLink>}
          </nav>
        )}
        {user && (
          <div className="session">
            <span>{user.name} · {user.tenantId}</span>
            <button onClick={signOut}>Logout</button>
          </div>
        )}
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
};
