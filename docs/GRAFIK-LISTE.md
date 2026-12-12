# Grafik-Liste: alles, was gebaut oder gezeichnet werden muss

Automatisch erzeugt aus den Spieldaten (`npm run grafik:doc`, Skript `scripts/ki-modelle/grafik-liste.ts`) – nicht von Hand ändern.
Gebäude laufen über die KI-Kette auf dem PC (`docs/KI-MODELLE.md`, `scripts/ki-modelle/gebaeude.json`); Figuren, Tiere und Fahrzeuge sind dort noch nicht enthalten.
**Status:** „vorhanden“ = im Spiel, „geplant“ = Platz/Name steht fest, Inhalt kommt in einer späteren Phase.

## Übersicht

| Gruppe | Anzahl |
|---|---|
| Gebäude, Zonen, Wunder (Kartenplätze) | 212 |
| Landschaft | 7 |
| Türme | 9 |
| Mauer-Materialien | 10 |
| Bewegliche Teile | 17 |
| Held (Klassen) | 2 |
| Armee-Einheiten | 22 |
| Miliz-Ränge | 5 |
| Gegner-Figuren | 105 |
| Bosse | 10 |
| Bewohner-Grundkörper (10 Epochen × m/w) | 20 |
| Berufe (Werkzeug/Kleidung) | 130 |
| Tiere | 8 |
| Fahrzeuge | 6 |
| **Gesamt** | **563** |

## 1. Gebäude, Zonen und Wunder (Kartenplätze)

Je Platz ein 3D-Modell. Wasserräder teilen sich ein Modell. „beweglich“ = ohne das bewegliche Teil bauen (siehe Abschnitt 4).

### Epoche 1 Urzeit (19)

| Name | Kennung | Status | Bauart |
|---|---|---|---|
| Hauptgebäude | k_hall | geplant | fest |
| Lagerfeuer | campfire | vorhanden | fest |
| Wohnhaus | house | vorhanden | fest |
| Rathaus | b_townhall | vorhanden | fest |
| Kaserne | b_barracks | vorhanden | fest |
| Schießhaus | b_range | vorhanden | fest |
| Lager der Krieger | b_camp | vorhanden | fest |
| Steinlager | stonestore | vorhanden | fest |
| Werkzeuglager | toolstore | vorhanden | fest |
| Waffenkammer | armory_store | vorhanden | fest |
| Werkplatz | workbench | vorhanden | fest |
| Vorratsgrube | granary | vorhanden | fest |
| Schilflager | reedstore | vorhanden | fest |
| Holzlager | woodstore | vorhanden | fest |
| Steinsammler | stonecollector | vorhanden | fest |
| Jagdgrund | hunter | vorhanden | fest |
| Sammelplatz | gatherer | vorhanden | fest |
| Schilfsammler | reedcutter | vorhanden | fest |
| Holzfällerplatz | lumberjack | vorhanden | fest |

### Epoche 2 Jungsteinzeit (20)

| Name | Kennung | Status | Bauart |
|---|---|---|---|
| Ahnenfeuer | ancestorfire | vorhanden | fest |
| Heilerhütte | b_hospital | vorhanden | fest |
| Lagerhaus | b_warehouse | vorhanden | fest |
| Steinmetz | mason | vorhanden | fest |
| Brennofen | brickkiln | vorhanden | fest |
| Töpferei | potworks | vorhanden | fest |
| Spitzenmacher | tipmaker | vorhanden | fest |
| Rüstmacher | armorer | vorhanden | fest |
| Brunnen | well | vorhanden | fest |
| Steinofen | oven | vorhanden | fest |
| Gerberei | tannery | vorhanden | fest |
| Seilerei | ropery | vorhanden | fest |
| Köhlerei | charcoal | vorhanden | fest |
| Sägewerk | sawmill | vorhanden | fest |
| Steinbruch | quarry | vorhanden | fest |
| Lehmgrube | claypit | vorhanden | fest |
| Feld | field | vorhanden | fest |
| Pferch | pen | vorhanden | fest |
| Fischer | fisher | vorhanden | fest |
| Förster | forester | vorhanden | fest |

### Epoche 3 Bronzezeit (22)

