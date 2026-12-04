# Zeitalter der Bäume – Produktionsketten pro Epoche (1–10)

Ziel: Deutlich mehr Factorio-Anteil. Jedes Produkt hängt an mehreren anderen, alte Rohstoffe bleiben bis zum Ende wichtig, Nebenprodukte werden weiterverwendet, und es gibt fast überall Engpässe, die der Spieler lösen muss.

Alle Mengen und Zeiten sind **Startwerte zum Balancen**, keine fertigen Zahlen.

---

## 0. Systeme und ab wann sie gelten

### 0.0 Überblick: Systeme werden nach und nach eingeführt
Das Spiel soll von Epoche zu Epoche komplexer werden, nicht am Anfang am kompliziertesten sein. Systeme starten dort, wo sie auch historisch hingehören.

| System | Ab Epoche | Warum dort |
|---|---|---|
| Rezepte, Level-Regel, Verschleiß | 1 | Werkzeuge nutzen sich von Anfang an ab |
| Nebenprodukte als Zusatzertrag | 1 | Fell und Knochen vom Jäger, Rinde vom Holzfäller – blockieren aber noch nichts |
| Muskelkraft als einzige Energie | 1–2 | Steinzeit: alles von Hand |
| Verderb und Konservierung | 3 | Mit Salz gibt es erstmals ein Gegenmittel |
| Zugtiere als Energie | 3 | Ochsen ziehen Pflug und Göpel |
| Nebenprodukte blockieren | 4 | Metallverhüttung erzeugt große Mengen Schlacke |
| Logistik (Träger) | 4 | Siehe Epoche 4 |
| Wasserkraft | 4 | Antike Wassermühlen |
| Windkraft, Hammerwerke | 5 | Mittelalter |
| Dampf | 7 | Industrialisierung |
| Strom und Prioritäten bei Stromausfall | 8 | Elektrifizierung |
| Fusion, Solar, Recycling | 9 | Zukunft |
| Mana und magisches Gleichgewicht | 10 | Magie-Epoche |

### 0.1 Rezepte statt einfacher Produktion
- Fast jedes Gebäude ab Epoche 2 verarbeitet Inputs zu Outputs (Rezept), statt Ressourcen aus dem Nichts zu erzeugen.
- Ein Gebäude ohne vollständige Inputs **steht still**. Kein Teil-Output.
- Jedes Gebäude hat einen kleinen Eingangs- und Ausgangspuffer (z. B. 10 Einheiten). Ist der Ausgang voll, stoppt es ebenfalls.

### 0.2 Brennstoff als roter Faden
Brennstoff ist der Engpass, der durch das ganze Spiel läuft und mit jeder Epoche aufgewertet wird:

| Epoche | Brennstoff | Herkunft |
|---|---|---|
| 1 | Holz | Holzfäller |
| 2–5 | Holzkohle | Köhler (Holz → Holzkohle) |
| 6 | Holzkohle + Steinkohle | Kohlemine |
| 7 | Koks, Dampf | Kokerei, Kessel |
| 8 | Strom (aus Kohle oder Öl) | Kraftwerk |
| 9 | Strom (Solar, Fusion) + Akkus | Solarpark, Fusionsreaktor, Akkufabrik |
| 10 | Mana (zusätzlich zu Strom) | Weisheit → Mana (siehe Epoche 10) |

Alte Brennstoffe verschwinden nicht sofort. Ein Gebäude läuft weiter mit dem alten Brennstoff, bis es per Upgrade umgestellt wird. Holz bleibt bis zum Ende als Baumaterial wichtig.

### 0.2a Energie (Antriebskraft), historisch gestaffelt
Neben dem Brennstoff gibt es Antriebskraft für Maschinen. Gebäude, die Energie nutzen können, laufen ohne sie mit Grundtempo; mit Energie deutlich schneller.

| Epoche | Energiequelle | Treibt an |
|---|---|---|
| 1–2 | Muskelkraft | alles (Grundtempo) |
| 3 | Zugtiere (Ochsen) | Pflug (+Ernte), Göpel (Mahlstein, Wasserheber) |
| 4 | Wasserrad | Mühle, Blasebalg am Rennofen, Sägewerk |
| 5 | Windmühle, Hammerwerk am Wasserrad | Mühle, Schmiede, Walkmühle (Tuch) |
| 6 | Verbesserte Wasserräder, Pumpwerke | Bergwerke (Wasser abpumpen), Pulvermühle |
| 7 | Dampfmaschine | Fabriken, Eisenbahn |
| 8 | Strom | alles, was neu ist; alte Gebäude per Umrüstung |
| 9 | Fusion, Solar | Hochleistungs-Gebäude |
| 10 | Mana | magische Gebäude |

Wasserräder brauchen einen Fluss-Knoten im Baum (begrenzt), Windmühlen produzieren schwankend. So ist Energie schon ab der Antike ein Planungsthema.

### 0.3 Verschleiß (Werkzeuge und Ausrüstung)
- Werkzeuge haben Haltbarkeit. Jeder Arbeitsplatz verbraucht z. B. 1 Werkzeug pro 50 Produktionszyklen.
- Ohne Werkzeug arbeitet der Bewohner mit **25 % Tempo** (nicht 0, damit das Spiel nie komplett festfährt).
- Werkzeugstufen: Steinwerkzeug → Bronzewerkzeug → Eisenwerkzeug → Stahlwerkzeug → Maschinenteile.
- Dadurch braucht man die Werkzeugkette dauerhaft, nicht nur einmal.
- Dasselbe gilt für Waffen und Rüstungen der Soldaten: Nach jeder Welle geht ein Teil kaputt und muss ersetzt werden.

### 0.4 Nebenprodukte
Viele Rezepte erzeugen ein zweites Produkt.
- **Epoche 1–3:** Nebenprodukte sind nur Zusatzertrag. Werden sie nicht gebraucht, verfallen sie einfach.
- **Ab Epoche 4:** Wird ein Nebenprodukt nicht abgenommen, läuft der Ausgangspuffer voll und das Gebäude stoppt. Das zwingt dazu, Nebenprodukte zu verwerten oder zu lagern.

| Nebenprodukt | Entsteht bei | Wird gebraucht für |
|---|---|---|
| Knochen | Jäger | Knochenwerkzeug, Leim, später Dünger |
| Rinde | Holzfäller | Gerberei (Gerbstoff) |
| Asche | Köhler, Bäcker, Schmelze | Pottasche → Glas, Seife, Dünger |
| Schlacke | Schmelze, Hochofen | Straßenbau, Zement |
| Spreu | Dreschplatz | Viehfutter |
| Teer | Köhler (ab Level 3), Kokerei | Pech für Schiffe, Brandpfeile, Abdichtung |
| Gas | Kokerei, Raffinerie | Gaslaternen, Kraftwerk |
| Schrott | Verschlissene Werkzeuge und Maschinen (ab Epoche 7) | Recycling (Epoche 9) |
| Verfall | Verdorbene Nahrung, Asche, Schlacke (gesammelt ab Epoche 10) | Schatten-Essenz (Epoche 10) |

### 0.5 Verderb und Konservierung (ab Epoche 3)
- In Epoche 1–2 verdirbt noch nichts, nur das Lager ist begrenzt.
- Ab Epoche 3 verdirbt Nahrung: Fleisch nach kurzer Zeit, Getreide langsam, Brot mittel.
- Gegenmittel: Salz → Pökelfleisch (3), Räucherei (4), Konserven (7), Kühlhaus mit Strom (8), Stasis-Rune (10).
- Damit wird Lagerung selbst zu einem Teil der Produktionsplanung.

### 0.6 Level-Regel (Level n = n Ressourcen)
Gilt für jedes Gebäude: Level 1 kostet 1 Ressource, Level 5 kostet 5 verschiedene. Die zusätzlichen Ressourcen sollten möglichst aus **anderen Ästen** kommen, damit die Bäume verknüpft sind. Beispiel Holzfäller:

| Level | Kosten |
|---|---|
| 1 | Holz |
| 2 | Holz, Steinwerkzeug |
| 3 | Holz, Steinwerkzeug, Seil |
| 4 | Holz, Bronzewerkzeug, Seil, Brot |
| 5 | Holz, Eisenwerkzeug, Seil, Brot, Leder |

Level 4 und 5 sind damit erst möglich, wenn die entsprechende Epoche erreicht ist. Das bremst das Tempo automatisch.

### 0.7 Spezialisierung und Beförderung der Bewohner
- Jeder Bewohner sammelt Erfahrung in jeder Tätigkeit, die er ausübt (Level 1–5).
- Sobald er in irgendeinem Beruf **Level 4** erreicht, wird das sein **Hauptberuf**. Alle anderen Tätigkeiten kann er danach nur noch bis maximal Level 3 leveln.
- Bevor er Level 4 erreicht, ist er noch nicht festgelegt und kann in mehreren Tätigkeiten bis Level 3 kommen.
- **Beförderung:** Höhere Berufe entstehen aus Vorberufen. Für eine Beförderung braucht der Bewohner mindestens Level 4 im Vorberuf (z. B. Schmelzer Level 4 → Schmied, Holzfäller Level 4 → Förster).
- Nach einer Beförderung wird der neue Beruf zum Hauptberuf.
- **Teamjobs (ab Epoche 5):** Manche Arbeitsplätze brauchen 2 Bewohner. Erst mit beiden läuft der Arbeitsplatz zu 100 %, mit nur einem steht er still (0 %). Siehe 0.8.
- **Kein Quereinstieg:** Berufe späterer Epochen erreicht man nur über die Berufslinie (siehe Abschnitt „Berufslinien Epoche 1–10“ nach Epoche 10).

