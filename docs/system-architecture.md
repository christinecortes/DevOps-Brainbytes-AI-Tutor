# BrainBytes CI/CD System Architecture

## Overview

BrainBytes is a multi-container AI tutoring application composed of three services: a Next.js frontend, an Express.js backend API, and a MongoDB database. These services are containerized with Docker and orchestrated locally using Docker Compose. In production, all three services are hosted on Railway.app. Two separate GitHub Actions workflows handle CI and CD: `ci.yml` validates every push and pull request, and `deploy.yml` triggers a fresh Railway build and deploy only after CI passes on `main`.

## Architecture Diagram

![Alt text](../assets/ci-cd-system-architecture-diagram-v2.png)

## Components

### 1. Source Control

- **Repository:** `https://github.com/christinecortes/DevOps-Brainbytes-AI-Tutor`
- **Branch Structure:**
  - `main` — Production-ready code; merging here triggers the `deploy.yml` workflow, which checks out the CI-validated commit and issues a `railway up` build-and-deploy after CI passes (Railway auto-deploy is disabled — the pipeline is the sole deploy trigger)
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
  - `.github/workflows/ci.yml` — Full CI pipeline covering secret scanning, code quality, automated testing, Docker image build and push, container scanning, end-to-end tests, performance tests, unified status gate, and failure notification
  - `.github/workflows/deploy.yml` — CD workflow triggered by `workflow_run` when `ci.yml` completes successfully on `main`; checks out the CI-validated commit, issues `railway up` for both services, opens a GitHub issue if the deploy itself fails, and sends an email if the deploy succeeds
- **Pipeline Stages (ci.yml):**
  1. **Changes Detection** — Path filtering identifies which service(s) changed so unaffected jobs are skipped
  2. **Secret Scan** — Gitleaks scans the full git history for leaked credentials on every run, unconditionally
  3. **Lint** — ESLint and Prettier checks across Node.js 18, 20, and 22; hard failures block all downstream jobs
  4. **Security Audit** — `npm audit` dependency vulnerability scan for both services
  5. **Unit & Integration Tests** — Jest test suites for frontend and backend (backend spins up a real `mongo:7` service container)
  6. **Docker Build, Push & Scan** — Builds Docker images, pushes them to GitHub Container Registry (GHCR) with commit-SHA tags, then scans each image with Trivy for CRITICAL/HIGH CVEs
  7. **E2E Tests** — Playwright browser automation tests against the actual GHCR Docker images pulled and run on the CI runner
  8. **Performance Tests** — Autocannon HTTP load test against the Dockerized backend
  9. **CI Complete** — Unified gate job that aggregates all required job results; used as the branch protection status check
  10. **Notify** — Opens a GitHub issue automatically if the pipeline fails on `main`
- **Deploy Stage (deploy.yml):**
  - Triggers via `workflow_run` after `ci.yml` completes with `conclusion == 'success'` on `main`
  - Checks out the exact commit that passed CI (`workflow_run.head_sha`), then runs `railway up --service frontend --ci` and `railway up --service backend --ci` via the Railway CLI, each triggering a fresh Railway build from that commit's source
  - Can also be triggered manually via `workflow_dispatch` for emergency redeployments
  - Opens a GitHub issue labeled `deploy-failure` if the Railway deploy step fails
  - Sends a Gmail SMTP email notification if the deploy succeeds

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
3. `secret-scan` runs unconditionally using Gitleaks against the full git history. `lint` and `security` run in parallel across a Node.js version matrix (18, 20, 22). Lint failures are hard errors that block all downstream jobs.
4. If lint passes, `test-frontend` and `test-backend` run in parallel for their respective changed services. The backend test job spins up a `mongo:7` service container so integration tests hit a real database. `JWT_SECRET` is injected from the `CI_JWT_SECRET` GitHub repository secret.
5. Once tests pass, the `build` job builds Docker images for changed services, pushes them to GitHub Container Registry (GHCR) with commit-SHA tags for immutable traceability, then scans each pushed image with Trivy for CRITICAL and HIGH severity CVEs.
6. After a successful build, `e2e` tests pull the GHCR images pushed in step 5 and run them as Docker containers on the CI runner using host networking, then execute Playwright tests against them in a headless Chromium browser.
7. The `ci-complete` job collects the exit status of all required jobs. Any failure or cancellation causes `ci-complete` to fail, which blocks PR merges via the branch protection rule.
8. When CI completes successfully on `main`, the separate `deploy.yml` workflow fires automatically via the `workflow_run` trigger, checks out the CI-validated commit, and runs `railway up` for both services, each triggering a fresh Railway build from that source. Railway auto-deploy is disabled — `deploy.yml` is the sole deployment trigger.
9. If any job fails on `main`, the `notify` job creates a GitHub issue labeled `ci-failure` containing the commit SHA, branch, actor, and a direct link to the failed run. If the Railway deploy in `deploy.yml` fails, a separate `deploy-failure` issue is created; if it succeeds, `notify-success` sends an email instead.

## Security Considerations

- **Secrets Management:** API keys (`GROQ_API_KEY`), the JWT signing secret (`JWT_SECRET`), and the database connection string (`MONGO_URI`) are never committed to the repository. In CI, `JWT_SECRET` is injected from the `CI_JWT_SECRET` GitHub repository secret. In production, all secrets are stored in Railway's per-service environment variable settings. Railway deploy credentials (`RAILWAY_TOKEN`, `RAILWAY_PROJECT_ID`) are stored as GitHub repository secrets and used only by `deploy.yml`.
- **Dependency Auditing:** The `security` job runs `npm audit --audit-level=critical` for the frontend and `--audit-level=high` for the backend on every pipeline execution, flagging high/critical CVEs in third-party packages.
- **Secret Scanning:** The `secret-scan` job runs Gitleaks (`gitleaks/gitleaks-action@v2`) against the full git history on every push and pull request, detecting leaked credentials across all commits regardless of path filtering. Large files (over 5 MB) are flagged as warnings by the `lint` job.
- **Container Image Scanning:** The `build` job runs Trivy (`aquasecurity/trivy-action`) against every Docker image pushed to GHCR, scanning for CRITICAL and HIGH severity CVEs in both OS packages and application dependencies. Scan results are uploaded as artifacts.
- **Authentication:** User sessions are protected with JWT tokens signed with `JWT_SECRET`. Passwords are hashed with `bcryptjs` before being stored in MongoDB; plaintext passwords are never persisted.
- **Rate Limiting:** The backend uses `express-rate-limit` to protect API endpoints from brute-force and abuse.
- **Input Validation:** All user-facing endpoints use `express-validator` to sanitize and validate incoming request data before it reaches business logic.
- **CORS:** The backend enforces CORS policies to restrict which origins can make API requests.
