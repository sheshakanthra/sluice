## Per-container CPU (docker stats)

95 samples while the swarm ran (297 s, about one per 3 s). Cores = docker CPU% / 100. Source: `docker-stats.csv.gz`, `loadtest/ci/cpu_summary.py`.

| container | samples | mean cores | p95 cores | max cores | last memory |
|---|---|---|---|---|---|
| rush (swarm) | 95 | 1.25 | 3.30 | 3.50 | 859.9MiB / 15.33GiB |
| caddy | 95 | 0.80 | 1.55 | 1.95 | 1.03GiB / 15.33GiB |
| api3 | 95 | 0.16 | 0.33 | 0.48 | 74.54MiB / 15.33GiB |
| api2 | 95 | 0.16 | 0.33 | 0.43 | 73.84MiB / 15.33GiB |
| api1 | 95 | 0.15 | 0.33 | 0.43 | 68.6MiB / 15.33GiB |
| redis | 95 | 0.06 | 0.17 | 0.41 | 20.25MiB / 15.33GiB |
| postgres | 95 | 0.05 | 0.14 | 0.27 | 313.6MiB / 15.33GiB |
| worker | 95 | 0.02 | 0.05 | 0.07 | 19.49MiB / 15.33GiB |
| mockpay | 95 | 0.02 | 0.05 | 0.08 | 14.22MiB / 15.33GiB |
| grafana | 95 | 0.01 | 0.03 | 0.05 | 251.5MiB / 15.33GiB |
| prometheus | 95 | 0.01 | 0.03 | 0.03 | 53.32MiB / 15.33GiB |
| **total** | 95 | 2.70 | 3.94 | 4.95 | |

