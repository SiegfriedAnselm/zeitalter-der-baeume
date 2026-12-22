# Himmelspforte (Wunder, Epoche 10, `r_heavengate`, Knoten `w_heavengate`)

**Wann:** in Phase 13.5, also erst nachdem Phase 13 die Knoten der Epoche 10 angelegt hat und nachdem Prompt 10 (Effekt-Baukasten) fertig ist. Start erst auf das Wort des Spielers.

## Auftrag

- **Das prunkvollste Gebäude des ganzen Spiels.** Ein gewaltiges Triumphtor in Kathedralen-Größe aus glänzend weißem Marmor und poliertem Gold, in drei gestuften Geschossen.
- **Größe:** Fußabdruck 14 m Radius, das Tor ist deutlich höher als breit.
- **Gestalt:** riesiger Spitzbogen in der Mitte, flankiert von zwei aufragenden Glockentürmen mit vergoldeten Zwiebelhauben und Nadelspitzen. Eine breite Freitreppe führt hinauf, an ihr stehen Reihen großer Engelsstatuen mit ausgebreiteten Flügeln. Jede Fläche trägt Blattgold-Filigran und Seraphim-Reliefs (Normal-Map statt Dreiecke, wo es geht). Auf dem Scheitel sitzt ein großer goldener Strahlenkranz.
- **Effekte (Pflicht):** Der Torbogen ist mit warmem, goldenem Licht gefüllt (Portal-Strudel golden und Lichtstrahlen nach vorn und oben). Am Fuß der Treppe liegt eine helle Wolkenbank, durch die man hinaufsteigt. Goldener Lichtstaub schwebt nach oben. Nachts steht eine Lichtsäule in den Himmel, die man von der ganzen Karte aus sieht.
- **Bewegliches:** Der Strahlenkranz dreht sich langsam, die Glocken schwingen ab und zu, die Flügel der Engel heben sich kaum merklich (atmend).
- **Material:** weißer Marmor (CC0) mit feiner Äderung, Blattgold (metallisch, glatt), Perlmutt-Schimmer an den Flügeln. Nichts Dunkles, kein Schmutz.
- Das Tor zeigt zur Stadtmitte. Die Teile (Engelsstatue, Strahlenkranz, Zwiebelhaube, Goldfiligran) gehören in `kit.ts`, weil Sanktum, Lichtkammer und Kathedralturm sie wiederverwenden.

**Mystik-Stil (gilt für alle Gebäude der Epoche 10):** Effekte nur aus dem Effekt-Baukasten `src/map3d/bau/effekte.ts` (Prompt 10) und nach dem Abschnitt „Mystik, Himmel und Hölle“ in `docs/KARTE-STIL.md`. Fehlt dort etwas, den Baukasten ergänzen, kein Einzelstück bauen. Paletten: **himmlisch** = Weiß, Blattgold, warmes Licht, das nach oben strahlt; **höllisch** = Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, Dampf grau-violett; **arkan** = Cyan bis Violett, kühles Glimmen; **Bann** = kaltes Silberblau, gedämpft. Nebel, Dampf, Glut und Licht sind immer **Effekte** (animiert, im Sparmodus reduziert, nachts stärker), nie fest ins Modell geformt.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: Himmelspforte von nah und von unten an der Treppe, ganze Karte bei Tag und bei Nacht. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken.
