# P8b: Ship it: Report

| Field | Value |
|---|---|
| Status | DONE. Owner steps remain: push, Vercel deploy, Lighthouse on the Vercel URL, tag (§9) |
| Date (IST) | 2026-12-02 |
| Time spent vs timebox | Not tracked to the minute. The session ran over three context windows, well past the 4 h that `docs/phases/P8-ship.md` gives all of P8 |
| Commit base | `9bca062` (`git rev-parse --short HEAD`) |

## 1. What was built
- **Curated CI results** (`docs/results/ci/`):
  - 12 runs, each with summary, audit, timeseries, runner, verdict, cpu and report files. Stack logs and profiles stay in the GitHub artifacts.
  - The ordered manifest `runs.json`: headline H 50,000; 3× H 30,000; 3× H 20,000; SMOKE; B0, B1 and B2; plus history (`45781258193`, and `45930086030` listed as not curated).
- **One results implementation** (`web/lib/results.ts`, 7 unit tests in `web/lib/results.test.mjs`):
  - provider from the `runner.md` kernel line;
  - median and range per size over runs that weren't generator-bound;
  - the latency claim: the largest H size with at least 3 such runs;
  - the correctness roll-up per commit.
- **Build and verify:**
  - `web/scripts/results-lib.mjs` and `build-replay.mjs` are wired to `task results:build [-- --curate]`. They write `web/public/results/latest/{summary,timeseries,baselines,runs}.json` and the generated blocks in README, `docs/RESULTS.md` and `docs/RESUME.md`.
  - `web/scripts/verify-results.mjs` is wired to `task verify:results` and to the CI `web` job. It checks the six rules in [ADR 0021](../adr/0021-results-publication-rules.md) §7.
- **Docs:**
  - README Results section (correctness first, latency second, what the auditor caught);
  - new `docs/RESULTS.md` (9 sections) and `docs/RESUME.md` (3 bullets, a one-liner and a LinkedIn blurb);
  - `docs/INTERVIEW.md` with the CI numbers and a new §5, "The CI journey" (6 stories).
- **Web:**
  - landing ticket card from data, "Proven on CI run 45967942970" linking to the run;
  - result strip: correctness counts plus the latency claim, labelled;
  - Results page: headline with the run link and the request-error disclosure, "Every run on this commit", a per-size latency table (median, range, runners), the baselines table from CI, "Every run" with link, runner and generator-bound status, and the environment;
  - the Rush Control replay withholds the latency sparkline for a generator-bound run;
  - the dead "Start a demo rush" client code is removed.
- **Seed:** the demo train departs `DepartureLead` = 3 h after max(now, sale opening). A re-seed only moves it later (`RollDepartureForward`; `internal/events/seed.go`; [ADR 0022](../adr/0022-seed-departure-roll-forward.md)).
- **Demo rush:** cut from v1 ([ADR 0020](../adr/0020-demo-rush-cut-from-v1.md)), and the specs now say so.
- **Workflows:**
  - actions moved to their Node 24 majors (§2.2 item 7);
  - `rush.yml` records the CPU model, hypervisor, threads per core and `/proc/stat` before and after each run;
  - the CI `web` job runs `verify:results`.
- **Analysis scripts:** `loadtest/ci/runner_compare.py` (per-run provider, load, error rate, per-route p50/p95 and stack CPU per 1k requests) and `loadtest/ci/burst_window.py` (errors and peaks between T−5 s and T+15 s).

## 2. Acceptance checklist

### 2.1 From `docs/phases/P8-ship.md`
- [x] **`task verify:results` passes, and every published number traces to a curated `summary.json`.** `task verify:results` → `verify:results OK: 7 generated files match, 145 tagged numbers match, 63 measured values absent from web source, headline ci-45967942970-h-50000 qualifies, 12 curated summaries byte-identical to their artifacts`. It traces to *a* curated summary, not only the headline one: ADR 0021 amends this item.
- [x] **REPLAY works from `web/out` with no backend.** `pnpm --dir web exec playwright test --project replay` → `21 passed (26.9s)`. That is 9 routes with axe at 0 violations each, plus 12 no-horizontal-scroll checks at 375, 768, 1024 and 1440 px.
- [ ] **`task demo` + `task tunnel` end to end:** not re-run in P8b. P8a ran it through a Quick Tunnel ([P8a report](P8a-docs-demo.md) §4). The P8b change it depends on (the seed) was checked on the kept e2e volume (§2.3). The demo-rush half was cut (ADR 0020).
- [x] **README, RESULTS, INTERVIEW, RESUME and DEMO-SCRIPT are complete and accurate.** Every CI number in them is tagged and verified (145 tags), and DEMO-SCRIPT names the CI replay label.
- [ ] **Every item in SPEC §9 is ✅:** no. The Vercel replay site isn't live yet (the owner deploys it, §9), and the live demo wasn't re-run (above). Everything else in §9 holds.

