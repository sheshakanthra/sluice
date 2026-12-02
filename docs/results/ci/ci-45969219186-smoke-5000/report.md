# Rush ci-45969219186-smoke-5000 (scenario SMOKE)

Commit `9bca062`, started 2026-11-27T08:55:32Z. Runner `github-actions-ubuntu-latest`: 4 CPUs, 15.3 GB RAM, go1.27.4, Postgres 18.7, Redis 8.10.3.

The swarm shares CPUs with the system under test, so these numbers are conservative.

## Config
| users | seats | event | conn | arrival | opens in | hold TTL | payment hold TTL | API replicas | direct |
|---|---|---|---|---|---|---|---|---|---|
| 5000 | 500 | rush-1127-085449 | dedicated | `pre=0.7:-10s..0s,post=0.3:0s..10s` | 30 s | 60 s | 90 s | 3 | false |

## Outcomes
| TICKET | SOLD_OUT | NO_SEAT | PAYMENT_FAILED | ABANDONED | **UNRESOLVED** | seats sold |
|---|---|---|---|---|---|---|
| 399 | 4141 | 410 | 3 | 47 | **0** | 500 |

## Load
| peak in system | requests | peak rps | mean rps | generator lag p99 |
|---|---|---|---|---|
| 4338 | 87412 | 1746 | 542.9 | 1.1 ms |

## Timing (from T0 = 2026-11-27T08:56:02Z)
| first sale | sold out | drain |
|---|---|---|
| 3.9 s | 139.0 s | 150.6 s |

## Latency (ms, client-side, from intended start)
| route | p50 | p95 | p99 | max | n |
|---|---|---|---|---|---|
| checkout | 6.7 | 116.1 | 2079.7 | 2125.8 | 1727 |
| status | 0.9 | 1.5 | 2.1 | 10.0 | 74981 |
| join | 0.7 | 1.8 | 4.0 | 9.7 | 5000 |
| session | 0.9 | 2.2 | 4.1 | 9.6 | 5000 |
| availability | 1.0 | 2.7 | 5.0 | 5.5 | 237 |
| hold | 2.5 | 7.3 | 13.3 | 55.4 | 865 |
| order | 49.7 | 79.4 | 2076.7 | 2096.1 | 402 |
| pay | 90.3 | 2058.2 | 2099.2 | 2125.8 | 460 |
| payments | 52.2 | 60.7 | 60.7 | 60.7 | 10 |
| confirm | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| leave | 0.7 | 2.6 | 4.7 | 7.3 | 457 |

## Errors and business answers
| error rate | 5xx | timeouts | transport | 409 | 422 | 429 |
|---|---|---|---|---|---|---|
| 0.0000% | 0 | 0 | 0 | 438 | 0 | 0 |

## Generator self-check
| lag p99 | lag max | CPU cores max / mean (1 s samples) | goroutines max | /stats samples (failed) |
|---|---|---|---|---|
| 1.1 ms | 4.4 ms | 0.24 / 0.07 | 5008 | 180 (0) |

| CPU s (run) | cores (run mean) | CPU ms / 1k requests | GC cycles | GC CPU s | live heap peak |
|---|---|---|---|---|---|
| 12.25 | 0.07 | 140.15 | 9 | 0.19 | 18.6 MB |

1 CPU samples were left out of max/mean: the sampler could not read CPU and wall time within 20ms of each other.

Swarm profiles: `cpu.pprof` (whole run), `heap.pprof` (live-heap peak). Read them with `go tool pprof -top cpu.pprof`.

## Audit (normal mode; details in audit.json)
| oversold | duplicate charges | orphan charges | quota violations | stuck holds | inventory drift | ticket/order mismatches | admitted after sold out | unresolved | settle | passed | exit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 23.3 s | **true** | 0 |
