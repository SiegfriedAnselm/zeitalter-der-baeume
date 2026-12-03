# Zeitalter der Bäume – Projektwissen (Übergabe an Claude Code)

Stand: 03.12.2026. Diese Datei fasst **alles** zusammen, was in den Chats zum Spiel besprochen und entschieden wurde.
Sie ist die Grundlage für den nächsten Auftrag an Claude Code. Die Mindmap (Artefakt) enthält dieselben Punkte in Kurzform; diese Datei hat die Details und den Kontext.

**Aufbau dieser Datei**
- A. Grundidee und Technik
- B. Entschiedene Regeln (umsetzen)
- C. Was bereits als Auftrag an Claude Code ging
- D. Offene Fragen (vor oder während der Umsetzung klären)
- E. Ideen für später (NICHT jetzt umsetzen, aber in der Architektur mitdenken)
- F. Ideen-Pool aus dem Spielevergleich (Vorschläge, noch nicht entschieden)
- G. Hinweise für Claude Code

Legende: **[ENTSCHIEDEN]** = so umsetzen · **[VORSCHLAG]** = von Claude vorgeschlagen, vom Spieler noch nicht ausdrücklich bestätigt · **[OFFEN]** = muss noch entschieden werden · **[SPÄTER]** = Update / späteres Modul

---

## A. Grundidee und Technik

### A.1 Grundidee [ENTSCHIEDEN]
- Handyspiel (Hochformat, mit dem Daumen bedienbar), Incremental/Idle.
- Crossover aus **Age of Empires** (Zeitalter, Einheiten), **Civilization** (Forschung, Wissen), **Factorio** (Produktionsketten) und **Tower Defense** (Türme, Wellen).
- Das Spiel besteht **nur aus Skillbäumen**. Keine Spielwelt-Grafik (die 3D-Karte kommt erst später, siehe E).
- **Komplex und endlos.**
- **Zäher Start, aber spürbarer Fortschritt.** Langsam am Anfang ist gewollt, Stillstand nicht.
- Optik: radialer Baum wie im Prototyp (`prototyp-v2.html`). Bäume müssen echte Bäume sein, keine Tabellen. Erst auf der untersten Ebene (z. B. „Holz“) öffnet sich eine Detailliste mit den levelbaren Knoten.

### A.2 Technik [ENTSCHIEDEN]
- Vite + TypeScript, **datengetrieben** (Inhalte in Daten, nicht im Code).
- Balancing-Werte zentral in `balance.ts`.
- `npm run sim` prüft Balancing-Ziele, Ergebnis in `PROGRESS.md`.
- Speichern im Browser, Offline-Fortschritt.
- Später App über **Capacitor**.
- Projektordner auf dem MacBook: `~/Projekte/zeitalter-der-baeume`. Vorhandene Dateien: `CLAUDE.md`, `SPIELDESIGN.md`, `prototyp-v2.html`, `PROGRESS.md`, `ENTSCHEIDUNGEN.md`.

---

## B. Entschiedene Regeln

### B.1 Epochen, Sichtbarkeit, Endlos-Modus [ENTSCHIEDEN]
- **8–9 Epochen (Zeitalter)** als Ringe im Baum, von innen nach außen. In der Mitte ist das Dorf.
- **Nebel überall:**
  - Am Anfang sieht man nur das Dorf und zwei Äste: **Held** und **Rohstoffe**. Bei Rohstoffe zuerst nur den **Förster**.
  - Der Ring einer Epoche ist erst sichtbar, wenn man in dieser Epoche ist.
  - In jedem Zweig ist immer nur der **nächste** Schritt sichtbar. Beispiel: Die Plattenfabrik erscheint erst, wenn das Sägewerk gebaut ist. Gilt für alle Zweige und Punkte.
- **Prestige und Zurücksetzen** gehören zum Spiel (Ausgestaltung siehe D und F).
- **Endlos-Modus** ab dem Ende von Epoche 9, nach etwa **150 Stunden** oder mehr: Es wird nichts Neues mehr freigeschaltet, nur noch geskillt und gelevelt, ohne Obergrenze. Neue Inhalte kommen eventuell per Update.
- Wellen werden immer schwerer und größer.

