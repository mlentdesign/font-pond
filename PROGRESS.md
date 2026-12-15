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

## Edit pass, all three tiers running, 2026-11-25 15:03 Mini time (her call: every pair gets a passing description, publish all together, no partial publish)
- Running on the Mini in parallel, separate output folders: `out-real/` (2,711), `out-near/` (1,626), `out-name/` (5,980). Start any tier: `ssh mini 'launchctl submit -l com.meddy.fontpond-edit-<tier> -- /bin/bash $HOME/.cache/font-pond-blank-fill/job-tier.sh <tier>'`. Stop one: touch `out-<tier>/STOP`. Each is resumable and sleeps through a usage limit.
- Site file already holds 56,485 passing texts (merge of 2026-11-25); NOT built or deployed. Deploy only when every pair passes and she says yes.
- At 15:05 real was at 525 of 2,711 (about 3 meter points per 100 pairs); about 9,800 pairs left across the tiers, about 290 session points, so about 3 to 4 five-hour windows.

## Scope check, 2026-11-25 15:12 (her challenge: are the minor ones really below the bar?)
- Stopped the near and name tiers (STOP files in `out-near/`, `out-name/`; resumable). Real tier keeps running (`out-real/`).
- The near tier (1,626, all already live in the site file) is 1-2 words over the 40-word limit or a sentence 1-2 words over 24: limits set by the Fable plan, not by her. Sampled four; they read fine.
- The name-twice tier (5,980: 3,224 in the site file, 2,756 overnight-only not yet merged) breaks the "each name exactly once" rule from the plan. Sampled four; mild, one clumsy.
- Pending her yes: leave both tiers as they are, and merge the 2,756 overnight-only name-twice texts into the site file so no pair is blank.

## PLAN as decided 2026-11-25 (her call; pick up any step today or later)
1. **Real flaws (2,711) first.** Run on the Mini (`out-real/`). Recheck every edited text with `blank_fill.fails`; read about 30 at random for tone. Anything set aside or failing: study why, TIGHTEN THE INSTRUCTIONS (the retry note in `edit_fill.py` `make_note`, plus the shared prompt extras), then run the set-aside list again so fixes get more consistent. Repeat until none fail.
2. **Then the repeated-name tier (5,980).** Do not bulk-edit. First investigate which actually read badly (a name said twice in a natural way, like "Coustard ... Coustard grounds", is fine; "X does best at ... while Y does best at ..." is clumsy), sort them, and bring her the split. She decides after that check.
3. **Near-length tier (1,626): leave as is.** Over only by 1-2 words on the plan's own limits (40 words, 24 per sentence); sampled four and they read fine. All already live in the site file.
4. **Merge and publish together, only after her yes.** Needs a merge step that (a) adds edited texts for ids missing from the site file, (b) replaces flawed site entries with edited ones, (c) merges the 2,756 overnight-only repeated-name texts so no pair is blank. Backup first, verify counts, confirm 60,000 pairs have text. `merge_clear.py` only does the add-missing part today.

### Cost to edit the two parked tiers later (estimate, Sonnet on the subscription, no thinking)
- Rate seen on the real tier: about 3 five-hour-meter points and about 0.2 weekly points per 100 pairs, about 8-10 minutes per 100 pairs.
- Near-length 1,626: about 50 session points (about half a window), about 3 weekly points, about 2.5 hours.
- Repeated-name 5,980: about 180 session points (about 2 windows), about 12 weekly points, about 9 hours.
- Batch API: about $60 for all 10,317 (earlier estimate); she is not using it today.

### Findings so far
- 3,515 overnight-only texts break a rule, but they are edits, not blanks: they already have text and are not yet in the site file.
- Duplicate pairs came from two writers (the Grok/Codex lane and the overnight Sonnet run) never checking each other's lists; the cross-source check now lives in `blank_fill.py`/`edit_fill.py`.
- Blind grade of 100 duplicates: overnight 72, lane 20, tie 8. Overnight text is preferred; both stay on file.
- Near and repeated-name rules came from the Fable plan, not from her. The 3,370 "real work" figure left these two groups out; including them gives 10,317.
- Stopped: `out-name/` (STOP, report written; its first 100 edited texts sit in `out-name/texts.json`, unused), `out-near/` (STOP set after its first wave; about 100 edited texts sit in `out-near/texts.json`, unused).

