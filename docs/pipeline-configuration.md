# CI/CD Pipeline Configuration

## Workflow Files

### 1. ci.yml

- **Purpose:** Full CI pipeline covering secret scanning, code quality, automated testing, Docker image build and push to GHCR, container vulnerability scanning, end-to-end tests against the Dockerized stack, performance tests, a unified status gate, and failure notification.
- **Triggers:**
  - Push to `main` or `development` branches
  - Pull requests targeting `main` or `development`
  - Manual execution via `workflow_dispatch` (forces all jobs to run regardless of changed paths)
- **Permissions:**
  - `contents: read` — Read repository source code
  - `issues: write` — Create GitHub issues when the pipeline fails on `main`
  - `pull-requests: read` — Read pull request metadata for path-filtering context
  - `packages: write` — Push Docker images to GitHub Container Registry (GHCR)

---

**Jobs:**

#### changes

- **Description:** Detects which services were modified using `dorny/paths-filter@v3` and outputs boolean flags to skip jobs for unchanged services, reducing runner usage.
- **Steps:** Checks out the repository, runs path filtering against `frontend/**`, `backend/**`, and `e2e/**` globs.
- **Dependencies:** None — always runs first.
- **Note:** When triggered by `workflow_dispatch`, all flags are forced to `true` so every downstream job runs.

#### secret-scan

- **Description:** Runs Gitleaks against the full git history to detect leaked credentials. Runs unconditionally on every push and pull request, independent of path filtering, so no committed secret is ever skipped.
- **Steps:**
  1. Check out the repository with `fetch-depth: 0` to include full git history
  2. Run `gitleaks/gitleaks-action@v2`
- **Dependencies:** None — always runs.
- **Behavior:** Hard failure — if a credential pattern is found, the job fails and the `build` job is blocked from running.

#### lint

- **Description:** Enforces code style across Node.js 18, 20, and 22 in a matrix strategy.
- **Steps:**
  1. Check out code and set up Node.js with npm caching keyed to the OS and Node version
  2. Run `npm run lint` (ESLint) in both `./frontend` and `./backend`
  3. Run `npm run format:check` (Prettier) in both services
  4. Scan for files larger than 5 MB that may be accidental binary commits (warning only)
- **Dependencies:** `changes`
- **Behavior:** Hard failure — ESLint and Prettier violations fail the job and block all downstream jobs (`test-frontend`, `test-backend`, `build`).

#### security

- **Description:** Audits npm dependency trees for known CVEs across the same Node.js version matrix as `lint`.
- **Steps:**
  1. Set up Node.js and install dependencies for both `./frontend` and `./backend`
  2. Run `npm audit --audit-level=critical` in `./frontend`
  3. Run `npm audit --audit-level=high` in `./backend`
  4. Write a consolidated security summary to the GitHub step summary view
- **Dependencies:** `changes`
- **Behavior:** Blocking — exits with a non-zero code if vulnerabilities at or above the configured severity are found.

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

- **Description:** Builds Docker images for changed services, pushes them to GitHub Container Registry (GHCR) with immutable commit-SHA tags, scans each pushed image with Trivy for vulnerabilities, and validates the `docker-compose.yml` configuration.
- **Steps:**
  1. Set up Docker Buildx and log in to GHCR using `docker/login-action@v3` with `GITHUB_TOKEN`
  2. If `frontend` changed: build and push with `docker/build-push-action@v5` (`push: true`), tagged as `ghcr.io/<owner>/brainbytes-frontend:<sha>` and `:latest`; GitHub Actions layer cache (`type=gha, mode=max`) used for faster rebuilds
  3. If `frontend` changed: scan the pushed image with `aquasecurity/trivy-action` for CRITICAL and HIGH CVEs; results uploaded as `trivy-scan-results` artifact (retained 7 days); `exit-code: 0` so findings are reported without blocking the pipeline
  4. If `backend` changed: same build-push-scan sequence for `ghcr.io/<owner>/brainbytes-backend:<sha>`
  5. Validate `docker-compose.yml` with `docker compose config --quiet`
  6. Save build metadata (commit SHA, Git ref, UTC timestamp, GHCR image references) as a `build-metadata` artifact (retained 7 days)
- **Dependencies:** `changes`, `lint`, `secret-scan`, `security`, `test-frontend`, `test-backend`

#### e2e