### 2.2 The P8b brief
1. ✅ **Curate, median and range per size, `task verify:results`:** see §1. Latency is the median across every non-bound run of a size, with its range and each run's runner. It is never one picked run.
2. ✅ **Landing ticket card and Results run list:**
   - the card shows the H 50,000 numbers from `summary.json`, with "Proven on CI run 45967942970" linking to the run;
   - the Results page lists all 12 curated runs plus 1 not curated, each with its link, runner and generator-bound status.
3. ✅ **README, `docs/RESULTS.md`, `docs/RESUME.md` and INTERVIEW:**
   - correctness leads; latency is secondary, quoted as the 30k median with its range and runners;
   - the 20k median is always paired with "all three 20k runs were Azure";
   - RESUME bullet 1 is correctness and bullet 2 is the diagnosis work plus the 30k median and range;
   - INTERVIEW §5.1–5.6 cover the permissions bug, the retry storm and position-aware polling, Caddy ejecting every replica, swarm efficiency, TOKEN_EXPIRED, and runner variance and the median.
4. ✅ **~2 s tail and `release:409 ORDER_STATE`:** §2.5.
5. ✅ **Demo departure:** §2.3 and ADR 0022.
6. ✅ **Demo rush cut:** ADR 0020. The future-work entry is in §6.
7. ✅ **Actions on Node 24.** Each latest tag's `action.yml` was read (via the web-fetch agent) and says `runs.using: node24`:

   | Action | Was | Now | Latest tag read |
   |---|---|---|---|
   | actions/checkout | v4 | v7 | v7.0.1 |
   | actions/setup-go | v5 | v7 | v7.1.0 |
   | actions/setup-node | v4 | v7 | v7.2.0 |
   | actions/upload-artifact | v4 | v7 | v7.0.2 |
   | pnpm/action-setup | v4 | v6 | v6.1.1 |
   | arduino/setup-task | v2 | v3 | v3.0.0 |

   - Every input we pass still exists at those tags: `package_json_file`, `node-version-file`, `cache`, `cache-dependency-path`, `go-version-file`, `version`, `repo-token`, `name`, `path`, `if-no-files-found` and `retention-days`.
   - The previous majors' `action.yml` files weren't read. Only release notes suggest they ran Node 20.
   - `actionlint` gives `Found 0 errors in 2 files` (the command is in §2.3).
8. ✅ **Vercel:** the click list and the checks after deploying are in §9. Nothing was deployed and nobody logged in.

### 2.3 Checks run
| Check | Command | Result |
|---|---|---|
| Go lint | `task lint` | `0 issues.` |
| sqlc up to date | `task gen:check` | exit 0 |
| Race, touched packages | `CGO_ENABLED=1 go test -race -count=1 ./internal/events/ ./internal/app/` | `ok internal/events 14.005s`, `ok internal/app 13.726s`, `EXIT=0` (`loadtest/results/p8b/race-events-app.log`) |
| New seed test ran | `CGO_ENABLED=1 go test -race -count=1 -v -run TestSeed ./internal/events/` | `--- PASS: TestSeedRollsDepartureForward (0.75s)`, `--- PASS: TestSeedIsIdempotent (0.84s)` |
| Web lint / format / types / unit | `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test` (in `web/`) | clean, clean, clean, `pass 12 fail 0` |
| JS budget | `task web:budget` | all routes ok. `/results` app code is 49.7 KB against a 50 KB budget (§6) |
| Full Playwright | `task e2e` | live `9 passed (57.6s)`, @expiry `1 passed (15.6s)`, replay `21 passed (25.0s)`, `EXIT=0` (`loadtest/results/p8b/e2e-full.log`) |
| Replay after the last web change | `pnpm --dir web exec playwright test --project replay` | `21 passed (26.9s)` |
| Published numbers | `task verify:results` | see §2.1 |
| Workflows | `MSYS_NO_PATHCONV=1 docker run --rm -v "C:/Users/shesh/Desktop/sluice:/repo" -w /repo rhysd/actionlint:1.7.7 -verbose` | `Found 0 errors in 2 files` |

