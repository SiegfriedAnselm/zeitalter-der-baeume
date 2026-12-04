# Umbau-Plan (Runde 2)

Stand: 04.12.2026 (überarbeitet: freie Entscheidungen als Leitlinie, keine Zielzeiten mehr, Phase 4c, 9a/9b, 11–14). Dieser Plan setzt `PROJEKTWISSEN.md` in Phasen um. Er wurde mit dem Code abgeglichen (Stand Commit `541f43c`, Meilensteine 1–10 fertig).

**Rangfolge bei Widersprüchen:** dieser Plan → `PROJEKTWISSEN.md` → `SPIELDESIGN.md` → bisherige `ENTSCHEIDUNGEN.md`.

**Arbeitsweise:** Immer nur **eine Phase** pro Auftrag. Nach der Phase anhalten, damit der Spieler sie auf dem Handy testen kann. Die nächste Phase kommt mit einem neuen Auftrag.

---

## 1. Ergebnis des Abgleichs (was im Code steht)

- Der „Kombinierte Auftrag“ (`PROJEKTWISSEN.md` C.2) wurde **nie umgesetzt**. Nach Meilenstein 10 gibt es nur Workflow-Commits.
- **Unterhalt für Soldaten** gibt es im Code nicht. Es muss also nichts entfernt werden, und er wird auch nicht eingebaut.
- **Ketten:** Holz ist 1 Baum → 2 Stämme, 2 Stämme → 1 Brett, 3 Bretter → 1 Platte. Die Level wirken additiv (+25 % je Level), die Stufe ×2,5 (`balance.ts`).
- **Steuerung:** Es gibt nur einen Pause-Knopf. Auslastungsregler, Reserve, „Benötigt“-Liste und „Wird gebraucht für“ fehlen.
- **Nahrung** hat eine eigene Kette Getreide → Mehl → Brot (Mühle, Bäckerei, Kornspeicher). Die widerspricht „ein einziger Rohstoff Nahrung“.
- Folgende Systeme gibt es nicht: Tiere, Wolle, Stoff, Federn, Leder, Gegenstände als Güter, Gilden, Bewohner, Keystones, Edelsteine.
- **Militär:** Die Truppgröße wird gelevelt. Es gibt keine Ausbildung mit Zeit, keinen Tod und keine Ausrüstungsgüter.
- **Held:** Waffe, Rüstung und Schmuck sind normale Wert-Knoten, ohne Zufallsboni und ohne Ausdauer.
- **Verteidigung:** 9 Turmtypen, je einer als einzelner Knoten. Es gibt keine Turmplätze und keine drei Ringe. Gegner kommen aus einer Richtung, und nur Mauer, Held und Armee nehmen Schaden.
- **Forschung** gibt je +30 % (`src/data/research.ts`). Das ist zu stark.
- **Schon vorhanden und zu behalten:** Glaube & Kultur mit Wundern (ab Antike), Vermächtnis/Prestige, Doktrinen, Heureka, späte Rohstoff-Ketten (Marmor, Stahl, Papier, Pulver, Dampf, Öl, Strom, Silizium, Fusion), PWA, Export/Import.
- **Tempo:** Die Sim erreicht Epoche 7 nach etwa 25 h. Ziel laut Projektwissen sind etwa 150 h bis zum Ende von Epoche 9.

## 2. Entscheidungen aus dem Gespräch (gelten, in `ENTSCHEIDUNGEN.md` übernehmen)

