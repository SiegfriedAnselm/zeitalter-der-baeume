# Entscheidungen

Eine Zeile pro Entscheidung, mit Begründung.

- CLAUDE.md, SPIELDESIGN.md und prototyp-v2.html lagen nur in `~/Downloads`; ins Projekt **kopiert** (Originale unberührt), damit das Projekt selbsttragend ist.
- Node 18 ist installiert → Vite 5, Vitest 2, Preact 10 (statt neuester Hauptversionen), damit alles ohne Node-Update läuft.
- Preact statt reinem DOM: Bäume, Blatt und Listen sind komponentenartig; Preact ist klein (≈4 kB).
- Alle Wirtschaftsmengen (Bestände, Kosten, Raten) als `Decimal` (break_infinity.js); Kennzahlen aus Effekten (Prozent-Boni, Kampfwerte) als normale Zahlen – reichen bis 1e308 und sind schneller.
- Intern wird pro Sekunde gerechnet, Daten geben Raten **pro Minute** an (wie im Design „10 Bäume/min“).
- Ketten werden pro Tick in Datenreihenfolge abgearbeitet: Ein Glied verarbeitet höchstens, was im Lager liegt, und nur so viel, wie ins Ziellager passt → Engpässe entstehen von selbst und werden als „wartet auf …“ / „Lager voll“ angezeigt.
- Nach Level 5 kauft man direkt **Stufe T+1 Level 1** (Förster II startet bei 25/min). Level 0 gibt es nur bei Stufe I (nicht eingestellt).
- Kosten werden aufgerundet (ganze Einheiten), Kostenformel exakt wie im Design, Faktoren in `balance.ts`.
- Kosten über der Lagergrenze werden gesondert gemeldet („Lager zu klein“), damit der Spieler den Grund zum Lagerausbau sieht.
- „Gesamtlevel“ für Zeitalter-Aufstiege zählt Stufen mit: (T−1)×5 + L.
- Einmal Entdecktes bleibt sichtbar (auch wenn die Bedingung später nicht mehr gilt), damit nichts „verschwindet“.
- „???“-Andeutung: Standardmäßig ist der direkte Nachfolger eines sichtbaren Elements (in Datenreihenfolge) angedeutet; Daten können per `tease` eine eigene Bedingung setzen.
- Spielstand als JSON mit `§`-Präfix für Decimal-Werte; Migrationen als Tabelle `migrations[v] → v+1`; fehlende Felder werden mit Standardwerten aufgefüllt.
- Offline: bis 30 min in 1-s-Schritten, darüber 5-s-Schritte (genau genug, deutlich schneller).
- Reiche liegen auf festen Winkeln (alle Reiche gleichmäßig verteilt, auch unsichtbare), damit nichts springt, wenn Neues erscheint; Kategorien ebenso innerhalb ihres Reichs, Abstand vom Zentrum = Zeitalter-Ring.
- Alle 8 Reiche aus dem Design sind schon als Daten angelegt (Freischaltung über Statistik/Flags/Zeitalter), Inhalte folgen in späteren Meilensteinen.
- Ebene 3 zeigt Maschinen (Produktion/Verarbeitung) als Kette mit Pfeilen, alles andere (Lager, Boni) darunter unter „Ausbau“.
- Dorf-Knopf oben rechts öffnet Dorf-Blatt (Zeitalter, Doktrin, Chronik, Einstellungen) – nur ein Knopf, damit die Breadcrumb auf 360 px passt.
- Gegen Fehlklicks: ein Tippen zählt nur, wenn sich der Finger < 8 px bewegt; Zeiger-Capture erst beim Ziehen (sonst landen Klicks auf dem SVG statt auf dem Knoten).
- UI-Test per puppeteer-core mit dem installierten Chrome (kein Browser-Download nötig).
- Förster-Level kosten Bäume (Stufe I): erste echte Entscheidung – Bäume für den Förster ausgeben oder dem Holzfäller lassen.
- Bäume liegen im eigenen Lager „Wald“ (40 + 10 je Förster-Level), nicht im Holzlager – so gibt es zwei unterschiedliche Engpässe (Wald voll / Holzlager voll).
- Holzlager wird schon angedeutet, sobald der Holzfäller sichtbar ist (eigene `tease`-Bedingung), damit man früh sieht, dass Lagerplatz ein Thema wird.
- Verarbeiter lassen sich pausieren (Knopf auf der Karte); bei fehlenden Rohstoffen für einen Neubau nennt die Karte, wer sie verbraucht. Das macht die Engpässe zum lösbaren Rätsel statt zur Falle.
- Zielleiste (Daten in `src/data/goals.ts`) statt Tutorial-Popups: unaufdringlich, antippbar, zeigt Fortschritt.
- Kein Klick-Sammeln: Der Start ist reines Zusehen und Entscheiden (Design: „ein einziger Förster, alles andere ergibt sich daraus“).
- Bot pausiert Verarbeiter, wenn er für einen Neubau spart (wie ein überlegter Spieler) – sonst wären die Sim-Zeiten unrealistisch langsam.
- Hinweis-Toasts unten (daumennah, verdecken nicht Rohstoffleiste und Ziel).
- Gold schon in der Eisenzeit (Ring 3) statt Antike: CLAUDE.md verlangt Gold in Meilenstein 4 für Zeitalter 1–3; in der Antike kommen Marmor und Glaube dazu.
- „Wissen“ als Rohstoff-Kategorie heißt „Gelehrsamkeit“ (Lagerfeuer → Schreiber → Bibliothek → Universität), damit sie nicht mit dem Reich „Wissen“ (Forschung) verwechselt wird.
- Bronze-Kette: Kupfer und Zinn werden direkt als Metall gefördert (kein Erz-Zwischenschritt), Gießerei macht daraus Werkzeuge – weniger Knoten, gleiche Idee.
- Stufe T eines Knotens braucht Zeitalter (Einführungs-Ring + T − 1), nicht starr Zeitalter T. Sonst wären Knoten späterer Zeitalter sofort auf Stufe III.
- Kosten von Stufe T benutzen die Rohstoffe des Zeitalters, in dem die Stufe frei wird → alte Ketten bleiben wichtig, neue Rohstoffe haben sofort Abnehmer.
- Nahrung erscheint, wenn das Holzlager steht oder 10 Bretter gesägt sind („die Arbeiter haben Hunger“) – Hunger des Helden kommt mit Meilenstein 5 dazu.
- Bot spart für das Zeitalter (kauft nichts, was die fehlenden Rohstoffe kostet) und baut fehlende Hersteller zuerst – so verhält sich ein zielstrebiger Spieler.
- Wahlen (Heldenklasse, später Turm-Spezialisierungen) sind ein eigener Inhaltstyp `choices`; die Option setzt ein Flag `choice:<id>`, auf das Knoten-Bedingungen verweisen.
- Klassenwahl mit Zwei-Schritt-Bestätigung (Option antippen, dann „… wählen – endgültig“), weil sie bis zum Prestige gilt.
- Fähigkeiten-Kategorie erscheint erst mit der ersten Welle (Fähigkeiten wirken nur im Kampf); bezahlt mit Ruhm.
- Klassenfremde Knoten werden gar nicht angedeutet (auch nicht als „???“), damit man nicht auf Unerreichbares wartet.
- Führung liegt auf Ring 2 (ab Bronzezeit), damit der Anfang übersichtlich bleibt.
- Kampf ist eine deterministische Schritt-Simulation (0,1 s) ohne Zufall, damit die Prognose (Probelauf auf einer Kopie) zuverlässig ist und Offline-Kämpfe reproduzierbar sind.
- Erste Welle kommt von selbst (nach Ankündigung), danach startet der Spieler Wellen; Auto-Wellen erst über die Wachglocke (5 Siege), damit man nicht offline in Niederlagen läuft. Niederlage schaltet die Automatik ab.
- Niederlage kostet 10 % jedes gelagerten Rohstoffs (keine Knoten-Verluste), Welle bleibt gleich.
- Ein Turmtyp je Zeitalter (Ring = Zeitalter); Spezialisierung ab Level 2 über das allgemeine Wahl-System.
- Nahkampf-Held steckt 50 % des Mauer-Schadens ein, Fernkampf 15 %; verwundeter Held fällt für den Rest der Welle aus.
- Krümelpfad kürzt lange Einträge mit „…“, damit der Dorf-Knopf auf 390 px sichtbar bleibt.
- Kaserne und Schießstand ab Bronzezeit (Tabelle Abschnitt 4), Stall und Schmiede ab Eisenzeit; Dorfgebäude schon ab 50 Brettern, damit das Reich beim Erscheinen nicht leer ist. Die Mühle der Nahrungskette bleibt, im Gebäude-Reich heißt der Ausbau „Windmühle“.
- Einheiten werden aus Daten (`combat.units`) zu je fünf Knoten erzeugt (Trupp + vier Werte), gruppiert über `NodeDef.group`. Werte-Knoten erscheinen nach und nach (Angriff ab Trupp-Level 1, Verteidigung/Leben ab 2, Tempo ab 3).
- Truppgröße: 2 × (1 + 0,5 × (L−1)), Stufenfaktor 3,5, damit jedes Level mindestens einen Krieger bringt und eine neue Stufe nicht schrumpft.
- Armee als gemeinsamer Lebens-Pool statt einzelner Soldaten (abstrakt, schnell, gut vorhersagbar).
- Forschung ist ein eigener Inhaltstyp (`research`), kein levelbarer Knoten: einmalig, mit Zeit. Wissen wird beim Einreihen bezahlt (nicht beim Abschluss), damit man nicht „vorplant“ und dann leer dasteht; Abbruch erstattet voll.
- Heureka zählt auch, wenn die Bedingung vor dem Sichtbarwerden der Forschung erfüllt wurde (belohnt Spielen in die Breite).
- Forschung erscheint als „???“, sobald alle Voraussetzungen sichtbar sind – also genau einen Schritt entfernt.
- Lager-Effekte wachsen je Stufe ×6 (wie die Kosten) statt ×2,5, sonst wären hohe Stufen grundsätzlich nicht bezahlbar.
- Späte Zeitalter: je Zeitalter ein Satz Bezahl-Rohstoffe (`data/costs.ts`); neue Ketten bootstrappen mit Rohstoffen des Vorzeitalters. Nach Zeitalter 9 wachsen Kosten weiter (×4 je „Zeitalter“ über 9 hinaus, plus ×6 je Stufe).
- Wunder: je Zeitalter eines, nur Stufe I, Level 1–5, Kostenwachstum 1,4 statt 1,6 je Level.
- Ziel-Abstände der Zeitalter über Level-Anforderungen gesteuert (Z4 220 … Z9 1200 Level).
- Vermächtnis ist ein normales Reich mit normalen Knoten (bezahlt mit dem Rohstoff „Vermächtnis“); beim Prestige bleibt alles, was zu diesem Reich gehört. So braucht es keinen zweiten Baum-Typ.
- „Zusätzliche Fähigkeits-Plätze“ aus dem Design: Es gibt keine Platzbegrenzung für Fähigkeiten, daher als „Meisterschaft“ umgesetzt (Abklingzeit −10 % je Level).
- „Start in höherem Zeitalter“ überspringt die Doktrin-Wahl der übersprungenen Zeitalter (gewollter Preis für den Vorsprung); höchstens bis Antike (3 Level).
- Spielzeit läuft über das Prestige weiter (Chronik und Sim bleiben lesbar).
- Prestige-Punkte bewusst großzügig (≈ 45–55 im ersten Antike-Durchgang), damit der zweite Durchgang spürbar schneller ist.
- Service Worker nur im Produktions-Build registriert (im Dev-Server würde er alte Stände festhalten); Strategie „erst Cache, im Hintergrund aktualisieren“ – ein Update wirkt beim übernächsten Start.
- Export mit Kennung `ZDB1:` plus Base64 über UTF-8 (alte Exporte ohne Kennung werden weiter erkannt).
- Zeitalter-Banner ersetzt den Toast beim Aufstieg; Antippen schließt es sofort.
- Endgültige Level-Anforderungen: Z4 220, Z5 500, Z6 615, Z7 860, Z8 1080, Z9 1350 (aus der Sim, damit jeder Abstand wächst).
- Veröffentlichung über GitHub Pages per Actions-Workflow (baut, testet, lädt dist/ hoch); der Service Worker speichert beim Installieren auch die gebauten assets, damit schon der erste Besuch offline startet.

## Umbau Runde 2 – Phase 1 (Design-Grundlage und Kernsystem)

Aus `UMBAU-PLAN.md` Abschnitt 2 (im Gespräch entschieden):
- Klassenwahl Nahkampf/Fernkampf bleibt endgültig bis zum nächsten Prestige.
- Prestige bleibt wie bisher: Vermächtnis-Baum, Punkte und Rekorde bleiben; Held-Klasse, Turm-Spezialisierungen und Doktrinen danach neu wählbar.
- Forschungs-Boni +10 % statt +30 %, weil sie mit Gebäude-Level, Held und Schmuck multipliziert werden.
- Ausdauer (Held): Balken sinkt im Kampf, leer = 70 % Leistung (Boni heben bis 90 %), füllt sich zwischen den Wellen. (Umsetzung Phase 6.)
- Logistik startet bei 100 % und steigert die Lieferung multiplikativ darüber hinaus.
- Keine feste Zahl an Rohstoffen; späte Rohstoffe bleiben.
- Glaube & Kultur bleibt und wird mit Priestern, Kultur-Boni für Bewohner und Wundern verknüpft.
- Edelsteine/Diamanten und Neuwürfeln kommen in Phase 6.
- Aus `PROJEKTWISSEN.md` F nur Keystones mit Haken (Phase 9).
- 3D-Karte nicht bauen, aber Türme, Gebäude und Zonen bekommen feste Platz-IDs.

Eigene Entscheidungen bei der Umsetzung:
- Level-Multiplikatoren ×1/1,5/2,2/3,2/4,6 als Tabelle in `balance.levelMults`; über Level 5 hinaus (Vermächtnis-Boni o. Ä.) wird mit dem letzten Schritt weitergerechnet.
- „Neue Stufe = ×3“ gilt auf **Level 5** der alten Stufe (Stufe II Level 1 = ×13,8), nicht auf Level 1 – sonst würde der Ertrag beim Stufenaufstieg einbrechen (×4,6 → ×3).
- Effekte mit ausdrücklichem `growth` (Lagerplatz, Prozent-Boni) bleiben linear, Stufenfaktor dort `linearTierFactor` 2,5 – Lager sollen nicht explodieren, Prozent-Boni nicht ins Absurde wachsen.
- Holz-Kette: Förster 10 Bäume/min; Holzfäller 6 Bäume → 30 Stämme/min; Sägewerk 12 Stämme → 24 Bretter/min; Plattenwerk 8 Bretter → 4 Platten/min. Damit gilt die 120-%-Regel und die Verhältnisse 1 → 5 → 10 → 5.
- Die 120-%-Regel wird im Test für jeden Eingang jedes Verarbeiters gegen die Hersteller **derselben Kategorie** geprüft (Level 1–5). Kategorie-fremde Eingänge (z. B. Kohle für Eisen) zählen nicht, weil dort mehrere Ketten zusammenfließen. Dafür Schmelze 2,5, Gießerei 2, Hochofen 2, Pulvermühle 3, Raffinerie 4,5, Kraftwerk 3, Siliziumwerk 5 Durchgänge/min.
- Verarbeitungsglieder (Knoten mit `convert`) haben automatisch steilere Levelkosten (`costLevelMultProcessor` 1,8 statt 1,6); Bearbeitungszeit je Stück = 60 / Durchgänge pro Minute.
- Späte Level: `cost.late` gilt ab `lateCostLevel` 4 und nur für die Stufen, für die ein Eintrag da ist; fehlt er, gilt der normale Kostensatz.
- Reserve als Eigenschaft des Rohstoffs (`reserve`, Bäume 10): alle Verbraucher lassen sie stehen, auch beim Bezahlen von Leveln nicht (Kosten dürfen sie verbrauchen).
- Auslastung als `load` (0–1) im Knotenzustand, gerundet auf `balance.loadSteps`; der alte Pause-Knopf ist Auslastung 0 %. Speicherstand Version 6, Migration `paused: true` → `load: 0`, Test lädt einen alten Stand.
- Lieferung: Rohstoffe mit `raw: true` (aus Abbauzonen) werden mit `x:delivery` multipliziert. Kennzahlen mit Präfix `x:` werden multiplikativ verrechnet (Π(1 + Bonus)), alle anderen wie bisher addiert. Neue Logistik-Knoten Trampelpfade (+10 %, ab Tragekörbe Level 3) und Ochsenkarren (+15 %, Bronzezeit).
- Forschung: alle Boni über 15 % auf 10 %, Boni ab 40 % auf 15 % gesenkt, Beschreibungen angepasst.
- Nebel „nur der nächste Schritt“ gilt für Ketten-Kategorien: Vorgänger eines Glieds ist das vorige Glied in Datenreihenfolge; mit `after` lässt es sich überschreiben (`null` = kein Vorgänger). Lager und Ausbau-Knoten hängen nicht an der Kette.
- Kategorien, Reiche und Forschungen auf Ringen späterer Zeitalter werden nicht mehr als „???“ angedeutet; die Ebene 2 verteilt die Kategorien nur über die erreichten Zeitalter (Plätze ändern sich nur beim Aufstieg).
- „Benötigt“ springt per Antippen: Knoten → seine Kategorie mit gewähltem Knoten, Rohstoff → Rohstoff-Blatt, Zeitalter/Level → Dorf-Blatt.
- „Wird gebraucht für“ zeigt bekannte Verbraucher, Kosten und den Zeitalter-Aufstieg als antippbare Chips; noch unbekannte nur als Anzahl („+ 15 noch unbekannt“), damit der Nebel nichts verrät.
- `costTierMult` und `storageTierFactor` von 6 auf 16: Mit ×13,8 Ertrag je Stufe liefen die Kosten (×6) davon (über 76 000 Level nach Zeitalter 9). Jetzt wachsen die Kosten je Stufe etwas stärker als der Ertrag.
- Zeitalter 2 kostet 30 Platten, 120 Nahrung, 70 Steine und 50 Level (Platten kommen jetzt später, Ziel 20–30 min).
- Level-Anforderungen Z3 300, Z4 480, Z5 850, Z6 1000, Z7 1500, Z8 1800, Z9 1950 (aus der Sim). Die Abstände wachsen noch nicht überall gleichmäßig (Z5→Z6 kurz); das lange Balancing ist Phase 10.
- Bot: behält Rohstoffe, die er für den Zeitalter-Aufstieg spart, und drosselt Verbraucher von Rohstoffen, die viele Käufe blockieren, auf 0 % – so wie ein Spieler den Regler nutzen würde.
- Verschobene Testgrenzen: Bronze-Test 5 statt 6 Bronze (2,5 Güsse/min wegen der 120-%-Regel); „Bronze wird angedeutet“ → „wird nicht angedeutet“ (Nebel-Regel); Kostenformel-Test mit ×16; Holz-Tests auf die neuen Verhältnisse 1 → 5 → 2 und +120 Lager; Prestige-Test erwartet Stufe/Level ohne `paused`.
- UI-Rauchtest jetzt mit 360 px Breite (schmalstes Zielgerät) und neuem Szenario `chain`.
- Spieltest nach Phase 1: zu schnell. Ursache 1: Ab Level 4 galten „wenige veredelte Güter“, die durch 1 → 5 → 10 aber kaum etwas wert sind (Förster L4 kostete ≈ 2 Bäume, L3 16). Ursache 2: Kosten ×1,6 je Level bei Ertrag ×1,45 – jedes Level rechnete sich nach etwa einer Minute.
- Levelkosten ×2,2 (Verarbeiter ×2,5) statt ×1,6/×1,8: Kosten wachsen deutlich schneller als der Ertrag, jedes Level braucht länger zum Ansparen (Wunsch des Spielers: Upgrades nach der Freischaltung deutlich teurer, Freischaltung selbst bleibt).
- Späte Kostensätze (`late`) entfernt. Stattdessen Zusatz-Rohstoffe ab Level 4 (Level 4 einer, Level 5 zwei) aus einer Liste je Zeitalter in `balance.ts`; Menge = 50 % der durchschnittlichen Grundkosten. Wunsch des Spielers (Förster: Level 4 + Nahrung, Level 5 + Stein); verknüpft die Bäume und macht hohe Level spürbar schwerer. Test: Kein Level ist billiger als das vorige.
- Lager wachsen geometrisch (×2,6 je Level) statt linear, Förster-Wald 20 je Level-Grundwert, Holzlager 90: sonst passen Level 4–5 nicht ins Lager.
- Zielzeiten in aktiver Spielzeit: Z1→2 etwa 20 h, 2→3 30 h, 3→4 35 h, danach immer länger, 8→9 sehr lang (Kurve in SPIELDESIGN.md Abschnitt 3). Ersetzt die 150 h aus PROJEKTWISSEN. Die Aufstiegs-Anforderungen bleiben vorerst bei Z2 ≈ 24 min, weil Zeitalter 1 noch zu wenig Inhalt für 20 h hat; die Zeiten werden mit jeder Phase hochgezogen und in Phase 10 festgezurrt.
- Offline nur mit gedrosselter Leistung: 20 % in der Steinzeit, +10 % je Zeitalter, 100 % in der Zukunft (Wunsch des Spielers). Umgesetzt als verkürzte Simulationszeit (Abwesenheit × Leistung), damit Produktion, Forschung und Wellen-Uhr gleich behandelt werden. Grenze von 2 h auf 8 h angehoben, damit eine Nacht zählt.
- Bezahlte Offline-Boni (Echtgeld, Werbung) erst später (Mindmap); Anschluss über die Kennzahl `offline%`.
- Kein neuer Spielstand nötig: Die Änderungen betreffen nur Formeln und Daten, nicht den gespeicherten Zustand.
- Startbildschirm (Wunsch des Spielers): Neues Spiel, Laden und Löschen leben dort statt im Einstellungs-Blatt; „Neu beginnen“ in den Einstellungen ist durch „Zum Startbildschirm“ ersetzt. Bestätigungen als aufklappende Felder statt `confirm()`, damit es auf dem Handy gut bedienbar ist.
- Auf dem Startbildschirm läuft keine Zeit und es wird nicht gespeichert; der Offline-Fortschritt wird erst beim Weiterspielen verrechnet – sonst würde der Spielstand beim bloßen Öffnen „gerade eben“ gespeichert und die Offline-Zeit ginge verloren.
- „Was ist neu“ als Daten (`src/data/changelog.ts`) mit Kennzeichen `newGame`: Kam seit dem letzten Besuch ein solches Update, empfiehlt der Startbildschirm ein neues Spiel. Die gesehene Version steht in den Einstellungen (`seenVersion`). Programmversion 0.3.0.
- Ein Spielstand-Platz wie bisher; zusätzliche Stände über Sichern/Laden als Datei (keine Mehrfach-Plätze, hält es einfach).


## Umbau Runde 2 – Phase 2 (Nahrung und Tiere)

