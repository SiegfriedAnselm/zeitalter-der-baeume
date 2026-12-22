# Lichtkammer (`s_lightchamber`, Knoten `lightchamber`)

**Wann:** in Phase 13.5, also erst nachdem Phase 13 die Knoten der Epoche 10 angelegt hat und nachdem Prompt 10 (Effekt-Baukasten) fertig ist. Start erst auf das Wort des Spielers.

## Auftrag

- **Idee:** strahlendes, göttliches Heiligtum aus weißem Marmor mit eingelegtem Goldfiligran, hohen gebogenen Kristallfenstern und einer vergoldeten Sonnenspitze auf dem Dach.
- **Größe:** Fußabdruck 5 m Radius.
- **Effekte (Pflicht):** Das Kristalldach bündelt Licht. Aus der Spitze steigt ein **Lichtstrahl nach oben**, nachts kräftig. Aus den Fenstern strahlt warmes Licht, um das Gebäude schwebt goldener Lichtstaub.
- **Bewegliches:** die Sonnenspitze dreht sich langsam.
- Nutzt die himmlischen Teile der Himmelspforte (Prompt 11), läuft deshalb danach.

**Mystik-Stil (gilt für alle Gebäude der Epoche 10):** Effekte nur aus dem Effekt-Baukasten `src/map3d/bau/effekte.ts` (Prompt 10) und nach dem Abschnitt „Mystik, Himmel und Hölle“ in `docs/KARTE-STIL.md`. Fehlt dort etwas, den Baukasten ergänzen, kein Einzelstück bauen. Paletten: **himmlisch** = Weiß, Blattgold, warmes Licht, das nach oben strahlt; **höllisch** = Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, Dampf grau-violett; **arkan** = Cyan bis Violett, kühles Glimmen; **Bann** = kaltes Silberblau, gedämpft. Nebel, Dampf, Glut und Licht sind immer **Effekte** (animiert, im Sparmodus reduziert, nachts stärker), nie fest ins Modell geformt.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: Lichtkammer von nah, ganze Karte bei Nacht. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken.
