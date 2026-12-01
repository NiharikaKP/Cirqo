import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App";
import { useAuthStore } from "./store/authStore";
import "./index.css";

// Called here and not in a component, so it runs exactly once per page load.
useAuthStore.getState().init();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-center"
        toastOptions={{ style: { background: "var(--color-raised)", color: "var(--color-ink)" } }}
      />
    </BrowserRouter>
  </StrictMode>
);
