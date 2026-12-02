## Per-container CPU (docker stats)

25 samples while the swarm ran (75 s, about one per 3 s). Cores = docker CPU% / 100. Source: `docker-stats.csv.gz`, `loadtest/ci/cpu_summary.py`.

| container | samples | mean cores | p95 cores | max cores | last memory |
|---|---|---|---|---|---|
| postgres | 25 | 0.18 | 1.25 | 1.61 | 496.7MiB / 15.61GiB |
| caddy | 25 | 0.16 | 0.58 | 1.17 | 652.6MiB / 15.61GiB |
| api1 | 25 | 0.08 | 0.39 | 0.47 | 70.83MiB / 15.61GiB |
| rush (swarm) | 25 | 0.07 | 0.32 | 0.37 | 144.7MiB / 15.61GiB |
| api2 | 25 | 0.07 | 0.37 | 0.40 | 61.52MiB / 15.61GiB |
| api3 | 25 | 0.07 | 0.37 | 0.44 | 65.45MiB / 15.61GiB |
| redis | 25 | 0.05 | 0.17 | 0.22 | 7.797MiB / 15.61GiB |
| mockpay | 25 | 0.04 | 0.22 | 0.24 | 26.84MiB / 15.61GiB |
| worker | 25 | 0.03 | 0.07 | 0.17 | 20.84MiB / 15.61GiB |
| prometheus | 25 | 0.01 | 0.03 | 0.04 | 40.88MiB / 15.61GiB |
| grafana | 25 | 0.01 | 0.03 | 0.04 | 291.7MiB / 15.61GiB |
| **total** | 25 | 0.78 | 3.73 | 3.76 | |