## Real-flaws tier DONE, 2026-11-25 (PST 18:19 Mini time)
- Run 1 (`out-real/`): 2,686 edited, 25 set aside, 327 calls, 251 minutes, meter 79% session / 24% weekly. Copy on the Air: `edit-pass/out-real-copy/`.
- Why the 25 failed: 15 reused the banned phrase "plain sans body" (the old retry note quoted the draft with the phrase still in it and never said what to write instead), 4 named a person or business ("brand"), 5 had comma soup, a few others. The `person:` rule had no plain-English reason in the note.
- Tightened `edit_fill.py` `make_note` (kit on the Air and the Mini): scrubs banned phrases out of the quoted draft, gives a plain reason for person words, says what to write instead, and asks Sonnet to recount commas and words. Run 2 (`out-real2/`, list `worklist-real2.json`, retry from the failing drafts): 25 of 25 passed on the first try, 4 calls, 1.2 minutes. Copy: `edit-pass/out-real2-copy/`.
- Recheck on the Air with `blank_fill.fails`: all 2,711 pass, 0 missing, 0 unchanged from the old text. Read 30 at random for tone: they read fine; a few new images ("bent steel rod", "technical-pen line") are Sonnet's and not checked against the font facts.
- Open watch item: set-wide overused wording count is 920 of 2,686 (run 1) and 4 of 25 (run 2); opener repetition ("Noto Sans ..." 119, "The body ..." 66). Not a failure of the rules, but a sameness to review before publish.
- NOT merged into the site file. Next: repeated-name investigation (model-free), then the merge step.

### Invented-image check, real tier, 2026-11-25 18:28 Mini time
- Reading new texts side by side found Sonnet sometimes invents a material image (wire, pipe, rope...) that is not in the pair's own facts ("Chubbo ... like bent wire" when the facts say marker tip). The rules could not catch it. Model-free test: material words in the text that appear nowhere in `R.d.brief(i)`. 75 of 2,711 flagged (list: `edit-pass/invented-imagery-real-tier.json`).
- Added `invented()` to `edit_fill.py` acceptance (kit on Air and Mini) with a plain reason in the retry note. Run 3 (`out-real3/`, `worklist-real3.json`): 74 of 75 fixed. 1 left: `curated-gf-ribeye-marrow-gf-gowun-dodum` (second try named a business, "brand"). Retry once the five-hour meter drops (88% at 18:28).
- All current best texts for the real tier, combined: `edit-pass/real-tier-final-texts.json` (2,711 ids; 2,710 pass rules plus the invented-image test, 1 pending retry).
- The same check should run on any later tier (repeated-name, near-length) before merge.

## Status at usage limit, 2026-11-25 ~9:50 PM ET
- Real tier DONE: all 2,711 pass rules plus the invented-image test. Final texts: `edit-pass/real-tier-final-texts.json`. Last retry (ribeye-marrow) passed (`out-real4/`). NOT merged, NOT deployed.
- Repeated-name blind grade (100 sampled, `edit-pass/name-grade-output.json`, script `name-grade-run.py`): A 40, B 35, C 25. So about 25 percent (range 17-33, roughly 990 to 2,000 of 5,980) read clumsy and need a rewrite; 75 percent are fine. Only 3 of the 100 used the "does best ... does best" frame, so the 173 template count is not the main cause: the clumsy ones repeat a name back to back ("Atkinson Hyperlegible reads ... Atkinson Hyperlegible takes the lead ...").
- Cost to fix the clumsy ones: about 1,500 pairs is roughly 45 session points and 3 weekly points, about 2.5 hours of Sonnet. Needs a list of which pairs are C: grade all 5,980 (about 600 calls) or just rewrite all 5,980 (about 9 hours, 2 windows).
- Usage: five-hour meter hit 96-100 at ~9:50 PM ET; resets 11:30 PM ET. Stop at --cap 97 added to `edit_fill.py` (`--cap N`).
- Still to do: decide repeated-name approach; build merge (add missing, replace flawed, merge 2,756 overnight repeated-name texts); verify 60,000 pass; her yes; deploy.

