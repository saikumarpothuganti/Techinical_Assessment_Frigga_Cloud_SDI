# DevFlow Manual Production Deployment Guide

This step-by-step guide walks you through deploying **DevFlow** manually using:
- **MongoDB Atlas** (Managed Database)
- **Render** (Node.js + Express Backend)
- **Vercel** (React + Vite Frontend)

> **Security Reminder:** Never commit `.env` files, database passwords, or `JWT_SECRET` values to GitHub. Always use placeholders in documentation and set real secrets only inside the Render and Vercel dashboards.

---

## Step 1: Configure the MongoDB Atlas Database

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a **Free (M0)** cluster (or open your existing cluster).
3. In the left sidebar, go to **Database Access** → **Add New Database User**:
   - Choose **Password** authentication.
   - Enter a username (e.g., `devflow_prod_user`) and generate a strong password (avoid unencoded special characters like `@`, `:`, `/`, `#` or URL-encode them).
   - Assign **Read and write to any database** (or scope to the `devflow` database).
   - Click **Add User**.
4. Click **Database** → **Connect** → **Drivers** and copy the `mongodb+srv://` connection string.
5. Replace `<username>` and `<password>` with your database user credentials, and ensure the database name `/devflow` is in the path before `?`:
   ```text
   mongodb+srv://<username>:<password>@<cluster-host>.mongodb.net/devflow?retryWrites=true&w=majority
   ```

## Step 2: Configure MongoDB Network Access

1. In MongoDB Atlas, go to **Network Access** in the left sidebar.
2. Click **Add IP Address**.
3. Because Render's free/standard web services use dynamic outbound IPs unless static IPs are explicitly configured:
   - Either add Render's static outbound IP addresses (if using a paid Render tier with static outbound IPs), **or**
   - Click **Allow Access from Anywhere** (`0.0.0.0/0`) for Render dynamic IPs, relying on strong database user credentials and TLS encryption.
4. Click **Confirm** and wait for the status to show **Active**.

## Step 3: Set Up Your Render Account

