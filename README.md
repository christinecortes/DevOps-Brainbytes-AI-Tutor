# BrainBytes

BrainBytes is an AI-powered tutoring chat application. Students can ask questions across subjects (Math, Science, History, and General) and receive AI-generated answers. The project runs as three Docker containers: a Next.js frontend, an Express backend, and a MongoDB database.

---

## Table of Contents

1. [Container Setup Guide](#1-container-setup-guide)
2. [Application Architecture Diagram](#2-application-architecture-diagram)
3. [Environment Requirements](#3-environment-requirements)
4. [Development Workflow](#4-development-workflow)

---

## 1. Container Setup Guide

### Installation Requirements

Download and install **Docker Desktop** from [https://www.docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop).

- On **Windows**, enable WSL2 when prompted during installation and restart your machine.
- On **Mac/Linux**, follow the on-screen instructions.

Verify the installation:
```bash
docker --version
docker compose version
```

You will also need **Git** to clone the repository:
```bash
git --version
```

---

### Setup Steps

**Step 1 — Clone the repository**
```bash
git clone https://github.com/christinecortes/DevOps-Brainbytes-AI-Tutor.git
cd DevOps-Brainbytes-AI-Tutor
```

**Step 2 — Create the backend environment file**

Create a file named `.env` inside the `backend/` folder and paste the following:

```
PORT=3001
MONGO_URI=mongodb://localhost:27017/brainbytes
JWT_SECRET=your_secret_key_here
GROQ_API_KEY=your_groq_api_key_here
```

> **JWT_SECRET** — any long random string used to sign login tokens.
>
> **GROQ_API_KEY** — sign up at https://console.groq.com and generate a free API key under API Keys.
>
> The `MONGO_URI` uses `localhost` for native development. Docker automatically overrides this to use the internal container hostname.

**Step 3 — Create the frontend environment file**

Create a file named `.env` inside the `frontend/` folder and paste the following:

```
NEXT_PUBLIC_API_URL=http://localhost:3001
```

---

### Docker Commands

**Build and start all containers:**
```bash
docker compose up --build
```

This builds the frontend and backend images, pulls the MongoDB image, and starts all three containers. The first run takes a few minutes to download dependencies.

**Run in the background (detached mode):**
```bash
docker compose up --build -d
```

**Stop all containers:**
```bash
docker compose down
```

**Stop and delete all data (resets the database):**
```bash
docker compose down -v
```

---

### Access Instructions

Once all containers are running, open your browser:

| Service | URL |
|---|---|
| Frontend (app) | [http://localhost:8080](http://localhost:8080) |
| Backend API | [http://localhost:3001](http://localhost:3001) |
| MongoDB (Compass) | `mongodb://localhost:27018` |

**Connecting MongoDB Compass to view your data:**
1. Open MongoDB Compass
2. Click **New Connection**
3. Enter `mongodb://localhost:27018`
4. Click **Connect**
5. Select the `brainbytes` database to see users, sessions, and messages

---

## 2. Application Architecture Diagram

### Diagram

![Alt text](assets/brainbytes-architecture-diagram-v2.png)

### Summary of Connections

| From | To | How | Port |
|---|---|---|---|
| User's browser | Frontend container | HTTP | `localhost:8080` |
| User's browser | Backend container | HTTP (API calls via NEXT_PUBLIC_API_URL) | `localhost:3001` |
| Backend container | MongoDB container | MongoDB driver | `mongo:27017` (internal) |
| Backend container | Groq API | HTTPS | External cloud |
| Developer / Compass | MongoDB container | MongoDB driver | `localhost:27018` |

---

## 3. Environment Requirements

### Software Versions

| Software | Minimum Version | Notes |
|---|---|---|
| Docker Desktop | 4.x | Includes Docker Engine and Compose |
| Docker Compose | v2 | Bundled with Docker Desktop |
| Node.js | 20.x (LTS) | Only needed for local development without Docker |
| npm | 9.x+ | Comes with Node.js |
| Git | 2.x | For cloning and version control |
| MongoDB Compass | Any recent | Optional — for viewing the database visually |

---

### Dependencies

Dependencies are installed automatically when Docker builds the containers. No manual `npm install` is needed for Docker usage.

**Backend** — Express, Mongoose, bcryptjs, jsonwebtoken, dotenv, axios, express-rate-limit, express-validator

**Frontend** — Next.js 12, React 17, Axios

---

### Operating Systems

- Windows 10/11 (WSL2 must be enabled for Docker Desktop)
- macOS 12+
- Ubuntu 20.04+

---

### Hardware Requirements

| Resource | Minimum | Recommended |
|---|---|---|
| RAM | 4 GB | 8 GB+ |
| Disk space | 5 GB free | 10 GB+ (Docker images + MongoDB data) |
| CPU | Dual-core | Quad-core |
| Internet | Required | Required (AI API calls + Docker image pulls) |

---

## 4. Development Workflow

### Git Process

**Running the app without Docker (for development):**

Open three separate terminals:

```bash
# Terminal 1 — MongoDB
mongod

# Terminal 2 — Backend
cd backend
npm install
npm run dev

# Terminal 3 — Frontend
cd frontend
npm install
npm run dev
```

The app will be available at [http://localhost:3000](http://localhost:3000) (frontend) and [http://localhost:3001](http://localhost:3001) (backend).

**Standard git workflow:**
```bash
# 1. Always start from an up-to-date development branch
git checkout development
git pull origin development

# 2. Create a new branch for your work
git checkout -b feature/your-feature-name

# 3. Make changes, stage specific files, and commit
git add backend/routes/chat.route.js frontend/pages/chat.js
git commit -m "feat: add session rename endpoint"

# 4. Push and open a pull request into development
git push origin feature/your-feature-name
```

> Merge into `development` first. Once changes are verified, `development` is merged into `main` to promote to production on Railway.

---

### Branching Strategy

The project uses a two-branch promotion model:

```
feature/*   ──►   development    ──►    main
                 (integration)       (production)
```

| Branch | Purpose | Deploys to |
|---|---|---|
| `main` | Stable, production-ready code. Merge into here only from `development`. | Production (Railway) |
| `development` | Active integration branch. All feature branches merge here first. | — |
| `feature/short-description` | New functionality. Branch from `development`, merge back to `development`. | — |
| `fix/short-description` | Bug fixes. Branch from `development`, merge back to `development`. | — |
| `chore/short-description` | CI config, dependencies, tooling. Branch from `development`. | — |

**Rules:**
- Never commit directly to `main`
- Feature branches always target `development`, not `main`
- `main` only receives merges from `development` when changes are verified

---

### Commit Message Format

Follows [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<optional scope>): <short description>
```

| Type | When to use | Example |
|---|---|---|
| `feat` | New feature or user-facing functionality | `feat: add session rename endpoint` |
| `fix` | Bug fix | `fix: handle missing GROQ_API_KEY gracefully` |
| `ci` | CI/CD pipeline changes | `ci: add Node.js matrix strategy to test job` |
| `chore` | Config, dependencies, tooling, maintenance | `chore: update ESLint rules for no-var` |
| `docs` | Documentation only | `docs: update branching strategy in README` |
| `test` | Adding or updating tests | `test: add frontend unit tests for login page` |
| `refactor` | Code restructuring with no behavior change | `refactor: extract auth logic into middleware` |
| `style` | Formatting and linting fixes, no logic change | `style: fix Prettier formatting in chat.js` |

**Scope** is optional but useful when the change is limited to one area:
```bash
feat(auth): add JWT refresh tokens
fix(chat): prevent duplicate messages on reconnect
ci(test): increase matrix to Node 18, 20, 22
```

---

### Testing Steps

The project has four layers of tests.

**Unit tests (Backend)** — test individual functions in isolation:
```bash
cd backend
npm test -- --testPathPatterns=unit
```

Backend unit tests cover: validators (auth, chat, user), controllers (auth, chat, dashboard, user), services (AI, Groq, sentiment), middleware (error handling), and utility functions (pagination, session ID, question type detection).

**Integration tests (Backend)** — test full API routes against a real MongoDB test database:
```bash
cd backend
npm test -- --testPathPatterns=integration
```

Backend integration tests cover: auth routes (register, login), chat routes (send message, history, sessions), dashboard stats route, and user profile routes (get, update).

**Unit tests (Frontend)** — test React components and pages in isolation using Jest and React Testing Library:
```bash
cd frontend
npm test
```

Frontend tests cover: Navbar (auth state, logout confirm dialog), Login page (loading state, show/hide password, redirects), Register page (password strength rules, confirm password), and Profile page (save flow, avatar picker, logout).

**End-to-End tests (E2E)** — drive a real Chromium browser through the full application using Playwright. The app must be running before executing these:
```bash
cd e2e
npm install
npx playwright install chromium
npm test
```

Useful E2E scripts:
```bash
npm run test:headed   # run with a visible browser window
npm run test:debug    # step through tests interactively
npm run test:report   # open the last HTML report
```

E2E tests cover: landing page, login flow, chat interactions, and chat history.

---

### Deployment Workflow

The app is deployed on **Railway** with three services: MongoDB, Backend, and Frontend.

Deployments are pipeline-controlled. Railway auto-deploy is disabled. When a pull request is merged into `main`, the `ci.yml` pipeline runs first (secret scan, lint, tests, Docker build, E2E). Once it passes, the separate `deploy.yml` workflow fires automatically, checks out the CI-validated commit, and issues `railway up` for both services via the Railway CLI, triggering a fresh Railway build from that commit. No manual steps are needed.

**Production URLs:**
- Frontend: `https://brainbytes-ai-tutor.up.railway.app`
- Backend API: `https://brainbytes-ai.up.railway.app`

**Environment variables** are managed in Railway's service settings, not in `.env` files. See `.env.example` files in `backend/` and `frontend/` for the required variable names.
