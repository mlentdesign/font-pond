#!/bin/bash
# Waits for the Grok pilot, starts the full run only if it passes, and sends a Mac notification at each step.
G=/Users/eddy/Developer/projects/font-pond/data-out/desc-work/edit-pass/check2-grok
say() { osascript -e "display notification \"$1\" with title \"Font Pond fact check\" sound name \"Glass\""; echo "$(date '+%H:%M') $1" >> $G/chain.log; }
while pgrep -f "check2_grok.py pilot" >/dev/null; do sleep 20; done
c=$(grep -o "grok [0-9]*/" $G/pilot.out | tr -dc 0-9); f=$(grep -o "flagged: grok [0-9]*" $G/pilot.out | tr -dc 0-9)
if [ -z "$c" ] || [ "$c" -lt 95 ]; then say "Grok pilot FAILED (caught ${c:-?} of 100 planted errors). Full run NOT started."; exit; fi
say "Grok pilot passed: caught $c of 100 planted errors, flagged $f of 100 clean. Full run starting."
cd /tmp && PAR=${PAR:-40} python3 -I $G/check2_grok.py run >> $G/run.out 2>&1
n=$(wc -l < $G/grok-out.jsonl); w=$(grep -c '"why": \[\]' $G/grok-out.jsonl)
say "Grok fact check finished: $n descriptions read, $((n-w)) flagged. $(grep stopping $G/run.log | tail -1 | cut -c16-)"
