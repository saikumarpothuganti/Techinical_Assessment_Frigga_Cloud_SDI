# DevFlow — Smart Project & Issue Management System

**DevFlow** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) project management, Kanban workflow, and issue tracking platform built for small and growing software engineering teams.

---

## 1. Project Name

**DevFlow**

## 2. Project Description

DevFlow centralizes project planning, task execution, Kanban tracking, bug and issue reporting, team role management, and progress analytics in a responsive web application.

It provides a centralized workspace where administrators, project managers, and developers can collaborate, manage tasks, track project progress, and handle issues.

## 3. Problem Statement

Small development teams often use disconnected spreadsheets, chat threads, and separate bug-tracking tools to manage their work. This can lead to unclear ownership, missed deadlines, untracked defects, and limited visibility into project progress.

DevFlow addresses this problem by bringing projects, tasks, issues, team permissions, and activity tracking together in one MERN application.

## 4. Objectives

- Provide JWT-based authentication with HTTP-only cookie support and bcrypt password hashing.
- Enforce backend Role-Based Access Control (RBAC) for `ADMIN`, `PROJECT_MANAGER`, and `DEVELOPER` roles.
- Provide dashboard statistics, task status distributions, project progress indicators, and activity information.
- Enable task status management through a Kanban board.
- Allow teams to create projects, assign tasks, report issues, and track progress.
- Maintain modular separation across backend controllers, services, validators, middleware, models, and frontend components.

## 5. Features

- **Authentication:** Register, login, logout, and current-user session verification.
- **Dashboard:** Project statistics, task counts, overdue tasks, open issues, task status distribution, and recent activity.
- **Project Management:** Create, edit, delete, search, filter, and manage projects.
- **Task Management:** Create, edit, delete, search, filter, assign tasks, set priorities, and manage deadlines.
- **Kanban Board:** Four-column workflow (`To Do`, `In Progress`, `In Review`, `Completed`) with task status updates.
- **Issue Tracking:** Report bugs, set severity (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), assign owners, and manage issue status.
- **Team Management:** Add and remove project members and manage project-level roles.
- **User Profile:** Update profile information, customize avatar color, change password, and view assigned tasks.
- **Role-Based Access:** Restrict operations according to system roles, project membership, and task ownership.

## 6. User Roles

| Role | Capabilities |
| :--- | :--- |
| **ADMIN** | System-wide visibility and user role management, with project, member, task, and issue management permissions. |
| **PROJECT_MANAGER** | Manage owned or assigned projects, add members, create and assign tasks, and manage project issues. |
| **DEVELOPER** | View assigned projects, create tasks where permitted, update assigned task statuses, and report or manage permitted issues. |

## 7. Technology Stack

- **Frontend:** React 18, Vite 5, Tailwind CSS 3, React Router DOM 6, Axios, Lucide React, React Context API.
- **Backend:** Node.js, Express.js, Mongoose ODM, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `express-validator`, `helmet`, `cors`, `express-rate-limit`, `cookie-parser`, `morgan`.
- **Database:** MongoDB / MongoDB Atlas.
- **Backend Testing:** Jest, Supertest, `mongodb-memory-server`.
- **Frontend Testing:** Vitest, React Testing Library, `jsdom`.

## 8. Architecture Diagram

```mermaid
flowchart LR
  Client["React + Vite + Tailwind CSS"] -->|"Axios (Cookies / Bearer JWT)"| Express["Express.js REST API"]
  subgraph Server["Node.js Backend"]
    Express --> Middleware["Helmet + CORS + Rate Limiter + JWT Auth"]
    Middleware --> Validation["express-validator"]
    Validation --> Controllers["Controllers & RBAC Permissions"]
    Controllers --> Services["Dashboard & Activity Services"]
  end
  Controllers --> MongoDB[("MongoDB Atlas / Mongoose")]
  Services --> MongoDB
```

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for additional architectural details.

