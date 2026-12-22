# Grafik-Liste (Gemini-Prüfung & vollständige Fassung)

> Nur eine Liste der Objekte. Wer die Gebäude baut und wann, steht in `docs/GEBAEUDE-BAU.md` (seit 22.12.2026: Claude).

> **Neue, bereinigte und ergänzte Liste** auf Basis der Spieldaten (`src/data/`), `scripts/ki-modelle/stil.ts`, `docs/REZEPTE.md` und `docs/Armee-Strategie Zeitalter der Baeume.md` (Stand: 12.12.2026).
> Die bestehende Datei `docs/GRAFIK-LISTE.md` wurde unverändert belassen; alle Korrekturen und Ergänzungen gegenüber ihr stehen kompakt in **Abschnitt 12**.

**Status-Legende:** `vorhanden` = im Spiel eingebaut · `geplant` = in `map.ts`, `docs/REZEPTE.md` oder `Armee-Strategie` vorgesehen · `⚠️` = Namens- oder Zuordnungsabweichung zwischen Karte (`map.ts`) und Spielknoten (`src/data/nodes/`), vor dem Modellbau prüfen.

## Übersicht

### A. Aktueller Kernbestand & fest eingeplante Karten-/Kampf-Assets (ohne Doppelzählungen)

| Gruppe | Anzahl | Details |
|---|---|---|
| Gebäude, Zonen, Wunder (einzigartige Modelle) | 206 | 121 vorhanden, 85 geplant; 188 fest, 18 beweglich (auf 212 Kartenplätzen) |
| Landschafts-Elemente (Gruppen) | 7 | Wald, Fluss, Brücke, Berge, Straßen/Gleise, Ley-Steine |
| Türme (vorhanden E1–E9) | 9 | 5 fest, 4 beweglich; in `gebaeude.json` |
| Mauern & Tore (10 Stufen × Mauerstück + Tor) | 20 | 10 Mauerstücke + 10 Tore |
| Mauer-Ausbauten (`wallDetails`) | 3 | Zinnen, Wachglocke, Ausbesserung/Gerüst |
| Fallen (vorhanden) | 4 | Gruben, Fußangeln, Pech, Minen |
| Bewegliche Teile | 18 | 14 Three.js-PBR (inkl. Schwanzhammer), 4 separate KI-Geschütze |
| Held (Grundfiguren je Klasse) | 2 | Nahkampf, Fernkampf |
| Armee-Einheiten (vorhanden E1–E9) | 22 | inkl. Streitwagen, Feldkanone, Panzer, Kampfdrohnen, Mechs |
| Miliz-Ränge (Abzeichen/Varianten) | 5 | Rekrut bis Hauptmann (m/w) |
| Gegner-Figuren (vorhanden, alle Epochen-Looks) | 105 | 89 eigene + 16 in Feindfarben von eigenen Einheiten wiederverwendbar |
| Bosse (E1–E10) | 10 | 1 je Epoche |
| Bewohner-Grundkörper (10 Epochen × m/w) | 20 | Kleidung je Epoche |
| Berufe (Werkzeuge / Requisiten) | 130 | 127 im Berufsbaum + 3 allgemein (Milizionär, Bauarbeiter, Träger) |
| Tiere (vorhanden, einzeln gezählt) | 10 | Hirsch, Wildschwein, Fische, Ziege, Schaf, Huhn, Schwein, Kuh, Ochse, Pferd |
| Zivil-/Logistik-Fahrzeuge (vorhanden) | 2 | Ochsenkarren (E3), Karren (E4) |
| **Zwischensumme Kern (3D)** | **573** | **einzigartige Posten** |

### B. Geplante Erweiterungen (v. a. Epoche 6–10 aus `REZEPTE.md` & `Armee-Strategie`)

| Gruppe | Anzahl | Details |
|---|---|---|
| Bauwerke aus REZEPTE.md ohne Kartenplatz (klären) | 8 | z. B. Hafen, Bahnhof, Reinigungsschrein |
| Geplante Türme (4 Magie E10 + 8 Spezial/Support E2–E9) | 12 | in `gebaeude.json` noch nicht enthalten |
| Fallen (geplant E10) | 1 | Fluchfalle |
| Armee-Einheiten (geplant E10) | 7 | Bannritter, Golem, Greifenreiter, Lichtmagier, Schattenhexer, Engel, Dämon |
| Gegner-Figuren (geplant E10 Magier/Kreaturen) | 9 | Hexe, Nekromant, Elementare, Schattenbestie usw. |
| Nicht-menschliche Arbeiter (geplant E9–E10) | 2 | Roboter (E9), Golem-Arbeiter (E10, evtl. Modellteilung) |
| Tiere (geplant) | 2 | Greif (E10), Spürhund (optional) |
| Zivil-/Logistik-/Aufklärungs-Fahrzeuge & Schiffe (geplant) | 8 | Kutsche, Segel-/Dampfschiff, Zug, Ballon, LKW, Logistikdrohne, Satellit/Rakete |
| **Zwischensumme Geplant (3D)** | **49** | **Phase 10–13 / noch klären** |

### C. Optionale Varianten & 2D-Grafiken

| Gruppe | Anzahl | Details |
|---|---|---|
| Gebäude-Ausbaustufen II & III (13 Kerngebäude × 2) | 26 | optional, `--mit-stufen` in KI-Pipeline |
| Held-Ausrüstungsvarianten (Waffen + Rüstungen + E10-Ausrichtung) | 33 | 10 Nahkampfwaffen, 10 Fernwaffen, 10 Rüstungen, 3 E10-Auren (Licht/Schatten/Bann) |
| Bewohner-Porträts 2D (10 Epochen × m/w) | 20 | optional für die Bewohnerkarte |
| Eigene 2D-Güter-Icons (statt Strich-SVGs) | 96 | optional, aktuell 71 SVGs in `src/ui/icons.tsx` |
| **Zwischensumme Optional / 2D** | **175** | **nach Bedarf** |

> **Kurzfassung:** **573** Kern-Posten + **49** geplante Erweiterungen = **622 3D-Asset-Posten gesamt** (zzgl. bis zu **175** optionaler Stufen-/Ausrüstungs-/2D-Grafiken). Bei den Gegnern können bis zu **16** Figuren eigene Armee-Modelle in Feindfarben nutzen.

## 1. Gebäude, Zonen und Wunder (Kartenplätze)

Insgesamt **206 einzigartige 3D-Modelle** auf **212 belegten Kartenplätzen** (abgeglichen mit `scripts/ki-modelle/gebaeude.json`: 206 Gebäude + 9 Türme = 215 Modelle).
Mehrfachplätze teilen sich ein Modell: **Wasserrad** (`waterwheel`, 4 Fluss-Plätze `f_wheel1–4`) und **Ley-Brunnen** (`leywell`, 4 Plätze `l_ley1–4`).
„beweglich“ = festen Grundkörper **ohne** das bewegliche Bauteil erzeugen (siehe Abschnitt 4).

### Epoche 1 Urzeit (19 Modelle)

| Name (Karte) | Modell-ID | Plätze | Status | Bauart | Hinweis / Spielname |
|---|---|---|---|---|---|
| Hauptgebäude | hall | k_hall | vorhanden | fest | Stufen I–III optional |
| Lagerfeuer | campfire | k_fire | vorhanden | fest | – |
| Wohnhaus | house | k_house1 | vorhanden | fest | Stufen I–III optional |
| Rathaus | b_townhall | k_townhall | vorhanden | fest | Stufen I–III optional |
| Kaserne | b_barracks | k_barracks | vorhanden | fest | Stufen I–III optional |
| Schießhaus | b_range | k_range | vorhanden | fest | – |
| Lager der Krieger | b_camp | k_camp | vorhanden | fest | ⚠️ Spielname: „Holzfällerlager“ (Karte & Prompt sagen noch „Lager der Krieger“!) |
| Steinlager | stonestore | s_stonestore | vorhanden | fest | – |
| Werkzeuglager | toolstore | s_toolstore | vorhanden | fest | Spielname: „Werkzeugkammer“ |
| Waffenkammer | armory_store | s_armorystore | vorhanden | fest | Spielname: „Zeughaus“ |
| Werkplatz | workbench | s_workbench | vorhanden | fest | – |
| Vorratsgrube | granary | s_granary | vorhanden | fest | Stufen I–III optional |
| Schilflager | reedstore | s_reedstore | vorhanden | fest | Spielname: „Schilfschuppen“ |
| Holzlager | woodstore | s_woodstore | vorhanden | fest | – |
| Steinsammler | stonecollector | r_stones | vorhanden | fest | – |
| Jagdgrund | hunter | r_hunt | vorhanden | fest | Spielname: „Jäger“ |
| Sammelplatz | gatherer | r_bushes | vorhanden | fest | Spielname: „Sammler“ |
| Schilfsammler | reedcutter | r_reeds | vorhanden | fest | – |
| Holzfällerplatz | lumberjack | r_lumber | vorhanden | fest | Spielname: „Holzfäller“ |

### Epoche 2 Jungsteinzeit (20 Modelle)

