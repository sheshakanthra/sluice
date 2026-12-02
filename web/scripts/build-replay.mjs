// Builds the published results from the curated CI runs in docs/results/ci/
// (DEPLOY.md §A, P8b):
//   - web/public/results/latest/summary.json   the headline run, byte for byte
//   - web/public/results/latest/timeseries.json the headline run's 1 s rows
//   - web/public/results/latest/baselines.json  B0/B1/B2 and the headline
//   - web/public/results/latest/runs.json       every run, per-size medians, the latency claim
//   - the generated blocks in README.md, docs/RESULTS.md, docs/RESUME.md
// Nothing is computed except reshaping and lib/results.ts (median, min, max).
//
//   node web/scripts/build-replay.mjs [--curate]
//
// --curate first copies the curated files of every CI artifact in
// loadtest/results/ (rush-ci-<id>-*) into docs/results/ci/<run_id>/ and adds
// unknown runs to docs/results/ci/runs.json.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { curate, outputs, ROOT, WEB_OUT } from "./results-lib.mjs";

const args = process.argv.slice(2);
const unknown = args.filter((a) => a !== "--curate");
if (unknown.length) {
  console.error(`unknown arguments: ${unknown.join(" ")} (usage: build-replay.mjs [--curate])`);
  process.exit(2);
}
if (args.includes("--curate")) for (const line of curate()) console.log(`curate: ${line}`);

mkdirSync(WEB_OUT, { recursive: true });
const { files, ctx } = outputs();
for (const [path, content] of files) {
  const p = join(ROOT, path);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
  console.log(`wrote ${path}`);
}
const { runsFile, headline: h } = ctx;
console.log(`headline ${h.run_id}: ${h.scenario} ${h.users}, ${h.provider}, generator-bound ${h.generator_bound}`);
for (const z of runsFile.sizes) {
  console.log(
    `size ${z.key}: ${z.runs_unbound}/${z.runs_total} runs not generator-bound` +
      (z.latency
        ? `, checkout p95 median ${z.latency.checkout_p95_ms.median} ms (${z.latency.checkout_p95_ms.min}-${z.latency.checkout_p95_ms.max})`
        : ""),
  );
}
console.log(
  runsFile.claim.status === "claimed"
    ? `latency claim: ${runsFile.claim.key}, checkout p95 median ${runsFile.claim.checkout_p95_ms.median} ms over ${runsFile.claim.runs} runs`
    : `latency claim: PENDING (${runsFile.claim.reason})`,
);
