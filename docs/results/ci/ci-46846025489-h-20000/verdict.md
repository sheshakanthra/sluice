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
| audit settled | True (15.4 s) |
| audit passed | True |
| rush exit code | 0 |

**SLOs** (goals, reported, never gating; SPEC §7):

| SLO | target | measured | met |
|---|---|---|---|
| Error rate | < 0.1% | 9.0210% | no |
| Checkout p95 | <= 250 ms | 3948.5 ms | no |
| Queue status p95 | <= 50 ms | 2008.1 ms | no |
| Queue join p95 | <= 100 ms | 4169.7 ms | no |
| Drain | <= 300 s | 177.4 s | yes |

Generator lag p99 3.2 ms, generator-bound: False.
Peak in system 19810 (H needs >= 49,000 for the concurrency claim).

**PASS**