| Name | Kennung | Status | Bauart |
|---|---|---|---|
| Schreiber | scribe | vorhanden | fest |
| Bibliothek | library | vorhanden | fest |
| Stall | b_stable | vorhanden | fest |
| Metalllager | metalstore | vorhanden | fest |
| Schmelze | smelter | vorhanden | fest |
| Gießerei | foundry | vorhanden | fest |
| Bogenbauer | bowyer | vorhanden | fest |
| Pfeilmacher | fletcher | vorhanden | fest |
| Pökelei | pickling | vorhanden | fest |
| Salzsiederei | saltworks | vorhanden | fest |
| Scheune | barn | vorhanden | fest |
| Weberei | weaver | vorhanden | fest |
| Webstube | linenweaver | vorhanden | fest |
| Plattenwerk | platemill | vorhanden | fest |
| Leimsiederei | glueworks | geplant | fest |
| Kupfermine | coppermine | vorhanden | fest |
| Zinnmine | tinmine | vorhanden | fest |
| Viehweide | cattle | vorhanden | fest |
| Hühnerhof | chickens | vorhanden | fest |
| Ochsenzucht | oxpasture | vorhanden | fest |
| Schafhirte | shepherd | vorhanden | fest |
| Flachsfeld | flaxfield | vorhanden | fest |

### Epoche 4 Eisenzeit (37)

| Name | Kennung | Status | Bauart |
|---|---|---|---|
| Schrein | shrine | vorhanden | fest |
| Tempel | temple | vorhanden | fest |
| Werkstatt | b_workshop | vorhanden | fest |
| Lyzeum | university | vorhanden | fest |
| Priesterhaus | priests | vorhanden | fest |
| Pilgerweg | pilgrims | vorhanden | fest |
| Kriegsschmiede | b_smithy | vorhanden | fest |
| Marmorlager | marblestore | vorhanden | fest |
| Steinschleiferei | polisher | vorhanden | fest |
| Theater | theater | vorhanden | fest |
| Bildhauer | artists | vorhanden | fest |
| Volksbildung | schools | vorhanden | fest |
| Festplatz | festivals | vorhanden | fest |
| Bleihütte | leadsmelter | vorhanden | fest |
| Schatzkammer | treasury | vorhanden | fest |
| Rennofen | bloomery | vorhanden | fest |
| Schmiede | forge | vorhanden | fest |
| Zeugschmiede | toolsmith | vorhanden | fest |
| Münzprägung | mint | vorhanden | fest |
| Wagnerei | cartwright | vorhanden | fest |
| Wegebau | roadworks | vorhanden | fest |
| Waffenschmiede | weaponsmith | vorhanden | fest |
| Mühle | mill | vorhanden | beweglich (Wasserrad) |
| Bäckerei | bakery | vorhanden | fest |
| Siederei | potashworks | vorhanden | fest |
| Räucherei | smokehouse | vorhanden | fest |
| Zimmerei | carpentry | geplant | fest |
| Marmorbruch | marblequarry | vorhanden | fest |
| Pyramide | w_pyramid | vorhanden | fest |
| Bleimine | leadmine | vorhanden | fest |
| Eisenmine | ironmine | vorhanden | fest |
| Goldwäsche | goldpan | vorhanden | fest |
| Goldmine | goldmine | vorhanden | fest |
| Wasserrad | waterwheel1 | vorhanden | fest |
| Wasserrad | waterwheel2 | vorhanden | fest |
| Wasserrad | waterwheel3 | vorhanden | fest |
| Wasserrad | waterwheel4 | vorhanden | fest |

### Epoche 5 Mittelalter (22)

| Name | Kennung | Status | Bauart |
|---|---|---|---|
| Belagerungswerkstatt | siegeworks | geplant | fest |
| Kalkofen | limekiln | geplant | fest |
| Mörtelmischer | mortarmixer | geplant | fest |
| Stahllager | steelstore | vorhanden | fest |
| Glockengießerei | bellfoundry | geplant | fest |
| Stahlschmiede | steelworks | vorhanden | fest |
| Hammerwerk | hammerworks | geplant | beweglich (Wasserrad + Schwanzhammer) |
| Plattnerei | platery | geplant | fest |
| Bogner | bowmaker | geplant | fest |
| Apotheke | apothecary | geplant | fest |
| Walkmühle | fullingmill | geplant | beweglich (Wasserrad) |
| Färberei | dyeworks | geplant | fest |
| Pergamenterei | parchmentworks | geplant | fest |
| Kloster mit Skriptorium | monastery | geplant | fest |
| Pechsiederei | pitchworks | geplant | fest |
| Böttcherei | cooperage | geplant | fest |
| Kathedrale (Wunder) | w_cathedral | vorhanden | fest |
| Gestüt | stud | geplant | fest |
| Haferfeld | oatfield | geplant | fest |
| Schäferei | sheepfarm | geplant | fest |
| Färbergarten | dyegarden | geplant | fest |
| Windmühle | b_windmill | vorhanden | beweglich (Windmühlenflügel) |

