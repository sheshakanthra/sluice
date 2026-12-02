## Per-container CPU (docker stats)

66 samples while the swarm ran (201 s, about one per 3 s). Cores = docker CPU% / 100. Source: `docker-stats.csv.gz`, `loadtest/ci/cpu_summary.py`.

| container | samples | mean cores | p95 cores | max cores | last memory |
|---|---|---|---|---|---|
| caddy | 66 | 0.64 | 1.29 | 1.45 | 573.5MiB / 15.33GiB |
| rush (swarm) | 66 | 0.19 | 0.43 | 0.67 | 458.2MiB / 15.33GiB |
| api1 | 66 | 0.16 | 0.37 | 0.45 | 40.96MiB / 15.33GiB |
| api2 | 66 | 0.16 | 0.38 | 0.42 | 40.92MiB / 15.33GiB |
| api3 | 66 | 0.16 | 0.37 | 0.44 | 39.71MiB / 15.33GiB |
| postgres | 66 | 0.07 | 0.10 | 1.10 | 488.7MiB / 15.33GiB |
| redis | 66 | 0.05 | 0.32 | 0.38 | 17.71MiB / 15.33GiB |
| worker | 66 | 0.03 | 0.04 | 0.20 | 21.14MiB / 15.33GiB |
| mockpay | 66 | 0.02 | 0.04 | 0.26 | 21MiB / 15.33GiB |
| grafana | 66 | 0.01 | 0.03 | 0.03 | 257.8MiB / 15.33GiB |
| prometheus | 66 | 0.01 | 0.03 | 0.03 | 47.64MiB / 15.33GiB |
| **total** | 66 | 1.50 | 3.46 | 3.60 | |

