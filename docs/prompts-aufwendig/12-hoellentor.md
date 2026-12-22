# Höllentor (Wunder, Epoche 10, `r_hellgate`, Knoten `w_hellgate`)

**Wann:** in Phase 13.5, also erst nachdem Phase 13 die Knoten der Epoche 10 angelegt hat und nachdem Prompt 10 (Effekt-Baukasten) fertig ist. Start erst auf das Wort des Spielers.

## Auftrag

- **Düster und mythisch, das Gegenstück zur Himmelspforte.** Ein riesiges, zackiges Tor aus schwarzem Obsidian und verkohltem Vulkanbasalt, geformt wie verdrehte Hörner und Knochen.
- **Größe:** Fußabdruck 14 m Radius, das Tor ist höher als breit.
- **Gestalt:** tiefer, spitzer Torbogen mit einem dunklen Strudel darin, der von innen glutrot leuchtet. Uralte Dämonenrunen sind aufgesprungen, Magma glimmt in den Rissen. Schwere, rostige Ketten hängen zwischen dornigen Spitzen. Riesige gehörnte Wächter-Gargoyles kauern auf beiden Seiten. Eisenbecken mit niedrigem, dunkelrotem Feuer. Der Boden rundum ist versengt und rissig, in den Rissen glüht es.
- **Effekte (Pflicht):** Ein dunkler Bodennebel quillt aus dem Tor und fließt über die Treppe. Grau-violetter Schwefeldampf steigt aus den Rissen. Über dem Tor kreisen **schwarze Wolken**, aus denen ab und zu **Blitze** schlagen und die Umgebung kurz erhellen. Der Portal-Strudel im Bogen dreht sich glutrot. Die Feuerbecken flackern als Effekt.
- **Bewegliches:** Die Ketten pendeln leicht, die Augen der Gargoyles glimmen auf und ab.
- **Material:** Obsidian (glänzend schwarz), rußiger Basalt, geschwärztes Schmiedeeisen, Rost. Kein Marmor, kein Gold, kein heller Stein.
- Das Tor zeigt zur Stadtmitte. Die Teile (Hörner, Ketten, Gargoyle, Feuerbecken) gehören in `kit.ts`, weil Höllenschlund und Schattenkessel sie wiederverwenden.

**Mystik-Stil (gilt für alle Gebäude der Epoche 10):** Effekte nur aus dem Effekt-Baukasten `src/map3d/bau/effekte.ts` (Prompt 10) und nach dem Abschnitt „Mystik, Himmel und Hölle“ in `docs/KARTE-STIL.md`. Fehlt dort etwas, den Baukasten ergänzen, kein Einzelstück bauen. Paletten: **himmlisch** = Weiß, Blattgold, warmes Licht, das nach oben strahlt; **höllisch** = Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, Dampf grau-violett; **arkan** = Cyan bis Violett, kühles Glimmen; **Bann** = kaltes Silberblau, gedämpft. Nebel, Dampf, Glut und Licht sind immer **Effekte** (animiert, im Sparmodus reduziert, nachts stärker), nie fest ins Modell geformt.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: Höllentor von nah, auch im Moment eines Blitzes, ganze Karte bei Tag und bei Nacht. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken.
