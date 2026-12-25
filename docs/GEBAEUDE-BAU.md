# Gebäude der 3D-Karte: wer baut was, wann und wie gut

Stand: 22.12.2026. **Diese Datei regelt den Gebäudebau** (Phasen 6.6, 11.5, 12.5 und 13.5 in `UMBAU-PLAN.md`). Was fertig ist, steht hier in den Tabellen; Einzelheiten je Gebäude in `PROGRESS.md`.

## Entscheidung (Spieler, 22.12.2026)
- **Claude baut alle Gebäude selbst**, im Code. Gemini baut keine Gebäude mehr. Grund: Claudes Modelle gefallen dem Spieler deutlich besser.
- **Alles, was Gemini gebaut hat, baut Claude neu**, auch Dom, Kathedrale und Hauptgebäude, damit der Stil einheitlich ist. Bis dahin bleiben Geminis Modelle stehen. Die geplante Nachbesserung „Lauf 1+2 nach“ entfällt.
- **Zuerst die 17 Urzeit-Gebäude** aus Geminis Lauf 1 und 2, danach Epoche für Epoche. **Start erst auf das Wort des Spielers.**

## Arbeitsweise
- **Kleine Gruppen, um Kontingent zu sparen:** 3–5 ähnliche Gebäude nacheinander in einem Thread (ein Branch, ein Pull Request). So wird nur einmal eingelesen, und Bauteile werden wiederverwendet. Große Einzelstücke (Wunder, Hauptgebäude) sind eine eigene Gruppe. Höchstens zwei Gruppen gleichzeitig, sonst ist das Limit schnell erreicht.
- **Ablauf je Gruppe:**
  1. Diese Datei, die Gruppe unten, `src/map3d/bau/windmuehle.ts`, `teile.ts` und `detail.ts` lesen, dazu ein fertiges Gebäude derselben Epoche. Was das Gebäude ist: Beschreibung in `scripts/ki-modelle/stil.ts`, bei aufwendigen Gebäuden `docs/prompts-aufwendig/`.
  2. Je Gebäude eine eigene Datei in `src/map3d/bau/`, Eintrag in `BAU_PROBE_SPECS` (`buildings.ts`), Test nach dem Vorbild `tests/bau-detail.test.ts`. Ersetzt das neue Modell eins von Gemini, den alten Bau-Code entfernen, sofern ihn sonst niemand nutzt.
  3. Selbst prüfen: Typprüfung, betroffene Tests, Build, Fotos auf der Karte (`npx tsx scripts/shots.ts <ordner> karte-bau`) von nah und fern, Tag und Nacht, keine Konsolenfehler.
  4. Dem Spieler Fotos und **eine Ansicht zum Drehen** geben (eine je Gruppe, Vorlage: `viewer.ts` und `index.html` der fertigen Gebäude in den Projektdateien, z. B. `windmuehle/`).
  5. Nach seiner Freigabe: Version, Changelog, `PROGRESS.md`, Status in dieser Datei, Merge.
- Eine Vorlage aus einem Bildgenerator ist nicht nötig.

## Qualität
Maßstab ist die **Windmühle** (`src/map3d/bau/windmuehle.ts`): „super cool“, vor allem von nahem.
- **Zwei Fassungen je Gebäude** über `DetailModel` (`detail.ts`): von weitem einfach, beim Heranzoomen volle Qualität. Beide mit gleichem Grundriss und gleicher Größe. Umschalten je nach Größe bei 55–75 m.
- **Richtwerte** nach den fertigen Gebäuden: fern höchstens etwa 20 000 Dreiecke (kleine Gebäude und alles, was mehrfach steht, deutlich weniger; Holzturm 2 300), nah etwa 90 000–180 000. **Der Test auf einem echten Handy steht noch aus**; danach werden die Werte hier angepasst.
- **Ladezeit:** Die Karte baut beim Öffnen von jedem Gebäude die Fern-Fassung, deshalb muss sie schnell entstehen (Richtwert unter 30 ms am Rechner). Texturen kommen aus den gemeinsamen Materialien in `teile.ts` und werden nicht je Gebäude neu gerechnet (die eigenen Texturen der Töpferei kosten rund 0,4 s). Die alten Bild-Texturen in `public/models/bau/` (6 MB) nicht mehr benutzen: Nutzt sie kein Gebäude mehr, fallen sie weg.
- **Hell und lebendig:** eigene helle, neutrale Texturen mit Vertex-Farben aus `teile.ts`. Die Textur `timber` im alten Baukasten ist zu dunkel, sie machte Geminis Gebäude düster.
- **Echte Details:** Türen und Fenster sind Öffnungen mit Laibung, Dächer bestehen aus einzelnen Ziegeln, Schindeln oder Halmbündeln. Es muss auch in First Person bestehen.
- **Gemeinsame Teile** kommen in `teile.ts`, Effekte in `effekte.ts`. Vor dem Bauen nachsehen, was es schon gibt. Für die **Urzeit** liegt alles Gemeinsame in `urzeit.ts` (Stämme, Bünde, Felle, Strohdach `thatch`, Hof `yard`, Feuerstelle, Sitzstamm, Brennholz, Körbe, Trommel, Findling `boulder`, flacher Stein `flatStone`, Höhlenmalerei `paint`); Vorbild sind `lagerfeuer.ts`, `wohnhaus.ts` und `rathaus.ts`. **Kriegerteile** (Schilde, Keulen, Bögen, Köcher, Waffengestell, Ziele, Banner, Spitzpfähle, Fackeln) liegen in `krieger.ts`. **Teile der Lager** (Zeichenpfahl, Gabelpfosten, Rinden- und Felldach, Trockenmauer, Haufen, Scheite, Schilfgarben, Flechtwand `wattle`, Schlitten `sled`, Füllstand) liegen in `lager.ts`. **Pflanzen und Waldboden** (Büsche mit Beeren, Tanne, Laubbaum, Farn, Pilze, Stumpf, Reisigzaun, stehendes Schilf) liegen in `natur.ts`, die **Lage des echten Flusses** aus Sicht eines Platzes (`shoreOf`) in `ufer.ts`. Gebäude am Wasser dürfen mit `waterReach` (Meter) über ihren Platz hinaus in den Fluss ragen.
- **Boden (Spieler, 22.12.):** Kein heller, runder Fleck auf dem Gras. Der Hof ist festgetretene Erde im Ton der Kartenwege, am Rand wächst das Gras in Flecken hinein. Dafür gibt es eine gemeinsame Lösung in `src/map3d/boden.ts`, keine eigene bauen:
  - Hof immer mit `soil` aus `teile.ts` (Urzeit: `yard`). Ein eigenes Hof-Material durch `blendIntoLand` schicken. Hänge, Wälle und Mulden aus Erde mit `mound` (deckend) statt `stone`.
  - Die Vertex-Farben sind nur die Zeichnung, bezogen auf den Erdton `SOIL_REF` (0xbd9a6a): heller = heller getreten, dunkler = Schatten, grün = bewachsen. Nicht selbst abdunkeln, sonst wird es doppelt dunkel.
  - Das Vertex-Alpha ist die Dichte der Erde: 1 = kahl, dazwischen Grasflecken, 0 = Wiese. Zum Rand breit auslaufen lassen (Richtwert ein Viertel des Radius).
  - `earthYard: true` beim Eintrag in `BAU_PROBE_SPECS`: Das Gelände wird rundherum unregelmäßig mit abgetreten.
  - **Immer auf der echten Karte von oben prüfen** (Ansicht „Stadt“, Handy-Format). In der Dreh-Ansicht fällt ein zu heller Boden nicht auf.
  - Das Gebäude selbst bleibt hell. Steine rund und unregelmäßig, keine Würfel. Ring- und große Plätze füllen ihre Fläche.
- **Einheitlich je Epoche:** gleiche Baustoffe und Bauweise wie die fertigen Gebäude derselben Epoche.
- **Bewegung:** Flügel, Räder, Rauch, Feuer als Effekt bzw. bewegtes Teil, nie fest im Modell. Nachts warmes Licht.
- **Arbeitsplätze vormerken (Spieler, 23.12.):** Gilt ab der nächsten Gruppe für jedes Gebäude, in dem im Spiel jemand arbeitet. Menschen kommen erst in Phase 6.9, der Platz für sie entsteht jetzt:
  - **Ein bis drei Plätze**, der wichtigste zuerst: je Platz Ort, Blickrichtung und was der Arbeiter dort tut (z. B. weben, hämmern, Korb tragen).
  - **Im Code:** Typ `WorkSpot` in `src/map3d/bau/arbeit.ts` (kommt mit Gruppe 4.7): `at` = Standpunkt `[x, z]`, `y` = Bodenhöhe, falls nicht 0, `face` = Blickrichtung in Radiant (0 = +Z), `job` = was der Arbeiter dort tut (deutsch), `path` = Wegpunkte `[x, z]` vom Rand des Platzes bis vor den Arbeitsplatz; alles in Metern im System des Gebäudes. Die Gebäudedatei exportiert die Liste, eingetragen wird sie als `work` in der Gebäudetabelle (`BauProbeSpec`). Gezeichnet wird davon vorerst nichts.
  - **Freier Platz:** Richtwert 0,8 m Durchmesser und 2 m Höhe je Arbeitsplatz, ohne Ware, Pflanzen oder bewegte Teile. Dazu ein freier Weg vom Rand des Hofs dorthin, ebenso breit. Mindestens 0,6 m breit und bis 1,7 m hoch frei, das prüft ein Test an der Nahfassung; führt er durch eine Tür, muss sie offen und hoch genug sein.
  - **Der Ablauf läuft weiter ohne Menschen**, der Arbeiter hilft nur mit. Arbeitet die Maschine ganz von allein (Schmiede, Münzprägung), bringt er Nachschub oder trägt Fertiges weg.
  - **Bewegte Teile hängen nur an der Zeit `t`**, die der Ablauf übergeben bekommt, nie an einer eigenen Uhr. So kann die Karte ein Gebäude ohne Arbeiter langsamer laufen lassen (6.7).
  - **Fertige Gebäude** bekommen ihre Liste gesammelt zu Beginn von Phase 6.9; wo es eng ist, werden lose Teile verschoben.
- **Am Wasser** (Schilfsammler, Fischer, Wasserrad, Mühlen): kein eigenes Wasser im Modell, das über Gras ragt. Die Wasserseite am echten Fluss ausrichten (`src/map3d/grund.ts`), dazu ein Foto von oben.
- **Lager zeigen ihren Füllstand selbst** (Spieler, 22.12.): Die Ware liegt im Lager und wird mit den Stufen leer, 25, 50, 75, 100 % mehr. Voll = das volle Modell, leer = Haus, Hof und Werkzeug ohne Ware. Keine Kisten davor. In der Urzeit: `parts` (Haus) und `stock` (Ware) in `StoreSpec` aus `lager.ts`, dazu `ownStock: true` beim Gebäude. Der Fußabdruck ist bei jeder Stufe gleich (Test in `tests/bau-detail.test.ts`). Gilt für alle weiteren Lager (Metalllager, Marmorlager, Stahllager …); noch nicht neu gebaute Lager behalten bis dahin die Kisten der Karte (`fillGoods`).

## Grenzen
Plätze, Größen und `free` in `src/data/map.ts` bleiben (Ausnahme: Pferch 7 → 11 m auf Wunsch des Spielers, 22.12.), ebenso Engine, Spielstand und Balancing. Vorderseite zur Stadtmitte. Texturen entstehen im Code oder sind CC0; Quelle und Lizenz in `docs/KARTE-STIL.md`. Die neuen Gebäude zeigt die Karte nur mit `?bau=1` oder mit dem Schalter „Gebäude auf der Karte: Neu (Probe)“ in den Einstellungen, bis der Spieler die Umstellung für alle freigibt.

## Fertig von Claude – nicht neu bauen

