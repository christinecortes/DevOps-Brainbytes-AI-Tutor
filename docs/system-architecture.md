# BrainBytes CI/CD System Architecture

## Overview

BrainBytes is a multi-container AI tutoring application composed of three services: a Next.js frontend, an Express.js backend API, and a MongoDB database. These services are containerized with Docker and orchestrated locally using Docker Compose. In production, all three services are hosted on Railway.app and deployed automatically via a GitHub Actions CI/CD pipeline triggered on every push to the `main` branch.

## Architecture Diagram

![Alt text](../assets/ci-cd-system-architecture-diagram.png)

## Components

### 1. Source Control

- **Repository:** `https://github.com/christinecortes/DevOps-Brainbytes-AI-Tutor`
- **Branch Structure:**
  - `main` — Production-ready code; any push triggers an automatic Railway deployment
  - `development` — Active integration branch; all feature work is merged and verified here before reaching `main`
  - `feature/*` — Individual feature branches, always branched from and targeting `development`
  - `fix/*` — Bug fix branches targeting `development`
  - `chore/*` — Maintenance branches for CI config, dependencies, and tooling
  - `docs/*` — Documentation-only branches
- **Protection Rules:**
  - Pull requests are required to merge into `main` and `development`; direct pushes are not permitted
  - The `ci-complete` status check must pass before a PR can be merged into `main`
  - At least one reviewer approval is required before merging

### 2. CI/CD Pipeline

- **Platform:** GitHub Actions
- **Workflow Files:**
  - `.github/workflows/ci.yml` — Full pipeline covering code quality, automated testing, Docker image validation, end-to-end tests, performance tests, unified status gate, and failure notification
- **Pipeline Stages:**
  1. **Changes Detection** — Path filtering identifies which service(s) changed so unaffected jobs are skipped
  2. **Lint** — ESLint and Prettier checks across Node.js 18, 20, and 22
  3. **Security Audit** — `npm audit` dependency vulnerability scan for both services
  4. **Unit & Integration Tests** — Jest test suites for frontend and backend (backend spins up a real MongoDB service container)
  5. **Docker Build Validation** — Builds Docker images for changed services locally to confirm they compile; no image is pushed to a registry
  6. **E2E Tests** — Playwright browser automation tests against a locally running full-stack application inside the CI runner
  7. **Performance Tests** — Autocannon HTTP load test against the backend API
  8. **CI Complete** — Unified gate job that aggregates all required job results; used as the branch protection status check
  9. **Notify** — Opens a GitHub issue automatically if the pipeline fails on `main`

### 3. Cloud Infrastructure

- **Cloud Provider:** Railway.app
- **Resources:**
  - **Frontend Service** — Next.js application container (Node 20 Alpine), built from `./frontend/Dockerfile`
  - **Backend Service** — Express.js API container (Node 20 Alpine), built from `./backend/Dockerfile`
  - **MongoDB Service** — Railway-managed MongoDB instance; no self-managed container in production
- **Networking:**
  - The frontend communicates with the backend using the `NEXT_PUBLIC_API_URL` environment variable, which is set to the Railway backend's public HTTPS URL at build time
  - The backend connects to MongoDB using the `MONGO_URI` variable, which Railway populates from its internal MongoDB service
  - Both the frontend and backend are exposed via Railway's reverse proxy with HTTPS termination
  - Public URLs:
    - Frontend: `https://brainbytes-ai-tutor.up.railway.app`
    - Backend: `https://brainbytes-ai.up.railway.app`

## Component Interactions

1. A developer pushes code or opens a pull request on GitHub.
2. GitHub Actions triggers `ci.yml`. The `changes` job runs first, using path filtering to set boolean flags (`frontend`, `backend`, `e2e`) that control which downstream jobs execute.
3. `lint` and `security` run in parallel across a Node.js version matrix (18, 20, 22). Both are non-blocking — they emit warnings rather than hard-failing, keeping the pipeline informative without blocking progress on minor style issues.
4. If lint passes, `test-frontend` and `test-backend` run in parallel for their respective changed services. The backend test job spins up a `mongo:7` service container so integration tests hit a real database.
5. Once tests pass, the `build` job validates that the Docker image for each changed service compiles successfully. No image is pushed to a registry during CI.
6. After a successful build, `e2e` tests run by spinning up the full frontend and backend stack inside the CI runner and executing Playwright tests against them in a Chromium browser.
7. The `ci-complete` job collects the exit status of all required jobs. Any failure or cancellation causes `ci-complete` to fail, which blocks PR merges via the branch protection rule.
8. On a push to `main`, Railway detects the change and automatically rebuilds and redeploys the affected service(s). No manual action is needed.
9. If any job fails on `main`, the `notify` job creates a GitHub issue labeled `ci-failure` containing the commit SHA, branch, actor, and a direct link to the failed run.

## Security Considerations

- **Secrets Management:** API keys (`GROQ_API_KEY`), the JWT signing secret (`JWT_SECRET`), and the database connection string (`MONGO_URI`) are never committed to the repository. In CI, `JWT_SECRET` uses a non-production placeholder scoped to the test environment. In production, all secrets are stored in Railway's per-service environment variable settings.
- **Dependency Auditing:** The `security` job runs `npm audit --audit-level=high` on every pipeline execution for both the frontend and backend, flagging high-severity CVEs in third-party packages.
- **Hardcoded Secret Scanning:** The `lint` job scans committed files for patterns that resemble hardcoded API keys or credentials, and flags any file larger than 5 MB that may be an accidental binary commit.
- **Authentication:** User sessions are protected with JWT tokens signed with `JWT_SECRET`. Passwords are hashed with `bcryptjs` before being stored in MongoDB; plaintext passwords are never persisted.
- **Rate Limiting:** The backend uses `express-rate-limit` to protect API endpoints from brute-force and abuse.
- **Input Validation:** All user-facing endpoints use `express-validator` to sanitize and validate incoming request data before it reaches business logic.
- **CORS:** The backend enforces CORS policies to restrict which origins can make API requests.
