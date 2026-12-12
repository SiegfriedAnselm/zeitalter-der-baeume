#!/bin/bash
# Stop-Hook für Claude Code: Sobald Claude anhält und Code geändert hat, prüft
# Antigravity (Gemini) alles und legt einen Bericht ab. Der Bericht geht als
# neue Aufgabe zurück an Claude:
#   FEHLER -> Claude behebt, hält wieder an, Antigravity prüft erneut
#   OK     -> Claude schreibt Doku, committet und pusht
# Ablauf und Regeln: CLAUDE.md (Abschnitt 3) und GEMINI.md.
#
# Schalter: AGY_CHECK=0 schaltet die Prüfung ab; .tmp/agy/aus ebenso.
# Nur die Sitzung, die den Prüfauftrag (.tmp/agy-auftrag.md) geschrieben hat, löst
# die Prüfung aus; andere Claude-Sitzungen im selben Ordner nicht.
# Sichtbar: Mitteilung bei Start und Ende, Stand in .tmp/agy/status
# (live ansehen: scripts/agy-status.sh).

export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
INPUT="$(cat)" # Hook-Eingabe (JSON): daraus der Pfad zum Gesprächsverlauf
TRANSCRIPT="$(printf '%s' "$INPUT" | jq -r '.transcript_path // empty' 2>/dev/null)"

# Mitteilung oben rechts (macOS) und Stand-Datei.
notify() {
  osascript -e "display notification \"$2\" with title \"Antigravity\" subtitle \"$1\" sound name \"Glass\"" >/dev/null 2>&1
}
status() { printf '%s  %s\n' "$(date '+%H:%M:%S')" "$1" >>"$STATE/status"; }

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0
cd "$ROOT" || exit 0

STATE=".tmp/agy"
REPORT=".tmp/agy-report.md"
TASK=".tmp/agy-auftrag.md"
AGY="${AGY_BIN:-$(command -v agy)}"
MAX_ROUNDS=4

mkdir -p "$STATE"
[ "$AGY_CHECK" = "0" ] && exit 0
[ -f "$STATE/aus" ] && exit 0
# Gemini baut gerade selbst (Bau-Rolle, GEMINI.md) -> keine Prüfung durch Gemini; Claude prüft von Hand.
[ -f ".tmp/gemini-bau.md" ] && exit 0
# Nur die Sitzung, die den Prüfauftrag geschrieben hat (Write/Edit oder Umleitung in der Shell).
if [ -n "$TRANSCRIPT" ] && [ -f "$TRANSCRIPT" ]; then
  grep -qiE '"file_path":"[^"]*agy-auftrag\.md"|>[[:space:]]*[^[:space:]"]*agy-auftrag\.md' "$TRANSCRIPT" || exit 0
fi

# Gibt Claude eine neue Aufgabe (Claude hält nicht an, sondern arbeitet weiter).
block() {
  jq -n --arg r "$1" '{decision: "block", reason: $r}'
  exit 0
}

# Nichts geändert (alles committet) -> Runde zurücksetzen, Claude darf anhalten.
changed="$(git status --porcelain)"
if [ -z "$changed" ]; then
  rm -f "$STATE/rounds" "$STATE/last_fp"
  exit 0
fi

# Nur Doku/Markdown geändert -> keine Prüfung nötig.
if ! echo "$changed" | awk '{print $NF}' | grep -qv '\.md$'; then
  exit 0
fi

# Fingerabdruck des aktuellen Stands; schon geprüft -> nicht noch einmal.
fingerprint() {
  { git diff HEAD --binary; git ls-files -o --exclude-standard -z | xargs -0 shasum 2>/dev/null; } | shasum | cut -d' ' -f1
}
fp="$(fingerprint)"
[ "$fp" = "$(cat "$STATE/last_fp" 2>/dev/null)" ] && exit 0
echo "$fp" >"$STATE/last_fp"

