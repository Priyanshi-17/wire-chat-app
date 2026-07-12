# Wire — Real-Time Chat Application

A real-time chat app built with **React (Vite)** on the frontend and **Node.js + Express + Socket.io + SQLite** on the backend.

> **Note on the brief's "React Native (preferred)" line:** this build uses **React for the web**, which the brief explicitly allows ("React Native (preferred) **or** React"). Packaging a React Native APK requires an Android SDK / emulator or a service like Expo EAS, which isn't available in the environment this was built in. See **"If you specifically need an APK"** near the end of this README for how to port the same backend + chat logic to Expo/React Native, since the socket contract and REST API are framework-agnostic and will work unchanged.

---

## 1. What's included

```
chat-app/
├── backend/                 # Node + Express + Socket.io + SQLite
│   ├── src/
│   │   ├── config/db.js         # SQLite connection + schema
│   │   ├── models/messageModel.js
│   │   ├── controllers/messageController.js
│   │   ├── routes/messageRoutes.js
│   │   ├── socket/socketHandler.js
│   │   ├── middleware/errorHandler.js
│   │   └── server.js
│   ├── .env
│   └── package.json
├── frontend/                 # React (Vite) web client
│   ├── src/
│   │   ├── components/       # Login, ChatHeader, MessageList, MessageBubble,
│   │   │                       MessageInput, TypingIndicator
│   │   ├── hooks/useChat.js   # all socket + state wiring in one hook
│   │   ├── services/         # api.js (REST), socket.js (socket.io client)
│   │   └── App.jsx
│   ├── .env
│   └── package.json
└── README.md
```

---

## 2. Prerequisites

- Node.js **v18+** and npm
- No external database server needed — SQLite is a single file created automatically.

---

## 3. Backend setup

```bash
cd backend
npm install
cp .env.example .env
npm start          # or: npm run dev (uses nodemon, auto-restarts on changes)
```

The server starts on `http://localhost:5000` and prints the port and allowed CORS origins. A `data/chat.db` SQLite file is created automatically on first run — no manual DB setup required.

**Environment variables** (`backend/.env`):

| Variable          | Default                   | Description                                                                 |
|-------------------|----------------------------|-------------------------------------------------------------------------------|
| `PORT`            | `5000`                    | Port the Express + Socket.io server listens on                                |
| `DB_PATH`         | `./data/chat.db`          | Path to the SQLite database file                                              |
| `CORS_ORIGIN`     | `http://localhost:5173`   | Comma-separated list of allowed frontend origins                              |
| `OFFLINE_GRACE_MS`| `5000`                    | How long a user is kept "online" after their last socket drops, before being marked offline (smooths over page refreshes) |

**REST API:**

| Method | Route             | Body                          | Description                                                    |
|--------|-------------------|--------------------------------|---------------------------------------------------------------|
| GET    | `/api/messages`   | —                              | Fetch chat history (default limit 200, max 500 via `?limit=`) |
| POST   | `/api/messages`   | `{ "username": "...", "text": "..." }` | Send a message (also broadcasts it over Socket.io to connected clients)           |
| GET    | `/health`         | —                              | Health check, returns server uptime                           |

**Socket.io events:**

| Event (client → server)        |          Payload             |                    Purpose                              |
|--------------------------------|------------------------------|---------------------------------------------------------|
| `user:join`                    | `username`                   | Join the chat room, register presence                   |
| `message:send`                 | `{ text }`                   | Send a message (broadcasted as `message:new`)           |
| `message:read`                 | `{ messageId }`              | Mark a message as read                                  |
| `typing:start` / `typing:stop` | —                            | Typing indicator                                        |

| Event (server → client) | Payload                                  | Purpose                        |
|---------------------------|------------------------------------------|----------------------------------|
| `message:new`             | message object                          | A new message was sent           |
| `message:status`          | `{ id, status }`                        | A message's delivered/read status changed |
| `presence:update`         | `{ onlineUsers: [...] }`                | Full online-user list            |
| `user:online` / `user:offline` | `{ username }`                     | A specific user's status changed |
| `typing:update`           | `{ username, isTyping }`                | Someone started/stopped typing   |

---

## 4. Frontend setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev        # starts Vite dev server on http://localhost:5173
```

Open `http://localhost:5173` in a browser. Open it in two tabs (or two browsers) with different usernames to see real-time delivery, typing indicators, and online status working between them.

**Environment variables** (`frontend/.env`):

| Variable        | Default                   |       Description                               |
|-----------------|---------------------------|-------------------------------------------------|
| `VITE_API_URL`  | `http://localhost:5000`   | Base URL of the backend REST + Socket.io server |

To build a production bundle: `npm run build` (output in `frontend/dist`, deployable to any static host — Vercel, Netlify, Render static sites, etc.).

---

## 5. How real-time messaging works

- On connect, the client emits `user:join` with the chosen username; the server tracks presence in memory (a `Map<username, {sockets, offlineTimer}>`) and broadcasts the updated online-user list to everyone.
- Sending a message emits `message:send` over the socket; the server persists it to SQLite and broadcasts `message:new` to **all** connected clients (including the sender), so every client renders from one source of truth instead of doing local optimistic inserts that could drift from what's stored.
- If the socket is briefly disconnected, the input falls back to the REST `POST /api/messages` endpoint so the user isn't blocked from sending — the message still ends up in the DB and reaches everyone else via the socket broadcast the server issues in that same request.
- On reconnect, the client's socket doesn't refetch history — messages already in state stay, and truly missed messages arrive because `GET /api/messages` was already called once on page load. Refreshing the browser re-runs that fetch, satisfying "view previous messages after refresh."
- Disconnects don't instantly mark a user offline — there's a short grace period (`OFFLINE_GRACE_MS`) to absorb the brief disconnect/reconnect that happens on a page refresh, so online status doesn't flicker.

