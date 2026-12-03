# Verflechtungsplan – warum es nicht schneller geht

Stand: 03.12.2026 (nach Phase 4). Rangfolge: Dieser Plan gilt für **Kosten, Hürden, Forschung und Querverbindungen** aller Knoten. Er ergänzt `UMBAU-PLAN.md`; jede spätere Phase, die neue Knoten baut, trägt sie nach den Mustern hier ein.

## 0. Ziel und Grundgedanke

Die langen Spielzeiten (Epoche 1 → 2 etwa 20 h, danach länger) sollen **nicht** durch große Zahlen entstehen, sondern weil jeder Knoten mehrere Bäume braucht und der Spieler ständig abwägen muss:

- Wohin gehen meine Seile: zum Sägewerk, zur Palisade, zum Fischer oder zum Bogenbauer?
- Forsche ich zuerst Knotenkunde (Seile) oder Steinschliff (Quader)?
- Bringe ich erst den Förster auf Level 5, damit die Köhlerei genug Holz hat?
- Reicht meine Mauer, damit der Steinbruch draußen weiter ausgebaut werden darf?

**Heute** gibt es nur zwei pauschale Regeln: `cost.second` ab Level 2 (nur Sägewerk, Plattenwerk, Palisade, Wohnhaus) und eine generische Liste je Zeitalter ab Level 4 (`balance.levelExtras`). Forschung gibt nur Boni. Kein Knoten verlangt eine Forschung, keine Abbauzone braucht Schutz, kein Level braucht einen geübten Bewohner.

**Neu**: Jeder Knoten bekommt eine eigene, thematisch begründete **Kostenleiter** und **Hürden**. Dafür werden die reinen Zahlen etwas gesenkt (Abschnitt 8), damit die Zeit aus der Verflechtung kommt und nicht aus dem Warten.

## 1. Die sieben Werkzeuge der Verflechtung

| # | Werkzeug | Was es tut | Technik |
|---|---|---|---|
| W1 | **Kostenleiter** | Jeder Knoten kostet je Level andere Dinge: Bau = eigene Kette, L2–3 = +1 fremde Kette, L4 = +1 Veredeltes/Gegenstand, L5 = +1 weiteres. Thematisch je Knoten, nicht aus einer Liste. | vorhandenes `cost.extras` (Level → Rohstoffe) je Knoten füllen; `second` geht darin auf. Die generische Liste `levelExtras.perAge` bleibt nur als Rückfall für Knoten ohne eigene Leiter (Test: E1–E3 haben alle eine eigene). |
| W2 | **Hürden** | Bedingungen für bestimmte Level und Stufen, die kein Rohstoff sind: Forschung, Level eines anderen Knotens, Gildenlevel, Fähigkeit eines Bewohners, gewonnene Wellen. | neues Feld `NodeDef.gates: { level?: Record<number, Cond>; tier?: Record<number, Cond> }`; erscheint in der „Benötigt“-Liste, antippbar. |
| W3 | **Forschung als Schlüssel** | Jede Kette braucht für **Stufe II, III, IV** eine eigene Kettenforschung. Viele **Level 5** brauchen eine Handwerksforschung. Forschung kostet Wissen + Zeit; ihr **Heureka** kommt immer aus einem **anderen** Baum. | Hürden mit `{ flag: 'research:<id>' }` (gibt es schon). |
| W4 | **Wissen ab der Steinzeit** | Das Lagerfeuer kommt in Epoche 1 (spät), damit es 10 Steinzeit-Forschungen gibt. Es verbrennt Stämme → Konkurrenz zu Brettern und Kohle. | Lagerfeuer `ring: 1`, Kategorie Gelehrsamkeit sichtbar ab Steinmetz. Neue Kategorie `r_stone` (Ring 1) im Wissen-Reich. |
| W5 | **Verschleiß (Betriebsstoff)** | Ab Stufe II verbrauchen Abbau- und Werkglieder langsam Werkzeuge, Seile oder Pfeile. Fehlt der Betriebsstoff, arbeitet das Glied mit **50 %** (stumpfe Werkzeuge), es bleibt nie stehen. Kein Unterhalt für Bewohner oder Soldaten. | neues Feld am Effekt: `wear: { res, per: n, fromTier }` = 1 Stück je n Arbeitsgänge/Stück Ertrag; Anzeige „Verschleiß“ im Blatt. |
| W6 | **Querverbindungen (Push)** | Level eines Knotens stärkt einen Knoten in einem **anderen** Baum (z. B. Förster → Jäger). So lohnt sich das Leveln von Dingen, die man selbst gar nicht braucht. | neue Kennzahl `node%:<id>` (+x je Level des Gebers). |
| W7 | **Schutz der Abbauzonen** | Abbauzonen liegen im äußeren Ring. Ihre hohen Level brauchen Mauer- oder Turmlevel. Ab Phase 8 werden sie auch beschädigt. | Hürden (W2) mit `{ node: 'd_wall', level }` bzw. Türmen. |