### 0.8 Teamjobs (2 Personen = 100 %)
Ab Epoche 5 gibt es Arbeitsplätze, die historisch nur zu zweit funktionieren. Normalerweise arbeitet ein Bewohner zu 100 %. Bei Teamjobs braucht es **zwei** Bewohner, mit einem allein wird nicht gearbeitet.

| Epoche | Teamjob | Besetzung | Warum zu zweit |
|---|---|---|---|
| 5 | Zweimann-Säge (Zimmerei, Balken) | 2 Zimmerleute | Lange Säge braucht zwei Leute |
| 5 | Glockengießerei / Großguss | Stahlschmied + Gehilfe | Gießen und Form halten gleichzeitig |
| 6 | Glashütte | Glasbläser + Gehilfe | Einer bläst, einer reicht das Glas an |
| 6 | Druckerpresse | Drucker + Setzer | Setzen und Pressen getrennt |
| 6 | Kanonengießerei | Kanonengießer + Gehilfe | Großguss |
| 7 | Lokomotive | Lokführer + Heizer | Historisch immer zu zweit |
| 7 | Hochofen-Abstich | 2 Hüttenleute | Abstich und Rinne gleichzeitig |
| 8 | Raffinerie-Leitstand | 2 Techniker | Schichtbetrieb, Überwachung |
| 9 | Reinraum (Chipfabrik) | 2 Techniker | Vier-Augen-Prinzip |
| 10 | Ritualkreis (Großzauber) | 2 Magier | Zauber braucht zwei Kanalisierer |

Regeln:
- **Hauptkraft + Gehilfe:** Die erste Person muss den Beruf haben. Die zweite kann ein Gehilfe aus derselben Linie mit niedrigerem Level sein. Der Gehilfe sammelt dabei Erfahrung.
- Das Tempo richtet sich nach dem Durchschnitt beider Level.
- Fällt eine Person aus (Jobwechsel, Krankheit, Soldat), steht der Arbeitsplatz sofort still.
- Die KI (Epoche 9) oder Roboter können **nie** beide Plätze eines Teamjobs besetzen, höchstens den Gehilfen.

---

## Epoche 1 – Urzeit

**Berufe:** Jäger, Sammler, Holzfäller.
**Fokus:** Überleben, erste Werkzeuge, erstes Lagern.

| Produkt | Gebäude / Beruf | Input | Output (+ Nebenprodukt) |
|---|---|---|---|
| Fleisch | Jäger | – (Werkzeug-Verschleiß) | 2 Fleisch + 1 Fell + 1 Knochen |
| Beeren | Sammler | – | 2 Beeren |
| Fasern | Sammler | – | 1 Faser |
| Feuerstein | Sammler | – | 1 Feuerstein (selten, 1 von 4 Zyklen) |
| Holz | Holzfäller | Werkzeug-Verschleiß | 2 Holz + 1 Rinde |
| Seil | Lagerfeuer | 3 Fasern | 1 Seil |
| Steinwerkzeug | Werkplatz | 1 Feuerstein + 1 Holz + 1 Seil | 1 Steinwerkzeug |
| Knochenspeer | Werkplatz | 2 Knochen + 1 Holz + 1 Seil | 1 Knochenspeer |
| Gebratenes Fleisch | Lagerfeuer | 2 Fleisch + 1 Holz | 2 Gebratenes Fleisch (verdirbt langsamer) |

**Verknüpfungen:**
- Jäger brauchen Knochenspeere (Verschleiß). Knochenspeere brauchen Knochen vom Jäger → kleiner Kreislauf.
- Feuerstein ist knapp. Der Spieler muss entscheiden: Werkzeuge für Holzfäller oder Speere für Jäger.
- Erste Verteidigung: Held + Palisade (Holz + Seil).

**Forschung (Beispiele):** Vorratsgruben 1 (Lager), Feuer machen (Lagerfeuer), Werkzeugbau, Fallen (Jäger +Tempo, braucht Seil).

**Engpass:** Fasern → Seil. Seil steckt in Werkzeugen, Speeren, Palisade und Level 3 der Gebäude.

---

## Epoche 2 – Jungsteinzeit (Sesshaftigkeit)

**Neue Berufe:** Förster, Köhler, Steinmetz (aus Holzfäller) · Gerber, Viehhalter, Schamane (aus Jäger) · Bauer, Heiler, Erzähler (aus Sammler). Lehm stechen und Töpfern übernimmt in Epoche 2 der Steinmetz bzw. Köhler.
**Fokus:** Landwirtschaft, erste Verarbeitung mit Brennstoff.

| Produkt | Gebäude | Input | Output (+ Nebenprodukt) |
|---|---|---|---|
| Getreide | Feld | Saatgut (aus Getreide), Wasser | 3 Getreide |
| Wasser | Brunnen | – | 2 Wasser |
| Stein | Steinbruch | Steinwerkzeug | 2 Stein |
| Lehm | Lehmgrube | Wasser | 2 Lehm |
| Setzlinge | Förster (Beförderung aus Holzfäller Lv 4) | 1 Holz + 1 Wasser | 3 Setzlinge |
| Holz (nachhaltig) | Holzfäller mit Förster im Wald-Knoten | Setzlinge + Steinwerkzeug | +50 % Holz, Wald schrumpft nicht |
| Holzkohle | Köhlerei | 4 Holz | 2 Holzkohle + 1 Asche |
| Leder | Gerberei | 2 Fell + 1 Rinde + 1 Wasser | 1 Leder |
| Ton­gefäß | Töpferei | 2 Lehm + 1 Holzkohle | 1 Tongefäß |
| Ziegel | Brennofen | 3 Lehm + 1 Holzkohle | 4 Ziegel + 1 Asche |
| Fladenbrot | Steinofen | 2 Getreide + 1 Wasser + 1 Holz | 3 Fladenbrot + 1 Asche |

**Verknüpfungen:**
- Feld braucht Saatgut: Ein Teil der Ernte muss zurückgelegt werden, sonst bricht die Landwirtschaft ein.
- Tongefäße erhöhen das Lager für Getreide und Wasser (Speicher Level 2 braucht Tongefäße).
- Holz wird jetzt dreifach gebraucht: Bau, Holzkohle, Backen. Erster echter Holz-Engpass.
- Ohne Förster schrumpft der Wald-Knoten langsam (Holzfäller werden langsamer). Der Förster ist damit der erste Beförderungsberuf und die Antwort auf den Holz-Engpass. Forschung „Baumpflege 1, 2, …“ steigert den Ertrag weiter.
- Leder → Rüstung für Jäger und erste Krieger.

**Forschung:** Ackerbau, Töpferei, Brennofen, Gerben, Vorratsgruben 2.

**Engpass:** Holzkohle. Sie wird für Töpferei, Ziegel und ab Epoche 3 für die Metallschmelze gebraucht.

---

## Epoche 3 – Bronzezeit

**Neue Berufe:** Holzhandwerker, Schmelzer (auch Bronze), Töpfer, Bergmann, Sattler, Ochsenhirte, Wahrsager, Ackermann, Weber, Salzsieder, Kräuterkundiger, Schreiber.
**Fokus:** Erste Legierung aus zwei Erzen, Kleidung, Konservierung.

| Produkt | Gebäude | Input | Output (+ Nebenprodukt) |
|---|---|---|---|
| Kupfererz | Kupfermine | Steinwerkzeug | 2 Kupfererz |
| Zinnerz | Zinnmine (seltener) | Steinwerkzeug | 1 Zinnerz |
| Kupferbarren | Schmelze | 2 Kupfererz + 1 Holzkohle | 1 Kupferbarren + 1 Schlacke |
| Zinnbarren | Schmelze | 2 Zinnerz + 1 Holzkohle | 1 Zinnbarren + 1 Schlacke |
| Bronze | Gießerei | 3 Kupferbarren + 1 Zinnbarren + 1 Holzkohle | 2 Bronze |
| Bronzewerkzeug | Gießerei | 1 Bronze + 1 Holz + 1 Leder | 1 Bronzewerkzeug |
| Bronzespeer | Gießerei | 1 Bronze + 2 Holz | 1 Bronzespeer |
| Salz | Salzsiederei | 3 Wasser + 1 Holzkohle | 1 Salz |
| Pökelfleisch | Pökelei | 2 Fleisch + 1 Salz + 1 Tongefäß | 2 Pökelfleisch (verdirbt kaum) |
| Ochse | Weide | 4 Getreide + 2 Wasser (Zeit: lang) | 1 Ochse (Zugtier, Energie) |
| Flachs | Flachsfeld | Wasser | 2 Flachs |
| Leinen | Webstube | 3 Flachs | 1 Leinen |

