# CI/CD Testing Documentation

## Test Categories

### Unit Tests

#### Frontend Unit Tests

- **Location:** `frontend/__tests__/`
  - `components/Navbar.test.js` — Navbar rendering for authenticated and unauthenticated states; logout dialog open/close behavior
  - `lib/api.test.js` — Axios wrapper functions used by pages to call the backend API
  - `lib/useRequireAuth.test.js` — Authentication redirect hook that protects private pages
  - `pages/index.test.js` — Landing page renders expected content
  - `pages/login.test.js` — Login form: loading state, password visibility toggle, post-login redirect
  - `pages/register.test.js` — Registration form: password strength indicator, confirm password match validation
  - `pages/profile.test.js` — Profile page: save flow, avatar picker interaction, logout
- **Coverage:** Core UI components and client-side logic including authentication state management, form validation behavior, and page rendering correctness
- **Execution:**
  ```bash
  cd frontend
  npm test                   # Run all tests once
  npm run test:coverage      # Run with lcov, text, and json-summary coverage reports
  ```

#### Backend Unit Tests

- **Location:** `backend/__tests__/unit/`
  - `controllers/` — Isolated tests for auth, chat, dashboard, and user controller functions
  - `services/` — Tests for the AI service (Groq integration and fallback behavior), sentiment analysis, and the Groq service wrapper
  - `utils/` — Tests for `detectQuestionType`, `generateSessionId`, and `pagination` utility functions
  - `validators/` — Tests for the `express-validator` schemas used on auth, chat, and user routes
  - `middleware/error.middleware.test.js` — Verifies the global error handler formats and returns errors correctly
- **Coverage:** All business logic layers — controllers, services, utility functions, request validators, and error middleware — tested in isolation without a live database
- **Execution:**
  ```bash
  cd backend
  npm test                                         # All tests
  npm run test:coverage                            # All tests with coverage reports
  npm test -- --testPathPatterns=unit              # Unit tests only
  ```

---

### Integration Tests

- **Location:** `backend/__tests__/integration/`
  - `auth.test.js` — Full register and login HTTP flows: sends requests to the Express router and verifies response codes, token issuance, and database writes
  - `chat.test.js` — Send message, retrieve chat history, and list/delete chat sessions via HTTP against a real MongoDB instance
  - `dashboard.test.js` — Dashboard statistics routes that aggregate data across MongoDB collections
  - `user.test.js` — User profile GET and UPDATE endpoints including authentication middleware enforcement
- **Coverage:** The complete HTTP request/response cycle for all major API routes, including middleware execution order, database read/write correctness, and authentication token validation
- **Execution:**
  ```bash
  cd backend
  npm test -- --testPathPatterns=integration       # Integration tests only
  npm run test:coverage                            # All tests including integration, with coverage
  ```
  > Integration tests require a running MongoDB instance. In CI, a `mongo:7` service container is started automatically. Locally, start MongoDB with `mongod` before running tests, or use `docker compose up mongo` to start only the database container.

---

### End-to-End (E2E) Tests

- **Location:** `e2e/tests/`
  - `landing.spec.js` — Landing page loads and displays expected headings and call-to-action elements
  - `login.spec.js` — Complete login flow through a real Chromium browser: fill credentials, submit, verify redirect to the chat page
  - `chat.spec.js` — Send a message in the chat interface and verify an AI-generated response appears in the UI
  - `history.spec.js` — Chat history panel loads previous sessions and navigating to one displays the correct messages
- **Coverage:** Critical user journeys across the entire stack — Next.js page rendering, Express API routing, MongoDB persistence, and Groq AI integration — all exercised through a real browser
- **Configuration:** `e2e/playwright.config.js`
  - Browser: Chromium (Desktop Chrome, 1280×800 viewport)
  - Timeout: 60 seconds per test
  - Retries: 1 in CI, 0 locally
  - Workers: 1 (tests run sequentially to avoid race conditions on shared state)
  - Screenshots: captured only on failure
  - Video: retained only on failure
  - Trace: collected on first retry in CI for debugging
