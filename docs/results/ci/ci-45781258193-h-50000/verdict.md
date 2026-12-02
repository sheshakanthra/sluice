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
| unresolved_users | 12967 |
| audit settled | True (0.3 s) |
| audit passed | False |
| rush exit code | 201 |

**SLOs** (goals, reported, never gating; SPEC §7):

| SLO | target | measured | met |
|---|---|---|---|
| Error rate | < 0.1% | 83.6873% | no |
| Checkout p95 | <= 250 ms | 9453.6 ms | no |
| Queue status p95 | <= 50 ms | 10076.2 ms | no |
| Queue join p95 | <= 100 ms | 8368.1 ms | no |
| Drain | <= 300 s | 516.3 s | no |

Generator lag p99 3196.9 ms, generator-bound: True.
Peak in system 46246 (H needs >= 49,000 for the concurrency claim).

**FAIL**:

- unresolved users: outcomes=12967, audit=12967
- unresolved_users = 12967
- audit passed = false
- sluice rush exited 201