| Epoche | Gebäude | Platz | Datei in `src/map3d/bau/` | Stand |
|---|---|---|---|---|
| 1 | Holzturm, Stufe 1 | Turmtyp `tw_wood` | `holzturm.ts` | ✅ 0.14.18 |
| 1 | Lagerfeuer | `k_fire` | `lagerfeuer.ts` | ✅ 0.14.27 |
| 1 | Wohnhaus | `k_house1` | `wohnhaus.ts` | ✅ 0.14.27 |
| 1 | Rathaus | `k_townhall` | `rathaus.ts` | ✅ 0.14.27 |
| 1 | Kaserne | `k_barracks` | `kaserne.ts` | ✅ 0.14.28 |
| 1 | Schießhaus | `k_range` | `schiesshaus.ts` | ✅ 0.14.28 |
| 1 | Lager der Krieger | `k_camp` | `kriegerlager.ts` | ✅ 0.14.28 |
| 1 | Werkzeuglager | `s_toolstore` | `werkzeuglager.ts` | ✅ 0.14.29 |
| 1 | Holzlager | `s_woodstore` | `holzlager.ts` | ✅ 0.14.29 |
| 1 | Steinlager | `s_stonestore` | `steinlager.ts` | ✅ 0.14.29 |
| 1 | Schilflager | `s_reedstore` | `schilflager.ts` | ✅ 0.14.29 |
| 1 | Waffenkammer | `s_armorystore` | `waffenkammer.ts` | ✅ 0.14.29 |
| 1 | Vorratsgrube | `s_granary` | `vorratsgrube.ts` | ✅ 0.14.30 |
| 1 | Werkplatz | `s_workbench` | `werkplatz.ts` | ✅ 0.14.30 |
| 1 | Steinsammler | `r_stones` | `steinsammler.ts` | ✅ 0.14.30 |
| 1 | Jagdgrund | `r_hunt` | `jagdgrund.ts` | ✅ 0.14.32 |
| 1 | Sammelplatz | `r_bushes` | `sammelplatz.ts` | ✅ 0.14.32 |
| 1 | Schilfsammler | `r_reeds` | `schilfsammler.ts` | ✅ 0.14.32 |
| 1 | Holzfällerplatz | `r_lumber` | `holzfaellerplatz.ts` | ✅ 0.14.33 |
| 1 | Hauptgebäude Stufe 1 | `k_hall` | `haeuptlingshalle.ts` | ✅ 0.14.33 |
| 1 | Palisadenwall mit Toren (auch Erdwall) | Mauern 1 und 2 | `palisade.ts` | ✅ 0.14.33 |
| 2 | Hauptgebäude Stufe 2 | `k_hall` | `langhaus.ts` | ✅ 0.14.34 |
| 2 | Ahnenfeuer | `k_ancestor` | `ahnenfeuer.ts` | ✅ 0.14.34 |
| 2 | Heilerhütte | `k_hospital` | `heilerhuette.ts` | ✅ 0.14.34 |
| 2 | Lagerhaus | `s_warehouse` | `lagerhaus.ts` | ✅ 0.14.34 |
| 2 | Förster | `r_forest` | `forsthaus.ts` | ✅ 0.14.35 |
| 2 | Feld | `r_field` | `feld.ts` | ✅ 0.14.35 |
| 2 | Pferch | `r_pen` | `pferch.ts` | ✅ 0.14.35 |
| 2 | Steinbruch | `r_quarry` | `steinbruch.ts` | ✅ 0.14.36 |
| 2 | Lehmgrube | `r_clay` | `lehmgrube.ts` | ✅ 0.14.36 |
| 2 | Steinmetz | `s_mason` | `steinmetz.ts` | ✅ 0.14.36 |
| 2 | Brunnen | `s_well` | `brunnen.ts` | ✅ 0.14.36 |
| 2 | Köhlerei | `s_charcoal` | `koehlerei.ts` | ✅ 0.14.37 |
| 2 | Brennofen | `s_brickkiln` | `brennofen.ts` | ✅ 0.14.37 |
| 2 | Steinofen | `s_oven` | `steinofen.ts` | ✅ 0.14.37 |
| 2 | Sägewerk | `s_sawmill` | `saegewerk.ts` | ✅ 0.14.38 |
| 2 | Spitzenmacher | `s_tipmaker` | `spitzenmacher.ts` | ✅ 0.14.38 |
| 2 | Rüstmacher | `s_armorer` | `ruestmacher.ts` | ✅ 0.14.38 |
| 2 | Seilerei | `s_ropery` | `seilerei.ts` | ✅ 0.14.39 |
| 2 | Gerberei | `s_tannery` | `gerberei.ts` | ✅ 0.14.39 |
| 2 | Fischer | `r_fish` | `fischer.ts` | ✅ 0.14.39 |
| 2 | Töpferei | `s_pottery` | `toepferei.ts` | ✅ 0.14.22 |
| 3 | Hauptgebäude Stufe 3 | `k_hall` | `palast.ts` | ✅ 0.14.40 |
| 3 | Schreiber | `s_scribe` | `schreiber.ts` | ✅ 0.14.40 |
| 3 | Stall | `k_stable` | `stall.ts` | ✅ 0.14.40 |
| 3 | Scheune | `s_barn` | `scheune.ts` | ✅ 0.14.40 |
| 3 | Schafhirte | `r_pasture` | `schafhirte.ts` | ✅ 0.14.41 |
| 3 | Viehweide | `r_cattle` | `viehweide.ts` | ✅ 0.14.41 |
| 3 | Ochsenzucht | `r_oxen` | `ochsenzucht.ts` | ✅ 0.14.41 |
| 3 | Hühnerhof | `r_chickens` | `huehnerhof.ts` | ✅ 0.14.41 |
| 3 | Flachsfeld | `r_flax` | `flachsfeld.ts` | ✅ 0.14.41 |
| 3 | Bibliothek | `k_library` | `bibliothek.ts` | ✅ 0.14.20 |
| 4 | Hauptgebäude Stufe 4 | `k_hall` | `saeulenhof.ts` | ✅ 0.14.45 |
| 4 | Schrein | `s_shrine` | `schrein.ts` | ✅ 0.14.45 |
| 4 | Priesterhaus | `k_priests` | `priesterhaus.ts` | ✅ 0.14.45 |
| 4 | Pilgerweg | `k_pilgrims` | `pilgerweg.ts` | ✅ 0.14.45 |
| 4 | Lyzeum | `k_university` | `lyzeum.ts` | ✅ 0.14.46 |
| 4 | Theater | `s_theater` | `theater.ts` | ✅ 0.14.46 |
| 4 | Volksbildung | `s_schools` | `volksbildung.ts` | ✅ 0.14.46 |
| 4 | Festplatz | `s_festivals` | `festplatz.ts` | ✅ 0.14.46 |
| 4 | Bildhauer | `s_artists` | `bildhauer.ts` | ✅ 0.14.46 |
| 4 | Schmiede | `s_forge` | `schmiede.ts` | ✅ 0.14.47 |
| 4 | Kriegsschmiede | `k_smithy` | `kriegsschmiede.ts` | ✅ 0.14.47 |
| 4 | Waffenschmiede | `s_weaponsmith` | `waffenschmiede.ts` | ✅ 0.14.47 |
| 4 | Zeugschmiede | `s_toolsmith` | `zeugschmiede.ts` | ✅ 0.14.47 |
| 4 | Werkstatt | `k_workshop` | `werkstatt.ts` | ✅ 0.14.47 |
| 4 | Eisenmine | `r_iron` | `eisenmine.ts` | ✅ 0.14.48 |
| 4 | Bleimine | `r_lead` | `bleimine.ts` | ✅ 0.14.48 |
| 4 | Goldmine | `r_goldmine` | `goldmine.ts` | ✅ 0.14.48 |
| 4 | Marmorbruch | `r_marble` | `marmorbruch.ts` | ✅ 0.14.48 |
| 4 | Rennofen | `s_bloomery` | `rennofen.ts` | ✅ 0.14.49 |
| 4 | Bleihütte | `s_erz_res1` | `bleihuette.ts` | ✅ 0.14.49 |
| 4 | Münzprägung | `s_mint` | `muenzpraegung.ts` | ✅ 0.14.49 |
| 4 | Schatzkammer | `s_treasury` | `schatzkammer.ts` | ✅ 0.14.49 |
| 4 | Wasserrad | `f_wheel1`–`f_wheel4` | `wasserrad.ts` | ✅ 0.14.50 |
| 4 | Goldwäsche | `r_goldpan` | `goldwaesche.ts` | ✅ 0.14.50 |
| 4 | Mühle | `s_mill` | `muehle.ts` | ✅ 0.14.50 |
| 4 | Bäckerei | `s_bakery` | `baeckerei.ts` | ✅ 0.14.51 |
| 4 | Räucherei | `s_smokehouse` | `raeucherei.ts` | ✅ 0.14.51 |
| 4 | Siederei | `s_potash` | `siederei.ts` | ✅ 0.14.51 |
| 4 | Marmorlager | `s_marblestore` | `marmorlager.ts` | ✅ 0.14.52 |
| 4 | Steinschleiferei | `s_polisher` | `steinschleiferei.ts` | ✅ 0.14.52 |
| 4 | Wagnerei | `s_cartwright` | `wagnerei.ts` | ✅ 0.14.52 |
| 4 | Wegebau | `s_roads` | `wegebau.ts` | ✅ 0.14.52 |
| 4 | Pyramide | `r_pyramid` | `pyramide.ts` | ✅ 0.14.53 |
| 5 | Hauptgebäude Stufe 5 | `k_hall` | `burg.ts` | ✅ 0.14.54 |
| 5 | Kathedrale Stufe 1 | `r_cathedral` | `kathedrale.ts`, `kathedralplatz.ts` | ✅ 0.14.55 |
| 5 | Gestüt | `r_stud` | `gestuet.ts` | ✅ 0.14.56 |
| 5 | Schäferei | `r_sheep` | `schaeferei.ts` | ✅ 0.14.56 |
| 5 | Haferfeld | `r_oats` | `haferfeld.ts` | ✅ 0.14.56 |
| 5 | Stahlschmiede | `s_steelworks` | `stahlschmiede.ts` | ✅ 0.14.57 |
| 5 | Hammerwerk | `s_hammer` | `hammerwerk.ts` | ✅ 0.14.57 |
| 5 | Plattnerei | `s_plater` | `plattnerei.ts` | ✅ 0.14.57 |
| 5 | Stahllager | `s_steelstore` | `stahllager.ts` | ✅ 0.14.57 |
| 5 | Glockengießerei | `s_bellfoundry` | `glockengiesserei.ts` | ✅ 0.14.57 |
| 5 | Sandgrube | `r_sand` | `sandgrube.ts` | ✅ 0.14.58 |
| 5 | Kalkofen | `s_limekiln` | `kalkofen.ts` | ✅ 0.14.58 |
| 5 | Mörtelmischer | `s_mortar` | `moertelmischer.ts` | ✅ 0.14.58 |
| 5 | Zimmerei | `s_carpentry` | `zimmerei.ts` | ✅ 0.14.59 |
| 5 | Bogner | `s_longbow` | `bogner.ts` | ✅ 0.14.59 |
| 5 | Leimsiederei | `s_glue` | `leimsiederei.ts` | ✅ 0.14.59 |
| 5 | Pechsiederei | `s_pitch` | `pechsiederei.ts` | ✅ 0.14.59 |
| 5 | Walkmühle | `s_fulling` | `walkmuehle.ts` | ✅ 0.14.61 |
| 5 | Färberei | `s_dyeworks` | `faerberei.ts` | ✅ 0.14.61 |
| 5 | Färbergarten | `r_dyegarden` | `faerbergarten.ts` | ✅ 0.14.61 |
| 4 | Tempel | `k_temple` | `tempel.ts` | ✅ 0.14.21 |
| 5 | Windmühle | `s_windmill` | `windmuehle.ts` | ✅ 0.14.15 |
| 6 | Hauptgebäude Stufe 6 | `k_hall` | `palazzo.ts` | ✅ 0.14.60 |
| 6 | Dom | `r_dome` | `dom.ts`, `domplatz.ts` | ✅ 0.14.62 |
| 6 | Papiermühle | `s_papermill` | `papiermuehle.ts` | ✅ 0.14.63 |
| 6 | Druckerei | `s_printer` | `druckerei.ts` | ✅ 0.14.63 |
| 6 | Tintenküche | `s_ink` | `tintenkueche.ts` | ✅ 0.14.63 |
| 6 | Sternwarte | `k_observatory` | `sternwarte.ts` | ✅ 0.14.16 |
| 6 | Glashütte | `s_glass` | `glashuette.ts` | ✅ 0.14.64 |
| 6 | Schleiferei | `s_lens` | `schleiferei.ts` | ✅ 0.14.64 |
| 6 | Pumpwerk | `s_pumpworks` | `pumpwerk.ts` | ✅ 0.14.64 |
| 6 | Kohlemine | `r_coal` | `kohlemine.ts` | ✅ 0.14.65 |
| 6 | Schwefelgrube | `r_sulfur` | `schwefelgrube.ts` | ✅ 0.14.65 |
| 6 | Hochofen | `s_blastfurnace` | `hochofen.ts` | ✅ 0.14.65 |
| 6 | Salpetersiederei | `s_saltpeter` | `salpetersiederei.ts` | ✅ 0.14.66 |
| 6 | Pulvermühle | `s_powdermill` | `pulvermuehle.ts` | ✅ 0.14.66 |
| 6 | Pulvermagazin | `s_magazine` | `pulvermagazin.ts` | ✅ 0.14.66 |
| 6 | Kanonengießerei | `s_cannonfoundry` | `kanonengiesserei.ts` | ✅ 0.14.66 |
| 6 | Büchsenmacherei | `s_gunsmith` | `buechsenmacherei.ts` | ✅ 0.14.66 |
| 7 | Lokwerk | `r_locoworks` | `lokwerk.ts` | ✅ 0.14.17 |
| 8 | Kraftwerk | `r_powerplant` | `kraftwerk.ts` | ✅ 0.14.24 |
| 9 | Fusionsreaktor | `r_fusion` | `fusionsreaktor.ts` | ✅ 0.14.19 |
| 10 | Manaquelle | `r_mana` | `manaquelle.ts` | ✅ 0.14.23 |

