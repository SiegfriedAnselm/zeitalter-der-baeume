# Ritualkreis (`s_ritual`, Knoten `ritualcircle`)

**Wann:** in Phase 13.5, also erst nachdem Phase 13 die Knoten der Epoche 10 angelegt hat und nachdem Prompt 10 (Effekt-Baukasten) fertig ist. Start erst auf das Wort des Spielers.

## Auftrag

- **Idee:** uralter Steinkreis aus sieben behauenen Basalt-Menhiren mit violett leuchtenden Runen um eine flache, runde Steinbühne mit eingemeißelten Zeichen.
- **Größe:** Fußabdruck 5 m Radius.
- **Effekte (Pflicht):** Dichter, tiefer Bodennebel liegt im Kreis und quillt zwischen den Steinen hinaus. Über der Bühne dreht sich langsam ein Ring aus Lichtrunen, Funken schweben aufwärts. Die Runen der Menhire glimmen im Wechsel.
- **Umgebung:** Moos und hohes Gras um die Steine, ein paar umgestürzte kleinere Steine, Kerzenreste auf der Bühne.

**Mystik-Stil (gilt für alle Gebäude der Epoche 10):** Effekte nur aus dem Effekt-Baukasten `src/map3d/bau/effekte.ts` (Prompt 10) und nach dem Abschnitt „Mystik, Himmel und Hölle“ in `docs/KARTE-STIL.md`. Fehlt dort etwas, den Baukasten ergänzen, kein Einzelstück bauen. Paletten: **himmlisch** = Weiß, Blattgold, warmes Licht, das nach oben strahlt; **höllisch** = Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, Dampf grau-violett; **arkan** = Cyan bis Violett, kühles Glimmen; **Bann** = kaltes Silberblau, gedämpft. Nebel, Dampf, Glut und Licht sind immer **Effekte** (animiert, im Sparmodus reduziert, nachts stärker), nie fest ins Modell geformt.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: Ritualkreis von nah, ganze Karte bei Nacht. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken.
