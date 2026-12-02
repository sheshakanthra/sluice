## Per-container CPU (docker stats)

66 samples while the swarm ran (203 s, about one per 3 s). Cores = docker CPU% / 100. Source: `docker-stats.csv.gz`, `loadtest/ci/cpu_summary.py`.

| container | samples | mean cores | p95 cores | max cores | last memory |
|---|---|---|---|---|---|
| caddy | 66 | 0.15 | 0.36 | 0.53 | 130.9MiB / 15.33GiB |
| rush (swarm) | 66 | 0.06 | 0.18 | 0.21 | 21.5MiB / 15.33GiB |
| postgres | 66 | 0.06 | 0.13 | 1.04 | 329.8MiB / 15.33GiB |
| api3 | 66 | 0.05 | 0.13 | 0.26 | 17.45MiB / 15.33GiB |
| api2 | 66 | 0.05 | 0.10 | 0.29 | 15.69MiB / 15.33GiB |
| api1 | 66 | 0.05 | 0.12 | 0.27 | 16.77MiB / 15.33GiB |
| redis | 66 | 0.03 | 0.10 | 0.13 | 9.297MiB / 15.33GiB |
| worker | 66 | 0.03 | 0.07 | 0.16 | 22.37MiB / 15.33GiB |
| mockpay | 66 | 0.02 | 0.04 | 0.26 | 20.97MiB / 15.33GiB |
| grafana | 66 | 0.01 | 0.03 | 0.03 | 255.5MiB / 15.33GiB |
| prometheus | 66 | 0.01 | 0.02 | 0.03 | 47.55MiB / 15.33GiB |
| **total** | 66 | 0.52 | 1.10 | 3.04 | |

