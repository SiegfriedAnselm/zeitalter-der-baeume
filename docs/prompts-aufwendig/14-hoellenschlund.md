# Höllenschlund (`s_hellmaw`, Knoten `hellmaw`)

**Wann:** in Phase 13.5, also erst nachdem Phase 13 die Knoten der Epoche 10 angelegt hat und nachdem Prompt 10 (Effekt-Baukasten) fertig ist. Start erst auf das Wort des Spielers.

## Auftrag

- **Idee:** Beschwörungsort für Dämonen. Ein Opfergrube-Monument aus Obsidian und Eisen mit gezackten schwarzen Basaltspitzen, die sich nach innen über einen glühenden, karmin- bis violetten Spalt krümmen.
- **Größe:** Fußabdruck 7 m Radius.
- **Gestalt:** in den Boden eingelassener Beschwörungskreis mit Runen, darum Ketten an Eisenpfählen, schwarze Kristalle, Knochenreste am Rand.
- **Effekte (Pflicht):** Aus dem Spalt steigt Schwefeldampf auf, roter Glutschein pulsiert von unten. Dunkler Bodennebel kriecht über den Rand. Die Runen im Kreis glimmen der Reihe nach auf. Ab und zu stößt der Spalt Funken aus.
- Nutzt die Teile des Höllentors (Prompt 12), läuft deshalb danach.

**Mystik-Stil (gilt für alle Gebäude der Epoche 10):** Effekte nur aus dem Effekt-Baukasten `src/map3d/bau/effekte.ts` (Prompt 10) und nach dem Abschnitt „Mystik, Himmel und Hölle“ in `docs/KARTE-STIL.md`. Fehlt dort etwas, den Baukasten ergänzen, kein Einzelstück bauen. Paletten: **himmlisch** = Weiß, Blattgold, warmes Licht, das nach oben strahlt; **höllisch** = Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, Dampf grau-violett; **arkan** = Cyan bis Violett, kühles Glimmen; **Bann** = kaltes Silberblau, gedämpft. Nebel, Dampf, Glut und Licht sind immer **Effekte** (animiert, im Sparmodus reduziert, nachts stärker), nie fest ins Modell geformt.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: Höllenschlund von nah, ganze Karte bei Nacht. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken.
