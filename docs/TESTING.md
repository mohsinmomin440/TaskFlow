# TaskFlow — Testing Strategy & Commands

TaskFlow uses a 3-layer automated testing strategy with zero mocked production databases on the backend:

## 1. Backend Integration & Security Suite (`server/tests/`)

- **Runner**: Vitest + Supertest + `mongodb-memory-server` (`MongoMemoryReplSet`) + `socket.io-client`
- **Command**:
  ```powershell
  npm run test:server
  ```
- **Test Files**:
  - `server/tests/auth.test.js` — Registration, duplicate email rejection, invalid login credentials, login rate limiting (429), refresh token rotation, CSRF enforcement, token reuse detection + family revocation, logout revocation, email verification, forgot/reset password, profile updates, active sessions.
  - `server/tests/workspace-security.test.js` — Cross-workspace isolation, uniform 403 anti-enumeration, invalid ObjectId handling (`400 INVALID_ID`), invitation accept/reject/hijack protection, RBAC role boundaries (`OWNER`, `ADMIN`, `MEMBER`).
  - `server/tests/projects-tasks.test.js` — Project CRUD, duplicate project conflict (409), dynamic progress calculation, archive/restore, task CRUD, subtasks, threaded comments, duplicate task, recurring task auto-spawn on completion, bulk actions, real dashboard summary.
  - `server/tests/attachments-notifications-analytics.test.js` — File upload allowlist/rejection, binary download + security headers (`X-Content-Type-Options: nosniff`), cross-workspace attachment isolation, deletion, reminder sweep job notifications, mark-all-read, analytics aggregations, formula-safe CSV export.
  - `server/tests/socket.test.js` — Unauthenticated socket rejection, unauthorized workspace room join rejection, authenticated `task:created` real-time broadcast after MongoDB write.

## 2. Frontend Unit & Integration Suite (`client/src/tests/`)

- **Runner**: Vitest + React Testing Library + `@testing-library/user-event` + jsdom
- **Command**:
  ```powershell
  npm run test:client
  ```
- **Test Files**:
  - `client/src/tests/auth.test.jsx` — Login validation, error alert rendering, sign-in flow, registration flow, protected route redirects.
  - `client/src/tests/dashboard-tasks-kanban.test.jsx` — Dashboard loading/error-retry/KPI rendering, task filtering & creation modal, Kanban column placement.

## 3. End-to-End Full-Stack Suite (`e2e/`)

- **Runner**: Playwright Chromium against live Express + Socket.IO + MongoDB Memory Server + Vite dev servers
- **Command**:
  ```powershell
  npm run test:e2e
  ```
- **Test File**:
  - `e2e/taskflow.spec.js` — Unauthorized redirect, registration, workspace creation, project creation, task creation & assignment, Kanban `@dnd-kit` drag-and-drop, browser reload verifying persisted MongoDB state & HttpOnly session, task comment creation, notifications view, analytics view, logout & re-login.