### B.2 Aufbau des Skilltrees [ENTSCHIEDEN]
- **Reiche (Hauptäste):** Rohstoffe, Wirtschaft, Verteidigung, Wissen, Militär, Held, Gilden. Gebäude sind ein eigener Strang (Mühle, Kaserne, Schießhaus, Stall, Holzfällerlager …).
- Jeder Hauptast ist ein **eigener Baum mit 5 Unterästen**.
- **Levelsystem:** Alles ist von Level 1 bis 5 levelbar, jedes Level teurer. Danach kommt die nächste **Stufe** (Förster I → Förster II → Förster III …), unendlich skalierend.
- **Level wirken multiplikativ:** Level 1–5 = ×1 / ×1,5 / ×2,2 / ×3,2 / ×4,6. Neue Stufe = ×3 auf Level 1.
- **Verknüpfte Bäume:** Knoten, Level und Aktionen können Bedingungen aus anderen Bäumen haben (anderer Knoten mit Mindestlevel, Mindestmenge eines Rohstoffs/Gegenstands, Epoche). Beispiel: Soldaten brauchen Nahrung und Schwerter, Schwerter brauchen einen Schmied, der Schmied braucht Eisen.
- Gesperrte Knoten zeigen eine Liste **„Benötigt“** (Häkchen = erfüllt, rot = fehlt). Jeder Eintrag ist antippbar und springt direkt zum passenden Knoten.
- Bei jedem Rohstoff/Gegenstand: „Wird gebraucht für: …“.
- Aus dem Prototyp vorhanden: Heureka, Keystones, Doktrinen (sollen erhalten bleiben).

### B.3 Wissen: Balancing-Problem aus dem Test [ENTSCHIEDEN, dass es geändert wird – Weg OFFEN]
- Problem: Level 1 gibt direkt +30 % (Turmkraft, Mauerleben). Das ist zu stark.
- Zwei Lösungswege des Spielers: Schritte auf 10–15 % senken **oder** 30 % behalten und die Forschung deutlich teurer machen.
- [VORSCHLAG] Schritte auf 10–15 % senken, weil die Boni mit Gebäude-Level, Held und Schmuck multipliziert werden.

### B.4 Rohstoffe und Produktionsketten [ENTSCHIEDEN]
- Echte Unterbäume pro Rohstoff mit **levelbaren Gebäuden/Gliedern**.
- **Holz:** Förster → Holzfäller → Sägewerk → Plattenwerk. **1 Baum → 5 Stämme → 10 Bretter → 5 Platten** (1 Stamm → 2 Bretter, 2 Bretter → 1 Platte).
- **Nahrung:** Ein einziger Rohstoff „Nahrung“, keine Sorten. Kommt von **Feldern** (Getreide, Mais, Kartoffeln) und **Fleisch**. Felder liefern nur Nahrung. Milch zählt als Nahrung.
- **Stein:** Steinbruch → Steinmetz.
- **Metall:** Kupfer + Zinn → Bronze; Eisenerz + Kohle → Eisen → Stahl.
- **Tiere (Hirte):** Fleisch (= Nahrung) und Materialien: Schafe → Wolle → **Stoff**; Hühner → **Federn** (für Pfeile); Schweine und Kühe → **Leder** (für Rüstungen). Alles außer Nahrung (Leder, Wolle, Federn …) kommt nur von Tieren (Holz, Stein, Erze natürlich aus ihren eigenen Ketten).
- Im Spiel gibt es aktuell **14 Rohstoffe**. Nur abgebaute Rohstoffe brauchen eine Zone im äußeren Ring, das sind etwa **8 Abbauzonen**. Veredeltes entsteht in der Stadt.
- **Regeln für alle Ketten:**
  - Zerlegen vervielfacht, Veredeln verdichtet. Gleiches Muster für alle Ketten (z. B. 1 Erzbrocken → 3 Erz, 2 Erz + 1 Kohle → 1 Barren, 2 Barren → 1 Schwert).
  - Jedes Glied liefert bei gleichem Level mindestens **120 %** dessen, was das nächste verbraucht (ein Test prüft das).
  - Verbraucher nehmen nur, was da ist, und lassen eine Reserve (Bäume nie unter 10).
  - **Auslastungsregler** pro Glied: 0 / 25 / 50 / 75 / 100 %.
  - Anzeige pro Glied: Produktion/Min, Verbrauch/Min, Netto, **Engpass-Hinweis** („Sägewerk wartet auf Stämme“).
  - Wert entsteht durch Zeit: Verarbeitungsglieder haben Bearbeitungszeit pro Stück, ihre Levelkosten steigen stärker als die der Sammel-Glieder.
  - Frühe Level kosten viele einfache Güter, späte Level wenige veredelte Güter.