| Name (Karte) | Modell-ID | Plätze | Status | Bauart | Hinweis / Spielname |
|---|---|---|---|---|---|
| Ahnenfeuer | ancestorfire | k_ancestor | vorhanden | fest | – |
| Heilerhütte | b_hospital | k_hospital | vorhanden | fest | Spielname: „Krankenhaus“ |
| Lagerhaus | b_warehouse | s_warehouse | vorhanden | fest | Stufen I–III optional |
| Steinmetz | mason | s_mason | vorhanden | fest | – |
| Brennofen | brickkiln | s_brickkiln | vorhanden | fest | – |
| Töpferei | potworks | s_pottery | vorhanden | fest | – |
| Spitzenmacher | tipmaker | s_tipmaker | vorhanden | fest | – |
| Rüstmacher | armorer | s_armorer | vorhanden | fest | – |
| Brunnen | well | s_well | vorhanden | fest | – |
| Steinofen | oven | s_oven | vorhanden | fest | – |
| Gerberei | tannery | s_tannery | vorhanden | fest | – |
| Seilerei | ropery | s_ropery | vorhanden | fest | – |
| Köhlerei | charcoal | s_charcoal | vorhanden | fest | – |
| Sägewerk | sawmill | s_sawmill | vorhanden | fest | Stufen I–III optional |
| Steinbruch | quarry | r_quarry | vorhanden | fest | – |
| Lehmgrube | claypit | r_clay | vorhanden | fest | – |
| Feld | field | r_field | vorhanden | fest | – |
| Pferch | pen | r_pen | vorhanden | fest | – |
| Fischer | fisher | r_fish | vorhanden | fest | – |
| Förster | forester | r_forest | vorhanden | fest | – |

### Epoche 3 Bronzezeit (22 Modelle)

| Name (Karte) | Modell-ID | Plätze | Status | Bauart | Hinweis / Spielname |
|---|---|---|---|---|---|
| Schreiber | scribe | s_scribe | vorhanden | fest | – |
| Bibliothek | library | k_library | vorhanden | fest | Stufen I–III optional |
| Stall | b_stable | k_stable | vorhanden | fest | – |
| Metalllager | metalstore | s_metalstore | vorhanden | fest | – |
| Schmelze | smelter | s_smelter | vorhanden | fest | Stufen I–III optional |
| Gießerei | foundry | s_foundry | vorhanden | fest | – |
| Bogenbauer | bowyer | s_bowyer | vorhanden | fest | – |
| Pfeilmacher | fletcher | s_fletcher | vorhanden | fest | – |
| Pökelei | pickling | s_pickling | vorhanden | fest | – |
| Salzsiederei | saltworks | s_saltworks | vorhanden | fest | – |
| Scheune | barn | s_barn | vorhanden | fest | – |
| Weberei | weaver | s_weaver | vorhanden | fest | – |
| Webstube | linenweaver | s_linen | vorhanden | fest | – |
| Plattenwerk | platemill | s_platemill | vorhanden | fest | – |
| Leimsiederei | glueworks | s_glue | geplant | fest | – |
| Kupfermine | coppermine | r_copper | vorhanden | fest | – |
| Zinnmine | tinmine | r_tin | vorhanden | fest | – |
| Viehweide | cattle | r_cattle | vorhanden | fest | – |
| Hühnerhof | chickens | r_chickens | vorhanden | fest | – |
| Ochsenzucht | oxpasture | r_oxen | vorhanden | fest | – |
| Schafhirte | shepherd | r_pasture | vorhanden | fest | – |
| Flachsfeld | flaxfield | r_flax | vorhanden | fest | – |

### Epoche 4 Eisenzeit (34 Modelle)

| Name (Karte) | Modell-ID | Plätze | Status | Bauart | Hinweis / Spielname |
|---|---|---|---|---|---|
| Schrein | shrine | s_shrine | vorhanden | fest | – |
| Tempel | temple | k_temple | vorhanden | fest | Stufen I–III optional |
| Werkstatt | b_workshop | k_workshop | vorhanden | fest | – |
| Lyzeum | university | k_university | vorhanden | fest | – |
| Priesterhaus | priests | k_priests | vorhanden | fest | Spielname: „Priester“ |
| Pilgerweg | pilgrims | k_pilgrims | vorhanden | fest | – |
| Kriegsschmiede | b_smithy | k_smithy | vorhanden | fest | Spielname: „Schmiede“ |
| Marmorlager | marblestore | s_marblestore | vorhanden | fest | – |
| Steinschleiferei | polisher | s_polisher | vorhanden | fest | – |
| Theater | theater | s_theater | vorhanden | fest | – |
| Bildhauer | artists | s_artists | vorhanden | fest | – |
| Volksbildung | schools | s_schools | vorhanden | fest | – |
| Festplatz | festivals | s_festivals | vorhanden | fest | Spielname: „Festspiele“ |
| Bleihütte | leadsmelter | s_erz_res1 | vorhanden | fest | – |
| Schatzkammer | treasury | s_treasury | vorhanden | fest | – |
| Rennofen | bloomery | s_bloomery | vorhanden | fest | Stufen I–III optional |
| Schmiede | forge | s_forge | vorhanden | fest | Stufen I–III optional · Spielname: „Grobschmiede“ |
| Zeugschmiede | toolsmith | s_toolsmith | vorhanden | fest | – |
| Münzprägung | mint | s_mint | vorhanden | fest | – |
| Wagnerei | cartwright | s_cartwright | vorhanden | fest | – |
| Wegebau | roadworks | s_roads | vorhanden | fest | – |
| Waffenschmiede | weaponsmith | s_weaponsmith | vorhanden | fest | Spielname: „Waffenschmied“ |
| Mühle | mill | s_mill | vorhanden | beweglich (Wasserrad) | Stufen I–III optional |
| Bäckerei | bakery | s_bakery | vorhanden | fest | – |
| Siederei | potashworks | s_potash | vorhanden | fest | – |
| Räucherei | smokehouse | s_smokehouse | vorhanden | fest | – |
| Zimmerei | carpentry | s_carpentry | geplant | fest | – |
| Marmorbruch | marblequarry | r_marble | vorhanden | fest | – |
| Pyramide | w_pyramid | r_pyramid | vorhanden | fest | Spielname: „Pyramiden“ |
| Bleimine | leadmine | r_lead | vorhanden | fest | – |
| Eisenmine | ironmine | r_iron | vorhanden | fest | – |
| Goldwäsche | goldpan | r_goldpan | vorhanden | fest | – |
| Goldmine | goldmine | r_goldmine | vorhanden | fest | – |
| Wasserrad | waterwheel | 4× (f_wheel1, f_wheel2, f_wheel3, f_wheel4) | vorhanden | beweglich (Wasserrad) | 4 Plätze teilen sich 1 Modell |

### Epoche 5 Mittelalter (22 Modelle)

| Name (Karte) | Modell-ID | Plätze | Status | Bauart | Hinweis / Spielname |
|---|---|---|---|---|---|
| Belagerungswerkstatt | siegeworks | k_siege | geplant | fest | – |
| Kalkofen | limekiln | s_limekiln | geplant | fest | – |
| Mörtelmischer | mortarmixer | s_mortar | geplant | fest | – |
| Stahllager | steelstore | s_steelstore | vorhanden | fest | – |
| Glockengießerei | bellfoundry | s_bellfoundry | geplant | fest | – |
| Stahlschmiede | steelworks | s_steelworks | vorhanden | fest | Spielname: „Stahlhütte“ |
| Hammerwerk | hammerworks | s_hammer | geplant | beweglich (Wasserrad + Schwanzhammer) | – |
| Plattnerei | platery | s_plater | geplant | fest | – |
| Bogner | bowmaker | s_longbow | geplant | fest | – |
| Apotheke | apothecary | s_apothecary | geplant | fest | – |
| Walkmühle | fullingmill | s_fulling | geplant | beweglich (Wasserrad) | – |
| Färberei | dyeworks | s_dyeworks | geplant | fest | – |
| Pergamenterei | parchmentworks | s_parchment | geplant | fest | – |
| Kloster mit Skriptorium | monastery | s_monastery | geplant | fest | – |
| Pechsiederei | pitchworks | s_pitch | geplant | fest | – |
| Böttcherei | cooperage | s_cooper | geplant | fest | – |
| Kathedrale (Wunder) | w_cathedral | r_cathedral | vorhanden | fest | Spielname: „Kathedrale“ |
| Gestüt | stud | r_stud | geplant | fest | – |
| Haferfeld | oatfield | r_oats | geplant | fest | – |
| Schäferei | sheepfarm | r_sheep | geplant | fest | – |
| Färbergarten | dyegarden | r_dyegarden | geplant | fest | – |
| Windmühle | b_windmill | s_windmill | vorhanden | beweglich (Windmühlenflügel) | – |

### Epoche 6 Renaissance (18 Modelle)

