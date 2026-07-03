# CI/CD Pipeline Validation Report

## Test Scenarios and Results

### Scenario 1: Pull Request to `development` — Documentation Branch

- **Steps Performed:**
  1. Created branch `docs/add-ci-cd-documentation` from `development` containing the new `docs/` folder with CI/CD documentation and the architecture diagram in `assets/`
  2. Opened a pull request targeting `development`
  3. Monitored the CI pipeline triggered by the pull request
- **Expected Result:** Path filtering detects no frontend or backend code changes, so lint, security, test, and build jobs are skipped; `changes` detection and `ci-complete` still run and pass; no deployment is triggered
- **Actual Result:** Pass — all checks passed with 8 jobs skipped and 2 successful (`Detect changed paths`, `CI Complete`); branch protection enforced `ci-complete` as a required check before merging
- **Evidence:**

  ![Alt text](../assets/test-scenario-1-evidence.png)

---

### Scenario 2: Pull Request from `development` → `main`

- **Steps Performed:**
  1. After `docs/add-ci-cd-documentation` was merged into `development`, opened a pull request from `development` → `main`
  2. Monitored the CI pipeline triggered by the pull request
  3. Waited for `ci-complete` to pass before merging
- **Expected Result:** CI pipeline runs for all changed services; `ci-complete` is enforced as a required status check; the Merge button is locked until it passes; no deployment is triggered on PR open
- **Actual Result:** Pass — all checks passed with 8 jobs skipped and 2 successful (`Detect changed paths`, `CI Complete`); the Merge button was locked until `ci-complete` reported success; no deployment was triggered
- **Evidence:**

  ![Alt text](../assets/test-scenario-2-evidence.png)

---

### Scenario 3: Push to `main` — CI Pipeline on Merge

- **Steps Performed:**
  1. Merged the `development` → `main` pull request after `ci-complete` passed
  2. Monitored the GitHub Actions workflow run triggered by the push to `main`
- **Expected Result:** CI pipeline runs on `main`; path filtering detects only documentation changes so frontend, backend, and E2E jobs are skipped; `ci-complete` passes; no Railway redeployment is triggered since no frontend or backend code changed
- **Actual Result:** Pass — CI pipeline ran on `main`; path filtering detected only documentation changes and skipped lint, security, test, build, E2E, and performance jobs; `ci-complete` passed; no Railway redeployment was triggered
- **Evidence:**

  ![Alt text](../assets/test-scenario-3.1-evidence.png)

  ![Alt text](../assets/test-scenario-3.2-evidence.png)

> **Note — behavior change with current pipeline:** The pipeline has since been updated to include a separate `deploy.yml` workflow triggered by `workflow_run`. In the current architecture, any successful `ci.yml` run on `main` — including documentation-only changes like those in this scenario — will trigger `deploy.yml` to fire and run `railway up` for both services from the repository root. Each Railway service has its Watch Paths setting cleared, so this still performs a full rebuild even when no application files changed; the production state is unaffected since the source is identical, but the rebuild will still run. This is a known minor overhead of the `workflow_run` approach, which does not have access to path filter outputs from the triggering workflow.

---

## Deployment Validation

### Production Environment

- **URL:** `https://brainbytes-ai-tutor.up.railway.app`
- **Deployment Status:** Successfully deployed on June 19, 2026
- **Main Functionality Verified:**
  - [✔] **Landing page loads**
  - [✔] **Login works correctly**
  - [✔] **Chat interface loads properly**
  - [✔] **Messages are sent and received**
  - [✔] **AI responses generate correctly**
  - [✔] **Data persists between sessions**

- **Evidence:**
  - Working Deployed App Video Evidence: https://drive.google.com/file/d/1CkMgqGu2lAAKKMoxkr0Pq0MEunZsLS47/view?usp=sharing

  - Deployment Evidence:

    ![Alt text](../assets/deployed-evidence.png)
