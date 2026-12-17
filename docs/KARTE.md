# Bebauungsplan der 3D-Karte

Stand: Runde 3, Phase 1.5, Größen und Lage seit Phase 6.5.5. **Erzeugt aus `src/data/map.ts`** mit `npm run karte:doc` – nicht von Hand ändern, sondern die Daten.

## Regeln
- Die Karte ist **einmal** für das ganze Spiel geplant. Neue Gebäude kommen nur auf diese Plätze, mit eigenem Modell. Die Aufteilung wird nicht umgebaut; Plätze werden nie umbenannt und nicht mehr verschoben (Test „IDs sind stabil“ mit `tests/map-ids.json`).
- **Größe nach Gebäude (Phase 6.5.5):** Jeder Platz hat den Fußabdruck seines Gebäudes (Radius in Metern), im Verhältnis wie in echt: winzig 2–3 m (Brunnen, Schrein, Lagerfeuer), klein 3,5–4,5 m (Hütte, Wohnhaus, Schmiede), mittel 5–6,5 m (Mühle, Sägewerk, Lager), groß 7–8 m (Tempel, Rathaus, Hochofen), sehr groß 9–10 m (Fabriken, Kraftwerk, Kathedrale der Magie), Wunder 14 m; Zonen (Felder, Weiden, Minen) 6–10 m. Lage einmalig mit `scripts/karte-plaetze.ts` berechnet (Reihen von innen nach außen, mind. 2 m Abstand), seitdem nur noch einzeln setzen.
- Fehlt ein Platz, wird ein **Reserveplatz** des Sektors genutzt und hier (über die Daten) eingetragen.
- Führt eine Phase einen geplanten Knoten ein, setzt sie beim Platz `node` statt `planned` (der Test verlangt das) und baut das Modell; bis dahin zeigt der Platz nach der Freischaltung einen schlichten Platzhalter.
- **Versteck:** Ein Platz ist unsichtbar, bis sein Knoten freigeschaltet ist (im Baum mit Namen sichtbar, „???“ reicht nicht). Freigeschaltet = Baustelle, gebaut = Modell. Stufe = Baustoff/Form, Level = Größe (80 % bei Level 1 bis 100 % ab Level 5) und Details (Kisten ab Level 3, Wimpel ab 5 und 10).
- Ein Tipp auf einen Platz zeigt Name, Stufe und Level und springt mit „Im Skillbaum zeigen“ zum Knoten; „← Karte“ führt zurück auf denselben Platz.

## Aufbau
- **Drei Ringe:** Kern (0–48 m), Stadt (48–135 m), Ring (135–226 m). Winkel 0° = Norden, im Uhrzeigersinn; die Wellen kommen von Süden (180°).
- **Kern:** Hauptgebäude, Wohnen, Wissen, Glaube, Militär. Das Hauptgebäude in der Mitte, die übrigen Plätze in Reihen darum.
- **Stadt:** Lager (innere Reihe) und Verarbeitung (Reihen nach außen) je Sektor.
- **Ring:** Abbauzonen und Wunder (innere Reihen) und ab Epoche 7 Industrie (äußere Reihen). Am Fluss: Schilf, Fischer, Werft, Färbergarten, vier Wasserräder.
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
- **Fluss** im Westen (Linie 200°/349.6 m → 222°/243.7 m → 238°/193.8 m → 255°/181.8 m → 270°/179.8 m → 285°/181.8 m → 300°/191.8 m → 314°/231.7 m → 330°/349.6 m, halbe Breite 4 m), Brücken, wo Straßen ihn kreuzen.
- **Wald** im Sektor Holz (316–359°, 135–219 m, bis 480 Bäume): so dicht, wie das Lager „Bäume“ gefüllt ist; zuerst fallen die Bäume nahe am Holzfällerplatz.
- **Berge** im Osten (40–150°, ab 228 m) hinter den Minen.
- **Straßen** auf den Sektorgrenzen (0°, 45°, 90°, 135°, 180°, 225°, 270°, 315°), Torstraße im Süden breiter; ab Epoche 4 gepflastert, ab Epoche 7 Bahn auf 0° und 90°.
- **Ley-Knoten** ab Epoche 10 (Plätze l_ley1, l_ley2, l_ley3, l_ley4).

## Mauern und Türme
| ID | Ring | Radius | Knoten | Epoche |
|---|---|---|---|---|
| w_inner | Kern | 47 m | d_wall | 1 |
| w_middle | Stadt | 134 m | d_wall2 | 3 |
| w_outer | Ring | 225 m | d_wall3 | 6 |

Baustoff je Stufe: 1 palisade, 2 earth, 3 stone, 4 castle, 5 fortress, 6 bastion, 7 star, 8 bunker, 9 forcefield, 10 ward.

