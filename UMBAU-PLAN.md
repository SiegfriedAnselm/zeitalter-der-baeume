# Umbau-Plan (Runde 3) – 10 Epochen, echte Produktionsketten, Konter-System

Stand: 04.12.2026 (ergänzt: drei Aufstiegsbedingungen, Puffer je Gebäude, Wellenziele, 15 % ohne Bewohner, Epoche 10 Magie und Glaube; Antworten auf die offenen Fragen aus Phase 0 in Abschnitt 2.7, Phase 0b). Dieser Plan ersetzt den Plan aus Runde 2 (archiviert in `docs/archiv/UMBAU-PLAN-Runde2.md`; dort steht, was in Phase 1–5 umgesetzt wurde). Er setzt die drei neuen Design-Dokumente um:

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
  - Keine Zielzeiten. Das Spiel darf mehrere hundert Stunden dauern, die Länge kommt aus Verflechtung, nicht aus Warten.

### Ablauf
- Vor dem Start `CLAUDE.md`, diesen Plan, die drei Dokumente in `docs/`, `SPIELDESIGN.md`, `VERFLECHTUNG.md`, `PROGRESS.md` und `ENTSCHEIDUNGEN.md` lesen.
- Keine Rückfragen. Unklares sinnvoll entscheiden und in `ENTSCHEIDUNGEN.md` notieren (eine Zeile, mit Begründung).
- **Spielstände:** Phase 1 setzt einmal neu auf (Abschnitt 2.1). Ab dann bekommt jede Zustandsänderung eine neue Spielstand-Version, eine Migration und einen Ladetest.
- Alles datengetrieben in `src/data/` (Rezepte, Berufe, Schadensarten, Rüstungstabellen, Aufklärungsstufen), Zahlen in `balance.ts`. Die Engine kennt keine Inhalte und ist ohne Browser testbar.
- Zufall nur über den gespeicherten Zufallsgenerator mit Startwert.
- Keine Tests löschen oder abschwächen. Tests, die eine abgelöste Regel prüfen (z. B. 50 % Verschleiß, 3 Forschungsplätze), werden auf die neue Regel umgeschrieben, mit Zeile in `ENTSCHEIDUNGEN.md`.
- Nach der Phase:
  - `npm test`, `npm run typecheck` und `npm run build` grün
  - `npm run sim` (Stillstand, „jede Minute etwas Neues“, zwei Bots)
  - UI-Rauchtest (`npx tsx scripts/shots.ts`) auf 360 px, hell und dunkel; Bildschirmfotos selbst ansehen, Konsolenfehler beheben
  - `PROGRESS.md` aktualisieren, mit **„Bitte auf dem Handy testen“** (5–10 Punkte) und den neuen Entscheidungen
  - `SPIELDESIGN.md`: Umgesetztes von [GEPLANT] auf umgesetzt stellen
  - Version in `package.json` und Eintrag in `src/data/changelog.ts`
  - Commit und `git push origin main`. Schlägt der Push fehl: in `PROGRESS.md` notieren, nie force-pushen. Sonst nichts veröffentlichen, nichts außerhalb des Projektordners anfassen.
- Steckt etwas fest: in `PROGRESS.md` beschreiben, committen und den Rest der Phase fertig machen.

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

### Phase 3 – Berufe und Berufslinien
- Bewohner sammeln Erfahrung in **jeder** Tätigkeit (Level 1–5). Wer in einer Tätigkeit **Level 4** erreicht, hat damit seinen **Hauptberuf**; alle anderen Tätigkeiten gehen danach nur bis Level 3.
- **Beförderung:** höherer Beruf nur mit Level 4 im Vorberuf; der neue Beruf wird Hauptberuf. **Berufsbaum** nach `SPIELDESIGN.md` 9.5 (PK „Berufslinien Epoche 1–10“ mit den Änderungen aus 2.6 und 2.7: Priesterzweig, Parapsychologe, Datenanalyst aus dem Professor) als Daten, mit Verzweigung (1–3 Nachfolger) und Zusammenführung.
- **Freier Jobwechsel:** 3–5 Leute können auf einen Rohstoff gesetzt werden, im fremden Job arbeiten sie langsamer als im spezialisierten.
- **Kein Quereinstieg:** neue Bewohner steigen in Epoche 1–6 immer in Jäger, Sammler oder Holzfäller ein. **Herkunft** (Wurzel; Setzling und Pfropfreis kommen in Phase 11/12) sichtbar an jedem Bewohner, Laufbahn einsehbar, Filter in der Bewohnerliste.
- **Teamjobs** als Engine-Regel (Hauptkraft + Gehilfe, Tempo nach Durchschnitt, einer allein = Stillstand); Inhalte ab Phase 10.
- Gilden-Reich umbauen: Gilden-Level bleibt (für alle Bewohner eines Berufs), dazu der Berufsbaum als radialer Baum.
- Bewohnerkarte, Menü „Bewohner“ und Bot an die neuen Regeln anpassen.

