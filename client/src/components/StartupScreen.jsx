import Logo from "./Logo";
import { useAuthStore } from "../store/authStore";

// Shown while the saved login is being checked, or when the server can't be reached.
export default function StartupScreen({ offline }) {
  const init = useAuthStore((state) => state.init);

  return (
    <main className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center">
      <Logo size={48} animated={!offline} />
      {offline ? (
        <>
          <p className="max-w-sm text-ink-soft">
            Can't reach the server. Check your connection, then try again. You're still logged in.
          </p>
          <button
            type="button"
            onClick={init}
            className="rounded-full bg-accent px-5 py-2.5 font-semibold text-on-accent hover:bg-accent-hover"
          >
            Try again
          </button>
        </>
      ) : (
        <p role="status" className="text-ink-soft">
          Opening Cirqo…
        </p>
      )}
    </main>
  );
}