Turmplätze in Bau-Reihenfolge (Wellenseite, gegenüber, Seiten, Diagonalen):
- Kern (47 m, Mauer w_inner): t_kern_1 180°, t_kern_2 0°, t_kern_3 90°, t_kern_4 270°, t_kern_5 135°, t_kern_6 225°, t_kern_7 45°, t_kern_8 315°
- Stadt (134 m, Mauer w_middle): t_stadt_1 180°, t_stadt_2 0°, t_stadt_3 90°, t_stadt_4 270°, t_stadt_5 120°, t_stadt_6 210°, t_stadt_7 30°, t_stadt_8 300°, t_stadt_9 240°, t_stadt_10 330°, t_stadt_11 60°, t_stadt_12 150°
- Ring (225 m, Mauer w_outer): t_ring_1 180°, t_ring_2 0°, t_ring_3 90°, t_ring_4 270°, t_ring_5 135°, t_ring_6 225°, t_ring_7 45°, t_ring_8 315°, t_ring_9 202.5°, t_ring_10 247.5°, t_ring_11 292.5°, t_ring_12 337.5°, t_ring_13 22.5°, t_ring_14 67.5°, t_ring_15 112.5°, t_ring_16 157.5°

Seit Phase 8 bebaut der Knoten `tp_<reihe>_<n>` den Platz `t_<reihe>_<n>`; das Modell kommt vom Turmtyp des Platzes (Verteidigung › Turmtypen).
Alte Turmtypen vor Phase 8 (Migration v29 → v30 auf Kern 1–8): tw_wood, tw_bow, tw_ballista, tw_fire, tw_trebuchet, tw_cannon, tw_mortar, tw_tesla, tw_laser.

## Plätze

### Kern
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| k_hall | Hauptgebäude | Kern | 0° | 0 m | 9 m | 1 | *geplant:* undefined | hall |
| k_library | Bibliothek | Kern | 41.8° | 19 m | 6.5 m | 3 | library | library |
| s_shrine | Schrein | Kern | 80.1° | 19 m | 2.5 m | 4 | shrine | temple |
| k_temple | Tempel | Kern | 120° | 19 m | 7 m | 4 | temple | temple |
| k_fire | Lagerfeuer | Kern | 210.9° | 19 m | 2.5 m | 1 | campfire | campfire |
| k_house1 | Wohnhaus | Kern | 241.2° | 19 m | 4 m | 1 | house | house |
| k_townhall | Rathaus | Kern | 285.7° | 19 m | 7 m | 1 | b_townhall | house |
| k_ancestor | Ahnenfeuer | Kern | 327.1° | 19 m | 3 m | 2 | ancestorfire | ancestorfire |
| s_scribe | Schreiber | Kern | 358.9° | 19 m | 4 m | 3 | scribe | library |
| k_workshop | Werkstatt | Kern | 18.4° | 35 m | 5 m | 4 | b_workshop | workshop |
| k_university | Lyzeum | Kern | 43.4° | 35 m | 7 m | 4 | university | library |
| k_priests | Priesterhaus (auch: Priester) | Kern | 68.5° | 35 m | 5 m | 4 | priests | temple |
| k_pilgrims | Pilgerweg | Kern | 87.7° | 35 m | 3.5 m | 4 | pilgrims | Platzhalter |
| k_siege | Belagerungswerkstatt | Kern | 108.7° | 35 m | 6 m | 5 | *geplant:* siegeworks | Platzhalter |
| k_observatory | Sternwarte | Kern | 132.9° | 35 m | 5.5 m | 6 | *geplant:* observatory | Platzhalter |
| k_res1 | Reserve | Kern | 155.4° | 35 m | 5 m | – | *Reserve* | Platzhalter |
| k_barracks | Kaserne | Kern | 211.3° | 35 m | 7 m | 1 | b_barracks | barracks |
| k_range | Schießhaus | Kern | 237.2° | 35 m | 5.5 m | 1 | b_range | range |
| k_camp | Lager der Krieger | Kern | 261.4° | 35 m | 6 m | 1 | b_camp | workshop |
| k_hospital | Heilerhütte | Kern | 284.8° | 35 m | 5 m | 2 | b_hospital | hospital |
| s_warehouse | Lagerhaus | Kern | 308.2° | 35 m | 6 m | 2 | b_warehouse | store |
| k_stable | Stall | Kern | 333.3° | 35 m | 6 m | 3 | b_stable | stable |
| k_smithy | Kriegsschmiede | Kern | 356.6° | 35 m | 5 m | 4 | b_smithy | smithy |

