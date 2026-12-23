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
- **Drei Ringe:** Kern (0–68 m), Stadt (68–160 m), Ring (160–265 m). Winkel 0° = Norden, im Uhrzeigersinn; die Wellen kommen von Süden (180°).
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
- **Fluss** im Westen (Linie 200°/398.2 m → 222°/277.6 m → 238°/220.8 m → 255°/207.1 m → 270°/204.8 m → 285°/207.1 m → 300°/218.5 m → 314°/263.9 m → 330°/398.2 m, halbe Breite 4 m), Brücken, wo Straßen ihn kreuzen.
- **Wald** im Sektor Holz (316–359°, 160–258 m, bis 480 Bäume): so dicht, wie das Lager „Bäume“ gefüllt ist; zuerst fallen die Bäume nahe am Holzfällerplatz.
- **Berge** im Osten (40–150°, ab 267 m) hinter den Minen.
- **Straßen** auf den Sektorgrenzen (0°, 45°, 90°, 135°, 180°, 225°, 270°, 315°), Torstraße im Süden breiter; ab Epoche 4 gepflastert, ab Epoche 7 Bahn auf 0° und 90°.
- **Ley-Knoten** ab Epoche 10 (Plätze l_ley1, l_ley2, l_ley3, l_ley4).

## Mauern und Türme
| ID | Ring | Radius | Knoten | Epoche |
|---|---|---|---|---|
| w_inner | Kern | 67 m | d_wall | 1 |
| w_middle | Stadt | 159 m | d_wall2 | 3 |
| w_outer | Ring | 264 m | d_wall3 | 6 |

Baustoff je Stufe: 1 palisade, 2 earth, 3 stone, 4 castle, 5 fortress, 6 bastion, 7 star, 8 bunker, 9 forcefield, 10 ward.

Turmplätze in Bau-Reihenfolge (Wellenseite, gegenüber, Seiten, Diagonalen):
- Kern (67 m, Mauer w_inner): Tore 0°, 90°, 180°, 270° – t_kern_1 175.7°, t_kern_2 4.3°, t_kern_3 85.7°, t_kern_4 265.7°, t_kern_5 94.3°, t_kern_6 184.3°, t_kern_7 355.7°, t_kern_8 274.3°
- Stadt (159 m, Mauer w_middle): Tore 0°, 45°, 90°, 135°, 180°, 225°, 270°, 315° – t_stadt_1 178.2°, t_stadt_2 1.8°, t_stadt_3 88.2°, t_stadt_4 268.2°, t_stadt_5 136.8°, t_stadt_6 226.8°, t_stadt_7 46.8°, t_stadt_8 316.8°, t_stadt_9 271.8°, t_stadt_10 358.2°, t_stadt_11 91.8°, t_stadt_12 181.8°
- Ring (264 m, Mauer w_outer): Tore 0°, 45°, 90°, 135°, 180°, 225°, 270°, 315° – t_ring_1 178.9°, t_ring_2 1.1°, t_ring_3 88.9°, t_ring_4 268.9°, t_ring_5 133.9°, t_ring_6 223.9°, t_ring_7 43.9°, t_ring_8 313.9°, t_ring_9 181.1°, t_ring_10 226.1°, t_ring_11 271.1°, t_ring_12 358.9°, t_ring_13 46.1°, t_ring_14 91.1°, t_ring_15 136.1°, t_ring_16 316.1°

Seit Phase 8 bebaut der Knoten `tp_<reihe>_<n>` den Platz `t_<reihe>_<n>`; das Modell kommt vom Turmtyp des Platzes (Verteidigung › Turmtypen).
Alte Turmtypen vor Phase 8 (Migration v29 → v30 auf Kern 1–8): tw_wood, tw_bow, tw_ballista, tw_fire, tw_trebuchet, tw_cannon, tw_mortar, tw_tesla, tw_laser.

## Plätze