Grenzen, damit es nicht frustriert:
- Eine Hürde zeigt immer, **was** fehlt, und springt hin. Keine versteckten Bedingungen.
- Jede Hürde ist ohne sich selbst erreichbar (Test: kein Kreis im Hürden-Graph).
- Level 1–3 bleiben leicht (höchstens eine fremde Kette). Die Verflechtung beißt ab Level 4 und bei Stufenwechseln.
- Bewohner-Hürden verlangen höchstens „Geselle“ (Fähigkeit ≥ 40 %) für Level 5 und „Meister“ (≥ 60 %) erst ab Stufe III.

## 2. Schlüsselgüter je Epoche (gewollte Engpässe)

Jede Epoche hat 3–4 Güter, die **viele** Abnehmer haben (Bedarfsmatrix, Abschnitt 6). Um sie dreht sich das Abwägen.

| Epoche | Schlüsselgüter | Warum knapp |
|---|---|---|
| 1 Steinzeit | **Seile, Quader, Platten**, Wissen | Seile 3/min, Quader 3 Steine → 1, Platten am Ende der Holzkette; Wissen nur aus verbrannten Stämmen |
| 2 Bronzezeit | **Werkzeuge, Stoff, Leder**, Bronze | Werkzeuge brauchen Bronze + Stämme; Stoff und Leder nur von Tieren; Werkzeuge werden ab Stufe II zusätzlich verschlissen |
| 3 Eisenzeit | **Eisen, Kohle, Münzen**, Schwerter | Kohle frisst Stämme; Eisen braucht Kohle; Münzen brauchen Gold aus geschützten Minen |
| 4 Antike | Marmor, Münzen, Glaube | |
| 5 Mittelalter | Stahl, Kultur | |
| 6 Renaissance | Bücher, Pulver | |
| 7 Industrie | Dampf, Waren | |
| 8 Moderne | Treibstoff, Strom | |
| 9 Zukunft | Chips, Silizium | |

## 3. Forschungsbaum

Kosten wachsen grob ×4 je Epoche; Zeiten Steinzeit 3–15 min, Bronzezeit 15–45 min, Eisenzeit 45–120 min. Bonus jeder Forschung höchstens +10 % (wie entschieden). Wichtig ist der **Schlüssel**: was die Forschung freigibt.

### 3.1 Steinzeit (neu, Kategorie „Urwissen“ `r_stone`, Wissen aus dem Lagerfeuer)

| Forschung | braucht | Heureka (anderer Baum) | Bonus | Schlüssel für |
|---|---|---|---|---|
| Knotenkunde | – | 50 Seile gedreht | +10 % Seile | Seilerei L5, Sägewerk L5, Palisade L4, Fischer L4 |
| Steinschliff | – | Steinmetz Level 3 | +10 % Quader | Steinmetz L5, Spitzenmacher L5, Steinbruch L5 |
| Flechtwerk | – | 300 Schilf geschnitten | +5 % Lieferung | Tragekörbe L5, Fischer L5, Schilfschuppen L5, Sammler L4 |
| Vorratsgruben | – | Nahrungslager einmal voll | +10 % Nahrungslager | Nahrungs-, Holz-, Steinlager L5 |
| Waldpflege | Knotenkunde | 1000 Bäume gepflanzt | +10 % Bäume | Förster L5, Holzfäller L5 |
| Fallenstellen | – | 200 Gegner besiegt | +10 % Fallen | Jäger L5, Gruben L4, Fußangeln L4 |
| Leimsieden | Fallenstellen | Jäger Level 4 | +10 % Platten | Plattenwerk L5, Langhaus L5 |
| Feuerhärtung | – | Welle 20 gewonnen | +10 % Mauer-Leben | Palisade L5, Holzturm L4 |
| Mondkalender | – | Feld Level 3 | +10 % Nahrung aus Feldern | Feld L5, Schafhirte (später) L5 |
| **Erzkunde** | Steinschliff, Feuerhärtung | 2000 Steine gesammelt | – | **Aufstieg in die Bronzezeit**, Kupfermine bauen |

### 3.2 Bronzezeit