### Stein & Baustoffe (0–45°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_stonestore | Steinlager | Stadt | 15.4° | 57.8 m | 5 m | 1 | stonestore | store |
| s_marblestore | Marmorlager | Stadt | 29.6° | 57.8 m | 5 m | 4 | marblestore | store |
| s_stein_res1 | Reserve | Stadt | 12.2° | 69.8 m | 5 m | – | *Reserve* | Platzhalter |
| s_mason | Steinmetz | Stadt | 23.1° | 69.8 m | 4.5 m | 2 | mason | mason |
| s_brickkiln | Brennofen | Stadt | 33.6° | 69.8 m | 4.5 m | 2 | brickkiln | brickkiln |
| s_pottery | Töpferei | Stadt | 9.3° | 81.3 m | 4 m | 2 | potworks | pottery |
| s_polisher | Steinschleiferei | Stadt | 17.9° | 81.3 m | 4 m | 4 | polisher | Platzhalter |
| s_limekiln | Kalkofen | Stadt | 26.8° | 81.3 m | 4.5 m | 5 | limekiln | Platzhalter |
| s_mortar | Mörtelmischer | Stadt | 35.7° | 81.3 m | 4 m | 5 | mortarmixer | Platzhalter |
| s_glass | Glashütte | Stadt | 9.6° | 95.3 m | 5.5 m | 6 | glassworks | Platzhalter |
| s_lens | Schleiferei | Stadt | 17.7° | 95.3 m | 4 m | 6 | lensgrinder | Platzhalter |
| s_theater | Theater | Stadt | 27° | 95.3 m | 7.5 m | 4 | theater | Platzhalter |
| s_artists | Bildhauer | Stadt | 36.6° | 95.3 m | 4.5 m | 4 | artists | Platzhalter |
| s_schools | Volksbildung | Stadt | 11.8° | 110.8 m | 5.5 m | 4 | schools | Platzhalter |
| s_festivals | Festplatz | Stadt | 23.3° | 110.8 m | 6 m | 4 | festivals | Platzhalter |
| s_runes | Runenwerkstatt | Stadt | 34.2° | 110.8 m | 4.5 m | 10 | *geplant:* runeworks | Platzhalter |
| r_stones | Steinsammler | Ring | 6.1° | 149.8 m | 6 m | 1 | stonecollector | stonepile |
| r_quarry | Steinbruch | Ring | 13.4° | 149.8 m | 10 m | 2 | quarry | quarry |
| r_clay | Lehmgrube | Ring | 21.4° | 149.8 m | 8 m | 2 | claypit | claypit |
| r_marble | Marmorbruch | Ring | 29.3° | 149.8 m | 10 m | 4 | marblequarry | Platzhalter |
| r_sand | Sandgrube | Ring | 37.3° | 149.8 m | 8 m | 5 | sandpit | Platzhalter |
| r_gravel | Steinbrecher | Ring | 5.8° | 175.8 m | 7 m | 7 | *geplant:* gravelcrusher | Platzhalter |
| r_pyramid | Pyramide | Ring | 13.6° | 175.8 m | 14 m | 4 | w_pyramid | Platzhalter |
| r_cement | Zementwerk | Ring | 22° | 175.8 m | 9 m | 7 | *geplant:* cementworks | Platzhalter |
| r_concrete | Mischanlage | Ring | 27.9° | 175.8 m | 6 m | 7 | *geplant:* mixingplant | Platzhalter |
| r_datacenter | Rechenzentrum | Ring | 33.3° | 175.8 m | 8 m | 9 | *geplant:* datacenter | Platzhalter |
| r_ailab | KI-Labor | Ring | 39.2° | 175.8 m | 7 m | 9 | *geplant:* ailab | Platzhalter |
| r_ethics | Ethikrat | Ring | 13.8° | 201.8 m | 5.5 m | 9 | *geplant:* ethicscouncil | Platzhalter |
| r_refinery | Raffinerie | Ring | 28.6° | 201.8 m | 10 m | 8 | refinery | Platzhalter |

