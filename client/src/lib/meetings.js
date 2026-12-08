// Meeting links. Same rules as the server (controllers/meetingController.js): only real
// Google Meet and Microsoft Teams meeting links count.
export const PROVIDERS = {
  google_meet: {
    name: "Google Meet",
    startUrl: () => "https://meet.google.com/new",
    example: "https://meet.google.com/abc-defg-hij",
  },
  teams: {
    name: "Microsoft Teams",
    // Personal accounts use teams.live.com, work and school accounts teams.microsoft.com.
    startUrl: (account, subject) =>
      account === "work"
        ? `https://teams.microsoft.com/l/meeting/new?subject=${encodeURIComponent(subject)}`
        : "https://teams.live.com/v2/",
    example: "https://teams.live.com/meet/9312345678901",
  },
};

// Returns "google_meet", "teams" or null.
export function meetingProvider(text) {
  let url;
  try {
    url = new URL(text.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.hostname === "meet.google.com" && /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(url.pathname)) return "google_meet";
  const teamsPath = url.pathname.startsWith("/meet/") || url.pathname.startsWith("/l/meetup-join/");
  if ((url.hostname === "teams.live.com" && url.pathname.startsWith("/meet/")) || (url.hostname === "teams.microsoft.com" && teamsPath)) {
    return "teams";
  }
  return null;
}

// The first meeting link in a normal message, so it can be shown as a card: { provider, url } or null.
export function findMeetingLink(text) {
  for (const word of text.match(/https:\/\/\S+/g) || []) {
    const url = word.replace(/[),.!?]+$/, ""); // a link at the end of a sentence
    const provider = meetingProvider(url);
    if (provider) return { provider, url };
  }
  return null;
}

// Which kind of Microsoft account the user picked for Teams, remembered in this browser.
const TEAMS_KEY = "cirqo_teams_account";
export const getTeamsAccount = () => localStorage.getItem(TEAMS_KEY); // "personal" | "work" | null
export const setTeamsAccount = (value) =>
  value ? localStorage.setItem(TEAMS_KEY, value) : localStorage.removeItem(TEAMS_KEY);
