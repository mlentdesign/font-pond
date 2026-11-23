# Font Pond descriptions, progress (updated 2026-11-22, 9:20 PM PST)

Goal: every one of the 60,000 pairs has a description. Kit: `/Users/eddy/Developer/projects/font-pond-desc-kit/scripts/descriptions`.
Work folder: `data-out/desc-work/grok/handoff/` (10 lanes, 3,330 batches of 10). Progress page: http://localhost:5194/

## Where it stands
- Done before this fill: 25,880 (in `src/data/pair-descriptions.json`).
- Lane batches saved: Grok overnight 815, Grok lean 102, Codex (Terra) 136, Sonnet subscription up to 100 (run of 2026-11-22, log `handoff/sonnet-lane.log`).
- Sonnet pool outside the lanes: 797 of 827 written (`gen-missing/full-texts.json`), 30 unwritten.
- Left: about 2,177 lane batches (21,770 descriptions) + 30 pool + 4 broken ids + 1 batch in `handoff/lean-partial/`.
- Nothing from the lanes or the pool is merged into the site file yet.

## Her decisions
- Codex must not resume: not cost-effective (0.099% of its weekly bar per batch, about 10x Grok). `handoff/STOP-LEAN` exists; `grok_lean.py run` deletes it on start, so starting Grok is a deliberate act.
- No more description runs without her say-so. Most of the rest goes to Grok, or is spread over a couple of weeks.
- Old agentic files (overnight_run.py, OVERNIGHT.txt, lane START-HERE.txt) must never run again. See kit `GROK-BUDGET-RULES.md`.

## Measured rates (percent of that tool's weekly bar per batch of 10)
- Grok lean: 0.010 (1 point per 99 batches; could be 2x off). Rest of the job: about 22% of a Grok week.
- Sonnet subscription: about 0.014 so far (1 point per 70 batches; could be 2x off); final number in `sonnet-lane.log`.
- Codex Terra: 0.099. Grok overnight (old method): 0.049.
- Batch API, if ever wanted: Sonnet 5.5 about $0.060 per batch, about $131 for the rest.

## Plan for the rest (audit of 2026-11-22)
1. Wait for the Grok weekly reset: Nov 28, 3:17 PM PST. Grok is at 69% now; the rest needs about 22% (11 to 44%).
2. Pilot first: 300 batches with `python3 -I grok_lean.py run --limit 300 --stop-at 90`, read `lean.log` for the points moved. That fixes the rate to within about 30%.
3. Then either run it all in one week, or cap each week with `--stop-at` (start percent + 12 gives two even weeks).
4. Try before the big run (each is a test, not yet proven):
   - 20 descriptions per call instead of 10. A call costs about 31k input tokens but the prompt and briefs are only about 7k, so most of each call is fixed overhead. Bigger calls could cut usage by a third or more. Test 20 batches both ways and compare tokens and set-aside rate.
   - Confirmed 2026-11-22: a Grok call with a one-line prompt uses 24,126 input tokens (only 128 cached). So about 24k of every call is Grok's own fixed overhead; 20 per call would cut input per description by about 45%, 30 per call by about 60%.
   - Record Grok's cached-token count from the usage block in `lean.log`.
5. Cleanup, cheap: retry the 4 broken ids, the 1 lean-partial batch and the 30 pool ids on whichever engine is running.
6. Before merging: read 50 samples per writer (Grok overnight, Grok lean, Codex, Sonnet) side by side for voice; the checks only test rules, not tone. Then back up the site file, merge lanes + pool into `src/data/pair-descriptions.json`, build, and ask her about publishing.
7. Fallback if Grok's rate turns out worse: Sonnet on the subscription with `python3 -I sonnet_lane.py <batches>` (stop file `handoff/STOP-SONNET`), about 100 batches per evening.
