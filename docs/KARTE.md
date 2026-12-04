# Bebauungsplan der 3D-Karte

Stand: Runde 3, Phase 1.5. **Erzeugt aus `src/data/map.ts`** mit `npm run karte:doc` – nicht von Hand ändern, sondern die Daten.

## Regeln
- Die Karte ist **einmal** für das ganze Spiel geplant. Neue Gebäude kommen nur auf diese Plätze, mit eigenem Modell. Die Aufteilung wird nicht umgebaut; Plätze werden nie verschoben oder umbenannt (Test „IDs sind stabil“ mit `tests/map-ids.json`).
- Fehlt ein Platz, wird ein **Reserveplatz** des Sektors genutzt und hier (über die Daten) eingetragen.
- Führt eine Phase einen geplanten Knoten ein, setzt sie beim Platz `node` statt `planned` (der Test verlangt das) und baut das Modell; bis dahin zeigt der Platz nach der Freischaltung einen schlichten Platzhalter.
- **Versteck:** Ein Platz ist unsichtbar, bis sein Knoten freigeschaltet ist (im Baum mit Namen sichtbar, „???“ reicht nicht). Freigeschaltet = Baustelle, gebaut = Modell. Stufe = Baustoff/Form, Level = Größe (80 % bei Level 1 bis 100 % ab Level 5) und Details (Kisten ab Level 3, Wimpel ab 5 und 10).
- Ein Tipp auf einen Platz zeigt Name, Stufe und Level und springt mit „Im Skillbaum zeigen“ zum Knoten; „← Karte“ führt zurück auf denselben Platz.

## Aufbau
- **Drei Ringe:** Kern (0–26 m), Stadt (26–58 m), Ring (58–112 m). Winkel 0° = Norden, im Uhrzeigersinn; die Wellen kommen von Süden (180°).
- **Kern:** Hauptgebäude, Wohnen, Wissen, Glaube, Militär. Zwei Reihen (11 m und 18,5 m).
- **Stadt:** Lager (innere Reihe, 30,2 m) und Verarbeitung (36,9 / 43,6 / 50,3 m) je Sektor.
- **Ring:** Abbauzonen (68 und 86 m, Größe 8) und ab Epoche 7 Industrie (99 m). Am Fluss: Schilf, Fischer, Werft, Färbergarten, vier Wasserräder.
- **Acht Sektoren** zu 45°, getrennt durch Straßenachsen:
  - 0–45°: **Stein & Baustoffe**
  - 45–90°: **Erz & Schmelze**
  - 90–135°: **Eisen, Gold & Maschinen**
  - 135–180°: **Waffen & Pulver**
  - 180–225°: **Nahrung**
  - 225–270°: **Vieh & Felder**
  - 270–315°: **Fasern, Stoffe & Fluss**
  - 315–360°: **Holz & Forst**

## Landschaft
- **Fluss** im Westen (Linie 200°/175 m → 222°/122 m → 238°/97 m → 255°/91 m → 270°/90 m → 285°/91 m → 300°/96 m → 314°/116 m → 330°/175 m, halbe Breite 4 m), Brücken, wo Straßen ihn kreuzen.
- **Wald** im Sektor Holz (316–359°, 58–105 m, bis 260 Bäume): so dicht, wie das Lager „Bäume“ gefüllt ist; zuerst fallen die Bäume nahe am Holzfällerplatz.
- **Berge** im Osten (40–150°, ab 114 m) hinter den Minen.
- **Straßen** auf den Sektorgrenzen (0°, 45°, 90°, 135°, 180°, 225°, 270°, 315°), Torstraße im Süden breiter; ab Epoche 4 gepflastert, ab Epoche 7 Bahn auf 0° und 90°.
- **Ley-Knoten** ab Epoche 10 (Plätze l_ley1, l_ley2, l_ley3, l_ley4).

## Mauern und Türme
| ID | Ring | Radius | Knoten | Epoche |
|---|---|---|---|---|
| w_inner | Kern | 25 m | d_wall | 1 |
| w_middle | Stadt | 56 m | *geplant:* d_wall2 | 4 |
| w_outer | Ring | 106 m | *geplant:* d_wall3 | 6 |

Baustoff je Stufe: 1 palisade, 2 earth, 3 stone, 4 castle, 5 fortress, 6 bastion, 7 star, 8 bunker, 9 forcefield, 10 ward.

