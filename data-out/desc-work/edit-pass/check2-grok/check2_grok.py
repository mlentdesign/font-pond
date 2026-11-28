"""Font Pond fact check on Grok (2026-11-28). Same design as the Mini's check2.py (Sonnet):
Grok only EXTRACTS claims blind, answers are forced into fixed word lists (clean), and compare()
sets them against measured data with no model. Prompt, word lists and comparison are loaded from
the Sonnet script unchanged. Guardrails: separate output file (Mini keeps its own), labels must
match or the chunk is re-asked, stops at Grok weekly meter >= STOP or at the weekly reset, skips
every id Sonnet already read.
  check2_grok.py pilot [model]   400 clean + 400 planted texts, prints recall vs Sonnet
  check2_grok.py run [model]     the rest of the 60,000, resumable -> grok-out.jsonl
"""
import sys, json, os, re, time, random, subprocess, collections, concurrent.futures as cf
G = os.path.dirname(os.path.abspath(__file__)) + "/"
D = os.path.dirname(G.rstrip("/")) + "/"
src = open(G + "check2_sonnet_ref.py").read()
src = src.replace("/Users/mel/.cache/font-pond-blank-fill/kit", "/Users/eddy/Developer/projects/font-pond-desc-kit").replace("/Users/mel/", "/Users/eddy/")
src = src.replace('O = D + "check2/"', 'O = D + "check2-grok/"')
mode = sys.argv[1]; MODEL = sys.argv[2] if len(sys.argv) > 2 else "grok-4.7-build-fast"
argv = sys.argv; sys.argv = ["x", "none"]
exec(src.split("texts = json.load")[0].replace('mode = sys.argv[1]; arg = sys.argv[2] if len(sys.argv) > 2 else None; sys.argv = ["x"]; ', ""))
sys.argv = argv
sys.path.insert(0, G)
STOP = 99; METER = os.path.expanduser("~/Library/Application Support/GrokMeter/last_usage.json")
def gmeter():
    try:
        u = json.load(open(METER))["usage"]["seven_day"]; return u.get("utilization") or 0, u["resets_at"]
    except Exception: return None, None
RESET = gmeter()[1]
def over():
    m, r = gmeter()
    if m is not None and m >= STOP: return f"weekly meter {m}"
    if r != RESET: return "week reset"
    return None
N = int(os.environ.get("CHUNK", "5"))
BF.meter = lambda: f"grok {gmeter()[0]}"
BUG = []
def one(chunk):
    lab = {"k%d" % n: c for n, c in enumerate(chunk, 1)}
    body = "\n\n".join(f"[{k}]\nHeading font: {R.pairs[i]['h']['name']}\nBody font: {R.pairs[i]['b']['name']}\nDescription: {t}" for k, (_, i, t) in lab.items())
    for _ in range(2):
        try:
            r = subprocess.run(["grok", "-p", body, "-m", MODEL, "--tools", "", "--disable-web-search", "--minimal", "--effort", "low",
                                "--system-prompt-override", SYSTEM, "--output-format", "json", "--cwd", "/tmp"],
                               capture_output=True, text=True, timeout=150, cwd="/tmp")
            d = json.loads(r.stdout); open(O + "calls.log", "a").write(json.dumps({"t": time.time(), "u": d.get("usage")}) + "\n")
            res = json.loads(re.search(r"\{.*\}", d.get("text", ""), re.S).group(0))
            out = {lab[k][0]: c for k, v in res.items() if k in lab and (c := clean(v))}
            if len(out) >= len(lab) - 1: return out
        except Exception as e:
            if isinstance(e, (TypeError, NameError, AttributeError)): BUG.append(repr(e)[:200])
            open(O + "errors.log", "a").write(json.dumps({"t": time.time(), "err": repr(e)[:200], "rc": getattr(locals().get("r"), "returncode", None), "out": getattr(locals().get("r"), "stdout", "")[:1500]}) + "\n")
    return {}