- **Klassenwahl** Nahkampf/Fernkampf bleibt endgültig bis zum nächsten Prestige (wie heute).
- **Prestige** bleibt wie heute: Vermächtnis-Baum, Vermächtnis-Punkte und Rekorde bleiben, alles andere wird zurückgesetzt. Held-Klasse, Turm-Spezialisierungen und Doktrinen sind danach neu wählbar.
- **Wissen/Forschung:** Boni von +30 % auf **+10 %** je Forschung bzw. je Level senken. Grund: Sie werden mit Gebäude-Level, Held und Schmuck multipliziert.
- **Ausdauer (Held):** Ein Ausdauer-Balken sinkt, während der Held kämpft. Ist er leer, zieht sich der Held **nicht** zurück, sondern kämpft mit **70 % Leistung** weiter. Ausdauer-Boni verlängern den Balken und heben diese Untergrenze (höchstens 90 %). Zwischen den Wellen füllt er sich wieder auf.
- **Logistik:** Start bei **100 %** (kein Verlust am Anfang). Logistik-Knoten steigern die Lieferung **multiplikativ** über 100 % hinaus (z. B. 150 %, 200 %, 300 % …). Das ist ein Produktions-Multiplikator für alles, was aus den Abbauzonen in die Stadt kommt.
- **Anzahl Rohstoffe:** Es gibt keine feste Zahl. Späte Rohstoffe bleiben und werden ergänzt.
- **Glaube & Kultur:** bleibt und wird mit den neuen Systemen verknüpft (Priester als Beruf, Kultur-Boni für Bewohner, Wunder als Endpunkte).
- **Edelsteine/Diamanten und Neuwürfeln** kommen jetzt mit hinein (Phase 6), nicht erst per späterem Update.
- **Ideen aus `PROJEKTWISSEN.md` F:** Keystones mit Haken werden umgesetzt (Phase 9). Alles andere aus F nur, wenn eine Phase es ausdrücklich nennt.
- **Kosten nach dem ersten Spieltest (Phase 1b, erledigt):** Levelkosten ×2,2 (Verarbeiter ×2,5); Level 4 braucht einen, Level 5 zwei zusätzliche Rohstoffe des Zeitalters; keine „späten veredelten Kosten“ mehr; Lager wachsen geometrisch.
- **Keine Zielzeiten mehr (04.12.2026):** Das Spiel dauert so lange, wie es dauert – mehrere hundert Stunden sind erwünscht. Die früheren Zielzeiten (1→2 etwa 20 h … 8→9 120 h, zusammen etwa 465 h, davor 150 h) gelten nur noch als grobe Orientierung, nicht als Ziel. **Die einzige harte Zeitregel: keine langen Stillstände**, also keine langen Strecken, in denen nichts bezahlbar ist und nichts passiert (Grenzen in Abschnitt 3). Länge entsteht durch mehr Inhalt, Verflechtung und Hürden, nicht durch Warten.
- **Offline:** Das Dorf arbeitet offline mit 20 % Leistung in der Steinzeit, +10 % je Zeitalter, 100 % in der Zukunft; angerechnet werden bis zu 8 h. Bezahlte Offline-Boni (Echtgeld, Werbung) kommen später (Mindmap), Anschluss über die Kennzahl `offline%`.
- **3D-Karte (E):** Seit 0.4.6 gibt es einen Prototyp (`src/map3d/`, Plätze in `src/data/map.ts`), der nur anzeigt; gespielt wird weiter im Skilltree. Türme, Gebäude und Zonen bekommen feste Platz-IDs, neue Plätze werden dort eingetragen. Anmerkungen zum Prototyp stehen in der Mindmap unter „3D-Karte“.

## 3. Regeln für jede Phase