Turmplätze in Bau-Reihenfolge (Wellenseite, gegenüber, Seiten, Diagonalen):
- Kern (25 m, Mauer w_inner): t_kern_1 180°, t_kern_2 0°, t_kern_3 90°, t_kern_4 270°, t_kern_5 135°, t_kern_6 225°, t_kern_7 45°, t_kern_8 315°
- Stadt (56 m, Mauer w_middle): t_stadt_1 180°, t_stadt_2 0°, t_stadt_3 90°, t_stadt_4 270°, t_stadt_5 120°, t_stadt_6 210°, t_stadt_7 30°, t_stadt_8 300°, t_stadt_9 240°, t_stadt_10 330°, t_stadt_11 60°, t_stadt_12 150°
- Ring (106 m, Mauer w_outer): t_ring_1 180°, t_ring_2 0°, t_ring_3 90°, t_ring_4 270°, t_ring_5 135°, t_ring_6 225°, t_ring_7 45°, t_ring_8 315°, t_ring_9 202.5°, t_ring_10 247.5°, t_ring_11 292.5°, t_ring_12 337.5°, t_ring_13 22.5°, t_ring_14 67.5°, t_ring_15 112.5°, t_ring_16 157.5°

Bis Phase 8 ist jeder Turmtyp ein Turm und belegt den nächsten Platz: tw_wood, tw_bow, tw_ballista, tw_fire, tw_trebuchet, tw_cannon, tw_mortar, tw_tesla, tw_laser.

## Plätze

### Kern
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| k_hall | Hauptgebäude | Kern | 0° | 0 m | 6 m | 1 | *geplant:* undefined | hall |
| s_scribe | Schreiber | Kern | 21.5° | 11 m | 3.5 m | 3 | scribe | library |
| k_library | Bibliothek | Kern | 64.6° | 11 m | 3.5 m | 3 | library | library |
| s_shrine | Schrein | Kern | 107.7° | 11 m | 3.5 m | 4 | shrine | temple |
| k_temple | Tempel | Kern | 150.8° | 11 m | 3.5 m | 4 | temple | temple |
| k_fire | Lagerfeuer | Kern | 209.2° | 11 m | 3.5 m | 1 | campfire | campfire |
| k_house1 | Wohnhaus | Kern | 252.3° | 11 m | 3.5 m | 1 | house | house |
| k_longhouse | Langhaus | Kern | 295.4° | 11 m | 3.5 m | 1 | b_longhouse | house |
| k_ancestor | Ahnenfeuer | Kern | 338.5° | 11 m | 3.5 m | 2 | *geplant:* ancestorfire | ancestorfire |
| k_workshop | Werkstatt | Kern | 11.6° | 18.5 m | 3.5 m | 4 | b_workshop | workshop |
| k_university | Lyzeum | Kern | 34.9° | 18.5 m | 3.5 m | 4 | university | library |
| k_priests | Priesterhaus (auch: Priester) | Kern | 58.1° | 18.5 m | 3.5 m | 4 | priests | temple |
| k_pilgrims | Pilgerweg | Kern | 81.3° | 18.5 m | 3.5 m | 4 | pilgrims | Platzhalter |
| k_siege | Belagerungswerkstatt | Kern | 104.6° | 18.5 m | 3.5 m | 5 | *geplant:* siegeworks | Platzhalter |
| k_observatory | Sternwarte | Kern | 127.8° | 18.5 m | 3.5 m | 6 | *geplant:* observatory | Platzhalter |
| k_res1 | Reserve | Kern | 151° | 18.5 m | 3.5 m | – | *Reserve* | Platzhalter |
| k_barracks | Kaserne | Kern | 209° | 18.5 m | 3.5 m | 1 | b_barracks | barracks |
| k_range | Schießhaus | Kern | 232.2° | 18.5 m | 3.5 m | 1 | b_range | range |
| k_camp | Lager der Krieger | Kern | 255.4° | 18.5 m | 3.5 m | 1 | b_camp | workshop |
| k_hospital | Heilerhütte | Kern | 278.7° | 18.5 m | 3.5 m | 2 | b_hospital | hospital |
| s_warehouse | Lagerhaus | Kern | 301.9° | 18.5 m | 3.5 m | 2 | b_warehouse | store |
| k_stable | Stall | Kern | 325.1° | 18.5 m | 3.5 m | 3 | b_stable | stable |
| k_smithy | Kriegsschmiede | Kern | 348.4° | 18.5 m | 3.5 m | 4 | b_smithy | smithy |