- Nur noch ein Rohstoff „Nahrung“: Getreide, Mehl, Brot, Mühle und Bäckerei entfallen ersatzlos (statt Umdeutung), weil es in der Nahrung keine Verarbeitung mehr gibt; Verarbeitungsketten liefert jetzt die Weide (Wolle → Stoff).
- Der Kornspeicher heißt „Nahrungslager“, behält aber die Kennung `granary` (Spielstände, Forschung „Töpferei“, Tests bleiben gültig).
- Neuer Fischer (12 Nahrung/min) zwischen Jäger und Feld; das Feld liefert direkt 16 Nahrung/min (früher 10 Getreide ohne Abnehmer in der Steinzeit).
- Windmühle wird umgedeutet statt entfernt: +10 % Nahrung je Level (vorher +15 % Mehl/Brot); 10 % passend zur Regel aus Phase 1.
- Weide als eigene Ketten-Kategorie `herding` (Ring 2) mit Schafhirte → Weberei, Hühnerhof, Viehweide und Scheune (eigene Lagergruppe `barn`). Hühnerhof und Viehweide hängen per `after` am Schafhirten bzw. Hühnerhof, damit der Nebel „nur der nächste Schritt“ zeigt, ohne dass die Weberei ein Tor für die Hühner wird.
- Viehweide macht Leder direkt (kein Zwischenstoff „Häute“, kein eigener Gerber) – hält die Zahl der Güter klein; Gerber kommt als Beruf mit den Gilden (Phase 4).
- Zahlen: Schafhirte 10 Wolle/min, Weberei 4 Durchgänge à 2 Wolle → 1 Stoff (125 %, 15 s je Stück), Hühnerhof 5 Federn + 5 Nahrung, Viehweide 3 Leder + 10 Nahrung, Scheune +60 je Level.
- Wolle bekommt eine Reserve von 10 (wie die Bäume), damit die Weberei nicht alles verwebt, was man für Hühnerhof, Viehweide und Scheune braucht.
- Engine: Knoten dürfen mehrere `produce`-Effekte haben. Der erste bestimmt die Maschine (Zustand, Anzeige), weitere laufen als Nebenprodukte mit eigener Rate und derselben Auslastung (`Game.sideRate`). Vorher liefen alle mit der Rate des ersten.
- Engine: Gebaute Knoten bleiben immer sichtbar, auch wenn sich Freischaltbedingungen durch ein Update ändern (z. B. Feld jetzt nach dem Fischer).
- Abnehmer statt Brot: Zeitalter 3 kostet 40 Stoff + 25 Leder statt 100 Brot, Zeitalter 4 600 Nahrung + 80 Leder statt 200 Brot; `ageCost(3)` nutzt Stoff statt Brot; die übrigen Brot-Kosten wurden je nach Sinn zu Leder (Rüstung, Kaserne, Stall, Steinbruch, Zinnmine, Feld), Federn (Pfeile, Türme, Jäger) oder Nahrung (Ausbesserung, Siegesfeier, Steinsammler). Gelehrte und Priester verarbeiten jetzt Nahrung (3 bzw. 6 statt 1 bzw. 2 Brot).
- Zusatz-Rohstoffe für Level 4–5 der Bronzezeit: Stoff, Leder, Bronze statt Bronze, Wissen, Quader – Tier-Güter bekommen so früh Abnehmer, Quader waren in der Bronzezeit ohnehin knapp. Testgrenze im Formel-Test entsprechend angepasst.
- Ausbildung: Fernkämpfer brauchen Federn ab Stufe I (Pfeile), alle anderen Einheiten Leder ab Stufe II (bis zur Antike); Schießstand Stufe I kostet 15 Federn.
- Neue Weide-Knoten kosten Stämme und Wolle statt Bretter (Bretter sind in der Bronzezeit knapp, Stämme liegen am Limit).
- Spielstand Version 7. Inhaltliche Migrationen liegen jetzt in `src/data/migrations.ts` (`content.saveMigrations`), damit die Engine keine Rohstoff-Kennungen kennt. Umrechnung 1 Getreide = 1, 1 Mehl = 3, 1 Brot = 2 Nahrung (Rohwert plus Verarbeitung), ebenso die Statistik „hergestellt“; Mühle und Bäckerei werden mit allen bezahlten Levelkosten erstattet, ein Chronik-Eintrag erklärt es.
- Kein „neues Spiel empfohlen“ für dieses Update: Die Migration rechnet alles um, alte Stände spielen normal weiter.
- Sim misst jetzt je Zeitalter, wie lange ein Rohstoff am Lagerlimit liegt bzw. fehlt. „Dauerhaft“ = mindestens 75 % der Zeit voll bzw. mindestens 50 % fast leer (< 5 % des Lagers) und dabei Käufe blockierend.

## Umbau Runde 2 – Phase 2b (Anpassungen nach Phase 2)

- Kettenschritte werden aus den Daten berechnet (`chainSteps` in der Engine): Ein Verarbeitungsglied zählt 1 + den höchsten Schritt der Glieder **derselben Kategorie**, deren Produkt es verbraucht. Anfangsglieder zählen 0: reine Hersteller, Glieder, die einen Abbau-Rohstoff liefern (`raw`), und Glieder, deren Eingänge nur aus anderen Kategorien kommen. So gilt die Regel für alle Ketten ohne Einzelwerte in den Knoten.
- Der Holzfäller zählt als Anfangsglied (Schritt 0), weil er Stämme aus dem Wald holt (Abbau-Rohstoff). Nur so passt das Beispiel des Auftrags (Sägewerk teurer, Förster und Holzfäller wie bisher) zur Regel „erstes Glied bleibt günstig“.
- Unabhängige Quellen (Sammler, Jäger, Fischer, Feld; Kupfer- und Zinnmine; Steinsammler und Steinbruch; Lagerfeuer, Schreiber) bleiben alle bei Schritt 0, damit sie nicht wie eine Kette verteuert werden.
- `costPerChainStep` 1,8 statt 2: Mit 2 lag Zeitalter 2 in der Sim bei 30–32 min (Sägewerk 60, Plattenwerk 160/160 Bretter/Stämme). 1,8 ist „etwa das Doppelte“ (Sägewerk 54 statt 30 Stämme, Plattenwerk ×3,24) und hält das Ziel 20–30 min (28:56).
- Zeitalter 2 kostet 20 statt 30 Platten: Platten sind jetzt mehr als dreimal so teuer im Aufbau; ohne die Senkung lag Zeitalter 2 auch mit Faktor 1,8 bei 31 min.
- Neue Grenze „erste Platten“: etwa 24 statt 15 min. Gewollte Folge des teureren Plattenwerks (Faktor 1 ergibt wieder 16 min); sie steht nicht unter den Zielen, die weiter gelten müssen (erste Bretter, Stillstand, Zeitalter 2).
- Holzlager +140 statt +90 je Level-Grundwert, Stämme-Grundlager 70 statt 50: Sonst passt das Sägewerk (54 Stämme) nicht ins Grundlager und Plattenwerk Level 5 (≈ 5 100 Bretter) nicht ins Holzlager Stufe I. Die Preise der Lager bleiben.
- Holzlager erscheint erst ab 65 Stämmen (vorher 40) oder mit dem Sägewerk: sonst kaufte man zuerst das billigere Lager und die ersten Bretter kamen nach über 5 min.
- Testgrenze „Kosten passen ins Lager“: Verarbeiter brauchen je Kettenschritt ein Holzlager-Level mehr (höchstens 5), weil sie gewollt teurer sind.
- Testgrenze Zeitalter 3: Der Bot erreicht es jetzt nach knapp 4 h statt 3 h; der Test simuliert deshalb 6 h statt 4 h (Ziel 2 → 3 ist ohnehin etwa 30 h).
- Zweit-Rohstoff als Datenfeld `CostDef.second` (gilt auf Stufe I ab `balance.secondCostFromLevel` = 2, skaliert wie die Grundkosten). Höhere Stufen kosten ohnehin mehrere Rohstoffe.
- Regel für den Zweit-Rohstoff: Jedes Verarbeitungsglied (Schritt ≥ 1) muss ab Level 2 einen Rohstoff aus einer **anderen** Kette kosten (Test). Nur Sägewerk (bisher nur Stämme) und Plattenwerk (Bretter + Stämme, beides Holz) brauchten dafür ein `second` – beide Steine (4 je Grundwert, Sägewerk Level 2 = 18 Steine). Steine gibt es, sobald die Nahrung läuft, also vor dem Sägewerk-Level 2. Alle anderen Verarbeiter (Steinmetz, Schmelze, Gießerei, Weberei, Rennofen, Hochofen, Münzprägung, späte Ketten) kosten schon Rohstoffe aus fremden Ketten.
- Wellen starten nie mehr von selbst: `comesAt` und `firstWave.delay` entfallen. Die erste Welle wird nur angekündigt (Toast, Chronik, Wellen-Leiste bis zur ersten Welle). Die Wachglocke bleibt die einzige Automatik und muss selbst eingeschaltet werden.
- Spielstand Version 8: Migration entfernt `comesAt`; eine angekündigte, noch nicht gestartete Welle wartet danach auf den Spieler. Test lädt einen v7-Stand.
- Gegner-Blatt rechnet alles aus `planWave` (Engine-Funktion `waveGroups`), Wachstum aus `combat.waves`, eigene Stärke aus `heroStats`, `towerStats`, `unitStats`, `wallMaxHp` (`ownStrength`). Türme als Schaden je Ziel (wie die Wellen-Tafel), Boss = nächste Boss-Welle ab der aktuellen.
- Pfeil-Regel der Ketten als Engine-Funktion `feedsInto`: Pfeil mit Rate nur, wenn das Glied ein Produkt des **direkt vorigen** verbraucht; sonst nur ein Abstand. Gilt für alle Ketten (z. B. auch Kupfermine → Zinnmine ohne Pfeil).
- Toasts liegen über dem offenen Blatt: Das Blatt meldet seine Höhe als CSS-Variable `--sheet-h`, die Toast-Liste sitzt darüber. Kein Verschieben der Knöpfe nötig.
- Bot: spart bei Neubauten zuerst für neue Kettenglieder (vor dem günstigsten Rest) und schont dabei die Eingänge der Hersteller des fehlenden Rohstoffs (z. B. Bäume, wenn er Stämme fürs Sägewerk spart). Wellen startet er wie bisher nur, wenn die Prognose einen Sieg mit Mauer-Rest zeigt.
- Kein „neues Spiel empfohlen“: Kostenänderungen wirken sofort, der Spielstand wird migriert.

## Umbau Runde 2 – Phase 2c (Gegner-Wissen nur durch Aufklärung)

- Neuer Effekt-Typ `intel` (`info` + ab `level`) statt Kennzahl: Welches Wissen ab welchem Level kommt, steht so direkt in den Knotendaten; auf höheren Stufen bleibt alles freigeschaltet. Die Wissens-Kennungen und ihre Namen stehen in `combat.intel`.
- Sechs Wissens-Stufen: Anzahl und Typen, Leben und Schaden, Tempo/Rüstung/fliegend, Boss-Werte, übernächste Welle, Sieg-Prognose – genau die Reihenfolge aus dem Auftrag, verteilt auf drei Knoten (je zwei Infos, die zweite auf Level 2 bzw. 3).
- Knoten-Namen: „Spähtrupp“ statt „Späher“, weil „Späher“ schon die Reiter-Einheit im Stall ist (Verwechslung in Chronik und Sim). Dazu Kundschafter und Kriegsrat.
- Jeder Aufklärungs-Knoten gibt zusätzlich einen kleinen Bonus je Level (Spähtrupp +3 % Ruhm, Kundschafter +2 % Gegner langsamer, Kriegsrat +3 % Turmschaden), damit Level über das Wissen hinaus nicht wertlos sind.
- Kosten aus dem Zeitalter (`tiered(1, …)`): Spähtrupp ×0,5, Kundschafter ×1,2 + 40 Stämme, Kriegsrat ×3 + 8 Platten auf Stufe I – die Prognose (Kriegsrat Level 3) ist der teuerste Schritt.
- Nebel: Kundschafter erscheint mit Spähtrupp Level 2, Kriegsrat mit Kundschafter Level 3; die Kategorie mit der ersten angekündigten Welle (Flag `waveSeen`).
- Die Engine liefert nur das freigeschaltete Wissen (`scoutReport`); fehlende Werte sind im Objekt gar nicht vorhanden. Die UI bekommt die Sieg-Prognose nur über diesen Bericht, nicht mehr direkt aus `predictWave`.
- „???“-Hinweis nennt den Knoten (mit Level) nur, wenn er schon sichtbar ist; sonst „weitere Aufklärung“, damit der Nebel nichts verrät. Antippen springt zum Knoten bzw. zur Kategorie.
- Das Wachstum je Welle (×1,15, Anzahl, Boss alle 10) bleibt im Gegner-Blatt immer sichtbar: Es ist eine Spielregel, keine Information über eine bestimmte Welle.
- Während eines Kampfs sieht man die Gegner auf dem Schlachtfeld wie bisher; das ist kein Vorwissen.
- Keine neue Spielstand-Version: Die Aufklärung ergibt sich aus gebauten Knoten, der gespeicherte Zustand ändert sich nicht. Alte Stände haben die Knoten nicht und bekommen nichts geschenkt (Test lädt einen v8-Stand).
- Bot: nutzt intern weiter den Probelauf (`predictWave`) für die Entscheidung, eine Welle zu starten – die Sim ist kein Spieler. Er kauft die Aufklärung wie alle sichtbaren Knoten gierig mit, damit ihre Kosten in der Sim zählen (Prognose in der Sim nach etwa 78 min).
- Gegner-Blatt und Knoten-Blatt: Die „Jetzt/Level“-Zeilen zeigen keine Aufklärungs-Effekte mehr, dafür eine eigene Liste „✓ … / ab Level N: …“. Das Blatt-Raster (`.kv`) gibt der linken Spalte ihre natürliche Breite, weil lange Werte sonst „Jetzt“ überdeckten.

## Umbau Runde 2 – Phase 3 (Gegenstände, Schmiede, Schilf und Seile)

- Rezept je Stufe als `tierInputs` am convert-Effekt (kumulativ: ab Stufe T kommen diese Eingänge dazu), gelesen nur über `convertInput(e, tier)`; Inhalts-Fragen (Wird gebraucht für, Kettenpfeile, Kettenschritte, Prüfung) nutzen `allInputs(e)` = alle Stufen. So bleibt das Grundrezept unverändert, und spätere Stufen können weitere Zutaten verlangen.
- `Game.usedFor` liest jetzt alle Kostenrohstoffe über `costResources(cost)` (Stufen, `cost.second`, eigene Zusätze). Vorher fehlten die Steine des Sägewerks unter „Wird gebraucht für“.
- Schilf als eigene Kategorie „Schilf“ (Ring 1, Kette, Lager Schilfschuppen), freigeschaltet mit dem Sägewerk: So ist sie da, bevor das Sägewerk Level 2 Seile braucht (Sim: erste Seile nach 8 min, Sägewerk L2 nach 32 min).
- Schilfsammler 8/min, Seilerei 2 Schilf → 1 Seil, 3 Gänge/min (8 ≥ 1,2 × 6). Seilerei bewusst günstig (12 Schilf + 10 Stämme, ×1,8 als Kettenglied), damit Zeitalter 2 nicht über 30 min rutscht.
- Sägewerk ab Level 2 nur 1 Seil (statt 2) zusätzlich zu den Steinen: Mit 2 Seilen kostete Level 5 über 140 Seile bei 3 Seilen/min – zu zäh für ein Brot-und-Butter-Glied.
- Palisade (d_wall) ab Level 2 + 2 Seile über `cost.second`; Level 1 bleibt vor der ersten Welle ohne Seile möglich.
- Langhaus Stufe I + 8 Seile, Holzfällerlager Stufe I + 6 Seile (Balken binden). Tragekörbe kosten 20 Schilf statt 20 Bretter (geflochten).
- Gegenstände als eigene Kategorie „Waffenkammer“ (Ring 1, Kette) mit Lager „Zeughaus“. Freigeschaltet mit dem Holzturm, weil dessen Schützen als erste Pfeile brauchen.
- Kette Pfeile nach dem Muster Zerlegen/Veredeln: Spitzenmacher 1 Stein → 3 Spitzen (4/min), Pfeilmacher 1 Brett + 2 Spitzen → 4 Pfeile (4/min); 12 Spitzen ≥ 1,2 × 8. Erst 1 Brett + 1 Spitze → 2 Pfeile mit 8 Gängen – das fraß in der Bronzezeit die Bretter (80 % fehlend), daher halber Bretterverbrauch je Pfeil.
- Pfeilmacher ab Stufe II zusätzlich 2 Federn je Gang (`tierInputs`) – „später Federn“ aus dem Plan; Federn haben damit einen dauerhaften Abnehmer.
- Bogenbauer (Z2): 2 Bretter + 1 Seil → 1 Bogen; Rüstmacher (Z2): 2 Leder → 1 Rüstung; Waffenschmied (Z3): 2 Eisen + 1 Brett → 1 Schwert. Name „Waffenschmied“, weil b_smithy schon „Schmiede“ heißt.
- Der 120-%-Test deckt Seilerei und Pfeilmacher ab (Lieferant in derselben Kategorie); Bogenbauer, Rüstmacher und Waffenschmied haben nur fremde Eingänge und sind wie das Lagerfeuer Anfangsglieder (Kettenschritt 0).
- Neues Rohstoff-Feld `item` (nur Anzeige: Blatt sagt „Gegenstand“ statt „Rohstoff“) und `sockets` (Schwerter 2, Rüstungen 2, Bögen 1; Pfeile und Spitzen keine – Verbrauchsgut). Sockel sind reine Daten, bis Phase 6 leer.
- Umstellung Federn → Pfeile: Holzturm Stufe II 12 Pfeile statt 6 Federn und ab Level 2 + 4 Pfeile (`second`), Bogenturm 20 Pfeile statt 10 Federn, Schießstand 30 Pfeile statt 15 Federn, Jäger II 10 Pfeile statt 5 Federn.
- Fernkämpfer-Einheiten: 8 Pfeile + 2 Bögen je Stufenschritt statt Federn; Schleuderer statt Bögen 6 Pfeilspitzen (geschliffene Wurfsteine), weil ein Schleuderer keinen Bogen trägt.
- Fußtruppen und Reiterei: Rüstungen ab Stufe II (3 je Stufe über der ersten) statt Leder, Schwerter ab der Eisenzeit (2 je Zeitalter ab Z3). Gegenstände nur bis zum Mittelalter (danach Feuerwaffen und Fabrikware, die eigene Güter bekommen).
- Held: Nahkampfwaffe Stufe III + 3 Schwerter; Fernwaffe Stufe II 2 Bögen + 10 Pfeile statt 6 Federn (Stufe III 3 Bögen + 15 Pfeile); Rüstung Stufe II 2 Rüstungen statt 6 Leder (Stufe III 3 Rüstungen).
- Leder behält Abnehmer: Kaserne II, Stall, Steinbruch II, Fischer, Metall-Knoten, Held-Grundwerte, Zeitalter 3 und 4, dazu der Rüstmacher.
- Testgrenzen angepasst (gewollt, nicht abgeschwächt): food.test erwartet Federn jetzt beim Pfeilmacher und Pfeile bei Bogenturm/Schießstand/Bogenschützen; phase2b erwartet beim Sägewerk L2 Stämme + Steine + Seile; wood.test lässt für die Lagerprüfung den Schilfschuppen mitwachsen.
- Keine neue Spielstand-Version: `deserialize` legt fehlende Rohstoffe mit 0 an, der Zustand hat keine neuen Felder. Test lädt einen v8-Stand ohne die neuen Güter.
- Bot: kauft Schilf, Seilerei und die Waffenkammer wie alle sichtbaren Ketten (bevorzugt neue Kettenglieder); sein Sparen und Pausieren liest die Eingänge über `convertInput` der aktuellen Stufe.
- Sim misst neu: erste Schilf/Seile/Spitzen/Pfeile/Bögen/Rüstungen/Schwerter und „Seile vor Sägewerk Level 2“.
- Reich-Ansicht: Kategorien werden je Zeitalter-Ring gleichmäßig über den Kreis verteilt und verzahnt (`interleaveRings`), weil fünf Kategorien im inneren Ring sonst nebeneinander lagen und Beschriftungen überlappten.
- Kopfzeile der Kategorie bricht um, wenn Titel und Beschreibung nicht nebeneinander passen („Waffenkammer“ überdeckte die Beschreibung).
- Pushen: ab jetzt nach jedem Commit `git push origin main` (Auftrag Phase 3), in CLAUDE.md und UMBAU-PLAN Abschnitt 3 eingetragen; die bisher offene CLAUDE.md-Änderung (Technik-Zeilen entfernt) geht mit in den Commit.


