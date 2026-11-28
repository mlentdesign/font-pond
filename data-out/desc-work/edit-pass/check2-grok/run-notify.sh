#!/bin/bash
G=/Users/eddy/Developer/projects/font-pond/data-out/desc-work/edit-pass/check2-grok
say() { osascript -e "display notification \"$1\" with title \"Font Pond fact check\" sound name \"Glass\""; echo "$(date '+%H:%M') $1" >> $G/chain.log; }
say "Full run restarted at 10 per call (tested: 98 of 100 planted errors caught)."
cd /tmp && CHUNK=10 PAR=40 caffeinate -i python3 -I $G/check2_grok.py run >> $G/run.out 2>&1
n=$(wc -l < $G/grok-out.jsonl); w=$(grep -c '"why": \[\]' $G/grok-out.jsonl)
say "Grok fact check finished: $n read, $((n-w)) flagged. $(grep stopping $G/run.log | tail -1 | cut -c16-)"
