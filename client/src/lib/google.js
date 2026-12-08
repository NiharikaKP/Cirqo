// The OAuth client id from Google Cloud Console. Empty = Google sign-in is switched off
// and the "Continue with Google" button is not shown (see PLAN.md, optional features).
export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();