## Umbau Runde 2 – Phase 4 (Gilden: Bewohner und Berufe)
- Arbeitsplätze: jedes Kettenglied (Knoten mit `job`) hat je Stufe einen Platz (`slotsPerTier` 1). Lager, Gilden-Knoten und Ausbau haben keine Plätze. So wächst der Bedarf mit den Stufen, ohne dass jedes Level einen Bewohner verlangt.
- Unbesetzte Plätze arbeiten mit 65 % (`unstaffed` 0,65) statt still zu stehen. Mit 0 % wäre der langsame Start mit einem Gratis-Bewohner unspielbar (Förster ODER Holzfäller), mit 60 % rutschte Zeitalter 2 über 30 min, mit 70 % wurden Bewohner fast egal.
- Rechnung je Glied: `(besetzte × Beruf × Ø Fähigkeit + leere × 0,65) / Plätze`, Beruf = 1 + Gilden-Bonus (`job%:<beruf>`). Gilt auch für Nebenprodukte (Federn, Leder).
- Lernen: Fähigkeit = 1 + 0,8 × (1 − 0,5^(Minuten/90)) – nach 90 min ×1,4, Obergrenze ×1,8. Gelernt wird nur im ausgeübten Beruf und nur, wenn das Glied läuft (Last > 0); Talent „Lehrlinge“ +25 % Lerntempo je Level. Neuberechnung der Produktion alle 15 s, damit der Tick billig bleibt.
- Offline wird gelernt, mit der Offline-Leistung (die simulierte Zeit läuft durch denselben Tick). Begründung: Der Spieler soll beim Zurückkommen Fortschritt sehen; die Offline-Effizienz bremst ohnehin.
- Berufsring = kleinerer Wert aus B.5 und dem Ring des frühesten zugeordneten Glieds. Beispiel: Zimmermann steht in B.5 bei Z2, arbeitet aber im Sägewerk (Z1) – die Gilde erscheint deshalb schon in der Steinzeit.
- Zuordnung Glied → Beruf liegt in `src/data/guilds.ts` (`jobOfNode`); ein Test prüft, dass jedes Produktions- und Verarbeitungsglied einen Beruf hat.
- Je Beruf eine Gilde (Kategorie `gj_<beruf>`) mit Gilden-Knoten (+15 % je Level), „Lehrlinge“ (ab Gilde L2) und „Meisterstück“ (+8 %, ab Gilde L3). Die Gilde erscheint mit dem ersten Glied des Berufs (Nebel wie sonst, unbekannte Berufe auf der Bewohnerkarte als „???“ mit Hinweis).
- Gilden-Kosten Faktor 0,35/0,6/1 auf die Ring-Stufenkosten – mit 0,6/0,8/1,2 kauften Spieler und Bot sie kaum und Zeitalter 3+ zogen sich.
- Bewohner kosten 6 Nahrung (×1,5 je weiterem), nach dem ersten Stoff zusätzlich 3 Stoff (×1,5). 8 Nahrung verzögerte den Anfang zu stark.
- Wohnhaus: Grundplatz 3 Bewohner, jedes Level +5, höchstens Level 20. Es erscheint nach dem ersten gekauften Bewohner (sonst baute der Bot es vor dem Sägewerk). Kosten 30 Stämme, ab Level 2 + Nahrung, ×1,55 je Level.
- Die Kategorie Nahrung öffnet sich jetzt auch mit dem Sägewerk (oder Holzlager, oder 10 Bretter): Ohne Nahrung kann niemand Bewohner kaufen.
- Startverteilung: Der Gratis-Bewohner ist frei; die Automatik setzt ihn auf das erste Glied (Förster). Kommt der Holzfäller dazu, wandert er dorthin, weil der Förster Überschuss hat.
- Automatisch einteilen (Standard an, abschaltbar): freie Bewohner auf leere Plätze, erfahrenste zuerst. Ein nicht festgelegter Bewohner wandert von einem Lieferanten mit Überschuss (netto > 0 oder Lager ≥ 90 %) zu einem Verbraucher mit leerem Platz. Wen der Spieler selbst einteilt, ist `fixed` und wird nie versetzt.
- Verwundung: verlorene Welle → 25 % der gesunden Bewohner (mind. 1) fallen 5 min aus; gewonnene Welle mit Mauer unter 50 % → 1 Verwundeter. Verwundete belegen ihren Platz weiter, arbeiten aber nicht (Platz zählt wie leer).
- Krankenhaus als Gebäude-Knoten im Dorf (Heilerhütte/Krankenhaus/Hospital), +30 % Heiltempo je Level; erscheint mit Wohnhaus und erster Welle.
- Miliz (Ring 4) nur als Beruf in den Daten, ohne Glied – der Kampf folgt in Phase 5.
- Zufall: mulberry32 mit Zustand im Spielstand (`residents.rng`). Ein neues Zeitalter der Menschheit (Prestige) startet mit einem neuen, aus dem alten abgeleiteten Startwert.
- Spielstand v9: Die Migration gibt jedem gebauten Glied so viele Bewohner wie es Plätze hat (Produktion bricht nicht ein) und hebt das Wohnhaus so weit, dass alle Platz haben. Leere Stände bekommen den Gratis-Bewohner.
- Bot: Ein Bewohner ist eine Kaufoption wie jede andere (Preis × 0,3 wie ein neues Glied), nur solange Plätze leer sind; ist kein Platz frei, baut er das Wohnhaus. Er spart nicht gezielt für Bewohner (das blockierte das Sparen für Ketten). Vorher kaufte er Bewohner vorab und gierig – Zeitalter 2 schwankte dann zwischen 28 und 37 min.
- Plattenwerk ab 150 statt 200 gemachten Brettern (Platten fehlten für Zeitalter 2 am längsten).
- Zeitalter-Schwellen ab Z4 angehoben (Z4 480 → 570 Level, Z5–Z9 je +200 bis +250), weil die Gilden viele billige Level bringen (zum Aufstieg in Z4 etwa 180 von 510 Leveln). Z4 kommt in der Sim jetzt nach knapp 8 h statt 5 h 30.
- Tests: Ketten-Raten-Tests setzen Bewohner per `fillWorkplaces(g)` ein (sie prüfen Kettenverhältnisse, nicht Personal). Der Bot-Zeitalter-Test läuft mit Schrittweite 1 wie die Sim (mit 2 s streute er um ±4 min) über 4 h. wood.test vergleicht die Stämme nach Lernen mit `toBeCloseTo(30, 0)`. phase2b prüft `SAVE_VERSION ≥ 8`.
- Oberfläche: Arbeiter im Knotenblatt mit Rechnung „Grundrate × Beruf × Bewohner“; „Grundrate“ enthält alle übrigen Boni (Doktrin, Forschung), damit die drei Faktoren das Ergebnis genau ergeben.
- Zeitalter-2-Ziel angeglichen (nach Phase 4): CLAUDE.md, SPIELDESIGN.md, UMBAU-PLAN.md (Phase 1), Sim und Test verlangten „Zeitalter 2 nach 20–30 min“ und widersprachen der Zielzeit 1→2 von etwa 20 h (Abschnitt 2). Deshalb hielten alle Läufe Z2 unter 30 min. Jetzt gilt nur noch die Untergrenze „nicht vor 20 min“; die Obergrenze im Bot-Test ist gewollt entfernt. Die Stillstand-Prüfung der Sim gilt für die ersten 30 min statt „bis Zeitalter 2“, sonst würde sie mit späterem Z2 die ganzen 20 h messen. Das echte 20-h-Ziel kommt mit Phase 8 (Sperre mit Welle 50).

## Umbau Runde 2 – Phase 4b (Verflechtung, Epoche 1–3)
- Quelle der Wahrheit für Kosten, Hürden, Forschung und Querverbindungen ist `VERFLECHTUNG.md`. Die Tabelle aus Abschnitt 4 liegt als Daten in `src/data/weave.ts` und wird beim Zusammenbau auf die Knoten gelegt (Knoten-Dateien bleiben lesbar, die Verflechtung steht an einer Stelle).
- Kostenleiter: Listen-Einträge („+L4 Nahrung“) bekommen als Menge `ladderShares` (30/40/50 %) × Durchschnitt der Stufe-I-Grundkosten; der Zweit-Rohstoff `second` geht darin auf. Zusätze gelten kumulativ ab ihrem Level und werden zu den Grundkosten addiert (vorher ersetzten sie sie).
- Hürden (`gates`) sperren nur neue Käufe. Level-Hürden gelten auf jeder Stufe (Level 5 von Stufe II braucht dieselbe Hürde), Stufen-Hürden nur für Level 1 der neuen Stufe.
- Bedingung „Bewohner-Fähigkeit“ (`skill`) = irgendein Bewohner hat in diesem Beruf den Anteil erreicht (Fähigkeit 1,0–1,8 als 0–100 %); `'*'` = in irgendeinem Beruf. Geselle 40 %, Meister 60 %.
- Regel 2 („ab Level 4 drei Ketten“) wird bei Level 5 gezählt, und eine „Kette“ ist ein Erzeugnis (mindestens 3 verschiedene Rohstoffe, mindestens 2 Kategorien). Begründung: Level 4 bringt erst den zweiten Zusatz, und schon die Tabelle selbst (Steinlager: Steine, Bretter, Stämme, Quader, Platten) hätte die strengere Lesart verletzt.
- Regel 5 („jedes Gut drei Abnehmer“) zählt Erzeugnisse; Rohstoffe, die nur ein Verarbeiter weiterverarbeitet (Bäume, Kupfer, Zinn, Eisenerz, Gold), gelten als Zwischenstufe.
- Regel 6 (kein Kreis): Ecken sind Ausbaupunkte „Knoten@Stufe.Level“. „Holzfäller Stufe III braucht Holzfällerlager L5, das braucht Holzfäller I L5“ ist so kein Kreis.
- Regel 7 („Verschleiß ≤ 15 %“) nach Abschnitt 8: ein Glied auf Level 5 frisst höchstens 15 % dessen, was der beste Hersteller des Betriebsstoffs auf derselben Stufe macht. Dafür Waffenschmied Kohle 1 je 4 Schwerter statt 1 je 2.
- Verschleiß-Abstand `wearPerMult` 2 (balance.ts): Mit den Werten aus Abschnitt 4 fraßen die Stufe-II-Glieder in der Sim alle Werkzeuge der Bronzezeit; Bronze ↔ Werkzeuge verklemmten sich. Die Verhältnisse zwischen den Gliedern bleiben wie in der Tabelle.
- Abweichungen von der Tabelle: Tragekörbe L5 Steine statt Stoff (Stufe I ist Steinzeit, Stoff kommt erst in der Bronzezeit); Universität L5 Platten statt Bücher (Bücher erst Renaissance); Seilerei-Rezept Stufe II mit Wolle weggelassen (Wolle hat schon genug Abnehmer, ein zweites Rezept bräuchte Engine-Arbeit); Munitionsverschleiß der Türme je Welle weggelassen (Türme haben keinen Produktions-Effekt; kommt mit Phase 7).
- Querverbindungen wachsen mit dem Gesamtlevel (`perTotalLevel`: Stufe II Level 1 = 6. Level), damit sie über die Stufen weiter steigen. Statt Prozent je Ziel gibt es auch Stat-Pushes (Langhaus +1 Bewohnerplatz, Lagerfeuer/Schreiber schneller lernen, Bibliothek Heureka früher, Münzprägung −1 % Kosten bis −5 %).
- Bewohner zahlen weiter Stoff ab dem ersten hergestellten Stoff (wie Phase 4), jetzt 2 statt 3 Stoff je Bewohner (×1,5): Bewohner 20 (Aufstieg in Epoche 3) kostete sonst mehr Stoff, als die Scheune der Bronzezeit fasst – eine harte Wand. Ab dem 10. Bewohner zusätzlich Bretter, ab dem 30. Werkzeuge.
- Welle für den Aufstieg in Epoche 2: `ageWave[2]` = 25 statt 50. Der Bot kommt in der Steinzeit nicht über Welle 29 (Gegner wachsen ×1,15 je Welle). Die Zahl steht nur in balance.ts und wird in Phase 8 (Wellen) neu gesetzt.
- Forschungszeiten der Bronze- und Eisenzeit verlängert (15–45 min) und mit Voraussetzungen aus der Steinzeit verkettet; Ring-4-Forschungen (Hochofenbau, Bankwesen, Damaszener Stahl) sind Platzhalter mit Schlüsselwirkung, damit die Stufe-III-Hürden auf echte Forschungen zeigen.
- Zielzeit Epoche 2 (etwa 20 h) wird noch nicht erreicht: Die Sim braucht 3 h 44 min. Steilere Kosten (×2,4 / ×2,8 statt ×2,0) brachten nur 6,5–7 h und mehr Wartezeit in der Steinzeit, und Abschnitt 8 legt ×2,0/×2,2 fest. 20 h brauchen mehr Inhalt in Epoche 1 (Phasen 5–8), nicht mehr Warten – darum bleiben die Werte aus Abschnitt 8.
- Stillstand in der Sim: gemessen wird jetzt „nichts bezahlbar“ (echter Stillstand), nicht „der Bot hat nichts gekauft“ – der Bot spart gezielt für Hürden und Aufstieg, das ist kein Stillstand für einen Spieler. Die alte Zahl steht weiter als Info daneben.
- Bot: erkennt Hürden (startet die Forschung, levelt den Hürden-Knoten, kauft fehlende Bewohner, baut das Lager, wenn ein Bewohner mehr kostet als hineinpasst), levelt den Hersteller des Rohstoffs, der die meisten Käufe blockiert, drosselt Verschleiß-Glieder bei knappen Werkzeugen und pausiert Verbraucher, wenn nur noch Rohstoffe für den Aufstieg fehlen. In der Steinzeit kauft er neue Kettenglieder vor allem anderen (erste Platten 26 statt 58 min).
- Spielstand v10: Die Migration ändert nichts an den Knoten (gekaufte Level bleiben, auch wenn ihre Hürde fehlt), sie schreibt nur einen Hinweis in die Chronik.
- Tests angepasst: Bot-Zeitalter-Test läuft 17 h (Z2 nach mehr als 2 h, Z3 mehr als dreimal so spät); Bronze-Test rechnet den Brennholz-Verschleiß aus `wearPerMult`; Phase-4-Test erwartet SAVE_VERSION ≥ 9.
- Pause und Bewohner: Die Automatik gibt Bewohner auf pausierten Gliedern frei (auf pausierten Gliedern arbeiten und lernen sie nicht), selbst eingeteilte bleiben, weil der Spieler das so gewollt hat. Beim Weiterlaufen werden die Plätze wie alle leeren Plätze besetzt (freie Bewohner oder Überschuss vom Lieferanten); es gibt kein Gedächtnis, wer vorher dort war. So braucht es kein neues Feld im Spielstand.

## Prototyp 3D-Karte
- Three.js statt einer Spiel-Engine: kostenlos (MIT), läuft im Browser, passt zu Vite/TypeScript; nur die Seite `karte.html` lädt es, das Spiel bleibt so klein wie bisher.
- Eigene Seite statt Teil der App: Die Karte ist ein Modul, das den Spielstand nur liest (Abschnitt 17: „ohne die Skilltree-Logik umzubauen“).
- Türme sind im Spiel noch Typen mit Level (einzelne Türme erst Phase 7). Bis dahin: So viele innere Turmplätze bebaut, wie Turm-Level gekauft sind.
- Mittlere Mauer und äußere Mauer haben noch keinen Knoten; sie erscheinen nur in der Vorschau (Zeitalter 3 bzw. 6).
- Wellen kommen auf der Karte immer von Süden; dort liegen Tor und Turm 1.
- Modelle aus Grundformen statt gekaufter Dateien, damit der Prototyp nichts kostet; `buildModel` ist die eine Stelle, an der später glTF-Modelle eingehängt werden.


## Überarbeitung des Umbau-Plans (04.12.2026, Wunsch des Spielers)
- Keine Zielzeiten mehr: Das Spiel dauert, so lange es dauert. Einzige Zeitregel: keine langen Stillstände (erste 30 min höchstens 2–3 min, danach höchstens 5 min). Die Sim zeigt Zeiten nur noch zur Information; geprüft (✓/✗) wird nur der Stillstand. Der Bot-Test in `tests/chains.test.ts` bleibt als Untergrenze (Zeitalter 2 nicht zu schnell), weil er unbeabsichtigte Abkürzungen findet.
- Freie Entscheidungen und unterschiedliche Spiele als Leitlinie für jede Phase. Umsetzung regelbasiert in den Daten (Bedingungen, Effekte, gespeicherter Zufall), keine KI zur Laufzeit: Das Spiel rechnet nur die aktuelle Lage aus, nicht alle Szenarien vorab. Die Sim prüft mit zwei unterschiedlich gewichteten Bots, dass mehrere Wege spielbar sind.
- Neue Phase 4c „Werkzeuge als einzelne Güter“ (Hammer aus Stamm, Stein und Seilen; Säge aus Eisen und Holz; Verschleiß je Werkzeug) vor Phase 5, weil Verschleiß aus 4b schon auf „Werkzeuge“ läuft und Militär/Held darauf aufbauen.
- Phase 9 geteilt in 9a (Systeme, Keystones, Vorbereitung Herausforderungen) und 9b (Epochen 4–9), weil sie allein zu groß war.
- Neue Phasen 11–14: Aufgaben und Herausforderungen, Online-Spielstand, Prolog/Tutorial, App. Online und App brauchen vorher Entscheidungen des Spielers (Dienst, Kosten, Entwicklerkonten).
- Service Worker: Die Startseite kommt jetzt zuerst aus dem Netz (mit 3 s Frist, sonst aus dem Cache). Vorher kam sie immer aus dem Cache, darum blieb die installierte App auf dem Handy auf einer alten Version hängen.

## Umbau Runde 2 – Phase 4c (Werkzeuge als einzelne Güter)
- Zwölf Werkzeuge, je vier pro Epoche: Steinhammer, Steinaxt, Grabstock, Schaber (Werkbank, Beruf Werkzeugmacher, neu) · Bronzemeißel, Sichel, Schere, Blasebalg (Gießerei) · Säge, Spitzhacke, Zange & Amboss, Pflug (Zeugschmiede, neu, Beruf Schmied). „Zange & Amboss“ ist ein Werkzeug, weil Zange ohne Amboss nichts taugt. Die Zeugschmiede heißt nicht „Schmiede“, weil so schon das Militärgebäude heißt.
- Rezepte: Steinhammer 1 Stamm + 1 Stein + 2 Seile, Steinaxt 1 Stamm + 2 Steine + 1 Seil, Grabstock 2 Stämme, Schaber 2 Steine; Meißel und Sichel 1 Bronze + 1 Stamm, Schere 2 Bronze, Blasebalg 2 Leder + 1 Bronze (Düse); Säge 1 Eisen + 1 Brett, Spitzhacke 1 Eisen + 1 Stamm, Zange & Amboss 2 Eisen + 1 Kohle, Pflug 1 Eisen + 2 Bretter. Der Blasebalg kommt aus der Gießerei (nicht der Werkbank), weil er erst in der Bronzezeit gebraucht wird und eine Bronzedüse hat.
- Eigene Kategorie „Werkzeuge“ im Reich Rohstoffe (Ring 1, erscheint mit der Seilerei) und eigenes Lager „Werkzeugkammer“ (Grundplatz 30 je Werkzeug). Vorher lagen Werkzeuge im Metalllager, das es in der Steinzeit noch nicht gibt.
- Mehrere Rezepte je Glied: Ein Glied mit mehreren Umwandlungen stellt immer nur eine her (alle mit gleicher Rate, Prüfung in `validate`). Gewählt im Blatt (`NodeState.recipe`) oder Automatik. Die Automatik nimmt das Werkzeug, das am weitesten unter seinem Bedarf liegt (max(30, größte nächste Kosten sichtbarer Knoten) + Verschleiß für 5 min), und wartet, wenn alles darüber liegt („Vorrat reicht“). Ohne diese Grenze drehte die Zeugschmiede in der Sim das ganze Eisen zu Sägen für eine riesige Werkzeugkammer (57 min Stillstand in der Eisenzeit).
- Werkzeugwahl beim Verschleiß: Jeder Werkzeug-Verschleiß hat ein billiges Grundwerkzeug und ein bis zwei bessere (`wear.alts`), die dreimal so lange halten und +20–40 % Leistung geben, solange sie da sind. Gewählt im Blatt (`NodeState.tool`); Automatik = das beste Werkzeug, von dem mindestens ein ganzes Stück da ist (ein Rest von 0,3 Sägen machte das Glied sonst stumpf). Ein selbst gewähltes Werkzeug, das fehlt, wird nicht still ersetzt: dann 50 %.
- Steinwerkzeuge verschleißen schon ab Stufe I Level 4 (`wear.fromLevel`), damit die Werkbank in der Steinzeit eine Aufgabe hat; die ersten 30 min bleiben unberührt. Bronze- und Eisenwerkzeuge ab Stufe II wie bisher; Eisenmine ab Stufe I (Bronzemeißel), Rennofen ab Level 3 (Blasebalg).
- Neue Verschleiß-Glieder: Sammler (Grabstock/Sichel), Schafhirte (Schere), Gießerei (Blasebalg), Rennofen (Blasebalg). Jäger (Pfeile), Fischer (Seile), Schmelze (Brennholz) und Waffenschmied (Kohle) bleiben bei ihrem Betriebsstoff – ein Glied hat höchstens einen Verschleiß.
- Kosten: Jeder frühere „Werkzeuge“-Eintrag wurde durch das passende Werkzeug ersetzt (z. B. Holzfäller II Steinaxt, Steinmetz II Bronzemeißel, Goldmine Spitzhacke, Schmiede Zange & Amboss, Aufstieg in die Eisenzeit 20 Meißel + 20 Sicheln). Hürden „Werkzeuge im Lager“: Sägewerk III braucht 10 Sägen, Steinbruch II 10 Bronzemeißel.
- „Werkzeuge“ bleibt als Sammelzähler: Ressourcen mit `group: 'tools'` zählen zusätzlich unter `made:tools` / `worn:tools` (Heureka Metallurgie, Eisenpflug, Ziel „40 Werkzeuge“). Bronzeguss gibt statt „+10 % Werkzeuge“ jetzt +10 % auf die Gießerei.
- Regel-Test 5 („drei Abnehmer“) zählt jetzt alle Werkzeuge eines Verschleißes (auch die besseren), Pflug dazu als Kosten von Feld III und Viehweide III.
- Bewohner: Zusatzkosten haben ein eigenes, flacheres Wachstum ab ihrer Schwelle (`extraCost.growth`): Stoff 3 × 1,25^(n − 2) statt 2 × 1,5^(n − 1), Steinhammer ab dem 30. ebenso. Vorher kostete Bewohner 20 fast 3 000 Stoff (über eine Stunde der ganzen Weberei) – das war die Hauptursache der Stillstände in der Bronzezeit (bis 33 min); Bewohner 30 hätte über 250 000 Steinhämmer gekostet.
- Wolle 10 → 14/min, Weberei 4 → 5,5 Gänge/min: Stoff blockierte in der Bronzezeit 40–53 Käufe, die Weberei war auf Stufe I ausgereizt. Die 120-%-Kettenregel bleibt erfüllt.
- Bot: spart für die Bewohner-Hürde (ihr knapper Rohstoff wird nicht anderswo ausgegeben), pausiert Hersteller mit mehreren Rezepten, deren Lager mindestens halb voll sind, wenn sie Knappes verbrauchen, prüft „stellt etwas Fehlendes her“ über alle Rezepte (sonst pausierte er die Zeugschmiede, obwohl die Spitzhacke für die Goldmine fehlte) und drosselt kein Glied wegen Werkzeugmangel, wenn ein anderes Werkzeug da ist. Neue Bot-Option `tools: 'cheap'` (immer das billige Werkzeug) für den Vergleich in der Sim.
- Bot-Test in `tests/chains.test.ts`: Statt „Eisenzeit nach dem Dreifachen der Steinzeit“ jetzt „Bronzezeit länger als 2 h“ (Lauf 10 statt 17 h). Begründung: Die lange Bronzezeit kam vor allem aus Stillständen (Stoff für Bewohner 18–20), die die Stillstand-Regel verbietet; Zielzeiten gibt es nicht mehr. Die Untergrenze für Zeitalter 2 (über 2 h) bleibt.
- Weitere angepasste Tests: Holz-Engpass-Test bekommt Steinäxte (sonst 50 % ab Level 4 und kein Engpass), Weberei-Test rechnet mit 5,5 Stoff/min, Sockel-Test prüft „Steinhammer“ statt „Werkzeuge“, Phase-4-Test rechnet den Stoff mit dem eigenen Wachstum, Phase-4b-Ladetest erwartet SAVE_VERSION ≥ 10.
- Spielstand v11: Der alte Vorrat „Werkzeuge“ wird gleichmäßig (aufgerundet) auf die Werkzeuge der aktuellen Epoche verteilt (ab Epoche 4 auf die der Eisenzeit). Wer schon eine Gießerei hatte, bekommt eine Werkbank (Level 1) dazu, damit die Steinwerkzeuge für Kosten und Verschleiß nicht fehlen.