## Repeated-name tier fully graded, 2026-11-25 ~11:50 PM ET (her ask: find which actually need repairs)
- Sonnet graded all 5,980 (A fine / B acceptable / C clumsy): **A 1,278, B 2,568, C 2,134**. So 36 percent (2,134) need a rewrite; 64 percent are fine as they are. Final grades: `edit-pass/name-grade-final.json` (id to A/B/C); raw output `name-grade-all-output.json`; scripts `name-grade-run.py`, scratchpad `name-grade-all.py`. A single rater, no second opinion; earlier 100-pair sample said 25 percent, the full run says 36.
- C by source: 1,260 already live in the site file, 873 overnight-only (not merged yet).
- Cost to rewrite the 2,134 C ones with the tightened instructions plus the invented-image test: about 21 waves of 100, about 3.5 hours of Sonnet, about 65 session points (one five-hour window, close to its stop; run with `--cap 97`), about 4 weekly points. Runs on the Mini via `job-cap.sh <tier>`; needs a `worklist-name2.json` of the C ids (from `name-grade-final.json`).
- Waiting on her call: rewrite the 2,134, or leave them (they already pass the rules; they are clumsy, not broken).

## Rules and guardrails pass, 2026-11-26 ~2:30 AM ET (her ask: raise the success rate)
**What was wrong (found by reading the checker against the instructions):**
- The writer was never told the two most-broken rules until after it failed: three "and" in one sentence (and-chain, 1,405 of the 2,711 real-tier failures, 52 percent) and five commas in a sentence (320, 12 percent). They lived only in `guard.py`.
- The base prompt says font names appear "at least once"; the checker demands exactly once. That mismatch fed the 5,980 repeated-name tier.
- 310 briefs asked for a kind of work whose own name holds a banned word ("eyewear brand", "yoga studio"). All 37 "names a person or business" failures in the real tier came from these briefs (37 of 37).
- 1,041 briefs asked for a mention AND told the second sentence to name no use.
- The "say," mention frame is 2 percent of pairs but 39 percent of the comma failures (125 of 320).
**What changed (kit, Air and Mini; backups `*.bak-2026-11-25` on the Air, `*.bak-2026-11-25b` on the Mini):**
- `blank_fill.py`: `LESSONS` = a FINAL CHECKLIST in the checker's own numbers, appended to the system prompt of both writers (`blank_fill.py`, `edit_fill.py`). `fails_writer()` = rules + invented-image guard, used to accept NEW drafts; `fails()` (rules only) still judges existing texts. `plain()`/`note()` give plain reasons for person, phrase and invented failures.
- `briefs/brief18.py` (now what `run.py` imports): the 310 banned-word mentions become "none"; the 981 ask-and-forbid briefs only ban people; 1,272 "say," briefs carry a three-comma cap. 2,309 briefs changed in all. Briefs are only used for writing (and one "plain sans" check), so no live text is re-judged.
- `guard.py`: the comma message now matches the code (five or more).
- `edit_fill.py`: a concrete retry note for repeated names. `pair_grade.py` (edit-pass folder): blind paired grader that only accepts the labels it asked for, re-asks missing ones, saves every call.
**Correction:** the first invented-image check matched single words. Of the "75 invented images" fixed in the real tier, only 10 are real inventions by the fairer family check (facts say "neon-tube", text says "tubing" is a rewording, not an invention). The 65 extra rewrites still pass, so nothing is harmed, but the 75 was overstated. On the live file the fair check flags 421 texts, mostly harmless similes; they are NOT treated as failing.
**Tests (100 repeated-name pairs, Sonnet, blind, `nametest-*` and `origtest-*` files):**
- Rewrite vs original: graders would publish the rewrite 72 times, the original 13, tie 13. Weak grades fell from 35 to 9; top grades rose from 1 to 31.
- The gain is the same whether the original was first graded fine, acceptable or clumsy (14-2, 33-8, 25-3). And the grader gave the same original the same grade only 51 of 98 times; only 15 of 31 "clumsy" got clumsy again. So the list of 2,134 is NOT a reliable way to choose what to rewrite. Rewrite the whole tier or none of it.
- Old vs new rewrite instructions (first version of the checklist): no difference (43-43, 12 ties; 13 weak each). Rule pass 100/100 old, 98/100 new; both misses came from the brief contradictions since fixed.
- NOT yet tested: first-draft pass rate with the final checklist + brief18 on 100 failure-prone pairs (`ab_first_pass.py`, ids `ab-ids.json`). Queued on the Mini as `com.meddy.fontpond-abwait`; runs by itself after the 4:30 AM ET reset, result in `ab-result.json`.
**Cost learned:** the full 5,880-pair grade took the five-hour meter from 0 to about 81. 100 rewrites cost 3 points (13 calls, 4 minutes). So all 5,980 is about 180 session points: two full windows, about 4 hours of running, and little left for other chats in those windows.

