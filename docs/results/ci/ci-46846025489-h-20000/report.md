# Rush ci-46846025489-h-20000 (scenario H)

Commit `9bca062`, started 2026-12-02T08:58:38Z. Runner `github-actions-ubuntu-latest`: 4 CPUs, 15.6 GB RAM, go1.27.4, Postgres 18.7, Redis 8.10.3.

The swarm shares CPUs with the system under test, so these numbers are conservative.

## Config
| users | seats | event | conn | arrival | opens in | hold TTL | payment hold TTL | API replicas | direct |
|---|---|---|---|---|---|---|---|---|---|
| 20000 | 500 | rush-1202-085752 | dedicated | `pre=0.7:-10s..0s,post=0.3:0s..10s` | 30 s | 60 s | 90 s | 3 | false |

## Outcomes
| TICKET | SOLD_OUT | NO_SEAT | PAYMENT_FAILED | ABANDONED | **UNRESOLVED** | seats sold |
|---|---|---|---|---|---|---|
| 373 | 19179 | 420 | 1 | 27 | **0** | 500 |

## Load
| peak in system | requests | peak rps | mean rps | generator lag p99 |
|---|---|---|---|---|
| 19810 | 349030 | 4470 | 1856.5 | 3.2 ms |

## Timing (from T0 = 2026-12-02T08:59:08Z)
| first sale | sold out | drain |
|---|---|---|
| 10.4 s | 158.0 s | 177.4 s |

## Latency (ms, client-side, from intended start)
| route | p50 | p95 | p99 | max | n |
|---|---|---|---|---|---|
| checkout | 95.7 | 3948.5 | 4620.3 | 10010.6 | 1633 |
| status | 1.3 | 2008.1 | 4032.5 | 8167.4 | 300105 |
| join | 904.7 | 4169.7 | 4681.7 | 7094.3 | 20127 |
| session | 3551.2 | 6025.2 | 7061.5 | 9175.0 | 26454 |
| availability | 7.3 | 4188.2 | 4534.3 | 4747.3 | 257 |
| hold | 18.4 | 4177.9 | 4636.7 | 10010.6 | 848 |
| order | 117.6 | 2963.5 | 4677.6 | 9404.4 | 374 |
| pay | 186.0 | 2191.4 | 3930.1 | 5468.2 | 411 |
| payments | 945.7 | 3551.2 | 3551.2 | 3551.2 | 7 |
| confirm | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| leave | 2.0 | 29.9 | 1775.6 | 3051.5 | 447 |

## Errors and business answers
| error rate | 5xx | timeouts | transport | 409 | 422 | 429 |
|---|---|---|---|---|---|---|
| 9.0210% | 25 | 31461 | 0 | 457 | 0 | 0 |

## Generator self-check
| lag p99 | lag max | CPU cores max / mean (1 s samples) | goroutines max | /stats samples (failed) |
|---|---|---|---|---|
| 3.2 ms | 121.3 ms | 0.78 / 0.24 | 20011 | 194 (13) |

| CPU s (run) | cores (run mean) | CPU ms / 1k requests | GC cycles | GC CPU s | live heap peak |
|---|---|---|---|---|---|
| 54.77 | 0.26 | 156.93 | 11 | 2.72 | 88.3 MB |

1 CPU samples were left out of max/mean: the sampler could not read CPU and wall time within 20ms of each other.

Swarm profiles: `cpu.pprof` (whole run), `heap.pprof` (live-heap peak). Read them with `go tool pprof -top cpu.pprof`.

## Unexpected answers
| step:answer | count |
|---|---|
| leave:499 | 2 |

## Audit (normal mode; details in audit.json)
| oversold | duplicate charges | orphan charges | quota violations | stuck holds | inventory drift | ticket/order mismatches | admitted after sold out | unresolved | settle | passed | exit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 15.4 s | **true** | 0 |