| Name (Karte) | Modell-ID | Plätze | Status | Bauart | Hinweis / Spielname |
|---|---|---|---|---|---|
| Sternwarte | observatory | k_observatory | geplant | beweglich (Drehbare Sternwarten-Kuppel mit Fernrohr) | – |
| Glashütte | glassworks | s_glass | geplant | fest | – |
| Schleiferei | lensgrinder | s_lens | geplant | fest | – |
| Hochofen | blastfurnace | s_blastfurnace | vorhanden | beweglich (Gebläse-Wasserrad) | – |
| Pulvermagazin | magazinestore | s_magazine | vorhanden | fest | Spielname: „Magazin“ |
| Salpetersiederei | saltpeterworks | s_saltpeter | vorhanden | fest | – |
| Pulvermühle | powdermill | s_powdermill | vorhanden | fest | – |
| Kanonengießerei | cannonfoundry | s_cannonfoundry | geplant | fest | – |
| Büchsenmacherei | gunsmith | s_gunsmith | geplant | fest | – |
| Brauerei | brewery | s_brewery | geplant | fest | – |
| Druckerei | printer | s_printer | vorhanden | fest | – |
| Pumpwerk | pumpworks | s_pumpworks | geplant | beweglich (Balancier-Hebel & Pumpengestänge) | – |
| Papiermühle | papermill | s_papermill | vorhanden | beweglich (Wasserrad) | – |
| Tintenküche | inkworks | s_ink | geplant | fest | – |
| Kohlemine | coalpit | r_coal | vorhanden | beweglich (Förderturm-Seilscheibe) | Spielname: „Kohlenzeche“ |
| Dom (Wunder) | w_dome | r_dome | vorhanden | fest | Spielname: „Dom der Gelehrten“ |
| Schwefelgrube | sulfurpit | r_sulfur | geplant | fest | – |
| Werft | shipyard | r_shipyard | geplant | fest | – |

### Epoche 7 Industrialisierung (17 Modelle)

| Name (Karte) | Modell-ID | Plätze | Status | Bauart | Hinweis / Spielname |
|---|---|---|---|---|---|
| Förderband | conveyor | s_conveyor | vorhanden | fest | Spielname: „Förderbänder“ |
| Depot | depotstore | s_depotstore | vorhanden | fest | Spielname: „Fabriklager“ |
| Steinbrecher | gravelcrusher | r_gravel | geplant | fest | – |
| Zementwerk | cementworks | r_cement | geplant | beweglich (Drehrohrofen-Trommel) | – |
| Mischanlage | mixingplant | r_concrete | geplant | beweglich (Rotierende Mischtrommel) | – |
| Kokerei | cokery | r_coke | geplant | fest | – |
| Bessemer-Werk | bessemer | r_bessemer | geplant | fest | – |
| Walzwerk | rollingmill | r_rolling | geplant | fest | – |
| Palast (Wunder) | w_palace | r_palace | vorhanden | fest | ⚠️ Spielname: „Kristallpalast“ |
| Kessel | steamengine | r_steam | vorhanden | fest | Spielname: „Dampfmaschine“ |
| Maschinenbau | factory | r_factory | vorhanden | fest | Spielname: „Fabrik“ |
| Lokwerk | locoworks | r_locoworks | geplant | fest | – |
| Waffenfabrik | armsfactory | r_arms | geplant | fest | – |
| Munitionsfabrik | ammofactory | r_ammo | geplant | fest | – |
| Ballonhalle | balloonhall | r_balloon | geplant | fest | – |
| Konservenfabrik | cannery | r_cannery | geplant | fest | – |
| Chemiefabrik | chemfactory | r_chemfactory | geplant | fest | – |

### Epoche 8 Moderne (15 Modelle)

| Name (Karte) | Modell-ID | Plätze | Status | Bauart | Hinweis / Spielname |
|---|---|---|---|---|---|
| Drahtzieherei | wiredrawing | s_wire | geplant | fest | – |
| Kabelwerk | cableworks | s_cable | geplant | fest | – |
| Elektrowerk | electroworks | s_electro | geplant | fest | – |
| Elektronikwerk | electronicsworks | s_electronics | geplant | fest | – |
| Kühlhaus | coldstore | s_coldstore | geplant | fest | – |
| Tanklager | tankstore | s_tankstore | vorhanden | fest | – |
| Raffinerie | refinery | r_refinery | vorhanden | fest | – |
| Kraftwerk | powerplant | r_powerplant | vorhanden | fest | – |
| Motorenwerk | engineworks | r_engines | geplant | fest | – |
| Fahrzeugwerk | vehicleworks | r_vehicles | geplant | fest | – |
| Ölpumpe | oilrig | r_oilrig | vorhanden | beweglich (Pferdekopf-Pumpenarm) | Spielname: „Bohrturm“ |
| Turm der Winde (Wunder) | w_tower | r_tower | vorhanden | beweglich (Windturbinen-Rotor) | ⚠️ Spielname: „Stahlturm“ |
| Chemiewerk | chemworks | r_chemworks | geplant | fest | – |
| Pharmawerk | pharmaworks | r_pharma | geplant | fest | – |
| Reifenwerk | tireworks | r_tires | geplant | fest | – |

### Epoche 9 Zukunft (20 Modelle)

| Name (Karte) | Modell-ID | Plätze | Status | Bauart | Hinweis / Spielname |
|---|---|---|---|---|---|
| Optikwerk | opticsworks | s_optics | geplant | fest | – |
| Akkufabrik | batteryworks | s_battery | geplant | fest | – |
| Recyclinganlage | recycling | s_scrap | geplant | fest | – |
| Reinlager | cleanstore | s_cleanstore | vorhanden | fest | ⚠️ Spielname: „Reinraum“ |
| Treibstoffwerk | rocketfuel | s_rocketfuel | geplant | fest | – |
| Sandgrube | sandpit | r_sand | vorhanden | fest | – |
| Rechenzentrum | datacenter | r_datacenter | geplant | fest | – |
| KI-Labor | ailab | r_ailab | geplant | fest | – |
| Ethikrat | ethicscouncil | r_ethics | geplant | fest | – |
| Lithiummine | lithiummine | r_lithium | geplant | fest | – |
| Reinraum | siliconworks | r_siliconworks | vorhanden | fest | ⚠️ Spielname: „Siliziumwerk“ |
| Chipfabrik | chipfab | r_chipfab | vorhanden | fest | – |
| Roboterwerk | robotworks | r_robots | geplant | fest | – |
| Nanolabor | nanolab | r_nanolab | geplant | fest | – |
| Rüstungswerk | armorworks | r_armorworks | geplant | fest | – |
| Drohnenwerk | droneworks | r_drones | geplant | fest | – |
| Raketenwerk | rocketworks | r_rockets | geplant | fest | – |
| Weltraumlift (Wunder) | w_elevator | r_elevator | vorhanden | beweglich (Aufzugs-Kapsel (Climber) & Seil) | Spielname: „Weltraumlift“ |
| Solarwerk | solarworks | r_solar | geplant | fest | – |
| Fusionsreaktor | fusion | r_fusion | vorhanden | fest | – |

### Epoche 10 Magie & Glaube (19 Modelle)

| Name (Karte) | Modell-ID | Plätze | Status | Bauart | Hinweis / Spielname |
|---|---|---|---|---|---|
| Runenwerkstatt | runeworks | s_runes | geplant | beweglich (Schwebender Kristall-Obelisk) | – |
| Bannschmiede | banesmith | s_banesmith | geplant | fest | – |
| Kristallzüchterei | crystalfarm | s_crystal | geplant | fest | – |
| Kathedrale | sanctum | s_sanctum | geplant | fest | – |
| Alchemistenlabor | alchemylab | s_alchemy | geplant | fest | – |
| Schattenkessel | shadowcauldron | s_shadow | geplant | fest | – |
| Lichtkammer | lightchamber | s_lightchamber | geplant | fest | – |
| Akademie | academy | s_academy | geplant | fest | – |
| Ältestenrat | elderscouncil | s_elders | geplant | fest | – |
| Ritualkreis | ritualcircle | s_ritual | geplant | fest | – |
| Höllenschlund | hellmaw | s_hellmaw | geplant | fest | – |
| Ley-Brunnen | leywell | 4× (l_ley3, l_ley1, l_ley2, l_ley4) | geplant | beweglich (Kreisende Runen-Monolithen) | 4 Plätze teilen sich 1 Modell |
| Verfallsgrube | decaypit | s_decay | geplant | fest | – |
| Artefaktschmiede | artifactsmith | s_artifact | geplant | beweglich (Schwebender Goldring) | – |
| Golemwerk | golemworks | s_golem | geplant | fest | – |
| Manaquelle | manaspring | r_mana | geplant | fest | – |
| Höllentor (Wunder) | w_hellgate | r_hellgate | geplant | fest | – |
| Himmelspforte (Wunder) | w_heavengate | r_heavengate | geplant | fest | – |
| Kräutergarten | herbgarden | r_herbs | geplant | fest | – |

### 1b. Optionale Gebäude-Ausbaustufen I–III (`TIERED_BUILDING_IDS` in `stil.ts`)

Für zentrale Gebäude sind in `scripts/ki-modelle/stil.ts` optionale Stufen-Varianten I / II / III vorgesehen (je +2 zusätzliche Modelle neben der Grundstufe):

Hauptgebäude (`hall`), Wohnhaus (`house`), Rathaus (`b_townhall`), Kaserne (`b_barracks`), Lagerhaus (`b_warehouse`), Sägewerk (`sawmill`), Vorratsgrube (`granary`), Rennofen (`bloomery`), Schmiede (`forge`), Mühle (`mill`), Schmelze (`smelter`), Tempel (`temple`), Bibliothek (`library`).

### 1c. Weitere Bauwerke aus `docs/REZEPTE.md` ohne Kartenplatz (zur Klärung)

