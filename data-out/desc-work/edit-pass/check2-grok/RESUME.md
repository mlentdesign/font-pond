# Font Pond fact check — how to pick it up again

Set up 2026-11-28. Spread it over several weeks so one week's Grok isn't all spent.

## What it does
Grok reads each pair description blind and lists the traits it claims (spacing, contrast,
legibility, x-height, classification...). Python then cleans those against fixed word lists
and compares them with Font Pond's measured data. Grok never judges, it only extracts, and the
"wrong" calls come from the measurements. A flag is a claim that contradicts the data.

Pilot proof: 99/100 planted errors caught at 5 per call, 98/100 at 10 per call, 1/100 clean flagged.

## Where it stands (live numbers, don't trust this line)
    python3 -I ~/Developer/projects/font-pond/data-out/desc-work/edit-pass/check2-grok/ledger.py
On 2026-11-28 it showed 17,490 of 60,000 done (Sonnet 9,240 + Grok 8,250), 42,510 left.

## Resume (on the Air)
1. Check the Grok meter (Grok Meter app) and pick how many weekly points to spend.
   Cost: about 520 descriptions per point. Whole remainder is about 80 points.
2. Run it detached, with a budget:
       POINTS=20 nohup bash ~/Developer/projects/font-pond/data-out/desc-work/edit-pass/check2-grok/run-notify.sh &
   (POINTS=20 = about 10,400 descriptions, about 20 minutes at 40 parallel calls.)
3. A Mac notification says when it starts and stops (count read, flagged, why). Log: chain.log.

It stops on its own: budget reached, two near-empty rounds (Grok's limit), meter 99, or week reset.

## Why it can't redo work
- ledger.py = one done-list built from every result file (check2/ + check2-grok/), re-read before every round.
- RUNNING.lock = one runner at a time across both Macs (stale after 15 min).
- EXPECTED-COUNTS.json = a Mac whose files are behind (sync lag) refuses to start.
- The Mini's old Sonnet job.sh files refuse on line 2. Do NOT unblock them.
Any new runner (Codex, Sonnet) must import ledger and call acquire() + done_ids(), and write
its own *.jsonl in check2-grok/ so it's counted.

## Files
- check2_grok.py — the runner (uses check2_sonnet_ref.py's prompt, word lists and compare)
- grok-out.jsonl — Grok's results; Sonnet's are check2/out.jsonl (copy: sonnet-out-mini.jsonl)
- Grok call: grok-4.7-build-fast, --effort low, no tools, no web, CHUNK=10, PAR=40

## After all 60,000 are read (not done yet)
1. Collect flags from both result files ("why" not empty).
2. Stricter Sonnet second read on the flags (Mini: build_vin.py then verify.py).
3. Sonnet repairs only what the second read confirms; merge locally. Nothing published without her yes.

## Her standing go (2026-11-28)
After a Grok reset, run in units of 10% of the week, max 4 units, under 50% total incl. checks,
checking after each. `auto-run.sh` does exactly this (started for the 11-28 6:17 PM ET reset):
quality check first (30 fresh planted errors, must catch 27+; 30 clean, at most 3 flagged),
then each unit must read 500+ with a 0.5-8% flag rate and pass a fresh check, or it stops.
Each future week: start it again with `nohup bash .../check2-grok/auto-run.sh &`.
