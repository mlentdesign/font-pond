"""One guard for every Font Pond fact-check runner, on any Mac, any model (2026-11-28).
done_ids(): every description id already read, from EVERY result file in check2/ and
check2-grok/ (any *.jsonl except pilot/test/verify files), so a new runner's output counts
automatically. acquire(): one runner at a time across both Macs (the lock file syncs);
refuses while another live runner holds it, stale after 15 minutes without a heartbeat.
A runner must call acquire() then filter its work with done_ids() before every round."""
import glob, json, os, socket, sys, time
from pathlib import Path
EP = Path.home() / "Developer/projects/font-pond/data-out/desc-work/edit-pass"
LOCK = EP / "check2-grok/RUNNING.lock"
SKIP = ("old-prompt", "canary", "pilot", "test", "verify", "calls", "vin")
def result_files():
    return [f for d in ("check2", "check2-grok") for f in sorted(glob.glob(str(EP / d / "*.jsonl")))
            if not any(s in os.path.basename(f) for s in SKIP)]
EXPECT = EP / "check2-grok/EXPECTED-COUNTS.json"
def _lines(f):
    return sum(1 for _ in open(f, errors="ignore"))
def record():
    """Runner calls this when it stops: every result file and its line count, so a Mac whose
    sync is behind refuses to start instead of re-reading work it cannot see yet."""
    old = json.loads(EXPECT.read_text()) if EXPECT.exists() else {}
    for f in result_files():
        k = os.path.relpath(f, EP); old[k] = max(old.get(k, 0), _lines(f))
    EXPECT.write_text(json.dumps(old, indent=1))
def check_complete():
    if not EXPECT.exists(): sys.exit("REFUSED: EXPECTED-COUNTS.json missing (sync behind?)")
    for k, n in json.loads(EXPECT.read_text()).items():
        p = EP / k
        if not p.exists() or _lines(p) < n:
            sys.exit(f"REFUSED: {k} has {_lines(p) if p.exists() else 0} results here but {n} were recorded. "
                     "This Mac has not received the other runner's work yet (sync behind). Starting now would redo it.")
def done_ids():
    check_complete()
    out = set()
    for f in result_files():
        for l in open(f, errors="ignore"):
            try: out.add(json.loads(l)["id"])
            except Exception: pass
    return out
def _read():
    try: return json.loads(LOCK.read_text())
    except Exception: return None
def acquire(who):
    me = {"host": socket.gethostname(), "pid": os.getpid(), "who": who, "beat": time.time()}
    cur = _read()
    if cur and time.time() - cur["beat"] < 900 and not (cur["host"] == me["host"] and cur["pid"] == me["pid"]):
        sys.exit(f"REFUSED: {cur['who']} on {cur['host']} (pid {cur['pid']}) is already running the fact check. "
                 "Two runners would read the same descriptions. Stop it first, or wait 15 minutes if it died.")
    LOCK.write_text(json.dumps(me))
def beat(who): acquire(who)
def release():
    record(); cur = _read()
    if cur and cur["host"] == socket.gethostname() and cur["pid"] == os.getpid(): LOCK.unlink()
if __name__ == "__main__":
    if "--record" in sys.argv: record()
    d = done_ids(); print("result files:", *[os.path.relpath(f, EP) for f in result_files()], sep="\n  ")
    print(f"done {len(d)} | lock {_read()}")
