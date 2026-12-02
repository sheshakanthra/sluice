# Rush ci-46099904499-b1-10000 (scenario B1)

Commit `9bca062`, started 2026-11-28T02:51:20Z. Runner `github-actions-ubuntu-latest`: 4 CPUs, 15.6 GB RAM, go1.27.4, Postgres 18.7, Redis 8.10.3.

The swarm shares CPUs with the system under test, so these numbers are conservative.

## Config
| users | seats | event | conn | arrival | opens in | hold TTL | payment hold TTL | API replicas | direct |
|---|---|---|---|---|---|---|---|---|---|
| 10000 | 500 | rush-1128-025035 | dedicated | `pre=0.7:-10s..0s,post=0.3:0s..10s` | 30 s | 60 s | 90 s | 3 | true |

## Outcomes
| TICKET | SOLD_OUT | NO_SEAT | PAYMENT_FAILED | ABANDONED | **UNRESOLVED** | seats sold |
|---|---|---|---|---|---|---|
| 345 | 0 | 9620 | 0 | 35 | **0** | 455 |

## Load
| peak in system | requests | peak rps | mean rps | generator lag p99 |
|---|---|---|---|---|
| 7375 | 26349 | 4179 | 1054.0 | 17.7 ms |

## Timing (from T0 = 2026-11-28T02:51:50Z)
| first sale | sold out | drain |
|---|---|---|
| 6.5 s | n/a | 14.7 s |

## Latency (ms, client-side, from intended start)
| route | p50 | p95 | p99 | max | n |
|---|---|---|---|---|---|
| checkout | 1016.3 | 2566.1 | 2689.0 | 5214.2 | 12868 |
| status | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| join | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| session | 1.2 | 1620.0 | 2525.2 | 3340.3 | 10443 |
| availability | 976.4 | 2553.9 | 2641.9 | 3362.8 | 3029 |
| hold | 1002.5 | 2566.1 | 2668.5 | 3366.9 | 12020 |
| order | 872.4 | 2412.5 | 2797.6 | 3076.1 | 396 |
| pay | 1918.0 | 3389.4 | 3985.4 | 5214.2 | 452 |
| payments | 750.1 | 875.5 | 875.5 | 875.5 | 9 |
| confirm | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| leave | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## Errors and business answers
| error rate | 5xx | timeouts | transport | 409 | 422 | 429 |
|---|---|---|---|---|---|---|
| 8.3495% | 2200 | 0 | 0 | 10007 | 0 | 0 |

## Generator self-check
| lag p99 | lag max | CPU cores max / mean (1 s samples) | goroutines max | /stats samples (failed) |
|---|---|---|---|---|
| 17.7 ms | 171.9 ms | 0.36 / 0.14 | 10011 | 44 (0) |

| CPU s (run) | cores (run mean) | CPU ms / 1k requests | GC cycles | GC CPU s | live heap peak |
|---|---|---|---|---|---|
| 6.14 | 0.14 | 232.84 | 8 | 0.72 | 38.1 MB |

1 CPU samples were left out of max/mean: the sampler could not read CPU and wall time within 20ms of each other.

Swarm profiles: `cpu.pprof` (whole run), `heap.pprof` (live-heap peak). Read them with `go tool pprof -top cpu.pprof`.

## Audit (normal mode; details in audit.json)
| oversold | duplicate charges | orphan charges | quota violations | stuck holds | inventory drift | ticket/order mismatches | admitted after sold out | unresolved | settle | passed | exit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 26 | 0 | 0 | 0 | 0 | 0 | n/a | 0 | 35.1 s | **false** | 1 |