### Epoche 6 Renaissance (18)

| Name | Kennung | Status | Bauart |
|---|---|---|---|
| Sternwarte | observatory | geplant | beweglich (Drehbare Sternwarten-Kuppel mit Fernrohr) |
| Glashütte | glassworks | geplant | fest |
| Schleiferei | lensgrinder | geplant | fest |
| Hochofen | blastfurnace | vorhanden | beweglich (Gebläse-Wasserrad) |
| Pulvermagazin | magazinestore | vorhanden | fest |
| Salpetersiederei | saltpeterworks | vorhanden | fest |
| Pulvermühle | powdermill | vorhanden | fest |
| Kanonengießerei | cannonfoundry | geplant | fest |
| Büchsenmacherei | gunsmith | geplant | fest |
| Brauerei | brewery | geplant | fest |
| Druckerei | printer | vorhanden | fest |
| Pumpwerk | pumpworks | geplant | beweglich (Balancier-Hebel & Pumpengestänge) |
| Papiermühle | papermill | vorhanden | beweglich (Wasserrad) |
| Tintenküche | inkworks | geplant | fest |
| Kohlemine | coalpit | vorhanden | beweglich (Förderturm-Seilscheibe) |
| Dom (Wunder) | w_dome | vorhanden | fest |
| Schwefelgrube | sulfurpit | geplant | fest |
| Werft | shipyard | geplant | fest |

### Epoche 7 Industrialisierung (17)

| Name | Kennung | Status | Bauart |
|---|---|---|---|
| Förderband | conveyor | vorhanden | fest |
| Depot | depotstore | vorhanden | fest |
| Steinbrecher | gravelcrusher | geplant | fest |
| Zementwerk | cementworks | geplant | beweglich (Drehrohrofen-Trommel) |
| Mischanlage | mixingplant | geplant | beweglich (Rotierende Mischtrommel) |
| Kokerei | cokery | geplant | fest |
| Bessemer-Werk | bessemer | geplant | fest |
| Walzwerk | rollingmill | geplant | fest |
| Palast (Wunder) | w_palace | vorhanden | fest |
| Kessel | steamengine | vorhanden | fest |
| Maschinenbau | factory | vorhanden | fest |
| Lokwerk | locoworks | geplant | fest |
| Waffenfabrik | armsfactory | geplant | fest |
| Munitionsfabrik | ammofactory | geplant | fest |
| Ballonhalle | balloonhall | geplant | fest |
| Konservenfabrik | cannery | geplant | fest |
| Chemiefabrik | chemfactory | geplant | fest |

### Epoche 8 Moderne (15)

| Name | Kennung | Status | Bauart |
|---|---|---|---|
| Drahtzieherei | wiredrawing | geplant | fest |
| Kabelwerk | cableworks | geplant | fest |
| Elektrowerk | electroworks | geplant | fest |
| Elektronikwerk | electronicsworks | geplant | fest |
| Kühlhaus | coldstore | geplant | fest |
| Tanklager | tankstore | vorhanden | fest |
| Raffinerie | refinery | vorhanden | fest |
| Kraftwerk | powerplant | vorhanden | fest |
| Motorenwerk | engineworks | geplant | fest |
| Fahrzeugwerk | vehicleworks | geplant | fest |
| Ölpumpe | oilrig | vorhanden | beweglich (Pferdekopf-Pumpenarm) |
| Turm der Winde (Wunder) | w_tower | vorhanden | beweglich (Windturbinen-Rotor) |
| Chemiewerk | chemworks | geplant | fest |
| Pharmawerk | pharmaworks | geplant | fest |
| Reifenwerk | tireworks | geplant | fest |

### Epoche 9 Zukunft (20)