## Reihenfolge

Jede Gruppe ist ein Thread. Innerhalb einer Epoche von oben nach unten. Alle Gebäude zuerst in Stufe 1. „Gemini“ = steht schon als Modell von Gemini und wird ersetzt; alle übrigen sind neu.

### Epoche 1 – Urzeit (alle von Gemini, werden ersetzt)
| Gruppe | Gebäude |
|---|---|
| 1.1 Wohnen ✅ | Lagerfeuer `k_fire`, Wohnhaus `k_house1`, Rathaus `k_townhall` |
| 1.2 Krieger ✅ | Kaserne `k_barracks`, Schießhaus `k_range`, Lager der Krieger `k_camp` |
| 1.3 Lager ✅ | Werkzeuglager `s_toolstore`, Holzlager `s_woodstore`, Steinlager `s_stonestore`, Schilflager `s_reedstore`, Waffenkammer `s_armorystore` |
| 1.4 Werkplatz ✅ | Vorratsgrube `s_granary`, Werkplatz `s_workbench`, Steinsammler `r_stones` |
| 1.5 Sammeln ✅ | Jagdgrund `r_hunt`, Sammelplatz `r_bushes`, Schilfsammler `r_reeds` |
| 1.6 Abschluss ✅ | Holzfällerplatz `r_lumber`, Hauptgebäude Stufe 1 `k_hall`, **Palisadenwall mit Toren** |

1.1 bis 1.5 sind die 17 Urzeit-Gebäude. Der Palisadenwall wird **heller und passt zum Holzturm** (Spieler, 22.12.; Farben `BARK`, `PEELED`, `FRESH` in `urzeit.ts`); der Turm bleibt, wie er ist.

**Stand 1.1:** Lagerfeuer, Wohnhaus und Rathaus sind fertig und vom Spieler freigegeben (22.12., 0.14.27).

**Stand 1.2:** Kaserne, Schießhaus und Lager der Krieger sind fertig und vom Spieler freigegeben (22.12., 0.14.28).

**Stand 1.3:** Alle fünf Lager (`werkzeuglager.ts`, `holzlager.ts`, `steinlager.ts`, `schilflager.ts`, `waffenkammer.ts`) sind fertig und vom Spieler freigegeben (22.12., 0.14.29). Sie zeigen ihren Füllstand selbst.

**Stand 1.4:** Vorratsgrube (`vorratsgrube.ts`, Füllstand in der Grube), Werkplatz (`werkplatz.ts`) und Steinsammler (`steinsammler.ts`) sind fertig und vom Spieler freigegeben (22.12., 0.14.30).

**Stand 1.5:** Jagdgrund (`jagdgrund.ts`), Sammelplatz (`sammelplatz.ts`) und Schilfsammler (`schilfsammler.ts`, Steg und Boot im echten Fluss) sind fertig und vom Spieler freigegeben (22.12., 0.14.32). Boote brauchen einen Innenboden über der Wasserlinie, sonst steht der Fluss darin. Als Nächstes: 1.6 Abschluss.

**Stand 1.6:** Hauptgebäude Stufe 1 (`haeuptlingshalle.ts`, Rundhaus um den Ahnenbaum), Holzfällerplatz (`holzfaellerplatz.ts`) und Palisadenwall mit Toren (`palisade.ts`, innere und mittlere Mauer, auch „Erdwall“ der Jungsteinzeit) sind fertig und vom Spieler freigegeben (22.12., 0.14.33). Damit ist die Urzeit komplett; als Nächstes: 2.1 Kern. Der Wall besteht aus wiederholten Stücken (`WallRing`), nur die nahen sind ausgearbeitet; `palisade.ts` ist die Vorlage für spätere Mauern.

### Ahnenbaum am Hauptgebäude (alle Stufen, Spieler, 22.12.)
**Verbindlich:** Der Baum aus Stufe 1 bleibt in jeder Epoche im oder am Hauptgebäude, wächst mit und wird am Ende gigantisch. Jede neue Stufe wird um ihn herum geplant: Er steht immer an derselben Stelle (Hausmitte, x 0, z −1,3), damit man ihn wiedererkennt.

Vorschlag für Höhe und Einbau (Feinheiten entscheidet Claude je Stufe, der Spieler gibt jede frei):

| Stufe | Höhe | Der Baum im Haus |
|---|---|---|
| 1 Urzeit ✅ | 12 m | wächst durch das Strohdach |
| 2 Jungsteinzeit ✅ | 15 m | Stamm trägt das Langhaus, Wurzeln an der Wand |
| 3 Bronzezeit ✅ | 19 m | Innenhof, Bronzeringe am Stamm |
| 4 Eisenzeit ✅ | 24 m | Säulenhof um den Stamm, purpurner Farbring, fünf Metallringe |
| 5 Mittelalter ✅ | 30 m | Burghof, Wendeltreppe zur Plattform mit Baumhaus und Aufzug, grüner Farbring |
| 6 Renaissance ✅ | 36 m | Arkadenhof, Laternen in den Ästen, Pavillon auf der Plattform, sonnengelber Farbring |
| 7 Industrialisierung | 43 m | Glas und Eisen um den Stamm, Hebebühne |
| 8 Moderne | 50 m | Hochhaus und Baum ineinander gebaut |
| 9 Zukunft | 60 m | Plattformen und Licht in der Krone |
| 10 Magie | 75 m | leuchtender Weltenbaum, das Haus sitzt in seinen Wurzeln |

- Die Krone darf über den 12-m-Platz hinausragen, aber erst oberhalb der Nachbardächer; Stamm und Wurzeln bleiben auf dem Platz.
- Große Kronen dürfen die Sicht von oben nicht verdecken: nach oben offen in Etagen, beim Heranzoomen durchsichtig werden lassen.
- Der Baum steht in `ahnenbaum.ts`: `ancestorTree(t, stufe)`, je Stufe eine Zeile in der Tabelle `STAGES`. Neue Hauptgebäude rufen ihn auf und bauen keinen eigenen.
- Die Stufen 7 bis 10 zeigen bis zu ihrem Neubau Stufe 6. Treppe und Plattform am Stamm: `baumwerk.ts` (ab Stufe 5).

### Feld und Pferch wachsen mit jeder Epoche (Spieler, 22.12.)
**Verbindlich:** Das Feld wird in jeder Epoche sichtbar größer („immer größer und größer“) und darf dafür bis an den Rand der Karte gehen. Der Pferch wächst genauso mit. Heute wächst ein Gebäude auf der Karte nur mit dem Level (Level 1 = 80 %, ab Level 5 = 100 % seines Platzes), nicht mit der Epoche.

**Umgesetzt mit Gruppe 3.2 (Bronzezeit):** drei Äcker (reif, grün, frisch gepflügt) und zwei Ziegenkoppeln. Tabelle `mapPlots` in `src/data/map.ts` (`from`/`until` = Epochen), Aussehen in `flur.ts`, das Gelände darunter ist eben. Ab Epoche 7 bauen Fabriken auf den drei Äckern: Spätestens Gruppe 5.3 (Land) legt Ersatz weiter außen an, jede Land-Gruppe hängt neue Zeilen an. Große Äcker nutzen `striped` in `crop` (halb so viele Dreiecke je Halm).

**Umgesetzt mit Gruppe 5.3 (Mittelalter):** Drei Äcker außerhalb des Walls (Roggen in Hocken, Brache unter dem Pflug, Streifenacker), zwei Haferschläge, zwei Rinderweiden, zwei Heideflächen für Schafe, zwei Pferdekoppeln. Aussehen in `mittelflur.ts`. Ersatz für die Flächen, auf denen ab Epoche 7 und 9 gebaut wird, steht schon in `mapPlots`. Hügel und Waldbäume weichen den Flächen aus. Freie Plätze für neue Zeilen sind knapp: `tests/map.test.ts` prüft Abstand zu Häusern, Straßen, Mauern und Fluss.

Leitlinien (Feinheiten entscheidet Claude je Epoche):
- **Hof und Flächen trennen:** Der Hof mit Speicher und Dreschplatz bleibt auf `r_field`, der Pferch mit Stall auf `r_pen`. Dazu kommen je Epoche weitere Äcker und Koppeln als Landschaft wie der Wald (`mapLandscape`), keine neuen Bauplätze. Ein Tipp darauf öffnet denselben Knoten.
- **Wohin:** Äcker zuerst rund um den Hof auf Flächen, die noch kein Gebäude nutzt, dann nach außen über den Ring hinaus im Südwesten (etwa 185–215°, 270 m und weiter, diesseits des Flusses). Koppeln im Sektor Vieh, danach ebenfalls außen. Angriffsweg im Süden, Straßen, Tore und Fluss bleiben frei. Baut eine spätere Epoche auf eine Fläche, weicht der Acker nach außen aus, die Gesamtfläche wird dabei nie kleiner.
- **Wie viel:** Richtwert je Epoche etwa das Anderthalbfache der Fläche davor. Aussehen je Epoche: Hacke und Furchen, dann Ochsenpflug, Dreifelderwirtschaft, Dampfpflug, Traktor, automatische Felder.
- **Technik:** Große Äcker als Instanzen oder einfache Fern-Fassung; die Dreiecksgrenze gilt je Gebäude, nicht je Hektar. Gemeinsame Teile stehen in `landbau.ts`.
- **Wann:** Die erste Vergrößerung kommt mit Gruppe 3.2 Weiden (Bronzezeit), danach mit jeder Land-Gruppe.

### Epoche 2 – Jungsteinzeit
| Gruppe | Gebäude |
|---|---|
| 2.1 Kern ✅ | Ahnenfeuer `k_ancestor`, Heilerhütte `k_hospital`, Lagerhaus `s_warehouse`, Hauptgebäude Stufe 2 |
| 2.2 Land ✅ | Förster `r_forest`, Feld `r_field`, Pferch `r_pen` |
| 2.3 Stein und Lehm ✅ | Steinbruch `r_quarry`, Lehmgrube `r_clay`, Steinmetz `s_mason`, Brunnen `s_well` |
| 2.4 Öfen ✅ | Köhlerei `s_charcoal`, Brennofen `s_brickkiln`, Steinofen `s_oven` |
| 2.5 Holz und Waffen ✅ | Sägewerk `s_sawmill`, Spitzenmacher `s_tipmaker`, Rüstmacher `s_armorer` |
| 2.6 Fasern und Fluss ✅ | Seilerei `s_ropery`, Gerberei `s_tannery`, Fischer `r_fish` |

**Stand 2.1:** Alle vier sind fertig und vom Spieler freigegeben (22.12., 0.14.34). Gemeinsame Teile der Jungsteinzeit (Lehmwände, Strohdächer, Muster) liegen in `jungstein.ts`, die Gebäudetabelle in `e2.ts`. Das Langhaus liegt nah knapp unter der Grenze (rund 190k Dreiecke).

**Stand 2.2:** Alle drei sind fertig und vom Spieler freigegeben (22.12., 0.14.35). Gemeinsame Teile für Äcker und Weiden (Getreide im Wind, Furchen, Garben, Heuhaufen, Tröge) liegen in `landbau.ts`. Der Förster steht mitten im Wald: Ein Gürtel aus Bäumen bleibt auch bei kleinem Bestand stehen (`forestFor` in `main.ts`). Der Pferch hat noch keine Tiere (Phase 6.8). Das Feld liegt nah knapp unter der Grenze (rund 186k Dreiecke).

**Stand 2.3:** Alle vier sind fertig und vom Spieler freigegeben (22.12., 0.14.36). Gemeinsame Teile für Stein (Blöcke, Halden, Leitern, Reliefs) liegen in `fels.ts`. **Echte Gruben:** `landHole` im Gebäude meldet ein Loch, `digLandHoles` (`main.ts`) schneidet es aus dem Gelände (`src/map3d/boden.ts`, höchstens 12 auf der Karte). Das Modell muss das Loch rundum mit eigener Fläche schließen; die Erde des Hofs dort mit `solid` in `yard` weglassen. Der Steinbruch liegt nah knapp unter der Grenze (rund 183k Dreiecke).

**Stand 2.4:** Alle drei sind fertig und vom Spieler freigegeben (22.12., 0.14.37). Gemeinsame Ofenteile (Glut, Flammen und Nachtschein als Effekt, Ofenmund, Kohlehaufen, Ziegelstapel, Fladenbrote) liegen in `ofen.ts` und sind auch für spätere Schmelzen und Bäckereien gedacht.

