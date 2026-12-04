# Zeitalter der Bäume – Spieldesign

Ein Incremental-/Idle-Spiel fürs Handy, das **nur aus Skillbäumen** besteht. Es gibt keine Karte und keine Grafik-Spielwelt, nur Bäume, Zahlen und Entscheidungen. Inhaltlich ist es ein Crossover aus Age of Empires (Zeitalter, Völker, Einheiten), Civilization (Forschung, Kultur, Wunder), Factorio (Produktionsketten, Automatisierung) und Tower Defense (Türme, Wellen).

> **Stand Umbau Runde 2, Phase 1:** Dieses Dokument ist wieder die vollständige Quelle der Wahrheit. Es enthält die entschiedenen Regeln aus `PROJEKTWISSEN.md` (B und E) und die Entscheidungen aus `UMBAU-PLAN.md` Abschnitt 2. Überholte Stellen sind mit **[VERALTET]** markiert und durchgestrichen, die neue Regel steht direkt daneben. Was noch nicht umgesetzt ist, trägt **[GEPLANT: Phase N]**.

Optische Referenz: `prototyp-v2.html` (zweiter Prototyp). Die Dorf-Übersicht dort als **radialer Baum** gefällt sehr gut und ist der Stil für alle Baum-Ebenen. Die Tabellen-Ansicht der Bäume im Prototyp ist **nicht** gewünscht – Bäume müssen echte Bäume sein.

---

## 1. Kernprinzipien

1. **Alles ist ein Baum.** Jede Ebene ist ein radialer Baum, den man antippt, um tiefer zu gehen. Erst auf der untersten Ebene (z. B. „Holz“) öffnet sich eine Detailliste mit den levelbaren Knoten.
2. **Man sieht nicht alles (Nebel überall).** Am Anfang sieht man nur das Dorf in der Mitte und zwei Äste: **Held** und **Rohstoffe**, in Rohstoffe nur den **Förster**. Neue Äste, Kategorien und Knoten erscheinen erst, wenn ihre Voraussetzung erfüllt ist. Direkte Nachbarn von Freigeschaltetem erscheinen als Silhouette „???“ (Neugier).
   - Der **Ring eines Zeitalters** ist erst sichtbar, wenn man in diesem Zeitalter ist. Kategorien und Reiche auf späteren Ringen werden auch nicht als „???“ angedeutet.
   - In jedem Zweig ist immer nur der **nächste Schritt** sichtbar. Beispiel: Das Plattenwerk erscheint erst, wenn das Sägewerk gebaut ist (vorher „???“ mit Benötigt-Liste).
   - Gesperrte Knoten zeigen eine Liste **„Benötigt“** (✓ = erfüllt, rot = fehlt). Jeder Eintrag ist antippbar und springt zum passenden Knoten, Rohstoff oder Reich. Bedingungen dürfen aus **anderen Bäumen** kommen (anderer Knoten mit Mindestlevel, Mindestmenge eines Rohstoffs/Gegenstands, Zeitalter).
   - Bei jedem Rohstoff/Gegenstand steht **„Wird gebraucht für: …“** (Verbraucher, Kosten, Zeitalter-Aufstieg; noch Unbekanntes nur als Anzahl).
3. **Leveln statt nur Freischalten.** Jeder Knoten hat **Level 1 bis 5**, jedes Level wird teurer und stärker. Nach Level 5 öffnet sich die **nächste Stufe** desselben Knotens (Förster I → Förster II → Förster III …). Das skaliert **unendlich**.
4. **Sehr langsamer Start.** Die ersten Minuten sind bewusst karg: ein einziger Förster, der Bäume pflanzt. Alles andere ergibt sich daraus.
5. **Freie Entscheidungen, unterschiedliche Spiele (Kernziel).** Kein stur vorgegebener Weg: Jede Wahl verändert sichtbar etwas, zwei Durchgänge sollen sich spürbar unterscheiden. Held: Nahkampf **oder** Fernkampf. Türme: Reichweite **oder** Mehrfachschuss **oder** … Diese Wahl gilt bis zum nächsten Prestige. Dazu Doktrinen, Völker, Keystones mit Haken, „2 von 3 Pfaden“, mehrere Wege zum selben Ziel, Zufall mit gespeichertem Startwert. Alles regelbasiert in den Daten, ohne KI zur Laufzeit.
6. **Zeitalter als Ringe.** 9 Zeitalter (Epochen) = 9 Ringe nach außen. Jeder Ring öffnet neue Knoten, Stufen, Turmtypen, Einheiten und Rohstoffe.
7. **Prestige.** Neustart gegen dauerhafte Boni (Vermächtnis-Baum).
8. **Endlos-Modus.** Ab dem Ende von Zeitalter 9 (keine feste Zielzeit: mehrere hundert Stunden aktive Spielzeit sind erwünscht, mit gedrosseltem Offline-Fortschritt real noch deutlich länger), wird nichts Neues mehr freigeschaltet, nur noch geskillt und gelevelt, ohne Obergrenze. Neue Inhalte kommen eventuell per Update. Wellen werden immer schwerer und größer.

---

## 2. Aufbau und Navigation (3 Ebenen)

```
Ebene 1  Dorf (Mitte) ── Reiche (Hauptäste): Held, Rohstoffe, Wirtschaft, Gebäude, Verteidigung, Militär, Wissen, Glaube, Gilden …
            Zeitalter-Ringe um das Dorf (1 bis 9)
Ebene 2  Ein Reich als eigener radialer Baum, z. B. Rohstoffe → Holz, Stein, Nahrung, Erze, Kohle, Gold …
            Auch hier Zeitalter-Ringe: Kategorien weiter außen kommen erst in späteren Zeitaltern
Ebene 3  Eine Kategorie, z. B. Holz → Detailliste/Kette: Förster, Holzfäller, Sägewerk, Plattenwerk, Holzlager …
            Jeder Eintrag: Stufe (I, II, III …), Level 1–5, aktueller Effekt, nächster Effekt, Kosten, Button „Leveln“
```

