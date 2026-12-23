# Umbau-Plan (Runde 3) – 10 Epochen, echte Produktionsketten, Konter-System

Stand: 06.12.2026 (Spieltest 0.8.0 in Abschnitt 2.8 und neue Phasen 2.4–2.9, 3.5, 3.6, 13.5, 13.6). Davor 04.12.2026 (ergänzt: drei Aufstiegsbedingungen, Puffer je Gebäude, Wellenziele, 15 % ohne Bewohner, Epoche 10 Magie und Glaube; Antworten auf die offenen Fragen aus Phase 0 in Abschnitt 2.7, Phase 0b). Dieser Plan ersetzt den Plan aus Runde 2 (archiviert in `docs/archiv/UMBAU-PLAN-Runde2.md`; dort steht, was in Phase 1–5 umgesetzt wurde). Er setzt die drei neuen Design-Dokumente um:

- `docs/Designentscheidungen Zeitalter der Baeume.md` (kurz **DE**)
- `docs/Produktionsketten Zeitalter der Baeume.md` (kurz **PK**)
- `docs/Armee-Strategie Zeitalter der Baeume.md` (kurz **AS**)

**Grundsatz:** Das Fundament bleibt. Alles, was heute im Spiel steckt (Skillbäume, Nebel, Level/Stufen, Ketten mit Auslastung und Reserve, Benötigt-Liste, Verflechtung, Gilden/Bewohner, Werkzeuge mit Verschleiß, Militär mit Ausbildung, Wellen, Prestige, PWA), wird **ergänzt, umgehängt oder ersetzt**, nicht weggeworfen.

**Rangfolge bei Widersprüchen:** dieser Plan → DE → PK → AS → `VERFLECHTUNG.md` → `SPIELDESIGN.md` → `PROJEKTWISSEN.md` → `ENTSCHEIDUNGEN.md`. Alle Mengen und Zeiten in PK und AS sind **Startwerte zum Balancen**, keine festen Zahlen.

**Arbeitsweise:** Immer nur **eine Phase** pro Auftrag. Nach der Phase anhalten, damit der Spieler auf dem Handy testen kann.

---

## 1. Abgleich: was es gibt, was neu ist, was sich widerspricht

| Thema | Heute im Spiel (0.6.0) | Neu laut Dokumenten | Folge |
|---|---|---|---|
| Epochen | 9: Steinzeit, Bronzezeit, Eisenzeit, Antike, Mittelalter, Renaissance, Industrie, Moderne, Zukunft | 10: Urzeit, Jungsteinzeit, Bronzezeit, Eisenzeit (Antike), Mittelalter, Renaissance, Industrialisierung, Moderne, Zukunft, **Magie und Glaube** | Steinzeit teilen, Eisenzeit + Antike zusammenlegen, Epoche 10 neu (Phase 1) |
| Start | Förster (gratis) → Holzfäller → Sägewerk → Plattenwerk | Urzeit nur mit **Jäger, Sammler, Holzfäller**; Förster ist Beförderung in Epoche 2 | Neuer Start (Phase 2) |
| Güter Epoche 1 | Bäume, Stämme, Bretter, Platten, Steine, Quader, Schilf, Seile, Pfeilspitzen, Pfeile, 4 Steinwerkzeuge, Nahrung | Fleisch, Beeren, Fasern, Feuerstein, Holz, Rinde, Fell, Knochen, Seil, Steinwerkzeug, Knochenspeer, gebratenes Fleisch | Bestehendes bleibt, wird auf Urzeit/Jungsteinzeit verteilt, Neues kommt dazu (Abschnitt 2.3) |
| Nahrung | ein Rohstoff „Nahrung“ | Sorten (Fleisch, Beeren, Getreide, Brot, Pökelfleisch …) mit Verderb | **Mischform** (Abschnitt 2.2) |
| Produktion | Glieder mit Rate, Verbraucher-Ketten | Rezepte (Inputs → Outputs + Nebenprodukt), Stillstand ohne Inputs, Puffer je Gebäude | Rezept-Engine mit kleinem Puffer je Gebäude (Phase 1, Abschnitt 2.4) |
| Kosten je Level | Kostenleiter: Bau + L2 + L4 + L5 (≈ 4 Güter) | **Level n = n verschiedene Ressourcen**, möglichst aus anderen Ästen | Leitern auf genau n umstellen (Phase 1, Daten je Epoche) |
| Verschleiß | ohne Werkzeug 50 % | ohne Werkzeug **25 %**; auch Waffen/Rüstungen gehen nach Wellen kaputt | Wert ändern, Militär-Verschleiß (Phase 1 / 7) |
| Nebenprodukte | Nebenprodukte mit eigener Rate (Eier, Fleisch) | ab Epoche 1 Zusatzertrag, **ab Epoche 4 blockierend** | Phase 1 (Gerüst), Phase 6 (Blockade) |
| Bewohner | Gilden-Level je Beruf, Fähigkeit je Beruf bis ×1,8, Wohnhaus, Lernen durch Tun | Level 1–5 je Tätigkeit, **Hauptberuf ab Level 4**, Beförderung, Berufslinien 1–10 mit Verzweigung, kein Quereinstieg, Herkunft (Wurzel/Setzling/Pfropfreis), Teamjobs, deutlich langsameres Wachstum | Bewohner-Umbau (Phase 3) |
| Forschung | Warteschlange mit 3 Plätzen, Forschung einmalig | **1 aktiv + 1 Warteschlange**, jede Forschung levelbar; ab Epoche 6 kosten Forschungen Bücher | Phase 4 |
| Aufstieg | Bedingungsliste (Forschung, Gebäude, Bewohner, Welle, Level) + Rohstoffe | **Wellenziel + Tribut**, nicht alles nötig, Epochen überspringbar, Nachholen ohne Abkürzung; dazu (Spieler, 04.12.) eine **dritte Bedingung je Epoche** | Phase 4 (Abschnitt 2.5) |
| Anzeige Ketten | Benötigt-Liste, „Wird gebraucht für“, Pfeile in Ketten | **Linien zwischen Knoten** über Bäume hinweg, wandernde Punkte, rote Linie bei Mangel; Zutaten-Status grün/gelb/rot mit Sprung | Phase 4 |
| Energie | – | Muskelkraft → Zugtiere → Wasser → Wind → Dampf → Strom → Fusion/Solar → Mana | Phase 5 (Gerüst), danach je Epoche |
| Verderb | – | ab Epoche 3, Konservierung Salz → Räuchern → Konserven → Kühlhaus → Stasis-Rune | Phase 5 |
| Logistik | Lieferung startet bei 100 %, Knoten steigern multiplikativ | ab Epoche 4 **Träger** (Bewohner), Karren, Straßen; ohne Träger 70 % | Phase 6 (Abschnitt 2.4) |
| Kampf | Gegnertypen normal/schnell/gepanzert/fliegend, Rüstung als Wert | **Schadensarten, Rüstungsarten (Tabelle), Klassen, Konter-Dreieck, Eigenschaften/Immunitäten** | Phase 7 |
| Türme | 9 Turmtypen als einzelne Knoten, Spezialisierung je Typ ab L2 | Turmtypen je Epoche (AS B.4), Unterstützungstürme, **Spezialisierung je einzelnem Turm ab L3** | Phase 8 (mit Turmplätzen und Ringen aus Runde 2) |
| Aufklärung | Spähtrupp, Kundschafter, Kriegsrat (früh genaue Werte und Prognose) | **11 Stufen**, bis Stufe 6 nur Schätzungen, genau erst mit Radar (Epoche 8); laufende Versorgung, Ausfall senkt die Stufe | Phase 9 (ersetzt das heutige System) |
| Held | Klasse, Angriff, Verteidigung, Fähigkeiten, Führung, Ausrüstung | Rollen gegen Klassen (AS B.9), ab Epoche 9 KI-Hilfe, ab Epoche 10 magische Ausrichtung; dazu offen aus Runde 2: Ausdauer, Schmuck, Edelsteine, Ultimates | Phase 9 |
| Späte Epochen | Marmor, Stahl, Papier/Bücher, Pulver, Dampf, Öl, Strom, Silizium, Fusion – bewusst schlicht | volle Ketten je Epoche (PK 5–9), KI, Magie | Phase 10–13 |
| Prestige | Vermächtnis-Baum, Punkte aus Zeitalter, Welle, Leveln; alles andere zurück | bestimmte Dinge bleiben (z. B. ein Ast, Startlevel), Währung nach Gesamtfortschritt (Imperiumswert) | Phase 14 |
| Tempo | Stillstand höchstens 2–3 / 5 min, keine Zielzeiten | zu schnell und zu einfach (Bewohner, Ressourcen, Offline); **jede Minute etwas Neues sichtbar** | In jeder Phase prüfen (Abschnitt 3) |
| Offline | 20 % (Steinzeit) bis 100 % (Zukunft), max. 8 h | bremsen (PK: z. B. 50 % Effizienz, max. 8 h) | Phase 2 (Abschnitt 2.4) |
| 3D-Karte | Prototyp, nur Anzeige | nur aktueller Stand, keine Vorschau, Tipp springt zum Knoten im Baum; fester Bebauungsplan für alle 10 Epochen, alles versteckt bis freigeschaltet | Phase 1.5 |

**Bleibt unverändert und wird nur mitgezogen:** Auslastungsregler, Reserve, Nebel und „???“, Benötigt-Liste, Rohstoff-Blatt, Heureka, Doktrinen, Glaube & Kultur mit Wundern, Ausbildung/Warteschlange/Gefallene/Miliz, Krankenhaus, Startbildschirm, Export/Import, PWA, Sim mit zwei Bots, Regel-Tests aus `tests/phase4b.test.ts`.

## 2. Entscheidungen

### 2.1 Vom Spieler entschieden (04.12.2026)
1. **10 Epochen wie in den Dokumenten.** Steinzeit → Urzeit + Jungsteinzeit, Eisenzeit und Antike werden eine Epoche „Eisenzeit (Antike)“, Epoche 10 wird **„Zeitalter der Magie und des Glaubens“** (Abschnitt 2.6). Die 3D-Karte und alle Ringe im Baum haben danach 10 Ringe.
2. **Nahrung als Mischform** (Abschnitt 2.2).
3. **Bestehendes behalten und verteilen**, Neues aus PK ergänzen, Doppeltes zusammenlegen (Abschnitt 2.3).
4. **Ein Schnitt bei den Spielständen:** Mit Phase 1 startet ein neues Spiel (Startbildschirm erklärt es, „Erst sichern“ als Datei bleibt). Der alte Stand wird nicht migriert. Ab Phase 1 gelten wieder Migrationen wie bisher.

### 2.2 Nahrung (Mischform)
- Nahrungssorten sind **echte Güter** mit eigener Kette und eigenem Verderb: Fleisch, Beeren, gebratenes Fleisch (Epoche 1), Getreide, Fladenbrot, Fisch (2), Pökelfleisch (3), Mehl, Brot, Räucherfleisch (4), Hafer (5, Pferdefutter), Konserven (7) usw.
- Jede essbare Sorte hat einen **Nährwert**. Bewohner, Soldaten und alle Kosten, auf denen nur „Nahrung“ steht, ziehen aus dem **Nahrungsvorrat** = Summe aller essbaren Sorten × Nährwert. Verbraucht wird zuerst, was am schnellsten verdirbt (Einstellung „was zuerst essen“ im Nahrungs-Blatt).
- Rezepte und Einheiten dürfen bestimmte Sorten verlangen (Soldaten ab Epoche 4: Brot; Reiter: Hafer; Pökelei: Fleisch).
- Die Leiste zeigt oben nur „Nahrung“ (Summe). Ein Tipp öffnet die Sorten.
- **Nahrungsverbrauch** (DE: „durchrechnen lassen“): Es gibt weiterhin **keinen Unterhalt pro Bewohner**. Nahrung kosten Aufnahme, Ausbildung und Bauten. Nur **Soldaten** verbrauchen laufend Nahrung (PK Anhang B „braucht laufend“), und zwar **nur während einer Welle** (Feldküche). Begründung: Unterhalt für alle Bewohner wurde in Runde 2 verworfen; DE nennt „Verbrauch nur für Soldaten“ als Alternative. Wenn sich Nahrung im Test als zu locker zeigt, ist „pro Haus“ der nächste Hebel (Kennzahl in `balance.ts` vorbereiten).

### 2.3 Wohin die bestehenden Inhalte wandern (Richtwerte, Phase 0 legt sie in `SPIELDESIGN.md` fest)

| Heute | Neu |
|---|---|
| Holzfäller (aus Bäumen) | **Urzeit, Startberuf.** Fällt im Wald-Knoten, der ohne Förster langsam schrumpft; liefert Holz + Rinde. „Stämme“ = „Holz“ aus PK (ein Gut). |
| Förster | **Jungsteinzeit**, Beförderung aus Holzfäller L4. Antwort auf den schrumpfenden Wald. |
| Sammler, Jäger | **Urzeit, Startberufe**, mit Nebenprodukten nach PK (Fasern, Feuerstein; Fell, Knochen) |
| Fischer, Feld | **Jungsteinzeit** |
| Schilfsammler, Seilerei | Schilf bleibt als zweite Faserquelle am Ufer (Urzeit, Sammler-Tätigkeit). Seil entsteht am **Lagerfeuer** (3 Fasern) oder in der Seilerei (Jungsteinzeit, Schilf/Fasern, schneller). |
| Lagerfeuer, Urwissen | **Urzeit** (Seil, gebratenes Fleisch, erste Forschungen wie „Feuer machen“, „Vorratsgruben 1“) |
| Werkbank + 4 Steinwerkzeuge | **Urzeit, „Werkplatz“**. Die vier Steinwerkzeuge bleiben als konkrete „Steinwerkzeuge“ (aus Feuerstein + Holz + Seil). Knochenspeer kommt dazu. |
| Sägewerk, Bretter | **Jungsteinzeit** (Spaltplatz für Bohlen); ab Eisenzeit mit Säge und Wasserrad schneller |
| Plattenwerk, Platten | **Bronzezeit** (braucht Leim/Werkzeuge) |
| Steinsammler | **Urzeit** (Lesesteine, nur für Feuerstellen und Palisade) |
| Steinbruch, Steinmetz, Quader | **Jungsteinzeit** (Steinmetz ist Beförderung aus Holzfäller) |
| Pfeilspitzen, Pfeile | Spitzen aus Feuerstein in der **Urzeit** (für Knochenspeer und Steinschleuderer), Pfeile erst mit dem Bogen (**Bronzezeit**, PK) |
| Weide (Wolle, Stoff, Federn, Leder) | Leder: **Gerberei in der Jungsteinzeit** (Fell + Rinde + Wasser). Schafe/Wolle/Stoff, Hühner/Federn bleiben in der **Bronzezeit**; Flachs → Leinen kommt dort dazu. |
| Kupfer/Zinn/Bronze, Gießerei | **Bronzezeit** (Verhältnis 3 : 1 nach PK) |
| Köhlerei | **Jungsteinzeit** (PK: Holzkohle ist ab Epoche 2 der rote Faden) |
| Eisen, Gold, Münzen, Marmor | **Eisenzeit (Antike)** |
| Palisade, Holzturm | Palisade **Urzeit** (Holz + Seil), Turm-Umbau in Phase 8 |
| Späte Ketten (Stahl, Papier, Pulver, Dampf, Öl, Strom, Silizium, Fusion) | bleiben, werden in Phase 10–12 an PK angepasst |