### Leitlinien für alle Inhalte
- **Freie Entscheidungen, unterschiedliche Spiele (wichtig):** Es gibt keinen stur vorgegebenen Weg. Jede Phase baut echte Wahlmöglichkeiten ein, die sichtbar etwas verändern und zu unterschiedlichen Spielweisen führen – zwei Durchgänge sollen sich spürbar unterscheiden. Werkzeuge dafür: Wahlen mit Gegenwirkung (Keystones mit Haken, Doktrinen, Spezialisierungen, „2 von 3 Pfaden“), mehrere Wege zum selben Ziel (z. B. Aufstiegsbedingung „n von m“), Zufall mit gespeichertem Startwert (Schmuck, Edelsteine, Bewohner), Auslastung und Einteilung frei steuerbar. Umsetzung **regelbasiert in den Daten** (Bedingungen, Effekte, Ereignisse), keine KI zur Laufzeit. Jede Phase nennt in `PROGRESS.md`, welche neuen Entscheidungen sie bringt; die Sim prüft mit zwei unterschiedlich gewichteten Bots, dass beide Wege spielbar sind und keiner sinnlos ist.
- **Realismus und Verflechtung:** Dinge werden so hergestellt, wie man es sich vorstellt, und nutzen sich ab (z. B. Hammer aus Stamm, Stein und Seilen; Säge aus Eisen und Holz, die stumpf wird). Neue Knoten folgen den Mustern aus `VERFLECHTUNG.md` (Kostenleiter, Hürden, Verschleiß, Querverbindung).
- **Stillstand ist der einzige Zeitfeind:** In den ersten 30 min höchstens 2–3 min ohne bezahlbaren Kauf, danach höchstens 5 min. Wartezeiten mit sinnvoller Beschäftigung (Forschung läuft, Welle vorbereiten, Bewohner umsetzen) zählen nicht als Stillstand. Die Sim meldet beides.

### Ablauf

- Vor dem Start `CLAUDE.md`, `PROJEKTWISSEN.md`, diesen Plan, `SPIELDESIGN.md`, `PROGRESS.md` und `ENTSCHEIDUNGEN.md` lesen.
- Keine Rückfragen. Unklares sinnvoll entscheiden und in `ENTSCHEIDUNGEN.md` notieren (eine Zeile, mit Begründung).
- **Spielstände bleiben gültig:** Jede Zustandsänderung bekommt eine neue Spielstand-Version und eine Migration (z. B. alte Bestände umrechnen statt löschen), dazu ein Test, der einen alten Spielstand lädt.
- Alles datengetrieben in `src/data/`, Zahlen in `balance.ts`. Die Engine kennt keine Inhalte und ist ohne Browser testbar.
- Zufall (Bewohner-Namen, Schmuck-Boni, Edelsteine) nur über einen **gespeicherten Zufallsgenerator mit Startwert**, damit Tests, Sim und Kampf-Prognose reproduzierbar bleiben.
- Keine Tests löschen oder abschwächen. Wenn eine gewollte Änderung eine Grenze verschiebt, die Grenze anpassen und in `ENTSCHEIDUNGEN.md` begründen.
- Nach der Phase:
  - `npm test`, `npm run typecheck` und `npm run build` grün
  - `npm run sim` mit den Zielen der Phase
  - UI-Rauchtest (`npx tsx scripts/shots.ts`) auf 360 px Breite, hell und dunkel; Bildschirmfotos selbst ansehen, Konsolenfehler beheben
  - `PROGRESS.md` aktualisieren, mit einem Abschnitt **„Bitte auf dem Handy testen“** (5–10 konkrete Punkte)
  - Commit und Push
- Nach jedem Commit automatisch nach origin/main pushen (`git push origin main`). Sonst nichts veröffentlichen, nichts außerhalb des Projektordners anfassen. Schlägt der Push fehl: Fehler in `PROGRESS.md` notieren, nicht force-pushen.
- Steckt etwas fest: in `PROGRESS.md` beschreiben, committen und den Rest der Phase fertig machen.

## 4. Phasen

