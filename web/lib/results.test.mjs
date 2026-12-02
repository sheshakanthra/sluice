// Unit tests for lib/results.ts: `pnpm --dir web test` (node --test; Node 24
// strips the TypeScript types on import).
import assert from "node:assert/strict";
import { test } from "node:test";

import { aggregateSizes, correctness, latencyClaim, median, providerFromRunnerMd, roundTo } from "./results.ts";

test("median: odd, even, unsorted input, and never an empty list", () => {
  const cases = [
    [[628.7], 628.7],
    [[4661.2, 334.8, 628.7], 628.7],
    [[3948.5, 939, 2465.8], 2465.8],
    [[1, 3], 2],
    [[10, 1, 4, 2], 3],
  ];
  for (const [values, want] of cases) assert.equal(median(values), want, JSON.stringify(values));
  assert.throws(() => median([]));
});

test("provider comes from the runner kernel line", () => {
  const cases = [
    ["nproc: 4\nLinux 7.0.0-1018-aws x86_64\ndocker 29.4.2", "aws"],
    ["Linux 7.0.0-1020-azure x86_64", "azure"],
    ["Linux 6.8.0-generic x86_64", "unknown"],
    ["", "unknown"],
  ];
  for (const [md, want] of cases) assert.equal(providerFromRunnerMd(md), want, md);
});

test("roundTo rounds half away from zero", () => {
  assert.equal(roundTo(35.07539, 2), 35.08);
  assert.equal(roundTo(0.125, 2), 0.13);
  assert.equal(roundTo(628.7, 0), 629);
  assert.equal(roundTo(-1.25, 1), -1.3);
});

function run(over) {
  return {
    run_id: "ci-1-h-30000",
    gh_run: 1,
    url: "u",
    role: "size",
    note: "",
    scenario: "H",
    users: 30000,
    git_sha: "abc1234",
    started_at: "",
    provider: "aws",
    generator_bound: false,
    generator_lag_p99_ms: 1,
    peak_in_system: 29000,
    requests: 1,
    seats_sold: 500,
    tickets: 400,
    unresolved: 0,
    audit: {
      mode: "normal",
      passed: true,
      exit_code: 0,
      oversold: 0,
      duplicate_charges: 0,
      orphan_charges: 0,
      ticket_order_consistency: 0,
      unresolved_users: 0,
    },
    latency: { checkout_p95_ms: 100, checkout_p99_ms: 200, status_p95_ms: 5, join_p95_ms: 10, session_p95_ms: 20 },
    error_rate: 0,
    drain_s: 100,
    ...over,
  };
}
const lat = (p95) => ({
  checkout_p95_ms: p95,
  checkout_p99_ms: p95,
  status_p95_ms: 1,
  join_p95_ms: 1,
  session_p95_ms: 1,
});

test("a generator-bound run is listed but never enters a latency figure", () => {
  const sizes = aggregateSizes([
    run({ run_id: "a", latency: lat(334.8) }),
    run({ run_id: "b", latency: lat(628.7) }),
    run({ run_id: "c", latency: lat(4661.2), provider: "azure" }),
    run({ run_id: "d", generator_bound: true, latency: null }),
  ]);
  assert.equal(sizes.length, 1);
  const [z] = sizes;
  assert.equal(z.runs_total, 4);
  assert.equal(z.runs_unbound, 3);
  assert.deepEqual(z.latency.checkout_p95_ms, { median: 628.7, min: 334.8, max: 4661.2 });
  assert.deepEqual(
    z.runs.map((r) => [r.run_id, r.generator_bound]),
    [
      ["a", false],
      ["b", false],
      ["c", false],
      ["d", true],
    ],
  );
});

test("sizes: per scenario and user count, largest first; history and baselines left out", () => {
  const sizes = aggregateSizes([
    run({ run_id: "s", scenario: "SMOKE", users: 5000 }),
    run({ run_id: "h20", users: 20000 }),
    run({ run_id: "h50", users: 50000, generator_bound: true, latency: null }),
    run({ run_id: "old", users: 50000, role: "history" }),
    run({ run_id: "b2", scenario: "B2", users: 10000, role: "baseline" }),
  ]);
  assert.deepEqual(
    sizes.map((z) => [z.key, z.runs_total, z.latency === null]),
    [
      ["H-50000", 1, true],
      ["H-20000", 1, false],
      ["SMOKE-5000", 1, false],
    ],
  );
});

test("claim: the largest H size with at least 3 non-bound runs, else pending", () => {
  const three = (users, p95s, extra = {}) =>
    p95s.map((p, i) => run({ run_id: `${users}-${i}`, users, latency: lat(p), ...extra }));
  const cases = [
    {
      name: "30k has 3, 50k is bound",
      runs: [
        run({ run_id: "h50", users: 50000, generator_bound: true, latency: null }),
        ...three(30000, [334.8, 628.7, 4661.2]),
        ...three(20000, [939, 2465.8, 3948.5]),
      ],
      want: { status: "claimed", key: "H-30000", median: 628.7 },
    },
    {
      name: "30k has only 2 non-bound runs: falls back to 20k",
      runs: [
        ...three(30000, [334.8, 628.7]),
        run({ run_id: "x", users: 30000, generator_bound: true, latency: null }),
        ...three(20000, [939, 2465.8, 3948.5]),
      ],
      want: { status: "claimed", key: "H-20000", median: 2465.8 },
    },
    {
      name: "one run per size: pending",
      runs: [run({ run_id: "a", users: 30000 }), run({ run_id: "b", users: 20000 })],
      want: { status: "pending" },
    },
    {
      name: "SMOKE never makes the claim",
      runs: three(5000, [1, 2, 3], { scenario: "SMOKE" }),
      want: { status: "pending" },
    },
  ];
  for (const c of cases) {
    const got = latencyClaim(aggregateSizes(c.runs));
    assert.equal(got.status, c.want.status, c.name);
    if (c.want.status === "claimed") {
      assert.equal(got.key, c.want.key, c.name);
      assert.equal(got.checkout_p95_ms.median, c.want.median, c.name);
    } else {
      assert.match(got.reason, /generator-bound/, c.name);
    }
  }
});

test("correctness: runs meant to pass at the headline commit, and the broken baselines caught", () => {
  const broken = (scenario) =>
    run({
      run_id: scenario,
      scenario,
      role: "baseline",
      audit: { ...run({}).audit, passed: false, exit_code: 1, duplicate_charges: 18 },
    });
  const c = correctness(
    [
      run({ run_id: "h50", users: 50000 }),
      run({ run_id: "b2", scenario: "B2", role: "baseline" }),
      broken("B0"),
      broken("B1"),
      run({ run_id: "old", git_sha: "5fed0c9", unresolved: 12967 }),
      run({ run_id: "bad", unresolved: 2, audit: { ...run({}).audit, passed: false, exit_code: 1 } }),
    ],
    "abc1234",
  );
  assert.equal(c.runs_expected_clean, 3);
  assert.equal(c.runs_clean, 2);
  assert.deepEqual(
    c.runs.map((r) => [r.run_id, r.clean]),
    [
      ["h50", true],
      ["b2", true],
      ["bad", false],
    ],
  );
  assert.equal(c.baselines_caught, 2);
  assert.equal(c.baselines_total, 2);
});