### 2.4 Von Claude entschieden (bitte beim Lesen prüfen, jederzeit änderbar)
- **Puffer (Spieler, 04.12.):** Jedes Produktionsgebäude hat einen kleinen **Eingangs- und Ausgangspuffer von je 15 % der Lagergrenze** des jeweiligen Guts. Das Gebäude holt sich seine Inputs in den Eingangspuffer und kann damit kurze Lücken überbrücken. Fertige Ware geht in den Ausgangspuffer und von dort ins Lager. Ist das Lager voll, füllt sich der Ausgangspuffer; ist auch er voll, steht das Gebäude (ab Epoche 4 auch, wenn nur ein Nebenprodukt nicht abgenommen wird). Pufferinhalt zählt nicht zum Lagerbestand und ist im Gebäude-Blatt sichtbar (zwei kleine Balken).
- **Logistik:** Bis Epoche 3 bleibt der heutige Multiplikator (Start 100 %). **Ab Epoche 4** gibt es Träger (Bewohner, freigeschaltet per Forschung „Logistik 1“). Gebäude der Epoche 4 und später laufen **ohne Träger mit 70 %**, ältere Gebäude bleiben bei 100 %. Karren verdoppeln einen Träger, Straßen (Schlacke + Stein) machen schneller, später Bahn, LKW, Drohnen.
- **Offline:** angerechnet höchstens 8 h. Leistung Urzeit 15 %, je Epoche +5 % bis höchstens **50 %**. Dazu ein Rückgang: nach 2 h nur noch die Hälfte davon. Grund: DE und PK sagen „zu schnell, bremsen“, PK schlägt 50 % vor.
- **Wellenziele (Spieler, 04.12.):** Die Wellenzahl steigt stark: **1 → 2 Welle 20, 2 → 3 Welle 60, 3 → 4 Welle 120, 4 → 5 Welle 200**, danach weiter mit wachsenden Schritten (Startwerte 300, 420, 560, 720, 900 für 9 → 10). Damit das spielbar bleibt, steigt die **Schwierigkeit je Welle deutlich flacher** als heute (×1,15 je Welle ist zu steil; Wachstum je Welle und Sprung je Epoche als getrennte Werte in `balance.ts`). Die Härte kommt vor allem aus **neuen Gegnertypen**: Jede Epoche bringt **mindestens einen neuen Gegnertyp**, in Epoche 10 gibt es mindestens 10 verschiedene. Eine Welle nutzt immer nur eine Auswahl davon (AS B.7), nicht alle auf einmal. Die Zahlen sind Startwerte für die Sim, keine Zielzeiten. Die Wellen-Grenzen der Held-Ultimates (Runde 2: 50/100/150) werden in Phase 9 an diese Zählung angepasst.
- **Verschleiß:** ohne Werkzeug **25 %** (PK), nicht mehr 50 %. Das Spiel bleibt nie ganz stehen.
- **Bewohner-Fähigkeit:** Die heutige Fähigkeit je Beruf (bis ×1,8) wird zu **Level 1–5 je Tätigkeit** (Erfahrung füllt das Level). Die heutigen Gilden-Level (für alle Bewohner eines Berufs) bleiben als Skilltree-Ebene.
- **Arbeiten ohne Bewohner (Spieler, 04.12.):** Heute läuft ein leeres Glied mit 65 %. Neu: Gebäude ohne Bewohner laufen nur noch mit **15 %** (Spanne 10–20 %, Wert in `balance.ts`), nie ganz still, weil Bewohner bewusst schwer zu bekommen sind. Ausnahme: die drei Start-Tätigkeiten der Urzeit (Jäger, Sammler, Holzfäller) laufen leer mit 50 %, damit der allererste Start nicht hängt.
- **Neue Epoche heißt nicht neues Spiel:** Die neue Epochen-Zählung ändert Ringe, Kosten-Epochen, Aufstiegs-Daten, Stufen-Sperren, Offline-Tabelle, Doktrinen, 3D-Karte und Sim. Das macht Phase 1 vollständig, auch wenn Inhalte noch fehlen. Leere Epochen sind dann spielbar mit vorhandenen Inhalten.

### 2.5 Aufstieg: drei Bedingungen (Spieler, 04.12.)
Jeder Aufstieg braucht **alle drei**:
1. **Wellenziel** (2.4)
2. **Tribut** aus typischen Gütern der Epoche (PK-Tabelle, Startwerte)
3. **Epochen-Meilenstein:** eine Mindestzahl in dem System, das in dieser Epoche **neu dazukommt**. Hoch genug, dass man nicht durchrauscht, aber nicht übertrieben – man kann auch nach dem Aufstieg in der alten Epoche weiterforschen und -bauen.

| Aufstieg | Epochen-Meilenstein (Startwert) | Warum |
|---|---|---|
| 1 → 2 | **4 Bewohner mit Hauptberuf** (Level 4 in einer Tätigkeit) | Urzeit führt Bewohner und Berufe ein |
| 2 → 3 | **8 Forschungs-Level** und **3 Beförderungen** | Jungsteinzeit führt levelbare Forschung und den ersten Beförderungsberuf (Förster) ein |
| 3 → 4 | **4 Gebäude mit Energie** (Ochsen) und **ein Vorrat von 100 haltbarer Nahrung** (Pökelfleisch) | Bronzezeit führt Energie und Verderb ein |
| 4 → 5 | **20 Soldaten in der Armee** (davon 10 Schwertkämpfer) und **5 Träger im Einsatz** | Eisenzeit führt das Schwert-Militär und die Logistik ein |
| 5 → 6 | **4 Teamjobs voll besetzt** und **10 Reiter** | Mittelalter führt Teamjobs und Pferde ein |
| 6 → 7 | **25 Forschungs-Level mit Büchern** und **Aufklärung Stufe 5** | Renaissance: Bücher als Forschungsressource, Fernrohr |
| 7 → 8 | **10 Gebäude mit Dampf** und **5 Bewohner aus der Schule** | Industrialisierung: Dampf und Schule |
| 8 → 9 | **15 Gebäude am Strom** und **Aufklärung Stufe 7** (Radar) | Moderne: Strom und genaue Aufklärung |
| 9 → 10 | **KI-Modell Stufe 3** mit **Ausrichtung ≥ Fähigkeit** | Zukunft: KI, und zwar eine gut ausgerichtete |

- Die Zahlen sind Startwerte; die Sim zeigt, welche Bedingung zuletzt erfüllt wird. Keine der drei soll im Schnitt allein den Aufstieg um Stunden verzögern.
- Im Dorf-Blatt stehen alle drei Bedingungen als Benötigt-Liste mit Fortschritt (z. B. „Bewohner mit Hauptberuf 2/4“), jede antippbar.
- Phasen, die eine Epoche erst später mit Inhalt füllen, tragen ihren Meilenstein mit ein; bis dahin gilt für diese Epoche nur Welle + Tribut.

### 2.6 Epoche 10: Magie und Glaube (Spieler, 04.12.)
Epoche 10 heißt **„Zeitalter der Magie und des Glaubens“**. Glaube und Magie werden zusammengeführt:
- **Bis Epoche 9** bleibt Glaube & Kultur, wie es ist (Schrein, Tempel, Priester, Wunder ab der Eisenzeit), getragen von der Schamanen-Linie (Schamane → Wahrsager → … → Okkultist/Spiritist) und dem Priester-Beruf. Glaube erzeugt **Glaubenspunkte**.
- **In Epoche 10** werden die Seiten der Magie zu Seiten des Glaubens:
  - **Göttliche Magie (Gott)** = Helle Magie aus PK: Licht, Segen, Heilung, Engel als eigene Einheiten; gespeist aus Mana **und Glaubenspunkten** (Gebete, Kathedrale, Heilige).
  - **Satanische Magie (Satan)** = Dunkle Magie aus PK: Flüche, Pakte, Dämonen; gespeist aus Mana und Verfall, erzeugt **Verderbnis**. Ein **Pakt** gibt starke, sofortige Boni gegen einen Preis (Verderbnis, Bewohner fallen vom Glauben ab, mehr dämonische Gegner).
  - **Anti-Magie (Bann)** bleibt die neutrale, weltliche Seite (Kaltes Eisen, Salz, Stein) und schützt vor beiden.
- **Gleichgewicht:** Verderbnis senkt die Zufriedenheit und stärkt Dämonen in den Wellen; göttliche Magie baut sie ab (Reinigungsschrein). Der Spieler kann bewusst eine Seite wählen (Keystone-artige Weihe: „Der Kirche geweiht“ / „Pakt mit der Unterwelt“) oder beide im Gleichgewicht halten.
- **Gegner** (AS B.8) bekommen die Glaubensseite: Schattenwesen/Untote werden Dämonen und Untote, gefallene Lichtpriester werden gefallene Engel; **Bosse** der Epoche 10 sind Erzdämonen bzw. ein gefallener Erzengel.
- **Türme:** Lichtturm → **Kathedralturm** (göttlich), Schattenobelisk → **Höllenschlund** (satanisch), Bannturm bleibt.
- **Wunder** von Glaube & Kultur bekommen in Epoche 10 ein letztes Wunder je Seite (z. B. „Himmelspforte“ / „Höllentor“).
- **Fünf Meisterberufe (Spieler, 04.12.):** Alle nur für **Wurzel-Bewohner** der passenden Linie (keine Setzlinge, keine Pfropfreiser), je eine Meisterstelle. Zwei der drei Startberufe führen zu **zwei** Meisterberufen, zwischen denen sich der Bewohner unterwegs entscheidet:
  - **Sammler** → **Erzmagier** oder **Hohepriester** (göttlich). Der Hohepriester entsteht aus der Wissens-Linie (Erzähler → Schreiber → Lehrer → Mönch → …).
  - **Jäger** → **Bestienbändiger** oder **Hexenmeister** (satanisch). Der Hexenmeister entsteht aus der Schamanen-Linie (Schamane → Wahrsager → … → Okkultist → Spiritist → Psychologe → **Parapsychologe**, siehe 2.7).
  - **Holzfäller** → **Druide**.
  Die Anzeige „welche Wurzel-Bewohner sind am nächsten dran“ gilt für alle fünf. Den Berufsbaum aus PK entsprechend ergänzen (Phase 0/3).

### 2.7 Antworten auf die offenen Fragen aus Phase 0 (Spieler, 04.12.)
1. **Kaserne in der Urzeit:** bleibt. Kaserne, Schießhaus, Keulenkrieger und Schleuderer kommen spät in Epoche 1 (nach der Palisade).
2. **Berufswege:** Der Priesterzweig (Mönch → Prediger → Pfarrer → Seelsorger → Theologe → Hohepriester) passt. **Neu:** Der Psychologe (Epoche 8) führt nicht mehr zum Datenanalysten, sondern zum neuen Beruf **Parapsychologe** (Epoche 9), und aus ihm wird der **Hexenmeister**. Der **Datenanalyst** bleibt in Epoche 9, kommt aber aus dem **Professor**. Die KI-Berufe (KI-Forscher, KI-Aufseher) kommen nur noch aus dem Professor.
3. **Tribut-Mengen und Gegnertypen je Epoche:** Die Vorschläge aus Phase 0 gelten (Startwerte, die Sim balanciert).
4. **Neue Namen:** Holz statt Stämme, Holzkohle, Werkplatz, Lyzeum statt Universität, Volksbildung statt Schulen – alle bestätigt.
5. **Wald in der Urzeit (Mischform):** Der Wald schrumpft wie geplant beim Fällen und wächst langsam nach. Ein kleinerer Wald bremst Jäger und Sammler **in der Urzeit höchstens um 25 %**, **ab Epoche 2 voll** (Wert in `balance.ts`).
6. **Weihe** (Doktrin von Epoche 10): **fest bis zum Prestige**.
7. **Trebuchet-Turm:** **bleibt** als Turm der Epoche 5, weil es den Bogenturm schon in Epoche 3 gibt. Die Langbögen werden ein **Upgrade des Bogenturms**. Der Tribok bleibt zusätzlich die Belagerungseinheit der Epoche 5 (AS).

### 2.8 Spieltest 0.8.0 (Spieler, 06.12.)
Grundlage: `docs/spieltest-0.8.0/Game-Design-und-Entwicklungsnotizen.docx` und die Bilder in `docs/spieltest-0.8.0/pictures/` (Bild 14 und 15 sind dieselbe Datei; Bild 15 sollte den Keulenkrieger I mit „Stufe II – 615 Nahrung“ zeigen).
- **Stufen als eigene Knoten:** Für **alle** Gebäude, Einheiten und Kategorie-Upgrades. Stufe I endet bei Level 5 und geht nicht automatisch in Stufe II über. Stufe II, III … ist ein **eigener Knoten im Ring der Epoche**, die ihn freischaltet, verbunden mit dem Vorgänger. Beispiele: Holzlager I → Holzlager II, Angriff I → Angriff II, Schleuderer → Bogenschütze. Das löst auch den Fehler, dass Stufe II Level 1 wie ein Neubau nur einen Rohstoff kostet (Bild 14/15).
- **Einheitenlinien** (Epochen wie in `src/data/combat.ts` und AS B.3):
  - Fußtruppen: Keulenkrieger (1) → Speerträger (2) → Schwertkämpfer (4) → Pikenier (5) → Hellebardier (6) → Infanterie (7) → Soldaten (8) → Exo-Soldaten (9)
  - Fernkämpfer: Schleuderer (1) → Bogenschützen (3) → Armbrustschützen (5) → Musketiere (6) → Schützen (7) → Scharfschützen (8) → Drohnenpiloten (9)
  - Reiterei: Späher (3) → Reiter (4) → Ritter (5) → Kürassiere (6)
  - Kriegsgerät: Feldkanonen (6) → Panzer (8) → Kampfroboter (9)
  - Jede neue Einheit in späteren Phasen wird als neuer Knoten an ihren Vorgänger gehängt.