### Stein & Baustoffe (0–45°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_stonestore | Steinlager | Stadt | 8.9° | 30.2 m | 3.2 m | 1 | stonestore | store |
| s_marblestore | Marmorlager | Stadt | 22.5° | 30.2 m | 3.2 m | 4 | marblestore | store |
| s_stein_res1 | Reserve | Stadt | 36.1° | 30.2 m | 3.2 m | – | *Reserve* | Platzhalter |
| s_mason | Steinmetz | Stadt | 7.3° | 36.9 m | 3.2 m | 2 | mason | mason |
| s_brickkiln | Brennofen | Stadt | 17.4° | 36.9 m | 3.2 m | 2 | *geplant:* brickkiln | brickkiln |
| s_pottery | Töpferei | Stadt | 27.6° | 36.9 m | 3.2 m | 2 | *geplant:* pottery | pottery |
| s_polisher | Steinschleiferei | Stadt | 37.7° | 36.9 m | 3.2 m | 4 | polisher | Platzhalter |
| s_limekiln | Kalkofen | Stadt | 6.2° | 43.6 m | 3.2 m | 5 | *geplant:* limekiln | Platzhalter |
| s_mortar | Mörtelmischer | Stadt | 17.1° | 43.6 m | 3.2 m | 5 | *geplant:* mortarmixer | Platzhalter |
| s_glass | Glashütte | Stadt | 27.9° | 43.6 m | 3.2 m | 6 | *geplant:* glassworks | Platzhalter |
| s_lens | Schleiferei | Stadt | 38.8° | 43.6 m | 3.2 m | 6 | *geplant:* lensgrinder | Platzhalter |
| s_theater | Theater | Stadt | 5.4° | 50.3 m | 3.2 m | 4 | theater | Platzhalter |
| s_artists | Bildhauer | Stadt | 13.9° | 50.3 m | 3.2 m | 4 | artists | Platzhalter |
| s_schools | Schule | Stadt | 22.5° | 50.3 m | 3.2 m | 4 | schools | Platzhalter |
| s_festivals | Festplatz | Stadt | 31.1° | 50.3 m | 3.2 m | 4 | festivals | Platzhalter |
| s_runes | Runenwerkstatt | Stadt | 39.6° | 50.3 m | 3.2 m | 10 | *geplant:* runeworks | Platzhalter |
| r_stones | Steinsammler | Ring | 8° | 68 m | 8 m | 1 | stonecollector | stonepile |
| r_quarry | Steinbruch | Ring | 22.5° | 68 m | 8 m | 2 | quarry | quarry |
| r_clay | Lehmgrube | Ring | 37° | 68 m | 8 m | 2 | *geplant:* claypit | claypit |
| r_marble | Marmorbruch | Ring | 6.3° | 86 m | 8 m | 4 | marblequarry | Platzhalter |
| r_sand | Sandgrube | Ring | 17.1° | 86 m | 8 m | 9 | sandpit | Platzhalter |
| r_gravel | Steinbrecher | Ring | 27.9° | 86 m | 8 m | 7 | *geplant:* gravelcrusher | Platzhalter |
| r_pyramid | Pyramide | Ring | 38.7° | 86 m | 8 m | 4 | w_pyramid | Platzhalter |
| r_cement | Zementwerk | Ring | 3.5° | 99 m | 4.5 m | 7 | *geplant:* cementworks | Platzhalter |
| r_concrete | Mischanlage | Ring | 11.1° | 99 m | 4.5 m | 7 | *geplant:* mixingplant | Platzhalter |
| r_datacenter | Rechenzentrum | Ring | 18.7° | 99 m | 4.5 m | 9 | *geplant:* datacenter | Platzhalter |
| r_ailab | KI-Labor | Ring | 26.3° | 99 m | 4.5 m | 9 | *geplant:* ailab | Platzhalter |
| r_ethics | Ethikrat | Ring | 33.9° | 99 m | 4.5 m | 9 | *geplant:* ethicscouncil | Platzhalter |
| r_refinery | Raffinerie | Ring | 41.5° | 99 m | 4.5 m | 8 | refinery | Platzhalter |

