"""Merge the clear cases into the site file. Model-free. Usage: merge_clear.py [--write]

Adds a description only for pairs that have none in the site file, and only from a text that passes today's rules
(blank_fill.fails). Order of preference, from the blind grade of 100 duplicate pairs (overnight 72, lane 20, tie 8):
overnight, then lane/pool, then blank-fill. Pairs with no passing text are left for the edit pass. Never changes an existing
site entry. Writes atomically, after a dated backup.
"""
import sys, json, glob, os, shutil, time, collections
K = "/Users/eddy/Developer/projects/font-pond-desc-kit/scripts/descriptions"
WRITE = "--write" in sys.argv
sys.argv = ["x"]; sys.path[:0] = [K]
import blank_fill as BF
R, W, FP, jl = BF.R, BF.W, BF.FP, BF.jl
SITE = FP + "src/data/pair-descriptions.json"
site = jl(SITE, {})
lane = {}
for f in glob.glob(W + "grok/handoff/lane*/out/b*.json"): lane.update(jl(f, {}))
srcs = [("overnight", jl(W + "overnight/collected-new.json", {})), ("lane", lane),
        ("pool", jl(W + "grok/gen-missing/full-texts.json", {})), ("blankfill", jl(W + "blank-fill/texts.json", {}))]
prof, _ = R.load("sonnet"); prof["_names"] = {}
add, by, skipped = {}, collections.Counter(), collections.Counter()
ids = set()
for _, d in srcs: ids |= set(d)
for i in sorted(ids):
    if i in site or i not in R.pairs: continue
    for name, d in srcs:
        t = d.get(i)
        if isinstance(t, str) and not BF.fails(i, t, prof):
            add[i] = t; by[name] += 1; break
    else: skipped["no passing text (edit pass)"] += 1
print("site now", len(site), "| to add", len(add), dict(by), "| left for edit pass", dict(skipped))
if WRITE:
    bk = W + f"backup-site-pair-descriptions-before-merge-{time.strftime('%Y-%m-%d-%H%M')}.json"
    shutil.copy2(SITE, bk); print("backup:", bk)
    assert not set(add) & set(site)
    new = {**site, **add}
    tmp = SITE + ".tmp"; json.dump(new, open(tmp, "w"), ensure_ascii=False, indent=1)
    chk = json.load(open(tmp))
    assert len(chk) == len(site) + len(add) and all(chk[i] == t for i, t in site.items()), "verify failed"
    os.replace(tmp, SITE); print("written:", len(chk), "entries")
    json.dump(add, open(W + "edit-pass/merged-clear-ids.json", "w"))
