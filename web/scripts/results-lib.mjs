// Shared by build-replay.mjs (writes) and verify-results.mjs (checks): turns
// the curated CI runs in docs/results/ci/ into
//   - web/public/results/latest/{summary,timeseries,baselines,runs}.json
//   - the generated blocks in README.md, docs/RESULTS.md and docs/RESUME.md
//     (between "<!-- results:begin NAME -->" and "<!-- results:end NAME -->").
// Every number is a field of a summary.json, or the median/min/max of such
// fields computed by lib/results.ts. Nothing is typed in by hand.

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { aggregateSizes, correctness, latencyClaim, providerFromRunnerMd, roundTo } from "../lib/results.ts";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const CI_DIR = join(ROOT, "docs", "results", "ci");
export const MANIFEST = join(CI_DIR, "runs.json");
export const WEB_OUT = join(ROOT, "web", "public", "results", "latest");
export const DOCS = ["README.md", "docs/RESULTS.md", "docs/RESUME.md"];
/** Files copied from a CI artifact. No stack logs, profiles or docker-stats. */
export const CURATED = [
  "summary.json",
  "audit.json",
  "timeseries.csv",
  "runner.md",
  "verdict.md",
  "cpu.md",
  "report.md",
];

export const readText = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
export const readJSON = (p) => JSON.parse(readFileSync(p, "utf8"));
export const rel = (p) => p.slice(ROOT.length + 1).replaceAll("\\", "/");

export function ghRun(runId) {
  const m = /^ci-(\d+)-/.exec(runId);
  if (!m) throw new Error(`${runId}: not a CI run id (ci-<github run>-<scenario>-<users>)`);
  return Number(m[1]);
}

/**
 * Copies the curated files of every CI artifact found in loadtest/results/
 * (rush-ci-<id>-... or ci-<id>-...) into docs/results/ci/<run_id>/, and adds
 * runs the manifest does not know yet (role inferred from the scenario).
 */
export function curate() {
  const src = join(ROOT, "loadtest", "results");
  const manifest = readJSON(MANIFEST);
  const known = new Set(manifest.runs.map((r) => r.run_id));
  const log = [];
  for (const d of readdirSync(src, { withFileTypes: true })) {
    if (!d.isDirectory() || !/^(rush-)?ci-\d+-/.test(d.name)) continue;
    const dir = join(src, d.name);
    if (!existsSync(join(dir, "summary.json"))) continue;
    const s = readJSON(join(dir, "summary.json"));
    if (!s.env?.runner?.startsWith("github")) continue;
    const out = join(CI_DIR, s.run_id);
    mkdirSync(out, { recursive: true });
    const copied = CURATED.filter((f) => existsSync(join(dir, f)));
    for (const f of copied) copyFileSync(join(dir, f), join(out, f));
    if (!known.has(s.run_id)) {
      const role = s.scenario === "H" ? "size" : s.scenario === "SMOKE" ? "smoke" : "baseline";
      manifest.runs.push({ run_id: s.run_id, role, note: "" });
      known.add(s.run_id);
      log.push(`added ${s.run_id} to the manifest (role ${role})`);
    }
    log.push(`${rel(dir)} -> ${rel(out)} (${copied.join(", ")})`);
  }
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  return log;
}