- **Waffen nur für Kampf:** Waffen und Kampfausrüstung gehen nur an Truppen, Held, Türme, Miliz und Militärgebäude sowie deren Upgrades, nirgendwo sonst. Der Jäger bekommt einen eigenen **Jagdspeer** als Werkzeug.
- **Herstellung in die Wirtschaft:** Alles, was Gegenstände herstellt (Werkzeuge, Waffen, Rüstungen usw.), wandert aus Rohstoffe nach Wirtschaft. In Rohstoffe bleibt alles, was aus einem Rohstoff nur einen anderen Rohstoff macht, als Verzweigung des Rohstoffs: z. B. Sägewerk (Holz → Bretter), Köhlerei (Holz → Holzkohle), Schmelze (Erz → Barren) (Bild 9). Grenzfälle entscheidet die Phase und notiert sie.
- **Lagerung zweigeteilt:** Im Wissen ein Forschungszweig „Lagerung“, der die Lagerung je Material freischaltet (ein Punkt je Rohstoff). Im Dorf wird Lagerung ein **eigener Hauptast**, in dem die Lagergebäude gebaut und erweitert werden.
- **Rohstoff-Leiste:** feste Gruppen, als Daten. Eine Gruppe erscheint mit ihrem ersten Gut. Epoche 1: Holz (Bäume, Holz, Rinde), Nahrung (Sorten, Fell, Knochen), Stein (Steine, Feuerstein), Schilf (Schilf, Fasern, Seile), Werkstatt (Werkzeuge und Waffen), Wissen & Ruhm (kleiner). Später z. B. Stein & Erden (Lehm, Ton), Erze & Metall ab Epoche 3 (Kupfer, Zinn, Gold, Silber). Eine Gruppe leuchtet, wenn darin etwas voll oder leer ist; Antippen klappt die Güter auf.
- **Bauzeiten:** Bau und Ausbau aller Gebäude (auch Rohstoff-Gebäude wie der Holzfäller) kosten Zeit, steigend mit dem Level. Bewohner lernen weiterhin ohne Bauzeit. Platzhalter für Level 5 je Epoche: E1 6 min, E2 15 min, E3 45 min, E4 2 h, E5 5 h, E6 14 h, E7 1,5 Tage, E8 4 Tage, E9 12 Tage, E10 30 Tage; Level 1 etwa ein Zehntel davon. Alles in `balance.ts`. Die echten Dauern legt Phase 13.6 fest; lange Wartezeiten wie bei Kingshot sind erwünscht, dürfen aber nicht früh eskalieren.
- **Bauarbeiter:** neuer Beruf, im Rathaus besetzt und levelbar. Jeder Bauarbeiter ist ein Bauplatz; höchstens 5, erreicht in Epoche 10. Ein höheres Bauarbeiter-Level verkürzt die Bauzeit. Wer den Bauarbeiter fertig gelevelt hat, kann nichts anderes mehr lernen.
- **Offline:** Alle Zeitgeber laufen in voller Geschwindigkeit weiter (Bauen, Forschen, Ausbilden, Lernen). Nur die Produktion hat die Offline-Bremse (2.4).
- **Langhaus heißt Rathaus** (umgesetzt in Phase 2.5; die Kennung wurde mit Migration zu `b_townhall`).
- **Spielstand:** einmaliger Neustart in Phase 2.8 erlaubt.

### 2.9 Spieltest 0.10.0 (Spieler, 12.12.)
Gespielt bis in die Eisenzeit. Umsetzung in den Phasen 6.1–6.3, das Bewohner-Balancing in Phase 14.
- **Speichern:** Manchmal fehlen nach dem Neustart Gebäude, die vor dem Schließen gebaut wurden. Befund (Claude, 12.12.): Die Engine verrechnet die Bauschlange offline richtig (geprüft); gespeichert wird aber nur alle 10 s und beim Verlassen der Seite. Kauf, Bauauftrag, Beförderung usw. werden nicht sofort gespeichert.
- **Ladezeit bei „Weiterspielen“:** Befund (Claude, 12.12.): Die Abwesenheit (bis 8 h) wird Schritt für Schritt nachgerechnet. Gemessen am Mac mit einem Bronzezeit-Stand: 15 min ≈ 0,6 s, 1 h ≈ 1 s, 8 h ≈ 8 s; auf dem Handy ein Mehrfaches, in späteren Epochen mehr. Der Spielstand selbst lädt in Millisekunden. Bis dahin gibt es keine Anzeige, dass etwas passiert.
- **Wichtiges oben:** Ausbilden, Bauen, Upgraden usw. stehen in den Blättern ganz unten; man muss jedes Mal scrollen. Die Handlung (Kaufknopf, Ausbildung, Bau) gehört nach oben, Erklärungen darunter.
- **Abgelöste Stufen ausgrauen:** Ist Förster II aktiv, wird Förster I im Baum ausgegraut (bleibt antippbar). Gilt für alle Stufen-Knoten, die ein Nachfolger abgelöst hat (`off`).
- **„Gelagert in“** im ?-Fenster eines Rohstoffs, neben „Gebraucht für“ und „Woher?“.
- **Bewohner schneller erreichen:** Nach einer Beförderung muss man heute zurück ins Dorf, „Alle Bewohner“, Filter „Beförderung“. Gewünscht: ein direkter Weg (z. B. Knopf/Zeichen in der oberen Leiste „x können befördert werden“, der die gefilterte Liste öffnet, und nach einer Beförderung der nächste Kandidat).
- **Berufe leveln falsch:** Nicht alle Berufe sammeln Erfahrung, und die anderen sind viel zu schnell auf Level 5.
- **Militär befördern statt entlassen:** Mit einer neuen Epoche kommen neue Einheiten; die alten sollen **befördert** werden können (Keulenkrieger → Speerträger …) statt entlassen, mit **Ausbildungszeit** (Vorbild Kingshot).
- **Miliz:** Man sieht, wie viele verwundet sind, aber nicht **wer** und **wie lange** die Genesung dauert. Dazu **Beförderungen für die Miliz**; Erfahrung gibt es durch Mitkämpfen in Wellen.
- **Bewohner zu knapp:** In der Eisenzeit 54 Bewohner bei 119 Arbeitsplätzen. Kommt ins Balancing (Phase 14); Phase 6.3 misst das Verhältnis je Epoche in der Sim und behebt es vorher nur, wenn es den Fortschritt blockiert.
- **Phase 6.5 wartet** auf die DINOv3-Freischaltung (Hugging Face); bis dahin laufen 6.1–6.3.

### 2.10 Kampfsystem (Spieler, 17.12.)
Umsetzung in Phase 6.10 (Held-Regeln) und 6.11 (selbst kämpfen).
- **Freiwillig mit kleinem Bonus:** Wellen laufen weiter automatisch (auch offline). Wer selbst kämpft, bekommt **mehr Beute und Erfahrung für den Helden**; der Automat wird dadurch nicht schwächer.
- **Gesteuert wird der Held**, dazu ein **Sammelpunkt für die Truppen** (ein Tipp legt fest, wo sie sich sammeln). Türme und Truppen kämpfen sonst automatisch.
- **Sicht:** Third Person hinter dem Helden als Standard, per Knopf First Person.
- **Steuerung auf dem Handy:** schwebender Joystick (erscheint dort, wo der Daumen die linke Hälfte berührt), rechts Angriff (zielt automatisch auf den nächsten Gegner) und **genau 4 Fertigkeiten-Knöpfe** (3 normale, 1 Ultimate); Wischen rechts dreht die Kamera.
- **Anzeige:** Lebensbalken über Gegnern und Schadenszahlen (kritisch und abgeprallt erkennbar), in den Einstellungen abschaltbar.
- **Held verwundet:** Fällt der Held, ist er für den Rest der Welle raus; die Welle wird zu Ende gerechnet. Danach liegt er im Krankenhaus. **Ohne Held startet keine Welle**, auch keine automatische (er ist der Anführer). Fällt er an derselben Welle erneut, wird es schlimmer: Beispiel 5 min → 20 min → 1 h, beim 4. Mal fällt das Dorf **5–10 Wellen zurück**. Ein Sieg setzt den Zähler zurück. Ziel: nie einfach durchprobieren können, mehrere Versuche haben Folgen.
- **Klasse und Lehre (Vorbild Metin2):** Erst Nah- oder Fernkampf, dann je Klasse eine von zwei **Lehren**: **A Technik** (Waffe und Können; Fernkampf z. B. Bogen → Armbrust → Gewehr) oder **B Glaube** (früh Ahnen, Rituale, Kriegsbemalung, Kräutergift; je Epoche stärker, in Epoche 10 echte Magie, Himmel/Hölle). Jede Lehre hat genau 3 Fertigkeiten und 1 Ultimate. Die einzelnen Fertigkeiten werden noch gefeilt.
- **Wechsel** von Klasse oder Lehre: möglich, aber richtig teuer und schmerzhaft (u. a. Vermächtnis), alle Fertigkeiten müssen neu gelernt werden. Genaue Kosten im Balancing.
- **Merken (Spieler):** ein **Level-System für den Helden** (Erfahrung aus Wellen); wie es sich in Baum und Lehren einfügt, ist noch offen.

## 3. Regeln für jede Phase

### Leitlinien für alle Inhalte
- **Freie Entscheidungen, unterschiedliche Spiele:** Es gibt keinen stur vorgegebenen Weg. Jede Phase baut echte Wahlen ein, die sichtbar etwas verändern (Berufswege, Werkzeugwahl, Energie-Verteilung, Turm-Spezialisierung, Licht/Schatten, KI schnell oder sicher …). Umsetzung **regelbasiert in den Daten**, keine KI zur Laufzeit. Jede Phase nennt in `PROGRESS.md` ihre neuen Entscheidungen; die Sim prüft mit zwei unterschiedlich gewichteten Bots, dass beide Wege spielbar sind.
- **Factorio-Anteil:** Neue Güter folgen PK: Rezepte mit Mengen, Nebenprodukte, Verknüpfungen über Bäume, alte Rohstoffe bleiben bis zum Ende wichtig (PK Anhang A). Jedes Gut hat in seiner Epoche **mindestens 3 Abnehmer**.
- **Level n = n Ressourcen:** Level 1 kostet 1 Ressource, Level 5 kostet 5 verschiedene, die zusätzlichen möglichst aus **anderen Ästen** (PK 0.6). Level 4/5 können dadurch erst in späteren Epochen möglich sein.
- **Systeme dort, wo sie historisch hingehören** (PK 0.0): Die erste Epoche ist die einfachste, die letzte die umfangreichste.
- **Muster aus `VERFLECHTUNG.md`** gelten weiter (Hürden, Forschung als Schlüssel, Verschleiß, Querverbindungen, Bedarfsmatrix, kein Kreis im Hürden-Graph). Wo `VERFLECHTUNG.md` und dieser Plan sich widersprechen (z. B. Kostenleiter), gilt dieser Plan.
- **Tempo:**
  - Stillstand: In den ersten 30 min höchstens 2–3 min ohne bezahlbaren Kauf, danach höchstens 5 min. Wartezeit mit sinnvoller Beschäftigung zählt nicht.
  - **Jede Minute etwas Neues** (DE): In der ersten Stunde vergeht keine Minute ohne neuen Knoten, Level-Up, neues Gut oder neue Beförderung (die Sim misst „längste Strecke ohne Neuigkeit“).
  - Keine Zielzeiten. Das Spiel darf mehrere hundert Stunden dauern, die Länge kommt aus Verflechtung, nicht aus Warten. Ab Phase 3.6 kommen bewusst Bauzeiten dazu (2.8); ein laufender Bau zählt nicht als Stillstand.
- **Frühe Rohstoffe:** In jeder Inhalts-Phase (4–6, 10–13) und in Phase 14 prüft die Sim, ob der Bedarf an frühen Rohstoffen (Holz, Schilf) gegen die Versorgung aufgeht (Spieltest 0.8.0).
- **Stufen und Einheiten als eigene Knoten** (2.8): Jede neue Stufe und jede neue Einheit wird als neuer Knoten im Ring ihrer Epoche an ihren Vorgänger gehängt.
- **Waffen nur für Kampf** (2.8): Waffen und Kampfausrüstung nie als Kosten oder Verschleiß außerhalb von Truppen, Held, Türmen, Miliz und Militärgebäuden.

### Ablauf
Der Ablauf jeder Phase (Lesen, Analysieren, Umsetzen, Prüfen, Karte, Doku, Commit/Push, kurze Antwort) und die festen Arbeitsregeln stehen an **einer** Stelle: `CLAUDE.md`, Abschnitte 3 und 4. Ergänzend gilt in **jeder Inhalts-Phase (4–6, 10–13) und in Phase 14:** Die Sim prüft, ob der Bedarf an frühen Rohstoffen (Holz, Schilf) gegen die Versorgung aufgeht.

## 4. Phasen

### Phase 0 – Design zusammenführen (nur Dokumente, kein Code)
1. `SPIELDESIGN.md` neu schreiben als vollständige Quelle für Runde 3: 10 Epochen, alle Systeme aus DE, PK und AS, die Entscheidungen aus Abschnitt 2, die Zuordnung aus 2.3 als feste Tabelle (jeder heutige Knoten und jedes Gut mit neuer Epoche). Bisher Umgesetztes behalten, Abgelöstes als [VERALTET] markieren, Kommendes mit [GEPLANT: Phase N].
2. `docs/REZEPTE.md` anlegen: eine Tabelle aller Güter der Epochen 1–4 mit Herkunft (Rezept oder Abbau), Inputs, Outputs, Nebenprodukt, Beruf, Epoche, Energie, Verderb und Abnehmern (mindestens 3). Lücken in PK sinnvoll füllen (z. B. Abnehmer für Rinde in Epoche 1) und markieren. Daraus wird in Phase 2–6 `src/data/` gebaut.
3. `VERFLECHTUNG.md` anpassen: Kostenleiter auf „Level n = n Ressourcen“, Verschleiß 25 %, Epochen-Nummern auf 10, Schlüsselgüter je Epoche nach PK.
4. `CLAUDE.md` anpassen: 10 Epochen, Verweis auf diesen Plan und die drei Dokumente, Meilenstein-Liste als „Runde 1 erledigt“ kennzeichnen.
5. Alle Entscheidungen aus Abschnitt 2 in `ENTSCHEIDUNGEN.md`.
6. Prüfen: `npm test` und Build laufen unverändert (kein Code geändert). Commit und Push.

### Phase 0b – Antworten einarbeiten und Rezepte für Epoche 5–10 (nur Dokumente, kein Code)
1. Die Antworten aus 2.7 in `SPIELDESIGN.md` (Berufsbaum, Meisterberufe, Türme, Wald, Weihe, Tribut), `ENTSCHEIDUNGEN.md` und `PROGRESS.md` eintragen.
2. `docs/REZEPTE.md` um die Epochen 5–10 erweitern, im selben Format wie Epoche 1–4: alle Güter aus PK mit Herkunft, Gebäude, Beruf, Inputs, Output, Nebenprodukt, Energie, Verderb und mindestens 3 Abnehmern in der eigenen Epoche. Lücken in PK sinnvoll füllen (z. B. Kalk, Kies, Mist, Pergament, Armbrust, Pike, Panzer, Engel) und als **ergänzt** markieren. Ab Epoche 4 blockieren Nebenprodukte, deshalb brauchen auch sie dort schon Abnehmer.
3. Die Phasen 10–13 bauen danach aus `docs/REZEPTE.md`, nicht mehr direkt aus PK.
4. Prüfen: `npm test` und Build laufen unverändert (kein Code geändert). Commit und Push.