| Name | Kennung | Status | Bauart |
|---|---|---|---|
| Optikwerk | opticsworks | geplant | fest |
| Akkufabrik | batteryworks | geplant | fest |
| Recyclinganlage | recycling | geplant | fest |
| Reinlager | cleanstore | vorhanden | fest |
| Treibstoffwerk | rocketfuel | geplant | fest |
| Sandgrube | sandpit | vorhanden | fest |
| Rechenzentrum | datacenter | geplant | fest |
| KI-Labor | ailab | geplant | fest |
| Ethikrat | ethicscouncil | geplant | fest |
| Lithiummine | lithiummine | geplant | fest |
| Reinraum | siliconworks | vorhanden | fest |
| Chipfabrik | chipfab | vorhanden | fest |
| Roboterwerk | robotworks | geplant | fest |
| Nanolabor | nanolab | geplant | fest |
| Rüstungswerk | armorworks | geplant | fest |
| Drohnenwerk | droneworks | geplant | fest |
| Raketenwerk | rocketworks | geplant | fest |
| Weltraumlift (Wunder) | w_elevator | vorhanden | beweglich (Aufzugs-Kapsel (Climber) & Seil) |
| Solarwerk | solarworks | geplant | fest |
| Fusionsreaktor | fusion | vorhanden | fest |

### Epoche 10 Magie & Glaube (22)

| Name | Kennung | Status | Bauart |
|---|---|---|---|
| Runenwerkstatt | runeworks | geplant | beweglich (Schwebender Kristall-Obelisk) |
| Bannschmiede | banesmith | geplant | fest |
| Kristallzüchterei | crystalfarm | geplant | fest |
| Kathedrale | sanctum | geplant | fest |
| Alchemistenlabor | alchemylab | geplant | fest |
| Schattenkessel | shadowcauldron | geplant | fest |
| Lichtkammer | lightchamber | geplant | fest |
| Akademie | academy | geplant | fest |
| Ältestenrat | elderscouncil | geplant | fest |
| Ritualkreis | ritualcircle | geplant | fest |
| Höllenschlund | hellmaw | geplant | fest |
| Ley-Brunnen | leywell | geplant | beweglich (Kreisende Runen-Monolithen) |
| Verfallsgrube | decaypit | geplant | fest |
| Artefaktschmiede | artifactsmith | geplant | beweglich (Schwebender Goldring) |
| Golemwerk | golemworks | geplant | fest |
| Manaquelle | manaspring | geplant | fest |
| Ley-Brunnen | leywell | geplant | beweglich (Kreisende Runen-Monolithen) |
| Ley-Brunnen | leywell | geplant | beweglich (Kreisende Runen-Monolithen) |
| Höllentor (Wunder) | w_hellgate | geplant | fest |
| Himmelspforte (Wunder) | w_heavengate | geplant | fest |
| Kräutergarten | herbgarden | geplant | fest |
| Ley-Brunnen | leywell | geplant | beweglich (Kreisende Runen-Monolithen) |

## 2. Landschaft

Kein Bauplatz, aber auf der Karte sichtbar – braucht eigenes Design. Quelle: `mapLandscape` in `src/data/map.ts`.

| Was | Wo | Modelle |
|---|---|---|
| Wald (Knoten „Wald“) | bis 260 Bäume im Sektor Holz, dichter oder lichter je nach Vorrat „Bäume“ | Baum-Modelle (2–3 Arten, als Instanzen), Baumstumpf, Setzling (Förster) |
| Wilde Bäume | verstreut rund um das Dorf | dieselben Baum-Modelle, dunkler |
| Fluss | im Westen, mit Ufer für Schilf, Fischer und Wasserräder | Wasser-Material, Ufer, Schilfbüschel |
| Brücke | wo Straßen den Fluss kreuzen | Holzbrücke; ab Epoche 4 Stein |
| Berge und Hänge | hinter den Minen im Osten | Felsen, Hangkulisse |
| Straßen | auf den Sektorgrenzen, breite Torstraße im Süden | Erdweg; gepflastert ab Epoche 4, Bahngleise ab Epoche 7 |
| Ley-Steine | 4 Ley-Knoten, erst ab Epoche 10 | leuchtender Stein (Magie) |

## 3. Türme und Mauern

| Name | Kennung | Schadensart |
|---|---|---|
| Holzturm | tw_wood | Stich |
| Bogenturm | tw_bow | Stich |
| Ballista | tw_ballista | Stich |
| Feuerturm | tw_fire | Feuer |
| Trebuchet | tw_trebuchet | Wucht |
| Kanonenturm | tw_cannon | Explosion |
| Mörser | tw_mortar | Explosion |
| Elektroturm | tw_tesla | Elektro |
| Laserturm | tw_laser | Energie |

Mauer-Materialien je Stufe (je ein Mauerstück + Tor): palisade, earth, stone, castle, fortress, bastion, star, bunker, forcefield, ward.