- Ebene 1 und 2 sind **radiale SVG-Bäume** mit Zoom und Verschieben (Pinch/Drag auf dem Handy), Mitte = Ursprung, Linien zu den Ästen, Ringe = Zeitalter.
- ~~Gesperrte Ringe sind gestrichelt~~ **[VERALTET]** → Ringe späterer Zeitalter werden gar nicht gezeichnet (Nebel). Nicht erreichte Äste sind unsichtbar oder „???“.
- Jeder Hauptast ist ein eigener Baum mit (Ziel) **5 Unterästen**.
- Antippen eines Astes → Ebene tiefer (Animation: hineinzoomen). Zurück per Breadcrumb („Dorf › Rohstoffe › Holz“) und Wischgeste.
- Ebene 3 darf die Listen-/Tabellenform haben, aber als **Kette** dargestellt (Pfeile zwischen Förster → Holzfäller → Sägewerk → Plattenwerk), damit man die Produktionskette sieht.
- Unten ein **Blatt (Bottom Sheet)** mit Details zum gewählten Knoten und großem Button „Leveln“.
- Oben fixiert: Rohstoffleiste (nur bekannte Rohstoffe), Wellen-Knopf.

---

## 3. Level- und Stufensystem (unendlich skalierend)

Jeder levelbare Knoten hat **Stufe T** (1, 2, 3 …, römisch angezeigt) und **Level L** (1–5).

- **Level wirken multiplikativ:** Level 1–5 = **×1 / ×1,5 / ×2,2 / ×3,2 / ×4,6**. Eine **neue Stufe = ×3** – gerechnet auf Level 5 der alten Stufe, damit es beim Stufenaufstieg keinen Einbruch gibt (Stufe II Level 1 = 4,6 × 3 = ×13,8).
  - Förster I: 10 / 15 / 22 / 32 / 46 Bäume pro Minute; Förster II startet bei 138.
  - ~~`Basis × (1 + 0,25 × (L − 1)) × 2,5^(T − 1)`~~ **[VERALTET]** – gilt nur noch für Werte, die ausdrücklich linear wachsen (Lagerplatz, Prozent-Boni mit `growth`).
- Kosten: `Basiskosten × 2,2^(L − 1) × 16^(T − 1)`. Verarbeitungsglieder (alles, was etwas umwandelt) steigen steiler: `× 2,5^(L − 1)`. Je Level steigen die Kosten damit deutlich stärker als der Ertrag (×1,45), jedes weitere Level braucht spürbar länger zum Ansparen. Je Stufe wachsen die Kosten (×16) etwas stärker als der Ertrag (×13,8). ~~`1,6^(L − 1)` / `1,8^(L − 1)`~~ **[VERALTET]**.
- **Kosten nach Position in der Kette** (Phase 2b): Das erste Glied jeder Kette bleibt günstig (Förster kostenlos), jedes Verarbeitungsglied kostet ×1,8 gegenüber dem Glied, dessen Produkt es verbraucht – beim Bauen und je Level (`balance.costPerChainStep`). Anfangsglieder sind Hersteller, Glieder mit Abbau-Rohstoff (Holzfäller) und Glieder ohne Lieferanten in der eigenen Kette. Holz: Förster, Holzfäller ×1, Sägewerk ×1,8, Plattenwerk ×3,24. Unabhängige Quellen (Sammler, Jäger, Fischer, Feld) bleiben alle ×1. Lager behalten ihre Preise.
- **Zweit-Rohstoff ab Level 2** (Phase 2b): Jedes Verarbeitungsglied kostet ab Level 2 auch einen Rohstoff aus einer anderen Kette, nicht nur mehr vom selben (Sägewerk und Plattenwerk: + Steine; die übrigen Verarbeiter kosten ohnehin fremde Rohstoffe). Sägewerk ab Level 2 zusätzlich Seile (umgesetzt in Phase 3).
- **Hohe Level brauchen zusätzliche Rohstoffe:** Level 1–3 kosten nur die Grundkosten. Level 4 braucht zusätzlich einen weiteren Rohstoff, Level 5 zwei – aus der Liste des Zeitalters, in dem die Stufe frei wird (Steinzeit: Nahrung, Steine, Bretter; Bronzezeit: Bronze, Wissen, Quader; …, in `balance.ts`). Beispiel Förster I: Level 1–3 Bäume, Level 4 Bäume + Nahrung, Level 5 Bäume + Nahrung + Steine. Menge je Zusatz: die Hälfte der durchschnittlichen Grundkosten, gleich skaliert. Knoten können eigene Zusätze angeben oder sie abschalten. Kein Level ist je billiger als das vorige (Test).
- ~~Frühe Level kosten viele einfache Güter, späte Level wenige veredelte~~ **[VERALTET]**: Das machte Level 4 billiger als Level 3, weil veredelte Güter durch die neuen Kettenverhältnisse viel weniger wert sind (1 Brett = 0,1 Baum). Veredelte Güter kommen jetzt über die Zusatz-Rohstoffe und die Kosten höherer Stufen ins Spiel.
- **Lager wachsen geometrisch** (×2,6 je Level, ×16 je Stufe), damit Level 5 ins Lager passt. Teure Level machen so den Lagerausbau wichtig.

### ~~Zielzeiten~~ [VERALTET seit 04.12.2026]
**Es gibt keine Zielzeiten mehr.** Das Spiel dauert, so lange es dauert. Einzige Zeitregel: **keine langen Stillstände** (erste 30 min höchstens 2–3 min ohne bezahlbaren Kauf, danach höchstens 5 min; siehe `UMBAU-PLAN.md` Abschnitt 3). Die alte Tabelle bleibt nur als grobe Orientierung:

