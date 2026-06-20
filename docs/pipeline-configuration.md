# CI/CD Pipeline Configuration

## Workflow Files

### 1. ci.yml

- **Purpose:** Full CI/CD pipeline covering code quality, automated testing, Docker image validation, end-to-end tests, performance tests, a unified status gate, and failure notification.
- **Triggers:**
  - Push to `main` or `development` branches
  - Pull requests targeting `main` or `development`
  - Manual execution via `workflow_dispatch` (forces all jobs to run regardless of changed paths)
- **Permissions:**
  - `contents: read` — Read repository source code
  - `issues: write` — Create GitHub issues when the pipeline fails on `main`
  - `pull-requests: read` — Read pull request metadata for path-filtering context

---

**Jobs:**

#### changes

- **Description:** Detects which services were modified using `dorny/paths-filter@v3` and outputs boolean flags to skip jobs for unchanged services, reducing runner usage.
- **Steps:** Checks out the repository, runs path filtering against `frontend/**`, `backend/**`, and `e2e/**` globs.
- **Dependencies:** None — always runs first.
- **Note:** When triggered by `workflow_dispatch`, all flags are forced to `true` so every downstream job runs.

#### lint

- **Description:** Enforces code style and scans for common mistakes across Node.js 18, 20, and 22 in a matrix strategy.
- **Steps:**
  1. Check out code and set up Node.js with npm caching keyed to the OS and Node version
  2. Run `npm run lint` (ESLint) in both `./frontend` and `./backend`
  3. Run `npm run format:check` (Prettier) in both services
  4. Scan committed files for patterns resembling hardcoded secrets
  5. Scan for files larger than 5 MB that may be accidental binary commits
- **Dependencies:** None
- **Behavior:** Non-blocking — emits warnings rather than failing the job so the pipeline surface area remains informative without halting on minor style violations.

#### security

- **Description:** Audits npm dependency trees for known CVEs across the same Node.js version matrix as `lint`.
- **Steps:**
  1. Set up Node.js and install dependencies for both `./frontend` and `./backend`
  2. Run `npm audit --audit-level=high` in each service directory
  3. Write a consolidated security summary to the GitHub step summary view
- **Dependencies:** None
- **Behavior:** Non-blocking — logs vulnerabilities as warnings without blocking the pipeline.

#### test-frontend

- **Description:** Runs the Jest unit test suite for the Next.js frontend with code coverage.
- **Steps:**
  1. Check out code, set up Node.js, install `./frontend` dependencies
  2. Run `npm run test:coverage`
  3. Upload coverage artifacts (`frontend-coverage-node-<version>`, retained 7 days) — includes text, lcov, and json-summary formats
- **Dependencies:** `changes`, `lint`
- **Condition:** Only runs if the `frontend` path flag is `true` and `lint` succeeded.

#### test-backend

- **Description:** Runs the Jest unit and integration test suite for the Express.js backend against a real MongoDB instance.
- **Steps:**
  1. Spin up a `mongo:7` service container on `localhost:27017` with a health check
  2. Check out code, set up Node.js, install `./backend` dependencies
  3. Run `npm run test:coverage`
  4. Upload coverage artifacts (`backend-coverage-node-<version>`, retained 7 days)
- **Dependencies:** `changes`, `lint`
- **Condition:** Only runs if the `backend` path flag is `true` and `lint` succeeded.

#### build

- **Description:** Validates that Docker images for changed services compile without errors. No image is pushed to any registry.
- **Steps:**
  1. Set up Docker Buildx
  2. If `frontend` changed: run `docker/build-push-action@v5` against `./frontend` with `push: false`
  3. If `backend` changed: run the same action against `./backend` with `push: false`
  4. Validate `docker-compose.yml` configuration with `docker compose config`
  5. Save build metadata (commit SHA, Git ref, timestamp) as a `build-metadata` artifact (retained 7 days)
- **Dependencies:** `changes`, `test-frontend`, `test-backend`, `security`

#### e2e

- **Description:** Runs Playwright end-to-end browser tests against a locally running full-stack application inside the CI runner.
- **Steps:**
  1. Spin up a `mongo:7` service container
  2. Install backend dependencies and start the backend on port 3001
  3. Install frontend dependencies, build the Next.js app, and start it on port 3000
  4. Poll both services with curl health checks until they respond
  5. Install Playwright's Chromium browser
  6. Run `npx playwright test`
  7. Upload `playwright-report` HTML artifact (retained 14 days) and `playwright-results` JSON artifact (retained 14 days)
- **Dependencies:** `changes`, `build`
- **Condition:** Runs if `frontend`, `backend`, or `e2e` path flags are `true`.