| Forschung | braucht | Heureka | Schlüssel für |
|---|---|---|---|
| Schrift (vorh.) | – | Schreiber eingestellt | Schreiber L5, Bibliothek, Gelehrsamkeit Stufe II |
| Töpferei (vorh.) | – | Nahrungslager L3 | Nahrungslager II, Sammler II |
| Zimmerei (neu) | Waldpflege | Langhaus L4 | **Holz Stufe II** |
| Kalender (vorh.) | Schrift | Feld L5 | **Nahrung Stufe II** (Feld, Jäger, Fischer), Windmühle L5 |
| Mauerbau (vorh.) | Steinschliff | Palisade L5 | **Stein Stufe II**, Steinmauer (Mauer II) |
| Flechtkunst (neu) | Flechtwerk | Tragekörbe L5 | **Schilf Stufe II**, Seil-Rezept mit Wolle |
| Bogenschießen (vorh.) | Fallenstellen | 100 Gegner besiegt | **Waffenkammer Stufe II**, Bogenbauer L5, Holzturm II |
| Bronzeguss (vorh.) | Erzkunde | 50 Bronze | Schmelze L5, Gießerei L5 |
| Grubenbau (neu) | Erzkunde | Kupfermine L3 | Kupfer- und Zinnmine L5 |
| Gerben (neu) | – | 30 Leder | Rüstmacher L5, Viehweide L5 |
| Webstuhl (neu) | – | 50 Stoff | Weberei L5 |
| Rad (vorh.) | Töpferei | 1000 Stämme | **Logistik Stufe II**, Ochsenkarren L5, Steinsammler II |
| Kräuterkunde (neu) | Töpferei | Krankenhaus L2 | Krankenhaus II, Sammler L5 (Stufe II) |
| **Metallurgie** (neu) | Bronzeguss, Grubenbau | 100 Werkzeuge gegossen | **Aufstieg in die Eisenzeit** |

### 3.3 Eisenzeit

| Forschung | braucht | Heureka | Schlüssel für |
|---|---|---|---|
| Eisenverhüttung (vorh.) | Metallurgie | 100 Eisen | Rennofen L5, Waffenschmied |
| Legierungen (neu) | Bronzeguss | Schmelze L5 | **Bronze Stufe II** |
| Viehzucht (neu) | Gerben | Viehweide L4 | **Weide Stufe II**, Stall bauen |
| Forstwirtschaft (neu) | Zimmerei | Köhlerei L3 | **Holz Stufe III** |
| Eisenpflug (neu) | Kalender, Eisenverhüttung | 30 Werkzeuge verschlissen | **Nahrung Stufe III** |
| Ingenieurwesen (vorh.) | Mathematik | 25 Wellen | **Stein Stufe III**, Hochofen L5 |
| Seilerkunst (neu) | Flechtkunst | 500 Seile | **Schilf Stufe III** |
| Klingenhärtung (neu) | Eisenverhüttung | 20 Schwerter | Waffenschmied L5, **Waffenkammer Stufe III** |
| Straßenbau (neu) | Rad, Mathematik | Ochsenkarren L3 | **Logistik Stufe III** |
| Währung (vorh.) | Mathematik | 100 Münzen | Münzprägung L5, Händler-Gilde |
| Mathematik, Taktik, Philosophie (vorh.) | wie heute | wie heute | Philosophie: Aufstieg Antike, Universität L5 |

### 3.4 Epoche 4–9 (Muster)

Jede Kette bekommt je weiterer Stufe genau **eine** Kettenforschung (Stufe IV in der Antike, V im Mittelalter …), jede neue Kette (Marmor, Stahl, …) eine Forschung für Level 5 und eine für Stufe II. Benennung nach Epoche, z. B. Holz IV „Baukunst“, Stein IV „Gewölbe“, Eisen II „Hochofenbau“, Gold II „Bankwesen“, Stahl II „Tiegelstahl“, Bücher II „Buchbinderei“, Dampf II „Präzisionsmechanik“. Ab Epoche 7 kosten Forschungen zusätzlich Bücher bzw. Chips (nicht nur Wissen).

## 4. Kostenleitern und Hürden je Knoten (Epoche 1–3)

Lesart: **Bau** = Level 1 (Mengen wie heute). **+L2** = kommt ab Level 2 dazu, **+L4**, **+L5** ebenso (kumulativ, Mengen auf Grundkosten-Niveau wie `extras`). **Hürde L5** = Bedingung für Level 5. **Stufe II/III** = Hürden für den Stufenwechsel (zusätzlich zum Zeitalter). **Verschleiß** ab Stufe II. **Push** = was dieser Knoten anderen gibt.

### Holz
| Knoten | Bau | +L2 | +L4 | +L5 | Hürde L5 | Stufe II | Stufe III | Verschleiß | Push |
|---|---|---|---|---|---|---|---|---|---|
| Förster | Bäume | – | Nahrung | Seile | Waldpflege | Zimmerei, Holzfäller-Gilde L2 | Forstwirtschaft | – | Jäger +3 %/L (Wald = Wild) |
| Holzfäller | Bäume | Nahrung | Steine (Schleifstein) | Seile | Waldpflege, Bewohner Geselle | Zimmerei, Förster II | Forstwirtschaft, Holzfällerlager L5 | Werkzeuge 1/200 Stämme | Köhlerei +3 %/L |
| Sägewerk | Stämme | Steine, Seile | Quader (Fundament) | Nahrung | Knotenkunde | Zimmerei, Steinmetz L3 | Forstwirtschaft, Werkzeuge im Lager ≥ 50 | Werkzeuge 1/150 Bretter | Pfeilmacher +5 %/L (Abfallholz) |
| Plattenwerk | Bretter, Stämme | Steine | Seile (Pressen) | Quader | Leimsieden | Zimmerei, Sägewerk II | Forstwirtschaft | Werkzeuge 1/60 Platten | Langhaus +2 %/L |
| Holzlager | Stämme | Bretter | Seile | Quader | Vorratsgruben | Lagerhaus L2 | Lagerhaus L4 | – | – |

