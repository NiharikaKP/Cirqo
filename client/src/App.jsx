import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import { GuestRoute, ProtectedRoute } from "./components/RouteGuards";
import StartupScreen from "./components/StartupScreen";
import HomePage from "./pages/HomePage";
import JoinPage from "./pages/JoinPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import WorkspacePage from "./pages/WorkspacePage";
import { useAuthStore } from "./store/authStore";

export default function App() {
  const status = useAuthStore((state) => state.status);
  const init = useAuthStore((state) => state.init);

  // Until we know if the saved token is valid, show neither login nor chat.
  if (status === "loading" || status === "offline") {
    return <StartupScreen offline={status === "offline"} onRetry={init} />;
  }

  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/join/:inviteCode" element={<JoinPage />} />
          <Route path="/w/:workspaceId/:channelId?" element={<WorkspacePage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