## 9. Project Folder Structure

```text
DevFlow/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── tests/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   ├── utils/
│   ├── validators/
│   ├── app.js
│   ├── server.js
│   ├── seed.js
│   └── package.json
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API.md
│   ├── TESTING.md
│   └── CODE0_USAGE.md
├── screenshots/
├── .gitignore
└── README.md
```

## 10. Database Schema Explanation

- **User:** `name`, `email`, `password` (hashed using `bcryptjs`), `role`, `jobTitle`, `bio`, `avatarColor`, `isActive`, and timestamps.
- **Project:** `name`, `description`, `owner` (User reference), `members`, `status`, `startDate`, `dueDate`, and timestamps.
- **Task:** `title`, `description`, `project` (Project reference), `assignedTo` (User reference), `createdBy` (User reference), `priority`, `status`, `dueDate`, `position`, and timestamps.
- **Issue:** `title`, `description`, `project` (Project reference), `reportedBy` (User reference), `assignedTo` (User reference), `severity`, `status`, `resolutionNotes`, and timestamps.
- **Activity:** `user`, `project`, `action`, `entityType`, `entityId`, `description`, and timestamps.

## 11. API Endpoint Documentation

Full API documentation is available in [docs/API.md](./docs/API.md).

Summary of route groups:

- `/api/auth`: `POST /register`, `POST /login`, `POST /logout`, `GET /me`
- `/api/projects`: `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `GET /:id/members`, `POST /:id/members`, `DELETE /:id/members/:userId`
- `/api/tasks`: `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `PATCH /:id/status`
- `/api/issues`: `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `PATCH /:id/status`
- `/api/users`: `GET /`, `GET /:id`, `PUT /:id`, `PATCH /:id/password`
- `/api/dashboard`: `GET /stats`, `GET /recent-activity`

## 12. Authentication and Authorization Explanation

1. User passwords are hashed using `bcryptjs` before being stored in MongoDB.
2. During login and registration, the backend generates a JWT and sets an HTTP-only cookie. The token is also returned in the response for Bearer-token authentication.
3. Protected API routes use authentication middleware to validate the JWT and attach the authenticated user to the request.
4. Public registration assigns the `DEVELOPER` role by default to prevent users from registering themselves with elevated privileges.
5. Backend controllers check system roles and project-level permissions before allowing protected operations.
6. Permission helpers control project management, task creation, task status updates, and issue modifications.

## 13. Installation Instructions

```bash
# 1. Clone the repository
git clone <your-github-repo-url>
cd DevFlow

# 2. Install backend dependencies
cd server
npm install

# 3. Install frontend dependencies
cd ../client
npm install
```

## 14. Environment Variable Configuration

### Backend (`server/.env`)

Copy `server/.env.example` to `server/.env` and configure the environment variables:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/devflow?retryWrites=true&w=majority
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### Frontend (`client/.env`)

Copy `client/.env.example` to `client/.env` and configure:

```env
VITE_API_URL=http://localhost:5000/api
```

**Important:** Never commit actual `.env` files, database credentials, or JWT secrets to GitHub.

## 15. How to Run Backend

```bash
cd server

# Optional: Seed demo users, projects, tasks, and issues
npm run seed

