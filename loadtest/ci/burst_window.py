# Errors and per-second peaks in the T0 burst (T-5 s to T+15 s inclusive) per run, from timeseries.csv.
# usage: python -I loadtest/ci/burst_window.py <run dir> ...
import csv, sys
for d in sys.argv[1:]:
    rows = list(csv.DictReader(open(f"{d}/timeseries.csv", encoding="utf-8")))
    tot = sum(float(r["errors"]) for r in rows)
    win = [r for r in rows if -5 <= float(r["t"]) <= 15]
    err = sum(float(r["errors"]) for r in win)
    pk = max(float(r["rps_total"]) for r in win)
    st = max(float(r["p95_status_ms"]) for r in win)
    share = f"{100 * err / tot:.0f}%" if tot else "n/a"
    print(f"{d.split('/')[-1]}: errors total={tot:.0f} in[-5,15]={err:.0f} share={share} max_rps={pk:.0f} max_status_p95_ms={st:.1f}")