## 4. Bewegliche Teile (eigene Modelle, Three.js dreht sie)

| Teil | Kennung | Herkunft | an |
|---|---|---|---|
| Wasserrad | part_waterwheel | Three.js (Code) | mill, waterwheel, hammerworks, fullingmill, blastfurnace, papermill |
| Windmühlenflügel | part_windmill_sails | Three.js (Code) | b_windmill |
| Windturbinen-Rotor | part_wind_turbine | Three.js (Code) | w_tower |
| Drehbare Sternwarten-Kuppel mit Fernrohr | part_observatory_dome | Three.js (Code) | observatory |
| Förderturm-Seilscheibe | part_pulley_wheel | Three.js (Code) | coalpit |
| Balancier-Hebel & Pumpengestänge | part_pump_beam | Three.js (Code) | pumpworks |
| Drehrohrofen-Trommel | part_rotary_kiln | Three.js (Code) | cementworks |
| Rotierende Mischtrommel | part_mixer_drum | Three.js (Code) | mixingplant |
| Pferdekopf-Pumpenarm | part_pumpjack_beam | Three.js (Code) | oilrig |
| Aufzugs-Kapsel (Climber) & Seil | part_elevator_climber | Three.js (Code) | w_elevator |
| Drehbare Balliste | part_ballista | KI-Modell | tw_ballista |
| Trebuchet-Gestell & Wurfarm | part_trebuchet | KI-Modell | tw_trebuchet |
| Drehbarer Mörser auf Lafette | part_mortar | KI-Modell | tw_mortar |
| Drehbarer Laser-Kopf | part_laser_turret | KI-Modell | tw_laser |
| Schwebender Kristall-Obelisk | part_floating_crystal | Three.js (Code) | runeworks |
| Kreisende Runen-Monolithen | part_floating_monoliths | Three.js (Code) | leywell |
| Schwebender Goldring | part_floating_ring | Three.js (Code) | artifactsmith |

## 5. Held

Eine Figur je Klasse. Vorschlag: Ausrüstung wächst mit der Epoche (bis zu 10 Varianten je Klasse).

| Klasse | Waffe / Schadensart |
|---|---|
| Held Nahkampf | Nahkampf, Hieb |
| Held Fernkampf | Fernkampf, Stich |

## 6. Armee-Einheiten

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

**Miliz (Bürgerwehr):** Bewohner mit einfacher Bewaffnung, je Epoche besser ausgerüstet. Ränge (Abzeichen/Kleidung unterscheiden): Rekrut/Rekrutin, Wache, Veteran/Veteranin, Feldwebel/Feldwebelin, Hauptmann/Hauptfrau.

## 7. Gegner

Gegner-Arten ziehen mit jeder Epoche unter neuem Namen und neuem Aussehen mit. Jede Zeile ist eine eigene Figur. Heißt ein Gegner wie eine eigene Einheit (z. B. Bogenschützen, Ritter), kann er deren Modell in Feindfarben nutzen.