### Erz & Schmelze (45–90°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_metalstore | Metalllager | Stadt | 59.9° | 58.3 m | 5 m | 3 | metalstore | store |
| s_steelstore | Stahllager | Stadt | 74.1° | 58.3 m | 5.5 m | 5 | steelstore | store |
| s_erz_res1 | Bleihütte | Stadt | 56.4° | 71.3 m | 5 m | 4 | leadsmelter | smelter |
| s_smelter | Schmelze | Stadt | 66.9° | 71.3 m | 5 m | 3 | smelter | smelter |
| s_foundry | Gießerei | Stadt | 77.8° | 71.3 m | 5.5 m | 3 | foundry | smelter |
| s_bellfoundry | Glockengießerei | Stadt | 56.7° | 84.8 m | 5.5 m | 5 | bellfoundry | Platzhalter |
| s_banesmith | Bannschmiede | Stadt | 67° | 84.8 m | 4.5 m | 10 | *geplant:* banesmith | Platzhalter |
| s_wire | Drahtzieherei | Stadt | 77.6° | 84.8 m | 6 m | 8 | *geplant:* wiredrawing | Platzhalter |
| s_cable | Kabelwerk | Stadt | 55.4° | 102.8 m | 6.5 m | 8 | *geplant:* cableworks | Platzhalter |
| s_crystal | Kristallzüchterei | Stadt | 64.6° | 102.8 m | 5.5 m | 10 | *geplant:* crystalfarm | Platzhalter |
| s_sanctum | Kathedrale | Stadt | 75.7° | 102.8 m | 10 m | 10 | *geplant:* sanctum | Platzhalter |
| s_electro | Elektrowerk | Stadt | 53.5° | 121.8 m | 7 m | 8 | *geplant:* electroworks | Platzhalter |
| s_electronics | Elektronikwerk | Stadt | 61.4° | 121.8 m | 7 m | 8 | *geplant:* electronicsworks | Platzhalter |
| s_optics | Optikwerk | Stadt | 68.9° | 121.8 m | 6 m | 9 | *geplant:* opticsworks | Platzhalter |
| s_battery | Akkufabrik | Stadt | 76.4° | 121.8 m | 7 m | 9 | *geplant:* batteryworks | Platzhalter |
| s_erz_res3 | Reserve | Stadt | 83.4° | 121.8 m | 5 m | – | *Reserve* | Platzhalter |
| r_copper | Kupfermine | Ring | 54° | 149.8 m | 9 m | 3 | coppermine | mine |
| r_tin | Zinnmine | Ring | 62.6° | 149.8 m | 9 m | 3 | tinmine | mine |
| r_lead | Bleimine | Ring | 71.2° | 149.8 m | 9 m | 4 | leadmine | mine |
| r_coal | Kohlemine | Ring | 80.2° | 149.8 m | 10 m | 6 | coalpit | mine |
| r_lithium | Lithiummine | Ring | 52.6° | 175.8 m | 9 m | 9 | *geplant:* lithiummine | Platzhalter |
| r_mana | Manaquelle | Ring | 58.9° | 175.8 m | 6 m | 10 | *geplant:* manaspring | Platzhalter |
| r_cathedral | Kathedrale (Wunder) | Ring | 66.8° | 175.8 m | 14 m | 5 | w_cathedral | Platzhalter |
| r_coke | Kokerei | Ring | 75.4° | 175.8 m | 8 m | 7 | *geplant:* cokery | Platzhalter |
| r_bessemer | Bessemer-Werk | Ring | 82.4° | 175.8 m | 9 m | 7 | *geplant:* bessemer | Platzhalter |
| r_rolling | Walzwerk | Ring | 53.3° | 201.8 m | 10 m | 7 | *geplant:* rollingmill | Platzhalter |
| r_powerplant | Kraftwerk (auch: Kohlekraftwerk, Ölkraftwerk) | Ring | 61.2° | 201.8 m | 10 m | 8 | powerplant | Platzhalter |
| r_siliconworks | Reinraum | Ring | 68.6° | 201.8 m | 8 m | 9 | siliconworks | Platzhalter |
| r_chipfab | Chipfabrik | Ring | 75.7° | 201.8 m | 9 m | 9 | chipfab | Platzhalter |
| r_erz_res1 | Reserve | Ring | 82.9° | 201.8 m | 8 m | – | *Reserve* | Platzhalter |

