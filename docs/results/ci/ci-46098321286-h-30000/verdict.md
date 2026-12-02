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
| audit settled | True (10.3 s) |
| audit passed | True |
| rush exit code | 0 |

**SLOs** (goals, reported, never gating; SPEC §7):

| SLO | target | measured | met |
|---|---|---|---|
| Error rate | < 0.1% | 0.0000% | yes |
| Checkout p95 | <= 250 ms | 334.8 ms | no |
| Queue status p95 | <= 50 ms | 4.4 ms | yes |
| Queue join p95 | <= 100 ms | 559.6 ms | no |
| Drain | <= 300 s | 228.6 s | yes |

Generator lag p99 1.6 ms, generator-bound: False.
Peak in system 29338 (H needs >= 49,000 for the concurrency claim).

**PASS**