**Verknüpfungen:**
- Bronze braucht zwei verschiedene Erze im Verhältnis 3:1. Zinn ist knapp → klassischer Verhältnis-Engpass wie in Factorio.
- Salz verbraucht Holzkohle und Wasser, die auch die Schmelze braucht → Konkurrenz zwischen Nahrung und Metall.
- Bronzewerkzeug löst das Steinwerkzeug ab (doppelte Haltbarkeit). Es braucht Leder → Jäger bleiben wichtig.
- Leinen → Kleidung (Bewohner +Zufriedenheit) und Segel (Epoche 5).
- Ochsen sind die erste Energiequelle: Pflug +50 % Ernte, Göpel treibt Mahlstein an. Sie fressen aber Getreide → Konkurrenz zur Bevölkerung.
- Ab hier verdirbt Nahrung. Pökelfleisch ist das erste Gegenmittel.

**Militär/Türme:** Bogenschützen (Bogen = Holz + Seil + Leinen), erster Steinturm (Stein + Ziegel + Bronze).

**Forschung:** Bergbau, Metallguss, Legierungen, Weben, Konservierung.

---

## Epoche 4 – Eisenzeit (Antike)

**Neue Berufe:** Wagner, Mühlenbauer, Eisenhüttenmann, Schmied, Baumeister, Steiger (auch Blei), Fuhrmann, Viehzüchter, Orakelpriester, Müller, Tuchmacher, Räucherer, Bader, Lehrer.
**Neu:** Logistik-Arbeiter werden freigeschaltet (Träger).
**Fokus:** Eisen als Basis, verarbeitete Nahrung, erster Transport.

| Produkt | Gebäude | Input | Output (+ Nebenprodukt) |
|---|---|---|---|
| Eisenerz | Eisenmine | Bronzewerkzeug | 2 Eisenerz |
| Roheisen | Rennofen | 3 Eisenerz + 2 Holzkohle | 1 Roheisen + 2 Schlacke |
| Eisenbarren | Schmiede | 2 Roheisen + 1 Holzkohle | 1 Eisenbarren |
| Nägel | Schmiede | 1 Eisenbarren | 10 Nägel |
| Eisenwerkzeug | Schmiede | 1 Eisenbarren + 1 Holz + 1 Leder | 1 Eisenwerkzeug |
| Schwert | Waffenschmiede | 2 Eisenbarren + 1 Leder + 1 Holz | 1 Schwert |
| Wasserrad | Zimmerei am Fluss-Knoten | 6 Holz + 20 Nägel + 2 Stein | Energie für 2 Gebäude |
| Mehl | Mühle (mit Wasserrad doppelt so schnell) | 3 Getreide | 2 Mehl + 1 Spreu |
| Brot | Bäckerei | 2 Mehl + 1 Wasser + 1 Holzkohle | 4 Brot + 1 Asche |
| Räucherfleisch | Räucherei | 3 Fleisch + 1 Holz + 1 Salz | 3 Räucherfleisch |
| Karren | Wagnerei | 4 Holz + 10 Nägel + 1 Leder | 1 Karren |
| Pottasche | Siederei | 3 Asche + 1 Wasser | 1 Pottasche |
| Bleierz | Bleimine (Steiger) | Bronzewerkzeug | 1 Bleierz (selten) |
| Blei | Schmelze | 2 Bleierz + 1 Holzkohle | 1 Blei + 1 Schlacke |
| Bleirohr | Schmiede | 1 Blei | 2 Bleirohre (Wasserleitung: Brunnen +50 %) |

**Energie (neu): Wasserkraft**
- Fluss-Knoten sind begrenzt. Jedes Wasserrad treibt 2 Gebäude an (Mühle, Blasebalg des Rennofens, Sägewerk).
- Der Spieler muss entscheiden, welche Gebäude die knappe Wasserkraft bekommen.

**Nebenprodukte blockieren ab jetzt** (siehe 0.4): Schlacke aus dem Rennofen muss abtransportiert oder verbaut werden.

**Logistik (neu):**
- Träger transportieren Waren zwischen Gebäuden. Ohne Träger produziert ein Gebäude nur mit 70 % Tempo, weil die Arbeiter selbst schleppen.
- Ein Karren verdoppelt die Leistung eines Trägers. Karren verschleißen (Nägel und Leder nachliefern).
- Lange Ketten (viele Zwischenschritte) brauchen mehr Träger → Spieler muss abwägen.

**Verknüpfungen:**
- Soldaten (Schwertkämpfer) brauchen: 1 Bewohner + 1 Schwert + 1 Lederrüstung + laufend Brot. Erst die Kette Eisenmine → Rennofen → Schmiede → Waffenschmiede schaltet sie frei.
- Rennofen frisst Holzkohle → Köhlerei Level 4–5 nötig → braucht Brot und Leder (Level-Regel) → Nahrungskette und Militär hängen zusammen.
- Schlacke stapelt sich → Straßen (Schlacke + Stein) erhöhen Trägertempo. Nebenprodukt wird so zum Logistik-Booster.
- Spreu → Futter für den Stall in Epoche 5.

**Türme:** Ballistenturm (Holz + Eisenbarren + Seil + Nägel). Eigene Spezialisierung pro Turm, z. B. Reichweite oder Durchschlag.

**Forschung:** Eisenverhüttung, Mühlenbau, Straßenbau, Logistik 1, Vorratsgruben 3.

---

## Epoche 5 – Mittelalter

**Neue Berufe:** Zimmermann, Bogner, Stahlschmied, Waffenschmied, Plattner, Steinmetzmeister, Bergmeister, Pferdezüchter, Schafhirte, Astrologe, Bäcker, Färber, Vorratsmeister, Apotheker, Mönch.
**Fokus:** Stahl, Tiere als Produktionsmittel, Burgen.

| Produkt | Gebäude | Input | Output (+ Nebenprodukt) |
|---|---|---|---|
| Hafer | Haferfeld | Saatgut + Wasser | 3 Hafer |
| Pferd | Gestüt | 4 Hafer + 2 Spreu + 2 Wasser (Zeit: lang) | 1 Pferd |
| Wolle | Schäferei | 2 Spreu + 1 Wasser | 2 Wolle + gelegentlich 1 Fleisch |
| Tuch | Weberei | 3 Wolle | 1 Tuch |
| Gefärbtes Tuch | Färberei | 1 Tuch + 1 Pottasche + Farbpflanzen | 1 Gefärbtes Tuch |
| Stahl | Stahlschmiede | 2 Eisenbarren + 2 Holzkohle | 1 Stahl + 1 Schlacke |
| Stahlwerkzeug | Schmiede | 1 Stahl + 1 Holz + 1 Leder | 1 Stahlwerkzeug |
| Kettenhemd | Plattnerei | 2 Stahl + 1 Leder + 1 Tuch | 1 Kettenhemd |
| Langbogen | Bogner | 2 Holz + 1 Leinen + 1 Leim | 1 Langbogen |
| Leim | Leimsiederei | 3 Knochen + 1 Wasser + 1 Holzkohle | 1 Leim |
| Balken | Zimmerei | 2 Holz + 5 Nägel | 1 Balken |
| Quaderstein | Steinmetz | 2 Stein + Stahlwerkzeug | 1 Quaderstein |
| Windmühle | Zimmerei | 4 Balken + 2 Tuch (Segel) + 2 Quaderstein | Energie schwankend (50–150 %) |
| Hammerwerk | Schmiede am Wasserrad | 2 Balken + 1 Stahl + Wasserrad | Schmiede +100 % Tempo |

**Verknüpfungen:**
- Ritter (Kavallerie): 1 Bewohner + 1 Pferd + 1 Schwert + 1 Kettenhemd + laufend Hafer und Brot. Fünf Ketten müssen gleichzeitig laufen.
- Pferde verdoppeln die Karren-Leistung (Pferdewagen) → Militär und Logistik konkurrieren um Pferde.
- Knochen aus Epoche 1 werden wieder wichtig (Leim für Langbogen).
- Burg (Mauer-Ausbau): Quaderstein + Balken + Mörtel (Kalk + Sand + Wasser) + Eisenbeschläge.

**Türme:** Bogenschützenturm mit Langbögen, Pechnasen (Teer + Holzkohle → brennendes Pech).

**Forschung:** Stahlhärtung, Pferdezucht, Burgenbau, Logistik 2 (Lagerhäuser als Zwischenpuffer), Dreifelderwirtschaft (+Getreide).

---

## Epoche 6 – Renaissance / Frühe Neuzeit

**Neue Berufe:** Schiffbauer, Papiermacher, Kanonengießer, Büchsenmacher, Glasbläser, Kohlebergmann, Kutscher, Tierzüchter, Salpetersieder, Okkultist, Brauer, Pulvermacher, Arzt, Drucker.
**Fokus:** Schießpulver, Wissen (Papier/Druck), Fernhandel.

