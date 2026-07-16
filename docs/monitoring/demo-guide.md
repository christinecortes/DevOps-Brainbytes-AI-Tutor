# Monitoring Demo Guide

This guide walks through a 10-15 minute demonstration of the BrainBytes monitoring system.

---

## Prerequisites

Make sure all containers are running before starting:

```powershell
docker-compose up -d
docker-compose ps
```

> **Docker Containers:** ![Alt text](screenshots/docker-containers.png)

All six services should show `Up`: frontend, backend, mongo, mongodb-exporter, prometheus, grafana.

---

## Demo Flow (10-15 minutes)

### 1. Show the Infrastructure (2 min)

Open `http://localhost:9090/targets` in the browser.

> **Prometheus Targets:** ![Alt text](screenshots/prometheus-targets.png)

Point out:
- `brainbytes-backend` — Prometheus is scraping the Express app at port 3001
- `mongodb-exporter` — Prometheus is scraping MongoDB stats at port 9216
- `prometheus` — Prometheus monitors itself

---

### 2. Open the Dashboard (2 min)

Open `http://localhost:3030` and log in with `admin` / `brainbytes123`.

Navigate to **Dashboards > BrainBytes Monitoring Dashboard**.

Point out the Container Status table at the top — all services should show `1` (up).

---

### 3. Generate Live Traffic (3 min)

Open a terminal and run:

```powershell
node monitoring/traffic-simulator.js
```

The simulator hits the backend every 2 seconds and generates a 404 every 10 ticks. Switch back to Grafana and watch the following panels update in real time:
- **Request Count** — line begins climbing
- **Response Time** — P50 and P95 lines appear
- **4xx Client Error Rate** — small spikes every 10 ticks from the intentional 404s
- **API Response Distribution (Heatmap)** — color blocks appear as requests accumulate

Leave the simulator running for the rest of the demo. Stop it with `Ctrl+C` when done.

---

### 4. Show the Metrics Source (2 min)

Open `http://localhost:3001/metrics` in the browser.

This is the raw Prometheus metrics endpoint exposed by the backend. Point out:
- `http_requests_total` — incrementing with each simulator tick
- `http_request_duration_seconds_bucket` — the histogram data behind the Response Time and Heatmap panels
- `nodejs_heap_size_used_bytes` — the value shown in the Memory Usage gauge

---

### 5. Show the Alert Rules (2 min)

In Grafana, go to **Alerting > Alert rules**.

Walk through the 4 configured rules:

| Alert | Fires when |
|-------|-----------|
| Backend Down | Backend is unreachable for 1 minute |
| MongoDB Down | MongoDB exporter is unreachable for 1 minute |
| High Error Rate | 5xx errors exceed 0.05/sec for 2 minutes |
| Slow P95 Response Time | P95 response time exceeds 2 seconds for 5 minutes |

Show that Backend Down and MongoDB Down are currently **Normal** (services are up).

---

### 6. Trigger a Test Alert (3 min)

To demonstrate alerting live:

1. In Grafana, go to **Alerting > Alert rules**
2. Click **Edit** on **Slow P95 Response Time**
3. Change the threshold from `2` to `0.001` (this will fire immediately since P95 is ~47ms)
4. Click **Save rule and exit**
5. Wait 1-2 minutes — the alert will change from Normal → Pending → Firing
6. Show the email notification received in the inbox
7. Edit the rule again and restore the threshold to `2`

---

## Customizing the Traffic Simulator

The simulator is at `monitoring/traffic-simulator.js`. Key values you can change:

| Variable | Default | Effect |
|----------|---------|--------|
| `setInterval` delay | `2000` ms | How often requests are sent — lower = more traffic |
| `count % 10` | every 10 ticks | How often a 404 is triggered — change `10` to `5` for more 4xx errors |

To use authenticated endpoints (dashboard stats, chat sessions, AI & UX metrics), register a test user first:

```powershell
Invoke-WebRequest -Uri "http://localhost:3001/api/auth/register" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"email":"test@test.com","password":"Password123!","name":"Test User"}'
```

Then restart the simulator — it will log in automatically, hit more endpoints, and send chat messages that populate `brainbytes_ai_response_time_seconds`, `brainbytes_questions_total`, `brainbytes_tutoring_sessions_total`, `brainbytes_active_sessions`, and `brainbytes_daily_active_users`.