**Seed roll-forward on a real kept volume.** `task e2e` re-seeded the stack's existing Postgres volume, whose events were first seeded on 27 Nov. Run inside `sluice-postgres-1`, `psql -d sluice -Atc "select slug, sale_opens_at, starts_at, now(), starts_at > now() from events order by slug"` gave:
```
quiet-tuesday|2026-11-27 07:35:41+00|2026-12-02 12:45:30+00|2026-12-02 09:48:31.505931+00|t
tatkal-chn-sbc|2026-11-27 07:45:41+00|2026-12-02 12:45:30+00|2026-12-02 09:48:31.505931+00|t
rush-1127-130458|2026-11-27 07:36:55.34+00|2026-11-28 08:06:20+00|2026-12-02 09:48:31.505931+00|f
```
- Both seeded events now depart 3 h after this seed (09:45:30 UTC).
- `rush-1127-130458` is a leftover laptop-rush event on this dev volume. The seed doesn't manage it, so it isn't touched, by design. A fresh demo volume holds only the seed's events.

### 2.4 Runner variance (recorded before any latency claim was written)
Command, over the full artifacts in `loadtest/results/` (output saved in `loadtest/results/p8b/runner-compare.txt`): `python -I loadtest/ci/runner_compare.py loadtest/results/rush-ci-<each run>`.

| Run | Runner | Lag p99 ms | Peak rps | Error rate | Status p95 ms | Checkout p95 ms | Stack cores mean / p95 | Swarm cores mean | Stack CPU ms per 1k requests |
|---|---|---|---|---|---|---|---|---|---|
| 30k 46098321286 | aws | 1.6 | 7450 | 0.0000 | 4.4 | 334.8 | 1.38 / 2.69 | 0.20 | 523.5 |
| 30k 46845954428 | aws | 2.3 | 7274 | 0.0000 | 39 | 628.7 | 1.31 / 3.00 | 0.19 | 553.1 |
| 30k 46845983220 | azure | 3 | 6362 | 0.0570 | 2001.9 | 4661.2 | 1.40 / 2.96 | 0.23 | 607.2 |
| 20k 46098346188 | azure | 2.9 | 3684 | 0.0337 | 1537 | 2465.8 | 1.57 / 2.90 | 0.23 | 990.4 |
| 20k 46846004786 | azure | 2 | 5311 | 0.0000 | 8.3 | 939 | 1.25 / 2.91 | 0.18 | 740.3 |
| 20k 46846025489 | azure | 3.2 | 4470 | 0.0902 | 2008.1 | 3948.5 | 1.66 / 2.95 | 0.25 | 1050.8 |
| 50k 45967942970 | aws | **1433.6 (bound)** | 17335 | 0.3508 | (not published) | (not published) | 1.45 / 2.46 | 1.25 | 441.2 |

The T0 burst, measured from T−5 s to T+15 s inclusive with `python -I loadtest/ci/burst_window.py docs/results/ci/<run>` (output in `loadtest/results/p8b/burst.txt`):
```
ci-46098321286-h-30000: errors total=0 in[-5,15]=0 share=n/a max_rps=7450 max_status_p95_ms=1654.8
ci-46845954428-h-30000: errors total=0 in[-5,15]=0 share=n/a max_rps=7274 max_status_p95_ms=1400.8
ci-46845983220-h-30000: errors total=27277 in[-5,15]=23008 share=84% max_rps=6362 max_status_p95_ms=8159.2
ci-46098346188-h-20000: errors total=11006 in[-5,15]=11006 share=100% max_rps=3684 max_status_p95_ms=4046.8
ci-46846004786-h-20000: errors total=0 in[-5,15]=0 share=n/a max_rps=5311 max_status_p95_ms=481.3
ci-46846025489-h-20000: errors total=31486 in[-5,15]=22842 share=73% max_rps=3677 max_status_p95_ms=7143.4
```

