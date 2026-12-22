# Ley-Brunnen (4 Plätze: `l_ley1`–`l_ley4`, Knoten `leywell`)

**Wann:** in Phase 13.5, also erst nachdem Phase 13 die Knoten der Epoche 10 angelegt hat und nachdem Prompt 10 (Effekt-Baukasten) fertig ist. Start erst auf das Wort des Spielers.

## Auftrag

- **Idee:** Brunnenmonument auf einem Ley-Knoten. Ein rundes Becken aus Marmor und Basalt mit Goldrunen und einer versenkten Fassung in der Mitte.
- **Größe:** Fußabdruck 3–4 m Radius (je nach Platz).
- **Bewegliches (Pflicht):** `part_floating_monoliths`, drei bis fünf Runen-Monolithen schweben über dem Becken, kreisen langsam und heben und senken sich.
- **Effekte:** In der Mitte steigt eine Lichtsäule (arkan, Cyan bis Violett) aus der Fassung. **Ley-Linien:** leuchtende Adern im Boden verbinden die vier Brunnen miteinander (Shader auf dem Gelände oder flache Bänder, mit langsam wanderndem Licht). Nachts deutlich, tagsüber nur zu ahnen.
- Alle vier Plätze nutzen dasselbe Modell mit leichten Abwandlungen (Anzahl der Monolithen, Drehrichtung).

**Mystik-Stil (gilt für alle Gebäude der Epoche 10):** Effekte nur aus dem Effekt-Baukasten `src/map3d/bau/effekte.ts` (Prompt 10) und nach dem Abschnitt „Mystik, Himmel und Hölle“ in `docs/KARTE-STIL.md`. Fehlt dort etwas, den Baukasten ergänzen, kein Einzelstück bauen. Paletten: **himmlisch** = Weiß, Blattgold, warmes Licht, das nach oben strahlt; **höllisch** = Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, Dampf grau-violett; **arkan** = Cyan bis Violett, kühles Glimmen; **Bann** = kaltes Silberblau, gedämpft. Nebel, Dampf, Glut und Licht sind immer **Effekte** (animiert, im Sparmodus reduziert, nachts stärker), nie fest ins Modell geformt.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: ein Brunnen von nah, die Ley-Linien aus normaler Kartenhöhe, ganze Karte bei Nacht. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken.
