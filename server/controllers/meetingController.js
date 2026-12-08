// The Meet button: posts a meeting card (Google Meet or Microsoft Teams) into a channel or DM.
import { getJoinedChannel } from "../services/access.js";
import { createMessage } from "../services/messages.js";
import HttpError from "../utils/HttpError.js";
import { asText } from "../utils/validate.js";

const MEET_API = "https://meet.googleapis.com/v2/spaces";

// Which links count as a meeting of each provider. Anything else is refused, so a meeting card can
// never point to some other website. Google Meet links look like meet.google.com/abc-defg-hij.
const PROVIDERS = {
  google_meet: {
    name: "Google Meet",
    isMeetingLink: (url) => url.hostname === "meet.google.com" && /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(url.pathname),
  },
  teams: {
    name: "Microsoft Teams",
    isMeetingLink: (url) =>
      (url.hostname === "teams.live.com" && url.pathname.startsWith("/meet/")) ||
      (url.hostname === "teams.microsoft.com" &&
        (url.pathname.startsWith("/meet/") || url.pathname.startsWith("/l/meetup-join/"))),
  },
};

// POST /api/channels/:id/meetings { provider, url?, accessToken? }
export async function startMeeting(req, res) {
  const providerKey = asText(req.body?.provider);
  if (!Object.hasOwn(PROVIDERS, providerKey)) throw new HttpError(400, "provider must be google_meet or teams");
  const provider = PROVIDERS[providerKey];
  const channel = await getJoinedChannel(req.params.id, req.userId);

  // No link: Google creates a new Meet space for us with the user's own Google access token.
  let link = asText(req.body?.url).trim();
  if (!link) {
    if (providerKey !== "google_meet" || !req.body?.accessToken) throw new HttpError(400, "Paste the meeting link");
    link = await createMeetSpace(asText(req.body.accessToken));
  }
  const url = checkMeetingLink(link, provider);

  const title = channel.type === "dm" ? "Quick meeting" : `Quick meeting in #${channel.name}`;
  const message = await createMessage({
    sender: { _id: req.userId, name: req.user.name, avatar: req.user.avatar },
    channelId: channel._id.toString(),
    text: `Started a ${provider.name} meeting: ${url}`, // for search, Catch me up and old clients
    type: "meeting",
    meeting: { provider: providerKey, url, title, startedBy: req.userId },
  });
  res.status(201).json(message);
}

// Google Meet REST API: creates a meeting room. The access token is used once and never saved.
async function createMeetSpace(accessToken) {
  if (accessToken.length > 4096) throw new HttpError(400, "That Google token is not valid");
  let response;
  try {
    response = await fetch(MEET_API, {
      method: "POST",
      headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new HttpError(502, "Google Meet is not reachable right now. Paste a link instead");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || typeof data.meetingUri !== "string") {
    console.error(`Google Meet API answered ${response.status}: ${data.error?.message}`);
    throw new HttpError(502, "Google didn't create a meeting. Paste a link instead");
  }
  return data.meetingUri;
}

function checkMeetingLink(text, provider) {
  let url;
  try {
    url = new URL(text);
  } catch {
    url = null;
  }
  const valid = url && text.length <= 1000 && url.protocol === "https:" && !url.username && !url.password;
  if (!valid || !provider.isMeetingLink(url)) {
    throw new HttpError(400, `That is not a ${provider.name} meeting link`);
  }
  return url.href;
}
