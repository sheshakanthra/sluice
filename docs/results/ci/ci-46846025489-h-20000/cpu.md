## Per-container CPU (docker stats)

69 samples while the swarm ran (221 s, about one per 3 s). Cores = docker CPU% / 100. Source: `docker-stats.csv.gz`, `loadtest/ci/cpu_summary.py`.

| container | samples | mean cores | p95 cores | max cores | last memory |
|---|---|---|---|---|---|
| caddy | 69 | 0.78 | 1.46 | 1.70 | 570MiB / 15.61GiB |
| rush (swarm) | 69 | 0.25 | 0.65 | 0.85 | 349.5MiB / 15.61GiB |
| api3 | 69 | 0.20 | 0.38 | 0.42 | 34.92MiB / 15.61GiB |
| api2 | 69 | 0.20 | 0.36 | 0.45 | 35.45MiB / 15.61GiB |
| api1 | 69 | 0.20 | 0.39 | 0.40 | 36.01MiB / 15.61GiB |
| postgres | 69 | 0.09 | 0.32 | 0.66 | 329.9MiB / 15.61GiB |
| redis | 69 | 0.07 | 0.28 | 0.41 | 13.24MiB / 15.61GiB |
| worker | 69 | 0.05 | 0.08 | 0.21 | 24.4MiB / 15.61GiB |
| mockpay | 69 | 0.04 | 0.10 | 0.21 | 19.41MiB / 15.61GiB |
| grafana | 69 | 0.02 | 0.05 | 0.09 | 285.8MiB / 15.61GiB |
| prometheus | 69 | 0.01 | 0.05 | 0.05 | 49.47MiB / 15.61GiB |
| **total** | 69 | 1.91 | 3.56 | 3.68 | |

