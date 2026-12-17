# Effekt-Baukasten Mystik (Nebel, Dampf, Glut, Licht) für Epoche 10

**Wann:** zu Beginn von Phase 13.5, vor allen Gebäuden der Epoche 10. Darf auch früher laufen, weil er keine Spielinhalte braucht. Nur nach meinem Go.

Ich will, dass die mystischen und himmlischen Gebäude prunkvoll, majestätisch und geheimnisvoll aussehen, vor allem mit Nebel und Dämpfen. Damit alle gleich aussehen, baut Gemini zuerst die Effekte als Baukasten und noch kein Gebäude.

## Auftrag

- **Neue Datei `src/map3d/bau/effekte.ts`** mit wiederverwendbaren, einstellbaren Effekten (Farbe, Stärke, Größe, Tempo), jeder mit einer Stufe für den Sparmodus:
  1. **Bodennebel:** flache, weiche Nebelschicht mit Rauschen, die langsam wabert und an den Rändern ausläuft (kein Rand zu sehen). Sie kann über den Boden fließen, z. B. aus einem Kessel heraus.
  2. **Dampf und Rauch:** aufsteigende Schwaden, die mit der Höhe breiter und durchsichtiger werden. Farbe frei wählbar (weißer Dampf, schwarzer Rauch, Schwefelgelb, Violett, Grün). Die Teilchen werden gebündelt gezeichnet (Instancing).
  3. **Glut und Glimmen:** pulsierendes Leuchten für Risse, Runen, Kristalle und Kessel (Leuchtmaske und Lichtquelle, nachts stärker).
  4. **Lichtstrahlen:** Lichtkegel bzw. Lichtsäule (additiv, weiche Kanten), z. B. aus einem Torbogen oder in den Nachthimmel.
  5. **Funken und Lichtteilchen:** schwebende Funken, Glühwürmchen und goldener Lichtstaub.
  6. **Blitze:** verzweigte Blitze mit kurzem Aufleuchten der Umgebung, zufällig verteilt über einen Startwert (kein `Math.random`, damit Fotos gleich bleiben).
  7. **Lokale Wolkendecke:** dunkle Wolken, die über einem Gebäude kreisen (Höllentor), und helle Wolkenbänke am Boden (Himmelspforte).
  8. **Schweben:** Helfer für schwebende, langsam drehende Teile (Monolithen, Ringe, Kristalle, Lichtkrone).
  9. **Portal-Strudel:** drehende Fläche mit Shader für Tore und Spalten (dunkelrot bzw. golden).
- **Leistung:** Obergrenze an Teilchen je Gebäude und für die ganze Karte. Effekte außerhalb des Bildes oder weit weg werden pausiert. Im Sparmodus gibt es weniger Teilchen und keine Blitz-Beleuchtung. Die Bildrate darf mit allen Effekten auf der Karte nicht spürbar sinken.
- **Tag und Nacht:** alle Effekte richten sich nach dem Tageslicht der Karte (`DaylightState`). Nachts leuchten sie stärker, tagsüber sind sie dezenter, aber sichtbar.
- **Vorführung:** `?effekte=1` zeigt alle Effekte nebeneinander auf einer freien Fläche der Karte.
- **Stil-Teil:** Gemini schreibt in `docs/KARTE-STIL.md` einen Abschnitt „Mystik, Himmel und Hölle“: die vier Paletten (himmlisch: Weiß, Blattgold, warmes Licht nach oben; höllisch: Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, grau-violetter Dampf; arkan: Cyan bis Violett, kühles Glimmen; Bann: kaltes Silberblau, gedämpft), welcher Effekt wofür gedacht ist und die Regel „Nebel, Dampf, Glut und Licht sind immer Effekte, nie fest im Modell“.

## Ablauf

Arbeite wie beim Dom (CLAUDE.md Abschnitt 4: Gemini baut, du prüfst):

1. `git pull` auf main. Schreib `.tmp/gemini-bau.md` neu, **nur für den Effekt-Baukasten (kein Gebäude)**. Inhalt: alles aus „Auftrag“ oben, dazu die Grenzen aus „Für 6.5–6.9“ in `UMBAU-PLAN.md` (Plätze, Größen und `free` in `src/data/map.ts` nicht ändern; Dreiecke und Ladezeit einhalten). Bauteile, die andere Gebäude später auch brauchen, gehören in den Baukasten `src/map3d/bau/kit.ts` (Effekte in `src/map3d/bau/effekte.ts`), nicht in das Gebäude selbst.
   **Nano Banana:** Gemini erzeugt zuerst je Gebäude bzw. Stufe ein Vorlagenbild (realistische Schrägansicht von oben, Stil wie die bisherigen Vorlagen), legt es nach `.tmp/probe-bau/` und baut danach. Es vergleicht sein Kartenfoto mehrmals mit der Vorlage und bessert nach, bis Form, Proportionen und Details passen.

2. Starte Gemini selbst:
   `agy -p "Du bist in der Bau-Rolle aus GEMINI.md. Lies .tmp/gemini-bau.md und führe den Auftrag aus. Vergleiche dein Foto mehrmals mit der Vorlage und bessere nach, bis es ihr möglichst nahe kommt. Bericht nach .tmp/gemini-bau-bericht.md." --print-timeout 120m --dangerously-skip-permissions`
   Bricht agy ab (Limit, Zeitüberschreitung oder kein Bericht), baust du nicht selbst weiter und committest nichts. Notier den Stand in `.tmp/gemini-bau.md` und sag mir „Gemini-Limit erreicht“ mit der Meldung. Wenn ich „weiter“ schreibe, startest du agy neu ab diesem Stand.

3. Prüf selbst: typecheck, `tests/map.test.ts`, Build, Karte-Fotos hell und dunkel, **Tag und Nacht** (Vorführung `?effekte=1` von nah, ganze Karte zum Vergleich der Bildrate). Prüf auch die Grenzen aus „Für 6.5–6.9“. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken. Fehler gibst du per neuem agy-Lauf als Liste zurück.

4. Bei OK: Vorlage und Ergebnis nebeneinander als `docs/probe-bau/vergleich-<gebaeude>.png`, PROGRESS.md kurz ergänzen, nächste Patch-Version mit Changelog, committen und pushen.

5. Antworte mir kurz: was gebaut wurde, welches Foto ich ansehen soll und was noch fehlt. Dann anhalten.