- **Execution:**
  ```bash
  cd e2e
  npm test                    # Headless Chromium
  npm run test:headed         # Visible browser window
  npm run test:debug          # Step-by-step interactive debug mode
  npm run test:report         # Open the last HTML report in a browser
  ```
  > E2E tests require both the frontend (port 3000) and backend (port 3001) to be running and reachable, along with a valid `GROQ_API_KEY` for the backend to return AI responses.

---

### Security Tests

- **Tools:** Gitleaks (`gitleaks/gitleaks-action@v2`), `npm audit`, Trivy (`aquasecurity/trivy-action`)
- **Coverage:**
  - **Secret scanning (Gitleaks):** Scans the full git history for leaked credentials on every push and pull request. Runs unconditionally, independent of path filtering. A detected credential fails the job and blocks the `build` job from running.
  - **Dependency audit (`npm audit`):** Scans all transitive dependencies in `frontend/package.json` and `backend/package.json` against the npm advisory database. Frontend uses `--audit-level=critical`; backend uses `--audit-level=high`.
  - **Container image scanning (Trivy):** After each Docker image is pushed to GHCR in the `build` job, Trivy scans it for CRITICAL and HIGH CVEs in both OS packages and application dependencies. Results are uploaded as the `trivy-scan-results` artifact (retained 7 days).
  - Large files over 5 MB are flagged as warnings by the `lint` job.
- **Execution:**
  ```bash
  # Dependency audit — run manually from either service directory
  npm audit --audit-level=high

  # Container scan — run locally against a built image
  docker build -t brainbytes-backend ./backend
  docker run --rm aquasec/trivy image brainbytes-backend
  ```
  Gitleaks, `npm audit`, and Trivy all run automatically in CI on every push and pull request.

---

## Test Results

- **Reporting:**
  - **Unit/integration coverage** — Uploaded as GitHub Actions artifacts (`frontend-coverage-node-<version>`, `backend-coverage-node-<version>`) and retained for 7 days. Includes text summary (visible in job logs), lcov (compatible with coverage visualization tools), and json-summary formats.
  - **E2E results** — Uploaded as `playwright-report` (HTML viewer, retained 14 days) and `playwright-results` (raw JSON, retained 14 days). Download from the workflow run's Summary page in the GitHub Actions UI.
  - **Security audit** — Written to the GitHub step summary panel, visible directly in the Actions UI without downloading anything.
  - **Performance results** — Saved as the `performance-results` artifact (retained 7 days) containing autocannon's raw JSON throughput data.

- **Success Criteria:**
  - All Jest unit and integration tests must exit with zero failures
  - All Playwright E2E specs must pass (zero failing tests after the allowed 1 retry in CI)
  - Docker images for changed services must build without errors
  - The `ci-complete` job must exit successfully — this is the gate that GitHub enforces as a required status check before any PR can be merged into `main`
  - `npm audit` findings are currently non-blocking but are logged as warnings; high-severity vulnerabilities should be addressed promptly

---

## Test Automation

- **Integration with CI/CD:** All test categories run automatically in the GitHub Actions `ci.yml` pipeline on every push and pull request. Path filtering in the `changes` job ensures that only tests for the modified service(s) are executed, avoiding unnecessary runtime when a change is isolated to one area. E2E and performance tests in CI run against the actual Docker images pushed to GHCR in the `build` job — ensuring the test environment matches the production container.
- **Frequency:**
  - On every push to `main` or `development`
  - On every pull request targeting `main` or `development`
  - On manual trigger via `workflow_dispatch` (runs all jobs regardless of changed files)
- **Node.js version matrix:** Lint, security, unit, and integration tests run across Node.js 18, 20, and 22 in parallel. This catches version-specific compatibility issues early and ensures the codebase works on the current LTS release and its neighbors.
