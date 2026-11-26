"""Final merge into the site file. Model-free. Usage: merge_final.py [--write]
Every one of the 60,000 pairs gets one text, in this order of preference:
  1. a rewritten text (real-tier-final-texts.json, then any out-<tier>/texts.json named in REWRITES) that passes fails_writer
  2. the text already live in the site file
  3. the overnight text (pairs that have nothing live)
Prints the plan and the rule check. With --write: dated backup, atomic write in the site file's own format (indent 1, no
escapes, no trailing newline), then re-reads the file and verifies every entry. Never deploys."""
import sys, json, os, shutil, time, collections
K = "/Users/eddy/Developer/projects/font-pond-desc-kit/scripts/descriptions"
WRITE = "--write" in sys.argv
sys.argv = ["x"]; sys.path[:0] = [K]
import blank_fill as BF
R, W, FP, jl = BF.R, BF.W, BF.FP, BF.jl
ED = W + "edit-pass/"; SITE = FP + "src/data/pair-descriptions.json"
REWRITES = ["out-musts/texts.json", "real-tier-final-texts.json", "out-nameall/texts.json", "out-near/texts.json"]   # later files only fill ids not yet set
prof, _ = R.load("sonnet"); prof["_names"] = {}
site = jl(SITE, {}); over = jl(W + "overnight/collected-new.json", {})
wn = jl(ED + "worklist-name.json", {}); wnear = jl(ED + "worklist-near.json", {})
new = {}; src = collections.Counter()
for f in REWRITES:
    for i, t in jl(ED + f, {}).items():
        if i in R.pairs and i not in new and isinstance(t, str) and not BF.fails_writer(i, t, prof): new[i] = t; src["rewritten: " + f] += 1
final = {}
for i in R.pairs:
    if i in new: final[i] = new[i]
    elif i in site: final[i] = site[i]; src["live text kept"] += 1
    elif isinstance(over.get(i), str): final[i] = over[i]; src["overnight text added"] += 1
    else: src["NO TEXT"] += 1
chk = collections.Counter()
for i, t in final.items():
    f = BF.fails(i, t, prof)
    chk["passes every rule" if not f else "repeated name, not rewritten" if i in wn else "1-2 words over" if i in wnear else "OTHER FAIL"] += 1
print("pairs", len(R.pairs), "| texts", len(final), "| blank", len(R.pairs) - len(final))
for k, v in src.most_common(): print(f"  {v:>6} {k}")
print("rule check:", dict(chk))
print("changes to the site file: add", len(set(final) - set(site)), "| replace", sum(1 for i in site if i in final and final[i] != site[i]))
if WRITE:
    assert len(final) == len(R.pairs) and not chk["OTHER FAIL"], "refusing to write: blank pairs or unexpected failures"
    bk = W + f"backup-site-pair-descriptions-before-final-merge-{time.strftime('%Y-%m-%d-%H%M')}.json"
    shutil.copy2(SITE, bk); print("backup:", bk)
    tmp = SITE + ".tmp"; open(tmp, "w").write(json.dumps(final, ensure_ascii=False, indent=1))
    back = json.load(open(tmp)); assert back == final, "verify failed"
    os.replace(tmp, SITE); print("written:", len(back), "entries")
