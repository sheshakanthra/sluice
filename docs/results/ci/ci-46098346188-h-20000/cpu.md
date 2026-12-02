## Per-container CPU (docker stats)

65 samples while the swarm ran (206 s, about one per 3 s). Cores = docker CPU% / 100. Source: `docker-stats.csv.gz`, `loadtest/ci/cpu_summary.py`.

| container | samples | mean cores | p95 cores | max cores | last memory |
|---|---|---|---|---|---|
| caddy | 65 | 0.74 | 1.41 | 1.69 | 437.9MiB / 15.61GiB |
| rush (swarm) | 65 | 0.23 | 0.61 | 0.92 | 387.6MiB / 15.61GiB |
| api1 | 65 | 0.19 | 0.39 | 0.46 | 44.89MiB / 15.61GiB |
| api2 | 65 | 0.19 | 0.39 | 0.45 | 41.66MiB / 15.61GiB |
| api3 | 65 | 0.19 | 0.38 | 0.44 | 43.15MiB / 15.61GiB |
| postgres | 65 | 0.09 | 0.21 | 0.97 | 499.5MiB / 15.61GiB |
| redis | 65 | 0.06 | 0.26 | 0.42 | 14.46MiB / 15.61GiB |
| worker | 65 | 0.04 | 0.07 | 0.27 | 23.1MiB / 15.61GiB |
| mockpay | 65 | 0.04 | 0.06 | 0.29 | 21.88MiB / 15.61GiB |
| grafana | 65 | 0.01 | 0.04 | 0.05 | 299.4MiB / 15.61GiB |
| prometheus | 65 | 0.01 | 0.04 | 0.06 | 48.57MiB / 15.61GiB |
| **total** | 65 | 1.80 | 3.54 | 3.97 | |