Gemessen in aktiver Spielzeit (`npm run sim`). Offline läuft das Dorf gedrosselt (siehe Abschnitt 14), real dauert es also deutlich länger.

| Aufstieg | Ziel (aktiv) |
|---|---|
| 1 → 2 | etwa 20 h |
| 2 → 3 | etwa 30 h |
| 3 → 4 | etwa 35 h |
| 4 → 5 | etwa 45 h |
| 5 → 6 | etwa 55 h |
| 6 → 7 | etwa 70 h |
| 7 → 8 | etwa 90 h |
| 8 → 9 | etwa 120 h und mehr |

Jede Epoche muss dafür genug zu tun bieten (Ketten, Gilden, Tiere, Gegenstände, Militär, Festung, Wellen), sonst ist es nur Warten. Länge entsteht durch Inhalt, Verflechtung und Hürden, nicht durch Warten.
- Alle Werte zentral in `src/data/balance.ts`, nicht im Code verstreut.
- **Nächste Stufe** braucht: Level 5 der aktuellen Stufe **und** das passende Zeitalter (Stufe II ab Zeitalter 2, Stufe III ab Zeitalter 3 …). Ab Zeitalter 9 geht es ohne weitere Zeitalter-Sperre unendlich weiter (Stufe X, XI …).
- Große Zahlen: Bibliothek für große Zahlen verwenden (z. B. `break_infinity.js`), Anzeige mit Kürzeln (k, Mio, Mrd, dann wissenschaftlich oder aa/ab …).

---

## 4. Die 9 Zeitalter (Ringe)

| # | Zeitalter | Neu in diesem Ring (Beispiele) |
|---|---|---|
| 1 | Steinzeit | Holz, Stein, Nahrung; Held; Palisade, Holzturm |
| 2 | Bronzezeit | Kupfer, Zinn, Bronze; Kaserne; Bogenturm |
| 3 | Eisenzeit | Eisenerz, Kohle, Eisen; Schmiede; Feuerturm |
| 4 | Antike | Marmor, Gold, Glaube; Wunder; Ballista |
| 5 | Mittelalter | Stahl, Burgen; Ritter; Trebuchet |
| 6 | Renaissance | Schießpulver, Bücher; Kanonenturm; Musketiere |
| 7 | Industrie | Dampf, Fabriken, Förderbänder; Mörser; Eisenbahn |
| 8 | Moderne | Öl, Strom; Elektroturm; Panzer |
| 9 | Zukunft | Silizium, Fusion; Laserturm; Drohnen; danach unendlich |

Ringe späterer Zeitalter sind unsichtbar, bis man dort ist (siehe Kernprinzip 2).

Aufstieg ins nächste Zeitalter im Dorf: kostet Rohstoffe und braucht eine Anzahl Level insgesamt. Jeder Aufstieg erlaubt die Wahl **einer Doktrin** (z. B. Handel / Krieg / Glaube), bis Prestige fest. Heureka, Keystones und Doktrinen bleiben als Systeme erhalten.

---

## 5. Reiche (Hauptäste) und wann sie erscheinen

| Reich | Erscheint | Inhalt |
|---|---|---|
| **Held** | Start | Klasse, Angriff, Verteidigung, Fähigkeiten, Führung, Ausrüstung |
| **Rohstoffe** | Start | eine Kategorie pro Rohstoff mit Produktionskette |
| **Wirtschaft** | erste Bretter produziert | Logistik (globale Boni), Lager, Handel, Automatisierung |
| **Gebäude** | 50 Bretter | Mühle, Kaserne, Schießstand, Stall, Schmiede, Ausbau der Lager |
| **Verteidigung** | erste Welle angekündigt (sie wartet, bis der Spieler sie startet) | Mauern, Türme (Typen je Zeitalter), Fallen |
| **Militär** | Kaserne gebaut | Einheiten aus den Gebäuden, jede mit eigenen Werten |
| **Wissen** | Zeitalter 2 | Forschung mit Zeit (wie Civ), Heureka-Boni |
| **Glaube & Kultur** | Zeitalter 4 | Tempel, Wunder, Kultur-Boni; verknüpft mit Priestern (Beruf), Kultur-Boni für Bewohner, Wunder als Endpunkte |
| **Gilden** | früh (erster Bewohner) | Bewohner und Berufe, siehe Abschnitt 16 |

Alle Zahlen und Freischaltbedingungen sind Vorschläge – zentral in den Daten halten.

---

## 6. Rohstoffe: Ketten pro Rohstoff

Prinzip wie Factorio: Rohstoff → Verarbeitung → besseres Produkt. Jede Stufe eines Glieds ist levelbar (1–5) und hat eigene Stufen (I, II …). Es gibt **keine feste Zahl** an Rohstoffen; späte Rohstoffe bleiben und werden ergänzt.

