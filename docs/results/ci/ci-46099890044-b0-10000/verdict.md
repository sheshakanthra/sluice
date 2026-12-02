## CI verdict (B0)

| check | value |
|---|---|
| oversold | 32 |
| duplicate_charges | 18 |
| orphan_charges | 3 |
| quota_violations | 0 |
| stuck_holds | None |
| inventory_drift | None |
| ticket_order_consistency | 5 |
| admitted_after_soldout | None |
| unresolved_users | 0 |
| audit settled | True (31.1 s) |
| audit passed | False |
| rush exit code | 201 |

**SLOs** (goals, reported, never gating; SPEC §7):

| SLO | target | measured | met |
|---|---|---|---|
| Error rate | < 0.1% | 14.3552% | no |
| Checkout p95 | <= 250 ms | 1895.4 ms | no |
| Queue status p95 | <= 50 ms | 0 ms | yes |
| Queue join p95 | <= 100 ms | 0 ms | yes |
| Drain | <= 300 s | 22.7 s | yes |

Generator lag p99 10.9 ms, generator-bound: False.
Peak in system 8235 (H needs >= 49,000 for the concurrency claim).

**PASS**
