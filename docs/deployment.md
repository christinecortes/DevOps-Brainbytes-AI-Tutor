# Deployment Process Documentation

## Prerequisites

- **Node.js v18 or later** — Required to run services locally outside of Docker
- **Docker Desktop** — Required for local multi-container development with Docker Compose
- **Git** — For version control, branching, and triggering the CI/CD pipeline
- **Railway account** — Required for production access; join at railway.app and be added to the project
- **Groq API key** — Obtain a free key from https://console.groq.com; required by the backend to generate AI responses
- **GitHub repository write access** — Required to push branches and open pull requests
- **`backend/.env` file** — Must exist locally before running Docker Compose (not committed to the repository); use `backend/.env.example` as a template

## Deployment Environments

### Development (Local)

- **URLs:**
  - Frontend: `http://localhost:8080`
  - Backend API: `http://localhost:3001`
  - MongoDB (Compass): `mongodb://localhost:27018`
- **Configuration:**
  - All three services run as Docker containers orchestrated by `docker-compose.yml` at the repository root
  - The frontend hot-reloads on file changes via volume mounts (no rebuild needed during development)
  - The backend uses `nodemon` for automatic restarts on code changes
  - MongoDB data is persisted in the `mongo-data` named Docker volume between restarts
  - The backend reads environment variables from `./backend/.env`
  - The frontend receives `NEXT_PUBLIC_API_URL=http://localhost:3001` from the Docker Compose `environment` block
- **Deployment Trigger:** Manual — run `docker compose up --build` from the repository root

### Production (Railway)

- **URLs:**
  - Frontend: `https://brainbytes-ai-tutor.up.railway.app`
  - Backend API: `https://brainbytes-ai.up.railway.app`
- **Configuration:**
  - Three Railway services mirror the Docker Compose structure: Frontend, Backend, and MongoDB
  - Environment variables for each service are set in the Railway dashboard (not in `.env` files)
  - The backend `MONGO_URI` is provided by Railway's internal MongoDB connection string, injected automatically
  - The frontend `NEXT_PUBLIC_API_URL` is set to the Railway backend public URL; since Next.js bakes this value in at build time, changing it requires a redeploy of the frontend service
  - `GROQ_API_KEY` and `JWT_SECRET` are configured as environment secrets in the Railway backend service settings
- **Deployment Trigger:** Automatic — any push to the `main` branch causes Railway to rebuild and redeploy the affected service(s) without manual intervention

## Deployment Procedure

1. **Create a feature branch** from `development`:
   ```bash
   git checkout development
   git pull origin development
   git checkout -b feature/your-feature-name
   ```

2. **Make and commit your changes** using the Conventional Commits format:
   ```bash
   git add <specific files>
   git commit -m "feat(scope): short description of the change"
   ```

3. **Push the branch** and open a pull request targeting `development` on GitHub:
   ```bash
   git push origin feature/your-feature-name
   ```

4. **Wait for CI to pass.** GitHub Actions runs lint, security, and tests against the changed service(s). All required checks must pass before the PR can be merged.

5. **Merge into `development`** after at least one reviewer approves and CI reports success.

6. **Open a pull request from `development` → `main`** when the integration branch is verified and ready for production. CI runs again on this PR.

7. **Merge into `main`** after the PR is approved and the `ci-complete` status check passes.

8. **Railway auto-deploys.** Railway detects the push to `main` and triggers a rebuild and redeploy of the changed service(s). No manual action is needed. Monitor the Railway dashboard to confirm the deployment completes.

## Verification Steps

1. Open the Railway dashboard and confirm all three services (Frontend, Backend, MongoDB) show a healthy status with no failed deployments.
2. Navigate to `https://brainbytes-ai-tutor.up.railway.app` and confirm the landing page loads without errors.
3. Register a new user account to verify the sign-up flow, JWT token issuance, and MongoDB write operations are working end-to-end.
4. Log in with the registered account to confirm authentication and session management.
5. Send a chat message and verify that an AI-generated response is returned, confirming the backend-to-Groq API connection is live in production.
6. Refresh the page and open the chat history view to confirm messages are persisting in MongoDB between sessions.
7. Check the backend health by visiting `https://brainbytes-ai.up.railway.app` directly and confirming the API responds.

