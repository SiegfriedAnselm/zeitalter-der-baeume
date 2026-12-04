# Verflechtungsplan – warum es nicht schneller geht

Stand: 04.12.2026 (Runde 3, Phase 0: Kostenleiter „Level n = n Ressourcen“, Verschleiß 25 %, 10 Epochen, Schlüsselgüter nach den Produktionsketten, Aufstieg mit drei Bedingungen). Rangfolge: Dieser Plan gilt für **Kosten, Hürden, Forschung und Querverbindungen** aller Knoten. Er ergänzt `UMBAU-PLAN.md` (Runde 3); wo beide sich widersprechen, gilt `UMBAU-PLAN.md`. Jede spätere Phase, die neue Knoten baut, trägt sie nach den Mustern hier ein.

**Epochen:** Ab Runde 3 gibt es 10 Epochen: 1 Urzeit, 2 Jungsteinzeit, 3 Bronzezeit, 4 Eisenzeit (Antike), 5 Mittelalter, 6 Renaissance, 7 Industrialisierung, 8 Moderne, 9 Zukunft, 10 Zeitalter der Magie und des Glaubens. In den Tabellen unten (Stand Runde 2) bedeutet „Steinzeit“ die heutige Epoche 1, aufgeteilt auf Urzeit und Jungsteinzeit; „(Z2)“ = heutige Bronzezeit = neue Epoche 3; „(Z3)“ = heutige Eisenzeit = neue Epoche 4. Die feste Zuordnung jedes Knotens steht in `SPIELDESIGN.md` Abschnitt 23.

## 0. Ziel und Grundgedanke

Die langen Spielzeiten (keine Zielzeiten, mehrere hundert Stunden sind erwünscht) sollen **nicht** durch große Zahlen entstehen, sondern weil jeder Knoten mehrere Bäume braucht und der Spieler ständig abwägen muss:

- Wohin gehen meine Seile: zum Sägewerk, zur Palisade, zum Fischer oder zum Bogenbauer?
- Forsche ich zuerst Knotenkunde (Seile) oder Steinschliff (Quader)?
- Bringe ich erst den Förster auf Level 5, damit die Köhlerei genug Holz hat?
- Reicht meine Mauer, damit der Steinbruch draußen weiter ausgebaut werden darf?

**Heute** gibt es nur zwei pauschale Regeln: `cost.second` ab Level 2 (nur Sägewerk, Plattenwerk, Palisade, Wohnhaus) und eine generische Liste je Zeitalter ab Level 4 (`balance.levelExtras`). Forschung gibt nur Boni. Kein Knoten verlangt eine Forschung, keine Abbauzone braucht Schutz, kein Level braucht einen geübten Bewohner.

**Neu**: Jeder Knoten bekommt eine eigene, thematisch begründete **Kostenleiter** und **Hürden**. Dafür werden die reinen Zahlen etwas gesenkt (Abschnitt 8), damit die Zeit aus der Verflechtung kommt und nicht aus dem Warten.

## 1. Die sieben Werkzeuge der Verflechtung

