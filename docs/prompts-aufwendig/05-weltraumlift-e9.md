# Weltraumlift (Wunder, Epoche 9, `r_elevator`, Knoten `w_elevator`)

**Wann:** in Phase 12.5 (Gebäude der Epoche 9). Start erst auf das Wort des Spielers.

## Auftrag

- **Idee:** Bodenstation eines Weltraumlifts. Eine sechseckige Zitadelle aus Weiß und Titan, vier zusammenlaufende Spannpylone und ein offener Startring in der Mitte, aus dem das **Seil senkrecht in den Himmel** führt.
- **Größe:** Fußabdruck 14 m Radius. Die Basis hat Hangartore, Ladebuchten, Solarflächen und Leitungen.
- **Seil:** sehr dünn, glänzend, geht senkrecht nach oben und wird mit der Höhe durchsichtig (Shader, verblasst in Wolken bzw. Himmel). Es darf Kamera und Wolken nicht stören und nirgends abrupt enden.
- **Bewegliches (Pflicht):** die Kapsel `part_elevator_climber` fährt am Seil langsam hinauf, verschwindet oben im Himmel und kommt nach einer Weile wieder herunter. Beim Andocken leuchtet der Startring auf.
- **Nacht:** Positionslichter an den Pylonen, ein Lichtband am Startring, entlang des Seils wandern Lichtpunkte nach oben.
- **Material:** weiße Verbundplatten mit feinen Fugen (Normal-Map), Titan, dunkles Glas. Keine glatten, leeren Flächen.
- Bauteile (Pylon, Ringe, Zukunfts-Fassade) gehören in `kit.ts`, weil Raketenwerk und Fusionsreaktor sie wiederverwenden.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: Bodenstation von nah, das Seil aus normaler Kartenhöhe, ganze Karte bei Tag und bei Nacht.