| Produkt | Gebäude | Input | Output (+ Nebenprodukt) |
|---|---|---|---|
| Steinkohle | Kohlemine | Stahlwerkzeug | 3 Kohle |
| Sand | Sandgrube | – | 3 Sand |
| Glas | Glashütte | 2 Sand + 1 Pottasche + 1 Kohle | 2 Glas |
| Linse | Schleiferei | 1 Glas + Stahlwerkzeug | 1 Linse |
| Papier | Papiermühle | 2 Holz + 2 Wasser + 1 Leim | 3 Papier |
| Buch | Druckerei | 5 Papier + 1 Leder + 1 Tinte (Asche + Leim) | 1 Buch |
| Salpeter | Salpetersiederei | 3 Mist (vom Stall) + 1 Pottasche | 1 Salpeter |
| Schwefel | Schwefelgrube | – | 1 Schwefel |
| Schießpulver | Pulvermühle | 6 Salpeter + 1 Schwefel + 1 Holzkohle | 2 Schießpulver |
| Gusseisen | Hochofen | 3 Eisenerz + 2 Kohle | 2 Gusseisen + 2 Schlacke |
| Kanone | Kanonengießerei | 4 Bronze oder 6 Gusseisen + 2 Balken | 1 Kanone |
| Muskete | Büchsenmacher | 1 Stahl + 1 Balken + 1 Nägel | 1 Muskete |
| Musketenkugeln | Gießerei | 1 Blei | 20 Kugeln (laufend für Musketiere, zusammen mit Schießpulver) |

**Verknüpfungen:**
- Schießpulver braucht Mist vom Stall → Pferdezucht wird zur Munitionsquelle. Pferde, Militär und Munition hängen zusammen.
- Holzkohle bleibt wichtig (Pulver), obwohl Kohle jetzt den Hochofen versorgt.
- Bücher sind eine eigene Forschungs-Ressource: Forschungen ab Epoche 6 kosten Bücher. Damit hängt die Forschungsgeschwindigkeit an Holz, Wasser, Leim, Leder und Asche.
- Linsen → Fernrohr für Wachtürme (Aufklärung Stufe 5, siehe Designentscheidungen: grobe Anteile der Gegnertypen, keine genaue Zusammensetzung).

**Türme:** Kanonenturm (Kanone + Quaderstein + Schießpulver laufend). Spezialisierung pro Turm z. B. Kartätsche (Fläche) oder Vollkugel (Panzerung).

**Forschung:** Buchdruck, Metallurgie, Ballistik, Fernhandel (Hafen + Schiffe → seltene Rohstoffe tauschen), Logistik 3 (Kanäle).

---

## Epoche 7 – Industrialisierung

**Neue Berufe:** Sägewerker, Heizer, Maschinenbauer, Hüttenmann, Waffenfabrikant, Ingenieur, Bergbauingenieur, Lokführer, Viehwirt, Chemiearbeiter, Spiritist, Konservenmeister, Chirurg, Wissenschaftler.
**Fokus:** Dampfkraft, Maschinen ersetzen Handarbeit, Massenproduktion.

| Produkt | Gebäude | Input | Output (+ Nebenprodukt) |
|---|---|---|---|
| Koks | Kokerei | 3 Kohle | 2 Koks + 1 Teer + 1 Gas |
| Stahl (industriell) | Bessemer-Werk | 3 Roheisen + 1 Koks | 3 Stahl + 1 Schlacke |
| Dampf | Kessel | 2 Wasser + 1 Kohle | Dampf (Energie-Einheit) |
| Zahnrad | Maschinenbau | 1 Stahl | 2 Zahnräder |
| Rohr | Walzwerk | 1 Stahl | 2 Rohre |
| Dampfmaschine | Maschinenbau | 4 Zahnräder + 3 Rohre + 2 Stahl + 1 Kupferbarren | 1 Dampfmaschine |
| Maschinenteile | Maschinenbau | 2 Zahnräder + 1 Stahl + 1 Leder (Riemen) | 1 Maschinenteile |
| Zement | Zementwerk | 2 Kalk + 1 Schlacke + 1 Kohle | 3 Zement |
| Beton | Mischanlage | 1 Zement + 2 Sand + 2 Wasser + 1 Kies | 2 Beton |
| Schiene | Walzwerk | 2 Stahl | 1 Schiene |
| Lokomotive | Lokwerk | 1 Dampfmaschine + 10 Stahl + 5 Zahnräder | 1 Lokomotive |
| Konserve | Konservenfabrik | 2 Fleisch oder Gemüse + 1 Weißblech (Stahl + Zinn) | 3 Konserven |
| Gewehr | Waffenfabrik | 1 Stahl + 1 Holz + 1 Maschinenteile | 3 Gewehre |
| Patronen | Munitionsfabrik | 1 Kupferbarren + 1 Schießpulver | 20 Patronen |

**Energie (neu):**
- Gebäude der Epoche 7 brauchen Dampf. Ein Kessel versorgt z. B. 4 Fabriken.
- Fehlt Dampf, laufen **alle** angeschlossenen Fabriken langsamer (anteilig) → Energieengpass betrifft die ganze Wirtschaft.

**Logistik:**
- Eisenbahn verbindet Bereiche. Ein Bahnhof ersetzt 10 Träger, braucht aber Schienen, eine Lokomotive und laufend Kohle.
- Ab hier lohnt sich der Ausbau von Logistik mehr als neue Arbeiter.

**Verknüpfungen:**
- Zinn aus Epoche 3 wird wieder gebraucht (Weißblech für Konserven).
- Schlacke wird endlich voll verwertet (Zement).
- Leder bleibt wichtig (Treibriemen) → Jäger und Viehzucht laufen weiter.
- Kokerei liefert Teer und Gas als Nebenprodukte → Gas für Straßenbeleuchtung (Zufriedenheit), Teer für Straßen.

**Türme:** Maschinengewehrturm (Gewehrmechanik + Patronen laufend), Mörserturm.

**Forschung:** Dampfkraft, Massenproduktion, Eisenbahn, Logistik 4, Vorratsgruben → Lagerhallen.

---

## Epoche 8 – Moderne

**Neue Berufe:** Holzchemiker, Kraftwerker, Elektriker, Techniker, Waffentechniker, Ölarbeiter, Mechaniker, Tierarzt, Chemiker, Psychologe, Agrartechniker, Pharmazeut, Professor.
**Fokus:** Strom, Öl, Chemie, Elektronik. **Erste genaue Aufklärung (Radar).**

| Produkt | Gebäude | Input | Output (+ Nebenprodukt) |
|---|---|---|---|
| Rohöl | Ölpumpe | Strom | 3 Rohöl |
| Benzin / Diesel | Raffinerie | 4 Rohöl + Strom | 2 Benzin + 1 Diesel + 1 Bitumen + 1 Gas |
| Kunststoff | Chemiewerk | 2 Gas + 1 Kohle + Strom | 2 Kunststoff |
| Strom | Kohlekraftwerk | 2 Kohle + 3 Wasser | Strom |
| Strom | Ölkraftwerk | 2 Diesel | Strom |
| Kupferdraht | Drahtzieherei | 1 Kupferbarren + Strom | 3 Kupferdraht |
| Kabel | Kabelwerk | 2 Kupferdraht + 1 Kunststoff | 1 Kabel |
| Elektromotor | Elektrowerk | 3 Kupferdraht + 1 Stahl + 1 Zahnrad | 1 Elektromotor |
| Elektronikbauteil | Elektronikwerk | 2 Kupferdraht + 1 Kunststoff + 1 Glas | 1 Elektronikbauteil |
| Radar | Elektronikwerk | 5 Elektronikbauteile + 3 Kabel + 2 Stahl + 1 Elektromotor | 1 Radar |
| Asphalt | Mischanlage | 1 Bitumen + 3 Kies | Straßen Stufe 3 |
| Dünger | Chemiewerk | 1 Gas + 1 Pottasche + Strom | 2 Dünger (+50 % Ernte) |
| Gummi | Chemiewerk | 1 Rohöl + 1 Schwefel + Strom | 2 Gummi |
| Reifen | Reifenwerk | 2 Gummi + 1 Stahl (Draht) | 1 Reifen |
| LKW | Fahrzeugwerk | 1 Motor (Benzin) + 5 Stahl + 4 Reifen | 1 LKW |
| Lötzinn | Schmelze | 1 Zinn + 1 Blei | 2 Lötzinn |
| Leiterplatte | Elektronikwerk | 1 Kunststoff + 2 Kupferdraht + 1 Lötzinn + Strom | 1 Leiterplatte |
| Funkgerät | Elektronikwerk | 1 Leiterplatte + 2 Elektronikbauteile + 1 Kabel | 1 Funkgerät |
| Stahlbeton | Mischanlage | 2 Beton + 1 Stahl | 2 Stahlbeton |
| Kühlhaus | Bau | 4 Stahlbeton + 2 Elektromotoren + Strom laufend | Nahrung verdirbt nicht mehr |

**Verknüpfungen:**
- Strom ersetzt Dampf. Jedes Gebäude der Epoche 8 hat einen festen Strombedarf. Sinkt die Versorgung unter 100 %, fallen zuerst Gebäude mit niedriger Priorität aus (Spieler legt Prioritäten fest).
- Die Raffinerie liefert vier Produkte gleichzeitig. Wird eines nicht abgenommen, stoppt sie → klassisches Factorio-Ölproblem.
- Glas (Epoche 6) wird für Elektronik gebraucht.
- Dünger braucht Pottasche aus Asche → die Holz- und Köhlerkette aus Epoche 2 bleibt relevant.
- Schwefel (Epoche 6) wird für Gummi wieder gebraucht.
- Funkgeräte verbinden Türme: Türme mit Funk teilen sich Zielinformationen (+Reichweite).

