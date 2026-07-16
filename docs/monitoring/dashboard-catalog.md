# Dashboard Catalog

## Brainbytes System Infrastructure Dashboard

**URL:** `http://localhost:3030`
**Refresh rate:** 30 seconds
**Default time range:** Last 24 hours
**Target audience:** Developers monitoring the health and performance of the BrainBytes application during development and demos.

> **Full Dashboard:** ![Alt text](screenshots/system-infrastructure-dashboard.png)

---

### Panels

| # | Panel | Type | What It Shows |
|---|-------|------|---------------|
| 1 | Container Status | Table | Live up/down status of backend, MongoDB exporter, and Prometheus (1 = up, 0 = down) |
| 2 | Request Count | Time series | Number of HTTP requests received by the backend per second over time |
| 3 | Error Rate (5xx) | Time series | Rate of server-side errors per second — should be 0 during normal operation |
| 4 | Response Time | Time series | P50 (median) and P95 response times — shows how fast the backend is responding |
| 5 | API Response Distribution | Heatmap | Distribution of response times across all requests — reveals where most requests fall |
| 6 | Memory Usage | Gauge | Current Node.js heap memory used — shows how much RAM the backend is consuming |
| 7 | CPU Usage | Time series | Backend CPU usage as a percentage over time |
| 8 | Event Loop Lag | Time series | Node.js event loop delay in milliseconds — high values mean the server is overloaded |
| 9 | MongoDB Connections | Time series | Number of active MongoDB connections — should be low and stable |
| 10 | 4xx Client Error Rate | Time series | Rate of client-side errors (bad requests, unauthorized, not found) per second |

### Layout

Panels are arranged top-to-bottom by priority — the most critical health indicators are at the top, and performance details are at the bottom.

- **Row 1:** Container Status · CPU Usage · Memory Usage · Error Rate (5xx) — answers "is everything up and are there errors?"
- **Row 2:** Request Count · Response Time — answers "how much traffic and how fast?"
- **Row 3:** 4xx Client Error Rate · Event Loop Lag — answers "are clients hitting errors and is the server keeping up?"
- **Row 4:** MongoDB Connections · API Response Distribution (Heatmap) — database health and request timing breakdown

---

## Brainbytes AI & User Experience Dashboard

**URL:** `http://localhost:3030`
**Refresh rate:** 5 seconds
**Default time range:** Last 15 minutes
**Target audience:** Developers and product-focused stakeholders monitoring AI performance and platform usage for the BrainBytes tutoring platform.

> **Full Dashboard:** ![Alt text](screenshots/ai-ux-dashboard.png)

---

### Panels

| # | Panel | Type | What It Shows |
|---|-------|------|---------------|
| 1 | Daily Active Users | Stat | Distinct users with session activity in the last 24 hours |
| 2 | Active Sessions | Stat | Number of sessions with activity in the last 5 minutes |
| 3 | Questions per Session | Stat | Cumulative average questions asked per tutoring session (all-time) |
| 4 | AI Response Time | Time series | Average and P95 time to generate a tutoring response (knowledge base lookup or Groq call) |

### Layout

- **Row 1:** Daily Active Users · Active Sessions · Questions per Session — answers "how many people are using BrainBytes and how engaged are they?"
- **Row 2:** AI Response Time — shown full-width since it's the platform's core performance metric