function runRow(repo, m) {
  const dir = join(CI_DIR, m.run_id);
  const s = readJSON(join(dir, "summary.json"));
  if (s.run_id !== m.run_id) throw new Error(`${rel(dir)}: summary.json says ${s.run_id}`);
  const runner = existsSync(join(dir, "runner.md")) ? readText(join(dir, "runner.md")) : "";
  const bound = s.generator.generator_bound === true;
  const L = s.latency_ms;
  const gh = ghRun(m.run_id);
  return {
    run_id: s.run_id,
    gh_run: gh,
    url: `${repo}/actions/runs/${gh}`,
    role: m.role,
    note: m.note ?? "",
    scenario: s.scenario,
    users: s.config.users,
    git_sha: s.git_sha,
    started_at: s.started_at,
    provider: providerFromRunnerMd(runner),
    generator_bound: bound,
    generator_lag_p99_ms: s.generator.lag_p99_ms,
    peak_in_system: s.load.peak_in_system,
    requests: s.load.requests,
    seats_sold: s.outcomes.seats_sold,
    tickets: s.outcomes.TICKET,
    unresolved: s.outcomes.UNRESOLVED,
    audit: {
      mode: s.audit.mode,
      passed: s.audit.passed,
      exit_code: s.audit.exit_code,
      oversold: s.audit.oversold,
      duplicate_charges: s.audit.duplicate_charges,
      orphan_charges: s.audit.orphan_charges,
      ticket_order_consistency: s.audit.ticket_order_consistency,
      unresolved_users: s.audit.unresolved_users,
    },
    latency: bound
      ? null
      : {
          checkout_p95_ms: L.checkout.p95,
          checkout_p99_ms: L.checkout.p99,
          status_p95_ms: L.status.p95,
          join_p95_ms: L.join.p95,
          session_p95_ms: L.session.p95,
        },
    error_rate: s.errors.rate,
    drain_s: s.timing.drain_s,
  };
}

/** Everything the site and the docs are made of, computed in memory. */
export function load() {
  const manifest = readJSON(MANIFEST);
  const summaries = {};
  for (const m of manifest.runs) summaries[m.run_id] = readJSON(join(CI_DIR, m.run_id, "summary.json"));
  const runs = manifest.runs.map((m) => runRow(manifest.repo, m));
  const sizes = aggregateSizes(runs);
  const head = runs.find((r) => r.run_id === manifest.headline);
  if (!head) throw new Error(`headline ${manifest.headline} is not in the manifest`);
  const runsFile = {
    repo: manifest.repo,
    headline: manifest.headline,
    correctness: correctness(runs, head.git_sha),
    runs,
    sizes,
    claim: latencyClaim(sizes),
    missing: (manifest.missing ?? []).map((x) => ({
      gh_run: x.gh_run,
      url: `${manifest.repo}/actions/runs/${x.gh_run}`,
      note: x.note,
    })),
  };
  return { manifest, summaries, runsFile, headline: head };
}

// ---------- formatting (docs) ----------

export const fmtN = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 3 });
export const fmtMs = (n) => `${fmtN(n)} ms`;
export const fmtPct = (rate) => `${roundTo(rate * 100, 2).toFixed(2)}%`;
const spreadMs = (s) => (s.min === s.max ? fmtMs(s.median) : `${fmtMs(s.median)} (${fmtN(s.min)}–${fmtN(s.max)})`);
const spreadPct = (s) =>
  s.min === s.max ? fmtPct(s.median) : `${fmtPct(s.median)} (${fmtPct(s.min)}–${fmtPct(s.max)})`;
const yes = (b) => (b ? "yes" : "no");
const runLink = (r) => `[${r.gh_run}](${r.url})`;
const SCENARIO = {
  H: "Full SLUICE, waiting room on",
  SMOKE: "Full SLUICE, waiting room on",
  B0: "No locks, no idempotency keys",
  B1: "Locks, no idempotency keys",
  B2: "Locks and keys, no waiting room",
};
const GENERATED =
  "_Generated by `task results:build` from `docs/results/ci/*/summary.json`; `task verify:results` fails if this block drifts._";

