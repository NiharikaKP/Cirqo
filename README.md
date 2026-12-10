# Cirqo

**Real-time team chat with an AI that helps you catch up.**

Cirqo is a workspace chat app for college clubs, project groups and small teams. It has channels, direct messages, threads, file sharing and slash commands, and every change shows up live in every open tab. Google Gemini powers five features: a summary of what you missed, search by meaning, suggested replies, a filter for abusive messages, and a bot that answers questions from the workspace's history.

**Live app:** https://cirqo-chat.vercel.app (demo accounts [below](#demo-accounts))

A B.Tech major project.

---

## Table of contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Optional setup: Google sign-in and Google Meet](#optional-setup-google-sign-in-and-google-meet)
- [API reference](#api-reference)
- [Socket events](#socket-events)
- [Data model](#data-model)
- [Security and limits](#security-and-limits)
- [Deployment](#deployment)
- [Demo accounts](#demo-accounts)
- [Known limitations](#known-limitations)
- [Future scope](#future-scope)
- [License](#license)

---

## Features

### Messaging
- Sign up with email and password, or with **Continue with Google** (an existing account with the same email is linked)
- Workspaces: create one and invite people with a link
- Public and private channels, 1:1 direct messages and threaded replies
- Live messages, typing indicators and online dots (Socket.IO)
- Edit and delete your own messages, emoji reactions
- Images and files up to 10 MB (uploaded straight from the browser to Cloudinary)
- `@mentions` with autocomplete, a highlight and a pop-up for the person mentioned
- Unread counts per channel and DM, and in the browser tab title
- Older messages load as you scroll up; search results and mentions jump straight to the message

### AI (Google Gemini)
- **✨ Catch me up:** summarises a channel since you last read it, or the last 24 hours or 7 days, in at most 5 bullets: topics, decisions, open questions and action items with owners.
- **🔍 Semantic search** (Ctrl+K): each message is stored as a 768-number embedding, so *"when is the deadline?"* finds *"we need to submit by Friday"*. An "Exact words" mode uses MongoDB's text index.
- **Smart replies:** up to 3 short suggested answers above the composer when the newest message is from someone else. Clicking one fills the box without sending.
- **Toxicity filter:** when switched on, harassment, hate, sexual content, violence, self-harm encouragement and spam are blocked before they are saved, with the reason shown under the composer. Normal dev talk ("kill the process") passes.
- **`/ask`:** Cirqo Bot answers a question from the 8 most relevant messages you are allowed to read and names the channels it used.

### Slash commands and Cirqo Bot
Type `/` in a channel's composer to open the command menu.

| Command | What it does |
|---|---|
| `/help` | Lists the commands (only you see it) |
| `/summarize` | Catch me up for the last 24 hours (only you see it) |
| `/ask <question>` | AI answer from the workspace's messages (only you see it) |
| `/poll "Question" "A" "B"` | A poll with 2 to 6 options and live vote bars; one vote per person, changeable |
| `/remind me in 20 minutes <text>` · `/remind me at 17:30 <text>` | Cirqo Bot sends you a DM when it's due (up to 7 days ahead) |
| `/topic <text>` · `/topic clear` | Sets the topic shown under the channel name |
| `/shrug [text]` | Adds ¯\\\_(ツ)\_/¯ |
| `/meet google` · `/meet teams` | Same as the Meet button |

Answers that only you see are labelled "Only visible to you" and are never saved.

### Integrations
- **Meet button** in every channel and DM: **Google Meet** creates a meeting automatically for people signed in with Google (Google Meet REST API), and everyone else opens Meet or **Microsoft Teams** in a new tab and pastes the link. Either way a meeting card with a **Join** button appears in the channel. Only real Meet and Teams links are accepted.
- **Incoming webhooks:** workspace admins create a secret URL (gear icon next to the workspace name → Integrations). Anything that sends `POST { "text": "…" }` to it, such as a script or a GitHub Action, posts into the chosen channel as a named bot. Admins can revoke a URL at any time.

### Interface
- Dark and light mode (follows the system setting until you pick one)
- Works on phones: the sidebar becomes a drawer, with an amber dot on the menu button when another channel has unread messages
- Keyboard and screen-reader support: "Skip to chat" link, arrow keys in the command, mention and search menus, focus kept inside open dialogs
- Loading skeletons, empty states, toasts, and a "Connecting to the server…" banner while the connection is down

---

## Screenshots

<!-- Add the images to docs/screenshots/ and replace each line below with ![caption](docs/screenshots/<file>.png) -->

- _Screenshot: a channel in dark mode with a thread open_ (`docs/screenshots/chat-dark.png`)
- _Screenshot: the same channel in light mode_ (`docs/screenshots/chat-light.png`)
- _Screenshot: Catch me up summary_ (`docs/screenshots/catch-me-up.png`)
- _Screenshot: semantic search (Ctrl+K)_ (`docs/screenshots/search.png`)
- _Screenshot: slash command menu, a poll and an `/ask` answer_ (`docs/screenshots/commands.png`)
- _Screenshot: smart reply chips and a blocked message_ (`docs/screenshots/smart-replies.png`)
- _Screenshot: meeting card and the Integrations dialog_ (`docs/screenshots/integrations.png`)
- _Screenshot: phone layout with the drawer open_ (`docs/screenshots/phone.png`)

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 7, Tailwind CSS 4, React Router 7, Zustand, axios, socket.io-client, date-fns, emoji-picker-react, react-hot-toast, @react-oauth/google |
| Backend | Node.js 26, Express 5, Socket.IO 4, Mongoose 8, jsonwebtoken, bcryptjs, express-rate-limit, google-auth-library |
| Database | MongoDB Atlas, with Atlas Vector Search for semantic search |
| AI service | Python 3.11, FastAPI, uvicorn, Google Gemini (`google-genai`), Docker |
| File storage | Cloudinary (unsigned browser uploads) |
| Hosting | Vercel (frontend), Render (API and AI service) |

---

## Architecture

```mermaid
flowchart LR
    U[Browser<br/>React app on Vercel]
    API[Node + Express + Socket.IO<br/>Render]
    DB[(MongoDB Atlas<br/>+ Vector Search)]
    AI[FastAPI AI service<br/>Render, Docker]
    G[Google Gemini API]
    C[Cloudinary]
    GO[Google<br/>sign-in + Meet API]
    W[Scripts / CI<br/>webhooks]

    U -->|"REST + JWT"| API
    U <-->|"WebSocket"| API
    U -->|"file upload"| C
    U -->|"sign-in popup"| GO
    W -->|"POST /api/hooks/:token"| API
    API --> DB
    API -->|"/summarize /embed /smart-replies<br/>/moderate /ask"| AI
    API -->|"create Meet space"| GO
    AI --> G
```

Three parts, each deployed on its own:
- **client/** is the React app. It talks to the API over REST (with a JWT) and keeps one Socket.IO connection open for live events. Files go straight from the browser to Cloudinary; only their URLs reach the API.
- **server/** is the only part that touches the database. Every route and socket event checks permissions, **saves to MongoDB first and broadcasts second**, and sends events only to the rooms that may see them.
- **ai/** is a small internal service that holds the Gemini key. Only the server can call it (shared `x-internal-key` header).

**How a message travels:**
1. The sender's browser emits `message:send` over the socket.
2. The server checks that the sender has joined the channel, runs the toxicity filter if it is on, finds the `@mentions`, **saves the message**, then broadcasts `message:new` to the channel's room.
3. The other members get `unread:update`, and mentioned people get `mention:new`.
4. In the background the server asks the AI service for the message's embedding and stores it, so semantic search can find it. Chat never waits for this.

---

## Project structure

```
Cirqo/
├── client/                    # React frontend (Vite)
│   ├── src/
│   │   ├── pages/             # Login, Register, Home, Join, Workspace
│   │   ├── components/        # Sidebar, ChatPane, MessageList, Composer, ThreadPanel, modals, cards…
│   │   ├── hooks/             # useRealtime (all socket events), useMeet, useSmartReplies, useMarkRead…
│   │   ├── store/             # Zustand stores: auth, workspace, chat, theme
│   │   ├── lib/               # api.js, socket.js, upload.js, commands.js, mentions.js…
│   │   └── index.css          # Tailwind + colour tokens for dark and light mode
│   ├── index.html
│   └── vercel.json            # SPA rewrite + security headers
├── server/                    # Node API: routes → controllers → models
│   ├── index.js               # starts HTTP + Socket.IO, Cirqo Bot, reminder scheduler
│   ├── app.js                 # Express app: headers, CORS, rate limit, routes
│   ├── config/                # env.js (loads .env, optional features), db.js
│   ├── routes/                # maps each URL + middleware to a controller function
│   ├── controllers/           # validation and logic for each route
│   ├── models/                # User, Workspace, Channel, Message, Reminder, Webhook
│   ├── services/              # logic shared by REST and sockets (messages, access, ai, search, commands…)
│   ├── sockets/               # index.js (JWT check, rooms, presence), chatHandlers.js (events)
│   ├── middleware/            # requireAuth, cors, rateLimit, errors
│   ├── utils/                 # HttpError, token, validate, mentions
│   └── scripts/               # seed.js, seedData.js, backfillEmbeddings.js
├── ai/                        # Python FastAPI AI service
│   ├── main.py                # /health, /summarize, /embed, /smart-replies, /moderate, /ask
│   ├── requirements.txt
│   └── Dockerfile
└── README.md
```

---

## Getting started

### Prerequisites
- Node.js 22.12 or newer (developed on Node 26)
- Python 3.11 or newer
- Git
- Free accounts on [MongoDB Atlas](https://cloud.mongodb.com), [Cloudinary](https://cloudinary.com) and [Google AI Studio](https://aistudio.google.com) (for a Gemini API key)

### 1. Clone
```bash
git clone https://github.com/NiharikaKP/Cirqo.git
cd Cirqo
```

### 2. AI service
```bash
cd ai
python -m venv .venv
# Windows: .venv\Scripts\activate    Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
# create ai/.env from ai/.env.example (see Environment variables)
uvicorn main:app --reload --port 8000
```
Health check: http://localhost:8000/health (the interactive API docs are switched off on purpose).

### 3. Backend
```bash
cd server
npm install
# create server/.env from server/.env.example
npm run dev
```
Health check: http://localhost:5000/health. At startup the server prints one line saying which optional features are on.

### 4. Frontend
```bash
cd client
npm install
# create client/.env from client/.env.example
npm run dev
```
App: http://localhost:5173

After the first setup, run all three together in three terminals:

| Terminal | Folder | Command |
|---|---|---|
| AI service | `ai` | `.venv\Scripts\python -m uvicorn main:app --reload --port 8000` (Mac/Linux: `.venv/bin/python -m uvicorn main:app --reload --port 8000`) |
| Backend | `server` | `npm run dev` |
| Frontend | `client` | `npm run dev` |

### 5. Demo data (optional)
```bash
cd server
npm run seed       # demo workspace, users, channels, messages (scripts/seed.js)
npm run backfill   # embeddings for semantic search (scripts/backfillEmbeddings.js)
```
The seed only replaces the demo workspace and the DMs between demo users, so it is safe to run again. Message times are relative to when you run it (the newest are a few hours old), so run it again on the day of a demo. Gemini's free tier sometimes refuses a batch; the backfill waits and retries, and can be run again safely.

### 6. Vector search index (one time)
In Atlas: your cluster → **Search** tab → **Create Search Index** → **Vector Search** → JSON Editor → database `cirqo`, collection `messages`, name `message_vector_index`:

```json
{
  "fields": [
    { "type": "vector", "path": "embedding", "numDimensions": 768, "similarity": "cosine" },
    { "type": "filter", "path": "workspaceId" }
  ]
}
```

Without this index, search still works: it falls back to exact words and says so.

---

## Environment variables

Every folder has a `.env.example` with all the keys. Never commit `.env` files (they are in `.gitignore`). Optional features switch themselves on when their variables are set; when they are missing, the feature hides itself or falls back.

**`server/.env`**
| Variable | Required | Example | Purpose |
|---|---|---|---|
| `PORT` | no | `5000` | API port (Render sets it) |
| `MONGO_URI` | yes | `mongodb+srv://…/cirqo?retryWrites=true&w=majority` | MongoDB Atlas connection |
| `JWT_SECRET` | yes | 64 random characters | Signs login tokens. The server warns if it is shorter than 32 characters |
| `CLIENT_URL` | yes | `http://localhost:5173` | Allowed browser origins for CORS and sockets, comma-separated |
| `AI_URL` | for AI | `http://localhost:8000` | AI service base URL |
| `AI_KEY` | for AI | long random string | Shared secret with the AI service |
| `GOOGLE_CLIENT_ID` | no | `….apps.googleusercontent.com` | Turns on Google sign-in (same value as `VITE_GOOGLE_CLIENT_ID`) |
| `MODERATION_ENABLED` | no | `true` | Turns on the toxicity filter (needs the AI service) |
| `MODERATION_TIMEOUT_MS` | no | `3000` | How long a message waits for the filter, 1000 to 10000. Slower answers let the message through |
| `CLOUDINARY_CLOUD` | no | your cloud name | Only accept attachments from this Cloudinary cloud (otherwise any `res.cloudinary.com` cloud) |

**`ai/.env`**
| Variable | Example | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | from AI Studio | Gemini access |
| `INTERNAL_KEY` | same value as `AI_KEY` | Only the backend may call the AI service |
| `CHAT_MODEL` | `gemini-3.5-flash-lite` | Model for summaries, replies, moderation and `/ask` |
| `EMBED_MODEL` | `gemini-embedding-001` | Model for embeddings (768 dimensions) |

**`client/.env`**
| Variable | Required | Example | Purpose |
|---|---|---|---|
| `VITE_API_URL` | yes | `http://localhost:5000` | Backend URL |
| `VITE_CLOUDINARY_CLOUD` | yes | your cloud name | Cloudinary account |
| `VITE_CLOUDINARY_PRESET` | yes | your unsigned preset | Browser uploads |
| `VITE_GOOGLE_CLIENT_ID` | no | `….apps.googleusercontent.com` | Shows "Continue with Google" and the automatic Google Meet link |

---

## Optional setup: Google sign-in and Google Meet

Both use one OAuth client from the Google Cloud Console.

1. [console.cloud.google.com](https://console.cloud.google.com) → pick or create a project.
2. **APIs & Services → OAuth consent screen**: External, app name Cirqo, your email. While the app is in *Testing*, add every account that will sign in under **Test users**.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID** → Web application. Under **Authorised JavaScript origins** add `http://localhost:5173` and your Vercel URL. Copy the client ID into `GOOGLE_CLIENT_ID` (server) and `VITE_GOOGLE_CLIENT_ID` (client), locally and on Render / Vercel.
4. For automatic Meet links: **APIs & Services → Library** → enable **Google Meet REST API**, then on the consent screen add the scope `https://www.googleapis.com/auth/meetings.space.created`. Cirqo asks for this scope only when someone first clicks Google Meet. The access token goes to the server once and is never stored.

Without step 4, or for people who didn't sign in with Google, the Meet button opens meet.google.com/new and asks for the link instead.

---

## API reference

All routes are under `/api` and return JSON. Every route except register, login, Google sign-in and webhooks needs `Authorization: Bearer <token>`. Errors look like `{ "error": "human-readable message" }`.

### Auth
| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | `{ name, email, password }` → `{ token, user }` |
| POST | `/auth/login` | `{ email, password }` → `{ token, user }` |
| POST | `/auth/google` | `{ credential }` (Google ID token) → `{ token, user }`; 503 if Google sign-in is not set up |
| GET | `/auth/me` | `{ user }` |

### Workspaces & channels
| Method | Path | Description |
|---|---|---|
| POST | `/workspaces` | Create a workspace `{ name }` (also creates `#general`) |
| GET | `/workspaces` | My workspaces |
| GET | `/workspaces/:id` | One workspace, with its invite code |
| POST | `/workspaces/join/:inviteCode` | Join with an invite code |
| GET | `/workspaces/:id/members` | Members with role and `isBot` |
| GET | `/workspaces/:id/channels` | Channels I can see, with `unreadCount`, `lastReadAt`, `isMember` |
| POST | `/workspaces/:id/channels` | Create a channel `{ name, type: "public" \| "private" }` |
| POST | `/channels/:id/join` | Join a public channel |
| POST | `/channels/:id/leave` | Leave a channel (not `#general`) |
| POST | `/channels/:id/members` | Add someone to a private channel `{ userId }` |

### Messages & DMs
| Method | Path | Description |
|---|---|---|
| GET | `/channels/:id/messages?before=<id>&limit=30` | Top-level messages, oldest first |
| POST | `/channels/:id/messages` | Send `{ text, attachments, parentId? }` (REST fallback, same rules as the socket) |
| GET | `/messages/:id/replies` | `{ parent, replies }` of a thread |
| POST | `/dms` | Open or create a DM `{ workspaceId, userId }` |
| GET | `/dms?workspaceId=` | My DMs, each with `otherUser` and `unreadCount` |
| GET | `/presence?workspaceId=` | Ids of members online now |

### AI and search
| Method | Path | Description |
|---|---|---|
| GET | `/ai/summary/:channelId?since=<ISO date>` | Catch me up → `{ summary, count }` (default: last 24 h) |
| GET | `/ai/smart-replies/:channelId` | `{ replies }`: 0 to 3 suggestions (none when the newest message is mine) |
| GET | `/search?q=&workspaceId=&mode=semantic\|keyword` | `{ results, fallback? }` |

### Meetings and webhooks
| Method | Path | Description |
|---|---|---|
| POST | `/channels/:id/meetings` | `{ provider: "google_meet" \| "teams", url?, accessToken? }` → meeting message |
| GET | `/workspaces/:id/webhooks` | List webhooks (admins) |
| POST | `/workspaces/:id/webhooks` | `{ channelId, name }` → `{ webhook, token }`; the token is shown only once (admins) |
| DELETE | `/workspaces/:id/webhooks/:webhookId` | Revoke; the URL then answers 401 (admins) |
| POST | `/hooks/:token` | `{ text }`, no login → 201 `{ ok, messageId }` |

Example webhook call:
```bash
curl -X POST https://cirqo-api.onrender.com/api/hooks/<token> \
  -H "Content-Type: application/json" \
  -d '{"text":"Build passed ✅"}'
```

`GET /health` (no `/api` prefix) → `{ ok: true }`.

---

## Socket events

The browser connects with `io(VITE_API_URL, { auth: { token } })`. The server checks the JWT, then puts the socket in the rooms `user:<id>`, `workspace:<id>` for each workspace, and `channel:<id>` for the channel that is open. Every client event gets an answer through an acknowledgement callback: `{ ok: true, … }` or `{ error }`.

| Client → Server | Payload |
|---|---|
| `channel:join` / `channel:leave` | `{ channelId }` |
| `message:send` | `{ channelId, text, attachments, parentId? }` |
| `message:edit` | `{ messageId, text }` (own messages) |
| `message:delete` | `{ messageId }` (own messages; soft delete) |
| `reaction:toggle` | `{ messageId, emoji }` |
| `typing:start` / `typing:stop` | `{ channelId }` |
| `channel:read` | `{ channelId }` |
| `command:run` | `{ channelId, text, utcOffset? }` |
| `poll:vote` | `{ messageId, option }` |

| Server → Client | Payload | Sent to |
|---|---|---|
| `message:new` | message | channel room |
| `message:updated` | message | channel room |
| `message:deleted` | `{ messageId, channelId, parentId }` | channel room |
| `reaction:updated` | `{ messageId, channelId, reactions }` | channel room |
| `typing:update` | `{ channelId, userId, name, typing }` | channel room, except the typist |
| `presence:update` | `{ userId, online }` | the user's workspace rooms |
| `unread:update` | `{ channelId }` | other members' user rooms |
| `mention:new` | `{ messageId, channelId, from, text }` | the mentioned person's user room |
| `channel:new` / `channel:updated` | channel / `{ channelId, topic }` | workspace (public) or members (private, DM) |
| `message:ephemeral` | `{ _id, channelId, text, ephemeral: true, pending? }` | the user's own room (never saved) |

---

## Data model

```mermaid
erDiagram
    USER ||--o{ WORKSPACE : "member of"
    WORKSPACE ||--o{ CHANNEL : has
    CHANNEL ||--o{ MESSAGE : contains
    USER ||--o{ MESSAGE : sends
    MESSAGE ||--o{ MESSAGE : "thread replies"
    USER ||--o{ REMINDER : sets
    CHANNEL ||--o{ WEBHOOK : "posts into"

    USER { string name string email string passwordHash string googleId string avatar bool isBot }
    WORKSPACE { string name ObjectId ownerId array members string inviteCode }
    CHANNEL { ObjectId workspaceId string name string type array members string dmKey string topic }
    MESSAGE { ObjectId channelId ObjectId workspaceId ObjectId senderId string text string type array attachments array reactions ObjectId parentId number replyCount array mentions date deletedAt array embedding object poll object meeting }
    REMINDER { ObjectId userId ObjectId workspaceId string text date dueAt string status }
    WEBHOOK { ObjectId workspaceId ObjectId channelId string name string tokenHash date lastUsedAt }
```

- DMs are channels with `type: "dm"` and two members, so every message feature works in DMs unchanged. `dmKey` (`<smallerId>:<largerId>`, unique) makes sure two people have only one DM.
- A thread reply is a message whose `parentId` points to a top-level message.
- Unread counts come from each member's `lastReadAt` in `Channel.members`.
- `Message.type` is `text`, `system` (topic changes), `poll` or `meeting`.
- `embedding` is hidden from normal queries (`select: false`) and only used by vector search.
- `passwordHash` and `googleId` are never sent to the browser. Webhooks store only the SHA-256 of their token.
- Indexes: messages by `{ channelId, _id }` for paging, `{ parentId, _id }` for threads, a text index on `text`, and the Atlas vector index on `embedding`.

---

## Security and limits

- Passwords hashed with bcrypt; login tokens are JWTs valid for 7 days.
- Every route and socket handler checks membership (workspace, channel, message owner, admin) in `server/services/access.js` and validates its input; bad input becomes a 400 or an `{ error }` acknowledgement, never a crash.
- Rate limits: 300 API requests per minute per user; 20 failed logins per 15 minutes per IP; 30 AI requests per minute per user; `/ask` and `/summarize` 10 per minute; webhooks 30 per minute per URL; socket events per user across all tabs (messages, edits, reactions, votes and commands 30 per 10 s, everything else 120 per 10 s).
- Attachments must be Cloudinary URLs; meeting cards must be real Google Meet or Teams links.
- Security headers on the API (`nosniff`, `X-Frame-Options: DENY`, `no-referrer`) and on Vercel (`client/vercel.json`).
- The AI service accepts only requests with the shared `x-internal-key` and has no public API docs.
- If the AI service is down, chat keeps working: the filter lets messages through, search falls back to exact words and AI buttons show an error.

---

## Deployment

| Service | Platform | Settings |
|---|---|---|
| AI service | Render Web Service (free) | Root directory `ai`, language **Docker**, region **Oregon (US West)**, health check path `/health`, env vars from `ai/.env` |
| Backend | Render Web Service (free) | Root directory `server`, language Node, build `npm ci`, start `npm start`, health check path `/health`, env vars from `server/.env` (no `PORT`: Render sets it). `AI_URL` = the AI service's Render URL, `CLIENT_URL` = the Vercel URLs, comma-separated (keep `http://localhost:5173` too if you like) |
| Frontend | Vercel | Root directory `client`, framework preset Vite, env vars from `client/.env` with `VITE_API_URL` = the backend's Render URL |
| Vector index | MongoDB Atlas | Create `message_vector_index` once (see Getting started, step 6) |

- Gemini refuses requests from some regions (Render's Singapore region answers "User location is not supported"), so the AI service runs in Oregon.
- Node 22.12 or newer is required (Vite 7). Both `package.json` files set `engines.node`, which Render and Vercel read.
- Vite builds `VITE_*` variables into the app, so after changing one on Vercel, redeploy the frontend.
- Pushing to `main` redeploys all three.

Live URLs:
- App: https://cirqo-chat.vercel.app
- API: https://cirqo-api.onrender.com/health
- AI service: https://cirqo-ai-us.onrender.com/health

> Render's free tier sleeps after about 15 minutes without traffic, so the first request after that can take about a minute. Open both Render health URLs a few minutes before a demo.

---

## Demo accounts

After running `npm run seed`:

| Name | Email | Password | Notes |
|---|---|---|---|
| Aarav Mehta | `aarav@cirqo.dev` | `demo1234` | Workspace admin (can manage webhooks) |
| Riya Sharma | `riya@cirqo.dev` | `demo1234` | |
| Kabir Khan | `kabir@cirqo.dev` | `demo1234` | |
| Meera Nair | `meera@cirqo.dev` | `demo1234` | Has unread messages and mentions in `#frontend`, `#placements` and a DM from Riya; hasn't joined `#backend` |

Workspace: **JECRC Dev Club**, with public channels `#general`, `#frontend`, `#backend` and `#placements`, a private `#core-team` (not Meera), three DMs, threads, reactions and mentions (about 150 messages plus thread replies). Cirqo Bot is a member too.

Things to try:
- Search (Ctrl+K) for *"when is the deadline?"*, *"server crashed"* or *"interview tips"*
- `/ask who handles registrations?`
- Log in as Meera and click **Catch me up** in `#frontend`

---

## Known limitations

- Answers that only you see (`/help`, `/ask`, …) are not saved, so they disappear on reload. Slash commands work in the channel composer, not in threads.
- Presence (who is online) and the rate limits are kept in memory, so they assume a single server instance.
- Reminders are checked every 30 s by the API; on Render's free tier a reminder that comes due while the API sleeps is sent when it wakes up.
- Gemini's free tier allows about 15 requests per minute per model. On busy or slow minutes the toxicity filter may time out and let a message through (it fails open by design).
- Exact-word search needs whole words ("dep" doesn't find "deployment").
- A thread loads at most 500 replies.
- Deleting a message doesn't delete its file from Cloudinary (that needs the Cloudinary secret key on the server).

---

## Future scope

- Push and email notifications for DMs, mentions and thread replies (web push with a service worker; batched emails)
- Horizontal scaling: the Socket.IO Redis adapter, with presence and rate limits in Redis, so several server instances share events
- Voice and video huddles (WebRTC) with screen sharing
- Per-channel mute and notification settings
- A Content Security Policy header (needs careful testing with Google sign-in, Cloudinary and the emoji picker)

---

## License

Built as an academic project (B.Tech major project).
