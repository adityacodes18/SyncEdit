# SyncEdit
name - Aditya Thakran 
internid - CITS4573
**A real-time collaborative document editor** — think a lightweight, self-hosted Google Docs for Markdown. Multiple people can open the same document, see each other's cursors and edits live, leave version history behind on every save, and manage access with owner/editor/viewer permissions.

Built as a full-stack TypeScript monorepo: **React 19 + Vite** on the frontend, **Node.js + Express + Socket.io + PostgreSQL/Prisma** on the backend.

---

## Table of contents

- [Overview](#overview)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Folder structure](#folder-structure)
- [Features](#features)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [REST API reference](#rest-api-reference)
- [WebSocket events](#websocket-events)
- [Conflict resolution & CRDT roadmap](#conflict-resolution--crdt-roadmap)
- [Deployment guide](#deployment-guide)
- [Future improvements](#future-improvements)
- [Resume bullet points](#resume-bullet-points)

---

## Overview

SyncEdit lets a team create documents, invite collaborators by email with granular permissions (Owner / Editor / Viewer), and edit together in real time with visible presence, cursors, and typing indicators. Every save is versioned, so any prior state can be restored or diffed against the current one. Under the hood, a Socket.io layer keeps every open tab in sync, while a debounced autosave persists content to PostgreSQL without hammering the database on every keystroke.

## Tech stack

**Frontend:** React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router · Axios · Monaco Editor · Socket.io Client · TanStack React Query

**Backend:** Node.js · Express · TypeScript · Socket.io · PostgreSQL · Prisma ORM · JWT (access + refresh) · bcryptjs · Zod

**Infra:** Docker & Docker Compose · deployable to Vercel (frontend) + Railway/Render (backend) + Neon (Postgres)

## Architecture

```
┌──────────────┐        HTTPS (REST, JWT)        ┌───────────────────┐
│              │ ───────────────────────────────▶ │                   │
│   React SPA  │                                  │   Express API     │
│  (Vite/TS)   │ ◀─────────────────────────────── │  (Controllers →   │
│              │                                  │   Services →      │
│              │        WebSocket (Socket.io)      │   Repositories)   │
│              │ ═══════════════════════════════▶ │                   │
│              │ ◀═══════════════════════════════ │  Socket handlers  │
└──────────────┘                                  └─────────┬─────────┘
                                                              │ Prisma
                                                              ▼
                                                     ┌──────────────────┐
                                                     │   PostgreSQL     │
                                                     └──────────────────┘
```

The backend follows a **strict layered architecture** — no route ever touches the database or contains business logic directly:

```
Route → Middleware (auth/validation) → Controller → Service → Repository → Prisma → PostgreSQL
```

- **Controllers** only parse the request and shape the response.
- **Services** own business rules (permission checks, throttling version snapshots, etc).
- **Repositories** are the only layer that talks to Prisma.
- **Socket handlers** reuse the same repositories/services as the REST layer, so permission rules are enforced identically whether a change comes over HTTP or WebSocket.

## Folder structure

```
syncedit/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # Users, Documents, Collaborators, Versions, RefreshTokens
│   │   └── seed.ts             # Demo user + document
│   ├── src/
│   │   ├── config/             # env, prisma client, logger
│   │   ├── constants/          # socket event names, pagination defaults, etc.
│   │   ├── controllers/        # thin HTTP handlers
│   │   ├── middleware/         # auth, validation, rate limiting, error handling
│   │   ├── repositories/       # Prisma data-access layer
│   │   ├── routes/             # Express routers
│   │   ├── services/           # business logic
│   │   ├── sockets/            # Socket.io auth, presence, sync strategy, handlers
│   │   ├── types/              # shared TS types
│   │   ├── utils/              # AppError, asyncHandler, jwt helpers
│   │   ├── validation/         # Zod schemas
│   │   ├── app.ts              # Express app assembly
│   │   └── server.ts           # HTTP + Socket.io bootstrap
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/                # axios clients per resource
│   │   ├── components/
│   │   │   ├── ui/             # Button, Input, Modal, Avatar, etc.
│   │   │   ├── dashboard/      # Sidebar, TopNav, DocumentCard, PaginationBar
│   │   │   └── editor/         # EditorToolbar, PresenceBar, ShareModal, VersionHistoryPanel, DiffView
│   │   ├── context/             # AuthContext, ThemeContext
│   │   ├── hooks/               # useDocumentSocket, useDebouncedCallback
│   │   ├── lib/                 # socket.io client singleton
│   │   ├── pages/                # LoginPage, SignupPage, DashboardPage, EditorPage
│   │   ├── routes/               # ProtectedRoute
│   │   └── types/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .env.example
├── docker-compose.yml
└── README.md
```

## Features

**Authentication & authorization** — signup/login/logout, access + refresh JWTs (refresh token stored in an httpOnly cookie and rotated on every use), bcrypt password hashing, protected routes, per-document Owner/Editor/Viewer authorization enforced server-side on every request and socket event.

**Dashboard** — search, sort (last edited / created / title), pagination, create/rename/duplicate/delete, collaborator-count and last-edited badges on every card.

**Editor** — Monaco-powered editor with Markdown syntax highlighting, live word/character count and estimated read time, autosave (debounced) plus manual save, fullscreen mode, dark/light theme.

**Real-time collaboration** — Socket.io rooms per document, live content sync, presence avatars, typing indicators, live cursor & selection broadcasting, automatic reconnection with UI feedback, clean disconnect/stale-connection handling.

**Sharing** — invite collaborators by email as Editor or Viewer, change permissions, remove collaborators, transfer ownership.

**Version history** — every save creates a snapshot (throttled so rapid autosaves don't flood the table), a visual timeline, one-click restore, and a line-level diff view between any two versions.

**Notifications** — toasts for connection lost/reconnected, save success/failure, and successful invites.

## Getting started

### Option A — Docker Compose (fastest)

```bash
git clone <your-repo-url> syncedit && cd syncedit
docker compose up --build
```

This starts Postgres, runs migrations, and serves the backend on `:4000` and the frontend on `:5173`.

### Option B — Local development

**Prerequisites:** Node.js 20+, npm, a running PostgreSQL instance (or use `docker compose up postgres` to run just the database).

```bash
# 1. Backend
cd backend
cp .env.example .env        # then edit DATABASE_URL / JWT secrets as needed
npm install
npx prisma migrate dev --name init
npm run seed                # optional: creates demo@syncedit.dev / password123
npm run dev                  # http://localhost:4000

# 2. Frontend (in a second terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                  # http://localhost:5173
```

Open two browser windows at `http://localhost:5173`, log in with the same or different accounts, open the same document in both, and start typing to see real-time sync, presence, and cursors.

## Environment variables

**backend/.env**

| Variable | Description | Example |
|---|---|---|
| `NODE_ENV` | Environment mode | `development` |
| `PORT` | API server port | `4000` |
| `CLIENT_URL` | Frontend origin (for CORS + Socket.io) | `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@host:5432/db` |
| `JWT_ACCESS_SECRET` | Secret for signing access tokens | long random string |
| `JWT_REFRESH_SECRET` | Secret for signing refresh tokens | long random string |
| `JWT_ACCESS_EXPIRES_IN` | Access token lifetime | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token lifetime | `7d` |
| `RATE_LIMIT_WINDOW_MS` | Global rate-limit window | `60000` |
| `RATE_LIMIT_MAX` | Max requests per window | `100` |

**frontend/.env**

| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Base URL of the REST API | `http://localhost:4000/api` |
| `VITE_SOCKET_URL` | Base URL of the Socket.io server | `http://localhost:4000` |

## REST API reference

All endpoints are prefixed with `/api`. Authenticated endpoints require `Authorization: Bearer <accessToken>`.

### Auth

| Method | Path | Description |
|---|---|---|
| POST | `/auth/signup` | Create an account, returns access token + sets refresh cookie |
| POST | `/auth/login` | Authenticate, returns access token + sets refresh cookie |
| POST | `/auth/refresh` | Rotates the refresh token, returns a new access token |
| POST | `/auth/logout` | Revokes the refresh token, clears the cookie |
| GET | `/auth/me` | Returns the current authenticated user |

### Documents

| Method | Path | Description |
|---|---|---|
| GET | `/documents` | List documents (search, sort, pagination query params) |
| POST | `/documents` | Create a document |
| GET | `/documents/:id` | Get a single document (requires access) |
| PUT | `/documents/:id` | Update title/content |
| PATCH | `/documents/:id/rename` | Rename a document |
| DELETE | `/documents/:id` | Delete a document (owner only) |
| POST | `/documents/:id/duplicate` | Duplicate a document |
| POST | `/documents/share` | Invite a collaborator by email |
| GET | `/documents/:id/collaborators` | List collaborators |
| PATCH | `/documents/:id/collaborators/:userId` | Update a collaborator's permission |
| DELETE | `/documents/:id/collaborators/:userId` | Remove a collaborator |
| POST | `/documents/:id/transfer-ownership` | Transfer document ownership |
| GET | `/documents/:id/history` | List version history |
| POST | `/documents/:id/history/restore` | Restore a specific version |
| GET | `/documents/:id/history/compare` | Compare two versions (`?versionA=&versionB=`) |

## WebSocket events

| Event | Direction | Payload |
|---|---|---|
| `join-document` | client → server | `documentId` |
| `leave-document` | client → server | `documentId` |
| `send-changes` | client → server | `{ documentId, content, version }` |
| `receive-changes` | server → clients | `{ documentId, content, version, authorId }` |
| `typing` | both | `{ documentId, isTyping }` / `{ userId, name, isTyping }` |
| `cursor-update` | both | `{ documentId, cursor, selection }` |
| `document-saved` | server → clients | `{ documentId, savedAt }` |
| `user-joined` / `user-left` | server → clients | presence user / `{ userId }` |
| `presence-update` | server → clients | full list of active presence users |

Socket connections authenticate via a JWT access token passed in `socket.handshake.auth.token`. Reconnection is handled automatically by Socket.io's client with exponential backoff; the UI surfaces connection state (Live / Reconnecting / Offline) via toasts and a status dot in the editor toolbar.

## Conflict resolution & CRDT roadmap

The current sync strategy (`backend/src/sockets/syncStrategy.ts`) is a **last-write-wins model with a monotonic version counter per document**: every edit carries the version it was based on, the server accepts the highest version and rebroadcasts the authoritative content, and any client that submitted a stale version is immediately resynced. This is simple, requires no client-side merge logic, and works well for the common case of a small number of people editing the same region without long offline periods.

The codebase is deliberately structured so this can be upgraded to a full **Yjs CRDT** without touching the room/presence/persistence logic:

- `SyncStrategy` is an interface with exactly three methods (`applyChange`, `getSnapshot`, `releaseDocument`). Swapping the implementation to one backed by `Y.Doc` + `y-websocket` (or `y-redis` for multi-instance scaling) only requires a new class that satisfies this interface.
- `documentSocketHandler.ts` never touches document content directly — it always goes through `syncStrategy`, so it doesn't change when the strategy does.
- The socket payloads (`SendChangesPayload` / `ReceiveChangesPayload`) would change from carrying full content strings to carrying binary Yjs update deltas — a type-level change isolated to `types/index.ts` and the strategy implementation.

## Deployment guide

**Frontend → Vercel**
1. Import the `frontend` folder as the project root.
2. Build command: `npm run build`; output directory: `dist`.
3. Set `VITE_API_URL` and `VITE_SOCKET_URL` to your deployed backend's URL.

**Backend → Railway or Render**
1. Point the service at the `backend` folder.
2. Build command: `npm install && npx prisma generate && npm run build`; start command: `npm start`.
3. Set all variables from the [environment variables](#environment-variables) table, pointing `DATABASE_URL` at your Neon instance and `CLIENT_URL` at your deployed frontend's URL.
4. Run `npx prisma migrate deploy` once (Railway/Render both support a one-off release command) to apply migrations.

**Database → Neon**
1. Create a Neon Postgres project and copy the pooled connection string into `DATABASE_URL`.
2. Neon's serverless driver works fine with Prisma's standard PostgreSQL connector for this project's traffic patterns.

**Docker (self-hosted)**
```bash
docker compose up --build -d
```

## Future improvements

- Full Yjs/CRDT integration (see roadmap above) for true offline-first, multi-region conflict resolution.
- Redis-backed Socket.io adapter + presence store for horizontal scaling across multiple server instances.
- Real transactional email delivery for collaborator invites (currently invites only succeed for users who already have an account; wiring up an email provider would let it invite by email regardless).
- Rich-text / WYSIWYG mode alongside the current Markdown mode.
- Per-document activity feed and @mentions.
- End-to-end test suite (Playwright) covering the real-time collaboration flows.

## Resume bullet points

- Architected and built **SyncEdit**, a full-stack real-time collaborative document editor (React 19, TypeScript, Node.js, PostgreSQL, Socket.io) with clean layered backend architecture (controllers/services/repositories) and a pluggable conflict-resolution strategy designed for a future CRDT (Yjs) upgrade.
- Implemented complete JWT authentication with rotating refresh tokens, bcrypt hashing, and per-resource Owner/Editor/Viewer authorization enforced identically across REST and WebSocket layers.
- Designed a normalized PostgreSQL schema with Prisma (Users, Documents, Collaborators, Versions) supporting granular sharing, ownership transfer, and a fully restorable version history with line-level diffing.
- Built a real-time collaboration engine with Socket.io covering live editing, multi-user presence, typing indicators, cursor/selection broadcasting, and automatic reconnection handling.
- Delivered a production-quality, responsive SaaS dashboard and Monaco-based editor UI in Tailwind CSS with dark/light theming, optimistic UI via TanStack React Query, and toast-driven feedback.
- Containerized the full stack with Docker Compose and documented a deployment path to Vercel, Railway/Render, and Neon Postgres.
