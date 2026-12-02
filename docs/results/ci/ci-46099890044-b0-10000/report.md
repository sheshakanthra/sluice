# Rush ci-46099890044-b0-10000 (scenario B0)

Commit `9bca062`, started 2026-11-28T02:51:12Z. Runner `github-actions-ubuntu-latest`: 4 CPUs, 15.6 GB RAM, go1.27.4, Postgres 18.7, Redis 8.10.3.

The swarm shares CPUs with the system under test, so these numbers are conservative.

## Config
| users | seats | event | conn | arrival | opens in | hold TTL | payment hold TTL | API replicas | direct |
|---|---|---|---|---|---|---|---|---|---|
| 10000 | 500 | rush-1128-025017 | dedicated | `pre=0.7:-10s..0s,post=0.3:0s..10s` | 30 s | 60 s | 90 s | 3 | true |

## Outcomes
| TICKET | SOLD_OUT | NO_SEAT | PAYMENT_FAILED | ABANDONED | **UNRESOLVED** | seats sold |
|---|---|---|---|---|---|---|
| 456 | 0 | 0 | 8724 | 820 | **0** | 0 |

## Load
| peak in system | requests | peak rps | mean rps | generator lag p99 |
|---|---|---|---|---|
| 8235 | 49773 | 5621 | 1508.3 | 10.9 ms |

## Timing (from T0 = 2026-11-28T02:51:42Z)
| first sale | sold out | drain |
|---|---|---|
| 3.8 s | n/a | 22.7 s |

## Latency (ms, client-side, from intended start)
| route | p50 | p95 | p99 | max | n |
|---|---|---|---|---|---|
| checkout | 433.2 | 1895.4 | 2293.8 | 5836.8 | 36271 |
| status | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| join | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| session | 1.3 | 1518.6 | 2109.4 | 2990.1 | 10457 |
| availability | 266.8 | 1150.0 | 2053.1 | 3045.4 | 3029 |
| hold | 366.1 | 1178.6 | 2005.0 | 3516.4 | 12669 |
| order | 516.9 | 2072.6 | 2631.7 | 3821.6 | 10726 |
| pay | 477.4 | 1889.3 | 2244.6 | 5836.8 | 12876 |
| payments | 501.8 | 1895.4 | 1978.4 | 1978.4 | 16 |
| confirm | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| leave | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## Errors and business answers
| error rate | 5xx | timeouts | transport | 409 | 422 | 429 |
|---|---|---|---|---|---|---|
| 14.3552% | 7145 | 0 | 0 | 671 | 0 | 0 |

## Generator self-check
| lag p99 | lag max | CPU cores max / mean (1 s samples) | goroutines max | /stats samples (failed) |
|---|---|---|---|---|
| 10.9 ms | 25.5 ms | 0.39 / 0.16 | 10010 | 52 (0) |

| CPU s (run) | cores (run mean) | CPU ms / 1k requests | GC cycles | GC CPU s | live heap peak |
|---|---|---|---|---|---|
| 8.33 | 0.16 | 167.44 | 9 | 0.98 | 41.5 MB |

1 CPU samples were left out of max/mean: the sampler could not read CPU and wall time within 20ms of each other.

Swarm profiles: `cpu.pprof` (whole run), `heap.pprof` (live-heap peak). Read them with `go tool pprof -top cpu.pprof`.

## Audit (naive mode; details in audit.json)
| oversold | duplicate charges | orphan charges | quota violations | stuck holds | inventory drift | ticket/order mismatches | admitted after sold out | unresolved | settle | passed | exit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 32 | 18 | 3 | 0 | n/a | n/a | 5 | n/a | 0 | 31.1 s | **false** | 1 |