| # | Werkzeug | Was es tut | Technik |
|---|---|---|---|
| W1 | **Kostenleiter: Level n = n Ressourcen** | Level 1 kostet **eine** Ressource (die eigene Kette), Level 2 zwei verschiedene, Level 3 drei, Level 4 vier, Level 5 fünf (PK 0.6). Die zusätzlichen kommen möglichst aus **anderen Ästen** und thematisch je Knoten, nicht aus einer Liste. Level 4/5 brauchen oft Güter späterer Epochen und sind dann erst dort möglich. ~~Bau + L2–3 + L4 + L5 (≈ 4 Güter)~~ [VERALTET: Phase 1]. | `cost.extras` (Level → Rohstoffe) je Knoten, kumulativ genau eine neue Ressource je Level; `second` und `levelExtras.perAge` entfallen. Test: Level n hat genau n verschiedene Ressourcen (Runde 3, Phase 1). |
| W2 | **Hürden** | Bedingungen für bestimmte Level und Stufen, die kein Rohstoff sind: Forschung, Level eines anderen Knotens, Gildenlevel, Fähigkeit eines Bewohners, gewonnene Wellen. | neues Feld `NodeDef.gates: { level?: Record<number, Cond>; tier?: Record<number, Cond> }`; erscheint in der „Benötigt“-Liste, antippbar. |
| W3 | **Forschung als Schlüssel** | Jede Kette braucht für **Stufe II, III, IV** eine eigene Kettenforschung. Viele **Level 5** brauchen eine Handwerksforschung. Forschung kostet Wissen + Zeit; ihr **Heureka** kommt immer aus einem **anderen** Baum. | Hürden mit `{ flag: 'research:<id>' }` (gibt es schon). |
| W4 | **Wissen ab der Steinzeit** | Das Lagerfeuer kommt in Epoche 1 (spät), damit es 10 Steinzeit-Forschungen gibt. Es verbrennt Stämme → Konkurrenz zu Brettern und Kohle. | Lagerfeuer `ring: 1`, Kategorie Gelehrsamkeit sichtbar ab Steinmetz. Neue Kategorie `r_stone` (Ring 1) im Wissen-Reich. |
| W5 | **Verschleiß (Betriebsstoff)** | Abbau- und Werkglieder verbrauchen langsam Werkzeuge, Seile oder Speere (Steinwerkzeuge ab Stufe I Level 4, sonst ab Stufe II). Fehlt der Betriebsstoff, arbeitet das Glied mit **25 %** (PK 0.3; ~~50 %~~ [VERALTET: Phase 1]), es bleibt nie stehen. Ab Phase 7 verschleißen auch Waffen und Rüstungen der Soldaten nach jeder Welle. Laufende Nahrung nur für Soldaten während Wellen. | neues Feld am Effekt: `wear: { res, per: n, fromTier }` = 1 Stück je n Arbeitsgänge/Stück Ertrag; Anzeige „Verschleiß“ im Blatt. |
| W6 | **Querverbindungen (Push)** | Level eines Knotens stärkt einen Knoten in einem **anderen** Baum (z. B. Förster → Jäger). So lohnt sich das Leveln von Dingen, die man selbst gar nicht braucht. | neue Kennzahl `node%:<id>` (+x je Level des Gebers). |
| W7 | **Schutz der Abbauzonen** | Abbauzonen liegen im äußeren Ring. Ihre hohen Level brauchen Mauer- oder Turmlevel. Ab Phase 8 werden sie auch beschädigt. | Hürden (W2) mit `{ node: 'd_wall', level }` bzw. Türmen. |

Grenzen, damit es nicht frustriert:
- Eine Hürde zeigt immer, **was** fehlt, und springt hin. Keine versteckten Bedingungen.
- Jede Hürde ist ohne sich selbst erreichbar (Test: kein Kreis im Hürden-Graph).
- Level 1–3 bleiben leicht: Ihre Ressourcen stammen aus der eigenen oder einer früheren Epoche. Die Verflechtung beißt ab Level 4 (Güter späterer Epochen) und bei Stufenwechseln.
- Bewohner-Hürden verlangen höchstens „Geselle“ (Fähigkeit ≥ 40 %) für Level 5 und „Meister“ (≥ 60 %) erst ab Stufe III.

## 2. Schlüsselgüter je Epoche (gewollte Engpässe)

Jede Epoche hat 3–4 Güter, die **viele** Abnehmer haben (Bedarfsmatrix, Abschnitt 6). Um sie dreht sich das Abwägen. Nach den Produktionsketten (PK, „Engpass“ und „Verknüpfungen“ je Epoche); Details je Gut in `docs/REZEPTE.md`.