**Stand 2.5:** Alle drei sind fertig und vom Spieler freigegeben (22.12., 0.14.38). Gemeinsame Teile: `werkhof.ts` (Rahmen für Werkplätze mit Banner, Fackeln und bewegten Teilen), `holz.ts` (Bretter, Spaltholz, Späne), `leder.ts` (Panzer, Helme, Spannrahmen, Häute, Lederrollen; auch für die Gerberei gedacht), Feuersteinspitzen in `fels.ts`.

**Stand 2.6:** Alle drei sind fertig und vom Spieler freigegeben (22.12., 0.14.39). Gemeinsame Teile: `fasern.ts` (Seile, Seilringe, Faserzöpfe, Netze, Reusen), `ufer.ts` (Uferböschung und Einbaum, auch für spätere Bauten am Wasser). Der Fischer steht am echten Fluss und ragt bis 8 m hinein (`waterReach`), er hat kein eigenes Wasser. Damit sind die Grundgebäude der Jungsteinzeit komplett. Als Nächstes: 3.1 Kern der Bronzezeit.

### Epoche 3 – Bronzezeit
| Gruppe | Gebäude |
|---|---|
| 3.1 Kern ✅ | Schreiber `s_scribe`, Stall `k_stable`, Scheune `s_barn`, Hauptgebäude Stufe 3 |
| 3.2 Weiden ✅ | Schafhirte `r_pasture`, Viehweide `r_cattle`, Ochsenzucht `r_oxen`, Hühnerhof `r_chickens`, Flachsfeld `r_flax` |
| 3.3 Bronze ✅ | Kupfermine `r_copper`, Zinnmine `r_tin`, Metalllager `s_metalstore`, Schmelze `s_smelter`, Gießerei `s_foundry` |
| 3.4 Handwerk ✅ | Weberei `s_weaver`, Webstube `s_linen`, Bogenbauer `s_bowyer`, Pfeilmacher `s_fletcher` |
| 3.5 Platten und Salz ✅ | Plattenwerk `s_platemill`, Pökelei `s_pickling`, Salzsiederei `s_saltworks` |

**Stand 3.1:** Alle vier sind fertig und vom Spieler freigegeben (22.12., 0.14.40). Gemeinsame Teile der Bronzezeit (Putzwände mit Öffnungen, Quadersockel, rote Säulen, Spiralfries, Ziegeldach, Tontafeln, Krüge, Türen, Speichenräder) liegen in `bronze.ts`, der Rahmen mit Wimpeln und Feuerbecken in `bronzehof.ts`, die Gebäudetabelle in `e3.ts`. Der Palast liegt nah knapp unter der Grenze (rund 189k Dreiecke) und hat fern rund 19 700. Der Stall hat noch keine Pferde (Phase 6.8). Als Nächstes: 3.2 Weiden, dort wachsen auch Feld und Pferch zum ersten Mal.

**Stand 3.2:** Alle fünf sind fertig und vom Spieler freigegeben (22.12., 0.14.41), dazu das erste Wachsen von Feld und Pferch (siehe oben). Gemeinsame Teile: `weide.ts` (Weidegras mit Trittstellen, Feldsteinmauer, Riegelzaun, Tor, offener Stall, Teich, Joch, Hakenpflug, Scheibenrad), auch für Gestüt und Schäferei gedacht. Weiden tragen in der Gebäudetabelle `meadow` statt `earthYard`: Das Gras der Karte läuft durch, kein brauner Ring. Tiere kommen in Phase 6.8.

**Stand 3.3:** Alle fünf sind fertig und vom Spieler freigegeben (22.12., 0.14.42; `kupfermine.ts`, `zinnmine.ts`, `metalllager.ts`, `schmelze.ts`, `giesserei.ts`). Gemeinsame Teile: `erz.ts` (Fels in Bruchflächen, Stollen mit Türstöcken, Erzhaufen, Barren, Tiegel, Zangen, Topfgebläse), auch für Eisen, Blei und Rennofen in Epoche 4. Das Metalllager zeigt seinen Füllstand selbst, der Schacht der Zinnmine ist ein echtes Loch (6 von 12 Löchern der Karte vergeben). Nach der ersten Ansicht (22.12.) laufen die Abläufe wirklich: Erz rutscht die Rutsche hinunter, Wasser fließt von der Quelle durch die Rinne ins Becken und in einen Tümpel, Metall läuft vom Ofen in die Barrenform und erkaltet, der Kran schöpft, schwenkt und gießt. Gemeinsame Teile dafür: `fliessen.ts`.

**Stand 3.4:** Alle vier sind fertig und vom Spieler freigegeben (22.12., 0.14.43; `weberei.ts`, `webstube.ts`, `bogenbauer.ts`, `pfeilmacher.ts`). Die Abläufe laufen durch: Am Hochwebstuhl der Weberei wächst ein buntes Wolltuch und rollt sich auf, am liegenden Webstuhl der Webstube ein weißes Leinentuch. Beim Bogenbauer biegt eine Winde den Bogen in Stufen und lässt ihn zurückfedern. Beim Pfeilmacher rollt ein Schaft in die Drehbank, bekommt Federn und Wicklung und fällt fertig in den Trog. Gemeinsame Teile: `weben.ts` (Webstühle, wehende Tücher, Garn, Ballen, Spindeln) und `pfeilbogen.ts` (Pfeile, Spitzen, Bogenstäbe, biegsamer Bogen), beide auch für spätere Epochen. Als Nächstes: 3.5 Platten und Salz.

**Stand 3.5:** Alle drei sind fertig und vom Spieler freigegeben (22.12., 0.14.44; `plattenwerk.ts`, `poekelei.ts`, `salzsiederei.ts`). Damit sind die Grundgebäude der Bronzezeit komplett. Die Abläufe laufen durch: Im Plattenwerk rollt ein Brett unter die Leimwalze, ein zweites rutscht darauf, die Hebelpresse mit Steingewichten drückt beide zusammen, die Platte rollt ins Lager. In der Pökelei fahren Schinken an einer Hängebahn unter den Salztrichter und tauchen dann in die Lake. In der Salzsiederei hebt ein Schöpfbaum Sole aus dem Brunnen, sie siedet in der Bronzepfanne, der Rest läuft zurück in den Brunnen, ein Rechen schiebt das Salz in den Trog. Gemeinsame Teile: `salz.ts` (Salzkegel, Körbe, Schinken, Töpfe, rieselndes Salz), dazu in `fliessen.ts` Wasser mit Anfang und Ende und wachsende Kruste.

**Regel für Abläufe (Spieler, 22.12.):** Wasser, Metall, Erz und Ähnliches bewegen sich von Anfang bis Ende sichtbar (woher, wohin, wieder ab). Einen Vorgang richtig zeigen oder ganz weglassen.

**Für später vorgemerkt (Spieler, 23.12.):** Physikalische Themen allgemein angehen. Fließendes (Mörtel, Wasser) ist von nah nur eine dünne Scheibe an der Oberfläche; es soll Dicke haben und die Rinne wirklich füllen. Betrifft `ribbon` in `fliessen.ts` und damit alle Gebäude, die es nutzen. Aufgefallen am Auslauf des Mörtelmischers.

### Epoche 4 – Eisenzeit (Antike)
| Gruppe | Gebäude |
|---|---|
| 4.1 Glaube ✅ | Schrein `s_shrine`, Priesterhaus `k_priests`, Pilgerweg `k_pilgrims`, Hauptgebäude Stufe 4 (`k_hall`) |
| 4.2 Bildung und Kultur ✅ | Lyzeum `k_university`, Theater `s_theater`, Volksbildung `s_schools`, Festplatz `s_festivals`, Bildhauer `s_artists` |
| 4.3 Schmieden ✅ | Schmiede `s_forge`, Kriegsschmiede `k_smithy`, Waffenschmiede `s_weaponsmith`, Zeugschmiede `s_toolsmith`, Werkstatt `k_workshop` |
| 4.4 Minen ✅ | Eisenmine `r_iron`, Bleimine `r_lead`, Goldmine `r_goldmine`, Marmorbruch `r_marble` |
| 4.5 Verhüttung und Münzen ✅ | Rennofen `s_bloomery`, Bleihütte `s_erz_res1`, Münzprägung `s_mint`, Schatzkammer `s_treasury` |
| 4.6 Am Wasser ✅ | Wasserrad `f_wheel1`–`f_wheel4` (ein Modell), Goldwäsche `r_goldpan`, Mühle `s_mill` |
| 4.7 Nahrung ✅ | Bäckerei `s_bakery`, Räucherei `s_smokehouse`, Siederei `s_potash` |
| 4.8 Stein und Wege ✅ | Marmorlager `s_marblestore`, Steinschleiferei `s_polisher`, Wagnerei `s_cartwright`, Wegebau `s_roads` |
| 4.9 Einzeln ✅ | Pyramide `r_pyramid` |

**Stand 4.1:** Alle vier sind fertig und vom Spieler freigegeben (22.12., 0.14.45; `schrein.ts`, `priesterhaus.ts`, `pilgerweg.ts`, `saeulenhof.ts`). Was sich bewegt: Am Schrein füllt ein Löwenkopf eine Bronzeschale, die kippt und sich ins Becken leert; das Wasser läuft durch eine Rinne in den Gully. Am Priesterhaus öffnet das Altarfeuer die Tempeltüren (Heron von Alexandria: Wasser aus der Kugel in den Eimer, Eimer sinkt, Türen gehen auf und wieder zu). Am Pilgerweg schlägt die Kettenpeitsche von Dodona im Wind gegen den Bronzekessel, in der Eiche wehen Weihebänder. Am Hauptgebäude laufen zwei Löwenbrunnen, Blätter fallen aus der Krone, Tauben kreisen. Gemeinsame Teile: `antike.ts` (aus `tempel.ts` herausgezogen: Marmor, Säulen, Gebälk, Dach, Figuren, Bäume) und `antikhof.ts` (Rahmen, Feuer, Mauern mit Öffnungen, Pflaster, Löwenkopf, Becken, Rinne, `crown` = Gebälk und Dach in jeder Größe). Für große Anlagen mit vielen Säulen `b.lean = true` setzen (weniger Flächen je Bauteil).

**Stand 4.2:** Alle fünf sind fertig und vom Spieler freigegeben (23.12., 0.14.46; `lyzeum.ts`, `theater.ts`, `volksbildung.ts`, `festplatz.ts`, `bildhauer.ts`). Was sich bewegt: Am Lyzeum dreht ein Wasserrad über Zahnräder das Himmelsmodell mit den Planeten. Im Theater läuft ein Stück von 46 Sekunden: Meer mit Delfinen und Schiff, der Kran senkt den Sonnenwagen, zwei Masken steigen aus dem Boden; die dreiseitigen Kulissen drehen sich mit. In der Volksbildung singen Bronzevögel am Brunnen und schweigen, sobald die Eule sich umdreht. Auf dem Festplatz treibt eine Dampfkugel über Riemen, Welle und Zahnkranz ein Karussell, ein Windrad den Kolben der Orgel. Beim Bildhauer zieht ein Wasserrad über Kurbel und Stange die Steinsäge, die langsam in den Block sinkt. Alle Vorgänge laufen ohne Menschen. Gemeinsame Teile: `kultur.ts` (runde Bauteile, Rundpflaster, Kegeldach, Zahnrad, Schaufelrad, Scherenschnitte, griechische Schrift, Schriftrollen, Masken, Eule, Pferd). Bewegte Teile liegen in einer Gruppe an ihrem Platz: `move` setzt Ort und Drehung relativ dazu.

**Stand 4.3:** Alle fünf sind fertig und vom Spieler freigegeben (23.12., 0.14.47; `schmiede.ts`, `kriegsschmiede.ts`, `waffenschmiede.ts`, `zeugschmiede.ts`, `werkstatt.ts`; Geminis Schmiede ist entfernt). Jedes hat einen eigenen Umriss und einen Ablauf, der ohne Menschen läuft: Schmiede = Wasserrad hebt den Schwanzhammer und tritt die Bälge, ein Rohling wird zum Barren. Kriegsschmiede = Haus als riesiger korinthischer Helm, davor ein Drehtisch, auf dem Schilde gewölbt, gelöscht und geprägt werden. Waffenschmiede = Säulenhalle im Halbrund, ein Schwenkkran bringt das Schwert vom Schachtofen ins Wasser, zum Schleifstein und in die Truhe. Zeugschmiede = Mühlenturm mit Segeln, der eine Stanze treibt; ein Sägeblatt bekommt Zahn für Zahn seine Form. Werkstatt = Halle mit roten Säulen, davor ein Katapult, das ein Wassereimer spannt; die Kugel rollt durch eine Rinne zurück. Gemeinsame Teile: `esse.ts`.