### Kern
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| k_hall | Hauptgebäude | Kern | 0° | 0 m | 12 m | 1 | *geplant:* undefined | hall |
| k_ancestor | Ahnenfeuer | Kern | 315° | 15 m | 3 m | 2 | ancestorfire | ancestorfire |
| k_fire | Lagerfeuer | Kern | 226.2° | 15.1 m | 2.5 m | 1 | campfire | campfire |
| k_library | Bibliothek | Kern | 45° | 22.2 m | 6.5 m | 3 | library | library |
| k_house1 | Wohnhaus | Kern | 225.7° | 24.9 m | 4 m | 1 | house | house |
| s_scribe | Schreiber | Kern | 296.3° | 26 m | 4 m | 3 | scribe | library |
| s_warehouse | Lagerhaus | Kern | 324.6° | 26 m | 6 m | 2 | b_warehouse | store |
| k_temple | Tempel | Kern | 134.5° | 36.3 m | 7 m | 4 | temple | temple |
| s_shrine | Schrein | Kern | 23.5° | 39 m | 2.5 m | 4 | shrine | temple |
| k_priests | Priesterhaus (auch: Priester) | Kern | 48.3° | 39 m | 5 m | 4 | priests | temple |
| k_pilgrims | Pilgerweg | Kern | 71° | 39 m | 3.5 m | 4 | pilgrims | Platzhalter |
| k_townhall | Rathaus | Kern | 211.2° | 39.1 m | 7 m | 1 | b_townhall | house |
| k_barracks | Kaserne | Kern | 239.8° | 39.1 m | 7 m | 1 | b_barracks | barracks |
| k_stable | Stall | Kern | 295.1° | 40 m | 6 m | 3 | b_stable | stable |
| k_smithy | Kriegsschmiede | Kern | 317.2° | 40 m | 5 m | 4 | b_smithy | smithy |
| k_workshop | Werkstatt | Kern | 337.8° | 40 m | 5 m | 4 | b_workshop | workshop |
| k_university | Lyzeum | Kern | 315° | 55 m | 7 m | 4 | university | library |
| k_siege | Belagerungswerkstatt | Kern | 45° | 55.3 m | 6 m | 5 | *geplant:* siegeworks | Platzhalter |
| k_range | Schießhaus | Kern | 203.7° | 55.4 m | 5.5 m | 1 | b_range | range |
| k_camp | Lager der Krieger | Kern | 226.1° | 55.4 m | 6 m | 1 | b_camp | workshop |
| k_hospital | Heilerhütte | Kern | 248° | 55.4 m | 5 m | 2 | b_hospital | hospital |
| k_observatory | Sternwarte | Kern | 120.7° | 56.3 m | 5.5 m | 6 | *geplant:* observatory | Platzhalter |
| k_res1 | Reserve | Kern | 149.7° | 56.3 m | 5 m | – | *Reserve* | Platzhalter |

### Stein & Baustoffe (0–45°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_stonestore | Steinlager | Stadt | 9.7° | 81.4 m | 5 m | 1 | stonestore | store |
| s_marblestore | Marmorlager | Stadt | 18.6° | 81.4 m | 5 m | 4 | marblestore | store |
| s_stein_res1 | Reserve | Stadt | 27.5° | 81.4 m | 5 m | – | *Reserve* | Platzhalter |
| s_mason | Steinmetz | Stadt | 36° | 81.4 m | 4.5 m | 2 | mason | mason |
| s_brickkiln | Brennofen | Stadt | 8.3° | 100.2 m | 4.5 m | 2 | brickkiln | brickkiln |
| s_pottery | Töpferei | Stadt | 15.6° | 100.2 m | 4 m | 2 | potworks | pottery |
| s_polisher | Steinschleiferei | Stadt | 22.6° | 100.2 m | 4 m | 4 | polisher | Platzhalter |
| s_limekiln | Kalkofen | Stadt | 30° | 100.2 m | 4.5 m | 5 | limekiln | Platzhalter |
| s_mortar | Mörtelmischer | Stadt | 37.3° | 100.2 m | 4 m | 5 | mortarmixer | Platzhalter |
| s_glass | Glashütte | Stadt | 7.9° | 121.4 m | 5.5 m | 6 | glassworks | Platzhalter |
| s_lens | Schleiferei | Stadt | 14.6° | 121.4 m | 4 m | 6 | lensgrinder | Platzhalter |
| s_theater | Theater | Stadt | 22.3° | 121.4 m | 7.5 m | 4 | theater | Platzhalter |
| s_artists | Bildhauer | Stadt | 30.1° | 121.4 m | 4.5 m | 4 | artists | Platzhalter |
| s_schools | Volksbildung | Stadt | 37.1° | 121.4 m | 5.5 m | 4 | schools | Platzhalter |
| s_festivals | Festplatz | Stadt | 15.7° | 144.2 m | 6 m | 4 | festivals | Platzhalter |
| s_runes | Runenwerkstatt | Stadt | 30.5° | 144.2 m | 4.5 m | 10 | *geplant:* runeworks | Platzhalter |
| r_stones | Steinsammler | Ring | 5.4° | 178.5 m | 6 m | 1 | stonecollector | stonepile |
| r_quarry | Steinbruch | Ring | 11.8° | 178.5 m | 11.5 m | 2 | quarry | quarry |
| r_clay | Lehmgrube | Ring | 18.8° | 178.5 m | 9.5 m | 2 | claypit | claypit |
| r_marble | Marmorbruch | Ring | 25.8° | 178.5 m | 10 m | 4 | marblequarry | Platzhalter |
| r_sand | Sandgrube | Ring | 32.9° | 178.5 m | 8 m | 5 | sandpit | Platzhalter |
| r_gravel | Steinbrecher | Ring | 38.9° | 178.5 m | 7 m | 7 | *geplant:* gravelcrusher | Platzhalter |
| r_pyramid | Pyramide | Ring | 9.6° | 211.8 m | 19.5 m | 4 | w_pyramid | Platzhalter |
| r_cement | Zementwerk | Ring | 17.6° | 211.8 m | 9 m | 7 | *geplant:* cementworks | Platzhalter |
| r_concrete | Mischanlage | Ring | 23.4° | 211.8 m | 6 m | 7 | *geplant:* mixingplant | Platzhalter |
| r_datacenter | Rechenzentrum | Ring | 29° | 211.8 m | 8 m | 9 | *geplant:* datacenter | Platzhalter |
| r_ailab | KI-Labor | Ring | 34.8° | 211.8 m | 7 m | 9 | *geplant:* ailab | Platzhalter |
| r_ethics | Ethikrat | Ring | 40° | 211.8 m | 5.5 m | 9 | *geplant:* ethicscouncil | Platzhalter |
| r_refinery | Raffinerie | Ring | 22.5° | 245.1 m | 10 m | 8 | refinery | Platzhalter |