_work = work
def work(items, OUT):
    done = load(OUT); tries = collections.Counter(); calls = 0
    log(f"start {OUT.split('/')[-1]} {MODEL}: {len(items)} items, {len(done)} done, {BF.meter()}")
    import ledger; guard = OUT.endswith("grok-out.jsonl")
    if guard: ledger.acquire("grok check2_grok.py")
    empty = 0; start_n = len(done)
    cap = int(float(os.environ.get("POINTS", "0")) * 520)  # POINTS = Grok weekly % to spend this session (~520 descriptions each)
    while (todo := [k for k in items if k not in done and tries[k] < 3]):
        if guard:
            ledger.beat("grok check2_grok.py"); seen = ledger.done_ids()
            todo = [k for k in todo if items[k][0] not in seen]
            if not todo: break
        if (why := over()): log("stopping: " + why); break
        if cap and len(done) - start_n >= cap: log(f"stopping: session budget of {os.environ['POINTS']} points reached ({len(done)-start_n} read)"); break
        random.shuffle(todo); todo = todo[:int(os.environ.get("PAR", "40")) * N * 2]
        chunks = [[(k, *items[k]) for k in todo[a:a + N]] for a in range(0, len(todo), N)]
        got = 0
        with cf.ThreadPoolExecutor(int(os.environ.get("PAR", "40"))) as ex, open(OUT, "a") as f:
            for r in ex.map(one, chunks):
                calls += 1; got += len(r)
                for k, v in r.items():
                    x = {"key": k, "id": items[k][0], "v": v, "why": compare(items[k][0], v), "by": MODEL}
                    f.write(json.dumps(x, ensure_ascii=False) + "\n"); done[k] = x
                f.flush()
        if BUG: log(f"stopping: bug in our code, not Grok: {BUG[0]}"); raise SystemExit(f"bug: {BUG[0]}")
        for k in todo:
            if k not in done: tries[k] += 1
        log(f"round +{got}/{len(todo)}, {len(done)}/{len(items)}, {calls} calls, {BF.meter()}")
        if got < len(todo) * 0.1:
            empty += 1
            if empty >= 2: log("stopping: two rounds with almost nothing back (usage limit)"); break
            log("almost nothing back: waiting 5 min"); time.sleep(300)
        else: empty = 0
    if guard: ledger.release()
    return done
texts = json.load(open(D + "merged-final.json"))
if mode == "pilot":
    ids = [json.loads(l)["id"] for l in open(G + "pilot4-A.jsonl")][:100]
    planted = dict(list(json.load(open(G + "pilot3-planted.json")).items())[:100])
    A = work({i: (i, texts[i]) for i in ids}, G + "pilot-A.jsonl")
    P = work({i: (i, x["text"]) for i, x in planted.items()}, G + "pilot-P.jsonl")
    caught = sum(1 for i, x in planted.items() if i in P and x["expect"] in P[i]["why"])
    sA = {json.loads(l)["id"]: json.loads(l) for l in open(G + "pilot4-A.jsonl")}
    sP = {json.loads(l)["id"]: json.loads(l) for l in open(G + "pilot4-P.jsonl")}
    scaught = sum(1 for i, x in planted.items() if i in sP and x["expect"] in sP[i]["why"])
    print(f"planted errors caught: grok {caught}/{len(P)} answered of {len(planted)} | sonnet {scaught}/{len(planted)} (same 100)")
    print(f"clean texts flagged: grok {sum(1 for x in A.values() if x['why'])}/{len(A)} | sonnet {sum(1 for x in sA.values() if x['why'])}/{len(sA)}")
    print("meter", gmeter())
elif mode == "canary":  # quality check between units: fresh random 30 planted + 30 clean each time
    tag = time.strftime("%m%d-%H%M%S")
    planted = dict(random.sample(list(json.load(open(G + "pilot3-planted.json")).items()), 30))
    clean_ids = random.sample([json.loads(l)["id"] for l in open(G + "pilot4-A.jsonl") if not json.loads(l)["why"]], 30)
    P = work({i: (i, x["text"]) for i, x in planted.items()}, G + f"canary-P-{tag}.jsonl")
    A = work({i: (i, texts[i]) for i in clean_ids}, G + f"canary-A-{tag}.jsonl")
    caught = sum(1 for i, x in planted.items() if i in P and x["expect"] in P[i]["why"])
    print(json.dumps({"caught": caught, "planted": 30, "answered_p": len(P), "false": sum(1 for x in A.values() if x["why"]), "clean": len(A)}))
elif mode == "run":
    import ledger; seen = ledger.done_ids()
    work({i: (i, texts[i]) for i in sorted(texts) if i in R.pairs and i not in seen}, G + "grok-out.jsonl")
