// task verify:results (P8b): fails if any published result number differs
// from the curated summary files in docs/results/ci/.
//
//   node web/scripts/verify-results.mjs
//
// Checks, in order:
//  1. Every generated file is what build-replay.mjs would write now:
//     web/public/results/latest/{summary,timeseries,baselines,runs}.json and the
//     generated blocks in README.md, docs/RESULTS.md, docs/RESUME.md.
//  2. Every inline number tagged <!--=KEY--> in README.md, docs/RESULTS.md,
//     docs/RESUME.md and docs/INTERVIEW.md equals the field it names:
//       run:<run_id>:<path in summary.json>     e.g. run:ci-45967942970-h-50000:load.peak_in_system
//       agg:<scenario>-<users>:<metric>:<stat>  e.g. agg:H-30000:checkout_p95_ms:median
//       claim:<field>[:<stat>]                  e.g. claim:checkout_p95_ms:median
//       correctness:<field>                     e.g. correctness:runs_clean
//     A "|pct" suffix compares value x 100. The shown number must equal the value
//     rounded to the decimals shown. Latency fields (latency_ms, headline) of a
//     generator-bound run are refused outright. Its error counts may be quoted:
//     they disclose how hard the run was, they are not a performance claim.
//  3. Outside generated blocks and code fences, README.md, docs/RESULTS.md and
//     docs/RESUME.md contain no untagged "<number> ms". SLO targets written as
//     "≤ 250 ms" are allowed, and so is a line marked <!-- verify:config -->
//     (a setting such as a timeout, not a measurement).
//  4. The web app's source (app/, components/, lib/) hard-codes none of the
//     measured values: it must read them from results/latest/*.json.
//  5. The headline still qualifies: audit passed, every invariant 0,
//     unresolved 0, peak in system >= 49,000.
//  6. Where the raw artifact is on disk (loadtest/results/, gitignored), the
//     curated summary.json is byte-identical to it.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { roundTo } from "../lib/results.ts";
import { CI_DIR, DOCS, outputs, readText, ROOT } from "./results-lib.mjs";

const errors = [];
const fail = (msg) => errors.push(msg);

// 1. generated files
const { files, ctx } = outputs();
for (const [path, want] of files) {
  const p = join(ROOT, path);
  if (!existsSync(p)) {
    fail(`${path}: missing (run task results:build)`);
    continue;
  }
  if (readText(p) !== want) fail(`${path}: differs from docs/results/ci (run task results:build and review the diff)`);
}

// 2. inline tags
const { summaries, runsFile } = ctx;
const bound = Object.fromEntries(runsFile.runs.map((r) => [r.run_id, r.generator_bound]));
const dig = (obj, path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);

function resolveKey(key) {
  const [kind, ...rest] = key.split(":");
  if (kind === "run") {
    const [id, path] = rest;
    if (!summaries[id]) throw new Error(`unknown run ${id}`);
    if (bound[id] && /^(latency_ms|headline)\b/.test(path)) {
      throw new Error(`${id} is generator-bound: its ${path} must not be published`);
    }
    return dig(summaries[id], path);
  }
  if (kind === "agg") {
    const [size, metric, stat] = rest;
    const z = runsFile.sizes.find((s) => s.key === size);
    if (!z) throw new Error(`unknown size ${size}`);
    if (metric === "runs_unbound" || metric === "runs_total" || metric === "users") return z[metric];
    if (metric === "error_rate") return z.error_rate?.[stat];
    return z.latency?.[metric]?.[stat];
  }
  if (kind === "correctness") {
    const [field] = rest;
    if (!(field in runsFile.correctness)) throw new Error(`unknown correctness field ${field}`);
    return runsFile.correctness[field];
  }
  if (kind === "claim") {
    const c = runsFile.claim;
    if (c.status !== "claimed") throw new Error("the latency claim is PENDING: no number may cite it");
    const [field, stat] = rest;
    return stat ? c[field]?.[stat] : c[field];
  }
  throw new Error(`unknown tag kind "${kind}"`);
}

const TAG = /(\d[\d,]*(?:\.\d+)?)\s?(?:%|ms|s|cores|×)?\s?<!--=([^\s|>]+)(\|pct)?-->/g;
const ANY_TAG = /<!--=([^\s|>]+)(\|pct)?-->/g;
let tags = 0;
for (const doc of [...DOCS, "docs/INTERVIEW.md"]) {
  const p = join(ROOT, doc);
  if (!existsSync(p)) continue;
  const text = readText(p);
  const matched = new Set();
  for (const m of text.matchAll(TAG)) {
    tags++;
    matched.add(m.index + m[0].indexOf("<!--="));
    const shown = m[1].replaceAll(",", "");
    const decimals = shown.includes(".") ? shown.split(".")[1].length : 0;
    let v;
    try {
      v = resolveKey(m[2]);
    } catch (e) {
      fail(`${doc}: ${m[2]}: ${e.message}`);
      continue;
    }
    if (typeof v !== "number") {
      fail(`${doc}: ${m[2]} is not a number (${JSON.stringify(v)})`);
      continue;
    }
    const want = roundTo(m[3] ? v * 100 : v, decimals);
    if (Number(shown) !== want) fail(`${doc}: shows ${m[1]} for ${m[2]}${m[3] ?? ""}, the summary says ${want}`);
  }
  for (const m of text.matchAll(ANY_TAG)) {
    if (!matched.has(m.index)) fail(`${doc}: tag ${m[1]} is not directly after a number`);
  }
}