### Nahrung
| Knoten | Bau | +L2 | +L4 | +L5 | Hürde L5 | Stufe II | Stufe III | Verschleiß | Push |
|---|---|---|---|---|---|---|---|---|---|
| Sammler | Stämme | Schilf (Körbe) | Seile | Pfeilspitzen (Messer) | Flechtwerk | Kalender, Töpferei | Eisenpflug | – | Krankenhaus −2 % Heilzeit/L (Kräuter) |
| Jäger | Bretter, Nahrung | Pfeilspitzen | Pfeile | Seile (Schlingen) | Fallenstellen | Kalender, Bogenschießen | Eisenpflug, Bogenbauer L3 | **Pfeile** 1/20 Nahrung | Spähtrupp +5 %/L, Gruben +3 %/L |
| Fischer | Stämme, Nahrung | Schilf (Reusen) | Seile (Netze) | Bretter (Boot) | Flechtwerk, Seilerei L3 | Kalender | Eisenpflug | **Seile** 1/40 Nahrung | Goldwäsche +5 %/L (Flusskenntnis) |
| Feld | Bretter, Nahrung | Steine (Feldraine) | Quader (Rinnen) | Seile | Mondkalender, Bewohner Geselle | Kalender, Windmühle L1 | Eisenpflug, Viehweide L3 (Ochsen) | Werkzeuge 1/100 Nahrung | Hühnerhof +5 %/L (Körner) |
| Nahrungslager | Bretter, Stämme | Steine | Schilf (Dach) | Quader | Vorratsgruben | Töpferei | Lagerhaus L4 | – | – |

### Stein
| Knoten | Bau | +L2 | +L4 | +L5 | Hürde L5 | Stufe II | Stufe III | Verschleiß | Push |
|---|---|---|---|---|---|---|---|---|---|
| Steinsammler | Nahrung, Stämme | Schilf (Körbe) | Seile | Bretter | Tragekörbe L3 | Mauerbau, Rad | Ingenieurwesen | – | Trampelpfade +2 %/L |
| Steinbruch | Bretter, Nahrung | Seile (Flaschenzug) | Platten (Gerüst) | Pfeilspitzen (Keile) | Steinschliff, **Palisade L3** | Mauerbau, Werkzeuge ≥ 20 im Lager | Ingenieurwesen, Steinmauer L3 | Werkzeuge 1/80 Steine | – |
| Steinmetz | Steine, Bretter | Stämme (Rollen) | Seile | Platten | Steinschliff | Mauerbau, Steinbruch II | Ingenieurwesen, Bewohner Meister | Werkzeuge 1/40 Quader | Mauer-Leben +3 %/L |
| Steinlager | Steine, Bretter | Stämme | Quader | Platten | Vorratsgruben | Lagerhaus L2 | Lagerhaus L4 | – | – |

### Schilf
| Knoten | Bau | +L2 | +L4 | +L5 | Hürde L5 | Stufe II | Stufe III | Verschleiß | Push |
|---|---|---|---|---|---|---|---|---|---|
| Schilfsammler | Stämme | Nahrung | Pfeilspitzen (Klingen) | Bretter (Steg) | Fischer L3 | Flechtkunst | Seilerkunst | – | Fischer +3 %/L |
| Seilerei | Schilf, Stämme | Bretter (Seilbahn) | Steine (Gewichte) | Quader | Knotenkunde | Flechtkunst, Weberei L2 (Rezept + Wolle, ×1,5 Seile) | Seilerkunst | – | Sägewerk +3 %/L |
| Schilfschuppen | Schilf, Stämme | Bretter | Seile | Steine | Flechtwerk | Lagerhaus L2 | Lagerhaus L4 | – | – |

