# StudyRoom – Virtual Study Room

Students join a shared room, see who is online, and focus together on one Pomodoro timer. A weekly focus-hours leaderboard is built with a MongoDB aggregation pipeline.

**Stack:** Express, Mongoose, dotenv, bcrypt, jsonwebtoken, Socket.IO (server) · React, react-router-dom, Fetch API, Context API, socket.io-client (client). Room codes use Node's `crypto`.

## Run it

```bash
# 1. Backend (needs MongoDB running locally or an Atlas URI)
cd server
npm install
cp .env.example .env      # then edit the two JWT secrets and MONGO_URI
npm run dev               # http://localhost:5000

# 2. Frontend (second terminal)
cd client
npm install
npm run dev               # http://localhost:5173
```

Try it: register one **host** and one **member** (use a second browser or a private window), create a room as the host, join with the code as the member, then start the timer.

## Folder structure (MVC)

```
server/
  server.js                  http + Socket.IO bootstrap
  src/
    app.js                   express app, routes, error middleware
    config/db.js             Mongo connection
    models/                  User, Room, StudySession
    controllers/             auth, room, session logic
    routes/                  auth, room, session routes
    middleware/              auth.js (protect, authorize), room.js, errorHandler.js
    services/timerService.js shared timer logic
    sockets/                 index.js (events), presence.js (who is online)
    utils/                   AppError, asyncHandler, tokens
client/src/
  api.js                     fetch wrapper with automatic token refresh
  context/AuthContext.jsx    user state, login, register, logout
  components/                ProtectedRoute, Navbar, Timer, Chat, Leaderboard
  pages/                     AuthPage, Dashboard, RoomPage, History
```

## Requirement checklist

| Requirement | Where |
|---|---|
| MVC structure | `server/src/*` |
| `.env`, never committed | `.env.example` + `.gitignore` |
| bcrypt + JWT access/refresh | `models/User.js`, `controllers/authController.js`, `utils/tokens.js` |
| Protected route / RBAC | `middleware/auth.js` (`protect`, `authorize('host')`), `middleware/room.js` (`requireRoomHost`) |
| Schemas, validation, relationship | `models/*` (Room.host → User, StudySession.user/room) |
| Aggregation | `roomController.leaderboard` (`$match $group $sort $limit $lookup $unwind $project`), `sessionController` totals |
| Indexes | `Room.code` unique, `Room.members.user`, `StudySession {room, endedAt}` and `{user, endedAt}` |
| Central error handling | `middleware/errorHandler.js` (400, 401, 403, 404, 409, 500) |
| Postman | `StudyRoom.postman_collection.json` |
| React routing, forms, Context, protected pages | `client/src/*` |
| Socket.IO | `server/src/sockets`, `RoomPage.jsx` |

## API

| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/register`, `/login`, `/refresh` | public |
| POST | `/api/auth/logout` · GET `/api/auth/me` | logged in |
| POST | `/api/rooms` | **host role** |
| POST | `/api/rooms/join` · GET `/api/rooms/mine` | logged in |
| GET | `/api/rooms/:code`, `/:code/leaderboard` | room member |
| PATCH | `/api/rooms/:code/studying` | room member |
| POST | `/api/rooms/:code/timer/start`, `/timer/stop` | **host of that room** |
| DELETE | `/api/rooms/:code/members/:userId` | **host of that room** |
| GET | `/api/sessions/me?page=&limit=` | logged in |

Socket events — client → server: `room:join`, `room:leave`, `chat:send`.
Server → client: `presence:update`, `chat:message`, `timer:started`, `timer:finished`, `member:studying`, `member:removed`, `leaderboard:refresh`.

## How the key parts work (for your viva)

**Shared timer.** The host calls `POST /timer/start`. The server stores `startedAt` and `endsAt` in the Room, sets a `setTimeout`, and emits `timer:started` with `endsAt` and `serverNow`. Each client computes `offset = serverNow - Date.now()` and counts down to `endsAt`, so everyone sees the same time even if their clocks differ. When the timer ends (or the host stops it), `timerService.finish` marks the room idle and saves one `StudySession` for every member who is online. A server restart re-arms running timers (`recover`).

**Presence.** `sockets/presence.js` keeps a map `roomCode → userId → sockets`. A user with two tabs is counted once. The socket handshake is authenticated with the same access token, and `room:join` checks the user is a member of the room.

**Auth.** Access token: 15 min. Refresh token: 7 days, stored only as a SHA-256 hash in the user document and rotated on every refresh. The client (`api.js`) retries a failed request once after refreshing.

**RBAC.** Two layers: `authorize('host')` checks the user's role; `requireRoomHost` checks that the user hosts *this* room.

**Leaderboard.** Sessions from Monday 00:00 onward are matched for the room, grouped by user (sum of minutes), sorted, joined to `users` with `$lookup`, and projected to hours.

## Known limits (good to mention)
- Presence is in memory, so it works for a single server instance (scaling out would need the Socket.IO Redis adapter).
- Tokens are kept in `localStorage` for simplicity; httpOnly cookies would be safer for production.
