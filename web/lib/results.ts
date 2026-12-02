// Results arithmetic shared by the build script (scripts/build-replay.mjs),
// the verifier (scripts/verify-results.mjs) and the web app. Pure functions,
// no I/O and no React, so `node --test` runs them directly (Node 24 strips
// the types) and the browser gets the same numbers the docs get.
//
// The rules (P8b, CLAUDE.md rule 5):
// - Latency only from runs that are not generator-bound.
// - Per size: the MEDIAN across every non-bound run of that scenario and user
//   count, with the min-max range and each run's runner provider. No run is
//   picked; a bound run is listed but never enters a latency figure.
// - The latency claim is the median at the largest H size with at least
//   CLAIM_MIN_RUNS non-bound runs, or "pending" when there is none.

export const CLAIM_MIN_RUNS = 3;
export const CLAIM_SCENARIO = "H";

export type Provider = "aws" | "azure" | "unknown";

/** "Linux 7.0.0-1020-azure x86_64" in runner.md -> "azure". */
export function providerFromRunnerMd(text: string): Provider {
  const m = /^Linux \S+-(aws|azure)\b/m.exec(text);
  return m ? (m[1] as Provider) : "unknown";
}

/** Median of a non-empty list (mean of the middle two for an even count). */
export function median(values: readonly number[]): number {
  if (values.length === 0) throw new Error("median of an empty list");
  const v = [...values].sort((a, b) => a - b);
  const mid = Math.floor(v.length / 2);
  return v.length % 2 === 1 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

/** One curated run, as the build script reads it (summary + manifest). */
export interface RunRow {
  run_id: string;
  gh_run: number;
  url: string;
  role: "headline" | "size" | "baseline" | "smoke" | "history";
  note: string;
  scenario: string;
  users: number;
  git_sha: string;
  started_at: string;
  provider: Provider;
  generator_bound: boolean;
  generator_lag_p99_ms: number;
  peak_in_system: number;
  requests: number;
  seats_sold: number;
  tickets: number;
  unresolved: number;
  audit: {
    mode: string;
    passed: boolean;
    exit_code: number;
    oversold: number | null;
    duplicate_charges: number | null;
    orphan_charges: number | null;
    ticket_order_consistency: number | null;
    unresolved_users: number | null;
  };
  /** null for a generator-bound run: its latency is never published. */
  latency: RunLatency | null;
  error_rate: number;
  drain_s: number;
}

export interface RunLatency {
  checkout_p95_ms: number;
  checkout_p99_ms: number;
  status_p95_ms: number;
  join_p95_ms: number;
  session_p95_ms: number;
}

export const LATENCY_METRICS = [
  "checkout_p95_ms",
  "checkout_p99_ms",
  "status_p95_ms",
  "join_p95_ms",
  "session_p95_ms",
] as const;
export type LatencyMetric = (typeof LATENCY_METRICS)[number];

export interface Spread {
  median: number;
  min: number;
  max: number;
}

export interface SizeAggregate {
  key: string; // "H-30000"
  scenario: string;
  users: number;
  runs_total: number;
  runs_unbound: number;
  /** Every run of this size: id, provider, bound. Bound runs are listed, never counted. */
  runs: { run_id: string; provider: Provider; generator_bound: boolean }[];
  /** null when every run of this size was generator-bound. */
  latency: Record<LatencyMetric, Spread> | null;
  error_rate: Spread | null;
}

function spread(values: number[]): Spread {
  return { median: median(values), min: Math.min(...values), max: Math.max(...values) };
}

/**
 * Per scenario + user count: median and range over the non-bound runs.
 * Only scenarios that run the full system with the queue (H, SMOKE) are
 * aggregated; baselines are reported per run.
 */
export function aggregateSizes(runs: readonly RunRow[]): SizeAggregate[] {
  const groups = new Map<string, RunRow[]>();
  for (const r of runs) {
    if (r.scenario !== "H" && r.scenario !== "SMOKE") continue;
    if (r.role === "history") continue; // older code: kept for the story, not for the numbers
    const key = `${r.scenario}-${r.users}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  const out: SizeAggregate[] = [];
  for (const [key, rs] of groups) {
    const unbound = rs.filter((r) => !r.generator_bound && r.latency !== null);
    let latency: Record<LatencyMetric, Spread> | null = null;
    if (unbound.length > 0) {
      const l = {} as Record<LatencyMetric, Spread>;
      for (const m of LATENCY_METRICS) l[m] = spread(unbound.map((r) => (r.latency as RunLatency)[m]));
      latency = l;
    }
    out.push({
      key,
      scenario: rs[0].scenario,
      users: rs[0].users,
      runs_total: rs.length,
      runs_unbound: unbound.length,
      runs: rs.map((r) => ({ run_id: r.run_id, provider: r.provider, generator_bound: r.generator_bound })),
      latency,
      error_rate: unbound.length > 0 ? spread(unbound.map((r) => r.error_rate)) : null,
    });
  }
  // Largest first, H before SMOKE at equal size.
  return out.sort((a, b) => b.users - a.users || a.scenario.localeCompare(b.scenario));
}

export type LatencyClaim =
  | {
      status: "claimed";
      key: string;
      users: number;
      runs: number;
      providers: Provider[];
      checkout_p95_ms: Spread;
      status_p95_ms: Spread;
    }
  | { status: "pending"; reason: string };

/** The resume latency: largest H size with >= CLAIM_MIN_RUNS non-bound runs. */
export function latencyClaim(sizes: readonly SizeAggregate[]): LatencyClaim {
  const ok = sizes
    .filter((s) => s.scenario === CLAIM_SCENARIO && s.runs_unbound >= CLAIM_MIN_RUNS && s.latency !== null)
    .sort((a, b) => b.users - a.users);
  if (ok.length === 0) {
    const have = sizes
      .filter((s) => s.scenario === CLAIM_SCENARIO)
      .map((s) => `${s.users}: ${s.runs_unbound}`)
      .join(", ");
    return {
      status: "pending",
      reason: `no ${CLAIM_SCENARIO} size has ${CLAIM_MIN_RUNS} runs that are not generator-bound yet (non-bound runs per size: ${have || "none"})`,
    };
  }
  const s = ok[0];
  const lat = s.latency as Record<LatencyMetric, Spread>;
  return {
    status: "claimed",
    key: s.key,
    users: s.users,
    runs: s.runs_unbound,
    providers: s.runs.filter((r) => !r.generator_bound).map((r) => r.provider),
    checkout_p95_ms: lat.checkout_p95_ms,
    status_p95_ms: lat.status_p95_ms,
  };
}

/** Invariant counts that must be 0 in a run that is meant to pass. */
const INVARIANTS = [
  "oversold",
  "duplicate_charges",
  "orphan_charges",
  "ticket_order_consistency",
  "unresolved_users",
] as const;

/** True when the auditor passed and every invariant count it applies is 0. */
export function invariantsClean(r: RunRow): boolean {
  return r.audit.passed && r.audit.exit_code === 0 && r.unresolved === 0 && INVARIANTS.every((k) => !r.audit[k]);
}

export interface Correctness {
  git_sha: string;
  /** Runs at this commit that are meant to pass (every scenario except B0/B1). */
  runs_expected_clean: number;
  /** ... and of those, how many had every invariant at 0 with the audit passing. */
  runs_clean: number;
  runs: { run_id: string; scenario: string; users: number; clean: boolean }[];
  /** B0/B1: runs built to break, where the auditor must catch it (audit fails). */
  baselines_caught: number;
  baselines_total: number;
}

/**
 * Correctness across every run of the headline's commit: all runs meant to
 * pass, and whether the deliberately broken baselines were caught.
 */
export function correctness(runs: readonly RunRow[], gitSha: string): Correctness {
  const atSha = runs.filter((r) => r.git_sha === gitSha && r.role !== "history");
  const broken = atSha.filter((r) => r.scenario === "B0" || r.scenario === "B1");
  const meant = atSha.filter((r) => r.scenario !== "B0" && r.scenario !== "B1");
  return {
    git_sha: gitSha,
    runs_expected_clean: meant.length,
    runs_clean: meant.filter(invariantsClean).length,
    runs: meant.map((r) => ({ run_id: r.run_id, scenario: r.scenario, users: r.users, clean: invariantsClean(r) })),
    baselines_caught: broken.filter((r) => !r.audit.passed && r.audit.exit_code === 1).length,
    baselines_total: broken.length,
  };
}

/** The file the site and the verifier read (web/public/results/latest/runs.json). */
export interface RunsFile {
  repo: string;
  headline: string;
  correctness: Correctness;
  runs: RunRow[];
  sizes: SizeAggregate[];
  claim: LatencyClaim;
  /** Runs named in the manifest whose artifact is not curated (no numbers). */
  missing: { gh_run: number; url: string; note: string }[];
}

/** Round to `decimals` places, half away from zero (how every page prints). */
export function roundTo(v: number, decimals: number): number {
  const f = 10 ** decimals;
  return (Math.sign(v) * Math.round(Math.abs(v) * f)) / f;
}