**Aufklärung (Stufe 7, siehe Designentscheidungen):**
- Radar zeigt erstmals die **genaue Zusammensetzung** der nächsten Welle (Gegnertypen, Anzahl, Rüstungsklasse).
- Radar braucht laufend Strom. Bei Stromausfall ist die Aufklärung weg.

**Türme:** Elektroturm (Elektromotor + Kabel + Strom laufend), Flakturm gegen Luftgegner.

**Forschung:** Elektrifizierung, Petrochemie, Elektronik, Logistik 5 (LKW-Routen).

---

## Epoche 9 – Zukunft

**Neue Berufe:** Bio-Ingenieur, Fusionstechniker, Robotiker, Reinraumtechniker, Rüstungsingenieur, Rohstofftechniker, Drohnenpilot, Genetiker, Datenanalyst, Mediziner, Programmierer, KI-Forscher, KI-Aufseher.
**Fokus:** Chips, Drohnen, Automatisierung, Künstliche Intelligenz, vollständige Aufklärung.

| Produkt | Gebäude | Input | Output (+ Nebenprodukt) |
|---|---|---|---|
| Silizium | Reinraum | 3 Sand + 1 Koks + viel Strom | 1 Silizium |
| Chip | Chipfabrik | 1 Silizium + 2 Kupferdraht + 1 Kunststoff + Strom | 2 Chips |
| Lithium | Lithiummine | Strom | 1 Lithium |
| Akku | Akkufabrik | 2 Lithium + 1 Kupferdraht + 1 Kunststoff | 1 Akku |
| Solarpanel | Solarwerk | 2 Silizium + 1 Glas + 1 Stahl | 1 Solarpanel (Strom ohne Brennstoff) |
| Drohne | Drohnenwerk | 2 Chips + 1 Akku + 2 Kunststoff + 1 Elektromotor | 1 Drohne |
| Roboter | Roboterwerk | 4 Chips + 2 Elektromotoren + 3 Stahl + 1 Akku | 1 Roboter |
| Laser | Optikwerk | 2 Chips + 2 Linsen + 1 Akku | 1 Laser |
| Bestückte Platine | Elektronikwerk | 1 Leiterplatte + 2 Chips + 1 Lötzinn + 1 Kupferdraht | 1 Platine |
| Prozessor | Chipfabrik | 4 Chips + 1 Bestückte Platine + Kühlmittel | 1 Prozessor |
| Kühlmittel | Chemiewerk | 2 Wasser + 1 Gas + Strom | 2 Kühlmittel |
| Daten | Rechenzentrum | Prozessoren (Verschleiß) + viel Strom + Kühlmittel | laufend Daten |
| Recycling | Recyclinganlage | 5 Schrott + Strom | 2 Stahl + 1 Kupfer + Chance auf 1 Chip |
| Nanomaterial | Nanolabor | 1 Silizium + 1 Kohlenstoff (Koks) + Daten | 1 Nanomaterial |
| Fusionsreaktor | Großbau | 50 Stahlbeton + 20 Prozessoren + 10 Nanomaterial + 20 Kühlmittel | sehr viel Strom, braucht Wasser |
| Satellit | Raketenwerk | 20 Chips + 10 Solarpanels + 10 Akkus + 30 Stahl + Treibstoff | 1 Satellit |

**Verknüpfungen:**
- Drohnen sind Logistik-Arbeiter ohne Bewohner, verbrauchen aber Akkus (Verschleiß) → ersetzen Träger und LKW.
- Roboter können Berufe übernehmen, brauchen aber Wartung (Chips, Elektromotoren) → Bewohner werden frei für Militär.
- Linsen aus Epoche 6 werden für Laser wieder gebraucht.
- Solarpanels lösen das Brennstoffproblem, sind aber sehr teuer → Kohle und Öl laufen trotzdem lange weiter.
- Recycling verwertet den Schrott aus dem Verschleiß aller Epochen → Verschleiß wird zur Rohstoffquelle.
- Daten aus dem Rechenzentrum werden in Epoche 10 zur Grundlage für Weisheit.
- KI-Modelle brauchen dieselben Daten → Konkurrenz zwischen KI und späterer Magie.

### 9.1 Künstliche Intelligenz

**Idee:** KI ist das große Thema der Epoche 9. Sie ist im Grundsatz **ein positiver Helfer**, der die Wirtschaft und den Kampf in Echtzeit unterstützt. Ob sie gut bleibt, hängt aber davon ab, wie sorgfältig der Spieler sie entwickelt: Wer nur Rechenleistung baut und die Aufsicht vernachlässigt, bekommt eine unzuverlässige KI.

**Produktion:**
| Produkt | Gebäude | Input | Output |
|---|---|---|---|
| Trainingsdaten | Rechenzentrum | Daten + Bücher (Wissen der Menschheit) | Trainingsdaten |
| KI-Modell | KI-Labor (KI-Forscher) | Trainingsdaten + Prozessoren + viel Strom + Kühlmittel | 1 KI-Modell (Stufe 1, 2, 3 …) |
| Ausrichtung | Ethikrat (KI-Aufseher + Professor oder Weiser) | Bücher + Daten | Ausrichtungspunkte |

**Zwei Werte bestimmen die KI:**
- **Fähigkeit:** steigt mit jeder Modellstufe (mehr Rechenleistung, mehr Trainingsdaten).
- **Ausrichtung:** steigt durch den Ethikrat (Menschen mit Erfahrung prüfen die KI).
- Solange **Ausrichtung ≥ Fähigkeit**, ist die KI zuverlässig und gibt volle Boni.
- Wächst die Fähigkeit schneller als die Ausrichtung, sinkt die Zuverlässigkeit: Die KI trifft gelegentlich falsche Entscheidungen (z. B. verteilt Arbeiter ungünstig oder markiert falsche Ziele). Bei großem Abstand verweigert sie Befehle, bis der Ethikrat aufgeholt hat.
- So gibt es keine „böse KI“ als Zufallsereignis, sondern eine Entscheidung des Spielers: schnell und riskant oder langsam und sicher.

**Was die KI kann (freigeschaltet über KI-Modell-Stufen):**
| Stufe | Name | Wirkung |
|---|---|---|
| 1 | KI-Assistent | Zeigt Engpässe in den Produktionsketten an und schlägt Arbeiterverteilung vor (Spieler bestätigt) |
| 2 | KI-Planer | Verteilt Arbeiter auf Wunsch automatisch neu, wenn ein Engpass entsteht (Jobwechsel bleibt aber langsamer, siehe 0.7) |
| 3 | KI-Forschung | Dritter Forschungsplatz (sonst 1 aktiv + 1 Warteschlange); KI forscht langsam selbstständig mit |
| 4 | KI-Taktik (Echtzeit) | Im First-/Third-Person-Kampf markiert die KI live Schwachstellen und Prioritätsziele (z. B. Nekromant zuerst) und meldet Lücken in der Verteidigung |
| 5 | KI-Kommandant | Steuert Drohnen und Türme in Echtzeit mit (Zielwahl, Spezialisierungs-Vorschläge vor der Welle) |

**Grenzen (damit KI nicht alles übernimmt):**
- KI ersetzt keine Bewohner in Berufslinien und keine Meisterberufe.
- KI kann keine Teamjobs komplett besetzen.
- KI braucht laufend Strom, Kühlmittel und Prozessoren (Verschleiß). Bei Stromausfall fällt sie aus.

**Verknüpfungen:**
- Trainingsdaten brauchen Bücher → die Wissens-Linie seit Epoche 2 zahlt sich aus.
- Der Ethikrat braucht erfahrene Menschen (Professor, Weiser) → KI wird durch menschliche Erfahrung gut, nicht durch Technik allein.
- In Epoche 10 hilft eine gut ausgerichtete KI beim Finden von Ley-Knoten (+1 Ley-Brunnen) und beim Analysieren von Zaubern (Forschung Magie schneller).

**Aufklärung (Stufe 8–9, siehe Designentscheidungen):**
- Aufklärungsdrohnen zeigen zusätzlich Weg und Zeitpunkt der Gegner.
- Ein Satellit zeigt die nächsten 3 Wellen im Voraus (Endgame-Belohnung).

**Türme:** Laserturm (Laser + Strom), Drohnenhangar (Kampfdrohnen, Akku-Verschleiß).

**Übergang zu Epoche 10:** Der Satellit entdeckt eine unbekannte Energie im Planeten (Ley-Linien). Das schaltet Epoche 10 frei.

---

## Epoche 10 – Zeitalter der Magie

**Idee:** Nach der Zukunft entdeckt die Zivilisation Magie. Magie entsteht nicht aus dem Nichts, sondern aus **Wissen und Erfahrung**: Bücher, Daten und vor allem erfahrene Bewohner erzeugen Weisheit, aus Weisheit wird Mana. Technik verschwindet nicht – Magie kommt oben drauf, und viele magische Rezepte brauchen Material aus allen früheren Epochen.