## Umbau Runde 2 – Phase 5 (Militär-Umbau)
- Soldaten werden ausgebildet (`src/engine/army.ts`, Spielstand `army`): bestellen kostet sofort, ausgebildet wird je Gebäude einer nach dem anderen (Kaserne, Schießhaus, Stall, Werkstatt parallel). Eine Warteschlange für alle, Abbrechen erstattet voll. Ausbildungszeit Keulenkrieger 20 s bis Ritter 70 s, danach wachsend; Gebäude-Level machen schneller (+10 % je Level).
- Truppgröße kommt nur noch aus der Ausbildung. Die Einheiten-Knoten (`u_<id>`, Knopf „Drillen“) schalten mit Level 1 die Ausbildung frei und geben je Level +10 % Angriff, Verteidigung und Leben; die Einzelknoten Angriff/Verteidigung/Leben/Tempo bleiben.
- Plätze: Jedes Militärgebäude hat Plätze für Soldaten + Bestellte (Kaserne und Schießhaus 4 je Level, Stall 3, Werkstatt 2; × 2,5 je Stufe). Ohne Grenze wäre Nahrung die einzige Grenze und die Gebäude-Level hätten keinen Zweck. Statt +10 % Angriff je Level geben die Gebäude jetzt Plätze, Tempo und +5 % Angriff.
- Kosten je Soldat in `src/data/combat.ts`: Bronzezeit nur Nahrung (Keulenkrieger 15, Schleuderer 12), ab der Eisenzeit Nahrung + Stoff (Speerträger 25 + 2), Bogenschützen dazu Pfeile, Späher Leder. Ab der Renaissance grob wachsend (×1,8 je Zeitalter), Ausrüstung dann aus den Zeitalter-Rohstoffen.
- Echte Wahl „einfach oder ausgerüstet“ je Bestellung: Ausgerüstete kosten zusätzlich Ausrüstung aus Phase 3 (Rüstungen, Schwerter, Bögen, Pfeile, Spitzen), brauchen ×1,5 Zeit, haben Angriff ×1,5, Verteidigung ×1,6, Leben ×1,4 und fallen seltener (×0,6). Werte in `balance.army`.
- Kein Unterhalt. Soldaten können fallen: Nach jeder Welle stirbt `deathShare` (50 %) des verlorenen Lebens-Anteils der Armee, Bruchteile werden aufgehoben (kein Zufall, damit Vorschau und Tests stabil sind). Nachschub (Aus / Einfach / Ausgerüstet je Einheit) bestellt Gefallene nach, sobald bezahlbar und Platz ist.
- Krankenhaus: Der Feldscher rettet +5 % je Level der Soldaten, die sonst fallen würden (höchstens 50 %), und Verwundete (auch die Miliz) heilen wie bisher schneller. Die Bürgerwehr verlangt für Level 5 eine Heilerhütte auf Level 2 und stärkt das Krankenhaus (Querverbindung).
- Miliz: neuer Knoten „Bürgerwehr“ (Kategorie Miliz im Militär-Reich, mit der Kaserne, also ab der Bronzezeit statt erst ab Epoche 4 wie in B.5 – sonst wäre die Wahl „Miliz oder Berufssoldaten“ in den ersten 200 Stunden nicht spielbar). 2 Plätze je Level (× Stufe, neues Feld `slotsPerLevel`), Beruf Milizionär/Milizionärin. Wer dort eingeteilt ist, arbeitet nicht in einer Kette, kämpft aber ohne Kosten mit. Werte je Kopf 2,5 Angriff / 1,5 Verteidigung / 28 Leben × 2,2 je Zeitalter ab der Bronzezeit × Fähigkeit.
- Die Miliz lernt vor allem im Kampf: 3 min Erfahrung je mitgekämpfter Welle, beim Üben nur 20 % (neues Feld `ProfessionDef.learn`). Sie wird verwundet statt getötet (Anteil wie der Lebensverlust der Armee), Verwundete kämpfen nicht.
- „Schießstand“ heißt jetzt „Schießhaus“. Die Kennung `b_range` bleibt, damit nichts umgeschrieben werden muss; nur Name und Texte ändern sich.
- Verflechtung: Bürgerwehr und die Drill-Knoten der Epochen 2–3 (Keulenkrieger, Schleuderer, Speerträger, Bogenschützen, Späher) stehen in `weave.ts` mit eigener Leiter aus ihrer Ausrüstung, Hürde für Level 5 (ihr Gebäude, Bogenbauer bzw. Heilerhütte) und Stufe II (Taktik, Bogenschießen, Viehzucht). Querverbindungen: Keulenkrieger → Mauer, Bogenschützen → Bogenturm, Bürgerwehr → Krankenhaus. Als Verschleiß zählt beim Militär die Ausrüstung gefallener Soldaten (sie ist weg).
- Probelauf der Welle: Der Zwischenspeicher berücksichtigt jetzt Soldaten und Miliz, sonst zeigte er nach dem Ausbilden die alte Prognose.
- Spielstand v12: Alte Trupps (Größe aus den Leveln: 2 × (1 + 0,5 × (Level − 1)) × 3,5^(Stufe − 1)) werden ausgebildete, ausgerüstete Soldaten; die Level bleiben und zählen als Drill. Damit ist kein alter Stand schwächer (Test). Wer schon über den neuen Plätzen liegt, behält alle, kann aber erst nach Verlusten nachbilden.
- Bot: neue Option `army: 'pro' | 'militia'`. „pro“ (Standard) bildet die stärkste verfügbare Einheit ausgerüstet aus und lässt die Bürgerwehr leer; „militia“ stellt ein Viertel der Bewohner in die Bürgerwehr und bildet die billigste Einheit einfach aus. Beide bilden nur aus Überschuss aus (Kosten ≤ 40 % des Vorrats). Die Sim vergleicht beide über 12 h.
- Angepasste Tests: `tests/military.test.ts` setzt die Truppgröße jetzt über `state.army` (statt über Level) und rechnet den Drill-Bonus mit ein; `tests/phase4.test.ts` erwartet die Miliz in Epoche 2; `tests/phase4c.test.ts` erwartet SAVE_VERSION ≥ 11.

## Runde 3 – Phase 0 (Design zusammenführen, 04.12.2026)

### Aus UMBAU-PLAN Abschnitt 2 (übernommen)
- 10 Epochen wie in den Dokumenten: Steinzeit → Urzeit + Jungsteinzeit, Eisenzeit und Antike werden „Eisenzeit (Antike)“, Epoche 10 „Zeitalter der Magie und des Glaubens“; Karte und Bäume bekommen 10 Ringe (Spieler, 2.1).
- Nahrung als Mischform: Sorten sind echte Güter mit Verderb und Nährwert, alles mit „Nahrung“ zieht aus der Summe, Verbrauch zuerst, was am schnellsten verdirbt (Spieler, 2.1/2.2).
- Bestehendes behalten und auf die Epochen verteilen, Neues aus den Produktionsketten ergänzen, Doppeltes zusammenlegen (Spieler, 2.1/2.3).
- Ein Schnitt bei den Spielständen mit Phase 1: neues Spiel, alter Stand wird nicht migriert, „Erst sichern“ bleibt; danach wieder Migrationen (Spieler, 2.1).
- Kein Unterhalt pro Bewohner; nur Soldaten verbrauchen laufend Nahrung, und nur während Wellen; „pro Haus“ als nächster Hebel vorbereitet – Unterhalt für alle wurde in Runde 2 verworfen, DE nennt „nur Soldaten“ als Alternative (2.2).
- Bestimmte Rezepte und Einheiten dürfen bestimmte Sorten verlangen (Pökelei Fleisch, Soldaten ab Epoche 4 Brot, Reiter Hafer); die Leiste zeigt nur die Summe (2.2).
- Zuordnung der bestehenden Inhalte nach Tabelle 2.3 (Holzfäller, Sammler, Jäger Urzeit; Förster, Fischer, Feld, Sägewerk, Steinbruch, Steinmetz, Köhlerei, Gerberei Jungsteinzeit; Plattenwerk, Bronze, Weide Bronzezeit; Eisen, Gold, Münzen, Marmor Eisenzeit), feste Fassung in `SPIELDESIGN.md` 23 (2.3).
- Puffer je Produktionsgebäude: Eingang und Ausgang je 15 % der Lagergrenze; voller Ausgang stoppt, ab Epoche 4 auch wegen nicht abgenommener Nebenprodukte (Spieler, 2.4).
- Logistik: bis Epoche 3 Multiplikator ab 100 %, ab Epoche 4 Träger; neue Gebäude ohne Träger 70 %, ältere bleiben 100 % (2.4).
- Offline: höchstens 8 h, Urzeit 15 %, je Epoche +5 % bis 50 %, nach 2 h nur noch die Hälfte – DE und PK sagen „bremsen“ (2.4).
- Wellenziele 20/60/120/200/300/420/560/720/900, Wachstum je Welle deutlich flacher und getrennt vom Sprung je Epoche; mindestens ein neuer Gegnertyp je Epoche, in Epoche 10 mindestens 10, je Welle nur eine Auswahl (Spieler, 2.4).
- Verschleiß ohne Werkzeug 25 % statt 50 % (PK, 2.4).
- Bewohner-Fähigkeit wird Level 1–5 je Tätigkeit; Gilden-Level bleiben als Skilltree-Ebene (2.4).
- Gebäude ohne Bewohner laufen mit 15 % (Spanne 10–20 %), die drei Urzeit-Starttätigkeiten mit 50 % (Spieler, 2.4).
- Die neue Epochen-Zählung macht Phase 1 vollständig (Ringe, Kosten, Aufstieg, Stufen-Sperren, Offline, Doktrinen, Karte, Sim), auch wenn Inhalte fehlen (2.4).
- Aufstieg braucht drei Bedingungen: Wellenziel + Tribut + Epochen-Meilenstein nach Tabelle 2.5; bis eine Phase das System einer Epoche baut, gilt dort nur Welle + Tribut (Spieler, 2.5).
- Epoche 10: göttliche Magie (Gott, Mana + Glaubenspunkte, Engel), satanische Magie (Satan, Mana + Verfall, Pakte, Verderbnis, Dämonen), Anti-Magie (Bann) als neutrale Seite; Verderbnis gegen Reinigung als Gleichgewicht; Kathedralturm/Höllenschlund; letzte Wunder Himmelspforte/Höllentor (Spieler, 2.6).
- Fünf Meisterberufe nur für Wurzel-Bewohner, je eine Stelle: Sammler → Erzmagier oder Hohepriester, Jäger → Bestienbändiger oder Hexenmeister, Holzfäller → Druide (Spieler, 2.6).

### Eigene Entscheidungen dieser Phase
- „Stämme“ heißt künftig „Holz“ (ein Gut), „Kohle“ heißt „Holzkohle“, „Kupfer/Zinn“ werden „Kupfererz/Zinnerz“, „Eisen“ wird „Eisenbarren“ – die IDs bleiben, damit nur Namen und Rezepte wechseln. Steinkohle wird in Epoche 6 ein eigenes Gut.
- Hohepriester-Weg: neuer Priesterzweig der Wissens-Linie Mönch → Prediger (6) → Pfarrer (7) → Seelsorger (8) → Theologe (9) → Hohepriester – PK hatte keinen passenden Endberuf; Theologe auch aus Professor erreichbar, damit Wege sich treffen.
- [Abgelöst in Phase 0b: Hexenmeister kommt aus dem Parapsychologen, Datenanalyst aus dem Professor] Hexenmeister als zusätzlicher Nachfolger des Datenanalysten (Schamanen-Linie: … Spiritist → Psychologe → Datenanalyst) – das ist der einzige Epoche-9-Beruf, der nur aus der Schamanen-Linie kommt.
- Doktrin beim Aufstieg in Epoche 10 ist die Weihe (Kirche / Unterwelt / Gleichgewicht des Banns) – verbindet die Keystone-artige Wahl aus 2.6 mit dem bestehenden Doktrin-System, statt ein drittes System zu bauen.
- Doktrin-Sätze: Aufstieg in 2 = heutiger Bronzezeit-Satz, in 3 = heutiger Eisenzeit-Satz, 4–9 = heutige Antike … Zukunft – kein Satz geht verloren.
- Wellen-Wachstum als Startwert g ≈ 1,03 je Welle seit Epochenbeginn plus eigener Sprung je Epoche – mit ×1,15 wären 900 Wellen unspielbar.
- Die Welle des Wellenziels ist immer eine Epochen-Boss-Welle – macht das Ziel spürbar.
- Neue Gegnertypen je Epoche als Vorschlagsliste (E1 Plünderer, Steinwerfer, Wolfsrudel … E10 zwölf magische Typen inkl. Sukkubus und Skelettkrieger) – AS nennt Klassen und Eigenschaften, aber nicht je Epoche einen Namen.
- Tribut-Mengen als Startwerte (z. B. 1 → 2: 150 Fleisch, 300 Holz, 20 Steinwerkzeuge) – PK nennt nur die Güter.
- Held-Ultimates nach neuer Zählung an Welle 60, 200, 420 statt 50/100/150 – fallen auf Wellenziele.
- Kaserne, Schießhaus, Bürgerwehr, Keulenkrieger und Schleuderer in die Urzeit (spät, nach der Palisade) – AS B.3 und PK Anhang B sehen Urzeit-Einheiten vor; Speerträger in die Jungsteinzeit.
- Stall in Epoche 3 (Streitwagen, AS), Späher-Einheit wird Streitwagen; Führung des Helden in Epoche 2 statt 3, damit der Held früh wächst.
- Hochofen und Hochofenbau nach Epoche 6, Kohlenzeche nach 6, Sandgrube nach 6 [Sandgrube in Phase 0b auf 5 vorgezogen] – folgt PK (Gusseisen, Steinkohle und Sand erst in der Renaissance), Abweichung von der Grundregel „Ring 3/4 → 4“.
- Windmühle nach Epoche 5 (Windkraft laut PK), Lagerhaus nach 2, Heilerhütte/Krankenhaus nach 2 (Beruf Heiler), Pech-Falle nach 2 (Teer aus der Köhlerei).
- Legierungen und Viehzucht in Epoche 3 statt 4 – PK führt Legierung 3 : 1 und Ochsen in der Bronzezeit ein.
- Rüstmacher/Lederrüstung in Epoche 2 – Leder kommt dort aus der Gerberei, AS hat „Krieger mit Lederschild“ in Epoche 2.
- Viehweide liefert Fleisch + Fell statt Leder direkt – Leder soll nur aus der Gerberei kommen (Kette Fell → Leder).
- Leim von Epoche 5 auf 3 vorgezogen (Leimsiederei, Knochen + Wasser + Holzkohle) – Plan 2.3 verlangt Leim für das Plattenwerk in der Bronzezeit.
- Pfeilspitzen aus Feuerstein statt Stein, Spitzenmacher geht im Werkplatz auf; Werkbank heißt „Werkplatz“ (PK).
- Steinaxt und Schaber brauchen Feuerstein, Steinhammer und Grabstock nicht – so bleibt die PK-Knappheit „Werkzeug oder Speer“ spürbar, ohne alle vier Werkzeuge zu blockieren.
- Wald-Knoten: Bäume wachsen langsam von selbst (2/min), Holzfäller fällt (1 Baum → 4 Holz + 1 Rinde); Jäger und Sammler werden langsamer, wenn der Wald schrumpft – gibt Rinde und Wald in der Urzeit mehrere Abnehmer.
- Ergänzte Urzeit-Abnehmer: Rinde (Bast → Faser, Rindendach, Holzfäller L3), Fell (Decken, Fellumhang, Held-Rüstung), Knochen (Knochenkeule, Knochennadel), Beeren (Köder für Fallen, Lagerfeuer L2), Fasern (Tragenetz, Schlingen) – jedes Gut braucht 3 Abnehmer in seiner Epoche.
- Ergänzte Jungsteinzeit-Inhalte: Pferch (Ziegen, Viehhalter) und Ahnenfeuer (Wissen, Schamane), damit beide Epoche-2-Berufe aus PK eine Tätigkeit haben; Asche düngt das Feld; Teer für Palisade und Boot.
- Fischer ist kein eigener Beruf mehr (Tätigkeit der Jäger-Linie), Werkzeugmacher und Händler entfallen (Werkplatz-Tätigkeit bzw. Schmied) – der PK-Berufsbaum kennt sie nicht.
- „Universität“ (heutiger Wissens-Knoten, Epoche 4) heißt „Lyzeum“, „Schulen“ (Kultur) heißt „Volksbildung“ – die Namen Universität (Epoche 9) und Schule (Epoche 7) sind in PK belegt.
- [Abgelöst in Phase 0b: Trebuchet-Turm bleibt, Langbögen werden Upgrade des Bogenturms] Trebuchet-Turm wird abgelöst (Tribok ist laut AS eine Belagerungseinheit); sein Platz wird Bogenschützenturm mit Langbögen (PK Epoche 5).
- Erzkunde und Metallurgie bleiben Schlüssel für Kupfer- bzw. Eisenmine statt Aufstiegsbedingung – der Aufstieg prüft nur noch die drei Bedingungen.
- Umrechnung der Kostenleitern auf „Level n = n Ressourcen“: Bau → L1 (nur eine Ressource), +L2 → L2, neue dritte Ressource für L3, +L4 → L4, +L5 → L5; Zusatzmengen 30/35/40/50 % – so bleibt die thematische Arbeit aus Runde 2 erhalten.
- „Jede Minute etwas Neues“ wird ab Phase 1 als Sim-Messgröße geführt; das Drehbuch der Urzeit in `SPIELDESIGN.md` 20 ist ein Startvorschlag.

## Runde 3 – Phase 0b (Antworten und Rezepte Epoche 5–10, 04.12.2026)

### Vom Spieler entschieden (Antworten auf die offenen Fragen aus Phase 0, UMBAU-PLAN 2.7)
- Kaserne, Schießhaus, Keulenkrieger und Schleuderer bleiben spät in der Urzeit.
- Priesterzweig Mönch → Prediger → Pfarrer → Seelsorger → Theologe → Hohepriester bleibt.
- Psychologe (8) → **Parapsychologe** (9, neu) → Hexenmeister; der Psychologe führt nicht mehr zum Datenanalysten („passt mal gar nicht“).
- Datenanalyst bleibt in Epoche 9 und kommt aus dem Professor; KI-Forscher und KI-Aufseher kommen nur noch aus dem Professor.
- Tribut-Mengen und Gegnertypen je Epoche aus Phase 0 gelten als Startwerte.
- Neue Namen (Holz, Holzkohle, Werkplatz, Lyzeum, Volksbildung) bestätigt.
- Wald in der Urzeit: schrumpft wie geplant, bremst Jäger und Sammler aber höchstens um 25 %; ab Epoche 2 volle Wirkung.
- Weihe (Doktrin von Epoche 10) ist fest bis zum Prestige.
- Trebuchet-Turm bleibt (Epoche 5), weil es den Bogenturm schon gibt; Langbögen werden ein Upgrade des Bogenturms.

### Eigene Entscheidungen dieser Phase
- Parapsychologe wird auch Vorberuf von Schattenhexer und Hellseher (vorher Datenanalyst) – beide gehören zur spirituellen Linie und hätten sonst keinen Vorberuf mehr.
- Datenanalyst führt in Epoche 10 zu Weiser und Runenmeister – Daten werden in der Akademie zu Weisheit, Runen sind „Code der Magie“; so hat der Beruf zwei Nachfolger.
- Trebuchet-Turm: Wucht, Fläche, große Reichweite, stark gegen Belagerung und dichte Gruppen, schwach gegen schnelle Gegner; Munition laufend Quader – passt zwischen Pechnase (Feuer) und Kanonenturm (Explosion).
- Sandgrube auf Epoche 5 vorgezogen – der Mörtel für die Burg (PK Epoche 5) braucht Sand; Glas bleibt in Epoche 6.
- „Quaderstein“ (PK) ist das bestehende Gut Quader, ab Epoche 5 aus 2 statt 3 Steinen mit Stahlwerkzeug – vermeidet zwei fast gleiche Güter.
- „Tuch“ ist gewalkter Stoff (Walkmühle: 2 Stoff + 1 Wasser) – Stoff aus Epoche 3 bleibt Vorstufe, PK nennt die Walkmühle in 0.2a.
- Mist ist Nebenprodukt von Gestüt und Stall schon ab Epoche 5 (Düngung, Gerberei-Beize, Lehmputz) – ab Epoche 4 blockieren Nebenprodukte, PK braucht Mist ab Epoche 6 für Salpeter.
- PK-Begriffe ohne Rezept ergänzt: Kalk (Kalkofen), Kies (Steinbrecher), Farbpflanzen (Färbergarten), Eisenbeschläge = Eisenbarren, Kohlenstoff = Koks, Treibstoff = Raketentreibstoff, Motor = Verbrennungsmotor.
- Neue Güter für Berufe ohne Tätigkeit in PK: Pergament und Skriptorium (Mönch), Arznei (Apotheker), Fass (Vorratsmeister), Glocke (Großguss-Teamjob), Pech (Pechnase), Bier (Brauer), Kutsche (Kutscher), Medikamente (Pharmazeut), Sternwarte (Okkultist) – PK nennt die Berufe, aber keine Produkte.
- Waffen und Rüstungen für AS-Einheiten ergänzt: Armbrust, Pike (5), Hellebarde, Kürass, Kanonenkugeln (6), Granaten, Schwefelsäure für den Rüstungsbrecher (7), Panzer (8), Exo-Anzug (9).
- Gas, Teer, Diesel und Bitumen haben schon in ihrer Epoche drei Abnehmer (z. B. Gas: Laternen, Kessel, Beobachtungsballon) – sonst blockieren Kokerei und Raffinerie.
- Schrott und verdorbene Nahrung blockieren nichts (sie entstehen nicht an einem Gebäude-Ausgang) und dürfen bis zu ihrer Verwertung verfallen.
- Epoche 10: Segen (Glaubenspunkte + Mana) als Gut der göttlichen Seite, Engel und Dämonen als Rezept-Einheiten; Magie-Forschungen kosten Weisheit statt Bücher – setzt Plan 2.6 in Güter um.
## Runde 3, Phase 1 (Gerüst)