### Erz & Schmelze (45–90°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_metalstore | Metalllager | Stadt | 56.5° | 78.3 m | 5 m | 3 | metalstore | store |
| s_steelstore | Stahllager | Stadt | 67.5° | 78.3 m | 5.5 m | 5 | steelstore | store |
| s_erz_res1 | Bleihütte | Stadt | 78.5° | 78.3 m | 5 m | 4 | leadsmelter | smelter |
| s_smelter | Schmelze | Stadt | 54.4° | 91.3 m | 5 m | 3 | smelter | smelter |
| s_foundry | Gießerei | Stadt | 63.3° | 91.3 m | 5.5 m | 3 | foundry | smelter |
| s_bellfoundry | Glockengießerei | Stadt | 72.6° | 91.3 m | 5.5 m | 5 | bellfoundry | Platzhalter |
| s_banesmith | Bannschmiede | Stadt | 81.3° | 91.3 m | 4.5 m | 10 | *geplant:* banesmith | Platzhalter |
| s_wire | Drahtzieherei | Stadt | 56.6° | 105.3 m | 6 m | 8 | *geplant:* wiredrawing | Platzhalter |
| s_cable | Kabelwerk | Stadt | 67.9° | 105.3 m | 6.5 m | 8 | *geplant:* cableworks | Platzhalter |
| s_crystal | Kristallzüchterei | Stadt | 78.9° | 105.3 m | 5.5 m | 10 | *geplant:* crystalfarm | Platzhalter |
| s_sanctum | Kathedrale | Stadt | 57.8° | 125.8 m | 8 m | 10 | *geplant:* sanctum | Platzhalter |
| s_electro | Elektrowerk | Stadt | 67.8° | 125.8 m | 7 m | 8 | *geplant:* electroworks | Platzhalter |
| s_electronics | Elektronikwerk | Stadt | 75.5° | 125.8 m | 7 m | 8 | *geplant:* electronicsworks | Platzhalter |
| s_optics | Optikwerk | Stadt | 82.7° | 125.8 m | 6 m | 9 | *geplant:* opticsworks | Platzhalter |
| s_battery | Akkufabrik | Stadt | 60.9° | 146.8 m | 7 m | 9 | *geplant:* batteryworks | Platzhalter |
| s_erz_res3 | Reserve | Stadt | 75.6° | 146.8 m | 5 m | – | *Reserve* | Platzhalter |
| r_copper | Kupfermine | Ring | 52° | 175.8 m | 9 m | 3 | coppermine | mine |
| r_tin | Zinnmine | Ring | 58.7° | 175.8 m | 9 m | 3 | tinmine | mine |
| r_lead | Bleimine | Ring | 65.3° | 175.8 m | 9 m | 4 | leadmine | mine |
| r_coal | Kohlemine | Ring | 72.3° | 175.8 m | 10 m | 6 | coalpit | mine |
| r_lithium | Lithiummine | Ring | 79.3° | 175.8 m | 9 m | 9 | *geplant:* lithiummine | Platzhalter |
| r_mana | Manaquelle | Ring | 84.9° | 175.8 m | 6 m | 10 | *geplant:* manaspring | Platzhalter |
| r_cathedral | Kathedrale (Wunder) | Ring | 59.1° | 211.8 m | 15 m | 5 | w_cathedral | Platzhalter |
| r_coke | Kokerei | Ring | 69° | 211.8 m | 8 m | 7 | *geplant:* cokery | Platzhalter |
| r_bessemer | Bessemer-Werk | Ring | 75.5° | 211.8 m | 9 m | 7 | *geplant:* bessemer | Platzhalter |
| r_rolling | Walzwerk | Ring | 82.5° | 211.8 m | 10 m | 7 | *geplant:* rollingmill | Platzhalter |
| r_powerplant | Kraftwerk (auch: Kohlekraftwerk, Ölkraftwerk) | Ring | 54.7° | 247.8 m | 15.5 m | 8 | powerplant | Platzhalter |
| r_siliconworks | Reinraum | Ring | 63.7° | 247.8 m | 8 m | 9 | siliconworks | Platzhalter |
| r_chipfab | Chipfabrik | Ring | 72.5° | 247.8 m | 9 m | 9 | chipfab | Platzhalter |
| r_erz_res1 | Reserve | Ring | 81.2° | 247.8 m | 8 m | – | *Reserve* | Platzhalter |

