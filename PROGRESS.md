# Font Pond descriptions, progress (updated 2026-11-22, 9:20 PM PST)

Goal: every one of the 60,000 pairs has a description. Kit: `/Users/eddy/Developer/projects/font-pond-desc-kit/scripts/descriptions`.
Work folder: `data-out/desc-work/grok/handoff/` (10 lanes, 3,330 batches of 10). Progress page: http://localhost:5194/

## Correction, 2026-11-25 (read before any run)
The counts below ignore `data-out/desc-work/overnight/collected-new.json`: 33,120 Sonnet descriptions from the Nov 18-19 overnight run, never merged into the site file. The lane list (`gen-missing/missing-ids.json`, 34,120 ids) was dumped from the site file, so 33,120 of its ids were already written there.
- Of the 21,913 pairs with nothing in site file, lanes or pool, that file covers 21,257. Only 656 have no text anywhere.
- Those 21,257 against today's checks (S.status + each name once): 17,741 pass, 2,757 only use a font name twice, 759 have a wording flaw (and-chain 379, jargon 269).
- Site file against the same checks: 1,388 wording flaws, 567 three or more words over length; the rest of the 6,802 failures are 1-2 words over or a name used twice.
- So real work left is about 3,370 descriptions (656 + 759 + 1,955), not 21,900. No recorded decision to drop the overnight file was found; she has not yet said whether to use it. Nothing merged.

## Blank-pair fill with Sonnet on the Mini (plan of 2026-11-25, her go: "run Sonnet overnight" on pairs with no text from any writer)
Scope: only the 656 pairs with no description in the site file, lane outputs, Sonnet pool or overnight collected-new. Edits to flawed ones come after. The duplicate lane work is parked for later.

Where things live
- Runner (source of truth, Air): `font-pond-desc-kit/scripts/descriptions/blank_fill.py`.
- Mini run copy (rebuilt from the Air with rsync, `/Users/eddy/` rewritten to `/Users/mel/`): `/Users/mel/.cache/font-pond-blank-fill/` with `start.sh`, `job.sh`, `kit/`.
- Output, Mini only (one writer): `/Users/mel/Developer/projects/font-pond/data-out/desc-work/blank-fill/` holding `ids.json` (the 656), `texts.json` (accepted), `set-aside.json` (failed 3 tries, with reasons), `run.log`, `usage.jsonl` (tokens per call), `status.json`, `report.json`, `DONE`.

How to run (no approvals, no chat needed)
- Start: `ssh mini 'bash ~/.cache/font-pond-blank-fill/start.sh'` (add `--limit 20` for a proof). It uses `launchctl submit` so the job runs in the Mini's login session; over plain ssh Claude says "Not logged in". The job removes its own launchd entry when it ends.
- Stop: `ssh mini 'touch ~/Developer/projects/font-pond/data-out/desc-work/blank-fill/STOP'`.
- Status: `ssh mini 'tail -3 ~/Developer/projects/font-pond/data-out/desc-work/blank-fill/run.log'`. Finished when `DONE` exists.
- Resumable: accepted texts are saved after every wave of 100; a restart skips them.

Accuracy guardrails
- Same prompt as the 80-batch Sonnet lane run that set nothing aside: `prompt.build` + EXTRA + ARITH + POLISH, Sonnet, low effort, 10 pairs per call.
- A text is kept only if it passes check + guard + filler and names each font exactly once. Up to 3 tries; each retry names the broken rule.
- Anything still failing goes to `set-aside.json` with the last draft and reasons. Nothing failing is ever saved as accepted.
- Before every wave the list is re-filtered against every place a description can live, so no pair is written twice.
- End of run: every accepted text is re-checked, and texts leaning on an over-used phrase are listed in `report.json` for the edit pass.
- Never writes the site file. Merging and publishing wait for her.

Token guardrails
- `claude -p` with no tools, no settings, no memory, no session saved (about 4,500 input tokens per call of 10: 2,000 fixed prompt + 10 briefs).
- Retries send only the failing pairs, never the whole batch.
- Stops by itself: list empty, STOP file, five-hour meter at 85%, weekly at 90%, call budget (3 per batch + 20), 7-hour deadline, or two waves in a row returning nothing. A usage-limit reply makes it sleep until the reset instead of retrying.
- Expected size: about 66 calls plus retries, about 30 minutes, a few points of one five-hour window.

After it finishes
1. Read `report.json` and 30 random texts from `texts.json` for tone.
2. Copy `blank-fill/` from the Mini to the Air.
3. Leave set-aside pairs for the edit pass. Ask her before any merge.

