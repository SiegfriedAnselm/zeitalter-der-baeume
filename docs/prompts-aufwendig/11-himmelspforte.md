# Himmelspforte (Wunder, Epoche 10, `r_heavengate`, Knoten `w_heavengate`)

**Wann:** in Phase 13.5, also erst nachdem Phase 13 die Knoten der Epoche 10 angelegt hat und nachdem Prompt 10 (Effekt-Baukasten) fertig ist. Nur nach meinem Go.

## Auftrag

- **Das prunkvollste Gebäude des ganzen Spiels.** Ein gewaltiges Triumphtor in Kathedralen-Größe aus glänzend weißem Marmor und poliertem Gold, in drei gestuften Geschossen.
- **Größe:** Fußabdruck 14 m Radius, das Tor ist deutlich höher als breit.
- **Gestalt:** riesiger Spitzbogen in der Mitte, flankiert von zwei aufragenden Glockentürmen mit vergoldeten Zwiebelhauben und Nadelspitzen. Eine breite Freitreppe führt hinauf, an ihr stehen Reihen großer Engelsstatuen mit ausgebreiteten Flügeln. Jede Fläche trägt Blattgold-Filigran und Seraphim-Reliefs (Normal-Map statt Dreiecke, wo es geht). Auf dem Scheitel sitzt ein großer goldener Strahlenkranz.
- **Effekte (Pflicht):** Der Torbogen ist mit warmem, goldenem Licht gefüllt (Portal-Strudel golden und Lichtstrahlen nach vorn und oben). Am Fuß der Treppe liegt eine helle Wolkenbank, durch die man hinaufsteigt. Goldener Lichtstaub schwebt nach oben. Nachts steht eine Lichtsäule in den Himmel, die man von der ganzen Karte aus sieht.
- **Bewegliches:** Der Strahlenkranz dreht sich langsam, die Glocken schwingen ab und zu, die Flügel der Engel heben sich kaum merklich (atmend).
- **Material:** weißer Marmor (CC0) mit feiner Äderung, Blattgold (metallisch, glatt), Perlmutt-Schimmer an den Flügeln. Nichts Dunkles, kein Schmutz.
- Das Tor zeigt zur Stadtmitte. Die Teile (Engelsstatue, Strahlenkranz, Zwiebelhaube, Goldfiligran) gehören in `kit.ts`, weil Sanktum, Lichtkammer und Kathedralturm sie wiederverwenden.

**Mystik-Stil (gilt für alle Gebäude der Epoche 10):** Effekte nur aus dem Effekt-Baukasten `src/map3d/bau/effekte.ts` (Prompt 10) und nach dem Abschnitt „Mystik, Himmel und Hölle“ in `docs/KARTE-STIL.md`. Fehlt dort etwas, ergänzt Gemini den Baukasten und baut kein Einzelstück. Paletten: **himmlisch** = Weiß, Blattgold, warmes Licht, das nach oben strahlt; **höllisch** = Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, Dampf grau-violett; **arkan** = Cyan bis Violett, kühles Glimmen; **Bann** = kaltes Silberblau, gedämpft. Nebel, Dampf, Glut und Licht sind immer **Effekte** (animiert, im Sparmodus reduziert, nachts stärker), nie fest ins Modell geformt.

## Ablauf

Arbeite wie beim Dom (CLAUDE.md Abschnitt 4: Gemini baut, du prüfst):

1. `git pull` auf main. Schreib `.tmp/gemini-bau.md` neu, **nur für die Himmelspforte**. Inhalt: alles aus „Auftrag“ oben, dazu die Grenzen aus „Für 6.5–6.9“ in `UMBAU-PLAN.md` (Plätze, Größen und `free` in `src/data/map.ts` nicht ändern; Dreiecke und Ladezeit einhalten). Bauteile, die andere Gebäude später auch brauchen, gehören in den Baukasten `src/map3d/bau/kit.ts` (Effekte in `src/map3d/bau/effekte.ts`), nicht in das Gebäude selbst.
   **Nano Banana:** Gemini erzeugt zuerst je Gebäude bzw. Stufe ein Vorlagenbild (realistische Schrägansicht von oben, Stil wie die bisherigen Vorlagen), legt es nach `.tmp/probe-bau/` und baut danach. Es vergleicht sein Kartenfoto mehrmals mit der Vorlage und bessert nach, bis Form, Proportionen und Details passen.

2. Starte Gemini selbst:
   `agy -p "Du bist in der Bau-Rolle aus GEMINI.md. Lies .tmp/gemini-bau.md und führe den Auftrag aus. Vergleiche dein Foto mehrmals mit der Vorlage und bessere nach, bis es ihr möglichst nahe kommt. Bericht nach .tmp/gemini-bau-bericht.md." --print-timeout 120m --dangerously-skip-permissions`
   Bricht agy ab (Limit, Zeitüberschreitung oder kein Bericht), baust du nicht selbst weiter und committest nichts. Notier den Stand in `.tmp/gemini-bau.md` und sag mir „Gemini-Limit erreicht“ mit der Meldung. Wenn ich „weiter“ schreibe, startest du agy neu ab diesem Stand.

3. Prüf selbst: typecheck, `tests/map.test.ts`, Build, Karte-Fotos hell und dunkel, **Tag und Nacht** (Himmelspforte von nah und von unten an der Treppe, ganze Karte bei Tag und bei Nacht). Prüf auch die Grenzen aus „Für 6.5–6.9“. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken. Fehler gibst du per neuem agy-Lauf als Liste zurück.

4. Bei OK: Vorlage und Ergebnis nebeneinander als `docs/probe-bau/vergleich-<gebaeude>.png`, PROGRESS.md kurz ergänzen, nächste Patch-Version mit Changelog, committen und pushen.

5. Antworte mir kurz: was gebaut wurde, welches Foto ich ansehen soll und was noch fehlt. Dann anhalten.