function blockHeadline({ headline: h, summaries }) {
  const s = summaries[h.run_id];
  const a = s.audit;
  return [
    "| H 50,000 on GitHub Actions | |",
    "|---|---|",
    `| Users | ${fmtN(h.users)} |`,
    `| Peak in the system at once | ${fmtN(h.peak_in_system)} |`,
    `| Seats sold / capacity | ${fmtN(h.seats_sold)} / ${fmtN(s.config.seats)} |`,
    `| Oversold seats | ${a.oversold} |`,
    `| Duplicate charges | ${a.duplicate_charges} |`,
    `| Orphan charges | ${a.orphan_charges} |`,
    `| Unresolved users | ${a.unresolved_users} |`,
    `| Auditor | ${a.passed ? "passed" : "FAILED"}, exit ${a.exit_code}, settled in ${fmtN(a.settle_s)} s |`,
    `| Requests that failed at the client | ${fmtPct(s.errors.rate)} of ${fmtN(s.load.requests)}: ${fmtN(s.errors.timeouts)} timeouts, ${fmtN(s.errors.transport)} transport errors, ${fmtN(s.errors["5xx"])} 5xx. Each user retried with backoff until answered |`,
    `| Run | ${runLink(h)} · commit \`${h.git_sha}\` · ${h.provider} runner, ${s.env.cpus} vCPU / ${fmtN(s.env.ram_gb)} GB, shared by the stack and the load generator |`,
    `| Generator-bound | ${yes(h.generator_bound)} (lag p99 ${fmtMs(h.generator_lag_p99_ms)})${h.generator_bound ? ": no latency is reported from this run" : ""} |`,
    "",
    GENERATED,
  ].join("\n");
}

function blockCorrectness({ runsFile }) {
  const c = runsFile.correctness;
  const byId = Object.fromEntries(runsFile.runs.map((r) => [r.run_id, r]));
  const rows = c.runs.map((x) => {
    const r = byId[x.run_id];
    const a = r.audit;
    return `| ${runLink(r)} | ${r.scenario} ${fmtN(r.users)} | ${r.provider} | ${a.oversold ?? "n/a"} | ${a.duplicate_charges ?? "n/a"} | ${a.orphan_charges ?? "n/a"} | ${fmtN(r.unresolved)} | ${a.passed ? "pass" : "FAIL"} |`;
  });
  return [
    `**${c.runs_clean} of ${c.runs_expected_clean}** runs at commit \`${c.git_sha}\` that are meant to pass had every invariant at 0 and the auditor passing; the ${c.baselines_total} deliberately broken baselines (B0, B1) were caught by the auditor in ${c.baselines_caught} of ${c.baselines_total}.`,
    "",
    "| GitHub run | Scenario · users | Runner | Oversold | Duplicate charges | Orphan charges | Unresolved | Audit |",
    "|---|---|---|---|---|---|---|---|",
    ...rows,
    "",
    GENERATED,
  ].join("\n");
}

function blockLatency({ runsFile }) {
  const byId = Object.fromEntries(runsFile.runs.map((r) => [r.run_id, r]));
  const rows = runsFile.sizes.map((z) => {
    const runs = z.runs
      .map((r) => `${runLink(byId[r.run_id])} ${r.provider}${r.generator_bound ? " (generator-bound, excluded)" : ""}`)
      .join("<br>");
    const l = z.latency;
    const provs = [...new Set(z.runs.filter((r) => !r.generator_bound).map((r) => r.provider))];
    const note = provs.length === 1 && z.runs_unbound > 1 ? ` (all ${provs[0]})` : "";
    return `| ${z.scenario} ${fmtN(z.users)}${note} | ${z.runs_unbound} of ${z.runs_total} | ${runs} | ${l ? spreadMs(l.checkout_p95_ms) : "n/a"} | ${l ? spreadMs(l.checkout_p99_ms) : "n/a"} | ${l ? spreadMs(l.status_p95_ms) : "n/a"} | ${l ? spreadMs(l.join_p95_ms) : "n/a"} | ${z.error_rate ? spreadPct(z.error_rate) : "n/a"} |`;
  });
  return [
    "| Scenario · users | Runs used (not generator-bound) | Runs and runner | Checkout p95 | Checkout p99 | Queue status p95 | Queue join p95 | Error rate |",
    "|---|---|---|---|---|---|---|---|",
    ...rows,
    "",
    "Each cell is the **median** over the runs that were not generator-bound, with the min–max range in brackets when there is more than one run. Latency is measured by the swarm from each request's intended start, on a 4-vCPU GitHub runner whose CPU the swarm shares with the whole stack. GitHub hands each run whichever machine is free (AWS- or Azure-hosted, by the runner's kernel), and latency follows the machine more than the user count: compare sizes only together with their runner column.",
    "",
    GENERATED,
  ].join("\n");
}