### Phase 1 – Design-Grundlage und Kernsystem ✅ (umgesetzt, mit 1b)
1. `SPIELDESIGN.md` um alle Punkte aus `PROJEKTWISSEN.md` (B, E) und Abschnitt 2 dieses Plans ergänzen. Veraltetes anpassen und kennzeichnen. Danach ist `SPIELDESIGN.md` wieder die vollständige Quelle.
2. **Level multiplikativ:** Level 1–5 = ×1 / ×1,5 / ×2,2 / ×3,2 / ×4,6, neue Stufe = ×3 auf Level 1 (als Tabelle bzw. Faktor in `balance.ts`).
3. **Kettenregeln für alle bestehenden Ketten:**
   - Holz: 1 Baum → 5 Stämme, 1 Stamm → 2 Bretter, 2 Bretter → 1 Platte.
   - Andere Ketten nach demselben Muster: Zerlegen vervielfacht, Veredeln verdichtet.
   - Jedes Glied liefert bei gleichem Level mindestens 120 % dessen, was das nächste verbraucht (als Test für alle Ketten).
   - Verarbeiter haben eine Bearbeitungszeit pro Stück; ihre Levelkosten steigen stärker als die der Sammler.
   - Frühe Level kosten viele einfache Güter, späte Level wenige veredelte Güter.
4. **Steuerung je Glied:**
   - Auslastungsregler 0 / 25 / 50 / 75 / 100 % (ersetzt den Pause-Knopf; 0 % = Pause).
   - Reserve: Verbraucher nehmen nur, was da ist, und lassen einen Rest übrig (Bäume nie unter 10; Reserve je Rohstoff in den Daten).
   - Anzeige von Produktion/Min, Verbrauch/Min, Netto und Engpass-Hinweis.
5. **„Benötigt“-Liste** bei gesperrten Knoten (Häkchen = erfüllt, rot = fehlt; jeder Eintrag antippbar, springt zum Knoten). Bei jedem Rohstoff **„Wird gebraucht für: …“**. Bedingungen dürfen aus anderen Bäumen kommen (Knoten-Level, Menge, Epoche).
6. **Nebel:**
   - Ein Epochen-Ring ist erst sichtbar, wenn man in dieser Epoche ist.
   - In jedem Zweig ist nur der nächste Schritt sichtbar (z. B. Plattenwerk erst, wenn das Sägewerk gebaut ist).
   - „???“ für den direkten Nachbarn bleibt.
7. **Logistik:** Lieferung startet bei 100 % und lässt sich multiplikativ steigern (siehe Abschnitt 2).
8. **Forschung:** alle +30 %-Boni auf +10 %.
9. **Sim-Ziele:**
   - erste Bretter nach 3–5 min
   - Förster I auf Level 5 nach etwa 10 min
   - erste Platten nach etwa 15 min
   - kein Stillstand länger als 2–3 min
   - ~~Epoche 2 weiterhin nach 20–30 min~~
   - **Überholt seit 04.12.2026:** Alle Zeitziele dieser Liste außer dem Stillstand gelten nicht mehr (siehe Abschnitt 2). Die Sim zeigt die Zeiten nur noch zur Information.

### Phase 2 – Nahrung und Tiere ✅ (umgesetzt, mit 2b und 2c)
- Getreide, Mehl und Brot entfallen, und es gibt nur noch **Nahrung**. Mühle und Bäckerei fallen weg oder werden umgedeutet. Bestände per Migration in Nahrung umrechnen, alle Kosten umstellen, die Bronze/Eisen-Rezepte anpassen.
- Nahrungsquellen: Sammler, Jäger, Fischer, Felder (Getreide, Mais, Kartoffeln liefern Nahrung), Fleisch und Milch.
- **Hirte/Weide** (Epoche 2):
  - Schafe → Wolle → Stoff
  - Hühner → Federn
  - Schweine und Kühe → Leder (dazu Fleisch als Nahrung)
- Diese Materialien kommen nur von Tieren.

### Phase 3 – Gegenstände und Schmiede ✅ (umgesetzt, siehe `PROGRESS.md`)
- Gegenstände sind echte Güter mit eigener Kette, zum Beispiel:
  - Eisen + Holz → Schmiede → Schwerter
  - Pfeilspitzen; Holz + Spitze (+ später Federn) → Pfeile
  - Leder → Rüstung
  - Holz + Sehne → Bögen
