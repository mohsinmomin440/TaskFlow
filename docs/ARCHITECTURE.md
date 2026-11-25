# TaskFlow — System Architecture

## 1. High-Level Overview

TaskFlow uses a decoupled client-server MERN architecture built for multi-tenant workspace isolation, real-time collaboration, and strict server-side authorization.

```
┌──────────────────────────────┐        HTTPS / REST (/api/v1)        ┌─────────────────────────────────┐
│     React 18 + Vite (JSX)    │ ────────────────────────────────────▶│   Express.js + Zod + Mongoose   │
│  Zustand + TanStack Query    │◀──────────────────────────────────── │  Auth / RBAC / Multi-Tenancy    │
│  Tailwind CSS + @dnd-kit     │         WebSocket (Socket.IO)        │  Multer + Nodemailer + Jobs     │
└──────────────────────────────┘ ◀───────────────────────────────────▶└───────────────┬─────────────────┘
                                                                                      │
                                                                                      ▼
                                                                      ┌─────────────────────────────────┐
                                                                      │   MongoDB Atlas (Replica Set)   │
                                                                      │   11 Collections + Compound Idx │
                                                                      └─────────────────────────────────┘
```

## 2. Frontend Architecture (`client/src/`)

- **Language**: 100% JavaScript / JSX (`.jsx` for React modules, `.js` for utilities/services/stores/hooks).
- **State Separation**:
  - **Zustand (`store/`)**: Holds ephemeral session auth (`accessToken` kept strictly in memory, never `localStorage`), `activeWorkspaceId`, and UI state (sidebar collapse, active task drawer, toasts).
  - **TanStack Query (`hooks/` + pages)**: Manages server-state caching, background refetching, optimistic Kanban updates with automatic rollback, and Socket.IO cache invalidation.
- **HTTP Layer (`services/api.js`)**: Axios instance injecting `Authorization: Bearer`, `X-Workspace-Id`, and `X-CSRF-Token` headers, with a single-flight 401 refresh rotation queue.
- **Code Splitting**: All 20 pages are lazy-loaded via `React.lazy` and `Suspense` in `routes/AppRoutes.jsx`.

## 3. Backend Architecture (`server/src/`)

- **Entry & App Factory**: `app.js` constructs the Express middleware chain independently of `server.js` (port binding + Socket.IO + DB + reminder worker) so Supertest executes against the full Express pipeline.
- **Layering**:
  - `routes/` -> Route definitions, rate limiting, CSRF checks, Zod validation, and workspace RBAC middleware.
  - `controllers/` -> Thin HTTP request/response adapters using `asyncHandler` and standardized `apiResponse` helpers.
  - `services/` -> Business logic, MongoDB queries/aggregations, ACID transactions (`runInTransaction`), activity logging, notifications, and Socket.IO broadcasts.
  - `models/` -> 11 Mongoose schemas with compound indexes and sensitive-field stripping.
  - `sockets/` -> Authenticated Socket.IO handshake + verified workspace room joins.
  - `jobs/reminder.job.js` -> Periodic due-soon and overdue task notification scanner.
