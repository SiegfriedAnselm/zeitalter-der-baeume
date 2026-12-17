# Turm der Winde (Wunder, Epoche 8, `r_tower`, Knoten `w_tower`)

**Wann:** in Phase 11.5 (Gebäude der Epochen 7–8). Nur nach meinem Go.

## Auftrag

- **Idee:** monumentaler Turm der Moderne aus geformtem Sichtbeton und gebürstetem Stahl, mit einem gläsernen Aussichtsring im oberen Drittel und einer Nabe an der Krone, an der ein **großer Windrotor** sitzt.
- **Größe:** Fußabdruck 14 m Radius. Der Turm ist das höchste Gebäude der Karte bis Epoche 8 und von überall zu sehen. Die Basis ist breit und gestuft, mit Eingangshalle und Vorplatz.
- **Bewegliches (Pflicht):** der Rotor `part_wind_turbine` dreht sich ständig. Drei schlanke Blätter, die Geschwindigkeit passt zum Wind der Karte (falls es Wind gibt, sonst ruhig und gleichmäßig). Dazu optional kleinere Helix-Windräder (vertikale Achse) auf der Basis.
- **Nacht:** rote Flugwarnlichter, die blinken, ein heller Aussichtsring, Licht in der Eingangshalle.
- **Material:** Beton mit Schalungs-Abdruck (Normal-Map), Stahl, Glas. Keine Fachwerk- oder Ziegel-Reste.
- Bauteile (Rotor, Glasring, Betonschaft) gehören in `kit.ts`, weil Kraftwerk und Windanlagen sie wiederverwenden.

## Ablauf

Arbeite wie beim Dom (CLAUDE.md Abschnitt 4: Gemini baut, du prüfst):

1. `git pull` auf main. Schreib `.tmp/gemini-bau.md` neu, **nur für den Turm der Winde**. Inhalt: alles aus „Auftrag“ oben, dazu die Grenzen aus „Für 6.5–6.9“ in `UMBAU-PLAN.md` (Plätze, Größen und `free` in `src/data/map.ts` nicht ändern; Dreiecke und Ladezeit einhalten). Bauteile, die andere Gebäude später auch brauchen, gehören in den Baukasten `src/map3d/bau/kit.ts` (Effekte in `src/map3d/bau/effekte.ts`), nicht in das Gebäude selbst.
   **Nano Banana:** Gemini erzeugt zuerst je Gebäude bzw. Stufe ein Vorlagenbild (realistische Schrägansicht von oben, Stil wie die bisherigen Vorlagen), legt es nach `.tmp/probe-bau/` und baut danach. Es vergleicht sein Kartenfoto mehrmals mit der Vorlage und bessert nach, bis Form, Proportionen und Details passen.

2. Starte Gemini selbst:
   `agy -p "Du bist in der Bau-Rolle aus GEMINI.md. Lies .tmp/gemini-bau.md und führe den Auftrag aus. Vergleiche dein Foto mehrmals mit der Vorlage und bessere nach, bis es ihr möglichst nahe kommt. Bericht nach .tmp/gemini-bau-bericht.md." --print-timeout 120m --dangerously-skip-permissions`
   Bricht agy ab (Limit, Zeitüberschreitung oder kein Bericht), baust du nicht selbst weiter und committest nichts. Notier den Stand in `.tmp/gemini-bau.md` und sag mir „Gemini-Limit erreicht“ mit der Meldung. Wenn ich „weiter“ schreibe, startest du agy neu ab diesem Stand.

3. Prüf selbst: typecheck, `tests/map.test.ts`, Build, Karte-Fotos hell und dunkel, **Tag und Nacht** (Turm von nah und aus der normalen Kartenhöhe, ganze Karte). Prüf auch die Grenzen aus „Für 6.5–6.9“. Prüf, dass der Turm die Kamera nicht stört (Zoom, Schwenken) und der Rotor sich auch im Sparmodus dreht. Fehler gibst du per neuem agy-Lauf als Liste zurück.

4. Bei OK: Vorlage und Ergebnis nebeneinander als `docs/probe-bau/vergleich-<gebaeude>.png`, PROGRESS.md kurz ergänzen, nächste Patch-Version mit Changelog, committen und pushen.

5. Antworte mir kurz: was gebaut wurde, welches Foto ich ansehen soll und was noch fehlt. Dann anhalten.
