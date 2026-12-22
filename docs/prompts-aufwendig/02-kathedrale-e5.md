# Kathedrale (Wunder, Epoche 5, `r_cathedral`, Knoten `w_cathedral`)

**Wann:** Stufe 1 in Epoche 5 (`docs/GEBAEUDE-BAU.md`, Gruppe 5.2), Stufe 2 in 11.5, Stufe 3 in 13.5. Geminis Stufe 1 (0.14.11–0.14.12) steht schon und wird ersetzt.

## Stufen nach Epoche (Spieler, 17.12.)

Die Kathedrale wächst mit den Epochen, nur in der Optik (am Spiel ändert sich nichts, die Karte liest das Zeitalter):
- **Stufe 1, ab Epoche 5:** die gotische Kathedrale wie unten beschrieben. **In Epoche 5 nur diese Stufe bauen.**
- **Stufe 2, ab Epoche 7 (kommt in 11.5):** Ausbau im Industriezeitalter, z. B. vollendete Turmhelme, Uhr, Gaslaternen auf dem Platz und ein Anbau.
- **Stufe 3, ab Epoche 10 (kommt in 13.5):** Modernisierung im Zeitalter der Magie, z. B. leuchtendes Maßwerk und Lichtkrone, aufbauend auf Prompt 10 (Mystik-Effekte).
Bau Stufe 1 so, dass die späteren Stufen darauf aufsetzen können (Teile getrennt und austauschbar).

## Auftrag (Stufe 1)

- **Größe:** Fußabdruck 15 m Radius (30 m Durchmesser) plus 8 m freier Platz (`size: 15, free: 8`). Echte gotische Proportionen: langes Kreuz aus Langhaus, Querhaus und Chor mit Kapellenkranz. Hoch und schlank, deutlich höher als breit.
- **Westfassade:** zwei hohe Türme mit durchbrochenen Maßwerkhelmen, drei Spitzbogenportale mit Figurengewände, große Rosette, Königsgalerie.
- **Strebewerk:** Strebepfeiler mit Fialen und Kreuzblumen, offene Strebebögen zum Obergaden, Wasserspeier an den Ecken.
- **Dach:** steiles Schiefer- oder Bleidach mit Dachreiter über der Vierung, Dachziegel als Textur, saubere Anschlüsse an die Wände.
- **Fenster:** hohe Lanzettfenster mit Maßwerk. Bei Tag dunkles Glas mit leichtem Schimmer, **nachts farbig leuchtend** (Buntglas-Textur, Licht von innen).
- **Platz:** Kathedralplatz in den 8 m Freiraum: Steinplatten, Treppe vor dem Hauptportal, Laternen, ein Marktkreuz oder Brunnen. Nichts ragt über `size + free` hinaus.
- **Material:** heller Kalkstein mit Normal-Map und leichter Verwitterung (dunkle Regenspuren unter Gesimsen).
- **Bewegliches:** Glocken schwingen in den Schallarkaden der Türme (ab und zu), Tauben kreisen optional.
- Das Hauptportal zeigt zur Straße bzw. zum Stadtinneren.
- Neue gotische Bauteile (Spitzbogen, Maßwerk, Strebebogen, Fiale, Rosette, Lanzettfenster) gehören in `kit.ts`. Kloster und Sanktum (Epoche 10) bauen später darauf auf.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: Kathedrale von nah, von oben und die ganze Karte.

In drei Abschnitten bauen und nach jedem prüfen: A Grundkörper mit Dach und Westfassade samt Türmen, B Strebewerk, Fenster mit Maßwerk und Buntglas bei Nacht, C Kathedralplatz und Glocken.