### Regeln für alle Ketten
- **Zerlegen vervielfacht, Veredeln verdichtet.** Gleiches Muster für alle Ketten (z. B. 1 Erzbrocken → 3 Erz, 2 Erz + 1 Kohle → 1 Barren, 2 Barren → 1 Schwert).
- Jedes Glied liefert bei gleichem Level mindestens **120 %** dessen, was das nächste verbraucht. Ein Test prüft das für alle Ketten.
- **Verbraucher nehmen nur, was da ist**, und lassen eine **Reserve** (Bäume nie unter 10).
- **Auslastungsregler** pro Glied: 0 / 25 / 50 / 75 / 100 % (ersetzt den alten Pause-Knopf; 0 % = Pause). Wer weniger auslastet, hält Rohstoffe zurück, z. B. zum Bezahlen.
- **Anzeige pro Glied/Rohstoff:** Produktion/Min, Verbrauch/Min, Netto, **Engpass-Hinweis** („Sägewerk wartet auf Stämme“, „… voll, staut sich“).
- **Wert entsteht durch Zeit:** Verarbeitungsglieder haben eine Bearbeitungszeit pro Stück, ihre Levelkosten steigen stärker als die der Sammel-Glieder.
- ~~Frühe Level kosten viele einfache Güter, späte Level wenige veredelte Güter.~~ **[VERALTET]** – ersetzt durch Zusatz-Rohstoffe ab Level 4 (Abschnitt 3).
- **Gegenstände** sind echte Güter mit eigener Kette (umgesetzt in Phase 3), Kategorie **Waffenkammer** im Reich Rohstoffe, Lager **Zeughaus**:
  - Spitzenmacher (Z1): 1 Stein → 3 Pfeilspitzen
  - Pfeilmacher (Z1): 1 Brett + 2 Spitzen → 4 Pfeile; ab Stufe II zusätzlich 2 Federn (Rezept je Stufe, `tierInputs`)
  - Bogenbauer (Z2): 2 Bretter + 1 Seil (Sehne) → 1 Bogen
  - Rüstmacher (Z2): 2 Leder → 1 Rüstung
  - Waffenschmied (Z3): 2 Eisen + 1 Brett → 1 Schwert (das Militärgebäude heißt weiter „Schmiede“)
  - Werkzeuge bleiben in der Bronze-Kette. Jeder Gegenstand zeigt „Hergestellt von“ und „Wird gebraucht für“.
  - **Sockel:** Schwerter 2, Rüstungen 2, Bögen 1 – im Blatt „Sockel: n (leer)“; Edelsteine kommen in Phase 6.
  - **Abnehmer:** Pfeile – Holzturm (Stufe II, ab Level 2), Bogenturm, Schießstand, Jäger II, Fernkämpfer; Bögen – Fernkämpfer (nicht Schleuderer; die zahlen mit Pfeilspitzen), Held-Fernwaffe ab Stufe II; Rüstungen – Fußtruppen und Reiterei ab Stufe II, Held-Rüstung ab Stufe II; Schwerter – Fußtruppen und Reiterei ab der Eisenzeit, Held-Nahkampfwaffe ab Stufe III. Einheiten zahlen Gegenstände bis zum Mittelalter.

### Logistik (Lieferung)
- Transport läuft sofort, kein eigener Beruf.
- **Lieferung startet bei 100 %** (kein Verlust am Anfang). Logistik-Knoten (Tragekörbe, Trampelpfade, Ochsenkarren …) steigern sie **multiplikativ** über 100 % hinaus (110 % × 110 % × 115 % … bis 150 %, 200 %, 300 %). Sie wirkt als Produktions-Multiplikator auf alles, was aus den **Abbauzonen** in die Stadt kommt (Stämme, Nahrung, Stein, Erze, Gold, Marmor …), nicht auf Veredeltes.
- ~~Ohne Ausbau kommt nur ein Teil an (ca. 60 %)~~ **[VERALTET]**.

### Holz (Referenzkette, zuerst komplett bauen)
| Glied | Macht | Braucht |
|---|---|---|
| **Förster** | pflanzt Bäume (Bäume/min) | – (Start-Knoten, einziger sichtbarer Knoten am Anfang) |
| **Holzfäller** | 1 Baum → **5 Stämme** (6 Bäume/min, 10 s je Baum) | Bäume (erscheint nach 20 gepflanzten Bäumen); lässt 10 Bäume stehen |
| **Sägewerk** | 1 Stamm → **2 Bretter** (12 Stämme/min, 5 s je Stamm) | Stämme; erst sichtbar, wenn der Holzfäller gebaut ist; kostet 54 Stämme, ab Level 2 auch Steine |
| **Plattenwerk** | 2 Bretter → **1 Platte** (4 Platten/min, 15 s je Platte) | Bretter; erst sichtbar, wenn das Sägewerk gebaut ist (und 200 Bretter hergestellt) |
| **Holzlager** | Lagerplatz für alle Holzprodukte | – |

Förster I liefert 10 Bäume/min. Also: **1 Baum → 5 Stämme → 10 Bretter → 5 Platten.** Ein Glied kann nur so viel verarbeiten, wie das vorherige liefert (Engpässe sichtbar machen: „Sägewerk wartet auf Stämme“).

Für den Anfang gilt (per `npm run sim` geprüft): kein Stillstand länger als 2–3 min in den ersten 30 min. Die ersten Bretter sollen nach wenigen Minuten kommen, damit sich der Start lebendig anfühlt. ~~Feste Zeiten für Platten, Förster L5 und Zeitalter 2~~ [VERALTET seit 04.12.2026]; der Aufstieg in Epoche 2 braucht ab Phase 8 Welle 50.

### Weitere Ketten (gleiches Muster)
- **Nahrung:** ein einziger Rohstoff „Nahrung“, keine Sorten. Steinzeit: Sammler → Jäger → Fischer → Feld (Getreide, Mais, Kartoffeln), Lager: **Nahrungslager**. Fleisch und Milch (Weide) zählen als Nahrung. ~~Feld → Mühle (Mehl) → Bäckerei (Brot); Kornspeicher~~ **[VERALTET]** – Getreide, Mehl und Brot sind entfallen, alte Spielstände werden umgerechnet (1 Getreide = 1, 1 Mehl = 3, 1 Brot = 2 Nahrung), Mühle und Bäckerei erstattet. Die **Windmühle** (Gebäude) gibt jetzt +10 % Nahrung je Level.
- **Weide (Tiere, ab Bronzezeit):** Schafhirte (Wolle, etwas Milch) → Weberei (2 Wolle → 1 Stoff) · Hühnerhof (Federn + Eier) · Viehweide (Schweine und Kühe: Leder + Fleisch/Milch) · Lager: **Scheune**. Wolle, Stoff, Federn und Leder kommen **nur** von Tieren; Wolle hat eine Reserve von 10. Nebel: Weberei und Hühnerhof nach dem Schafhirten, Viehweide nach dem Hühnerhof.
  - Abnehmer: Stoff und Leder für den Aufstieg in die Eisenzeit, Stoff/Leder als Zusatz-Rohstoffe für Level 4–5 der Bronzezeit-Stufen; Federn für Pfeile (Holzturm II, Bogenturm, Schießstand, Fernkämpfer, Heldenbogen II, Jäger II); Leder für Rüstungen und Ausrüstung (Heldenrüstung II, Kaserne II, Stall, Fußtruppen/Reiterei ab Stufe II, Feld II); Stoff z. B. Sammler II, Fischer II, Zeitalter-Kosten der Eisenzeit.
  - Gegenstände (Schwerter, Rüstungen, Bögen, Pfeile) gibt es seit Phase 3 (Waffenkammer).
