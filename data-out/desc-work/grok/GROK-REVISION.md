# Quality pass: rewrite the awkward Grok descriptions

Your 5,567 descriptions all pass the checker's rules (length, names, banned words). On a read-through, many still read stiffly or ungrammatically, and a few phrases repeat across hundreds of them. The checker cannot see this, so I am asking you to fix it by hand.

## What is wrong, with real examples from your output

1. **Garbled grammar.** The sentence does not parse.
   - "Commanding almost-cap-high bodies in Dela Gothic One leave wide channels of empty space."
   - "Noto Sans Lydian, a plain sans, does the near-cap small letters and sprung-clip openings, while the heading owns the shout."
   - "And Manrope, a plain sans, still reads a size down, mouths bright and a one-width pen line."
   - "Steady neon-tube thickness against those wide heading gaps on the sheet is the punch that lands first."
2. **Brief jargon pasted in, then bent.** The brief's Build lines are rough notes. Do not lift their phrases ("sprung-clip openings", "unclamped curves", "stem-to-link cadence", "hairline-free", "cast-iron-tall", "mouths bright"). Say the idea in everyday words a type-curious person would use: "letters with wide, open gaps", "strokes of nearly even thickness", "a tall lowercase".
3. **Repeated filler.** These stock endings and middles appear in more than 1% of all descriptions, which is too many: "through a longer run" (68), "a longer stretch of" (69), "a few large words" (65), "a stretch of copy" (61), "holds when grown large" (25), "is the punch here" (20), "a column without snagging" (20), "on the sheet" (18), "sans a sans serif" (66). Each of these may appear at most 10 times in the whole set. Also stop naming a font's class twice in a row ("a sans, a sans-serif").
4. **Same opener again and again.** "Red Hat Display ...", "Karma reads as ...", "Erode reads as ...", "Alien Encounters leaves ...", "General Sans reads ..." each open dozens of descriptions. No identical first three words in more than 8 descriptions.

## What good looks like (written by Sonnet, from the same kind of brief)

- "Tubular strokes like bent copper pipe define Red Hat Display. Pridi sits beneath as a refined text serif, its small letters standing proud and almost capital-sized, with generous space where curves meet stems."
- "Nostalgic and a bit retro-tech, Nixie One draws round bowls whose outline never swells or thins. Chiron Hei HK, a modern sans-serif, leaves its c gaping like a bracelet pulled apart."
- "Halant feels authoritative and traditional, with faint thick-thin shifts and terminals that flare outward like tongs. Dogica, heavy and widely tracked, is the display voice, and that shove between loud and measured is the best thing here."

What these do that yours often do not: every sentence has a clear subject and verb, one concrete image per sentence (copper pipe, bracelet, tongs), plain words, and a closing line that says something about this pair rather than a stock line.

## Test before you save: read each one aloud

If a sentence does not parse on first read, or if you cannot say in plain words what it is saying, rewrite it. Every sentence needs a subject and a verb that fit together, and the font being described must be clear.

## The job (two parts)

All commands run from `/Users/eddy/Developer/projects/font-pond-desc-kit/scripts/descriptions`. (The scripts moved here; ignore any older `scripts/descriptions` path.) Everything else in `GROK-BRIEF.md` still applies: two sentences, 26 to 40 words, each sentence 8 to 24 words, both font names spelled exactly, banned words and phrases, and no touching `src/`, git or deploys.

**Part 1: the 1,918 that were sent back for stock wording.** I ran the helper's new wording check. It pulled back every description that used a stock phrase more than 25 times or opened the same way more than 12 times. Run `python3 -I grok-kit.py make --size 15`. It writes 128 batch files in `data-out/desc-work/grok/batches/`. Rewrite them the way you did before, saving each answer as `data-out/desc-work/grok/out/gNNNN.json`. Some briefs end with `FIX THIS ONE:` and say what to avoid. Run `python3 -I grok-kit.py check` after every 10 files or so. Repeat `make`, write, `check` until `status` shows 0 still to write.

**Part 2: the read-aloud pass on the 3,649 that are still accepted.** Run `python3 -I grok-kit.py review --size 20`. It writes 183 files in `data-out/desc-work/grok/review/` (`r0001.txt` and so on). Each holds 20 briefs, each followed by a `CURRENT TEXT:` line. Read every current text aloud. If it parses cleanly, uses plain words and makes a clear point, leave it alone. If not, rewrite it from the brief. Save only the rewrites in `data-out/desc-work/grok/out/` as `r0001.json`, `r0002.json` (same number as the review file), one JSON object mapping id to new text. Leave the ones you kept out of the file. Run `check`. Rewrites that pass replace the old text, and the check will send back any that break a rule.

The helper moves each checked file into `out/done/`, so an old text can never come back. Do not delete anything by hand.

When you are done, report how many you rewrote in Part 1 and Part 2, how many you left as they were, and the ids still failing, if any.