#### performance

- **Description:** Runs an autocannon HTTP load test against the backend API to capture baseline throughput metrics.
- **Steps:**
  1. Start the backend locally
  2. Run `npx autocannon --connections 10 --duration 10 --json http://localhost:3001`
  3. Upload results as a `performance-results` artifact (retained 7 days)
- **Dependencies:** `changes`, `build`
- **Condition:** Only runs if the `backend` path flag is `true`.

#### ci-complete

- **Description:** Unified gate job used as the required branch protection status check. Aggregates pass/fail across all required jobs without those jobs needing to be listed individually in branch protection settings.
- **Steps:**
  1. Inspect the result of `lint`, `security`, `test-frontend`, `test-backend`, and `build`
  2. Exit with a failure if any dependency failed or was cancelled
- **Dependencies:** `lint`, `security`, `test-frontend`, `test-backend`, `build`
- **Condition:** Always runs (`if: always()`) so GitHub always receives a definitive status, even when upstream jobs are skipped.

#### notify

- **Description:** Opens a GitHub issue when the pipeline fails on the `main` branch, so the team is alerted without relying on email notifications.
- **Steps:**
  1. Create a GitHub issue labeled `ci-failure` containing the commit SHA, branch name, actor, and a link to the failed Actions run
- **Dependencies:** All test and build jobs
- **Condition:** Runs only on failure, only when the triggering branch is `main`.

---

## Environment Variables

- **`MONGO_URI`** — MongoDB connection string. In CI test jobs, set to `mongodb://localhost:27017/brainbytes_test`. In Docker Compose local development, overridden to `mongodb://mongo:27017/brainbytes` via the `environment` block. In production, set to Railway's internal MongoDB connection string.
- **`JWT_SECRET`** — Secret key for signing and verifying JWT authentication tokens. In CI, set to the placeholder value `ci-test-jwt-secret-not-for-production`. In production, set to a strong random string in Railway's service settings.
- **`PORT`** — Port the Express backend listens on. Defaults to `3001`.
- **`GROQ_API_KEY`** — API key for the Groq AI service that powers tutor responses. Not used during unit tests; required for E2E tests and in production.
- **`NEXT_PUBLIC_API_URL`** — Base URL of the backend API, baked into the Next.js frontend at build time. Set to `http://localhost:3001` in local dev and CI E2E jobs; set to the Railway backend public URL in production.
- **`NODE_ENV`** — Runtime environment flag (`test`, `development`, or `production`). Backend tests are invoked with `cross-env NODE_ENV=test` to isolate test-specific configuration.
- **`APP_URL`** — Used by the Playwright E2E suite as the base URL of the frontend; set to `http://localhost:3000` in CI.
- **`API_URL`** — Used by the Playwright E2E suite as the backend API URL; set to `http://localhost:3001` in CI.
- **`CI`** — Set to `true` in the E2E job to activate CI-specific Playwright behavior (retries enabled, no interactive prompts).

## Secrets Configuration

- **`GITHUB_TOKEN`** — Automatically injected by GitHub Actions into every workflow run. Used by the `notify` job to create GitHub issues and by the `build` job for GitHub API authentication. No manual configuration required.
- **`GROQ_API_KEY`** — Must be added manually to the GitHub repository under **Settings → Secrets and variables → Actions → Repository secrets**. The E2E job uses this key to authenticate with the Groq API so that AI responses can be tested end-to-end.

> **Production secrets (configured in Railway, not GitHub):**
> The following must be set in each Railway service's environment variable panel — they are not sourced from GitHub secrets at deploy time:
> - `GROQ_API_KEY` — Same key as above; Railway injects it into the backend container at runtime.
> - `JWT_SECRET` — A strong, randomly generated string distinct from the CI placeholder.
> - `MONGO_URI` — Provided by Railway's managed MongoDB service connection details.
> - `NEXT_PUBLIC_API_URL` — Set on the Railway frontend service; must point to the Railway backend public URL so the Next.js build bakes in the correct API endpoint.

## Pipeline Behavior

- **On Push to `main`:** Changes detection runs, then lint, security, tests, build, E2E, and performance jobs execute for affected services. `ci-complete` reports the final status. If any job fails, `notify` opens a GitHub issue. A push to `main` also triggers Railway to automatically redeploy the changed service(s) in parallel with CI.
- **On Pull Request to `main` or `development`:** The same job sequence runs for the changed services. No deployment occurs. The PR cannot be merged until `ci-complete` reports success.
- **On Manual Trigger (`workflow_dispatch`):** All path filter flags are forced to `true`, causing every job to run regardless of which files changed. Use this to validate pipeline health without making a code change.
