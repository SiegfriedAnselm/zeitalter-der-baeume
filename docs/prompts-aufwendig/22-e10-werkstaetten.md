# Werkstätten der Epoche 10 (ein gemeinsamer Lauf)

**Wann:** in Phase 13.5, also erst nachdem Phase 13 die Knoten der Epoche 10 angelegt hat und nachdem Prompt 10 (Effekt-Baukasten) fertig ist. Nur nach meinem Go.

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
- Erst 2–3 als Probe mit Fotos (Vorschlag: Runenwerkstatt, Golemwerk, Kräutergarten), dann nach meinem OK der Rest.

**Mystik-Stil (gilt für alle Gebäude der Epoche 10):** Effekte nur aus dem Effekt-Baukasten `src/map3d/bau/effekte.ts` (Prompt 10) und nach dem Abschnitt „Mystik, Himmel und Hölle“ in `docs/KARTE-STIL.md`. Fehlt dort etwas, ergänzt Gemini den Baukasten und baut kein Einzelstück. Paletten: **himmlisch** = Weiß, Blattgold, warmes Licht, das nach oben strahlt; **höllisch** = Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, Dampf grau-violett; **arkan** = Cyan bis Violett, kühles Glimmen; **Bann** = kaltes Silberblau, gedämpft. Nebel, Dampf, Glut und Licht sind immer **Effekte** (animiert, im Sparmodus reduziert, nachts stärker), nie fest ins Modell geformt.

## Ablauf

Arbeite wie beim Dom (CLAUDE.md Abschnitt 4: Gemini baut, du prüfst):

1. `git pull` auf main. Schreib `.tmp/gemini-bau.md` neu, **nur für die neun Werkstätten (erst Probe, dann Rest)**. Inhalt: alles aus „Auftrag“ oben, dazu die Grenzen aus „Für 6.5–6.9“ in `UMBAU-PLAN.md` (Plätze, Größen und `free` in `src/data/map.ts` nicht ändern; Dreiecke und Ladezeit einhalten). Bauteile, die andere Gebäude später auch brauchen, gehören in den Baukasten `src/map3d/bau/kit.ts` (Effekte in `src/map3d/bau/effekte.ts`), nicht in das Gebäude selbst.
   **Nano Banana:** Gemini erzeugt zuerst je Gebäude bzw. Stufe ein Vorlagenbild (realistische Schrägansicht von oben, Stil wie die bisherigen Vorlagen), legt es nach `.tmp/probe-bau/` und baut danach. Es vergleicht sein Kartenfoto mehrmals mit der Vorlage und bessert nach, bis Form, Proportionen und Details passen.

2. Starte Gemini selbst:
   `agy -p "Du bist in der Bau-Rolle aus GEMINI.md. Lies .tmp/gemini-bau.md und führe den Auftrag aus. Vergleiche dein Foto mehrmals mit der Vorlage und bessere nach, bis es ihr möglichst nahe kommt. Bericht nach .tmp/gemini-bau-bericht.md." --print-timeout 120m --dangerously-skip-permissions`
   Bricht agy ab (Limit, Zeitüberschreitung oder kein Bericht), baust du nicht selbst weiter und committest nichts. Notier den Stand in `.tmp/gemini-bau.md` und sag mir „Gemini-Limit erreicht“ mit der Meldung. Wenn ich „weiter“ schreibe, startest du agy neu ab diesem Stand.

3. Prüf selbst: typecheck, `tests/map.test.ts`, Build, Karte-Fotos hell und dunkel, **Tag und Nacht** (jedes Gebäude von nah, ganze Karte bei Nacht). Prüf auch die Grenzen aus „Für 6.5–6.9“. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken. Fehler gibst du per neuem agy-Lauf als Liste zurück.

4. Bei OK: Vorlage und Ergebnis nebeneinander als `docs/probe-bau/vergleich-<gebaeude>.png`, PROGRESS.md kurz ergänzen, nächste Patch-Version mit Changelog, committen und pushen.

5. Antworte mir kurz: was gebaut wurde, welches Foto ich ansehen soll und was noch fehlt. Dann anhalten.