| Gegner | Art (Kennung) | Epochen | Klasse | Rüstung |
|---|---|---|---|---|
| Plünderer | normal | 1 | Fußvolk | keine |
| Räuber | normal | 2 | Fußvolk | keine |
| Krieger | normal | 3 | Fußvolk | keine |
| Legionär | normal | 4 | Fußvolk | keine |
| Fußknecht | normal | 5 | Fußvolk | keine |
| Landsknecht | normal | 6 | Fußvolk | keine |
| Infanterist | normal | 7 | Fußvolk | keine |
| Soldat | normal | 8 | Fußvolk | keine |
| Kampfdroide | normal | 9 | Fußvolk | keine |
| Untoter | normal | 10 | Fußvolk | keine |
| Steinwerfer | thrower | 1 | Fernkämpfer | keine |
| Schleuderer | thrower | 2 | Fernkämpfer | keine |
| Bogenschützen | thrower | 3–4 | Fernkämpfer | Leder |
| Armbrustschützen | thrower | 5 | Fernkämpfer | Kette |
| Musketiere | thrower | 6 | Fernkämpfer | Leder |
| Schützen | thrower | 7 | Fernkämpfer | Leder |
| MG-Schützen | thrower | 8 | Fernkämpfer | Kette |
| Lasergewehre | thrower | 9 | Fernkämpfer | Kette |
| Schattenschützen | thrower | 10 | Fernkämpfer | Kette |
| Wolfsrudel | fast | 1–2 | Reiter | keine |
| Speerjäger | spearman | 2 | Lanzenträger | keine |
| Bronze-Speerträger | spearman | 3 | Lanzenträger | Leder |
| Speerwall | spearman | 4 | Lanzenträger | Leder |
| Pikeniere | spearman | 5–6 | Lanzenträger | Kette |
| Bajonett-Trupp | spearman | 7 | Lanzenträger | Leder |
| Panzerabwehr | spearman | 8 | Lanzenträger | Leder |
| Anti-Mech-Trupp | spearman | 9 | Lanzenträger | Kette |
| Knochenlanzer | spearman | 10 | Lanzenträger | Kette |
| Krieger mit Lederschild | armored | 2 | Fußvolk | Leder |
| Bronzekrieger | armored | 3 | Fußvolk | Kette |
| Schwertkämpfer | armored | 4 | Fußvolk | Kette |
| Ritter zu Fuß | armored | 5 | Fußvolk | Platte |
| Hellebardiere | armored | 6 | Fußvolk | Platte |
| Grenadiere | armored | 7 | Fußvolk | Kette |
| Panzergrenadiere | armored | 8 | Fußvolk | Kette |
| Exo-Krieger | armored | 9 | Fußvolk | Platte |
| Todesritter | armored | 10 | Fußvolk | Platte |
| Streitwagen | chariot | 3 | Reiter | Leder |
| Reiter | chariot | 4 | Reiter | Leder |
| Reisige | chariot | 5 | Reiter | Kette |
| Dragoner | chariot | 6 | Reiter | Kette |
| Kavallerie | chariot | 7 | Reiter | Leder |
| Spähpanzer | chariot | 8 | Reiter | Stahl |
| Schwebegleiter | chariot | 9 | Reiter | Stahl |
| Schattenreiter | chariot | 10 | Reiter | Leder |
| Krähenschwarm | flying | 3 | Flieger | keine |
| Kriegsadler | flying | 4 | Flieger | keine |
| Falkner | flying | 5 | Flieger | keine |
| Brieftauben-Spione | flying | 6 | Flieger | keine |
| Doppeldecker | flying | 7 | Flieger | keine |
| Jäger | flying | 8 | Flieger | keine |
| Drohnen | flying | 9 | Flieger | keine |
| Harpyien | flying | 10 | Flieger | keine |
| Schildwall | shieldwall | 4–7 | Fußvolk | Kette |
| Panzergrenadiere | shieldwall | 8 | Fußvolk | Kette |
| Schildtrupp | shieldwall | 9 | Fußvolk | Kette |
| Knochenwall | shieldwall | 10 | Fußvolk | Kette |
| Ramme | ram | 4 | Belagerung | Holz |
| Belagerungsturm | ram | 5 | Belagerung | Holz |
| Belagerungskanone | ram | 6 | Belagerung | Holz |
| Feldartillerie | ram | 7 | Belagerung | Holz |
| Sturmgeschütz | ram | 8 | Belagerung | Stahl |
| Belagerungsmech | ram | 9 | Belagerung | Stahl |
| Knochenramme | ram | 10 | Belagerung | Holz |
| Ritter | knight | 5 | Reiter | Platte |
| Kürassiere | knight | 6–8 | Reiter | Platte |
| Mech-Reiter | knight | 9 | Reiter | Platte |
| Todesreiter | knight | 10 | Reiter | Platte |
| Söldner mit nassen Fellen | wetfur | 5–6 | Fußvolk | Leder |
| Feuerwehr-Trupp | wetfur | 7 | Fußvolk | Leder |
| Brandschutz-Trupp | wetfur | 8 | Fußvolk | Leder |
| Hitzeschild-Trupp | wetfur | 9 | Fußvolk | Leder |
| Flammenwandler | wetfur | 10 | Fußvolk | Leder |
| Kundschafter | camo | 6 | Fußvolk | Leder |
| Saboteure | camo | 7 | Fußvolk | Leder |
| Kommandos | camo | 8 | Fußvolk | Leder |
| Tarnkappen-Trupp | camo | 9 | Fußvolk | Leder |
| Schatten | camo | 10 | Fußvolk | Leder |
| Feldscher-Trupp | medic | 6 | Fußvolk | Kette |
| Sanitäter | medic | 7–8 | Fußvolk | Kette |
| Nanoheiler | medic | 9 | Fußvolk | Kette |
| Untote | medic | 10 | Fußvolk | Kette |
| Mob | mob | 7 | Fußvolk | keine |
| Aufständische | mob | 8 | Fußvolk | keine |
| Schwarmdrohnen | mob | 9 | Fußvolk | keine |
| Ghule | mob | 10 | Fußvolk | keine |
| Sappeure | sapper | 7 | Fußvolk | Leder |
| Pioniere | sapper | 8 | Fußvolk | Leder |
| Teilungsdroiden | sapper | 9 | Fußvolk | Leder |
| Schleimer | sapper | 10 | Fußvolk | Leder |
| Ballon | balloon | 7 | Flieger | Holz |
| Zeppelin | balloon | 8 | Flieger | Holz |
| Lastendrohne | balloon | 9 | Flieger | Holz |
| Gespensterballon | balloon | 10 | Flieger | Holz |
| Panzer | tank | 8 | Belagerung | Stahl |
| Schwebepanzer | tank | 9 | Belagerung | Stahl |
| Knochenkoloss | tank | 10 | Belagerung | Stahl |
| Bomber | bomber | 8 | Flieger | Platte |
| Tarnbomber | bomber | 9 | Flieger | Platte |
| Gargoyles | bomber | 10 | Flieger | Platte |
| Mech | mech | 9 | Belagerung | Schild-Generator |
| Eisengolem | mech | 10 | Belagerung | Schild-Generator |
| Schilddrohne | shielddrone | 9 | Flieger | Schild-Generator |
| Irrlicht | shielddrone | 10 | Flieger | Schild-Generator |
| Skelettkrieger | undead | 10 | Fußvolk | keine |

