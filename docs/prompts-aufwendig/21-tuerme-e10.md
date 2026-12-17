# Türme der Epoche 10 (Kathedralturm, Höllenschlund-Turm, Runenturm, Bannturm)

**Wann:** in Phase 13.5, also erst nachdem Phase 13 die Knoten der Epoche 10 angelegt hat und nachdem Prompt 10 (Effekt-Baukasten) fertig ist. Nur nach meinem Go.

## Auftrag

- **Hinweis:** Die Turmtypen und ihre Namen legt Phase 13 fest. Gibt es bei einem Turm einen anderen Namen oder eine andere ID, gilt der Stand im Code.
- Die Türme stehen auf den Turmplätzen an den Mauern und sind im Kampf ständig im Bild. Sie brauchen deshalb eine **klare Silhouette** und müssen sich auch aus der Ferne unterscheiden lassen. Größe wie die übrigen Turmplätze. Turmplätze und Winkel (`towerMapAngles`) nicht ändern.
  1. **Kathedralturm (göttlich):** schlanker weißer Turm mit gotischen Fenstern, goldener Spitze und schwebendem Heiligenschein-Ring. Er schießt Lichtstrahlen. Effekte: goldenes Glimmen, Lichtstaub.
  2. **Höllenschlund-Turm (satanisch):** gezackter Obsidian-Turm mit Hörnern, oben ein glühender Spalt. Effekte: Schwefeldampf, Glut, dunkler Bodennebel um den Fuß.
  3. **Runenturm (arkan):** Turm aus Basalt mit einem schwebenden, drehenden Kristall an der Spitze und umlaufenden Leuchtrunen in Cyan und Violett.
  4. **Bannturm (Anti-Magie):** gedrungener Turm aus kaltem Eisen und Stein mit Silberbändern, oben drehende Bannringe. Effekte: kaltes, silberblaues Flimmern und ein Feld, das Funken in der Nähe „erlöschen“ lässt.
- **Kampf:** Schuss- und Treffer-Effekte je Turm (Lichtstrahl, Feuerball, Kristallsplitter, Bannwelle) als Effekte aus `effekte.ts`. Wellen und Turm-Ausbau bleiben bei Claude, Gemini baut nur das Aussehen.

**Mystik-Stil (gilt für alle Gebäude der Epoche 10):** Effekte nur aus dem Effekt-Baukasten `src/map3d/bau/effekte.ts` (Prompt 10) und nach dem Abschnitt „Mystik, Himmel und Hölle“ in `docs/KARTE-STIL.md`. Fehlt dort etwas, ergänzt Gemini den Baukasten und baut kein Einzelstück. Paletten: **himmlisch** = Weiß, Blattgold, warmes Licht, das nach oben strahlt; **höllisch** = Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, Dampf grau-violett; **arkan** = Cyan bis Violett, kühles Glimmen; **Bann** = kaltes Silberblau, gedämpft. Nebel, Dampf, Glut und Licht sind immer **Effekte** (animiert, im Sparmodus reduziert, nachts stärker), nie fest ins Modell geformt.

## Ablauf

Arbeite wie beim Dom (CLAUDE.md Abschnitt 4: Gemini baut, du prüfst):

1. `git pull` auf main. Schreib `.tmp/gemini-bau.md` neu, **nur für die vier Türme der Epoche 10**. Inhalt: alles aus „Auftrag“ oben, dazu die Grenzen aus „Für 6.5–6.9“ in `UMBAU-PLAN.md` (Plätze, Größen und `free` in `src/data/map.ts` nicht ändern; Dreiecke und Ladezeit einhalten). Bauteile, die andere Gebäude später auch brauchen, gehören in den Baukasten `src/map3d/bau/kit.ts` (Effekte in `src/map3d/bau/effekte.ts`), nicht in das Gebäude selbst.
   **Nano Banana:** Gemini erzeugt zuerst je Gebäude bzw. Stufe ein Vorlagenbild (realistische Schrägansicht von oben, Stil wie die bisherigen Vorlagen), legt es nach `.tmp/probe-bau/` und baut danach. Es vergleicht sein Kartenfoto mehrmals mit der Vorlage und bessert nach, bis Form, Proportionen und Details passen.

2. Starte Gemini selbst:
   `agy -p "Du bist in der Bau-Rolle aus GEMINI.md. Lies .tmp/gemini-bau.md und führe den Auftrag aus. Vergleiche dein Foto mehrmals mit der Vorlage und bessere nach, bis es ihr möglichst nahe kommt. Bericht nach .tmp/gemini-bau-bericht.md." --print-timeout 120m --dangerously-skip-permissions`
   Bricht agy ab (Limit, Zeitüberschreitung oder kein Bericht), baust du nicht selbst weiter und committest nichts. Notier den Stand in `.tmp/gemini-bau.md` und sag mir „Gemini-Limit erreicht“ mit der Meldung. Wenn ich „weiter“ schreibe, startest du agy neu ab diesem Stand.

3. Prüf selbst: typecheck, `tests/map.test.ts`, Build, Karte-Fotos hell und dunkel, **Tag und Nacht** (jeder Turm von nah, ein Mauerabschnitt mit allen vier Türmen, eine Welle bei Nacht). Prüf auch die Grenzen aus „Für 6.5–6.9“. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken. Fehler gibst du per neuem agy-Lauf als Liste zurück.

4. Bei OK: Vorlage und Ergebnis nebeneinander als `docs/probe-bau/vergleich-<gebaeude>.png`, PROGRESS.md kurz ergänzen, nächste Patch-Version mit Changelog, committen und pushen.

5. Antworte mir kurz: was gebaut wurde, welches Foto ich ansehen soll und was noch fehlt. Dann anhalten.