- Rezept-Engine: Rezepte werden aus den bisherigen `produce`/`convert`-Effekten abgeleitet (`src/engine/recipes.ts`, `content.recipes`) statt jede Kette neu zu schreiben – alle Ketten laufen über dieselbe Engine, die Daten bleiben an einer Stelle; Phase 2 ff. schreibt Rezepte direkt.
- Puffer: Eingangspuffer füllt sich mit Zeitkonstante 20 s (nicht sofort), damit ein neues Gebäude nicht auf einen Schlag das Lager leerzieht; Güter ohne Lagergrenze bekommen 10 s Produktion als Puffer. Überlauf von Nebenprodukten wird verworfen (Nebenprodukt darf das Hauptprodukt nie blockieren, bis Phase 6 „blockiert ab Epoche“ einführt).
- Tests, die Güter im Lager zählten, zählen jetzt Lager + Puffer (`g.buffered`) – die Rechnung der Kette ist dieselbe, nur ein Teil liegt im Gebäude.
- Nebenprodukte der Weide (Fleisch/Eier/Milch als Nahrung) sind echte Rezept-Ausgaben; `byproductBlockAge` 4 steht in balance.ts, wirkt erst ab Phase 6.
- Epochen-Zuordnung: Förster und Seilerei bleiben bis Phase 2 in der Urzeit (Startknoten bzw. einzige Seil-Quelle); Sägewerk, Steinbruch, Steinmetz, Fischer, Feld, Köhlerei, Lagerhaus, Heilerhütte → Jungsteinzeit; Plattenwerk, Pfeil- und Bogenmacher, Schreiber, Bibliothek, Ochsenkarren, Weide, Bronze, Stall → Bronzezeit; Eisen, Gold, Universität, Schmiede, Waffen- und Zeugschmied → Eisenzeit; Hochofen und Kohlenzeche → Renaissance; Windmühle → Mittelalter (Windkraft laut PK).
- Die Köhlerei zieht aus der Eisen-Kette in die Holz-Kette (nach dem Holzfäller), weil Holzkohle laut PK ab Epoche 2 gebraucht wird; der Rennofen erscheint jetzt nach 10 Eisenerz statt nach 5 Kohle.
- Knoten mit eigener Epoche (`ring`) erscheinen erst in dieser Epoche, auch in einer früheren Kategorie (vorher galt nur der Kategorie-Ring); davor stehen sie als „???“ mit Epochen-Hinweis.
- Kaserne und Schießhaus kommen spät in der Urzeit (nach der Palisade Level 2), Keulenkrieger, Schleuderer und Bürgerwehr in Epoche 1, Speerträger in Epoche 2 (AS B.3). Speerträger kosten Holz statt Stoff (Seile hätte der Miliz-Bot mit vielen Gefallenen aufgebraucht – Stillstand bei allen Ausbauten) und tragen Spitzen statt Rüstung, bis Phase 2/3 Leder und Stoff früher bringen.
- Urzeit-Kosten, die Bretter/Platten brauchten (Jäger, Lager, Stapeln, Pfade, Langhaus, Holzfällerlager, Mauerteile, Fallen, Kriegsrat), kosten jetzt Stämme, Steine oder Seile – Bretter gibt es erst in der Jungsteinzeit.
- Schilf erscheint mit dem Steinsammler (vorher mit dem Sägewerk), Gelehrsamkeit mit der Werkbank (vorher Steinmetz), Wirtschaft mit dem Holzlager (vorher erstes Brett), Gebäude nach 150 Stämmen (vorher 50 Bretter), die erste Welle nach 60 Stämmen (vorher 15 Bretter).
- Aufstieg: Jungsteinzeit braucht Welle 10, Langhaus L2, 5 Bewohner und je Urzeit-Kette ein Glied auf L3 (ohne Forschung); Bronzezeit Erzkunde, Welle 25, Langhaus L3, 8 Bewohner, je Kette ein Glied L4; Eisenzeit (Antike) die alten Eisenzeit-Bedingungen, Mittelalter die alten Antike-Bedingungen. Phase 4 ersetzt das durch Wellenziel + Tribut + Meilenstein (Ziele 20/60/…/900 stehen schon in balance.ts).
- Epoche 10 hat `locked: true`: Ring und Name sichtbar, Aufstieg gesperrt („kommt später“); `tierAgeCap` bleibt 9, Prestige-Grenze bleibt Epoche 4.
- Die Miliz wächst je Epoche ab der Bronzezeit (`ageFrom: 3`), damit sie gegenüber Runde 2 (ab Zeitalter 2 = Bronzezeit) nicht stärker wird.
- Offline-Leistung je Epoche: 20/25/30/45/60/70/80/90/100/100 % (alte Tabelle gestreckt; die Jungsteinzeit liegt zwischen alter Steinzeit und Bronzezeit). Test darauf umgeschrieben.
- Level n = n: Die Reihenfolge je Stufe steht fest in `cost.levels` (gebaut in `src/data/levels.ts` aus Grundkosten + alter Leiter). Nur Güter, die es in der Epoche der Stufe schon gibt; fehlende Plätze füllen Güter der Epoche aus anderen Ästen (`balance.levelFill`, 40 % der Grundkosten). Leiter-Güter einer späteren Epoche fallen dadurch auf Stufe I meist weg – sonst hingen Level 4/5 bis zur nächsten Epoche fest (Stillstand im Bot).
- Ausnahmen von „Level n = n“ (Test `levels.test.ts`): Vermächtnis-Knoten (kosten nur Vermächtnis-Punkte) und das gratis Level 1 des Försters (`firstFree`). Knoten mit weniger als 5 Leveln haben höchstens so viele Güter wie Level.
- Tests auf `cost.second`, `cost.extras` und `balance.levelExtras`/`secondCostFromLevel` sind auf `cost.levels` umgeschrieben (gleiche Absicht: Querverbindung zu anderen Ketten ab Level 2/3); „Verarbeitungsglieder berühren eine fremde Kette“ gilt jetzt spätestens ab Level 3 (Plattenwerk: zweites Gut Bretter aus der eigenen Kette).
- Steinsammler 6 → 9 Steine/min: Er ist in der Urzeit die einzige Stein-Quelle (Steinbruch ist Jungsteinzeit), und viele Urzeit-Kosten sind von Brettern auf Steine umgestellt.
- Verschleiß ohne Werkzeug 25 % statt 50 % (`balance.wearMissing`); Tests darauf umbenannt, sie prüfen weiter gegen den Balance-Wert.
- Spielstand-Schnitt: `SAVE_VERSION` 13, Stände vor v13 werfen `OldSaveError` (mit Rohtext). Der alte Stand wandert beim Laden unter einen eigenen Schlüssel und bleibt dort, bis der Spieler „Neu beginnen“ wählt – so kann das neue Spiel speichern, ohne den alten Stand zu überschreiben. Die alten Migrations-Tests (v0 … v11) prüfen jetzt die Ablehnung und den erhaltenen Rohtext; der Migrations-Code bis v12 bleibt als Geschichte stehen, läuft aber nicht mehr.
- Bot-Untergrenzen: „Steinzeit > 2 h“ gilt jetzt für Urzeit + Jungsteinzeit zusammen (Bronzezeit nicht vor 2 h), jede der beiden für sich > 40 min. Holz-Bot-Test: Holzlager < 10 min statt Sägewerk < 5 min, Sägewerk erst nach dem Aufstieg.
- 3D-Karte behält ihre drei räumlichen Ringe (Kern, Stadt, Ring); nur die Epochen-Angaben der Plätze folgen der neuen Zählung (Hinweis des Spielers).
- Hürden aus Runde 2, die nach dem Umhängen auf eine spätere Epoche zeigen (55 Stellen), werden beim Zusammenbau angepasst (`fitGatesToEpochs`): eine zu späte Forschung wird durch ihre späteste passende Voraussetzung ersetzt (sonst die späteste passende Forschung derselben Kategorie), ein zu später Knoten fällt weg. So behält jede Stufe II/III ihre Forschungs-Hürde, sperrt aber nicht bis zur übernächsten Epoche. Drei ganz weggefallene Level-5-Hürden sind von Hand ersetzt: Schilfsammler → Jäger L3, Holzturm → Spitzenmacher L3, Bürgerwehr → Palisade L3. Test: keine Hürde zeigt auf eine spätere Epoche.
- Seilerei 3 → 4 Seile/min, Schilfsammler 8 → 10 Schilf/min: Durch „Level n = n“ stecken Seile in viel mehr Kosten; in der Sim fehlten sie 78 % der Bronzezeit und der Miliz-Bot stand bis zu 15 min still. Die 120-%-Regel der Ketten bleibt erfüllt.
- „Zeitalter“ in Texten und Bezeichnern darf bleiben; es muss nicht überall „Epoche“ heißen (Spieler, 04.12.).
- Stillstände des Miliz-Bots (fehlende Seile in der Bronzezeit) und ähnliche Bot-Engpässe werden nicht einzeln repariert, sondern im Balancing (Phase 14) geklärt; spätere Phasen verbringen keine Zeit damit (Spieler, 04.12.).

## Runde 3, Phase 1.5 – 3D-Karte: Bebauungsplan und Versteck (04.12.2026)
- **„Freigeschaltet“ = im Skillbaum mit Namen sichtbar** (`isVisible`), nicht schon „???“ (`isTeased`). Gebaute Knoten bleiben auf der Karte, auch wenn ihre Kategorie gerade verborgen ist. Grund: So zeigt die Karte genau das, was der Spieler im Baum kaufen kann.
- **Acht Sektoren zu 45°**, Grenzen = Straßenachsen: Stein & Baustoffe (0°), Erz & Schmelze (45°), Eisen, Gold & Maschinen (90°), Waffen & Pulver (135°), Nahrung (180°), Vieh & Felder (225°), Fasern, Stoffe & Fluss (270°), Holz & Forst (315°). Grund: Jede Kette hat ihren Winkel, und die Torstraße im Süden ist eine Sektorgrenze.
- **Stadt in vier Reihen** (30,2 / 36,9 / 43,6 / 50,3 m, Fußabdruck 3,2 m), die innerste für Lager; **Ring** mit zwei Zonenreihen (68 / 86 m, Größe 8) und einer Industriereihe (99 m). Der Ringweg bei 54 m entfällt, weil die äußerste Stadtreihe ihn braucht. Grund: Für rund 210 Gebäude aus `docs/REZEPTE.md` reicht die Stadt allein nicht.
- **Industrie ab Epoche 7 im äußeren Ring** statt in der Stadt (Kokerei, Walzwerk, Raffinerie, Chipfabrik …), im Sektor ihrer Kette. Grund: Platz, und Großanlagen gehören vor die Stadt.
- **Kern:** Wohnen, Wissen (Schreiber, Bibliothek, Lyzeum, Sternwarte), Glaube (Schrein, Tempel, Priester, Pilgerweg), Militär (Kaserne, Schießhaus, Stall, Kriegsschmiede, Belagerungswerkstatt). Kultur (Theater, Bildhauer, Schule, Festplatz) in der äußeren Stadtreihe im Sektor Stein. **Wunder** und die Wunder der Epoche 10 (Himmelspforte, Höllentor) in der mittleren Ringreihe. Die Gebäude der Epoche 10 verteilen sich nach Rohstoff auf die Sektoren.
- **Alte Platz-IDs bleiben**, auch wo das Präfix nicht mehr zum Ring passt (`s_scribe`, `s_shrine`, `s_warehouse` jetzt im Kern, `s_windmill` auf einer Lichtung im Ring). Grund: Der Plan verlangt stabile IDs. Ein Test vergleicht alle Plätze mit `tests/map-ids.json`.
- **Geplante Knoten** heißen in den Daten `planned` (z. B. `well`, `tannery`, `waterwheel`). Ein Test schlägt fehl, sobald es den Knoten gibt, damit die einführende Phase `node` setzt. Ihre Plätze bleiben bis dahin unsichtbar.
- **Fluss im Westen als Bogen** (Linie aus Winkel und Radius in den Daten) mit **vier Fluss-Knoten** für Wasserräder (Epoche 4). Am Ufer stehen Schilfsammler, Fischer, Werft (Epoche 6) und Färbergarten, wo Straßen ihn kreuzen, Brücken. Der Fischer ist jetzt ein Steg am Fluss statt eines eigenen Teichs.
- **Wald als Landschaft** im Sektor Holz statt der Förster-Zone. Er ist so dicht, wie das Lager „Bäume“ gefüllt ist (mindestens 8 % bleiben stehen); gefällt wird zuerst nahe am Holzfällerplatz, dort stehen Stümpfe. Der Förster hat eine eigene Hütte mit Setzlingsbeeten, der Holzfäller einen eigenen Platz.
- **Türme bis Phase 8:** Jeder Turmtyp ist ein Turm und belegt den nächsten Turmplatz, nach Epoche geordnet (Holz, Bogen, Ballista, Feuer, Trebuchet, Kanone, Mörser, Tesla, Laser). Der neunte geht auf den ersten Platz der mittleren Reihe. Turm 1 steht auf der Wellenseite im Tor (Torturm). Grund: Einzelne Türme kommen erst mit Phase 8, die Reihenfolge der Plätze steht aber jetzt fest.
- **Mauern 2 und 3** sind geplante Knoten (`d_wall2`, `d_wall3`) und bleiben bis Phase 8 unsichtbar. Der Baustoff folgt der Stufe wie die Stufennamen der Mauer: Palisade, Erdwall, Stein, Burg, Festung, Bastion, Sternschanze, Bunker, Kraftfeld, Bannkreis. Die Höhe wächst mit dem Level. Zinnen, Wachglocke und Ausbesserung sieht man an der Mauer.
- **Stufe und Level am Modell:** Die Stufe wählt die Baustoffe (Holz/Stroh → Fachwerk → Putz mit Ziegeldach → Stein mit Schiefer), das Level die Größe (80 % bei Level 1 bis 100 % ab Level 5) und Details (Kisten ab Level 3, Wimpel ab 5 und 10). Jedes Modell wird auf den Fußabdruck seines Platzes eingepasst, ein Test prüft das. Das Hauptgebäude nimmt als Stufe die Epoche.
- **Ley-Knoten:** vier Plätze (`l_ley1–4`), als leuchtende Steine erst ab Epoche 10 zu sehen.
- **Sandgrube:** Ihr Platz trägt Epoche 9, weil der heutige Knoten `sandpit` dort hängt (`docs/REZEPTE.md`: Epoche 5). Wird der Knoten in Phase 10 vorgezogen, folgt der Platz automatisch (der Test verlangt Epoche = Epoche des Knotens).
- **Kathedrale der Epoche 10** (Segen, Engel) hat einen eigenen Platz (`s_sanctum`) neben dem Wunder Kathedrale (Epoche 5). Teamjobs (Leitstand, Zweimann-Säge, Großguss) und Sammelbegriffe sind keine Plätze; der Test führt sie mit Grund auf.
- **Tipp → Knoten:** Die Karte verlinkt auf `index.html?node=…&from=karte&slot=…`. Mit Spielstand geht es direkt ins Spiel (Offline-Zeit wird verrechnet) und zum Knoten. Ein Knopf „← Karte“ führt zurück auf denselben Platz. Ohne Spielstand zeigt die Karte nur Hauptgebäude und Landschaft mit einem Hinweis.
- **Leistung:** Alle unbewegten Teile werden je Material zu einem Mesh zusammengefasst; Antippen läuft über unsichtbare Zylinder. Ergebnis: höchstens 168 statt 989 Zeichenaufrufe bei voll gebauter Karte, rund 100 000 Dreiecke. Schwache Geräte (höchstens 4 Kerne oder höchstens 3 GB Speicher) bekommen eine kleinere Schattenkarte und Pixeldichte 1,5.
- **Tests umgeschrieben:** „Vorschau wächst mit der Epoche“ entfällt, weil der Plan die Vorschau-Modi abschafft. An ihre Stelle treten Tests für das Versteck, die Turm-Reihenfolge und den Mauer-Baustoff. Der Epochen-Test der Plätze läuft weiter (jetzt im Test „Knoten existieren …“). „Jeder Platz liegt in seinem Ring“ prüft jetzt den ganzen Fußabdruck. „Neues Spiel: nur Hauptgebäude“ bleibt.
- **Version 0.7.1:** Phase 1.5 ändert nur die Karte, keinen Spielstand; kein neues Spiel nötig.
- Zurück-Pfeil der 3D-Karte führt mit `?from=karte` direkt ins laufende Spiel (wie der Sprung zum Knoten), nicht auf den Startbildschirm; ohne Spielstand bleibt es beim Startbildschirm (0.7.2).
- 0.7.3: Nahrung (Sammler) erscheint mit dem Förster; der Sammler kostet 10 Holz (nicht gratis, Wunsch des Spielers) und ist nach dem Holzfäller nach etwa 2 min bezahlbar. Grund: Spieltest – Level 2 von Förster/Holzfäller, Held und Gilden kosten durch „Level n = n“ schon Nahrung, die Kategorie kam aber erst mit dem Holzlager; man saß in den ersten Minuten fest. Holzlager-Grenze im Bot-Test 10 → 12 min. Der neue Urzeit-Start (Jäger, Sammler, Holzfäller) kommt mit Phase 2.
- 0.7.3: Bot-Untergrenze „Bronzezeit nicht vor 2 h“ auf 90 min gesenkt – mit Nahrung ab Minute 2 erreicht der gierige Bot die Bronzezeit nach etwa 1 h 40 (vorher 2 h 14). Der Urzeit-Start wird in Phase 2 ohnehin neu gebaut und dann neu bewertet.

## Runde 3, Phase 2 – Urzeit neu (0.8.0)
- **Gratis-Startberuf ist der Holzfäller**, der Sammler kostet 10 Holz (nach gut 40 s bezahlbar, Nahrung vor Minute 1). Grund: In 0.7.3 hat der Spieler ausdrücklich gewünscht, dass der Sammler nicht gratis ist; ein Holzfäller ohne Bewohner liefe zudem nur mit 50 %.
- **Kennung `logs` bleibt**, nur der Name heißt jetzt „Holz“. Grund: Spielstände, Rezepte und Tests hängen an der Kennung; der Spieler sieht nur den Namen.
- **Wald-Knoten:** Landschaft (steht ab Start, Level 1, kein Beruf), 400 Bäume, wächst 2/min nach. Holzfäller Level 1 fällt genau so viel, wie nachwächst (2 Bäume/min, je Baum 8 Holz + 1 Rinde); jedes weitere Level lässt den Wald schrumpfen. Grund: Mit 60 Bäumen und 4 Holz je Baum war der Wald nach Minuten leer und Holz der Dauer-Engpass.
- **Waldbremse:** Jäger und Sammler (`habitat: 'trees'`) arbeiten mit `1 − Bremse × (1 − Füllstand)`, Bremse 25 % in der Urzeit, 100 % ab Epoche 2 (`balance.habitatBrake`).
- **Landschaft in den Kettentests ausgenommen** (Wald hat keine Kosten und keinen Beruf): Regeln „jedes Glied kostet ab Level 2 etwas Fremdes“ und „jeder Knoten hat einen Beruf“ gelten nur für gebaute Knoten.
- **Nahrung als Vorrat aus Sorten:** Beeren (Nährwert 1), Fleisch (2), gebratenes Fleisch (3), dazu Fisch, Getreide und Milch für später. Kosten „Nahrung“ ziehen in der Ess-Reihenfolge; Erträge auf „Nahrung“ (Beute, Prestige-Startbonus) landen bei den Beeren. Voreinstellung: zuerst, was am schnellsten verdirbt, bei Gleichstand der kleinere Nährwert (Beeren vor Fleisch vor Braten). Grund: Braten ist das wertvollste Gut und soll am längsten liegen.
- **Verderb-Kennzahl `spoil` schon in den Daten** (1 = schnell), wirkt erst mit Phase 5. `balance.foodPerHouse = 0` vorbereitet.
- **Migration v13 → v14:** alte Nahrung wird 1 : 1 zu Beeren (auch in Puffern), der Wald wird angelegt und auf mindestens 400 Bäume gefüllt. Grund: Beeren haben Nährwert 1 – der Vorrat bleibt gleich groß.
- **Rezeptwahl der Automatik:** Bei mehreren Rezepten mit gleichem Erzeugnis (Seil aus Fasern oder aus Schilf + Faser) nimmt die Automatik das, das seine Zutaten am wenigsten belastet; eine überlaufende Zutat (Lager voll) wird bevorzugt verarbeitet. Grund: Sonst stand das Lagerfeuer beim Braten, während Fasern und Schilf verfielen, und die Seile wurden zum Engpass.
- **Fallen-Forschung:** Jäger +25 %, solange mindestens 5 Beeren als Köder da sind (`stat` mit `when`).
- **Wellen nach AS B.7:** Stärke `waveGrowth^(Welle−1) × waveAgeJump^(Epoche−1)` mit 1,10 je Welle und 1,5 je Epoche (getrennt in `balance.ts`); eine Gegnerklasse je Welle in Urzeit und Jungsteinzeit (reihum wechselnd), zwei ab Epoche 3, drei ab Epoche 5 (`waveClasses`); gepanzerte Gegner erst ab Epoche 3. Grund: Urzeit-Truppen haben keine Rüstungsdurchdringung.
- **Kaserne und Schießhaus** bleiben hinter Palisade Level 2 (spät in der Urzeit); Kosten aus Urzeit-Gütern (Kaserne: Holz, Nahrung, Fell; Schießhaus: Holz, Knochen, Pfeilspitzen). Keulenkrieger: Nahrung + Fell, ausgerüstet mit Knochenspeer; Schleuderer: Nahrung + Fasern, ausgerüstet mit Pfeilspitzen.
- **Aufstieg 1 → 2:** 200 Holz, 200 Nahrung, 80 Stein, 30 Seile, 25 Fell, 6 Knochenspeere; dazu Welle 10, Langhaus L2, **7 Bewohner** (vorher 5) und alle Urzeit-Ketten auf Level 3. Grund: Bot-Untergrenze „jede Epoche mindestens 40 min“ (Test) bleibt; mit dem schnelleren Start kam die Jungsteinzeit sonst nach 33 min.
- **Spitzenmacher bleibt** als Jungsteinzeit-Knoten; in der Urzeit macht der Werkplatz Pfeilspitzen (1 Feuerstein → 3). Grund: Der Plan nennt den Spitzenmacher bei den Jungsteinzeit-Gebäuden; so geht kein Fortschritt verloren.
- **Steinsammler 9/min** (wie Runde 3, Phase 1) plus Feuerstein 1/12 je Stein; Fell und Knochen haben 60 Lagerplatz. Grund: Mit 6/min und 30 Lagerplatz stand der Bot in der Jungsteinzeit am Stein bzw. warf Fell weg.
- **Bewohner:** Grundpreis 10 Nahrung, Wachstum ×1,6 je Bewohner (vorher flacher). Leere Plätze 15 %, Jäger/Sammler/Holzfäller leer 50 % (`unstaffedJobs`).
- **Offline:** Urzeit 15 %, +5 % je Epoche bis 50 %; nach 2 h nur noch die Hälfte; höchstens 8 h. „Willkommen zurück“ nennt beide Werte.
- **Bot (nur Simulation):** startet eine verlorene Welle erst wieder, wenn das Dorf 15 Level stärker ist; spart ab der Jungsteinzeit für Hürden-Ziele des Aufstiegs alle Kosten (erst, wenn das Fehlende zu drei Vierteln da ist); drosselt Verarbeiter, deren Eingang deutlich mehr Käufe blockiert als ihr Erzeugnis; ein Hersteller eines gesparten Guts darf es trotzdem kosten. Neue Option `prefer` (Gewichtung je Knoten) für die Wahl-Bots.
- **Zwei echte Wahlen** in der Sim: „Jagd oder Sammeln“ (Fleisch/Fell/Braten gegen Beeren/Fasern/Schilf) und „Feuerstein: Werkzeug oder Waffen“ (Werkplatz/Lager gegen Palisade/Schießhaus/Schleuderer). Beide Bot-Paare je 1 h, beide spielbar.
- **„Holzlager“ erscheint auch nach 150 hergestelltem Holz** (nicht nur bei 50 Holz im Lager). Grund: Der Bot verbrauchte das Holz sofort und sah das Lager zu spät (Test „Holzlager < 15 min“).
- **Kein „Lager voll“-Hinweis für den Wald** (`quietFull`): Der Wald ist zu Beginn absichtlich voll; die Meldung verwirrte beim Start. Volle Lager zeigen in der Leiste kein „+x/min“ mehr.

