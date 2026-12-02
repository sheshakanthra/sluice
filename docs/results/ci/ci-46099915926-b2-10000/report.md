# Rush ci-46099915926-b2-10000 (scenario B2)

Commit `9bca062`, started 2026-11-28T02:51:21Z. Runner `github-actions-ubuntu-latest`: 4 CPUs, 15.6 GB RAM, go1.27.4, Postgres 18.7, Redis 8.10.3.

The swarm shares CPUs with the system under test, so these numbers are conservative.

## Config
| users | seats | event | conn | arrival | opens in | hold TTL | payment hold TTL | API replicas | direct |
|---|---|---|---|---|---|---|---|---|---|
| 10000 | 500 | rush-1128-025036 | dedicated | `pre=0.7:-10s..0s,post=0.3:0s..10s` | 30 s | 60 s | 90 s | 3 | true |

## Outcomes
| TICKET | SOLD_OUT | NO_SEAT | PAYMENT_FAILED | ABANDONED | **UNRESOLVED** | seats sold |
|---|---|---|---|---|---|---|
| 343 | 0 | 9620 | 0 | 37 | **0** | 449 |

## Load
| peak in system | requests | peak rps | mean rps | generator lag p99 |
|---|---|---|---|---|
| 7349 | 26706 | 2652 | 953.8 | 12.4 ms |

## Timing (from T0 = 2026-11-28T02:51:51Z)
| first sale | sold out | drain |
|---|---|---|
| 6.2 s | n/a | 17.9 s |

## Latency (ms, client-side, from intended start)
| route | p50 | p95 | p99 | max | n |
|---|---|---|---|---|---|
| checkout | 1959.9 | 4081.7 | 4247.6 | 7229.4 | 13017 |
| status | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| join | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| session | 1.7 | 3747.8 | 4063.2 | 5001.2 | 10654 |
| availability | 2246.7 | 4073.5 | 4239.4 | 7282.7 | 3029 |
| hold | 1988.6 | 4087.8 | 4251.6 | 7229.4 | 12050 |
| order | 2087.9 | 3778.6 | 4098.0 | 5275.6 | 392 |
| pay | 1042.4 | 3063.8 | 3905.5 | 5070.8 | 575 |
| payments | 385.0 | 1302.5 | 1302.5 | 1302.5 | 6 |
| confirm | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| leave | 0.0 | 0.0 | 0.0 | 0.0 | 0 |

## Errors and business answers
| error rate | 5xx | timeouts | transport | 409 | 422 | 429 |
|---|---|---|---|---|---|---|
| 9.7881% | 2613 | 1 | 0 | 9960 | 0 | 0 |

## Generator self-check
| lag p99 | lag max | CPU cores max / mean (1 s samples) | goroutines max | /stats samples (failed) |
|---|---|---|---|---|
| 12.4 ms | 27.5 ms | 0.45 / 0.16 | 10011 | 44 (2) |

| CPU s (run) | cores (run mean) | CPU ms / 1k requests | GC cycles | GC CPU s | live heap peak |
|---|---|---|---|---|---|
| 8.11 | 0.17 | 303.75 | 8 | 0.85 | 47.4 MB |

1 CPU samples were left out of max/mean: the sampler could not read CPU and wall time within 20ms of each other.

Swarm profiles: `cpu.pprof` (whole run), `heap.pprof` (live-heap peak). Read them with `go tool pprof -top cpu.pprof`.

## Audit (normal mode; details in audit.json)
| oversold | duplicate charges | orphan charges | quota violations | stuck holds | inventory drift | ticket/order mismatches | admitted after sold out | unresolved | settle | passed | exit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | 0 | 0 | n/a | 0 | 32.6 s | **true** | 0 |