### Eisen, Gold & Maschinen (90–135°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_treasury | Schatzkammer | Stadt | 105.9° | 57.8 m | 5 m | 4 | treasury | store |
| s_toolstore | Werkzeuglager | Stadt | 120.1° | 57.8 m | 4.5 m | 1 | toolstore | store |
| s_eisen_res1 | Reserve | Stadt | 102.4° | 69.8 m | 5 m | – | *Reserve* | Platzhalter |
| s_bloomery | Rennofen | Stadt | 113.1° | 69.8 m | 4 m | 4 | bloomery | smelter |
| s_forge | Schmiede | Stadt | 123.4° | 69.8 m | 4.5 m | 4 | forge | smithy |
| s_toolsmith | Zeugschmiede | Stadt | 101° | 82.3 m | 4.5 m | 4 | toolsmith | Platzhalter |
| s_steelworks | Stahlschmiede | Stadt | 112° | 82.3 m | 5.5 m | 5 | steelworks | Platzhalter |
| s_mint | Münzprägung | Stadt | 123.3° | 82.3 m | 5 m | 4 | mint | mint |
| s_blastfurnace | Hochofen | Stadt | 101.8° | 97.3 m | 7.5 m | 6 | blastfurnace | Platzhalter |
| s_hammer | Hammerwerk (auch: Schmiede am Wasserrad) | Stadt | 111.8° | 97.3 m | 5.5 m | 5 | hammerworks | Platzhalter |
| s_cartwright | Wagnerei | Stadt | 120° | 97.3 m | 4.5 m | 4 | cartwright | workshop |
| s_roads | Wegebau | Stadt | 127.3° | 97.3 m | 4 m | 4 | roadworks | stonepile |
| s_conveyor | Förderband | Stadt | 98.5° | 113.3 m | 4.5 m | 7 | conveyor | Platzhalter |
| s_depotstore | Depot | Stadt | 107.1° | 113.3 m | 6 m | 7 | depotstore | store |
| s_scrap | Recyclinganlage | Stadt | 116.8° | 113.3 m | 6.5 m | 9 | *geplant:* recycling | Platzhalter |
| s_eisen_res2 | Reserve | Stadt | 126° | 113.3 m | 5 m | – | *Reserve* | Platzhalter |
| r_iron | Eisenmine | Ring | 98.6° | 153.8 m | 9 m | 4 | ironmine | mine |
| r_goldpan | Goldwäsche | Ring | 105.6° | 153.8 m | 6 m | 4 | goldpan | goldpan |
| r_goldmine | Goldmine | Ring | 112.7° | 153.8 m | 9 m | 4 | goldmine | mine |
| r_dome | Dom (Wunder) | Ring | 122.7° | 153.8 m | 14 m | 6 | w_dome | Platzhalter |
| r_palace | Palast (Wunder) | Ring | 99.7° | 183.8 m | 14 m | 7 | w_palace | Platzhalter |
| r_stud | Gestüt | Ring | 107.5° | 183.8 m | 9 m | 5 | stud | Platzhalter |
| l_ley1 | Ley-Brunnen | Ring | 112.2° | 183.8 m | 4 m | 10 | *geplant:* leywell | Platzhalter |
| r_steam | Kessel | Ring | 115.9° | 183.8 m | 6 m | 7 | steamengine | Platzhalter |
| r_factory | Maschinenbau | Ring | 121.2° | 183.8 m | 9 m | 7 | factory | Platzhalter |
| r_locoworks | Lokwerk | Ring | 127.8° | 183.8 m | 10 m | 7 | *geplant:* locoworks | Platzhalter |
| r_engines | Motorenwerk | Ring | 99.7° | 208.8 m | 9 m | 8 | *geplant:* engineworks | Platzhalter |
| r_vehicles | Fahrzeugwerk | Ring | 109° | 208.8 m | 9 m | 8 | *geplant:* vehicleworks | Platzhalter |
| r_robots | Roboterwerk | Ring | 118.4° | 208.8 m | 9 m | 9 | *geplant:* robotworks | Platzhalter |
| r_nanolab | Nanolabor | Ring | 127° | 208.8 m | 6 m | 9 | *geplant:* nanolab | Platzhalter |

### Waffen & Pulver (135–180°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_armorystore | Waffenkammer | Stadt | 150.2° | 57.8 m | 5 m | 1 | armory_store | store |
| s_magazine | Pulvermagazin | Stadt | 164.2° | 57.8 m | 5 m | 6 | magazinestore | store |
| s_waffen_res1 | Reserve | Stadt | 146.1° | 69.8 m | 5 m | – | *Reserve* | Platzhalter |
| s_workbench | Werkplatz | Stadt | 154.6° | 69.8 m | 3 m | 1 | workbench | workbench |
| s_tipmaker | Spitzenmacher | Stadt | 161.9° | 69.8 m | 3.5 m | 2 | tipmaker | workshop |
| s_bowyer | Bogenbauer | Stadt | 170.1° | 69.8 m | 4 m | 3 | bowyer | workshop |
| s_armorer | Rüstmacher | Stadt | 144.1° | 81.3 m | 4 m | 2 | armorer | armorer |
| s_weaponsmith | Waffenschmiede | Stadt | 152.8° | 81.3 m | 4.5 m | 4 | weaponsmith | Platzhalter |
| s_plater | Plattnerei | Stadt | 161.8° | 81.3 m | 4.5 m | 5 | platery | Platzhalter |
| s_longbow | Bogner | Stadt | 170.5° | 81.3 m | 4 m | 5 | bowmaker | Platzhalter |
| s_saltpeter | Salpetersiederei | Stadt | 143° | 94.3 m | 5 m | 6 | saltpeterworks | Platzhalter |
| s_powdermill | Pulvermühle | Stadt | 150.7° | 94.3 m | 5.5 m | 6 | powdermill | Platzhalter |
| s_cannonfoundry | Kanonengießerei | Stadt | 159.3° | 94.3 m | 6.5 m | 6 | cannonfoundry | Platzhalter |
| s_gunsmith | Büchsenmacherei | Stadt | 167.3° | 94.3 m | 4.5 m | 6 | gunsmith | Platzhalter |
| s_fletcher | Pfeilmacher | Stadt | 173.4° | 94.3 m | 3.5 m | 3 | fletcher | workshop |
| r_sulfur | Schwefelgrube | Ring | 143.8° | 153.8 m | 8 m | 6 | sulfurpit | Platzhalter |
| r_oilrig | Ölpumpe | Ring | 151.3° | 153.8 m | 6 m | 8 | oilrig | Platzhalter |
| l_ley2 | Ley-Brunnen | Ring | 157.4° | 153.8 m | 4 m | 10 | *geplant:* leywell | Platzhalter |
| r_tower | Turm der Winde (Wunder) | Ring | 166.5° | 153.8 m | 14 m | 8 | w_tower | Platzhalter |
| r_hellgate | Höllentor (Wunder) | Ring | 146° | 183.8 m | 14 m | 10 | *geplant:* w_hellgate | Platzhalter |
| r_heavengate | Himmelspforte (Wunder) | Ring | 156.7° | 183.8 m | 14 m | 10 | *geplant:* w_heavengate | Platzhalter |
| r_arms | Waffenfabrik | Ring | 165.6° | 183.8 m | 8 m | 7 | *geplant:* armsfactory | Platzhalter |
| r_ammo | Munitionsfabrik | Ring | 172.5° | 183.8 m | 8 m | 7 | *geplant:* ammofactory | Platzhalter |
| r_balloon | Ballonhalle | Ring | 143.4° | 209.8 m | 10 m | 7 | *geplant:* balloonhall | Platzhalter |
| r_armorworks | Rüstungswerk | Ring | 151.2° | 209.8 m | 9 m | 9 | *geplant:* armorworks | Platzhalter |
| r_drones | Drohnenwerk | Ring | 158.2° | 209.8 m | 7 m | 9 | *geplant:* droneworks | Platzhalter |
| r_rockets | Raketenwerk | Ring | 165.2° | 209.8 m | 9 m | 9 | *geplant:* rocketworks | Platzhalter |
| r_waffen_res3 | Reserve | Ring | 172.5° | 209.8 m | 8 m | – | *Reserve* | Platzhalter |