**Neue Berufe (nur über Beförderung, siehe Berufsbaum):** Meisterberufe Erzmagier, Druide, Bestienbändiger; dazu Weiser, Hellseher, Runenmeister, Alchemist, Artefaktschmied, Golemmeister, Lichtmagier, Schattenhexer, Bannschmied, Bannritter.

### 10.1 Der Weisheits-Strang (Grundlage aller Magie)

| Produkt | Gebäude | Input | Output |
|---|---|---|---|
| Weisheit | Bibliothek | 2 Bücher + 1 Weiser | 1 Weisheit |
| Weisheit | Akademie | 5 Daten + 1 Weiser + Strom | 3 Weisheit |
| Weisheit | Ältestenrat | Bewohner mit Berufslinie über ≥ 6 Epochen (siehe 10.6) | laufend Weisheit, ohne Material |
| Ley-Energie | Ley-Brunnen (auf Ley-Knoten, sehr begrenzt) | – | wenig Ley-Energie |
| Mana | Manaquelle | 2 Weisheit + 1 Ley-Energie | 3 Mana |
| Mana-Kristall | Kristallzüchterei | 1 Silizium + 2 Mana + Kühlmittel | 1 Mana-Kristall (Mana-Speicher) |

- Mana kann nur in Mana-Kristallen gelagert werden. Ohne Kristalle verfliegt überschüssiges Mana.
- Ley-Knoten sind wie die Fluss-Knoten der Wasserkraft begrenzt → Standortplanung im Baum.

### 10.2 Helle Magie (Licht)

Helle Magie braucht viel **Energie und Licht** – sie hängt an der Technik aus Epoche 8–9.

| Produkt | Gebäude | Input | Output |
|---|---|---|---|
| Licht-Essenz | Lichtkammer | 2 Mana + 1 Laser oder 2 Solarpanels (Verschleiß) + Strom | 1 Licht-Essenz |
| Heiltrank | Alchemistenlabor | 1 Licht-Essenz + 2 Kräuter + 1 Glas | 3 Heiltränke |
| Segensrune | Runenwerkstatt | 1 Quaderstein + 1 Licht-Essenz | 1 Segensrune (Turm-Buff) |
| Lichtstab | Artefaktschmiede | 1 Holz (alte Eiche vom Förster) + 1 Mana-Kristall + 1 Licht-Essenz + 1 Leder | 1 Lichtstab |

### 10.3 Dunkle Magie (Schatten)

Dunkle Magie ist billig in Energie, nutzt aber **Verfall und Abfall** – verdorbene Nahrung, Asche, Schlacke, Schrott. Damit werden Nebenprodukte und Verderb plötzlich wertvoll.

| Produkt | Gebäude | Input | Output |
|---|---|---|---|
| Verfall | Verfallsgrube | Verdorbene Nahrung, Asche, Schlacke, Schrott (je 1) | 1 Verfall |
| Schatten-Essenz | Schattenkessel | 2 Mana + 3 Verfall | 2 Schatten-Essenz + 1 Verderbnis |
| Fluchrune | Runenwerkstatt | 1 Quaderstein + 1 Schatten-Essenz | 1 Fluchrune (Gegner-Debuff) |
| Schattenstab | Artefaktschmiede | 1 Knochen + 1 Mana-Kristall + 1 Schatten-Essenz + 1 Leder | 1 Schattenstab |
| Grimoire | Druckerei | 1 Buch + 2 Schatten-Essenz | 1 Grimoire (Forschung Dunkle Magie) |

**Verderbnis (Gleichgewicht):**
- Jede Schatten-Essenz erzeugt Verderbnis. Hohe Verderbnis senkt die Zufriedenheit und **stärkt dunkle Gegner** in den Wellen.
- Verderbnis wird durch Licht-Essenz in einem Reinigungsschrein abgebaut.
- Der Spieler muss also beide Seiten betreiben oder bewusst eine Seite mit ihren Nachteilen wählen.

### 10.4 Anti-Magie

Anti-Magie nutzt **alte, „kalte“ Materialien** aus frühen Epochen: Eisen, Salz, Stein.

| Produkt | Gebäude | Input | Output |
|---|---|---|---|
| Kaltes Eisen | Bannschmiede | 2 Eisenbarren (ohne Mana geschmiedet) + 1 Salz + 1 Wasser | 1 Kaltes Eisen |
| Bannstein | Runenwerkstatt | 1 Quaderstein + 1 Kaltes Eisen + 1 Salz | 1 Bannstein (Anti-Magie-Feld) |
| Bannklinge | Bannschmiede | 2 Kaltes Eisen + 1 Leder + 1 Holz | 1 Bannklinge (für Bannritter) |
| Bannamulett | Artefaktschmiede | 1 Kaltes Eisen + 1 Mana-Kristall (entladen) + 1 Seil | 1 Amulett (Magieschutz für Einheiten) |

- Anti-Magie-Felder schützen vor feindlicher Magie, **blockieren aber auch eigene Magie** im selben Bereich → Platzierung im Baum und an der Front ist eine echte Entscheidung.

### 10.5 Weitere magische Produktion

| Produkt | Gebäude | Input | Output |
|---|---|---|---|
| Kräuter | Kräutergarten (Druide) | Wasser + Dünger | 3 Kräuter |
| Manatrank | Alchemistenlabor | 2 Mana + 1 Kräuter + 1 Glas | 2 Manatränke |
| Stasis-Rune | Runenwerkstatt | 1 Quaderstein + 2 Mana | 1 Stasis-Rune (Lager verdirbt nicht) |
| Golem-Kern | Artefaktschmiede | 2 Prozessoren + 3 Mana-Kristalle + 1 Segens- oder Fluchrune | 1 Golem-Kern |
| Golem | Golemwerk | 1 Golem-Kern + 20 Stahlbeton + 5 Nanomaterial | 1 Golem (Arbeiter oder Verteidiger, braucht laufend Mana) |
| Seherkugel | Artefaktschmiede | 2 Linsen + 2 Mana-Kristalle + 1 Licht-Essenz | 1 Seherkugel |

**Verknüpfungen:**
- Ohne Bücher (Epoche 6) und Daten (Epoche 9) gibt es keine Weisheit → keine Magie.
- Helle Magie hängt an Strom, Lasern und Solar (Epoche 8–9).
- Dunkle Magie hängt an Verfall → Verderb und Nebenprodukte aus allen Epochen werden Rohstoffe.
- Anti-Magie hängt an Eisen und Salz aus Epoche 3–4.
- Stäbe brauchen Holz vom Förster und Knochen vom Jäger → die Berufe aus Epoche 1 bleiben bis zum Ende wichtig.

**Aufklärung:** Die Seherkugel zeigt magische und unsichtbare Gegner und entlarvt Trugbilder von Illusionisten (die sonst die Aufklärung verfälschen).

**Türme:** Runenturm, Lichtturm, Schattenobelisk, Bannturm (Details in der Armee-Strategie).

**Forschung (Beispiele):** Weisheitslehre, Ley-Kunde, Lichtmagie 1–5, Schattenmagie 1–5, Bannkunst, Alchemie, Runenkunde.

### 10.6 Weisheit aus Erfahrung
- Jeder Bewohner, der über seine Berufslinie in **mindestens 6 Epochen** gearbeitet hat (z. B. Holzfäller in Epoche 1 bis Bio-Ingenieur in Epoche 9), kann in den Ältestenrat aufsteigen.
- Er erzeugt dann laufend Weisheit, arbeitet aber nicht mehr in der Produktion.
- Damit lohnt es sich, Bewohner über das ganze Spiel zu entwickeln, statt sie auszutauschen.

---

## Epochenaufstieg und Nachholen

**Grundregel:** Man muss nicht alles erforschen oder bauen, um in die nächste Epoche aufzusteigen. Jeder Spieler entscheidet selbst, was er wann produziert.

**Aufstiegsbedingungen pro Epoche (immer beide):**
1. **Wellenziel:** Eine bestimmte Welle der aktuellen Epoche überstehen.
2. **Tribut:** Eine festgelegte Menge typischer Rohstoffe der Epoche opfern (sie sind danach weg).

| Aufstieg | Wellenziel (Vorschlag) | Tribut (Vorschlag) |
|---|---|---|
| 1 → 2 | Welle 5 überstehen | Fleisch, Holz, Steinwerkzeuge |
| 2 → 3 | Welle 10 | Getreide, Ziegel, Leder |
| 3 → 4 | Welle 15 | Bronze, Pökelfleisch, Leinen |
| 4 → 5 | Welle 20 | Eisenbarren, Brot, Schwerter |
| 5 → 6 | Welle 25 | Stahl, Pferde, Quaderstein |
| 6 → 7 | Welle 30 | Bücher, Schießpulver, Glas |
| 7 → 8 | Welle 35 | Maschinenteile, Beton, Konserven |
| 8 → 9 | Welle 40 | Elektronik, Kunststoff, Stahlbeton |
| 9 → 10 | Welle 45 | Prozessoren, KI-Modell Stufe 1, Satellit |

