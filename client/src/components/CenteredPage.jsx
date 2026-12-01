import { useAuthStore } from "../store/authStore";
import { IconButton } from "./Button";
import { LogoutIcon } from "./icons";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

// Frame for the pages outside a workspace: welcome and accept invite.
export default function CenteredPage({ title, subtitle, children }) {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  return (
    <div className="flex min-h-full flex-col px-6 py-6 sm:px-10">
      <header className="flex items-center gap-2.5">
        <Logo size={30} />
        <span className="font-display text-2xl font-bold">Cirqo</span>
        <span className="ml-auto hidden max-w-60 truncate text-ink-soft sm:block">{user?.email}</span>
        <span className="ml-auto sm:ml-0">
          <ThemeToggle />
        </span>
        <IconButton label="Log out" onClick={logout}>
          <LogoutIcon />
        </IconButton>
      </header>

      <main className="m-auto w-full max-w-md py-10">
        <h1 className="text-4xl font-semibold tracking-tight wrap-anywhere text-balance">{title}</h1>
        <p className="mt-2 mb-8 text-ink-soft">{subtitle}</p>
        {children}
      </main>
    </div>
  );
}