rounds=$(( $(cat "$STATE/rounds" 2>/dev/null || echo 0) + 1 ))
echo "$rounds" >"$STATE/rounds"
if [ "$rounds" -gt "$MAX_ROUNDS" ]; then
  block "Automatische Prüfung: Nach $MAX_ROUNDS Prüfrunden mit Antigravity ist noch nicht alles grün. Halte dich an CLAUDE.md „Steckt etwas fest“: beschreibe das offene Problem (letzter Bericht steht in $REPORT) in PROGRESS.md, committe und pushe, und sag dem Spieler kurz Bescheid. Keine weitere Prüfrunde."
fi

if [ ! -x "$AGY" ]; then
  block "Automatische Prüfung: Antigravity wurde nicht gefunden ($AGY). Nicht committen; sag dem Spieler Bescheid."
fi

extra=""
[ -f "$TASK" ] && extra=" Claudes Hinweise zu dieser Runde stehen in $TASK."

rm -f "$REPORT"
status "Runde $rounds von $MAX_ROUNDS gestartet (bis zu 25 min). Bitte in dieser Claude-Sitzung nichts schreiben."
notify "Prüfung läuft" "Runde $rounds von $MAX_ROUNDS – bitte nichts in die Claude-Sitzung schreiben, bis der Bericht da ist."
"$AGY" -p "Prüfrunde $rounds von $MAX_ROUNDS. Lies zuerst GEMINI.md im Projektordner und befolge die Rolle dort genau.$extra Prüfe den aktuellen, noch nicht committeten Stand und schreibe deinen Bericht nach $REPORT. Die letzte Zeile muss genau 'ERGEBNIS: OK' oder 'ERGEBNIS: FEHLER' lauten." \
  --print-timeout 25m --dangerously-skip-permissions >"$STATE/agy-stdout.log" 2>"$STATE/agy-stderr.log"
agy_exit=$?
status "Antigravity beendet (Exit-Code $agy_exit)."

# Ergebnis steht auf der letzten nicht-leeren Zeile des Berichts (ohne \r).
result="$(awk 'NF { last = $0 } END { print last }' "$REPORT" 2>/dev/null | tr -d '\r')"
if ! printf '%s\n' "$result" | grep -qE '^ERGEBNIS: (OK|FEHLER)[[:space:]]*$'; then
  status "Kein gültiger Bericht."
  notify "Prüfung ohne Bericht" "Antigravity hat keinen Bericht abgelegt (Exit-Code $agy_exit)."
  block "Automatische Prüfung: Antigravity (agy, Exit-Code $agy_exit) hat keinen gültigen Bericht in $REPORT abgelegt. Nicht committen; sag dem Spieler kurz Bescheid. Letzte Zeilen aus $STATE/agy-stderr.log:
$(tail -n 20 "$STATE/agy-stderr.log" 2>/dev/null)"
fi

note=""
if [ "$(fingerprint)" != "$fp" ]; then
  note=$'\n\nAchtung: Während der Prüfung haben sich Dateien geändert, obwohl Antigravity nichts ändern soll. Sieh dir `git status` und `git diff` an, bevor du weitermachst.'
fi
report="$(cat "$REPORT")"
status "$result"
notify "Prüfung fertig" "$result – Claude macht jetzt weiter."

if printf '%s\n' "$result" | grep -qE '^ERGEBNIS: OK[[:space:]]*$'; then
  block "Automatische Prüfung durch Antigravity: alles grün.$note

Jetzt CLAUDE.md Abschnitt 3 ab Schritt 6 abschließen (Doku, Commit, git push origin main) und die kurze Antwort an den Spieler schreiben.

--- Bericht ---
$report"
fi

block "Automatische Prüfung durch Antigravity (Runde $rounds von $MAX_ROUNDS): Es gibt Probleme. Prüfe jeden Punkt selbst nach, behebe die echten Fehler und halte dann wieder an; Antigravity prüft danach erneut. Nicht committen.$note

--- Bericht ---
$report"