// 3. untagged latencies in the result docs
const stripBlocks = (t) =>
  t.replace(/<!-- results:begin ([a-z]+) -->[\s\S]*?<!-- results:end \1 -->/g, "").replace(/^```[\s\S]*?^```/gm, "");
for (const doc of DOCS) {
  const p = join(ROOT, doc);
  if (!existsSync(p)) continue;
  stripBlocks(readText(p))
    .split("\n")
    .forEach((line) => {
      for (const m of line.matchAll(/(^|[^\w.])(\d[\d,]*(?:\.\d+)?)\s?ms\b/g)) {
        const before = line.slice(0, m.index + m[1].length);
        const after = line.slice(m.index + m[0].length);
        if (/(?:≤|≥|<|>|<=|>=)\s?$/.test(before) || /^\s?<!--=/.test(after)) continue;
        if (line.includes("<!-- verify:config -->")) continue; // a setting or design value, not a result
        fail(`${doc}: untagged latency "${m[2]} ms" in: ${line.trim().slice(0, 120)}`);
      }
    });
}

// 4. no measured value hard-coded in the web source
const measured = new Set();
for (const s of Object.values(summaries)) {
  for (const v of [
    s.load.peak_in_system,
    s.load.requests,
    s.load.peak_rps,
    s.latency_ms.checkout.p95,
    s.latency_ms.status.p95,
    s.latency_ms.join.p95,
    s.generator.lag_p99_ms,
  ]) {
    if (typeof v === "number" && v >= 100) measured.add(v);
  }
}
const forms = (v) => [String(v), v.toLocaleString("en-US"), v.toLocaleString("en-IN")];
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory()
      ? walk(join(dir, d.name))
      : /\.(tsx?|mjs)$/.test(d.name) && !/\.test\./.test(d.name) // test fixtures may use real values
        ? [join(dir, d.name)]
        : [],
  );
}
for (const dir of ["app", "components", "lib"]) {
  for (const f of walk(join(ROOT, "web", dir))) {
    const src = readFileSync(f, "utf8");
    for (const v of measured) {
      for (const form of new Set(forms(v))) {
        if (new RegExp(`(^|[^\\d.,])${form.replace(/[.,]/g, "\\$&")}([^\\d]|$)`).test(src)) {
          fail(`${f.slice(ROOT.length + 1)}: hard-codes the measured value ${form}`);
        }
      }
    }
  }
}

// 5. the headline still qualifies, and every run meant to pass did
const cor = runsFile.correctness;
if (cor.runs_clean !== cor.runs_expected_clean) {
  fail(`correctness: only ${cor.runs_clean} of ${cor.runs_expected_clean} runs at ${cor.git_sha} are clean`);
}
if (cor.baselines_caught !== cor.baselines_total) {
  fail(`correctness: the auditor caught ${cor.baselines_caught} of ${cor.baselines_total} broken baselines`);
}
const h = ctx.headline;
const a = summaries[h.run_id].audit;
for (const k of [
  "oversold",
  "duplicate_charges",
  "orphan_charges",
  "quota_violations",
  "stuck_holds",
  "inventory_drift",
  "ticket_order_consistency",
  "admitted_after_soldout",
  "unresolved_users",
]) {
  if (a[k] !== 0) fail(`headline ${h.run_id}: audit.${k} = ${a[k]}, must be 0`);
}
if (!a.passed || a.exit_code !== 0) fail(`headline ${h.run_id}: audit did not pass`);
if (h.peak_in_system < 49000) fail(`headline ${h.run_id}: peak in system ${h.peak_in_system} < 49,000`);

// 6. curated summary == raw artifact (when the artifact is on disk)
let raw = 0;
const results = join(ROOT, "loadtest", "results");
if (existsSync(results)) {
  for (const r of runsFile.runs) {
    for (const name of [r.run_id, `rush-${r.run_id}`]) {
      const p = join(results, name, "summary.json");
      if (!existsSync(p)) continue;
      raw++;
      if (readText(p) !== readText(join(CI_DIR, r.run_id, "summary.json"))) {
        fail(`docs/results/ci/${r.run_id}/summary.json differs from loadtest/results/${name}/summary.json`);
      }
    }
  }
}

if (errors.length) {
  console.error(`verify:results FAILED (${errors.length}):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(
  `verify:results OK: ${files.size} generated files match, ${tags} tagged numbers match, ` +
    `${measured.size} measured values absent from web source, headline ${h.run_id} qualifies, ` +
    `${raw} curated summaries byte-identical to their artifacts`,
);