**What this says:**
- **It isn't the generator.** In every 20k/30k run, lag p99 is 1.6–3.2 ms and the swarm averages 0.18–0.25 cores.
- **The machine decides.**
  - Both AWS-hosted runs absorbed a 7,000+ rps burst with 0 errors.
  - Three of the four Azure-hosted runs saturated in the burst, with 73–100% of their errors in that window, and peaked at lower rps with fewer users.
  - Every Azure run cost the stack more CPU per 1k requests (607.2–1,050.8) than either AWS run (523.5, 553.1).
- **Azure varies too.** Azure-to-Azure differs about 4× (939 vs 3,948.5 ms at 20k).
- **Why can't be pinned down yet.** The artifacts don't record the CPU model or steal time, so the cause (CPU generation, noisy neighbours or steal) can't be separated. `rush.yml` now records both (`lscpu`, `/proc/stat` before and after the run).

**Therefore** (ADR 0021): latency is a median over runs with its range and runners. The 20k median (2,465.8 ms) sits above the 30k median (628.7 ms) because all three 20k runs drew Azure VMs, and the docs say so wherever both appear.

### 2.5 The ~2 s tail and the one anomaly
- **~2 s p99 on checkout, order and pay** (SMOKE: checkout p99 2,079.7, pay p95 2,058.2, pay max 2,125.8 ms; from `docs/results/ci/ci-45969219186-smoke-5000/summary.json` and tagged in RESULTS §4):
  - The rush profile injects `MOCKPAY_TIMEOUT_AFTER_COMMIT_RATE=0.02` with `MOCKPAY_HANG_MS=3000` (`deploy/env/rush.env`), and 2% of swarm users pay with `pm_timeout` (`internal/rush/scenario.go`).
  - The API's PSP client gives up after `DefaultTimeout = 2s` (`internal/payments/client.go`) and retries with the same key after `jitter(1)`, which is 1–51 ms.
  - So a faulted call costs about 2.0–2.1 s and charges once. Nothing reaches 3 s.
  - This is a deliberate fault that proves I2, not a bottleneck.
- **`release:409 ORDER_STATE` ×1 in H 50,000** (`anomalies` in its `summary.json`):
  - The swarm releases only after `POST /orders` answered `ADMISSION_EXPIRED`.
  - The inferred sequence: an earlier attempt committed the order, failed at the PSP and answered 503, which released the key. The retry came after the admission cap, and the ADR 0018 past-cap gate (`internal/orders/handler.go` `create`) accepts only an `ACTIVE` hold. The API logs only 5xx, so this can't be traced to one request.
  - Impact: one user saw "no seat" while an unpaid order existed. No charge, no orphan, and the hold expired normally.
  - The fix is future work (§6).

### 2.6 Access notes
- `gh` was denied in this session. The owner placed all CI artifacts in `loadtest/results/`, so every number is from those files and nothing is a placeholder.
- The latency figures the owner sent mid-session (30k 334.8 / 628.7 / 4,661.2 ms, 20k 939.0 / 2,465.8 / 3,948.5 ms) match the curated summaries exactly. `task verify:results` checks every one of them where it is published.

## 3. Tests
| Suite | Count | Result | Notes |
|---|---|---|---|
| unit (web, `node --test`) | 12 | pass | 7 new in `web/lib/results.test.mjs` (median, provider, rounding, bound exclusion, sizes, claim rule, correctness) |
| integration (testcontainers) | `internal/events`, `internal/app` | pass | new table-driven `TestSeedRollsDepartureForward`: 5 cases, departures read back from Postgres 18 |
| race (`-race`) | events, app | pass | local, CGO on; the full `task test:race` runs in CI |
| property (rapid) | none | n/a | none touched |
| e2e (Playwright) | live 9 + @expiry 1 + replay 21 | pass | the replay suite gained the CI-label assertions and 12 width checks |

Coverage for the touched core package: `go test -count=1 -cover ./internal/events/` → `coverage: 88.0% of statements`. Inventory, orders and queue were not touched.