### Eisen, Gold & Maschinen (90–135°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_treasury | Schatzkammer | Stadt | 100° | 81.1 m | 5 m | 4 | treasury | store |
| s_toolstore | Werkzeuglager | Stadt | 108.9° | 81.1 m | 4.5 m | 1 | toolstore | store |
| s_eisen_res1 | Reserve | Stadt | 117.8° | 81.1 m | 5 m | – | *Reserve* | Platzhalter |
| s_bloomery | Rennofen | Stadt | 126.4° | 81.1 m | 4 m | 4 | bloomery | smelter |
| s_forge | Schmiede | Stadt | 99° | 100.1 m | 4.5 m | 4 | forge | smithy |
| s_toolsmith | Zeugschmiede | Stadt | 107.3° | 100.1 m | 4.5 m | 4 | toolsmith | Platzhalter |
| s_steelworks | Stahlschmiede | Stadt | 116.2° | 100.1 m | 5.5 m | 5 | steelworks | Platzhalter |
| s_mint | Münzprägung | Stadt | 125.4° | 100.1 m | 5 m | 4 | mint | mint |
| s_blastfurnace | Hochofen | Stadt | 99.9° | 121.6 m | 7.5 m | 6 | blastfurnace | Platzhalter |
| s_hammer | Hammerwerk (auch: Schmiede am Wasserrad) | Stadt | 108.3° | 121.6 m | 5.5 m | 5 | hammerworks | Platzhalter |
| s_cartwright | Wagnerei | Stadt | 115.3° | 121.6 m | 4.5 m | 4 | cartwright | workshop |
| s_roads | Wegebau | Stadt | 121.6° | 121.6 m | 4 m | 4 | roadworks | stonepile |
| s_conveyor | Förderband | Stadt | 127.9° | 121.6 m | 4.5 m | 7 | conveyor | Platzhalter |
| s_depotstore | Depot | Stadt | 101.7° | 144.1 m | 6 m | 7 | depotstore | store |
| s_scrap | Recyclinganlage | Stadt | 113.1° | 144.1 m | 6.5 m | 9 | *geplant:* recycling | Platzhalter |
| s_eisen_res2 | Reserve | Stadt | 124.1° | 144.1 m | 5 m | – | *Reserve* | Platzhalter |
| r_iron | Eisenmine | Ring | 97.2° | 186.8 m | 9 m | 4 | ironmine | mine |
| r_goldpan | Goldwäsche | Ring | 103.1° | 186.8 m | 6 m | 4 | goldpan | goldpan |
| r_goldmine | Goldmine | Ring | 109° | 186.8 m | 9 m | 4 | goldmine | mine |
| r_dome | Dom (Wunder) | Ring | 119.8° | 186.8 m | 14 m | 6 | w_dome | Platzhalter |
| r_palace | Palast (Wunder) | Ring | 98.4° | 224.8 m | 14 m | 7 | w_palace | Platzhalter |
| r_stud | Gestüt | Ring | 105.2° | 224.8 m | 9 m | 5 | stud | Platzhalter |
| l_ley1 | Ley-Brunnen | Ring | 109.4° | 224.8 m | 4 m | 10 | *geplant:* leywell | Platzhalter |
| r_steam | Kessel | Ring | 112.9° | 224.8 m | 6 m | 7 | steamengine | Platzhalter |
| r_factory | Maschinenbau | Ring | 117.6° | 224.8 m | 9 m | 7 | factory | Platzhalter |
| r_locoworks | Lokwerk | Ring | 123.4° | 224.8 m | 10 m | 7 | *geplant:* locoworks | Platzhalter |
| r_engines | Motorenwerk | Ring | 129.2° | 224.8 m | 9 m | 8 | *geplant:* engineworks | Platzhalter |
| r_vehicles | Fahrzeugwerk | Ring | 101.9° | 249.8 m | 9 m | 8 | *geplant:* vehicleworks | Platzhalter |
| r_robots | Roboterwerk | Ring | 113.5° | 249.8 m | 9 m | 9 | *geplant:* robotworks | Platzhalter |
| r_nanolab | Nanolabor | Ring | 124.5° | 249.8 m | 6 m | 9 | *geplant:* nanolab | Platzhalter |