- **Gegenstände** sind echte Güter mit eigener Kette: z. B. Eisenbarren + Holz → Schmiede → Schwerter; Leder → Rüstung; Holz + Sehne → Bögen.
- **Transport** läuft sofort, kein eigener Beruf. Stattdessen **Logistik-Bonus**: Ohne Ausbau kommt nur ein Teil in der Stadt an (Vorschlag: anfangs ca. 60 %, mit jedem Level mehr). Details [OFFEN].

### B.5 Gilden: Bewohner und Berufe [ENTSCHIEDEN]
- Neuer Ast **„Gilden“** (Alternativnamen waren „Volk“, „Sippe“).
- **Bewohner kaufen:** Der erste ist gratis, jeder weitere wird teurer (Vorschlag ×1,5). **Kein laufender Unterhalt.**
- **Kosten:** In Epoche 1 nur **Nahrung**. Sobald es **Stoff** gibt (vom Hirten aus Wolle), kostet jeder Bewohner **Nahrung + Stoff**. Gleiches gilt für Soldaten usw.
- **Ein einziges Wohnhaus**, jedes Level +5 Bewohner.
- **Namen und Geschlecht** (Frau/Mann) zufällig.
- **Zwei Ebenen:**
  - **Ebene 1 = Skilltree:** Beruf-Level und Talente gelten für alle Bewohner mit diesem Beruf (z. B. „Holzfäller Lv 3“ = ×1,45 für alle Holzfäller).
  - **Ebene 2 = Bewohnerkarte:** Jeder Bewohner hat eigene Werte für **jeden** Beruf. Gelernt wird nur der Beruf, den er gerade ausübt (Lernen durch Tun). Ein Meister-Holzfäller ist als Steinmetz anfangs schwach.
  - Erreichbar aus dem Baum: Im Gilden-Ast auf einen Beruf tippen → Liste aller Bewohner mit diesem Beruf → Tipp auf Namen öffnet die Karte. Zusätzlich ein Menü „Bewohner“ mit allen auf einen Blick (Arbeitsplatz zuweisen, Fähigkeitsbalken).
  - Beispielrechnung: 10 Bäume/Min × 1,45 (Beruf) × 1,62 (Bewohnerin) = 23 Bäume/Min.
- **Berufe pro Epoche:**
  - E1: Sammler, Holzfäller, Jäger, Fischer, Bauer
  - E2: Hirte, Steinmetz, Zimmermann, Köhler, Gerber
  - E3: Bergmann, Schmelzer, Schmied, Bogenbauer
  - Später: Baumeister (repariert schneller), Händler, Gelehrter, Priester, Miliz
  - Moderne: Mathematiker, Physiker, Chemiker, Ingenieur (ggf. Arzt)
- **Bewohner sterben nicht**, sie werden verwundet und fallen eine Zeit aus.
- **Krankenhaus** ist in erster Linie für die Bewohner (heilt sie schneller).
- **Ab etwa Epoche 4** kämpfen Bewohner mit (Beruf **Miliz**) und sammeln Kampferfahrung.

### B.6 Militär [ENTSCHIEDEN]
- Einheiten werden **ausgebildet**, nicht nur gelevelt. Level verbessern Angriff, Verteidigung, Leben, Tempo; die Anzahl kommt aus der Ausbildung (mit Ausbildungszeit).
- Kosten: Nahrung, später Nahrung + Stoff, dazu **Ausrüstung** (z. B. Schwertkämpfer braucht ein Schwert vom Schmied).
- **Kein Unterhalt** (frühere Idee „Nahrung pro Minute“ ist verworfen – Nahrung bleibt knapp, weil Wellen wachsen und Soldaten sterben).
- **Soldaten können sterben.**
- Gebäude: Kaserne, Schießhaus, Stall.

