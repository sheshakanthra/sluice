# Rush ci-46845983220-h-30000 (scenario H)

Commit `9bca062`, started 2026-12-02T08:58:18Z. Runner `github-actions-ubuntu-latest`: 4 CPUs, 15.6 GB RAM, go1.27.4, Postgres 18.7, Redis 8.10.3.

The swarm shares CPUs with the system under test, so these numbers are conservative.

## Config
| users | seats | event | conn | arrival | opens in | hold TTL | payment hold TTL | API replicas | direct |
|---|---|---|---|---|---|---|---|---|---|
| 30000 | 500 | rush-1202-085727 | dedicated | `pre=0.7:-10s..0s,post=0.3:0s..10s` | 30 s | 60 s | 90 s | 3 | false |

## Outcomes
| TICKET | SOLD_OUT | NO_SEAT | PAYMENT_FAILED | ABANDONED | **UNRESOLVED** | seats sold |
|---|---|---|---|---|---|---|
| 383 | 29161 | 414 | 4 | 38 | **0** | 500 |

## Load
| peak in system | requests | peak rps | mean rps | generator lag p99 |
|---|---|---|---|---|
| 29663 | 478689 | 6362 | 2689.3 | 3.0 ms |

## Timing (from T0 = 2026-12-02T08:58:48Z)
| first sale | sold out | drain |
|---|---|---|
| 8.8 s | 144.0 s | 167.7 s |

## Latency (ms, client-side, from intended start)
| route | p50 | p95 | p99 | max | n |
|---|---|---|---|---|---|
| checkout | 646.7 | 4661.2 | 9371.6 | 10534.9 | 1714 |
| status | 0.9 | 2001.9 | 4677.6 | 8171.5 | 411579 |
| join | 977.9 | 4431.9 | 5001.2 | 6770.7 | 30745 |
| session | 2916.4 | 6537.2 | 8118.3 | 9166.8 | 33930 |
| availability | 24.0 | 7843.8 | 9412.6 | 10092.5 | 262 |
| hold | 278.5 | 4878.3 | 9478.1 | 10534.9 | 899 |
| order | 1464.3 | 4624.4 | 8024.1 | 9723.9 | 387 |
| pay | 570.9 | 3459.1 | 4276.2 | 7839.7 | 428 |
| payments | 52.1 | 771.6 | 771.6 | 771.6 | 7 |
| confirm | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| leave | 1.6 | 879.6 | 2719.7 | 4317.2 | 452 |

## Errors and business answers
| error rate | 5xx | timeouts | transport | 409 | 422 | 429 |
|---|---|---|---|---|---|---|
| 5.6983% | 67 | 27210 | 0 | 480 | 0 | 0 |

## Generator self-check
| lag p99 | lag max | CPU cores max / mean (1 s samples) | goroutines max | /stats samples (failed) |
|---|---|---|---|---|
| 3.0 ms | 274.9 ms | 0.76 / 0.22 | 30011 | 187 (8) |

| CPU s (run) | cores (run mean) | CPU ms / 1k requests | GC cycles | GC CPU s | live heap peak |
|---|---|---|---|---|---|
| 46.94 | 0.24 | 98.06 | 11 | 3.45 | 126.9 MB |

1 CPU samples were left out of max/mean: the sampler could not read CPU and wall time within 20ms of each other.

Swarm profiles: `cpu.pprof` (whole run), `heap.pprof` (live-heap peak). Read them with `go tool pprof -top cpu.pprof`.

## Audit (normal mode; details in audit.json)
| oversold | duplicate charges | orphan charges | quota violations | stuck holds | inventory drift | ticket/order mismatches | admitted after sold out | unresolved | settle | passed | exit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 11.3 s | **true** | 0 |