### Phase 4 – Jungsteinzeit (Epoche 2), Forschung und Aufstieg neu
- Inhalte nach PK Epoche 2: Feld mit Saatgut-Rücklage, Brunnen/Wasser, Steinbruch, Lehm, Förster (Setzlinge, Wald schrumpft nicht mehr), Köhlerei (Holzkohle + Asche), Gerberei (Leder), Töpferei (Tongefäß → Lager), Brennofen (Ziegel), Steinofen (Fladenbrot); dazu die umgezogenen Knoten aus 2.3 (Sägewerk, Steinmetz, Fischer, Seilerei). Berufe der Epoche 2 aus dem Berufsbaum.
- **Forschung neu:** 1 aktiv + 1 Warteschlange (KI gibt in Epoche 9 einen dritten Platz); **jede Forschung ist levelbar** (z. B. Vorratsgruben 1, 2, 3 …, Baumpflege 1, 2 …), Bonus je Level klein.
- **Aufstieg = Wellenziel + Tribut + Epochen-Meilenstein** (Abschnitt 2.5), nicht alles erforschen nötig. Die heutige Bedingungsliste wird zur Anzeige dieser drei Bedingungen. Epochen, deren System erst in einer späteren Phase kommt, bekommen ihren Meilenstein dann.
- **Überspringen und Nachholen:** Nicht Erforschtes bleibt verfügbar; gesperrte Rezepte zeigen jede Zutat mit Status grün (vorhanden), gelb (erforscht, nicht produziert), rot (fehlt, mit Epoche), ein Tipp springt zum ersten fehlenden Knoten, auch in früheren Epochen.
- **Produktionslinien im Baum:** Linien zwischen verknüpften Knoten auch über Bäume hinweg (z. B. Eisenmine → Schmied → Schwerter → Kaserne), wandernde Punkte, wenn die Kette läuft, rote Linie, wenn etwas fehlt. Ein- und ausblendbar, auf dem Handy flüssig (Leistung messen).

### Phase 5 – Bronzezeit (Epoche 3), Verderb und Energie
- Inhalte nach PK Epoche 3: Kupfer- und Zinnmine, Schmelze, Gießerei mit Bronze 3 : 1, Bronzewerkzeug (doppelte Haltbarkeit), Bronzespeer, Salzsiederei, Pökelei, Weide mit Ochsen, Flachs → Leinen, Bogen und Pfeile, Plattenwerk (2.3), Schafe/Wolle/Stoff und Hühner/Federn wie heute.
- **Verderb und Konservierung** ab Epoche 3: je Sorte eine Haltbarkeit (Fleisch schnell, Getreide langsam), Salz → Pökelfleisch als erstes Gegenmittel; Anzeige „verdirbt in …“ und Verderb-Verlust im Nahrungs-Blatt. Verdorbenes zählt als Gut (für Epoche 10 vormerken).
- **Energie-System** (PK 0.2a) als Engine-Regel: Gebäude mit Energie-Anschluss laufen ohne Energie mit Grundtempo, mit deutlich schneller; Energiequellen versorgen eine begrenzte Zahl Gebäude; der Spieler verteilt. Erste Quelle: **Ochsen** (Pflug +50 % Ernte, Göpel), die Getreide fressen.
- **Brennstoff als roter Faden** (PK 0.2): Holz → Holzkohle; Gebäude laufen mit dem alten Brennstoff, bis sie per Upgrade umgestellt werden.

### Phase 6 – Eisenzeit/Antike (Epoche 4), Nebenprodukte, Wasserkraft, Logistik
- Inhalte nach PK Epoche 4: Eisenmine, Rennofen, Schmiede (Eisenbarren, Nägel, Eisenwerkzeug), Waffenschmiede (Schwert), Mühle (Mehl + Spreu), Bäckerei (Brot), Räucherei, Wagnerei (Karren), Siederei (Pottasche), Blei und Bleirohr; dazu Gold, Münzen und Marmor aus der heutigen Eisenzeit/Antike, Glaube & Kultur ab hier (mit Glaubenspunkten als Vorbereitung für Epoche 10, 2.6).
- **Nebenprodukte blockieren** ab Epoche 4 (Schlacke, Asche, Spreu); Verwertung: Straßen (Schlacke + Stein), Pottasche, Viehfutter.
- **Wasserkraft:** begrenzte **Fluss-Knoten** im Baum; jedes Wasserrad treibt 2 Gebäude (Mühle, Blasebalg, Sägewerk); der Spieler wählt.
- **Logistik** (2.4): Träger als Bewohner-Tätigkeit, Karren, Straßen; Anzeige je Gebäude „Lieferung x %“.
- Aufklärung erhält ihre ersten Stufen erst in Phase 9; bis dahin bleibt das heutige System.

