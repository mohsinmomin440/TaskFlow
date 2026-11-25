# TaskFlow — Engineering Master Specification

This document defines the canonical engineering standards, architecture, security boundaries, and verification requirements for **TaskFlow**.

## Stack & Language Rules

- **Frontend**: React 18 (`.jsx` for all components, pages, layouts, and entry points; `.js` for utilities/services/hooks/stores), Vite, Tailwind CSS, Zustand, TanStack Query, React Router, Axios, React Hook Form + Zod, `@dnd-kit`, Recharts, Socket.IO Client. **No TypeScript (`.ts`/`.tsx`).**
- **Backend**: Node.js, Express.js, ES modules (`"type": "module"`), Mongoose, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS allowlist, `express-rate-limit`, Socket.IO, Multer, Nodemailer, Pino HTTP.
- **Database**: MongoDB Atlas (production) and `mongodb-memory-server` (automated tests and optional local `USE_MEMORY_DB=true` dev mode).
- **No AI**: Zero AI features, APIs, or assistants.

## Security & Multi-Tenancy Invariants

1. Every workspace-owned resource (`Project`, `Task`, `Comment`, `Attachment`, `Activity`, `Notification`) is strictly scoped to an authorized `workspaceId` verified via `WorkspaceMember` lookup on the server.
2. Client-supplied roles or workspace permissions are never trusted.
3. Refresh tokens are stored hashed in MongoDB (`RefreshToken`), delivered via `HttpOnly` cookies, rotated on every `/api/v1/auth/refresh`, and bound to token families so reuse immediately revokes the family.
4. State-changing cookie-authenticated endpoints (`/auth/refresh`, `/auth/logout`, `/auth/sessions/*`) verify a double-submit CSRF token (`X-CSRF-Token` header matching `taskflow_csrf` cookie).
5. Uploaded attachments are validated by size and MIME/extension allowlist, stored outside public static directories, and streamed exclusively through authorized API handlers.
6. Production builds never fall back to mock data or hardcoded secrets.

## API Contract

- Base prefix: `/api/v1`
- Consistent JSON envelope: `{ success, message, data, meta }` on success and `{ success: false, message, code, errors }` on failure.
- Health check: `GET /api/v1/health`

## Verification Standard

- **Server**: Vitest + Supertest + `mongodb-memory-server` testing auth, refresh rotation, RBAC, multi-tenant isolation, tasks, projects, attachments, notifications, analytics, and Socket.IO authorization.
- **Client**: Vitest + React Testing Library testing auth flows, protected routes, dashboard, tasks, filtering, Kanban, loading/error states.
- **E2E**: Playwright testing full user journey from registration through workspace/project/task creation, Kanban drag-and-drop persistence across refresh, comments, notifications, analytics, and logout.
