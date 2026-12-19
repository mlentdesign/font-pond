# Font Pond descriptions held back (2026-12-18)

Meddy's call: deploy Font Pond without the descriptions she has not approved; keep them for later.

- `live-approved-20546-pair-descriptions-2026-12-18.json` is what the site ships now (src/data/pair-descriptions.json).
- `merged-60000-pair-descriptions-2026-11-26.json` is the full merged set (60,000 pairs) that was sitting uncommitted in src/data.
- `held-only-42004-new-or-changed.json` is just the 39,454 new + 2,550 changed texts, the part not yet approved.

When these pass the quality checks (font-pond-desc-kit/scripts/descriptions/check.py) AND the site can serve them, put them back.
The site cannot take the full file as is: pairs.ts imports the JSON into the bundle (14.9 MB at 60,000). It needs a lookup
by pair id (a per-pair file or an edge/KV lookup) before the full set ships. The 20,546 live set is 5.3 MB.
Do not copy the merged file over src/data/pair-descriptions.json before then.