### Phase 1 – Gerüst: 10 Epochen, Rezept-Engine, neue Grundregeln
- **10 Epochen** in `src/data/ages.ts` (Namen, Farben, Ringe, Doktrinen je Epoche, Offline-Tabelle, Stufen-Sperren); bestehende Inhalte nach 2.3 umhängen; 3D-Karte und Baum mit 10 Ringen; Epoche 10 (Magie und Glaube) als leere, gesperrte Epoche.
- **Rezept-Engine mit Puffer je Gebäude** (15 % der Lagergrenze, 2.4): Rezepte als Daten (Gebäude, Inputs mit Mengen, Outputs inkl. Nebenprodukte, Zykluszeit, Epoche, Energiebedarf, Beruf), PK Anhang C. Ein Gebäude ohne vollständige Inputs steht still, voller Output-Lager stoppt (2.4). Bestehende Ketten (Holz, Stein, Schilf, Waffen, Werkzeuge, Bronze …) laufen über dieselbe Engine; Auslastung, Reserve, Engpass-Zeile, Rohstoff-Blatt funktionieren wie bisher.
- **Nebenprodukte** mit Schalter „blockiert ab Epoche“ (Daten), vorerst nur Zusatzertrag.
- **Level n = n Ressourcen** als Regel und Test (ersetzt die heutigen Leitern; die Zusatzgüter ab Level 2 aus anderen Ästen).
- **Verschleiß** ohne Werkzeug 25 %.
- **Spielstand-Schnitt** (2.1): neue Version, alter Stand wird nicht geladen; Startbildschirm erklärt den Umbau und bietet „Alten Stand sichern“ an. Ein Test prüft, dass ein alter Stand sauber abgelehnt wird und nichts abstürzt.
- Sim und Bot auf 10 Epochen umstellen. Messgröße „längste Strecke ohne Neuigkeit“ neu.

### Phase 1.5 – 3D-Karte: Bebauungsplan für alle 10 Epochen und Versteck (Spieler, 04.12.)
Ziel: Die Karte wird **einmal** für das ganze Spiel geplant, damit spätere Phasen nur noch Modelle auf schon reservierte Plätze setzen und die Aufteilung nie wieder umgebaut werden muss.
1. **Bebauungsplan** aus `docs/REZEPTE.md` (Epoche 1–10): jedes Gebäude, jede Abbauzone, jedes Lager, jedes Militär-, Glaubens- und Magiegebäude bekommt einen **festen Platz mit fester ID** (Ring Kern/Stadt/Ring, Winkel, Radius, Epoche, Knoten). **Sektoren je Kette** (Zone im äußeren Ring, Verarbeitung im selben Winkel in der Stadt), **Reserveplätze** in jedem Sektor. Festgehalten als Tabelle in `docs/KARTE.md` und als Daten in `src/data/map.ts`. Gebäude, deren Knoten es noch nicht gibt, tragen eine geplante Knoten-ID.
2. **Feste Landschaft:** Fluss mit begrenzten **Fluss-Knoten** (Wasserräder, Epoche 4), Wald (schrumpft sichtbar ohne Förster), Berge/Hänge für Minen, **Ley-Knoten** (Epoche 10), Ufer für Schilf und Fischer, Straßenachsen (Logistik ab Epoche 4, Bahn ab 7).
3. **Versteck:** Nichts ist zu sehen, bis der Knoten **freigeschaltet** ist (nicht schon bei „sichtbar/???“). Freigeschaltet, aber nicht gebaut = Baustelle; gebaut = Modell; Upgrades sieht man am Modell (Größe/Details je Level, Material/Form je Stufe).
4. **Türme einzeln:** Jeder Turmplatz ist unsichtbar, bis genau dieser Turm freigeschaltet ist; Turm 1, dann 1 + 2 usw. in der festen Reihenfolge (Wellenseite, gegenüber, Seiten, Diagonalen). Level, Stufe und später die Spezialisierung sieht man am Modell.
5. **Mauern 1–3** (1 = innen): jede unsichtbar, bis sie freigeschaltet ist; dann mit dem Material ihrer Stufe (Palisade → Stein → … → Stahl/Kraftfeld), Upgrades sichtbar.
6. **Bedienung:** nur der aktuelle Spielstand, die Vorschau-Modi je Epoche entfallen. Ein Tipp auf einen Platz springt zum Knoten im Skillbaum (und zurück zur Karte).
7. **Modelle:** fertig für alles, was es bis Epoche 2 gibt (Urzeit: Lagerfeuer, Jagdgrund, Sammelplatz, Holzfällerplatz, Werkplatz, Steinsammler, Schilf, Palisade …). Spätere Plätze sind reserviert und bekommen ihr Modell in der Phase, die das Gebäude einführt; bis dahin ein schlichter Platzhalter, der aber erst nach Freischaltung erscheint.
8. **Tests:** IDs eindeutig und stabil; jedes Gebäude aus `docs/REZEPTE.md` und jeder vorhandene Knoten mit Ort hat einen Platz; keine Überlappung; Versteck-Regeln (nicht freigeschaltet = unsichtbar, Turm n nur mit Freischaltung, Mauer-Material je Stufe); Tipp → Knoten. Bildschirmfotos (Kern, Stadt, Ring; früher und später Spielstand), Leistung auf schwachem Handy.

**Regel für alle späteren Phasen:** Neue Gebäude kommen nur auf die in Phase 1.5 reservierten Plätze, mit eigenem Modell. Die Aufteilung der Karte wird nicht umgebaut; fehlt ein Platz, wird ein Reserveplatz des Sektors genutzt und in `docs/KARTE.md` eingetragen.

### Phase 2 – Urzeit neu (Epoche 1)
- Start mit **Jäger, Sammler, Holzfäller** nach PK Epoche 1: Fleisch + Fell + Knochen, Beeren, Fasern, Feuerstein (selten), Holz + Rinde; Lagerfeuer (Seil aus 3 Fasern, gebratenes Fleisch), Werkplatz (Steinwerkzeuge, Knochenspeer), Steinsammler, Schilf. Kreislauf Jäger ↔ Knochenspeer, Feuerstein-Knappheit (Werkzeug oder Speer), Seil als Engpass.
- **Wald-Knoten** schrumpft langsam, solange es keinen Förster gibt. Ein kleinerer Wald bremst Jäger und Sammler in der Urzeit höchstens um 25 %, ab Epoche 2 voll (2.7).
- **Nahrung als Mischform** (2.2) mit Sorten, Nährwert, Summe in der Leiste und Reihenfolge „was zuerst essen“. Noch kein Verderb.
- Forschungen der Urzeit (PK: Vorratsgruben 1, Feuer machen, Werkzeugbau, Fallen; dazu das heutige Urwissen, soweit es passt).
- **Erste Verteidigung:** Held + Palisade (Holz + Seil); Wellen der Urzeit nach AS B.7 (eine Klasse pro Welle, keine Rüstung).
- **Bewohnerwachstum deutlich langsamer** (DE), Offline-Bremse (2.4).
- **Langsamer Start, aber jede Minute etwas Neues:** Drehbuch für die ersten 30 min (welcher Knoten wann erscheint) in `PROGRESS.md`, mit Sim-Nachweis.
- **3D-Karte:** Urzeit-Gebäude auf ihre in Phase 1.5 reservierten Plätze setzen (Regel aus Phase 1.5).

### Phase 2.4 – Aufräumen ✅ (0.8.1)
Kein geändertes Spielverhalten. `src/engine/game.ts` in thematische Module unter `src/engine/game/` aufgeteilt, `src/ui/sheets.tsx` und `src/ui/views.tsx` je Blatt bzw. Ebene in `src/ui/sheets/` und `src/ui/views/`; Sim-Ausgabe vorher/nachher identisch. `CLAUDE.md` ist die einzige Arbeitsanweisung (Landkarte, Ablauf in 8 Schritten, feste Regeln). Spieltest 0.8.0 als Abschnitt 2.8 und neue Phasen eingetragen; Notizen und Bilder liegen in `docs/spieltest-0.8.0/`.

### Phase 2.5 – Hotfix ✅ (0.8.2)
- **Wellenzähler:** Die Stat `waves.won` wird nie erhöht. Davon hängen ab: die Mission „drei Wellen“ (0/3), Auto-Wellen ab 5 (`defense.ts`), ein Verteidigungsknoten ab 10, eine Heureka bei 25. Richtig zählen (Bestwert oder bei jedem Sieg), mit Migration aus `waves.best`.
- **„(Querverbindung)“** ersetzen durch eine kurze Notiz wie „Jäger gestärkt +3 %“ (Spielerwunsch, Bild 10). Ist der Zielknoten noch unbekannt, steht dort nichts statt „??? +3 %“. Auch die Zeile „Querverbindung“ im Knoten-Blatt umbenennen.
- **Nichts zappelt:** Rohstoff-Kacheln mit fester Breite und gleich breiten Ziffern; fester Platz für Engpass-/Status-Banner in den Produktionskarten (Bild 11); die „+1“-Zahlen überlappen den Titel nicht.
- **Nur den nächsten Schritt zeigen:** „???“-Knoten, Kategorien, Reiche und Gilden höchstens eine Epoche voraus. Gilden „Sobald Dampfmaschine/Chipfabrik …“ ausblenden (Bild 7); Schreiber (E3) nicht schon in E1 (Bild 5). Das Vermächtnis-Reich steht heute auf Ring 1 und wird ab E3 angedeutet: in den Ring seiner Epoche (Bild 12).
- Doppelte Bedingung „Zeitalter: Bronzezeit“ (aus Freischaltung und Ring) nur einmal zeigen (Bild 5).
- **Fähigkeiten** nur während einer laufenden Welle (`activateAbility`); Abklingzeiten grob anheben.
- **Heldenbegriffe je Klasse:** Fernkampf „Schuss / Schussgeschwindigkeit / Reichweite“, ohne Klasse „Angriff / Geschwindigkeit / Reichweite“, Nahkampf darf „Schlag …“ bleiben.
- **Langhaus → Rathaus** (Name, Mission, Karte; 2.8).
- **Lager kappen:** Bestände stehen über der Grenze (Kohle 3,01k / 2,63k, Bild 1; im Rauchtest 0.8.1 auch Holz 83 / 70); Ursache finden.
- **Waffen nur für Kampf** (2.8): Pfeile und Schwerter aus `balance.ts` `levelFill.perAge` entfernen; Jagdspeer für den Jäger (Verschleiß); Gilde Waffenmacher, Aufstiegs-Tribut E1→E2 (Knochenspeer) und Fischer Stufe II (Pfeile) umstellen. Dazu eine Prüfung in `validate.ts`, die Waffen bei anderen Abnehmern meldet.

### Phase 2.6 – Entrümpelung der Oberfläche ✅ (0.8.3)
- **Wenig Text auf den ersten Blick:** Die Knotenkarte zeigt nur Name, Level, Effekt, Status und Kaufknopf. Beschreibung, „Gebraucht für“ (Bild 1), Lieferkette (Bild 2), Rezeptlisten und Puffer kommen hinter das ? oder einen Button („Produktion“, „Details“).
- Werkstätten mit vielen Rezepten: aufklappbare Gruppen statt Fließtext (Bild 2–4).
- Knoten-Blatt ohne „0 … /min“-Zeilen, nur aktive Rezepte; die Statuszeile „Vorrat reicht – wartet“ bei vollem Puffer prüfen (Bild 3).
- Gesperrtes zeigt „Noch nicht freigeschaltet“; Voraussetzungen hinter einem Button, auch beim Epochenaufstieg (Bild 5, 6).
- Neue **Rohstoff-Leiste** mit festen Gruppen (2.8).
- (Bewohner-Menü und Arbeitsplätze erst in Phase 3.)
- **Bewohnerkosten an den Lagern ausrichten** (Spieltest 0.8.0, Nachtrag 07.12., blockiert den Spieler – zuerst erledigen): `costGrowth` 1,6 macht Bewohner 30 ≈ 8,3 Mio Nahrung, Bewohner 35 ≈ 87 Mio; kein Lager reicht. Neue Regel: Der **letzte Bewohner, den ein Epochenaufstieg verlangt** (`ages.ts`: 7 → E2, 8 → E3, 20 → E4, 35 → E5 …), kostet etwa **80–90 % der Lagergrenze**, die man in dieser Epoche realistisch hat; die Bewohner dazwischen steigen gleichmäßig auf diese Marke zu, Bewohner über der Aufstiegszahl wachsen in Richtung der Marke der nächsten Epoche. Datengetrieben: Anker je Epoche in `balance.ts` (Anteil der Lagergrenze), mehrere Güter je Epoche über `extraCost` (Level n = n Ressourcen), jedes mit eigenem Anker. Test: jeder Bewohner bis zur höchsten erreichbaren Grenze passt in die Lager seiner Epoche, der Aufstiegs-Bewohner kostet mindestens 70 % davon. Ladetest: 29 Bewohner in E4 können bei vollen Lagern wieder Bewohner kaufen. Sim: Dauer des Volllaufens je Epoche melden.
- **Wellen-Tafel entrümpeln** (Bild 17, 18): Auf den ersten Blick nur nächste Welle, Prognose, Start-Knopf, Gegner-Knopf, Mauer-Leben und das letzte Ergebnis in einer Zeile („Welle 60 verloren – 10 % aller Vorräte geplündert“ / „Welle 58 abgewehrt, +6,82 k Ruhm“). Schaden je Verteidiger und die vollständige Beute-/Plünderliste hinter „Details“ (aufklappbar), gruppiert nach den Gruppen der neuen Rohstoff-Leiste. Der richtige Kampfbericht (Schadensarten, Abgeprallt) bleibt Phase 7.

### Phase 2.7 – Baum-Ansicht ✅ (0.8.5)
- **Ebene 3 (Kategorie) wird ein radialer Baum mit Epochenringen** statt einer Liste. Jeder Knoten steht im Ring seiner Epoche (die Daten `ring`/`after` gibt es schon). Verzweigungen und Querverbindungen innerhalb und zwischen den Ringen (Bild 8, 9: Holz → Sägewerk → Plattenwerk, Holz → Köhlerei in Ring 2; Steinbruch in Ring 2). Was heute an der Liste hängt (Flusspfeile, Puffer, Engpass), wandert ins Knoten-Blatt.
- **Anordnung ohne Kreuzungen und Überlappung:** Kinder in der Nähe ihres Elternknotens, Beschriftungen überlappen nicht. Gilt für alle drei Ebenen: im Dorf überlappen Gebäude/Verteidigung/Militär (Bild 12), der Gilden-Baum ist ab Epoche 3 chaotisch.
- Im Dorf stehen die Reiche im Ring ihrer Epoche.
- **Militär:** Einheiten werden eigene Knoten im Epochenring an ihrer Kategorie (Keulenkrieger am Ast Fußtruppen im Ring Urzeit, Speerträger im Ring Jungsteinzeit …), dort direkt levelbar und rekrutierbar (Bild 13 statt der Liste in Bild 14/15).
- Leistung auf dem Handy messen; Bildschirmfotos für Dorf, Gilden und eine Kategorie in Epoche 3, 5 und 9.