| Epoche | Schlüsselgüter | Warum knapp |
|---|---|---|
| 1 Urzeit | **Seil**, **Feuerstein**, Steinwerkzeuge, Knochen | Seil aus 3 Fasern steckt in Werkzeugen, Speeren, Palisade und Level 3 der Gebäude; Feuerstein ist selten (Werkzeug **oder** Speer); Knochen nur vom Jäger, der selbst Speere verschleißt (Kreislauf) |
| 2 Jungsteinzeit | **Holzkohle**, **Holz**, Getreide (Saatgut), Leder | Holz wird dreifach gebraucht (Bau, Holzkohle, Backen), der Wald schrumpft ohne Förster; Holzkohle für Töpferei, Ziegel und ab Epoche 3 die Schmelze; Saatgut-Rücklage |
| 3 Bronzezeit | **Zinn** (Bronze 3 : 1), **Salz**, Holzkohle, Leder | Zinn ist seltener; Salz und Schmelze konkurrieren um Holzkohle und Wasser; Bronzewerkzeuge brauchen Leder; Ochsen fressen Getreide |
| 4 Eisenzeit (Antike) | **Eisenbarren**, **Holzkohle**, Nägel, Brot | Rennofen frisst Holzkohle (Köhlerei L4–5 braucht Brot und Leder); Schlacke blockiert; Wasserkraft auf wenigen Fluss-Knoten; Soldaten brauchen Brot |
| 5 Mittelalter | **Stahl**, **Pferde**, Leim, Quaderstein | Pferde teilen sich Militär und Logistik; Ritter brauchen fünf Ketten gleichzeitig; Knochen werden über Leim wieder wichtig |
| 6 Renaissance | **Bücher**, **Schießpulver**, Glas, Salpeter | Forschungen kosten Bücher; Pulver braucht Mist vom Stall; Glas braucht Pottasche |
| 7 Industrialisierung | **Dampf**, **Maschinenteile**, Koks, Stahl | fehlender Dampf bremst alle Fabriken; Leder für Treibriemen; Zinn für Weißblech |
| 8 Moderne | **Strom**, **Kunststoff**, Kupferdraht, Raffinerie-Gleichgewicht | Strom-Prioritäten; die Raffinerie stoppt, wenn eines ihrer vier Produkte nicht abgenommen wird |
| 9 Zukunft | **Chips**, **Prozessoren**, **Daten**, Akkus | Daten teilen sich KI und später Magie; Solar teuer, Kohle und Öl laufen weiter |
| 10 Magie und Glaube | **Weisheit**, **Mana**, Glaubenspunkte, Verfall | Weisheit braucht Bücher, Daten und erfahrene Bewohner; Ley-Knoten begrenzt; Verderbnis als Gegengewicht |

~~Alte Tabelle (Steinzeit: Seile, Quader, Platten; Bronzezeit: Werkzeuge, Stoff, Leder; Eisenzeit: Eisen, Kohle, Münzen …)~~ [VERALTET: Runde 3] – Quader und Platten wandern in Epoche 2 bzw. 3 (`SPIELDESIGN.md` 23.1).

## 3. Forschungsbaum

Kosten wachsen grob ×4 je Epoche; Zeiten Epoche 1–2 3–15 min, Epoche 3 15–45 min, Epoche 4 45–120 min. **Runde 3:** 1 aktiv + 1 Warteschlange, jede Forschung levelbar (Phase 4); die neue Epoche jeder Forschung steht in `SPIELDESIGN.md` 23.3. Die Hürden (Schlüssel) unten bleiben gültig. Bonus jeder Forschung höchstens +10 % (wie entschieden). Wichtig ist der **Schlüssel**: was die Forschung freigibt.

### 3.1 Heutige Steinzeit = Urzeit (1) und Jungsteinzeit (2) (Kategorie „Urwissen“ `r_stone`, Wissen aus dem Lagerfeuer)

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
| **Erzkunde** | Steinschliff, Feuerhärtung | 2000 Steine gesammelt | – | Kupfermine bauen (~~Aufstieg in die Bronzezeit~~ [VERALTET: Phase 4] – Aufstieg = Welle + Tribut + Meilenstein) |

### 3.2 Heutige Bronzezeit = Epoche 3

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
| **Metallurgie** (neu) | Bronzeguss, Grubenbau | 100 Werkzeuge gegossen | Eisenmine bauen (~~Aufstieg in die Eisenzeit~~ [VERALTET: Phase 4]) |

