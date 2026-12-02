# Zeitalter der Bäume – Spieldesign

Ein Incremental-/Idle-Spiel fürs Handy, das **nur aus Skillbäumen** besteht. Es gibt keine Karte und keine Grafik-Spielwelt, nur Bäume, Zahlen und Entscheidungen. Inhaltlich ist es ein Crossover aus Age of Empires (Zeitalter, Völker, Einheiten), Civilization (Forschung, Kultur, Wunder), Factorio (Produktionsketten, Automatisierung) und Tower Defense (Türme, Wellen).

Optische Referenz: `prototyp-v2.html` (zweiter Prototyp). Die Dorf-Übersicht dort als **radialer Baum** gefällt sehr gut und ist der Stil für alle Baum-Ebenen. Die Tabellen-Ansicht der Bäume im Prototyp ist **nicht** gewünscht – Bäume müssen echte Bäume sein.

---

## 1. Kernprinzipien

1. **Alles ist ein Baum.** Jede Ebene ist ein radialer Baum, den man antippt, um tiefer zu gehen. Erst auf der untersten Ebene (z. B. „Holz“) öffnet sich eine Detailliste mit den levelbaren Knoten.
2. **Man sieht nicht alles.** Am Anfang sieht man nur das Dorf in der Mitte und zwei Äste: **Held** und **Rohstoffe**. Neue Äste, Kategorien und Knoten erscheinen erst, wenn ihre Voraussetzung erfüllt ist. Direkte Nachbarn von Freigeschaltetem erscheinen als Silhouette „???“ (Neugier).
3. **Leveln statt nur Freischalten.** Jeder Knoten hat **Level 1 bis 5**, jedes Level wird teurer und stärker. Nach Level 5 öffnet sich die **nächste Stufe** desselben Knotens (Förster I → Förster II → Förster III …). Das skaliert **unendlich**.
4. **Sehr langsamer Start.** Die ersten Minuten sind bewusst karg: ein einziger Förster, der Bäume pflanzt. Alles andere ergibt sich daraus.
5. **Entscheidungen mit Gewicht.** Held: Nahkampf **oder** Fernkampf. Türme: Reichweite **oder** Mehrfachschuss **oder** … Diese Wahl gilt bis zum nächsten Prestige.
6. **Zeitalter als Ringe.** 9 Zeitalter = 9 Ringe nach außen. Jeder Ring öffnet neue Knoten, Stufen, Turmtypen, Einheiten und Rohstoffe.
7. **Prestige.** Neustart gegen dauerhafte Boni (Vermächtnis-Baum).

---

## 2. Aufbau und Navigation (3 Ebenen)

```
Ebene 1  Dorf (Mitte) ── Reiche (Hauptäste): Held, Rohstoffe, Wirtschaft, Gebäude, Verteidigung, Militär, Wissen, Glaube …
            Zeitalter-Ringe um das Dorf (1 bis 9)
Ebene 2  Ein Reich als eigener radialer Baum, z. B. Rohstoffe → Holz, Stein, Nahrung, Erze, Kohle, Gold …
            Auch hier Zeitalter-Ringe: Kategorien weiter außen kommen erst in späteren Zeitaltern
Ebene 3  Eine Kategorie, z. B. Holz → Detailliste/Kette: Förster, Holzfäller, Sägewerk, Plattenwerk, Holzlager …
            Jeder Eintrag: Stufe (I, II, III …), Level 1–5, aktueller Effekt, nächster Effekt, Kosten, Button „Leveln“
```

- Ebene 1 und 2 sind **radiale SVG-Bäume** mit Zoom und Verschieben (Pinch/Drag auf dem Handy), Mitte = Ursprung, Linien zu den Ästen, Ringe = Zeitalter.
- Gesperrte Ringe sind gestrichelt, nicht erreichte Äste unsichtbar oder „???“.
- Antippen eines Astes → Ebene tiefer (Animation: hineinzoomen). Zurück per Breadcrumb („Dorf › Rohstoffe › Holz“) und Wischgeste.
- Ebene 3 darf die Listen-/Tabellenform haben, aber als **Kette** dargestellt (Pfeile zwischen Förster → Holzfäller → Sägewerk → Plattenwerk), damit man die Produktionskette sieht.
- Unten ein **Blatt (Bottom Sheet)** mit Details zum gewählten Knoten und großem Button „Leveln“.
- Oben fixiert: Rohstoffleiste (nur bekannte Rohstoffe), Wellen-Knopf.

---

## 3. Level- und Stufensystem (unendlich skalierend)