## 4. Numbers
All from the curated summaries. `task results:build` printed:
```
headline ci-45967942970-h-50000: H 50000, aws, generator-bound true
size H-50000: 0/1 runs not generator-bound
size H-30000: 3/3 runs not generator-bound, checkout p95 median 628.7 ms (334.8-4661.2)
size H-20000: 3/3 runs not generator-bound, checkout p95 median 2465.8 ms (939-3948.5)
size SMOKE-5000: 1/1 runs not generator-bound, checkout p95 median 116.1 ms (116.1-116.1)
latency claim: H-30000, checkout p95 median 628.7 ms over 3 runs
```
- **Correctness, H 50,000 (run 45967942970, commit 9bca062, AWS-hosted 4 vCPU shared by the stack and the swarm):**
  - 50,000 users and peak in system 49,508;
  - 500/500 seats sold;
  - 0 oversold, 0 duplicate charges, 0 orphan charges, 0 unresolved;
  - auditor passed with exit 0 after settling 2.3 s.

  Source: the generated headline block in README and RESULTS §1.
- **Disclosed with it:** 35.08% of 974,116 requests failed at the client: 335,435 timeouts, 3,794 transport errors and 2,446 5xx. Users retried until they reached a final outcome. Lag p99 was 1,433.6 ms, so no latency is published from this run.
- **Every run on 9bca062 meant to pass:** 9 of 9 had every invariant at 0 (H50k, SMOKE, 3× H30k, 3× H20k, B2). Baselines were caught 2 of 2.
- **Baselines** (`python -I` over the summaries; output in `loadtest/results/p8b/baselines-smoke.txt`):
  ```
  ci-46099890044-b0-10000 oversold 32 dup 18 orphan 3 unresolved 0 passed False exit 1 err_rate 14.36 lag_p99 10.9 checkout_p95 1895.4
  ci-46099904499-b1-10000 oversold 0 dup 26 orphan 0 unresolved 0 passed False exit 1 err_rate 8.35 lag_p99 17.7 checkout_p95 2566.1
  ci-46099915926-b2-10000 oversold 0 dup 0 orphan 0 unresolved 0 passed True exit 0 err_rate 9.79 lag_p99 12.4 checkout_p95 4081.7
  ci-45969219186-smoke-5000 oversold 0 dup 0 orphan 0 unresolved 0 passed True exit 0 err_rate 0 lag_p99 1.1 checkout_p95 116.1
  ```
  B2 (10k, direct, no waiting room) keeps every invariant at 0 but has a 9.79% error rate: that load is what the waiting room exists to absorb.
- **SLO:** checkout p95 ≤ 250 ms is met by SMOKE (116.1 ms) and missed by every H run at 20k–30k. The bottleneck is the burst on a shared 4-vCPU VM, worst on Azure-hosted ones (§2.4).

## 5. Deviations and decisions
| What changed vs the spec | Why | ADR |
|---|---|---|
| No `POST /api/v1/demo/rush`. The dead web button code is removed; `demo_rush`, `DEMO_MODE` and `sl:{e}:demo` are reserved | Bots on the laptop would measure laptop contention; the CI replay tells the rush story; no new public write endpoint on the tunnel | [0020](../adr/0020-demo-rush-cut-from-v1.md) |
| The claim is split: correctness from H 50k, latency as a median at the largest size with ≥3 non-bound runs | The H 50k run is generator-bound, and runner hardware moves p95 by more than 10× | [0021](../adr/0021-results-publication-rules.md) |
| The results page is at `docs/RESULTS.md`, not `docs/results/RESULTS.md` | Top-level, next to README; `docs/results/` keeps the data | 0021 |
| Bound runs may have their **error** counts quoted, never their latency | Disclosure that makes the result look worse, not a performance claim | 0021 |
| `starts_at = sale + 3 h` (was +24 h), and a re-seed moves the departure forward | A kept demo volume showed a train that had already left | [0022](../adr/0022-seed-departure-roll-forward.md) |
| `web/.prettierignore` ignores `public/results/latest/*.json` | Generated files are verified byte for byte; Prettier must not rewrite them | none (tooling) |
| The Rush Control replay withholds the latency sparkline for a bound run | Same rule as 0021, applied in the UI | 0021 |

Assumptions recorded:
- The runner's provider comes from the kernel suffix (`-azure`; the AWS runs show `-aws`).
- "Around T0" means T−5 s to T+15 s inclusive (`burst_window.py`).
- The SPEC §8 claim template's "X req/s peak" is dropped, because peak rps on a shared VM is also runner-dependent.

