# Alert Rules

Alerts are configured in Grafana (Alerting > Alert rules) and send email notifications via Gmail SMTP to the BrainBytes Email contact point.

> **Alert Rules List:** ![Alt text](screenshots/alert-rules-list.png)

> **Alert Email Test:** ![Alt text](screenshots/alert-email.png)

---

## Severity Classification

| Severity | Meaning |
|----------|---------|
| `critical` | Service is down or errors are actively affecting users — respond immediately |
| `warning` | Performance is degrading — investigate before it becomes critical |

---

## Alert Rules

| Alert | Expression | Threshold | Pending Period | Severity |
|-------|-----------|-----------|----------------|----------|
| Backend Down | `up{job="brainbytes-backend"} == 0` | Service unreachable | 1 minute | critical |
| MongoDB Down | `up{job="mongodb-exporter"} == 0` | Service unreachable | 1 minute | critical |
| High Error Rate | `rate(http_requests_total{status_code=~"5.."}[5m]) > 0.05` | > 0.05 errors/sec | 2 minutes | critical |
| Slow P95 Response Time | `histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le)) > 2` | P95 > 2 seconds | 5 minutes | warning |

**Pending period** means the condition must be true for that entire duration before the alert fires. This prevents false alarms from momentary spikes.

---

## Response Procedures

### Backend Down
The backend container stopped or crashed and Prometheus can no longer scrape it.

1. Run `docker-compose ps` to check container status
2. Run `docker-compose logs backend --tail 50` to read the error
3. Run `docker-compose restart backend` to attempt recovery
4. If it keeps crashing, check for syntax errors or missing environment variables in `.env`

### MongoDB Down
The MongoDB Exporter stopped responding — MongoDB itself may be down or the exporter crashed.

1. Run `docker-compose ps mongo mongodb-exporter` to check both services
2. Run `docker-compose logs mongo --tail 50` to check for database errors
3. Run `docker-compose restart mongo mongodb-exporter` to recover
4. Verify MongoDB is reachable: `docker exec -it brainbytes-multi-container-mongo-1 mongosh`

### High Error Rate
The backend is returning 5xx errors to users at more than 0.05 requests/second (roughly 3 errors per minute).

1. Open Grafana and check the **Error Rate (5xx)** panel to see when errors started
2. Run `docker-compose logs backend --tail 100` to find the error messages
3. Common causes: database connection failure, missing API key (GROQ), unhandled exceptions
4. Fix the root cause and monitor the error rate panel until it returns to 0

### Slow P95 Response Time
95% of requests are taking longer than 2 seconds to respond.

1. Open Grafana and compare the **Response Time** and **Event Loop Lag** panels
2. If event loop lag is also high: something is blocking Node.js (heavy computation, slow AI response)
3. If only response time is high: likely slow database queries or external API (GROQ) latency
4. Check MongoDB performance and GROQ API status
5. Consider restarting the backend if lag persists with no obvious cause
