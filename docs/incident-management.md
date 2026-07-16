# Incident Management

This document covers the troubleshooting process and incident response procedures for the BrainBytes application. For alert-specific runbook steps (Backend Down, MongoDB Down, High Error Rate, Slow P95 Response Time), see [`monitoring/alerts.md`](monitoring/alerts.md).

---

## Troubleshooting Process

A structured approach to diagnosing any issue, regardless of symptom:

1. **Identify and isolate** — What are the symptoms? When did they start? Which component is affected (frontend, backend, MongoDB)? Can it be reproduced?
2. **Gather information** — Check the Grafana dashboards (`Brainbytes System Infrastructure Dashboard`, `Brainbytes AI & User Experience Dashboard`), run `docker compose logs <service> --tail 100`, and check recent commits or config changes on the affected service.
3. **Form hypotheses** — List possible causes, ordered by likelihood and impact. Consider both the obvious (service crashed) and the non-obvious (rate limit exhausted, expired API key, MongoDB connection pool saturated).
4. **Test hypotheses** — Investigate one at a time using targeted tools: `curl` against the affected endpoint, `docker exec -it <container> /bin/bash` or `mongosh` to inspect state directly, Prometheus queries against `/metrics` to confirm a metric's current value.
5. **Implement and verify the fix** — Apply the fix, confirm the symptom is gone (e.g. the Grafana panel or alert returns to normal), and check for side effects on other services.
6. **Document the resolution** — Record what happened using the post-incident review template below, and update `monitoring/alerts.md` if the incident reveals a gap in alerting.

---

## Incident Severity Classification

| Severity | Meaning | Example |
|----------|---------|---------|
| Sev1 — Critical | Entire application is unavailable | Backend or MongoDB is down; no one can use BrainBytes |
| Sev2 — Major | A core feature is broken but the app is otherwise usable | Chat messages fail to send; login is broken |
| Sev3 — Minor | A non-critical feature is degraded | Session rename fails; dashboard stats are slow to load |
| Sev4 — Cosmetic | No functional impact | UI misalignment, incorrect label text |

This maps to the alert severities already defined in [`monitoring/alerts.md`](monitoring/alerts.md): `critical` alerts (Backend Down, MongoDB Down, High Error Rate) correspond to Sev1–Sev2, and `warning` alerts (Slow P95 Response Time) correspond to Sev3.

---

## Incident Response

For a Sev1 or Sev2 incident:

1. Acknowledge the alert (Grafana email or dashboard) and start investigating using the troubleshooting process above.
2. Apply the relevant response procedure from `monitoring/alerts.md` if the incident matches a known alert.
3. Once resolved, confirm the triggering metric or dashboard panel has returned to normal before considering the incident closed.
4. Write a post-incident review using the template below.

---

## Post-Incident Review Template

```markdown
## Incident: <short title>

**Date:**
**Severity:** Sev1 / Sev2 / Sev3 / Sev4
**Duration:** <time from detection to resolution>

### What happened?


### Why did it happen? (root cause)


### How was it detected?


### How was it fixed?


### How can we prevent this from happening again?

```