## 6. Known issues and debt
- **Past-cap order gate (future work).** When the hold is already `CONVERTED` for the caller's own order, `internal/orders/handler.go` `create` should return that order instead of `ADMISSION_EXPIRED`. It needs a concurrency test under `-race`. This is the source of the one `release:409 ORDER_STATE`.
- **Demo rush (future work, ADR 0020).** If it's built, the bots run off the stack's cores, and their latency is labelled as laptop latency.
- **Lighthouse** must be measured on the Vercel URL after the owner deploys (§9). The P6b laptop scores are the last measured: Performance 62 / 62 / 71.
- **`/results` JS** is 49.7 KB of its 50 KB app budget, so the next feature on that page needs to shed code first.
- **`task demo` + `task tunnel`** were not re-run in P8b.
- **The new `runner.md` fields** (`lscpu`, `/proc/stat`) are checked by actionlint only. The next `rush` run is their first real run.
- **50k request errors.** 35.08% of requests failed at the client in the headline run. Correctness held, but this isn't a capacity result.
- **Latency SLO** (250 ms) is unmet at 20k–30k on CI runners.
- **`booking.webm` was re-recorded** by E1 during `task e2e` (by design, `web/e2e/e1-booking.spec.ts:51`). It now shows the current UI.
- **Previous action majors** (v4/v5/v2): their runtimes weren't read, so the "from Node 20" wording rests on release notes only.

## 7. Understand this before moving on
1. **Q:** Your 50k run had a 35% request error rate. How can you call it a success?
   **A:**
   - The claim is correctness under overload, not capacity. The auditor (`internal/audit/`) reads Postgres and MockPay's ledger after settling: 0 oversold, 0 duplicate, 0 orphan, 0 unresolved.
   - The errors are client-side timeouts on a 4-vCPU box shared with the 50k-user generator. Clients retry with backoff floored at the server's pacing (ADR 0017), so every user reached a final outcome.
   - That's also why the run publishes no latency: lag p99 was 1,433.6 ms (`internal/rush` `RecordLag`, LOADTEST §3.4).
2. **Q:** Why a median of three runs, and why at 30k and not 50k?
   **A:**
   - 50k is generator-bound, so its timings measure the generator.
   - Below that, identical code gave 334.8 to 4,661.2 ms at 30k depending on whether GitHub handed out an AWS- or Azure-hosted VM (§2.4).
   - One run is an anecdote. The median over every non-bound run with its range is the honest summary, and `latencyClaim` in `web/lib/results.ts` picks the largest size with ≥3 such runs mechanically.
   - `task verify:results` makes a drifted or hand-edited number fail CI.
3. **Q:** Why does checkout have a ~2 s p99 even in the quiet SMOKE run?
   **A:**
   - The rush profile injects "commit then hang 3 s" on 2% of PSP calls, plus `pm_timeout` users.
   - The API's PSP client (`internal/payments/client.go`, `DefaultTimeout` 2 s) times out and retries with the same Idempotency-Key, which MockPay replays.
   - That's the I2 test (a timeout after a successful charge) and the auditor found 0 duplicates. Removing the fault would improve p99 and weaken the proof.

## 8. Files changed
From `git status --short`:
- **Workflows:** `.github/workflows/ci.yml`, `.github/workflows/rush.yml`
- **Seed:** `db/queries/events.sql`, `internal/db/gen/events.sql.go`, `internal/events/seed.go`, `internal/events/integration_test.go`, `internal/app/cli.go`
- **Results pipeline:**
  - new: `web/lib/results.ts`, `web/lib/results.test.mjs`, `web/scripts/results-lib.mjs`, `web/scripts/verify-results.mjs`, `loadtest/ci/runner_compare.py`, `loadtest/ci/burst_window.py`;
  - modified: `web/scripts/build-replay.mjs`, `Taskfile.yml`.
- **Curated data:** `docs/results/ci/` (12 run directories and `runs.json`, all new); `web/public/results/latest/{summary,timeseries,baselines}.json` (modified) and `runs.json` (new); `booking.webm` (re-recorded by E1).
- **Web UI:** `web/app/page.tsx`, `web/app/results/page.tsx`, `web/app/control/page.tsx`, `web/components/landing-parts.tsx`, `web/components/results-charts.tsx`, `web/lib/replay.ts`, `web/lib/api.ts`, `web/e2e/e5-replay.spec.ts`, `web/.prettierignore`
- **Docs:**
  - new: `docs/RESULTS.md`, `docs/RESUME.md`, ADRs `0020`, `0021` and `0022`, this report;
  - modified: `README.md`, `docs/INTERVIEW.md`, `docs/SPEC.md`, `docs/API.md`, `docs/ARCHITECTURE.md`, `docs/STACK.md`, `docs/DATA-MODEL.md`, `docs/LOADTEST.md`, `docs/DEPLOY.md`, `docs/DESIGN-BRIEF.md`, `docs/DEMO-SCRIPT.md`, `docs/phases/P8-ship.md`, `docs/results/README.md`.

