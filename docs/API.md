# DevFlow REST API Reference

Base URL (local): `http://localhost:5000/api`

All protected routes accept authentication via either:
- HTTP-only cookie `token` (set automatically on login/register)
- `Authorization: Bearer <jwt_token>` header

Standard error response format:
```json
{
  "success": false,
  "message": "Descriptive error message",
  "errors": [{ "field": "email", "message": "Please provide a valid email address" }]
}
```

---

## Health Check
- `GET /api/health` — Returns API status and timestamp.

## Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| POST | `/api/auth/register` | Public (Rate-limited) | Registers user (role forced to `DEVELOPER`), returns JWT + cookie |
| POST | `/api/auth/login` | Public (Rate-limited) | Authenticates user, returns JWT + HTTP-only cookie |
| POST | `/api/auth/logout` | Public | Clears HTTP-only auth cookie |
| GET | `/api/auth/me` | Protected | Returns currently authenticated user profile |

## Projects & Team (`/api/projects`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| GET | `/api/projects` | Protected | List accessible projects (`search`, `status`, `page`, `limit`) |
| POST | `/api/projects` | `ADMIN`, `PROJECT_MANAGER` | Create a new project |
| GET | `/api/projects/:id` | Project Member / `ADMIN` | Get project details, tasks, and issues |
| PUT | `/api/projects/:id` | Project Manager / `ADMIN` | Update project metadata or status |
| DELETE | `/api/projects/:id` | Project Manager / `ADMIN` | Delete project and cascade delete its tasks and issues |
| GET | `/api/projects/:id/members` | Project Member / `ADMIN` | List project members with task assignment counts |
| POST | `/api/projects/:id/members` | Project Manager / `ADMIN` | Add member or update member project role |
| DELETE | `/api/projects/:id/members/:userId` | Project Manager / `ADMIN` | Remove member from project (cannot remove owner) |

## Tasks (`/api/tasks`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| GET | `/api/tasks` | Protected | List accessible tasks (`project`, `status`, `priority`, `assignedTo`, `search`, `page`, `limit`) |
| POST | `/api/tasks` | Project Manager / `ADMIN` | Create task inside a managed project |
| GET | `/api/tasks/:id` | Project Member / `ADMIN` | Get single task details |
| PUT | `/api/tasks/:id` | Project Manager / `ADMIN` | Edit task details, priority, deadline, or assignee |
| PATCH | `/api/tasks/:id/status` | Assignee / PM / `ADMIN` | Update Kanban status (`TODO`, `IN_PROGRESS`, `IN_REVIEW`, `COMPLETED`) |
| DELETE | `/api/tasks/:id` | Project Manager / `ADMIN` | Delete task |

## Issues (`/api/issues`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| GET | `/api/issues` | Protected | List accessible issues (`project`, `severity`, `status`, `search`, `page`, `limit`) |
| POST | `/api/issues` | Project Member / `ADMIN` | Report a new issue in a project |
| GET | `/api/issues/:id` | Project Member / `ADMIN` | Get issue details |
| PUT | `/api/issues/:id` | Reporter / Assignee / PM / `ADMIN` | Update issue details (only PM/`ADMIN` can reassign) |
| PATCH | `/api/issues/:id/status` | Reporter / Assignee / PM / `ADMIN` | Update issue status and resolution notes |
| DELETE | `/api/issues/:id` | Project Manager / `ADMIN` | Delete issue |

## Users (`/api/users`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| GET | `/api/users` | Protected | List active users (`search`, `role`) |
| GET | `/api/users/:id` | Self / `ADMIN` | Get user profile and assigned tasks |
| PUT | `/api/users/:id` | Self / `ADMIN` | Update profile fields (only `ADMIN` can update `role` / `isActive`) |
| PATCH | `/api/users/:id/password` | Self only | Change password after verifying `currentPassword` |

## Dashboard (`/api/dashboard`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| GET | `/api/dashboard/stats` | Protected | Real-time MongoDB aggregations for projects, tasks, overdue counts, and open issues |
| GET | `/api/dashboard/recent-activity` | Protected | Latest activity feed scoped to user's accessible projects |