**Stand 4.4:** Alle vier sind fertig und vom Spieler freigegeben (23.12., 0.14.48; `eisenmine.ts`, `bleimine.ts`, `goldmine.ts`, `marmorbruch.ts`). Jede hat eigene Farbe, Silhouette und einen Ablauf, der ohne Menschen läuft: Eisenmine = rot-stahlblau gebänderte Zacken, dazwischen eine schiefe Ebene; zwei Loren hängen am selben Seil, die volle fährt hinab, kippt auf die Halde und zieht die leere hoch. Bleimine = heller Kalkbuckel mit Bleiglanzwürfeln; ein Segelwindrad dreht eine archimedische Schraube, sie hebt Grubenwasser aus einem echten Schacht auf den runden Waschplatz (Laurion), das Blei bleibt in den Näpfen liegen. Goldmine = orangerote Erdtürme (Las Médulas); eine Quelle füllt den Stausee, beim Öffnen des Schützes schießt eine schlammige Flut aus der Höhle in die Goldrinne mit Schaffellen. Marmorbruch = weiße, rechtwinklige Stufen über einer echten Grube; ein Eimer mit Wasser vom Aquädukt zieht am Schwenkkran den Block hoch, der auf Rollen in die Halle fährt. Bleimine und Marmorbruch brauchen je ein Loch im Gelände. Gemeinsame Teile: `bergwerk.ts` (Berg als Höhenfeld, gemauertes Stollenportal, Lore), in `fliessen.ts` neu `pour` (Schüttung auf Zeit).

**Stand 4.5:** Alle vier sind fertig und vom Spieler freigegeben (23.12., 0.14.49; `rennofen.ts`, `bleihuette.ts`, `muenzpraegung.ts`, `schatzkammer.ts`). Alle Abläufe laufen ohne Menschen und haben Anfang und Ende: Rennofen = rostroter Lehmofen mit Bronzereifen (ein erster Entwurf hatte ein Gesicht, der Spieler wollte es nicht); der heiße Rauch dreht ein Flügelrad, das die Eimerkette mit Erz hebt und zwei Bälge tritt, glühende Schlacke läuft aus dem Abstich in die Pfanne, erkaltet und kippt auf die Halde, dann rollt die Luppe über die Schienen in den Kasten. Bleihütte = weiß-blauer Rundofen, dessen Rauch ein Gang auf Bögen zu einem hohen Schlot führt; silbernes Blei füllt zehn Formen nacheinander, erstarrt, die Platte kippt und die Barren rutschen in den Kasten. Münzprägung = Haus aus gestapelten Riesenmünzen; Wasser aus dem Löwenkopf füllt den Löffel eines Balkens, der ausschüttet und den Prägestempel fallen lässt, flüssiges Gold wird zu Rohlingen, wird geprägt und rollt in die Truhe. Schatzkammer = Marmortresor mit rundem Bronzetor, dessen Schloss eine Wasseruhr öffnet; durch das Gitterdach sieht man den Füllstand (`ownStock`). Gemeinsame Teile: `swarm` in `esse.ts` (viele gleiche bewegte Stücke), `quicksilver` in `fliessen.ts` (flüssiges Blei, das spiegelt statt zu glühen).

**Stand 4.6:** Alle sechs Plätze sind bebaut und vom Spieler freigegeben (23.12., 0.14.50; `wasserrad.ts`, `goldwaesche.ts`, `muehle.ts`; gemeinsame Teile `wasserbau.ts`). Wasserrad = großes Schöpfrad nach Vitruv, ein Modell für alle vier Plätze: Es steht zur Hälfte im echten Fluss und dreht sich mit der Strömung (Richtung und Flussmitte liefert `shoreOf` in `ufer.ts`), seine Kästen kippen oben in einen Trog, das Wasser läuft über Bögen zum Verteilerhaus, durch zwei Löwenköpfe ins Becken und zurück in den Fluss. Das Modell reicht deshalb über seinen Platz hinaus (`fixedScale`, `waterReach` 7,4). Goldwäsche = eigener Bergbach aus dem Fels mit Teich (Loch im Gelände, das neunte von höchstens zwölf) und Durchlass; ein liegendes Löffelrad lässt eine hängende Waschpfanne kreisen, ein Eimer füllt sich, sinkt und kippt die Pfanne in den Goldkasten (19 Sekunden je Durchgang). Mühle = römische Treppenmühle nach Barbegal: Bleileitung, Wasserturm, zwei Räder untereinander, durch die offene Front sieht man Zahnräder, Mühlsteine, Korn und Mehl; daneben ein Backofen. Mehlkasten, Säcke und Körbe sind fest, kein Lagerstand.

**Stand 4.7:** Alle drei sind fertig und vom Spieler freigegeben (23.12., 0.14.51; `baeckerei.ts`, `raeucherei.ts`, `siederei.ts`). Bäckerei = ockergelbes Haus mit runden Steinröhren (Grabmal des Bäckers Eurysaces) und Ziegelofen mit Tonnengewölbe; ein liegendes Wasserrad rührt den Knettrog, vier Teiglinge rollen aufs Blech, fahren in den Ofen und rutschen als braune Brote in den Korb. Räucherei = hoher Rauchfang auf Steinpfeilern über offenem Feuer; Schinken, Speck und Würste rutschen aus der Salzkammer auf den Hängebalken, ein Gegengewicht zieht sie in den Rauch, braun geräuchert rutschen sie in die Vorratskammer, je Gang rollt ein Scheit nach. Siederei = Terrasse mit drei Aschebottichen; Wasser läuft hindurch, die Lauge rinnt in die eiserne Pfanne, kocht zu weißer Pottasche ein, die Winde kippt die Pfanne in den Kasten. Erste Gruppe mit Arbeitsplätzen (`arbeit.ts`, je drei, Test `tests/arbeit.test.ts`).

**Stand 4.8:** Alle vier sind fertig und vom Spieler freigegeben (23.12., 0.14.52; `marmorlager.ts`, `steinschleiferei.ts`, `wagnerei.ts`, `wegebau.ts`). Marmorlager = Halbrund aus Stufen mit fünf Fächern bunten Marmors, der Füllstand steht in den Fächern; eine große Steinwaage hebt Block um Block vom linken Torhaus ins rechte. Steinschleiferei = Säulenschleifbank (Theodoros von Samos): Eine raue Säule rollt aus der Halle, das Wasserrad dreht sie, der Sandsteinschuh fährt darüber, glatter bunter Marmor rollt unten zurück, jede Runde eine andere Sorte. Wagnerei = Fachwerkhaus; der Eisenreifen glüht auf dem Feuerring, der Kran legt ihn auf das Rad, der Rost taucht ins Becken, das fertige Rad rollt in den Schuppen. Wegebau = Pochwerk am Wasserrad macht aus Schlacke Schotter, die Kippmulde leert ihn auf den Haufen; davor ein Stück Römerstraße mit offenen Schichten, Meilenstein und Groma. Arbeitsplätze sind eingetragen.

**Stand 4.9:** Die Pyramide ist fertig und vom Spieler freigegeben (23.12., 0.14.53; `pyramide.ts`, gemeinsame Teile Ägyptens in `aegypten.ts`: Verkleidung aus einzelnen Steinen, Hohlkehle, Papyrussäule, Bildzeichen, Falke, Obelisk, Sphinx, Dattelpalme, Barke). Weiße Kalkstein-Pyramide auf rotem Granitsockel mit Goldspitze, 14,8 m hoch, davor Tempel mit Pylon, Obelisken und Säulenhof, links Sphinx und heiliger See, rechts drei Königinnenpyramiden und Kornspeicher. Die Sonnenbarke setzt Segel, fährt eine Runde und legt wieder an; das Schöpfwerk hebt Wasser aus dem See, es läuft durch die Rinne zu den Palmen und versickert. Der See hat Zulauf und Überlauf. Der Platz wurde von 14 auf 19,5 m Radius vergrößert, Nachbarn bleiben frei. Arbeitsplätze sind eingetragen.

### Epoche 5 – Mittelalter
| Gruppe | Gebäude |
|---|---|
| 5.1 Einzeln ✅ | Hauptgebäude Stufe 5 (`k_hall`) |
| 5.2 Einzeln ✅ | Kathedrale Stufe 1 `r_cathedral` |
| 5.3 Land ✅ | Gestüt `r_stud`, Schäferei `r_sheep`, Haferfeld `r_oats` |
| 5.4 Stahl ✅ | Stahlschmiede `s_steelworks`, Hammerwerk `s_hammer`, Plattnerei `s_plater`, Stahllager `s_steelstore`, Glockengießerei `s_bellfoundry` |
| 5.5 Baustoffe ✅ | Sandgrube `r_sand`, Kalkofen `s_limekiln`, Mörtelmischer `s_mortar` |
| 5.6 Holz ✅ | Zimmerei `s_carpentry`, Bogner `s_longbow`, Leimsiederei `s_glue`, Pechsiederei `s_pitch` |
| 5.7 Stoffe ✅ | Walkmühle `s_fulling`, Färberei `s_dyeworks`, Färbergarten `r_dyegarden` |

**Stand 5.1:** Das Hauptgebäude Stufe 5 ist fertig und vom Spieler freigegeben (23.12., 0.14.54; `burg.ts`): Burg um den Ahnenbaum mit Torhaus zwischen zwei Rundtürmen, Saalbau mit Treppengiebeln, Fachwerkhaus, Bergfried und Wehrgang, Türen zu allen vier Straßen. Am Baum Wendeltreppe, Plattform, Baumhaus mit läutender Glocke; ein Tretrad hebt und senkt den Aufzug. Gemeinsame Teile der Epoche stehen in `mittelalter.ts`: Mauern mit echten Öffnungen, Fachwerk, Ziegel-, Kegel- und Pyramidendächer, Treppengiebel, Zinnen, Rundtürme, Geländer, Wappen. Banner mit Wappen: `clothLine` mit `tree` (`weben.ts`). Arbeitsplätze je Ausbaustufe: `workTier` in der Gebäudetabelle.

**Stand 5.2:** Die Kathedrale Stufe 1 ist fertig und vom Spieler freigegeben (23.12., 0.14.55). `kathedrale.ts` (15 m): zwei Türme mit durchbrochenen Helmen, Portale, Rosette, Königsgalerie, Strebewerk, Kapellenkranz, Innenraum, läutende Glocken, Wetterhahn. `kathedralplatz.ts` (bis 23 m): Freitreppe, runder Weg um die Kirche mit Bordstein, Brunnen mit Ablauf, Linde, Dombauhütte. Gemeinsame gotische Teile stehen in `gotik.ts`: Wände mit Maßwerkfenstern und Buntglas, Rosette, Portal, Fialen, Strebepfeiler und -bögen, Figuren, Wasserspeier, glasierte Ziegel, Turmhelm. Für Stufe 2 und 3 sind Türme, Helme und Dachreiter getrennte Teile. Pflaster immer sauber einfassen, ausgefranste Ränder wirken unfertig.

**Stand 5.3:** Alle drei sind fertig und vom Spieler freigegeben (23.12., 0.14.56). `gestuet.ts` (Heuwagen rollt aus der Durchfahrt, der Aufzug hebt die Bündel in den Boden), `schaeferei.ts` (Schafschwemme läuft durch den Schieber ab und wieder voll), `haferfeld.ts` (Schwingbrunnen schöpft, kippt in den Trog, das Wasser läuft durch die Rinne ins Feld). Gemeinsame Teile: `landgut.ts`, Tabelle `e5.ts`. Tiere kommen in Phase 6.8.

**Stand 5.4:** Alle fünf sind fertig und vom Spieler freigegeben (23.12., 0.14.57). `stahlschmiede.ts` (Schmelzturm mit Gichtbrücke, Stahl fließt in vier Formen, Barren rutschen auf den Wagen), `hammerwerk.ts` (Wasserrad hebt zwei Schwanzhämmer, das Wasser läuft in den Gully ab), `plattnerei.ts` (Drahtzug, das Kettenhemd wächst Ring um Ring), `stahllager.ts` (Turm mit Drehkran, gemauerter Keller unter der Luke mit zwei Löchern im Gelände, damit 11 von höchstens 12; Füllstand in Halle und Keller), `glockengiesserei.ts` (Bronze läuft in die Form, der Mantel hebt sich, die Glocke rollt in die Halle). Gemeinsame Teile: `stahl.ts`. Alle Abläufe sind Schleifen mit Anfang und Ende.

**Stand 5.5:** Alle drei sind gebaut und vom Spieler freigegeben (23.12., 0.14.58). `sandgrube.ts` (echte Grube mit geschichteter Sandwand, Sand rutscht in den Kübel, Drehkran mit Tretrad kippt ihn aufs Sieb: Kies rollt ab, feiner Sand fällt in den Karren), `kalkofen.ts` (Schachtofen mit Treppe und Aufzug, glühender Branntkalk rutscht in die Löschpfanne, kocht, fließt als Kalkmilch in die Grube und versickert), `moertelmischer.ts` (rundes Rührbecken nach frühmittelalterlichem Vorbild, Tretrad und Kammrad, Schlieren werden zu Mörtel, der in den Karren fließt). Gemeinsame Teile (Sand, Kalk, Tretrad, Bütten, Kästen, Rutschen, kleine Karren und Karrenhaus, Schutzdach) liegen in `baustoff.ts`, die Rührmasse `mixMaterial` in `fliessen.ts`. Löcher im Gelände jetzt 12 von höchstens 12 (mit dem Keller des Stahllagers): vor der nächsten Grube `MAX_HOLES` in `boden.ts` prüfen.