- Werkzeuge bleiben. Jeder Gegenstand zeigt „Wird gebraucht für“.
- Ausrüstungs-Gegenstände bekommen Sockel-Felder für Edelsteine (befüllt erst in Phase 6).
- **Schilf und Seile** (eingetragen nach Phase 2b, noch nicht umgesetzt):
  - Neuer Rohstoff **Schilf**: Schilfsammler am Ufer, Epoche 1 (Abbauzone, `raw`).
  - Kette Schilf → **Seilerei** → **Seile** (Zerlegen/Veredeln wie alle Ketten, 120-%-Regel, Kettenschritt-Kosten).
  - Seile werden gebraucht für Bögen und zum Binden von Balken bei Bauten: z. B. Sägewerk ab Level 2 zusätzlich Seile, Gebäude, Palisade.
  - Schilf direkt für die Tragekörbe (Logistik).

### Phase 4 – Gilden: Bewohner und Berufe ✅ (umgesetzt, siehe `PROGRESS.md`)
- Neues Reich **Gilden**.
- **Wohnhaus und Bewohner:**
  - Ein einziges Wohnhaus, jedes Level +5 Bewohnerplätze.
  - Der erste Bewohner ist gratis, jeder weitere ×1,5 teurer. Bezahlt wird mit Nahrung, sobald es Stoff gibt mit Nahrung + Stoff.
  - Kein Unterhalt.
  - Name und Geschlecht zufällig.
- **Ebene 1 (Skilltree):** Beruf-Level und Talente gelten für alle Bewohner dieses Berufs.
- **Ebene 2 (Bewohnerkarte):** eigene Werte je Beruf; Lernen durch Tun nur im ausgeübten Beruf.
  - Zugang: im Gilden-Ast Beruf antippen → Bewohnerliste → Karte.
  - Dazu ein Menü „Bewohner“ (Arbeitsplatz zuweisen, Fähigkeitsbalken).
  - Rechnung wie im Beispiel: Grundrate × Beruf × Bewohner.
- **Berufe je Epoche** wie in `PROJEKTWISSEN.md` B.5. Kettenglieder brauchen zugewiesene Bewohner.
- **Verwundung und Krankenhaus:** Bewohner werden verwundet statt zu sterben. Das Krankenhaus heilt schneller.
- **Miliz** ab Epoche 4 (der Kampf folgt in Phase 5).

### Phase 4b – Verflechtung (Epoche 1–3) ✅ (umgesetzt, siehe `PROGRESS.md`)
- Quelle der Wahrheit: **`VERFLECHTUNG.md`** (Kosten, Hürden, Forschung, Querverbindungen; Rangfolge UMBAU-PLAN → VERFLECHTUNG → PROJEKTWISSEN → SPIELDESIGN).
- Engine: Hürden je Level/Stufe (`gates`), Bewohner-Fähigkeit als Bedingung, Verschleiß (`wear`), Querverbindungen (`node%:<id>`), Aufstiegsbedingungen je Zeitalter (`require`).
- Daten: Lagerfeuer in Epoche 1, Kategorie „Urwissen“ mit 10 Forschungen, Forschungen 3.2/3.3 als Schlüssel, Kostenleiter für jeden Knoten aus Abschnitt 4, Aufstieg nach Abschnitt 7, Zahlen aus Abschnitt 8.
- Tests für die acht Regeln aus Abschnitt 9, Spielstand v10, Bot und Sim erkennen Hürden.

