# ADR 0020: The demo rush is cut from v1

- **Status:** accepted
- **Date:** 2026-12-02
- **Phase:** P8b
- **Supersedes:** the "demo rush" part of [ADR 0016](0016-live-demo-path.md)

## Context
ADR 0016 planned `POST /api/v1/demo/rush`: a River job in the worker that runs the swarm engine in-process with up to 3,000 bots against `tatkal-chn-sbc`, with a 2-minute cooldown and a 10-minute abort. The visitor would join during the countdown and compete through the lottery, and Rush Control would show bot-measured p95 from `sl:{e:<eid>}:demo`.

By P8b none of that was built. `/api/v1/healthz` answered `mode: "live"` in every profile, so the web's "Start a demo rush" button could never appear. Three things argued against building it in P8b:
- **It would measure the laptop, not SLUICE.** The live demo runs the whole stack on one laptop behind a Cloudflare Quick Tunnel. P7b showed latency there is CPU-contention noise (INTERVIEW §4.2), and 3,000 bots inside the worker would compete with the API for the same cores. Any p95 it showed would be the kind of number SPEC §7 and ADR 0021 refuse to publish.
- **The replay site already tells the rush story**, from the H 50,000 CI run, with its auditor verdict and a link to the run. It's reproducible by anyone, and it works without the laptop being on.
- **Scope and risk.** It needed a new public, unauthenticated, state-resetting endpoint on a tunnel-exposed stack, plus its abuse controls. That is the wrong thing to add in the shipping phase.

The owner made the call in the P8b brief: cut it from v1, record it, and leave it as future work.

## Decision
- **No `POST /api/v1/demo/rush` in v1.** The live demo is real booking on `quiet-tuesday` and `tatkal-chn-sbc` (sale re-timed with the admin open-sale endpoint), plus the replay of the CI rush.
- **Web:** the dead client code is removed: the `DemoRush` notice on Rush Control, and `demoRushAvailable` / `startDemoRush` in `web/lib/api.ts`.
- **Kept as reserved, unchanged in behaviour:**
  - `/api/v1/healthz` keeps answering `{"status":"ok","mode":"live"}` in every profile;
  - `GET /stats/{event_id}` keeps `"demo_rush": {"running": false}`, so the response shape doesn't change;
  - `DEMO_MODE` is still parsed by `internal/config` and nothing reads it;
  - the Redis key `sl:{e:<eid>}:demo` is never written.
- **Future work:** if it's built later, it runs the bots **outside** the stack's cores (a second machine, or a CPU-pinned container), and its latency is labelled as laptop latency.

## Consequences
- The live demo can't show a rush. The interview script shows the replay for the rush and the live stack for booking (`docs/DEMO-SCRIPT.md`).
- No new public write endpoint on the tunnel, and no cooldown or bot cap to get right.
- Docs updated: `docs/API.md` (route table, rate limits, `/stats`), `docs/DEPLOY.md` §B, `docs/ARCHITECTURE.md` (worker box), `docs/STACK.md` (layout, `DEMO_MODE`), `docs/DATA-MODEL.md` (keyspace), `docs/DESIGN-BRIEF.md` (Rush Control), `docs/DEMO-SCRIPT.md`, `docs/phases/P8-ship.md` (marked cut), README "Live demo" and "Limitations".
