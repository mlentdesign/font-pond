"""Sonnet grade of 100 repeated-name descriptions, one at a time in chunks of 10. Saves after every chunk; rerun resumes."""
import sys, json, os, re, subprocess
D = "/Users/eddy/Developer/projects/font-pond/data-out/desc-work/edit-pass/"
items = json.load(open(D + "name-grade-input.json")); OUT = D + "name-grade-output.json"
out = json.load(open(OUT)) if os.path.exists(OUT) else {}
SYSTEM = """You are a careful copy editor grading short descriptions of a font pairing for a type website. Each text names a font more than once.
Grade each text on its own:
A = reads naturally; saying the font name again is fine or unnoticeable.
B = acceptable; the repeated name is a little stiff but a visitor would not mind.
C = the repeated name makes it clumsy, templated or awkward; it should be rewritten.
Reply with only a JSON object keyed by the label, each value "A", "B" or "C". Do not explain."""
for k in range(0, len(items), 10):
    chunk = [x for x in items[k:k + 10] if x["label"] not in out]
    if not chunk: continue
    body = "\n\n".join(f"[{x['label']}]\nFacts:\n{x['facts']}\nText: {x['A']}" for x in chunk)
    cmd = ["claude", "-p", "--model", "sonnet", "--system-prompt", SYSTEM, "--tools", "", "--disable-slash-commands", "--strict-mcp-config",
           "--no-session-persistence", "--setting-sources", "", "--effort", "low", "--output-format", "json"]
    env = {**os.environ, "CLAUDE_CODE_DISABLE_AUTO_MEMORY": "1", "MAX_THINKING_TOKENS": "0"}
    try:
        r = subprocess.run(cmd, input=body, capture_output=True, text=True, timeout=300, env=env, cwd="/tmp")
        res = json.loads(re.search(r"\{.*\}", json.loads(r.stdout).get("result", ""), re.S).group(0))
        out.update({a: b for a, b in res.items() if b in ("A", "B", "C")})
        json.dump(out, open(OUT, "w"), indent=1)
    except Exception as e:
        print("stopped:", type(e).__name__); break
print(len(out), "graded")