Diese Bauwerke stehen im Rezeptbuch, haben aber noch keinen festen Platz in `src/data/map.ts` (müssten bei Umsetzung einen Reserveplatz erhalten oder als Ausbau zählen):

| Bauwerk | Epoche | Herkunft / Funktion | Klärungsbedarf |
|---|---|---|---|
| Hafen / Kontor | 6 Renaissance | Fernhandel (Schiffe / Landroute), `docs/REZEPTE.md` | Reserveplatz am Fluss/Ufer prüfen |
| Wirtshaus | 6 Renaissance | Abnehmer für Bier (Zufriedenheit), `docs/REZEPTE.md` | Gebäude oder nur Ausbau klären |
| Bahnhof | 7 Industrialisierung | Logistik / Lokomotive (ersetzt 10 Träger), `docs/REZEPTE.md` | Reserveplatz an Bahn-Achse (0°/90°) prüfen |
| Schule (E7) | 7 Industrialisierung | Ausbildung mit Büchern (neben Volksbildung E4), `docs/REZEPTE.md` | Eigenes Gebäude oder Ausbau von `schools`? |
| Uhrturm | 7 Industrialisierung | Abnehmer für Zahnräder (+2 % Gebäude), `docs/REZEPTE.md` | Eigenes Modell oder Kern-Ausbau? |
| Solarpark | 9 Zukunft | Abnehmer für Solarpanels (neben Solarwerk), `docs/REZEPTE.md` | Eigenes Modell oder Teil von `solarworks`? |
| Universität (E9) | 9 Zukunft | Geschichtsstudium (Bücher + Daten; neben Lyzeum E4), `docs/REZEPTE.md` | Eigenes Gebäude oder Ausbau von `university`? |
| Reinigungsschrein | 10 Magie & Glaube | Baut Verderbnis ab (Segen + Licht-Essenz), `docs/REZEPTE.md` | Reserveplatz in Sektor Erz/Kern prüfen |

## 2. Landschaft

Kein Bauplatz, aber auf der Karte sichtbar – braucht eigenes Design. Quelle: `mapLandscape` in `src/data/map.ts`.

| Was | Wo | Modelle |
|---|---|---|
| Wald (Knoten „Wald“) | bis 260 Bäume im Sektor Holz, dichter oder lichter je nach Vorrat „Bäume“ | Baum-Modelle (2–3 Arten, als Instanzen), Baumstumpf, Setzling (Förster) |
| Wilde Bäume | verstreut rund um das Dorf | dieselben Baum-Modelle, dunkler |
| Fluss | im Westen, mit Ufer für Schilf, Fischer, Werft und Wasserräder | Wasser-Material, Uferböschung, Schilfbüschel |
| Brücke | wo Straßen den Fluss kreuzen | Holzbrücke; ab Epoche 4 Steinbrücke |
| Berge und Hänge | hinter den Minen im Osten | Felsen, Hangkulisse |
| Straßen & Gleise | auf den Sektorgrenzen, breite Torstraße im Süden | Erdweg; gepflastert ab Epoche 4, Bahngleise ab Epoche 7, Asphalt ab Epoche 8 |
| Ley-Steine | 4 Ley-Knoten, erst ab Epoche 10 | leuchtender Stein (Magie) |

## 3. Verteidigung: Türme, Mauern, Ausbauten und Fallen

### 3.1 Vorhandene Türme (9, in `gebaeude.json` enthalten)

| Name | Kennung | Epoche | Schadensart | Bauart |
|---|---|---|---|---|
| Holzturm | tw_wood | 1 Urzeit | Stich | fest |
| Bogenturm | tw_bow | 3 Bronzezeit | Stich | fest |
| Ballista | tw_ballista | 4 Eisenzeit | Stich | beweglich (Drehbare Balliste) |
| Feuerturm | tw_fire | 5 Mittelalter | Feuer | fest |
| Trebuchet | tw_trebuchet | 5 Mittelalter | Wucht | beweglich (Trebuchet-Gestell & Wurfarm) |
| Kanonenturm | tw_cannon | 6 Renaissance | Explosion | fest |
| Mörser | tw_mortar | 7 Industrialisierung | Explosion | beweglich (Drehbarer Mörser auf Lafette) |
| Elektroturm | tw_tesla | 8 Moderne | Elektro | fest |
| Laserturm | tw_laser | 9 Zukunft | Energie | beweglich (Drehbarer Laser-Kopf) |

### 3.2 Geplante Türme (Epoche 10 & weitere aus `Armee-Strategie` B.4 / `REZEPTE.md`)

**Magische Türme (Epoche 10 – Phase 13):**

| Turm | Epoche | Schadensart | Rolle / Quelle |
|---|---|---|---|
| Lichtturm / Kathedralturm | 10 Magie & Glaube | Helle Magie | Stark gegen Untote/Schatten, Heilung (`Armee-Strategie` B.4, `REZEPTE.md`) |
| Schattenobelisk | 10 Magie & Glaube | Dunkle Magie | Flüche / Rüstungssenkung, erzeugt Verderbnis (`Armee-Strategie` B.4) |
| Runenturm | 10 Magie & Glaube | Wechselnd (Rune) | Je nach eingesetzter Rune, Buff für Nachbartürme (`Armee-Strategie` B.4) |
| Bannturm | 10 Magie & Glaube | Anti-Magie | Entfernt Schilde/Illusionen/Flüche, stark gegen Konstrukte (`Armee-Strategie` B.4) |

**Weitere geplante Spezial- und Unterstützungstürme (E2–E9, prüfen welche umgesetzt werden):**

| Turm | Epoche | Schadensart / Rolle | Quelle |
|---|---|---|---|
| Schleuderturm | 2 Jungsteinzeit | Wucht | Früher Turm gegen gepanzertes Fußvolk (`Armee-Strategie` B.4) |
| Wachturm mit Fernrohr | 6 Renaissance | Unterstützung | Tarnerkennung im Umkreis (`Armee-Strategie` B.4, `REZEPTE.md`) |
| Maschinengewehrturm | 7 Industrialisierung | Stich (Dauerfeuer) | Gegen Infanterie & Schwärme (`Armee-Strategie` B.4, `REZEPTE.md`) |
| Rüstungsbrecher-Turm (Säure) | 7 Industrialisierung | Unterstützung | Senkt Gegner-Rüstung (`Armee-Strategie` B.4, `REZEPTE.md`) |
| Flakturm | 8 Moderne | Explosion (Anti-Air) | Spezialisiert auf Flieger (`Armee-Strategie` B.4, `REZEPTE.md`) |
| Frost- / Kühlturm | 8 Moderne | Unterstützung | Verlangsamt Gegner (`Armee-Strategie` B.4) |
| Radarturm | 8 Moderne | Unterstützung | Tarnerkennung + Aufklärung (`Armee-Strategie` B.4, `REZEPTE.md`) |
| Drohnenhangar | 9 Zukunft | Wechselnd | Startet Kampfdrohnen (`Armee-Strategie` B.4, `REZEPTE.md`) |

### 3.3 Mauern, Tore und Mauer-Ausbauten

| Stufe / Epoche | Kennung | Name im Spiel | Modelle |
|---|---|---|---|
| 1 Urzeit | palisade | Palisade | 1× Mauerstück + 1× Tor |
| 2 Jungsteinzeit | earth | Erdwall | 1× Mauerstück + 1× Tor |
| 3 Bronzezeit | stone | Steinmauer | 1× Mauerstück + 1× Tor |
| 4 Eisenzeit | castle | Burgmauer | 1× Mauerstück + 1× Tor |
| 5 Mittelalter | fortress | Festungsmauer | 1× Mauerstück + 1× Tor |
| 6 Renaissance | bastion | Bastion | 1× Mauerstück + 1× Tor |
| 7 Industrialisierung | star | Sternschanze | 1× Mauerstück + 1× Tor |
| 8 Moderne | bunker | Bunker | 1× Mauerstück + 1× Tor |
| 9 Zukunft | forcefield | Kraftfeld | 1× Mauerstück + 1× Tor |
| 10 Magie & Glaube | ward | Bannkreis | 1× Mauerstück + 1× Tor |

**Sichtbare Mauer-Ausbauten (`wallDetails` in `src/data/map.ts`, bereits im Spiel):**

| Ausbau | Knoten-ID | Detail-Kennung | Status |
|---|---|---|---|
| Zinnen | d_crenel | crenels | vorhanden |
| Wachglocke | d_bell | bell | vorhanden |
| Ausbesserung | d_repair | repair | vorhanden |

### 3.4 Fallen (25-m-Zone vor der Mauer)

| Falle | Kennung | Epoche | Status | Beschreibung |
|---|---|---|---|---|
| Gruben | trap_pits | 1 Urzeit | vorhanden | Verdeckte Gruben vor der Mauer: Gegner am Boden werden langsamer. |
| Fußangeln | trap_spikes | 1 Urzeit | vorhanden | Spitze Hölzer verletzen alle Gegner am Boden, die näher als 25 m kommen. |
| Pech | trap_pitch | 2 Jungsteinzeit | vorhanden | Brennendes Pech auf dem Boden – viel Schaden auf nahe Gegner. |
| Minen | trap_mines | 7 Industrialisierung | vorhanden | Sprengsätze im Boden. |
| Fluchfalle | trap_curse | 10 Magie & Glaube | geplant | Magische Falle mit Fluchrune (`docs/REZEPTE.md`, E10) |