# Start the backend development server
npm run dev
```

The backend API runs on the configured port, which defaults to `5000`.

## 16. How to Run Frontend

Open a separate terminal:

```bash
cd client
npm run dev
```

Open the application in your browser:

```text
http://localhost:5173
```

## 17. How to Run Tests

See [docs/TESTING.md](./docs/TESTING.md) for testing instructions.

### Backend Tests

```bash
cd server
npm test
```

**Latest recorded result:**
- Test Suites: 4 passed, 4 total.
- Tests: 14 passed, 14 total.

### Frontend Tests

```bash
cd client
npm test
```

**Latest recorded result:**
- Test Files: 1 passed, 1 total.
- Tests: 5 passed, 5 total.

### Frontend Production Build

```bash
cd client
npm run build
```

Run this command to verify the frontend production build.

## 18. Screenshots

The `screenshots/` directory is intended to contain screenshots of the running application and development workflow.

Recommended screenshots include:

- Login page.
- Dashboard.
- Projects page.
- Project details and task management.
- Kanban board.
- Issue tracking page.
- Team management page.
- Code0 activity evidence.
- Backend and frontend test results.

Only actual screenshots captured from the application and development environment should be added to this directory.

## 19. Demo Instructions

To create demo users and sample project data, run the seed command from the `server/` directory:

```bash
npm run seed
```

Make sure a valid MongoDB connection is configured in `server/.env`.

The seeded demo accounts are:

| Role | Email |
| :--- | :--- |
| Admin | `admin@devflow.dev` |
| Project Manager | `pm@devflow.dev` |
| Developer 1 | `rohan@devflow.dev` |
| Developer 2 | `ananya@devflow.dev` |

The seed script currently uses the same demo password for these accounts: `Password123!`.

These are local demonstration credentials only. Do not use them for production accounts.

## 20. Known Limitations

- Kanban drag-and-drop supports task status transitions. Manual sorting of cards within the same column is not persisted as a custom ordering workflow.
- File attachments for tasks and issues are not included.
- Email notifications, such as password reset emails, are outside the current implementation scope.
- Additional automated tests are needed for several backend APIs, frontend pages, role-based workflows, and edge cases.
- Some input validation, error-handling, and security improvements identified during the Code0 review remain pending.

## 21. Code0 AI Development Experience

The **Code0 VS Code extension** (`frigga.code0`) was used during the development and review of the DevFlow MERN application.

Code0 supported the development process by helping inspect the application architecture, review backend APIs and database models, investigate bugs, and evaluate testing and code quality.

The developer independently reviewed the findings, verified relevant code changes, executed automated tests, and manually checked application workflows.

Five Code0 development activities were completed and documented. Further details are available in [docs/CODE0_USAGE.md](./docs/CODE0_USAGE.md).

## 22. Code0 Development Activity Records

The following five activities were completed using the Code0 VS Code extension.

### Activity 1 — Application Architecture Understanding

- Reviewed the overall MERN application architecture.
- Inspected frontend and backend organization.
- Examined authentication, middleware, routes, controllers, and database relationships.
- Reviewed how frontend requests communicate with backend APIs.

**Outcome:** Improved understanding of the application architecture and the responsibilities of its major components.

### Activity 2 — Backend API and Security Review

- Reviewed backend API routes and controllers.
- Inspected request validation and authentication middleware.
- Examined role-based access control and project-level permissions.
- Identified API validation and security improvement areas.

**Outcome:** Documented backend API behavior and identified areas requiring additional validation and security improvements.

### Activity 3 — MongoDB Schema and Database Review

- Reviewed MongoDB connection configuration.
- Inspected User, Project, Task, Issue, and Activity models.
- Examined model relationships, indexes, and database operations.
- Identified database design and data-handling improvement areas.

**Outcome:** Improved understanding of the database structure and identified areas for stronger data validation and consistency.

### Activity 4 — Debugging and Bug Fixing

- Investigated the developer task-creation permission issue.
- Identified that the existing `canManageProject` permission check prevented project-member developers from creating tasks.
- Added a separate `canCreateTask(user, project)` permission helper.
- Updated the task creation controller to use the new permission helper.
- Added tests for developer task creation and rejection of non-member access.
- Manually verified developer task creation in the application.

**Testing Results:**
- Backend Test Suites: 4 passed, 4 total.
- Backend Tests: 14 passed, 14 total.

**Outcome:** Fixed the developer task-creation permission issue and verified the change using automated tests and manual application testing.

**Note:** CSRF protection was identified as a security improvement but was not implemented during this activity.

### Activity 5 — Testing and Code Quality Review

- Reviewed backend integration tests and frontend workflow tests.
- Executed the complete backend and frontend test suites.
- Identified missing test coverage across APIs and frontend pages.
- Reviewed code duplication, unused code, validation, and error handling.
- Examined authentication and authorization security considerations.
- Documented recommendations for improving maintainability and test coverage.

**Testing Results:**
- Backend Test Suites: 4 passed, 4 total.
- Backend Tests: 14 passed, 14 total.
- Frontend Test Files: 1 passed, 1 total.
- Frontend Tests: 5 passed, 5 total.
- **Total Automated Tests Passed: 19.**

**Outcome:** Completed a testing and code quality review. All 19 existing automated tests passed, and additional improvement areas were documented.

**Note:** This activity was review-only. No application files were modified. The identified security and testing improvements remain pending.

## 23. Security Considerations

The application includes several security mechanisms:

- Password hashing using `bcryptjs`.
- JWT-based authentication.
- HTTP-only authentication cookie support.
- Role-based and project-level authorization checks.
- Public registration restricted to the `DEVELOPER` role.
- Helmet security headers.
- CORS origin configuration.
- Rate limiting for authentication endpoints.
- Environment variable configuration for database credentials and application settings.

### Security Improvements Identified

The Code0 review identified the following areas that require further work before production deployment:

- **CSRF protection:** Explicit CSRF protection has not yet been implemented for cookie-based authentication.
- **JWT handling:** The application currently supports both cookie-based and response-body token delivery. This should be reviewed and simplified to reduce token exposure.
- **JWT secret configuration:** A fallback JWT secret exists in the current source code. Production configuration should require a strong secret supplied through environment variables and fail safely if it is missing.
- **Input validation:** Search query handling and additional request validation should be strengthened.
- **Test coverage:** Additional authentication, authorization, and security-related tests are recommended.

Never commit `.env` files, MongoDB connection strings, JWT secrets, or other credentials to the repository.

The application should undergo these security improvements and a further review before being used in production.

---

# Deployment Preparation (Vercel + Render + MongoDB Atlas)

For complete step-by-step instructions and troubleshooting, see [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).

## 1. MongoDB Atlas

1. Create a MongoDB Atlas cluster.
2. Create a database user with read/write access.
3. Configure Network Access (`0.0.0.0/0` for dynamic Render IPs, or Render static outbound IPs).
4. Copy the MongoDB connection string and configure it as `MONGODB_URI` in Render.

## 2. Backend Deployment on Render

1. Create a Web Service connected to your GitHub repository.
2. Set the **Root Directory** to `server`.
3. Configure the build command: `npm install`
4. Configure the start command: `npm start`
5. Configure the required environment variables:

```env
NODE_ENV=production
MONGODB_URI=<your-mongodb-connection-string>
JWT_SECRET=<your-strong-random-secret-at-least-32-chars>
JWT_EXPIRES_IN=7d
CLIENT_URL=https://<your-vercel-app>.vercel.app
```

*(Production startup validates `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL` and fails safely if any are missing.)*

## 3. Frontend Deployment on Vercel

1. Import the GitHub repository into Vercel.
2. Set the **Root Directory** to `client`.
3. Select **Vite** as the framework preset (`npm run build`, output directory `dist`).
4. Configure the frontend environment variable:

```env
VITE_API_URL=https://<your-render-service>.onrender.com/api
```

5. Deploy the frontend, then update `CLIENT_URL` in Render with your final Vercel URL (without a trailing slash).

The [client/vercel.json](./client/vercel.json) file contains the SPA rewrite configuration for React Router routes.

---

**Project:** DevFlow — Smart Project & Issue Management System  
**Architecture:** MERN Stack  
**Development Tool:** Code0 VS Code Extension  
**Code0 Activities Completed:** 5  
**Automated Tests Passed:** 19 (14 backend + 5 frontend)