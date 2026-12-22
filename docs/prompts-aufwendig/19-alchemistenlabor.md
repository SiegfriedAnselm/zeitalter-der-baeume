# Alchemistenlabor (`s_alchemy`, Knoten `alchemylab`)

**Wann:** in Phase 13.5, also erst nachdem Phase 13 die Knoten der Epoche 10 angelegt hat und nachdem Prompt 10 (Effekt-Baukasten) fertig ist. Start erst auf das Wort des Spielers.

## Auftrag

- **Idee:** Alchemistenturm aus behauenem Stein und vergoldetem Messing mit einer Glaskuppel als Wintergarten. Durch das Glas sieht man blubbernde Destillierkolben und schwach leuchtende Kristallphiolen.
- **Größe:** Fußabdruck 4,5 m Radius.
- **Effekte (Pflicht):** Aus zwei oder drei Kupferschornsteinen steigen **farbige Dämpfe** auf, deren Farbe langsam wechselt (grün, violett, türkis). In den Kolben blubbert es, die Phiolen in den Fenstern leuchten in verschiedenen Farben.
- **Bewegliches:** ein Messing-Fernrohr oder eine Armillarsphäre auf dem Dach dreht sich langsam.

**Mystik-Stil (gilt für alle Gebäude der Epoche 10):** Effekte nur aus dem Effekt-Baukasten `src/map3d/bau/effekte.ts` (Prompt 10) und nach dem Abschnitt „Mystik, Himmel und Hölle“ in `docs/KARTE-STIL.md`. Fehlt dort etwas, den Baukasten ergänzen, kein Einzelstück bauen. Paletten: **himmlisch** = Weiß, Blattgold, warmes Licht, das nach oben strahlt; **höllisch** = Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, Dampf grau-violett; **arkan** = Cyan bis Violett, kühles Glimmen; **Bann** = kaltes Silberblau, gedämpft. Nebel, Dampf, Glut und Licht sind immer **Effekte** (animiert, im Sparmodus reduziert, nachts stärker), nie fest ins Modell geformt.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: Labor von nah, ganze Karte bei Nacht. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken.
