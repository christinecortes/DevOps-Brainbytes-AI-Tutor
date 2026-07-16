# BrainBytes Performance Guidelines

## Performance Baselines

These match the thresholds already enforced in [`monitoring/alerts.md`](monitoring/alerts.md), so a dashboard, an alert, and this document never disagree on what "healthy" means:

| Metric | Baseline | Source |
|--------|----------|--------|
| P95 Response Time | < 2 seconds | Slow P95 Response Time alert |
| Error Rate (5xx) | < 0.05 requests/sec | High Error Rate alert |
| AI Response Time | < 2 seconds (avg) | `brainbytes_ai_response_time_seconds`, see [`monitoring/metrics-catalog.md`](monitoring/metrics-catalog.md) |
| Memory Usage (backend) | < 100MB heap | `nodejs_heap_size_used_bytes`, see [`monitoring/metrics-catalog.md`](monitoring/metrics-catalog.md) |
| Event Loop Lag | < 100ms | `nodejs_eventloop_lag_seconds`, see [`monitoring/metrics-catalog.md`](monitoring/metrics-catalog.md) |
| Container Memory Limit | 512MB per service | `docker-compose.yml`, matches the Railway free-tier ceiling |

## Common Performance Issues and Solutions

### Slow API Response Times
- **Symptoms**: P95 response time exceeds 2 seconds (triggers the Slow P95 Response Time alert)
- **Potential Causes**:
  - Groq API latency (check `brainbytes_ai_response_time_seconds` — if this is high, the bottleneck is the AI call, not the backend)
  - MongoDB query inefficiency
  - Event loop blocked by synchronous work
- **Solutions**:
  - Compare the Response Time and Event Loop Lag panels on the `Brainbytes System Infrastructure Dashboard` — see the Slow P95 response procedure in [`monitoring/alerts.md`](monitoring/alerts.md)
  - Check MongoDB indexes on `Session` and `Message` (`backend/models/`)
  - Check Groq API status if AI Response Time is the dominant factor

### High Error Rates
- **Symptoms**: Error rate exceeds 0.05 requests/sec (triggers the High Error Rate alert)
- **Potential Causes**:
  - Backend or MongoDB unreachable
  - Missing or expired `GROQ_API_KEY`
  - Unhandled exceptions in a route handler
- **Solutions**: see the High Error Rate response procedure in [`monitoring/alerts.md`](monitoring/alerts.md)

### Resource Limit Pressure
- **Symptoms**: A container is OOM-killed or CPU-throttled
- **Potential Causes**: The 512MB/0.5 CPU limit in `docker-compose.yml` (mirrors Railway's free-tier ceiling) is undersized for current load
- **Solutions**: Check `docker stats` for the affected container; if it's consistently near the limit under normal traffic (not just load testing), raise the limit and re-evaluate against Railway's actual quota before deploying

## Load Testing

`monitoring/load-test.js` is a k6 script that simulates staged traffic (10 → 50 → 100 concurrent users) against real BrainBytes endpoints — login, then 3–5 chat questions per session with realistic think time between each.

### Running it

Start the stack first (`docker compose up -d backend mongo`), then run from the repository root.

**Docker, no local k6 install needed** (works the same in PowerShell, bash, or cmd — mounts the script instead of piping it through stdin, since `<` redirection isn't supported in PowerShell):

```powershell
# Quick smoke test (~1 minute) — do this before the full run
docker run --rm -e BASE_URL=http://host.docker.internal:3001 -v "${PWD}/monitoring:/scripts" grafana/k6 run --stage 10s:5,20s:5,10s:0 /scripts/load-test.js

# Full staged test (~26 minutes)
docker run --rm -e BASE_URL=http://host.docker.internal:3001 -v "${PWD}/monitoring:/scripts" grafana/k6 run /scripts/load-test.js
```

**Native k6 install** (`winget install k6 --source winget` on Windows):

```bash
k6 run monitoring/load-test.js
```

`setup()` registers the shared test account and logs in **once** for the whole run, handing the same token to every VU — not one login per VU or per iteration.

### Why the script authenticates once, not per VU

`backend/middleware/rateLimiter.middleware.js` applies two limiters:

| Limiter | Scope | Limit | Notes |
|---------|-------|-------|-------|
| `rateLimiter` | All routes except `/api/health` | 300 requests / 15 min / IP | General abuse protection — sized for one heavy chat session (~1 request every 3-10s), not an arbitrary round number |
| `authRateLimiter` | `/api/auth/login`, `/api/auth/register` | 10 requests / 15 min / IP | Brute-force protection; successful logins aren't counted, only failures |

Every k6 VU runs from the same machine and shares one IP, so if the script logged in per VU or per iteration, it would blow past the 10-request auth limit almost immediately at 50–100 VUs — and the test would end up measuring the rate limiter, not the backend. Authenticating once in `setup()` avoids that entirely, and also better reflects what the test is actually meant to measure: chat/AI performance under load, not the login endpoint.

Both limiters key on the client's real IP, which only works correctly in production because `backend/app.js` sets `app.set('trust proxy', 1)` — Railway sits behind a reverse proxy, so without this, every user in production would appear to share the proxy's IP and hit one shared rate-limit bucket. IP-based keying also means several concurrent users behind one shared IP (e.g. a school network) share the same 300-request bucket — acceptable for this app's scale, but worth knowing if usage ever grows into a classroom setting.

The general 300/15min limiter applies to `/api/chat/send` traffic, well below what even the 10-VU stage generates. At 50-100 concurrent VUs the script will exceed it — if those stages start showing a wall of `429`s instead of real latency data, either scale down the `stages` in `load-test.js`, temporarily raise `max` in `rateLimiter.middleware.js` for the duration of the test, or treat the `429`s as the rate limiter working as designed rather than a performance failure.

### Verified baseline run

A 3-VU, 20-second smoke run against the local stack (512MB/0.5 CPU per container) passed both thresholds cleanly:

- P95 response time: **469ms** (threshold: < 2000ms)
- Failed request rate: **0%** (threshold: < 5%)
- Only 1 login request for the entire run, confirming the shared-token setup works as intended

### Verified full-scale run (100 concurrent users)

A complete 26-minute staged run (10 → 50 → 100 VUs), with `rateLimiter`'s `max` temporarily raised so the rate limiter didn't interfere, passed both thresholds:

- P95 response time: **126ms** (threshold: < 2000ms)
- Failed request rate: **0.73%** (threshold: < 5%)
- 9,445 total requests, ~6 requests/sec sustained, 2,392 complete simulated tutoring sessions
- Reached the full 100 concurrent VU target with no visible performance degradation — average session duration stayed around 32 seconds throughout
- Backend resource usage stayed low the entire run: CPU never exceeded ~5%, memory stayed around 55MB (well under the 512MB container limit)
- The 0.73% failures showed no corresponding `5xx` in the backend's own request metrics and coincided with zero CPU/memory pressure — consistent with a small number of connection-level timeouts under peak concurrency (Docker's networking layer) rather than an application or database issue

## Performance Testing Procedures

1. Run a short smoke test (as above) after any backend change to confirm nothing regressed before a full staged run
2. Run the full staged load test before major releases, with the rate limiter caveat above accounted for
3. Watch the `Brainbytes System Infrastructure Dashboard` and `Brainbytes AI & User Experience Dashboard` live in Grafana during the run
4. Document any threshold breach here, including the root cause once found