### B.7 Held [ENTSCHIEDEN]
- Wahl **Nahkampf oder Fernkampf**, mit jeweils eigenen Fähigkeiten.
- Unteräste u. a.: Angriff (Schlagstärke, Schlaggeschwindigkeit, Schlagreichweite), aktive Fähigkeiten, Ausrüstung vom Schmied.
- **Schmuck** als eigener Zweig unter Ausrüstung. Jedes Teil hat einen festen Pool aus 3–4 Boni, Höhe etwa 3–20 %:
  - **Halskette:** Leben, Ausdauer, Standhaftigkeit, Resistenz
  - **Armband:** Stärke, Schlaggeschwindigkeit, Schlagreichweite
  - **Ohrringe:** Beweglichkeit, Ausweichen, Geschicklichkeit
- **Zufallsboni beim Aufleveln (wie Metin 2):** Jedes Level würfelt einen Bonus aus dem Pool des Teils, Art und Höhe zufällig (z. B. nicht wieder +5 Stärke, sondern +3/+5/+10 Geschicklichkeit). Soll den Spielstil mitprägen. Neuwürfeln kommt erst später (siehe E).
- „Ausdauer“ gibt es im Spiel noch nicht – Wirkung [OFFEN] (Vorschlag: wie lange der Held in einer Welle voll kämpfen kann, bevor er langsamer wird). Alternative zu „Standhaftigkeit“: „Zähigkeit“.

### B.8 Festung, Mauern, Türme [ENTSCHIEDEN]
- **Drei Ringe:**
  - **Stadtkern:** Hauptgebäude, Held, Militär (Kaserne, Schießhaus, Stall).
  - **Äußere Stadt:** Verarbeitung (Sägewerk, Mühle, Schmied, Schmelze, Steinmetz, Wohnhaus …).
  - **Äußerer Ring:** Rohstoffzonen (Wald, Felder, Steinbruch, Minen, Kohle, Weide …). Jeder neue abgebaute Rohstoff bringt eine Zone und das passende Gebäude in der Stadt.
- **Turmplätze:** innen **8**, Mitte **12**, außen **16**.
- **Reihenfolge der Türme:** Turm 1 auf der Seite, aus der am Anfang die Wellen kommen; Turm 2 gegenüber; dann die Seiten; dann die Diagonalen.
- **Jeder Turm wird einzeln** freigeschaltet, gelevelt und ausgerüstet (Spitzen, Munition, Panzerung vom Schmied).
- Erst wenn **alle 8 inneren Türme** stehen, kann die mittlere Mauer gebaut werden, danach Turm 1 der zweiten Reihe.
- Am Anfang nur **Pfeiltürme**. Ein **Pfeil braucht Holz** (Schaft) **und eine Spitze vom Schmied**, später auch Federn.
- Turmtypen über die Epochen: Pfeil, Speerschleuder, Feuer, Katapult, Kanone, Elektro. Pro Turmtyp **Spezialisierungswahl** (z. B. Reichweite oder Mehrfachschuss).
- **Plan pro Epoche:**
  - E1: Palisade (keine feste Mauer), Türme 1–3, nur Pfeile
  - E2: Steinmauer innen, Türme 4–6, Speerschleuder
  - E3: Türme 7–8, mittlere Mauer als Palisade
  - E4: mittlere Steinmauer, Ring 2 Türme 1–6, Feuer
  - E5: Ring 2 Türme 7–12, Katapult
  - E6: äußere Mauer, Ring 3 Türme 1–8
  - E7: Ring 3 Türme 9–16, Kanone
  - E8+: Elektro, Stahlmauern
- In frühen Epochen liegen die Rohstoffzonen ungeschützt draußen.
- Im Skilltree **drei Tabs:** Kern, Stadt, Ring.

