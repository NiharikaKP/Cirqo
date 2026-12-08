import axios from "axios";

const TOKEN_KEY = "cirqo_token";

// The login token is kept in localStorage so a page refresh does not log the user out.
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// A trailing slash in VITE_API_URL (easy to paste on Vercel) would give "...//api", so it is removed.
export const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 75000, // Render's free tier can need about a minute to wake up
});

// Adds the token to every request.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// The auth store registers a function here that logs the user out.
// (Importing the store directly would make the two files import each other.)
let onSessionExpired = () => {};
export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // A 401 on a request that carried a token means the token is no longer valid.
    // A 401 from the login form or Google sign-in just means it failed, so it is ignored here.
    const isLogin = error.config?.url === "/auth/login" || error.config?.url === "/auth/google";
    if (error.response?.status === 401 && !isLogin) onSessionExpired();
    return Promise.reject(error);
  }
);

// Turns any request error into one sentence we can show to the user.
export function getErrorMessage(error) {
  if (error.response?.data?.error) return error.response.data.error;
  if (!error.response) return "Can't reach the server. Check your connection and try again";
  return "Something went wrong. Try again";
}

export default api;