### Waffen & Pulver (135–180°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_armorystore | Waffenkammer | Stadt | 145.2° | 82.3 m | 5 m | 1 | armory_store | store |
| s_magazine | Pulvermagazin | Stadt | 154.7° | 82.3 m | 5 m | 6 | magazinestore | store |
| s_waffen_res1 | Reserve | Stadt | 164.1° | 82.3 m | 5 m | – | *Reserve* | Platzhalter |
| s_workbench | Werkplatz | Stadt | 172.2° | 82.3 m | 3 m | 1 | workbench | workbench |
| s_tipmaker | Spitzenmacher | Stadt | 142.2° | 102.8 m | 3.5 m | 2 | tipmaker | workshop |
| s_bowyer | Bogenbauer | Stadt | 149.1° | 102.8 m | 4 m | 3 | bowyer | workshop |
| s_armorer | Rüstmacher | Stadt | 156.2° | 102.8 m | 4 m | 2 | armorer | armorer |
| s_weaponsmith | Waffenschmiede | Stadt | 163.6° | 102.8 m | 4.5 m | 4 | weaponsmith | Platzhalter |
| s_plater | Plattnerei | Stadt | 171.3° | 102.8 m | 4.5 m | 5 | platery | Platzhalter |
| s_longbow | Bogner | Stadt | 141.9° | 124.8 m | 4 m | 5 | bowmaker | Platzhalter |
| s_saltpeter | Salpetersiederei | Stadt | 148.8° | 124.8 m | 5 m | 6 | saltpeterworks | Platzhalter |
| s_powdermill | Pulvermühle | Stadt | 156.3° | 124.8 m | 5.5 m | 6 | powdermill | Platzhalter |
| s_cannonfoundry | Kanonengießerei | Stadt | 164.6° | 124.8 m | 6.5 m | 6 | cannonfoundry | Platzhalter |
| s_gunsmith | Büchsenmacherei | Stadt | 172.4° | 124.8 m | 4.5 m | 6 | gunsmith | Platzhalter |
| s_fletcher | Pfeilmacher | Stadt | 157.4° | 145.8 m | 3.5 m | 3 | fletcher | workshop |
| r_sulfur | Schwefelgrube | Ring | 141.7° | 181.5 m | 8 m | 6 | sulfurpit | Platzhalter |
| r_oilrig | Ölpumpe | Ring | 147.5° | 181.5 m | 6 m | 8 | oilrig | Platzhalter |
| l_ley2 | Ley-Brunnen | Ring | 152° | 181.5 m | 4 m | 10 | *geplant:* leywell | Platzhalter |
| r_tower | Turm der Winde (Wunder) | Ring | 159.1° | 181.5 m | 14 m | 8 | w_tower | Platzhalter |
| r_hellgate | Höllentor (Wunder) | Ring | 169.3° | 181.5 m | 14 m | 10 | *geplant:* w_hellgate | Platzhalter |
| r_heavengate | Himmelspforte (Wunder) | Ring | 144° | 216.8 m | 14 m | 10 | *geplant:* w_heavengate | Platzhalter |
| r_arms | Waffenfabrik | Ring | 151.1° | 216.8 m | 8 m | 7 | *geplant:* armsfactory | Platzhalter |
| r_ammo | Munitionsfabrik | Ring | 156.6° | 216.8 m | 8 m | 7 | *geplant:* ammofactory | Platzhalter |
| r_balloon | Ballonhalle | Ring | 162.7° | 216.8 m | 10 m | 7 | *geplant:* balloonhall | Platzhalter |
| r_armorworks | Rüstungswerk | Ring | 169° | 216.8 m | 9 m | 9 | *geplant:* armorworks | Platzhalter |
| r_drones | Drohnenwerk | Ring | 174.6° | 216.8 m | 7 m | 9 | *geplant:* droneworks | Platzhalter |
| r_rockets | Raketenwerk | Ring | 150.3° | 247.1 m | 9 m | 9 | *geplant:* rocketworks | Platzhalter |
| r_waffen_res3 | Reserve | Ring | 165.1° | 247.1 m | 8 m | – | *Reserve* | Platzhalter |

