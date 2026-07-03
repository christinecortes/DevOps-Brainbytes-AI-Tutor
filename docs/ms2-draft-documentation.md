# BrainBytes — DevOps Milestone 2 Draft Documentation

## Table of Contents

- [Introduction](#introduction)
  - [Project Overview](#project-overview)
  - [Milestone 2 Objectives](#milestone-2-objectives)
  - [Team Responsibilities and Task Breakdown](#team-responsibilities-and-task-breakdown)
- [CI/CD Implementation](#cicd-implementation)
  - [Pipeline Architecture](#pipeline-architecture)
  - [GitHub Actions Workflow Files](#github-actions-workflow-files)
  - [Integration with Containerized Application](#integration-with-containerized-application)
  - [Testing Strategy in the Pipeline](#testing-strategy-in-the-pipeline)
- [Cloud Deployment](#cloud-deployment)
  - [Cloud Platform Architecture](#cloud-platform-architecture)
  - [Resource Configuration](#resource-configuration)
  - [Networking and Security Setup](#networking-and-security-setup)
  - [Deployment Process Flow](#deployment-process-flow)
- [Integration Points](#integration-points)
  - [How GitHub Actions Connects to the Cloud Platform](#how-github-actions-connects-to-the-cloud-platform)
  - [Environment Variable Management](#environment-variable-management)
  - [Secrets Handling](#secrets-handling)
  - [Artifact Management](#artifact-management)
- [Testing and Validation](#testing-and-validation)
  - [Pipeline Testing Procedures](#pipeline-testing-procedures)
  - [Deployment Validation](#deployment-validation)
  - [Rollback Procedures](#rollback-procedures)
  - [Monitoring and Observability](#monitoring-and-observability)
- [Operational Guide](#operational-guide)
  - [Troubleshooting Procedures](#troubleshooting-procedures)
  - [Maintenance Tasks](#maintenance-tasks)
  - [Security Management](#security-management)

---

## Introduction

BrainBytes is an AI-powered tutoring web application built as a multi-container system. Students interact with an intelligent chat interface that classifies questions by subject (Math, Science, History, General), detects question type (Definition, Explanation, Example), analyzes sentiment, and generates tutoring responses through the Groq API (with a built-in fallback knowledge base when the external API is unavailable).

### Project Overview

The application is composed of three services:

![Alt text](../assets/brainbytes-architecture-diagram-v2.png)

| Service | Technology | Role |
|---|---|---|
| Frontend | Next.js 12, React 17 | User interface – landing, login, register, chat, profile, dashboard pages |
| Backend | Node.js, Express.js | REST API – authentication, chat, user management, dashboard statistics |
| Database | MongoDB 7 | Persistent storage for users, sessions, messages, and dashboard data |

An external integration with the Groq API provides the large-language-model inference that powers tutoring responses. Locally, the three services run as Docker containers orchestrated by `docker-compose.yml`. In production, each service is deployed as a separate Railway service connected through Railway's internal networking.

### Milestone 2 Objectives

- **Build a full CI pipeline** – implement a GitHub Actions workflow that scans for secrets, lints, audits, tests, builds, and validates the application on every push and pull request.
- **Automate testing at multiple levels** – integrate unit, integration, end-to-end, and performance tests into the pipeline with coverage reporting and artifact retention.
- **Push immutable Docker artifacts** – push validated images to GitHub Container Registry (GHCR) with commit-SHA tags so the exact image tested in CI is traceable and deployable.
- **Deploy to a cloud platform** – configure Railway to host the frontend, backend, and MongoDB as separate services; the pipeline actively triggers deployment on every successful merge to main.
- **Manage environment configuration** – separate development, test, and production configuration through `.env` files locally and Railway environment variables in production. All CI secrets are stored as GitHub repository secrets.
- **Enforce branch protection** – configure GitHub branch protection rules on both `main` and `development` requiring a pull request and a passing CI Complete check before any merge, ensuring only CI-validated code reaches production.
- **Infrastructure as Code** – declare Railway service configuration in `railway.json` files committed to the repository so the production environment can be reproduced without manual dashboard interaction.

### Team Responsibilities and Task Breakdown

| Team Member | Role | Primary Tasks | MMDC Email |
|---|---|---|---|
| Eldan Eunice Sinsuan | Team Lead, Documentation | Milestone planning and coordination; writing and maintaining the DevOps documentation; branch protection configuration; code review sign-off before merges | lr.eesinsuan@mmdc.mcl.edu.ph |
| Christine Joy Cortes | DevOps Engineer, Documentation | Designing and implementing the GitHub Actions CI/CD pipeline; Railway service setup and deploy configuration | lr.cjcortes@mmdc.mcl.edu.ph |
| Sarah Nicole Hular | Full Stack Developer, Documentation | Implementing and maintaining frontend (Next.js) and backend (Express.js) application code; writing and maintaining Dockerfiles; configuring docker-compose.yml for local development; writing and maintaining the DevOps documentation | lr.snhular@mmdc.mcl.edu.ph |
| Mara Cervantes | QA Tester, Documentation | QA testing; run all tests; reviewing coverage reports; validating deployment correctness after each Railway deploy; writing and maintaining the DevOps documentation | lr.mjrcervantes@mmdc.mcl.edu.ph |
| Michelle Joi Quesada | QA Tester, Documentation | QA testing; run all tests; reviewing coverage reports; validating deployment correctness after each Railway deploy; writing and maintaining the DevOps documentation | lr.mjquesada@mmdc.mcl.edu.ph |

---

## CI/CD Implementation

![Alt text](../assets/ci-cd-system-architecture-diagram-v2.png)

### Pipeline Architecture

The CI pipeline is defined in `.github/workflows/ci.yml` and consists of 11 jobs. Jobs are connected by `needs` dependencies and conditional `if` expressions so that only the jobs relevant to a given change actually run. Deployment is handled by a separate workflow, `.github/workflows/deploy.yml`, which fires once `ci.yml` completes successfully on `main`.

**Path-based filtering**

The `changes` job uses `dorny/paths-filter@v3` to detect which directories were modified (`frontend/`, `backend/`, `e2e/`). Downstream jobs receive those boolean outputs and skip themselves when their directory is not touched. A manual `workflow_dispatch` trigger bypasses filtering and runs the full pipeline.

**Trigger conditions**

| Event | Branches |
|---|---|
| push | main, development |
| pull_request (target) | main, development |
| workflow_dispatch | Any |

**Repository-level permissions granted to the workflow token**

| Permission | Level | Purpose |
|---|---|---|
| contents | read | Checkout code |
| issues | write | Open GitHub issues on pipeline failure |
| pull-requests | read | Read PR context for notifications |
| packages | write | Push Docker images to GitHub Container Registry |

### GitHub Actions Workflow Files

The repository contains two workflow files.

`.github/workflows/ci.yml` (BrainBytes CI) defines eleven jobs:

| Job Name | Trigger Condition | Node Matrix | Purpose |
|---|---|---|---|
| changes | always | — | Detect changed paths |
| secret-scan | always | — | Gitleaks full-history secret scan |
| lint | frontend or backend changed | 18.x, 20.x, 22.x | ESLint + Prettier (hard failure) |
| security | frontend or backend changed | 18.x, 20.x, 22.x | npm audit at high severity |
| test-frontend | frontend changed + lint succeeded | 18.x, 20.x, 22.x | Jest + RTL unit tests |
| test-backend | backend changed + lint succeeded | 18.x, 20.x, 22.x | Jest unit + integration tests |
| build | any changed + all prior jobs passed/skipped + secret-scan succeeded | — | Docker build → GHCR push → Trivy scan |
| e2e | any changed + build passed | 20.x (fixed) | Playwright against Dockerized stack |
| performance | backend changed + build passed | 20.x (fixed) | Autocannon against Dockerized backend |
| notify | any job failed | — | Open GitHub issue on main failure |
| ci-complete | always | — | Branch protection gate |

All jobs run on `ubuntu-latest` runners. Node module caches are keyed on `runner.os` + `node-version` + `hash(package.json)` to maximize cache reuse across matrix versions.

`.github/workflows/deploy.yml` (Deploy to Railway) defines two jobs and runs independently of `ci.yml`, triggered via `workflow_run` once CI completes successfully on `main` (or manually via `workflow_dispatch`). Its `deploy` job checks out the exact commit that passed CI and runs `railway up --service frontend --ci` and `railway up --service backend --ci` from the repository root, triggering a fresh Railway build and deploy for both services; its `notify-failure` job opens a GitHub issue if that deploy fails. The `deploy` job runs under the `brainbytes / production` GitHub Environment, so each run's status is also visible in the repo's Environments tab.

### Integration with Containerized Application

The pipeline interacts with Docker at two points:

**Docker image build, push, and scan (`build` job)**

The build job uses `docker/setup-buildx-action@v3` and `docker/build-push-action@v5` to build the frontend and backend images from their respective Dockerfiles. After a successful build, each image is pushed to GitHub Container Registry (GHCR) with two tags:

- `ghcr.io/<owner>/brainbytes-frontend:<commit-sha>` — immutable, uniquely identifies the exact commit
- `ghcr.io/<owner>/brainbytes-frontend:latest` — mutable, always points to the most recent successful build

GitHub Actions cache (`type=gha, mode=max`) accelerates layer reuse across pipeline runs.

After each push, `aquasecurity/trivy-action` scans the image for CRITICAL and HIGH severity CVEs in both OS packages and application dependencies. Scan results are uploaded as a `trivy-scan-results` artifact. The scan uses `exit-code: 0` so findings are reported without blocking the pipeline, ensuring developers always see the report.

The job also validates the `docker-compose.yml` configuration by running:

```bash
docker compose -f docker-compose.yml config --quiet
```

**E2E and performance tests (Dockerized stack)**

The `e2e` and `performance` jobs pull the images pushed to GHCR in the `build` job and run them using `docker run --network host` on the Linux runner. Host networking allows all containers — MongoDB, backend, and frontend — to communicate through `localhost`, which matches the `NEXT_PUBLIC_API_URL=http://localhost:3001` build argument baked into the frontend image at CI build time.

The pull logic falls back to `:latest` when a service's SHA-tagged image was not produced in the current run (because that service's files did not change):

```bash
if docker pull "${IMG}:${SHA}" 2>/dev/null; then
  TAG="${SHA}"
else
  docker pull "${IMG}:latest"
  TAG="latest"
fi
```

This replaces the previous approach of starting bare `npm start` processes on the runner, closing the gap between the test environment and the actual container image that runs in production.

### Testing Strategy in the Pipeline

The pipeline implements four distinct testing layers:

**Secret scanning (`secret-scan` job)**

- Runs `gitleaks/gitleaks-action@v2` against the full git history (`fetch-depth: 0`) on every push and pull request, regardless of path filters
- If a credential is found, the job fails and the build job is blocked from running

**Static analysis (`lint` job)**

- ESLint runs against both `frontend/` and `backend/` source code
- Prettier `format:check` enforces consistent formatting
- Both lint and format steps fail the job directly — the `|| echo "::warning::"` fallback has been removed so style violations are hard errors that block all downstream jobs, not visible-but-skipped warnings
- Files larger than 5 MB are still flagged with `::warning::` annotations (non-blocking, as size alone is not always a problem)

**Dependency security audit (`security` job)**

- Runs `npm audit --audit-level=high` against both frontend and backend `node_modules`
- Runs across the full Node.js matrix (18.x, 20.x, 22.x) with `fail-fast: false` so all versions report independently
- Vulnerabilities below `high` severity are not flagged

**Unit and integration tests (`test-frontend`, `test-backend` jobs)**

- Both jobs require `needs.lint.result == 'success'` (not `!= 'failure'`), so a lint job that was skipped due to missing path changes does not silently unblock tests
- **Frontend:** Jest 30 + React Testing Library runs `npm run test:coverage` against component, hook, and utility tests; environment is `jsdom`
- **Backend:** Jest 30 runs `npm run test:coverage` covering unit tests (mocked dependencies) and integration tests (real MongoDB); a `mongo:7` service container is started with health checks before tests begin; `NODE_ENV=test` and `JWT_SECRET` are injected from the `CI_JWT_SECRET` GitHub repository secret
- Both jobs upload coverage reports as artifacts with 7-day retention, one artifact per Node version

**End-to-end tests (`e2e` job) and performance tests (`performance` job)**

- Playwright drives a headless Chromium browser against the Dockerized stack (frontend on port 3000, backend on port 3001, MongoDB via host networking)
- Tests run with a single worker (`workers: 1` in `playwright.config.js`) because they share authenticated session state
- Screenshots, videos, and traces are captured on failure and retry
- HTML and JSON reports are uploaded as artifacts with 14-day retention
- The performance job uses `npx autocannon@latest` with 10 connections over 10 seconds against the Dockerized backend root route, recording requests/sec and average latency to the Step Summary and saving results as an artifact

**Pipeline gate (`ci-complete` job)**

- Runs after all upstream jobs with `if: always()` — executes even when other jobs were skipped
- Checks each upstream job's result (including `secret-scan`); exits with a non-zero code if any returned `failure` or `cancelled`
- Passes if all jobs passed or were skipped
- Serves as the sole required status check in branch protection for both `main` and `development`

---

## Cloud Deployment

BrainBytes is deployed on Railway, a platform-as-a-service that builds and runs containerized applications directly from a GitHub repository. Railway manages the hosting infrastructure, TLS termination, public DNS, and container orchestration automatically.

### Cloud Platform Architecture

![Alt text](../assets/test-scenario-3.2-evidence.png)

The production deployment consists of three separate Railway services:

| Railway Service | Source | Public URL |
|---|---|---|
| Frontend | `frontend/` directory | https://brainbytes-ai-tutor.up.railway.app |
| Backend API | `backend/` directory | https://brainbytes-ai.up.railway.app |
| MongoDB | Railway-managed MongoDB plugin | Internal Railway network only |

Each Railway service is independent. The backend connects to MongoDB over Railway's internal private network using the connection string Railway injects as an environment variable. The frontend connects to the backend using the public backend URL, set via the `NEXT_PUBLIC_API_URL` environment variable configured in the Railway frontend service.


### Resource Configuration

Both service directories contain a `railway.json` file that declares the build configuration and deployment policy in code, making the Railway setup reproducible without manual dashboard interaction:

**`frontend/railway.json`**
```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "DOCKERFILE",
    "dockerfilePath": "Dockerfile"
  },
  "deploy": {
    "startCommand": "npm start",
    "healthcheckPath": "/",
    "healthcheckTimeout": 120,
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 3
  }
}
```

**`backend/railway.json`**
```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "DOCKERFILE",
    "dockerfilePath": "Dockerfile"
  },
  "deploy": {
    "startCommand": "npm start",
    "healthcheckPath": "/api/health",
    "healthcheckTimeout": 120,
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 3
  }
}
```

Railway handles CPU and memory allocation automatically based on observed usage. No explicit resource limits are declared. Declaring explicit limits (e.g., `memoryLimit`, `cpuLimit`) is a future improvement once usage baselines are established from Railway's built-in metrics dashboard.

The only resource that requires persistent storage is MongoDB. Railway provides a managed MongoDB plugin that handles storage persistence automatically — no volume configuration is required in production, unlike the `mongo-data` named volume used in `docker-compose.yml` for local development.

The frontend Dockerfile accepts a build argument:

```dockerfile
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
```

Railway injects the production backend URL at image build time via this build argument. The CI build injects `http://localhost:3001` for E2E testing purposes; the Railway build injects `https://brainbytes-ai.up.railway.app`. These are intentionally separate builds targeting different environments. The backend Dockerfile exposes port `3001`; the frontend exposes port `3000`. Railway automatically detects and routes traffic to these ports.

### Networking and Security Setup

**Networking (Railway-managed)**

Railway automatically provisions a private internal network between services within the same Railway project. The backend connects to the Railway MongoDB plugin over this private network. External traffic to both the frontend and backend is routed through Railway's public edge layer. Railway manages all load balancing and internal routing automatically.

**TLS/HTTPS**

Railway automatically provisions and renews TLS certificates for all public service URLs. No certificate management is required in the repository.

**Branch protection (configured in GitHub repository settings)**

| Branch | Rules |
|---|---|
| main (production) | Require PR before merging; require CI Complete to pass; no bypass allowed (including admins) |
| development (integration) | Require PR before merging; require CI Complete to pass; bypass allowed for admins |

Direct pushes to `main` are fully blocked. All code reaches `main` only through a pull request from `development` where CI Complete has passed, meaning only CI-validated code is ever deployed to Railway.

**Application-level security (configured in the repository)**

| Mechanism | Location | Purpose |
|---|---|---|
| JWT authentication | backend/middleware/ | Stateless bearer-token auth on protected routes |
| Password hashing | bcryptjs, 10 salt rounds | Passwords never stored in plaintext |
| CORS | backend/server.js | Restricts cross-origin API access |
| Rate limiting | express-rate-limit middleware | Prevents request flooding on API endpoints |
| Input validation | express-validator in backend/validators/ | Sanitizes and validates all incoming request bodies |

### Deployment Process Flow

Railway integrates directly with GitHub. The deployment flow from a code change to a running update is:

1. A developer opens a pull request from `development` into `main`. Direct pushes to `main` are blocked by branch protection.
2. GitHub Actions runs the CI pipeline on the PR, including secret scanning, lint, dependency audit, unit/integration tests, Docker image build and push to GHCR, Trivy container scan, E2E tests, and performance tests.
3. Once CI Complete passes, the PR can be merged. If it fails, the merge button remains locked.
4. The developer merges the PR into `main`.
5. GitHub Actions runs `deploy.yml`, which checks out the exact commit that passed CI and, authenticated with a `RAILWAY_TOKEN` GitHub secret, runs the Railway CLI (`railway up --service <name> --ci`) for each service from the repository root. This uploads a fresh snapshot of the checked-out source; the upload runs from the repo root rather than each service's subfolder because each Railway service has its own configured Root Directory (`frontend`/`backend`) and expects to find that folder inside the snapshot. Each service also has its Watch Paths setting cleared so a build is never silently skipped.
6. Railway receives the snapshot, builds a Docker image from the service's Dockerfile, and performs a zero-downtime swap — keeping the previous container alive until the new one passes its health check.

The key improvement over the previous architecture is that the pipeline now actively triggers deployment rather than relying on Railway to poll for changes passively. The CI-validated GHCR image (tagged with the commit SHA) serves as the immutable artifact record for every build, even though Railway currently builds its own image from source using its own Dockerfile execution. Configuring Railway to pull the exact GHCR image (rather than rebuilding) is documented as a future improvement.

**Staging environment**

There is currently no dedicated staging or preview environment. Pull request code is tested inside the CI pipeline and then goes directly to production upon merge. Adding a Railway staging environment that mirrors production and is automatically deployed on pull requests to `development` is a planned improvement.

---

## Integration Points

### How GitHub Actions Connects to the Cloud Platform

GitHub Actions and Railway are connected in two ways:

1. **Image registry (GHCR):** Every successful build job pushes Docker images to `ghcr.io/<owner>/brainbytes-{frontend,backend}:<sha>`. These images serve as the immutable build artifacts produced by CI.

2. **Railway CLI deploy:** The `deploy` job uses the Railway CLI (`railway up --service <name> --ci`) with a `RAILWAY_TOKEN` GitHub secret after a successful build on the `main` branch. It checks out the CI-validated commit and uploads that source as a fresh snapshot, triggering a new build rather than restarting a previous one. This makes the pipeline the active controller of when production is updated.

The current architecture gives the pipeline explicit control: Railway only receives a deployment signal after every CI gate has passed.

The only explicit GitHub API call in the pipeline is in the `notify` job, which uses `actions/github-script@v7` with the built-in `GITHUB_TOKEN` to open a GitHub issue when CI fails on `main`.

### Environment Variable Management

Environment variables are managed differently across environments:

| Variable | Local (docker-compose) | CI (GitHub Actions) | Production (Railway) |
|---|---|---|---|
| MONGO_URI | `mongodb://mongo:27017/brainbytes` (Docker service name) | `mongodb://localhost:27017/brainbytes_test` or `_e2e` or `_perf` (job env) | Railway internal MongoDB connection string (set in Railway dashboard) |
| JWT_SECRET | `brainbytes_secret_key` (from `backend/.env`) | Injected from `CI_JWT_SECRET` GitHub repository secret | Configured in Railway dashboard |
| GROQ_API_KEY | `gsk_...` (from `backend/.env`) | `${{ secrets.GROQ_API_KEY }}` (E2E job only) | Configured in Railway dashboard |
| PORT | 3001 (backend), 3000 (frontend) | 3001 (backend job env) | Railway injects PORT automatically |
| NEXT_PUBLIC_API_URL | `http://localhost:3001` | `http://localhost:3001` (build arg baked into CI image) | `https://brainbytes-ai.up.railway.app` (Railway build arg) |
| NODE_ENV | Not explicitly set in compose | `test` (backend/e2e/performance job env) | `production` (set in Railway dashboard) |

Template files for local setup are provided at `backend/.env.example` and `frontend/.env.example`.

### Secrets Handling

**CI pipeline**

All secrets used in the CI pipeline are stored as GitHub repository secrets and referenced via `${{ secrets.<NAME> }}`:

| Secret Name | Used By | Purpose |
|---|---|---|
| `CI_JWT_SECRET` | test-backend, e2e, performance | Signs JWT tokens for backend tests — never hardcoded in YAML |
| `GROQ_API_KEY` | e2e | Real Groq key for E2E AI response testing |
| `GITHUB_TOKEN` | build, e2e, performance, secret-scan, notify | Auto-provided by GitHub Actions; used for GHCR login and issue creation |
| `RAILWAY_TOKEN` | deploy | Railway account API token; authenticates the Railway CLI to build and deploy each service |
| `RAILWAY_PROJECT_ID` | deploy | Railway project UUID; scopes the CLI command to the correct project |

**Production**

Sensitive values (`GROQ_API_KEY`, `JWT_SECRET`, `MONGO_URI`) are stored as environment variables in the Railway service configuration dashboard. Railway encrypts these at rest and injects them into the container at runtime. They are never stored in the repository.

**State of `.env` files**

The repository contains committed `.env.example` files with placeholder credentials for easy onboarding. The real `.env` files are listed in `.gitignore`. The `secret-scan` job (Gitleaks) scans the full git history for credentials that match known secret patterns, providing stronger protection.

### Artifact Management

The pipeline produces the following artifacts, stored in GitHub Actions:

| Artifact Name | Produced By | Contents | Retention |
|---|---|---|---|
| frontend-coverage-node-{version} | test-frontend | Jest coverage HTML/JSON report for each Node version | 7 days |
| backend-coverage-node-{version} | test-backend | Jest coverage HTML/JSON report for each Node version | 7 days |
| trivy-scan-results | build | Trivy CVE scan output for frontend and backend images | 7 days |
| build-metadata | build | `build-meta.txt` with commit SHA, branch ref, UTC build timestamp, and GHCR image references | 7 days |
| playwright-report | e2e | Playwright HTML report (screenshots, traces, video on failure) | 14 days |
| playwright-results | e2e | `playwright-results.json` (machine-readable pass/fail counts) | 14 days |
| performance-results | performance | `perf-results.json` from autocannon load test | 7 days |

Docker images are pushed to GHCR with commit-SHA tags and retained according to GHCR's package retention policy. Images are no longer discarded after the build job ends.

---

## Testing and Validation

### Pipeline Testing Procedures

**Frontend unit tests** run with Jest 30 in a `jsdom` environment using Babel transpilation. The test suite covers:

- React components: Navbar, login page, register page, profile page
- Custom hooks: `useRequireAuth` (authentication guard)
- API utilities: the axios-based API client library
- Page rendering: the landing page (index)

Tests are run with `npm run test:coverage` from `frontend/`. Coverage reports are uploaded as artifacts.

**Backend unit tests** isolate individual modules by mocking their dependencies (Mongoose models, jsonwebtoken, axios). The suite covers:

- Controllers: auth, chat, dashboard, user profile
- Services: AI service, Groq API service, fallback knowledge base, sentiment analysis
- Middleware: error handling
- Utilities: session ID generation, pagination, question type detection
- Validators: auth, chat, and user input validation

**Backend integration tests** use a real `mongo:7` service container (health-checked before tests start) against the `brainbytes_test` database. They test the full `request → controller → database → response` cycle for auth, chat, dashboard, and user profile routes using supertest.

**E2E tests (Playwright)** exercise complete user-facing flows in a headless Chromium browser against the actual Docker images pushed to GHCR in the build job:

| Spec File | What It Tests |
|---|---|
| landing.spec.js | Landing page renders correctly |
| login.spec.js | Login flow and error handling |
| chat.spec.js | Sending a message and receiving an AI response |
| history.spec.js | Navigating chat session history |

Tests run sequentially (1 worker) because they rely on shared authenticated session state. Playwright captures screenshots and videos on failure, and records traces on retry. The 60-second per-test timeout accommodates the AI response latency in the E2E environment.

**Performance test** uses `npx autocannon@latest` with 10 concurrent connections over 10 seconds against the Dockerized backend. Results (requests/sec average, latency average, error count) are written to the Step Summary and saved as an artifact. This is a basic throughput baseline, not a pass/fail gate.

### Deployment Validation

After the `deploy` job runs `railway up` for each service, deployment health can be verified using the backend health endpoint:

```
GET https://brainbytes-ai.up.railway.app/api/health
```

Railway performs its own health check after each deployment using the `healthcheckPath` declared in `backend/railway.json` (`/api/health`). Railway keeps the previous container alive until the new one passes its health check. If the container fails to start, Railway retains the previous deployment automatically.

The frontend health check is configured to `/` in `frontend/railway.json`. Railway uses the same zero-downtime swap for the frontend.

### Rollback Procedures

There are two rollback paths. Both should be followed by a post-incident verification using the health endpoint.

**Option A — Rollback via Railway dashboard (fastest, no CI run required)**

Use this option when a deployment must be reversed immediately.

1. Open [https://railway.app/dashboard](https://railway.app/dashboard) and select the BrainBytes project.
2. Click on the affected service (Frontend or Backend) in the services list.
3. Click the **Deployments** tab in the left sidebar.
4. Locate the last known-good deployment by timestamp. Each entry shows the commit SHA and deploy time.
5. Click the three-dot menu (⋯) on the right side of that deployment row.
6. Click **Redeploy**.
7. Railway rebuilds and restarts the service from that commit's snapshot. The zero-downtime swap keeps the broken version alive until the previous version's health check passes.
8. Monitor the deployment logs in the **Logs** tab until you see the container marked as healthy.
9. Verify recovery:
   - Backend: `curl https://brainbytes-ai.up.railway.app/api/health`
   - Frontend: open https://brainbytes-ai-tutor.up.railway.app in a browser and confirm the page loads.
10. Open a post-incident GitHub issue documenting what was rolled back, the reason, and next steps.

**Option B — Rollback via git revert (preferred for planned reversals, goes through CI)**

Use this option when a rollback should go through the full pipeline and be recorded in git history.

1. On your local machine, identify the commit SHA that introduced the bug:
   ```bash
   git log --oneline main
   ```
2. Create a revert commit on the `development` branch:
   ```bash
   git checkout development
   git revert <bad-commit-sha>
   git push origin development
   ```
3. Open a pull request from `development` → `main` on GitHub, titled clearly (e.g., "revert: roll back broken AI service change").
4. Wait for the full CI pipeline to pass on the revert commit. If the revert is correct, all tests should pass.
5. Merge the PR. The `deploy` job fires Railway's deploy hook automatically.
6. Monitor Railway deployment logs until the health check passes.
7. Verify recovery using the health endpoint and browser.

**Rollback policy**

- Option A should be used when a production incident is actively impacting users and speed is critical.
- Option B should be used for non-urgent reversals or whenever the change being reverted needs review before re-entering production.
- In both cases, the GHCR image tagged with the commit SHA remains available in the package registry as a permanent audit trail of what was deployed at each point in time.

### Monitoring and Observability

The active monitoring mechanism implemented is the CI failure notification. The `notify` job runs after all other jobs when any of them fails. On the `main` branch specifically, it uses `actions/github-script@v7` to open a GitHub issue labeled `ci-failure` with the commit SHA, branch name, actor, and a direct link to the failing Actions run.

Railway provides built-in service logs, deployment history, and resource usage metrics (CPU, memory, network) through its dashboard. However, no custom metrics, log aggregation, alerting, or observability tooling (such as application performance monitoring or uptime checks) is configured yet.

---

## Operational Guide

### Troubleshooting Procedures

| Symptom | Cause | Resolution |
|---|---|---|
| All jobs skipped | No files changed in `frontend/`, `backend/`, or `e2e/` | Use `workflow_dispatch` from the Actions tab to force a full run |
| `secret-scan` fails | Gitleaks detected a credential pattern in the commit history | Identify the flagged commit with the Gitleaks report; rotate the exposed credential immediately; use `git filter-repo` to purge it from history if needed |
| `lint` fails | ESLint or Prettier violations found | Run `npm run lint --fix` and `npm run format` locally; commit the corrected files |
| `test-backend` MongoDB connection error | Service container not healthy before tests started | Check service container logs; health check retries 5 times at 10-second intervals |
| `build` job fails on Docker image build | Dockerfile syntax error or missing dependency | Reproduce locally with `docker build ./frontend` or `docker build ./backend` |
| E2E "Frontend warmup timeout" | Next.js build failed or took over 60 seconds | Check the container logs: `docker logs frontend` |
| E2E passes locally, fails in CI | Timing or shared session state issue | Download the Playwright HTML artifact for screenshots and traces |
| Trivy scan reports CRITICAL CVEs | Base image or npm dependency has a known vulnerability | Update the base image tag in the Dockerfile or run `npm audit fix` |
| `deploy` job: `Invalid RAILWAY_TOKEN` error | Token was deleted or regenerated without updating the GitHub secret | Delete the old token in Railway → Account Settings → Tokens; create a new one; update `RAILWAY_TOKEN` in GitHub repository Secrets |
| Railway deploy fails after CI passes | Missing environment variable in Railway | Add the variable in the Railway service Variables tab and redeploy |
| `deploy` job build logs show "no changes detected in watch paths, build will skip" and the step never completes | A Watch Paths value is configured on the Railway service, and `--ci` mode can stop responding after a skipped build | Clear the Watch Paths field in the service's Settings → Build tab so every `railway up` performs a full rebuild |
| API returns 401 in production | JWT_SECRET mismatch between token issue and verification | Update `JWT_SECRET` in Railway Variables; all existing sessions are invalidated and users must log in again |
| CORS errors in browser | `NEXT_PUBLIC_API_URL` points to the wrong backend URL | Verify the variable in Railway frontend Variables matches the backend Railway URL |

### Maintenance Tasks

| Task | When | Action |
|---|---|---|
| Rotate `GROQ_API_KEY` | When compromised | Generate new key at Groq console; update Railway backend Variables |
| Rotate `JWT_SECRET` | When compromised | Update in Railway Variables; all users must log in again |
| Rotate `CI_JWT_SECRET` | When compromised | Update in GitHub repository Secrets; no user impact |
| Rotate `RAILWAY_TOKEN` | When compromised or stale | Delete old token in Railway Account → Tokens; create a new one and update `RAILWAY_TOKEN` in GitHub Secrets |
| Update Node.js matrix | When an LTS version is dropped or added | Edit `matrix.node-version` in the `lint`, `security`, `test-frontend`, and `test-backend` jobs in `ci.yml` |
| Fix npm audit warnings | After a high/critical advisory appears in CI | Run `npm audit fix` in `frontend/` or `backend/`; commit the updated `package-lock.json` |
| Update base Docker images | When Trivy reports CRITICAL CVEs in the OS layer | Update the `FROM node:20-alpine` line in both Dockerfiles to a patched image tag |
| Monitor Railway usage | Monthly | Check Railway dashboard for CPU/memory trends; Railway scales automatically but usage affects billing |

CI artifacts expire automatically — 7 days for coverage, Trivy results, build metadata, and performance results; 14 days for Playwright reports. No manual cleanup is needed.

### Security Management

| Control | Implementation |
|---|---|
| Branch protection | `main` requires PR + CI Complete; no bypass. `development` requires PR + CI Complete; admin bypass allowed |
| Secret scanning | Gitleaks scans the full git history on every push and PR via `secret-scan` job |
| Container image scanning | Trivy scans every pushed Docker image for CRITICAL and HIGH CVEs in the `build` job |
| Authentication | JWT bearer tokens signed with `JWT_SECRET`; enforced by middleware in `backend/middleware/` |
| Password storage | bcryptjs with 10 salt rounds; plaintext never stored |
| Rate limiting | express-rate-limit applied per client IP on all API routes |
| Input validation | express-validator sanitizes all request bodies before reaching controller logic |
| CORS | Configured in `backend/server.js` to restrict allowed origins |
| Dependency auditing | `npm audit --audit-level=high` runs on every push via the `security` CI job |
| CI secrets | All CI secrets (`CI_JWT_SECRET`, `GROQ_API_KEY`, deploy hooks) are stored as GitHub repository secrets; no secret values appear in YAML files |
| Infrastructure as Code | `railway.json` files in `frontend/` and `backend/` declare service configuration in the repository, reducing reliance on undocumented manual dashboard settings |