### Waffenkammer
| Knoten | Bau | +L2 | +L4 | +L5 | Hürde L5 | Stufe II | Stufe III | Verschleiß | Push |
|---|---|---|---|---|---|---|---|---|---|
| Spitzenmacher | Steine, Stämme | Bretter | Seile | Quader | Steinschliff, Steinmetz L3 | Bogenschießen (Rezept Bronze statt Stein) | Klingenhärtung (Eisen) | – | – |
| Pfeilmacher | Bretter, Steine | Schilf (Schäfte) | Seile | Platten | Sägewerk L4, Holzturm L3 | Bogenschießen, Hühnerhof L1 | Klingenhärtung | – | Holzturm +3 %/L |
| Bogenbauer (Z2) | Bronze, Seile, Bretter | Leder (Griff) | Werkzeuge | Federn | Bogenschießen, Bewohner Geselle | Viehzucht (Horn, Sehne) | – | Werkzeuge 1/20 Bögen | Schießstand +3 %/L |
| Rüstmacher (Z2) | Bronze, Leder | Stoff (Polster) | Werkzeuge | Seile | Gerben | Klingenhärtung (Kettenhemd: + Eisen) | – | Werkzeuge 1/15 Rüstungen | Held-Rüstung +2 %/L |
| Waffenschmied (Z3) | Eisen, Kohle, Bretter | Leder (Griff) | Werkzeuge | Münzen | Klingenhärtung | Ep. 4 „Damaszener“ | – | Kohle 1/2 Schwerter | Schmiede +3 %/L |
| Zeughaus | Bretter, Steine | Seile | Quader | Bronze | Bogenschießen | Lagerhaus L3 | – | – | – |

### Bronze (Z2)
| Knoten | Bau | +L2 | +L4 | +L5 | Hürde L5 | Stufe II | Stufe III | Verschleiß | Push |
|---|---|---|---|---|---|---|---|---|---|
| Kupfermine | Steine, Bretter | Seile (Förderkorb) | Platten (Stollen) | Nahrung | Grubenbau, **Holzturm L3** | Legierungen | Ep. 4 | Werkzeuge 1/60 Kupfer | – |
| Zinnmine | Steine, Nahrung | Seile | Leder (Säcke) | Werkzeuge | Grubenbau, Kupfermine L4 | Legierungen | Ep. 4 | Werkzeuge 1/30 Zinn | – |
| Schmelze | Quader, Kupfer | Leder (Blasebalg) | Werkzeuge | Stoff | Bronzeguss | Legierungen, Köhlerei L1 (Rezept Kohle statt Stämme) | – | **Stämme 1 je Guss** (Brennholz) | – |
| Gießerei | Bronze, Quader | Stämme | Leder | Stoff | Bronzeguss, Bewohner Schmied Geselle | Legierungen | – | – | alle Sammler +1 %/L (bessere Werkzeuge) |
| Metalllager | Quader, Bretter | Seile | Platten | Bronze | Grubenbau | Lagerhaus L3 | – | – | – |

### Weide (Z2)
| Knoten | Bau | +L2 | +L4 | +L5 | Hürde L5 | Stufe II | Stufe III | Verschleiß | Push |
|---|---|---|---|---|---|---|---|---|---|
| Schafhirte | Nahrung, Stämme | Seile (Pferch) | Werkzeuge (Schere) | Bretter | **Feld L4** (Futter), Mondkalender | Viehzucht | – | – | Seilerei II +5 %/L |
| Weberei | Stämme, Wolle | Bretter (Webstuhl) | Seile | Werkzeuge | Webstuhl | Viehzucht | – | – | Windmühle +3 %/L (Segel) |
| Hühnerhof | Wolle, Nahrung | Schilf (Nester) | Bretter | Quader | Feld L3 | Viehzucht | – | – | Pfeilmacher II +3 %/L |
| Viehweide | Wolle, Nahrung, Bronze | Seile | Quader (Stall) | Werkzeuge | Gerben, **Feld L5** | Viehzucht | – | – | Feld +5 %/L (Dünger), Ochsenkarren +3 %/L |
| Scheune | Wolle, Steine | Bretter | Seile | Quader | Webstuhl | Lagerhaus L3 | – | – | – |

### Gelehrsamkeit
| Knoten | Bau | +L2 | +L4 | +L5 | Hürde L5 | Stufe II | Stufe III | Verschleiß | Push |
|---|---|---|---|---|---|---|---|---|---|
| Lagerfeuer (**jetzt Z1**) | Steine, Nahrung | Schilf (Zunder) | Quader (Feuerstelle) | Seile | Langhaus L2 | Schrift | Philosophie | – | alle Lernraten der Bewohner +2 %/L |
| Schreiber (Z2) | Bronze, Bretter | Schilf (Griffel) | Stoff | Leder | Schrift | Mathematik | – | – | Gilden-Lehrlinge +5 %/L |
| Bibliothek | Quader, Platten | Schilf | Stoff | Leder (Einbände) | Schreiber L4 | Mathematik | Philosophie | – | Heureka-Ziele −3 %/L |
| Universität (Z3) | Eisen, Münzen | Quader | Stoff, Leder | Bücher (später) | Philosophie | Ep. 5 „Bildung“ | – | – | Forschungstempo +2 %/L |

