# TaskFlow — Security Architecture & Controls

## Authentication & Token Security
- **Password Hashing**: `bcryptjs` with configurable work factor (`BCRYPT_SALT_ROUNDS=12` in production). Dummy hash comparison runs on unknown emails to mitigate timing side-channels.
- **Short-Lived Access Tokens**: JWT (`15m` default) signed with `JWT_ACCESS_SECRET` (>= 32 chars), verified with explicit `issuer` and `audience`, stored exclusively in client memory (`useAuthStore`), never `localStorage`.
- **Refresh Token Rotation & Reuse Detection**: Refresh tokens are persisted as SHA-256 hashes in `RefreshToken`, delivered via `HttpOnly` cookies, and rotated on every `/api/v1/auth/refresh`. Reusing an already-rotated token immediately revokes the entire `familyId`.
- **CSRF Protection**: Double-submit cookie (`taskflow_csrf_token`) verified against `X-CSRF-Token` using `crypto.timingSafeEqual` on cookie-authenticated endpoints (`/auth/refresh`, `/auth/logout`, `/auth/sessions/*`).
- **Session Revocation**: Password resets and explicit session revocations invalidate refresh tokens immediately in MongoDB.

## Multi-Tenancy & Authorization
- **Server-Side Workspace Scoping**: Every workspace-owned API queries `WorkspaceMember` using `req.user._id` and `workspaceId`. Client-supplied roles are never trusted.
- **Anti-Enumeration**: Accessing either a non-existent or unauthorized workspace returns a uniform `403 Forbidden`.
- **RBAC Enforcement**: Sensitive operations (workspace deletion, member role promotion/demotion, invitation management, workspace settings) enforce `OWNER` / `ADMIN` permissions server-side.
- **Socket.IO Authorization**: Socket handshakes verify JWT access tokens, and `workspace:join` verifies `WorkspaceMember` existence before joining `workspace:<id>` rooms.

## Input, File Upload & Transport Hardening
- **Validation**: All params, queries, and bodies are validated via Zod schemas (`middleware/validate.js`).
- **Rate Limiting**: `express-rate-limit` protects `/auth/login`, `/auth/register`, `/auth/forgot-password`, and `/auth/reset-password`, alongside general API throttling.
- **File Uploads**: Multer enforces size limits (`MAX_FILE_SIZE_BYTES`, default 5MB) and strict MIME + extension allowlists (blocking `.js`, `.exe`, `.sh`, `.html`, `.svg` to prevent stored XSS). Files are stored outside static web roots and streamed via `/api/v1/attachments/:id` with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
- **CSV Formula Neutralization**: Exported CSV cells prefix leading `=`, `+`, `-`, `@`, `\t`, `\r` characters with `'` to prevent spreadsheet formula injection.
- **HTTP Headers & CORS**: `helmet` security headers and strict `CORS_ORIGINS` allowlist with `credentials: true`.