function blockRuns({ runsFile }) {
  const rows = runsFile.runs.map(
    (r) =>
      `| ${runLink(r)} | ${r.scenario} | ${fmtN(r.users)} | \`${r.git_sha}\` | ${r.provider} | ${yes(r.generator_bound)} | ${r.audit.passed ? "pass" : "fail"} (exit ${r.audit.exit_code}) | ${fmtN(r.unresolved)} | ${r.role}${r.note ? `: ${r.note}` : ""} |`,
  );
  const missing = runsFile.missing.map(
    (m) => `| [${m.gh_run}](${m.url}) | H | 50,000 | | | | fail | | history: ${m.note} |`,
  );
  return [
    "| GitHub run | Scenario | Users | Commit | Runner | Generator-bound | Audit | Unresolved | Role |",
    "|---|---|---|---|---|---|---|---|---|",
    ...rows,
    ...missing,
    "",
    GENERATED,
  ].join("\n");
}

function blockBaselines({ runsFile }) {
  const rows = runsFile.runs
    .filter((r) => r.role === "baseline" || r.role === "headline")
    .map((r) => {
      const a = r.audit;
      const c = (v) => (v === null ? "n/a" : fmtN(v));
      const expect =
        r.scenario === "B0" || r.scenario === "B1" ? "fail expected: the auditor must catch it" : "pass expected";
      return `| ${r.scenario} ${fmtN(r.users)} | ${SCENARIO[r.scenario] ?? r.scenario} | ${c(a.oversold)} | ${c(a.duplicate_charges)} | ${c(a.orphan_charges)} | ${c(a.ticket_order_consistency)} | ${c(r.unresolved)} | ${a.passed ? "pass" : "fail"} (${expect}) | ${runLink(r)} ${r.provider} |`;
    });
  return [
    "| Run | Build | Oversold | Duplicate charges | Orphan charges | Ticket/order mismatches | Unresolved | Audit | GitHub run, runner |",
    "|---|---|---|---|---|---|---|---|---|",
    ...rows,
    "",
    GENERATED,
  ].join("\n");
}

function blockClaim({ runsFile }) {
  const c = runsFile.claim;
  if (c.status === "pending") {
    return [
      `**Latency: PENDING.** ${c.reason[0].toUpperCase()}${c.reason.slice(1)}. The rule: the median at the largest H size with at least 3 runs that are not generator-bound, with its range and runners. When the runs land: download them into \`loadtest/results/\`, then \`task results:build -- --curate\` and \`task verify:results\`; this block then fills itself in.`,
      "",
      GENERATED,
    ].join("\n");
  }
  return [
    `**Latency:** checkout p95 **${fmtMs(c.checkout_p95_ms.median)}** at ${fmtN(c.users)} users: the median of ${c.runs} CI runs that were not generator-bound (range ${fmtN(c.checkout_p95_ms.min)}–${fmtMs(c.checkout_p95_ms.max)}; runners ${c.providers.join(", ")}; 4 vCPU shared by the stack and the load generator). Queue status p95 ${spreadMs(c.status_p95_ms)}.`,
    "",
    GENERATED,
  ].join("\n");
}

export const BLOCKS = {
  headline: blockHeadline,
  correctness: blockCorrectness,
  latency: blockLatency,
  runs: blockRuns,
  baselines: blockBaselines,
  claim: blockClaim,
};