### Bosse (jede 10. Welle, einer je Epoche)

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

## 8. Bewohner (Berufe, männlich und weiblich)

Bewohner laufen im Dorf herum und haben eine Bewohnerkarte. Mindestens: ein Grundkörper je Epoche (Kleidung) × männlich/weiblich; der Beruf zeigt sich am Werkzeug.

| Epoche | Berufe (männlich / weiblich) |
|---|---|
| 1 Urzeit | Holzfäller/Holzfällerin, Jäger/Jägerin, Sammler/Sammlerin |
| 2 Jungsteinzeit | Förster/Försterin, Köhler/Köhlerin, Steinmetz/Steinmetzin, Gerber/Gerberin, Viehhalter/Viehhalterin, Schamane/Schamanin, Bauer/Bäuerin, Heiler/Heilerin, Erzähler/Erzählerin |
| 3 Bronzezeit | Holzhandwerker/Holzhandwerkerin, Schmelzer/Schmelzerin, Töpfer/Töpferin, Bergmann/Bergfrau, Sattler/Sattlerin, Ochsenhirte/Ochsenhirtin, Wahrsager/Wahrsagerin, Ackermann/Ackerfrau, Weber/Weberin, Salzsieder/Salzsiederin, Kräuterkundiger/Kräuterkundige, Schreiber/Schreiberin |
| 4 Eisenzeit | Wagner/Wagnerin, Mühlenbauer/Mühlenbauerin, Eisenhüttenmann/Eisenhüttenfrau, Schmied/Schmiedin, Baumeister/Baumeisterin, Steiger/Steigerin, Fuhrmann/Fuhrfrau, Viehzüchter/Viehzüchterin, Orakelpriester/Orakelpriesterin, Müller/Müllerin, Tuchmacher/Tuchmacherin, Räucherer/Räuchererin, Bader/Baderin, Lehrer/Lehrerin |
| 5 Mittelalter | Zimmermann/Zimmerin, Bogner/Bognerin, Stahlschmied/Stahlschmiedin, Waffenschmied/Waffenschmiedin, Plattner/Plattnerin, Steinmetzmeister/Steinmetzmeisterin, Bergmeister/Bergmeisterin, Pferdezüchter/Pferdezüchterin, Schafhirte/Schafhirtin, Astrologe/Astrologin, Bäcker/Bäckerin, Färber/Färberin, Vorratsmeister/Vorratsmeisterin, Apotheker/Apothekerin, Mönch/Nonne |
| 6 Renaissance | Schiffbauer/Schiffbauerin, Papiermacher/Papiermacherin, Kanonengießer/Kanonengießerin, Büchsenmacher/Büchsenmacherin, Glasbläser/Glasbläserin, Kohlebergmann/Kohlebergfrau, Kutscher/Kutscherin, Tierzüchter/Tierzüchterin, Salpetersieder/Salpetersiederin, Okkultist/Okkultistin, Brauer/Brauerin, Pulvermacher/Pulvermacherin, Arzt/Ärztin, Drucker/Druckerin, Prediger/Predigerin |
| 7 Industrialisierung | Sägewerker/Sägewerkerin, Heizer/Heizerin, Maschinenbauer/Maschinenbauerin, Hüttenmann/Hüttenfrau, Waffenfabrikant/Waffenfabrikantin, Ingenieur/Ingenieurin, Bergbauingenieur/Bergbauingenieurin, Lokführer/Lokführerin, Viehwirt/Viehwirtin, Chemiearbeiter/Chemiearbeiterin, Spiritist/Spiritistin, Konservenmeister/Konservenmeisterin, Chirurg/Chirurgin, Wissenschaftler/Wissenschaftlerin, Pfarrer/Pfarrerin |
| 8 Moderne | Holzchemiker/Holzchemikerin, Kraftwerker/Kraftwerkerin, Elektriker/Elektrikerin, Techniker/Technikerin, Waffentechniker/Waffentechnikerin, Ölarbeiter/Ölarbeiterin, Mechaniker/Mechanikerin, Tierarzt/Tierärztin, Chemiker/Chemikerin, Psychologe/Psychologin, Agrartechniker/Agrartechnikerin, Pharmazeut/Pharmazeutin, Professor/Professorin, Seelsorger/Seelsorgerin |
| 9 Zukunft | Bio-Ingenieur/Bio-Ingenieurin, Fusionstechniker/Fusionstechnikerin, Robotiker/Robotikerin, Reinraumtechniker/Reinraumtechnikerin, Rüstungsingenieur/Rüstungsingenieurin, Rohstofftechniker/Rohstofftechnikerin, Drohnenpilot/Drohnenpilotin, Genetiker/Genetikerin, Datenanalyst/Datenanalystin, Parapsychologe/Parapsychologin, Mediziner/Medizinerin, Programmierer/Programmiererin, KI-Forscher/KI-Forscherin, KI-Aufseher/KI-Aufseherin, Theologe/Theologin |
| 10 Magie & Glaube | Druide/Druidin, Alchemist/Alchemistin, Runenmeister/Runenmeisterin, Artefaktschmied/Artefaktschmiedin, Golemmeister/Golemmeisterin, Bannschmied/Bannschmiedin, Bannritter/Bannritterin, Bestienbändiger/Bestienbändigerin, Weiser/Weise, Hexenmeister/Hexenmeisterin, Schattenhexer/Schattenhexe, Hellseher/Hellseherin, Lichtmagier/Lichtmagierin, Erzmagier/Erzmagierin, Hohepriester/Hohepriesterin |
| ohne Baum | Milizionär, Bauarbeiter, Träger |

