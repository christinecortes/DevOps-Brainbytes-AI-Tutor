# Metrics Catalog

All metrics are collected from the BrainBytes backend using [prom-client](https://github.com/siimon/prom-client) and exposed at `http://localhost:3001/metrics`.

---

## System Metrics

These are collected automatically by prom-client's `collectDefaultMetrics()`. No custom code needed.

| Metric | Type | Description | Normal Range |
|--------|------|-------------|--------------|
| `nodejs_heap_size_used_bytes` | Gauge | Memory currently used by the Node.js heap | < 100MB |
| `process_cpu_seconds_total` | Counter | Total CPU time used by the Node.js process | Increases gradually |
| `nodejs_eventloop_lag_seconds` | Gauge | Delay between scheduling a task and it running | < 100ms |
| `nodejs_active_handles_total` | Gauge | Number of active I/O handles (sockets, timers) | Low and stable |
| `nodejs_active_requests_total` | Gauge | Number of active requests being processed | Spikes during traffic |

**High values indicate:**
- High heap → memory leak or under-resourced container
- High event loop lag → CPU-bound work blocking the event loop (e.g. heavy AI processing)
- Rising CPU → increased traffic or runaway process

---

## Application Metrics

These are defined in `backend/metrics.js` and recorded in the request middleware in `backend/app.js`.

| Metric | Type | Labels | Description |
|--------|------|--------|-------------|
| `http_requests_total` | Counter | `method`, `route`, `status_code` | Total number of HTTP requests received |
| `http_request_duration_seconds` | Histogram | `method`, `route`, `status_code` | How long each request took, bucketed by duration |

**Histogram buckets (seconds):** `0.05, 0.1, 0.3, 0.5, 1, 2, 5`

Each bucket counts how many requests finished within that time. This allows calculating percentiles (P50, P95) using PromQL.

**Labels explained:**
- `method` — HTTP verb (GET, POST, PUT, DELETE)
- `route` — the matched Express route path (e.g. `/api/chat/send`)
- `status_code` — HTTP response code (200, 401, 404, 500, etc.)

**High values indicate:**
- Rising `http_requests_total` with `status_code=~"5.."` → backend errors
- High `http_request_duration_seconds` P95 → slow responses, possibly from AI or DB queries

---

## Business Metrics

These are defined in `backend/metrics.js` and recorded in `backend/controllers/chat.controller.js`.

| Metric | Type | Description |
|--------|------|-------------|
| `brainbytes_ai_response_time_seconds` | Histogram | Time to generate a tutoring response (knowledge base lookup or Groq call), measured around `aiService.generateResponse()` |
| `brainbytes_questions_total` | Counter | Total questions sent by users, incremented once per successful `sendMessage` call |
| `brainbytes_tutoring_sessions_total` | Counter | Total new tutoring sessions created, incremented when a session document is first created |
| `brainbytes_active_sessions` | Gauge | Number of sessions with `lastActivity` in the last 5 minutes — computed on scrape via an async `collect()` query against MongoDB |
| `brainbytes_daily_active_users` | Gauge | Number of distinct `userId`s with session activity in the last 24 hours — computed on scrape via an async `collect()` query against MongoDB |

**Histogram buckets (seconds):** `0.1, 0.3, 0.5, 1, 2, 3, 5, 8`

**High values indicate:**
- High `brainbytes_ai_response_time_seconds` P95 → Groq API latency or knowledge base lookup inefficiency
- Flat `brainbytes_active_sessions` / `brainbytes_daily_active_users` near 0 → traffic simulator not exercising `/api/chat/send`, or genuine low usage