## 4. Bewegliche Teile (eigene Modelle, Three.js animiert sie)

Diese Teile werden beim KI-Gebäudemodell bewusst **weggelassen** und separat gebaut bzw. in Three.js animiert.
*(Korrektur gegenüber `GRAFIK-LISTE.md`: `part_trip_hammer` für das Hammerwerk ergänzt, da `hammerworks` Wasserrad **und** Schwanzhammer braucht.)*

| Teil | Kennung | Herkunft | Angebaut an | Bewegung |
|---|---|---|---|---|
| Wasserrad | part_waterwheel | Three.js (Code) | mill, waterwheel, hammerworks, fullingmill, blastfurnace, papermill | Rotation um Seitenachse |
| Windmühlenflügel | part_windmill_sails | Three.js (Code) | b_windmill | Rotation der Flügelwelle |
| Windturbinen-Rotor | part_wind_turbine | Three.js (Code) | w_tower | Kontinuierliche Rotor-Drehung |
| Drehbare Sternwarten-Kuppel mit Fernrohr | part_observatory_dome | Three.js (Code) | observatory | Langsame 360°-Drehung (Y-Achse) |
| Förderturm-Seilscheibe | part_pulley_wheel | Three.js (Code) | coalpit | Rotation der Seilscheibe |
| Balancier-Hebel & Pumpengestänge | part_pump_beam | Three.js (Code) | pumpworks | Auf- und Ab-Wippen |
| Drehrohrofen-Trommel | part_rotary_kiln | Three.js (Code) | cementworks | Rotation um Längsachse |
| Rotierende Mischtrommel | part_mixer_drum | Three.js (Code) | mixingplant | Rotation um Trommelachse |
| Pferdekopf-Pumpenarm | part_pumpjack_beam | Three.js (Code) | oilrig | Auf- und Ab-Wippen |
| Aufzugs-Kapsel (Climber) & Seil | part_elevator_climber | Three.js (Code) | w_elevator | Auf- und Abfahrt entlang des Seils |
| Drehbare Balliste | part_ballista | KI-Modell (separat) | tw_ballista | Ausrichtung auf Ziel (Y-Achse) |
| Trebuchet-Gestell & Wurfarm | part_trebuchet | KI-Modell (separat) | tw_trebuchet | Drehung & Wurfarm-Schwung |
| Drehbarer Mörser auf Lafette | part_mortar | KI-Modell (separat) | tw_mortar | Ausrichtung auf Ziel (Y-Achse) |
| Drehbarer Laser-Kopf | part_laser_turret | KI-Modell (separat) | tw_laser | Drehung & Ausrichtung auf Ziel |
| Schwebender Kristall-Obelisk | part_floating_crystal | Three.js (Code) | runeworks | Schweben & langsame Rotation |
| Kreisende Runen-Monolithen | part_floating_monoliths | Three.js (Code) | leywell | Umkreisen & Schweben über Brunnenbecken |
| Schwebender Goldring | part_floating_ring | Three.js (Code) | artifactsmith | Rotation & Schweben über Kristall-Amboss |
| Schwanzhammer (Schmiedehammer) | part_trip_hammer | Three.js (Code) | hammerworks | Wippender Hammer-Schlag (angetrieben von Wasserrad-Welle) |

## 5. Held

Grundfiguren nach Klasse (optional je männlich/weiblich). Ab Epoche 10 kommt laut `Armee-Strategie` B.9 eine magische Ausrichtung (**Licht / Schatten / Bann**) hinzu.

| Klasse | Waffe / Schadensart | E10-Ausrichtung (geplant) |
|---|---|---|
| Held Nahkampf | Nahkampf, Hieb | Licht / Schatten / Bann (Aura & Waffe) |
| Held Fernkampf | Fernkampf, Stich | Licht / Schatten / Bann (Aura & Waffe) |

**Ausrüstungs-Stufen des Helden (Epoche 1–10, aus `src/data/nodes/hero.ts`):**

| Kategorie | Stufen (Epoche 1 → 10) |
|---|---|
| Nahkampfwaffe | Keule → Steinbeil → Bronzeschwert → Eisenklinge → Stahlschwert → Rapier → Säbel → Kampfmesser → Plasmaklinge → Runenklinge |
| Fernwaffe | Schleuder → Speerschleuder → Kurzbogen → Kompositbogen → Langbogen → Muskete → Büchse → Gewehr → Lasergewehr → Sternenbogen |
| Rüstung | Fellumhang → Lederwams → Bronzepanzer → Schuppenpanzer → Kettenhemd → Kürass → Uniform → Schutzweste → Energieschild → Segensrüstung |
| Schmuck | Knochenkette → Muschelkette → Bronzereif → Goldamulett → Siegelring → Taschenuhr → Orden → Funkgerät → Neuralchip → Heiliges Amulett |

## 6. Armee-Einheiten und Miliz

### 6.1 Vorhandene Einheiten (Epoche 1–9)

| Einheit | Kennung | Epoche | Gebäude | Klasse | Schadensart |
|---|---|---|---|---|---|
| Keulenkrieger | club | 1 Urzeit | Kaserne | Fußvolk | Wucht |
| Schleuderer | sling | 1 Urzeit | Schießhaus | Fernkämpfer | Wucht |
| Speerträger | spear | 2 Jungsteinzeit | Kaserne | Lanzenträger | Stich |
| Bogenschützen | archer | 3 Bronzezeit | Schießhaus | Fernkämpfer | Stich |
| Streitwagen | scout | 3 Bronzezeit | Stall | Reiter | Stich |
| Schwertkämpfer | sword | 4 Eisenzeit | Kaserne | Fußvolk | Hieb |
| Reiter | rider | 4 Eisenzeit | Stall | Reiter | Hieb |
| Pikenier | pike | 5 Mittelalter | Kaserne | Lanzenträger | Stich |
| Armbrustschützen | xbow | 5 Mittelalter | Schießhaus | Fernkämpfer | Stich |
| Ritter | knight | 5 Mittelalter | Stall | Reiter | Hieb |
| Hellebardier | halberd | 6 Renaissance | Kaserne | Fußvolk | Hieb |
| Musketiere | musket | 6 Renaissance | Schießhaus | Fernkämpfer | Stich |
| Kürassiere | cuirassier | 6 Renaissance | Stall | Reiter | Stich |
| Feldkanonen | cannon | 6 Renaissance | Werkstatt | Belagerung | Explosion |
| Infanterie | infantry | 7 Industrialisierung | Kaserne | Fußvolk | Stich |
| Scharfschützen | rifle | 7 Industrialisierung | Schießhaus | Fernkämpfer | Stich |
| Sturmtruppe | soldier | 8 Moderne | Kaserne | Fußvolk | Explosion |
| MG-Schützen | sniper | 8 Moderne | Schießhaus | Fernkämpfer | Stich |
| Panzer | tank | 8 Moderne | Werkstatt | Reiter | Explosion |
| Exo-Soldaten | exo | 9 Zukunft | Kaserne | Fußvolk | Energie |
| Kampfdrohnen | drone | 9 Zukunft | Schießhaus | Belagerung | Explosion |
| Mechs | mech | 9 Zukunft | Werkstatt | Reiter | Energie |

### 6.2 Geplante Armee-Einheiten Epoche 10 (Phase 13)

| Einheit | Gebäude / Herkunft | Klasse | Schadensart | Quelle |
|---|---|---|---|---|
| Bannritter | Bannschmiede / Kaserne | Fußvolk | Anti-Magie | Kaltes Eisen (`Armee-Strategie` B.3, `REZEPTE.md`) |
| Golem-Wächter | Golemwerk | Lanzenträger / Konstrukt | Wucht | Golem-Kern + Stahlbeton; auch als Arbeiter nutzbar (`REZEPTE.md`) |
| Greifenreiter | Stall / Bestienbändiger | Reiter / Flieger | Stich / Hieb | Gezähmte Greifen (`Armee-Strategie` B.3, `SPIELDESIGN.md`) |
| Lichtmagier | Lichtkammer | Fernkämpfer | Helle Magie | Lichtstab + Licht-Essenz (`Armee-Strategie` B.3, `REZEPTE.md`) |
| Schattenhexer | Schattenkessel | Fernkämpfer | Dunkle Magie | Schattenstab + Schatten-Essenz (`Armee-Strategie` B.3, `REZEPTE.md`) |
| Engel | Kathedrale | Flieger / Göttlich | Helle Magie | Göttliche Einheit aus Segen + Licht-Essenz (`REZEPTE.md`) |
| Dämon | Höllenschlund | Fußvolk / Satanisch | Dunkle Magie | Satanische Einheit aus Schatten-Essenz + Verfall (`REZEPTE.md`) |

### 6.3 Miliz (Bürgerwehr)

Bewohner mit einfacher Bewaffnung, je Epoche besser ausgerüstet. Ränge (Abzeichen/Kleidung unterscheiden): Rekrut/Rekrutin, Wache, Veteran/Veteranin, Feldwebel/Feldwebelin, Hauptmann/Hauptfrau.

## 7. Gegner und Bosse

### 7.1 Vorhandene Gegner-Figuren (`src/data/combat.ts`)

