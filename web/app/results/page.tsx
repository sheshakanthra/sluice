"use client";

// Results (DESIGN-BRIEF §3, design-system/pages/results.md): the audit
// certificate. Correctness first (the H 50,000 CI run and every run on its
// commit), latency second (per-size medians over runs that are not
// generator-bound, with range and runner), then the charts, the baselines and
// every run with its link. Every number is a field of results/latest/*.json,
// which scripts/build-replay.mjs builds from docs/results/ci (ADR 0021).

import { CircleCheck, CircleX, ExternalLink, FileJson, Info } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { ReactNode } from "react";

import { formatT } from "@/components/dashboard";
import { Notice } from "@/components/notices";
import { SiteHeader } from "@/components/site-header";
import { Perforation, TicketStub } from "@/components/ticket-stub";
import { formatCount } from "@/lib/format";
import {
  type BaselineRun,
  RESULTS_BASE,
  type ReplaySource,
  type RunSummary,
  useBaselines,
  useRuns,
  useSummary,
  useTimeseries,
} from "@/lib/replay";
import type { Provider, RunRow, RunsFile, SizeAggregate, Spread } from "@/lib/results";
import { cn } from "@/lib/utils";

const REPO = "https://github.com/sheshakanthra/sluice";

const ResultsCharts = dynamic(() => import("@/components/results-charts"), {
  ssr: false,
  loading: () => (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3" aria-busy="true" aria-label="Loading charts">
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="h-80 animate-pulse rounded-xl bg-sunk motion-reduce:animate-none" />
      ))}
    </div>
  ),
});

const ms = (v: number) => `${formatCount(v)} ms`;
const pct = (v: number) => `${(Math.round(v * 10000) / 100).toFixed(2)}%`;
const spreadMs = (s: Spread) =>
  s.min === s.max ? ms(s.median) : `${ms(s.median)} (${formatCount(s.min)}–${formatCount(s.max)})`;
const PROVIDER: Record<Provider, string> = { aws: "AWS-hosted", azure: "Azure-hosted", unknown: "unknown host" };

export default function ResultsPage() {
  const sum = useSummary();
  const ts = useTimeseries();
  const base = useBaselines();
  const runs = useRuns();
  const s = sum.data;
  const r = runs.data;
  return (
    <>
      <SiteHeader nav current="/results/" />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-4 pt-8 pb-16 sm:px-8 sm:pt-12">
        {sum.error || runs.error ? (
          <Notice tone="danger" title="The results files could not be loaded">
            <p>results/latest/summary.json or runs.json is missing from this build.</p>
          </Notice>
        ) : !s || !ts.data || !r ? (
          <HeadlineSkeleton />
        ) : (
          <>
            <Headline s={s} src={ts.data.source} />
            <SameCommit runs={r} />
            <Latency runs={r} />
            <Methodology s={s} />
            <section aria-labelledby="charts-title" className="flex flex-col gap-6">
              <SectionTitle
                id="charts-title"
                eyebrow="Charts"
                title={`The ${formatCount(s.config.users)}-user rush, second by second`}
              >
                One row per second from the headline run&apos;s timeseries.csv. The dashed lines mark T0 and the moment
                the last seat sold. Latency isn&apos;t charted for this run: its load generator was CPU-starved.
              </SectionTitle>
              <ResultsCharts samples={ts.data.samples} soldOutT={s.timing.sold_out_s ?? null} />
            </section>
          </>
        )}
        {base.data && <BaselineMatrix runs={base.data.runs} />}
        {r && <AllRuns runs={r} />}
        {s && ts.data && <Environment s={s} src={ts.data.source} />}
      </main>
    </>
  );
}

function HeadlineSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading results" className="flex flex-col gap-6">
      <div className="h-24 w-full max-w-xl animate-pulse rounded-sm bg-sunk motion-reduce:animate-none" />
      <div className="h-64 animate-pulse rounded-xl bg-sunk motion-reduce:animate-none" />
    </div>
  );
}