### Erz & Schmelze (45–90°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_metalstore | Metalllager | Stadt | 53.9° | 30.2 m | 3.2 m | 3 | metalstore | store |
| s_steelstore | Stahllager | Stadt | 67.5° | 30.2 m | 3.2 m | 5 | steelstore | store |
| s_erz_res1 | Reserve | Stadt | 81.1° | 30.2 m | 3.2 m | – | *Reserve* | Platzhalter |
| s_smelter | Schmelze | Stadt | 52.3° | 36.9 m | 3.2 m | 3 | smelter | smelter |
| s_foundry | Gießerei | Stadt | 62.4° | 36.9 m | 3.2 m | 3 | foundry | smelter |
| s_bellfoundry | Glockengießerei | Stadt | 72.6° | 36.9 m | 3.2 m | 5 | *geplant:* bellfoundry | Platzhalter |
| s_banesmith | Bannschmiede | Stadt | 82.7° | 36.9 m | 3.2 m | 10 | *geplant:* banesmith | Platzhalter |
| s_wire | Drahtzieherei | Stadt | 51.2° | 43.6 m | 3.2 m | 8 | *geplant:* wiredrawing | Platzhalter |
| s_cable | Kabelwerk | Stadt | 62.1° | 43.6 m | 3.2 m | 8 | *geplant:* cableworks | Platzhalter |
| s_crystal | Kristallzüchterei | Stadt | 72.9° | 43.6 m | 3.2 m | 10 | *geplant:* crystalfarm | Platzhalter |
| s_sanctum | Kathedrale | Stadt | 83.8° | 43.6 m | 3.2 m | 10 | *geplant:* sanctum | Platzhalter |
| s_electro | Elektrowerk | Stadt | 50.4° | 50.3 m | 3.2 m | 8 | *geplant:* electroworks | Platzhalter |
| s_electronics | Elektronikwerk | Stadt | 58.9° | 50.3 m | 3.2 m | 8 | *geplant:* electronicsworks | Platzhalter |
| s_optics | Optikwerk | Stadt | 67.5° | 50.3 m | 3.2 m | 9 | *geplant:* opticsworks | Platzhalter |
| s_battery | Akkufabrik | Stadt | 76.1° | 50.3 m | 3.2 m | 9 | *geplant:* batteryworks | Platzhalter |
| s_erz_res3 | Reserve | Stadt | 84.6° | 50.3 m | 3.2 m | – | *Reserve* | Platzhalter |
| r_copper | Kupfermine | Ring | 53° | 68 m | 8 m | 3 | coppermine | mine |
| r_tin | Zinnmine | Ring | 67.5° | 68 m | 8 m | 3 | tinmine | mine |
| r_lead | Bleimine | Ring | 82° | 68 m | 8 m | 4 | *geplant:* leadmine | mine |
| r_coal | Kohlemine | Ring | 51.3° | 86 m | 8 m | 6 | coalpit | mine |
| r_lithium | Lithiummine | Ring | 62.1° | 86 m | 8 m | 9 | *geplant:* lithiummine | Platzhalter |
| r_mana | Manaquelle | Ring | 72.9° | 86 m | 8 m | 10 | *geplant:* manaspring | Platzhalter |
| r_cathedral | Kathedrale (Wunder) | Ring | 83.7° | 86 m | 8 m | 5 | w_cathedral | Platzhalter |
| r_coke | Kokerei | Ring | 48.5° | 99 m | 4.5 m | 7 | *geplant:* cokery | Platzhalter |
| r_bessemer | Bessemer-Werk | Ring | 54.8° | 99 m | 4.5 m | 7 | *geplant:* bessemer | Platzhalter |
| r_rolling | Walzwerk | Ring | 61.2° | 99 m | 4.5 m | 7 | *geplant:* rollingmill | Platzhalter |
| r_powerplant | Kraftwerk (auch: Kohlekraftwerk, Ölkraftwerk) | Ring | 67.5° | 99 m | 4.5 m | 8 | powerplant | Platzhalter |
| r_siliconworks | Reinraum | Ring | 73.8° | 99 m | 4.5 m | 9 | siliconworks | Platzhalter |
| r_chipfab | Chipfabrik | Ring | 80.2° | 99 m | 4.5 m | 9 | chipfab | Platzhalter |
| r_erz_res1 | Reserve | Ring | 86.5° | 99 m | 4.5 m | – | *Reserve* | Platzhalter |

### Eisen, Gold & Maschinen (90–135°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_treasury | Schatzkammer | Stadt | 98.9° | 30.2 m | 3.2 m | 4 | treasury | store |
| s_toolstore | Werkzeuglager | Stadt | 112.5° | 30.2 m | 3.2 m | 1 | toolstore | store |
| s_eisen_res1 | Reserve | Stadt | 126.1° | 30.2 m | 3.2 m | – | *Reserve* | Platzhalter |
| s_bloomery | Rennofen | Stadt | 97.3° | 36.9 m | 3.2 m | 4 | bloomery | smelter |
| s_forge | Schmiede | Stadt | 107.4° | 36.9 m | 3.2 m | 4 | *geplant:* forge | Platzhalter |
| s_toolsmith | Zeugschmiede | Stadt | 117.6° | 36.9 m | 3.2 m | 4 | toolsmith | Platzhalter |
| s_steelworks | Stahlschmiede | Stadt | 127.7° | 36.9 m | 3.2 m | 5 | steelworks | Platzhalter |
| s_mint | Münzprägung | Stadt | 96.2° | 43.6 m | 3.2 m | 4 | mint | mint |
| s_blastfurnace | Hochofen | Stadt | 107.1° | 43.6 m | 3.2 m | 6 | blastfurnace | Platzhalter |
| s_hammer | Hammerwerk (auch: Schmiede am Wasserrad) | Stadt | 117.9° | 43.6 m | 3.2 m | 5 | *geplant:* hammerworks | Platzhalter |
| s_cartwright | Wagnerei | Stadt | 128.8° | 43.6 m | 3.2 m | 4 | *geplant:* cartwright | Platzhalter |
| s_roads | Wegebau | Stadt | 95.4° | 50.3 m | 3.2 m | 4 | *geplant:* roadworks | Platzhalter |
| s_conveyor | Förderband | Stadt | 103.9° | 50.3 m | 3.2 m | 7 | conveyor | Platzhalter |
| s_depotstore | Depot | Stadt | 112.5° | 50.3 m | 3.2 m | 7 | depotstore | store |
| s_scrap | Recyclinganlage | Stadt | 121.1° | 50.3 m | 3.2 m | 9 | *geplant:* recycling | Platzhalter |
| s_eisen_res2 | Reserve | Stadt | 129.6° | 50.3 m | 3.2 m | – | *Reserve* | Platzhalter |
| r_iron | Eisenmine | Ring | 98° | 68 m | 8 m | 4 | ironmine | mine |
| r_goldpan | Goldwäsche | Ring | 112.5° | 68 m | 8 m | 4 | goldpan | goldpan |
| r_goldmine | Goldmine | Ring | 127° | 68 m | 8 m | 4 | goldmine | mine |
| r_dome | Dom (Wunder) | Ring | 96.3° | 86 m | 8 m | 6 | w_dome | Platzhalter |
| r_palace | Palast (Wunder) | Ring | 107.1° | 86 m | 8 m | 7 | w_palace | Platzhalter |
| r_stud | Gestüt | Ring | 117.9° | 86 m | 8 m | 5 | *geplant:* stud | Platzhalter |
| l_ley1 | Ley-Brunnen | Ring | 128.7° | 86 m | 8 m | 10 | *geplant:* leywell | Platzhalter |
| r_steam | Kessel | Ring | 93.5° | 99 m | 4.5 m | 7 | steamengine | Platzhalter |
| r_factory | Maschinenbau | Ring | 99.8° | 99 m | 4.5 m | 7 | factory | Platzhalter |
| r_locoworks | Lokwerk | Ring | 106.2° | 99 m | 4.5 m | 7 | *geplant:* locoworks | Platzhalter |
| r_engines | Motorenwerk | Ring | 112.5° | 99 m | 4.5 m | 8 | *geplant:* engineworks | Platzhalter |
| r_vehicles | Fahrzeugwerk | Ring | 118.8° | 99 m | 4.5 m | 8 | *geplant:* vehicleworks | Platzhalter |
| r_robots | Roboterwerk | Ring | 125.2° | 99 m | 4.5 m | 9 | *geplant:* robotworks | Platzhalter |
| r_nanolab | Nanolabor | Ring | 131.5° | 99 m | 4.5 m | 9 | *geplant:* nanolab | Platzhalter |

