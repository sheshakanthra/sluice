## Per-container CPU (docker stats)

86 samples while the swarm ran (264 s, about one per 3 s). Cores = docker CPU% / 100. Source: `docker-stats.csv.gz`, `loadtest/ci/cpu_summary.py`.

| container | samples | mean cores | p95 cores | max cores | last memory |
|---|---|---|---|---|---|
| caddy | 86 | 0.70 | 1.25 | 1.56 | 801MiB / 15.33GiB |
| rush (swarm) | 86 | 0.20 | 0.41 | 0.67 | 477.2MiB / 15.33GiB |
| api3 | 86 | 0.17 | 0.36 | 0.44 | 37.83MiB / 15.33GiB |
| api1 | 86 | 0.17 | 0.35 | 0.45 | 37.14MiB / 15.33GiB |
| api2 | 86 | 0.17 | 0.32 | 0.47 | 38.41MiB / 15.33GiB |
| postgres | 86 | 0.06 | 0.08 | 0.95 | 431.1MiB / 15.33GiB |
| redis | 86 | 0.04 | 0.31 | 0.36 | 17.33MiB / 15.33GiB |
| worker | 86 | 0.03 | 0.04 | 0.21 | 22.97MiB / 15.33GiB |
| mockpay | 86 | 0.02 | 0.03 | 0.24 | 21.18MiB / 15.33GiB |
| grafana | 86 | 0.01 | 0.03 | 0.08 | 253.4MiB / 15.33GiB |
| prometheus | 86 | 0.01 | 0.03 | 0.03 | 49.59MiB / 15.33GiB |
| **total** | 86 | 1.58 | 3.29 | 3.70 | |

