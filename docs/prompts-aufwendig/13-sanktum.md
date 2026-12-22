# Kathedrale der Epoche 10 (Sanktum, `s_sanctum`, Knoten `sanctum`)

**Wann:** in Phase 13.5, also erst nachdem Phase 13 die Knoten der Epoche 10 angelegt hat und nachdem Prompt 10 (Effekt-Baukasten) fertig ist. Start erst auf das Wort des Spielers.

## Auftrag

- **Idee:** leuchtende gotische Kathedrale aus weißem Stein und Gold, in der die Engel ausgebildet werden. Sie baut auf den gotischen Bauteilen der Kathedrale (Prompt 02) auf, ist aber himmlisch statt mittelalterlich.
- **Größe:** Fußabdruck 8 m Radius plus 4 m freier Platz (`size: 8, free: 4`).
- **Gestalt:** zwei schlanke Türme mit vergoldeten Spitzen, Rosette, Strebebögen, hohe Lanzettfenster. Auf dem Dach des Chors liegt eine offene Plattform, auf der Engel landen (ohne Figuren, die kommen in Phase 6.9).
- **Effekte:** warmes goldenes Licht strömt aus allen Fenstern (Lichtstrahlen). Über der Vierung schweben drei goldene Glocken, die sich langsam drehen. Goldener Lichtstaub schwebt um die Türme. Nachts steht eine schwache Lichtsäule über der Plattform.
- **Platz:** heller Platz mit Goldintarsien im Pflaster und Lichtschalen.

**Mystik-Stil (gilt für alle Gebäude der Epoche 10):** Effekte nur aus dem Effekt-Baukasten `src/map3d/bau/effekte.ts` (Prompt 10) und nach dem Abschnitt „Mystik, Himmel und Hölle“ in `docs/KARTE-STIL.md`. Fehlt dort etwas, den Baukasten ergänzen, kein Einzelstück bauen. Paletten: **himmlisch** = Weiß, Blattgold, warmes Licht, das nach oben strahlt; **höllisch** = Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, Dampf grau-violett; **arkan** = Cyan bis Violett, kühles Glimmen; **Bann** = kaltes Silberblau, gedämpft. Nebel, Dampf, Glut und Licht sind immer **Effekte** (animiert, im Sparmodus reduziert, nachts stärker), nie fest ins Modell geformt.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: Sanktum von nah, ganze Karte bei Tag und bei Nacht. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken.