### Phase 2.8 – Stufen als eigene Knoten (Spielstand-Neustart) ✅ 0.9.0
- Umsetzung von 2.8 „Stufen als eigene Knoten“ für alle Gebäude, Einheiten (Linien wie in 2.8) und Kategorie-Upgrades.
- In der Phase entscheiden und notieren, ob ein Vorgänger nach dem Nachfolger weiter wirkt bzw. weiter ausgebildet werden kann.
- Einmaliger Neustart des Spielstands erlaubt (2.8); der Startbildschirm erklärt ihn wie in Phase 1.

### Phase 2.9 – Wirtschaft und Lagerung ✅ 0.9.2
- **Herstellung nach Wirtschaft** (2.8); Verzweigungen eines Rohstoffs bleiben in Rohstoffe.
- **Lagerung** als Hauptast im Dorf plus Forschungszweig „Lagerung“ je Material (2.8).
- **Baukosten passend zum Gebäude und seiner Stufe:** Kaserne auch Stein, spätere Stufen Eisen/Stahl; Schießhaus auch Seile und Spitzen.
- Migration.

### Phase 3 – Berufe und Berufslinien
- Bewohner sammeln Erfahrung in **jeder** Tätigkeit (Level 1–5). Wer in einer Tätigkeit **Level 4** erreicht, hat damit seinen **Hauptberuf**; alle anderen Tätigkeiten gehen danach nur bis Level 3.
- **Beförderung:** höherer Beruf nur mit Level 4 im Vorberuf; der neue Beruf wird Hauptberuf. **Berufsbaum** nach `SPIELDESIGN.md` 9.5 (PK „Berufslinien Epoche 1–10“ mit den Änderungen aus 2.6 und 2.7: Priesterzweig, Parapsychologe, Datenanalyst aus dem Professor) als Daten, mit Verzweigung (1–3 Nachfolger) und Zusammenführung.
- **Freier Jobwechsel:** 3–5 Leute können auf einen Rohstoff gesetzt werden, im fremden Job arbeiten sie langsamer als im spezialisierten.
- **Kein Quereinstieg:** neue Bewohner steigen in Epoche 1–6 immer in Jäger, Sammler oder Holzfäller ein. **Herkunft** (Wurzel; Setzling und Pfropfreis kommen in Phase 11/12) sichtbar an jedem Bewohner, Laufbahn einsehbar, Filter in der Bewohnerliste.
- **Teamjobs** als Engine-Regel (Hauptkraft + Gehilfe, Tempo nach Durchschnitt, einer allein = Stillstand); Inhalte ab Phase 10.
- Gilden-Reich umbauen: Gilden-Level bleibt (für alle Bewohner eines Berufs), dazu der Berufsbaum als radialer Baum.
- Bewohnerkarte, Menü „Bewohner“ und Bot an die neuen Regeln anpassen.
- **Bewohner-Menü** (Spieltest 0.8.0): Beim Antippen eines Bewohners sofort nur die beherrschten Berufe; bekannte, noch nicht erlernte Berufe in einem aufklappbaren Bereich; zukünftige Berufe ganz ausblenden (Bild 7).
- **Arbeitsplatz-Zähler** neben der Bewohnerzahl: Arbeitsplätze besetzt/frei, Arbeitslose. Erklärt auch „0/1 · arbeitet“ (unbesetzt mit 15 %).
- **Wohnhaus ohne Obergrenze:** Platzgewinn je Level steigend (+5, +6, +7 …), flacherer Kostenanstieg; höhere Level brauchen Güter späterer Epochen (Ziegel, Balken, Beton … nach „Level n = n Ressourcen“).
- Den Gilden-/Berufsbaum mit der Anordnung aus Phase 2.7 bauen.
- **Bewohner-Level sichtbar** (Spieltest 0.8.0, Bild 16): Der Spieler dachte, volle Balken müssten „aufleveln“. Heute ist die Fähigkeit eine stetige Kurve bis ×1,8, „Sammler III“ ist die Stufe des Arbeitsplatzes. Neu: Bewohner-Level 1–5 als Zahl, Meister-Markierung bei vollem Balken, Hinweis „kann befördert werden“, Arbeitsplatz-Stufe und Bewohner-Level klar unterscheidbar.
- Die Regel aus Phase 2.6 (der Aufstiegs-Bewohner kostet 80–90 % der Lager seiner Epoche) gilt auch nach dem Umbau von Wohnhaus und Bewohnern weiter.

### Phase 3.5 – Hilfe überall
- An jedem Bereich und Rohstoff steht, woher man ihn bekommt.
- Tippen auf ausgegraute Kosten zeigt die fehlenden Ressourcen und springt zur Quelle.
- Der Inhalt kommt in das ?-Fenster aus Phase 2.6.

### Phase 3.6 – Bauzeiten und Bauarbeiter ✅ 0.9.6
- Bauzeiten, Bauschlange, Bauarbeiter im Rathaus (2.8) mit den Platzhalterwerten aus 2.8. Bauplätze wachsen bis 5 in Epoche 10; die Verteilung über die Epochen entscheidet die Phase.
- Truppen-Ausbildung länger.
- Offline-Regel (2.8): alle Zeitgeber voll, nur Produktion gebremst.
- Sim und Bot: Ein laufender Bau zählt nicht als Stillstand; die Sim meldet die längste Bauzeit je Epoche.

### Phase 4 – Jungsteinzeit (Epoche 2), Forschung und Aufstieg neu ✅ (0.9.7)
- Inhalte nach PK Epoche 2: Feld mit Saatgut-Rücklage, Brunnen/Wasser, Steinbruch, Lehm, Förster (Setzlinge, Wald schrumpft nicht mehr), Köhlerei (Holzkohle + Asche), Gerberei (Leder), Töpferei (Tongefäß → Lager), Brennofen (Ziegel), Steinofen (Fladenbrot); dazu die umgezogenen Knoten aus 2.3 (Sägewerk, Steinmetz, Fischer, Seilerei). Berufe der Epoche 2 aus dem Berufsbaum.
- **Forschung neu:** 1 aktiv + 1 Warteschlange (KI gibt in Epoche 9 einen dritten Platz); **jede Forschung ist levelbar** (z. B. Vorratsgruben 1, 2, 3 …, Baumpflege 1, 2 …), Bonus je Level klein.
- **Aufstieg = Wellenziel + Tribut + Epochen-Meilenstein** (Abschnitt 2.5), nicht alles erforschen nötig. Die heutige Bedingungsliste wird zur Anzeige dieser drei Bedingungen. Epochen, deren System erst in einer späteren Phase kommt, bekommen ihren Meilenstein dann.
- **Überspringen und Nachholen:** Nicht Erforschtes bleibt verfügbar; gesperrte Rezepte zeigen jede Zutat mit Status grün (vorhanden), gelb (erforscht, nicht produziert), rot (fehlt, mit Epoche), ein Tipp springt zum ersten fehlenden Knoten, auch in früheren Epochen.
- **Produktionslinien im Baum:** Linien zwischen verknüpften Knoten auch über Bäume hinweg (z. B. Eisenmine → Schmied → Schwerter → Kaserne), wandernde Punkte, wenn die Kette läuft, rote Linie, wenn etwas fehlt. Ein- und ausblendbar, auf dem Handy flüssig (Leistung messen).
- **Forschungszeiten verlängern** (Spieltest 0.8.0).
- **Herstellungszweige der Epoche 2 in der Wirtschaft** (2.8), z. B. Pfeilwerkstatt / Werkzeugmacher II.
- Neue Einheiten und Stufen als neue Knoten an ihrem Vorgänger (2.8), z. B. Speerträger an den Keulenkrieger.

### Phase 5 – Bronzezeit (Epoche 3), Verderb und Energie
- Inhalte nach PK Epoche 3: Kupfer- und Zinnmine, Schmelze, Gießerei mit Bronze 3 : 1, Bronzewerkzeug (doppelte Haltbarkeit), Bronzespeer, Salzsiederei, Pökelei, Weide mit Ochsen, Flachs → Leinen, Bogen und Pfeile, Plattenwerk (2.3), Schafe/Wolle/Stoff und Hühner/Federn wie heute.
- **Verderb und Konservierung** ab Epoche 3: je Sorte eine Haltbarkeit (Fleisch schnell, Getreide langsam), Salz → Pökelfleisch als erstes Gegenmittel; Anzeige „verdirbt in …“ und Verderb-Verlust im Nahrungs-Blatt. Verdorbenes zählt als Gut (für Epoche 10 vormerken).
- **Energie-System** (PK 0.2a) als Engine-Regel: Gebäude mit Energie-Anschluss laufen ohne Energie mit Grundtempo, mit deutlich schneller; Energiequellen versorgen eine begrenzte Zahl Gebäude; der Spieler verteilt. Erste Quelle: **Ochsen** (Pflug +50 % Ernte, Göpel), die Getreide fressen.
- **Brennstoff als roter Faden** (PK 0.2): Holz → Holzkohle; Gebäude laufen mit dem alten Brennstoff, bis sie per Upgrade umgestellt werden.
- Neue Einheiten und Stufen als neue Knoten an ihrem Vorgänger (2.8): Bogenschützen an den Schleuderer, Späher als Beginn der Reiterei.

### Phase 6 – Eisenzeit/Antike (Epoche 4), Nebenprodukte, Wasserkraft, Logistik
- Inhalte nach PK Epoche 4: Eisenmine, Rennofen, Schmiede (Eisenbarren, Nägel, Eisenwerkzeug), Waffenschmiede (Schwert), Mühle (Mehl + Spreu), Bäckerei (Brot), Räucherei, Wagnerei (Karren), Siederei (Pottasche), Blei und Bleirohr; dazu Gold, Münzen und Marmor aus der heutigen Eisenzeit/Antike, Glaube & Kultur ab hier (mit Glaubenspunkten als Vorbereitung für Epoche 10, 2.6).
- **Nebenprodukte blockieren** ab Epoche 4 (Schlacke, Asche, Spreu); Verwertung: Straßen (Schlacke + Stein), Pottasche, Viehfutter.
- **Wasserkraft:** begrenzte **Fluss-Knoten** im Baum; jedes Wasserrad treibt 2 Gebäude (Mühle, Blasebalg, Sägewerk); der Spieler wählt.
- **Logistik** (2.4): Träger als Bewohner-Tätigkeit, Karren, Straßen; Anzeige je Gebäude „Lieferung x %“.
- Aufklärung erhält ihre ersten Stufen erst in Phase 9; bis dahin bleibt das heutige System.
- Neue Einheiten und Stufen als neue Knoten an ihrem Vorgänger (2.8): Schwertkämpfer an den Speerträger, Reiter an den Späher.

### Phase 6.1 – Hotfix: Speichern und Ladezeit (Spieltest 0.10.0) ✅ (0.10.1)
- **Sofort speichern** nach jeder Handlung, die den Stand ändert (Kauf, Bauauftrag, Abbruch, Ausbildung, Beförderung, Wahl, Wellen-Start); zusätzlich bei `freeze`/`pagehide`/`visibilitychange`. Nachstellen, wie Gebautes verloren geht (z. B. im Rauchtest: kaufen, Seite sofort neu laden), und einen Ladetest dafür schreiben.
- **Offline-Nachrechnung schneller:** Ziel ≤ 1 s für 8 h auf dem Handy (am Mac messen und mit Faktor 4 rechnen). Wege: größere Schritte, wo nichts passiert (bis zum nächsten Ereignis: Bau fertig, Lager voll, Lernstufe), Produktion in einem Stück statt Sekunde für Sekunde, teure Teile des Takts (Entdecken, Arbeitsplätze, Ketten) seltener. Das Ergebnis darf nur wenig vom heutigen abweichen (Test: gleicher Stand, alte und neue Rechnung, Abweichung je Rohstoff klein). Dasselbe für die Rückkehr aus dem Hintergrund (`catchUp`).
- **Ladebildschirm** bei „Weiterspielen“ und bei der Rückkehr: „Dein Dorf hat x h weitergearbeitet …“ mit Fortschrittsbalken; die Rechnung läuft in Stücken, damit die Seite nicht einfriert.
- Messwerte vorher/nachher in `PROGRESS.md`.

### Phase 6.2 – Bedienung (Spieltest 0.10.0) ✅ (0.10.2)
- **Handlung oben** in allen Blättern (Knoten, Militär-Ausbildung, Bau, Gebäude-Upgrade, Forschung, Bewohner): Kaufknopf bzw. Ausbilden/Bauen/Befördern direkt unter Name und Level, Erklärungen und Listen darunter. Auf 360 px ohne Scrollen erreichbar.
- **Abgelöste Stufen ausgrauen** (2.9) in allen Bäumen; antippbar, Blatt zeigt „Abgelöst durch …“ mit Sprung.
- **„Gelagert in“** im ?-Fenster jedes Rohstoffs (Lagergebäude mit Platz und Füllstand), mit Sprung.
- **Bewohner schneller erreichen** (2.9): Zeichen „x befördern“ in der oberen Leiste, öffnet die gefilterte Liste; nach einer Beförderung direkt der nächste Kandidat.
- **Verwundete einzeln:** Liste der Verwundeten (Miliz und Bewohner) mit Namen und Restzeit bis zur Genesung, in der Wellen-Tafel hinter „Details“ und im Miliz-Blatt.

### Phase 6.3 – Beförderungen und Berufe (Spieltest 0.10.0) ✅ (0.10.3)
- **Einhandbedienung (Spieler, 12.12., Nachtrag zu 6.2 – kam nach deren Abschluss):** Tippen auf die Mitte geht in jedem Baum **eine Ebene zurück** (Kategorie → Reich → Dorf, Berufe → Gilden-Reich); nur im Dorf öffnet die Mitte weiter das Dorf-Blatt. Was die Mitte heute öffnet – Kategorie-Übersicht (Vorräte, Engpass, Forschung, Held, Energie, Wohnhaus, Bewohner der Tätigkeit, Wahlen) und die Bewohnerliste der Berufe –, bekommt einen eigenen Knopf unten im Daumenbereich („Übersicht“ bzw. „Bewohner“), mit Punkt, wenn dort etwas wartet (offene Wahl, Forschung frei, Beförderung). Tipp-Hinweis beim ersten Mal.
- **Einheiten befördern** (2.9): Truppen einer alten Stufe lassen sich in die Nachfolger-Einheit befördern (Keulenkrieger → Speerträger → Schwertkämpfer …), mit Ausbildungszeit wie beim Ausbilden (Bauzeiten-Logik), Kosten = Unterschied der Ausrüstung plus etwas Nahrung; Entlassen bleibt möglich. Bot nutzt es.
- **Miliz-Ränge:** Erfahrung aus mitgekämpften Wellen, Ränge mit kleinen Kampfboni, Beförderung durch den Spieler (Ränge und Zahlen in `balance.ts`).
- **Berufe:** prüfen, welche Berufe keine Erfahrung sammeln (Ursache finden, Test je Beruf), und das Lernen deutlich verlangsamen (Level 5 eher am Ende der Epoche, Zahlen in `balance.ts`, Spielstand-Umrechnung wie in 0.9.11/0.9.12).
- **Bewohner zu Arbeitsplätzen** je Epoche in der Sim messen und in `PROGRESS.md` festhalten; nur bei Blockade gleich nachbessern, sonst Phase 14.