Jeder levelbare Knoten hat **Stufe T** (1, 2, 3 …, römisch angezeigt) und **Level L** (1–5).

- Effekt (Beispiel Produktion): `Basis × (1 + 0,25 × (L − 1)) × Stufenfaktor^(T − 1)`
  - Förster I: 10 / 12,5 / 15 / 17,5 / 20 Bäume pro Minute (Wunsch aus dem Gespräch: 10, 12, 15 …)
  - Stufenfaktor z. B. 2,5 → Förster II startet bei 25 Bäumen/min
- Kosten: `Basiskosten × 1,6^(L − 1) × 6^(T − 1)` – Werte zentral in einer Balancing-Datei, nicht im Code verstreut.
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

Aufstieg ins nächste Zeitalter im Dorf: kostet Rohstoffe und braucht eine Anzahl Level insgesamt. Jeder Aufstieg erlaubt die Wahl **einer Doktrin** (z. B. Handel / Krieg / Glaube), bis Prestige fest.

---

## 5. Reiche (Hauptäste) und wann sie erscheinen

| Reich | Erscheint | Inhalt |
|---|---|---|
| **Held** | Start | Klasse, Angriff, Verteidigung, Fähigkeiten, Führung, Ausrüstung |
| **Rohstoffe** | Start | eine Kategorie pro Rohstoff mit Produktionskette |
| **Wirtschaft** | erste Bretter produziert | Logistik (globale Boni), Lager, Handel, Automatisierung |
| **Gebäude** | 50 Bretter | Mühle, Kaserne, Schießstand, Stall, Schmiede, Ausbau der Lager |
| **Verteidigung** | erste Welle gesehen (Welle kommt nach ein paar Minuten) | Mauern, Türme (Typen je Zeitalter), Fallen |
| **Militär** | Kaserne gebaut | Einheiten aus den Gebäuden, jede mit eigenen Werten |
| **Wissen** | Zeitalter 2 | Forschung mit Zeit (wie Civ), Heureka-Boni |
| **Glaube & Kultur** | Zeitalter 4 | Tempel, Wunder, Kultur-Boni |

Alle Zahlen und Freischaltbedingungen sind Vorschläge – zentral in den Daten halten.

---

## 6. Rohstoffe: Ketten pro Rohstoff

Prinzip wie Factorio: Rohstoff → Verarbeitung → besseres Produkt. Jede Stufe eines Glieds ist levelbar (1–5) und hat eigene Stufen (I, II …).

### Holz (Referenzkette, zuerst komplett bauen)
| Glied | Macht | Braucht |
|---|---|---|
| **Förster** | pflanzt Bäume (Bäume/min) | – (Start-Knoten, einziger sichtbarer Knoten am Anfang) |
| **Holzfäller** | fällt Bäume → Stämme | Bäume (erscheint nach 20 gepflanzten Bäumen) |
| **Sägewerk** | Stämme → Bretter (z. B. 10/min) | Stämme |
| **Plattenwerk** | Bretter → Platten (z. B. 25/min bei höherem Level) | Bretter |
| **Holzlager** | Lagerplatz für alle Holzprodukte | – |

Wichtig: Ein Glied kann nur so viel verarbeiten, wie das vorherige liefert (Engpässe sichtbar machen: „Sägewerk wartet auf Stämme“).

### Weitere Ketten (gleiches Muster)
- **Nahrung:** Sammler → Jäger → Feld → Mühle (Mehl) → Bäckerei (Brot); Lager: Kornspeicher
- **Stein:** Steinsammler → Steinbruch → Steinmetz (Quader); Lager: Steinlager
- **Kupfer/Zinn → Bronze:** Mine → Schmelze → Gießerei
- **Eisen:** Eisenmine + Köhlerei (Kohle) → Rennofen → Hochofen → (Mittelalter) Stahlwerk
- **Gold:** Goldwäsche → Goldmine → Münzprägung
- **Wissen:** Lagerfeuer → Schreiber → Bibliothek → Universität
- **Später:** Schießpulver, Dampf, Öl, Strom, Silizium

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
- **Ausrüstung:** Waffe, Rüstung, Schmuck – Stufen folgen den Zeitaltern (Keule → Bronzeschwert → Eisenklinge …)

Der Held kämpft in jeder Welle mit. Erfahrung/Ruhm aus Wellen bezahlt seine Knoten.

---

## 8. Gebäude und Militär

**Gebäude** (eigenes Reich): Mühle, Kaserne, Schießstand, Stall, Schmiede, Werkstatt, Holzfällerlager-Ausbau, Lagerhäuser. Jedes Gebäude ist levelbar und schaltet Einheiten oder Boni frei.

