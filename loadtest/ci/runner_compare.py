#!/usr/bin/env python3
"""Compare CI rush runs side by side: runner provider, load, stack CPU cost and
latency at equal load (P8b runner-variance analysis).

usage: python -I loadtest/ci/runner_compare.py <run dir> [<run dir> ...]

Reads only files in each run directory (runner.md, summary.json,
timeseries.csv, docker-stats.csv.gz); changes nothing. For every run it prints:

- provider: "aws" or "azure", from the kernel line in runner.md
  (for example "Linux 7.0.0-1020-azure"), else "unknown"
- stack cores: mean CPU of every container except the swarm while the swarm
  ran (docker stats; the same window as cpu_summary.py)
- stack CPU ms per 1k requests: stack cores x window seconds / requests
- per-route p50/p95 from summary.json
- "equal-load" latency: the median of the per-second p95_status_ms and
  p95_checkout_ms over the seconds whose rps_total lies in each band, so two
  runs are compared at the same offered load, not over different mixes.
"""

import csv
import gzip
import json
import os
import re
import statistics
import sys
from collections import defaultdict

BANDS = [(500, 1500), (1500, 2500), (2500, 3700)]


def provider(run_dir):
    try:
        with open(os.path.join(run_dir, "runner.md"), encoding="utf-8") as f:
            text = f.read()
    except OSError:
        return "unknown"
    m = re.search(r"^Linux \S+-(aws|azure)\b", text, re.M)
    return m.group(1) if m else "unknown"


def stack_cpu(run_dir):
    path = os.path.join(run_dir, "docker-stats.csv.gz")
    if not os.path.exists(path):
        return None
    rows = []
    with gzip.open(path, "rt", newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            try:
                rows.append((int(r["ts_unix"]), r["name"], float(r["cpu_pct"].rstrip("%")) / 100))
            except (KeyError, ValueError):
                continue
    swarm_ts = sorted({ts for ts, name, _ in rows if name.startswith("sluice-rush-run-")})
    if len(swarm_ts) < 2:
        return None
    window = set(swarm_ts)
    stack = defaultdict(float)
    swarm = defaultdict(float)
    for ts, name, cores in rows:
        if ts not in window:
            continue
        if name.startswith("sluice-rush-run-"):
            swarm[ts] += cores
        else:
            stack[ts] += cores
    seconds = swarm_ts[-1] - swarm_ts[0]
    s = [stack[t] for t in swarm_ts]
    return {
        "samples": len(swarm_ts),
        "window_s": seconds,
        "stack_cores_mean": statistics.fmean(s),
        "stack_cores_p95": sorted(s)[min(len(s) - 1, int(0.95 * len(s)))],
        "swarm_cores_mean": statistics.fmean(swarm[t] for t in swarm_ts),
    }


def equal_load(run_dir):
    out = {}
    with open(os.path.join(run_dir, "timeseries.csv"), newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    for lo, hi in BANDS:
        st, co = [], []
        for r in rows:
            rps = float(r["rps_total"] or 0)
            if lo <= rps < hi and float(r["t"]) >= 0:
                st.append(float(r["p95_status_ms"] or 0))
                if float(r["p95_checkout_ms"] or 0) > 0:
                    co.append(float(r["p95_checkout_ms"]))
        out[f"{lo}-{hi}"] = (
            len(st),
            round(statistics.median(st), 1) if st else None,
            round(statistics.median(co), 1) if co else None,
        )
    return out


def main():
    if len(sys.argv) < 2:
        print(__doc__, file=sys.stderr)
        return 2
    for d in sys.argv[1:]:
        with open(os.path.join(d, "summary.json"), encoding="utf-8") as f:
            s = json.load(f)
        lat = s["latency_ms"]
        cpu = stack_cpu(d)
        print(f"== {s['run_id']}  provider={provider(d)}  scenario={s['scenario']} users={s['config']['users']}")
        print(
            f"   generator_bound={s['generator']['generator_bound']} lag_p99_ms={s['generator']['lag_p99_ms']}"
            f" requests={s['load']['requests']} peak_rps={s['load']['peak_rps']} mean_rps={s['load']['mean_rps']}"
            f" error_rate={s['errors']['rate']:.4f} drain_s={s['timing']['drain_s']}"
        )
        if cpu:
            per1k = cpu["stack_cores_mean"] * cpu["window_s"] / s["load"]["requests"] * 1e6
            print(
                f"   stack_cores mean={cpu['stack_cores_mean']:.2f} p95={cpu['stack_cores_p95']:.2f}"
                f" swarm_cores mean={cpu['swarm_cores_mean']:.2f} window_s={cpu['window_s']}"
                f" samples={cpu['samples']} stack_cpu_ms_per_1k_requests={per1k:.1f}"
            )
        routes = ["session", "join", "status", "hold", "order", "pay", "checkout"]
        print("   p50/p95 ms: " + ", ".join(f"{r} {lat[r]['p50']}/{lat[r]['p95']}" for r in routes if lat[r]["n"]))
        print("   equal-load (rps band: seconds, median per-second status p95 ms, checkout p95 ms): " + str(equal_load(d)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
