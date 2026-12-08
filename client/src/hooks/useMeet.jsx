import { hasGrantedAllScopesGoogle, useGoogleLogin } from "@react-oauth/google";
import { useState } from "react";
import toast from "react-hot-toast";
import MeetLinkModal from "../components/MeetLinkModal";
import api, { getErrorMessage } from "../lib/api";
import { channelTitle } from "../lib/format";
import { GOOGLE_CLIENT_ID } from "../lib/google";
import { getTeamsAccount, PROVIDERS } from "../lib/meetings";
import { useAuthStore } from "../store/authStore";

// Lets Cirqo create Google Meet rooms for this user. Asked for only when they first click Google Meet.
const MEET_SCOPE = "https://www.googleapis.com/auth/meetings.space.created";

// Google's hook only works inside GoogleOAuthProvider, which exists only when a client id is set.
// The choice is made once, when the file loads, so React always calls the same hooks.
const useMeetToken = GOOGLE_CLIENT_ID ? useGoogleMeetToken : () => null;

// The Meet button and "/meet google|teams". Returns start(provider) and the dialog to render.
export function useMeet(channel) {
  const user = useAuthStore((state) => state.user);
  // null, or { provider, step: "choose" | "paste", error }
  const [dialog, setDialog] = useState(null);

  // Fallback for everyone: the provider's page opens in a new tab and the user pastes the link.
  function askForLink(provider, error = "") {
    setDialog({ provider, step: "paste", error });
  }

  async function postWithToken(accessToken) {
    try {
      const { data } = await api.post(`/channels/${channel._id}/meetings`, { provider: "google_meet", accessToken });
      // The browser may block this tab, because Google's popup came in between. The card has a Join button too.
      // ("noopener" would always return null, so the link to us is cut by hand instead.)
      const tab = window.open(data.meeting.url, "_blank");
      if (tab) tab.opener = null;
      toast.success(tab ? "Meeting link posted" : "Meeting link posted. Click Join to open it");
    } catch (error) {
      askForLink("google_meet", `Google didn't create the meeting: ${getErrorMessage(error)}`);
    }
  }

  const requestToken = useMeetToken({
    hint: user?.email,
    onToken: postWithToken,
    onFail: () => askForLink("google_meet", "Google didn't give Cirqo permission, so paste a link instead."),
  });

  // Must run straight from a click or key press: browsers only allow new tabs and popups then.
  function start(provider) {
    if (provider === "google_meet") {
      // Only for people who signed in with Google: others have no Google account to ask.
      if (requestToken && user?.googleLinked) return requestToken();
      window.open(PROVIDERS.google_meet.startUrl(), "_blank", "noopener");
      return askForLink("google_meet");
    }
    const account = getTeamsAccount();
    if (!account) return setDialog({ provider: "teams", step: "choose", error: "" });
    window.open(PROVIDERS.teams.startUrl(account, channelTitle(channel)), "_blank", "noopener");
    askForLink("teams");
  }

  const modal = dialog ? (
    <MeetLinkModal
      channel={channel}
      provider={dialog.provider}
      step={dialog.step}
      initialError={dialog.error}
      onStep={(step) => setDialog({ ...dialog, step, error: "" })}
      onClose={() => setDialog(null)}
    />
  ) : null;

  return { start, modal };
}

// Google Identity Services' token client: a popup where the user allows the Meet scope.
// Returns a function that opens it. The token goes straight to our server and is never kept.
function useGoogleMeetToken({ hint, onToken, onFail }) {
  return useGoogleLogin({
    flow: "implicit",
    scope: MEET_SCOPE,
    hint,
    onSuccess: (response) => (hasGrantedAllScopesGoogle(response, MEET_SCOPE) ? onToken(response.access_token) : onFail()),
    onError: onFail,
    onNonOAuthError: onFail, // popup closed or blocked
  });
}
