# Cirqo

**Real-time team chat with an AI that helps you catch up.**

Cirqo is a workspace chat app for college clubs, project groups and small teams. It has channels, direct messages, threads and file sharing, and everything updates live. Two AI features are built in: **Catch me up** summarises the messages you missed, and **semantic search** finds messages by meaning rather than exact keywords.


---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [API reference](#api-reference)
- [Socket events](#socket-events)
- [Data model](#data-model)
- [Deployment](#deployment)
- [Demo accounts](#demo-accounts)
- [Future scope](#future-scope)
- [Team](#team)
- [License](#license)

---

## Features

### Messaging
- Sign-up and login with email + password (JWT)
- Workspaces: create one and invite people with a shareable link
- Public and private channels, plus 1:1 direct messages
- Real-time messages, typing indicators and online status (Socket.IO)
- Edit, delete and emoji reactions
- Image and file sharing (Cloudinary, up to 10 MB)
- Unread counts per channel
- Older messages load as you scroll up
- Threaded replies and `@mentions`

### AI
- **✨ Catch me up:** summarises the messages you missed in a channel into short bullet points covering topics, decisions, open questions and action items. Powered by Google Gemini.
- **🔍 Semantic search:** each message is stored as a vector embedding. Searching *"when is the deadline?"* finds *"we need to submit by Friday"* even though the words don't match. Powered by Gemini embeddings and MongoDB Atlas Vector Search.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React (Vite), Tailwind CSS, React Router, Zustand, axios, socket.io-client |
| Backend | Node.js, Express, Socket.IO, Mongoose, JWT, bcryptjs |
| Database | MongoDB Atlas + Atlas Vector Search |
| AI service | Python, FastAPI, Google Gemini API (`google-genai`), Docker |
| File storage | Cloudinary |
| Hosting | Vercel (frontend), Render (API + AI service) |

---

## Architecture

```mermaid
flowchart LR
    U[Browser<br/>React app on Vercel]
    API[Node + Express + Socket.IO<br/>Render]
    DB[(MongoDB Atlas<br/>+ Vector Search)]
    AI[FastAPI AI service<br/>Render / Docker]
    G[Google Gemini API]
    C[Cloudinary]

    U -- REST + JWT --> API
    U <-- WebSocket --> API
    U -- file upload --> C
    API --> DB
    API -- /summarize, /embed --> AI
    AI --> G
```

**How a message travels:**
1. The sender's browser emits `message:send` over the socket.
2. The server checks the sender is a member of the channel, **saves the message to MongoDB first**, then broadcasts `message:new` to the channel room.
3. Other members who aren't viewing that channel get `unread:update`.
4. In the background, the server sends the text to the AI service for an embedding and stores it on the message, so semantic search can find it. This never slows down chat.

---

## Project structure

```
cirqo/
├── client/                 # React frontend (Vite)
│   ├── src/
│   │   ├── pages/          # Login, Register, Workspace, Join...
│   │   ├── components/     # Sidebar, MessageList, Composer, ThreadPanel...
│   │   ├── store/          # Zustand stores (auth, chat)
│   │   └── lib/            # api.js, socket.js, upload.js
│   └── vercel.json
├── server/                 # Node + Express + Socket.IO API (routes → controllers → models)
│   ├── config/             # env loading, MongoDB connection
│   ├── routes/             # maps each URL + middleware to a controller function
│   ├── controllers/        # validation and logic for each route
│   ├── models/             # User, Workspace, Channel, Message
│   ├── middleware/         # requireAuth, CORS, rate limits, errors
│   ├── utils/              # HttpError, JWT helpers
│   ├── sockets/            # all real-time events
│   ├── services/           # ai.js — calls the AI service
│   └── scripts/            # seed.js, backfillEmbeddings.js
├── ai/                     # Python FastAPI AI service
│   ├── main.py             # /health, /summarize, /embed
│   ├── requirements.txt
│   └── Dockerfile
└── README.md
```

---

## Getting started

### Prerequisites
- Node.js 22.12 or newer (developed on Node 26 LTS)
- Python 3.11 or newer
- Git
- Free accounts on [MongoDB Atlas](https://cloud.mongodb.com), [Cloudinary](https://cloudinary.com) and [Google AI Studio](https://aistudio.google.com) (for a Gemini API key)

### 1. Clone
```bash
git clone https://github.com/<owner>/cirqo.git
cd cirqo
```

### 2. AI service
```bash
cd ai
python -m venv .venv
# Windows: .venv\Scripts\activate    Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
# create ai/.env (see Environment variables)
uvicorn main:app --reload --port 8000
```
API docs: http://localhost:8000/docs

### 3. Backend
```bash
cd server
npm install
# create server/.env
npm run dev
```
Health check: http://localhost:5000/health

### 4. Frontend
```bash
cd client
npm install
# create client/.env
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
The seed only replaces the demo workspace and the DMs between demo users, so it is safe to run again. Message times are relative to when you run it (the newest are a few hours old), so run it again on the day of a demo.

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

---

## Environment variables

Never commit `.env` files. They are listed in `.gitignore`.

**`server/.env`**
| Variable | Example | Purpose |
|---|---|---|
| `PORT` | `5000` | API port (Render sets this automatically) |
| `MONGO_URI` | `mongodb+srv://.../cirqo?retryWrites=true&w=majority` | MongoDB Atlas connection |
| `JWT_SECRET` | long random string | Signs login tokens |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS / socket origin |
| `AI_URL` | `http://localhost:8000` | AI service base URL |
| `AI_KEY` | long random string | Shared secret with the AI service |

**`ai/.env`**
| Variable | Example | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | from AI Studio | Gemini access |
| `INTERNAL_KEY` | same value as `AI_KEY` | Only the backend may call the AI service |
| `CHAT_MODEL` | `gemini-3.5-flash-lite` | Model for summaries |
| `EMBED_MODEL` | `gemini-embedding-001` | Model for embeddings |

**`client/.env`**
| Variable | Example | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000` | Backend URL |
| `VITE_CLOUDINARY_CLOUD` | your cloud name | Cloudinary account |
| `VITE_CLOUDINARY_PRESET` | your unsigned preset | Browser uploads |

---

## API reference

All routes are under `/api`. Every route except register and login needs the header `Authorization: Bearer <token>`.

### Auth
| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | Create an account → `{ token, user }` |
| POST | `/auth/login` | Log in → `{ token, user }` |
| GET | `/auth/me` | Current user |

### Workspaces & channels
| Method | Path | Description |
|---|---|---|
| POST | `/workspaces` | Create a workspace (also creates `#general`) |
| GET | `/workspaces` | My workspaces |
| POST | `/workspaces/join/:inviteCode` | Join with an invite code |
| GET | `/workspaces/:id/members` | Workspace members |
| GET | `/workspaces/:id/channels` | Channels I can see, with `unreadCount` and `lastReadAt` |
| POST | `/workspaces/:id/channels` | Create a channel `{ name, type }` |
| POST | `/channels/:id/join` | Join a public channel |
| POST | `/channels/:id/leave` | Leave a channel |

### Messages & DMs
| Method | Path | Description |
|---|---|---|
| GET | `/channels/:id/messages?before=<id>&limit=30` | Message history, oldest first |
| POST | `/channels/:id/messages` | Send a message (REST fallback) |
| GET | `/messages/:id/replies` | Replies in a thread |
| POST | `/dms` | Open or create a DM `{ userId, workspaceId }` |
| GET | `/dms?workspaceId=` | My DMs |

### AI
| Method | Path | Description |
|---|---|---|
| GET | `/ai/summary/:channelId?since=<ISO date>` | "Catch me up" summary → `{ summary, count }` |
| GET | `/search?q=&workspaceId=` | Semantic search → `{ results }` |

---

## Socket events

The socket connects with `io(API_URL, { auth: { token } })`.

| Client → Server | Payload | Server → Client | Payload |
|---|---|---|---|
| `channel:join` | `{ channelId }` | `message:new` | message |
| `message:send` | `{ channelId, text, attachments, parentId? }` | `message:updated` | message |
| `message:edit` | `{ messageId, text }` | `message:deleted` | `{ messageId, channelId }` |
| `message:delete` | `{ messageId }` | `reaction:updated` | `{ messageId, reactions }` |
| `reaction:toggle` | `{ messageId, emoji }` | `typing:update` | `{ channelId, userId, name, typing }` |
| `typing:start` / `typing:stop` | `{ channelId }` | `presence:update` | `{ userId, online }` |
| `channel:read` | `{ channelId }` | `unread:update` | `{ channelId }` |
| | | `mention:new` | `{ messageId, channelId }` |

Events that can fail reply through an acknowledgement callback: `{ ok: true }` or `{ error }`.

---

## Data model

```mermaid
erDiagram
    USER ||--o{ WORKSPACE : "member of"
    WORKSPACE ||--o{ CHANNEL : has
    CHANNEL ||--o{ MESSAGE : contains
    USER ||--o{ MESSAGE : sends
    MESSAGE ||--o{ MESSAGE : "thread replies"

    USER { string name string email string passwordHash string avatar }
    WORKSPACE { string name ObjectId ownerId array members string inviteCode }
    CHANNEL { ObjectId workspaceId string name string type array members string dmKey }
    MESSAGE { ObjectId channelId ObjectId workspaceId ObjectId senderId string text array attachments array reactions ObjectId parentId number replyCount date deletedAt array embedding }
```

- DMs are channels with `type: "dm"` and two members, so all message features work in DMs unchanged.
- Unread counts come from each member's `lastReadAt` in `Channel.members`.
- `embedding` is hidden from normal queries (`select: false`) and only used by vector search.

---

## Deployment

| Service | Platform | Settings |
|---|---|---|
| AI service | Render Web Service (free) | Root directory `ai`, language **Docker**, health check path `/health`, env vars from `ai/.env` |
| Backend | Render Web Service (free) | Root directory `server`, language Node, build `npm ci`, start `npm start`, health check path `/health`, env vars from `server/.env` (no `PORT`: Render sets it). `AI_URL` = the AI service's Render URL, `CLIENT_URL` = the Vercel URL (comma-separated if you keep `http://localhost:5173` too) |
| Frontend | Vercel | Root directory `client`, framework preset Vite, env vars from `client/.env` with `VITE_API_URL` = the backend's Render URL |
| Vector index | MongoDB Atlas | Create `message_vector_index` once (see Getting started, step 6) |

- Node 22.12 or newer is required (Vite 7). Both `package.json` files set `engines.node`, which Render and Vercel read.
- Vite puts `VITE_*` variables into the build, so after changing one on Vercel, redeploy the frontend.
- Pushing to `main` redeploys all three automatically.

> Render's free tier sleeps after ~15 minutes without traffic, so the first request after that can take about a minute. Open both Render URLs a few minutes before a demo.

---

## Demo accounts

After running `scripts/seed.js`:

| Name | Email | Password | Notes |
|---|---|---|---|
| Aarav Mehta | `aarav@cirqo.dev` | `demo1234` | Workspace admin |
| Riya Sharma | `riya@cirqo.dev` | `demo1234` | |
| Kabir Khan | `kabir@cirqo.dev` | `demo1234` | |
| Meera Nair | `meera@cirqo.dev` | `demo1234` | Has unread messages and mentions in `#frontend`, `#placements` and a DM from Riya; hasn't joined `#backend` |

Workspace: **JECRC Dev Club**, with public channels `#general`, `#frontend`, `#backend` and `#placements`, a private `#core-team` (not Meera), three DMs, threads, reactions and mentions (about 150 messages plus thread replies).

Try semantic search with *"when is the deadline?"*, *"server crashed"* or *"interview tips"*.

---

## Future scope

- Horizontal scaling with the Socket.IO Redis adapter (many server instances)
- Voice and video huddles (WebRTC)
- AI smart replies and toxicity / spam moderation
- `/ask` bot that answers questions from channel history (RAG)
- Push and email notifications
- Slash commands and a bot API
- Google sign-in

---



## License

Built as an academic project. Released under the [MIT License](LICENSE).
