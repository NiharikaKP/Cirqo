import { GoogleLogin } from "@react-oauth/google";
import { useState } from "react";
import { GOOGLE_CLIENT_ID } from "../lib/google";
import { useAuthStore } from "../store/authStore";
import { useThemeStore } from "../store/themeStore";
import { FormError } from "./FormParts";

const MAX_WIDTH = 384; // same as the form (max-w-sm). Google allows up to 400.

// "Continue with Google" under the Login and Register forms.
// Google draws the button itself (in an iframe) and gives us an ID token ("credential"),
// which the server checks with Google before it logs us in.
export default function GoogleButton() {
  const loginWithGoogle = useAuthStore((state) => state.loginWithGoogle);
  const theme = useThemeStore((state) => state.theme);
  const [error, setError] = useState("");
  // The page has 24px of padding on each side on phones.
  const [width] = useState(() => Math.min(MAX_WIDTH, window.innerWidth - 48));

  if (!GOOGLE_CLIENT_ID) return null;

  async function handleSuccess({ credential }) {
    setError("");
    const message = await loginWithGoogle(credential);
    // On success GuestRoute redirects, like after a normal login.
    if (message) setError(message);
  }

  return (
    <div className="mt-6">
      <div className="mb-6 flex items-center gap-3 text-sm text-ink-soft">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      {/* key: Google's button only reads the theme once, so it is drawn again when the mode changes. */}
      <div className="min-h-10" style={{ colorScheme: "normal" }}>
        <GoogleLogin
          key={theme}
          onSuccess={handleSuccess}
          onError={() => setError("Google sign-in didn't finish. Try again")}
          text="continue_with"
          shape="pill"
          size="large"
          theme={theme === "dark" ? "filled_black" : "outline"}
          width={width}
          locale="en"
        />
      </div>
      {error ? (
        <div className="mt-4">
          <FormError message={error} />
        </div>
      ) : null}
    </div>
  );
}