### Nahrung (180–225°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_granary | Vorratsgrube (auch: Nahrungslager, Speicher) | Stadt | 194.3° | 58.8 m | 4.5 m | 1 | granary | granary |
| s_coldstore | Kühlhaus | Stadt | 208.4° | 58.8 m | 6 m | 8 | *geplant:* coldstore | Platzhalter |
| s_nahrung_res1 | Reserve | Stadt | 192° | 71.8 m | 5 m | – | *Reserve* | Platzhalter |
| s_well | Brunnen | Stadt | 200.2° | 71.8 m | 2 m | 2 | well | well |
| s_oven | Steinofen | Stadt | 206.9° | 71.8 m | 3 m | 2 | oven | oven |
| s_pickling | Pökelei | Stadt | 215.1° | 71.8 m | 4 m | 3 | pickling | granary |
| s_saltworks | Salzsiederei | Stadt | 191.8° | 84.8 m | 5 m | 3 | saltworks | brickkiln |
| s_mill | Mühle | Stadt | 203.2° | 84.8 m | 6 m | 4 | mill | windmill |
| s_bakery | Bäckerei | Stadt | 214.2° | 84.8 m | 4.5 m | 4 | bakery | oven |
| s_brewery | Brauerei | Stadt | 189.6° | 98.8 m | 6 m | 6 | *geplant:* brewery | Platzhalter |
| s_potash | Siederei | Stadt | 197.4° | 98.8 m | 4.5 m | 4 | potashworks | charcoal |
| s_apothecary | Apotheke | Stadt | 204° | 98.8 m | 4 m | 5 | *geplant:* apothecary | Platzhalter |
| s_alchemy | Alchemistenlabor | Stadt | 210.6° | 98.8 m | 4.5 m | 10 | *geplant:* alchemylab | Platzhalter |
| s_shadow | Schattenkessel | Stadt | 217.5° | 98.8 m | 4.5 m | 10 | *geplant:* shadowcauldron | Platzhalter |
| s_smokehouse | Räucherei | Stadt | 202.7° | 110.8 m | 4 m | 4 | smokehouse | oven |
| r_hunt | Jagdgrund | Ring | 189.7° | 149.8 m | 10 m | 1 | hunter | hunt |
| r_bushes | Sammelplatz | Ring | 198.1° | 149.8 m | 8 m | 1 | gatherer | bushes |
| r_field | Feld | Ring | 206.4° | 149.8 m | 10 m | 2 | field | field |
| r_oats | Haferfeld | Ring | 215.5° | 149.8 m | 10 m | 5 | oatfield | Platzhalter |
| r_herbs | Kräutergarten | Ring | 186.5° | 175.8 m | 7 m | 10 | *geplant:* herbgarden | Platzhalter |
| r_elevator | Weltraumlift (Wunder) | Ring | 194.7° | 175.8 m | 14 m | 9 | w_elevator | Platzhalter |
| r_cannery | Konservenfabrik | Ring | 203.3° | 175.8 m | 8 m | 7 | *geplant:* cannery | Platzhalter |
| r_chemfactory | Chemiefabrik | Ring | 210.2° | 175.8 m | 9 m | 7 | *geplant:* chemfactory | Platzhalter |
| r_chemworks | Chemiewerk | Ring | 217.4° | 175.8 m | 9 m | 8 | *geplant:* chemworks | Platzhalter |
| r_pharma | Pharmawerk | Ring | 189° | 201.8 m | 8 m | 8 | *geplant:* pharmaworks | Platzhalter |
| r_tires | Reifenwerk | Ring | 197.5° | 201.8 m | 8 m | 8 | *geplant:* tireworks | Platzhalter |
| r_solar | Solarwerk | Ring | 206° | 201.8 m | 8 m | 9 | *geplant:* solarworks | Platzhalter |
| r_fusion | Fusionsreaktor | Ring | 215.1° | 201.8 m | 10 m | 9 | fusion | Platzhalter |

