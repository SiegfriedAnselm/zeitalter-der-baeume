# Hauptgebäude, Stufen Epoche 7–10 (`k_hall`)

**Wann:** nach Prompt 01 (Stufen 1–6). Die Stufen brauchen keine neuen Spielinhalte und können deshalb jederzeit danach laufen. Nur nach meinem Go.

## Auftrag

- Gleicher Platz und gleiche Regeln wie Prompt 01 (`k_hall`, 9 m Radius, von allen Seiten schön, Hauptportal zur Hauptstraße). Die Stufen 1–6 bleiben unverändert.
  7. **Industrialisierung:** Rathaus aus rotem Backstein mit Sandstein-Gliederung, hoher Uhrturm, Gaslaternen, gusseiserne Vordächer.
  8. **Moderne:** Verwaltungsbau aus Beton und Glas mit Vorhangfassade, Flachdach mit Antennen, der alte Uhrturm bleibt als Denkmal im Vorhof.
  9. **Zukunft:** schlanker weißer Turm mit begrünten Terrassen, Solarflächen, einem leuchtenden Ring auf halber Höhe und einem Landeplatz für Drohnen.
  10. **Magie und Glaube:** Zitadelle aus weißem Stein und Gold, auf der Spitze eine schwebende, langsam drehende Lichtkrone, um die Basis schwebende Runensteine.
- **Bewegliches:** Turmuhr (7), Drohnen landen und starten (9), Lichtkrone und Runensteine schweben und drehen sich (10).
- **Nacht:** Fensterlicht. Stufe 8 hat ein Raster heller Büros, Stufe 9 leuchtende Kanten, Stufe 10 eine sanfte Lichtsäule nach oben.

## Ablauf

Arbeite wie beim Dom (CLAUDE.md Abschnitt 4: Gemini baut, du prüfst):

1. `git pull` auf main. Schreib `.tmp/gemini-bau.md` neu, **nur für das Hauptgebäude (Stufen 7–10)**. Inhalt: alles aus „Auftrag“ oben, dazu die Grenzen aus „Für 6.5–6.9“ in `UMBAU-PLAN.md` (Plätze, Größen und `free` in `src/data/map.ts` nicht ändern; Dreiecke und Ladezeit einhalten). Bauteile, die andere Gebäude später auch brauchen, gehören in den Baukasten `src/map3d/bau/kit.ts` (Effekte in `src/map3d/bau/effekte.ts`), nicht in das Gebäude selbst.
   **Nano Banana:** Gemini erzeugt zuerst je Gebäude bzw. Stufe ein Vorlagenbild (realistische Schrägansicht von oben, Stil wie die bisherigen Vorlagen), legt es nach `.tmp/probe-bau/` und baut danach. Es vergleicht sein Kartenfoto mehrmals mit der Vorlage und bessert nach, bis Form, Proportionen und Details passen.

2. Starte Gemini selbst:
   `agy -p "Du bist in der Bau-Rolle aus GEMINI.md. Lies .tmp/gemini-bau.md und führe den Auftrag aus. Vergleiche dein Foto mehrmals mit der Vorlage und bessere nach, bis es ihr möglichst nahe kommt. Bericht nach .tmp/gemini-bau-bericht.md." --print-timeout 120m --dangerously-skip-permissions`
   Bricht agy ab (Limit, Zeitüberschreitung oder kein Bericht), baust du nicht selbst weiter und committest nichts. Notier den Stand in `.tmp/gemini-bau.md` und sag mir „Gemini-Limit erreicht“ mit der Meldung. Wenn ich „weiter“ schreibe, startest du agy neu ab diesem Stand.

3. Prüf selbst: typecheck, `tests/map.test.ts`, Build, Karte-Fotos hell und dunkel, **Tag und Nacht** (jede Stufe von nah, dazu die ganze Karte mit Stufe 10). Prüf auch die Grenzen aus „Für 6.5–6.9“. Für Stufe 10 gilt der Mystik-Stil aus Prompt 10. Ist der Effekt-Baukasten noch nicht da, baut Gemini Lichtkrone und Runensteine nur als bewegte Teile, ohne Partikel. Fehler gibst du per neuem agy-Lauf als Liste zurück.

4. Bei OK: Vorlage und Ergebnis nebeneinander als `docs/probe-bau/vergleich-<gebaeude>.png`, PROGRESS.md kurz ergänzen, nächste Patch-Version mit Changelog, committen und pushen.

5. Antworte mir kurz: was gebaut wurde, welches Foto ich ansehen soll und was noch fehlt. Dann anhalten.