### Phase 4c – Werkzeuge als einzelne Güter ✅ (umgesetzt, siehe `PROGRESS.md`)
- Ziel: mehr Realismus und Verflechtung. Statt des einen Sammel-Guts „Werkzeuge“ gibt es einzelne Werkzeuge mit eigener Herstellung und eigenem Verschleiß.
- **Beispiele (Richtung, Zahlen selbst festlegen):**
  - Steinzeit: **Steinhammer** = 1 Stamm + 1 Stein + 2–4 Seile (zusammengebunden); **Steinaxt** für den Holzfäller; **Grabstock/Hacke** für Feld und Sammler; **Faustkeil/Schaber** für Gerber und Jäger.
  - Bronzezeit: **Bronzemeißel** für Steinmetz und Steinbruch, **Sichel** fürs Feld, **Schere** für den Schafhirten, **Blasebalg** (Leder) für Schmelze und Gießerei.
  - Eisenzeit: **Säge** = Eisen + Holz (Griff) für das Sägewerk, **Spitzhacke** für Minen, **Zange und Amboss** für den Schmied, **Pflug** fürs Feld.
- **Verschleiß:** Jedes Glied nutzt die passenden Werkzeuge ab (`wear` je Werkzeug). Fehlt es, arbeitet das Glied stumpf mit 50 % (wie heute, nie Stillstand). Bessere Werkzeuge (Bronze statt Stein) halten länger oder geben Bonus – eine Wahl: billig und oft ersetzen oder teuer und langlebig.
- Hersteller: Werkbank (Steinzeit, Bewohner „Werkzeugmacher“), später Gießerei und Schmiede.
- Migration: vorhandene „Werkzeuge“ auf die neuen Werkzeuge der Epoche verteilen. Alle Kosten und `wear`-Einträge in `weave.ts` umstellen, „Wird gebraucht für“ pro Werkzeug.
- Regel-Tests aus `tests/phase4b.test.ts` gelten auch hier; Stillstand-Grenze aus Abschnitt 3 einhalten.

### Phase 5 – Militär-Umbau ✅ (umgesetzt, siehe `PROGRESS.md`)
- Neue Knoten nach den Mustern aus `VERFLECHTUNG.md` Abschnitt 1 und 4 bauen (eigene Kostenleiter, Hürden für L4/L5 und Stufen, Verschleiß, Querverbindung) und in `src/data/weave.ts` eintragen; die Regel-Tests in `tests/phase4b.test.ts` gelten auch für sie.
- Einheiten werden **ausgebildet** (mit Ausbildungszeit, Warteschlange). Level verbessern Angriff, Verteidigung, Leben und Tempo.
- Kosten: Nahrung, später Nahrung + Stoff, plus Ausrüstung aus Phase 3.
- Soldaten können sterben. Kein Unterhalt.
- Gebäude: Kaserne, Schießhaus (heute „Schießstand“), Stall.
- Die Miliz aus den Bewohnern kämpft mit und sammelt Kampferfahrung.

### Phase 6 – Held: Ausdauer, Schmuck, Edelsteine
- Neue Knoten nach den Mustern aus `VERFLECHTUNG.md` Abschnitt 1 und 4 bauen (eigene Kostenleiter, Hürden für L4/L5 und Stufen, Verschleiß, Querverbindung) und in `src/data/weave.ts` eintragen; die Regel-Tests in `tests/phase4b.test.ts` gelten auch für sie.
- Ausdauer wie in Abschnitt 2.
- **Schmuck** als eigener Zweig unter Ausrüstung. Jedes Level würfelt einen Bonus aus dem Pool des Teils, Höhe 3–20 %:
  - Halskette: Leben, Ausdauer, Standhaftigkeit, Resistenz
  - Armband: Stärke, Schlaggeschwindigkeit, Schlagreichweite
  - Ohrringe: Beweglichkeit, Ausweichen, Geschicklichkeit
