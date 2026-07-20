# Monitoring Architecture

## System Diagram

> **Architecure Diagram:** ![Alt text](screenshots/architecture-diagram-v2.png)

## Components

| Component | Image | Port | Role |
|-----------|-------|------|------|
| Backend | custom build | 3001 | Express API — exposes `/metrics` via prom-client |
| MongoDB | mongo:7 | 27017 | Database |
| MongoDB Exporter | percona/mongodb_exporter:0.40 | 9216 | Reads MongoDB stats and exposes them as Prometheus metrics |
| Prometheus | prom/prometheus:latest | 9090 | Scrapes and stores all metrics as time-series data |
| Grafana | grafana/grafana:latest | 3030 | Visualizes metrics from Prometheus; evaluates and sends alert emails |

## Data Flow

1. **Collection** — prom-client runs inside the backend and tracks every HTTP request (duration, count, status code). MongoDB Exporter connects to MongoDB and reads connection stats.
2. **Scraping** — Prometheus pulls metrics from `backend:3001/metrics` and `mongodb-exporter:9216` every 15 seconds.
3. **Pre-computation** — Prometheus evaluates the recording rules in `recording_rules.yml` every 15 seconds and stores the results as new metrics (e.g. `job:http_request_duration_p95:rate5m`). This means Grafana reads a pre-computed value instead of running an expensive query on every panel refresh.
4. **Storage** — Prometheus stores all raw metrics and pre-computed recording rule results as time-series data on disk, retained for 15 days.
5. **Visualization** — Grafana queries Prometheus using PromQL and renders the results into dashboard panels, refreshed every 30 seconds.
6. **Alerting** — Grafana evaluates alert rules on a set interval. When a condition is met for the pending period, Grafana sends an email via Gmail SMTP.

## Retention Policy

Prometheus is configured to keep 15 days of metric data (`--storage.tsdb.retention.time=15d` in docker-compose.yml). Data older than 15 days is automatically deleted.

## Security

- Grafana admin credentials and SMTP password are stored in `.env` (gitignored — never committed to GitHub).
- Grafana is accessible only on `localhost:3030` — it is not exposed to the internet.
- Prometheus is accessible only on `localhost:9090` — no authentication is required because it is local-only.
