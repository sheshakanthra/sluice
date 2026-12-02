## CI verdict (H)

| check | value |
|---|---|
| oversold | 0 |
| duplicate_charges | 0 |
| orphan_charges | 0 |
| quota_violations | 0 |
| stuck_holds | 0 |
| inventory_drift | 0 |
| ticket_order_consistency | 0 |
| admitted_after_soldout | 0 |
| unresolved_users | 0 |
| audit settled | True (12.3 s) |
| audit passed | True |
| rush exit code | 0 |

**SLOs** (goals, reported, never gating; SPEC §7):

| SLO | target | measured | met |
|---|---|---|---|
| Error rate | < 0.1% | 0.0000% | yes |
| Checkout p95 | <= 250 ms | 628.7 ms | no |
| Queue status p95 | <= 50 ms | 39 ms | yes |
| Queue join p95 | <= 100 ms | 976.9 ms | no |
| Drain | <= 300 s | 162.2 s | yes |

Generator lag p99 2.3 ms, generator-bound: False.
Peak in system 29349 (H needs >= 49,000 for the concurrency claim).

**PASS**
