import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { FormError, PasswordField, SubmitButton, TextField } from "../components/FormParts";
import GoogleButton from "../components/GoogleButton";
import { useAuthStore } from "../store/authStore";

export default function RegisterPage() {
  const register = useAuthStore((state) => state.register);
  const location = useLocation();
  // The user clicked an invite link while logged out.
  const isInvited = location.state?.from?.startsWith("/join/");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const message = await register({ name, email, password });
    // On success GuestRoute sees the new status and redirects, so there is nothing left to do.
    if (message) {
      setError(message);
      setBusy(false);
    }
  }

  const subtitle = isInvited
    ? "Create an account to open your invite."
    : "For your club, your project group, your team.";

  return (
    <AuthLayout title="Create your account" subtitle={subtitle}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <TextField
          label="Full name"
          hint="This is the name your teammates see."
          autoComplete="name"
          required
          autoFocus
          minLength={2}
          maxLength={50}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <PasswordField
          label="Password"
          hint="At least 8 characters."
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={72}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <FormError message={error} />
        <SubmitButton busy={busy} busyText="Creating account…">
          Create account
        </SubmitButton>
      </form>
      <GoogleButton />

      <p className="mt-6 text-ink-soft">
        Already have an account?{" "}
        <Link to="/login" state={location.state} className="font-semibold text-link underline underline-offset-4">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
