"""Fact check, second design. Sonnet never judges: it only EXTRACTS what a description claims about each font (blind, it
does not see the measured data). compare() then sets those claims against the measured values, model-free.
Usage: check2.py pilot | run | report <jsonl>
 pilot: the 400 spot ids, three passes: A, B (same texts again, for consistency) and P (texts with a planted opposite).
 run:   all 60,000 from merged-final.json, resumable, appends to check2/out.jsonl.
When almost nothing comes back (usage limit) it waits 15 minutes and tries again until everything is done."""
import sys, json, os, re, time, random, subprocess, collections, concurrent.futures as cf
K = "/Users/mel/.cache/font-pond-blank-fill/kit/scripts/descriptions"
mode = sys.argv[1]; arg = sys.argv[2] if len(sys.argv) > 2 else None; sys.argv = ["x"]; sys.path[:0] = [K]
import blank_fill as BF
R = BF.R; D = "/Users/mel/Developer/projects/font-pond/data-out/desc-work/edit-pass/"
O = D + "check2/"; os.makedirs(O, exist_ok=True); LOG = O + "run.log"; N = 20
SYSTEM = """You read short descriptions of a font pairing and record what each description CLAIMS about each of the two fonts. You are not judging quality and you have no other information about the fonts. A stricter second reader re-checks everything you record, so your job is not to miss a claim: when the words lean one way, even in loose or figurative wording, record that way. Record "?" only when the trait is not mentioned for that font or you cannot tell which font the words are about.
For each font ("h" = the heading font, "b" = the body font, both named for you) record five traits:
"sp" letter spacing, the gaps BETWEEN letters: "tight" (close-set, snug, packed, huddled, crowded), "normal", "loose" (wide-set, generous gaps, letters far apart, spaced-out, uncrowded), or "?". Count figurative wording about how the letters sit together too: packed loose, loosely knit, loosely packed, strung out, letters held apart, set wide are "loose"; tucked close, tightly knit, shoulder to shoulder, packed in are "tight". A tight or loose typeface ("a tight sans-serif") is spacing. "Loose", "relaxed", "tight" or "compact" used for a mood, a hand, a stroke, a personality or a heading is "?". A warning that something "would crowd" at some size is "?".
"ct" stroke contrast, thick versus thin within a letter: "even" (one line weight, monoline, no or barely any thick-thin), "some" (mild or moderate thick-thin), "high" (sharp thick-thin, hairlines against fat strokes), or "?". Strokes that taper at their ends, brushy or inky strokes, and heavy or bold strokes say nothing about contrast: "?".
"lc" lowercase height against the capitals: "short" (small or low lowercase, low x-height, long or towering ascenders), "medium", "tall" (large or big lowercase, high x-height, lowercase nearly as tall as the capitals), or "?". Take care with ascenders and capitals, because they run the opposite way: SHORT, LOW or COMPRESSED ascenders, ascenders that barely clear the x-height, and capitals that rise only slightly above the lowercase all mean a TALL lowercase. LONG ascenders or capitals far above the lowercase mean a SHORT lowercase. "Short" or "big and short" said about how much text to set (a short heading, a few words) is not a trait: ignore it.
"op" the openings of the letters, meaning the gap where a curve ends in c, e, a or s: "closed" (nearly sealed, pinched shut, curve ends almost touching), "medium", "open" (wide mouths, open curve ends, see-through gaps), or "?". Plain "closed letters", "closed shapes", "open letters", and curves that stop short, stay unclosed or never touch (open) do count. The SIZE of the counters or bowls (big, small, tiny, roomy inside) is not this trait: "?".
"cl" class: "serif", "sans" or "?". If the description gives a font serifs (small serifs on its stems, strokes finished with serifs), record "serif" for it even when it also calls that font a sans. When a class word is used for "the text" or "the heading" rather than a named font, it belongs to the font in that role.
Words about mood, size on the page, weight or boldness, or width of the letters are none of these traits: ignore them. "Roomy" or "open" on its own, with no hint whether it means gaps between letters or space inside them, is "?".
Also: "sw": true only if the description explicitly calls the body font the heading (or headline, title) or explicitly sets the heading font as the body or running text. Naming the body font first is not a swap. "bad": true only if the writing is broken: ungrammatical, or a sentence that makes no sense. Stiff or plain is not bad.
Reply with only a JSON object keyed by item label, each value {"h":{"sp":"","ct":"","lc":"","op":"","cl":""},"b":{"sp":"","ct":"","lc":"","op":"","cl":""},"sw":false,"bad":false}. Do not explain."""
VAL = {"sp": {"tight", "normal", "loose", "?"}, "ct": {"even", "some", "high", "?"}, "lc": {"short", "medium", "tall", "?"},
       "op": {"closed", "medium", "open", "?"}, "cl": {"serif", "sans", "?"}}
