# ADR 0022: The seed keeps the demo train's departure in the future

- **Status:** accepted
- **Date:** 2026-12-02
- **Phase:** P8b
- **Amends:** DATA-MODEL §7 (seed rules)

## Context
`sluice seed` set `starts_at = sale_opens_at + 24 h` on first insert and never touched an existing event. The live demo keeps its Postgres volume between `task demo` starts, so a demo started days later showed a ticket for a train that had already left. The owner saw a demo ticket depart "Sat 28 Nov" after that date had passed. The rule "re-running seed never modifies an existing event" was there to protect sales and seats, not the departure time.

## Decision
- **First seed:** `starts_at = sale_opens_at + DepartureLead`, with `DepartureLead = 3 h` (`internal/events/seed.go`). The demo train always leaves a few hours after its sale opens.
- **Re-seed** (`task demo` and `task seed` run it on every start): for an existing event, `starts_at` is moved forward to `max(now, sale_opens_at) + DepartureLead`, and only when the stored departure is earlier than that. The query is `RollDepartureForward` in `db/queries/events.sql`. It is a conditional `UPDATE ... WHERE starts_at < @starts_at AND sale_opens_at < @starts_at`, so it can never move a departure earlier or break `CHECK (sale_opens_at < starts_at)`.
- **Everything else stays as before:**
  - sale times, status, capacity, seats, orders and tickets are untouched;
  - missing seats are still filled in;
  - a capacity mismatch is still refused.
- The admin open-sale endpoint keeps its own rule: if the new opening isn't before the departure, the departure becomes opening + 2 h.

## Consequences
- A demo started any day shows a departure about 3 h ahead. A re-seed within the lead time is a no-op.
- The seed now changes one column of an existing event. `TestSeedRollsDepartureForward` covers: first seed; re-seed 1 h later (rolled); 59 min after that (unchanged, still ahead); 5 days later (rolled); a clock that goes backwards (never earlier). The departures are read back from Postgres. `TestSeedIsIdempotent` covers the rest of the old guarantee.
- Rush runs seed a fresh database, so they are unaffected.
- `sluice seed` logs `departs_at`.