## Rollback Procedure

Railway does not have a one-click rollback in this project's current setup. To revert a bad production deployment:

1. **Identify the last known good commit** on `main`:
   ```bash
   git log origin/main --oneline
   ```

2. **Create a revert commit** for the problematic change:
   ```bash
   git revert <bad-commit-sha>
   git push origin main
   ```
   This creates a new commit that undoes the change and triggers a fresh Railway deployment automatically.

3. **Monitor Railway** to confirm the reverted deployment completes and all services return to a healthy state.

4. **Verify** using the same steps listed in the Verification section above.

> Avoid `git reset --hard` on `main` — it rewrites shared history and can break other contributors' local branches. Always prefer `git revert` for a clean, auditable rollback.

## Troubleshooting

### Common Issue 1: Docker Compose fails to start locally

- **Symptoms:** `docker compose up --build` exits with an error immediately, or a container starts and then stops within seconds.
- **Cause:** The `backend/.env` file is missing or contains invalid values, or a required port (8080, 3001, or 27018) is already in use by another process on the host machine.
- **Resolution:**
  1. Confirm `backend/.env` exists. Copy `backend/.env.example` and fill in real values for `GROQ_API_KEY`, `PORT=3001`, `MONGO_URI`, and `JWT_SECRET`.
  2. Check for port conflicts on Windows with `netstat -ano | findstr :8080` (or `:3001`, `:27018`). Stop any conflicting process or change the host port in `docker-compose.yml`.
  3. Run `docker compose logs <service-name>` to read the exact error from the failing container.

### Common Issue 2: Railway deployment fails with a build error

- **Symptoms:** The Railway dashboard shows a failed deployment; the build log contains a Node.js install or Dockerfile error.
- **Cause:** A dependency was added locally but `package-lock.json` was not committed, or a required environment variable is missing from Railway's service settings.
- **Resolution:**
  1. Check Railway's build log for the specific error message.
  2. Ensure `package.json` and `package-lock.json` are both committed after installing new packages.
  3. Verify all required environment variables (`GROQ_API_KEY`, `JWT_SECRET`, `MONGO_URI`, `NEXT_PUBLIC_API_URL`) are present in the appropriate Railway service's Variables panel.

### Common Issue 3: Frontend returns API errors in production

- **Symptoms:** The chat or login page shows network errors or CORS errors in the browser console on the production URL.
- **Cause:** `NEXT_PUBLIC_API_URL` in Railway's frontend service settings is missing or points to the wrong backend URL. Because Next.js bakes this value into the bundle at build time, an incorrect value cannot be fixed at runtime without redeploying.
- **Resolution:**
  1. Open the Railway dashboard → Frontend service → Variables.
  2. Set `NEXT_PUBLIC_API_URL` to `https://brainbytes-ai.up.railway.app`.
  3. Trigger a manual redeploy of the frontend service so the new value is incorporated into the Next.js build.

### Common Issue 4: CI `test-backend` fails with a MongoDB connection error

- **Symptoms:** The `test-backend` job exits with a connection refused or timeout error referencing `localhost:27017`.
- **Cause:** The `mongo:7` service container in GitHub Actions was not ready before the test suite began executing.
- **Resolution:**
  The `test-backend` job includes a service health check for MongoDB. If this still occurs, inspect the raw job logs to confirm the health check is passing before the test step runs. Verify the `services.mongo` block in `ci.yml` includes `options: >- --health-cmd "mongosh --eval 'db.runCommand({ ping: 1 })'"` with appropriate `health-interval`, `health-timeout`, and `health-retries` values.
