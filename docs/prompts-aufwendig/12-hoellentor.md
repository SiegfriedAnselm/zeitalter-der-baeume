# Höllentor (Wunder, Epoche 10, `r_hellgate`, Knoten `w_hellgate`)

**Wann:** in Phase 13.5, also erst nachdem Phase 13 die Knoten der Epoche 10 angelegt hat und nachdem Prompt 10 (Effekt-Baukasten) fertig ist. Nur nach meinem Go.

## Auftrag

- **Düster und mythisch, das Gegenstück zur Himmelspforte.** Ein riesiges, zackiges Tor aus schwarzem Obsidian und verkohltem Vulkanbasalt, geformt wie verdrehte Hörner und Knochen.
- **Größe:** Fußabdruck 14 m Radius, das Tor ist höher als breit.
- **Gestalt:** tiefer, spitzer Torbogen mit einem dunklen Strudel darin, der von innen glutrot leuchtet. Uralte Dämonenrunen sind aufgesprungen, Magma glimmt in den Rissen. Schwere, rostige Ketten hängen zwischen dornigen Spitzen. Riesige gehörnte Wächter-Gargoyles kauern auf beiden Seiten. Eisenbecken mit niedrigem, dunkelrotem Feuer. Der Boden rundum ist versengt und rissig, in den Rissen glüht es.
- **Effekte (Pflicht):** Ein dunkler Bodennebel quillt aus dem Tor und fließt über die Treppe. Grau-violetter Schwefeldampf steigt aus den Rissen. Über dem Tor kreisen **schwarze Wolken**, aus denen ab und zu **Blitze** schlagen und die Umgebung kurz erhellen. Der Portal-Strudel im Bogen dreht sich glutrot. Die Feuerbecken flackern als Effekt.
- **Bewegliches:** Die Ketten pendeln leicht, die Augen der Gargoyles glimmen auf und ab.
- **Material:** Obsidian (glänzend schwarz), rußiger Basalt, geschwärztes Schmiedeeisen, Rost. Kein Marmor, kein Gold, kein heller Stein.
- Das Tor zeigt zur Stadtmitte. Die Teile (Hörner, Ketten, Gargoyle, Feuerbecken) gehören in `kit.ts`, weil Höllenschlund und Schattenkessel sie wiederverwenden.

**Mystik-Stil (gilt für alle Gebäude der Epoche 10):** Effekte nur aus dem Effekt-Baukasten `src/map3d/bau/effekte.ts` (Prompt 10) und nach dem Abschnitt „Mystik, Himmel und Hölle“ in `docs/KARTE-STIL.md`. Fehlt dort etwas, ergänzt Gemini den Baukasten und baut kein Einzelstück. Paletten: **himmlisch** = Weiß, Blattgold, warmes Licht, das nach oben strahlt; **höllisch** = Obsidian, verkohlter Basalt, Glutrot, Schwefelgelb, Dampf grau-violett; **arkan** = Cyan bis Violett, kühles Glimmen; **Bann** = kaltes Silberblau, gedämpft. Nebel, Dampf, Glut und Licht sind immer **Effekte** (animiert, im Sparmodus reduziert, nachts stärker), nie fest ins Modell geformt.

## Ablauf

Arbeite wie beim Dom (CLAUDE.md Abschnitt 4: Gemini baut, du prüfst):

1. `git pull` auf main. Schreib `.tmp/gemini-bau.md` neu, **nur für das Höllentor**. Inhalt: alles aus „Auftrag“ oben, dazu die Grenzen aus „Für 6.5–6.9“ in `UMBAU-PLAN.md` (Plätze, Größen und `free` in `src/data/map.ts` nicht ändern; Dreiecke und Ladezeit einhalten). Bauteile, die andere Gebäude später auch brauchen, gehören in den Baukasten `src/map3d/bau/kit.ts` (Effekte in `src/map3d/bau/effekte.ts`), nicht in das Gebäude selbst.
   **Nano Banana:** Gemini erzeugt zuerst je Gebäude bzw. Stufe ein Vorlagenbild (realistische Schrägansicht von oben, Stil wie die bisherigen Vorlagen), legt es nach `.tmp/probe-bau/` und baut danach. Es vergleicht sein Kartenfoto mehrmals mit der Vorlage und bessert nach, bis Form, Proportionen und Details passen.

2. Starte Gemini selbst:
   `agy -p "Du bist in der Bau-Rolle aus GEMINI.md. Lies .tmp/gemini-bau.md und führe den Auftrag aus. Vergleiche dein Foto mehrmals mit der Vorlage und bessere nach, bis es ihr möglichst nahe kommt. Bericht nach .tmp/gemini-bau-bericht.md." --print-timeout 120m --dangerously-skip-permissions`
   Bricht agy ab (Limit, Zeitüberschreitung oder kein Bericht), baust du nicht selbst weiter und committest nichts. Notier den Stand in `.tmp/gemini-bau.md` und sag mir „Gemini-Limit erreicht“ mit der Meldung. Wenn ich „weiter“ schreibe, startest du agy neu ab diesem Stand.

3. Prüf selbst: typecheck, `tests/map.test.ts`, Build, Karte-Fotos hell und dunkel, **Tag und Nacht** (Höllentor von nah, auch im Moment eines Blitzes, ganze Karte bei Tag und bei Nacht). Prüf auch die Grenzen aus „Für 6.5–6.9“. Prüf die Effekte zusätzlich im Sparmodus (weniger Partikel, nichts fehlt grob) und miss die Bildrate auf der Karte vorher und nachher. Sie darf nicht spürbar sinken. Fehler gibst du per neuem agy-Lauf als Liste zurück.

4. Bei OK: Vorlage und Ergebnis nebeneinander als `docs/probe-bau/vergleich-<gebaeude>.png`, PROGRESS.md kurz ergänzen, nächste Patch-Version mit Changelog, committen und pushen.

5. Antworte mir kurz: was gebaut wurde, welches Foto ich ansehen soll und was noch fehlt. Dann anhalten.
