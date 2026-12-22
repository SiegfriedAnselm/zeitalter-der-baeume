# Manaquelle (`r_mana`, Knoten `manaspring`)

**Wann:** von Claude schon gebaut und vom Spieler freigegeben (22.12., PR 55). **Nicht neu bauen**, in 13.5 nur übernehmen.

## Auftrag

- **Idee:** natürliche Manaquelle mit einem behauenen Basaltbecken, um das Cyan bis Violett leuchtende Kristalle wachsen, eingefasst von alten goldenen Runen-Grenzsteinen.
- **Größe:** Fußabdruck 6 m Radius.
- **Effekte (Pflicht):** Das Wasser leuchtet von innen (Shader mit langsam fließendem Muster). Feiner Dampf steigt über der Oberfläche auf. Lichtteilchen lösen sich aus den Kristallen und steigen nach oben. Die Kristalle pulsieren langsam.
- **Umgebung:** Felsen, Farne und leuchtende Pilze am Rand, ein schmaler Bach, der in Richtung Stadt abfließt.

**Mystik-Stil (gilt für alle Gebäude der Epoche 10):** Effekte nur aus dem Effekt-Baukasten `src/map3d/bau/effekte.ts` (Prompt 10) und nach dem Abschnitt „Mystik, Himmel und Hölle“ in `docs/KARTE-STIL.md`. Fehlt dort etwas, den Baukasten ergänzen, kein Einzelstück bauen. Paletten: **himmlisch** = Weiß, Blattgold, warmes Licht, das nach oben strahlt; **höllisch** = Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, Dampf grau-violett; **arkan** = Cyan bis Violett, kühles Glimmen; **Bann** = kaltes Silberblau, gedämpft. Nebel, Dampf, Glut und Licht sind immer **Effekte** (animiert, im Sparmodus reduziert, nachts stärker), nie fest ins Modell geformt.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: Manaquelle von nah, ganze Karte bei Nacht. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken.
