#!/bin/bash
# Her go (2026-11-28): after the Grok reset, run up to 4 units of 10% weekly usage, checking
# quality before the first and after each; total under 50% of the week incl. checks. One week only.
G=/Users/eddy/Developer/projects/font-pond/data-out/desc-work/edit-pass/check2-grok
M="$HOME/Library/Application Support/GrokMeter/last_usage.json"
say() { osascript -e "display notification \"$1\" with title \"Font Pond fact check\" sound name \"Glass\""; echo "$(date '+%m-%d %H:%M') AUTO $1" >> $G/chain.log; }
meter() { python3 -I -c "import json;u=json.load(open('$M'))['usage']['seven_day'];print(u.get('utilization') or 0,u['resets_at'])"; }
OLD=$(meter | cut -d' ' -f2); say "Waiting for the Grok reset, then up to 4 units of 10%."
[ -n "$NOWAIT" ] || while :; do read U R <<<"$(meter)"; [ "$R" != "$OLD" ] && [ "$U" -lt 20 ] && break; sleep 120; done
read U R <<<"$(meter)"; START=$U; say "Grok reset (meter $U). Checking quality before spending."
canary() { cd /tmp && python3 -I $G/check2_grok.py canary 2>>$G/run.out | tail -1; }
ok() { python3 -I -c "import json,sys;d=json.loads(sys.argv[1]);sys.exit(0 if d['caught']>=27 and d['false']<=3 else 1)" "$1"; }
why() { { tail -1 $G/errors.log | python3 -I -c "import json,sys;print(json.loads(sys.stdin.read())['err'].replace(chr(34),''))"; grep stopping $G/run.log | tail -1 | cut -c16-; } 2>/dev/null | tr '\n' ' ' | tr -d '"'; }
C=$(canary); ok "$C" || { say "Stopped before spending: quality check failed $C. Last cause: $(why)"; exit 1; }
for unit in $(seq 1 ${UNITS:-4}); do
  read U R <<<"$(meter)"; [ $((U-START)) -ge 40 ] && { say "Stopped: meter already up $((U-START)) points"; exit 0; }
  before=$(wc -l < $G/grok-out.jsonl)
  cd /tmp && POINTS=10 CHUNK=10 PAR=40 caffeinate -i python3 -I $G/check2_grok.py run >> $G/run.out 2>&1
  new=$(( $(wc -l < $G/grok-out.jsonl) - before )); flags=$(tail -n $new $G/grok-out.jsonl | grep -vc '"why": \[\]')
  C=$(canary); read U R <<<"$(meter)"
  say "Unit $unit: $new read, $flags flagged, check $C, meter $U"
  [ "$new" -lt 500 ] && { say "Stopped: unit $unit read only $new (limit or error). Last cause: $(why)"; exit 1; }
  rate=$(( flags * 1000 / new )); { [ $rate -lt 5 ] || [ $rate -gt 80 ]; } && { say "Stopped: flag rate $((rate/10)).$((rate%10))% is outside the normal 0.5-8%"; exit 1; }
  ok "$C" || { say "Stopped: quality check failed after unit $unit. Last cause: $(why)"; exit 1; }
  python3 -I $G/ledger.py | tail -1 | grep -q "done 60000" && { say "All 60,000 read."; exit 0; }
done
say "Finished all ${UNITS:-4} approved unit(s). $(python3 -I $G/ledger.py | tail -1)"