Gegner-Arten ziehen mit jeder Epoche unter neuem Namen und Aussehen mit. Die Spalte **Eigenschaften** unterscheidet gleichnamige Typen (z. B. `Panzergrenadiere` als `armored` vs. `shieldwall` mit Schild). Wo ein Gegner einer eigenen Einheit entspricht, kann das Modell in Feindfarben wiederverwendet werden.

| Gegner | Art (Kennung) | Epochen | Klasse | Rüstung | Eigenschaften | Modell-Hinweis |
|---|---|---|---|---|---|---|
| Plünderer | normal | 1 | Fußvolk | keine | – | eigenes Modell |
| Räuber | normal | 2 | Fußvolk | keine | – | eigenes Modell |
| Krieger | normal | 3 | Fußvolk | keine | – | eigenes Modell |
| Legionär | normal | 4 | Fußvolk | keine | – | eigenes Modell |
| Fußknecht | normal | 5 | Fußvolk | keine | – | eigenes Modell |
| Landsknecht | normal | 6 | Fußvolk | keine | – | eigenes Modell |
| Infanterist | normal | 7 | Fußvolk | keine | – | wie eigene Einheit „Infanterie“ (Feindfarben) |
| Soldat | normal | 8 | Fußvolk | keine | – | eigenes Modell |
| Kampfdroide | normal | 9 | Fußvolk | keine | – | eigenes Modell |
| Untoter | normal | 10 | Fußvolk | keine | – | eigenes Modell |
| Steinwerfer | thrower | 1 | Fernkämpfer | keine | – | eigenes Modell |
| Schleuderer | thrower | 2 | Fernkämpfer | keine | – | wie eigene Einheit „Schleuderer“ (Feindfarben) |
| Bogenschützen | thrower | 3–4 | Fernkämpfer | Leder | – | wie eigene Einheit „Bogenschützen“ (Feindfarben) |
| Armbrustschützen | thrower | 5 | Fernkämpfer | Kette | – | wie eigene Einheit „Armbrustschützen“ (Feindfarben) |
| Musketiere | thrower | 6 | Fernkämpfer | Leder | – | wie eigene Einheit „Musketiere“ (Feindfarben) |
| Schützen | thrower | 7 | Fernkämpfer | Leder | – | eigenes Modell |
| MG-Schützen | thrower | 8 | Fernkämpfer | Kette | – | wie eigene Einheit „MG-Schützen“ (Feindfarben) |
| Lasergewehre | thrower | 9 | Fernkämpfer | Kette | – | eigenes Modell |
| Schattenschützen | thrower | 10 | Fernkämpfer | Kette | – | eigenes Modell |
| Wolfsrudel | fast | 1–2 | Reiter | keine | – | eigenes Modell |
| Speerjäger | spearman | 2 | Lanzenträger | keine | – | eigenes Modell |
| Bronze-Speerträger | spearman | 3 | Lanzenträger | Leder | – | eigenes Modell |
| Speerwall | spearman | 4 | Lanzenträger | Leder | – | eigenes Modell |
| Pikeniere | spearman | 5–6 | Lanzenträger | Kette | – | wie eigene Einheit „Pikenier“ (Feindfarben) |
| Bajonett-Trupp | spearman | 7 | Lanzenträger | Leder | – | eigenes Modell |
| Panzerabwehr | spearman | 8 | Lanzenträger | Leder | – | eigenes Modell |
| Anti-Mech-Trupp | spearman | 9 | Lanzenträger | Kette | – | eigenes Modell |
| Knochenlanzer | spearman | 10 | Lanzenträger | Kette | – | eigenes Modell |
| Krieger mit Lederschild | armored | 2 | Fußvolk | Leder | – | eigenes Modell |
| Bronzekrieger | armored | 3 | Fußvolk | Kette | – | eigenes Modell |
| Schwertkämpfer | armored | 4 | Fußvolk | Kette | – | wie eigene Einheit „Schwertkämpfer“ (Feindfarben) |
| Ritter zu Fuß | armored | 5 | Fußvolk | Platte | – | eigenes Modell |
| Hellebardiere | armored | 6 | Fußvolk | Platte | – | wie eigene Einheit „Hellebardier“ (Feindfarben) |
| Grenadiere | armored | 7 | Fußvolk | Kette | – | eigenes Modell |
| Panzergrenadiere | armored | 8 | Fußvolk | Kette | – | eigenes Modell |
| Exo-Krieger | armored | 9 | Fußvolk | Platte | – | eigenes Modell |
| Todesritter | armored | 10 | Fußvolk | Platte | – | eigenes Modell |
| Streitwagen | chariot | 3 | Reiter | Leder | – | wie eigene Einheit „Streitwagen“ (Feindfarben) |
| Reiter | chariot | 4 | Reiter | Leder | – | wie eigene Einheit „Reiter“ (Feindfarben) |
| Reisige | chariot | 5 | Reiter | Kette | – | eigenes Modell |
| Dragoner | chariot | 6 | Reiter | Kette | – | eigenes Modell |
| Kavallerie | chariot | 7 | Reiter | Leder | – | eigenes Modell |
| Spähpanzer | chariot | 8 | Reiter | Stahl | – | eigenes Modell |
| Schwebegleiter | chariot | 9 | Reiter | Stahl | – | eigenes Modell |
| Schattenreiter | chariot | 10 | Reiter | Leder | – | eigenes Modell |
| Krähenschwarm | flying | 3 | Flieger | keine | – | eigenes Modell |
| Kriegsadler | flying | 4 | Flieger | keine | – | eigenes Modell |
| Falkner | flying | 5 | Flieger | keine | – | eigenes Modell |
| Brieftauben-Spione | flying | 6 | Flieger | keine | – | eigenes Modell |
| Doppeldecker | flying | 7 | Flieger | keine | – | eigenes Modell |
| Jäger | flying | 8 | Flieger | keine | – | eigenes Modell |
| Drohnen | flying | 9 | Flieger | keine | – | wie eigene Einheit „Kampfdrohnen“ (Feindfarben) |
| Harpyien | flying | 10 | Flieger | keine | – | eigenes Modell |
| Schildwall | shieldwall | 4–7 | Fußvolk | Kette | Schild | eigenes Modell |
| Panzergrenadiere | shieldwall | 8 | Fußvolk | Kette | Schild | eigenes Modell |
| Schildtrupp | shieldwall | 9 | Fußvolk | Kette | Schild | eigenes Modell |
| Knochenwall | shieldwall | 10 | Fußvolk | Kette | Schild | eigenes Modell |
| Ramme | ram | 4 | Belagerung | Holz | – | eigenes Modell |
| Belagerungsturm | ram | 5 | Belagerung | Holz | – | eigenes Modell |
| Belagerungskanone | ram | 6 | Belagerung | Holz | – | eigenes Modell |
| Feldartillerie | ram | 7 | Belagerung | Holz | – | eigenes Modell |
| Sturmgeschütz | ram | 8 | Belagerung | Stahl | – | eigenes Modell |
| Belagerungsmech | ram | 9 | Belagerung | Stahl | – | eigenes Modell |
| Knochenramme | ram | 10 | Belagerung | Holz | – | eigenes Modell |
| Ritter | knight | 5 | Reiter | Platte | – | wie eigene Einheit „Ritter“ (Feindfarben) |
| Kürassiere | knight | 6–8 | Reiter | Platte | – | wie eigene Einheit „Kürassiere“ (Feindfarben) |
| Mech-Reiter | knight | 9 | Reiter | Platte | – | eigenes Modell |
| Todesreiter | knight | 10 | Reiter | Platte | – | eigenes Modell |
| Söldner mit nassen Fellen | wetfur | 5–6 | Fußvolk | Leder | feuerfest | eigenes Modell |
| Feuerwehr-Trupp | wetfur | 7 | Fußvolk | Leder | feuerfest | eigenes Modell |
| Brandschutz-Trupp | wetfur | 8 | Fußvolk | Leder | feuerfest | eigenes Modell |
| Hitzeschild-Trupp | wetfur | 9 | Fußvolk | Leder | feuerfest | eigenes Modell |
| Flammenwandler | wetfur | 10 | Fußvolk | Leder | feuerfest | eigenes Modell |
| Kundschafter | camo | 6 | Fußvolk | Leder | getarnt | eigenes Modell |
| Saboteure | camo | 7 | Fußvolk | Leder | getarnt | eigenes Modell |
| Kommandos | camo | 8 | Fußvolk | Leder | getarnt | eigenes Modell |
| Tarnkappen-Trupp | camo | 9 | Fußvolk | Leder | getarnt | eigenes Modell |
| Schatten | camo | 10 | Fußvolk | Leder | getarnt | eigenes Modell |
| Feldscher-Trupp | medic | 6 | Fußvolk | Kette | Regeneration | eigenes Modell |
| Sanitäter | medic | 7–8 | Fußvolk | Kette | Regeneration | eigenes Modell |
| Nanoheiler | medic | 9 | Fußvolk | Kette | Regeneration | eigenes Modell |
| Untote | medic | 10 | Fußvolk | Kette | Regeneration | eigenes Modell |
| Mob | mob | 7 | Fußvolk | keine | Schwarm | eigenes Modell |
| Aufständische | mob | 8 | Fußvolk | keine | Schwarm | eigenes Modell |
| Schwarmdrohnen | mob | 9 | Fußvolk | keine | Schwarm | eigenes Modell |
| Ghule | mob | 10 | Fußvolk | keine | Schwarm | eigenes Modell |
| Sappeure | sapper | 7 | Fußvolk | Leder | Zerfall | eigenes Modell |
| Pioniere | sapper | 8 | Fußvolk | Leder | Zerfall | eigenes Modell |
| Teilungsdroiden | sapper | 9 | Fußvolk | Leder | Zerfall | eigenes Modell |
| Schleimer | sapper | 10 | Fußvolk | Leder | Zerfall | eigenes Modell |
| Ballon | balloon | 7 | Flieger | Holz | – | eigenes Modell |
| Zeppelin | balloon | 8 | Flieger | Holz | – | eigenes Modell |
| Lastendrohne | balloon | 9 | Flieger | Holz | – | eigenes Modell |
| Gespensterballon | balloon | 10 | Flieger | Holz | – | eigenes Modell |
| Panzer | tank | 8 | Belagerung | Stahl | – | wie eigene Einheit „Panzer“ (Feindfarben) |
| Schwebepanzer | tank | 9 | Belagerung | Stahl | – | eigenes Modell |
| Knochenkoloss | tank | 10 | Belagerung | Stahl | – | eigenes Modell |
| Bomber | bomber | 8 | Flieger | Platte | – | eigenes Modell |
| Tarnbomber | bomber | 9 | Flieger | Platte | – | eigenes Modell |
| Gargoyles | bomber | 10 | Flieger | Platte | – | eigenes Modell |
| Mech | mech | 9 | Belagerung | Schild-Generator | EMP-geschützt | wie eigene Einheit „Mechs“ (Feindfarben) |
| Eisengolem | mech | 10 | Belagerung | Schild-Generator | EMP-geschützt | eigenes Modell |
| Schilddrohne | shielddrone | 9 | Flieger | Schild-Generator | – | eigenes Modell |
| Irrlicht | shielddrone | 10 | Flieger | Schild-Generator | – | eigenes Modell |
| Skelettkrieger | undead | 10 | Fußvolk | keine | Regeneration | eigenes Modell |

