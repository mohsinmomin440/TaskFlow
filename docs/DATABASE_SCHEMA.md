# TaskFlow — Database Schema Reference

TaskFlow uses **11 Mongoose collections** stored in MongoDB Atlas. All workspace-scoped collections reference `Workspace` via `ObjectId` and enforce compound indexes for multi-tenant query isolation and performance.

## Collections Summary

| Model | Collection | Key Relationships | Key Indexes |
| --- | --- | --- | --- |
| `User` | `users` | `activeWorkspace -> Workspace` | `email` (unique) |
| `Workspace` | `workspaces` | `owner -> User` | `slug` (unique), `owner` |
| `WorkspaceMember` | `workspacemembers` | `workspace -> Workspace`, `user -> User`, `invitedBy -> User` | `{ workspace: 1, user: 1 }` (unique), `{ user: 1, workspace: 1 }` |
| `Invitation` | `invitations` | `workspace -> Workspace`, `invitedBy -> User`, `acceptedBy -> User` | `tokenHash` (unique), `{ workspace: 1, email: 1, status: 1 }` |
| `Project` | `projects` | `workspace -> Workspace`, `owner -> User`, `members[] -> User` | `{ workspace: 1, name: 1 }` (unique), `{ workspace: 1, isArchived: 1, status: 1 }` |
| `Task` | `tasks` | `workspace -> Workspace`, `project -> Project`, `assignee -> User`, `creator -> User` | `{ workspace: 1, isArchived: 1, status: 1, position: 1 }`, `{ workspace: 1, assignee: 1, status: 1, dueDate: 1 }` |
| `Comment` | `comments` | `workspace -> Workspace`, `task -> Task`, `author -> User`, `parentComment -> Comment` | `{ workspace: 1, task: 1, createdAt: 1 }` |
| `Notification` | `notifications` | `workspace -> Workspace`, `recipient -> User`, `actor -> User` | `{ recipient: 1, workspace: 1, isRead: 1, createdAt: -1 }` |
| `Activity` | `activities` | `workspace -> Workspace`, `actor -> User`, `project -> Project`, `task -> Task` | `{ workspace: 1, createdAt: -1 }`, `{ workspace: 1, task: 1, createdAt: -1 }` |
| `Attachment` | `attachments` | `workspace -> Workspace`, `task -> Task`, `uploadedBy -> User` | `storedName` (unique), `{ workspace: 1, task: 1, createdAt: -1 }` |
| `RefreshToken` | `refreshtokens` | `user -> User` | `tokenHash` (unique), `familyId`, TTL on `expiresAt` |

## Entity Relationship Diagram

```mermaid
erDiagram
  User ||--o{ WorkspaceMember : belongs_to
  Workspace ||--o{ WorkspaceMember : has
  Workspace ||--o{ Invitation : sends
  Workspace ||--o{ Project : owns
  Workspace ||--o{ Task : scopes
  Project ||--o{ Task : groups
  Task ||--o{ Comment : has
  Task ||--o{ Attachment : has
  Workspace ||--o{ Activity : logs
  User ||--o{ Notification : receives
  User ||--o{ RefreshToken : holds
```