### Phase 6.5 – Karte: realistische Grundlage, Tag und Nacht (Gemini baut, Claude prüft; Spieler, 09.12.) ✅ (0.14.4)
**Ziel des Spielers:** Am Ende ein **realistisches Bild** statt Würfeln und Dreiecken – für jedes Gebäude und jedes Objekt ein wirklich schönes 3D-Modell. Die Low-Poly-Proben A–C aus dem ersten Vorschlag (`docs/KARTE-STIL.md`) sind damit nur Zwischenstand; übernommen werden der Fluss-Fix und was zur realistischen Richtung passt.
1. **Vorschlag zuerst:** Gemini recherchiert im Internet, wie ein realistischer Look im Browser auf dem Handy erreichbar ist (PBR-Materialien, Umgebungslicht/HDRI, Gelände mit Texturen, Wasser, Bäume, Schatten, Nebel) und **woher die Modelle kommen**: freie Quellen (z. B. Poly Haven, ambientCG, CC0-Pakete), KI-3D-Generatoren, Kauf-Pakete – je Quelle Lizenz, Kosten, Qualität, wie viel vom Bebauungsplan (alle 10 Epochen) sie abdeckt. Ergebnis in `docs/KARTE-STIL.md` (neuer Abschnitt „Realistisch“), dazu eine **Probe** derselben Kartenstelle mit echten Modellen und Texturen, Fotos bei Tag, Dämmerung und Nacht. Der Spieler entscheidet über Look und Modell-Quelle, erst dann wird gebaut.
2. **Technik für echte Modelle:** glTF-Modelle laden (komprimiert, z. B. Draco/Meshopt, Texturen KTX2), Modelle je Epoche erst bei Bedarf nachladen und vom Offline-Speicher der App behalten; Detailstufen (LOD) und Instanzen für Bäume und Felder; Platzhalter, solange ein Modell fehlt. Jedes Gebäude bekommt seinen Modell-Eintrag in `src/data/map.ts`; Level und Stufe sieht man weiter am Modell (Phase 1.5).
3. **Grundlage im gewählten Look:** Gelände mit Texturen, Fluss mit Wasser, Ufer, Wald (schrumpft weiter sichtbar), Berge, Straßen, Himmel, Licht und Schatten, Kamera.
4. **Tag und Nacht nach der echten Uhrzeit:** Sonnenstand, Dämmerung und Nacht (Licht in Fenstern, Feuer, Laternen) folgen der Uhrzeit des Geräts. **Claude** ergänzt dazu in den Einstellungen bei „Darstellung“ die Wahl **„Nach Tageszeit“** (neuer Standard) neben Automatisch (System), Hell und Dunkel; sie gilt für Oberfläche und Karte (Sonnenauf- und -untergang grob nach Datum, ohne Standortabfrage).
5. **Modelle per lokaler KI (Entscheidung des Spielers, 09.12.):** Der Spieler hat einen Windows-PC mit GeForce RTX 3090 (24 GB). Die Modelle entstehen dort kostenlos: je Gebäude ein Bild aus einem einheitlichen Stil-Prompt (lokales Bild-Modell mit Lizenz für ein veröffentlichtes Spiel), daraus ein texturiertes 3D-Modell mit einem lokalen Bild-zu-3D-Modell (z. B. Microsoft TRELLIS, MIT). Gemini schreibt die Anleitung `docs/KI-MODELLE.md` und die Skripte `scripts/ki-modelle/` (PC: Liste → Bilder → Modelle; Mac: Übernahme ins Projekt, Verkleinern und Komprimieren mit `gltf-transform`). Erst 3 Probe-Gebäude, dann der Rest. Modelle mit unklarer oder regional eingeschränkter Lizenz (z. B. Hunyuan3D: nicht in der EU) sind ausgeschlossen.
6. **Leistung:** flüssig auf einem schwachen Handy, mit Sparmodus (weniger Schatten, niedrigere Detailstufe, kleinere Texturen). Ladegröße: die Grundlage plus die Modelle einer Epoche zusammen höchstens etwa 15 MB, alles Weitere wird nachgeladen.

### Phase 6.5.5 – Karte: Platz nach Gebäudegröße (Claude baut; Spieler, 17.12.) ✅ (0.14.7)
**Ziel des Spielers:** Jedes Gebäude bekommt so viel Platz, wie es braucht, und die Größen stimmen im Verhältnis wie in echt: Ein Dom ist viel größer als Schmiede oder Holzfäller, ein Brunnen viel kleiner als eine Mühle. Heute haben fast alle Plätze dieselbe Größe (Kern 3,5 m, Stadt 3,2 m, Ring 4,5 bzw. 8 m), die Modelle werden darauf eingepasst und wirken eingeengt (Probe 0.14.5/0.14.6: der Dom musste kleiner werden).
1. **Größenklassen je Gebäude** (Fußabdruck-Radius, Richtwerte): winzig 1,5–2 m (Brunnen, Schrein, Lagerfeuer, Ahnenfeuer), klein 3–4 m (Hütte, Wohnhaus, Werkbank, Schmiede), mittel 5–6 m (Mühle, Sägewerk, Lager, Kaserne, Werkstatt), groß 7–9 m (Rathaus, Tempel, Bibliothek, Fabrik, Bahnhof), sehr groß 12–16 m (Dom, Kathedrale, andere Wunder, Hochofen, Werft, Walzwerk); Zonen (Felder, Weiden, Steinbruch, Mine, Holzfällerplatz) nach Fläche. Das Hauptgebäude wächst weiter mit der Epoche. Zahlen und Zuordnung in `src/data/map.ts`, Tabelle in `docs/KARTE.md`.
2. **Neu verteilen:** Platz-IDs, Ringe, Sektoren und Reihenfolge bleiben, Winkel und Radius werden einmalig neu berechnet (Skript, kein Handverschieben), mit Abstand für Höfe und Wege (mind. 2 m zwischen Fußabdrücken). Die Karte wächst dafür nach außen: Ring-Grenzen, Mauern und Turmreihen ziehen mit. Die Wasser-Plätze aus Phase 6.6 Punkt 5 (Werft, Fischer, Schilf am Ufer, Mühlen am Fluss oder Mühlbach) werden dabei gleich richtig gesetzt.
3. **Gelände mitziehen:** Fluss, Ufer, Wald, Berge, Straßen, Wellen-Wege, Kamera (Start-Zoom, größte Entfernung) und Nachladen/LOD an die größere Karte anpassen; Leistung auf dem Handy wie in 6.5.
4. **Modelle:** KI-Modelle, Grundformen und die Probe `?bau=1` füllen den neuen Fußabdruck; die vier Probe-Gebäude (Holzfällerplatz, Schmiede, Dom, Rechenzentrum) in ihrer neuen Größe fotografieren.
5. **Regel ändert sich:** „Plätze werden nie verschoben“ gilt ab jetzt nur noch für die IDs; Lage und Größe ändern sich in dieser Phase einmal (Zeile in `ENTSCHEIDUNGEN.md`, Kommentar in `map.ts`, `docs/KARTE.md`). Spielstand unverändert (die Karte liest nur).

### Phase 6.6 – Karte: Modelle aller fertigen Epochen (Claude baut; Spieler, 22.12.)
**Reihenfolge, Gruppen, Qualität und Stand stehen in `docs/GEBAEUDE-BAU.md`.** Claude baut alle Gebäude selbst, auch Geminis fertige noch einmal (Dom, Kathedrale, Hauptgebäude, Schmiede, Holzfällerplatz und die 17 Urzeit-Gebäude), damit der Stil gleich bleibt. Start mit den 17 Urzeit-Gebäuden, erst auf das Wort des Spielers.
1. **Ein schönes Modell je Gebäude und Objekt**, im einheitlichen Look. **Quelle (Spieler, 17.12. und 22.12.): von Claude im Code gebaut; Maßstab ist die Windmühle, jedes Gebäude mit Nah- und Fernfassung. Die KI-Modelle unter `public/models/ki` bleiben vorerst als Rückfall, `?ki=1`.** Zuerst die Gebäude **der Epochen 1–6** (die schon im Spiel sind, rund 160 Plätze samt Epoche 0 und Türmen). **Gebäude der Epochen 7–10 (Spieler, 17.12.):** baut Claude erst in den Karten-Phasen 11.5 (E7–8), 12.5 (E9) und 13.5 (E10), jeweils direkt nach der Inhalts-Phase, die die Epoche ins Spiel bringt; bis dahin steht der Platzhalter. **Optik je Epoche (Spieler, 17.12.; ersetzt die alte Phase 13.5):** jede Karten-Phase (6.6 für E1–6, 11.5, 12.5, 13.5) baut neben den Gebäuden auch den Look ihrer Epoche mit – Boden, Wege/Straßen (Erde → Pflaster → Asphalt), Beleuchtung (Fackel → Laterne → Strom), ein Aufstieg wie bei Age of Empires, die Zukunft sehr futuristisch.
2. **Level und Stufe sichtbar** (Phase 1.5, Punkt 3), Baustelle für „freigeschaltet, nicht gebaut“. **Stufen-Modelle (Spieler, 15.12.):** Jede Stufe muss ein sichtbares Upgrade der vorherigen sein (Stufe 3 nie schlichter als Stufe 2). Deshalb baut jede Stufe auf dem Modell der Vorstufe auf, und erst nach den Grundmodellen. **Füllstand der Lager** (leer/25/50/75/100 %, `PlacedSlot.fill`, seit 0.14.1): ein Modell je Lager, die Waren je Stufe setzt die Karte als eigene Teile vor den Eingang (wie `fillGoods` in `models.ts`), keine fünf Modelle je Lager.
3. **Leben:** Rauch, Wasserräder, Mühlenflügel, Feuerschein (Tiere: eigene Phase 6.8); nachts Licht in den Fenstern. **Vom Spieler gewünscht (15.12.):** Windmühle mit vier drehenden Gitterflügeln mit Segeltuch (Galerieholländer, Teil `part_windmill_sails` auf der roten Nabe); Feuerturm mit großem, loderndem Feuerball über dem Glutkessel (das Modell hat bewusst keine Flammen); Höllentor mit Nebel, schwarzen Wolken und Blitzen. Feste Flammen, Rauch oder Nebel im Modell gelten als Fehler.
4. Türme und Mauern im neuen Look; Turmplätze, Reihenfolge und Mauer-Regeln bleiben (Ausbau in Phase 8). **Palisadenwall heller (Spieler, 22.12.):** Pfähle, Querbalken und Torrahmen der Urzeit sollen wie aus demselben Holz wirken wie der Holzturm (`src/map3d/bau/holzturm.ts`, Farben `BARK`, `PEELED`, `FRESH`). Den Wall aufhellen, nicht den Turm abdunkeln. Er kommt zum Abschluss der Urzeit (Gruppe 1.6 in `docs/GEBAEUDE-BAU.md`).
5. **Gebäude am Wasser (Spieler, 15.12.: „die Karte muss realistisch aussehen“):** Werft, Fischer und Schilfsammler stehen direkt am Ufer, die Wasserseite zum Fluss gedreht; Steg, Helling und Schilf reichen sichtbar ins Wasser (Ufer und Wasserfläche passen sich an, das Modell steht nicht auf einer Platte im Wasser). Gebäude mit Wasserrad-Anbau (Mühle, Walkmühle, Hammerwerk, Papiermühle, Hochofen) liegen am Fluss oder an einem eigenen Mühlbach, der vom Fluss abzweigt; das Rad dreht im Wasser. Die Plätze liegen seit 6.5.5 richtig; Ufer, Mühlbach und Wasser baut Claude nach den Grundmodellen.
6. **Danach gilt für jede Inhalts-Phase (7–13):** neue Gebäude bekommen ihr Modell aus derselben Quelle; fehlt eines, steht bis dahin der Platzhalter und es kommt auf die Liste in `docs/KARTE.md`.
7. **Aufwendige Gebäude:** Hauptgebäude (je Stufe mit ihrer Epoche), Kathedrale (mit Epoche 5) und Dom (mit Epoche 6) sind eigene Gruppen; Beschreibungen in `docs/prompts-aufwendig/`.

### Phase 6.7 – Karte: Bedienung und Stimmung (Claude baut; Spieler, 22.12.)
1. **Antippen:** sichtbare Auswahl (Umriss/Hervorhebung), kurzes Namensschild, dann Sprung zum Knoten wie bisher; Tippziele ≥ 44 px auch bei weitem Zoom.
2. **Was läuft, sieht man:** Gebäude, die stehen (Engpass, Nebenprodukt voll, keine Arbeiter), zeigen ein kleines Zeichen. **Tempo (Spieler, 23.12.):** Der Ablauf eines Gebäudes läuft so schnell, wie es besetzt ist: voll besetzt normal, ohne Arbeiter sehr langsam (im Spiel leisten leere Plätze meist 15 %). Eine gemeinsame Lösung in der Karte, nicht je Gebäude. Träger und Karren auf den Straßen kommen in Phase 6.9 (Menschen). Die Karte **liest** nur aus dem Spiel und ändert nichts daran.
3. **Wetter** (Regen, Nebel, Schnee nach Jahreszeit), wenn die Leistung es hergibt, abschaltbar.
4. Fotos früher, mittlerer und später Spielstand, Tag und Nacht; Leistung wie in 6.5.

