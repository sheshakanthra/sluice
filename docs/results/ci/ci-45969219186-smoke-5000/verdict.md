## CI verdict (SMOKE)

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
| audit settled | True (23.3 s) |
| audit passed | True |
| rush exit code | 0 |

**SLOs** (goals, reported, never gating; SPEC §7):

| SLO | target | measured | met |
|---|---|---|---|
| Error rate | < 0.1% | 0.0000% | yes |
| Checkout p95 | <= 250 ms | 116.1 ms | yes |
| Queue status p95 | <= 50 ms | 1.5 ms | yes |
| Queue join p95 | <= 100 ms | 1.8 ms | yes |
| Drain | <= 300 s | 150.6 s | yes |

Generator lag p99 1.1 ms, generator-bound: False.
Peak in system 4338 (H needs >= 49,000 for the concurrency claim).

**PASS**