# measured value -> the claim that is its direct opposite
OPP = {"sp": ("ls", {"tight": "loose", "generous": "tight"}), "ct": ("sc", {"none": "high", "low": "high", "high": "even"}),
       "lc": ("xh", {"low": "tall", "high": "short"}), "op": ("ap", {"closed": "open", "open": "closed"}),
       "cl": ("cls", {"serif": "sans", "sans-serif": "serif", "slab-serif": "sans"})}
SAY = {"sp": {"tight": "tightly spaced letters", "loose": "loosely spaced, airy letters"}, "ct": {"even": "one even line weight", "high": "sharp thick-and-thin contrast"},
       "lc": {"short": "a short lowercase", "tall": "a tall lowercase"}, "op": {"closed": "closed, pinched letter openings", "open": "open letter mouths and roomy counters"}, "cl": {"serif": "a serif", "sans": "a sans-serif"}}
MEAS = {"ls": {"tight": "tightly spaced", "generous": "generously spaced"}, "sc": {"none": "no thick-thin contrast at all", "low": "low thick-thin contrast", "high": "high thick-thin contrast"},
        "xh": {"low": "a low lowercase", "high": "a tall lowercase"}, "ap": {"closed": "closed letter openings", "open": "open letter openings"},
        "cls": {"serif": "a serif", "sans-serif": "a sans-serif", "slab-serif": "a slab serif"}}
def compare(i, v):
    """Reasons this extraction contradicts the measured data (plain sentences the rewriter can act on)."""
    out = []; p = R.pairs[i]
    for s, role in (("h", "heading"), ("b", "body")):
        f = p[s]
        for t, (key, opp) in OPP.items():
            said = (v.get(s) or {}).get(t, "?")
            if opp.get(f.get(key)) == said:
                out.append(f"says {f['name']} ({role}) has {SAY[t][said]}, but it is measured as {MEAS[key][f[key]]}")
    if v.get("sw") is True: out.append("uses the two fonts in the wrong roles (heading and body swapped)")
    if v.get("bad") is True: out.append("the writing is broken or does not make sense")
    return out
def log(s): open(LOG, "a").write(time.strftime("%m-%d %H:%M:%S ") + s + "\n")
def clean(v):
    try:
        ok = {s: {t: (v[s][t] if v[s].get(t) in VAL[t] else "?") for t in VAL} for s in ("h", "b")}
        ok["sw"] = v.get("sw") is True; ok["bad"] = v.get("bad") is True; return ok
    except Exception: return None
def one(chunk):   # chunk = [(key, id, text)]
    lab = {"k%d" % n: c for n, c in enumerate(chunk, 1)}
    body = "\n\n".join(f"[{k}]\nHeading font: {R.pairs[i]['h']['name']}\nBody font: {R.pairs[i]['b']['name']}\nDescription: {t}" for k, (_, i, t) in lab.items())
    cmd = ["claude", "-p", "--model", "sonnet", "--system-prompt", SYSTEM, "--tools", "", "--disable-slash-commands", "--strict-mcp-config", "--no-session-persistence", "--setting-sources", "", "--effort", "low", "--output-format", "json"]
    env = {**os.environ, "CLAUDE_CODE_DISABLE_AUTO_MEMORY": "1", "MAX_THINKING_TOKENS": "0"}
    try:
        r = subprocess.run(cmd, input=body, capture_output=True, text=True, timeout=400, env=env, cwd="/tmp")
        res = json.loads(re.search(r"\{.*\}", json.loads(r.stdout).get("result", ""), re.S).group(0))
        return {lab[k][0]: c for k, v in res.items() if k in lab and (c := clean(v))}
    except Exception: return {}
