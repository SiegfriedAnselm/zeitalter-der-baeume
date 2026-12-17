# Kathedrale (Wunder, Epoche 5, `r_cathedral`, Knoten `w_cathedral`)

**Wann:** im Rest von Phase 6.6, nach dem Dom. Nur nach meinem Go. Alle anderen Gebäude bleiben unverändert.

## Auftrag

- **Größe:** Fußabdruck 14 m Radius (28 m Durchmesser) plus 8 m freier Platz (`size: 14, free: 8`). Echte gotische Proportionen: langes Kreuz aus Langhaus, Querhaus und Chor mit Kapellenkranz. Hoch und schlank, deutlich höher als breit.
- **Westfassade:** zwei hohe Türme mit durchbrochenen Maßwerkhelmen, drei Spitzbogenportale mit Figurengewände, große Rosette, Königsgalerie.
- **Strebewerk:** Strebepfeiler mit Fialen und Kreuzblumen, offene Strebebögen zum Obergaden, Wasserspeier an den Ecken.
- **Dach:** steiles Schiefer- oder Bleidach mit Dachreiter über der Vierung, Dachziegel als Textur, saubere Anschlüsse an die Wände.
- **Fenster:** hohe Lanzettfenster mit Maßwerk. Bei Tag dunkles Glas mit leichtem Schimmer, **nachts farbig leuchtend** (Buntglas-Textur, Licht von innen).
- **Platz:** Kathedralplatz in den 8 m Freiraum: Steinplatten, Treppe vor dem Hauptportal, Laternen, ein Marktkreuz oder Brunnen. Nichts ragt über `size + free` hinaus.
- **Material:** heller Kalkstein mit Normal-Map und leichter Verwitterung (dunkle Regenspuren unter Gesimsen).
- **Bewegliches:** Glocken schwingen in den Schallarkaden der Türme (ab und zu), Tauben kreisen optional.
- Das Hauptportal zeigt zur Straße bzw. zum Stadtinneren.
- Neue gotische Bauteile (Spitzbogen, Maßwerk, Strebebogen, Fiale, Rosette, Lanzettfenster) gehören in `kit.ts`. Kloster und Sanktum (Epoche 10) bauen später darauf auf.

## Ablauf

Arbeite wie beim Dom (CLAUDE.md Abschnitt 4: Gemini baut, du prüfst):

1. `git pull` auf main. Schreib `.tmp/gemini-bau.md` neu, **nur für die Kathedrale**. Inhalt: alles aus „Auftrag“ oben, dazu die Grenzen aus „Für 6.5–6.9“ in `UMBAU-PLAN.md` (Plätze, Größen und `free` in `src/data/map.ts` nicht ändern; Dreiecke und Ladezeit einhalten). Bauteile, die andere Gebäude später auch brauchen, gehören in den Baukasten `src/map3d/bau/kit.ts` (Effekte in `src/map3d/bau/effekte.ts`), nicht in das Gebäude selbst.
   **Nano Banana:** Gemini erzeugt zuerst je Gebäude bzw. Stufe ein Vorlagenbild (realistische Schrägansicht von oben, Stil wie die bisherigen Vorlagen), legt es nach `.tmp/probe-bau/` und baut danach. Es vergleicht sein Kartenfoto mehrmals mit der Vorlage und bessert nach, bis Form, Proportionen und Details passen.

2. Starte Gemini selbst:
   `agy -p "Du bist in der Bau-Rolle aus GEMINI.md. Lies .tmp/gemini-bau.md und führe den Auftrag aus. Vergleiche dein Foto mehrmals mit der Vorlage und bessere nach, bis es ihr möglichst nahe kommt. Bericht nach .tmp/gemini-bau-bericht.md." --print-timeout 120m --dangerously-skip-permissions`
   Bricht agy ab (Limit, Zeitüberschreitung oder kein Bericht), baust du nicht selbst weiter und committest nichts. Notier den Stand in `.tmp/gemini-bau.md` und sag mir „Gemini-Limit erreicht“ mit der Meldung. Wenn ich „weiter“ schreibe, startest du agy neu ab diesem Stand.

3. Prüf selbst: typecheck, `tests/map.test.ts`, Build, Karte-Fotos hell und dunkel, **Tag und Nacht** (Kathedrale von nah, von oben und die ganze Karte). Prüf auch die Grenzen aus „Für 6.5–6.9“. Fehler gibst du per neuem agy-Lauf als Liste zurück.

4. Bei OK: Vorlage und Ergebnis nebeneinander als `docs/probe-bau/vergleich-<gebaeude>.png`, PROGRESS.md kurz ergänzen, nächste Patch-Version mit Changelog, committen und pushen.

5. Antworte mir kurz: was gebaut wurde, welches Foto ich ansehen soll und was noch fehlt. Dann anhalten.