**Stand 5.6:** Alle vier sind fertig und vom Spieler freigegeben (23.12., 0.14.59). `zimmerei.ts` (Tretrad treibt das Sägegatter, der Stamm wird in zwei Durchgängen zum Balken, die Schwarten kippen auf ihre Stapel), `bogner.ts` (Winde spannt die Armbrust, der Bolzen trifft die Scheibe und rutscht zurück in den Korb; Langbögen in der Trockenlaube), `leimsiederei.ts` (Drehkran mit Knochenkorb, der Leim läuft in die Form und rollt ins Trockenhaus), `pechsiederei.ts` (Teer läuft aus dem Ofen in den Kessel, der kippt und füllt die Fässer auf ihrer Bahn). Wiederverwendbar: Holz, durch das der Schnitt ohne Sprünge wächst (`timber`, `sawnAt` in `zimmerei.ts`), Halbkugel-Kessel mit waagrechtem Spiegel beim Kippen (`pechsiederei.ts`).

**Stand 5.7:** Alle drei sind fertig und vom Spieler freigegeben (23.12., 0.14.61). Regeln aus seiner Rückmeldung für alle weiteren Gebäude: Nachschub kommt nur aus Luken, die sichtbar auf- und zugehen, dahinter ist ein echter Raum mit Inhalt (`chamber` in `mittelalter.ts`, Fensterloch mit `open`); Rad und Wasser laufen in dieselbe Richtung; Gullys zeigen strömendes Wasser (`sink`, `toRim` in `antikhof.ts`); Flüssigkeiten haben Körper (`stream` in `fliessen.ts`, `pool` mit Tiefe); nichts schwebt vor Fenstern. `walkmuehle.ts` (Wasserrad und Nockenwelle schwingen zwei Walkhämmer, das Tuch rutscht in den Trog, wird gewalkt, die Lauge läuft ab, das Tuch wird aufgerollt), `faerberei.ts` (drei Bottiche mit Waid, Krapp und Wau, das Tuch taucht ein und läuft farbig auf den Trockenboden, die blasse Brühe fließt in den Gully), `faerbergarten.ts` (Hochbeete im Wind, Laufbrunnen mit Rinnen, Waidmühle mit rollendem Stein, Karren, Trockenschuppen). Gemeinsame Teile für laufendes Tuch, Rollen und Walzen: `tuch.ts`. Der Mühlstein steht im Kreis eines Zugbaums, das Zugtier dazu kommt in Phase 6.8.

### Epoche 6 – Renaissance
| Gruppe | Gebäude |
|---|---|
| 6.1 Einzeln ✅ | Hauptgebäude Stufe 6 (`k_hall`) |
| 6.2 Einzeln ✅ | Dom `r_dome` |
| 6.3 Druck ✅ | Papiermühle `s_papermill`, Druckerei `s_printer`, Tintenküche `s_ink` |
| 6.4 Glas und Technik ✅ | Glashütte `s_glass`, Schleiferei `s_lens`, Pumpwerk `s_pumpworks` |
| 6.5 Kohle und Eisen ✅ | Kohlemine `r_coal`, Schwefelgrube `r_sulfur`, Hochofen `s_blastfurnace` |
| 6.6 Pulver ✅ | Salpetersiederei `s_saltpeter`, Pulvermühle `s_powdermill`, Pulvermagazin `s_magazine`, Kanonengießerei `s_cannonfoundry`, Büchsenmacherei `s_gunsmith` |

**Stand 6.1:** Das Hauptgebäude Stufe 6 ist fertig und vom Spieler freigegeben (23.12., 0.14.60; `palazzo.ts`): die Burg, umgebaut zum Palazzo. Bruchsteinsockel, Tortürme, Bergfried und Hofmauer stehen noch, darüber Backstein, Kreuzfenster, Pilaster, Sternenfries, Kupferkuppeln, Arkadenhof mit Terrassen. Der Bergfried ist Uhrturm mit laufender Uhr und Glocke. Zwei Körbe an einem Seil fahren gegengleich zur Plattform (Vorbild: Brunelleschis Hebezeuge). Gemeinsame Teile der Epoche stehen in `renaissance.ts` (auch die der Sternwarte), sie geben für 6.2 bis 6.6 den Ton an.

**Stand 6.2:** Der Dom ist fertig und vom Spieler freigegeben (23.12., 0.14.62), Geminis Modell ist entfernt. `dom.ts` nach dem Vorbild von Florenz: achteckige Rippenkuppel aus Tonziegeln mit Laterne (rund 33 m), Chorkapellen mit Halbkuppeln, Marmorwände in Weiß, Grün und Rosa, Schauseite nach Santa Maria Novella, offenes Hauptportal, begehbarer Innenraum mit ausgemalter Kuppel und drei Altären. `domplatz.ts`: Pflaster rundum bis zur Einfassung, vier Stufen auf allen Seiten, freistehender Glockenturm mit schwingenden Glocken, Schalenbrunnen mit Überlauf, Rinne und Gully, Hochbeete, Orangenbäume. Gemeinsame Teile: `marmorbau.ts`. Der Dom hat bisher nur diese eine Stufe.

**Nächste Stufen werden größer (Spieler, 23.12., verbindlich):** Der Dom bekommt eine Stufe 2 und muss darin sichtbar größer werden, das Hauptgebäude in Stufe 7 ebenso. Gemeint ist das Haus selbst, nicht nur der Ahnenbaum oder mehr Schmuck. Deshalb vor dem Bauen in `src/data/map.ts` die Grundfläche vergrößern und die Nachbarplätze prüfen. Geplant in Phase 11.5, zusammen mit Kathedrale Stufe 2 (Vorschlag Claude). Beide Modelle liegen nah knapp unter der Grenze von 190 000 Dreiecken: Mehr Größe braucht sparsamere Teile, nicht mehr davon.

**Stand 6.3:** Papiermühle, Druckerei und Tintenküche sind fertig und vom Spieler freigegeben (23.12., 0.14.63). Alle Abläufe laufen in Schleife und hängen nur an der Zeit `t`:
- Papiermühle: Wasser unter dem Rad, Nockenwelle hebt vier Stampfer, Lumpen rutschen aus der Luke (geht auf und zu), werden im Trog zu Brei, der Brei läuft in die Bütte. Die Schöpfform am Schwenkarm taucht, tropft ab, legt den Bogen auf Filz; die Klemmleiste zieht ihn auf den offenen Trockenboden, dort wandert er trocknend ins Papierlager.
- Druckerei: Presse nach Gutenberg. Bogen rutscht aus der Turmluke auf den Pressdeckel, Druckerballen färben den Satz, Deckel zu, Karren unter den Tiegel, Bengel zieht, Karren zurück, die bedruckte Seite kommt an die Leine und wandert in die Buchbinderei.
- Tintenküche: Leinöl siedet im Kupferkessel, der Rauch dreht einen Flügel im Schornstein (Leonardos Rauchdreher), der treibt über Welle und Kammrad den Läuferstein. Firnis und Ruß werden in der Reibschale schwarz, die Farbe füllt Gläser auf einer Drehlade im Wandbogen.
- Gemeinsame Teile: `druck.ts` (biegsame Papierbogen mit Druckbild, Stapel, Bücher, Luken mit Laden und echtem Raum dahinter, Wasserrad), Tabelle der Epoche: `e6.ts`. Achtung: `position` in `move` ist der Versatz zu `at`, nicht der Ort.

**Stand 6.4:** Glashütte, Schleiferei und Pumpwerk sind fertig und vom Spieler freigegeben (23.12., 0.14.64). Alle Abläufe laufen in Schleife und hängen nur an der Zeit `t`:
- Glashütte: Gemenge rutscht aus der Luke in den Ofen und schmilzt, die Schmelze fließt ins Becken. Am Drehkran taucht die Pfeife ein, der Blasebalg bläst die Blase, die Klappform schließt sich und formt die Flasche; auf dem Plattenband erkaltet sie im Kühlofen von Orange bis klar und fährt durch das Schiebetor ins Lager.
- Schleiferei: oberschlächtiges Rad, Seiltrieb und Kammräder drehen zwei Schalen. Ein Drehkreuz trägt die Linsen von der Rutsche über Schleifen (wird matt) und Polieren (wird klar) zum Kipptablett, das sie durch die Luke in die Werkstatt rutschen lässt.
- Pumpwerk: Rad, Kurbel und Schubstange wippen den Balancier, zwei Kolbenpumpen heben im Wechsel trübes Grubenwasser aus dem Schacht in Kasten, Bottich und hohe Rinne; es klärt sich im Absetzbecken und läuft durch Rinne und Gully ab. Der Schacht hat einen gemauerten Kranz und braucht kein Loch im Gelände.
- Gemeinsame Teile: `glas.ts` (Schmelze, Glas, das erkaltet oder matt wird, Glasblase, Klappform, Schlauch, bunte Ware).
- **Wasserräder (Vorbild Schleiferei, laut Spieler das beste bisher):** `bucketWater` in `wasserbau.ts` lässt das Wasser waagrecht in den Schaufeln liegen, mit dem Rad sinken, über die Kante kippen und frei fallen. Das Rad braucht dafür einen Radboden hinter den Schaufeln. Kein Wasserband ums Rad legen. Ältere oberschlächtige Räder haben noch das Band.
- Trübes Wasser, das sich klärt: `settleMaterial` in `fliessen.ts`. Mündet eine Rinne in eine andere, lässt `open` in `drainChannel` die Wange dort weg. Randsteine und Pflaster nicht in den Gully laufen lassen.
- **Pflaster von weitem:** Der Erdhof schob sich durch seinen Tiefenversatz ab etwa 40 m vor flache Platten, betroffen waren alle Gebäude mit Pflaster. Der Versatz in `antike.ts` und `teile.ts` hängt jetzt nicht mehr vom Blickwinkel ab.

**Stand 6.5:** Kohlemine, Schwefelgrube und Hochofen sind fertig und vom Spieler freigegeben (24.12., 0.14.65). Alle Abläufe laufen in Schleife und hängen nur an der Zeit `t`:
- Kohlemine: Im runden Göpelhaus dreht sich die Seiltrommel, im Förderturm fahren zwei Kübel gegenläufig in einem echten Schacht. Oben kippt der volle Kübel, die Kohle rutscht über die Rutsche in den Karren, der durch das Tor ins Kohlenlager rollt. Dahinter ein Hang mit schwarzen Flözen.
- Schwefelgrube (Ofen nach Agricola): Vom Abbauplatz auf der Tonwand rutscht das Erz in einen Karren, der auf der Hochbahn reihum drei Tonkrüge beschickt (Deckel schwenken vorher weg). Der Schwefel läuft bernsteinfarben aus den Vorlagen in Rinne und Gießkasten, füllt auf dem Drehtisch eine Form nach der anderen und wird beim Weiterdrehen fest und gelb. Die Brote rutschen in den Karren zum Lager.
- Hochofen: Über die Gichtbrücke kippt der Karren Erz und Kohle oben hinein, das Wasserrad hebt zwei Blasebälge, unten fließt Eisen durch die Rinne ins Sandbett und erkaltet. Der Kran legt die Masseln auf den Wagen, der ins Eisenlager rollt.
- Löcher im Gelände: 13 von höchstens 14 belegt (`MAX_HOLES` in `boden.ts`, von 12 angehoben; Ladezeit am Rechner unverändert, rund 20 s mit Software-Grafik).
- Gemeinsames Teil: `tipBox` in `baustoff.ts` (Kippkasten auf einem kleinen Karren).

**Stand 6.6:** Salpetersiederei, Pulvermühle, Pulvermagazin, Kanonengießerei und Büchsenmacherei sind fertig und vom Spieler freigegeben (24.12., 0.14.66). Damit sind alle Grundgebäude der Renaissance gebaut. Alle Abläufe laufen in Schleife und hängen nur an der Zeit `t`:
- Salpetersiederei: Lauge läuft aus zwei Bottichen in den Kupferkessel, in der Pfanne wachsen Kristallnadeln, der Räumer schiebt sie auf den Wagen.
- Pulvermühle: Rundbau mit Kupferkuppel, oberschlächtiges Rad (`bucketWater`), zwei rollende Läufersteine, das Pulver rutscht ins Fass und fährt ins Packhaus. Kein offenes Feuer.
- Pulvermagazin: drei gewölbte Kammern (Papier, Bücher und Tinte; Pulverfässer; Schwefel und Salpeter) zeigen den Füllstand in fünf Stufen (`ownStock`).
- Kanonengießerei: Flammofen mit hohem Schornstein, stehende Form aus zwei Hälften, Kran mit Laufkatze, fertiges Geschütz im Hof.
- Büchsenmacherei: Bohrbank mit Schwungrad und Tritt, Läufe rollen durch zwei Luken heraus und hinein, offene Rüstkammer.
- Gemeinsame Teile: `kanone.ts` (Rohr, Lafette, Kugelstapel, Muskete). Keine neuen Löcher im Gelände.