- **Neuwürfeln** eines Bonus gegen Kosten.
- **Edelsteine:** neuer, sehr seltener Rohstoff (Quelle selbst festlegen, z. B. seltener Fund in Minen, Bosse). Verschiedene Sorten mit Zufallswerten (z. B. Stein der Hast, Stein des Widerstands), veredelbar, in die Sockel aus Phase 3 einsetzbar.
- **Held-Ultimates, an Wellen gebunden** (eingetragen nach Phase 2c, noch nicht umgesetzt):
  - Sehr starke aktive Fähigkeiten je Klasse (Nahkampf/Fernkampf), mit Abklingzeit wie die übrigen Fähigkeiten.
  - Erforschbar erst nach einem Wellen-Meilenstein: die erste Ultimate nach erfolgreicher Welle 50, weitere bei höheren Wellen (z. B. 100, 150 …).
  - Hinweis: Die Wellen-Grenzen erst nach dem Wellen-Balancing in Phase 8 festzurren.

### Phase 7 – Festung und Türme
- Neue Knoten nach den Mustern aus `VERFLECHTUNG.md` Abschnitt 1 und 4 bauen (eigene Kostenleiter, Hürden für L4/L5 und Stufen, Verschleiß, Querverbindung) und in `src/data/weave.ts` eintragen; die Regel-Tests in `tests/phase4b.test.ts` gelten auch für sie.
- **Drei Ringe:** Stadtkern, äußere Stadt, äußerer Ring mit den Abbauzonen. Im Verteidigungsbaum drei Tabs: Kern, Stadt, Ring.
- **Turmplätze und Türme:**
  - 8 / 12 / 16 Turmplätze mit festen Platz-IDs, in der Reihenfolge aus `PROJEKTWISSEN.md` B.8.
  - Jeder Turm wird einzeln freigeschaltet, gelevelt und ausgerüstet.
  - Munition sind echte Güter (Pfeile aus Phase 3).
- Die Turmplätze und Ringe auch in der 3D-Karte (`src/data/map.ts`) eintragen.
- **Mauern:** Die mittlere Mauer gibt es erst, wenn alle 8 inneren Türme stehen.
- **Turmtypen nach Epochenplan B.8:** Pfeil, Speerschleuder, Feuer, Katapult, Kanone, Elektro. Spezialisierungswahl je Typ bleibt. Bestehende Turmtypen dürfen umgewidmet werden (Migration).

### Phase 8 – Wellen, Schaden, Reparatur
- Neue Knoten nach den Mustern aus `VERFLECHTUNG.md` Abschnitt 1 und 4 bauen (eigene Kostenleiter, Hürden für L4/L5 und Stufen, Verschleiß, Querverbindung) und in `src/data/weave.ts` eintragen; die Regel-Tests in `tests/phase4b.test.ts` gelten auch für sie.
- **Richtung:** Epoche 1–2 eine Richtung, ab Epoche 3 von allen Seiten. Gegner treffen zuerst die äußerste Mauer.
- **Schaden:** Gegner beschädigen Gebäude, Mauern, Türme und Zonen. Beschädigtes produziert anteilig weniger, Zerstörtes gar nichts.
- **Reparatur:** kostet etwa 30 % der Baukosten und braucht Zeit; der Baumeister ist schneller.
- **Balancing:** Wellen werden größer. Die harte Wand um Welle 19 aus der alten Sim beseitigen; keine Phase ohne Ruhm-Einnahmen länger als etwa 45 min.
- **Aufstieg in Epoche 2 braucht mindestens Welle 50** (eingetragen nach Phase 2b, noch nicht umgesetzt). Die Wellenstärke ohne harte Wand balancieren: Es darf dauern, aber es muss immer etwas zu verbessern geben (Stillstand-Grenze aus Abschnitt 3). Keine feste Zielzeit.