### Vieh & Felder (225–270°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_barn | Scheune | Stadt | 240.4° | 58.8 m | 6 m | 3 | barn | store |
| s_tankstore | Tanklager | Stadt | 254.6° | 58.8 m | 6 m | 8 | tankstore | store |
| s_vieh_res1 | Reserve | Stadt | 236.9° | 71.8 m | 5 m | – | *Reserve* | Platzhalter |
| s_tannery | Gerberei | Stadt | 247.5° | 71.8 m | 4.5 m | 2 | tannery | tannery |
| s_lightchamber | Lichtkammer | Stadt | 258.1° | 71.8 m | 5 m | 10 | *geplant:* lightchamber | Platzhalter |
| s_academy | Akademie | Stadt | 237.8° | 85.8 m | 7 m | 10 | *geplant:* academy | Platzhalter |
| s_vieh_res2 | Reserve | Stadt | 248.5° | 85.8 m | 5 m | – | *Reserve* | Platzhalter |
| s_elders | Ältestenrat | Stadt | 258.5° | 85.8 m | 6 m | 10 | *geplant:* elderscouncil | Platzhalter |
| s_ritual | Ritualkreis | Stadt | 233.6° | 101.8 m | 5 m | 10 | *geplant:* ritualcircle | Platzhalter |
| s_cleanstore | Reinlager | Stadt | 241.8° | 101.8 m | 5.5 m | 9 | cleanstore | store |
| s_vieh_res3 | Reserve | Stadt | 250.1° | 101.8 m | 5 m | – | *Reserve* | Platzhalter |
| s_rocketfuel | Treibstoffwerk | Stadt | 259.2° | 101.8 m | 7 m | 9 | *geplant:* rocketfuel | Platzhalter |
| s_hellmaw | Höllenschlund | Stadt | 242.1° | 117.8 m | 7 m | 10 | *geplant:* hellmaw | Platzhalter |
| l_ley3 | Ley-Brunnen | Stadt | 256.8° | 117.8 m | 3 m | 10 | *geplant:* leywell | Platzhalter |
| r_pen | Pferch | Ring | 233.3° | 149.8 m | 7 m | 2 | pen | pen |
| r_cattle | Viehweide | Ring | 242.2° | 149.8 m | 10 m | 3 | cattle | pasture |
| r_chickens | Hühnerhof | Ring | 250.8° | 149.8 m | 6 m | 3 | chickens | Platzhalter |
| r_oxen | Ochsenzucht (auch: Weide) | Ring | 259.4° | 149.8 m | 10 m | 3 | oxpasture | pasture |
| r_shipyard | Werft | Ring | 254° | 168.5 m | 9 m | 6 | *geplant:* shipyard | Platzhalter |
| f_wheel2 | Wasserrad | Ring | 265° | 179.1 m | 3 m | 4 | waterwheel2 | waterwheel |
| f_wheel1 | Wasserrad | Ring | 258° | 180.4 m | 3 m | 4 | waterwheel1 | waterwheel |