### B.9 Wellen und Schaden [ENTSCHIEDEN]
- Episode 1–2: Wellen aus **einer** Richtung. Ab spätestens Episode 3: von **allen Seiten**. Sie treffen zuerst auf die äußerste vorhandene Mauer.
- Wellen werden immer größer.
- Gegner können **alles** beschädigen und zerstören (Gebäude, Mauern, Türme, Zonen). Beschädigtes produziert anteilig weniger, Zerstörtes gar nichts.
- **Reparatur** nach der Welle: etwa 30 % der Baukosten, braucht Zeit. Der Baumeister macht es schneller.
- Konkrete Schadenswerte und Lebenspunkte [OFFEN] – zentral im Balancing, nach Tests festlegen.

---

## C. Bereits an Claude Code übergeben

1. **Erster Auftrag (Nacht):** `CLAUDE.md` mit 10 Meilensteinen + `SPIELDESIGN.md` + `prototyp-v2.html`. Spiel läuft, wurde ca. 2 Stunden gespielt („macht echt Spaß“).
2. **Kombinierter Auftrag (morgens):** Balancing der Ketten (multiplikative Level, 120-%-Regel, Auslastungsregler, Engpass-Anzeige), Verhältnisse 1 Baum → 5 Stämme → 10 Bretter → 5 Platten, „Benötigt“-System und verknüpfte Bäume, Gegenstände als echte Güter, Einheiten-Ausbildung.
   - Achtung: Dieser Auftrag enthielt noch **„Soldaten haben Unterhalt (Nahrung pro Minute)“** – das ist inzwischen **verworfen** (siehe B.6). Falls umgesetzt, wieder entfernen.
   - Sim-Ziele daraus: erste Bretter nach ca. 3–5 Min; Förster I auf Level 5 nach ca. 10 Min; erste Platten nach ca. 15 Min; erster ausgebildeter Soldat nach ca. 30–45 Min; kein Stillstand länger als 2–3 Min.
3. **Noch NICHT übergeben:** alles aus B.3 (Wissen), B.4 Nahrung/Tiere-Änderung, B.5 Gilden komplett, B.6 ohne Unterhalt, B.7 Schmuck/Zufallsboni, B.8 Festung/Türme/Epochenplan, B.9 Schaden/Reparatur, Nebel-Feinheiten aus B.1, Logistik-Bonus. Claude Code soll zuerst prüfen, was davon im Code schon existiert.

---

## D. Offene Fragen

- Wissen: 10–15 % pro Stufe **oder** 30 % mit deutlich teurerer Forschung? (Vorschlag: 10–15 %)
- Wirkung von **Ausdauer** beim Held.
- **Transport/Logistik:** genaue Ausgestaltung des Logistik-Bonus.
- **Schadenswerte und Lebenspunkte** von Gegnern, Gebäuden, Mauern, Türmen.
- **Inhalte im Endlos-Modus.**
- Ist die Nahkampf/Fernkampf-Wahl endgültig bis zum nächsten Prestige? (gefragt, nicht beantwortet)
- Was genau bleibt beim **Prestige** erhalten (Meta-Baum, Vermächtnis-Punkte …)?
- Genaue Liste der 14 Rohstoffe und Zuordnung zu den ~8 Zonen.

---

## E. Ideen für später (nicht jetzt umsetzen, Architektur offen halten)

- **3D-Karte wie Kingshot:** Hinter dem Skilltree eine 3D-Karte, Hauptgebäude in der Mitte, **feste Plätze** für Gebäude, Mauern und Türme. Beim Start einer Welle kann man sie **selbst verteidigen** (First Person, Third Person oder grafische Ansicht). Freigeschaltet wird weiterhin **nur über den Skilltree**. Nebel gilt auch auf der Karte: Gebäude/Türme erscheinen erst, wenn sie gebaut sind. **Eine Karte mit drei Zoomstufen** (Kern, Stadt, Ring). Als eigenes Modul, ohne die Skilltree-Logik umzubauen.
- **Diamanten als Steine für die Ausrüstung:** neuer, sehr seltener und teurer Rohstoff. Verschiedene Sorten mit Zufallswerten, veredelbar, wie die Steine in Metin 2 (z. B. Stein der Hast = schneller laufen, Stein des Widerstands). Kommt per Update zusammen mit dem **Neuwürfeln** der Schmuckboni.
- **Rezepte mit Spezialwirkung** (noch nicht entschieden): Eine Küche macht aus Nahrung besondere Mahlzeiten mit zeitweisem Bonus, z. B. „Kriegsmahl“ vor einer Welle (+15 % Angriff). Grundsystem „ein Rohstoff Nahrung“ bleibt.
- **Neue Inhalte nach Epoche 9** per Update.