## First-draft test result and merge dry run, 2026-11-26 ~5:15 AM ET
- **Test (same 100 failure-prone pairs, one draft each, no retries, Sonnet):** old instructions 69 of 100 pass; new (brief18 + FINAL CHECKLIST) 86 of 100. And-chain misses 6 to 0, comma misses 3 to 0, person 2 to 0. Files: `edit-pass/ab-result.json`, `ab-result-v2.json`.
- **Second round of fixes after reading the 14 misses** (all in `briefs/brief18.py` and `blank_fill.LESSONS`): 12,107 briefs used the banned phrase "a longer passage" in their own wording; 39,904 had "a sans-serif body" in the facts line; the class-name line led to "plain sans body"/"classic serif body" (now "never put 'body' straight after it"); 1,071 briefs handed over the jargon words "unclamped"/"hairline-free"; checklist line 1 now says both names must appear (5 drafts had dropped the heading name); line 8 lists the six most-hit banned phrases.
- **Retest after those fixes (before the jargon fix): 86 of 100 again.** Different pairs failed (6 failed both times, 8 new); what is left is scattered one-offs (a 25- or 26-word sentence, a stray "perhaps"), which the existing retry loop catches. So about 86 percent is the first-draft level; I do not expect more from wording changes. The jargon fix (3 of the 14 misses) is NOT retested.
- **Merge dry run** (`edit-pass/merge_final.py`, no `--write` yet, site file untouched): 60,000 of 60,000 pairs get a text, 0 blank. Add 3,515, replace 2,052 flawed live texts. Rule check: 52,494 pass everything; 5,980 repeated name (her pending call); 1,526 one or two words over (her call: leave). 0 other failures. The script takes rewrites from `out-nameall/texts.json` automatically if the repeated-name tier is rewritten.
- **Meter after all of this:** session 21, weekly 39.
- **Waiting on her:** rewrite all 5,980 repeated-name texts or leave them (about 180 session points, two windows); then `merge_final.py --write` (backs up first), build, and her yes before deploy.