### Eisen (Z3)
| Knoten | Bau | +L2 | +L4 | +L5 | Hürde L5 | Stufe II | Verschleiß | Push |
|---|---|---|---|---|---|---|---|---|
| Eisenmine | Werkzeuge, Quader | Seile | Platten | Nahrung | Eisenverhüttung, **Steinmauer L3** | Ep. 4 „Hochofenbau“ | Werkzeuge **ab Stufe I** 1/40 Erz | – |
| Köhlerei | Werkzeuge, Stämme | Steine (Abdeckung) | Seile | Quader | **Förster L5**, Holzfäller II | Hochofenbau | – | Rennofen +3 %/L |
| Rennofen | Quader, Werkzeuge | Leder (Blasebalg) | Kohle | Münzen | Eisenverhüttung | Hochofenbau | – | – |
| Hochofen | Eisen, Quader | Leder | Münzen | Werkzeuge | Ingenieurwesen, Bewohner Meister | Hochofenbau | – | Schmiede +3 %/L |

### Gold (Z3)
| Knoten | Bau | +L2 | +L4 | +L5 | Hürde L5 | Stufe II | Verschleiß | Push |
|---|---|---|---|---|---|---|---|---|
| Goldwäsche | Werkzeuge, Nahrung | Schilf (Siebe) | Stoff (Vlies) | Bretter | Fischer L5 | Ep. 4 „Bankwesen“ | – | – |
| Goldmine | Eisen, Werkzeuge | Seile | Platten | Nahrung | Eisenmine L4, **Steinmauer L3** | Bankwesen | Werkzeuge 1/30 Gold | – |
| Münzprägung | Eisen, Gold | Kohle | Werkzeuge | Quader | Währung, Bewohner Händler Geselle | Bankwesen | – | alle Kosten −1 %/L (max. −5 %) |
| Schatzkammer | Quader, Eisen | Seile | Platten | Münzen | Währung | Lagerhaus L5 | – | – |

### Logistik, Gebäude, Wohnhaus
| Knoten | Bau | +L2 | +L4 | +L5 | Hürde L5 | Stufe II | Push |
|---|---|---|---|---|---|---|---|
| Tragekörbe | Schilf, Stämme | Seile | Bretter | Stoff (später: Stufe II) | Flechtwerk | Rad | – |
| Ordentliches Stapeln | Bretter, Stämme | Seile | Quader | Platten | Vorratsgruben | Rad | – |
| Trampelpfade | Bretter, Steine | Stämme | Quader | Seile | Steinsammler L5 | Rad | – |
| Ochsenkarren (Z2) | Bronze, Platten | Leder (Geschirr) | Seile | Werkzeuge | Rad, **Viehweide L3** | Straßenbau | – |
| Langhaus | Bretter, Steine, Seile | Schilf (Dach) | Quader | Platten | Leimsieden, 10 Bewohner | Mauerbau | Wohnhaus-Plätze +1/L |
| Holzfällerlager | Bretter, Stämme, Seile | Steine | Quader | Platten | Holzfäller L5 | Zimmerei | – |
| Lagerhaus | Bretter, Steine | Seile | Quader | Platten | Holz- und Steinlager L4 | Mauerbau | – |
| Windmühle (Z2) | Bretter, Bronze | Stoff (Segel) | Seile | Quader | Feld L5 | Legierungen | – |
| Krankenhaus | Bretter, Nahrung | Schilf (Matten) | Stoff (Verbände) | Leder | Sammler L5 | Kräuterkunde | – |
| Kaserne (Z2) | Bretter, Bronze, Nahrung | Leder | Rüstungen | Bögen | Palisade L5 | Taktik | – |
| Schießstand (Z2) | Bretter, Bronze, Pfeile | Seile | Bögen | Federn | Bogenschießen | Taktik | – |
| Stall (Z3) | Bretter, Eisen, Leder | Nahrung (Hafer) | Seile | Werkzeuge | Viehzucht | Ep. 4 | – |
| Schmiede (Z3) | Eisen, Kohle, Werkzeuge | Leder | Schwerter | Münzen | Waffenschmied L3 | Ep. 4 | – |

**Wohnhaus (L1–20)** wechselt alle 5 Level das Material: L1–5 Stämme + Nahrung · L6–10 + Bretter, Schilf, Hürde Langhaus L3 · L11–15 + Quader, Stoff, Hürde Krankenhaus L1 · L16–20 + Platten, Leder, Hürde Schreiber L1. **Bewohner** kosten ab dem 10. zusätzlich Bretter (Bett), ab dem 20. Stoff (wie heute), ab dem 30. Werkzeuge.

**Gilden**: Gildenlevel 2 ist Hürde für Stufe II der Glieder dieses Berufs (Holzfäller, Bauer, Steinmetz, …). Meisterstück Level 1 braucht einen Bewohner „Meister“ in diesem Beruf.