### Phase 7 – Kampf: Schadensarten, Rüstungen, Konter
- **Schadensarten** (AS B.1) und **Rüstungsarten als Tabelle** (AS B.2) in `src/data/combat.ts`, Schadensformel nach AS B.6 (Mindestschaden 1, Immunität = 0).
- **Gegner** mit Klasse (Fußvolk, Lanzenträger, Reiter, Fernkämpfer, Belagerung, Flieger), Rüstungsart und Eigenschaften (Schild, feuerfest, getarnt, Regeneration, Schwarm, Zerfall …), freigeschaltet nach Epoche. Immun-Gegner nie allein.
- **Eigene Einheiten** nach AS B.3 (Tabelle je Epoche) mit Konter-Dreieck und Bonusschaden; Konter-Einheiten billig, aber einseitig. Die heutigen Einheiten werden darauf abgebildet.
- **Wellen-Aufbau** nach AS B.7 je Epoche, flacheres Wachstum je Welle, mindestens ein neuer Gegnertyp je Epoche, Auswahl je Welle (2.4); ab Epoche 6 jede fünfte Welle eine „Prüfung“ für eine Lücke.
- **Verschleiß im Militär** (PK 0.3): Nach jeder Welle geht ein Teil der Waffen und Rüstungen kaputt und muss ersetzt werden; laufender Bedarf nach PK Anhang B (Nahrung nur während Wellen, 2.2).
- Konter-Hinweise sind **nicht** sichtbar (AS: der Spieler soll lernen); nur der Kampfbericht nach der Welle zeigt Schaden je Schadensart und was abgeprallt ist.

### Phase 8 – Festung und Türme
- **Drei Ringe** (Kern, Stadt, Ring) mit Tabs im Verteidigungsbaum, **Turmplätze** 8/12/16 mit festen Platz-IDs, Mauer-Reihenfolge wie in Runde 2 (archivierter Plan, Phase 7), Einträge in der 3D-Karte.
- **Turmtypen nach AS B.4** je Epoche (Palisade mit Speerstellung, Schleuderturm, Bogenturm mit Upgrade „Langbögen“ ab Epoche 5, Ballista, Pechnase, **Trebuchet-Turm** (bleibt, 2.7), Torwache, Kanone, MG, Mörser, Flak, Elektro, Laser, Drohnenhangar), dazu **Unterstützungstürme** (Tarnerkennung, Rüstungsbrecher, Frost, Radar).
- **Spezialisierung je einzelnem Turm** ab Level 3 (zwei, ab Level 5 drei Wahlen nach AS B.5), bezahlt mit Gütern aus den Ketten. Munition als echte Güter mit Verbrauch je Welle.
- **Schaden und Reparatur** (Runde 2, Phase 8): Gegner beschädigen Mauern, Türme, Gebäude, Zonen; Reparatur ≈ 30 % der Baukosten mit Zeit. Richtung: Epoche 1–2 eine Seite, ab Epoche 3 alle Seiten.
- Die bestehenden 9 Turmtypen und ihre Spezialisierungen werden umgewidmet (Spielstand-Migration).

### Phase 9 – Aufklärung in Stufen und Held
- **Aufklärung nach DE** (Stufen 0–10, je Stufe eine levelbare Forschung mit laufender Versorgung; Ausfall senkt die Stufe). Bis Stufe 6 nur **Schätzungen** (echte Welle innerhalb der Spanne, Typ-Angaben bis 10 % daneben), höheres Level macht die Spanne enger, getarnte Gegner erst ab Stufe 7. **Ersetzt** Spähtrupp/Kundschafter/Kriegsrat (Migration: Level werden auf Stufen umgerechnet). Ohne Aufklärung bleibt es bei „Eine Welle kommt.“
- **Held** nach AS B.9: Nahkampf blockiert wie eine Torwache und hat Bonus gegen Fernkämpfer und Belagerung; Fernkampf trifft Flieger und hat eigene kleine Tarnerkennung. Er ersetzt keine Turmklasse.
- Offen aus Runde 2: **Ausdauer** (leer = 70 %, Boni bis 90 %), **Schmuck** mit Zufallsboni und Neuwürfeln, **Edelsteine** in die Sockel, **Ultimates** an Wellen-Meilensteine (Grenzen an die neue Wellenzählung anpassen).
- Vorbereitung für später: Felder für KI-Hilfe (Epoche 9) und magische Ausrichtung (Epoche 10).