Dazu **Träger** (Trägerdienst, ab Eisenzeit) als sichtbare Bewohner auf den Wegen.

## 9. Tiere

Gegner-Tiere (Wolfsrudel, Krähen, Höhlenbär …) stehen in Abschnitt 7.

| Tier | Wo | ab Epoche | Status |
|---|---|---|---|
| Wild (Hirsch, Wildschwein) | Jäger (Wald) | 1 Urzeit | vorhanden |
| Fische | Fischer | 2 Jungsteinzeit | vorhanden |
| Ziegen | Pferch | 2 Jungsteinzeit | vorhanden |
| Schafe | Schafhirte (Weide) | 3 Bronzezeit | vorhanden |
| Hühner | Hühnerhof | 3 Bronzezeit | vorhanden |
| Schweine und Kühe | Viehweide | 3 Bronzezeit | vorhanden |
| Ochsen (auch eingespannt am Pflug/Göpel) | Ochsenzucht, Energie | 3 Bronzezeit | vorhanden |
| Pferde | Stall, Streitwagen, Reiter, Ritter | 3 Bronzezeit | vorhanden |

## 10. Fahrzeuge

| Fahrzeug | Wo | ab Epoche | Status |
|---|---|---|---|
| Karren | Wagnerei, Träger auf Straßen | 4 Eisenzeit | vorhanden |
| Streitwagen | Armee (Stall) | 3 Bronzezeit | vorhanden |
| Feldkanone | Armee (Werkstatt) | 6 Renaissance | vorhanden |
| Eisenbahn (Zug) | Logistik | 7 Industrialisierung | geplant |
| LKW | Logistik | 8 Moderne | geplant |
| Panzer, Mechs, Kampfdrohnen | Armee (Werkstatt, Schießhaus) | 8 Moderne | vorhanden |