### Result of the run, 2026-11-25 (01:00 to 01:29 on the Mini)
- All 656 blank pairs now have a Sonnet description in `data-out/desc-work/blank-fill/texts.json` (copied to the Air; nothing merged into the site file). 656 written, 0 set aside.
- Passes: 40-pair proof, then the full list (647 first pass, 9 set aside), then the 9 retried (8 fixed), then the last one (1 fixed). 89 calls in total, about 28 minutes, five-hour meter 20 to 55%, weekly 3 to 7%.
- Thinking turned off after the proof (about 40% fewer output tokens, same pass rate): start with `--thinking-off`. The plan text above says "about 30 minutes, a few points" which the run beat on time but not on meter.
- 262 accepted texts lean on a phrase used often across the run (listed in `blank-fill/report.json` under `overused_wording`); they pass the rules and are for the edit pass.
- Next: ask her to merge these 656 into the site file; edit pass (759 flawed overnight texts + site-file flaws); decision on the 21,257 overnight descriptions.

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

## Duplicate-work review and edit-pass sizing, 2026-11-25 (read-only; nothing merged or written to the site file)
- Script: `scratchpad/dups.py` (copy kept in `data-out/desc-work/edit-pass/`). Worklists: `data-out/desc-work/edit-pass/worklist-real.json`, `worklist-near.json`, `worklist-name.json`, `duplicates-passing-sources.json`.
- All 60,000 pairs now have at least one text. 48,137 have one source, 11,863 have two (no two are identical). Site file overlaps nothing.
- The duplicates: lanes + overnight 11,086, overnight + pool 777. Lane work (Grok, Codex, Sonnet) re-wrote 11,086 pairs the Nov 18-19 overnight run already had.
- Of the 11,863: both pass 9,853; only the lane/pool text passes 2,010 (the overnight one is the flawed one); none fail both. So duplicates need no edit, only a pick.
- Pairs with no passing text, 10,317: site 6,802, overnight-only 3,515. Lane-only and pool-only texts all pass.
- By tier: real wording flaws 2,711 (site 1,952, overnight 759: and-chain 1,405, sentence too long/short 675, comma soup 320, jargon 269); 1-2 words over length 1,626; a font name used twice only 5,980.
- Sizing from the blank-fill run (656 in about 28 min, five-hour meter about 26 points, weekly about 4): real tier about 2 hours, 1 to 1.5 windows; everything about 7 hours, 4 windows, weekly about 60 points.

## Edit pass, real-flaws tier, started 2026-11-25 (her go: "tackle the real flaws first")
- Runner: `font-pond-desc-kit/scripts/descriptions/edit_fill.py` (same rules and stops as blank_fill; sends the old draft and the rules it broke). Mini copy: `/Users/mel/.cache/font-pond-blank-fill/` with `start-edit.sh`, `job-edit.sh`.
- Worklist: `data-out/desc-work/edit-pass/worklist-real.json` (2,711). Output, Mini only: `data-out/desc-work/edit-pass/out-real/` (`texts.json`, `set-aside.json`, `run.log`, `report.json`, `DONE`).
- Start: `ssh mini 'bash ~/.cache/font-pond-blank-fill/start-edit.sh --thinking-off'`. Stop: `ssh mini 'touch ~/Developer/projects/font-pond/data-out/desc-work/edit-pass/out-real/STOP'`. Resumable.
- Proof of 30: 29 passed, 1 set aside, 3.7 minutes, 5 calls. Full run launched 14:08 Mini time (Pacific). Nothing merged into the site file; merge waits for her.

## Duplicate pick: blind grade, 2026-11-25 (her ask: grade about 100 pairs, wait for the edit run before any merge)
- 100 random pairs from the 9,853 where both texts pass; order of the two texts randomized per pair; Sonnet graded each A/B/C and picked one. Key: `data-out/desc-work/edit-pass/grade-key-DO-NOT-READ-BEFORE-GRADING.json`.
- Overnight text: A 37, B 50, C 13. Lane/pool text: A 4, B 51, C 45. Preferred: overnight 72, lane 20, tie 8.
- Model-free check agrees: lane/pool leans on repeated wording in 6,786 of 9,853 pairs vs 1,119 for overnight.
- Rule proposed (not applied): both pass, use overnight; only lane/pool passes (2,010), use that. Keep the other as backup. Merge waits for the real-flaws edit run (`out-real/`) and her yes.

## Merge of the clear cases into the site file, 2026-11-25 (her ask: do it in tandem with the edit run)
- Script `data-out/desc-work/edit-pass/merge_clear.py` (dry run by default, `--write` to apply). Backup first: `data-out/desc-work/backup-site-pair-descriptions-before-merge-2026-11-25-1434.json`.
- Added 30,605 entries to `src/data/pair-descriptions.json` (25,880 to 56,485), only for pairs with no site text and a text that passes today's rules. Preference overnight, then lane, pool, blank-fill. From: overnight 27,595, lane 2,226, pool 128, blank-fill 656. Ids in `edit-pass/merged-clear-ids.json`. No existing entry changed.
- The other 3,515 pairs (overnight-only, failing a rule) are not in the site file yet; the edit pass covers them. Not built or deployed.
- The edit run on the Mini (`out-real/`) does not write the site file; its results merge later, replacing the flawed site texts.