- **Stein:** Steinsammler → Steinbruch → Steinmetz (Quader); Lager: Steinlager
- **Schilf** (Phase 3): Schilfsammler am Ufer (Epoche 1, 8 Schilf/min) → Seilerei (2 Schilf → 1 Seil) → Seile; Lager: Schilfschuppen. Die Kategorie erscheint mit dem Sägewerk. Seile für Bögen und zum Binden von Balken (Sägewerk ab Level 2, Palisade ab Level 2, Langhaus, Holzfällerlager), Schilf direkt für die Tragekörbe.
- **Pfeile in der Kettenansicht** nur zwischen Gliedern, bei denen das zweite wirklich das Produkt des vorigen verbraucht; unabhängige Quellen stehen ohne Pfeil untereinander.
- **Kupfer + Zinn → Bronze:** Mine → Schmelze → Gießerei
- **Eisen:** Eisenmine + Köhlerei (Kohle) → Rennofen → Hochofen → (Mittelalter) Stahlwerk (Eisenerz + Kohle → Eisen → Stahl)
- **Gold:** Goldwäsche → Goldmine → Münzprägung
- **Wissen:** Lagerfeuer → Schreiber → Bibliothek → Universität
- **Später:** Schießpulver, Dampf, Öl, Strom, Silizium

Nur **abgebaute** Rohstoffe brauchen eine Zone im äußeren Ring (etwa 8 Abbauzonen: Wald, Felder, Steinbruch, Minen, Kohle, Weide …). Veredeltes entsteht in der Stadt.

Rohstoffe werden in **pro Minute** angezeigt (passt besser zu „10 Bäume pro Minute“), intern pro Sekunde gerechnet.

---

## 7. Held

Erster Schritt: **Klassenwahl Nahkampf oder Fernkampf** (gilt bis Prestige). Die Klasse bestimmt, welche Fähigkeiten und Werte es gibt.

Unteräste (jeweils ein radialer Unterbaum, Knoten mit Level 1–5 und Stufen):
- **Angriff:** Schlagstärke, Schlaggeschwindigkeit, Schlagreichweite, Kritische Treffer
  - Nahkampf zusätzlich: Flächenschlag, Rüstungsbrecher
  - Fernkampf zusätzlich: Durchschuss, Mehrfachpfeil, gezielter Schuss (gegen Fliegende)
- **Verteidigung:** Leben, Rüstung, Regeneration, Ausweichen
- **Fähigkeiten (klassenabhängig, aktiv mit Abklingzeit):**
  - Nahkampf: Wirbelwind, Ansturm, Erdstoß, Kampfschrei
  - Fernkampf: Pfeilhagel, Giftpfeil, Falle legen, Adlerauge
- **Führung:** Boni für das Dorf (Produktion, Einheiten, Türme)
- **Ausrüstung:** Waffe, Rüstung vom Schmied – Stufen folgen den Zeitaltern (Keule → Bronzeschwert → Eisenklinge …)
- **Schmuck** [GEPLANT: Phase 6] als eigener Zweig unter Ausrüstung. Jedes Teil hat einen festen Pool aus 3–4 Boni, Höhe etwa 3–20 %:
  - **Halskette:** Leben, Ausdauer, Standhaftigkeit, Resistenz
  - **Armband:** Stärke, Schlaggeschwindigkeit, Schlagreichweite
  - **Ohrringe:** Beweglichkeit, Ausweichen, Geschicklichkeit
  - **Zufallsboni beim Aufleveln:** Jedes Level würfelt einen Bonus aus dem Pool des Teils, Art und Höhe zufällig (nur über einen Zufallsgenerator mit Startwert, damit Tests und Sim wiederholbar sind). **Neuwürfeln** kommt mit Phase 6.
- **Edelsteine/Diamanten** [GEPLANT: Phase 6]: sehr seltener, teurer Rohstoff für die Ausrüstung. Verschiedene Sorten mit Zufallswerten, veredelbar (z. B. Stein der Hast = schneller, Stein des Widerstands).
- **Ausdauer** [GEPLANT: Phase 6]: Ein Ausdauer-Balken sinkt, während der Held kämpft. Ist er leer, zieht sich der Held **nicht** zurück, sondern kämpft mit **70 % Leistung** weiter. Ausdauer-Boni verlängern den Balken und heben diese Untergrenze (höchstens 90 %). Zwischen den Wellen füllt er sich wieder auf.

Der Held kämpft in jeder Welle mit. Erfahrung/Ruhm aus Wellen bezahlt seine Knoten. Die Klassenwahl bleibt bis zum nächsten Prestige endgültig.

---

## 8. Gebäude und Militär

**Gebäude** (eigenes Reich, Strang mit Mühle, Kaserne, Schießhaus, Stall, Holzfällerlager …): Mühle, Kaserne, Schießstand, Stall, Schmiede, Werkstatt, Holzfällerlager-Ausbau, Lagerhäuser. Jedes Gebäude ist levelbar und schaltet Einheiten oder Boni frei.

