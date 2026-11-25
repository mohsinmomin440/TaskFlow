# TaskFlow — REST API Documentation

Base URL: `/api/v1`

All JSON responses follow a consistent envelope:
- **Success**: `{ "success": true, "message": "...", "data": ..., "meta": ... }`
- **Error**: `{ "success": false, "message": "...", "code": "ERROR_CODE", "errors": ... }`

Protected routes require `Authorization: Bearer <accessToken>`. Workspace-scoped routes additionally resolve workspace context via `X-Workspace-Id` header (or `workspaceId` query/body, or user's `activeWorkspace`) and verify `WorkspaceMember` membership on the server.

---

## Health
- `GET /health` — Reports API and MongoDB connection health.

## Authentication (`/auth`)
- `POST /auth/register` — Register user, auto-create initial `OWNER` workspace, issue access token + `HttpOnly` refresh cookie + CSRF cookie.
- `POST /auth/login` — Authenticate credentials (rate-limited), issue access + refresh + CSRF tokens.
- `POST /auth/refresh` — Rotate refresh token (`HttpOnly` cookie + `X-CSRF-Token` header required). Detects token reuse and revokes token family.
- `POST /auth/logout` — Revoke token family and clear auth cookies (`X-CSRF-Token` required when cookie present).
- `POST /auth/forgot-password` — Dispatch time-limited (1h) password reset email.
- `POST /auth/reset-password` — Reset password using token and revoke all active refresh sessions.
- `POST /auth/verify-email` — Verify email address via 24h token.
- `POST /auth/resend-verification` *(auth)* — Re-send verification email.
- `GET /auth/me` *(auth)* — Retrieve current authenticated user profile.
- `GET /auth/sessions` *(auth)* — List active refresh token sessions.
- `DELETE /auth/sessions/:sessionId` *(auth + CSRF)* — Revoke a specific session.
- `POST /auth/sessions/revoke-all` *(auth + CSRF)* — Revoke all sessions.

## Users (`/users`)
- `GET /users/me` *(auth)* — Get current user profile.
- `PATCH /users/me` *(auth)* — Update name, job title, bio, avatar, `activeWorkspace` (verified membership), theme/date/notification preferences.
- `PATCH /users/me/password` *(auth)* — Change password (verifies current password and revokes refresh sessions).

## Workspaces, Members & Invitations (`/workspaces`, `/invitations`)
- `GET /workspaces` *(auth)* — List workspaces user belongs to with role & member count.
- `POST /workspaces` *(auth)* — Create workspace with creator as `OWNER`.
- `GET /workspaces/:id` *(auth, member)* — Workspace details.
- `PATCH /workspaces/:id` *(auth, OWNER/ADMIN)* — Update workspace name, description, default priority, invite policy, Kanban column labels/WIP limits.
- `DELETE /workspaces/:id` *(auth, OWNER)* — Cascade delete workspace (forbidden if sole owned workspace).
- `GET /workspaces/:id/members` *(auth, member)* — List workspace members.
- `PATCH /workspaces/:id/members/:memberId` *(auth, OWNER)* — Update member role (`OWNER`/`ADMIN`/`MEMBER`).
- `DELETE /workspaces/:id/members/:memberId` *(auth, OWNER/ADMIN or self)* — Remove or leave workspace.
- `POST /workspaces/:id/invitations` *(auth, OWNER/ADMIN or permitted MEMBER)* — Send expiring workspace invitation.
- `GET /workspaces/:id/invitations` *(auth, OWNER/ADMIN)* — List pending invitations.
- `DELETE /workspaces/:id/invitations/:invitationId` *(auth, OWNER/ADMIN)* — Revoke pending invitation.
- `GET /invitations` *(auth)* — List pending invitations addressed to current user's email.
- `POST /invitations/:token/accept` *(auth)* — Accept invitation and join workspace.
- `POST /invitations/:token/reject` *(auth)* — Reject invitation.

## Projects (`/projects`)
- `GET /projects` *(auth, workspace)* — Paginated list with filters (`status`, `archived`, `search`) and computed `stats` (`totalTasks`, `completedTasks`, `overdueTasks`, `progress`).
- `POST /projects` *(auth, workspace)* — Create project.
- `GET /projects/:id` *(auth, workspace)* — Get project details, stats, and activity feed.
- `PATCH /projects/:id` *(auth, workspace)* — Update fields, members, archive/restore.
- `DELETE /projects/:id` *(auth, workspace, OWNER/ADMIN/project owner)* — Delete project and cascade cleanup tasks/comments/attachments.

## Tasks (`/tasks`)
- `GET /tasks` *(auth, workspace)* — Paginated list supporting `projectId`, `status`, `priority`, `assignee` (`me`, `unassigned`, or user ID), `tag`, `search`, `archived`, `overdue`, `dueFrom`, `dueTo`, `sortBy`, `sortOrder`.
- `POST /tasks` *(auth, workspace)* — Create task with optional subtasks, checklist, tags, recurrence, and reminder config.
- `PATCH /tasks/bulk` *(auth, workspace)* — Bulk `UPDATE_STATUS`, `UPDATE_PRIORITY`, `ARCHIVE`, `RESTORE`, or `DELETE`.
- `GET /tasks/:id` *(auth, workspace)* — Full task details including attachments, comments, and activity timeline.
- `PATCH /tasks/:id` *(auth, workspace)* — Update task properties, reschedule dates, archive/restore, or assign members.
- `DELETE /tasks/:id` *(auth, workspace)* — Delete task and cascade comments/attachments.
- `POST /tasks/:id/duplicate` *(auth, workspace)* — Clone task into `TODO`.
- `PATCH /tasks/:id/status` *(auth, workspace)* — Move Kanban status & position (triggers recurring task spawn when transitioning to `COMPLETED`).
- `POST /tasks/:id/subtasks` *(auth, workspace)* — Add subtask.
- `PATCH /tasks/:id/subtasks/:subtaskId` *(auth, workspace)* — Toggle/update subtask.
- `DELETE /tasks/:id/subtasks/:subtaskId` *(auth, workspace)* — Remove subtask.
- `GET /tasks/:id/comments` *(auth, workspace)* — List task comments.
- `POST /tasks/:id/comments` *(auth, workspace)* — Add comment or threaded reply (`parentComment`).

## Dashboard, Calendar, Notifications, Analytics & Attachments
- `GET /dashboard/summary` *(auth, workspace)* — Real MongoDB KPI totals, priority distribution, weekly productivity, project completion, upcoming deadlines, and personal queue.
- `GET /dashboard/activity` *(auth, workspace)* — Recent workspace audit activity.
- `GET /calendar/events` *(auth, workspace)* — Tasks scheduled within `[startDate, endDate]`.
- `GET /notifications` *(auth)* — Paginated notifications with `unreadCount`.
- `PATCH /notifications/:id/read` *(auth)* — Mark single notification read.
- `PATCH /notifications/read-all` *(auth)* — Mark all notifications read.
- `GET /analytics/overview` *(auth, workspace)* — Total, completed, pending, overdue, completion %, status/priority breakdown.
- `GET /analytics/productivity` *(auth, workspace)* — Daily and monthly created/completed series.
- `GET /analytics/projects` *(auth, workspace)* — Per-project metrics.
- `GET /analytics/workload` *(auth, workspace)* — Per-member assigned/in-progress/completed/overdue breakdown.
- `GET /analytics/export` *(auth, workspace)* — Formula-safe `text/csv` download.
- `POST /attachments` *(auth, workspace)* — Multipart upload (`file`, `taskId`) validated by size & allowlist.
- `GET /attachments/:id` *(auth, workspace)* — Authenticated binary download with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
- `DELETE /attachments/:id` *(auth, workspace)* — Delete attachment metadata and stored binary.
