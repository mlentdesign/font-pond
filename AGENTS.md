<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Description work: log the latest on the planning page (Claude, Codex and Grok, all of you)

The planning page at http://localhost:5194/ ("Font Pond · Progress", data in `data-out/desc-work/edit-pass/plan-status.json`) is where the next run, by any assistant, learns where things stand. After every finished step (a batch collected, a slice claimed, a rewrite run, a decision), run:

    python3 /Users/eddy/Developer/projects/font-pond-desc-kit/scripts/descriptions/plan_log.py "<Claude|Codex|Grok>" "<what happened in plain words: counts, batch id, what is next>"

It backs the file up, adds a dated line to "Latest activity", and refreshes the fact-check counts from the ledger. Before starting any run, read that page (or `curl -s http://localhost:5194/api/plan`) and `python3 .../check2_batch.py left`, then take only work nobody has claimed.

Fact check (Sonnet via the Batch API; follow `~/Developer/Playbooks/batch-api-credit-playbook/README.md` for the key and budget):
1. `python3 .../check2_batch.py build <you> <n_texts>` claims the next n unread texts (never the same ones as another chat) and writes `check2-grok/batch/<you>-<stamp>.requests.jsonl`.
2. Submit it with the playbook's `scripts/batch.py submit <file> --est <dollars>` (about $0.012 per 20 texts), wait, `results`.
3. `python3 .../check2_batch.py collect <results file>` writes the ledger lines.
4. Run `plan_log.py`. Nothing is merged into the site file or published without her yes. Models: reading and repairs on Sonnet (Haiku is not ready, per the planning page).

**Open plan for the last Batch API credit (expires Dec 16, 4 PM PST): `/Users/eddy/Developer/projects/font-pond-desc-kit/batch-plan/PLAN.md`.** Read it first, run `lock.py status` there, take the first open phase, and hand off with `lock.py release`.

**Before ending any turn or handing off, log "WHERE THINGS STAND: done, running now, next" with `plan_log.py`** so another assistant can continue from the planning page alone.
