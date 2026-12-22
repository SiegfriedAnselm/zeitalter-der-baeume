# Werkstätten der Epoche 10 (ein gemeinsamer Lauf)

**Wann:** in Phase 13.5, also erst nachdem Phase 13 die Knoten der Epoche 10 angelegt hat und nachdem Prompt 10 (Effekt-Baukasten) fertig ist. Start erst auf das Wort des Spielers.

**Schon da:** Mit der Manaquelle (PR 55) kommt `src/map3d/bau/mystik.ts` mit ersten Mystik-Effekten. Darauf aufbauen.

## Auftrag

- **Ein Lauf für neun kleinere Gebäude im gleichen Stil.** Sie sind weniger auffällig als die Prompts 11–21, sollen aber genauso mystisch wirken. Jedes Gebäude hat mindestens einen Effekt aus `effekte.ts`.
  1. **Runenwerkstatt** (`s_runes`): dunkle Basaltwände, gotische Bögen, offener Hof mit goldenem Runenkreis. Bewegliches `part_floating_crystal` (schwebender Kristall-Obelisk, dreht sich), Funken beim Meißeln.
  2. **Artefaktschmiede** (`s_artifact`): Säulen aus Basalt und Marmor, leuchtender Kristall-Amboss auf einem gestuften Podest. Bewegliches `part_floating_ring` (schwebender Goldring über dem Amboss). Funken und Glut.
  3. **Kristallzüchterei** (`s_crystal`): gotische Steinrippen, hohe Kuppel aus Glas und Goldgitter, innen wachsen violett leuchtende Manakristalle. Dampf an den Glasscheiben.
  4. **Bannschmiede** (`s_banesmith`): schwere Zitadelle aus eisenbeschlagenem Stein, Kalteisengitter, Amboss-Hof, mit Silbersalz bestreute Säulen. Kaltes silberblaues Flimmern statt Feuer.
  5. **Golemwerk** (`s_golem`): große Steinhalle, Holzkran mit Runen und ein turmhoher, halbfertiger Golem aus Stein und Gold. Die Runen am Golem glimmen, ab und zu zuckt ein Arm.
  6. **Verfallsgrube** (`s_decay`): Becken aus moosigem, rissigem Basalt mit Eisengittern. Blass grün-violette Dämpfe, Bodennebel.
  7. **Kräutergarten** (`r_herbs`): terrassierter Apothekergarten mit Marmormäuerchen, leuchtenden Beeten und einer Sonnenuhr mit Kristallspitze. Glühwürmchen nachts, Morgennebel zwischen den Beeten.
  8. **Akademie** (`s_academy`): große Halle mit gotischen Bögen und Schieferhelmen, vergoldete Armillarsphäre im Hof (dreht sich), leuchtende Buntglasfenster.
  9. **Ältestenrat** (`s_elders`): Rotunde aus hellen Säulen mit gestuften Marmorrängen, Holzbaldachin und Goldrunen. Ein sanftes Licht in der Mitte, um das Lichtstaub kreist.
- Erst 2–3 als Probe mit Fotos (Vorschlag: Runenwerkstatt, Golemwerk, Kräutergarten), dann nach dem OK des Spielers der Rest.

**Mystik-Stil (gilt für alle Gebäude der Epoche 10):** Effekte nur aus dem Effekt-Baukasten `src/map3d/bau/effekte.ts` (Prompt 10) und nach dem Abschnitt „Mystik, Himmel und Hölle“ in `docs/KARTE-STIL.md`. Fehlt dort etwas, den Baukasten ergänzen, kein Einzelstück bauen. Paletten: **himmlisch** = Weiß, Blattgold, warmes Licht, das nach oben strahlt; **höllisch** = Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, Dampf grau-violett; **arkan** = Cyan bis Violett, kühles Glimmen; **Bann** = kaltes Silberblau, gedämpft. Nebel, Dampf, Glut und Licht sind immer **Effekte** (animiert, im Sparmodus reduziert, nachts stärker), nie fest ins Modell geformt.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: jedes Gebäude von nah, ganze Karte bei Nacht. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken.