## Runde 3, Phase 2.4 – Aufräumen (0.8.1)
- **`Game` bleibt eine Klasse, die Logik liegt in `src/engine/game/*.ts` als Funktionen `(game, …)`**; jede Methode von `Game` reicht nur weiter. Grund: UI, Bot und Tests rufen weiter `game.x()` auf und bleiben unverändert; die Module importieren `Game` nur als Typ (kein Ladekreis).
- **Früher private Felder/Methoden von `Game` sind jetzt öffentlich** (Felder mit Kommentar „intern“). Grund: Die Module in `game/` brauchen Zugriff; TypeScript kennt kein „modul-privat“.
- **`isMachine` liegt in `src/engine/game/machine.ts`** und wird aus `game.ts` weiter exportiert; der Probelauf einer Welle erzeugt die Kopie mit `new (game.constructor)` statt `new Game`. Grund: kein Laufzeit-Kreis zwischen `game.ts` und den Modulen, gleiches Verhalten.
- **`src/ui/sheets.tsx` und `src/ui/views.tsx` bleiben als Sammelpunkte** (nur Re-Exporte); die Teile liegen in `src/ui/sheets/` und `src/ui/views/`. Grund: Importe in App, Armee und Tests bleiben gleich.
- **Sim-Vergleich ohne eigenen Startwert:** `npm run sim -- --timeline` ist ohne Zutun deterministisch (die Engine nutzt nur den gespeicherten Zufallsgenerator, kein `Math.random`/`Date.now` im Tick). Vorher/Nachher (849 Zeilen) identisch.
- **Die Phasen 2.5 und 3.5 gab es im Plan noch nicht** (nur im Spieltest-Dokument erwähnt); sie wurden neu angelegt statt ersetzt.
- **Spieltest-Unterlagen** liegen jetzt in `docs/spieltest-0.8.0/` (per `git mv`), die Meilenstein-Liste der Runde 1 in `docs/archiv/MEILENSTEINE-Runde1.md`.
- **Temporäre Dateien** (Sim-Ausgaben, Rauchtest-Fotos) nach `.tmp/` (neu in `.gitignore`).

## Runde 3, Phase 2.5 – Hotfix (0.8.2)
- **Kennung `b_longhouse` → `b_townhall` umbenannt** (Plan 2.8 sagte „Kennung bleibt“, der Auftrag zu Phase 2.5 verlangt die Umbenennung per Migration – der neuere Auftrag gilt; Plan angepasst). Migration v16 benennt Schlüssel und Texte im ganzen Spielstand um.
- **`waves.won` zählt jeden Sieg**; Migration v15 setzt den Zähler auf mindestens `waves.best` (wer Welle n geschafft hat, hat mindestens n Siege).
- **Lagerwert steigt nur:** Stufe II Level 1 gibt mindestens so viel wie Stufe I Level 5 (sonst Verlust beim Stufenkauf).
- **Überschuss über der Grenze verfällt** am Ende des Ticks (Sicherung; die Ursachen sind behoben). `tests/phase4c.test.ts` gibt dem Testdorf dafür ein Werkzeuglager (100 Test-Werkzeuge > 30 Grundplatz).
- **Pfeilspitzen sind keine Waffe**, sondern ein Bauteil (gehen in Pfeile, Speere und das Schießhaus).
- **Wer Waffen herstellt, darf Waffen als Zutat nutzen** (Ausnahme in der Prüfung), Kampf-Reiche Held/Verteidigung/Militär und die Kategorie Militärgebäude dürfen sie verbrauchen.
- **Jagdspeer** als 13. Werkzeug (Werkzeuglager): Knochen + 2 Holz + Pfeilspitze; Abnehmer Jäger (Verschleiß), Fischer L3, Rinderzucht L3, Jäger Stufe II, Tribut E1→E2 (10 statt 6 Knochenspeere – mit 6 kam der Bot unter 40 min in die Jungsteinzeit).
- **„Gilde Waffenmacher“** gibt es nicht als eigene Gilde; gemeint ist der Werkplatz (Gilde Werkzeugmacher), der jetzt den Jagdspeer für die Jagd macht.
- **Abklingzeiten × 3** (`balance.abilityCooldownMult`), Startwert; Feintuning in Phase 9.
- **Vermächtnis-Reich auf Ring 4** (Eisenzeit), angedeutet ab Epoche 3 – passend zur Regel „höchstens eine Epoche voraus“.
- **Epoche eines Knotens** = größerer Ring von Knoten und Kategorie (`epochOf`); Andeutungen nur bis Epoche + 1.
- **Abgelöste Tests umgeschrieben:** Knochenspeer-Kreislauf → Jagdspeer, Tribut-Güter, Pfeile beim Jäger, 12 → 13 Werkzeuge, Spielstand-Version 14 → 16, Fähigkeiten-Tests mit laufender Welle und Abklingzeit × 3, `map-ids.json` mit `b_townhall`.

## Runde 3, Phase 2.6 – Entrümpelung der Oberfläche (0.8.3)
- **Lagergrenze einer Epoche** (Bezug für Bewohnerkosten): jedes Lager (Knoten mit Lager-Effekt oder Lager-%) bis zu dieser Epoche auf der Stufe, die in der Epoche frei wird, **Level 1** (`balance.residents.storeRefLevel`), Lager-Forschung der Epoche erforscht, ohne Vermächtnis, Doktrinen und Wahlen. Grund: trifft die Grenzen des Bots am Ende von E1/E2 fast genau (Holz 231/231, E2 8,7 k zu 10,6 k); Level 5 lag 40–150× zu hoch.
- **Nahrung zählt nur Rohsorten** mit Hersteller bis zur Epoche (Beeren, Fleisch, Fisch, Getreide). Grund: Gebratenes Fleisch (Nährwert 3) und Milch machen ein Drittel der Pool-Grenze aus, sind beim Bot aber fast leer – 85 % der ganzen Pool-Grenze war nicht erreichbar (Bot stand 4 h bei 16 462 Nahrung).
- **Anker 85 %** für alle Epochen (Mitte von 80–90 %); **Werkzeuge 5 %** (Steinhammer ab Bewohner 30), weil sie einzeln am Werkplatz entstehen – mit 85 % wären es 360 000 Steinhämmer für Bewohner 35. Der Test „≥ 70 %“ gilt deshalb nur für Güter mit Anker ≥ 70 %.
- **Gleichmäßig = geometrisch** zwischen den Marken (gleicher Faktor je Bewohner); ab der letzten Marke bleibt der Preis stehen.
- **Marken für E5–E10** (`balance.residents.marks`: 50, 70, 95, 125, 155, 190), weil `ages.ts` nur bis zum Aufstieg E4 → E5 Bewohner verlangt und die höchste Grenze (Wohnhaus L20 + Rathaus) bei 188 liegt.
- **Stufen ab `tierAgeCap`:** Im Bezug höchstens eine Stufe je Epoche seit dem Ring (sonst Endlosschleife ab Epoche 9).
- **Bot:** Bei Nahrung prüft er den Platz der Rohsorten, die schon jemand herstellt (`fillableCap`), und baut dann die Kornkammer aus; vorher fand er für Nahrung keine Lagergruppe.
- **Leisten-Gruppen als Daten** (`src/data/bargroups.ts`), jedes Gut der Leiste in genau einer Gruppe (Prüfung in `validate.ts`); Nahrungs-Sorten bleiben im Blatt „Nahrung“. „Leer“ = bekannt, mit Grenze, unter 1.
- **„Details“ statt „?“:** Die ganze Knotenkarte öffnet schon das Blatt mit Beschreibung, Rezepten, Puffern und „Gebraucht für“; ein eigenes „?“ hätte nur ein zweites Tippziel neben dem Kaufknopf gebracht. Die Karte zeigt nur noch den Effekt (aktives Rezept, ohne Querverbindungen).
- **Rezeptgruppen** im Blatt: Werkzeuge, Waffen, Bauteile (Werkstatt-Güter ohne Werkzeug/Waffe), sonst die Leisten-Gruppe; die Gruppe mit dem laufenden oder gewählten Rezept ist offen.
- **„Vorrat reicht – wartet auf Bedarf“** (Bild 3): Ein wartender Werkplatz zieht nichts nach; der volle Eingangspuffer stammt aus der Zeit, in der er lief. Nur der Text ist klarer, die Flusszeilen verschwinden, solange nichts läuft.
- **Wellen-Ergebnis bei Niederlage** zeigt den Anteil aus `combat.waves.defeatLoss` („10 % aller Vorräte geplündert“).
- **Abgelöster Test umgeschrieben:** `tests/phase4.test.ts` prüfte ×costGrowth (1,6); jetzt „jeder weitere teurer“, die Lager-Regel prüft `tests/hotfix.test.ts`. Rauchtest-Szenario `chain` klappt die Voraussetzungen vor dem Antippen auf.

## Runde 3, Phase 2.6 – Nachtrag (0.8.4, Spielerwunsch)
- **Leer schlägt voll, aber nur, wenn das Gut gebraucht wird:** „gebraucht“ = ein laufendes Gebäude (Level > 0, Auslastung > 0) verarbeitet es als Zutat oder verschleißt es. Kosten des nächsten Kaufs zählen nicht (sonst leuchtet fast immer etwas).
- **Verluste im Wellen-Ergebnis:** `WaveResult` bekommt `fallen` (je Einheit), `saved` (Krankenhaus) und `wounded` (Namen; Wellen-Schaden und Miliz). Spielstand v17, Migration ergänzt leere Angaben für ein altes Ergebnis. Oben eine Zeile „Verluste: 4 gefallen, 3 Bewohner verwundet“ bzw. „Keine eigenen Verluste.“, die Einzelheiten unter „Details“.
- **Abgelöster Test umgeschrieben:** `tests/savecut.test.ts` erwartete Version 16, jetzt 17.

## Runde 3, Phase 2.7 – Baum-Ansicht (0.8.5)
- **Eine Anordnung für alle drei Ebenen** (`src/ui/layout.ts`, rein, getestet): Keile nach Platzbedarf (Scheibe + geschätzte Beschriftungsbreite), Kinder mit langen Kanten in die Mitte des Keils (so kreuzen sich die Kanten nicht), Wurzeln gleichmäßig verteilt mit freiem Stück oben für die Ring-Beschriftungen, danach je Ring Mindestabstand per isotoner Regression (Reihenfolge bleibt); überlappen Kästen trotzdem, wächst der Ring. Leere Ringe nur 36 px breit, sonst wird der Baum in Epoche 9 winzig.
- **Eltern** wie im Auftrag (Zutat → `prevStep` → Gruppenkopf → Mitte), nur Lieferanten aus derselben oder einer früheren Epoche; versteckte Eltern werden übersprungen. Querverbindungen nur auf Ebene 3 – auf Ebene 2 (Gilden) machten sie den Baum unruhig.
- **Reiche im Dorf:** bleiben im Ring aus `realms.ts` (`ring` = Epoche, in der das Reich spielbar wird; fast alle gibt es ab der Urzeit, Glaube und Vermächtnis ab Epoche 4). Das Überlappen aus Bild 12 löst die Anordnung, nicht neue Ringe.
- **Militär:** Einheiten sind Knoten im Ring ihrer Epoche an der Mitte (Fußtruppen); die Werte-Knoten (_atk/_def/_hp/_speed) stehen im **Blatt ihrer Einheit** (direkt levelbar), nicht im Baum – mit ihnen hätte jede Einheit fünf Knoten auf ihrem Ring, Fußtruppen 40, und der Baum wäre auf 360 px nicht mehr lesbar. Allgemein: Knoten einer `group` hängen im Blatt des Gruppenkopfs.
- **Forschung bleibt Liste:** Forschungen sind keine Gebäude (Warteschlange, Fortschritt, Heureka); Kategorien nur mit Forschung zeigen die Liste wie bisher, gemischte zeigen sie im Kategorie-Blatt.
- **Kategorie-Blatt** (Mitte antippen) statt Tafeln über der Liste; die Wellen-Leiste oben und der Hinweis „Plünderer am Waldrand“ öffnen das Mauern-Blatt gleich mit. „???“ im Baum öffnet ein Blatt mit Hinweis und Voraussetzungen (ohne Namen).
- **Anfangsansicht** reicht bis zum äußersten belegten Ring; gezeichnet werden die Ringe bis eine Epoche darüber (höchstens bis zur aktuellen).
- Kein neuer Spielstand (nur Oberfläche).

## Phase 2.7 – Nachtrag (0.8.6, Spielerwunsch)
- **Wellen-Tafel über dem Baum statt im Kategorie-Blatt:** Der Spieler fand die Wellen hinter der Mitte nicht. Sie steht jetzt in jeder Verteidigungs-Kategorie oben (höchstens 55 % der Höhe, scrollbar), der Baum darunter; die Wellen-Leiste und der Hinweis „Plünderer am Waldrand“ führen wieder nur zu den Mauern.

## Runde 3, Phase 2.8 – Stufen als eigene Knoten (0.9.0)
- **Stufen-Knoten aus den Daten** (`src/data/stages.ts`): Stufe I behält die Kennung, Stufe T heißt `<id>_t<T>`, steht im Ring min(Ring + T − 1, `tierAgeCap`), hängt per `after` am Vorgänger, wird mit dessen Level 5 freigeschaltet und als „???“ angedeutet. Name aus `tierNames`, Hürden (`gates.tier[T]`) und Kosten der Stufe werden mitgenommen. Grund: kein Inhalt doppelt pflegen, alle 341 Linien auf einmal.
- **Der Nachfolger löst den Vorgänger ab:** Der Vorgänger bleibt auf Level 5, bekommt `off` und wirkt nicht mehr; Bewohner, Auslastung, Werkzeug, Rezept und Puffer wandern beim Kauf mit. Ausbilden/Leveln nur am Nachfolger. Grund: so bleibt das Balancing der alten Stufen-Mechanik gleich (Stufe II L1 ersetzt Stufe I L5), Lager und Werte steigen nur, und Arbeitsplätze verdoppeln sich nicht.
- **Lagerwert steigt nur – für alle Effekte:** `effectValue` gibt für Stufe T Level ≥ 1 nie weniger als Stufe T−1 Level 5 (vorher nur bei Lagern). Grund: Lineare Effekte mit kleinem Stufenfaktor (z. B. Bibliothek ×1,5 bei +25 %/Level) wären beim Ablösen gesunken. Test in `tests/hotfix.test.ts`.
- **Keine unendlichen Stufen mehr:** Die Linie endet mit der Stufe der Epoche 9 (`tierAgeCap`); `maxTier` begrenzt weiter. Grund: jeder Stufen-Knoten braucht einen Platz in einem Epochenring. Der Test „Unendlich“ in `tests/research.test.ts` prüft jetzt, dass die letzte Stufe zur Epoche 9 gehört und teuer ist.
- **Einheitenlinien** wie in UMBAU-PLAN 2.8: Die nächste Einheit desselben Gebäudes hängt per `after` an der vorigen (Keulenkrieger → Speerträger → …); Einheiten selbst haben nur eine Stufe (die nächste Einheit ist die „nächste Stufe“). Werte-Knoten (Angriff, Verteidigung …) haben bis zu drei Stufen (Angriff I → II → III) im Blatt der Einheit. Linien mit nur einer Stufe tragen keine römische Zahl.
- **Gesamtlevel** = Summe der Level aller Knoten (abgelöste Stufen zählen mit 5) – gleich der alten Zählung (T−1)·5 + L.
- **Bedingungen auf Stufen** (`{node, tier}`) werden beim Zusammensetzen auf die Stufen-Kennung umgeschrieben; Hürden, die auf eine Stufe aus einer späteren Epoche zeigten, gelten für die höchste frühere Stufe auf Level 5 (`fitStageGates`).
- **„Wird gebraucht für“, Hersteller, Gilden-Zählung, Karte:** je Linie über Stufe I. Die 3D-Karte stellt Stufen auf den Platz ihrer Stufe I und zeigt das Modell der höchsten gebauten Stufe.
- **Bot:** Stufe II … zählt nicht als „Neubau“ (sonst spart er für teure Stufen statt neue Ketten zu öffnen) und sucht Lager/Hersteller an der aktuellen Stufe (`stageNow`). Werkzeug-Bedarf zählt auch für ausgereizte Stufen (`stockNeed`).
- **Spielstand-Neustart:** v18 mit Schnitt bei 18; ältere Stände werden abgelehnt, der Startbildschirm erklärt den Neustart und bietet „Alten Stand sichern“. Die Migrationstests v13→v17 prüfen jetzt „sauber abgelehnt“ und die alten Migrationen direkt über `runMigrations` (nicht gelöscht).
- **Leistung:** Statt 341 gibt es rund 2000 Knoten. Takt, Entdecken, Arbeitsplätze und Verbraucher laufen über gebaute Knoten bzw. überspringen Stufen ohne gebauten Vorgänger; Baum-Eltern und Hersteller sind zwischengespeichert.
- **Abgelöste Tests umgeschrieben:** Stufen-Kauf (`engine`), Eisenmine Stufe II (`chains`), Bewohner wandern zur Stufe II (`phase4`), Verschleiß an Holzfäller II (`phase4b`), Pfeilmacher II (`phase3`), Epochen-Hürden je Stufen-Knoten (`epochs`), Karten-Hilfe über `setStage` (`map`), Schnitt v18 (`savecut`).

## Phase 2.8 – Nachtrag (0.9.1, Spielerwunsch)
- **Wahlen über dem Baum:** Kategorien ohne Knoten (Held → Klasse) zeigten seit 0.8.5 nur die Forschungsliste, die Wahl stand bloß im Kategorie-Blatt hinter der Mitte – der Spieler fand keine Auswahl. Jetzt steht eine Wahl in der Liste, und offene Wahlen stehen in jeder Kategorie über dem Baum (wie die Wellen-Tafel). Kein neuer Spielstand.
- **Rauchtest `hero`:** „Auslösen“ steht seit 0.8.5 im Blatt der Fähigkeit und geht nur während einer Welle – das Szenario startet eine Welle und öffnet das Blatt.

## Runde 3, Phase 2.9 – Wirtschaft und Lagerung (0.9.2)
- **Kategorien ziehen um, Kennungen bleiben:** `tools` (Werkzeuge) und `armory` (Waffenkammer) gehören jetzt zum Reich Wirtschaft; die Gießerei wandert von `bronze` nach `tools` (`after: 'workbench'`, fester Kettenschritt 2 über das neue Feld `chainStep`, damit ihr Preis gleich bleibt). Grund: weniger Migration, die Rezepte bleiben unverändert.
- **Grenzfall Seilerei:** bleibt im Schilf – Seil ist ein Rohstoff (Schilf → Seil), kein Gegenstand.
- **Grenzfall Lagerfeuer (Seile, Braten, Wissen):** bleibt in Rohstoffe – alles Rohstoff → Rohstoff, und es ist das Herz der Urzeit.
- **Grenzfall Steinmetz:** bleibt im Stein (Stein → Quader, Baustoff).
- **Grenzfall Werkplatz-Rezept Bast (Rinde → Fasern):** zieht mit dem Werkplatz in die Wirtschaft; ein Rezept rechtfertigt keinen eigenen Knoten.
- **Grenzfälle Weberei, Plattenwerk, Fabrik, Druckerei, Pulvermühle, Chipfabrik:** bleiben in Rohstoffe – Stoff, Platten, Waren, Bücher, Pulver und Chips sind Material für Kosten und Rezepte, keine Werkzeuge/Waffen/Rüstungen.
- **Gegenstand = Gut mit `item` oder `weapon`** (Test `phase29`): Im Reich Rohstoffe stellt niemand eines her.
- **Lagerung in vier Kategorien:** Rohstofflager (Holz, Stein, Schilf, Marmor, Lagerhaus), Vorräte (Vorratsgrube, Scheune), Werkstattlager (Werkzeugkammer, Zeughaus, Metall, Gold, Stahl), Großlager (ab Epoche 6). Grund: ein einziger Baum mit 15 Linien wäre in späten Ringen zu voll. Das Lagerhaus (+10 % alle Lager) zieht mit, „Ordentliches Stapeln“ bleibt in der Logistik. **Vom Spieler bestätigt** (nach 0.9.2): vier Gruppen bleiben, eine Gruppe je Material wäre zu unübersichtlich.
- **Lager-Forschung zusätzlich zur alten Bedingung:** Ein Lager erscheint mit seinem Lager-Punkt **und** der bisherigen Bedingung (z. B. 30 Pfeilspitzen fürs Zeughaus). Grund: Ohne die alten Bedingungen kamen Zeughaus & Co. viel früher und hinterließen eine Durststrecke vor dem Aufstieg (Sim: Neuigkeit 6 min statt 3 min).
- **Lager-Punkte der Urzeit kosten 1 Wissen, 30–60 s:** Wissen entsteht am Lagerfeuer im Wechsel mit Seilen – teurere Punkte (4–8 Wissen) kosteten Seile und verzögerten den Werkplatz um 5 min.
- **Ast Lagerung erscheint mit dem ersten Lager-Punkt** (angedeutet ab Lagerfeuer); ein schon gebautes Lager hält ihn offen.
- **Lager der Urzeit ab Level 2 mit Rinde/Fell statt Seil** (Holzlager, Schilfschuppen Rinde; Werkzeugkammer Fell; Zeughaus Knochen): Seile sind der Engpass der Urzeit, Rinde und Fell lagen 78–86 % der Zeit am Limit.
- **Stufe T kostet auf Level L min(5, L + T − 1) Güter** (`balance.stageExtraGoods = 1`): löst „Stufe II L1 = ein Gut“ (Bild 14/15), ohne „Level n = n“ für Stufe I zu ändern. Test `levels` umgeschrieben, Prüfung in `validate.ts`.
- **Militärgebäude bekommen bis zu fünf Kostensätze** (Kaserne: Holz/Stein → Bretter/Quader/Seile → Bronze/Quader/Rüstung → Eisen → Stahl; Schießhaus: Spitzen und Seile auf jeder frühen Stufe, später Pfeile/Bögen; Stall Quader, Schmiede Stahl). Seile beim Schießhaus erst ab Level 4 der Stufe I (Engpass Urzeit).
- **Nachfolger im Blatt:** `Game.successor` = nächste Stufe derselben Linie, sonst (Linien mit einer Stufe, Einheiten) der Knoten derselben Kategorie, der per `after` folgt. Unbekannter Nachfolger erscheint als „???“ mit Hinweis.
- **Blatt-Titel einer Stufe zeigt die Stufe** auch vor dem Kauf („Kaserne II“, vorher nur „Kaserne“).
- **Bot:** erforscht einen Lager-Punkt, sobald ein Gut der Lagergruppe zur Hälfte voll ist; schreibt abgeschlossene Forschung in die Chronik („erforscht: …“), zählt sie aber nicht als Neuigkeit.
- **Spielstand v19:** Migration schenkt die Lager-Forschung für jedes gebaute oder entdeckte Lager und meldet den Umzug in der Chronik (nur, wenn es Lager gab). Kein Neustart.
- **Nachtrag 0.9.3 – Wellen als Reiter auf der Karte:** Die Karte nutzt jetzt den Store des Spiels (lädt, tickt, speichert) statt den Stand nur zu lesen – sonst könnte man dort keine Welle starten. Die Bebauung bleibt der Stand beim Öffnen.
- **Nachtrag 0.9.3 – Fähigkeiten nur in der Wellen-Tafel:** ausgelöst wird nur im Kampf-Hub, das Knoten-Blatt verweist dorthin (Spielerwunsch).
- **Abgelöste Tests umgeschrieben:** Kosten Kaserne/Schießhaus (`urzeit`), Holzlager-Freischaltung (`wood`), Stufe II zwei Güter (`engine`, `levels`), Karte mit Lagerung/Werkzeugen/Waffenkammer (`map`), Version v19 (`savecut`).