### Nahrung (180–225°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_granary | Vorratsgrube (auch: Nahrungslager, Speicher) | Stadt | 190.2° | 85.6 m | 4.5 m | 1 | granary | granary |
| s_coldstore | Kühlhaus | Stadt | 200.3° | 85.6 m | 6 m | 8 | *geplant:* coldstore | Platzhalter |
| s_nahrung_res1 | Reserve | Stadt | 210.8° | 85.6 m | 5 m | – | *Reserve* | Platzhalter |
| s_well | Brunnen | Stadt | 218.5° | 85.6 m | 2.8 m | 2 | well | well |
| s_oven | Steinofen | Stadt | 186.7° | 113.3 m | 3 m | 2 | oven | oven |
| s_pickling | Pökelei | Stadt | 193.1° | 113.3 m | 4 m | 3 | pickling | granary |
| s_saltworks | Salzsiederei | Stadt | 200.5° | 113.3 m | 5 m | 3 | saltworks | brickkiln |
| s_mill | Mühle | Stadt | 208.9° | 113.3 m | 6 m | 4 | mill | windmill |
| s_bakery | Bäckerei | Stadt | 217.1° | 113.3 m | 4.5 m | 4 | bakery | oven |
| s_brewery | Brauerei | Stadt | 188.1° | 141 m | 6 m | 6 | *geplant:* brewery | Platzhalter |
| s_potash | Siederei | Stadt | 194.8° | 141 m | 4.5 m | 4 | potashworks | charcoal |
| s_apothecary | Apotheke | Stadt | 200.8° | 141 m | 4 m | 5 | *geplant:* apothecary | Platzhalter |
| s_alchemy | Alchemistenlabor | Stadt | 206.7° | 141 m | 4.5 m | 10 | *geplant:* alchemylab | Platzhalter |
| s_shadow | Schattenkessel | Stadt | 212.9° | 141 m | 4.5 m | 10 | *geplant:* shadowcauldron | Platzhalter |
| s_smokehouse | Räucherei | Stadt | 218.8° | 141 m | 4 m | 4 | smokehouse | oven |
| r_hunt | Jagdgrund | Ring | 188.6° | 178.5 m | 10 m | 1 | hunter | hunt |
| r_bushes | Sammelplatz | Ring | 196° | 178.5 m | 8 m | 1 | gatherer | bushes |
| r_field | Feld | Ring | 203.4° | 178.5 m | 10 m | 2 | field | field |
| r_oats | Haferfeld | Ring | 211.4° | 178.5 m | 10 m | 5 | oatfield | Platzhalter |
| r_herbs | Kräutergarten | Ring | 218.5° | 178.5 m | 7 m | 10 | *geplant:* herbgarden | Platzhalter |
| r_elevator | Weltraumlift (Wunder) | Ring | 189.2° | 211.8 m | 14 m | 9 | w_elevator | Platzhalter |
| r_cannery | Konservenfabrik | Ring | 196.3° | 211.8 m | 8 m | 7 | *geplant:* cannery | Platzhalter |
| r_chemfactory | Chemiefabrik | Ring | 202° | 211.8 m | 9 m | 7 | *geplant:* chemfactory | Platzhalter |
| r_chemworks | Chemiewerk | Ring | 208° | 211.8 m | 9 m | 8 | *geplant:* chemworks | Platzhalter |
| r_pharma | Pharmawerk | Ring | 213.8° | 211.8 m | 8 m | 8 | *geplant:* pharmaworks | Platzhalter |
| r_tires | Reifenwerk | Ring | 219.2° | 211.8 m | 8 m | 8 | *geplant:* tireworks | Platzhalter |
| r_solar | Solarwerk | Ring | 194.7° | 245.1 m | 8 m | 9 | *geplant:* solarworks | Platzhalter |
| r_fusion | Fusionsreaktor | Ring | 209.5° | 245.1 m | 10 m | 9 | fusion | Platzhalter |