### Waffen & Pulver (135–180°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_armorystore | Waffenkammer | Stadt | 143.9° | 30.2 m | 3.2 m | 1 | armory_store | store |
| s_magazine | Pulvermagazin | Stadt | 156.9° | 30.2 m | 3.2 m | 6 | magazinestore | store |
| s_waffen_res1 | Reserve | Stadt | 169.9° | 30.2 m | 3.2 m | – | *Reserve* | Platzhalter |
| s_workbench | Werkplatz | Stadt | 142.3° | 36.9 m | 3.2 m | 1 | workbench | workbench |
| s_tipmaker | Spitzenmacher | Stadt | 157° | 36.9 m | 3.2 m | 2 | tipmaker | workshop |
| s_bowyer | Bogenbauer | Stadt | 171.8° | 36.9 m | 3.2 m | 3 | bowyer | workshop |
| s_armorer | Rüstmacher | Stadt | 141.2° | 43.6 m | 3.2 m | 2 | armorer | armorer |
| s_weaponsmith | Waffenschmiede | Stadt | 151.8° | 43.6 m | 3.2 m | 4 | weaponsmith | Platzhalter |
| s_plater | Plattnerei | Stadt | 162.4° | 43.6 m | 3.2 m | 5 | *geplant:* platery | Platzhalter |
| s_longbow | Bogner | Stadt | 173° | 43.6 m | 3.2 m | 5 | *geplant:* bowmaker | Platzhalter |
| s_saltpeter | Salpetersiederei | Stadt | 140.4° | 50.3 m | 3.2 m | 6 | saltpeterworks | Platzhalter |
| s_powdermill | Pulvermühle | Stadt | 148.8° | 50.3 m | 3.2 m | 6 | powdermill | Platzhalter |
| s_cannonfoundry | Kanonengießerei | Stadt | 157.2° | 50.3 m | 3.2 m | 6 | *geplant:* cannonfoundry | Platzhalter |
| s_gunsmith | Büchsenmacherei | Stadt | 165.6° | 50.3 m | 3.2 m | 6 | *geplant:* gunsmith | Platzhalter |
| s_fletcher | Pfeilmacher | Stadt | 174° | 50.3 m | 3.2 m | 3 | fletcher | workshop |
| r_sulfur | Schwefelgrube | Ring | 143° | 68 m | 8 m | 6 | *geplant:* sulfurpit | Platzhalter |
| r_oilrig | Ölpumpe | Ring | 157.2° | 68 m | 8 m | 8 | oilrig | Platzhalter |
| l_ley2 | Ley-Brunnen | Ring | 171.5° | 68 m | 8 m | 10 | *geplant:* leywell | Platzhalter |
| r_tower | Turm der Winde (Wunder) | Ring | 141.3° | 86 m | 8 m | 8 | w_tower | Platzhalter |
| r_hellgate | Höllentor (Wunder) | Ring | 157.3° | 86 m | 8 m | 10 | *geplant:* w_hellgate | Platzhalter |
| r_heavengate | Himmelspforte (Wunder) | Ring | 173.3° | 86 m | 8 m | 10 | *geplant:* w_heavengate | Platzhalter |
| r_arms | Waffenfabrik | Ring | 138.5° | 99 m | 4.5 m | 7 | *geplant:* armsfactory | Platzhalter |
| r_ammo | Munitionsfabrik | Ring | 144.8° | 99 m | 4.5 m | 7 | *geplant:* ammofactory | Platzhalter |
| r_balloon | Ballonhalle | Ring | 151° | 99 m | 4.5 m | 7 | *geplant:* balloonhall | Platzhalter |
| r_armorworks | Rüstungswerk | Ring | 157.3° | 99 m | 4.5 m | 9 | *geplant:* armorworks | Platzhalter |
| r_drones | Drohnenwerk | Ring | 163.6° | 99 m | 4.5 m | 9 | *geplant:* droneworks | Platzhalter |
| r_rockets | Raketenwerk | Ring | 169.9° | 99 m | 4.5 m | 9 | *geplant:* rocketworks | Platzhalter |
| r_waffen_res3 | Reserve | Ring | 176.2° | 99 m | 4.5 m | – | *Reserve* | Platzhalter |

