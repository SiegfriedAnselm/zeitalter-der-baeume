# Turm der Winde (Wunder, Epoche 8, `r_tower`, Knoten `w_tower`)

**Wann:** in Phase 11.5 (Gebäude der Epochen 7–8). Start erst auf das Wort des Spielers.

## Auftrag

- **Idee:** monumentaler Turm der Moderne aus geformtem Sichtbeton und gebürstetem Stahl, mit einem gläsernen Aussichtsring im oberen Drittel und einer Nabe an der Krone, an der ein **großer Windrotor** sitzt.
- **Größe:** Fußabdruck 14 m Radius. Der Turm ist das höchste Gebäude der Karte bis Epoche 8 und von überall zu sehen. Die Basis ist breit und gestuft, mit Eingangshalle und Vorplatz.
- **Bewegliches (Pflicht):** der Rotor `part_wind_turbine` dreht sich ständig. Drei schlanke Blätter, die Geschwindigkeit passt zum Wind der Karte (falls es Wind gibt, sonst ruhig und gleichmäßig). Dazu optional kleinere Helix-Windräder (vertikale Achse) auf der Basis.
- **Nacht:** rote Flugwarnlichter, die blinken, ein heller Aussichtsring, Licht in der Eingangshalle.
- **Material:** Beton mit Schalungs-Abdruck (Normal-Map), Stahl, Glas. Keine Fachwerk- oder Ziegel-Reste.
- Bauteile (Rotor, Glasring, Betonschaft) gehören in `kit.ts`, weil Kraftwerk und Windanlagen sie wiederverwenden.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: Turm von nah und aus der normalen Kartenhöhe, ganze Karte. Prüf, dass der Turm die Kamera nicht stört (Zoom, Schwenken) und der Rotor sich auch im Sparmodus dreht.