- Zahlen und genaue Ziele sind noch festzulegen.
- Der Tribut zwingt nur die wichtigsten Ketten der Epoche auf, nicht alle.

**Überspringen und Nachholen:**
- Wer sich auf einen Weg konzentriert, kann mehrere Epochen aufsteigen, ohne alles erforscht zu haben.
- Alles Nicht-Erforschte bleibt im Baum verfügbar, auch in späteren Epochen.
- Braucht man später etwas aus einer früheren Epoche (z. B. in Epoche 8 ein Produkt aus Epoche 2), muss man die komplette Kette nachholen: Forschung, Gebäude und Bewohner, die die Berufe hochleveln.
- Nachholen hat keine Abkürzung: Bewohner für ältere Berufe kommen über die normale Linie oder (ab Epoche 7) über die Schule.
- **Anzeige fehlender Stränge:** Tippt man ein gesperrtes Rezept an, zeigt der Baum alle Zutaten mit Status: vorhanden (grün), Strang erforscht aber keine Produktion (gelb), Strang fehlt (rot, mit Epoche). Beispiel Bestückte Platine (Epoche 9):
    - Kupferdraht – grün (Kupfer seit Epoche 3)
    - Leiterplatte – gelb (erforscht, aber Lötzinn fehlt)
    - Lötzinn – rot: braucht Blei (Epoche 4, nie erforscht) + Zinn (vorhanden)
    - Chips – rot: braucht Silizium (Epoche 9)
- Ein Tipp auf einen roten Strang springt zum ersten fehlenden Knoten im Baum, auch wenn er in einer früheren Epoche liegt.

## Berufslinien Epoche 1–10

**Grundregel: Kein Quereinstieg.** Ein Beruf einer späteren Epoche ist nur über die Beförderung aus dem Vorberuf erreichbar (Vorberuf mindestens Level 4). Ein neuer Bewohner in Epoche 10 kann also nicht sofort Magier werden.

**Einstieg neuer Bewohner:**
| Aktuelle Epoche | Wie neue Bewohner einsteigen |
|---|---|
| 1–6 | Immer in einem der 3 Berufe der Epoche 1 (Jäger, Sammler, Holzfäller). |
| ab 7 | **Schule:** Der Bewohner steigt in seiner Linie auf dem Beruf der Epoche 3 ein, auf Level 1, und muss sich dort hochleveln. Kostet Bücher pro Ausbildung. |
| ab 9 | **Universität:** Ein Bewohner, der bereits in Epoche 3 seiner Linie auf Level 4 ist, kann die „Geschichte“ seiner Linie erforschen (Geschichtsstudium). Er lernt die Berufe der Epochen 4 und 5 nacheinander im Studium statt in der Produktion. Das dauert lange, kostet Bücher + Daten und belegt einen Studienplatz. Danach steht er in Epoche 5 seiner Linie auf Level 1. |

- Die Universität erzeugt **keine** fertigen Bewohner. Sie ersetzt nur das Arbeiten in den Zwischenberufen durch Studium.
- Ab dem Einstiegspunkt läuft der Bewohner die Linie ganz normal weiter (Level 4 → Beförderung).

**Kennzeichnung der Bewohner (Herkunft):**
Jeder Bewohner trägt sichtbar, wo er eingestiegen ist, damit man weiß, wen man für die Meisterberufe hochleveln muss:

| Symbol (Vorschlag) | Bedeutung | Meisterberuf möglich? |
|---|---|---|
| Wurzel | in Epoche 1 als Jäger, Sammler oder Holzfäller gestartet | ja |
| Setzling | über die Schule ab Epoche 7 eingestiegen | nein |
| Pfropfreis | über die Universität (Geschichtsstudium) aufgestiegen | nein |

- Bei jedem Bewohner ist seine bisherige Laufbahn einsehbar (z. B. Holzfäller → Förster → Köhler …).
- Filter in der Bewohnerliste: „Wurzel-Bewohner pro Linie“ und „Wie weit bis zum Meisterberuf“.
- Wird eine Meisterstelle frei, zeigt das Spiel an, welche Wurzel-Bewohner am nächsten dran sind.

**Die 3 Meisterberufe (Epoche 10):**
So wie es in Epoche 1 genau 3 Berufe gibt, gibt es in Epoche 10 genau 3 Meisterstellen. Sie sind **nur** mit Bewohnern erreichbar, die ihre Linie in Epoche 1 begonnen haben (keine Schule, keine Universität). Fehlt ein Meister, muss ein neuer Bewohner in Epoche 1 anfangen und die ganze Linie hochgelevelt werden.

| Meisterberuf | Ur-Beruf (Epoche 1) | Linie | Wirkung |
|---|---|---|---|
| Erzmagier | Sammler | Wissen (Erzähler → … → KI-Forscher/Programmierer) oder Heilkunde (Heiler → … → Mediziner) | Stärkster Zauberwirker, schaltet Großzauber frei (Vorschlag) |
| Druide | Holzfäller | Förster → … → Holzchemiker → Bio-Ingenieur | Kontrolliert Ley-Knoten und Natur, verdoppelt Ley-Energie |
| Bestienbändiger | Jäger | Viehhalter → … → Tierarzt → Genetiker oder Gerber → … → Drohnenpilot | Zähmt magische Kreaturen (Greifen) für Armee und Logistik |

Die 3 Meisterberufe sind festgelegt. Ein Bewohner mit Meisterberuf zählt automatisch auch für den Ältestenrat (siehe 10.6).

**Der Berufsbaum:**
Berufe verzweigen sich. Aus einem Beruf können in der nächsten Epoche 1, 2 oder 3 verschiedene Berufe werden. Zwei Bewohner mit demselben Startberuf können also völlig unterschiedliche Wege gehen. Beförderung immer erst ab Level 4 im aktuellen Beruf.