### 7.2 Geplante Gegner Epoche 10 (Magier & Kreaturen aus `Armee-Strategie` B.8)

In `src/data/combat.ts` ist Epoche 10 aktuell nur mit Platzhalter (`Skelettkrieger`) angelegt. *(Golem ist bereits als „Eisengolem“ unter `mech` in 7.1 enthalten.)*

| Gegner | Seite | Wirkung / Quelle |
|---|---|---|
| Hexe | dunkel | Verflucht Türme (−30 % Feuerrate), `Armee-Strategie` B.8 |
| Nekromant | dunkel | Belebt gefallene Gegner wieder, `Armee-Strategie` B.8 |
| Schattenbestie | dunkel | Immun gegen Dunkle Magie, schnell, `Armee-Strategie` B.8 |
| Illusionist | neutral | Erzeugt Trugbilder / täuscht Aufklärung, `Armee-Strategie` B.8 |
| Beschwörer | neutral | Ruft während der Welle neue Kreaturen, `Armee-Strategie` B.8 |
| Feuerelementar | neutral | Immun gegen Feuer, `Armee-Strategie` B.8 |
| Eiselementar | neutral | Immun gegen Eis/Verlangsamung, `Armee-Strategie` B.8 |
| Blitzelementar | neutral | Immun gegen Elektro, `Armee-Strategie` B.8 |
| Gefallener Lichtpriester | hell (verdorben) | Heilt Gegner, immun gegen Helle Magie, `Armee-Strategie` B.8 |

### 7.3 Bosse (jede 10. Welle, einer je Epoche)

| Epoche | Boss |
|---|---|
| 1 Urzeit | Höhlenbär |
| 2 Jungsteinzeit | Häuptling |
| 3 Bronzezeit | Kriegsherr |
| 4 Eisenzeit | Eisenkönig |
| 5 Mittelalter | Schwarzer Ritter |
| 6 Renaissance | Kanonenmeister |
| 7 Industrialisierung | Panzerzug |
| 8 Moderne | Kampfpanzer |
| 9 Zukunft | Titan |
| 10 Magie & Glaube | Erzdämon |

## 8. Bewohner, Berufe und nicht-menschliche Arbeiter

Bewohner laufen im Dorf herum und haben eine Bewohnerkarte. Mindestens: **20 Grundkörper** (10 Epochen × männlich/weiblich); der Beruf zeigt sich an Werkzeug/Requisite.

| Epoche | Anzahl | Berufe (männlich / weiblich) |
|---|---|---|
| 1 Urzeit | 3 | Holzfäller/Holzfällerin, Jäger/Jägerin, Sammler/Sammlerin |
| 2 Jungsteinzeit | 9 | Förster/Försterin, Köhler/Köhlerin, Steinmetz/Steinmetzin, Gerber/Gerberin, Viehhalter/Viehhalterin, Schamane/Schamanin, Bauer/Bäuerin, Heiler/Heilerin, Erzähler/Erzählerin |
| 3 Bronzezeit | 12 | Holzhandwerker/Holzhandwerkerin, Schmelzer/Schmelzerin, Töpfer/Töpferin, Bergmann/Bergfrau, Sattler/Sattlerin, Ochsenhirte/Ochsenhirtin, Wahrsager/Wahrsagerin, Ackermann/Ackerfrau, Weber/Weberin, Salzsieder/Salzsiederin, Kräuterkundiger/Kräuterkundige, Schreiber/Schreiberin |
| 4 Eisenzeit | 14 | Wagner/Wagnerin, Mühlenbauer/Mühlenbauerin, Eisenhüttenmann/Eisenhüttenfrau, Schmied/Schmiedin, Baumeister/Baumeisterin, Steiger/Steigerin, Fuhrmann/Fuhrfrau, Viehzüchter/Viehzüchterin, Orakelpriester/Orakelpriesterin, Müller/Müllerin, Tuchmacher/Tuchmacherin, Räucherer/Räuchererin, Bader/Baderin, Lehrer/Lehrerin |
| 5 Mittelalter | 15 | Zimmermann/Zimmerin, Bogner/Bognerin, Stahlschmied/Stahlschmiedin, Waffenschmied/Waffenschmiedin, Plattner/Plattnerin, Steinmetzmeister/Steinmetzmeisterin, Bergmeister/Bergmeisterin, Pferdezüchter/Pferdezüchterin, Schafhirte/Schafhirtin, Astrologe/Astrologin, Bäcker/Bäckerin, Färber/Färberin, Vorratsmeister/Vorratsmeisterin, Apotheker/Apothekerin, Mönch/Nonne |
| 6 Renaissance | 15 | Schiffbauer/Schiffbauerin, Papiermacher/Papiermacherin, Kanonengießer/Kanonengießerin, Büchsenmacher/Büchsenmacherin, Glasbläser/Glasbläserin, Kohlebergmann/Kohlebergfrau, Kutscher/Kutscherin, Tierzüchter/Tierzüchterin, Salpetersieder/Salpetersiederin, Okkultist/Okkultistin, Brauer/Brauerin, Pulvermacher/Pulvermacherin, Arzt/Ärztin, Drucker/Druckerin, Prediger/Predigerin |
| 7 Industrialisierung | 15 | Sägewerker/Sägewerkerin, Heizer/Heizerin, Maschinenbauer/Maschinenbauerin, Hüttenmann/Hüttenfrau, Waffenfabrikant/Waffenfabrikantin, Ingenieur/Ingenieurin, Bergbauingenieur/Bergbauingenieurin, Lokführer/Lokführerin, Viehwirt/Viehwirtin, Chemiearbeiter/Chemiearbeiterin, Spiritist/Spiritistin, Konservenmeister/Konservenmeisterin, Chirurg/Chirurgin, Wissenschaftler/Wissenschaftlerin, Pfarrer/Pfarrerin |
| 8 Moderne | 14 | Holzchemiker/Holzchemikerin, Kraftwerker/Kraftwerkerin, Elektriker/Elektrikerin, Techniker/Technikerin, Waffentechniker/Waffentechnikerin, Ölarbeiter/Ölarbeiterin, Mechaniker/Mechanikerin, Tierarzt/Tierärztin, Chemiker/Chemikerin, Psychologe/Psychologin, Agrartechniker/Agrartechnikerin, Pharmazeut/Pharmazeutin, Professor/Professorin, Seelsorger/Seelsorgerin |
| 9 Zukunft | 15 | Bio-Ingenieur/Bio-Ingenieurin, Fusionstechniker/Fusionstechnikerin, Robotiker/Robotikerin, Reinraumtechniker/Reinraumtechnikerin, Rüstungsingenieur/Rüstungsingenieurin, Rohstofftechniker/Rohstofftechnikerin, Drohnenpilot/Drohnenpilotin, Genetiker/Genetikerin, Datenanalyst/Datenanalystin, Parapsychologe/Parapsychologin, Mediziner/Medizinerin, Programmierer/Programmiererin, KI-Forscher/KI-Forscherin, KI-Aufseher/KI-Aufseherin, Theologe/Theologin |
| 10 Magie & Glaube | 15 | Druide/Druidin, Alchemist/Alchemistin, Runenmeister/Runenmeisterin, Artefaktschmied/Artefaktschmiedin, Golemmeister/Golemmeisterin, Bannschmied/Bannschmiedin, Bannritter/Bannritterin, Bestienbändiger/Bestienbändigerin, Weiser/Weise, Hexenmeister/Hexenmeisterin, Schattenhexer/Schattenhexe, Hellseher/Hellseherin, Lichtmagier/Lichtmagierin, Erzmagier/Erzmagierin, Hohepriester/Hohepriesterin |
| ohne Baum (allgemein) | 3 | Milizionär/Milizionärin, Bauarbeiter/Bauarbeiterin, Träger/Trägerin |

