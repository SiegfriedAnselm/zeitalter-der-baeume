# Hauptgebäude, Stufen Epoche 1–6 (`k_hall`)

**Wann:** im Rest von Phase 6.6, nach dem Dom. Nur nach meinem Go.

Das Hauptgebäude steht genau in der Mitte der Karte und ist immer im Bild. Es wächst mit der Epoche (`tier` = Epoche, siehe `buildModel` in `src/map3d/models.ts`). Alle anderen Gebäude bleiben unverändert.

## Auftrag

- **Platz:** `k_hall`, Fußabdruck 9 m Radius (18 m Durchmesser). Von der Halle gehen die 4 Straßen zu den Toren der Kernmauer ab. Das Gebäude muss deshalb **von allen Seiten** gut aussehen, mit Hauptportal zur Hauptstraße und Nebeneingängen zu den anderen drei Straßen.
- **Eine Stufe je Epoche, jede sichtbar größer und prächtiger als die vorige**, aber alle im selben Fußabdruck. Die vorige Stufe soll erkennbar „drin“ bleiben (z. B. alter Kern, um den herum neu gebaut wird):
  1. **Urzeit:** Häuptlingshütte bzw. Langhaus aus Stämmen mit Fellvorhang am Eingang, Steinring mit Feuerstelle davor, geschnitzte Totempfähle.
  2. **Jungsteinzeit:** größeres Langhaus aus Flechtwerk und Lehm mit Strohdach, Vorratsgruben, eingezäunter Hof.
  3. **Bronzezeit:** Herrenhaus auf Steinsockel mit Holzsäulen-Vorhalle und Bronzebeschlägen am Tor, Palisade mit Torhaus.
  4. **Eisenzeit (Antike):** Halle mit Säulenportikus, Giebeldreieck und Ziegeldach, Statuen und Feuerschalen an der Treppe, gepflasterter Vorplatz.
  5. **Mittelalter:** Pfalz mit Bergfried, Saalbau mit Rundbogenfenstern, Wehrgang und Wappenbannern.
  6. **Renaissance:** Palazzo mit Arkadenhof, Uhrturm mit Laterne, Pilastern, Gesimsen und Balkon zum Hauptplatz.
- **Bewegliches:** Fahne bzw. Banner wehen (wie heute), ab Stufe 6 eine laufende Turmuhr, Feuer bzw. Feuerschalen flackern als Effekt.
- **Nacht:** warmes Licht in Fenstern und Eingängen, Feuerstellen leuchten.
- Bauteile (Portikus, Turm, Uhr, Arkaden, Wehrgang) gehören in `kit.ts`, weil Rathaus, Palast und die späteren Stufen sie wiederverwenden.

## Ablauf

Arbeite wie beim Dom (CLAUDE.md Abschnitt 4: Gemini baut, du prüfst):

1. `git pull` auf main. Schreib `.tmp/gemini-bau.md` neu, **nur für das Hauptgebäude (Stufen 1–6)**. Inhalt: alles aus „Auftrag“ oben, dazu die Grenzen aus „Für 6.5–6.9“ in `UMBAU-PLAN.md` (Plätze, Größen und `free` in `src/data/map.ts` nicht ändern; Dreiecke und Ladezeit einhalten). Bauteile, die andere Gebäude später auch brauchen, gehören in den Baukasten `src/map3d/bau/kit.ts` (Effekte in `src/map3d/bau/effekte.ts`), nicht in das Gebäude selbst.
   **Nano Banana:** Gemini erzeugt zuerst je Gebäude bzw. Stufe ein Vorlagenbild (realistische Schrägansicht von oben, Stil wie die bisherigen Vorlagen), legt es nach `.tmp/probe-bau/` und baut danach. Es vergleicht sein Kartenfoto mehrmals mit der Vorlage und bessert nach, bis Form, Proportionen und Details passen.

2. Starte Gemini selbst:
   `agy -p "Du bist in der Bau-Rolle aus GEMINI.md. Lies .tmp/gemini-bau.md und führe den Auftrag aus. Vergleiche dein Foto mehrmals mit der Vorlage und bessere nach, bis es ihr möglichst nahe kommt. Bericht nach .tmp/gemini-bau-bericht.md." --print-timeout 120m --dangerously-skip-permissions`
   Bricht agy ab (Limit, Zeitüberschreitung oder kein Bericht), baust du nicht selbst weiter und committest nichts. Notier den Stand in `.tmp/gemini-bau.md` und sag mir „Gemini-Limit erreicht“ mit der Meldung. Wenn ich „weiter“ schreibe, startest du agy neu ab diesem Stand.

3. Prüf selbst: typecheck, `tests/map.test.ts`, Build, Karte-Fotos hell und dunkel, **Tag und Nacht** (jede Stufe von nah, dazu die ganze Karte mit Stufe 6). Prüf auch die Grenzen aus „Für 6.5–6.9“. Fehler gibst du per neuem agy-Lauf als Liste zurück.

4. Bei OK: Vorlage und Ergebnis nebeneinander als `docs/probe-bau/vergleich-<gebaeude>.png`, PROGRESS.md kurz ergänzen, nächste Patch-Version mit Changelog, committen und pushen.

5. Antworte mir kurz: was gebaut wurde, welches Foto ich ansehen soll und was noch fehlt. Dann anhalten.