### 3.3 Heutige Eisenzeit = Epoche 4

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
| Mathematik, Taktik, Philosophie (vorh.) | wie heute | wie heute | Philosophie: Lyzeum (heute Universität) L5 (~~Aufstieg Antike~~ [VERALTET: Antike und Eisenzeit sind eine Epoche]) |

### 3.4 Epoche 5–10 (Muster)

Jede Kette bekommt je weiterer Stufe genau **eine** Kettenforschung (Stufe IV eine Epoche nach Stufe III usw.), jede neue Kette (Marmor, Stahl, …) eine Forschung für Level 5 und eine für Stufe II. Benennung nach Epoche, z. B. Holz IV „Baukunst“, Stein IV „Gewölbe“, Eisen II „Hochofenbau“, Gold II „Bankwesen“, Stahl II „Tiegelstahl“, Bücher II „Buchbinderei“, Dampf II „Präzisionsmechanik“. Ab **Epoche 6** kosten Forschungen zusätzlich Bücher (PK), ab Epoche 9 auch Daten.

## 4. Kostenleitern und Hürden je Knoten (Epoche 1–3)

**Runde 3 – Umrechnung auf „Level n = n Ressourcen“ (Phase 1):** Die Tabellen bleiben die Vorlage. **Bau** wird Level 1 mit **genau einer** Ressource (die erste der Spalte, meist die eigene Kette; eine zweite Bau-Ressource rückt nach L2). **+L2** wird die zweite Ressource. Für **Level 3** kommt eine neue dritte dazu (aus einem anderen Ast, Vorschläge in `docs/REZEPTE.md` Abnehmer-Spalte, z. B. Seil). **+L4** und **+L5** werden die vierte und fünfte. Hat ein Knoten mehr Güter als Level, fällt das am wenigsten thematische weg. Güter, die in Runde 3 die Epoche wechseln (Quader → 2, Platten → 3, Bretter → 2, Holzkohle → 2), dürfen Level-Kosten früherer Epochen nicht mehr bezahlen; dort tritt ein Gut der eigenen Epoche ein. Beispiel Holzfäller: Holz · Steinaxt · Seil · Bronzewerkzeug + Brot · Eisenwerkzeug + Leder (PK 0.6).

Lesart (Stand Runde 2): **Bau** = Level 1 (Mengen wie heute). **+L2** = kommt ab Level 2 dazu, **+L4**, **+L5** ebenso (kumulativ, Mengen auf Grundkosten-Niveau wie `extras`). **Hürde L5** = Bedingung für Level 5. **Stufe II/III** = Hürden für den Stufenwechsel (zusätzlich zum Zeitalter). **Verschleiß** ab Stufe II. **Push** = was dieser Knoten anderen gibt.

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

## 7. Ablauf der Steinzeit (Stand Runde 2, nur noch Orientierung) und Aufstieg

| Zeit | Was passiert | Was bremst |
|---|---|---|
| 0–30 min | Holzkette, erste Bretter, Sammler, Steine | nur Mengen |
| 30 min–2 h | Schilf/Seile, Palisade, erste Wellen, Bewohner | Seile werden knapp (Sägewerk L2, Palisade L2) |
| 2–5 h | Lagerfeuer → erstes Wissen, Knotenkunde/Steinschliff/Flechtwerk, Waffenkammer, Holzturm | Wissen kostet Stämme; welche Forschung zuerst? |
| 5–12 h | Level 4 überall (Quader, Platten, Seile als Zusatz), Bewohner werden Gesellen, Steinbruch L5 braucht Palisade L3 | drei Schlüsselgüter gleichzeitig knapp, Wellen 20–35 |
| 12–20 h | Level 5 mit Forschungshürden, Leimsieden, Feuerhärtung, Erzkunde (Heureka 2000 Steine), Welle 50 | Aufstieg braucht Querschnitt aller Bäume |

~~**Aufstieg** braucht künftig zusätzlich zu den Rohstoffen einen Querschnitt (Erzkunde, Welle 50, Langhaus L3, 8 Bewohner, in jeder E1-Kette ein Glied auf L5 …)~~ [VERALTET: Phase 4].

