# Umbau-Plan (Runde 2)

Stand: 03.12.2026. Dieser Plan setzt `PROJEKTWISSEN.md` in Phasen um. Er wurde mit dem Code abgeglichen (Stand Commit `541f43c`, Meilensteine 1–10 fertig).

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
- **Zielzeiten (aktive Spielzeit):** 1→2 etwa 20 h, 2→3 30 h, 3→4 35 h, 4→5 45 h, 5→6 55 h, 6→7 70 h, 7→8 90 h, 8→9 120 h und mehr. Ersetzt die 150 h. Jede Phase zieht die Zeiten mit ihren Inhalten hoch; Phase 10 zurrt sie fest. Jede Epoche braucht genug zu tun, damit es nicht nur Warten ist.
- **Offline:** Das Dorf arbeitet offline mit 20 % Leistung in der Steinzeit, +10 % je Zeitalter, 100 % in der Zukunft; angerechnet werden bis zu 8 h. Bezahlte Offline-Boni (Echtgeld, Werbung) kommen später (Mindmap), Anschluss über die Kennzahl `offline%`.
- **3D-Karte (E):** nicht bauen, aber die Architektur offen halten. Türme, Gebäude und Zonen bekommen feste Platz-IDs.

## 3. Regeln für jede Phase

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

### Phase 1 – Design-Grundlage und Kernsystem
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
   - ~~Epoche 2 weiterhin nach 20–30 min~~ (überholt seit Phase 4: Zielzeit 1→2 etwa 20 h laut Abschnitt 2; bis Phase 8 gilt nur „nicht vor 20 min“)

### Phase 2 – Nahrung und Tiere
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

### Phase 5 – Militär-Umbau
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
- **Mauern:** Die mittlere Mauer gibt es erst, wenn alle 8 inneren Türme stehen.
- **Turmtypen nach Epochenplan B.8:** Pfeil, Speerschleuder, Feuer, Katapult, Kanone, Elektro. Spezialisierungswahl je Typ bleibt. Bestehende Turmtypen dürfen umgewidmet werden (Migration).

### Phase 8 – Wellen, Schaden, Reparatur
- Neue Knoten nach den Mustern aus `VERFLECHTUNG.md` Abschnitt 1 und 4 bauen (eigene Kostenleiter, Hürden für L4/L5 und Stufen, Verschleiß, Querverbindung) und in `src/data/weave.ts` eintragen; die Regel-Tests in `tests/phase4b.test.ts` gelten auch für sie.
- **Richtung:** Epoche 1–2 eine Richtung, ab Epoche 3 von allen Seiten. Gegner treffen zuerst die äußerste Mauer.
- **Schaden:** Gegner beschädigen Gebäude, Mauern, Türme und Zonen. Beschädigtes produziert anteilig weniger, Zerstörtes gar nichts.
- **Reparatur:** kostet etwa 30 % der Baukosten und braucht Zeit; der Baumeister ist schneller.
- **Balancing:** Wellen werden größer. Die harte Wand um Welle 19 aus der alten Sim beseitigen; keine Phase ohne Ruhm-Einnahmen länger als etwa 45 min.
- **Aufstieg in Epoche 2 braucht mindestens Welle 50** (eingetragen nach Phase 2b, noch nicht umgesetzt). Die Wellenstärke so balancieren, dass das zum Ziel von etwa 20 h für Epoche 1 → 2 passt, ohne harte Wand. Dabei den Bot-Test in `tests/chains.test.ts` und das Ziel in `scripts/sim.ts` auf etwa 20 h umstellen.

### Phase 9 – Wissen, Glaube & Kultur, Keystones, späte Inhalte
- Neue Knoten nach den Mustern aus `VERFLECHTUNG.md` Abschnitt 1 und 4 bauen (eigene Kostenleiter, Hürden für L4/L5 und Stufen, Verschleiß, Querverbindung) und in `src/data/weave.ts` eintragen; die Regel-Tests in `tests/phase4b.test.ts` gelten auch für sie.
- Glaube & Kultur mit den neuen Systemen verknüpfen: Priester/Gelehrter als Beruf, Kultur-Boni für Bewohner, Wunder als Endpunkte der Äste.
- Keystones mit Haken (`PROJEKTWISSEN.md` F) als seltene, starke Knoten.
- Jeder Hauptast bekommt 5 Unteräste.
- Späte Rohstoffe und Epochen 5–9 an die neuen Regeln anpassen und ergänzen (Ketten, Gegenstände, Berufe der Moderne).

### Phase 10 – Balancing auf die lange Strecke
- Etwa **150 h** bis zum Ende von Epoche 9. Danach Endlos-Modus: nichts Neues mehr, nur noch Leveln ohne Obergrenze.
- Mit `npm run sim` messen und dokumentieren: ohne Prestige, mit Prestige, Wellen, Engpässe, Stillstand.
- Den Bot an alle neuen Systeme anpassen.
