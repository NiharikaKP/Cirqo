import { GoogleOAuthProvider } from "@react-oauth/google";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App";
import { GOOGLE_CLIENT_ID } from "./lib/google";
import { useAuthStore } from "./store/authStore";
import "./index.css";

// Called here and not in a component, so it runs exactly once per page load.
useAuthStore.getState().init();

const app = (
  <BrowserRouter>
    <App />
    <Toaster
      position="top-center"
      toastOptions={{ style: { background: "var(--color-raised)", color: "var(--color-ink)" } }}
    />
  </BrowserRouter>
);

// The Google provider loads Google's sign-in script. Without a client id we skip it entirely.
createRoot(document.getElementById("root")).render(
  <StrictMode>{GOOGLE_CLIENT_ID ? <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>{app}</GoogleOAuthProvider> : app}</StrictMode>
);