### Nahrung (180–225°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_granary | Vorratsgrube (auch: Nahrungslager, Speicher) | Stadt | 190.1° | 30.2 m | 3.2 m | 1 | granary | granary |
| s_coldstore | Kühlhaus | Stadt | 203.1° | 30.2 m | 3.2 m | 8 | *geplant:* coldstore | Platzhalter |
| s_nahrung_res1 | Reserve | Stadt | 216.1° | 30.2 m | 3.2 m | – | *Reserve* | Platzhalter |
| s_well | Brunnen | Stadt | 188.2° | 36.9 m | 3.2 m | 2 | *geplant:* well | well |
| s_oven | Steinofen | Stadt | 203° | 36.9 m | 3.2 m | 2 | *geplant:* oven | oven |
| s_pickling | Pökelei | Stadt | 217.7° | 36.9 m | 3.2 m | 3 | *geplant:* pickling | Platzhalter |
| s_saltworks | Salzsiederei | Stadt | 187° | 43.6 m | 3.2 m | 3 | *geplant:* saltworks | Platzhalter |
| s_mill | Mühle | Stadt | 197.6° | 43.6 m | 3.2 m | 4 | *geplant:* mill | Platzhalter |
| s_bakery | Bäckerei | Stadt | 208.2° | 43.6 m | 3.2 m | 4 | *geplant:* bakery | Platzhalter |
| s_brewery | Brauerei | Stadt | 218.8° | 43.6 m | 3.2 m | 6 | *geplant:* brewery | Platzhalter |
| s_potash | Siederei | Stadt | 186° | 50.3 m | 3.2 m | 4 | *geplant:* potashworks | Platzhalter |
| s_apothecary | Apotheke | Stadt | 194.4° | 50.3 m | 3.2 m | 5 | *geplant:* apothecary | Platzhalter |
| s_alchemy | Alchemistenlabor | Stadt | 202.8° | 50.3 m | 3.2 m | 10 | *geplant:* alchemylab | Platzhalter |
| s_shadow | Schattenkessel | Stadt | 211.2° | 50.3 m | 3.2 m | 10 | *geplant:* shadowcauldron | Platzhalter |
| s_smokehouse | Räucherei | Stadt | 219.6° | 50.3 m | 3.2 m | 4 | *geplant:* smokehouse | Platzhalter |
| r_hunt | Jagdgrund | Ring | 188.5° | 68 m | 8 m | 1 | hunter | hunt |
| r_bushes | Sammelplatz | Ring | 202.8° | 68 m | 8 m | 1 | gatherer | bushes |
| r_field | Feld | Ring | 217° | 68 m | 8 m | 2 | field | field |
| r_oats | Haferfeld | Ring | 186.7° | 86 m | 8 m | 5 | *geplant:* oatfield | Platzhalter |
| r_herbs | Kräutergarten | Ring | 202.7° | 86 m | 8 m | 10 | *geplant:* herbgarden | Platzhalter |
| r_elevator | Weltraumlift (Wunder) | Ring | 218.7° | 86 m | 8 m | 9 | w_elevator | Platzhalter |
| r_cannery | Konservenfabrik | Ring | 183.8° | 99 m | 4.5 m | 7 | *geplant:* cannery | Platzhalter |
| r_chemfactory | Chemiefabrik | Ring | 190.1° | 99 m | 4.5 m | 7 | *geplant:* chemfactory | Platzhalter |
| r_chemworks | Chemiewerk | Ring | 196.4° | 99 m | 4.5 m | 8 | *geplant:* chemworks | Platzhalter |
| r_pharma | Pharmawerk | Ring | 202.7° | 99 m | 4.5 m | 8 | *geplant:* pharmaworks | Platzhalter |
| r_tires | Reifenwerk | Ring | 209° | 99 m | 4.5 m | 8 | *geplant:* tireworks | Platzhalter |
| r_solar | Solarwerk | Ring | 215.2° | 99 m | 4.5 m | 9 | *geplant:* solarworks | Platzhalter |
| r_fusion | Fusionsreaktor | Ring | 221.5° | 99 m | 4.5 m | 9 | fusion | Platzhalter |

