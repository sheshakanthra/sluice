# Rush ci-46846004786-h-20000 (scenario H)

Commit `9bca062`, started 2026-12-02T08:58:51Z. Runner `github-actions-ubuntu-latest`: 4 CPUs, 15.6 GB RAM, go1.27.4, Postgres 18.7, Redis 8.10.3.

The swarm shares CPUs with the system under test, so these numbers are conservative.

## Config
| users | seats | event | conn | arrival | opens in | hold TTL | payment hold TTL | API replicas | direct |
|---|---|---|---|---|---|---|---|---|---|
| 20000 | 500 | rush-1202-085751 | dedicated | `pre=0.7:-10s..0s,post=0.3:0s..10s` | 30 s | 60 s | 90 s | 3 | false |

## Outcomes
| TICKET | SOLD_OUT | NO_SEAT | PAYMENT_FAILED | ABANDONED | **UNRESOLVED** | seats sold |
|---|---|---|---|---|---|---|
| 369 | 19141 | 443 | 4 | 43 | **0** | 500 |

## Load
| peak in system | requests | peak rps | mean rps | generator lag p99 |
|---|---|---|---|---|
| 19415 | 393347 | 5311 | 1947.3 | 2.0 ms |

## Timing (from T0 = 2026-12-02T08:59:21Z)
| first sale | sold out | drain |
|---|---|---|
| 3.6 s | 171.0 s | 191.4 s |

## Latency (ms, client-side, from intended start)
| route | p50 | p95 | p99 | max | n |
|---|---|---|---|---|---|
| checkout | 190.2 | 939.0 | 2086.9 | 2963.5 | 1693 |
| status | 0.9 | 8.3 | 305.2 | 808.4 | 350901 |
| join | 5.4 | 321.0 | 434.9 | 697.9 | 20000 |
| session | 6.5 | 484.1 | 685.6 | 935.4 | 20000 |
| availability | 26.3 | 360.7 | 430.6 | 514.6 | 259 |
| hold | 103.2 | 374.3 | 479.2 | 602.1 | 897 |
| order | 386.6 | 917.0 | 2072.6 | 2457.6 | 373 |
| pay | 465.2 | 1264.6 | 2363.4 | 2963.5 | 423 |
| payments | 148.0 | 2071.6 | 2071.6 | 2071.6 | 8 |
| confirm | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| leave | 11.0 | 149.9 | 229.9 | 490.8 | 486 |

## Errors and business answers
| error rate | 5xx | timeouts | transport | 409 | 422 | 429 |
|---|---|---|---|---|---|---|
| 0.0000% | 0 | 0 | 0 | 500 | 0 | 0 |

## Generator self-check
| lag p99 | lag max | CPU cores max / mean (1 s samples) | goroutines max | /stats samples (failed) |
|---|---|---|---|---|
| 2.0 ms | 25.7 ms | 0.60 / 0.19 | 20011 | 221 (0) |

| CPU s (run) | cores (run mean) | CPU ms / 1k requests | GC cycles | GC CPU s | live heap peak |
|---|---|---|---|---|---|
| 41.56 | 0.19 | 105.66 | 11 | 1.52 | 57.3 MB |

1 CPU samples were left out of max/mean: the sampler could not read CPU and wall time within 20ms of each other.

Swarm profiles: `cpu.pprof` (whole run), `heap.pprof` (live-heap peak). Read them with `go tool pprof -top cpu.pprof`.

## Audit (normal mode; details in audit.json)
| oversold | duplicate charges | orphan charges | quota violations | stuck holds | inventory drift | ticket/order mismatches | admitted after sold out | unresolved | settle | passed | exit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 14.3 s | **true** | 0 |