### Phase 6.8 – Karte: Tiere (Claude baut, erst Probe; Spieler, 22.12.)
**Probe zuerst (Spieler, 22.12.):** Vor allen anderen Tieren und Menschen baut Claude eine Kuh und einen Arbeiter, beide bewegt, als Ansicht zum Drehen. Gefallen sie dem Spieler, baut Claude 6.8 und 6.9. Sonst baut Gemini dieselben zwei zum Vergleich, und der Spieler entscheidet.
**Reihenfolge (17.12.):** 6.6 → 6.7 → 6.8 Tiere → 6.9 Menschen → 6.10 Held-Regeln → 6.11 Selbst kämpfen → Phase 11. Begründung: Tiere und Menschen brauchen die fertigen Gebäude (wo sie stehen und arbeiten) und den fertigen Look; die Karte wird in einem Zug fertig, die Inhalts-Phasen 11–13 bringen danach nur noch ihre neuen Lebewesen mit (Regel wie 6.6 Punkt 6).
1. **Im Code gebaut** wie die Gebäude (Baukasten `src/map3d/bau/`, gleicher Look), keine KI-GLBs. Die zehn Tiere der Grafik-Liste (`docs/GRAFIK-LISTE-GEMINI.md` Abschnitt 9): Hirsch, Wildschwein (Jäger), Fische (Fischer), Ziege, Schaf, Huhn, Schwein, Kuh, Ochse, Pferd. Greif (E10) und Spürhund kommen mit ihrer Phase.
2. **Verhalten:** grasen, ein Stück laufen, sich drehen, ruhen; Hirsche ziehen am Waldrand, Fische springen ab und zu. Ochsen ziehen sichtbar am Pflug/Göpel, wenn das Gebäude Energie bekommt.
3. **Zahl nach Spielstand:** Wie viele Tiere eine Weide zeigt, folgt Level und Stufe (mehr Level = mehr Tiere); Baustelle und gesperrte Plätze ohne Tiere. Die Karte liest nur aus dem Spiel.
4. **Handy:** je Tierart ein Modell, alle Tiere einer Art in einem Zeichenaufruf (Instanzen); bewegt wird nur, was nahe an der Kamera ist; feste Obergrenze, im Sparmodus weniger und ohne Bewegung in der Ferne. Für First Person später eine Nah-Fassung mit Gelenken (nicht in dieser Phase). Tiere späterer Epochen (Greif, Spürhund) kommen mit den Karten-Phasen ihrer Epoche.
5. Fotos Tag und Nacht, nah und weit; Leistung wie in 6.5.

### Phase 6.9 – Karte: Menschen (Claude baut, nach der Probe aus 6.8; Spieler, 22.12.)
1. **Ein Baukasten-Körper** (Mann/Frau) mit Kleidung je Epoche (erst E1–6; Kleidung E7–10 kommt in 11.5, 12.5 und 13.5) und Werkzeug/Requisite je Beruf (Axt, Hammer, Korb, Schaufel …; Liste in `docs/GRAFIK-LISTE-GEMINI.md` Abschnitt 8). Roboter und Golem-Arbeiter kommen in 12.5 bzw. 13.5.
2. **Arbeiter am Gebäude:** je besetztem Arbeitsplatz eine Figur, die am Gebäude arbeitet (hacken, hämmern, tragen); leere Arbeitsplätze bleiben leer – man sieht, wo Leute fehlen. **Wo sie stehen (Spieler, 23.12.):** an den vorgemerkten Arbeitsplätzen der Gebäude (Regel in `docs/GEBAEUDE-BAU.md`, „Arbeitsplätze vormerken“). Zu Beginn dieser Phase bekommen auch die früher gebauten Gebäude ihre Plätze. Sind mehr Leute eingeteilt als Plätze vorgemerkt, zeigt die Karte nur die vorgemerkten.
3. **Bewohner im Dorf:** ein Teil der Bewohner läuft zwischen Wohnhaus, Arbeit und Dorfmitte; nachts weniger, mit Fackel/Laterne je Epoche.
4. **Träger und Karren** (aus 6.7 hierher verschoben) fahren auf den Straßen, sobald Logistik läuft; Bauarbeiter stehen an Baustellen.
5. **Soldaten und Gegner:** Die Kegel-Figuren der Wellen nutzen den neuen Körper (Gegner in Feindfarben); der Ablauf der Wellen bleibt bei Claude (Phase 8).
6. **Handy:** wie 6.8 (Instanzen, Bewegung nur nahe der Kamera, Obergrenze etwa 40 Menschen, Sparmodus weniger). Die Karte liest nur aus dem Spiel.
7. Fotos früher, mittlerer und später Spielstand, Tag und Nacht.

### Phase 6.10 – Held: Lehren, Fertigkeiten, Verwundung (Claude; Spieler, 17.12.)
Regeln aus 2.10, die auch ohne Selbstkämpfen gelten. Nur Engine, Daten und Oberfläche, keine Karte.
1. **Klasse und Lehre:** nach der Klassenwahl (Nah-/Fernkampf) die Wahl der Lehre **Technik** oder **Glaube**. Das ergibt **vier getrennte Lehren mit jeweils eigenen Fertigkeiten** (keine teilt Fertigkeiten mit einer anderen): Nahkampf-Technik (z. B. Ansturm, Wirbelwind), Nahkampf-Glaube (z. B. Kriegsbemalung, Ahnenschutz), Fernkampf-Technik (z. B. Pfeilhagel, Giftpfeil), Fernkampf-Glaube (z. B. Geisterfalke, Fluch). Jede Lehre hat genau **3 Fertigkeiten und 1 Ultimate**; die heutigen 4 Fertigkeiten und 3 Ultimates je Klasse werden darauf verteilt oder zu Verbesserungen der vier (Migration, Level bleiben so weit wie möglich). Glaubens-Fertigkeiten wachsen je Epoche und werden in Epoche 10 zu echter Magie (Anschluss an Licht/Schatten/Bann aus Phase 13). Liste der 16 Fertigkeiten vorab dem Spieler zeigen (er will daran feilen).
2. **Wechsel** von Klasse oder Lehre: sehr teuer (u. a. Vermächtnis), alle Fertigkeiten der alten Lehre verfallen und müssen neu gelernt werden. Zahlen in `balance.ts`.
3. **Verwundung:** Fällt der Held, ist er nach der Welle **verwundet** (Zeit nach Zahl der Fehlversuche an derselben Welle: 5 min, 20 min, 1 h als Startwerte); das Krankenhaus kann sie verkürzen. **Solange er verwundet ist, startet keine Welle** (auch nicht die Wachglocke/Auto-Wellen); Anzeige mit Restzeit. Beim 4. Fehlversuch fällt das Dorf **5 Wellen zurück** (Startwert, 5–10). Ein Sieg setzt den Zähler zurück. Offline gilt dasselbe.
4. **Bonus fürs Selbstkämpfen vorbereiten:** Kampfbericht merkt, ob selbst gekämpft wurde; Beute-Faktor und Held-Erfahrung als Zahlen in `balance.ts` (wirksam ab 6.11).
5. Bot und Sim: der Bot wählt beide Lehren (zwei Bots), kämpft nie selbst; die Stillstand-Regel muss mit Verwundung und Rückfall halten.
6. Spielstand-Version + Migration + Ladetest.

### Phase 6.11 – Selbst kämpfen auf der Karte (Claude baut alles; Spieler, 22.12.)
Braucht die Körper aus 6.9 und die Regeln aus 6.10.
1. **Engine (Claude):** Die Kampfsimulation bekommt eine **Position für Held und Truppen-Sammelpunkt** auf der Karte (Gegner haben heute schon Richtung und Abstand). Im Selbstkampf ersetzt die Eingabe des Spielers nur das Verhalten des Helden (laufen, Ziel, Fertigkeiten); alles andere rechnet dieselbe Simulation wie der Automat, deterministisch und ohne Browser testbar. Der Sammelpunkt verschiebt, an welcher Seite die Truppen kämpfen. **Bonus** bei Sieg im Selbstkampf: mehr Beute und Held-Erfahrung (6.10 Punkt 4).
2. **Karte:** Held-Figur mit Waffe je Klasse/Lehre, Gegner und Truppen als Körper aus 6.9 mit einfachen Kampf-Animationen (laufen, schlagen, schießen, fallen), Treffer-Effekte je Schadensart, Fertigkeiten-Effekte.
3. **Kamera:** Third Person hinter dem Helden, Knopf für First Person (Augenhöhe, Nah-Fassung der Modelle wo vorhanden); nach Wellenende zurück in die Draufsicht.
4. **Bedienung (Claude, Oberfläche):** schwebender Joystick links, rechts Angriff (Auto-Ziel) und 4 Fertigkeiten-Knöpfe (3 + Ultimate) mit Abklingzeit, Wischen rechts dreht die Kamera, Tipp auf den Boden in der Draufsicht setzt den Sammelpunkt. Tippziele ≥ 44 px, Hoch- und Querformat.
5. **Anzeige:** Lebensbalken über Gegnern, fliegende Schadenszahlen (gelb kritisch, grau abgeprallt), eigenes Leben; abschaltbar in den Einstellungen.
6. Fällt der Held: Kamera geht in die Draufsicht, Rest der Welle automatisch, danach Verwundung nach 6.10.
7. **Handy:** flüssig auf einem schwachen Handy (Obergrenze sichtbarer Kämpfer, Sparmodus); Fotos Third und First Person, Tag und Nacht.
8. Offen, vorher mit dem Spieler klären: Level-System des Helden (Erfahrung) und die genauen Fertigkeiten der vier Lehren.

**Wer baut (Spieler, 22.12.):** Claude baut auch 6.7, 6.8, 6.9 und den Karten-Teil von 6.11. Bei Tieren und Menschen entscheidet die Probe zu Beginn von 6.8.

**Grenzen für alle Karten-Phasen (6.6–6.9, 11.5, 12.5, 13.5):** Geändert werden nur `src/map3d/`, Modell-Dateien unter `public/models/`, das Feld `model` in `src/data/map.ts` und der Typ `MapModel`, die zugehörigen Tests, `docs/KARTE.md`, `docs/KARTE-STIL.md`, `docs/GEBAEUDE-BAU.md` und die Karten-Szenarien in `scripts/shots.ts`; neue npm-Pakete nur mit Begründung. Nie: Engine, Spielstand, Balancing, Knoten, Plätze (IDs, Winkel, Radius, Größe), Versteck-Regeln, „Tipp springt zum Knoten“. **Lizenzen:** nur Modelle und Texturen, die das Spiel auch veröffentlicht (Web, später App) nutzen darf; Quelle und Lizenz je Datei in `docs/KARTE-STIL.md`. Kostenpflichtiges kauft nur der Spieler selbst.

### Phase 7 – Kampf: Schadensarten, Rüstungen, Konter
- **Schadensarten** (AS B.1) und **Rüstungsarten als Tabelle** (AS B.2) in `src/data/combat.ts`, Schadensformel nach AS B.6 (Mindestschaden 1, Immunität = 0).
- **Gegner** mit Klasse (Fußvolk, Lanzenträger, Reiter, Fernkämpfer, Belagerung, Flieger), Rüstungsart und Eigenschaften (Schild, feuerfest, getarnt, Regeneration, Schwarm, Zerfall …), freigeschaltet nach Epoche. Immun-Gegner nie allein.
- **Eigene Einheiten** nach AS B.3 (Tabelle je Epoche) mit Konter-Dreieck und Bonusschaden; Konter-Einheiten billig, aber einseitig. Die heutigen Einheiten werden darauf abgebildet.
- **Wellen-Aufbau** nach AS B.7 je Epoche, flacheres Wachstum je Welle, mindestens ein neuer Gegnertyp je Epoche, Auswahl je Welle (2.4); ab Epoche 6 jede fünfte Welle eine „Prüfung“ für eine Lücke.
- **Verschleiß im Militär** (PK 0.3): Nach jeder Welle geht ein Teil der Waffen und Rüstungen kaputt und muss ersetzt werden; laufender Bedarf nach PK Anhang B (Nahrung nur während Wellen, 2.2).
- Konter-Hinweise sind **nicht** sichtbar (AS: der Spieler soll lernen); nur der Kampfbericht nach der Welle zeigt Schaden je Schadensart und was abgeprallt ist.
- **Option zum Sofort-Auswerten oder doppelten Tempo** bei Wellen (Spieltest 0.8.0).
- Neue und umgebaute Einheiten als neue Knoten an ihrem Vorgänger (2.8).

### Phase 8 – Festung und Türme
- **Drei Ringe** (Kern, Stadt, Ring) mit Tabs im Verteidigungsbaum, **Turmplätze** 8/12/16 mit festen Platz-IDs, Mauer-Reihenfolge wie in Runde 2 (archivierter Plan, Phase 7), Einträge in der 3D-Karte.
- **Turmtypen nach AS B.4** je Epoche (Palisade mit Speerstellung, Schleuderturm, Bogenturm mit Upgrade „Langbögen“ ab Epoche 5, Ballista, Pechnase, **Trebuchet-Turm** (bleibt, 2.7), Torwache, Kanone, MG, Mörser, Flak, Elektro, Laser, Drohnenhangar), dazu **Unterstützungstürme** (Tarnerkennung, Rüstungsbrecher, Frost, Radar).
- **Spezialisierung je einzelnem Turm** ab Level 3 (zwei, ab Level 5 drei Wahlen nach AS B.5), bezahlt mit Gütern aus den Ketten. Munition als echte Güter mit Verbrauch je Welle.
- **Schaden und Reparatur** (Runde 2, Phase 8): Gegner beschädigen Mauern, Türme, Gebäude, Zonen; Reparatur ≈ 30 % der Baukosten mit Zeit. Richtung: Epoche 1–2 eine Seite, ab Epoche 3 alle Seiten.
- Die bestehenden 9 Turmtypen und ihre Spezialisierungen werden umgewidmet (Spielstand-Migration).
- **Eigener Wellen-Knopf auf der Karte** und Zuschauen in der Kartenoptik (Spieltest 0.8.0).

### Phase 9 – Aufklärung in Stufen und Held
- **Aufklärung nach DE** (Stufen 0–10, je Stufe eine levelbare Forschung mit laufender Versorgung; Ausfall senkt die Stufe). Bis Stufe 6 nur **Schätzungen** (echte Welle innerhalb der Spanne, Typ-Angaben bis 10 % daneben), höheres Level macht die Spanne enger, getarnte Gegner erst ab Stufe 7. **Ersetzt** Spähtrupp/Kundschafter/Kriegsrat (Migration: Level werden auf Stufen umgerechnet). Ohne Aufklärung bleibt es bei „Eine Welle kommt.“
- **Held** nach AS B.9: Nahkampf blockiert wie eine Torwache und hat Bonus gegen Fernkämpfer und Belagerung; Fernkampf trifft Flieger und hat eigene kleine Tarnerkennung. Er ersetzt keine Turmklasse.
- Offen aus Runde 2: **Ausdauer** (leer = 70 %, Boni bis 90 %), **Schmuck** mit Zufallsboni und Neuwürfeln, **Edelsteine** in die Sockel, **Ultimates** an Wellen-Meilensteine (Grenzen an die neue Wellenzählung anpassen).
- Vorbereitung für später: Felder für KI-Hilfe (Epoche 9) und magische Ausrichtung (Epoche 10).
- **Kosten und Abklingzeiten der Fähigkeiten deutlich anheben** (Spieltest 0.8.0; grob schon in Phase 2.5).