function SectionTitle({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex max-w-3xl flex-col gap-2">
      <p className="sign-label text-accent-strong">{eyebrow}</p>
      <h2 id={id} className="font-display text-4xl leading-[2.75rem] font-semibold text-balance text-ink">
        {title}
      </h2>
      {children && <p className="text-base leading-6 text-pretty text-ink-muted">{children}</p>}
    </div>
  );
}

function RunLink({ url, gh, className }: { url: string; gh: number; className?: string }) {
  return (
    <a
      href={url}
      className={cn(
        "inline-flex min-h-6 cursor-pointer items-center gap-1 font-semibold text-navy underline decoration-1 underline-offset-4 transition-[text-decoration-thickness] duration-150 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy",
        className,
      )}
    >
      <span className="tabular">{gh}</span>
      <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
    </a>
  );
}

function Pass({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 font-semibold", ok ? "text-ink" : "text-danger")}>
      {ok ? (
        <CircleCheck aria-hidden="true" className="size-4 text-success" />
      ) : (
        <CircleX aria-hidden="true" className="size-4" />
      )}
      {children}
    </span>
  );
}

function Headline({ s, src }: { s: RunSummary; src: ReplaySource }) {
  const a = s.audit;
  const gh = Number(/^ci-(\d+)-/.exec(src.run_id)?.[1] ?? 0);
  const stat = (k: string, v: ReactNode, sub: ReactNode) => (
    <div className="flex flex-col gap-1 px-6 py-6 sm:px-8">
      <dt className="sign-label text-ink-muted">{k}</dt>
      <dd className="tabular font-display text-5xl leading-none font-semibold text-ink sm:text-6xl">{v}</dd>
      <dd className="text-sm leading-5 text-ink-subtle">{sub}</dd>
    </div>
  );
  return (
    <section aria-labelledby="results-title" className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <p className="sign-label text-accent-strong">Results · correctness first</p>
        <h1
          id="results-title"
          className="max-w-3xl font-display text-[2.5rem] leading-[1.1] font-semibold text-balance text-ink sm:text-5xl sm:leading-[3.5rem]"
        >
          {formatCount(s.config.users)} people, {formatCount(s.config.seats)} seats, {a?.oversold ?? "—"} sold twice.
        </h1>
        <p className="sign-label inline-flex w-fit flex-wrap items-center gap-2 rounded-sm bg-sunk px-3 py-2 text-navy">
          CI run <RunLink url={src.url} gh={gh} /> · commit {src.git_sha} · {PROVIDER[src.provider]} GitHub runner
        </p>
        <p className="flex max-w-3xl gap-2 text-sm leading-5 text-ink-muted">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{src.note}.</span>
        </p>
      </div>

      <TicketStub aria-label="Headline numbers">
        <dl className="grid grid-cols-1 divide-y divide-rule sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
          {stat("People in the rush", formatCount(s.config.users), "simulated users, one connection each")}
          {stat("Peak in the system", formatCount(s.load.peak_in_system), "joined and not yet answered, at once")}
          {stat(
            "Seats sold",
            formatCount(s.outcomes.seats_sold),
            `of ${formatCount(s.config.seats)}, sold out at ${s.timing.sold_out_s !== null ? formatT(s.timing.sold_out_s) : "—"}`,
          )}
          {stat("Left without an answer", formatCount(s.outcomes.UNRESOLVED), "every user got a ticket or a clear no")}
        </dl>
        <Perforation />
        <dl className="grid grid-cols-1 sm:grid-cols-3">
          {(
            [
              ["Oversold seats", a?.oversold ?? null],
              ["Duplicate charges", a?.duplicate_charges ?? null],
              ["Orphan charges", a?.orphan_charges ?? null],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-4 px-6 py-5 sm:px-8">
              <dt className="sign-label text-ink-muted">{k}</dt>
              <dd className="flex items-center gap-2">
                {v === 0 ? (
                  <CircleCheck aria-label="pass" className="size-5 text-success" />
                ) : (
                  <CircleX aria-label="fail" className="size-5 text-danger" />
                )}
                <span className="tabular font-display text-4xl leading-none font-semibold text-ink">{v ?? "—"}</span>
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-1 bg-sunk px-6 py-4 text-sm leading-5 text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>
            Auditor {a?.passed ? "passed" : "failed"}: exit {a?.exit_code ?? "—"} after settling {a?.settle_s ?? "—"} s,
            reading Postgres and the PSP&apos;s own ledger
          </p>
          <p>
            Outcomes: {formatCount(s.outcomes.TICKET)} tickets · {formatCount(s.outcomes.SOLD_OUT)} told sold out ·{" "}
            {formatCount(s.outcomes.PAYMENT_FAILED)} payment failed
          </p>
        </div>
      </TicketStub>
      <p className="flex max-w-3xl gap-2 text-sm leading-5 text-ink-muted">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>
          Not a clean run at the request level: {pct(s.errors.rate)} of {formatCount(s.load.requests)} requests failed
          at the client ({formatCount(s.errors.timeouts)} timeouts, {formatCount(s.errors.transport)} transport errors,{" "}
          {formatCount(s.errors["5xx"])} 5xx). Each simulated user retried with backoff until it reached a final
          outcome, so nobody was left without an answer. This is a correctness result on 4 shared vCPUs, not a capacity
          figure.
        </span>
      </p>
    </section>
  );
}

function SameCommit({ runs }: { runs: RunsFile }) {
  const c = runs.correctness;
  const byId = new Map(runs.runs.map((r) => [r.run_id, r]));
  return (
    <section aria-labelledby="commit-title" className="flex flex-col gap-6">
      <SectionTitle
        id="commit-title"
        eyebrow="Every run on this commit"
        title={`${c.runs_clean} of ${c.runs_expected_clean} runs: every invariant 0`}
      >
        Each run meant to pass on commit {c.git_sha}, at every size: oversold, duplicate and orphan charges and
        unresolved users all 0, audit passed. The {c.baselines_total} deliberately broken baselines were caught in{" "}
        {c.baselines_caught} of {c.baselines_total} (below).
      </SectionTitle>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {c.runs.map((x) => {
          const r = byId.get(x.run_id) as RunRow;
          return (
            <li
              key={x.run_id}
              className="flex items-center justify-between gap-4 rounded-xl border border-rule bg-card px-4 py-3"
            >
              <span className="flex flex-col gap-0.5">
                <span className="tabular font-semibold text-ink">
                  {x.scenario} {formatCount(x.users)}
                </span>
                <span className="text-sm text-ink-muted">
                  <RunLink url={r.url} gh={r.gh_run} /> · {r.provider}
                </span>
              </span>
              <Pass ok={x.clean}>{x.clean ? "all 0" : "violation"}</Pass>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Latency({ runs }: { runs: RunsFile }) {
  const byId = new Map(runs.runs.map((r) => [r.run_id, r]));
  const claim = runs.claim;
  const onlyProvider = (z: SizeAggregate) => {
    const p = [...new Set(z.runs.filter((r) => !r.generator_bound).map((r) => r.provider))];
    return p.length === 1 && z.runs_unbound > 1 ? p[0] : null;
  };
  return (
    <section aria-labelledby="latency-title" className="flex flex-col gap-6">
      <SectionTitle id="latency-title" eyebrow="Latency, second" title="A median over runs, with its range">
        {claim.status === "claimed"
          ? `Checkout p95 (hold, order and pay, timed by the swarm from each request's intended start) is a median of ${ms(claim.checkout_p95_ms.median)} over ${claim.runs} runs at ${formatCount(claim.users)} users, ranging from ${ms(claim.checkout_p95_ms.min)} to ${ms(claim.checkout_p95_ms.max)}. `
          : `${claim.reason}. `}
        Only runs whose load generator kept up count, so a generator-bound run (the{" "}
        {formatCount(byId.get(runs.headline)?.users ?? 0)}-user headline) proves correctness only.
      </SectionTitle>
      <div
        className="overflow-x-auto rounded-xl border border-rule bg-card"
        tabIndex={0}
        role="region"
        aria-labelledby="latency-title"
      >
        <table className="w-full min-w-[880px] text-left text-sm leading-5">
          <caption className="sr-only">
            Latency per size: median and range over runs that are not generator-bound
          </caption>
          <thead className="bg-sunk">
            <tr>
              {["Size", "Runs and runner", "Checkout p95", "Queue status p95", "Queue join p95", "Error rate"].map(
                (h) => (
                  <th
                    key={h}
                    scope="col"
                    className="sign-label px-4 py-3 font-semibold whitespace-nowrap text-ink-muted"
                  >
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {runs.sizes.map((z) => {
              const l = z.latency;
              const only = onlyProvider(z);
              return (
                <tr key={z.key} className="border-t border-rule align-top">
                  <th scope="row" className="px-4 py-3 font-semibold whitespace-nowrap text-ink">
                    <span className="tabular">
                      {z.scenario} {formatCount(z.users)}
                    </span>
                    <span className="block text-xs font-normal text-ink-subtle">
                      {z.runs_unbound} of {z.runs_total} runs used{only ? `, all ${only}` : ""}
                    </span>
                  </th>
                  <td className="px-4 py-3 text-ink-muted">
                    <ul className="flex flex-col gap-1">
                      {z.runs.map((x) => {
                        const r = byId.get(x.run_id) as RunRow;
                        return (
                          <li key={x.run_id} className="flex flex-wrap items-center gap-x-2">
                            <RunLink url={r.url} gh={r.gh_run} />
                            <span>
                              {x.provider}
                              {x.generator_bound ? ", generator-bound: excluded" : ""}
                              {r.latency ? ` · ${ms(r.latency.checkout_p95_ms)}` : ""}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </td>
                  <td className="tabular px-4 py-3 font-semibold text-ink">
                    {l ? spreadMs(l.checkout_p95_ms) : "n/a"}
                  </td>
                  <td className="tabular px-4 py-3 text-ink">{l ? spreadMs(l.status_p95_ms) : "n/a"}</td>
                  <td className="tabular px-4 py-3 text-ink">{l ? spreadMs(l.join_p95_ms) : "n/a"}</td>
                  <td className="tabular px-4 py-3 text-ink">
                    {z.error_rate
                      ? z.error_rate.min === z.error_rate.max
                        ? pct(z.error_rate.median)
                        : `${pct(z.error_rate.median)} (${pct(z.error_rate.min)}–${pct(z.error_rate.max)})`
                      : "n/a"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex max-w-3xl flex-col gap-3 text-base leading-6 text-pretty text-ink-muted">
        <p>
          <strong className="text-ink">Why the range is wide.</strong> Every run gets one shared 4-vCPU GitHub runner
          for the whole stack and the load generator, and GitHub places it on whichever machine is free: AWS- or
          Azure-hosted, by the runner&apos;s kernel. The difference shows in the burst at T0, when most people arrive
          within seconds: the AWS-hosted runs absorbed it with no errors, while most Azure-hosted runs saturated for
          those seconds. Azure runs also differ among themselves.
        </p>
        <p>
          So compare sizes only together with their runners. A size whose runs all landed on one kind of machine says
          more about that machine than about the user count. Each number is a median over the runs that count, never one
          picked run.
        </p>
      </div>
    </section>
  );
}

function Methodology({ s }: { s: RunSummary }) {
  const steps = [
    {
      title: "A real swarm",
      body: `${formatCount(s.config.users)} simulated people, each its own state machine with its own connection: session, join, poll status, hold, order, pay. ${s.config.arrival ? `Arrivals: ${s.config.arrival}.` : ""} Seed ${s.config.seed ?? "—"}.`,
    },
    {
      title: "The full stack",
      body: `${s.config.api_replicas} API replicas behind Caddy, a worker and MockPay, on Postgres ${s.env.postgres} and Redis ${s.env.redis} with durability on. Holds last ${s.config.hold_ttl_s} s, payment holds ${s.config.payment_hold_ttl_s} s.`,
    },
    {
      title: "Measured at the client",
      body: "Latency is timed by the swarm from each request's intended start, so a slow generator counts against SLUICE. A run whose generator falls behind (lag p99 over 100 ms) is marked generator-bound, and its latency is never shown.",
    },
    {
      title: "Audited afterwards",
      body: "The auditor settles payments, then checks every invariant in Postgres and in the PSP's own ledger: oversold seats, duplicate and orphan charges, quotas, stuck holds, inventory drift, unresolved users. Any non-zero count fails the run.",
    },
  ];
  return (
    <section
      aria-labelledby="method-title"
      className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-16"
    >
      <SectionTitle id="method-title" eyebrow="Methodology" title="How the numbers were made">
        The short version of docs/LOADTEST.md §1–4. Nothing is sampled, scaled or picked from several runs.
      </SectionTitle>
      <ol className="flex flex-col">
        {steps.map((st, i) => (
          <li key={st.title} className="grid grid-cols-[40px_1fr] gap-x-4 sm:gap-x-6">
            <div className="flex flex-col items-center">
              <span className="tabular flex size-10 items-center justify-center rounded-full border-2 border-navy bg-card font-display text-lg font-bold text-navy">
                {i + 1}
              </span>
              {i < steps.length - 1 && <span aria-hidden="true" className="w-0.5 flex-1 bg-navy" />}
            </div>
            <div className={cn("flex flex-col gap-1 pt-1.5", i < steps.length - 1 && "pb-8")}>
              <h3 className="font-display text-2xl leading-8 font-semibold text-ink uppercase">{st.title}</h3>
              <p className="max-w-prose text-base leading-6 text-pretty text-ink-muted">{st.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const SCENARIO_COPY: Record<string, string> = {
  B0: "No locks, no keys",
  B1: "Locks, no idempotency",
  B2: "Locks + idempotency, no queue",
  SMOKE: "Full SLUICE, with the queue",
  H: "Full SLUICE, with the queue",
};

function Cell({ v, good }: { v: number | null | undefined; good: boolean }) {
  if (v === null || v === undefined) return <span className="text-ink-subtle">n/a</span>;
  return <Pass ok={good}>{formatCount(v)}</Pass>;
}

function BaselineMatrix({ runs }: { runs: BaselineRun[] }) {
  return (
    <section aria-labelledby="matrix-title" className="flex flex-col gap-6">
      <SectionTitle id="matrix-title" eyebrow="Baselines" title="Take a guarantee away and it breaks">
        The same swarm against deliberately weakened builds on CI, in direct mode (no waiting room). B0 and B1 are meant
        to fail: they prove the auditor sees the damage. B2 keeps every guarantee except the waiting room.
      </SectionTitle>
      <div
        className="overflow-x-auto rounded-xl border border-rule bg-card"
        tabIndex={0}
        role="region"
        aria-labelledby="matrix-title"
      >
        <table className="w-full min-w-[880px] text-left text-sm leading-5">
          <caption className="sr-only">Baseline matrix: invariants per run</caption>
          <thead className="bg-sunk">
            <tr>
              {[
                "Run",
                "Build",
                "Users",
                "Oversold",
                "Duplicate charges",
                "Orphan charges",
                "Unresolved users",
                "Audit",
                "Runner",
              ].map((h) => (
                <th key={h} scope="col" className="sign-label px-4 py-3 font-semibold whitespace-nowrap text-ink-muted">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {runs.map((r) => {
              const broken = r.scenario === "B0" || r.scenario === "B1";
              return (
                <tr key={r.run_id} className="border-t border-rule">
                  <th scope="row" className="px-4 py-3 font-semibold whitespace-nowrap text-ink">
                    <span className="tabular">{r.scenario}</span>
                    <span className="block text-xs font-normal">
                      <RunLink url={r.url} gh={Number(/^ci-(\d+)-/.exec(r.run_id)?.[1] ?? 0)} />
                    </span>
                  </th>
                  <td className="px-4 py-3 text-ink-muted">{SCENARIO_COPY[r.scenario] ?? r.scenario}</td>
                  <td className="tabular px-4 py-3 text-ink">{formatCount(r.users)}</td>
                  <td className="tabular px-4 py-3">
                    <Cell v={r.audit.oversold} good={r.audit.oversold === 0} />
                  </td>
                  <td className="tabular px-4 py-3">
                    <Cell v={r.audit.duplicate_charges} good={r.audit.duplicate_charges === 0} />
                  </td>
                  <td className="tabular px-4 py-3">
                    <Cell v={r.audit.orphan_charges} good={r.audit.orphan_charges === 0} />
                  </td>
                  <td className="tabular px-4 py-3">
                    <Cell v={r.unresolved} good={r.unresolved === 0} />
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("font-semibold", r.audit.passed ? "text-success" : "text-danger")}>
                      {r.audit.passed ? "Pass" : "Fail"} · exit {r.audit.exit_code}
                    </span>
                    <span className="block text-xs text-ink-subtle">
                      {broken ? (r.audit.passed ? "auditor missed it" : "caught, as expected") : "expected pass"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{r.provider}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-sm leading-5 text-ink-muted">
        Sources: docs/results/ci/&lt;run&gt;/summary.json and audit.json. B0&apos;s seats live in a naive table the
        stack&apos;s counters can&apos;t see, so its count comes from the auditor alone.
      </p>
    </section>
  );
}

function AllRuns({ runs }: { runs: RunsFile }) {
  return (
    <section aria-labelledby="runs-title" className="flex flex-col gap-6">
      <SectionTitle id="runs-title" eyebrow="Every run" title="Open any of them on GitHub">
        Each CI run of the rush workflow that these pages use, with its runner and whether its load generator kept up.
        The history rows are older runs of the headline size, kept for the story of how the headline got here.
      </SectionTitle>
      <div
        className="overflow-x-auto rounded-xl border border-rule bg-card"
        tabIndex={0}
        role="region"
        aria-labelledby="runs-title"
      >
        <table className="w-full min-w-[880px] text-left text-sm leading-5">
          <caption className="sr-only">Every CI run: link, scenario, runner, generator-bound status and audit</caption>
          <thead className="bg-sunk">
            <tr>
              {["GitHub run", "Scenario", "Users", "Commit", "Runner", "Generator-bound", "Audit", "Role"].map((h) => (
                <th key={h} scope="col" className="sign-label px-4 py-3 font-semibold whitespace-nowrap text-ink-muted">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {runs.runs.map((r) => (
              <tr key={r.run_id} className="border-t border-rule align-top">
                <th scope="row" className="px-4 py-3 font-normal whitespace-nowrap">
                  <RunLink url={r.url} gh={r.gh_run} />
                </th>
                <td className="px-4 py-3 text-ink">{r.scenario}</td>
                <td className="tabular px-4 py-3 text-ink">{formatCount(r.users)}</td>
                <td className="tabular px-4 py-3 text-ink-muted">{r.git_sha}</td>
                <td className="px-4 py-3 text-ink-muted">{r.provider}</td>
                <td className="px-4 py-3 text-ink">
                  {r.generator_bound ? `yes (lag p99 ${ms(r.generator_lag_p99_ms)})` : "no"}
                </td>
                <td className="px-4 py-3">
                  <Pass ok={r.audit.passed === !(r.scenario === "B0" || r.scenario === "B1")}>
                    {r.audit.passed ? "pass" : "fail"}
                    {r.unresolved > 0 ? `, ${formatCount(r.unresolved)} unresolved` : ""}
                  </Pass>
                </td>
                <td className="max-w-xs px-4 py-3 text-ink-muted">
                  {r.role}
                  {r.note ? `: ${r.note}` : ""}
                </td>
              </tr>
            ))}
            {runs.missing.map((m) => (
              <tr key={m.gh_run} className="border-t border-rule align-top">
                <th scope="row" className="px-4 py-3 font-normal whitespace-nowrap">
                  <RunLink url={m.url} gh={m.gh_run} />
                </th>
                <td className="px-4 py-3 text-ink-subtle" colSpan={6}>
                  Artifact not curated: no numbers published
                </td>
                <td className="max-w-xs px-4 py-3 text-ink-muted">history: {m.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Environment({ s, src }: { s: RunSummary; src: ReplaySource }) {
  const rows: [string, string][] = [
    ["Runner", `GitHub Actions ubuntu-latest, ${PROVIDER[src.provider]} (headline run)`],
    ["CPUs / RAM", `${s.env.cpus} vCPU / ${s.env.ram_gb} GB, shared by the stack and the load generator`],
    ["Go / Postgres / Redis", `${s.env.go} / ${s.env.postgres} / ${s.env.redis}`],
    ["API replicas", String(s.config.api_replicas)],
    ["Commit", s.git_sha],
    ["Started", new Date(s.started_at).toISOString().replace("T", " ").slice(0, 19) + " UTC"],
  ];
  return (
    <section aria-labelledby="env-title" className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-16">
      <div className="flex flex-col gap-6">
        <SectionTitle id="env-title" eyebrow="Environment" title="Where it ran" />
        <dl className="flex flex-col rounded-xl border border-rule bg-card">
          {rows.map(([k, v]) => (
            <div
              key={k}
              className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-b border-rule px-4 py-3 last:border-b-0 sm:px-6"
            >
              <dt className="text-sm text-ink-muted">{k}</dt>
              <dd className="tabular text-sm font-semibold text-ink">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm leading-5 text-ink-muted">
          One machine with shared CPU: these runs prove correctness under real concurrency, not the capacity of a real
          deployment. MockPay stands in for a payment provider and misbehaves on purpose.
        </p>
      </div>
      <div className="flex flex-col gap-6">
        <SectionTitle id="raw-title" eyebrow="Raw data" title="Check it yourself" />
        <ul className="flex flex-col gap-3">
          {(["summary.json", "timeseries.json", "baselines.json", "runs.json"] as const).map((f) => (
            <li key={f}>
              <a
                href={`${RESULTS_BASE}/${f}`}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-sm border border-rule-strong bg-card px-4 font-semibold text-navy transition-colors duration-150 hover:border-navy hover:bg-sunk focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
              >
                <FileJson aria-hidden="true" className="size-5" />
                {f}
              </a>
            </li>
          ))}
          <li>
            <a
              href={`${REPO}/tree/main/docs/results/ci`}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-sm border border-rule-strong bg-card px-4 font-semibold text-navy transition-colors duration-150 hover:border-navy hover:bg-sunk focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
            >
              <ExternalLink aria-hidden="true" className="size-5" />
              Curated CI runs on GitHub
            </a>
          </li>
        </ul>
        <p className="text-sm leading-5 text-ink-muted">
          Replay the {formatCount(s.config.users)}-user rush on{" "}
          <Link
            href="/control/"
            className="cursor-pointer rounded-sm font-semibold text-navy underline decoration-1 underline-offset-4 transition-[text-decoration-thickness] duration-150 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
          >
            Rush Control
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
