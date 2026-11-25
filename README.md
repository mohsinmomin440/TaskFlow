# TaskFlow — Full-Stack Task & Project Management Platform

**TaskFlow** is a production-oriented MERN stack productivity and team collaboration platform built for individuals and engineering teams to manage tasks, coordinate projects, track deadlines, visualize Kanban workflows, collaborate in real time, and analyze productivity from live MongoDB data.

---

## Screenshots & Interface Preview

TaskFlow features a deep charcoal dark SaaS interface (`#0B0D12` canvas, `#11141C` sidebar, `#171B25` cards) accented with violet (`#8B7CFF`) and electric blue (`#5B8CFF`):

- **Dashboard**: Real-time KPI summary cards, weekly productivity area chart, priority distribution ring, project completion progress, upcoming deadlines, and activity stream.
- **Kanban Board**: Interactive `@dnd-kit` drag-and-drop columns (`To Do`, `In Progress`, `In Review`, `Completed`) with customizable labels/WIP limits and immediate MongoDB persistence.
- **Calendar**: Monthly, Weekly, and Daily Agenda views with drag-and-drop deadline rescheduling.
- **Task Details Drawer & Page**: Subtasks, file attachments, threaded comments, activity timeline, recurrence scheduling, and duplication.
- **Analytics & Reports**: Date-range and project-filtered MongoDB aggregations with formula-safe CSV export.

> Screenshots can be captured directly from Playwright verification or live local execution (`http://localhost:5173`).

---

## Key Features

- **Authentication & Session Security**: Registration, login, logout, email verification, forgot/reset password, short-lived JWT access tokens (stored in memory), `HttpOnly` refresh token rotation with reuse detection & token-family revocation, double-submit CSRF protection, `bcryptjs` hashing, active session management, and login rate limiting.
- **Multi-Tenant Workspaces & RBAC**: Server-verified `OWNER`, `ADMIN`, and `MEMBER` roles, workspace switching, expiring workspace invitations (accept/reject/revoke), safe ownership deletion checks, and strict workspace data isolation.
- **Projects**: Full CRUD, archival/restore, color accents, member assignments, dynamic task completion progress, and project activity feeds.
- **Tasks & Workflows**: Complete CRUD, subtasks, checklist items, tags, priorities (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), statuses (`TODO`, `IN_PROGRESS`, `IN_REVIEW`, `COMPLETED`), search, advanced filters, sorting, pagination, bulk actions, task duplication, and recurring task auto-spawning.
- **Kanban & Calendar**: Persistent `@dnd-kit` drag-and-drop Kanban board + Month/Week/Agenda calendar with drag-to-reschedule.
- **Real-Time Collaboration & Notifications**: Authenticated Socket.IO rooms (`workspace:<id>`, `user:<id>`), threaded comments, persisted notifications, read/unread management, notification preferences, and background due-date/overdue reminder sweeps.
- **File Attachments**: Validated multipart uploads (size & allowlisted MIME/extensions, blocking executable/XSS payloads), private storage abstraction, and authenticated download streaming.
- **Analytics & CSV Export**: Real MongoDB aggregations for overview, daily/monthly productivity, project performance, and team workload, plus formula-injection-safe CSV export.

---

## Technology Stack

- **Frontend (`client/`)**: React 18 (`.jsx` / `.js` only — zero TypeScript), Vite, Tailwind CSS, Zustand, TanStack Query, React Router, Axios, React Hook Form + Zod, `@dnd-kit`, Recharts, Lucide Icons, Socket.IO Client.
- **Backend (`server/`)**: Node.js, Express.js (ES Modules), Mongoose, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, `express-rate-limit`, Socket.IO, Multer, Nodemailer, Pino HTTP.
- **Database**: MongoDB Atlas (production) and `mongodb-memory-server` (`MongoMemoryReplSet` for automated tests and optional `dev:memory` local execution).
- **Testing**: Vitest, React Testing Library, Supertest, MongoDB Memory Server, Playwright.

---

## Architecture

- [Architecture Overview](docs/ARCHITECTURE.md)
- [REST API Documentation](docs/API_DOCUMENTATION.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Security Controls](docs/SECURITY.md)
- [Testing Guide](docs/TESTING.md)
- [Deployment Guide](docs/DEPLOYMENT.md)

---

## Installation & Environment Setup (Windows PowerShell)

### 1. Install Dependencies

```powershell
npm run install:all
```

### 2. Configure Environment Files

Copy `.env.example` into `server/.env` and `client/.env`:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Update `server/.env` with your MongoDB Atlas `MONGO_URI` and 32+ character `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` values (see `.env.example`).

---

## Run, Test, Build & Cleanup Commands (Windows PowerShell)

### Development

```powershell
# Start Backend + Frontend using MONGO_URI from server/.env
npm run dev

# Start Backend + Frontend using built-in MongoDB Memory Replica Set (no local mongod required)
npm run dev:memory
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/v1`
- Health Check: `http://localhost:5000/api/v1/health`

### Testing & Quality Checks

```powershell
# Run Backend + Frontend test suites
npm test

# Run Backend integration & security tests only
npm run test:server

# Run Frontend React Testing Library tests only
npm run test:client

# Run Playwright End-to-End tests
npm run test:e2e

# Run ESLint across server and client
npm run lint

# Format source files with Prettier
npm run format
```

### Production Build & Start

```powershell
# Build optimized frontend bundle to client/dist
npm run build

# Start production Express + Socket.IO server
npm start
```

### Cleanup

```powershell
Remove-Item -Recurse -Force -ErrorAction SilentlyContinue client\dist, server\uploads, playwright-report, test-results
```

---

## Database Configuration

TaskFlow connects to MongoDB Atlas via `MONGO_URI` in `server/.env`. Multi-document operations (such as registration workspace provisioning, workspace creation, invitation acceptance, and cascading project/task deletions) automatically execute inside Mongoose ACID transactions (`runInTransaction`) when connected to a replica set (`MongoDB Atlas` or `MongoMemoryReplSet`).

---

## Deployment

- **Frontend (Vercel)**: Pre-configured in `vercel.json` (`client/dist` build output + SPA fallback rewrite).
- **Backend (Render)**: Pre-configured in `render.yaml` (`server` root directory + `/api/v1/health` health check).
- See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for production environment variables (`COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`, CORS allowlist, SMTP configuration).

---

## Future Improvements

- S3 / Cloudflare R2 object storage adapter implementing the existing `utils/storage.js` boundary.
- Interactive Gantt timeline view and custom recurring cron expressions.
- SAML / OAuth SSO enterprise workspace authentication.

---

## License

MIT License — developed for academic and portfolio demonstration.
