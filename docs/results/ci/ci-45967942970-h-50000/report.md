# Rush ci-45967942970-h-50000 (scenario H)

Commit `9bca062`, started 2026-11-27T08:45:49Z. Runner `github-actions-ubuntu-latest`: 4 CPUs, 15.3 GB RAM, go1.27.4, Postgres 18.7, Redis 8.10.3.

The swarm shares CPUs with the system under test, so these numbers are conservative.

> **GENERATOR-BOUND:** schedule lag p99 1433.6 ms > 100 ms. Latencies include the swarm's own delay.

## Config
| users | seats | event | conn | arrival | opens in | hold TTL | payment hold TTL | API replicas | direct |
|---|---|---|---|---|---|---|---|---|---|
| 50000 | 500 | rush-1127-084507 | dedicated | `pre=0.7:-10s..0s,post=0.3:0s..10s` | 30 s | 60 s | 90 s | 3 | false |

## Outcomes
| TICKET | SOLD_OUT | NO_SEAT | PAYMENT_FAILED | ABANDONED | **UNRESOLVED** | seats sold |
|---|---|---|---|---|---|---|
| 408 | 49462 | 82 | 4 | 44 | **0** | 500 |

## Load
| peak in system | requests | peak rps | mean rps | generator lag p99 |
|---|---|---|---|---|
| 49508 | 974116 | 17335 | 3491.5 | 1433.6 ms |

## Timing (from T0 = 2026-11-27T08:46:19Z)
| first sale | sold out | drain |
|---|---|---|
| 54.4 s | 235.0 s | 268.3 s |

## Latency (ms, client-side, from intended start)
| route | p50 | p95 | p99 | max | n |
|---|---|---|---|---|---|
| checkout | 1573.9 | 9445.4 | 13656.1 | 18153.5 | 1719 |
| status | 1.4 | 8093.7 | 10018.8 | 19103.7 | 662252 |
| join | 5181.4 | 10379.3 | 12591.1 | 19103.7 | 129817 |
| session | 6160.4 | 11280.4 | 12853.2 | 19054.6 | 179963 |
| availability | 1643.5 | 11255.8 | 13180.9 | 18268.2 | 224 |
| hold | 1640.4 | 10706.9 | 14393.3 | 18153.5 | 816 |
| order | 1579.0 | 4526.1 | 9625.6 | 16638.0 | 427 |
| pay | 1515.5 | 6086.7 | 8978.4 | 12279.8 | 476 |
| payments | 649.2 | 1425.4 | 1425.4 | 1425.4 | 8 |
| confirm | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| leave | 736.3 | 3174.4 | 8962.0 | 9134.1 | 130 |

## Errors and business answers
| error rate | 5xx | timeouts | transport | 409 | 422 | 429 |
|---|---|---|---|---|---|---|
| 35.0754% | 2446 | 335435 | 3794 | 113 | 0 | 0 |

## Generator self-check
| lag p99 | lag max | CPU cores max / mean (1 s samples) | goroutines max | /stats samples (failed) |
|---|---|---|---|---|
| 1433.6 ms | 5529.6 ms | 3.40 / 0.96 | 67967 | 237 (37) |

| CPU s (run) | cores (run mean) | CPU ms / 1k requests | GC cycles | GC CPU s | live heap peak |
|---|---|---|---|---|---|
| 370.23 | 1.24 | 380.06 | 13 | 5.68 | 202.1 MB |

1 CPU samples were left out of max/mean: the sampler could not read CPU and wall time within 20ms of each other.

Swarm profiles: `cpu.pprof` (whole run), `heap.pprof` (live-heap peak). Read them with `go tool pprof -top cpu.pprof`.

## Unexpected answers
| step:answer | count |
|---|---|
| release:409 ORDER_STATE | 1 |

## Audit (normal mode; details in audit.json)
| oversold | duplicate charges | orphan charges | quota violations | stuck holds | inventory drift | ticket/order mismatches | admitted after sold out | unresolved | settle | passed | exit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2.3 s | **true** | 0 |
