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
git clone https://github.com/your-username/brainbytes-multi-container.git
cd brainbytes-multi-container
```

**Step 2 — Create the backend environment file**

Create a file named `.env` inside the `backend/` folder and paste the following:

```
PORT=3001
MONGO_URI=mongodb://localhost:27017/brainbytes
JWT_SECRET=your_secret_key_here
HUGGINGFACE_TOKEN=your_huggingface_token_here
```

> **JWT_SECRET** — any long random string used to sign login tokens.
>
> **HUGGINGFACE_TOKEN** — sign up at [https://huggingface.co](https://huggingface.co) and generate a free token under Settings > Access Tokens.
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
# 1. Always start from an up-to-date main branch
git checkout main
git pull origin main

# 2. Create a new branch for your work
git checkout -b feature/your-feature-name

# 3. Make changes, stage specific files, and commit
git add backend/routes/chat.route.js frontend/pages/chat.js
git commit -m "feat: add session rename endpoint"

# 4. Push and open a pull request
git push origin feature/your-feature-name
```

---

### Branching Strategy

| Branch | Purpose |
|---|---|
| `main` | Production-ready code |
| `feature/short-description` | New features |
| `fix/short-description` | Bug fixes |
| `test/short-description` | Test additions or fixes |

**Commit message format:**

| Prefix | When to use |
|---|---|
| `feat:` | New feature |
| `fix:` | Bug fix |
| `test:` | Adding or fixing tests |
| `chore:` | Config, dependencies, tooling |
| `docs:` | Documentation only |

---

### Testing Steps

The project has three layers of tests.

**Unit tests (Backend)** — test individual functions in isolation:
```bash
cd backend
npm test -- --testPathPattern=unit
```

**Integration tests (Backend)** — test full API routes against a real MongoDB test database:
```bash
cd backend
npm test -- --testPathPattern=integration
```

**End-to-End tests (E2E)** — drive a real browser through the full application using Puppeteer. The app must be running before executing these:
```bash
cd e2e
npm install
npm test
```

E2E tests cover: landing page, login flow, chat interactions, and chat history.

---

### Deployment Workflow

The project is currently set up for local development. To deploy to a server:

1. Copy the project to the server
2. Create `backend/.env` and `frontend/.env` with production values (use a strong random `JWT_SECRET`, production `MONGO_URI`, and valid `HUGGINGFACE_TOKEN`)
3. Run:
   ```bash
   docker compose up --build -d
   ```
4. Use a reverse proxy (such as Nginx) to route traffic from port 80/443 to the frontend on port 8080 and the backend on port 3001
5. For persistent deployment, configure the server to restart Docker containers on reboot using the `restart: unless-stopped` policy already set in `docker-compose.yml`