### Vieh & Felder (225–270°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_barn | Scheune | Stadt | 233.9° | 30.2 m | 3.2 m | 3 | barn | store |
| s_tankstore | Tanklager | Stadt | 247.5° | 30.2 m | 3.2 m | 8 | tankstore | store |
| s_vieh_res1 | Reserve | Stadt | 261.1° | 30.2 m | 3.2 m | – | *Reserve* | Platzhalter |
| s_tannery | Gerberei | Stadt | 232.3° | 36.9 m | 3.2 m | 2 | *geplant:* tannery | tannery |
| s_lightchamber | Lichtkammer | Stadt | 242.4° | 36.9 m | 3.2 m | 10 | *geplant:* lightchamber | Platzhalter |
| s_academy | Akademie | Stadt | 252.6° | 36.9 m | 3.2 m | 10 | *geplant:* academy | Platzhalter |
| s_vieh_res2 | Reserve | Stadt | 262.7° | 36.9 m | 3.2 m | – | *Reserve* | Platzhalter |
| s_elders | Ältestenrat | Stadt | 231.2° | 43.6 m | 3.2 m | 10 | *geplant:* elderscouncil | Platzhalter |
| s_ritual | Ritualkreis | Stadt | 242.1° | 43.6 m | 3.2 m | 10 | *geplant:* ritualcircle | Platzhalter |
| s_cleanstore | Reinlager | Stadt | 252.9° | 43.6 m | 3.2 m | 9 | cleanstore | store |
| s_vieh_res3 | Reserve | Stadt | 263.8° | 43.6 m | 3.2 m | – | *Reserve* | Platzhalter |
| s_rocketfuel | Treibstoffwerk | Stadt | 230.4° | 50.3 m | 3.2 m | 9 | *geplant:* rocketfuel | Platzhalter |
| s_hellmaw | Höllenschlund | Stadt | 247.5° | 50.3 m | 3.2 m | 10 | *geplant:* hellmaw | Platzhalter |
| l_ley3 | Ley-Brunnen | Stadt | 264.6° | 50.3 m | 3.2 m | 10 | *geplant:* leywell | Platzhalter |
| r_pen | Pferch | Ring | 233° | 68 m | 8 m | 2 | *geplant:* pen | pen |
| r_cattle | Viehweide | Ring | 247.5° | 68 m | 8 m | 3 | cattle | pasture |
| r_chickens | Hühnerhof | Ring | 262° | 68 m | 8 m | 3 | chickens | Platzhalter |
| r_shipyard | Werft | Ring | 254° | 79.4 m | 5.5 m | 6 | *geplant:* shipyard | Platzhalter |
| r_oxen | Weide | Ring | 232° | 86 m | 8 m | 3 | *geplant:* oxpasture | Platzhalter |
| f_wheel2 | Wasserrad | Ring | 265° | 89.6 m | 3 m | 4 | *geplant:* waterwheel | waterwheel |
| f_wheel1 | Wasserrad | Ring | 258° | 90.8 m | 3 m | 4 | *geplant:* waterwheel | waterwheel |

