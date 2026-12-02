# Rush ci-46845954428-h-30000 (scenario H)

Commit `9bca062`, started 2026-12-02T08:57:51Z. Runner `github-actions-ubuntu-latest`: 4 CPUs, 15.3 GB RAM, go1.27.4, Postgres 18.7, Redis 8.10.3.

The swarm shares CPUs with the system under test, so these numbers are conservative.

## Config
| users | seats | event | conn | arrival | opens in | hold TTL | payment hold TTL | API replicas | direct |
|---|---|---|---|---|---|---|---|---|---|
| 30000 | 500 | rush-1202-085709 | dedicated | `pre=0.7:-10s..0s,post=0.3:0s..10s` | 30 s | 60 s | 90 s | 3 | false |

## Outcomes
| TICKET | SOLD_OUT | NO_SEAT | PAYMENT_FAILED | ABANDONED | **UNRESOLVED** | seats sold |
|---|---|---|---|---|---|---|
| 394 | 29151 | 412 | 3 | 40 | **0** | 500 |

## Load
| peak in system | requests | peak rps | mean rps | generator lag p99 |
|---|---|---|---|---|
| 29349 | 475544 | 7274 | 2748.8 | 2.3 ms |

## Timing (from T0 = 2026-12-02T08:58:21Z)
| first sale | sold out | drain |
|---|---|---|
| 4.7 s | 139.0 s | 162.2 s |

## Latency (ms, client-side, from intended start)
| route | p50 | p95 | p99 | max | n |
|---|---|---|---|---|---|
| checkout | 95.2 | 628.7 | 2154.5 | 2711.6 | 1697 |
| status | 0.8 | 39.0 | 793.6 | 1823.7 | 413137 |
| join | 16.1 | 976.9 | 1128.4 | 1495.0 | 30000 |
| session | 21.0 | 865.8 | 1037.8 | 1291.3 | 30000 |
| availability | 25.1 | 148.7 | 181.5 | 213.0 | 256 |
| hold | 50.4 | 196.6 | 299.3 | 407.0 | 873 |
| order | 203.6 | 637.4 | 2205.7 | 2543.6 | 397 |
| pay | 237.1 | 964.6 | 2254.8 | 2711.6 | 427 |
| payments | 200.3 | 561.7 | 561.7 | 561.7 | 2 |
| confirm | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| leave | 8.7 | 74.8 | 121.5 | 165.4 | 452 |

## Errors and business answers
| error rate | 5xx | timeouts | transport | 409 | 422 | 429 |
|---|---|---|---|---|---|---|
| 0.0000% | 0 | 0 | 0 | 450 | 0 | 0 |

## Generator self-check
| lag p99 | lag max | CPU cores max / mean (1 s samples) | goroutines max | /stats samples (failed) |
|---|---|---|---|---|
| 2.3 ms | 173.2 ms | 0.65 / 0.19 | 30011 | 192 (0) |

| CPU s (run) | cores (run mean) | CPU ms / 1k requests | GC cycles | GC CPU s | live heap peak |
|---|---|---|---|---|---|
| 37.13 | 0.19 | 78.09 | 11 | 1.99 | 97.2 MB |

1 CPU samples were left out of max/mean: the sampler could not read CPU and wall time within 20ms of each other.

Swarm profiles: `cpu.pprof` (whole run), `heap.pprof` (live-heap peak). Read them with `go tool pprof -top cpu.pprof`.

## Audit (normal mode; details in audit.json)
| oversold | duplicate charges | orphan charges | quota violations | stuck holds | inventory drift | ticket/order mismatches | admitted after sold out | unresolved | settle | passed | exit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 12.3 s | **true** | 0 |