## Runde 3, Phase 3 – Berufe und Berufslinien (0.9.4)
- **Bewohner-Level nach Arbeitsminuten** (`balance.residents.levelMin` 6/16/32/80 min für Level 2–5, Leistung ×1 / 1,05 / 1,13 / 1,27 / 1,5): grob die alte Lernkurve zu denselben Zeiten. Ein erster Versuch mit ×1,12 … ×1,7 machte die Jäger so schnell, dass sie die Jagdspeere verschlissen, die der Aufstieg verlangt (Jungsteinzeit 4 min später, 5:28 ohne Neuigkeit). Der Meister bleibt dadurch unter der alten Obergrenze ×1,8; die Gilde gleicht aus.
- **Startberufe lernt jeder; wer zuerst in einem Level 4 erreicht, hat seinen Hauptberuf** (Laufbahn beginnt). Danach gehen die anderen Startberufe nur bis Level 3 (`sideCap`), Berufe außerhalb der eigenen Laufbahn nur bis Level 1 = Hilfskraft (`outsideCap`). So bleibt freier Jobwechsel möglich, aber ohne Quereinstieg.
- **Beförderung ist kostenlos**, braucht Level 4 im Vorberuf, die Epoche des neuen Berufs und eine sichtbare Tätigkeit dafür. **Aus jedem Beruf nur einmal** befördern: die Verzweigung ist eine echte Wahl. **Vom Spieler bestätigt** (nach 0.9.4): verständlich, dass die anderen Wege danach weg sind. Der neue Beruf startet mit der vorhandenen Hilfskraft-Erfahrung (höchstens bis zur Grenze).
- **Keine Extra-Arbeitsplätze:** Stufen geben schon 3–5 Plätze je Rohstoff („3–5 Leute auf einen Rohstoff“).
- **Leerer Platz 50 % jetzt je Glied** (`unstaffedNodes`: Jäger, Sammler, Holzfäller, Förster, Steinsammler, Schilfschneider) – dieselben Glieder wie vorher über die Berufe; sonst wäre der Förster als eigener Beruf leer auf 15 % gefallen.
- **Tätigkeiten nach SPIELDESIGN 9.5:** Werkplatz → Holzfäller, Lagerfeuer/Steine/Schilf → Sammler, Fischer → Jäger, Sägewerk → Förster, Seilerei → Bauer, Rüstmacher → Gerber. Berufe ohne Tätigkeit (Viehhalter, Schamane, Heiler, Erzähler …) stehen im Baum mit „noch keine Tätigkeit“; Inhalte ab Phase 4.
- **Miliz steht außerhalb des Baums** (frei bis Level 5).
- **Teamjobs nur als Engine-Regel** (`team: true` am Knoten: doppelte Plätze, Paare, Tempo = Durchschnitt beider Level, einer allein = 0). Kein Knoten nutzt es vor Phase 10.
- **Wohnhaus ohne Obergrenze:** +5, +6, +7 … Plätze (`stepGrowth`), Kosten aus einer Tabelle je Level (Level n = n Güter, kumulativ: Holz, Schilf, Stein, Fasern, Rinde, dann Bretter, Quader, Stoff, Eisen, Marmor, Stahl, Bücher, Waren, Brennstoff, Chips), ×1,32 je Level statt ×1,55. Die Hürden aus der Verflechtung bleiben, die Zusatzgüter fallen weg.
- **Bewohner-Kosten über der letzten Marke** werden mit dem letzten echten Anstieg fortgeschrieben (Wohnhaus ohne Grenze). Regel 2.6 (Aufstiegs-Bewohner 80–90 % der Lager) unverändert.
- **Aufstieg E4 → E5** verlangt jetzt „ein Bewohner auf Level 4“ (`jobLevel *`) statt der alten Fähigkeit.
- **Spielstand v20 (Migration, kein Neustart):** Erfahrung zieht über die alten Tätigkeiten zum neuen Beruf (größere zählt), Fischer → Jäger, Werkzeugmacher → Holzfäller, Zimmermann → Förster/Holzhandwerker, Händler → Schmied. Hauptberuf = Startberuf mit der meisten Erfahrung ab Level 4; spätere Berufe ab Level 2 kommen in die Laufbahn, wenn ihr Vorberuf dort auf Level 4 steht. Gilden, Talente und Entdeckungen wandern mit.
- **Neuigkeit in der Sim zählt jetzt auch „Hauptberuf“ und „befördert“** – sie sind sichtbare neue Dinge (Toast). Die Sim zeigt zusätzlich die Zahl ohne diese Ereignisse, damit der Vergleich mit vorher ehrlich bleibt.
- **Automatik setzt Bewohner in ihren Hauptberuf** (`autoAssign` Schritt 3): auf einen freien Platz des Berufs oder im Tausch mit einem schwächeren, nicht selbst eingeteilten Bewohner, nur bei echtem Gewinn (> 0,01, kein Hin und Her). Ohne das standen beförderte Steinmetze am Lagerfeuer, und die Bronzezeit kam nicht vor 4 h.
- **Bot befördert** (`promote: 'need'` = sobald ein Arbeitsplatz des neuen Berufs frei oder schwach besetzt ist).
- **Abgelöste Tests umgeschrieben:** Lernkurve → Level (`phase4`), Wohnhaus +5 → +5/+6/+7 (`phase4`), leere Plätze je Glied (`phase4`), Berufsliste (`phase4`), Werkzeugmacher → Holzfäller (`phase4c`), Miliz-Erfahrung (`phase5`), Bewohnerkosten bis zur letzten Marke (`hotfix`), Version v20 (`savecut`, `phase29`).

## Runde 3, Phase 3.5 – Hilfe überall (0.9.5)
- **Das ?-Fenster ist ein eigener ?-Knopf** neben dem Schließen-Knopf (Knoten-, Rohstoff-, Kategorie- und Dorf-Blatt). In Phase 2.6 gab es nur Details-Knöpfe; ein einheitlicher ? ist leichter zu finden. Er schließt sich beim Wechsel auf ein anderes Blatt.
- **Herkunft wird abgeleitet** (`src/engine/game/sources.ts`): Rezepte und Nebenprodukte (je Linie einmal), Sorten eines Vorrats (Nahrung), Wellenbeute, Ruhm, Prestige, Startbestand. Ein Text `ResourceDef.source` ist vorgesehen, wird aber noch von keinem Gut gebraucht – alle Güter E1–10 haben eine abgeleitete Quelle.
- **Reihenfolge der Quellen:** läuft (gebaut und sichtbar) → sichtbar → gesperrt, dann nach Epoche. Die erste ist das Sprungziel; gesprungen wird auf die höchste sichtbare Stufe der Linie.
- **Gesperrte Quellen:** aus der nächsten Epoche „kommt mit <Knoten> in der <Epoche>“, aus der laufenden oder früheren Epoche „noch gesperrt: <Knoten>“, weiter weg nur „später“ (Regel aus 2.5).
- **Lager zu klein** ist auch „fehlt“: Die Zeile nennt das Lager und springt dorthin statt zur Quelle.
- **Reiche:** ein Satz je Reich im ?-Fenster des Dorfs, ein Satz zum Reich im ?-Fenster der Kategorie. Die Mitte eines Reichs bleibt „zurück zum Dorf“ (kein eigenes Reich-Blatt).
- **Wellen-Fähigkeiten kosten keine Güter** (nur Abklingzeit) – dort gibt es keine fehlenden Kosten. Forschung zeigt einen kleinen Knopf „fehlt: … – woher?“ statt einer offenen Liste in jeder Karte.
- **Die Beschreibung des Knotens bleibt sichtbar**, das ?-Fenster wiederholt sie nicht.
- Keine Zustandsänderung, kein neuer Spielstand.

## Runde 3, Phase 3.6 – Bauzeiten und Bauarbeiter (0.9.6)
- **Kauf = Auftrag:** Die Kosten werden sofort bezahlt, das Level steigt erst, wenn der Bau fertig ist (`state.build.queue`, Spielstand v21). Ein Knoten hat höchstens einen Auftrag gleichzeitig (das nächste Level erst nach dem Fertigstellen). Abbrechen erstattet die Kosten vollständig – ohne Risiko probiert man lieber aus.
- **Bauzeit-Formel:** Level 5 nach der Epoche des Knotens (Platzhalter aus 2.8: 6 min … 30 Tage, `balance.build.l5Sec`), Level 1 ein Zehntel, dazwischen geometrisch (×1,78 je Level). Stufe II, III … liegen in späteren Epochen und dauern dadurch automatisch länger. Über Level 5 (Wohnhaus ohne Grenze) nur noch ×1,15 je Level, sonst würde Level 20 Monate dauern.
- **Was Bauzeit hat:** alle Knoten der Reiche Rohstoffe, Wirtschaft, Lagerung, Gebäude, Verteidigung, Glaube & Kultur, dazu das Wohnhaus (`build: true`). **Sofort:** Held (Training), Militär-Einheiten und Miliz (dafür gibt es die Ausbildung), Wissen, Gilden-Talente, Vermächtnis, Fähigkeiten und die Logistik-Verbesserungen (keine Gebäude, eher Wissen). Das kostenlose erste Level (Wald, Holzfäller) bleibt sofort, damit der Start nicht wartet.
- **Bauplätze:** Jeder Bauarbeiter im Rathaus ist ein Bauplatz. Ohne Bauarbeiter (auch vor dem Rathaus) baut **das Dorf selbst auf einem Platz mit Tempo 1** – sonst hinge der Anfang. Ein erster Versuch mit halbem Tempo machte die Urzeit fast doppelt so lang (Jungsteinzeit 1 h 35 statt 49 min); so sind es 55 min.
- **Verteilung der Bauarbeiter-Plätze je Epoche:** 2 · 2 · 3 · 3 · 3 · 4 · 4 · 4 · 4 · 5 (`balance.build.slots`). Schon die Urzeit hat 2, damit ein Bauarbeiter dort etwas bringt (sonst ersetzt er nur das Dorf und kostet eine Arbeitskraft); die 5 kommen wie geplant erst in Epoche 10, die 4 mit der Renaissance, wenn die Bauzeiten Stunden erreichen.
- **Schlange:** Bauplätze + 2 wartende Aufträge (`queueExtra`). Knoten ohne Bauzeit gehen immer, auch bei voller Schlange.
- **Bauarbeiter-Level:** Tempo ×1 / 1,15 / 1,3 / 1,5 / 1,8 (Lv 1–5), dazu die Gilde Bauarbeiter (`job%`) und später `build%`. Er lernt nur, solange sein Bauplatz einen Auftrag hat (sonst lernt er nichts), mit denselben Minuten wie jeder Beruf. Der Beruf steht außerhalb des Berufsbaums (wie die Miliz, jeder lernt ihn bis Level 5) und ist **exklusiv**: Wer Level 5 erreicht, lernt nichts anderes mehr (`ProfessionDef.exclusive`).
- **Bauarbeiter-Gilde:** entsteht automatisch wie jede Gilde (Gilde, Lehrlinge, Meisterstück); dadurch braucht Rathaus II die Bauarbeiter-Gilde auf Level 2 (Regel aus der Verflechtung, gilt für jedes Glied mit Beruf).
- **Automatik und Bauplätze:** Die Automatik setzt Bewohner nur auf einen Bauplatz, wenn mehr Aufträge in der Schlange stehen als Bauarbeiter da sind (und prüft das bei jedem neuen Auftrag). Grund: Ohne diese Regel füllte sie die zwei Rathaus-Plätze sofort und nahm der Produktion Arbeitskräfte weg – selbst ganz ohne Bauzeiten kam die Bronzezeit im Bot dann nicht mehr in 6 h. Von Hand eingeteilte Bauarbeiter bleiben.
- **Truppen-Ausbildung ×3** (`balance.army.trainMult`, Keulenkrieger 20 s → 60 s). Platzhalter bis Phase 13.6.
- **Offline:** Die ganze angerechnete Abwesenheit (bis 8 h) läuft durch denselben Takt; nur die Produktion der Gebäude wird mit der Offline-Leistung skaliert (`Game.prodScale`, nach 2 h die Hälfte). Bauen, Forschen, Ausbilden, Lernen, Heilen und die Wellen-Uhr laufen voll. „Willkommen zurück“ nennt fertig gewordene Bauten.
- **Neuigkeit:** Ein fertiger Bau ist ein Level-Aufstieg und zählt wie bisher als Neuigkeit (Ereignis `level` beim Fertigstellen; dazu `built` für den Toast). Der Auftrag selbst zählt nicht.
- **Stillstand:** Läuft ein Bau, ist das kein Stillstand (Bot: `isBuilding()`), auch wenn sonst nichts bezahlbar ist.
- **Spielstand v21:** Migration legt eine leere Schlange an – alle Käufe aus alten Ständen waren sofort fertig und bleiben es.
- **Abgelöste Tests umgeschrieben:** Sammler/Jäger-Sichtbarkeit nach dem Bau (`content`), Holzlager II erst nach dem Bau (`hotfix`), Sammler fertig bauen (`phase4`), Offline-Lernen jetzt voll statt mit der Offline-Leistung (`phase4`), Nahrung eine Minute nach dem Auftrag statt ab Minute 1 und Holzlager-Auftrag statt -Kauf (`wood`), Version v21 (`savecut`).

## Runde 3, Phase 4 – Jungsteinzeit, Forschung und Aufstieg neu (0.9.7)
- **Aufstieg = Wellenziel + Tribut + Meilenstein** (`AgeDef.wave/cost/milestone`), die alte Bedingungsliste (Level, Forschung, `require`) ist weg. Startwerte: Wellenziel 20 (E2) · 60 (E3) · 120 · 200 · 300 · 420 · 560 · 720 · 900 (`balance.ageWaveTargets`). Tribut E2: 200 Stämme, 200 Nahrung, 80 Steine, 30 Seile, 25 Felle, 10 Jagdspeere; E3: 60 Bretter, 30 Quader, 40 Ziegel, 40 Fladenbrot, 15 Leder, 10 Tongefäße, 30 Holzkohle – der Tribut zieht die neuen Ketten der Epoche heran. **Abweichung:** SPIELDESIGN 4.1 nennt vom Spieler bestätigte Tribute (E2: 150 Fleisch, 300 Holz, 20 Steinwerkzeuge; E3: 400 Getreide, 200 Ziegel, 60 Leder). Der Auftrag zu Phase 4 überließ die Startwerte mir; die neuen sind mit dem Bot getestet und ziehen mehr Ketten heran. ~~Rückfrage an den Spieler, welche gelten sollen.~~ Spieler hat in Phase 5 bestätigt: die neuen Werte gelten. Meilenstein E2: 4 Bewohner mit Hauptberuf; E3: 8 Forschungs-Level und 3 Beförderungen. Ab E4 noch kein Meilenstein (kommt mit dem System der jeweiligen Phase).
- **Wellen wachsen ×1,055 statt ×1,10 je Welle** (`waveGrowth`): Mit ×1,10 (und ×1,07) kam der Bot nie über Welle 39, Welle 60 war unerreichbar. Mit ×1,06 schwankte Welle 60 zwischen 3 h 20 und 4 h 06 und kam immer als letzte Bedingung; mit ×1,055 kommt sie etwa gleichzeitig mit dem Tribut. Der Militär-Test „Truppen fangen Schaden ab“ nimmt deshalb Welle 28 statt 17 (abgelöste Zahl, Inhalt gleich).
- **Forschung levelbar:** höchstens Level 5, Kosten ×1,8 und Zeit ×1,6 je Level, alle Zeiten ×2 (Spieltest 0.8.0: „Forschung zu schnell“); Bonus je weiterem Level +25 % des Grundwerts der Kennzahlen; Forschung ohne Kennzahl (reine Schlüssel) gibt je weiterem Level +2 % Forschungstempo. Heureka halbiert nur Level 1. Warteschlange 1 aktiv + 1 wartend (`researchQueue: 2`).
- **Migration v22:** Alles Erforschte wird Level 1. Eine alte Warteschlange mit drei Einträgen bleibt ganz (nichts geht verloren), neue Einträge gehen erst wieder bei freiem Platz. Fortschritt bleibt.
- **Saatgut:** Korn hat eine Rücklage von 10 (`ResourceDef.reserve`), die nur das Feld selbst angreift (ein Rezept, das das Gut auch erzeugt). Das Feld bringt beim Bau 10 Korn mit (`NodeDef.grant`); alte Stände mit Feld bekommen 10 Korn, falls sie weniger haben.
- **Bauzeit Urzeit Level 5: 5,5 statt 6 min** (`build.l5Sec[0]`, Platzhalter aus 2.8): Vor dem Rathaus baut das Dorf auf einem Platz, und ein Auftrag Level 3 (114 s) war die längste Strecke ohne Neuigkeit (1:54). Mit 104 s sind es 1:44 (vorher 1:46). Die Länge der Forschung oder des Tributs änderte daran nichts (getestet).
- **Lehmgrube leer 50 %** wie die anderen Sammel-Glieder – sonst fehlte Lehm 74 % der Bronzezeit.
- **Brunnen:** Beruf Bauer, leer 50 % wie die Startberufe – Wasser für Feld, Förster und Lehmgrube darf ohne Bewohner nicht versiegen (vorher leer 15 %, dann stand das Feld).
- **Förster** nimmt Wasser statt Setzlingen als Ware (Setzlinge wären ein Gut ohne zweiten Nutzen); Teer aus der Köhlerei entfällt (kein Abnehmer vor der Eisenzeit). „Kohle“ heißt jetzt „Holzkohle“.
- **Töpferei:** Die Forschung heißt „Töpfern“ und öffnet die neue Wirtschafts-Kategorie „Töpferei“ mit dem Knoten `potworks` (die Kennung `pottery` war schon vergeben). Brennofen, Lehmgrube bleiben bei den Rohstoffen (Stein & Erden), Gerberei und Steinofen bei der Nahrung.
- **Rezept-Ampel** (`sources.ts` `recipeIngredients`): grün = Bestand > 0 oder eine Quelle läuft; gelb = Quelle bekannt, nichts da; rot = Quelle gesperrt (mit Epoche). Sie steht im Knoten-Blatt, solange der Knoten nicht gebaut ist oder eine Zutat nicht grün ist. Der Sprung geht zum ersten roten, sonst gelben Lieferanten.
- **Produktionslinien** (`flows.ts`): nur in Ketten-Bäumen, zwischen gebauten Knoten (rot gestrichelt zum sichtbaren Lieferanten, wenn keiner gebaut ist oder der Abnehmer genau darauf wartet), wandernde Punkte per CSS, wenn beide laufen. Linien in andere Bäume enden an einem kleinen Anschluss-Kreis am Rand (antippen springt hin), höchstens 12 je Baum. Standard: an; in den Einstellungen ausblendbar. Bei „weniger Bewegung“ stehen die Punkte still.
- **Leistung:** Headless-Chrome mit 4× gedrosselter CPU (grob ein Mittelklasse-Handy): 60 fps mit und ohne Linien, Berechnen der Linien 1,6 ms. Auf einem echten Handy noch zu prüfen.
- **Bot:** Bei offenem Forschungs-Meilenstein forscht er die günstigsten Level, Tribut-Güter ohne Erzeuger setzen die Forschung bzw. den Knoten des Erzeugers auf seine Ziele.
- **Abgelöste Tests umgeschrieben:** Feld als Umwandlung (`food`), Leder auch aus der Gerberei, Felle aus Jäger und Pferch (`food`), Förster mit Wasser (`phase4`, `wood`), leere Plätze inkl. Brunnen (`phase4`), drei Aufstiegsbedingungen (`phase4b`, `research`, `chains`), Version v22 (`savecut`, `bauen`).

## Runde 3, Phase 5 – Bronzezeit: Verderb und Energie (0.9.8)
- **Tribut E2/E3** aus Phase 4 vom Spieler bestätigt; in SPIELDESIGN 4.1 eingetragen, Rückfrage erledigt.
- **Tribut E3→E4:** 120 Bronze, 15 Bronzemeißel, 15 Sicheln, 60 Pökelfleisch, 40 Leinen, 30 Platten, 30 Stoff – zieht Bronze, Gießerei, Salz/Pökelei, Flachs/Leinen und die Tierketten heran. Weniger als SPIELDESIGN 4.1 (300 Bronze, 200 Pökelfleisch, 100 Leinen): Bronze ist in der Sim knapp, und der Tribut soll nicht allein um Stunden verzögern.
- **Meilenstein E3→E4:** 4 Gebäude mit Energie (`{ energized: 4 }`, Teilversorgte zählen anteilig) und 150 haltbare Nahrung konserviert (`made:preserved`, Gruppe `preserved` = Pökelfleisch). „Hergestellt“ statt „im Vorrat“ (SPIELDESIGN): Vorrat wäre neben dem Tribut ein zweites Lager-Ziel.
- **Verderb** als Halbwertszeit je Gut (`ResourceDef.shelfMin`) ab Epoche 3 (`balance.spoil.fromAge`), verlustfrei für die Rücklage (Saatgut); Verlust je Minute = Bestand × ln 2 / Halbwertszeit × Faktor (`spoil%:<gut|lager|*>`). Verdorbenes ist ein eigenes Gut (Kornspeicher, Lager 60, kein Nährwert, „voll“ wird nicht gemeldet) – Grundlage für Epoche 10. Offline verdirbt es im Produktionstempo (`prodScale`), sonst wäre jede lange Pause ein Verlust.
- **Leiste:** Salz und Verdorbenes stehen in der Gruppe Nahrung, Ochsen, Flachs, Leinen in „Tiere & Stoffe“, Schlacke bei Metall, Bronzespeer in der Werkstatt – keine neue Gruppe, die Leiste bleibt ruhig.
- **Energie** als inhaltsfreie Regel (`game/energy.ts`): Zuteilung je Linie (Grundkennung, gilt für alle Stufen), nur gebaut und nur mit freier Einheit; Unterhalt nur für eingesetzte Einheiten; Versorgung = min(1, Einheiten/Gebäude) × gedeckter Unterhalt. Ochsen sind ein Gut (Ochsenzucht), damit Karren und Stall sie auch als Kosten nehmen können; gibt man Ochsen aus, sinkt die Versorgung – „Automatisch verteilen“ zieht dann die mit dem kleinsten Bonus ab.
- **Bedienung:** Kategorie Wirtschaft › Energie: Leiste über dem Baum („Ochsen 2 / 3 eingesetzt“), Antippen öffnet die Tafel mit je Gebäude einer Zeile und einem 76×48-px-Schalter, darüber „Automatisch verteilen“. Im Knoten-Blatt „Energie (Zugtiere): mit Ochse 155 %, ohne 100 %“ und ein breiter Schalter.
- **Brennstoff (PK 0.2):** über die vorhandene Werkzeugwahl – Schmelze und Saline verschleißen Holz, die Alternative Holzkohle hält dreimal so lange und gibt +25 %. Im Blatt heißt die Wahl „Brennstoff“, wenn alle Möglichkeiten keine Gegenstände sind.
- **Neue Ketten:** Saline (Wasser → Salz, Brennstoff Holz/Holzkohle), Pökelei (Fleisch + Salz + Tongefäß → Pökelfleisch), Ochsenzucht (Getreide + Wasser → Ochse), Flachsfeld (Ochse +50 %), Webstube (Flachs → Leinen), Joch und Geschirr (Wirtschaft › Energie). Schlacke aus der Schmelze (Lager, verfällt bis zur Eisenzeit), Bronzespeer aus der Gießerei. Abnehmer: Leinen → Bogner Stufe 2, Schießhaus III, Schreiber, Lazarett; Salz → Gerberei II, Kornspeicher III, Pökelei; Ochsen → Karren, Joch, Energie; Bronzespeer → Speerträger/Späher L5, Kaserne III, Stall.
- **Knochen und Quader** (Phase 4: 80 % / 79 % fehlend – die Sim-Zeile hieß „Bronzezeit“, war aber die Jungsteinzeit; jetzt stehen beide Epochen da): Gräten vom Fischer (0,25 Knochen je Fisch, ab Jungsteinzeit), Knochen von der Viehweide (1 je Leder, Bronzezeit), Steinmetz 2 statt 3 Steine je Quader, Steinbruch 1 Quader je 12 Steine als Nebenprodukt. Eine Rezeptwahl am Ahnenfeuer wäre die Alternative gewesen; eine zweite Quelle ist einfacher zu verstehen.
- **Saline 2 Wasser → 1 Salz, 4 Gänge/min** (statt 3 → 1, 3/min): Die Pökelei fraß alles Salz, Salz fehlte 56 % der Bronzezeit und blockierte Gerberei II und Kornspeicher III.
- **Metall-Grundlager 150 statt 100** (Kupfer, Zinn, Bronze): Schmelze Level 3 kostet 241 Kupfer, mehr als Grundlager + ein Metalllager fassten – der Bot hing Stunden.
- **Bot:** verteilt Energie automatisch; verfolgt Meilensteine „Gebäude mit Energie“ und „n hergestellt“ und Tribut-Güter über die ganze Kette (Forschung, Zwischengut, „n X hergestellt“ als Freischaltung). Vergleichs-Bot ohne Ochsen-Verteilen in der Sim.
- **Sim:** Versorgung (leer/voll) auch für Epoche 3 und für Bronze, Salz, Leinen; Engpässe für Jungsteinzeit und Bronzezeit getrennt; eigener Abschnitt Verderb/Energie mit E4-Bedingungen.
- **Abgelöste Tests umgeschrieben:** Version v23 (`bauen`, `savecut`, `jungstein`), „ab E4 kein Meilenstein“ gilt jetzt ab E5 (`research`), Leder nicht mehr im E4-Tribut (`food`: jetzt Leinen/Pökelfleisch).