**Militär:** Einheiten entstehen aus den Gebäuden.
- Kaserne → Keulenkrieger, Speerträger, **Schwertkämpfer**, Pikenier …
- Schießstand → Schleuderer, Bogenschütze, Armbrust, Musketier …
- Stall → Späher, Reiter, Ritter …
- Jede Einheit hat eigene levelbare Werte: **Angriff, Verteidigung, Leben, Tempo**. ~~Anzahl (Trupp-Größe, levelbar)~~ **[VERALTET]** → [GEPLANT: Phase 5]:
  - Einheiten werden **ausgebildet** (mit Ausbildungszeit); die Anzahl kommt aus der Ausbildung, Level verbessern nur die Werte.
  - Kosten: Nahrung, später Nahrung + Stoff, dazu **Ausrüstung** (Schwertkämpfer braucht ein Schwert vom Schmied).
  - **Kein Unterhalt.** Nahrung bleibt knapp, weil Wellen wachsen und **Soldaten sterben können**.

---

## 9. Verteidigung und Türme

- **Mauern:** Leben, Reparatur, Ausbau (Palisade → Steinmauer → Burgmauer → Beton …).
- **Türme:** Typen werden pro Zeitalter freigeschaltet: Holzturm, Bogenturm, Feuerturm, Ballista, Trebuchet, Kanonenturm, Mörser, **Elektroturm**, Laserturm.
- Jeder Turm: Level 1–5 und Stufen, plus **eine Spezialisierung zur Wahl** (bis Prestige fest), z. B. **Reichweite**, **Mehrfachschuss**, **Schaden**, **Verlangsamung** (je Turmtyp passende Auswahl; Feuerturm: Brand-Schaden über Zeit; Elektroturm: Kettenblitz).
- **Fallen:** Gruben, Pech, Minen … (verlangsamen, Flächenschaden).

### Festung [GEPLANT: Phase 7]
- **Drei Ringe:** **Stadtkern** (Hauptgebäude, Held, Militär), **äußere Stadt** (Verarbeitung: Sägewerk, Mühle, Schmied, Schmelze, Steinmetz, Wohnhaus …), **äußerer Ring** (Rohstoffzonen). Jeder neue abgebaute Rohstoff bringt eine Zone und das passende Gebäude in der Stadt. In frühen Zeitaltern liegen die Zonen ungeschützt draußen.
- **Turmplätze:** innen **8**, Mitte **12**, außen **16**. Jeder Turm wird **einzeln** freigeschaltet, gelevelt und ausgerüstet (Spitzen, Munition, Panzerung vom Schmied).
- **Reihenfolge:** Turm 1 auf der Seite, aus der am Anfang die Wellen kommen; Turm 2 gegenüber; dann die Seiten; dann die Diagonalen.
- Erst wenn **alle 8 inneren Türme** stehen, kann die mittlere Mauer gebaut werden, danach Turm 1 der zweiten Reihe.
- Am Anfang nur **Pfeiltürme**. Ein **Pfeil braucht Holz** (Schaft) **und eine Spitze vom Schmied**, später auch Federn.
- Turmtypen über die Zeitalter: Pfeil, Speerschleuder, Feuer, Katapult, Kanone, Elektro, jeweils mit Spezialisierungswahl (Reichweite oder Mehrfachschuss …).
- **Plan pro Zeitalter:** Z1 Palisade, Türme 1–3, nur Pfeile · Z2 Steinmauer innen, Türme 4–6, Speerschleuder · Z3 Türme 7–8, mittlere Mauer als Palisade · Z4 mittlere Steinmauer, Ring 2 Türme 1–6, Feuer · Z5 Ring 2 Türme 7–12, Katapult · Z6 äußere Mauer, Ring 3 Türme 1–8 · Z7 Ring 3 Türme 9–16, Kanone · Z8+ Elektro, Stahlmauern.
- Im Skilltree **drei Tabs:** Kern, Stadt, Ring.
- Türme, Gebäude und Zonen bekommen **feste Platz-IDs** (für die spätere 3D-Karte, Abschnitt 17).

---

## 10. Wellen und Kampf

- Wellen **starten nie von selbst**. Die erste Welle wird angekündigt und wartet, bis der Spieler „Welle starten“ tippt (kein Countdown). Danach startet der Spieler jede Welle selbst; die **Wachglocke** ist eine freiwillige Automatik, die man selbst einschaltet (Niederlage schaltet sie ab).
- **Gegner-Wissen nur durch Aufklärung** (Phase 2c): Ohne Aufklärung zeigt die Wellen-Tafel nur Wellennummer, „Boss“, das letzte Ergebnis und die eigenen Werte – keine Gegnerwerte, keine Sieg-Prognose. Die Kategorie **Aufklärung** (Reich Verteidigung, erscheint mit der ersten angekündigten Welle) schaltet das Wissen schrittweise frei:
  - Spähtrupp: Level 1 Anzahl und Gegnertypen, Level 2 Leben und Schaden
  - Kundschafter: Level 1 Tempo, Rüstung, fliegend; Level 3 Boss-Werte
  - Kriegsrat: Level 1 übernächste Welle; Level 3 Sieg-Prognose
  - Welcher Knoten was freischaltet, steht in den Daten (Effekt `intel`); die Knoten geben dazu kleine Boni (Ruhm, Verlangsamung, Türme).