## Plans, spot check and least-edits cleanup, 2026-11-26 ~7:30 AM ET
- **Her ask:** update the local page (http://localhost:5194/), give percentage costs for least-edits vs most-thorough, then run the lowest-cost plan with Sonnet on whatever cannot be on the site.
- **Progress page rebuilt** (`font-pond-desc-kit/dashboard/index.html` + `server.py`, backups `*.bak-2026-11-26`): it now reads `edit-pass/plan-status.json` through `/api/plan`. The old lane view called `/api/stats`, which took over 20 seconds a call and left the page stuck on "Loading"; that route now returns nothing. Edit `plan-status.json` to change what the page says.
- **Spot check** (`spot.py` on the Mini, `edit-pass/spot-input.json`/`spot-output.json`, 370 of 400 answered): of 277 rule-passing texts Sonnet flagged 51 as contradicting the facts and 5 as garbled. Reading the flags by hand, roughly 1 in 6 "contradictions" is real. Estimate: about 3 in 100 rule-passing texts hold a real factual slip, about 2 in 100 read garbled. Nobody knows which without checking all 60,000.
- **Measured Sonnet cost:** 100 rewrites = about 3 points of the five-hour window; 100 checks = about 1.4; ten five-hour points = about 1 weekly point. Weekly limit resets midnight ET tonight (Nov 27).
- **Plan 1, least edits (RUNNING, label `com.meddy.fontpond-musts`, list `worklist-musts.json`, output `out-musts/`):** 793 rewrites = 434 with an object the facts never give + 305 with both names said twice + 68 spot-check flags. About 24 percent of a five-hour window, 2.5 percent weekly, 35 minutes. `com.meddy.fontpond-mustsresume` finishes it after the 9:30 AM ET reset if the limit stops it. `merge_final.py` takes `out-musts/texts.json` first.
- **Plan 2, middle:** plan 1 + rewrite all repeated-name (about 5,665) and over-length (1,522): about 240 percent of a five-hour window (2.5 windows), 24 percent weekly, 5.5 hours of running.
- **Plan 3, most thorough:** plan 2 + check all 60,000, second opinion on flags, rewrite confirmed: about 1,330 percent (13 to 14 windows), about 133 percent weekly so it spans two weeks, about 3 days.
- The Mini's own meter reading went stale at 53 while the real five-hour meter was 80; do not trust the in-run cap until that is fixed.

## Least-edits cleanup done and merged locally, 2026-11-26 ~9:35 AM ET
- **793 rewrites finished** (Sonnet, 100 calls, 22.7 minutes, 0 set aside): `edit-pass/out-musts/texts.json`, copied to the Air.
- **Merge written** with `python3 edit-pass/merge_final.py --write`: `src/data/pair-descriptions.json` now holds 60,000 texts, 0 blank. Backup of the file before the merge: `data-out/desc-work/backup-site-pair-descriptions-before-final-merge-2026-11-26-0454.json` (56,485 entries).
- **Rule check on all 60,000:** 52,818 pass every rule, 5,660 say one font name twice (not rewritten), 1,522 are one or two words over, 0 other failures.
- **Not done:** nothing built or deployed; needs her yes. Her decision pending: stop at plan 1 or go on to plan 2 (about 24 percent weekly) or plan 3.
- Page data refreshed in `edit-pass/plan-status.json`.
- Mini leftovers to ask her about: labels `com.meddy.fontpond-grade`, `com.meddy.fontpond-cap2-real4`. The Mini copy of `merge_final.py` lacks the `out-musts` entry.

## Fact check of all 60,000 descriptions, started 2026-11-26 10:10 AM ET

Goal (her ask): find descriptions that state a measured trait wrongly and repair them with Sonnet. Nothing published.

- Method, two Sonnet steps plus model-free comparison, all on the Mini in `/Users/mel/.cache/font-pond-blank-fill/`:
  1. `check2.py run`: Sonnet reads each description blind and lists what it says about spacing, contrast, lowercase height, openings, class; the script compares with the measurements. Output `edit-pass/check2/out.jsonl` (resumable).
  2. `build_vin.py` then `verify.py`: a stricter Sonnet second reader must quote the exact words; a script veto drops "short lowercase" flags whose quote is about ascenders or capitals. Output `edit-pass/check2/verify-out.jsonl` (+ `.DONE`).
- Job: `launchctl submit -l com.meddy.fontpond-factrun -- /bin/bash /Users/mel/.cache/font-pond-blank-fill/job-factrun.sh` (removes its own label; waits 15 minutes and retries when usage is out).
- Tests before the run (400 texts): first reader alone, pilot 1 = 39 flags nearly all false; pilot 2 after prompt fixes = 29 flags, still mostly false, planted errors caught 100 of 131. Second reader on those 59 false flags + 100 caught plants: test 1 kept 12 false, test 2 kept 0 and confirmed 78, test 3 (final) kept 2 and confirmed 81. Known weak spot: spacing errors worded vaguely.
- Next: when `verify-out.jsonl.DONE` exists, build `edit-pass/worklist-facts.json` from items with any `real` true (`fails` = the confirmed `why` sentences), run `edit_fill.py run --thinking-off --worklist facts`, put `out-facts/texts.json` first in `merge_final.py` REWRITES, re-merge (backs up first), rerun the rule check, update `plan-status.json`.
- Mistake found 2026-11-26 ~9:57 AM ET: job `com.meddy.fontpond-grade` removed the wrong label, so the Mini relaunched it 3,629 times from Nov 25 ~5:24 PM ET, each run calling Sonnet. Stopped; every job script now removes its own label.

### Fact check redesigned and restarted, 2026-11-26 10:33 AM ET (replaces the method above)

- She said: fix the weak spot, test, then run, on the Mini. First run stopped at 1,720 read (kept as `check2/out-old-prompt-1720.jsonl`, not used).
- Final method is ONE step: `check2.py run` with a reader told to record leaning claims; no second reader (`verify.py` was dropping real errors: 53 of 392 in test 3). No `build_vin.py`/`verify.py` step any more.
- Tests on 400 clean texts + 400 errors planted by Sonnet in natural wording (`check2/pilot3-planted.json`): test 3 caught 392 of 400 with 6 false flags; test 4 (final prompt, serif rule added) caught 399 of 400 with 7 false flags, all lowercase-height misreads. A false flag only causes a harmless rewrite.
- Running: `launchctl submit -l com.meddy.fontpond-factrun -- /bin/bash /Users/mel/.cache/font-pond-blank-fill/job-fact.sh run` → `check2/out.jsonl`, `check2/run.DONE`. Waits 15 minutes and retries when usage is out.
- Next when `run.DONE` exists: worklist-facts.json from every line with a non-empty `why` (`fails` = those sentences), then the rewrite, merge and rule check as listed above.

### Fact check PAUSED at her request, 2026-11-26 ~3:15 PM ET

- She said: "let's pause this for now." Job stopped on the Mini; no `com.meddy.fontpond-*` label left. Nothing repaired, nothing built or published.
- Saved so far: `edit-pass/check2/out.jsonl` on the Mini (9,240 of 60,000 read with the final prompt, about 4 in 100 flagged). The run is resumable and skips what is already read.
- To resume (only when she says so): `ssh mini 'launchctl submit -l com.meddy.fontpond-factrun -- /bin/bash /Users/mel/.cache/font-pond-blank-fill/job-fact.sh run'`. Needs about 3.8 more five-hour usage windows.
- Still open for her: resume the fact check or not; plan 2 (rewrite 5,660 repeated-name and 1,522 over-length); her yes before any build or publish.

## Fact check moved to Grok, 2026-11-28 4:30-5:25 PM ET
- Grok version: `data-out/desc-work/edit-pass/check2-grok/check2_grok.py` (same blind-extraction prompt, word lists and model-free compare as the Mini's `check2.py`; Grok only extracts). Pilots: 99/100 planted errors caught at 5 per call, 98/100 at 10 per call; 1/100 clean texts flagged.
- Done: Sonnet 9,240 (Mini `check2/out.jsonl`) + Grok 8,250 (`check2-grok/grok-out.jsonl`, 220 flagged) = 17,490 of 60,000, 0 overlap (checked by id). Left: 42,510.
- Cost: about 520 descriptions per Grok weekly point at 10 per call; finishing needs about 80% of a Grok week (75-90).
- Paused at Grok 100% (her call). Resume: `CHUNK=10 PAR=40 check2-grok/run-notify.sh` (Mac notifications; log `check2-grok/chain.log`). It skips both Sonnet's and Grok's done ids.
- DO NOT resume the Mini's `job-fact.sh` / `check2.py run` as-is: it skips only its own file and would redo Grok's 8,250.
- Fix before resuming: GrokMeter file froze at 94 so the 99% stop never fired; the run only stopped because Grok refused. Add a stop after a round with almost nothing back.
- Next after reading: stricter Sonnet second read (`build_vin.py` + `verify.py`) on flags from BOTH files, then Sonnet repairs. Nothing merged or published.

## Duplicate-work guard, 2026-11-28 (built in code, not notes)
- `check2-grok/ledger.py` is the ONE done-list: it reads every result file in `check2/` and `check2-grok/` (except pilot/test/verify/old-prompt), so any new runner's output counts automatically. Done now: 17,490.
- Every runner must call `ledger.acquire()` (one runner at a time across both Macs via `RUNNING.lock`, stale after 15 min) and filter with `ledger.done_ids()` before EVERY round, not just at start.
- `EXPECTED-COUNTS.json` records each result file's size when a runner stops; a Mac whose copy is smaller refuses to start (sync behind). Proven: the Mini refuses right now because Grok's file hasn't reached it.
- Mini's old `~/.cache/font-pond-blank-fill/job-fact.sh` and `job-factrun.sh` now refuse on line 2 (originals kept as `*.pre-guard-2026-11-28`).
- Tested: lock held elsewhere → refused; missing results → refused; normal → 17,490 done.
- 2026-11-28: auto-run.sh waiting for 6:17 PM ET reset; her go = max 4 units of 10%, <50% of week, quality check after each.
- 2026-11-28 6:20-6:50 PM ET: post-reset start failed on OUR bug (canary mode reused the name `clean`, overwriting the answer-reading function; a bare `except` hid it). Fixed (`clean_ids`), errors now go to `check2-grok/errors.log`, a code fault stops the run and is named in the notification. Quality check then passed 30/30 caught, 0 false. First 10% unit running (UNITS=1); wait for her before any more.

## First 10% unit after the Grok reset, 2026-11-28 6:47-7:17 PM ET

- Done: 5,600 read, 126 flagged (2.3%). Quality check after: 29 of 30 planted errors caught, 0 of 30 false.
- Live total: 23,090 of 60,000 (Sonnet 9,240 + Grok 13,850, 0 overlap by id). 36,910 left.
- Grok meter 1% -> 12%, quality checks included. 4 calls failed (3 timed out, 1 unreadable answer); rounds still finished, causes in check2-grok/errors.log.
- Next: waiting on her. Up to 3 more units allowed this week (under 50% total): `UNITS=<n> NOWAIT=1 CHUNK=10 nohup bash check2-grok/auto-run.sh &`.

## Fact check through the Batch API, 2026-12-15 (her ask: test Codex and Grok driving the Batch API on Font Pond work that still needs doing, no duplicates)
- Why: the monthly Max credit ($83.48) expires 2026-12-16 4 PM PST; the fact check was 23,090 of 60,000 read. Guidance used: the planning page says reading texts and repairs stay on Sonnet (Haiku 5.5 "not ready for a full run"), so the batch uses `claude-sonnet-5-5` at the batch price (half of $2 in / $10 out per million tokens, from `model-costs/compare.json`), about $0.012 per 20-text request.
- Dropped: two earlier test runs picked repeated-name rewrites, which she parked ("we'll deal with the duplicates later"). Their one stray batch (50 requests) was canceled. Nothing from them was merged.
- Built: `font-pond-desc-kit/scripts/descriptions/check2_batch.py` (build <who> <n> | collect <results> | left). Same reader prompt, comparison and cleaner as `check2-grok/check2_sonnet_ref.py` (loaded from it, not copied). Output `check2-grok/sonnet-batch-out.jsonl` (the ledger counts it automatically). `check2-grok/batch/claims.json` holds every claimed id, so two chats can never read the same texts; `left` shows unread, claimed, waiting.
- Proof: 20 texts through one request, 0 flagged, ledger 23,090 to 23,110.
- Slices running now: Codex 500, Grok 500 (zero overlap, checked). Unread after claims: 35,890.
- Next: check both returns; if flags look like past runs (about 4 in 100), claim the rest in big slices. Flagged texts go to `edit_fill.py --worklist facts` (Sonnet) only with her yes; nothing merged or published.
