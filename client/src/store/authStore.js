import { create } from "zustand";
import api, { clearToken, getErrorMessage, getToken, saveToken, setSessionExpiredHandler } from "../lib/api";

// status: "loading" = checking the saved token
//         "guest"   = not logged in
//         "user"    = logged in (user is set)
//         "offline" = there is a token, but the server could not be reached
export const useAuthStore = create((set) => ({
  status: "loading",
  user: null,

  // Runs once when the app starts: turns a saved token back into a logged-in user.
  async init() {
    if (!getToken()) return set({ status: "guest", user: null });

    set({ status: "loading" });
    try {
      const { data } = await api.get("/auth/me");
      set({ status: "user", user: data.user });
    } catch (error) {
      // Only a 401 means the token is bad. If the server is down we keep the token.
      if (error.response?.status === 401) {
        clearToken();
        set({ status: "guest", user: null });
      } else {
        set({ status: "offline", user: null });
      }
    }
  },

  // Both return an error message, or null when it worked.
  login: (form) => authenticate("/auth/login", form, set),
  register: (form) => authenticate("/auth/register", form, set),
  // credential = the ID token from the "Continue with Google" button.
  loginWithGoogle: (credential) => authenticate("/auth/google", { credential }, set),

  logout() {
    clearToken();
    set({ status: "guest", user: null });
  },
}));

// Login, register and Google sign-in work the same way: send the form, keep the token, remember the user.
async function authenticate(path, form, set) {
  try {
    const { data } = await api.post(path, form);
    saveToken(data.token);
    set({ status: "user", user: data.user });
    return null;
  } catch (error) {
    return getErrorMessage(error);
  }
}

setSessionExpiredHandler(() => useAuthStore.getState().logout());