---

## F. Ideen-Pool aus dem Spielevergleich [VORSCHLAG – nicht entschieden]

Aus dem Vergleich mit Civilization VI, Age of Empires, Factorio, Path of Exile, Antimatter Dimensions, Bloons TD 6, Nodebuster, The Perfect Tower, Goblin Buster, increTower, Incremental Infinity:
- Bezahlt wird mit **Produktion** statt Skillpunkten (z. B. „50 Werkzeuge + 20 Bücher“).
- **Heureka-Boni:** Aktionen verbilligen passende Knoten (500 Gegner mit Bogenschützen → Armbrust −50 %; Welle ohne Schaden → Befestigung −50 %).
- **Keystones mit Haken** (z. B. Eiserne Disziplin: Türme ×2 Schaden, Produktion −30 %; Nomadenvolk; Theokratie; Schwerindustrie: Fabriken ×3, lockt mehr Gegner).
- **Doktrinen pro Epoche** (Handel / Krieg / Glaube), bei Prestige neu wählbar.
- **Völker als Startpunkt** im Baum (z. B. Wikinger nah am Militär).
- **Automatisierung als Belohnung** (Wellen starten automatisch, Arbeiter verteilen sich selbst, Türme kaufen Upgrades selbst).
- **Nachbarschaftsboni** (Schmiede neben Turm +10 % Schaden).
- **Weltwunder** als Endpunkte der Äste (Chinesische Mauer: Mauern regenerieren; Bibliothek von Alexandria: ein Knoten pro Epoche gratis).
- **Mini-Bäume pro Turmtyp:** drei Pfade, nur zwei voll ausbaubar.
- **Prestige-Baum** mit Vermächtnis-Punkten (Start in Bronzezeit, +1 Startarbeiter …).
- **Herausforderungen** („Barbarensturm: keine Mauern“) und **Gefahren-Regler** (stärkere Gegner, mehr Beute).
- Unbekannte Knoten als **„???“** anzeigen.
- **Unendliche Knoten** fürs Lategame mit exponentiellen Kosten.
- Warnungen: keine langweiligen +1-%-Knoten; Baum nicht zu früh zeigen; Respec bei Prestige erlauben; additive und multiplikative Boni bewusst mischen (sonst explodieren die Zahlen).

---

## G. Hinweise für Claude Code (beim Schreiben des Prompts beachten)

- Zuerst `SPIELDESIGN.md`, `ENTSCHEIDUNGEN.md`, `PROGRESS.md` und den Code lesen und mit dieser Datei abgleichen: Was ist schon umgesetzt, was fehlt, was widerspricht?
- Bei Widersprüchen gilt **diese Datei** (sie ist neuer). Bekannte Widersprüche: Unterhalt für Soldaten (verworfen); frühes Kettenverhältnis 1 Baum → 3 Stämme (ersetzt durch 1 → 5); Bewohner-/Soldatenkosten nur Nahrung (ab Stoff: Nahrung + Stoff).
- `SPIELDESIGN.md` um die neuen Abschnitte ergänzen, bevor umgesetzt wird.
- Alles datengetrieben, alle Zahlen in `balance.ts`, `npm run sim` mit den Zielen aus C.2.
- Keine Rückfragen: Entscheidungen in `ENTSCHEIDUNGEN.md`, nach jedem Schritt testen, `PROGRESS.md` aktualisieren, committen.
- Punkte aus **E** und **F** nicht umsetzen, aber so bauen, dass sie später ohne Umbau dazukommen können (z. B. feste Platz-IDs für Türme und Gebäude für die 3D-Karte; Ausrüstung mit Sockel-Feldern für Steine; Zufallsbonus-System mit späterem Neuwürfeln).
- Bedienung muss auf dem Handy gut funktionieren (Tippen, Wischen, Zoomen mit den Fingern).