- **Gegner-Übersicht** (Knopf „Gegner“ in der Wellen-Tafel): je Gegnertyp der aktuellen und nächsten Welle Name im Zeitalter, Anzahl, Leben, Schaden, Tempo, Rüstung, fliegend; der nächste Boss mit seiner Welle; Wachstum je Welle; eigene Stärke (Held, Türme, Mauer) zum Vergleich. Es zeigt nur, was die Aufklärung freigeschaltet hat; der Rest steht als „???“ mit Hinweis auf den Knoten (antippbar). Die eigene Stärke ist immer sichtbar.
- [GEPLANT: Phase 6] **Held-Ultimates**: sehr starke aktive Fähigkeiten je Klasse, erforschbar erst nach Welle 50 (weitere bei 100, 150 …; Grenzen nach Phase 8 festlegen).
- [GEPLANT: Phase 8] Der Aufstieg in Epoche 2 braucht mindestens **Welle 50**; die Wellenstärke wird ohne harte Wand abgestimmt (keine feste Zielzeit, aber kein Stillstand). Stärke wächst exponentiell (z. B. ×1,15 pro Welle), alle 10 Wellen ein **Boss**.
- Gegnertypen je Zeitalter: normal, schnell, gepanzert, **fliegend** (nur Fernkampf/Türme treffen), Bosse.
- Kampf wird **abstrakt simuliert** (keine Grafik): Schaden pro Sekunde von Türmen + Einheiten + Held gegen Leben/Rüstung der Gegner über die Zeit, bis die Gegner die Mauer erreichen. Ergebnis als kurzes Kampfprotokoll und Fortschrittsbalken.
- Sieg: Ruhm, Beute, Heureka-Fortschritt. Niederlage: Verlust eines Teils der Rohstoffe, etwas Ruhm.
- [GEPLANT: Phase 8] Zeitalter 1–2: Wellen aus **einer** Richtung, ab spätestens Zeitalter 3 von **allen Seiten**; sie treffen zuerst auf die äußerste vorhandene Mauer.
- [GEPLANT: Phase 8] Gegner können **alles** beschädigen und zerstören (Gebäude, Mauern, Türme, Zonen). Beschädigtes produziert anteilig weniger, Zerstörtes gar nichts. **Reparatur** nach der Welle: etwa 30 % der Baukosten, braucht Zeit; der Baumeister macht es schneller. Konkrete Schadenswerte und Lebenspunkte werden im Balancing festgelegt.

---

## 11. Forschung (Wissen)

- Forschungen kosten Wissen **und Zeit** (Warteschlange wie Civ).
- **Heureka:** Bestimmte Spielaktionen halbieren die Forschungszeit (z. B. 100 Gegner mit Bögen besiegt → „Armbrust“).
- Forschung schaltet Knoten, Stufen und Zeitalter-Voraussetzungen frei.
- **Boni je Forschung bzw. je Level: +10 %** (große Sprünge höchstens +15 %). ~~+30 %~~ **[VERALTET]** – zu stark, weil die Boni mit Gebäude-Level, Held und Schmuck multipliziert werden.
- **Keystones mit Haken** [GEPLANT: Phase 9]: starke Knoten mit einem spürbaren Nachteil.

---

## 12. Prestige: „Neues Zeitalter der Menschheit“

- Verfügbar ab Zeitalter 4 (Vorschlag). Setzt alles zurück außer dem **Vermächtnis**.
- Belohnung: Vermächtnis-Punkte, berechnet aus höchstem Zeitalter, höchster Welle und Gesamt-Leveln.
- **Vermächtnis-Baum** (eigener radialer Baum, dauerhaft): schnellerer Start, Startrohstoffe, mehr Offline-Zeit, Start in höherem Zeitalter, zusätzliche Fähigkeits-Plätze, neue Völker.
- Vermächtnis-Baum, Vermächtnis-Punkte und Rekorde bleiben, alles andere wird zurückgesetzt.
- Beim Prestige darf man Held-Klasse, Turm-Spezialisierungen und Doktrinen neu wählen.
- Später denkbar: zweite Prestige-Schicht („Dynastie“).

---

## 13. Der langsame Start (erste Minuten, Drehbuch)

1. Bildschirm: nur Dorf, Ast **Rohstoffe** und Ast **Held**. In Rohstoffe nur **Holz**, darin nur **Förster I (Level 0)**.
2. Spieler stellt den Förster ein (kostenlos oder 5 Nahrung). Er pflanzt langsam Bäume (z. B. 10/min).
3. Nach 20 Bäumen erscheint **Holzfäller**. Stämme beginnen.
4. Nach den ersten Stämmen erscheint **Sägewerk**, dann **Holzlager** (Lager wird voll → Grund zum Ausbauen). Erste Bretter nach 3–5 Minuten.
5. Wenn das Sägewerk steht und 200 Bretter gemacht sind: **Plattenwerk** (erste Platten nach etwa 15 Minuten).
6. Parallel im Held: **Klassenwahl**, danach erster Angriffsknoten.
7. Nach wenigen Minuten erste Welle angekündigt → Reich **Verteidigung** erscheint. Die Plünderer warten, bis der Spieler die Welle startet.
8. Nahrung erscheint als zweite Rohstoff-Kategorie, wenn der Held Hunger hat oder für den ersten Bau benötigt wird.

Ziel: Die ersten 10 Minuten fühlen sich an wie ein Rätsel, das sich langsam öffnet.

---

## 14. Weitere Systeme

- **Startbildschirm:** Titel mit Zierbild (Dorf, Ringe, Äste), Karte „Dein Dorf“ (Zeitalter, Spielzeit, zuletzt gespielt), Knöpfe Weiterspielen, Neues Spiel (mit Bestätigung und „Erst sichern“), Spielstand laden (Datei oder Text), Sichern (als Datei), Löschen (mit Bestätigung). Darunter Version und „Was ist neu?“ (`src/data/changelog.ts`); nach Updates mit `newGame` empfiehlt er ein neues Spiel. Auf dem Startbildschirm steht die Zeit still, der Offline-Fortschritt wird erst beim Weiterspielen verrechnet. Aus dem Spiel führt „Zum Startbildschirm“ in den Einstellungen zurück.
- **Offline-Fortschritt** mit „Willkommen zurück“-Zusammenfassung. Angerechnet werden bis zu 8 h (über Knoten erweiterbar). Offline arbeitet das Dorf nur mit **gedrosselter Leistung**: Steinzeit 20 %, jedes Zeitalter +10 %, Zukunft 100 % (Produktion, Forschung und Wellen-Uhr laufen entsprechend langsamer). Boni auf die Offline-Leistung laufen über die Kennzahl `offline%` (höchstens 100 %).
- **[SPÄTER, Mindmap]** Schnellerer Offline-Fortschritt gegen Echtgeld oder Werbung. Nicht jetzt bauen; die Kennzahl `offline%` ist der Anschluss dafür.
- **Speichern** automatisch (localStorage, versioniert, mit Migration), Export/Import als Text.
- **Einstellungen:** Zahlenformat, Dunkel/Hell, Spieltempo nur im Entwicklermodus.
- **Statistik** und **Chronik** (Ereignisprotokoll).