---

## 6. Design decisions

- **SQLite via `better-sqlite3`** instead of MongoDB: zero external services to install/run for a reviewer, synchronous API keeps the model layer simple, and the data model (one `messages` table) doesn't need Mongo's flexibility. Swapping storage later only means rewriting `models/messageModel.js` — controllers, routes, and sockets are storage-agnostic.
- **Single shared socket instance** (`services/socket.js`) rather than creating a new connection per component, so reconnect/backoff state lives in one place.
- **Server is the source of truth for message order/state**: the client never assumes a message is "sent" until the server confirms and broadcasts it back; this avoids duplicate/out-of-order messages when the same user has multiple tabs open.
- **Presence and typing state live server-side only** (in-memory), not persisted — they're ephemeral by nature and don't need to survive a server restart.
- **Clean separation** on the backend (`routes → controllers → models`) and frontend (`components` are presentational, `hooks/useChat` owns all state + socket logic, `services` isolate network calls) so each piece is independently testable and swappable.
- **Visual design**: a deliberately non-generic "telegraph operator's desk" theme — deep ink-teal background, warm paper-colored bubbles for your own messages, and a signature dashed-border "postmark" stamp around each timestamp — rather than a generic bubble-chat template.

## 7. Assumptions made

- "Username-based login" is intentionally a dummy/no-password identity (per the brief's bonus wording) — anyone can type any name; there's no account system or password.
- All users share a single global room (no DMs or multiple rooms), matching the brief's scope.
- Message history is capped at 200 messages by default (configurable via `?limit=`) — reasonable for a chat demo; pagination/infinite-scroll would be the next step for production scale.
- "Delivered" means the message has reached the server and at least one client is online to receive the live broadcast; "Read" is a simple read-receipt fired when a message is rendered on another client's screen (no per-user read receipts, since there's only one room).
- CORS is locked to the origins listed in `CORS_ORIGIN` — update this env var when deploying the frontend to a real domain.

---

## 8. Bonus features implemented

- ✅ Username-based dummy login
- ✅ Typing indicator
- ✅ Online/offline user status (with grace period to avoid refresh-flicker)
- ✅ Message delivered/read status
- ✅ Persistent storage (SQLite)
- ⬜ Live deployment — not done in this environment (no outbound network access); see below for exact steps to do it yourself in a few minutes.

---

## 9. Deploying (steps for you to run)

**Backend (Render, free tier):**
1. Push this repo to GitHub.
2. On Render: New → Web Service → connect the repo, root directory `backend`.
3. Build command: `npm install`. Start command: `npm start`.
4. Add environment variables from `backend/.env.example` (set `CORS_ORIGIN` to your deployed frontend's URL).
5. Render gives you a URL like `https://your-app.onrender.com` — that's your live API URL.

**Frontend (Netlify/Vercel):**
1. Set `VITE_API_URL` to the Render URL from above.
2. Build command: `npm run build`, publish directory: `dist`.

## 10. If you specifically need an APK

The chat logic here is UI-framework-agnostic (plain REST calls + a `socket.io-client` instance). To port to Expo/React Native for a real APK:
1. `npx create-expo-app wire-mobile`, add `socket.io-client`.
2. Reuse `services/api.js` and `services/socket.js` as-is (they're plain JS, no DOM APIs).
3. Rebuild the four components (`Login`, `MessageList`, `MessageBubble`, `MessageInput`) using React Native primitives (`View`/`Text`/`TextInput`/`FlatList`) instead of `div`/`input` — the state logic in `useChat.js` needs no changes.
4. Build with `eas build -p android --profile preview` to get an installable `.apk`.

---

## 11. Quick manual test checklist

1. Start backend, start frontend, open `http://localhost:5173` in two browser tabs.
2. Log in as `alice` in tab 1 and `bob` in tab 2.
3. Send a message from `alice` → appears instantly in both tabs.
4. Start typing in tab 2 without sending → "bob is typing" appears in tab 1.
5. Close tab 2 → after ~5s, tab 1's online count drops and shows `bob` went offline.
6. Refresh tab 1 → prior messages reload from `GET /api/messages`.
7. Stop the backend, try sending a message → UI shows a clear error instead of hanging or crashing.


Login screen with username input and no-password authentication.
******
<img width="946" height="956" alt="image" src="https://github.com/user-attachments/assets/832cabed-3200-4b15-99d1-a52d2c199dbb" />

-----------------------------------------------------------------------------------------------------------------------------------------------------------

Real-time chat between two users with timestamps and delivered status.
******
<img width="687" height="910" alt="image" src="https://github.com/user-attachments/assets/0f2bd9ca-a3df-41db-93cc-f1020993b516" />

-----------------------------------------------------------------------------------------------------------------------------------------------------------

Two browser windows showing synchronized real-time chat between two users.
******
<img width="1917" height="958" alt="image" src="https://github.com/user-attachments/assets/0be15378-6d16-4d33-88ae-c9130923b218" />

-----------------------------------------------------------------------------------------------------------------------------------------------------------

Online count correctly drops to "0 others online" after a user disconnects, while their previous messages remain visible.
******
<img width="706" height="255" alt="image" src="https://github.com/user-attachments/assets/68430235-d2d4-41e3-a3cf-f199d443bedb" />


