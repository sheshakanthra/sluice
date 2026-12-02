## Per-container CPU (docker stats)

66 samples while the swarm ran (207 s, about one per 3 s). Cores = docker CPU% / 100. Source: `docker-stats.csv.gz`, `loadtest/ci/cpu_summary.py`.

| container | samples | mean cores | p95 cores | max cores | last memory |
|---|---|---|---|---|---|
| caddy | 66 | 0.69 | 1.52 | 1.99 | 819.8MiB / 15.61GiB |
| rush (swarm) | 66 | 0.23 | 0.59 | 0.65 | 522.1MiB / 15.61GiB |
| api1 | 66 | 0.17 | 0.35 | 0.38 | 43.53MiB / 15.61GiB |
| api2 | 66 | 0.17 | 0.34 | 0.38 | 44.62MiB / 15.61GiB |
| api3 | 66 | 0.16 | 0.33 | 0.42 | 44.47MiB / 15.61GiB |
| postgres | 66 | 0.07 | 0.20 | 0.59 | 359.2MiB / 15.61GiB |
| redis | 66 | 0.06 | 0.25 | 0.38 | 16.09MiB / 15.61GiB |
| worker | 66 | 0.03 | 0.05 | 0.19 | 22.23MiB / 15.61GiB |
| mockpay | 66 | 0.03 | 0.07 | 0.15 | 17.65MiB / 15.61GiB |
| grafana | 66 | 0.01 | 0.03 | 0.04 | 291.8MiB / 15.61GiB |
| prometheus | 66 | 0.01 | 0.03 | 0.04 | 49.7MiB / 15.61GiB |
| **total** | 66 | 1.63 | 3.57 | 3.71 | |