- **Description:** Runs Playwright end-to-end browser tests against the actual Docker images pushed to GHCR in the `build` job, closing the gap between the test environment and the production container.
- **Steps:**
  1. Log in to GHCR and pull the frontend and backend images tagged with the current commit SHA (falls back to `:latest` if a service's image was not built in this run because its files did not change)
  2. Start a `mongo:7` container using `--network host`
  3. Start the backend container using `--network host`, injecting `NODE_ENV`, `PORT`, `MONGO_URI`, `JWT_SECRET`, and `GROQ_API_KEY`
  4. Start the frontend container using `--network host`
  5. Poll both services with curl until they respond (60-second timeout each)
  6. Install Playwright's Chromium browser and run `npx playwright test`
  7. Upload `playwright-report` HTML artifact (retained 14 days) and `playwright-results` JSON artifact (retained 14 days)
- **Dependencies:** `changes`, `build`
- **Condition:** Runs if `frontend`, `backend`, or `e2e` path flags are `true`.

#### performance

- **Description:** Runs an autocannon HTTP load test against the Dockerized backend (same GHCR image used in production) to capture baseline throughput metrics.
- **Steps:**
  1. Log in to GHCR and start a `mongo:7` container using `--network host`
  2. Pull and run the backend Docker image from GHCR using `--network host`, injecting test environment variables
  3. Wait up to 30 seconds for the backend to respond
  4. Run `npx autocannon@latest --connections 10 --duration 10 --json http://localhost:3001`
  5. Upload results as a `performance-results` artifact (retained 7 days)
- **Dependencies:** `changes`, `build`
- **Condition:** Only runs if the `backend` path flag is `true`.

#### ci-complete

- **Description:** Unified gate job used as the required branch protection status check. Aggregates pass/fail across all required jobs without those jobs needing to be listed individually in branch protection settings.
- **Steps:**
  1. Inspect the result of `lint`, `secret-scan`, `security`, `test-frontend`, `test-backend`, and `build`
  2. Exit with a failure if any dependency returned `failure` or `cancelled`
- **Dependencies:** `lint`, `secret-scan`, `security`, `test-frontend`, `test-backend`, `build`
- **Condition:** Always runs (`if: always()`) so GitHub always receives a definitive status, even when upstream jobs are skipped.

#### notify

- **Description:** Opens a GitHub issue when the pipeline fails on the `main` branch, so the team is alerted without relying on email notifications.
- **Steps:**
  1. Write a failure summary to the GitHub step summary
  2. Create a GitHub issue labeled `ci-failure` containing the commit SHA, branch name, actor, and a link to the failed Actions run (only on `main`)
- **Dependencies:** `lint`, `secret-scan`, `security`, `test-frontend`, `test-backend`, `build`, `e2e`, `performance`
- **Condition:** Runs only on failure (`if: failure()`).

---

### 2. deploy.yml

- **Purpose:** CD workflow that checks out the CI-validated commit and issues a fresh Railway build-and-deploy (`railway up`) for both services after CI passes on `main`. Separated from `ci.yml` to maintain a clean CI/CD boundary — CI validates code; CD ships it.
- **Triggers:**
  - `workflow_run` — fires automatically when the `BrainBytes CI` workflow completes with `conclusion == 'success'` on the `main` branch
  - `workflow_dispatch` — allows manual triggering from the Actions tab for emergency redeployments without a new commit
- **Permissions:**
  - `contents: read` — Read repository source code
  - `issues: write` — Create GitHub issues when a deploy fails

---

**Jobs:**

#### deploy

- **Description:** Checks out the exact commit that passed CI and triggers Railway to rebuild and deploy both services from that source using the Railway CLI.
- **Environment:** Runs under the `brainbytes / production` GitHub Environment, so each run's status (in progress / success / failure) and the live URL are tracked in the repo's Environments tab.
- **Steps:**
  1. Check out the repository pinned to `github.event.workflow_run.head_sha` (falls back to `github.sha` for manual `workflow_dispatch` runs, which have no `workflow_run` context)
  2. Install `@railway/cli@latest` via npm
  3. Run `railway up --service frontend --ci` from the repository root
  4. Run `railway up --service backend --ci` from the repository root
  5. Write a deploy summary including the deployed commit SHA and GHCR image references
- **Condition:** `github.event.workflow_run.conclusion == 'success'` and `github.event.workflow_run.head_branch == 'main'`
- **Note:** `railway up` uploads the checked-out source and triggers a brand-new Railway build, unlike `railway redeploy`, which only re-runs the last existing build and never picks up new commits. The upload runs from the repository root rather than each service's subfolder, since each Railway service has its own configured Root Directory (`frontend`/`backend`) and expects to find that folder inside the uploaded snapshot. Each Railway service also has its Watch Paths setting left empty, so `railway up` always performs a full rebuild instead of silently skipping one.

#### notify-failure

- **Description:** Opens a GitHub issue when the Railway deploy step itself fails (distinct from CI failures, which are handled by `ci.yml`'s `notify` job).
- **Steps:**
  1. Create a GitHub issue labeled `deploy-failure` containing the triggering commit SHA, actor, a link to the CI run, and a link to the failed deploy run
- **Dependencies:** `deploy`
- **Condition:** Runs only on failure (`if: failure()`).

#### notify-success

- **Description:** Sends an email confirming the Railway deploy succeeded, so a successful production deploy is visible without checking the Actions tab.
- **Steps:**
  1. Write a success summary to the GitHub step summary
  2. Send an email via Gmail SMTP (`dawidd6/action-send-mail`) containing the deployed commit SHA, the production URL, and a link to the deploy run
- **Dependencies:** `deploy`
- **Condition:** Runs only on success (`if: success()`).

---

## Environment Variables

- **`MONGO_URI`** — MongoDB connection string. In CI test jobs, set to `mongodb://localhost:27017/brainbytes_test`. In Docker Compose local development, overridden to `mongodb://mongo:27017/brainbytes` via the `environment` block. In production, set to Railway's internal MongoDB connection string.
- **`JWT_SECRET`** — Secret key for signing and verifying JWT authentication tokens. In CI, injected from the `CI_JWT_SECRET` GitHub repository secret (never hardcoded in YAML). In production, set to a strong random string in Railway's service settings.
- **`PORT`** — Port the Express backend listens on. Defaults to `3001`.
- **`GROQ_API_KEY`** — API key for the Groq AI service that powers tutor responses. Not used during unit tests; required for E2E tests and in production.
- **`NEXT_PUBLIC_API_URL`** — Base URL of the backend API, baked into the Next.js frontend at build time. Set to `http://localhost:3001` in local dev and CI E2E jobs; set to the Railway backend public URL in production.
- **`NODE_ENV`** — Runtime environment flag (`test`, `development`, or `production`). Backend tests are invoked with `cross-env NODE_ENV=test` to isolate test-specific configuration.
- **`APP_URL`** — Used by the Playwright E2E suite as the base URL of the frontend; set to `http://localhost:3000` in CI.
- **`API_URL`** — Used by the Playwright E2E suite as the backend API URL; set to `http://localhost:3001` in CI.
- **`CI`** — Set to `true` in the E2E job to activate CI-specific Playwright behavior (retries enabled, no interactive prompts).

## Secrets Configuration

- **`GITHUB_TOKEN`** — Automatically injected by GitHub Actions into every workflow run. Used by `notify` to create GitHub issues, by `build` to log in to GHCR and push images, and by `secret-scan` for Gitleaks authentication. No manual configuration required.
- **`CI_JWT_SECRET`** — Must be added manually under **Settings → Secrets and variables → Actions → Repository secrets**. Used by `test-backend`, `e2e`, and `performance` jobs to sign JWT tokens in the test environment. Must never be the same value used in production.
- **`GROQ_API_KEY`** — Must be added manually to repository secrets. Used by the `e2e` job to authenticate with the Groq API so that AI responses can be tested end-to-end.
- **`RAILWAY_TOKEN`** — Railway account API token. Must be added to repository secrets. Used by `deploy.yml` to authenticate the Railway CLI when building and deploying.
- **`RAILWAY_PROJECT_ID`** — Railway project UUID. Must be added to repository secrets. Scopes the Railway CLI command to the correct Railway project.
- **`DEPLOY_SMTP_USER`** — Gmail address used to send the deploy-success email. Must be added to repository secrets. Used by `notify-success` to authenticate with Gmail SMTP.
- **`DEPLOY_SMTP_PASSWORD`** — 16-character Gmail App Password for `DEPLOY_SMTP_USER` (requires 2-Step Verification on the sending Google account). Must be added to repository secrets. Used by `notify-success` alongside `DEPLOY_SMTP_USER`.

> **Production secrets (configured in Railway, not GitHub):**
> The following must be set in each Railway service's environment variable panel — they are not sourced from GitHub secrets at deploy time:
> - `GROQ_API_KEY` — Same key as above; Railway injects it into the backend container at runtime.
> - `JWT_SECRET` — A strong, randomly generated string distinct from the CI placeholder.
> - `MONGO_URI` — Provided by Railway's managed MongoDB service connection details.
> - `NEXT_PUBLIC_API_URL` — Set on the Railway frontend service; must point to the Railway backend public URL so the Next.js build bakes in the correct API endpoint.

## Pipeline Behavior

- **On Push to `main`:** `ci.yml` runs — changes detection, secret scan, lint, security, tests, build (with GHCR push and Trivy scan), E2E, and performance jobs execute for affected services. `ci-complete` reports the final status. If any job fails, `notify` opens a GitHub issue. Once `ci.yml` completes with `success`, `deploy.yml` fires automatically via `workflow_run`, checks out that commit, and runs `railway up` for both services, triggering a fresh Railway build. Railway auto-deploy is disabled — `deploy.yml` is the sole deployment trigger. If the deploy fails, `notify-failure` opens a `deploy-failure` issue; if it succeeds, `notify-success` sends a confirmation email.
- **On Pull Request to `main` or `development`:** The same `ci.yml` job sequence runs for the changed services. No deployment occurs (`deploy.yml` only fires on `main`). The PR cannot be merged until `ci-complete` reports success.
- **On Manual CI Trigger (`workflow_dispatch` on `ci.yml`):** All path filter flags are forced to `true`, causing every job to run regardless of which files changed. Use this to validate pipeline health without making a code change.
- **On Manual Deploy Trigger (`workflow_dispatch` on `deploy.yml`):** Runs `railway up` for both services immediately, without waiting for a CI run. Use this for emergency deploys or to test the deploy workflow itself from any branch.
