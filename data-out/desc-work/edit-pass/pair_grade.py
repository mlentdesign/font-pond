"""Blind paired grade with Sonnet, no tools. Usage: pair_grade.py <input.json> <output.json>
input: [{"label","facts","A","B"}]. output: {label: {"A": grade, "B": grade, "better": "A|B|tie"}}.
Guardrails (added 2026-11-25 after a run returned 10 mangled ids): short labels only, an answer is kept only when its key is a
label that was asked for and its values are valid, missing labels are asked again (3 passes), saved after every call, resumable."""
import sys, json, os, re, subprocess, threading, concurrent.futures as cf
INP, OUT = sys.argv[1], sys.argv[2]
items = json.load(open(INP)); out = json.load(open(OUT)) if os.path.exists(OUT) else {}
SYSTEM = """You are a careful copy editor grading short descriptions of a font pairing for a type website.
For each pair you get facts about the two fonts and two candidate descriptions, A and B. Grade each description on its own:
A = reads naturally, specific to these two fonts, consistent with the facts, nothing awkward or padded.
B = acceptable, minor stiffness, vagueness or repeated stock wording.
C = weak: awkward, clumsy, generic, contradicts the facts, jargon, or reads like a template.
Then say which one you would publish if only one could go on the site: "A", "B" or "tie".
Reply with only a JSON object keyed by the pair label exactly as given, each value {"A": "A|B|C", "B": "A|B|C", "better": "A|B|tie"}. Do not explain."""
lock = threading.Lock()


def ok(v): return isinstance(v, dict) and v.get("A") in ("A", "B", "C") and v.get("B") in ("A", "B", "C") and v.get("better") in ("A", "B", "tie")


def one(chunk):
    body = "\n\n".join(f"[{x['label']}]\nFacts:\n{x['facts']}\nDescription A: {x['A']}\nDescription B: {x['B']}" for x in chunk)
    cmd = ["claude", "-p", "--model", "sonnet", "--system-prompt", SYSTEM, "--tools", "", "--disable-slash-commands", "--strict-mcp-config",
           "--no-session-persistence", "--setting-sources", "", "--effort", "low", "--output-format", "json"]
    env = {**os.environ, "CLAUDE_CODE_DISABLE_AUTO_MEMORY": "1", "MAX_THINKING_TOKENS": "0"}
    try:
        r = subprocess.run(cmd, input=body, capture_output=True, text=True, timeout=300, env=env, cwd="/tmp")
        res = json.loads(re.search(r"\{.*\}", json.loads(r.stdout).get("result", ""), re.S).group(0))
    except Exception as e:
        print("call failed:", type(e).__name__, flush=True); return
    want = {x["label"] for x in chunk}
    with lock:
        out.update({k: v for k, v in res.items() if k in want and ok(v)})
        json.dump(out, open(OUT + ".tmp", "w"), indent=1); os.replace(OUT + ".tmp", OUT)


for p in range(3):
    todo = [x for x in items if x["label"] not in out]
    if not todo: break
    with cf.ThreadPoolExecutor(2) as ex: list(ex.map(one, [todo[k:k + 10] for k in range(0, len(todo), 10)]))
print(len(out), "of", len(items), "graded", flush=True)