1. Go to [Render](https://render.com) and sign in (or create an account using **Sign in with GitHub**).
2. Authorize Render to access your GitHub repository:
   `https://github.com/<your-github-username>/Techinical_Assessment_Frigga_Cloud_SDI`

## Step 4: Connect the GitHub Repository on Render

1. From the Render Dashboard, click **New +** → **Web Service**.
2. Select **Build and deploy from a Git repository** → click **Next**.
3. Locate and click **Connect** next to `Techinical_Assessment_Frigga_Cloud_SDI`.

## Step 5: Configure `server` as the Render Root Directory

1. Give the service a name, such as `devflow-api`.
2. Select **Branch**: `main`.
3. Set **Root Directory**: `server`
4. Select **Runtime**: `Node`.
5. Choose your region and instance type (e.g., **Free**).

## Step 6: Configure Render Build and Start Commands

Enter these exact commands in Render:
- **Build Command:** `npm install`
- **Start Command:** `npm start`

## Step 7: Add Render Environment Variables

Scroll to **Environment Variables** and add the following variables (do **not** wrap values in quotes):

| Key | Value / Placeholder | Notes |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | Required; enables production validation, secure cookies, and hides stack traces |
| `MONGODB_URI` | `mongodb+srv://<username>:<password>@<cluster-host>.mongodb.net/devflow?retryWrites=true&w=majority` | Required; your MongoDB Atlas URI |
| `JWT_SECRET` | `<random-hex-or-base64-secret-at-least-32-chars>` | Required; generate locally using `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_EXPIRES_IN` | `7d` | Optional (defaults to `7d`) |
| `CLIENT_URL` | `https://<temporary-placeholder>.vercel.app` | Required; you will update this with your real Vercel URL in Step 13 |

*(Note: Render provides `PORT` automatically—you do not need to set `PORT` manually.)*

## Step 8: Deploy and Verify the Backend

1. Click **Create Web Service** to start the first build and deployment.
2. Watch the Render deploy logs until you see:
   - `MongoDB connected: ...`
   - `DevFlow server running on port ... (production)`
3. Copy your Render service URL, e.g.:
   `https://<your-render-service>.onrender.com`
4. Open the health check endpoint in your browser:
   `https://<your-render-service>.onrender.com/api/health`
5. Confirm it returns `200 OK` with JSON showing `"status": "ok"` and `"database": "connected"`.

## Step 9: Create the Vercel Project

1. Go to [Vercel](https://vercel.com) and sign in with GitHub.
2. Click **Add New...** → **Project**.
3. Import `Techinical_Assessment_Frigga_Cloud_SDI`.

## Step 10: Select `client` as the Vercel Root Directory

1. Under **Root Directory**, click **Edit**, select `client`, and click **Continue**.
2. Verify the detected settings:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Note that `client/vercel.json` is already present in the repository to rewrite all routes to `/index.html` for React Router.

## Step 11: Configure Vercel Environment Variables

Expand **Environment Variables** in the Vercel setup screen and add:

| Name | Value / Placeholder | Notes |
| :--- | :--- | :--- |
| `VITE_API_URL` | `https://<your-render-service>.onrender.com/api` | Must include `/api` and **no trailing slash** |

## Step 12: Deploy the Frontend

1. Click **Deploy** and wait for the Vite build to finish.
2. Once deployed, copy your live Vercel production URL, e.g.:
   `https://<your-vercel-project>.vercel.app`

## Step 13: Update Backend CORS with the Actual Vercel URL

1. Return to the **Render Dashboard** → select your `devflow-api` service → **Environment**.
2. Edit `CLIENT_URL` and set it to your exact Vercel URL (without a trailing slash):
   ```text
   https://<your-vercel-project>.vercel.app
   ```
   *(If you need multiple allowed origins, separate them with commas, e.g. `https://<prod>.vercel.app,https://<preview>.vercel.app`.)*
3. Click **Save Changes** (Render will automatically redeploy the backend with the updated CORS allowlist).

## Step 14: Test Authentication and All Major Workflows

Open `https://<your-vercel-project>.vercel.app` in your browser and verify:
1. **Registration:** Create a new account via `/register`; confirm redirect to `/dashboard`.
2. **Session Persistence:** Refresh the page on `/dashboard` or `/kanban` (confirms both auth session and Vercel SPA rewrites work).
3. **Logout & Login:** Sign out from the top-right profile dropdown and sign back in via `/login`.
4. **Projects & Tasks:** View projects, inspect project details, report an issue on `/issues`, update task status on `/kanban` (or `/tasks`), and verify changes persist after refreshing.
5. **Profile Update:** Update profile info or avatar color on `/profile`.
6. **Clean Browser Console:** Open DevTools (`F12`) → **Console** & **Network** tabs and verify there are no CORS errors, 404 asset errors, or unexpected 500 responses.

*(Optional: To seed demo Admin/PM/Developer accounts against Atlas from your local machine, temporarily point local `server/.env` to Atlas and run `npm run seed`—never run `seed.js` against a live database with real user data, as `seed.js` clears existing collections.)*

---

## Troubleshooting

### 1. MongoDB Connection Errors
- **Symptom:** Render logs show `MongoDB connection error: ...` or `Server selection timed out`.
- **Fix:**
  1. Verify `MONGODB_URI` has the correct `<username>` and `<password>` (URL-encode special characters like `@` as `%40`).
  2. Confirm **Network Access** in MongoDB Atlas allows `0.0.0.0/0` (or Render's outbound IPs).
  3. Ensure the database name (`/devflow`) appears before `?retryWrites=true`.

### 2. CORS Errors
- **Symptom:** Browser console reports `Access to XMLHttpRequest at '...' from origin '...' has been blocked by CORS policy` or HTTP `403 CORS policy: Origin not allowed`.
- **Fix:**
  1. Check `CLIENT_URL` in Render matches your Vercel domain **character-for-character** (`https://...`, no trailing slash).
  2. Remember that Render must finish redeploying after saving `CLIENT_URL`.
  3. Confirm `VITE_API_URL` on Vercel uses `https://` (not `http://`).

### 3. JWT Authentication Failures
- **Symptom:** Login succeeds, then subsequent requests return `401` and redirect back to `/login`, or Render fails at boot with `JWT_SECRET must be at least 32 characters`.
- **Fix:**
  1. Ensure `JWT_SECRET` in Render is at least 32 characters long.
  2. Ensure `NODE_ENV=production` is set in Render so cookies use `SameSite=None; Secure`.
  3. DevFlow also sends `Authorization: Bearer <token>` from `sessionStorage` via `client/src/services/api.js` as a fallback when browsers block cross-domain third-party cookies. Verify `Authorization` header is listed in `allowedHeaders` (already configured).

### 4. Vercel 404 Errors on Page Refresh
- **Symptom:** Navigating to `/dashboard` or `/projects/123` works via clicks, but pressing `F5` / refreshing returns Vercel `404: NOT_FOUND`.
- **Fix:**
  1. Confirm Vercel **Root Directory** is set to `client` (so Vercel picks up `client/vercel.json`).
  2. Verify `client/vercel.json` contains:
     ```json
     {
       "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
     }
     ```

### 5. Render Startup Failures
- **Symptom:** Render build succeeds, then service exits with code `1`.
- **Fix:**
  1. Check Render logs for `Missing required production environment variables: ...`.
  2. Verify **Root Directory** is `server`, **Build Command** is `npm install`, and **Start Command** is `npm start`.
  3. Ensure `NODE_ENV=production` has `MONGODB_URI`, `JWT_SECRET` (32+ chars), and `CLIENT_URL` all set.

### 6. Missing Environment Variables
- **Symptom:** Frontend requests go to `/api/...` on the Vercel domain (404) instead of Render, or backend refuses to start.
- **Fix:**
  1. In Vercel, remember Vite bakes `VITE_*` variables into the static bundle at **build time**. After adding or changing `VITE_API_URL`, trigger a **Redeploy** in Vercel so the new value is compiled into `dist/`.
  2. In Render, check all required keys (`NODE_ENV`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`) are present under **Environment** with no leading/trailing spaces.