### Phase 10 – Mittelalter und Renaissance (Epoche 5–6)
- Grundlage sind die Tabellen der Epochen 5–6 in `docs/REZEPTE.md` (Phase 0b).
- Inhalte nach PK Epoche 5–6: Hafer, Gestüt/Pferd, Schäferei, Tuch und Färberei, Stahl, Kettenhemd, Langbogen, Leim, Balken, Quaderstein, Windmühle (schwankend), Hammerwerk; Kohle, Sand, Glas, Linse, Papier, Buch, Salpeter (aus Mist), Schwefel, Schießpulver, Hochofen/Gusseisen, Kanone, Muskete, Musketenkugeln. Die heutigen Ketten Stahl, Papier/Bücher, Pulver werden darauf abgebildet.
- **Teamjobs** (PK 0.8) mit Inhalt: Zweimann-Säge, Großguss, Glashütte, Druckerpresse, Kanonengießerei.
- **Bücher als Forschungs-Ressource** ab Epoche 6.
- **Energie:** Windmühle, Hammerwerk am Wasserrad, Pumpwerke für Bergwerke.
- Einheiten und Türme der beiden Epochen aus Phase 7/8 voll spielbar. Pferde werden zwischen Militär, Logistik und Pulver (Mist) geteilt.

### Phase 11 – Industrialisierung und Moderne (Epoche 7–8)
- Grundlage sind die Tabellen der Epochen 7–8 in `docs/REZEPTE.md` (Phase 0b).
- Inhalte nach PK Epoche 7–8: Kokerei (Koks, Teer, Gas), Bessemer-Werk, Kessel/Dampf, Zahnrad, Rohr, Dampfmaschine, Maschinenteile, Zement, Beton, Schiene, Lokomotive, Konserve (Weißblech mit Zinn), Gewehr, Patronen; Rohöl, Raffinerie mit vier Produkten, Kunststoff, Kraftwerke, Draht, Kabel, Elektromotor, Elektronik, Asphalt, Dünger, Gummi, Reifen, LKW, Lötzinn, Leiterplatte, Funkgerät, Stahlbeton, Kühlhaus.
- **Dampf:** fehlt er, laufen alle angeschlossenen Fabriken anteilig langsamer. **Strom mit Prioritäten:** sinkt die Versorgung, fallen zuerst Gebäude mit niedriger Priorität aus (Spieler legt sie fest).
- **Logistik:** Eisenbahn (Bahnhof ersetzt 10 Träger), später LKW-Routen.
- **Schule** (ab Epoche 7): neue Bewohner steigen in ihrer Linie auf dem Beruf der Epoche 3 ein (Level 1), Herkunft „Setzling“, kostet Bücher.
- Funkgeräte verbinden Türme; **Radar** liefert Aufklärung Stufe 7.

### Phase 12 – Zukunft und KI (Epoche 9)
- Grundlage ist die Tabelle der Epoche 9 in `docs/REZEPTE.md` (Phase 0b); dazu die Berufe Datenanalyst (aus dem Professor) und Parapsychologe (aus dem Psychologen, 2.7).
- Inhalte nach PK Epoche 9: Silizium, Chip, Lithium, Akku, Solarpanel, Drohne, Roboter, Laser, bestückte Platine, Prozessor, Kühlmittel, Daten, Recycling (aus Schrott aller Epochen), Nanomaterial, Fusionsreaktor, Satellit.
- **Drohnen** als Logistik ohne Bewohner, **Roboter** übernehmen Berufe (nie Meisterberufe, nie beide Plätze eines Teamjobs).
- **KI** nach PK 9.1: Trainingsdaten, KI-Modell-Stufen 1–5, Ethikrat; **Fähigkeit gegen Ausrichtung** als Spielerwahl (schnell und riskant oder langsam und sicher), Wirkungen von Engpass-Anzeige bis Echtzeit-Taktik im Kampf; Grenzen aus PK.
- **Universität** (ab Epoche 9): Geschichtsstudium für Linien-Bewohner, Herkunft „Pfropfreis“, erzeugt keine fertigen Bewohner.
- Aufklärung Stufe 8 (Drohnen) und 9 (Satellit). Der Satellit entdeckt die Ley-Linien → schaltet Epoche 10 frei.

