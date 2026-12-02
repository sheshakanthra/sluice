# Rush ci-45781258193-h-50000 (scenario H)

Commit `5fed0c9`, started 2026-11-26T08:14:42Z. Runner `github-actions-ubuntu-latest`: 4 CPUs, 15.3 GB RAM, go1.27.4, Postgres 18.7, Redis 8.10.3.

The swarm shares CPUs with the system under test, so these numbers are conservative.

> **GENERATOR-BOUND:** schedule lag p99 3196.9 ms > 100 ms. Latencies include the swarm's own delay.

## Config
| users | seats | event | conn | arrival | opens in | hold TTL | payment hold TTL | API replicas | direct |
|---|---|---|---|---|---|---|---|---|---|
| 50000 | 500 | rush-1126-081359 | dedicated | `pre=0.7:-10s..0s,post=0.3:0s..10s` | 30 s | 60 s | 90 s | 3 | false |

## Outcomes
| TICKET | SOLD_OUT | NO_SEAT | PAYMENT_FAILED | ABANDONED | **UNRESOLVED** | seats sold |
|---|---|---|---|---|---|---|
| 395 | 36568 | 9 | 7 | 54 | **12967** | 500 |

## Load
| peak in system | requests | peak rps | mean rps | generator lag p99 |
|---|---|---|---|---|
| 46246 | 2631617 | 34153 | 4993.6 | 3196.9 ms |

## Timing (from T0 = 2026-11-26T08:15:12Z)
| first sale | sold out | drain |
|---|---|---|
| 27.3 s | 463.0 s | 516.3 s |

## Latency (ms, client-side, from intended start)
| route | p50 | p95 | p99 | max | n |
|---|---|---|---|---|---|
| checkout | 3809.3 | 9453.6 | 17858.6 | 23724.0 | 2314 |
| status | 2228.2 | 10076.2 | 16556.0 | 27066.4 | 2192563 |
| join | 5001.2 | 8368.1 | 16113.7 | 23576.6 | 103474 |
| session | 5021.7 | 9240.6 | 16179.2 | 24330.2 | 332852 |
| availability | 5001.2 | 10682.4 | 17776.6 | 20267.0 | 294 |
| hold | 4159.5 | 9494.5 | 18808.8 | 22102.0 | 914 |
| order | 4612.1 | 10682.4 | 18104.3 | 23724.0 | 748 |
| pay | 2621.4 | 7471.1 | 17514.5 | 20627.5 | 652 |
| payments | 1436.7 | 7553.0 | 7553.0 | 7553.0 | 5 |
| confirm | 0.0 | 0.0 | 0.0 | 0.0 | 0 |
| leave | 3244.0 | 10059.8 | 13484.0 | 16597.0 | 93 |

## Errors and business answers
| error rate | 5xx | timeouts | transport | 409 | 422 | 429 |
|---|---|---|---|---|---|---|
| 83.6873% | 6090 | 2192874 | 3364 | 15 | 0 | 0 |

## Generator self-check
| lag p99 | lag max | CPU cores max / mean | goroutines max | /stats samples (failed) |
|---|---|---|---|---|
| 3196.9 ms | 11419.6 ms | 12.92 / 2.74 | 131785 | 351 (99) |

## Unexpected answers
| step:answer | count |
|---|---|
| hold:401 TOKEN_EXPIRED | 3 |
| join:no-response | 29 |
| leave:401 TOKEN_EXPIRED | 8 |
| order:401 TOKEN_EXPIRED | 5 |
| payments:409 ORDER_STATE | 1 |
| release:401 TOKEN_EXPIRED | 1 |
| release:409 ORDER_STATE | 4 |
| session:no-response | 143 |
| status:no-response | 12795 |

## Audit (normal mode; details in audit.json)
| oversold | duplicate charges | orphan charges | quota violations | stuck holds | inventory drift | ticket/order mismatches | admitted after sold out | unresolved | settle | passed | exit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 12967 | 0.3 s | **false** | 1 |
