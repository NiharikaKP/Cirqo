import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { FormError, PasswordField, SubmitButton, TextField } from "../components/FormParts";
import GoogleButton from "../components/GoogleButton";
import { useAuthStore } from "../store/authStore";

export default function LoginPage() {
  const login = useAuthStore((state) => state.login);
  const location = useLocation();
  // The user clicked an invite link while logged out.
  const isInvited = location.state?.from?.startsWith("/join/");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const message = await login({ email, password });
    // On success GuestRoute sees the new status and redirects, so there is nothing left to do.
    if (message) {
      setError(message);
      setBusy(false);
    }
  }

  const subtitle = isInvited
    ? "Log in to open your invite. New here? Create an account below."
    : "Pick up where your team left off.";

  return (
    <AuthLayout title="Log in" subtitle={subtitle}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          required
          autoFocus
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <PasswordField
          label="Password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <FormError message={error} />
        <SubmitButton busy={busy} busyText="Logging in…">
          Log in
        </SubmitButton>
      </form>
      <GoogleButton />

      <p className="mt-6 text-ink-soft">
        New to Cirqo?{" "}
        <Link to="/register" state={location.state} className="font-semibold text-link underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
