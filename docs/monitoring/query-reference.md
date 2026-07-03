# PromQL Query Reference

All queries below can be run in Prometheus at `http://localhost:9090` or are used directly in Grafana dashboard panels.

---

## 1. Total Request Rate (per second)

```promql
rate(http_requests_total[5m])
```

Shows how many requests per second the backend is receiving, averaged over the last 5 minutes. A flat line means steady traffic; a spike means a sudden surge in usage.

---

## 2. 5xx Error Rate

```promql
rate(http_requests_total{status_code=~"5.."}[5m])
```

Shows the rate of server-side errors per second. Any value above 0 means the backend is returning errors. A rate above 0.05 (3 errors/minute) triggers the High Error Rate alert.

---

## 3. 4xx Client Error Rate

```promql
rate(http_requests_total{status_code=~"4.."}[5m])
```

Shows the rate of client-side errors (bad requests, unauthorized, not found). High 4xx rates can indicate broken frontend requests or unauthorized access attempts.

---

## 4. P95 Response Time

```promql
histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))
```

Shows the 95th percentile response time — meaning 95% of requests finished faster than this value. If P95 exceeds 2 seconds, the Slow Response Time alert fires. This is a better indicator of user experience than averages.

---

## 5. P50 Response Time (Median)

```promql
histogram_quantile(0.50, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))
```

Shows the median response time — half of requests are faster, half are slower. Comparing P50 vs P95 reveals whether slowness affects all users or only some requests.

---

## 6. Memory Usage

```promql
nodejs_heap_size_used_bytes
```

Shows how much memory the backend's Node.js heap is currently using, in bytes. A steadily climbing value over time (without traffic increase) suggests a memory leak.

---

## 7. CPU Usage (%)

```promql
rate(process_cpu_seconds_total[5m]) * 100
```

Shows the backend's CPU usage as a percentage. Spikes during AI tutoring requests are expected. Sustained high CPU with no traffic increase suggests a problem.

---

## 8. Event Loop Lag

```promql
nodejs_eventloop_lag_seconds * 1000
```

Shows the Node.js event loop delay in milliseconds. Values under 100ms are normal. High lag means the event loop is blocked by slow synchronous operations, which causes all requests to slow down.

---

## 9. MongoDB Active Connections

```promql
mongodb_ss_connections{conn_type="current"}
```

Shows how many active connections MongoDB currently has. Abnormally high connections can indicate connection pool exhaustion or runaway queries.

---

## 10. Service Availability (Up/Down)

```promql
up{job=~"brainbytes-backend|mongodb-exporter|prometheus"}
```

Returns `1` if the service is reachable by Prometheus, `0` if it is down. Use this to confirm all three monitored services are running. A value of `0` for any job triggers a critical alert.

---

## How to Run a Query in Prometheus

1. Open `http://localhost:9090`
2. Paste any query above into the search bar
3. Click **Execute**
4. Switch between **Table** (current value) and **Graph** (over time) views

---

## Pre-computed Versions (Recording Rules)

The expensive queries above are pre-computed by Prometheus every 15 seconds and stored as new metrics. You can use these directly in Grafana instead of the full query — they return the same result but faster.

| Recording Rule | Replaces |
|----------------|---------|
| `job:http_requests:rate5m` | Query 1 — Total Request Rate |
| `job:http_request_errors_5xx:rate5m` | Query 2 — 5xx Error Rate |
| `job:http_request_errors_4xx:rate5m` | Query 3 — 4xx Client Error Rate |
| `job:http_request_duration_p95:rate5m` | Query 4 — P95 Response Time |
| `job:http_request_duration_p50:rate5m` | Query 5 — P50 Response Time |
| `job:process_cpu_usage_percent:rate5m` | Query 7 — CPU Usage |
| `job:nodejs_eventloop_lag_ms:avg` | Query 8 — Event Loop Lag |

> **Prometheus Rules:** ![Alt text](screenshots/prometheus-rules.png)