### Phase 10 – Mittelalter und Renaissance (Epoche 5–6)
- Grundlage sind die Tabellen der Epochen 5–6 in `docs/REZEPTE.md` (Phase 0b).
- Inhalte nach PK Epoche 5–6: Hafer, Gestüt/Pferd, Schäferei, Tuch und Färberei, Stahl, Kettenhemd, Langbogen, Leim, Balken, Quaderstein, Windmühle (schwankend), Hammerwerk; Kohle, Sand, Glas, Linse, Papier, Buch, Salpeter (aus Mist), Schwefel, Schießpulver, Hochofen/Gusseisen, Kanone, Muskete, Musketenkugeln. Die heutigen Ketten Stahl, Papier/Bücher, Pulver werden darauf abgebildet.
- **Teamjobs** (PK 0.8) mit Inhalt: Zweimann-Säge, Großguss, Glashütte, Druckerpresse, Kanonengießerei.
- **Bücher als Forschungs-Ressource** ab Epoche 6.
- **Energie:** Windmühle, Hammerwerk am Wasserrad, Pumpwerke für Bergwerke.
- Einheiten und Türme der beiden Epochen aus Phase 7/8 voll spielbar. Pferde werden zwischen Militär, Logistik und Pulver (Mist) geteilt.
- Neue Einheiten und Stufen als neue Knoten an ihrem Vorgänger (2.8): Pikenier, Armbrustschützen, Ritter (5); Hellebardier, Musketiere, Kürassiere, Feldkanonen (6).

### Phase 11 – Industrialisierung und Moderne (Epoche 7–8)
- Grundlage sind die Tabellen der Epochen 7–8 in `docs/REZEPTE.md` (Phase 0b).
- Inhalte nach PK Epoche 7–8: Kokerei (Koks, Teer, Gas), Bessemer-Werk, Kessel/Dampf, Zahnrad, Rohr, Dampfmaschine, Maschinenteile, Zement, Beton, Schiene, Lokomotive, Konserve (Weißblech mit Zinn), Gewehr, Patronen; Rohöl, Raffinerie mit vier Produkten, Kunststoff, Kraftwerke, Draht, Kabel, Elektromotor, Elektronik, Asphalt, Dünger, Gummi, Reifen, LKW, Lötzinn, Leiterplatte, Funkgerät, Stahlbeton, Kühlhaus.
- **Dampf:** fehlt er, laufen alle angeschlossenen Fabriken anteilig langsamer. **Strom mit Prioritäten:** sinkt die Versorgung, fallen zuerst Gebäude mit niedriger Priorität aus (Spieler legt sie fest).
- **Logistik:** Eisenbahn (Bahnhof ersetzt 10 Träger), später LKW-Routen.
- **Schule** (ab Epoche 7): neue Bewohner steigen in ihrer Linie auf dem Beruf der Epoche 3 ein (Level 1), Herkunft „Setzling“, kostet Bücher.
- Funkgeräte verbinden Türme; **Radar** liefert Aufklärung Stufe 7.
- Neue Einheiten und Stufen als neue Knoten an ihrem Vorgänger (2.8): Infanterie, Schützen (7); Soldaten, Scharfschützen, Panzer (8).
- **Stadtpark (Spieler, 22.12.):** neuer Knoten der Kategorie Kultur ab Epoche 7; stärkt Theater und Bildhauer (mehr Kultur). *Vorschlag, beim Einbau festlegen:* kostet Kultur und Baustoffe, +10 % Kultur je Level. Eigener neuer Platz auf der Karte (Kennung vergibt die Phase) in der Stadt, Sektor Stein & Baustoffe, neben der Volksbildung: Fläche um 38,5° / 142 m, dort sind rund 12 m Radius frei. **Diese Fläche bis dahin nicht anders belegen.**

### Phase 11.5 – Karte: Gebäude der Epochen 7–8 (Claude baut; Spieler, 22.12.)
- Modelle im Code (wie 6.6) für alle Plätze der Epochen 7–8 aus `src/data/map.ts`, dazu die neuen Gebäude aus Phase 11, Stufen, Effekte (Rauch, bewegliche Teile) und Kleidung/Werkzeuge der Menschen für E7–8. In Gruppen nach `docs/GEBAEUDE-BAU.md`. Grenzen wie in Phase 6.6–6.9.
- **Aufwendige Gebäude:** Zuerst die aufwendigen Gebäude, jedes als eigene Gruppe: Palast und Turm der Winde (03, 04), Hauptgebäude Stufe 7–8 (01b), Kathedrale Stufe 2 (02). **Lokwerk und Kraftwerk hat Claude schon gebaut, nur übernehmen.** Beschreibungen in `docs/prompts-aufwendig/`. Start erst auf das Wort des Spielers.
- **Stadtpark** (Knoten aus Phase 11): alte Bäume, Teich, Musikpavillon, dazu Kieswege und Bänke (Vorschlag). Er bleibt grün, wenn die Straßen ab Epoche 8 Asphalt bekommen.

### Phase 12 – Zukunft und KI (Epoche 9)
- Grundlage ist die Tabelle der Epoche 9 in `docs/REZEPTE.md` (Phase 0b); dazu die Berufe Datenanalyst (aus dem Professor) und Parapsychologe (aus dem Psychologen, 2.7).
- Inhalte nach PK Epoche 9: Silizium, Chip, Lithium, Akku, Solarpanel, Drohne, Roboter, Laser, bestückte Platine, Prozessor, Kühlmittel, Daten, Recycling (aus Schrott aller Epochen), Nanomaterial, Fusionsreaktor, Satellit.
- **Drohnen** als Logistik ohne Bewohner, **Roboter** übernehmen Berufe (nie Meisterberufe, nie beide Plätze eines Teamjobs).
- **KI** nach PK 9.1: Trainingsdaten, KI-Modell-Stufen 1–5, Ethikrat; **Fähigkeit gegen Ausrichtung** als Spielerwahl (schnell und riskant oder langsam und sicher), Wirkungen von Engpass-Anzeige bis Echtzeit-Taktik im Kampf; Grenzen aus PK.
- **Universität** (ab Epoche 9): Geschichtsstudium für Linien-Bewohner, Herkunft „Pfropfreis“, erzeugt keine fertigen Bewohner.
- Aufklärung Stufe 8 (Drohnen) und 9 (Satellit). Der Satellit entdeckt die Ley-Linien → schaltet Epoche 10 frei.
- Neue Einheiten und Stufen als neue Knoten an ihrem Vorgänger (2.8): Exo-Soldaten, Drohnenpiloten, Kampfroboter.

### Phase 12.5 – Karte: Gebäude der Epoche 9 (Claude baut; Spieler, 22.12.)
- Modelle im Code (wie 6.6) für alle Plätze der Epoche 9 aus `src/data/map.ts`, dazu die neuen Gebäude aus Phase 12, Stufen, Effekte (Rauch, bewegliche Teile) und Kleidung der Menschen für E9 und Arbeitsroboter. In Gruppen nach `docs/GEBAEUDE-BAU.md`. Grenzen wie in Phase 6.6–6.9.
- **Aufwendige Gebäude:** Zuerst die aufwendigen Gebäude, jedes als eigene Gruppe: Weltraumlift (05), Hauptgebäude Stufe 9 (01b). Das Rechenzentrum (Probe von Gemini) wird neu gebaut. **Den Fusionsreaktor hat Claude schon gebaut, nur übernehmen.** Beschreibungen in `docs/prompts-aufwendig/`. Start erst auf das Wort des Spielers.

### Phase 13 – Zeitalter der Magie und des Glaubens (Epoche 10)
- Grundlage ist die Tabelle der Epoche 10 in `docs/REZEPTE.md` (Phase 0b).
- Grundlage ist Abschnitt 2.6: Helle Magie = göttlich (Gott), Dunkle Magie = satanisch (Satan) mit Pakten, Anti-Magie = Bann; Glaubenspunkte aus Glaube & Kultur speisen die göttliche Seite.
- **Weisheit** (Bibliothek, Akademie, Ältestenrat aus Bewohnern mit ≥ 6 Epochen Laufbahn), **Ley-Brunnen** auf begrenzten Ley-Knoten, **Mana** nur in Mana-Kristallen lagerbar.
- **Helle Magie** (hängt an Strom, Lasern, Solar), **Dunkle Magie** (aus Verfall: verdorbene Nahrung, Asche, Schlacke, Schrott) mit **Verderbnis** (senkt Zufriedenheit, stärkt dunkle Gegner, Abbau durch Licht-Essenz), **Anti-Magie** (Kaltes Eisen, Salz, Stein; blockiert auch eigene Magie im Feld). Weitere Produktion nach PK 10.5.
- **Die 5 Meisterberufe** Erzmagier, Druide, Bestienbändiger, Hohepriester, Hexenmeister nur für Wurzel-Bewohner der passenden Linie (2.6); Anzeige, welche Wurzel-Bewohner am nächsten dran sind.
- **Magische Gegner** (AS B.8) und **magische Türme** (Lichtturm, Schattenobelisk, Runenturm, Bannturm) mit Spezialisierungen; magische Rüstungen; Eigenschaften Wiederbelebung, Illusion, Fluch, Beschwörung.
- Held mit Ausrichtung (göttlich, satanisch, Bann). Meisterberufe Hohepriester und Hexenmeister, Engel und Dämonen als Einheiten, letzte Wunder „Himmelspforte“ / „Höllentor“, Weihe oder Pakt als Keystone-artige Wahl, **fest bis zum Prestige** (2.7).
- Aufklärung Stufe 10 (Seherkugel).
- Neue Einheiten (Engel, Dämonen) und Stufen als neue Knoten an ihrem Vorgänger (2.8).

### Phase 13.5 – Karte: Gebäude der Epoche 10 (Claude baut; Spieler, 22.12.)
- Modelle im Code (wie 6.6) für alle Plätze der Epoche 10 aus `src/data/map.ts`, dazu die neuen Gebäude aus Phase 13, Stufen, Effekte (Rauch, bewegliche Teile) und Kleidung der Menschen für E10, Golem-Arbeiter und Greif. In Gruppen nach `docs/GEBAEUDE-BAU.md`. Grenzen wie in Phase 6.6–6.9.
- **Aufwendige Gebäude:** Zuerst die Mystik-Effekte (10), dann Himmelspforte, Höllentor und die übrigen mystischen Gebäude und Türme (11–22), Hauptgebäude Stufe 10 (01b), Kathedrale Stufe 3 (02). **Die Manaquelle hat Claude schon gebaut, nur übernehmen.** Beschreibungen in `docs/prompts-aufwendig/`. Start erst auf das Wort des Spielers.

### Phase 13.6 – Bauzeiten-Feinschliff
- Die echten Bau-, Forschungs- und Ausbildungszeiten über alle 10 Epochen (Platzhalter aus 2.8). In Epoche 10 bis zu 30 Tage oder mehr, ohne frühe Eskalation.
- Vorher mit dem Spieler klären.

### Phase 14 – Prestige, Keystones, lange Strecke
- **Prestige neu** (DE): Prestige-Währung nach Gesamtfortschritt (Imperiumswert: Epochen, Wellen, Bewohner-Laufbahnen, Wunder, Güter-Vielfalt); nicht alles wird zurückgesetzt – im Vermächtnis-Baum wählbar, was bleibt (z. B. ein Ast, Startlevel, ein Wurzel-Bewohner). Held-Klasse, Turm-Spezialisierungen, Doktrinen danach neu wählbar.
- Glaube & Kultur ist mit Phase 6 und 13 verknüpft; hier nur noch **Wunder als Endpunkte der Äste** prüfen. **Keystones mit Haken** als seltene, starke Knoten; `runModifiers` für spätere Herausforderungen.
- **Balancing über alle 10 Epochen** mit `npm run sim`: keine langen Stillstände, keine dauerhaft vollen oder leeren Lager, zwei Bots, mit und ohne Prestige. Nach Epoche 10 Endlos-Modus (Leveln ohne Obergrenze). Dazu prüfen, ob der Bedarf an frühen Rohstoffen (Holz, Schilf) gegen die Versorgung aufgeht. **Bewohner gegen Arbeitsplätze** je Epoche ausgleichen (Spieltest 0.10.0: Eisenzeit 54 Bewohner bei 119 Arbeitsplätzen; Messwerte aus Phase 6.3).

## 5. Danach (unverändert aus Runde 2, eigene Aufträge)
- **Phase 15 – Aufgaben und Herausforderungen:** Nebenaufgaben je Epoche, Herausforderungen mit Einschränkung und Gefahren-Regler (baut auf `runModifiers`).
- **Phase 16 – Online-Spielstand** (Anmeldung, Cloud-Speicher; Dienst und Kosten vorher mit dem Spieler klären).
- **Phase 17 – Prolog, Tutorial und Wiki** (erst wenn der Anfang feststeht): dazu ein vollständiges Wiki (Spieltest 0.8.0).
- **Phase 18 – App zum Herunterladen** (Capacitor; Entwicklerkonten vorher klären).
  - **Karte im Hintergrund vorladen** (Spieler, 22.12.2026): Die 3D-Karte wird schon beim Start der App im Hintergrund geladen und aufgebaut, damit sie auf Knopfdruck da ist und nicht erst beim Antippen von „Karte“ lädt. Erst in dieser Phase bauen.
- **Später:** ~~Kampf selbst steuern auf der 3D-Karte~~ (jetzt Phase 6.10/6.11), Küche mit Spezialmahlzeiten, bezahlte Offline-Boni.

## 6. Offene Punkte (vor der jeweiligen Phase mit dem Spieler klären, sonst entscheidet die Phase)
- Genaue Wellenziele, Tribute und Epochen-Meilensteine (2.4, 2.5) – Startwerte, nach Phase 4 testen.
- Was beim Prestige genau bleibt (DE: „im Spiel testen“) – Phase 14.
- Ob Bewohner später doch Nahrung pro Haus verbrauchen (2.2) – nach dem Test von Phase 2/4.
- Ob die Konter-Werte im Spiel irgendwo erklärt werden (z. B. Bestiarium nach der ersten Begegnung) – Phase 7.
- ~~Gruppierung der Rohstoff-Leiste bei vielen Naturrohstoffen~~ – entschieden (2.8: feste Gruppen als Daten), umgesetzt in Phase 2.6.
- Echte Bau-, Forschungs- und Ausbildungsdauern – bis Phase 13.6 offen (Platzhalter in 2.8).
- Look je Epoche (Boden, Wege, Beleuchtung) – vor der Karten-Phase der Epoche mit dem Spieler klären. Dazu gehört, was ab Epoche 7–8 aus der Wiese zwischen den Gebäuden wird (der Spieler erwartet dann kaum noch Gras, 22.12.); geplant ist Asphalt bisher nur für die Straßen.
- Level-System des Helden (Erfahrung aus Wellen) und die 16 Fertigkeiten der vier Lehren – vor Phase 6.10/6.11 mit dem Spieler klären (2.10).
