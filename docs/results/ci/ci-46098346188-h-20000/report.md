# Rush ci-46098346188-h-20000 (scenario H)

Commit `9bca062`, started 2026-11-28T02:31:54Z. Runner `github-actions-ubuntu-latest`: 4 CPUs, 15.6 GB RAM, go1.27.4, Postgres 18.7, Redis 8.10.3.

The swarm shares CPUs with the system under test, so these numbers are conservative.

## Config
| users | seats | event | conn | arrival | opens in | hold TTL | payment hold TTL | API replicas | direct |
|---|---|---|---|---|---|---|---|---|---|
| 20000 | 500 | rush-1128-023109 | dedicated | `pre=0.7:-10s..0s,post=0.3:0s..10s` | 30 s | 60 s | 90 s | 3 | false |

## Outcomes
| TICKET | SOLD_OUT | NO_SEAT | PAYMENT_FAILED | ABANDONED | **UNRESOLVED** | seats sold |
|---|---|---|---|---|---|---|
| 366 | 19188 | 415 | 2 | 29 | **0** | 500 |

## Load
| peak in system | requests | peak rps | mean rps | generator lag p99 |
|---|---|---|---|---|
| 19954 | 326143 | 3684 | 1907.3 | 2.9 ms |

## Timing (from T0 = 2026-11-28T02:32:24Z)
| first sale | sold out | drain |
|---|---|---|
| 12.4 s | 142.0 s | 160.9 s |

## Latency (ms, client-side, from intended start)
| route | p50 | p95 | p99 | max | n |
|---|---|---|---|---|---|
| checkout | 349.4 | 2465.8 | 4460.5 | 6610.9 | 1634 |
| status | 1.2 | 1537.0 | 4005.9 | 4194.3 | 283483 |
| join | 1225.7 | 4423.7 | 4620.3 | 5070.8 | 20091 |
| session | 1908.7 | 4669.4 | 5005.3 | 5062.7 | 20226 |
| availability | 52.3 | 4026.4 | 4562.9 | 5333.0 | 257 |
| hold | 211.2 | 3512.3 | 4554.8 | 6610.9 | 863 |
| order | 445.2 | 1988.6 | 2824.2 | 3328.0 | 368 |
| pay | 579.1 | 1935.4 | 2158.6 | 3061.8 | 403 |
| payments | 325.9 | 2953.2 | 2953.2 | 2953.2 | 8 |
| confirm | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| leave | 3.7 | 69.9 | 760.3 | 2603.0 | 444 |

## Errors and business answers
| error rate | 5xx | timeouts | transport | 409 | 422 | 429 |
|---|---|---|---|---|---|---|
| 3.3746% | 3 | 11003 | 0 | 478 | 0 | 0 |

## Generator self-check
| lag p99 | lag max | CPU cores max / mean (1 s samples) | goroutines max | /stats samples (failed) |
|---|---|---|---|---|
| 2.9 ms | 99.0 ms | 0.76 / 0.23 | 20011 | 183 (7) |

| CPU s (run) | cores (run mean) | CPU ms / 1k requests | GC cycles | GC CPU s | live heap peak |
|---|---|---|---|---|---|
| 46.21 | 0.24 | 141.67 | 10 | 1.84 | 88.8 MB |

1 CPU samples were left out of max/mean: the sampler could not read CPU and wall time within 20ms of each other.

Swarm profiles: `cpu.pprof` (whole run), `heap.pprof` (live-heap peak). Read them with `go tool pprof -top cpu.pprof`.

## Audit (normal mode; details in audit.json)
| oversold | duplicate charges | orphan charges | quota violations | stuck holds | inventory drift | ticket/order mismatches | admitted after sold out | unresolved | settle | passed | exit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 15.4 s | **true** | 0 |