def load(path):
    d = {}
    if os.path.exists(path):
        for l in open(path):
            try: x = json.loads(l); d[x["key"]] = x
            except Exception: pass
    return d
def work(items, OUT):   # items = {key: (id, text)}
    done = load(OUT); tries = collections.Counter(); t0 = time.time(); calls = 0
    log(f"start {OUT.split('/')[-1]}: {len(items)} items, {len(done)} already done, meter {BF.meter()}")
    while True:
        todo = [k for k in items if k not in done and tries[k] < 4]
        if not todo: break
        random.shuffle(todo); todo = todo[:400]
        chunks = [[(k, *items[k]) for k in todo[a:a + N]] for a in range(0, len(todo), N)]
        got = 0
        with cf.ThreadPoolExecutor(2) as ex, open(OUT, "a") as f:
            for r in ex.map(one, chunks):
                calls += 1; got += len(r)
                for k, v in r.items():
                    x = {"key": k, "id": items[k][0], "v": v, "why": compare(items[k][0], v)}
                    f.write(json.dumps(x, ensure_ascii=False) + "\n"); done[k] = x
                f.flush()
        log(f"round: +{got} of {len(todo)}, {len(done)} of {len(items)} done, {calls} calls, {round((time.time()-t0)/60,1)} min, meter {BF.meter()}")
        if got < len(todo) * 0.1: log("almost nothing came back (usage limit or outage): waiting 15 minutes"); time.sleep(900)
        else:
            for k in todo:
                if k not in done: tries[k] += 1
    log(f"end {OUT.split('/')[-1]}: {len(done)} done, {len(items)-len(done)} unanswered, {sum(1 for x in done.values() if x['why'])} flagged")
    return done
PLANT = [(r"\btightly\b", "loosely", "sp"), (r"\btight\b", "loose", "sp"), (r"\bsnug\b", "airy", "sp"), (r"\bloosely\b", "tightly", "sp"), (r"\bgenerous(ly)? spac", "tight spac", "sp"),
         (r"\btall lowercase\b", "short lowercase", "lc"), (r"\blarge lowercase\b", "small lowercase", "lc"), (r"\bshort lowercase\b", "tall lowercase", "lc"),
         (r"\bopen (counters|mouths|letters|apertures)\b", r"closed \1", "op"), (r"\bclosed (counters|mouths|letters|apertures)\b", r"open \1", "op"),
         (r"\bhigh[- ]contrast\b", "monoline", "ct"), (r"\bmonoline\b", "high-contrast", "ct"), (r"\bsans-serif\b", "serif", "cl")]
