#!/bin/bash
# Zeigt live, was die Antigravity-Prüfung gerade macht (Strg+C beendet nur die Anzeige).
cd "$(git rev-parse --show-toplevel)" || exit 1
mkdir -p .tmp/agy && touch .tmp/agy/status .tmp/agy/agy-stderr.log
echo "Prüfung läuft gerade: $(pgrep -f 'agy -p Prüfrunde' >/dev/null && echo ja || echo nein)"
tail -n 20 -F .tmp/agy/status .tmp/agy/agy-stderr.log