(Die Gruppennummern gelten nur in dieser Datei und sind keine Plan-Phasen.)

**Noch nicht eingeplant**, weil ihr Knoten im Spiel fehlt: Belagerungswerkstatt `k_siege`, Kloster `s_monastery`, Apotheke `s_apothecary`, Pergamenterei `s_parchment`, Böttcherei `s_cooper` (E5), Brauerei `s_brewery`, Werft `r_shipyard` (E6). Sie bekommen ihr Modell, sobald sie ins Spiel kommen.

### Danach, noch in Phase 6.6
Ausbaustufen 2–6 (**307**, Einteilung unten), übrige Mauern und Turmtypen, Ufer und Mühlbach, Look je Epoche (Boden, Wege, Beleuchtung). Jede Ausbaustufe ist sichtbar mehr als die vorige.
#### Ausbaustufen 2–6: Einteilung (24.12.2026)
**Gezählt aus den Spieldaten:** Stufe T ist der eigene Knoten `<id>_t<T>` und kommt in der Epoche des Gebäudes + T − 1. Bis Epoche 6 sind das **307 Stufen an 106 Gebäuden**: 17 der Urzeit mit je 5, 20 der Jungsteinzeit mit je 4, 21 der Bronzezeit mit je 3, 31 der Antike mit je 2, 17 des Mittelalters mit je 1. Weitere 369 folgen in den Epochen 7–9 mit den Phasen 11.5 und 12.5, auch die ersten Stufen der Renaissance-Gebäude.
**Ohne Ausbaustufen** sind Wohnhaus, Wasserräder, Windmühle, Hammerwerk und die Wunder. Das **Wohnhaus wechselt sein Aussehen mit der Epoche** (Wunsch des Spielers, 24.12.; `wohnhaus-stufen.ts`, `staged(…, 'age')`), Epochen 7–10 folgen mit ihren Phasen. Das Hauptgebäude hat für jede Epoche schon ein eigenes Modell.

**Reihenfolge:** wie bei den Grundgebäuden, immer alle Stufen eines Gebäudes zusammen (eine Reihe), damit es dasselbe Gebäude bleibt. **24 Gruppen**, höchstens 16 Stufen je Gruppe.

**Fläche wächst mit (Regel des Spielers, 24.12.2026, zu A1.4):** Höhere Stufen und spätere Epochen wachsen auch in die Breite und Tiefe, nicht nur in die Höhe, sonst entsteht nur ein dünner Turm. Den größeren Platz auf der Karte (`size` und Abstände in `src/data/map.ts`) vor dem Bauen mitplanen. Technik seit A1.5: `grow` am Platz in `src/data/map.ts` gibt die Größe der höheren Stufen, `slotSize(slot, tier)` liest sie; der Test in `map.test.ts` prüft die Abstände auch für Stufe 6. Gilt für alle kommenden Gebäude; A1.4 bleibt wie freigegeben.

| Gruppe | Gebäude | Stufen |
|---|---|---|
| A1.1 ✅ | Lagerfeuer, Rathaus, Werkplatz | 15 |
| A1.2 ✅ | Kaserne, Schießhaus, Lager der Krieger | 15 |
| A1.3 ✅ | Holzlager, Steinlager, Schilflager | 15 |
| A1.4 ✅ | Werkzeuglager, Waffenkammer, Vorratsgrube | 15 |
| A1.5 ✅ | Jagdgrund, Sammelplatz, Schilfsammler | 15 |
| A1.6 ✅ | Steinsammler, Holzfällerplatz | 10 |
| A2.1 ✅ | Ahnenfeuer, Heilerhütte, Lagerhaus, Brunnen | 16 |
| A2.2 ✅ | Förster, Feld, Pferch, Fischer | 16 |
| A2.3 ✅ | Steinbruch, Lehmgrube, Steinmetz, Sägewerk | 16 |
| A2.4 ✅ | Köhlerei, Brennofen, Steinofen, Töpferei | 16 |
| A2.5 (gebaut, Freigabe offen) | Spitzenmacher, Rüstmacher, Seilerei, Gerberei | 16 |
| A3.1 | Schreiber, Bibliothek, Stall, Scheune | 12 |
| A3.2 | Schafhirte, Viehweide, Ochsenzucht, Hühnerhof, Flachsfeld | 15 |
| A3.3 | Kupfermine, Zinnmine, Metalllager, Schmelze, Gießerei | 15 |
| A3.4 | Weberei, Webstube, Bogenbauer, Pfeilmacher | 12 |
| A3.5 | Plattenwerk, Pökelei, Salzsiederei | 9 |
| A4.1 | Schrein, Tempel, Priesterhaus, Pilgerweg, Festplatz, Bildhauer | 12 |
| A4.2 | Lyzeum, Theater, Volksbildung, Wegebau, Wagnerei | 10 |
| A4.3 | Schmiede, Kriegsschmiede, Waffenschmiede, Zeugschmiede, Werkstatt | 10 |
| A4.4 | Eisenmine, Bleimine, Goldmine, Goldwäsche, Marmorbruch | 10 |
| A4.5 | Rennofen, Bleihütte, Münzprägung, Schatzkammer, Marmorlager, Steinschleiferei | 12 |
| A4.6 | Mühle, Bäckerei, Räucherei, Siederei | 8 |
| A5.1 | Gestüt, Schäferei, Haferfeld, Färbergarten, Walkmühle, Färberei, Zimmerei, Bogner | 8 |
| A5.2 | Stahlschmiede, Plattnerei, Stahllager, Glockengießerei, Sandgrube, Kalkofen, Mörtelmischer, Leimsiederei, Pechsiederei | 9 |

**So wächst ein Gebäude:**
- **Baustil:** Stufe T sieht aus wie die Epoche, in der sie kommt (Stufe 2 der Urzeit = Jungsteinzeit, Stufe 6 = Renaissance).
- **Dasselbe bleibt:** Aufbau und Wahrzeichen bleiben am selben Fleck und werden reicher (Lagerfeuer: Feuerkreis mit Spieß in der Mitte; Rathaus: Ratskreis vorn, Ahnenfigur rechts, Gesetzesstein links; Werkplatz: Drehmaschine links, Amboss in der Mitte, Feuer rechts).
- **Mehr:** Jede Stufe ist höher und fester gebaut als die vorige und von weitem an Dach und Umriss zu erkennen. Gewachsen wird nach oben, in die Breite und in die Tiefe; den Platz dafür vorher auf der Karte einplanen („Fläche wächst mit“). Die Arbeit wird moderner (Bohrer, Bogen-, Wipp-, Tretdrehbank).
- **Beim Aufwerten nie kleiner:** `levelScale(level, tier)` lässt spätere Stufen fast in voller Größe beginnen.

**Technik:** `stufen.ts` (`staged`, `stageModel`, `stageWork`), je Gebäude eine Datei `<gebaeude>-stufen.ts` mit einer Tabelle 2–6. Stufen bauen auf den gemeinsamen Teilen ihrer Epoche und den Teilen der Stufe 1 auf. Nur das Modell der aktuellen Stufe entsteht, die Karte zeigt also nicht mehr Gebäude als bisher. Grenzen je Stufe: nah unter 120.000 Dreiecke, fern unter 9.000 (Test `bau-stufen.test.ts`; neue Gebäude dort und in `arbeit.test.ts` eintragen; `key` = Name plus Stufe, das Grundgebäude heißt nie `name-2` bis `name-6`, sonst bleibt nach dem Ausbau das alte Modell stehen).
**Ladezeit:** 15 Stufen machen die Kartendatei 62 kB größer (27 kB gepackt), alle 307 wären rund 0,5 MB gepackt mehr. Seit A2.1 lädt die Karte die Stufen deshalb erst, wenn der Spielstand sie braucht: `stufen-laden.ts` holt je Epoche der Gebäude eine Datei (`e1-stufen.ts`, `e2-stufen.ts`), bis dahin steht das Grundgebäude. Eine neue Gruppe trägt ihre Reihen dort in `STAGES` ein, eine neue Epoche bekommt eine eigene Datei. Gemessen: Kartendatei 1,2 MB gepackt, dazu die Stufen der Epoche 1 mit 130 kB und der Epoche 2 mit 21 kB (gemeinsame Teile 38 kB).

**Regel (Spieler, 24.12.):** Keine Stufe wirkt wie ein Rückschritt, auch nicht beim Material. Nach Stein oder Marmor kommt kein Holzbau mehr.

**Stand A1.1:** Lagerfeuer, Rathaus und Werkplatz (Stufe 2–6) und das Wohnhaus der Epochen 2–6 sind fertig und vom Spieler freigegeben (24.12., 0.14.67). Lagerfeuer 5 und Werkplatz 5 sind nach seiner Rückmeldung aus Stein statt Holz neu gebaut (gotische Küchenhalle, Schmiede mit zwei Bögen). Wohnhaus: 2 rundes Lehmhaus, 3 Haus mit Dachterrasse, 4 verputztes Haus mit Säulenvorbau und Weinlaube, 5 Steinhaus mit Treppengiebel und Erker, 6 Stadthaus mit Loggia; überall Bank mit dem geschnitzten Mammut und eine Schaukel.

**Stand A1.2:** Kaserne, Schießhaus und Lager der Krieger (Stufe 2–6) sind fertig und vom Spieler freigegeben (24.12., 0.14.68). Kaserne: 2 Langhaus mit zwei Lehmtürmen, 3 Palast mit Hörnern, 4 Säulenhalle aus Marmor, 5 Burg mit Torhaus, 6 Festung mit Kuppeln; der Kampfring bleibt in der Mitte. Schießhaus: 2 Schützenhaus mit Ausguck, 3 bemalte Halle, 4 Säulenhalle, 5 Gildenhaus mit Vogelstange, 6 Schützenhaus aus Marmor und Ziegeln; die Tierziele links bleiben und sind auf jeder Stufe aus Stroh, weil dort Pfeile stecken (Rückmeldung des Spielers). Lager: 2 Rundhütten, 3 bemalte Häuser, 4 Marmorhäuser, 5 Türme, 6 Kuppelbauten; immer drei Häuser um das Feuer mit dem schwingenden Kessel. Gemeinsame Teile je Epoche: `krieger-stufen.ts`.

**Stand A1.3:** Holzlager, Steinlager und Schilflager (Stufe 2–6) sind fertig und vom Spieler freigegeben (24.12., 0.14.69). Holzlager: drei Felder mit Stämmen, Stangen und Scheiten, darüber ein Speicher, in den ein Kranbalken Bündel hebt und wieder herablässt (2 Langhaus, 3 Magazin mit roten Säulen, 4 Marmorhalle, 5 Steinhaus mit Rundtürmen, 6 Arsenal mit Kuppel). Steinlager: runder Hof mit fünf Kammern, ein Kran schwenkt einen Stein vom Wagen auf den Steinblock und zurück (2 Ringmauer mit Riesensteinen, 3 Rundbau mit Löwen, 4 Säulengang, 5 Burghof mit Tretradkran, 6 Bogenhof mit Kuppel). Schilflager: Halle voller Garben auf trockenem Sockel, davor wächst eine Matte am Webrahmen (2 Pfahlhaus, 3 Schilfhalle nach Uruk, 4 Speicher mit Säulen, 5 Zehntscheune, 6 Loggia mit Kuppel). Holz, Feldsteine und Schilf bleiben in jeder Stufe, was sie sind. **Regel (Spieler, 24.12.):** Mit jeder Stufe wächst auch der sichtbare Vorrat, nicht nur das Haus darum: Holz ab Stufe 3 und Schilf in Stufe 6 in zwei Geschossen, höhere Hallen, Steinkammern von Wand zu Wand gefüllt. Gilt für alle weiteren Lager. Regel für Lager: `stock: (k, fill)` in der Stufe setzt die Ware, ab Stufe 2 füllt das Lager seinen Platz ganz aus (vorher 86 %), sonst wäre es auf der Karte kaum höher als das erste.

**Stand A1.4:** Werkzeuglager, Waffenkammer und Vorratsgrube (Stufe 2–6) sind fertig und vom Spieler freigegeben (24.12., 0.14.70). Werkzeuglager: Werkzeugwand hinter offener Front, je Stufe eine Reihe mehr, davor Bogenbohrer (2, 3) oder Schleifstein mit Kurbel und Tritt (4–6); 2 Langhaus, 3 Galeriehaus mit roten Säulen, 4 Marmortempel, 5 Zunfthaus, 6 Loggia mit Kuppel. Waffenkammer: festes Haus mit Tor, Schilden an der Front und offenen Rüstböden, ein Kranbalken hebt ein Bündel Speere (6: ein Kanonenrohr) hinauf und herab, ab 3 schwingt das Tor auf und zu; 2 Langhaus mit Spitzpfählen, 3 Bau aus riesigen Blöcken, 4 Arsenal zwischen Marmortürmen, 5 Burg, 6 Zeughaus. Vorratsgrube: die Grube mit vier Fächern bleibt der Kern und wird weiter und voller, darüber wachsen Speicherböden (3–4 einer, 5–6 zwei), ein Drehkran setzt einen Korb vom Wagen auf den Stein am Grubenrand; 2 Rundbau unter Stroh, 3 rote Säulen mit Lehmkuppel, 4 Tholos, 5 achteckiger Kornturm, 6 Kuppelbau. Gemeinsames Teil neu: `trestle` in `lager-stufen.ts` (leeres Gestell für Lehnendes).

