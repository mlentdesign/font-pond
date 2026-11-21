# Grok: start here (replaces GROK-BRIEF.md and GROK-REVISION.md)

Job: write the remaining Font Pond pairing descriptions, by hand, one at a time, until `make` reports 0 left.
Everything you need is in `data-out/desc-work/grok/system-prompt.txt` (rules + the GROK GUIDE at the end). Read all of it first.

Work from /Users/eddy/Developer/projects/font-pond-desc-kit/scripts/descriptions. Do not edit scripts, src/, run git, deploy, or call paid services.

Loop: `make --size 6` -> write gNNNN.json by hand -> `verify <that file>` until ALL OK -> next batch.
Every 10 batches: `check`. Every 50 batches and at the end: `audit`.
If `check` prints STOP, slow down and re-read the guide. No scripts, templates or word lists may produce text.
Finish with the report described at the end of the guide.