## Hotfix 0.9.9 – Bewohner günstiger (Spieltest nach 0.9.8)
- **Anlass:** 35 leere Arbeitsplätze; Bewohner 8 kostete 12 000 Nahrung, das echte Lager in der Bronzezeit fasste 7 000 – der Bot hing 10 h bei 7 Bewohnern (78 % der Arbeitsplatz-Zeit leer).
- **Ursache:** Der Bezug „Lagergrenze der Epoche“ nahm jede Lagerstufe, die in der Epoche frei wird; Stufen wachsen ×20, echte Spieler haben sie lange nicht. Dazu lagen die Marken 7 und 8 direkt hintereinander.
- **Bezug eine Stufe tiefer** (`storeRefStageLag: 1`), **Anteil** E1 50 %, E2 60 %, ab E3 35 % (statt 85 %), **Marken** 10/20/32/45 (ages.ts, nur noch Kostenanker) und ab E5 60/78/100/128/158/190.
- **Obergrenze** `capShare: 0.6`: der nächste Bewohner kostet je Gut höchstens 60 % des jetzt füllbaren Lagers – nie unerreichbar. Gilt nur für den Kaufpreis (`residentCost`), nicht für die Kurve (`residentCostAt`), damit größere Lager die Bewohner nicht teurer machen.
- **Abgelöste Tests umgeschrieben** (`hotfix`): Marken 10/20/32/45 statt 7/8/20/35; „Aufstiegs-Bewohner ≥ 70 %“ prüft jetzt allgemein den Anker-Anteil je Epoche (vorher übersprang er Anteile < 70 %). Neu: Obergrenze, die ersten 20 höchstens 500 Nahrung.
- Kein neuer Spielstand: Kosten werden nur berechnet.

## 0.9.10 – Bewohner: Lager geben den Takt (Spieler-Idee, Mischform)
- **Spieler-Idee:** Bewohner kosten dynamisch 60 % des Freigeschalteten, höchstens 3 zum gleichen Preis, dann Lager ausbauen. **Umgesetzt als Mischform** (vom Spieler bestätigt): Kurve bleibt (billiger Anfang), Deckel 60 % des füllbaren Lagers bleibt, neu der Takt „3 zum Höchstpreis, dann Lager“. Reine 60 % hätten schon Bewohner 2 auf ~400 Nahrung gehoben und Lagerbau bestraft.
- **Höchstpreis-Kauf** = mindestens ein Gut liegt am Deckel. Ein Kauf unter dem Deckel setzt den Zähler zurück. Gespeichert: Zähler und die Grenzen der gedeckelten Güter beim ersten Höchstpreis-Kauf (`residents.capBuys`, Spielstand 24).
- **„Lager ausgebaut“** = die füllbare Grenze eines dieser Güter ist größer als damals – egal ob durch Level, neue Stufe, Forschung oder Wahl. Einfacher und fairer als „ein bestimmtes Gebäude gelevelt“.
- **Keine Sperre ohne ausbaubares Lager:** Ist für keines der gedeckelten Güter ein Lager sichtbar und nicht ausgereizt (Forschung fehlt noch), bleibt der Kauf frei – sonst säße das Dorf fest.
- **Bot:** baut bei der Sperre ein Lager der gedeckelten Güter, wenn Arbeitsplätze leer sind.
- **Abgelöste Tests umgeschrieben:** Versionsnummer v24 (`savecut`, `bauen`, `jungstein`, `bronze`).

## 0.9.11 – Bewohner lernen langsamer (Spieler: „lernen viel zu schnell“)
- **Lerntabelle** 6/16/32/80 → **12/35/75/180** Arbeitsminuten (≈ ×2,5 bis zum Hauptberuf, Level 5 ×2,25). Level 2 nicht mehr nach wenigen Minuten, der Hauptberuf ist ein Etappenziel von gut einer Stunde.
- **Migration v24 → v25:** Erfahrung stückweise umgerechnet (alte Stufengrenzen → neue), damit niemand durch das Update Level, Hauptberuf oder Fortschritt verliert. Über Level 5 zählt sie 1:1. Die Migration v19 → v20 nutzt dafür die alte Tabelle fest (`OLD_LEVEL_MIN`), weil die Erfahrung dort noch in alten Minuten steht.
- **Abgelöste Tests umgeschrieben:** v19 → v20 erwartet jetzt die umgerechnete Erfahrung (`berufe`), „Level 5“ in `phase4` aus der Tabelle statt fest 120 min, Versionsnummer v25.

## 0.9.12 – Bewohner lernen noch langsamer (Spieler: „Level 2 eher nach einer Stunde“)
- **Erst 1 h / 2,5 h / 5 h / 10 h versucht** (Spieler: Meilensteine bleiben, Balancing später): Urzeit 3 h 16, Bronzezeit 4 h 38, der Miliz-Bot stand bis zu 11 min still (Urzeit ab 2 h ausgekauft, Rinde und Fasern knapp) – Stillstand-Regel verletzt.
- **Mittelweg vom Spieler gewählt:** **30 min / 75 min / 2,5 h / 5 h** (Level 2/3/4/5). Sim: erster Hauptberuf 1 h 48, Jungsteinzeit 1 h 53, Bronzezeit 2 h 59, kein Stillstand. Meilensteine unverändert.
- **Migration v25 → v26:** dieselbe stückweise Umrechnung wie v24 → v25 (`convertXp`); die Tabelle von v25 steht fest in `migrations.ts`, damit spätere Änderungen an `balance.ts` alte Stände nicht verfälschen.
- **Bot (Miliz-Strategie):** Solange der nächste Aufstieg noch Hauptberufe verlangt, bleibt die Bürgerwehr zu (wie bei 'pro'). Wer dort steht, lernt keinen Startberuf – der Miliz-Bot kam sonst erst nach 4 h 51 in die Jungsteinzeit.
- **Abgelöste Tests umgeschrieben:** Level 5 im Berufstest aus der Tabelle statt fest 300/500 min (`berufe`), Lerntabelle in `bewohner`, Versionsnummer v26. Die Zeitgrenzen der Bot-Tests bleiben unverändert (4 h).

## Runde 3, Phase 6 – Eisenzeit/Antike: Nebenprodukte, Wasserkraft, Logistik (0.10.0)
- **Nebenprodukte blockieren nur bei Linien (Stufe I) ab Epoche 4** (`blockedFromAge` aus der Epoche der Linie, nicht der Stufe): sonst würde Holzfäller IV wegen Rinde stehen. Datenfeld `byproductsBlockFrom` setzt es ausdrücklich.
- **Ablassen statt Stillstand als Ventil:** `NodeState.dump`, 75 % Tempo (`balance.dumpSpeed`), Nebenprodukt verfällt (Statistik `dumped:`). Der Spieler entscheidet, ob er Abnehmer baut oder Tempo opfert.
- **Verwertung je blockierendem Nebenprodukt:** Schlacke → Wegebau (mit Stein), Asche → Siederei (Pottasche), Spreu → Ochsenfutter (`EnergyDef.upkeepAlt`, 2 Spreu = 1 Getreide).
- **„Grobschmiede“** statt „Schmiede“ (Name ist das Militärgebäude `b_smithy`); Rennofen 2 Erz + 1 Holzkohle → 1 Roheisen + 1 Schlacke (3/min); Grobschmiede 2 Roheisen + 1 Holzkohle → 2 Eisenbarren (1,25/min). Blei als eigene **Bleihütte** statt Rezept in der Schmelze (eigene Linie, Bronze-Schmelze bleibt schlicht).
- **Wasserkraft auf der Energie-Engine** (`water`, kein Unterhalt), 4 Wasserräder als Knoten mit `maxTier 1` (die Fluss-Plätze der Karte begrenzen sie), je Rad 2 Antriebe. Energie-Automatik wechselt auf eine stärkere Art, wenn eine Einheit frei ist (Mühle: Ochse → Wasser).
- **Logistik nach der Epoche der Linie** (Stufe I ≥ 4): ohne Träger 70 %, Tragkraft = Träger × Können × 2 Gebäude, Karren verdoppeln den stärksten Träger (verschleißen 1 je 60 min), Straßen als ungedeckeltes Gut (+0,5 % je Stück, höchstens +50 %, verfallen 0,5 %/min). Träger sind eine Tätigkeit außerhalb des Berufsbaums (`porter`).
- **Meilenstein E5:** 20 Soldaten, davon 10 Schwertkämpfer, 5 Träger (neue Bedingungen `soldiers` mit optionaler `unit`, `carriers`). **Tribut E5** aus Eisenzeit-Gütern (Waffen sind im Tribut verboten, UMBAU-PLAN 2.8 – deshalb Bleirohr statt Schwerter).
- **Soldaten entlassen** (`army.dismiss`): Die Kaserne ist in Epoche 4 auf ihrer höchsten Stufe; voll mit Speerträgern gäbe es ohne Verluste keinen Weg zum Schwertkämpfer-Meilenstein. Einfache zuerst, Ausrüstung zurück, sonst keine Erstattung.
- **Wellenziel E4 bleibt 120** (offene Frage aus Phase 5): Die Wellen werden in Phase 7 ohnehin neu aufgebaut; vorher keine Einzelkorrektur.
- **Migration v26 → v27:** Rennofen gebaut → Grobschmiede Level 1 geschenkt (der Rennofen macht kein Eisen mehr).
- **Abgelöste Tests:** Versionsnummer v27 (`savecut`, `bauen`, `bronze`, `jungstein`); `food` „Mehl und Brot gibt es (noch) nicht“ → „erst ab Epoche 4“ (sie kommen laut PK in Epoche 4 zurück); `research` E4 → E5 als erste Epoche ohne Meilenstein. Bleimine, Bleihütte und Grobschmiede ohne eigenen `ring` (die Kategorie Eisen ist Ring 4) – so zählt der Abnehmer-Test sie wie den Rennofen.
- **Bot:** Neue Kettenglieder, die selbst Ziel sind, dürfen gesparte Rohstoffe kosten (sonst sperrte das Sparen für die Eisenmine die Eisenmine selbst aus); Zeitbasis bei fortgesetztem Spielstand ab dessen Uhrzeit.
- **Karten-Phasen 6.5–6.7 (09.12.):** Die Optik der 3D-Karte baut Gemini/Antigravity in drei Schritten (Stil und Grundlage, Gebäude E1–4, Bedienung und Stimmung), Claude prüft. Wunsch des Spielers; drei kleine Aufträge statt einem großen, weil Gemini ohne Rückfragen läuft. Erst Stil-Vorschlag mit Proben, der Spieler wählt.
- **Karte realistisch (09.12.):** Der Spieler will am Ende ein realistisches Bild mit echtem 3D-Modell je Gebäude statt Low-Poly; die Proben A–C bleiben nur Zwischenstand. Tag/Nacht folgt der echten Uhrzeit, neue Einstellung „Nach Tageszeit“ (Standard) für Oberfläche und Karte, Sonnenzeiten grob nach Datum ohne Standortabfrage (keine Berechtigung nötig).
- **3D-Modelle per lokaler KI (09.12.):** Der Spieler hat einen Windows-PC mit RTX 3090 (24 GB); die Modelle aller Epochen entstehen dort kostenlos (Bild je Gebäude → Bild-zu-3D, z. B. TRELLIS/MIT), statt Abo bei Meshy/Tripo oder lückenhafter CC0-Pakete. Nur Modelle mit Lizenz für ein veröffentlichtes Spiel in der EU (Hunyuan3D fällt deshalb weg).
- **Phase 6.1 – Speichern nach jedem Antippen** (Einfang-Listener für `click`/`change` auf `window`, Speichern per `setTimeout(0)` nach den Handlern) statt jede Handlung einzeln anzufassen: deckt alle heutigen und künftigen Knöpfe ab; Speichern kostet < 1 ms (56 KB).
- **Phase 6.1 – Offline-Schritte 10 s / 30 s** (erste 2 h / danach), nie über ein Bau-Ende: 5 s wäre fast genau, aber doppelt so langsam; 30 s durchgehend ließ Fasern und Wissen in frühen Ständen um 12–35 % abweichen; 60 s brachte einen Wald-Ausreißer. Entdeckungen und Auffrischungen alle 600 s ändern das Ergebnis messbar nicht.
- **Phase 6.1 – Vergleichstest-Toleranz:** je Gut ≤ 5 % von Bestand bzw. Lager, Summe ≤ 1 %; nach mehr als 2 h bei Gütern einer Rezept-Automatik ≤ 25 % (sie pendeln mit der Schrittweite). Die alte Rechnung bleibt als `applyOfflineExact` nur für diesen Test.
- **Phase 6.1 – Rezept-Automatik höchstens bis zum Bedarf** (`maxRuns`): verhindert Überschießen in großen Schritten, online bei 0,1-s-Takten ohne spürbare Wirkung (alle Tests und Sim unverändert).
- **Phase 6.1 – Energie-Neuberechnung nur bei Änderung von min(Gebäude, Einheiten):** Das Tempo hängt nur daran; vorher löste jeder neue Ochse eine volle Neuberechnung aus.
- **Phase 6.2 – Handlung oben im Knoten-Blatt:** Reihenfolge Name/Level → Bau läuft → „Level n: Wirkung“, Kosten, Kaufknopf → Sperr-Hinweise → Ausbildung/Miliz → Beschreibung und Werte. Die Zeile „Level n“ wanderte aus der Werte-Liste über den Knopf, damit man sieht, was man kauft. Im Ausbildungsblock stehen die +1/+5-Knöpfe vor Entlassen, Nachschub und Erklärung.
- **Phase 6.2 – Abgelöste Stufe:** grau im Baum (ohne „bereit“-Pfeil), Untertitel „abgelöst“; im Blatt kein Kaufknopf mehr, sondern „Abgelöst durch …“ mit Sprung – die Stufe wirkt nicht mehr, Kaufen wäre ohnehin gesperrt.
- **Phase 6.2 – „Gelagert in“ beim Vorrat (Nahrung):** Verweis auf die Sorten statt Gebäude, weil jede Sorte ihr eigenes Lager hat und der Vorrat nur deren Summe ist.
- **Phase 6.2 – Nach einer Beförderung** öffnet sich sofort die Karte des nächsten Kandidaten (nächste Nummer, sonst der erste); dazu oben auf jeder Bewohnerkarte „Noch x können befördert werden – Weiter mit …“. Das Zeichen steht in der Pfad-Zeile, nur wenn jemand befördert werden kann, und lautet kurz „↑ x“ (grün, Vorlesetext „x Bewohner können befördert werden“): Mit „befördern“ ausgeschrieben fielen auf 360 px Karte und Dorf aus der Zeile; dazu schrumpft die aktuelle Ebene im Pfad jetzt mit (zuletzt).
- **Phase 6.2 – Verwundete auf der Karte ohne Link:** Die Karte (Wellen-Reiter) hat kein Bewohner-Blatt; Liste in eigener Datei `src/ui/wounded.tsx`, damit die Karte nicht die Militär-Oberfläche mitlädt. Kein neuer Spielstand (nur Anzeige).
- **Phase 6.2 – Tippziele:** `.usechip` überall 44 px hoch (vorher 40 px); abgelöste Stufen zeigen im Blatt keine Arbeiter, Energie, Werkzeug- oder Auslastungs-Regler mehr.
- **Phase 6.2 – Pfad-Zeile auf 360 px:** Auf Ebene 3 entfällt „Dorf“ im Pfad (Zurück führt über das Reich hin, das Haus rechts öffnet das Dorf-Blatt); bei „← Karte“ entfällt der gleichwertige Karten-Knopf; Pfad-Knöpfe nie schmaler als 44 px. Der Spieler hat „↑ n“ als Beförderungs-Zeichen bestätigt (12.12.).
- **Phase 6.3 – Ursache „nicht alle Berufe sammeln Erfahrung“:** Die Engine lässt an jeder Tätigkeit lernen (Test je Beruf). Aber 11 Berufe der Epochen 2–4 (Heiler, Erzähler, Töpfer, Sattler, Wahrsager, Kräuterkundiger, Mühlenbauer, Fuhrmann, Viehzüchter, Tuchmacher, Bader) hatten keine Tätigkeit – niemand konnte dorthin befördert werden, und damit waren auch Schreiber, Baumeister, Orakelpriester, Bader … unerreichbar; wer dort arbeitete, blieb für immer Hilfskraft Level 1. Dazu zeigte die Bewohnerkarte „lernt gerade“ auch an der Grenze.
- **Phase 6.3 – Tätigkeiten nach SPIELDESIGN 9.5/REZEPTE.md:** Heiler → Heilerhütte, Kräuterkundiger → Krankenhaus (Stufe II), Bader → Hospital (Stufe III), Erzähler → Lagerfeuer ab Epoche 2, Töpfer → Töpferei und Brennofen ab Epoche 3, Wahrsager → Ahnenfeuer ab Epoche 3, Sattler → Joch und Geschirr, Mühlenbauer → Wasserräder, Fuhrmann → Ochsenkarren ab Epoche 4, Viehzüchter → Viehweide und Schafhirte ab Epoche 4, Tuchmacher → Weberei ab Epoche 4. Neuer Datenweg `jobFrom` (Beruf ab einer Epoche, `splitStages` setzt ihn auf die Stufen-Knoten). Wer an einer Stufe mit neuem Beruf arbeitet, ist Hilfskraft, bis er befördert wird. Die Gilden-Hürde für Stufe II bleibt beim Grundberuf (die neue Gilde gründet sich erst mit dieser Stufe – sonst Sackgasse).
- **Phase 6.3 – Tätigkeiten ohne Wirkung:** Heilerhütte, Joch und Geschirr, Wasserräder und Ochsenkarren wirken unabhängig von der Besetzung (nur Lernen/Beförderung). Ob Besetzung dort etwas bringt, entscheidet Phase 14.
- **Phase 6.3 – Lernen langsamer nur ab Level 4:** Level 5 nach 10 h statt 5 h Arbeit (30/75/150/600). Level 2–4 bleiben, weil Aufstiege Hauptberufe verlangen: Mit 2 h 50 für Level 4 und Lehrlinge +10 % kam die Jungsteinzeit 20–30 min später und der Miliz-Bot stand bis zu 7 min. Dafür wirkt das Talent „Lehrlinge“ nur noch bis zum Hauptberuf (`learnRate`) – vorher machte es mit +125 % aus 5 h gut 2 h bis Level 5. Migration v27 → v28 rechnet die Erfahrung stückweise um; v25 → v26 nutzt jetzt die feste Tabelle von v26.
- **Phase 6.3 – Einheiten befördern:** Nachfolger = nächste Einheit desselben Gebäudes (die Linien aus 2.8). Kosten: was die neue Einheit außer Nahrung mehr braucht (ausgerüstet samt Ausrüstung), plus die Hälfte ihrer Nahrung (`promoteFood`); nichts wird erstattet. Zeit wie die Ausbildung der neuen Einheit (`promoteTime` 1), in derselben Schlange (Auftrag mit `from`), der Platz bleibt belegt; Abbruch gibt Kosten und Soldaten zurück. Befördert zählt nicht als „ausgebildet“ (`army.promoted` statt `trained:`). Je Schritt eine Epoche (Keulenkrieger → Speerträger, nicht direkt zum Schwertkämpfer).
- **Phase 6.3 – Miliz-Ränge:** Rekrut → Wache (3 Wellen) → Veteran (8) → Feldwebel (15) → Hauptmann (25), +5/+10/+17/+25 % Angriff und Leben, Beförderung durch den Spieler gegen Nahrung (30/80/200/500). Gezählt wird jede Welle, in der jemand gesund in der Bürgerwehr stand (`Resident.battles`); der Rang bleibt auch außerhalb der Miliz, wirkt aber nur dort. Die Berufs-Erfahrung der Miliz (Level 1–5) bleibt daneben bestehen. Rang-Kandidaten zählen beim Zeichen „↑ n“ mit.
- **Phase 6.3 – Einhandbedienung:** Die Mitte geht auf Ebene 3 ins Reich, im Berufsbaum ins Gilden-Reich, auf Ebene 2 ins Dorf (wie bisher); Untertitel „‹ Reich“. Die Übersicht (bzw. „Bewohner“ im Berufsbaum) ist ein Knopf unten links (48 px hoch, links, weil rechts die Zoom-Knöpfe stehen) mit Punkt bei offener Wahl, startbarer Forschung bzw. Beförderung. Der Tipp erscheint einmal über dem Knopf und verschwindet beim Schließen oder beim ersten Tippen auf die Mitte (`settings.centerTip`).
- **Phase 6.3 – Bewohner zu Arbeitsplätzen:** nur gemessen (Sim-Abschnitt „Phase 6.3“, Zahlen in `PROGRESS.md`), keine Änderung – siehe dort, ob es blockiert.