**Militär:** Einheiten entstehen aus den Gebäuden.
- Kaserne → Keulenkrieger, Speerträger, **Schwertkämpfer**, Pikenier …
- Schießstand → Schleuderer, Bogenschütze, Armbrust, Musketier …
- Stall → Späher, Reiter, Ritter …
- Jede Einheit hat eigene levelbare Werte: **Angriff, Verteidigung, Leben, Tempo**, und eine Anzahl (Trupp-Größe, levelbar).

---

## 9. Verteidigung und Türme

- **Mauern:** Leben, Reparatur, Ausbau (Palisade → Steinmauer → Burgmauer → Beton …).
- **Türme:** Typen werden pro Zeitalter freigeschaltet: Holzturm, Bogenturm, Feuerturm, Ballista, Trebuchet, Kanonenturm, Mörser, **Elektroturm**, Laserturm.
- Jeder Turm: Level 1–5 und Stufen, plus **eine Spezialisierung zur Wahl** (bis Prestige fest), z. B. **Reichweite**, **Mehrfachschuss**, **Schaden**, **Verlangsamung** (je Turmtyp passende Auswahl; Feuerturm: Brand-Schaden über Zeit; Elektroturm: Kettenblitz).
- **Fallen:** Gruben, Pech, Minen … (verlangsamen, Flächenschaden).

---

## 10. Wellen und Kampf

- Wellen kommen in festen Abständen (erst manuell, später Automatik). Stärke wächst exponentiell (z. B. ×1,15 pro Welle), alle 10 Wellen ein **Boss**.
- Gegnertypen je Zeitalter: normal, schnell, gepanzert, **fliegend** (nur Fernkampf/Türme treffen), Bosse.
- Kampf wird **abstrakt simuliert** (keine Grafik): Schaden pro Sekunde von Türmen + Einheiten + Held gegen Leben/Rüstung der Gegner über die Zeit, bis die Gegner die Mauer erreichen. Ergebnis als kurzes Kampfprotokoll und Fortschrittsbalken.
- Sieg: Ruhm, Beute, Heureka-Fortschritt. Niederlage: Verlust eines Teils der Rohstoffe, etwas Ruhm.

---

## 11. Forschung (Wissen)

- Forschungen kosten Wissen **und Zeit** (Warteschlange wie Civ).
- **Heureka:** Bestimmte Spielaktionen halbieren die Forschungszeit (z. B. 100 Gegner mit Bögen besiegt → „Armbrust“).
- Forschung schaltet Knoten, Stufen und Zeitalter-Voraussetzungen frei.

---

## 12. Prestige: „Neues Zeitalter der Menschheit“

- Verfügbar ab Zeitalter 4 (Vorschlag). Setzt alles zurück außer dem **Vermächtnis**.
- Belohnung: Vermächtnis-Punkte, berechnet aus höchstem Zeitalter, höchster Welle und Gesamt-Leveln.
- **Vermächtnis-Baum** (eigener radialer Baum, dauerhaft): schnellerer Start, Startrohstoffe, mehr Offline-Zeit, Start in höherem Zeitalter, zusätzliche Fähigkeits-Plätze, neue Völker.
- Beim Prestige darf man Held-Klasse, Turm-Spezialisierungen und Doktrinen neu wählen.
- Später denkbar: zweite Prestige-Schicht („Dynastie“).

---

## 13. Der langsame Start (erste Minuten, Drehbuch)

1. Bildschirm: nur Dorf, Ast **Rohstoffe** und Ast **Held**. In Rohstoffe nur **Holz**, darin nur **Förster I (Level 0)**.
2. Spieler stellt den Förster ein (kostenlos oder 5 Nahrung). Er pflanzt langsam Bäume (z. B. 10/min).
3. Nach 20 Bäumen erscheint **Holzfäller**. Stämme beginnen.
4. Nach den ersten Stämmen erscheint **Sägewerk**, dann **Holzlager** (Lager wird voll → Grund zum Ausbauen).
5. Parallel im Held: **Klassenwahl**, danach erster Angriffsknoten.
6. Nach wenigen Minuten erste Welle angekündigt → Reich **Verteidigung** erscheint.
7. Nahrung erscheint als zweite Rohstoff-Kategorie, wenn der Held Hunger hat oder für den ersten Bau benötigt wird.

Ziel: Die ersten 10 Minuten fühlen sich an wie ein Rätsel, das sich langsam öffnet.

---

## 14. Weitere Systeme

- **Offline-Fortschritt** (Standard 2 h, über Knoten erweiterbar), mit „Willkommen zurück“-Zusammenfassung.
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