*(Korrektur gegenüber `GRAFIK-LISTE.md`: weibliche Formen Milizionärin/Bauarbeiterin/Trägerin ergänzt und doppelte Zusatzerwähnung von „Träger“ entfernt.)*

**Nicht-menschliche Arbeiter (geplant, `docs/REZEPTE.md`):**

| Arbeiter-Typ | Epoche | Herkunft | Hinweis |
|---|---|---|---|
| Roboter (Arbeitsroboter) | 9 Zukunft | Roboterwerk | Übernimmt normale Berufe in Gebäuden (nie Meister) |
| Golem (Arbeitsgolem) | 10 Magie & Glaube | Golemwerk | Übernimmt Arbeit in Gebäuden (kann Modell mit Golem-Wächter aus 6.2 teilen) |

## 9. Tiere (einzeln gezählt)

Gegner-Tiere (Wolfsrudel, Krähenschwarm, Kriegsadler, Höhlenbär …) stehen in Abschnitt 7.

| Tier | Wo | ab Epoche | Status |
|---|---|---|---|
| Hirsch | Jäger (Wald) | 1 Urzeit | vorhanden |
| Wildschwein | Jäger (Wald) | 1 Urzeit | vorhanden |
| Fische (Schwarm / Fang) | Fischer (Fluss) | 2 Jungsteinzeit | vorhanden |
| Ziege | Pferch | 2 Jungsteinzeit | vorhanden |
| Schaf | Schafhirte / Schäferei | 3 Bronzezeit | vorhanden |
| Huhn | Hühnerhof | 3 Bronzezeit | vorhanden |
| Schwein | Viehweide | 3 Bronzezeit | vorhanden |
| Kuh / Rind | Viehweide | 3 Bronzezeit | vorhanden |
| Ochse (auch eingespannt am Pflug/Göpel) | Ochsenzucht, Energie | 3 Bronzezeit | vorhanden |
| Pferd | Stall, Gestüt, Streitwagen, Reiter, Ritter | 3 Bronzezeit | vorhanden |
| Wach- / Spürhund | Aufklärung / Tarnerkennung (`Armee-Strategie` B.2) | 6 Renaissance | geplant (optional) |
| Greif | Bestienbändiger, Greifenreiter & Logistik (`SPIELDESIGN.md`) | 10 Magie & Glaube | geplant |

## 10. Fahrzeuge, Schiffe und Fluggeräte (zivil / Logistik / Aufklärung)

Hier stehen nur Fahrzeuge, die **nicht** schon bei den Armee-Einheiten (Abschnitt 6) gezählt sind – keine Doppelzählung mehr.
*(Militär-Fahrzeuge aus Abschnitt 6 zur Übersicht: Streitwagen E3, Feldkanone E6, Panzer E8, Kampfdrohnen E9, Mechs E9.)*

| Fahrzeug / Gerät | Wo / Verwendung | ab Epoche | Status |
|---|---|---|---|
| Ochsenkarren | Logistik (`carts`, bereits im Spiel) | 3 Bronzezeit | vorhanden |
| Hand- / Zugkarren | Wagnerei (`cartwright`), Träger auf Straßen | 4 Eisenzeit | vorhanden |
| Kutsche | Wagnerei / Kutscher, Fernhandel (`docs/REZEPTE.md`) | 6 Renaissance | geplant |
| Segelschiff / Handelsschiff | Werft (`shipyard`), Hafen/Fernhandel (`docs/REZEPTE.md`) | 6 Renaissance | geplant |
| Dampfschiff | Werft, Fernhandel (`docs/REZEPTE.md`) | 7 Industrialisierung | geplant |
| Eisenbahn (Dampflok + Waggons, ab E8 Diesellok) | Lokwerk (`locoworks`), Bahngleise (`docs/REZEPTE.md`) | 7 Industrialisierung | geplant |
| Beobachtungsballon | Ballonhalle (`balloonhall`), Aufklärung Stufe 6 (`docs/REZEPTE.md`) | 7 Industrialisierung | geplant |
| LKW | Fahrzeugwerk (`vehicleworks`), Logistik 5 (`docs/REZEPTE.md`) | 8 Moderne | geplant |
| Logistik- & Aufklärungsdrohne | Drohnenwerk (`droneworks`), Logistik & Aufklärung Stufe 8 | 9 Zukunft | geplant |
| Satellit / Rakete | Raketenwerk (`rocketworks`), Aufklärung Stufe 9 & E10-Freischaltung | 9 Zukunft | geplant |

## 11. 2D-Grafiken, UI-Icons und Kampf-/Umgebungs-Effekte (Abgrenzung)

Die Abschnitte 1–10 decken die **3D-Modelle** ab. Falls zusätzlich gezeichnete 2D-Grafiken und Effekte geplant werden:

| Bereich | Umfang im Spiel | Hinweis |
|---|---|---|
| Güter- & UI-Icons (2D) | 96 Rohstoffe/Güter (aktuell 71 Strich-SVGs in `src/ui/icons.tsx`) | Optional eigene farbige Icons statt geteilter Strich-Icons |
| Bewohner-Porträts (2D) | 20 Basis-Porträts (10 Epochen × m/w) oder modular | Für die Bewohnerkarte (in Abschnitt 8 erwähnt) |
| Geschosse & Kampf-Effekte | Pfeil, Stein, Bolzen, Brandgeschoss, Felsbrocken, Kanonenkugel, Granate, Blitz, Laser, Magie (Licht/Schatten/Bann) | Meist als Partikel / Shader / einfache Meshes in Three.js |
| Gebäude- & Wetter-Effekte | Rauch, Lagerfeuer-Flammen, Fensterlicht (Nacht), Wasser-Animation, Magie-Glühen | In Three.js prozedural (wie in `stil.ts` beschrieben) |

## 12. Korrekturen und Ergänzungen gegenüber `docs/GRAFIK-LISTE.md`

- **Korrigiert:** `k_hall` (`hall`) als `vorhanden` statt `geplant` geführt.
- **Korrigiert:** `waterwheel1–4` zu 1 Modell (`waterwheel`) und `leywell` (4 Plätze) zu 1 Modell dedupliziert → **206 einzigartige Gebäude-Modelle** (+ 9 Türme = **215**, exakt passend zu `scripts/ki-modelle/gebaeude.json` und `docs/KI-MODELLE.md`).
- **Korrigiert:** `waterwheel` korrekt als `beweglich (Wasserrad)` markiert (stand vorher fälschlich als `fest`).
- **Korrigiert:** **Schwanzhammer** (`part_trip_hammer` am Hammerwerk) als 18. bewegliches Teil in Abschnitt 4 ergänzt.
- **Korrigiert:** Namens-/Zuordnungsabweichungen zwischen `map.ts` und Spielknoten mit `⚠️` markiert – v. a. `b_camp` (*Lager der Krieger* vs. *Holzfällerlager*), `cleanstore`/`siliconworks` (*Reinraum* vertauscht), `w_tower` (*Turm der Winde* vs. *Stahlturm*) und `w_palace` (*Palast* vs. *Kristallpalast*).
- **Korrigiert:** Weibliche Formen bei Berufen „ohne Baum“ (Milizionärin, Bauarbeiterin, Trägerin) ergänzt, doppelte „Träger“-Zeile entfernt.
- **Korrigiert:** Gegner-Tabelle zeigt jetzt **Eigenschaften** (unterscheidet z. B. `Panzergrenadiere` `armored` vs. `shieldwall`) und markiert mögliche Modell-Wiederverwendung in Feindfarben.
- **Korrigiert:** Keine Doppelzählung mehr zwischen Armee (Abschnitt 6) und Fahrzeugen (Abschnitt 10); Tiere und Mauer-Tore einzeln gezählt.
- **Ergänzt:** **Fallen** (4 vorhanden + 1 geplant), **Mauer-Ausbauten** (`wallDetails`: Zinnen, Wachglocke, Ausbesserung), **Mauer-Tore** (10), **geplante Türme** (4 Magie-Türme E10 + 8 Spezialtürme), **Armee E10** (7 Einheiten), **Gegner E10** (9 Magier/Kreaturen), **nicht-menschliche Arbeiter** (Roboter, Golem), **Tiere** (Greif, Spürhund), **Fahrzeuge/Schiffe/Fluggeräte** (Ochsenkarren, Kutsche, Segel-/Dampfschiff, Ballon, Logistikdrohne, Satellit/Rakete), **unplatzierte Bauwerke aus `REZEPTE.md`** (Hafen, Bahnhof usw.), **Ausbaustufen I–III** (`TIERED_BUILDING_IDS`), **Held-Ausrüstung & E10-Ausrichtung** sowie **2D-/Effekt-Abgrenzung**.

