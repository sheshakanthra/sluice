## CI verdict (B2)

| check | value |
|---|---|
| oversold | 0 |
| duplicate_charges | 0 |
| orphan_charges | 0 |
| quota_violations | 0 |
| stuck_holds | 0 |
| inventory_drift | 0 |
| ticket_order_consistency | 0 |
| admitted_after_soldout | None |
| unresolved_users | 0 |
| audit settled | True (32.6 s) |
| audit passed | True |
| rush exit code | 0 |

**SLOs** (goals, reported, never gating; SPEC §7):

| SLO | target | measured | met |
|---|---|---|---|
| Error rate | < 0.1% | 9.7881% | no |
| Checkout p95 | <= 250 ms | 4081.7 ms | no |
| Queue status p95 | <= 50 ms | 0 ms | yes |
| Queue join p95 | <= 100 ms | 0 ms | yes |
| Drain | <= 300 s | 17.9 s | yes |

Generator lag p99 12.4 ms, generator-bound: False.
Peak in system 7349 (H needs >= 49,000 for the concurrency claim).

**PASS**
