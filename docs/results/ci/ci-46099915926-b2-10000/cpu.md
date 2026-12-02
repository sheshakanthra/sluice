## Per-container CPU (docker stats)

26 samples while the swarm ran (80 s, about one per 3 s). Cores = docker CPU% / 100. Source: `docker-stats.csv.gz`, `loadtest/ci/cpu_summary.py`.

| container | samples | mean cores | p95 cores | max cores | last memory |
|---|---|---|---|---|---|
| caddy | 26 | 0.20 | 0.72 | 1.34 | 735.6MiB / 15.61GiB |
| postgres | 26 | 0.19 | 0.97 | 1.34 | 492.3MiB / 15.61GiB |
| rush (swarm) | 26 | 0.10 | 0.42 | 0.46 | 160.8MiB / 15.61GiB |
| api2 | 26 | 0.10 | 0.41 | 0.47 | 70.18MiB / 15.61GiB |
| api3 | 26 | 0.09 | 0.38 | 0.39 | 70.23MiB / 15.61GiB |
| api1 | 26 | 0.09 | 0.36 | 0.41 | 72.38MiB / 15.61GiB |
| redis | 26 | 0.06 | 0.19 | 0.20 | 8.387MiB / 15.61GiB |
| mockpay | 26 | 0.04 | 0.19 | 0.29 | 23.16MiB / 15.61GiB |
| worker | 26 | 0.04 | 0.10 | 0.15 | 23.3MiB / 15.61GiB |
| prometheus | 26 | 0.02 | 0.05 | 0.05 | 43.73MiB / 15.61GiB |
| grafana | 26 | 0.01 | 0.03 | 0.04 | 301.1MiB / 15.61GiB |
| **total** | 26 | 0.92 | 3.79 | 3.90 | |

