## Per-container CPU (docker stats)

26 samples while the swarm ran (79 s, about one per 3 s). Cores = docker CPU% / 100. Source: `docker-stats.csv.gz`, `loadtest/ci/cpu_summary.py`.

| container | samples | mean cores | p95 cores | max cores | last memory |
|---|---|---|---|---|---|
| caddy | 26 | 0.23 | 1.16 | 1.21 | 753.7MiB / 15.61GiB |
| postgres | 26 | 0.15 | 0.72 | 0.89 | 419.9MiB / 15.61GiB |
| rush (swarm) | 26 | 0.10 | 0.34 | 0.39 | 162.5MiB / 15.61GiB |
| api3 | 26 | 0.10 | 0.42 | 0.46 | 63.84MiB / 15.61GiB |
| api1 | 26 | 0.09 | 0.41 | 0.44 | 64.78MiB / 15.61GiB |
| api2 | 26 | 0.09 | 0.37 | 0.40 | 60.71MiB / 15.61GiB |
| redis | 26 | 0.05 | 0.15 | 0.16 | 7.473MiB / 15.61GiB |
| mockpay | 26 | 0.03 | 0.11 | 0.20 | 18.78MiB / 15.61GiB |
| worker | 26 | 0.03 | 0.06 | 0.07 | 18.68MiB / 15.61GiB |
| grafana | 26 | 0.01 | 0.03 | 0.03 | 295.8MiB / 15.61GiB |
| prometheus | 26 | 0.01 | 0.03 | 0.03 | 44.99MiB / 15.61GiB |
| **total** | 26 | 0.88 | 3.62 | 3.66 | |