texts = json.load(open(D + "merged-final.json"))
if mode == "pilot3":
    # Planted errors written by Sonnet in natural wording (a different prompt from the reader's), one wrong fact each.
    ids = [x["id"] for x in json.load(open(D + "spot-input.json")) if x["id"] in texts]
    PF = O + "pilot3-planted.json"
    planted = json.load(open(PF)) if os.path.exists(PF) else {}
    random.seed(11); want = {}
    for i in ids:
        opts = [(s_, t, key, opp[R.pairs[i][s_].get(key)]) for s_ in ("h", "b") for t, (key, opp) in OPP.items() if opp.get(R.pairs[i][s_].get(key))]
        if opts: want[i] = random.choice(opts)
    WS = """You edit short descriptions of a font pairing to plant ONE deliberate factual error for a test of a fact checker. For each item you are told which font and which wrong fact to state. Rewrite the description so that it clearly states that wrong fact about that font, in natural wording in the same voice as the original and in your own words (do not copy the instruction's wording). If the original says the true opposite about that font, replace it. Change nothing else, keep the length similar. Reply with only a JSON object keyed by item label, each value the rewritten description."""
    def plant(chunk):
        lab = {"k%d" % n: i for n, i in enumerate(chunk, 1)}
        body = "\n\n".join(f"[{k}]\nHeading font: {R.pairs[i]['h']['name']}\nBody font: {R.pairs[i]['b']['name']}\nDescription: {texts[i]}\nWrong fact to plant: {R.pairs[i][want[i][0]]['name']} has {SAY[want[i][1]][want[i][3]]}" for k, i in lab.items())
        cmd = ["claude", "-p", "--model", "sonnet", "--system-prompt", WS, "--tools", "", "--disable-slash-commands", "--strict-mcp-config", "--no-session-persistence", "--setting-sources", "", "--effort", "low", "--output-format", "json"]
        try:
            r = subprocess.run(cmd, input=body, capture_output=True, text=True, timeout=400, env={**os.environ, "CLAUDE_CODE_DISABLE_AUTO_MEMORY": "1", "MAX_THINKING_TOKENS": "0"}, cwd="/tmp")
            res = json.loads(re.search(r"\{.*\}", json.loads(r.stdout).get("result", ""), re.S).group(0))
            return {lab[k]: v for k, v in res.items() if k in lab and isinstance(v, str) and len(v) > 60}
        except Exception: return {}
    for _ in range(3):
        todo = [i for i in want if i not in planted]
        if not todo: break
        with cf.ThreadPoolExecutor(2) as ex:
            for r in ex.map(plant, [todo[a:a + 10] for a in range(0, len(todo), 10)]):
                for i, t in r.items():
                    s_, t_, key, said = want[i]; f = R.pairs[i][s_]
                    planted[i] = {"id": i, "text": t, "trait": t_, "expect": f"says {f['name']} ({'heading' if s_ == 'h' else 'body'}) has {SAY[t_][said]}, but it is measured as {MEAS[key][f[key]]}"}
        json.dump(planted, open(PF, "w"), ensure_ascii=False, indent=1)
    log(f"pilot3 planted {len(planted)} of {len(want)}")
    A = work({i: (i, texts[i]) for i in ids}, O + "pilot3-A.jsonl")
    P = work({i: (i, x["text"]) for i, x in planted.items()}, O + "pilot3-P.jsonl")
    with open(O + "pilot3-vin.jsonl", "w") as f:
        for i, x in A.items():
            if x["why"]: f.write(json.dumps({"key": "N|" + i, "id": i, "text": texts[i], "why": x["why"]}, ensure_ascii=False) + "\n")
        for i, x in P.items():
            if x["why"]: f.write(json.dumps({"key": "P|" + i, "id": i, "text": planted[i]["text"], "why": x["why"]}, ensure_ascii=False) + "\n")
    open(O + "pilot3.DONE", "w").write("done")
elif mode == "pilot4":   # confirming test: same 400 clean texts and same planted texts, final prompt
    ids = [x["id"] for x in json.load(open(D + "spot-input.json")) if x["id"] in texts]
    planted = json.load(open(O + "pilot3-planted.json"))
    work({i: (i, texts[i]) for i in ids}, O + "pilot4-A.jsonl")
    work({i: (i, x["text"]) for i, x in planted.items()}, O + "pilot4-P.jsonl")
    open(O + "pilot4.DONE", "w").write("done")
elif mode == "pilot":
    ids = [x["id"] for x in json.load(open(D + "spot-input.json")) if x["id"] in texts]
    a = work({i: (i, texts[i]) for i in ids}, O + "pilot2-A.jsonl")
    b = work({i: (i, texts[i]) for i in ids}, O + "pilot2-B.jsonl")
    planted = {}
    for i in ids:
        for pat, rep, trait in PLANT:
            if re.search(pat, texts[i], re.I):
                planted[i + "|" + trait] = (i, re.sub(pat, rep, texts[i], count=1, flags=re.I)); break
    json.dump({k: v[1] for k, v in planted.items()}, open(O + "pilot2-planted-texts.json", "w"), ensure_ascii=False, indent=1)
    work(planted, O + "pilot2-P.jsonl")
    open(O + "pilot2.DONE", "w").write("done")
elif mode == "run":
    work({i: (i, texts[i]) for i in sorted(texts) if i in R.pairs}, O + "out.jsonl")
    open(O + "run.DONE", "w").write("done")