### Phase 9a – Systeme: Glaube & Kultur, Keystones, Unteräste
- Neue Knoten nach den Mustern aus `VERFLECHTUNG.md` Abschnitt 1 und 4 bauen (eigene Kostenleiter, Hürden für L4/L5 und Stufen, Verschleiß, Querverbindung) und in `src/data/weave.ts` eintragen; die Regel-Tests in `tests/phase4b.test.ts` gelten auch für sie.
- Glaube & Kultur mit den neuen Systemen verknüpfen: Priester/Gelehrter als Beruf, Kultur-Boni für Bewohner, Wunder als Endpunkte der Äste.
- **Keystones mit Haken** (`PROJEKTWISSEN.md` F) als seltene, starke Knoten – der Kern der freien Entscheidungen (Abschnitt 3).
- Jeder Hauptast bekommt 5 Unteräste.
- Prestige so vorbereiten, dass spätere **Herausforderungen** (Phase 11) als Durchgang mit Regel-Änderungen laufen können (z. B. `runModifiers` im Zustand, leer = normales Spiel).

### Phase 9b – Epochen 4–9 an die neuen Regeln anpassen
- `VERFLECHTUNG.md` für Epoche 4–9 fortschreiben (Kostenleiter, Hürden, Forschung als Schlüssel, Aufstiegsbedingungen).
- Späte Rohstoffe und Ketten an die Kettenregeln anpassen und ergänzen (Gegenstände, Werkzeuge der Epoche, Berufe der Moderne bis Physiker).
- Miliz und späte Berufe voll spielbar machen.
- Jede Epoche bekommt eigene Entscheidungen (Doktrin plus mindestens eine weitere Wahl).

### Phase 10 – Balancing auf die lange Strecke
- Keine Zielzeit: Das Spiel dauert, so lange es dauert (Abschnitt 2). Nach Epoche 9 Endlos-Modus: nichts Neues mehr, nur noch Leveln ohne Obergrenze.
- Ziel des Balancings: **keine langen Stillstände** über die ganze Strecke, keine dauerhaft vollen oder dauerhaft leeren Lager, jede Entscheidung bleibt sinnvoll.
- Mit `npm run sim` messen und dokumentieren: ohne Prestige, mit Prestige, Wellen, Engpässe, Stillstand, dazu zwei unterschiedlich gewichtete Bots (Abschnitt 3).
- Den Bot an alle neuen Systeme anpassen.

### Phase 11 – Aufgaben und Herausforderungen
- **Aufgaben/Missionen:** Ausbau der Ziel-Leiste (`src/data/goals.ts`) zu Nebenaufgaben je Epoche mit Belohnung (Rohstoffe, Heureka, Bewohner). Mehrere gleichzeitig, frei wählbar welche man verfolgt.
- **Herausforderungen:** Durchgänge mit Einschränkung (z. B. „Barbarensturm: keine Mauern“) und ein Gefahren-Regler (stärkere Gegner, mehr Beute). Belohnung: dauerhafte Boni im Vermächtnis. Baut auf dem Prestige und `runModifiers` aus Phase 9a auf.

### Phase 12 – Online-Spielstand
- Ein Spielstand auf Handy und Rechner: Anmeldung (Google/Apple oder E-Mail-Link, kein eigenes Passwortsystem) und Speichern in der Cloud über einen fertigen Dienst (z. B. Supabase oder Firebase).
- Nur über HTTPS; Spielstand bei Konflikten nach Zeitstempel und Spielzeit zusammenführen (Nachfrage, welcher bleibt). Sichern/Laden als Datei bleibt.
- Spielen ohne Konto bleibt möglich.
- Braucht Entscheidungen des Spielers (Dienst, Kosten) – vor dem Start klären.

### Phase 13 – Prolog und Tutorial
- Kurze Geschichte zum Start und geführte erste Minuten (aufbauend auf Ziel-Leiste, Hinweisen und Entdeckungstexten). Überspringbar.
- Erst jetzt, weil sich der Anfang vorher noch ändert.

### Phase 14 – App zum Herunterladen
- Mit Capacitor als App für iOS und Android verpacken (Speicher, Offline, Benachrichtigungen bei Wellen-Ende).
- Braucht Entwicklerkonten des Spielers (Apple 99 $/Jahr, Google einmalig 25 $) – vor dem Start klären.
- Bis dahin: als PWA über „Zum Home-Bildschirm“ installierbar.