### Verteidigung und Held (Regeln, Ausgestaltung in Phase 5–8)
- **Palisade**: Bau Stämme · +L2 Seile · +L4 Steine · +L5 Quader · Hürde L4 Knotenkunde, L5 Feuerhärtung · Stufe II (Steinmauer): Mauerbau + Steinmetz L4.
- **Türme**: ab L2 Munition als Kosten (Pfeile), ab L4 ein Gegenstand der Epoche (Bögen, später Schwerter/Eisen), Hürde L5: Herstellerglied der Munition auf L3; Stufe II: Kriegsforschung der Epoche. Ab Stufe II verbrauchen Türme Munition je Welle (Verschleiß W5).
- **Fallen**: Gruben L4 / Fußangeln L4 brauchen Fallenstellen; Pech braucht Köhlerei L1.
- **Aufklärung**: Spähtrupp L3 braucht Jäger L3 (Spurenlesen), Kundschafter L3 braucht Ochsenkarren oder Stall.
- **Held** (bezahlt mit Ruhm): Angriffs- und Verteidigungsknoten ab L4 zusätzlich ein Gegenstand (Nahkampf Schwerter/Rüstungen, Fernkampf Bögen/Pfeile); Stufe II eines Held-Knotens braucht eine gewonnene Wellenmarke (25, 50, 100 …) **und** die Kriegsforschung der Epoche; Waffe/Rüstung des Helden kosten ab L2 die echten Gegenstände.
- **Einheiten (Phase 5)**: Ausbildung kostet Nahrung + Ausrüstung; Stufe II einer Einheit braucht Gebäude L3 + Kriegsforschung; Schmiede-Level als Hürde für Ritter, Stall für Reiter.

## 5. Querverbindungen auf einen Blick (Pushes und Konkurrenz)

**Pushes** (Geber-Level → Nehmer): Förster→Jäger · Holzfäller→Köhlerei · Sägewerk→Pfeilmacher · Plattenwerk→Langhaus · Feld→Hühnerhof · Viehweide→Feld und Ochsenkarren · Fischer→Goldwäsche · Schilfsammler→Fischer · Seilerei→Sägewerk · Schafhirte→Seilerei II · Weberei→Windmühle · Hühnerhof→Pfeilmacher II · Steinmetz→Mauer · Sammler→Krankenhaus · Jäger→Spähtrupp und Gruben · Gießerei→alle Sammler · Lagerfeuer→Lernrate · Schreiber→Lehrlinge · Bibliothek→Heureka · Münzprägung→Kosten · Pfeilmacher→Holzturm · Bogenbauer→Schießstand · Köhlerei→Rennofen · Hochofen/Waffenschmied→Schmiede.
Pushes sind klein (2–5 % je Level), sollen aber in der Vorschau sichtbar sein („+15 % durch Förster L5“).

**Konkurrenz** (ein Gut, mehrere Abnehmer, gewollt):
- **Stämme**: Sägewerk ↔ Lagerfeuer ↔ Schmelze (Brennholz) ↔ Köhlerei ↔ Gießerei (Stiele) ↔ Bauten
- **Steine**: Steinmetz ↔ Spitzenmacher ↔ Kosten (Sägewerk, Plattenwerk, Palisade)
- **Seile**: Sägewerk ↔ Palisade ↔ Fischer (Verschleiß) ↔ Bogenbauer ↔ Minen ↔ fast alle L4/L5
- **Nahrung**: Bewohner ↔ Schreiber ↔ Universität ↔ Bauten
- **Werkzeuge**: Bauten ↔ Verschleiß aller Stufe-II-Glieder ↔ Bogenbauer/Rüstmacher
- **Pfeile**: Türme ↔ Jäger (Verschleiß) ↔ Schießstand ↔ Held (Fernkampf)

## 6. Bedarfsmatrix (Wie viele Abnehmer hat ein Gut? Ziel: jedes Gut ≥ 3 in seiner Epoche)