const blockRE = /<!-- results:begin ([a-z]+) -->\n[\s\S]*?\n?<!-- results:end \1 -->/g;

/** Rewrites every generated block of a doc; unknown block names are an error. */
export function applyBlocks(text, ctx, file) {
  return text.replace(blockRE, (_, name) => {
    const render = BLOCKS[name];
    if (!render) throw new Error(`${file}: unknown results block "${name}"`);
    return `<!-- results:begin ${name} -->\n${render(ctx)}\n<!-- results:end ${name} -->`;
  });
}

// ---------- web files ----------

function timeseriesJSON(h, s) {
  const csv = readText(join(CI_DIR, h.run_id, "timeseries.csv")).trim();
  const [head, ...lines] = csv.split("\n");
  const columns = head.split(",");
  // An empty cell (the stats sampler had no reading that second) stays null:
  // never turn a missing value into a 0.
  const rows = lines.map((l) =>
    l.split(",").map((v, i) => (v === "" ? null : columns[i] === "sold_out" ? (v === "true" ? 1 : 0) : Number(v))),
  );
  for (const r of rows) {
    if (r.some((v) => Number.isNaN(v))) throw new Error(`non-numeric row in ${h.run_id}/timeseries.csv: ${r}`);
  }
  return { source: source(h, s), t0: s.timing.t0, columns, rows };
}

function source(h, s) {
  return {
    kind: "ci",
    run_id: h.run_id,
    git_sha: h.git_sha,
    scenario: h.scenario,
    started_at: s.started_at,
    from: `docs/results/ci/${h.run_id}`,
    url: h.url,
    provider: h.provider,
    generator_bound: h.generator_bound,
    generator_lag_p99_ms: h.generator_lag_p99_ms,
    note: h.generator_bound
      ? `CI run on a 4-vCPU GitHub runner (${h.provider}) shared by the stack and the load generator. The generator was CPU-starved (lag p99 ${fmtMs(h.generator_lag_p99_ms)}), so this run's latency is not a claim; its counts and audit are`
      : `CI run on a 4-vCPU GitHub runner (${h.provider}) shared by the stack and the load generator`,
  };
}

function baselinesJSON(runsFile, h, s) {
  const runs = runsFile.runs
    .filter((r) => r.role === "baseline" || r.role === "headline")
    .map((r) => ({
      run_id: r.run_id,
      scenario: r.scenario,
      from: `docs/results/ci/${r.run_id}`,
      url: r.url,
      provider: r.provider,
      generator_bound: r.generator_bound,
      users: r.users,
      queue: r.scenario === "H" || r.scenario === "SMOKE",
      git_sha: r.git_sha,
      tickets: r.tickets,
      unresolved: r.unresolved,
      seats_sold: r.seats_sold,
      audit: r.audit,
      checkout_p95_ms: r.latency ? r.latency.checkout_p95_ms : null,
      error_rate: r.error_rate,
      peak_in_system: r.peak_in_system,
    }));
  return { source: source(h, s), runs };
}

/** path (repo-relative) -> expected content, for every generated file. */
export function outputs() {
  const ctx = load();
  const { runsFile, headline: h, summaries } = ctx;
  const s = summaries[h.run_id];
  const files = new Map();
  const web = (name) => `web/public/results/latest/${name}`;
  files.set(web("summary.json"), readText(join(CI_DIR, h.run_id, "summary.json")));
  files.set(web("timeseries.json"), JSON.stringify(timeseriesJSON(h, s)) + "\n");
  files.set(web("baselines.json"), JSON.stringify(baselinesJSON(runsFile, h, s), null, 2) + "\n");
  files.set(web("runs.json"), JSON.stringify(runsFile, null, 2) + "\n");
  for (const d of DOCS) {
    const p = join(ROOT, d);
    if (existsSync(p)) files.set(d, applyBlocks(readText(p), ctx, d));
  }
  return { files, ctx };
}