### Fasern, Stoffe & Fluss (270–315°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_reedstore | Schilflager | Stadt | 284.9° | 57.8 m | 4.5 m | 1 | reedstore | store |
| s_textil_res1 | Reserve | Stadt | 299.1° | 57.8 m | 5 m | – | *Reserve* | Platzhalter |
| s_decay | Verfallsgrube | Stadt | 280.7° | 69.8 m | 4 m | 10 | *geplant:* decaypit | Platzhalter |
| s_ropery | Seilerei | Stadt | 291.3° | 69.8 m | 5 m | 2 | ropery | weaver |
| s_weaver | Weberei | Stadt | 302.7° | 69.8 m | 5 m | 3 | weaver | weaver |
| s_linen | Webstube | Stadt | 278.5° | 81.8 m | 4 m | 3 | linenweaver | weaver |
| s_textil_res2 | Reserve | Stadt | 286.9° | 81.8 m | 5 m | – | *Reserve* | Platzhalter |
| s_fulling | Walkmühle | Stadt | 296° | 81.8 m | 5 m | 5 | fullingmill | Platzhalter |
| s_dyeworks | Färberei | Stadt | 305.1° | 81.8 m | 5 m | 5 | dyeworks | Platzhalter |
| s_parchment | Pergamenterei | Stadt | 277.8° | 96.8 m | 4 m | 5 | *geplant:* parchmentworks | Platzhalter |
| s_textil_res3 | Reserve | Stadt | 285.6° | 96.8 m | 5 m | – | *Reserve* | Platzhalter |
| s_monastery | Kloster mit Skriptorium (auch: Skriptorium) | Stadt | 295.8° | 96.8 m | 8 m | 5 | *geplant:* monastery | Platzhalter |
| s_printer | Druckerei | Stadt | 306° | 96.8 m | 5 m | 6 | printer | Platzhalter |
| s_pumpworks | Pumpwerk | Stadt | 285.2° | 111.8 m | 5 m | 6 | pumpworks | Platzhalter |
| s_textil_res4 | Reserve | Stadt | 299.8° | 111.8 m | 5 m | – | *Reserve* | Platzhalter |
| r_pasture | Schafhirte | Ring | 280.1° | 149.8 m | 10 m | 3 | shepherd | pasture |
| r_flax | Flachsfeld | Ring | 289.8° | 149.8 m | 10 m | 3 | flaxfield | field |
| r_sheep | Schäferei | Ring | 299.1° | 149.8 m | 9 m | 5 | sheepfarm | Platzhalter |
| r_dyegarden | Färbergarten | Ring | 307.2° | 149.8 m | 7 m | 5 | dyegarden | Platzhalter |
| r_reeds | Schilfsammler | Ring | 284° | 170.7 m | 6 m | 1 | reedcutter | reeds |
| r_fish | Fischer | Ring | 296° | 178.5 m | 4.5 m | 2 | fisher | dock |
| f_wheel3 | Wasserrad | Ring | 278° | 179.3 m | 3 m | 4 | waterwheel3 | waterwheel |
| f_wheel4 | Wasserrad | Ring | 290° | 183.6 m | 3 m | 4 | waterwheel4 | waterwheel |

### Holz & Forst (315–360°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_woodstore | Holzlager | Stadt | 330.4° | 57.8 m | 5 m | 1 | woodstore | store |
| s_holz_res1 | Reserve | Stadt | 344.6° | 57.8 m | 5 m | – | *Reserve* | Platzhalter |
| s_charcoal | Köhlerei (auch: Köhlerei ab L3) | Stadt | 325.2° | 70.8 m | 4.5 m | 2 | charcoal | charcoal |
| s_sawmill | Sägewerk (auch: Spaltplatz) | Stadt | 335.7° | 70.8 m | 6 m | 2 | sawmill | sawmill |
| s_platemill | Plattenwerk | Stadt | 347.4° | 70.8 m | 6 m | 3 | platemill | sawmill |
| s_glue | Leimsiederei | Stadt | 324° | 84.3 m | 4 m | 5 | glueworks | Platzhalter |
| s_carpentry | Zimmerei (auch: Zimmerei am Fluss-Knoten) | Stadt | 333.4° | 84.3 m | 5.5 m | 5 | joiner | Platzhalter |
| s_pitch | Pechsiederei | Stadt | 342.7° | 84.3 m | 4 m | 5 | pitchworks | Platzhalter |
| s_cooper | Böttcherei | Stadt | 351° | 84.3 m | 4 m | 5 | *geplant:* cooperage | Platzhalter |
| s_papermill | Papiermühle | Stadt | 323.4° | 98.8 m | 5.5 m | 6 | papermill | Platzhalter |
| s_ink | Tintenküche | Stadt | 329.9° | 98.8 m | 3.5 m | 6 | inkworks | Platzhalter |
| s_artifact | Artefaktschmiede | Stadt | 335.9° | 98.8 m | 4.5 m | 10 | *geplant:* artifactsmith | Platzhalter |
| s_golem | Golemwerk | Stadt | 343.9° | 98.8 m | 7 m | 10 | *geplant:* golemworks | Platzhalter |
| s_holz_res2 | Reserve | Stadt | 352.2° | 98.8 m | 5 m | – | *Reserve* | Platzhalter |
| r_lumber | Holzfällerplatz | Ring | 326.2° | 149.8 m | 10 m | 1 | lumberjack | lumbercamp |
| r_forest | Förster | Ring | 336.7° | 149.8 m | 9 m | 2 | forester | forester |
| l_ley4 | Ley-Brunnen | Ring | 344.8° | 149.8 m | 4 m | 10 | *geplant:* leywell | Platzhalter |
| s_windmill | Windmühle | Ring | 351.8° | 149.8 m | 6 m | 5 | b_windmill | windmill |

Insgesamt 230 Plätze, davon 18 Reserve, 145 mit vorhandenem Knoten, 66 geplant.
