import sys, json, glob, collections
K = "/Users/eddy/Developer/projects/font-pond-desc-kit/scripts/descriptions"
sys.argv = ["x"]
sys.path[:0] = [K]
import blank_fill as BF
R = BF.R; W = BF.W; FP = BF.FP
jl = BF.jl
src = {}
src["site"] = jl(FP + "src/data/pair-descriptions.json", {})
lane = {}
for f in glob.glob(W + "grok/handoff/lane*/out/b*.json"): lane.update(jl(f, {}))
src["lanes"] = lane
src["pool"] = jl(W + "grok/gen-missing/full-texts.json", {})
src["overnight"] = jl(W + "overnight/collected-new.json", {})
src["blankfill"] = jl(W + "blank-fill/texts.json", {})
for k, v in src.items(): print(k, len(v))
prof, learned = R.load("sonnet"); prof["_names"] = {}
cache = {}
def bad(i, t):
    key = (i, t)
    if key not in cache:
        try: cache[key] = BF.fails(i, t, prof)
        except Exception as e: cache[key] = ["error " + type(e).__name__]
    return cache[key]
allids = set()
for v in src.values(): allids |= set(v)
print("pairs with any text", len(allids), "of", len(R.pairs))
n = collections.Counter(); states = collections.Counter(); ex = {}
for i in allids:
    if i not in R.pairs: n["not in pairs"] += 1; continue
    have = {k: v[i] for k, v in src.items() if i in v and isinstance(v[i], str)}
    n[len(have)] += 1
    st = {k: not bad(i, t) for k, t in have.items()}
    key = (tuple(sorted(have)), tuple(st[k] for k in sorted(have)))
    states[key] += 1
    ex.setdefault(key, i)
print(dict(n))
for k, c in sorted(states.items(), key=lambda x: -x[1]): print(c, k)
json.dump({"|".join(map(str, k)): v for k, v in ex.items()}, open("/private/tmp/claude-502/-Users-eddy/66122a08-5e48-4a99-b2ab-9bb8d8328af8/scratchpad/dup_examples.json", "w"))

print("---- failure reasons for pairs with NO passing text")
need = {}
for i in allids:
    if i not in R.pairs: continue
    have = {k: v[i] for k, v in src.items() if i in v and isinstance(v[i], str)}
    if any(not bad(i, t) for t in have.values()): continue
    need[i] = {k: bad(i, t) for k, t in have.items()}
print("need an edit:", len(need))
def cat(c):
    c = BF.B.plain(c) if hasattr(BF.B, "plain") else c
    return c[:48]
tops = collections.Counter(); combos = collections.Counter(); by = collections.Counter()
for i, d in need.items():
    for k, f in d.items():
        by[k] += 1
        cs = sorted({cat(c) for c in f})
        combos[(k, tuple(cs))] += 1
print(dict(by))
for (k, cs), c in combos.most_common(40): print(c, k, cs)
json.dump(need, open("/private/tmp/claude-502/-Users-eddy/66122a08-5e48-4a99-b2ab-9bb8d8328af8/scratchpad/need.json", "w"))

print("---- duplicates detail")
import os, re
ED = W + "edit-pass/"; os.makedirs(ED, exist_ok=True)
same = 0; pick = {}; both_pass = 0
for i in allids:
    if i not in R.pairs: continue
    have = {k: v[i] for k, v in src.items() if i in v and isinstance(v[i], str)}
    if len(have) == 2:
        a, b = list(have.values())
        if a.strip() == b.strip(): same += 1
        ok = [k for k, t in have.items() if not bad(i, t)]
        if len(ok) == 2: both_pass += 1
        pick[i] = ok
print("identical text pairs:", same, "both pass:", both_pass, "of", len(pick))
def kind(c):
    if c == "each font name must appear exactly once": return "name"
    m = re.match(r"words-(\d+)", c)
    if m: return "near" if int(m[1]) <= 42 else "real"
    m = re.match(r"sentence-length-(\d+)", c)
    if m: return "near" if int(m[1]) <= 26 else "real"
    return "real"
wl = {"real": {}, "near": {}, "name": {}}
for i, d in need.items():
    ks = {kind(c) for f in d.values() for c in f}
    t = "real" if "real" in ks else ("near" if "near" in ks else "name")
    wl[t][i] = {"from": list(d)[0], "fails": list(d.values())[0]}
for t, v in wl.items(): json.dump(v, open(ED + f"worklist-{t}.json", "w"), indent=0)
json.dump({i: ok for i, ok in pick.items()}, open(ED + "duplicates-passing-sources.json", "w"))
print({t: len(v) for t, v in wl.items()})