## 9. Next phase readiness (Sheshakanth's steps)
P8 is the last phase. In order:

1. **Commit and push** with the block in §10, then `git push origin main`. Check that the `ci` workflow is green, including the new "Published results match the curated summaries" step.
2. **Vercel** (dashboard only; no CLI, no env vars):
   1. Open vercel.com and **Continue with GitHub** (Hobby plan).
   2. **Add New… → Project**.
   3. Under **Import Git Repository**, pick `sheshakanthra/sluice` → **Import**. If it isn't listed, use **Adjust GitHub App Permissions** and grant access to that repository only.
   4. **Project Name:** `sluice`.
   5. **Root Directory:** **Edit**, select `web`, then **Continue**. Framework Preset should now read **Next.js**.
   6. **Build and Output Settings:** leave every override off. pnpm comes from `web/pnpm-lock.yaml` and `packageManager`, the build runs `next build`, and `output: 'export'` gives the static `out/`.
   7. **Environment Variables:** add none. In particular, not `NEXT_PUBLIC_API_BASE_URL`: with it unset the app probes same-origin `/api/v1/healthz`, gets a 404, and runs in REPLAY.
   8. **Deploy**, and wait until the deployment shows Ready.
   9. **Settings → Build and Deployment → Node.js Version:** confirm it's 24.x (`web/package.json` has `engines.node >=24`). If it isn't, set it and redeploy.
3. **After the deploy, on `https://<project>.vercel.app`:**
   - `/`: the "Replay" badge. The ticket card reads 50,000 · 0 · 0, and "Proven on CI run 45967942970" opens the GitHub run page.
   - `/control/`: the label "Replay of CI run ci-45967942970-h-50000 · … · commit 9bca062". Press play, choose 10×, then "Jump to Sold out": the page shows "Sold out at T+3:55" and "Latency isn't shown for this run".
   - `/results/`: the h1 "50,000 people, 500 seats, 0 sold twice", "9 of 9 runs: every invariant 0", the latency table with H 30,000 at 628.7 ms (334.8–4,661.2), and "Every CI run" with working GitHub links.
   - `/results/latest/runs.json`: returns JSON (200).
   - `/book/?e=tatkal-chn-sbc`: the replay notice plays `booking.webm`, and seeking works (Vercel serves Range requests).
   - DevTools Console on each page: the only error is the expected 404 for `/api/v1/healthz`.
   - **Lighthouse** (Chrome DevTools → Lighthouse → Mobile, Incognito) on `/`, `/control/` and `/results/`: record Performance, Accessibility, Best Practices and SEO for each, and save the JSON reports. Send them to me and I'll add them to this report. Don't pick the best of several runs: run each once, or say how many runs you did.
4. **Tag** after the Vercel checks pass: `git tag -a v1.0.0 -m "SLUICE v1.0.0"`, then `git push origin v1.0.0`.
5. **Optional:** put the Vercel URL into `docs/RESUME.md` (LinkedIn blurb, "<Vercel URL once deployed>") and the README.

## 10. Git commands (Sheshakanth runs these)
PowerShell-safe: ASCII only, with no backticks, dollar signs, exclamation marks or double quotes inside the messages.
```bash
git add -A
git status --short
git commit -m "docs(release): publish CI results with verify:results, ship P8b" -m "- Curate 12 CI runs into docs/results/ci with medians and ranges per size" -m "- task verify:results checks every published number, also in CI" -m "- README results, docs/RESULTS.md, docs/RESUME.md, INTERVIEW CI journey" -m "- Web: proven ticket card, runs and latency tables, bound runs show no latency" -m "- Seed rolls the demo departure forward; demo rush cut from v1" -m "- Actions on Node 24 majors; runner.md records CPU model and steal" -m "- ADR 0020 demo rush cut, 0021 results rules, 0022 seed departure" -m "Phase P8b - report: docs/reports/P8b-ship.md"
git push origin main
```