### Fasern, Stoffe & Fluss (270–315°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_reedstore | Schilflager | Stadt | 278.9° | 30.2 m | 3.2 m | 1 | reedstore | store |
| s_textil_res1 | Reserve | Stadt | 292.5° | 30.2 m | 3.2 m | – | *Reserve* | Platzhalter |
| s_decay | Verfallsgrube | Stadt | 306.1° | 30.2 m | 3.2 m | 10 | *geplant:* decaypit | Platzhalter |
| s_ropery | Seilerei | Stadt | 277.3° | 36.9 m | 3.2 m | 2 | ropery | weaver |
| s_weaver | Weberei | Stadt | 287.4° | 36.9 m | 3.2 m | 3 | weaver | weaver |
| s_linen | Webstube | Stadt | 297.6° | 36.9 m | 3.2 m | 3 | *geplant:* linenweaver | Platzhalter |
| s_textil_res2 | Reserve | Stadt | 307.7° | 36.9 m | 3.2 m | – | *Reserve* | Platzhalter |
| s_fulling | Walkmühle | Stadt | 276.2° | 43.6 m | 3.2 m | 5 | *geplant:* fullingmill | Platzhalter |
| s_dyeworks | Färberei | Stadt | 287.1° | 43.6 m | 3.2 m | 5 | *geplant:* dyeworks | Platzhalter |
| s_parchment | Pergamenterei | Stadt | 297.9° | 43.6 m | 3.2 m | 5 | *geplant:* parchmentworks | Platzhalter |
| s_textil_res3 | Reserve | Stadt | 308.8° | 43.6 m | 3.2 m | – | *Reserve* | Platzhalter |
| s_monastery | Kloster mit Skriptorium (auch: Skriptorium) | Stadt | 275.4° | 50.3 m | 3.2 m | 5 | *geplant:* monastery | Platzhalter |
| s_printer | Druckerei | Stadt | 286.8° | 50.3 m | 3.2 m | 6 | printer | Platzhalter |
| s_pumpworks | Pumpwerk | Stadt | 298.2° | 50.3 m | 3.2 m | 6 | *geplant:* pumpworks | Platzhalter |
| s_textil_res4 | Reserve | Stadt | 309.6° | 50.3 m | 3.2 m | – | *Reserve* | Platzhalter |
| r_pasture | Schafhirte | Ring | 278° | 68 m | 8 m | 3 | shepherd | pasture |
| r_flax | Flachsfeld | Ring | 292.5° | 68 m | 8 m | 3 | *geplant:* flaxfield | Platzhalter |
| r_sheep | Schäferei | Ring | 307° | 68 m | 8 m | 5 | *geplant:* sheepfarm | Platzhalter |
| r_reeds | Schilfsammler | Ring | 284° | 81.4 m | 5 m | 1 | reedcutter | reeds |
| r_fish | Fischer | Ring | 296° | 84.2 m | 4 m | 2 | fisher | dock |
| r_dyegarden | Färbergarten | Ring | 306° | 88.6 m | 6.5 m | 5 | *geplant:* dyegarden | Platzhalter |
| f_wheel3 | Wasserrad | Ring | 278° | 90.5 m | 3 m | 4 | *geplant:* waterwheel | waterwheel |
| f_wheel4 | Wasserrad | Ring | 290° | 92.7 m | 3 m | 4 | *geplant:* waterwheel | waterwheel |

### Holz & Forst (315–360°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_woodstore | Holzlager | Stadt | 323.9° | 30.2 m | 3.2 m | 1 | woodstore | store |
| s_holz_res1 | Reserve | Stadt | 351.1° | 30.2 m | 3.2 m | – | *Reserve* | Platzhalter |
| s_charcoal | Köhlerei (auch: Köhlerei ab L3) | Stadt | 322.3° | 36.9 m | 3.2 m | 2 | charcoal | charcoal |
| s_sawmill | Sägewerk (auch: Spaltplatz) | Stadt | 332.4° | 36.9 m | 3.2 m | 2 | sawmill | sawmill |
| s_platemill | Plattenwerk | Stadt | 342.6° | 36.9 m | 3.2 m | 3 | platemill | sawmill |
| s_glue | Leimsiederei | Stadt | 352.7° | 36.9 m | 3.2 m | 3 | *geplant:* glueworks | Platzhalter |
| s_carpentry | Zimmerei (auch: Zimmerei am Fluss-Knoten) | Stadt | 321.2° | 43.6 m | 3.2 m | 4 | *geplant:* carpentry | Platzhalter |
| s_pitch | Pechsiederei | Stadt | 332.1° | 43.6 m | 3.2 m | 5 | *geplant:* pitchworks | Platzhalter |
| s_cooper | Böttcherei | Stadt | 342.9° | 43.6 m | 3.2 m | 5 | *geplant:* cooperage | Platzhalter |
| s_papermill | Papiermühle | Stadt | 353.8° | 43.6 m | 3.2 m | 6 | papermill | Platzhalter |
| s_ink | Tintenküche | Stadt | 320.4° | 50.3 m | 3.2 m | 6 | *geplant:* inkworks | Platzhalter |
| s_artifact | Artefaktschmiede | Stadt | 331.8° | 50.3 m | 3.2 m | 10 | *geplant:* artifactsmith | Platzhalter |
| s_golem | Golemwerk | Stadt | 343.2° | 50.3 m | 3.2 m | 10 | *geplant:* golemworks | Platzhalter |
| s_holz_res2 | Reserve | Stadt | 354.6° | 50.3 m | 3.2 m | – | *Reserve* | Platzhalter |
| r_lumber | Holzfällerplatz | Ring | 323° | 68 m | 8 m | 1 | lumberjack | lumbercamp |
| r_forest | Förster | Ring | 337.5° | 68 m | 8 m | 2 | forester | forester |
| l_ley4 | Ley-Brunnen | Ring | 352° | 68 m | 8 m | 10 | *geplant:* leywell | Platzhalter |
| s_windmill | Windmühle | Ring | 335° | 99 m | 4.5 m | 5 | b_windmill | windmill |

Insgesamt 230 Plätze, davon 19 Reserve, 97 mit vorhandenem Knoten, 113 geplant.