### Vieh & Felder (225–270°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_barn | Scheune | Stadt | 237.2° | 81.4 m | 6 m | 3 | barn | store |
| s_tankstore | Tanklager | Stadt | 248.6° | 81.4 m | 6 m | 8 | tankstore | store |
| s_vieh_res1 | Reserve | Stadt | 259.2° | 81.4 m | 5 m | – | *Reserve* | Platzhalter |
| s_tannery | Gerberei | Stadt | 233.5° | 101.7 m | 4.5 m | 2 | tannery | tannery |
| s_lightchamber | Lichtkammer | Stadt | 241.7° | 101.7 m | 5 m | 10 | *geplant:* lightchamber | Platzhalter |
| s_academy | Akademie | Stadt | 251.3° | 101.7 m | 7 m | 10 | *geplant:* academy | Platzhalter |
| s_vieh_res2 | Reserve | Stadt | 260.9° | 101.7 m | 5 m | – | *Reserve* | Platzhalter |
| s_elders | Ältestenrat | Stadt | 233° | 122.9 m | 6 m | 10 | *geplant:* elderscouncil | Platzhalter |
| s_ritual | Ritualkreis | Stadt | 240° | 122.9 m | 5 m | 10 | *geplant:* ritualcircle | Platzhalter |
| s_cleanstore | Reinlager | Stadt | 246.8° | 122.9 m | 5.5 m | 9 | cleanstore | store |
| s_vieh_res3 | Reserve | Stadt | 253.6° | 122.9 m | 5 m | – | *Reserve* | Platzhalter |
| s_rocketfuel | Treibstoffwerk | Stadt | 261.1° | 122.9 m | 7 m | 9 | *geplant:* rocketfuel | Platzhalter |
| s_hellmaw | Höllenschlund | Stadt | 241.7° | 144.2 m | 7 m | 10 | *geplant:* hellmaw | Platzhalter |
| l_ley3 | Ley-Brunnen | Stadt | 256.4° | 144.2 m | 3 m | 10 | *geplant:* leywell | Platzhalter |
| r_pen | Pferch | Ring | 233.4° | 174.8 m | 11 m | 2 | pen | pen |
| r_cattle | Viehweide | Ring | 242.3° | 174.8 m | 10 m | 3 | cattle | pasture |
| r_chickens | Hühnerhof | Ring | 251° | 174.8 m | 6 m | 3 | chickens | Platzhalter |
| r_oxen | Ochsenzucht (auch: Weide) | Ring | 259.7° | 174.8 m | 10 m | 3 | oxpasture | pasture |
| r_shipyard | Werft | Ring | 254° | 193.9 m | 9 m | 6 | *geplant:* shipyard | Platzhalter |
| f_wheel2 | Wasserrad | Ring | 265° | 204 m | 3 m | 4 | waterwheel2 | waterwheel |
| f_wheel1 | Wasserrad | Ring | 258° | 205.5 m | 3 m | 4 | waterwheel1 | waterwheel |

