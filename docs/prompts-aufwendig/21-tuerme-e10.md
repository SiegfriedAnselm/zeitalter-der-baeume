# Türme der Epoche 10 (Kathedralturm, Höllenschlund-Turm, Runenturm, Bannturm)

**Wann:** in Phase 13.5, also erst nachdem Phase 13 die Knoten der Epoche 10 angelegt hat und nachdem Prompt 10 (Effekt-Baukasten) fertig ist. Start erst auf das Wort des Spielers.

## Auftrag

- **Hinweis:** Die Turmtypen und ihre Namen legt Phase 13 fest. Gibt es bei einem Turm einen anderen Namen oder eine andere ID, gilt der Stand im Code.
- Die Türme stehen auf den Turmplätzen an den Mauern und sind im Kampf ständig im Bild. Sie brauchen deshalb eine **klare Silhouette** und müssen sich auch aus der Ferne unterscheiden lassen. Größe wie die übrigen Turmplätze. Turmplätze und Winkel (`towerMapAngles`) nicht ändern.
  1. **Kathedralturm (göttlich):** schlanker weißer Turm mit gotischen Fenstern, goldener Spitze und schwebendem Heiligenschein-Ring. Er schießt Lichtstrahlen. Effekte: goldenes Glimmen, Lichtstaub.
  2. **Höllenschlund-Turm (satanisch):** gezackter Obsidian-Turm mit Hörnern, oben ein glühender Spalt. Effekte: Schwefeldampf, Glut, dunkler Bodennebel um den Fuß.
  3. **Runenturm (arkan):** Turm aus Basalt mit einem schwebenden, drehenden Kristall an der Spitze und umlaufenden Leuchtrunen in Cyan und Violett.
  4. **Bannturm (Anti-Magie):** gedrungener Turm aus kaltem Eisen und Stein mit Silberbändern, oben drehende Bannringe. Effekte: kaltes, silberblaues Flimmern und ein Feld, das Funken in der Nähe „erlöschen“ lässt.
- **Kampf:** Schuss- und Treffer-Effekte je Turm (Lichtstrahl, Feuerball, Kristallsplitter, Bannwelle) als Effekte aus `effekte.ts`. An Wellen und Turm-Ausbau ändert sich nichts, es geht nur um das Aussehen.

**Mystik-Stil (gilt für alle Gebäude der Epoche 10):** Effekte nur aus dem Effekt-Baukasten `src/map3d/bau/effekte.ts` (Prompt 10) und nach dem Abschnitt „Mystik, Himmel und Hölle“ in `docs/KARTE-STIL.md`. Fehlt dort etwas, den Baukasten ergänzen, kein Einzelstück bauen. Paletten: **himmlisch** = Weiß, Blattgold, warmes Licht, das nach oben strahlt; **höllisch** = Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, Dampf grau-violett; **arkan** = Cyan bis Violett, kühles Glimmen; **Bann** = kaltes Silberblau, gedämpft. Nebel, Dampf, Glut und Licht sind immer **Effekte** (animiert, im Sparmodus reduziert, nachts stärker), nie fest ins Modell geformt.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: jeder Turm von nah, ein Mauerabschnitt mit allen vier Türmen, eine Welle bei Nacht. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken.