**Stand A1.5:** Jagdgrund, Sammelplatz und Schilfsammler (Stufe 2–6) sind fertig und vom Spieler freigegeben (24.12., 0.14.71). Es sind die ersten Gebäude, die mit der Stufe auch Fläche gewinnen (Platzgröße in m: Jagdgrund 10 → 12,5, Sammelplatz 8 → 10,5, Schilfsammler 6 → 11).
- Jagdgrund: Jagdhaus links, Wildkammer rechts, Fallgrube und Feuer in der Mitte, dahinter läuft ein Strohhirsch zwischen zwei Strohscheiben hin und her; Hochsitz als Turm.
- Sammelplatz: Garten mit Beeten, offene Obsthalle, Apfelbäume mit Korb am Seil, Bienenstand mit einem Korb mehr je Stufe, ab 3 Laubengang, ab 4 Brunnen und Turm.
- Schilfsammler: Kai (5,6 → 12,2 m) mit Bootshaus, Trockengestelle, Halle für die Ballen. Der Kahn fährt ins Schilf und kommt beladen zurück, der Kran hebt die Garben an Land.
- Baustil: 2 Lehm und Stroh, 3 rote Säulen, 4 Marmor, 5 Burgmauern mit Treppengiebeln, 6 Palazzo aus Marmor und Ziegeln.
- Schilf am Ufer (Rückmeldung des Spielers: „das Schilf fliegt“): Neben dem Bauplatz fällt die Karte zum Fluss ab. Halme dort mit `rootDepth` (`ufer.ts`) bis in den Boden verlängern und im Wind mit `sway` neigen statt den ganzen Gürtel zu drehen.
- Gemeinsame Teile neu: `haus-stufen.ts` (`house`, `tower`, `enclose`, `pier`, `way`, `roundPlaza`, `light` je Epoche), für alle weiteren Gruppen gedacht.
- Grenzen: Diese drei haben schon in Stufe 1 bis 189.000 Dreiecke von nah (Pflanzen). Ihre Stufen dürfen deshalb mehr als der Richtwert (nah höchstens 200.000, fern 16.500, je Gebäude in `bau-stufen.test.ts`). Auf einem echten Handy nicht gemessen.

**Stand A1.6:** Steinsammler und Holzfällerplatz (Stufe 2–6) sind fertig und vom Spieler freigegeben (24.12., 0.14.72). Platzgröße in m: Steinsammler 6 → 8,4, Holzfällerplatz 10 → 13,5. Beide zeigen einen geschlossenen Ablauf: Beim Holzfällerplatz rutscht ein Stamm durch die Holzrutsche, der Kran hebt ihn auf den Wagen, der fährt durch das Tor in die Holzhalle und kommt leer zurück. Beim Steinsammler laufen die Steine vom Steinberg in einen Wagen, der auf der schrägen Bahn hinunterfährt und unten auskippt; ab Stufe 4 fahren zwei Wagen gegengleich. Wiederverwendbar: der Kran aus `steinlager-stufen.ts` (`craneParts`, `craneHook`, `placed`) mit eigenem Zeitplan und eigener Last.

**Stand A2.1:** Ahnenfeuer, Heilerhütte, Lagerhaus und Brunnen (Stufe 2–5, Bronzezeit bis Renaissance) sind fertig und vom Spieler freigegeben (24.12., 0.14.73). Die Stufen eines Gebäudes aus Epoche 2 tragen den Baustil der Epoche Stufe + 1. Platzgröße in m (Stufe 1 → 5): Ahnenfeuer 3 → 4,2, Heilerhütte 5 → 7,5, Lagerhaus 6 → 7,2, Brunnen 2,8 → 5,2; mit `shift` am Platz rückt ein Gebäude beim Wachsen nach außen, damit zum Rathausplatz Abstand bleibt. Ahnenfeuer: 2 Steinkreis mit bemalten Stelen, 3 Säulenring aus Marmor, 4 gotischer Bogenring mit Totenleuchte, 5 Bogenring mit Galerie und Kuppelschrein. Heilerhütte: offener Krankensaal mit Betten, ein bis drei Kessel, Kräutergestell, Bienenkörbe und immer mehr Beete. Lagerhaus: fünf offene Kammern mit Füllstand (Holz, Krüge, Säcke, Ziegel, Steine); ein Kran hebt die Ware vom Wagen auf die Rampe, dort rollt sie auf Schienen in die Halle, und zurück. Brunnen: Welle, Seil und Eimer über dem Schacht, aus der Brüstung laufen Strahlen in ein Becken, der Überlauf fließt durch eine Rinne in den Gully.

**Stand A2.2:** Förster, Feld, Pferch und Fischer (Stufe 2–5, Bronzezeit bis Renaissance) sind fertig und vom Spieler freigegeben (24.12., 0.14.74). Platzgröße in m (Stufe 1 → 5): Förster 9 → 13, Feld 10 → 12,2, Pferch 11 → 13,6, Fischer 4,5 → 9. Förster: Baumschule mit immer mehr Jungbäumen und Beeten, Schöpfbaum mit Brunnenbecken, Forsthaus mit Turm und Winterhaus für die Kübelpflanzen. Feld: Weizen, Garben, Gemüse und grüne Saat, Wasserrinne mit Schöpfwerk, Dreschplatz unter Dach mit Kornreinigung, Scheune und Kornturm. Pferch: ein Futterwagen, der selbst die Raufe ist, fährt aus der Heuscheune zu den Futterplätzen; dazu Stall mit Boxen, Tränke in Stufen, Kletterberg und immer mehr Heuhaufen. Fischer: Kai mit Bootssteg, Senknetz am Ausleger, Fischbecken mit Quelle und Überlauf in den Fluss, Fischhalle und Trockengestelle. Gemeinsame Teile: `land-stufen.ts` (Ringmauer, Farben je Stil, Hin- und Herfahrt), Boote `kahn.ts`. Kieselsteine am Ufer nur bis kurz vor das Ende der Böschung legen (`reachOf` in `ufer.ts`), sonst schweben sie auf der echten Karte.

**Stand A2.3:** Steinbruch, Lehmgrube, Steinmetz und Sägewerk (Stufe 2–5, Bronzezeit bis Renaissance) sind fertig und vom Spieler freigegeben (24.12., 0.14.75). Platzgröße in m (Stufe 1 → 5): Lehmgrube 9,5 → 11,6, Steinmetz 4,5 → 7,4, Sägewerk 6 → 9,4. Der Steinbruch bleibt bei 11,5, weil rundherum alles belegt ist; dort wird die Grube selbst breiter und tiefer (3,5 → 4,9 m) und die Felswand höher. Steinbruch: Der Kran hebt gelöste Blöcke auf einen Wagen, den eine Winde auf der Schrägbahn aus der Grube zieht. Lehmgrube: Körbe am Kran, Mischbecken mit Rührwerk, Ziegelform und Wagen ins Trockenhaus. Steinmetz: Steinsäge mit Kurbelwelle, Drehbank für Säulen, Fuchs als Meisterstück (bemalter Pfeiler, Marmor, roter Stein, vergoldet). Sägewerk: Der Stamm rollt vom Wagen auf die Rollenbahn und kommt als Bretter aus dem Sägegatter; Antrieb Schwungstein, Tretrad, dann Wasserrad. Gemeinsame Teile: `grube-stufen.ts` (Schrägbahn, Winde, Beschläge je Epoche, Ladung auf dem Wagen `onCart`), `Shuttle.ground` in `land-stufen.ts` (Wagen fährt in eine Grube hinab).

**Regel aus der Rückmeldung zu A2.4 (25.12.):** Torpfeiler, Fahnenmast, Mauern und Ware stehen nebeneinander, nie ineinander (Mast: `besidePier`). Zwischen den Torpfeilern bleibt der Eingang frei, und der Weg führt bis zur Arbeit oder ins Haus (`way`, `ringWay`). Vor der Abgabe jeden Eingang aus Augenhöhe ansehen.

**Stand A2.4:** Köhlerei, Brennofen, Steinofen und Töpferei (Stufe 2–5, Bronzezeit bis Renaissance) sind fertig und vom Spieler freigegeben (25.12., 0.14.76). Platzgröße in m (Stufe 1 → 5): Köhlerei 4,5 → 8, Brennofen 4,5 → 6,7, Steinofen 3 → 6, Töpferei 4 → 6. Köhlerei: Ein Aufzug kippt Holz von oben in den Meiler, unten geht das Schiebetor auf, die Kohle rutscht in den Wagen, der ins Kohlenhaus fährt; dazu 1, 2, 2 und 3 kleinere Meiler. Brennofen: Der Wagen bringt rohe Ziegel aus der Halle in den Ofen, das Tor schließt, rot gebrannt kommen sie zurück. Steinofen: Teigkugeln rollen vom Trog auf das Blech, das Blech fährt in den Ofen, braune Brote rutschen in den Korb; ab Stufe 3 zwei Öfen im Wechsel. Töpferei: Ein Drehtisch führt jedes Gefäß über Presse, Scheibe, Pinsel, Trockenplatz und Brennhaube zum Kran an der Strohkiste. Gemeinsame Teile: `ofen-stufen.ts` (`kiln`, `mouth`, `gateFrame`, `gateParts`), `Shuttle.fold` in `land-stufen.ts` (Falttor, das den Blick auf den Wagen frei lässt).

**Stand A2.5:** Spitzenmacher, Rüstmacher, Seilerei und Gerberei (Stufe 2–5, Bronzezeit bis Renaissance) sind gebaut, die Freigabe des Spielers steht aus. Platzgröße in m (Stufe 1 → 5): Spitzenmacher 3,5 → 6, Rüstmacher 4 → 6,6, Seilerei 5 → 7,3, Gerberei 4,5 → 7. Spitzenmacher: Knollen rutschen aus dem Kasten auf ein Band, Hämmer schlagen sie zu, die Schleifwalze schärft sie, fertige Spitzen fallen in die Kiste. Rüstmacher: An einer Hängebahn wandern Panzer durch Esse, Bottich und Bürsten in die Truhe, aus Leder, Bronze oder Stahl je Epoche. Seilerei: Haken verdrehen drei Litzen, der Leitholzwagen fährt zurück und hinter ihm entsteht das Seil, dann zieht die Trommel es ein; ab Stufe 4 zwei Bahnen im Wechsel. Gerberei: Ein Hakenbalken hebt alle Häute zugleich, rückt sie ein Becken weiter und taucht sie ein (Kalk, Lohe, Farbe, ab Stufe 4 auch Spülwasser); rohe Rollen kommen links, fertiges Leder rollt sich rechts auf. Gemeinsame Teile: `werk-stufen.ts` (Holzgerüste, Schwungrad, Förderband, Steinbecken, Flüssigkeit mit Körper), `kitSwarm` in `stufen.ts` (viele gleiche bewegte Teile). Dazu stehen die Fahnenmasten bei Holzfällerplatz und Steinsammler jetzt frei; der Test prüft sie mit.

### Epochen 7–10
Gebaut wird erst nach der Inhalts-Phase, in Gruppen nach denselben Regeln. Die Gruppen legt die jeweilige Phase fest. Aufwendige Gebäude zuerst, Beschreibungen in `docs/prompts-aufwendig/`.

| Phase | Epochen | Aufwendige Gebäude | Schon fertig |
|---|---|---|---|
| 11.5 | 7–8 | Palast, Turm der Winde, Hauptgebäude Stufe 7–8 (**Haus und Grundfläche größer** als Stufe 6), **Dom Stufe 2** (größer, siehe Stand 6.2), Kathedrale Stufe 2 (dabei den Kathedralplatz **komplett rundum pflastern**, in Stufe 1 ist hinter dem Rundweg noch Wiese); dazu der **Stadtpark** (Kultur, E7, neu aus Phase 11) | Lokwerk, Kraftwerk (siehe oben) |
| 12.5 | 9 | Weltraumlift, Hauptgebäude Stufe 9; **Rechenzentrum neu** (Gemini) | Fusionsreaktor |
| 13.5 | 10 | Mystik-Effekte zuerst, dann Himmelspforte, Höllentor und die übrigen, Hauptgebäude Stufe 10, Kathedrale Stufe 3 | Manaquelle (siehe oben) |
