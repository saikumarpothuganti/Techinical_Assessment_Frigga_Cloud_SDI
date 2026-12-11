# DevFlow Testing Strategy & Execution Guide

## Overview

DevFlow uses automated integration tests on the backend (Jest + Supertest + `mongodb-memory-server`) and component/workflow tests on the frontend (Vitest + React Testing Library + `jsdom`).

## Backend Tests (`server/tests/`)

Running `npm test` inside `server/` starts an isolated in-memory MongoDB instance via `mongodb-memory-server`, meaning tests do not pollute development or production databases and require no external MongoDB service to execute.

### Covered Suites
1. **`tests/auth.test.js`**
   - User registration and privilege-escalation prevention (public registration forces `DEVELOPER` role).
   - Duplicate email rejection (`409 Conflict`).
   - Input validation errors (`400 Bad Request`).
   - Login flow + `GET /api/auth/me` verification.
   - Invalid credential rejection (`401 Unauthorized`).
   - Protected route rejection without token (`401`).
   - Logout cookie clearing.
2. **`tests/projects.test.js`**
   - Role enforcement (`DEVELOPER` blocked from creating projects with `403`).
   - Project creation, member addition/removal, project update, and cascade deletion.
   - Unauthorized project access blocked (`403`) for non-members.
3. **`tests/tasks.test.js`**
   - Task creation, assignee validation, status updates by assigned developer, blocking unassigned developers (`403`), blocking developer deletes (`403`), and PM full task CRUD.
4. **`tests/issues.test.js`**
   - Issue reporting, real-time dashboard statistics verification, issue resolution workflow, issue deletion, self-profile update, role-escalation rejection (`403`), and secure password rotation.

### Command
```bash
cd server
npm test
```

## Frontend Tests (`client/src/tests/`)

Running `npm test` inside `client/` executes Vitest with React Testing Library against mocked API responses.

### Covered Workflows (`AppWorkflows.test.jsx`)
- Unauthenticated redirect from `/dashboard` to `/login`.
- Login form validation and server error rendering.
- Registration flow navigating to `/dashboard` and displaying backend KPIs.
- Kanban board task status change triggering `PATCH /api/tasks/:id/status`.
- Project creation modal submitting `POST /api/projects`.

### Command
```bash
cd client
npm test
```

## Production Build Verification
```bash
cd client
npm run build
```