### Phase 13 – Zeitalter der Magie und des Glaubens (Epoche 10)
- Grundlage ist die Tabelle der Epoche 10 in `docs/REZEPTE.md` (Phase 0b).
- Grundlage ist Abschnitt 2.6: Helle Magie = göttlich (Gott), Dunkle Magie = satanisch (Satan) mit Pakten, Anti-Magie = Bann; Glaubenspunkte aus Glaube & Kultur speisen die göttliche Seite.
- **Weisheit** (Bibliothek, Akademie, Ältestenrat aus Bewohnern mit ≥ 6 Epochen Laufbahn), **Ley-Brunnen** auf begrenzten Ley-Knoten, **Mana** nur in Mana-Kristallen lagerbar.
- **Helle Magie** (hängt an Strom, Lasern, Solar), **Dunkle Magie** (aus Verfall: verdorbene Nahrung, Asche, Schlacke, Schrott) mit **Verderbnis** (senkt Zufriedenheit, stärkt dunkle Gegner, Abbau durch Licht-Essenz), **Anti-Magie** (Kaltes Eisen, Salz, Stein; blockiert auch eigene Magie im Feld). Weitere Produktion nach PK 10.5.
- **Die 5 Meisterberufe** Erzmagier, Druide, Bestienbändiger, Hohepriester, Hexenmeister nur für Wurzel-Bewohner der passenden Linie (2.6); Anzeige, welche Wurzel-Bewohner am nächsten dran sind.
- **Magische Gegner** (AS B.8) und **magische Türme** (Lichtturm, Schattenobelisk, Runenturm, Bannturm) mit Spezialisierungen; magische Rüstungen; Eigenschaften Wiederbelebung, Illusion, Fluch, Beschwörung.
- Held mit Ausrichtung (göttlich, satanisch, Bann). Meisterberufe Hohepriester und Hexenmeister, Engel und Dämonen als Einheiten, letzte Wunder „Himmelspforte“ / „Höllentor“, Weihe oder Pakt als Keystone-artige Wahl, **fest bis zum Prestige** (2.7).
- Aufklärung Stufe 10 (Seherkugel).

### Phase 14 – Prestige, Keystones, lange Strecke
- **Prestige neu** (DE): Prestige-Währung nach Gesamtfortschritt (Imperiumswert: Epochen, Wellen, Bewohner-Laufbahnen, Wunder, Güter-Vielfalt); nicht alles wird zurückgesetzt – im Vermächtnis-Baum wählbar, was bleibt (z. B. ein Ast, Startlevel, ein Wurzel-Bewohner). Held-Klasse, Turm-Spezialisierungen, Doktrinen danach neu wählbar.
- Glaube & Kultur ist mit Phase 6 und 13 verknüpft; hier nur noch **Wunder als Endpunkte der Äste** prüfen. **Keystones mit Haken** als seltene, starke Knoten; `runModifiers` für spätere Herausforderungen.
- **Balancing über alle 10 Epochen** mit `npm run sim`: keine langen Stillstände, keine dauerhaft vollen oder leeren Lager, zwei Bots, mit und ohne Prestige. Nach Epoche 10 Endlos-Modus (Leveln ohne Obergrenze).

## 5. Danach (unverändert aus Runde 2, eigene Aufträge)
- **Phase 15 – Aufgaben und Herausforderungen:** Nebenaufgaben je Epoche, Herausforderungen mit Einschränkung und Gefahren-Regler (baut auf `runModifiers`).
- **Phase 16 – Online-Spielstand** (Anmeldung, Cloud-Speicher; Dienst und Kosten vorher mit dem Spieler klären).
- **Phase 17 – Prolog und Tutorial** (erst wenn der Anfang feststeht).
- **Phase 18 – App zum Herunterladen** (Capacitor; Entwicklerkonten vorher klären).
- **Später:** Kampf selbst steuern auf der 3D-Karte (First/Third Person, AS B.9 erwähnt es), Küche mit Spezialmahlzeiten, bezahlte Offline-Boni.

## 6. Offene Punkte (vor der jeweiligen Phase mit dem Spieler klären, sonst entscheidet die Phase)
- Genaue Wellenziele, Tribute und Epochen-Meilensteine (2.4, 2.5) – Startwerte, nach Phase 4 testen.
- Was beim Prestige genau bleibt (DE: „im Spiel testen“) – Phase 14.
- Ob Bewohner später doch Nahrung pro Haus verbrauchen (2.2) – nach dem Test von Phase 2/4.
- Ob die Konter-Werte im Spiel irgendwo erklärt werden (z. B. Bestiarium nach der ersten Begegnung) – Phase 7.
