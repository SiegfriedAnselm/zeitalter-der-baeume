# Effekt-Baukasten Mystik (Nebel, Dampf, Glut, Licht) für Epoche 10

**Wann:** zu Beginn von Phase 13.5, vor allen Gebäuden der Epoche 10. Darf auch früher laufen, weil er keine Spielinhalte braucht. Start erst auf das Wort des Spielers.

Wunsch des Spielers: Die mystischen und himmlischen Gebäude sollen prunkvoll, majestätisch und geheimnisvoll aussehen, vor allem mit Nebel und Dämpfen. Damit alle gleich aussehen, entstehen zuerst die Effekte als Baukasten und noch kein Gebäude.

**Schon da:** Mit der Manaquelle (PR 55) kommt `src/map3d/bau/mystik.ts` mit ersten Mystik-Effekten. Darauf aufbauen.

## Auftrag

- **Im Baukasten (`src/map3d/bau/mystik.ts` bzw. `effekte.ts`)** stehen wiederverwendbare, einstellbare Effekte (Farbe, Stärke, Größe, Tempo), jeder mit einer Stufe für den Sparmodus:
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
- **Stil-Teil:** in `docs/KARTE-STIL.md` ein Abschnitt „Mystik, Himmel und Hölle“: die vier Paletten (himmlisch: Weiß, Blattgold, warmes Licht nach oben; höllisch: Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, grau-violetter Dampf; arkan: Cyan bis Violett, kühles Glimmen; Bann: kaltes Silberblau, gedämpft), welcher Effekt wofür gedacht ist und die Regel „Nebel, Dampf, Glut und Licht sind immer Effekte, nie fest im Modell“.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: Vorführung `?effekte=1` von nah, ganze Karte zum Vergleich der Bildrate. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken.
