# BrainBytes — Project Documentation

> An AI-powered tutoring platform built with a containerized Next.js frontend, Node.js/Express backend, and MongoDB database.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture](#2-architecture)
3. [Project Structure](#3-project-structure)
4. [Getting Started](#4-getting-started)
5. [Environment Variables](#5-environment-variables)
6. [Docker & Container Setup](#6-docker--container-setup)
7. [Backend](#7-backend)
   - [Entry Points](#71-entry-points)
   - [API Routes](#72-api-routes)
   - [Controllers](#73-controllers)
   - [Data Models](#74-data-models)
   - [Middleware](#75-middleware)
   - [Services](#76-services)
   - [Validators](#77-validators)
   - [Utilities](#78-utilities)
8. [Frontend](#8-frontend)
   - [Pages](#81-pages)
   - [Components](#82-components)
   - [Hooks](#83-hooks)
   - [API Layer (lib/api.js)](#84-api-layer-libapiis)
9. [Authentication Flow](#9-authentication-flow)
10. [Chat Flow](#10-chat-flow)
11. [Dashboard & Analytics](#11-dashboard--analytics)
12. [Testing](#12-testing)
13. [Development Modes](#13-development-modes)
14. [Troubleshooting](#14-troubleshooting)
15. [Security Notes](#15-security-notes)

---

## 1. Project Overview

BrainBytes is a web-based AI tutoring platform targeted at students. It provides a conversational chat interface backed by a rule-based AI engine covering Math, Science, History, and General topics — with a focus on the Philippine curriculum. User sessions, chat history, and analytics are all persisted in MongoDB.

**Key capabilities:**
- User registration and JWT-authenticated sessions
- AI-powered chat with subject detection, sentiment analysis, and follow-up awareness
- Math expression evaluation and unit/currency conversions
- Per-user chat session isolation and history
- Dashboard with KPIs: questions asked, sessions, study time, streaks, subject breakdown
- Fully containerized via Docker Compose

---

## 2. Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Docker Network                       │
│                                                             │
│   ┌─────────────┐     HTTP      ┌─────────────┐             │
│   │  Frontend   │ ─────────── ▶│   Backend   │             │
│   │  Next.js    │  :3000        │  Express    │             │
│   │  Port 8080  │               │  Port 3000  │             │
│   └─────────────┘               └──────┬──────┘             │
│                                        │ Mongoose           │
│                                        ▼                    │
│                                 ┌─────────────┐             │
│                                 │   MongoDB   │             │
│                                 │  Port 27017 │             │
│                                 └─────────────┘             │
└─────────────────────────────────────────────────────────────┘
```

| Container  | Technology    | Internal Port | External Port |
|------------|---------------|:-------------:|:-------------:|
| `frontend` | Next.js 13+   | 3000          | **8080**      |
| `backend`  | Node/Express  | 3000          | **3000**      |
| `mongo`    | MongoDB 7     | 27017         | 27017 (dev)   |

All inter-container communication happens over Docker's internal network. MongoDB is not publicly exposed in production.

---

## 3. Project Structure

```
brainbytes/
├── docker-compose.yml
├── .env                         # Root-level env (HUGGINGFACE_TOKEN, etc.)
│
├── backend/
│   ├── server.js                # Process entry: connects DB, starts HTTP server
│   ├── app.js                   # Express app: middleware, routes, error handler
│   ├── Dockerfile
│   ├── package.json
│   ├── .env                     # Backend env (PORT, MONGO_URI, JWT_SECRET)
│   │
│   ├── config/
│   │   └── db.js                # Mongoose connection helper
│   │
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── chat.controller.js
│   │   ├── dashboard.controller.js
│   │   ├── learningMaterial.controller.js
│   │   └── user.controller.js
│   │
│   ├── middleware/
│   │   ├── auth.middleware.js       # JWT verification, attaches req.user
│   │   ├── error.middleware.js      # Global error handler
│   │   ├── rateLimiter.middleware.js
│   │   └── validation.middleware.js # express-validator error formatter
│   │
│   ├── models/
│   │   ├── user.model.js
│   │   ├── message.model.js
│   │   ├── session.model.js
│   │   ├── learningMaterial.model.js
│   │   └── dashboard.model.js       # Data-access layer, not a Mongoose schema
│   │
│   ├── routes/
│   │   ├── auth.route.js
│   │   ├── chat.route.js
│   │   ├── dashboard.route.js
│   │   ├── learningMaterial.route.js
│   │   └── user.route.js
│   │
│   ├── services/
│   │   ├── ai.service.js        # Rule-based AI engine
│   │   ├── context.service.js
│   │   ├── sentiment.service.js
│   │   └── suggestion.service.js
│   │
│   ├── utils/
│   │   ├── detectQuestionType.js
│   │   ├── detectSubject.js
│   │   ├── formatAIResponse.js
│   │   ├── generateSessionId.js
│   │   └── pagination.js
│   │
│   ├── validators/
│   │   ├── auth.validator.js
│   │   ├── chat.validator.js
│   │   └── user.validator.js
│   │
│   └── tests/
│       ├── auth.test.js
│       ├── chat.test.js
│       ├── health.test.js
│       ├── message.test.js
│       └── setup.js
│
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── next.config.js
    │
    ├── pages/
    │   ├── _app.js              # Global layout: Navbar + global CSS
    │   ├── index.js             # Landing page
    │   ├── login.js
    │   ├── register.js
    │   ├── chat.js              # Main chat interface
    │   ├── dashboard.js         # Analytics & stats
    │   └── profile.js
    │
    ├── components/
    │   ├── ChatBox.js
    │   └── Navbar.js
    │
    ├── hooks/
    │   ├── useAuth.js
    │   ├── useChat.js
    │   └── useLocalStorage.js
    │
    ├── lib/
    │   ├── api.js               # Axios instance, auth helpers, API wrappers
    │   └── useRequireAuth.js    # Redirect guard for protected pages
    │
    └── styles/
        └── globals.css
```

---

## 4. Getting Started

### Prerequisites

| Tool           | Minimum Version |
|----------------|-----------------|
| Docker Desktop | 4.0.0           |
| Docker Compose | 2.0.0           |
| Git            | 2.25.0          |
| Node.js        | 16 (local dev only) |

### Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/your-username/brainbytes.git
cd brainbytes

# 2. Configure environment
cp .env.example .env
# Edit .env with your values

# 3. Build and start all containers
docker-compose up -d

# 4. Verify containers are running
docker-compose ps

# 5. Open in browser
# Frontend:  http://localhost:8080
# Backend:   http://localhost:3000
# API health: http://localhost:3000/api/health
```

### Useful Commands

```bash
# View logs (all services)
docker-compose logs -f

# View logs (specific service)
docker-compose logs -f backend

# Rebuild after code changes
docker-compose build && docker-compose up -d

# Stop all containers
docker-compose down

# Stop and wipe all data (including MongoDB volume)
docker-compose down -v
```

---

## 5. Environment Variables

### Root `.env`

| Variable            | Description                          | Example                        |
|---------------------|--------------------------------------|--------------------------------|
| `HUGGINGFACE_TOKEN` | HuggingFace API token (future use)   | `hf_xxxxxxxxxxxx`              |

### `backend/.env`

| Variable      | Description                     | Default                                   |
|---------------|---------------------------------|-------------------------------------------|
| `PORT`        | Express server port             | `3000`                                    |
| `MONGO_URI`   | MongoDB connection string       | `mongodb://mongo:27017/brainbytes`        |
| `JWT_SECRET`  | Secret key for signing JWTs     | *(change this in production!)*            |

> **Security:** The `.env` files included in the repo contain placeholder/development values. **Always rotate `JWT_SECRET` before deploying to production.**

---

## 6. Docker & Container Setup

### `docker-compose.yml` Overview

```yaml
services:
  frontend:   # Next.js, port 8080:3000, hot-reload via volume mount
  backend:    # Express, port 3000:3000, depends on mongo
  mongo:      # MongoDB 7, persistent volume mongo-data

volumes:
  mongo-data:  # Named volume for MongoDB persistence
```

**Container startup order:** `mongo` → `backend` → `frontend` (enforced by `depends_on`).

### Dockerfiles

**`backend/Dockerfile`** — production-style:
```dockerfile
FROM node:20-alpine
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "start"]       # runs node server.js
```

**`frontend/Dockerfile`** — development-style:
```dockerfile
FROM node:20-alpine
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev"]  # runs next dev with hot reload
```

---

## 7. Backend

### 7.1 Entry Points

**`server.js`** — The process entry point. Calls `connectDB()` to establish the MongoDB connection, then starts the HTTP server.

**`app.js`** — The Express application factory. Registers:
- `cors()` — allows cross-origin requests from the frontend
- `express.json()` — parses JSON request bodies
- `rateLimiter` — global rate limiting (see §7.5)
- All API route groups
- Global error handler middleware

### 7.2 API Routes

All routes are prefixed with `/api`.

#### Auth — `/api/auth`
| Method | Path        | Auth | Description               |
|--------|-------------|:----:|---------------------------|
| POST   | `/register` | ❌   | Create a new user account |
| POST   | `/login`    | ❌   | Login and receive JWT      |

#### Chat — `/api/chat`
| Method | Path                  | Auth | Description                              |
|--------|-----------------------|:----:|------------------------------------------|
| POST   | `/send`               | ✅   | Send a message, get an AI response       |
| GET    | `/history/:sessionId` | ✅   | Fetch paginated messages for a session   |
| GET    | `/sessions`           | ✅   | List all chat sessions for current user  |

#### Users — `/api/users`
| Method | Path       | Auth | Description              |
|--------|------------|:----:|--------------------------|
| GET    | `/profile` | ✅   | Get authenticated user's profile |
| PUT    | `/profile` | ✅   | Update name, preferred subjects  |

#### Dashboard — `/api/dashboard`
| Method | Path     | Auth | Description                     |
|--------|----------|:----:|---------------------------------|
| GET    | `/stats` | ✅   | Get analytics KPIs for the user |

#### Learning Materials — `/api/materials`
| Method | Path   | Auth | Description                      |
|--------|--------|:----:|----------------------------------|
| POST   | `/`    | ❌   | Create a learning material entry |
| GET    | `/`    | ❌   | List all learning materials       |
| GET    | `/:id` | ❌   | Get a single learning material   |

#### System
| Method | Path          | Auth | Description         |
|--------|---------------|:----:|---------------------|
| GET    | `/`           | ❌   | Welcome message     |
| GET    | `/api/health` | ❌   | Health check        |

### 7.3 Controllers

**`auth.controller.js`**
- `register(req, res)` — Creates a user, hashes password (via pre-save hook), returns JWT + user object.
- `login(req, res)` — Finds user by email, verifies password with `bcrypt.compare`, returns JWT.
- `generateToken(userId)` — Signs a JWT with 7-day expiry using `JWT_SECRET`.

**`chat.controller.js`**
- `sendMessage(req, res)` — Core chat handler. Validates session ownership, saves the user message, calls `aiService.generateResponse()`, saves the AI reply, and upserts the session record.
- `getChatHistory(req, res)` — Returns paginated messages for a session, enforcing that the session belongs to `req.user`.
- `getUserSessions(req, res)` — Returns all sessions owned by `req.user`, sorted by `lastActivity`.

**`dashboard.controller.js`**
- `getStats(req, res)` — Delegates to `dashboardModel.getStatsForUser(req.user._id)` and returns the result.

**`user.controller.js`**
- `getProfile(req, res)` — Returns the authenticated user (password excluded).
- `updateProfile(req, res)` — Updates `name` and `preferredSubjects`.

**`learningMaterial.controller.js`**
- `createLearningMaterial`, `getLearningMaterials`, `getLearningMaterialById` — Standard CRUD operations against the `LearningMaterial` collection.

### 7.4 Data Models

#### `User`
| Field               | Type       | Notes                                     |
|---------------------|------------|-------------------------------------------|
| `name`              | String     | Required, trimmed                         |
| `email`             | String     | Required, unique, lowercase               |
| `password`          | String     | Bcrypt-hashed via pre-save hook           |
| `preferredSubjects` | [String]   | Enum: `Math`, `Science`, `History`, `General` |
| `role`              | String     | Enum: `user`, `admin`. Default: `user`    |
| `isGuest`           | Boolean    | Default: `false`                          |

Instance method: `comparePassword(plain)` — returns `true` if the plain password matches the stored hash.

#### `Message`
| Field          | Type     | Notes                                               |
|----------------|----------|-----------------------------------------------------|
| `text`         | String   | Required                                            |
| `sender`       | String   | Enum: `user`, `ai`                                  |
| `sessionId`    | String   | Indexed                                             |
| `userId`       | ObjectId | Ref: `User`                                         |
| `category`     | String   | Enum: `Math`, `Science`, `History`, `General`       |
| `questionType` | String   | Enum: `Definition`, `Explanation`, `Example`, `General` |
| `sentiment`    | String   | Enum: `Positive`, `Neutral`, `Confused`, `Frustrated` |
| `read`         | Boolean  | Default: `false`                                    |

Compound index on `{ sessionId: 1, createdAt: 1 }` for efficient history queries.

#### `Session`
| Field          | Type     | Notes                                              |
|----------------|----------|----------------------------------------------------|
| `sessionId`    | String   | Unique, required                                   |
| `userId`       | ObjectId | Ref: `User`                                        |
| `title`        | String   | Auto-set from first message. Default: `New Chat Session` |
| `subject`      | String   | Enum: `Math`, `Science`, `History`, `General`      |
| `lastActivity` | Date     | Updated on each message                            |

#### `LearningMaterial`
| Field           | Type     | Notes                                      |
|-----------------|----------|--------------------------------------------|
| `subject`       | String   | Required. Enum: `Math`, `Science`, `History`, `General` |
| `topic`         | String   | Required                                   |
| `content`       | String   | Required                                   |
| `difficultyLevel` | String | Enum: `Beginner`, `Intermediate`, `Advanced` |
| `tags`          | [String] |                                            |

#### `dashboard.model.js` (Data-Access Layer)

Not a Mongoose schema — this is a query/aggregation module. Exports `getStatsForUser(userId)` which returns:

```js
{
  kpis: {
    totalQuestions,     // total user messages sent
    sessions,           // number of distinct sessions
    favoriteSubject,    // subject with most messages
    favoriteCount,      // message count for favorite subject
    streak,             // consecutive active days (UTC)
    topicsExplored,     // distinct categories used
    minutesStudiedToday,
    minutesStudiedTotal
  },
  weekly: [{ key, label, count }],  // 7-day message histogram
  subjectCounts:   { Math: N, ... },
  sentimentCounts: { Positive: N, ... }
}
```

**Study time calculation:** Instead of a flat "+2 min per message", it measures real elapsed time between consecutive messages. Gaps over 5 minutes (configurable `IDLE_THRESHOLD_MIN`) are treated as idle and contribute only 0.5 min (`SINGLE_MESSAGE_MIN`).

### 7.5 Middleware

**`auth.middleware.js`**
Extracts the `Bearer <token>` from the `Authorization` header, verifies it with `jwt.verify`, fetches the user from the DB (excluding the password), and attaches it to `req.user`. Returns `401` if the token is missing, invalid, or the user no longer exists.

**`rateLimiter.middleware.js`**
Uses `express-rate-limit`. Allows **1000 requests per 15-minute window** per IP. Responds with `429` and a JSON error on violation.

**`error.middleware.js`**
Global Express error handler (4-argument signature). Logs the stack trace and returns `{ success: false, message }` with the appropriate status code (defaults to `500`).

**`validation.middleware.js`**
Reads `express-validator` results from the request. If any validation errors exist, it returns `400` with the first error message. Otherwise it calls `next()`.

### 7.6 Services

**`ai.service.js`** — The core AI engine. Self-contained, no external API required.

Public interface:
```js
generateResponse(question, previousMessages)
// Returns: { subject, questionType, sentiment, response, suggestions }
```

Features:
- **Knowledge base** — Curated Q&A entries per subject (Math, Science, History, General), including Philippine history content.
- **Math expression parser** — Evaluates arithmetic expressions including parentheses, decimals, and operators (`+`, `-`, `*`, `/`, `%`, `**`).
- **Unit & currency conversions** — e.g., `"convert 10 km to miles"`.
- **Fuzzy matching** — Normalizes punctuation and common phrasing variants (`"whats"`, `"tell me about"`) so minor typos still hit knowledge base entries.
- **Conversation memory** — Uses `previousMessages` to answer follow-ups like `"tell me more"` or `"give me another example"` by referencing the last topic discussed.
- **Sentiment-shaped responses** — Empathetic, varied opening phrases based on detected sentiment.

**`sentiment.service.js`** — Classifies message sentiment as `Positive`, `Neutral`, `Confused`, or `Frustrated` via keyword matching.

**`suggestion.service.js`** — Generates follow-up question suggestions based on the current topic and subject.

**`context.service.js`** — Provides context extraction helpers used by the AI engine.

### 7.7 Validators

Built with `express-validator`. Each returns an array of validation chain items used as route middleware.

| File                    | Exported validators                                              |
|-------------------------|------------------------------------------------------------------|
| `auth.validator.js`     | `registerValidator`, `loginValidator`                           |
| `chat.validator.js`     | `sendMessageValidator` (text 1–1000 chars), `historyValidator`  |
| `user.validator.js`     | `updateProfileValidator`                                        |

### 7.8 Utilities

| File                    | Purpose                                                         |
|-------------------------|-----------------------------------------------------------------|
| `detectSubject.js`      | Keyword-based subject classification (`Math`, `Science`, etc.) |
| `detectQuestionType.js` | Classifies question as `Definition`, `Explanation`, `Example`, or `General` |
| `formatAIResponse.js`   | Formats the AI's raw text for display                          |
| `generateSessionId.js`  | Generates a unique session ID string                           |
| `pagination.js`         | Builds `skip`/`limit` pagination parameters from query params  |

---

## 8. Frontend

Built with **Next.js** (Pages Router). Global layout is defined in `pages/_app.js` which wraps every page with the `<Navbar />` and the global stylesheet.

### 8.1 Pages

| Page          | Path         | Auth Required | Description                                  |
|---------------|--------------|:-------------:|----------------------------------------------|
| `index.js`    | `/`          | ❌            | Landing/home page                            |
| `login.js`    | `/login`     | ❌            | Login form                                   |
| `register.js` | `/register`  | ❌            | Registration form                            |
| `chat.js`     | `/chat`      | ✅            | Main AI chat interface                       |
| `dashboard.js`| `/dashboard` | ✅            | Analytics: KPIs, weekly chart, subject breakdown |
| `profile.js`  | `/profile`   | ✅            | View and update user profile                 |

Protected pages use `useRequireAuth` to redirect unauthenticated users to `/login`.

### 8.2 Components

**`ChatBox.js`** — The primary chat UI component. Renders the message thread, input field, and handles sending messages. Displays user and AI messages with distinct styling, timestamps, and auto-scrolls to the latest message.

**`Navbar.js`** — Persistent top navigation bar. Shows the app logo and navigation links. Conditionally renders auth links (login/register) or user menu (profile, logout) based on authentication state.

### 8.3 Hooks

**`useAuth.js`**
```js
const { user, loading, isAuthenticated, logout } = useAuth();
```
Loads the user profile on mount (via `getToken` + `getProfile`). Provides `isAuthenticated` boolean and a `logout` handler that clears auth state.

**`useChat.js`**
```js
const { messages, loading, sessionId, sendMessage } = useChat();
```
Manages local message state. Calls the backend `/api/chat/send` endpoint, appends both the user message and AI reply to the `messages` array, and tracks the `sessionId` returned by the server.

**`useLocalStorage.js`**
Generic hook for reading and writing to `localStorage` with a fallback default value. Used for storing local preferences (avatar, grade level, theme, etc.) that don't need to be persisted to the backend.

### 8.4 API Layer (`lib/api.js`)

Centralizes all HTTP communication with the backend. Sets up an Axios instance with the base URL (`NEXT_PUBLIC_API_URL`, defaulting to `http://localhost:3000`). Automatically injects the stored JWT token into every request via an Axios request interceptor.

Key exports:
- `saveAuth(token, user)` / `loadAuth()` / `clearAuth()` — JWT + user storage in `localStorage`
- `isAuthed()` — Returns `true` if a token exists
- `loadPrefs()` / `savePrefs(prefs)` — Local-only user preferences (avatar, grade level, theme, daily goal)

**`lib/useRequireAuth.js`** — A hook that checks for a valid token and redirects to `/login` if none is found. Used at the top of every protected page.

---

## 9. Authentication Flow

```
1. User submits login form
       │
       ▼
2. POST /api/auth/login
   - Validated by loginValidator
   - auth.controller: finds user, verifies bcrypt hash
   - Generates JWT (7-day expiry, signed with JWT_SECRET)
       │
       ▼
3. Frontend receives { token, user }
   - Stored in localStorage via saveAuth()
       │
       ▼
4. Subsequent requests include header:
   Authorization: Bearer <token>
       │
       ▼
5. authMiddleware:
   - Extracts token from header
   - jwt.verify() → decoded.id
   - User.findById(decoded.id) → attaches to req.user
       │
       ▼
6. Controller handles the request with req.user available
```

---

## 10. Chat Flow

```
1. User types a message → handleSendMessage(text)
       │
       ▼
2. POST /api/chat/send  { text, sessionId }
   - authMiddleware attaches req.user
   - Validates session ownership (or creates new session)
       │
       ▼
3. chat.controller:
   - Fetches previous messages for context
   - Saves user message to DB (stamped with userId)
       │
       ▼
4. aiService.generateResponse(text, previousMessages)
   - detectSubject() → Math / Science / History / General
   - detectQuestionType() → Definition / Explanation / Example
   - sentimentService → Positive / Neutral / Confused / Frustrated
   - Checks for math expression → evaluates if found
   - Checks for unit/currency conversion
   - Knowledge base lookup (with fuzzy matching)
   - Conversation memory for follow-up questions
   - Returns { subject, questionType, sentiment, response, suggestions }
       │
       ▼
5. AI reply saved to DB (stamped with userId, category, etc.)
   Session record upserted (title set from first message)
       │
       ▼
6. Response returned to frontend:
   { sessionId, userMessage, aiMessage }
       │
       ▼
7. useChat hook appends both messages to local state
   ChatBox renders the updated thread
```

---

## 11. Dashboard & Analytics

`GET /api/dashboard/stats` returns a rich stats object for the authenticated user:

**KPIs**
- `totalQuestions` — Total messages sent by the user
- `sessions` — Number of distinct chat sessions
- `favoriteSubject` + `favoriteCount` — Most-asked subject
- `streak` — Consecutive days with at least one message (UTC)
- `topicsExplored` — Number of distinct subject categories used
- `minutesStudiedToday` — Study time for current UTC day
- `minutesStudiedTotal` — All-time study time

**Charts**
- `weekly` — 7-day message count histogram (oldest → newest)
- `subjectCounts` — Message count per subject
- `sentimentCounts` — Message count per sentiment

**Study time accuracy:** The dashboard uses an elapsed-time algorithm rather than a fixed "minutes per message" model. Consecutive messages within a 5-minute idle threshold accumulate real time; gaps beyond that threshold contribute only 30 seconds, preventing idle time from inflating study stats.

---

## 12. Testing

Tests are located in `backend/tests/` and use **Jest** + **Supertest**.

```bash
# Run all backend tests inside Docker
docker-compose run backend npm test

# Run locally
cd backend && npm test
```

| Test File         | Coverage                                      |
|-------------------|-----------------------------------------------|
| `health.test.js`  | `GET /api/health` returns 200                 |
| `auth.test.js`    | Register and login endpoints                  |
| `chat.test.js`    | Send message and history endpoints            |
| `message.test.js` | Message model validation                      |
| `setup.js`        | Jest global setup (test DB configuration)     |

The test environment (`NODE_ENV=test`) prevents `connectDB()` from calling `process.exit(1)` on connection failure, allowing tests to handle DB errors gracefully.

---

## 13. Development Modes

### Container-Based (Recommended for consistency)

```bash
docker-compose build
docker-compose up -d
docker-compose logs -f
```

### Hybrid (Faster iteration)

Run only MongoDB in Docker; run backend and frontend locally:

```bash
# Terminal 1 — Database
docker-compose up -d mongo

# Terminal 2 — Backend
cd backend && npm install && npm run dev

# Terminal 3 — Frontend
cd frontend && npm install && npm run dev
```

### Branch Strategy

| Branch                  | Purpose                                  |
|-------------------------|------------------------------------------|
| `main`                  | Production-ready, always deployable      |
| `development`           | Integration branch for team collaboration|
| `feature/<name>`        | Individual feature work                  |

---

## 14. Troubleshooting

### Containers won't start

| Symptom | Likely Cause | Fix |
|---------|-------------|-----|
| Port already in use | Another process on port 3000, 8080, or 27017 | Stop the conflicting process or change ports in `docker-compose.yml` |
| Permission denied | Docker socket permissions (Linux) | `sudo chmod 666 /var/run/docker.sock` |
| Containers exit immediately | Insufficient Docker resources | Increase CPU/RAM in Docker Desktop → Settings → Resources |

### Frontend can't reach the backend

1. Check `NEXT_PUBLIC_API_URL` is set correctly (should be `http://localhost:3000` for local dev).
2. Verify the backend container is running: `docker-compose ps`
3. Check backend logs: `docker-compose logs backend`

### Chat messages not saving

1. Check backend logs for MongoDB connection errors: `docker-compose logs backend`
2. Verify the `mongo` container is running and healthy.
3. Confirm `MONGO_URI` in `backend/.env` points to `mongodb://mongo:27017/brainbytes` (use service name `mongo`, not `localhost`, inside Docker).

### Data disappears after restart

Make sure `docker-compose down` is used (not `docker-compose down -v`). The `-v` flag deletes volumes including the MongoDB data volume.

To inspect data directly:
```bash
docker-compose exec mongo mongo
> use brainbytes
> db.messages.find().limit(5)
> db.sessions.find().limit(5)
```

### Inspect network issues

```bash
docker network inspect brainbytes-network
docker-compose ps
docker-compose restart
```

---

## 15. Security Notes

- **JWT Secret:** The default `JWT_SECRET` in `.env` (`brainbytes_secret_key`) is for development only. Use a long, random secret in production (e.g., `openssl rand -hex 64`).
- **Password hashing:** Passwords are hashed with `bcryptjs` using a salt factor of 10 before being stored. Plain passwords are never persisted.
- **Session isolation:** Every chat query is scoped to `req.user._id`. Users cannot read or write to each other's sessions.
- **Rate limiting:** The API enforces 1000 requests per 15-minute window per IP. Consider tightening this for production.
- **Input validation:** All user-facing inputs are validated with `express-validator` before reaching controllers.
- **MongoDB not publicly exposed:** The `mongo` container's port 27017 should only be mapped to localhost during development, not in production.
- **CORS:** Currently `cors()` is applied with no origin restrictions. Restrict this to your frontend domain in production.