| Epoche | Beruf | entsteht aus | kann befördert werden zu (nächste Epoche) |
|---|---|---|---|
| 1 | Holzfäller | – (Start) | Förster, Köhler, Steinmetz |
| 1 | Jäger | – (Start) | Gerber, Viehhalter, Schamane |
| 1 | Sammler | – (Start) | Bauer, Heiler, Erzähler |
| 2 | Förster | Holzfäller | Holzhandwerker |
| 2 | Köhler | Holzfäller | Schmelzer, Töpfer |
| 2 | Steinmetz | Holzfäller | Bergmann |
| 2 | Gerber | Jäger | Sattler |
| 2 | Viehhalter | Jäger | Ochsenhirte |
| 2 | Schamane | Jäger | Wahrsager |
| 2 | Bauer | Sammler | Ackermann, Weber, Salzsieder |
| 2 | Heiler | Sammler | Kräuterkundiger |
| 2 | Erzähler | Sammler | Schreiber |
| 3 | Holzhandwerker | Förster | Wagner, Mühlenbauer |
| 3 | Schmelzer | Köhler | Eisenhüttenmann, Schmied |
| 3 | Töpfer | Köhler | Baumeister |
| 3 | Bergmann | Steinmetz | Steiger |
| 3 | Sattler | Gerber | Fuhrmann |
| 3 | Ochsenhirte | Viehhalter | Viehzüchter |
| 3 | Wahrsager | Schamane | Orakelpriester |
| 3 | Ackermann | Bauer | Müller |
| 3 | Weber | Bauer | Tuchmacher |
| 3 | Salzsieder | Bauer | Räucherer |
| 3 | Kräuterkundiger | Heiler | Bader |
| 3 | Schreiber | Erzähler | Lehrer |
| 4 | Wagner | Holzhandwerker | Zimmermann, Bogner |
| 4 | Mühlenbauer | Holzhandwerker | Zimmermann |
| 4 | Eisenhüttenmann | Schmelzer | Stahlschmied |
| 4 | Schmied | Schmelzer | Stahlschmied, Waffenschmied, Plattner |
| 4 | Baumeister | Töpfer | Steinmetzmeister |
| 4 | Steiger | Bergmann | Bergmeister |
| 4 | Fuhrmann | Sattler | Pferdezüchter |
| 4 | Viehzüchter | Ochsenhirte | Pferdezüchter, Schafhirte |
| 4 | Orakelpriester | Wahrsager | Astrologe |
| 4 | Müller | Ackermann | Bäcker |
| 4 | Tuchmacher | Weber | Färber |
| 4 | Räucherer | Salzsieder | Vorratsmeister |
| 4 | Bader | Kräuterkundiger | Apotheker |
| 4 | Lehrer | Schreiber | Mönch |
| 5 | Zimmermann | Wagner, Mühlenbauer | Schiffbauer, Papiermacher |
| 5 | Bogner | Wagner | Büchsenmacher |
| 5 | Stahlschmied | Eisenhüttenmann, Schmied | Kanonengießer |
| 5 | Waffenschmied | Schmied | Büchsenmacher |
| 5 | Plattner | Schmied | Büchsenmacher |
| 5 | Steinmetzmeister | Baumeister | Glasbläser |
| 5 | Bergmeister | Steiger | Kohlebergmann |
| 5 | Pferdezüchter | Fuhrmann, Viehzüchter | Kutscher, Tierzüchter, Salpetersieder |
| 5 | Schafhirte | Viehzüchter | Salpetersieder |
| 5 | Astrologe | Orakelpriester | Okkultist |
| 5 | Bäcker | Müller | Brauer |
| 5 | Färber | Tuchmacher | Pulvermacher |
| 5 | Vorratsmeister | Räucherer | Brauer |
| 5 | Apotheker | Bader | Arzt |
| 5 | Mönch | Lehrer | Drucker |
| 6 | Schiffbauer | Zimmermann | Sägewerker, Heizer |
| 6 | Papiermacher | Zimmermann | Sägewerker |
| 6 | Kanonengießer | Stahlschmied | Maschinenbauer, Hüttenmann |
| 6 | Büchsenmacher | Bogner, Waffenschmied, Plattner | Waffenfabrikant |
| 6 | Glasbläser | Steinmetzmeister | Ingenieur |
| 6 | Kohlebergmann | Bergmeister | Bergbauingenieur, Heizer |
| 6 | Kutscher | Pferdezüchter | Lokführer |
| 6 | Tierzüchter | Pferdezüchter | Viehwirt |
| 6 | Salpetersieder | Pferdezüchter, Schafhirte | Chemiearbeiter |
| 6 | Okkultist | Astrologe | Spiritist |
| 6 | Brauer | Bäcker, Vorratsmeister | Konservenmeister |
| 6 | Pulvermacher | Färber | Chemiearbeiter |
| 6 | Arzt | Apotheker | Chirurg |
| 6 | Drucker | Mönch | Wissenschaftler |
| 7 | Sägewerker | Schiffbauer, Papiermacher | Holzchemiker |
| 7 | Heizer | Schiffbauer, Kohlebergmann | Kraftwerker |
| 7 | Maschinenbauer | Kanonengießer | Elektriker, Techniker |
| 7 | Hüttenmann | Kanonengießer | Techniker |
| 7 | Waffenfabrikant | Büchsenmacher | Waffentechniker |
| 7 | Ingenieur | Glasbläser | Elektriker, Techniker |
| 7 | Bergbauingenieur | Kohlebergmann | Ölarbeiter |
| 7 | Lokführer | Kutscher | Mechaniker |
| 7 | Viehwirt | Tierzüchter | Tierarzt |
| 7 | Chemiearbeiter | Salpetersieder, Pulvermacher | Chemiker |
| 7 | Spiritist | Okkultist | Psychologe |
| 7 | Konservenmeister | Brauer | Agrartechniker |
| 7 | Chirurg | Arzt | Pharmazeut |
| 7 | Wissenschaftler | Drucker | Professor, Chemiker |
| 8 | Holzchemiker | Sägewerker | Bio-Ingenieur |
| 8 | Kraftwerker | Heizer | Fusionstechniker |
| 8 | Elektriker | Maschinenbauer, Ingenieur | Robotiker |
| 8 | Techniker | Maschinenbauer, Hüttenmann, Ingenieur | Robotiker, Fusionstechniker, Reinraumtechniker |
| 8 | Waffentechniker | Waffenfabrikant | Rüstungsingenieur |
| 8 | Ölarbeiter | Bergbauingenieur | Rohstofftechniker |
| 8 | Mechaniker | Lokführer | Drohnenpilot |
| 8 | Tierarzt | Viehwirt | Genetiker |
| 8 | Chemiker | Chemiearbeiter, Wissenschaftler | Bio-Ingenieur, Reinraumtechniker |
| 8 | Psychologe | Spiritist | KI-Aufseher, Datenanalyst |
| 8 | Agrartechniker | Konservenmeister | Bio-Ingenieur |
| 8 | Pharmazeut | Chirurg | Mediziner |
| 8 | Professor | Wissenschaftler | KI-Forscher, Programmierer, KI-Aufseher |
| 9 | Bio-Ingenieur | Holzchemiker, Chemiker, Agrartechniker | **Druide** (Meister), Alchemist |
| 9 | Fusionstechniker | Kraftwerker, Techniker | Runenmeister |
| 9 | Robotiker | Elektriker, Techniker | Artefaktschmied, Golemmeister |
| 9 | Reinraumtechniker | Techniker, Chemiker | Artefaktschmied |
| 9 | Rüstungsingenieur | Waffentechniker | Bannschmied, Bannritter |
| 9 | Rohstofftechniker | Ölarbeiter | Runenmeister |
| 9 | Drohnenpilot | Mechaniker | **Bestienbändiger** (Meister) |
| 9 | Genetiker | Tierarzt | **Bestienbändiger** (Meister), Alchemist |
| 9 | Datenanalyst | Psychologe | Schattenhexer, Hellseher |
| 9 | Mediziner | Pharmazeut | Lichtmagier, **Erzmagier** (Meister) |
| 9 | Programmierer | Professor | Runenmeister, **Erzmagier** (Meister) |
| 9 | KI-Forscher | Professor | **Erzmagier** (Meister), Weiser |
| 9 | KI-Aufseher | Psychologe, Professor | Weiser |
| 10 | Endberufe | siehe oben | Erzmagier, Druide, Bestienbändiger (Meister); Weiser, Hellseher, Runenmeister, Alchemist, Artefaktschmied, Golemmeister, Lichtmagier, Schattenhexer, Bannschmied, Bannritter |

Hinweise:
- Ein Beruf kann aus mehreren Vorberufen entstehen (z. B. Zimmermann aus Wagner oder Mühlenbauer). So treffen sich Wege wieder.
- **Meisterberufe** (fett) stehen nur Wurzel-Bewohnern mit dem passenden Startberuf offen: Druide nur für Holzfäller-Wurzeln, Bestienbändiger nur für Jäger-Wurzeln, Erzmagier nur für Sammler-Wurzeln. Andere Bewohner auf demselben Weg werden stattdessen Alchemist, Lichtmagier usw.
- Die Wissens-Linie (Erzähler) kommt aus dem Sammler, die Schatten-Linie (Schamane) aus dem Jäger.
- Soldaten kommen weiterhin aus Bewohnern, haben aber eine eigene Rangfolge (siehe Armee-Strategie).
- Alle Namen und Zuordnungen sind Vorschläge und können frei angepasst werden; wichtig ist die Struktur (verzweigt, 1–3 Nachfolger, Level 4 zur Beförderung).

---

## Anhang A – Langlebige Rohstoffe

So bleiben alte Rohstoffe bis zum Ende im Spiel:

| Rohstoff | Ab Epoche | Noch gebraucht in Epoche 9–10 für |
|---|---|---|
| Holz | 1 | Bau, Holzkohle → Pulver, Papier, Zauberstäbe |
| Leder | 2 | Werkzeuge, Treibriemen, Rüstung |
| Knochen | 1 | Leim → Papier, Bögen, Schattenstäbe |
| Asche / Pottasche | 2 | Glas, Dünger |
| Sand | 6 | Glas, Beton, Silizium |
| Kupfer | 3 | Draht, Kabel, Chips, Patronen |
| Zinn | 3 | Weißblech, Lötzinn |
| Blei | 4 | Lötzinn → Platinen, Musketenkugeln |
| Glas | 6 | Elektronik, Solarpanels, Linsen, Tränke |
| Salz | 3 | Kaltes Eisen, Bannsteine |
| Asche, Schlacke, verdorbene Nahrung | 2–4 | Verfall → Schatten-Essenz |
| Bücher | 6 | Weisheit → Mana |

## Anhang B – Militär-Abhängigkeiten

| Einheit | Epoche | Braucht laufend |
|---|---|---|
| Krieger mit Knochenspeer | 1 | Fleisch, Speer-Ersatz |
| Bogenschütze | 3 | Brot, Bögen |
| Schwertkämpfer | 4 | Brot, Schwert, Lederrüstung |
| Ritter | 5 | Brot, Hafer, Pferd, Schwert, Kettenhemd |
| Musketier | 6 | Brot, Muskete, Schießpulver |
| Infanterie | 7 | Konserven, Gewehr, Patronen |
| Mechanisierte Einheit | 8 | Diesel, Ersatzteile, Konserven |
| Drohnen-/Robotereinheit | 9 | Akkus, Chips |
| Lichtmagier | 10 | Licht-Essenz, Manatränke |
| Schattenhexer | 10 | Schatten-Essenz, Manatränke (erzeugt Verderbnis) |
| Bannritter | 10 | Bannklinge, Bannamulett, Brot |
| Golem | 10 | Mana laufend |

## Anhang C – Hinweise für die Umsetzung

- Rezepte als Datenstruktur anlegen (Gebäude, Inputs mit Mengen, Outputs inkl. Nebenprodukte, Zykluszeit, Epoche, Energiebedarf), damit Balancing nur Zahlen ändert und keinen Code.
- Jeder Knoten im Skillbaum verweist auf seine Rezepte. Die Verbindungslinien zwischen Knoten ergeben sich automatisch aus den Rezepten (wer liefert wem).
- Ein Simulationsskript, das 1–2 Stunden Spielzeit durchrechnet, hilft beim Balancen von Nahrung, Holzkohle und Bewohnerwachstum.
- Offline-Fortschritt am besten über dieselbe Simulation berechnen, aber mit einem Faktor (z. B. 50 % Effizienz) und einem Zeitlimit (z. B. maximal 8 Stunden).
