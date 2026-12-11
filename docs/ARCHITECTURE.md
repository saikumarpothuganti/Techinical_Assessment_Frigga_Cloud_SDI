# DevFlow Architecture Guide

## System Overview

DevFlow follows a modular **3-tier MERN architecture** separating presentation (React + Vite), business logic and authorization (Express + Node.js), and persistence (MongoDB via Mongoose).

```mermaid
flowchart TB
  User[Browser Client - React + Tailwind CSS] -->|HTTPS / JSON + Cookie/Bearer JWT| API[Express REST API]
  subgraph Backend[Node.js + Express Server]
    API --> Security[Helmet + CORS + Rate Limiter]
    Security --> Auth[JWT Auth & RBAC Middleware]
    Auth --> Validators[express-validator Schemas]
    Validators --> Controllers[Route Controllers]
    Controllers --> Services[Activity & Dashboard Services]
    Controllers --> Permissions[Ownership & Membership Guards]
  end
  Services --> DB[(MongoDB Atlas / Mongoose ODM)]
  Controllers --> DB
```

## Layer Responsibilities

### 1. Frontend (`client/src/`)
- **Routing (`App.jsx`)**: Public routes (`/login`, `/register`) and protected workspace routes wrapped in `ProtectedRoute` and `AppLayout`.
- **State Management (`context/`)**:
  - `AuthContext`: Bootstraps current user via `GET /api/auth/me`, manages login/register/logout, and registers a global 401 unauthorized handler with Axios.
  - `ToastContext`: Global notification queue for mutation feedback.
- **API Client (`services/api.js`)**: Centralized Axios instance configured with `VITE_API_URL`, `withCredentials: true` for HTTP-only cookies, and request/response interceptors for Bearer token fallback and expired session handling.
- **UI Pages (`pages/`)**: 11 dedicated views covering authentication, KPI dashboard, project CRUD & detail views, task management, drag-and-drop Kanban board, issue tracking, team management, user profile, and 404 fallback.

### 2. Backend (`server/`)
- **Entry & App Split (`server.js` vs `app.js`)**: `app.js` exports the configured Express application without binding a port, enabling fast isolated integration testing with Supertest.
- **Security Middleware (`middleware/`)**:
  - `helmet` for HTTP security headers.
  - `cors` configured against an explicit `CLIENT_URL` allowlist with credentials support.
  - `express-rate-limit` protecting `/api/auth/login` and `/api/auth/register` against brute-force attempts.
  - `protect` & `authorize` verifying signed JWTs and enforcing user roles.
  - `errorHandler` normalizing Mongoose `CastError`, duplicate key (`11000`), `ValidationError`, and JWT errors into safe JSON payloads.
- **Authorization Model (`utils/permissions.js`)**:
  - Combines system-wide RBAC (`ADMIN`, `PROJECT_MANAGER`, `DEVELOPER`) with project-level ownership and membership checks (`isProjectMember`, `canManageProject`, `canUpdateTaskStatus`, `canModifyIssue`).
- **Services (`services/`)**:
  - `projectScopeService.js`: Computes accessible project IDs for the authenticated user so every query is strictly tenant/project scoped.
  - `dashboardService.js`: Aggregates live project progress, overdue counts, task status distributions, and open issue metrics from MongoDB.
  - `activityService.js`: Records audit logs on mutations without failing primary operations.

### 3. Database (`server/models/`)
Five normalized Mongoose collections with foreign-key references (`ObjectId`) and indexes for query performance:
- `User` (unique `email`, hashed `password` via `bcryptjs` pre-save hook, `select: false`)
- `Project` (`owner`, embedded `members` subdocuments with project-level roles, `status`, `startDate`, `dueDate`)
- `Task` (`project`, `assignedTo`, `createdBy`, `priority`, `status`, `dueDate`, `position`)
- `Issue` (`project`, `reportedBy`, `assignedTo`, `severity`, `status`, `resolutionNotes`)
- `Activity` (`user`, `project`, `action`, `entityType`, `entityId`, `description`)
