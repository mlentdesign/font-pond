"""Haiku trial of the Font Pond fact check (2026-12-01). Test only: same prompt, word lists and compare() as Sonnet,
same 100 planted + 100 clean texts as the Grok pilot. Runs on the Claude subscription. Writes only in check2-haiku/,
which ledger.py does not read, so nothing here counts as checked. Usage: check2_haiku.py <per call> | smoke"""
import sys, json, os, re, time, subprocess, concurrent.futures as cf
H = os.path.dirname(os.path.abspath(__file__)) + "/"; D = os.path.dirname(H.rstrip("/")) + "/"; G = D + "check2-grok/"
src = open(G + "check2_sonnet_ref.py").read().replace("/Users/mel/.cache/font-pond-blank-fill/kit", "/Users/eddy/Developer/projects/font-pond-desc-kit").replace("/Users/mel/", "/Users/eddy/").replace('O = D + "check2/"', 'O = D + "check2-haiku/"')
arg = sys.argv[1]; sys.argv = ["x", "none"]
exec(src.split("texts = json.load")[0].replace('mode = sys.argv[1]; arg = sys.argv[2] if len(sys.argv) > 2 else None; sys.argv = ["x"]; ', ""))
MODEL = "claude-haiku-5-5"
def ask(chunk):
    lab = {"k%d" % n: c for n, c in enumerate(chunk, 1)}
    body = "\n\n".join(f"[{k}]\nHeading font: {R.pairs[i]['h']['name']}\nBody font: {R.pairs[i]['b']['name']}\nDescription: {t}" for k, (i, t) in lab.items())
    cmd = ["claude", "-p", "--model", MODEL, "--system-prompt", SYSTEM, "--tools", "", "--disable-slash-commands", "--strict-mcp-config", "--no-session-persistence", "--setting-sources", "", "--effort", "low", "--output-format", "json"]
    env = {k: v for k, v in os.environ.items() if k not in ("ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "ANTHROPIC_BASE_URL")}
    env.update(CLAUDE_CODE_DISABLE_AUTO_MEMORY="1", MAX_THINKING_TOKENS="0")
    r = None
    try:
        r = subprocess.run(cmd, input=body, capture_output=True, text=True, timeout=300, env=env, cwd="/tmp")
        d = json.loads(r.stdout)
        open(H + "calls.log", "a").write(json.dumps({"n": len(chunk), "usage": d.get("usage"), "models": list((d.get("modelUsage") or {}).keys()), "usd_list": d.get("total_cost_usd")}) + "\n")
        res = json.loads(re.search(r"\{.*\}", d.get("result", ""), re.S).group(0))
        return {lab[k][0]: c for k, v in res.items() if k in lab and (c := clean(v))}
    except Exception as e:
        open(H + "errors.log", "a").write(json.dumps({"err": repr(e)[:200], "rc": getattr(r, "returncode", None), "out": getattr(r, "stdout", "")[:800], "stderr": getattr(r, "stderr", "")[:400]}) + "\n")
        return {}
texts = json.load(open(D + "merged-final.json"))
rows = lambda p: [json.loads(l) for l in open(p)]
ids = [x["id"] for x in rows(G + "pilot4-A.jsonl")][:100]
planted = dict(list(json.load(open(G + "pilot3-planted.json")).items())[:100])
sets = {"A": [(i, texts[i]) for i in ids], "P": [(i, x["text"]) for i, x in planted.items()]}
if arg == "smoke":
    print(len(ask(sets["P"][:2])), "of 2 answered"); sys.exit()
N = int(arg)
for name, items in sets.items():
    out = H + f"haiku-{name}-per{N}.jsonl"; done = load(out)
    for _ in range(3):
        todo = [c for c in items if c[0] not in done]
        if not todo: break
        with cf.ThreadPoolExecutor(3) as ex, open(out, "a") as f:
            for res in ex.map(ask, [todo[a:a + N] for a in range(0, len(todo), N)]):
                for i, v in res.items():
                    x = {"key": i, "id": i, "v": v, "why": compare(i, v), "by": MODEL}; done[i] = x
                    f.write(json.dumps(x, ensure_ascii=False) + "\n")
def score(a, p):
    a = {x["id"]: x for x in rows(a) if x["id"] in ids}; p = {x["id"]: x for x in rows(p) if x["id"] in planted}
    c = sum(1 for i, x in planted.items() if i in p and x["expect"] in compare(i, p[i]["v"]))
    return f"caught {c}/100 (answered {len(p)}) | clean flagged {sum(1 for i in a if compare(i, a[i]['v']))}/{len(a)}"
print(f"haiku {N} per call:", score(H + f"haiku-A-per{N}.jsonl", H + f"haiku-P-per{N}.jsonl"))
print("sonnet same texts:", score(G + "pilot4-A.jsonl", G + "pilot4-P.jsonl"))
print("grok 5 same texts:", score(G + "pilot-A.jsonl", G + "pilot-P.jsonl"))
