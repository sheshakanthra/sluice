## Per-container CPU (docker stats)

75 samples while the swarm ran (233 s, about one per 3 s). Cores = docker CPU% / 100. Source: `docker-stats.csv.gz`, `loadtest/ci/cpu_summary.py`.

| container | samples | mean cores | p95 cores | max cores | last memory |
|---|---|---|---|---|---|
| caddy | 75 | 0.58 | 1.10 | 1.37 | 386MiB / 15.61GiB |
| rush (swarm) | 75 | 0.18 | 0.42 | 0.66 | 311.8MiB / 15.61GiB |
| api1 | 75 | 0.15 | 0.37 | 0.42 | 33.16MiB / 15.61GiB |
| api3 | 75 | 0.15 | 0.36 | 0.42 | 34.59MiB / 15.61GiB |
| api2 | 75 | 0.15 | 0.36 | 0.40 | 32.81MiB / 15.61GiB |
| postgres | 75 | 0.07 | 0.19 | 0.91 | 498.1MiB / 15.61GiB |
| redis | 75 | 0.05 | 0.32 | 0.40 | 14.52MiB / 15.61GiB |
| worker | 75 | 0.03 | 0.07 | 0.21 | 22.77MiB / 15.61GiB |
| mockpay | 75 | 0.03 | 0.05 | 0.18 | 24.29MiB / 15.61GiB |
| grafana | 75 | 0.01 | 0.04 | 0.04 | 254MiB / 15.61GiB |
| prometheus | 75 | 0.01 | 0.03 | 0.04 | 48.46MiB / 15.61GiB |
| **total** | 75 | 1.43 | 3.47 | 3.75 | |