### Fasern, Stoffe & Fluss (270–315°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_reedstore | Schilflager | Stadt | 279.3° | 80.2 m | 4.5 m | 1 | reedstore | store |
| s_textil_res1 | Reserve | Stadt | 288.1° | 80.2 m | 5 m | – | *Reserve* | Platzhalter |
| s_decay | Verfallsgrube | Stadt | 296.6° | 80.2 m | 4 m | 10 | *geplant:* decaypit | Platzhalter |
| s_ropery | Seilerei | Stadt | 305° | 80.2 m | 5 m | 2 | ropery | weaver |
| s_weaver | Weberei | Stadt | 279.6° | 96.9 m | 5 m | 3 | weaver | weaver |
| s_linen | Webstube | Stadt | 288° | 96.9 m | 4 m | 3 | linenweaver | weaver |
| s_textil_res2 | Reserve | Stadt | 296.4° | 96.9 m | 5 m | – | *Reserve* | Platzhalter |
| s_fulling | Walkmühle | Stadt | 305.4° | 96.9 m | 5 m | 5 | fullingmill | Platzhalter |
| s_dyeworks | Färberei | Stadt | 277.2° | 121.7 m | 5 m | 5 | dyeworks | Platzhalter |
| s_parchment | Pergamenterei | Stadt | 283.5° | 121.7 m | 4 m | 5 | *geplant:* parchmentworks | Platzhalter |
| s_textil_res3 | Reserve | Stadt | 289.7° | 121.7 m | 5 m | – | *Reserve* | Platzhalter |
| s_monastery | Kloster mit Skriptorium (auch: Skriptorium) | Stadt | 300.2° | 121.7 m | 8 m | 5 | *geplant:* monastery | Platzhalter |
| s_printer | Druckerei | Stadt | 281.5° | 146.4 m | 5 m | 6 | printer | Platzhalter |
| s_pumpworks | Pumpwerk | Stadt | 292.5° | 146.4 m | 5 m | 6 | pumpworks | Platzhalter |
| s_textil_res4 | Reserve | Stadt | 303.5° | 146.4 m | 5 m | – | *Reserve* | Platzhalter |
| r_pasture | Schafhirte | Ring | 279.9° | 174.8 m | 10 m | 3 | shepherd | pasture |
| r_flax | Flachsfeld | Ring | 289.5° | 174.8 m | 10 m | 3 | flaxfield | field |
| r_sheep | Schäferei | Ring | 298.8° | 174.8 m | 9 m | 5 | sheepfarm | Platzhalter |
| r_dyegarden | Färbergarten | Ring | 307° | 174.8 m | 7 m | 5 | dyegarden | Platzhalter |
| r_reeds | Schilfsammler | Ring | 284° | 195.9 m | 6 m | 1 | reedcutter | reeds |
| f_wheel3 | Wasserrad | Ring | 278° | 204.3 m | 3 m | 4 | waterwheel3 | waterwheel |
| r_fish | Fischer | Ring | 296° | 204.6 m | 4.5 m | 2 | fisher | dock |
| f_wheel4 | Wasserrad | Ring | 290° | 209.2 m | 3 m | 4 | waterwheel4 | waterwheel |

### Holz & Forst (315–360°)
| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |
|---|---|---|---|---|---|---|---|---|
| s_woodstore | Holzlager | Stadt | 326.9° | 81.3 m | 5 m | 1 | woodstore | store |
| s_holz_res1 | Reserve | Stadt | 338° | 81.3 m | 5 m | – | *Reserve* | Platzhalter |
| s_charcoal | Köhlerei (auch: Köhlerei ab L3) | Stadt | 348.8° | 81.3 m | 4.5 m | 2 | charcoal | charcoal |
| s_sawmill | Sägewerk (auch: Spaltplatz) | Stadt | 325° | 101.3 m | 6 m | 2 | sawmill | sawmill |
| s_platemill | Plattenwerk | Stadt | 334.4° | 101.3 m | 6 m | 3 | platemill | sawmill |
| s_glue | Leimsiederei | Stadt | 342.6° | 101.3 m | 4 m | 5 | glueworks | Platzhalter |
| s_carpentry | Zimmerei (auch: Zimmerei am Fluss-Knoten) | Stadt | 350.6° | 101.3 m | 5.5 m | 5 | joiner | Platzhalter |
| s_pitch | Pechsiederei | Stadt | 322.6° | 121.8 m | 4 m | 5 | pitchworks | Platzhalter |
| s_cooper | Böttcherei | Stadt | 329.6° | 121.8 m | 4 m | 5 | *geplant:* cooperage | Platzhalter |
| s_papermill | Papiermühle | Stadt | 337.4° | 121.8 m | 5.5 m | 6 | papermill | Platzhalter |
| s_ink | Tintenküche | Stadt | 344.9° | 121.8 m | 3.5 m | 6 | inkworks | Platzhalter |
| s_artifact | Artefaktschmiede | Stadt | 352° | 121.8 m | 4.5 m | 10 | *geplant:* artifactsmith | Platzhalter |
| s_golem | Golemwerk | Stadt | 330.9° | 143.3 m | 7 m | 10 | *geplant:* golemworks | Platzhalter |
| s_holz_res2 | Reserve | Stadt | 345.7° | 143.3 m | 5 m | – | *Reserve* | Platzhalter |
| r_lumber | Holzfällerplatz | Ring | 325.6° | 211.8 m | 10 m | 1 | lumberjack | lumbercamp |
| r_forest | Förster | Ring | 335.6° | 211.8 m | 9 m | 2 | forester | forester |
| l_ley4 | Ley-Brunnen | Ring | 344° | 211.8 m | 4 m | 10 | *geplant:* leywell | Platzhalter |
| s_windmill | Windmühle | Ring | 351.6° | 211.8 m | 6 m | 5 | b_windmill | windmill |

Insgesamt 230 Plätze, davon 18 Reserve, 145 mit vorhandenem Knoten, 66 geplant.
