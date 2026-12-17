# Weltraumlift (Wunder, Epoche 9, `r_elevator`, Knoten `w_elevator`)

**Wann:** in Phase 12.5 (Gebäude der Epoche 9). Nur nach meinem Go.

## Auftrag

- **Idee:** Bodenstation eines Weltraumlifts. Eine sechseckige Zitadelle aus Weiß und Titan, vier zusammenlaufende Spannpylone und ein offener Startring in der Mitte, aus dem das **Seil senkrecht in den Himmel** führt.
- **Größe:** Fußabdruck 14 m Radius. Die Basis hat Hangartore, Ladebuchten, Solarflächen und Leitungen.
- **Seil:** sehr dünn, glänzend, geht senkrecht nach oben und wird mit der Höhe durchsichtig (Shader, verblasst in Wolken bzw. Himmel). Es darf Kamera und Wolken nicht stören und nirgends abrupt enden.
- **Bewegliches (Pflicht):** die Kapsel `part_elevator_climber` fährt am Seil langsam hinauf, verschwindet oben im Himmel und kommt nach einer Weile wieder herunter. Beim Andocken leuchtet der Startring auf.
- **Nacht:** Positionslichter an den Pylonen, ein Lichtband am Startring, entlang des Seils wandern Lichtpunkte nach oben.
- **Material:** weiße Verbundplatten mit feinen Fugen (Normal-Map), Titan, dunkles Glas. Keine glatten, leeren Flächen.
- Bauteile (Pylon, Ringe, Zukunfts-Fassade) gehören in `kit.ts`, weil Raketenwerk und Fusionsreaktor sie wiederverwenden.

## Ablauf

Arbeite wie beim Dom (CLAUDE.md Abschnitt 4: Gemini baut, du prüfst):

1. `git pull` auf main. Schreib `.tmp/gemini-bau.md` neu, **nur für den Weltraumlift**. Inhalt: alles aus „Auftrag“ oben, dazu die Grenzen aus „Für 6.5–6.9“ in `UMBAU-PLAN.md` (Plätze, Größen und `free` in `src/data/map.ts` nicht ändern; Dreiecke und Ladezeit einhalten). Bauteile, die andere Gebäude später auch brauchen, gehören in den Baukasten `src/map3d/bau/kit.ts` (Effekte in `src/map3d/bau/effekte.ts`), nicht in das Gebäude selbst.
   **Nano Banana:** Gemini erzeugt zuerst je Gebäude bzw. Stufe ein Vorlagenbild (realistische Schrägansicht von oben, Stil wie die bisherigen Vorlagen), legt es nach `.tmp/probe-bau/` und baut danach. Es vergleicht sein Kartenfoto mehrmals mit der Vorlage und bessert nach, bis Form, Proportionen und Details passen.

2. Starte Gemini selbst:
   `agy -p "Du bist in der Bau-Rolle aus GEMINI.md. Lies .tmp/gemini-bau.md und führe den Auftrag aus. Vergleiche dein Foto mehrmals mit der Vorlage und bessere nach, bis es ihr möglichst nahe kommt. Bericht nach .tmp/gemini-bau-bericht.md." --print-timeout 120m --dangerously-skip-permissions`
   Bricht agy ab (Limit, Zeitüberschreitung oder kein Bericht), baust du nicht selbst weiter und committest nichts. Notier den Stand in `.tmp/gemini-bau.md` und sag mir „Gemini-Limit erreicht“ mit der Meldung. Wenn ich „weiter“ schreibe, startest du agy neu ab diesem Stand.

3. Prüf selbst: typecheck, `tests/map.test.ts`, Build, Karte-Fotos hell und dunkel, **Tag und Nacht** (Bodenstation von nah, das Seil aus normaler Kartenhöhe, ganze Karte bei Tag und bei Nacht). Prüf auch die Grenzen aus „Für 6.5–6.9“. Fehler gibst du per neuem agy-Lauf als Liste zurück.

4. Bei OK: Vorlage und Ergebnis nebeneinander als `docs/probe-bau/vergleich-<gebaeude>.png`, PROGRESS.md kurz ergänzen, nächste Patch-Version mit Changelog, committen und pushen.

5. Antworte mir kurz: was gebaut wurde, welches Foto ich ansehen soll und was noch fehlt. Dann anhalten.
