import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

// Pages for logged-in users. Guests go to /login, and we remember where they wanted to go.
export function ProtectedRoute() {
  const isLoggedIn = useAuthStore((state) => state.status === "user");
  const location = useLocation();

  if (!isLoggedIn) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

// Login and register. Logged-in users go to the page they wanted, or to the home page.
export function GuestRoute() {
  const isLoggedIn = useAuthStore((state) => state.status === "user");
  const location = useLocation();

  if (isLoggedIn) return <Navigate to={location.state?.from || "/"} replace />;
  return <Outlet />;
}
