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

No business-specific metrics (e.g. active sessions, questions answered) are currently instrumented. These could be added in future by defining a `Gauge` or `Counter` in `backend/metrics.js` and incrementing them in the relevant route handlers.
