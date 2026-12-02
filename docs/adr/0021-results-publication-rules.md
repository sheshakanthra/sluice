# ADR 0021: How CI results are published: correctness from H 50,000, latency as a median, every number verified

- **Status:** accepted
- **Date:** 2026-12-02
- **Phase:** P8b
- **Amends:** SPEC §8 (the claim) and §9; LOADTEST §3.4 (generator-bound runs)

## Context
SPEC §8 assumed that one headline CI run would supply every number in the claim, including "checkout p95 N ms". The CI runs at commit `9bca062` showed that this can't be done honestly:
- **H 50,000 (run 45967942970) is generator-bound.** Lag p99 was 1,433.6 ms on a 4-vCPU runner whose CPU the swarm shares with the stack. LOADTEST §3.4 already forbids SLO claims from such a run. Its correctness numbers are valid: the auditor reads the databases, not the swarm's clock.
- **Latency from runs that aren't bound depends on the machine more than on the load.** Six H runs at 20k and 30k, none bound:
  - 30k gave a checkout p95 of 334.8 and 628.7 ms on AWS-hosted runners and 4,661.2 ms on an Azure-hosted one;
  - all three 20k runs drew Azure and gave 939.0, 2,465.8 and 3,948.5 ms.

  `docs/RESULTS.md` §3 and the P8b report §2.4 show where the difference comes from: stack CPU per 1k requests, and saturation in the T0 burst. Quoting any single run would be cherry-picking.
- Numbers had been copied into the README, RESULTS, the resume and the web app by hand. Nothing caught one drifting from its `summary.json`.
- SPEC §8 names `docs/results/RESULTS.md`. The results page is long enough to need a top-level home, next to README.

## Decision
1. **Correctness comes from H 50,000.** That covers users, seats, peak in system, and the oversold, duplicate-charge, orphan-charge, ticket/order-consistency and unresolved counts, from its `summary.json` and `audit.json`. It's always stated together with the run link, the commit, and "4 vCPU shared by the stack and the load generator".
2. **Correctness is also rolled up across every run on the same commit.** Each run meant to pass (H, SMOKE, B2, at any size) must have every invariant at 0 and the audit passed. B0 and B1 must be *caught*: audit failed, with exit code 1.
3. **Latency comes only from runs that aren't generator-bound.** Per (scenario, users) size, we publish the **median** across all such runs, with the min–max range and each run's runner. The runner is `aws` or `azure`, from the kernel line in `runner.md`. A bound run is listed, marked as bound, and excluded.
4. **The latency claim** is the median at the largest H size with at least 3 non-bound runs. With fewer, the claim stays a labelled placeholder. Today that is 30,000 users: 628.7 ms, range 334.8–4,661.2 ms, runners aws, aws, azure. A size whose runs all drew one provider says so wherever its median is shown.
5. **One implementation.** `web/lib/results.ts` computes all of it: `aggregateSizes`, `latencyClaim`, `correctness`, provider and median. The build script and the web app both import it.
6. **Curation.** `docs/results/ci/runs.json` is the ordered manifest of the runs we use, each with a role: headline, size, smoke, baseline or history. `docs/results/ci/<run_id>/` holds the small files: summary, audit, timeseries, runner, verdict, cpu, report. Stack logs stay in the artifact.
7. **Generated, then verified.**
   - `task results:build` writes `web/public/results/latest/*.json` and the `<!-- results:begin NAME -->` blocks in README, `docs/RESULTS.md` and `docs/RESUME.md`.
   - Any other number in those docs, and in `docs/INTERVIEW.md`, carries an inline tag `<!--=KEY-->` naming its source.
   - `task verify:results` fails on any of these:
     - a generated file that differs from a rebuild;
     - a tag that doesn't resolve, or whose value doesn't match within the displayed decimals;
     - latency quoted from a bound run;
     - an untagged "N ms" outside blocks and code;
     - a measured value hard-coded in the web source;
     - a broken correctness roll-up;
     - a curated `summary.json` that differs from its artifact.

     It runs in the CI `web` job.
8. **The results page lives at `docs/RESULTS.md`.** `docs/results/` keeps the data and `docs/results/README.md` (how to read a run).

## Consequences
- The resume claim changes shape. Correctness is quoted at 50,000 users, and latency as "median of 3 runs at 30,000, range …". SPEC §8 now says that.
- The published latency is far worse than the best run (628.7 vs 334.8 ms), and the range reaches 4,661.2 ms. That is the true picture on shared runners.
- The web app shows no latency for the headline run. The Rush Control replay withholds its sparkline, and the Results page shows per-size medians instead.
- Adding a run is mechanical: drop the artifact in `loadtest/results/`, then run `task results:build -- --curate` and `task verify:results`. The claim moves when a larger size reaches 3 non-bound runs.
- `rush.yml` now records the CPU model, the hypervisor and `/proc/stat` before and after each run, so the next variance can be attributed to steal time or to the CPU model instead of only being observed.