---

## 15. Oberfläche (mobile-first)

- Hochformat, Daumen-bedienbar, Tippziele mindestens 44 px.
- Radiale Bäume mit Pinch-Zoom und Verschieben, Ringe beschriftet.
- Farben je Reich wie im Prototyp (Rohstoffe Braun-Orange, Wirtschaft Gold, Verteidigung Rot, Wissen Blau, Militär Grün, Held Violett).
- Schrift: Cinzel für Überschriften, Source Sans 3 für Text.
- Spielbar im Browser (PWA, „Zum Home-Bildschirm“), später mit Capacitor als echte iOS-/Android-App.


---

## 16. Gilden: Bewohner und Berufe

- Neuer Ast **„Gilden“**.
- **Bewohner kaufen:** Der erste ist gratis, jeder weitere wird teurer (Vorschlag ×1,5). **Kein laufender Unterhalt.**
- **Kosten:** In Zeitalter 1 nur **Nahrung**. Sobald es **Stoff** gibt, kostet jeder Bewohner **Nahrung + Stoff** (gilt auch für Soldaten).
- **Ein einziges Wohnhaus**, jedes Level +5 Bewohner. **Namen und Geschlecht** zufällig (über Zufallsgenerator mit Startwert).
- **Zwei Ebenen:**
  - **Skilltree:** Beruf-Level und Talente gelten für alle Bewohner mit diesem Beruf (z. B. „Holzfäller Lv 3“ = ×1,45 für alle Holzfäller).
  - **Bewohnerkarte:** Jeder Bewohner hat eigene Werte für **jeden** Beruf; gelernt wird nur der Beruf, den er gerade ausübt (Lernen durch Tun).
  - Erreichbar aus dem Baum (Beruf → Liste → Karte) und über ein Menü „Bewohner“.
  - Beispiel: 10 Bäume/min × 1,45 (Beruf) × 1,62 (Bewohnerin) = 23 Bäume/min.
- **Berufe pro Zeitalter:** Z1 Sammler, Holzfäller, Jäger, Fischer, Bauer · Z2 Hirte, Steinmetz, Zimmermann, Köhler, Gerber · Z3 Bergmann, Schmelzer, Schmied, Bogenbauer · später Baumeister, Händler, Gelehrter, Priester, Miliz · Moderne Mathematiker, Physiker, Chemiker, Ingenieur (ggf. Arzt).
- **Bewohner sterben nicht**, sie werden verwundet und fallen eine Zeit aus. Das **Krankenhaus** heilt sie schneller.
- **Ab etwa Zeitalter 4** kämpfen Bewohner mit (Beruf **Miliz**) und sammeln Kampferfahrung.
- **Umsetzung (Phase 4):**
  - **Arbeitsplätze:** Jedes Kettenglied hat je Stufe einen Arbeitsplatz. Ein leerer Platz arbeitet mit 65 %.
  - **Grundwerte:** Bewohner kosten 6 Nahrung (×1,5), mit Stoff + 3 Stoff. Platzgrenze 3 + 5 je Wohnhaus-Level.
  - **Gilden:**
    - Gilden-Level +15 % je Level. Talent „Lehrlinge“ +25 % Lerntempo, Talent „Meisterstück“ +8 %.
    - Eine Gilde erscheint mit dem ersten Glied ihres Berufs. Ihr Ring ist der kleinere Wert aus Berufsliste und Ring des Glieds (Zimmermann wegen Sägewerk schon Z1).
  - **Lernen:** Fähigkeit = 1 + 0,8 × (1 − 0,5^(Minuten/90)). Gelernt wird nur, wenn das Glied läuft, auch offline.
  - **Automatik:** Automatisches Einteilen ist abschaltbar. Selbst Eingeteilte bleiben, wo sie sind.
  - **Verwundung:** Eine verlorene Welle verwundet 25 % der Bewohner für 5 min. Das Krankenhaus (Dorf) gibt +30 % Heiltempo je Level.

---

## 17. Ideen für später (Architektur offen halten)

- **3D-Karte** (nicht bauen): Hinter dem Skilltree eine Karte mit Hauptgebäude in der Mitte und **festen Plätzen** für Gebäude, Mauern und Türme; eine Karte mit drei Zoomstufen (Kern, Stadt, Ring). Wellen könnte man dort selbst verteidigen. Freigeschaltet wird weiterhin **nur über den Skilltree**; Nebel gilt auch auf der Karte. Als eigenes Modul, ohne die Skilltree-Logik umzubauen. Dafür bekommen Türme, Gebäude und Zonen feste Platz-IDs.
- **Rezepte mit Spezialwirkung** (nicht entschieden): Eine Küche macht aus Nahrung Mahlzeiten mit zeitweisem Bonus (z. B. „Kriegsmahl“ +15 % Angriff vor einer Welle). Das Grundsystem „ein Rohstoff Nahrung“ bleibt.
- **Neue Inhalte nach Zeitalter 9** per Update.
- Ideen aus `PROJEKTWISSEN.md` F nur, wenn eine Phase sie ausdrücklich nennt (Keystones mit Haken sind gesetzt, Phase 9).
