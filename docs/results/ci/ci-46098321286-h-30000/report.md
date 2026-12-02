# Rush ci-46098321286-h-30000 (scenario H)

Commit `9bca062`, started 2026-11-28T02:31:20Z. Runner `github-actions-ubuntu-latest`: 4 CPUs, 15.3 GB RAM, go1.27.4, Postgres 18.7, Redis 8.10.3.

The swarm shares CPUs with the system under test, so these numbers are conservative.

## Config
| users | seats | event | conn | arrival | opens in | hold TTL | payment hold TTL | API replicas | direct |
|---|---|---|---|---|---|---|---|---|---|
| 30000 | 500 | rush-1128-023038 | dedicated | `pre=0.7:-10s..0s,post=0.3:0s..10s` | 30 s | 60 s | 90 s | 3 | false |

## Outcomes
| TICKET | SOLD_OUT | NO_SEAT | PAYMENT_FAILED | ABANDONED | **UNRESOLVED** | seats sold |
|---|---|---|---|---|---|---|
| 396 | 29161 | 404 | 2 | 37 | **0** | 500 |

## Load
| peak in system | requests | peak rps | mean rps | generator lag p99 |
|---|---|---|---|---|
| 29338 | 695769 | 7450 | 2911.2 | 1.6 ms |

## Timing (from T0 = 2026-11-28T02:31:50Z)
| first sale | sold out | drain |
|---|---|---|
| 4.5 s | 203.0 s | 228.6 s |

## Latency (ms, client-side, from intended start)
| route | p50 | p95 | p99 | max | n |
|---|---|---|---|---|---|
| checkout | 87.8 | 334.8 | 616.4 | 2228.2 | 1725 |
| status | 0.8 | 4.4 | 384.3 | 1854.5 | 633335 |
| join | 13.5 | 559.6 | 830.5 | 1781.8 | 30000 |
| session | 17.8 | 959.0 | 1289.2 | 1803.3 | 30000 |
| availability | 16.4 | 358.1 | 472.1 | 534.0 | 261 |
| hold | 27.0 | 312.3 | 444.4 | 643.6 | 875 |
| order | 127.0 | 334.8 | 2119.7 | 2228.2 | 398 |
| pay | 166.3 | 356.4 | 2099.2 | 2209.8 | 452 |
| payments | 97.5 | 2094.1 | 2094.1 | 2094.1 | 7 |
| confirm | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| leave | 8.8 | 83.8 | 137.5 | 345.9 | 441 |

## Errors and business answers
| error rate | 5xx | timeouts | transport | 409 | 422 | 429 |
|---|---|---|---|---|---|---|
| 0.0000% | 0 | 0 | 0 | 461 | 0 | 0 |

## Generator self-check
| lag p99 | lag max | CPU cores max / mean (1 s samples) | goroutines max | /stats samples (failed) |
|---|---|---|---|---|
| 1.6 ms | 23.6 ms | 0.64 / 0.20 | 30011 | 258 (0) |

| CPU s (run) | cores (run mean) | CPU ms / 1k requests | GC cycles | GC CPU s | live heap peak |
|---|---|---|---|---|---|
| 51.02 | 0.20 | 73.33 | 12 | 2.13 | 93.4 MB |

1 CPU samples were left out of max/mean: the sampler could not read CPU and wall time within 20ms of each other.

Swarm profiles: `cpu.pprof` (whole run), `heap.pprof` (live-heap peak). Read them with `go tool pprof -top cpu.pprof`.

## Audit (normal mode; details in audit.json)
| oversold | duplicate charges | orphan charges | quota violations | stuck holds | inventory drift | ticket/order mismatches | admitted after sold out | unresolved | settle | passed | exit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 10.3 s | **true** | 0 |