| Gut | Abnehmer Epoche 1–3 (Auszug) | Zahl |
|---|---|---|
| Seile | Förster, Holzfäller, Sägewerk, Plattenwerk, Holzlager, Sammler, Jäger, Fischer, Feld, Steinsammler, Steinbruch, Steinmetz, Schilfschuppen, Spitzenmacher, Pfeilmacher, Bogenbauer, Rüstmacher, Zeughaus, Minen, Weide, Lagerfeuer, Logistik, Langhaus, Palisade | ≈ 30 |
| Quader | Sägewerk, Plattenwerk, Lager, Feld, Seilerei, Spitzenmacher, Schmelze, Gießerei, Hühnerhof, Viehweide, Lagerfeuer, Bibliothek, Eisen, Langhaus, Palisade | ≈ 20 |
| Platten | Pfeilmacher, Steinbruch, Steinmetz, Minen, Langhaus, Lager | ≈ 12 |
| Werkzeuge | Verschleiß (≈ 12 Glieder), Bogenbauer, Rüstmacher, Weide, Eisen, Gold, Stall | ≈ 20 |
| Stoff | Rüstmacher, Schmelze, Gießerei, Goldwäsche, Bibliothek, Schreiber, Windmühle, Krankenhaus, Bewohner | ≈ 10 |
| Leder | Bogenbauer, Waffenschmied, Zinnmine, Schmelze, Gießerei, Rennofen, Hochofen, Bibliothek, Kaserne, Ochsenkarren, Krankenhaus | ≈ 12 |
| Pfeilspitzen | Pfeilmacher, Jäger, Sammler, Schilfsammler, Steinbruch | 5 |
| Kohle | Rennofen, Hochofen, Waffenschmied, Münzprägung, Schmelze II | 5 |
| Münzen | Waffenschmied, Rennofen, Hochofen, Universität, Schmiede, Schatzkammer | 6 |

## 7. Ablauf der Steinzeit (wie die 20 h entstehen)

| Zeit | Was passiert | Was bremst |
|---|---|---|
| 0–30 min | Holzkette, erste Bretter, Sammler, Steine | nur Mengen |
| 30 min–2 h | Schilf/Seile, Palisade, erste Wellen, Bewohner | Seile werden knapp (Sägewerk L2, Palisade L2) |
| 2–5 h | Lagerfeuer → erstes Wissen, Knotenkunde/Steinschliff/Flechtwerk, Waffenkammer, Holzturm | Wissen kostet Stämme; welche Forschung zuerst? |
| 5–12 h | Level 4 überall (Quader, Platten, Seile als Zusatz), Bewohner werden Gesellen, Steinbruch L5 braucht Palisade L3 | drei Schlüsselgüter gleichzeitig knapp, Wellen 20–35 |
| 12–20 h | Level 5 mit Forschungshürden, Leimsieden, Feuerhärtung, Erzkunde (Heureka 2000 Steine), Welle 50 | Aufstieg braucht Querschnitt aller Bäume |

**Aufstieg** braucht künftig zusätzlich zu den Rohstoffen einen Querschnitt:
- → Bronzezeit: Erzkunde, Welle 50, Langhaus L3, 8 Bewohner, in **jeder** E1-Kette ein Glied auf L5.
- → Eisenzeit: Metallurgie, Kaserne L3, 20 Bewohner, drei Gilden auf L3, eine Stufe II in jeder E1-Kette.
- → Antike: Philosophie (wie heute), Universität L1, Schmiede L3, 35 Bewohner, ein Bewohner „Meister“.
- Spätere Epochen nach demselben Muster (Forschung + Gebäude + Bewohner + Welle + Stufenbreite).

## 8. Zahlen dazu

- Wenn die Verflechtung steht: `costLevelMult` 2,2 → **2,0**, `costLevelMultProcessor` 2,5 → **2,2**. Die Zeit soll aus Hürden und Konkurrenz kommen.
- Zusatz-Mengen der Leiter: +L2 = 30 %, +L4 = 40 %, +L5 = 50 % des Durchschnitts der Grundkosten (skaliert wie die Grundkosten).
- Verschleiß so wählen, dass er bei Level 5 höchstens 15 % der Herstellung des Betriebsstoffs frisst (Test).
- Steinzeit-Forschungen: 10–80 Wissen, 3–15 min; Lagerfeuer 4 Wissen/min auf L1.
- Sim-Ziele: Epoche 2 nach **etwa 20 h** (Zielzeit aus Abschnitt 2 des Umbau-Plans), kein Stillstand > 5 min, mindestens 4 sinnvolle Kaufoptionen zu jedem Zeitpunkt ab 1 h.

## 9. Tests (Regeln, die der Code einhalten muss)

1. Jeder Knoten aus Epoche 1–3 hat eine eigene Kostenleiter (`extras`) und keinen Rückfall auf `levelExtras.perAge`.
2. Ab Level 4 berührt jeder Knoten mindestens **drei verschiedene Ketten** (Bau + Zusätze).
3. Jede Stufe II/III eines Kettenglieds hat eine Forschungs-Hürde.
4. Jedes Heureka zeigt auf einen **anderen** Baum als die Forschung selbst.
5. Jedes Gut hat in seiner Epoche mindestens 3 Abnehmer.
6. Kein Kreis im Hürden-Graph; jede Hürde ist von einem frischen Spielstand aus erreichbar (Graph-Durchlauf).
7. Verschleiß ≤ 15 % der Herstellung; fehlender Betriebsstoff halbiert nur, stoppt nie.
8. Kein Level ist billiger als das vorige (bestehender Test bleibt).