**Aufstieg (Runde 3, `UMBAU-PLAN.md` 2.5):** immer **alle drei** Bedingungen – **Wellenziel** + **Tribut** + **Epochen-Meilenstein** (eine Mindestzahl im System, das die Epoche neu einführt). Man muss nicht alles erforschen; Überspringen ist erlaubt, Nachholen ohne Abkürzung.

| Aufstieg | Wellenziel | Tribut (Startwerte) | Epochen-Meilenstein |
|---|---|---|---|
| 1 → 2 | 20 | Fleisch, Holz, Steinwerkzeuge | 4 Bewohner mit Hauptberuf |
| 2 → 3 | 60 | Getreide, Ziegel, Leder | 8 Forschungs-Level, 3 Beförderungen |
| 3 → 4 | 120 | Bronze, Pökelfleisch, Leinen | 4 Gebäude mit Energie, 100 haltbare Nahrung |
| 4 → 5 | 200 | Eisenbarren, Brot, Schwerter | 20 Soldaten (10 Schwertkämpfer), 5 Träger |
| 5 → 6 | 300 | Stahl, Pferde, Quaderstein | 4 Teamjobs voll, 10 Reiter |
| 6 → 7 | 420 | Bücher, Schießpulver, Glas | 25 Forschungs-Level mit Büchern, Aufklärung Stufe 5 |
| 7 → 8 | 560 | Maschinenteile, Beton, Konserven | 10 Gebäude mit Dampf, 5 Bewohner aus der Schule |
| 8 → 9 | 720 | Elektronik, Kunststoff, Stahlbeton | 15 Gebäude am Strom, Aufklärung Stufe 7 |
| 9 → 10 | 900 | Prozessoren, Satellit | KI-Modell Stufe 3 mit Ausrichtung ≥ Fähigkeit |

Mengen in `SPIELDESIGN.md` 4.1. Die Verflechtung (Hürden, Level 4/5 mit Gütern späterer Epochen) sorgt dafür, dass der Weg zum Meilenstein mehrere Bäume braucht; der Aufstieg selbst prüft keinen Querschnitt mehr.

## 8. Zahlen dazu

- Wenn die Verflechtung steht: `costLevelMult` 2,2 → **2,0**, `costLevelMultProcessor` 2,5 → **2,2**. Die Zeit soll aus Hürden und Konkurrenz kommen.
- Zusatz-Mengen der Leiter: L2 = 30 %, L3 = 35 %, L4 = 40 %, L5 = 50 % des Durchschnitts der Grundkosten (skaliert wie die Grundkosten).
- Verschleiß so wählen, dass er bei Level 5 höchstens 15 % der Herstellung des Betriebsstoffs frisst (Test).
- Steinzeit-Forschungen: 10–80 Wissen, 3–15 min; Lagerfeuer 4 Wissen/min auf L1.
- Sim-Ziele: ~~Epoche 2 nach etwa 20 h~~ (keine Zielzeiten mehr); kein Stillstand > 2–3 min in den ersten 30 min, danach > 5 min; in der ersten Stunde keine Minute ohne Neuigkeit; mindestens 4 sinnvolle Kaufoptionen zu jedem Zeitpunkt ab 1 h.

## 9. Tests (Regeln, die der Code einhalten muss)

1. Jeder Knoten hat eine eigene Kostenleiter mit **genau n verschiedenen Ressourcen auf Level n** (Runde 3; vorher: eigene Leiter statt `levelExtras.perAge`).
2. Ab Level 4 berührt jeder Knoten mindestens **drei verschiedene Äste** (Bau + Zusätze).
3. Jede Stufe II/III eines Kettenglieds hat eine Forschungs-Hürde.
4. Jedes Heureka zeigt auf einen **anderen** Baum als die Forschung selbst.
5. Jedes Gut hat in seiner Epoche mindestens 3 Abnehmer.
6. Kein Kreis im Hürden-Graph; jede Hürde ist von einem frischen Spielstand aus erreichbar (Graph-Durchlauf).
7. Verschleiß ≤ 15 % der Herstellung; fehlender Betriebsstoff senkt auf **25 %**, stoppt nie.
8. Kein Level ist billiger als das vorige (bestehender Test bleibt).
