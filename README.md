# BrainBytes – Container Setup & Developer Guide

BrainBytes is an AI-powered tutoring chat application. Students can ask questions across subjects (Math, Science, History, General) and receive AI-generated answers powered by the HuggingFace API. The project runs as three Docker containers: a Next.js frontend, an Express backend, and a MongoDB database.

---

## Table of Contents

1. [Application Architecture](#1-application-architecture)
2. [Environment Requirements](#2-environment-requirements)
3. [Hardware Requirements](#3-hardware-requirements)
4. [Setup & Installation](#4-setup--installation)
5. [Access Instructions](#5-access-instructions)
6. [Development Workflow (Without Docker)](#6-development-workflow-without-docker)
7. [Git Process & Branching Strategy](#7-git-process--branching-strategy)
8. [Testing](#8-testing)
9. [Deployment Workflow](#9-deployment-workflow)

---

## 1. Application Architecture

![Alt text](assets/brainbytes-architecture-diagram.png)

### Summary of Connections

| From | To | How | Port |
|---|---|---|---|
| User's browser | Frontend container | HTTP | `localhost:8080` |
| User's browser | Backend container | HTTP (API calls via NEXT_PUBLIC_API_URL) | `localhost:3001` |
| Backend container | MongoDB container | MongoDB driver | `mongo:27017` (internal) |
| Backend container | HuggingFace API | HTTPS | External cloud |
| Developer / Compass | MongoDB container | MongoDB driver | `localhost:27018` |

---

## 2. Environment Requirements

### Software Versions

| Software | Minimum Version | Notes |
|---|---|---|
| Docker Desktop | 4.x | Includes Docker Engine + Compose |
| Docker Compose | v2 | Bundled with Docker Desktop |
| Node.js | 20.x (LTS) | Only needed for local development without Docker |
| npm | 9.x+ | Comes with Node.js |
| Git | 2.x | For cloning and version control |
| MongoDB Compass | Any recent | Optional — for viewing the database visually |

### Operating Systems

- Windows 10/11 (with WSL2 enabled for Docker Desktop)
- macOS 12+
- Ubuntu 20.04+

### Key Dependencies (installed automatically via Docker)

**Backend** — Express, Mongoose, bcryptjs, jsonwebtoken, dotenv, axios, express-rate-limit, express-validator

**Frontend** — Next.js 12, React 17, Axios

---

## 3. Hardware Requirements

| Resource | Minimum | Recommended |
|---|---|---|
| RAM | 4 GB | 8 GB+ |
| Disk space | 5 GB free | 10 GB+ (Docker images + MongoDB data) |
| CPU | Dual-core | Quad-core |
| Internet | Required | Required (HuggingFace API + Docker image pulls) |

---

## 4. Setup & Installation

### Step 1 — Install Docker Desktop

Download and install Docker Desktop from [https://www.docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop).

On Windows, enable WSL2 when prompted during installation. Restart your machine after installing.

Verify the installation:
```bash
docker --version
docker compose version
```

### Step 2 — Clone the Repository

```bash
git clone https://github.com/your-username/brainbytes-multi-container.git
cd brainbytes-multi-container
```

### Step 3 — Create the Backend Environment File

Create a file called `.env` inside the `backend/` folder:

```
backend/.env
```

Paste the following content into it:

```
HUGGINGFACE_TOKEN=your_huggingface_token_here
PORT=3001
MONGO_URI=mongodb://localhost:27017/brainbytes
JWT_SECRET=your_secret_key_here
```

> **HUGGINGFACE_TOKEN** — sign up at [https://huggingface.co](https://huggingface.co) and generate a free token under Settings > Access Tokens.
>
> **JWT_SECRET** — can be any long random string. It is used to sign login tokens.
>
> The `MONGO_URI` line uses `localhost` for running the app natively. Docker automatically overrides this to `mongodb://mongo:27017/brainbytes` using the container service name.

### Step 4 — Create the Frontend Environment File

Create a file called `.env` inside the `frontend/` folder:

```
frontend/.env
```

Paste the following content:

```
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### Step 5 — Build and Start All Containers

From the root of the project (where `docker-compose.yml` is located), run:

```bash
docker compose up --build
```

This command:
- Builds the frontend and backend Docker images
- Pulls the official MongoDB image
- Starts all three containers
- Streams logs from all containers to the terminal

The first run takes a few minutes because it downloads dependencies. Subsequent starts are faster.

To run containers in the background (detached mode):
```bash
docker compose up --build -d
```

To stop all containers:
```bash
docker compose down
```

To stop and also delete the database volume (resets all data):
```bash
docker compose down -v
```

---

## 5. Access Instructions

Once all containers are running, open your browser and go to:

| Service | URL |
|---|---|
| Frontend (app) | [http://localhost:8080](http://localhost:8080) |
| Backend API | [http://localhost:3001](http://localhost:3001) |
| MongoDB (Compass) | `mongodb://localhost:27018` |

**Connecting MongoDB Compass:**
1. Open MongoDB Compass
2. Click **New Connection**
3. Enter `mongodb://localhost:27018`
4. Click **Connect**
5. Select the `brainbytes` database to see users, sessions, and messages

---

## 6. Development Workflow (Without Docker)

If you prefer to run the app natively (outside Docker) for faster development:

**Terminal 1 — Start MongoDB**
Make sure MongoDB is installed locally, then:
```bash
mongod
```

**Terminal 2 — Start Backend**
```bash
cd backend
npm install
npm run dev
```

**Terminal 3 — Start Frontend**
```bash
cd frontend
npm install
npm run dev
```

The app will be available at [http://localhost:3000](http://localhost:3000) (frontend) and [http://localhost:3001](http://localhost:3001) (backend) when running natively.

---

## 7. Git Process & Branching Strategy

### Branch Naming

| Branch | Purpose |
|---|---|
| `main` | Production-ready code |
| `feature/short-description` | New features |
| `fix/short-description` | Bug fixes |
| `test/short-description` | Test additions or fixes |

### Typical Workflow

```bash
# 1. Always start from an up-to-date main
git checkout main
git pull origin main

# 2. Create a new branch for your work
git checkout -b feature/your-feature-name

# 3. Make changes, then stage and commit
git add backend/routes/chat.route.js frontend/pages/chat.js
git commit -m "feat: add session rename endpoint and inline title editing"

# 4. Push to remote and open a pull request
git push origin feature/your-feature-name
```

### Commit Message Format

Use lowercase prefixes:

| Prefix | When to use |
|---|---|
| `feat:` | New feature |
| `fix:` | Bug fix |
| `test:` | Adding or fixing tests |
| `chore:` | Config, dependencies, tooling |
| `docs:` | Documentation only |

---

## 8. Testing

The project has three layers of tests.

### Unit Tests (Backend)

Located in `backend/__tests__/unit/`. Test individual functions in isolation.

```bash
cd backend
npm test -- --testPathPattern=unit
```

### Integration Tests (Backend)

Located in `backend/__tests__/integration/`. Test full API routes against a real MongoDB test database (`brainbytes_test`).

```bash
cd backend
npm test -- --testPathPattern=integration
```

Tests run serially (one file at a time) to avoid database conflicts.

### End-to-End Tests (E2E)

Located in `e2e/`. Use Puppeteer to drive a real browser through the full application.

**Requirements:** The app must be running (Docker or native) before running E2E tests.

```bash
cd e2e
npm install
npm test
```

E2E tests cover: landing page, login flow, chat interactions, and chat history.

---

## 9. Deployment Workflow

The project is currently set up for local development. To deploy to a server:

1. Copy the project to the server
2. Create `backend/.env` and `frontend/.env` with production values (use a strong random `JWT_SECRET`, production `MONGO_URI`, and valid `HUGGINGFACE_TOKEN`)
3. Run:
   ```bash
   docker compose up --build -d
   ```
4. Use a reverse proxy (such as Nginx) to route traffic from port 80/443 to the frontend on port 8080 and the backend on port 3001
5. For persistent deployment, configure the server to restart Docker containers on reboot using the `restart: unless-stopped` policy already set in `docker-compose.yml`
