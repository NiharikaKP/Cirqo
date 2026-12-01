import { Navigate, Route, Routes } from "react-router-dom";
import { GuestRoute, ProtectedRoute } from "./components/RouteGuards";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import WorkspacePage from "./pages/WorkspacePage";
import StartupScreen from "./components/StartupScreen";
import { useAuthStore } from "./store/authStore";

export default function App() {
  const status = useAuthStore((state) => state.status);

  // Until we know if the saved token is valid, show neither login nor chat.
  if (status === "loading" || status === "offline") {
    return <StartupScreen offline={status === "offline"} />;
  }

  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<WorkspacePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
