# Font Pond descriptions, progress (2026-11-21)

Done: Grok set (5,567) in accepted.json; 2,737 of them polished; all merged into src/data/pair-descriptions.json (25,880 entries). Backup of the old site file: data-out/desc-work/backup-site-pair-descriptions-before-grok-2026-11-21.json.
Running: 34,120 pairs had no description. `gen_missing.py full` (kit scripts/descriptions) writes them on the subscription, 400 per wave, resumable, output data-out/desc-work/grok/gen-missing/full-texts.json, log full.log. About 5.4 min per wave, 86 waves, about 7.7 hours from 22:54 on 2026-11-21.
Next: when done, merge full-texts.json into src/data/pair-descriptions.json; retry the pairs in full-failed-ids.json; polish the ~2,830 unpolished Grok items; read-through samples; build and publish.
Waiting on her: push to GitHub Pages (squash the ~75 checkpoint commits first, or push as is?).
Restart: RUN_THREADS=6 RUN_CACHE=.../gen-missing/chunk-cache python3 -I gen_missing.py full (skips ids already written).
