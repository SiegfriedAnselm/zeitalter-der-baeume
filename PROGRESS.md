# Fortschritt

## Meilenstein 1 – Grundgerüst ✅
- Vite + TypeScript + Preact, Vitest, `npm run dev | build | test | sim`.
- Engine (`src/engine/`): Spielzustand, Tick, Rohstoffe mit Lagergrenzen, Knoten mit Stufe/Level 1–5, Kosten- und Effektformeln, Ketten mit Engpass-Erkennung, Pausieren, Bedingungen, Sichtbarkeit/„???“, Entdeckungs-Ereignisse und Chronik, Zeitalter-Aufstieg mit Doktrin, Speichern (versioniert, Migrationen), Offline-Fortschritt (2 h), Inhaltsprüfung, Bot für `npm run sim`.
- Tests: Formeln, Zahlenformat, Produktion, Engpass, Pause, Lager, Stufen/Zeitalter-Sperre, Speichern/Laden/Migration/Offline, Datenvalidierung.

## Meilenstein 2 – Navigation ✅
- Ebene 1: Dorf in der Mitte, Reiche als radialer SVG-Baum, 9 Zeitalter-Ringe (offen = durchgezogen, gesperrt = gestrichelt, Beschriftung bis Zeitalter+1).
- Ebene 2: Reich als radialer Baum, Kategorien auf ihrem Zeitalter-Ring.
- Ebene 3: Kategorie als Kette (Pfeile mit fließendem Rohstoff und Rate) bzw. Liste; Bestände mit Füllbalken.
- Breadcrumb, Zurück-Knopf, Wischgeste vom linken Rand, Escape; Hineinzoom-Animation beim Antippen.
- Zoom/Verschieben: Ziehen, Pinch, Mausrad, Knöpfe +/−/⟲.
- Sichtbarkeit: nur Erreichbares, direkter Nachbar als „???“ (mit Hinweis und Fortschritt), „neu“-Punkte bis zum Ansehen.
- Bottom Sheet (Knoten, Dorf mit Zeitalter-Aufstieg/Doktrin/Chronik, Einstellungen, Willkommen zurück).
- Rohstoffleiste (nur bekannte), Hinweis-Toasts beim Entdecken (antippen → hinspringen).
- Einstellungen: Hell/Dunkel/Auto, Zahlenformat, Export/Import, Entwicklermodus mit Tempo, Neu beginnen.
- UI-Rauchtest: `npx tsx scripts/shots.ts <ordner> [nav|wood]` (Chrome headless, Handy-Format, echte Klicks, Konsolenfehler).

## Meilenstein 3 – Holz-Kette und langsamer Start ✅
- Förster (kostenlos, 10 Bäume/min, vergrößert den Wald) → Holzfäller (1 Baum → 2 Stämme) → Sägewerk (2 Stämme → 1 Brett) → Plattenwerk (3 Bretter → 1 Platte), Holzlager (+Platz für alle Holzprodukte).
- Bewusst leicht unausgeglichene Raten, damit Engpässe wandern (Wald voll → Holzfäller; Stämme stapeln sich → Holzlager; Plattenwerk frisst Bretter → pausieren/Sägewerk leveln).
- Langsamer Start nach Drehbuch: Holzfäller nach 20 gepflanzten Bäumen (~1:50), Sägewerk nach den ersten Stämmen (~2:15), Holzlager mit dem Sägewerk, Wirtschaft beim ersten Brett, Plattenwerk nach 25 Brettern (~10 min), Gebäude bei 50 Brettern (~14 min).
- Wirtschaft › Logistik: Tragekörbe (+5 % Produktion je Level), Ordentliches Stapeln (+10 % Holzlager je Level).
- Gefühl: Zielleiste mit Fortschritt (antippbar), „???“-Karten mit Hinweis und Fortschrittsbalken, Ankunfts-Animation neuer Karten, „+1“ bei langsamer Produktion, Fortschrittsbalken zur nächsten Einheit, fließende Pfeile mit Rate, Engpass-Status („wartet auf Stämme“, „Wald voll“), Aufblitzen beim Leveln, pulsierender Knopf wenn bezahlbar, Vibration beim Kauf, Rätselhilfe „Der Sägewerk verbraucht alle Stämme – pausieren“, Pause-Knopf direkt auf der Karte, „Bezahlbar in etwa …“ im Blatt.
- Tests: Ablauf des Starts, 1 Baum → 2 Stämme, Engpässe, Lager, Verbraucher-Erkennung, alle Kosten passen in die Lager, Bot-Zeitplan.

## Meilenstein 4 – Rohstoff-Ketten Zeitalter 1–3 und Aufstieg ✅
- Nahrung (Sammler, Jäger, Feld, Mühle, Bäckerei, Kornspeicher), Stein (Steinsammler, Steinbruch, Steinmetz → Quader, Steinlager), Bronze (Kupfermine, Zinnmine, Schmelze, Gießerei → Werkzeuge, Metalllager), Gelehrsamkeit (Lagerfeuer, Schreiber, Bibliothek, Universität → Wissen), Eisen (Eisenmine, Köhlerei → Kohle, Rennofen, Hochofen), Gold (Goldwäsche, Goldmine, Münzprägung, Schatzkammer).
- Jede Kette mit Hinweisen, Entdeckungstexten und Lager; Kosten jeder Stufe nutzen die Rohstoffe ihres Zeitalters.
- Stufen-Sperre relativ zum Einführungs-Zeitalter (Stufe I im Ring der Kategorie, jede weitere Stufe ein Zeitalter später).
- Zeitalter-Aufstieg im Dorf-Blatt mit Pflicht-Doktrin (Bronzezeit: Handwerk/Handel/Krieg, Eisenzeit: Zünfte/Vorratshaltung/Eroberung), Hinweis wenn Lager zu klein, Toast „Aufstieg möglich“, Ziele bis in die Eisenzeit.
- `npm run sim -- --hours 5 --timeline`: Bot erreicht Bronzezeit nach ~26 min, Eisenzeit nach ~2,5 h.
- Reiche ohne Inhalt (Gebäude, Wissen, Glaube) sind bis zu ihrem Meilenstein über ein Flag gesperrt.

## Meilenstein 5 – Held ✅
- Reich Held: Klasse (Wahl Nahkampf/Fernkampf, endgültig bis Prestige), Angriff (Schlagstärke, -geschwindigkeit, -reichweite, Krit; Nahkampf: Flächenschlag, Rüstungsbrecher; Fernkampf: Durchschuss, Mehrfachpfeil, Gezielter Schuss), Verteidigung (Leben, Rüstung, Regeneration, Ausweichen), Fähigkeiten (je Klasse 4 aktive mit Abklingzeit: Wirbelwind, Ansturm, Erdstoß, Kampfschrei / Pfeilhagel, Giftpfeil, Falle legen, Adlerauge), Führung (Dorf-Boni inkl. mehr Offline-Zeit, ab Bronzezeit), Ausrüstung (Waffe/Rüstung/Schmuck mit Stufennamen je Zeitalter: Keule → Bronzeschwert → Eisenklinge …).
- Engine: allgemeine Wahlen (`choices`) und aktive Fähigkeiten (`ability` mit Dauer/Abklingzeit), Spielstand v2 mit Migration.
- Kampfwerte des Helden (`engine/combat.ts`), Anzeige als Werte-Tafel in allen Helden-Kategorien.
- Ruhm als neuer Rohstoff (kommt ab Meilenstein 6 aus Wellen); Angriff/Verteidigung Stufe I kosten Nahrung, damit der Held schon vor der ersten Welle trainiert werden kann.

## Meilenstein 6 – Verteidigung und Wellen ✅
- Abstrakte Kampfsimulation (`engine/combat.ts`): Gegner laufen 100 m auf die Mauer zu, Held/Türme/Fallen/Armee mit Reichweite, Zielen, Rüstungsdurchschlag, Verlangsamung, Flächenschaden; Gegner an der Mauer schlagen auf Mauer und Held.
- Gegnertypen: normal, schnell (ab Welle 3), gepanzert (ab Welle 6), fliegend (ab Bronzezeit, Welle 4); Namen je Zeitalter. Boss alle 10 Wellen. Stärke ×1,15 je Welle.
- Erste Welle wird nach 15 Brettern angekündigt (Reich Verteidigung öffnet sich) und kommt nach 2,5 min von selbst. Danach startet man Wellen selbst; ab 5 Siegen gibt es die Wachglocke für Auto-Wellen (stoppt nach einer Niederlage).
- Sieg: Ruhm + Beute (Nahrung, Stämme). Niederlage: 10 % der gelagerten Rohstoffe gehen verloren.
- Mauern (Palisade → … → Kraftfeld), Ausbesserung, Zinnen, Wachglocke, Siegesfeier; 9 Turmtypen (einer je Zeitalter) mit Spezialisierungswahl ab Level 2 (Reichweite/Mehrfachschuss/Schaden/Verlangsamung bzw. Brand, Kettenblitz); Fallen (Gruben, Fußangeln, Pech, Minen).
- Oberfläche: Wellen-Tafel in jeder Verteidigungs-Kategorie (Prognose per Probelauf, Start-Knopf, Automatik, Schlachtfeld-Leiste mit Gegnerpunkten, Mauer- und Heldenbalken, letztes Ergebnis), Wellen-Leiste oben in allen anderen Ansichten während Ankündigung/Kampf, Toasts bei Sieg/Niederlage.
- Spielstand v3 (Wellen-Zustand, laufender Kampf wird mitgespeichert).
- Bot: wählt Klasse/Spezialisierungen, startet Wellen nur bei vorhergesagtem Sieg, nutzt Fähigkeiten im Kampf. Sim (4 h): Zeitalter 2 nach ~26 min, Zeitalter 3 nach ~3 h 13 min, Welle 15 nach ~52 min.

## Meilenstein 7 – Gebäude und Militär ✅
- Reich Gebäude (ab 50 Brettern): Dorfgebäude (Langhaus, Holzfällerlager, Lagerhaus, Windmühle ab Z2, Werkstatt ab Z4) und Militärgebäude (Kaserne, Schießstand ab Z2; Stall, Schmiede ab Z3). Gebäude-Level stärken ihre Einheiten.
- Reich Militär (mit der Kaserne): Fußtruppen, Fernkämpfer, Reiterei, Kriegsgerät – 21 Einheiten über alle 9 Zeitalter (Keulenkrieger … Exo-Soldaten, Schleuderer … Drohnenpiloten, Späher … Kürassiere, Feldkanonen … Kampfroboter).
- Jede Einheit: Trupp (Truppgröße, levelbar) plus eigene Knoten für Angriff, Verteidigung, Leben, Tempo. Werte-Zeile je Einheit in der Ansicht.
- Kampf: Truppen kämpfen als eigene Verteidiger (Nahkämpfer: Reichweite aus Tempo; Fernkämpfer: feste Reichweite, treffen Fliegende), fangen 35 % des Mauerschadens ab (gemindert durch Verteidigung) und verlieren mit sinkendem Leben an Schlagkraft. Truppen-Balken in der Wellen-Tafel.
- Bot bevorzugt neue Knoten (Level 0) und pausiert Verbraucher auch für gewünschte Neukäufe.
- Bot kauft die Kaserne erst nach dem Eisenzeit-Aufstieg (spart vorher Bronze); Bretter sind im Mittelspiel knapp.
- Wellen-Balancing: Gegnerschaden wächst mit ×1,15 und überholt die Mauer schnell; Bot bleibt um Welle 18–20 hängen (gewollte weiche Wand, Feinschliff in M10).
- Feinbalancing: im Bronzezeitalter liegen Getreide/Mehl/Brot/Zinn oft am Lagerlimit, Kupfer und Stämme sind knapp (bewusst grob gelassen, Feinschliff in Meilenstein 10).

## Meilenstein 8 – Wissen, Glaube & Kultur, Wunder, alle 9 Zeitalter ✅
- Forschung (Reich Wissen ab Bronzezeit, 4 Kategorien, 28 Forschungen bis Robotik): kostet Wissen sofort und läuft dann in Echtzeit; Warteschlange mit 3 Plätzen, Abbruch erstattet Wissen. Heureka (z. B. „100 Gegner besiegt“ → Bogenschießen) halbiert die Zeit, mit Chronik-Eintrag und Hinweis. Forschungstempo als Kennzahl (Philosophie, Bildung, Schulen, Dom …).
- Zeitalter 4–9 brauchen je eine Forschung (Philosophie, Mechanik, Bildung, Schießpulver, Eisenbahn, Verbrennungsmotor) und kosten Rohstoffe ihrer Vorgänger-Ketten; je drei Doktrinen (Wirtschaft/Geist/Krieg).
- Neue Rohstoff-Ketten: Marmor (Antike), Stahl (Mittelalter), Papier/Bücher/Salpeter/Pulver (Renaissance), Dampf/Waren/Förderbänder (Industrie), Öl/Treibstoff/Strom (Moderne), Sand/Silizium/Chips/Fusion (Zukunft) – jeweils mit eigenem Lager. Erste Gebäude einer Kette kosten Rohstoffe des Vorzeitalters.
- Reich Glaube & Kultur (ab Antike): Schrein, Tempel, Priester, Pilgerweg; Theater, Bildhauer, Festspiele, Schulen; Wunder (Pyramiden, Kathedrale, Dom der Gelehrten, Kristallpalast, Stahlturm, Weltraumlift – je Zeitalter eines, Stufe I bis Level 5).
- Unendlich: Stufen laufen nach der Zukunft ohne Zeitalter-Grenze weiter; Kosten ×6 je Stufe, Lager wachsen jetzt ebenfalls ×6 je Stufe (sonst wären hohe Stufen nie bezahlbar). Späte Turm- und Einheitenkosten nutzen die neuen Rohstoffe statt riesiger Eisenmengen.
- Spielstand v4 (Forschung). Inhaltsprüfung erweitert (Forschungs-Verweise, Heureka-Bedingungen, Zeitalter-Forschung) und neuer Test: Stufe-I-Kosten und Aufstiegskosten passen in die Lager.
- Bot forscht (Zeitalter-Forschung zuerst) und spart für den günstigsten fehlenden Neubau (sonst baute er nie die Eisenmine). Sim (20 h): Z2 27 min, Z3 2 h 43, Z4 5 h 2, Z5 7 h 10, Z6 10 h 47, Z7 18 h 9, beste Welle 59.
- Behoben: Entdeckungs-Hinweis für Wahlen (Turm-Spezialisierung) stürzte ab, weil er einen Knoten mit der ID der Wahl suchte.

## Meilenstein 9 – Prestige „Neues Zeitalter der Menschheit“ ✅
- Ab der Antike im Dorf-Blatt: zeigt die Vermächtnis-Punkte (15 × (Zeitalter − 3)² + beste Welle × 0,5 + Level / 15, plus Chronisten-Bonus), Zwei-Schritt-Bestätigung.
- Setzt alles zurück (Rohstoffe, Knoten, Forschung, Wellen, Held, Wahlen, Doktrinen); es bleiben Vermächtnis-Knoten, -Punkte, Bestwerte und die Spielzeit. Chronik behält die letzten Einträge.
- Reich Vermächtnis (radial wie alle Reiche, ab Antike bzw. nach dem ersten Prestige von Anfang an): Wachstum (Fleißige Hände, Vorräte der Ahnen, Überliefertes Handwerk, Treue Verwalter), Erbe (Heldensagen, Kriegerblut, Meisterschaft = schnellere Fähigkeiten, Alte Schriften, Erbe der Ahnen = späteres Start-Zeitalter, Chronisten), Völker (Wahl je Durchgang: Wald-, Berg-, Reiter-, Händlervolk).
- Spielstand v5 (Vermächtnis-Daten). Bot/Sim: `npm run sim -- --prestige 4` spielt mehrere Durchgänge. Sim (16 h): bis Antike 5 h 2 → 4 h 4 → 2 h 15 → 2 h 28.

## Meilenstein 10 – Feinschliff ✅
- PWA: Web-App-Manifest, PNG-Symbole (aus `public/icon.svg` per `npx tsx scripts/icons.ts`), Service Worker mit Offline-Cache (App-Hülle + Schriften, „erst Cache, im Hintergrund aktualisieren“), nur im fertigen Build aktiv. Prüfung: `npm run build && npx tsx scripts/pwa-check.ts` (Worker aktiv, Neuladen ohne Netz klappt).
- Export/Import: Logik in `engine/save.ts` (`exportText`/`importText`, Kennung `ZDB1:`, UTF-8-sicher, nimmt auch rohes JSON), dazu Speichern als Datei und Laden aus Datei in den Einstellungen. Test vorhanden.
- Animationen: großes Banner beim Zeitalter-Aufstieg und beim Prestige (mit Ring-Welle, berücksichtigt „Bewegung reduzieren“); vorhandene Level-, Entdeckungs- und Kampf-Animationen geprüft.
- Ziel-Leiste reicht jetzt über Wellen, Forschung, Kaserne, Antike, Wunder und Prestige bis zur Zukunft; Level-Zahlen kommen aus den Zeitalter-Daten. Test prüft alle Verweise.
- Balancing per Sim (30 h, ohne Prestige): Z2 27 min, Z3 2 h 43, Z4 5 h 2, Z5 8 h 2, Z6 15 h 2, Z7 ≈ 25 h – jeder Abstand länger als der vorige (27 min → 2 h 16 → 2 h 19 → 3 h → 7 h → 10 h). Mit Prestige ab Antike: 5 h → 4 h → 2 h 15 je Durchgang.
- Hellmodus per Bildschirmfoto geprüft.

## Umbau Runde 2 – Phase 1: Design-Grundlage und Kernsystem ✅
- `SPIELDESIGN.md` ist wieder die vollständige Quelle: Regeln aus `PROJEKTWISSEN.md` B und E und `UMBAU-PLAN.md` Abschnitt 2 eingearbeitet, Überholtes als [VERALTET] markiert, Kommendes als [GEPLANT: Phase N].
- Level multiplikativ (×1 / 1,5 / 2,2 / 3,2 / 4,6), neue Stufe ×3 auf Level 5. Verarbeiter haben steilere Levelkosten, ab Level 4 kosten Level veredelte Güter.
- Holz-Kette 1 Baum → 5 Stämme → 10 Bretter → 5 Platten. Ein Test prüft die 120-%-Regel für alle Ketten. Bearbeitungszeit je Stück wird angezeigt.
- Auslastungsregler 0/25/50/75/100 % (Karte und Blatt) statt Pause. Verbraucher lassen eine Reserve (Bäume nie unter 10). Bestände zeigen +Herstellung/−Verbrauch/netto, dazu eine Engpass-Zeile.
- „Benötigt“-Liste auf gesperrten Knoten (✓/rot, antippbar, springt hin). Neues Rohstoff-Blatt mit „Hergestellt von“ und „Wird gebraucht für“, erreichbar über die Rohstoffleiste und die Bestände.
- Nebel: Ringe erst im eigenen Zeitalter, pro Kette nur der nächste Schritt, „???“ für direkte Nachbarn.
- Lieferung startet bei 100 % und wächst multiplikativ (Tragekörbe, neu: Trampelpfade, Ochsenkarren).
- Forschungs-Boni auf +10 % bzw. +15 % gesenkt.
- Speicherstand Version 6 mit Migration (Pause → Auslastung 0 %), Test lädt einen alten Stand.
- Prüfungen: 89 Tests grün, Typprüfung und Build ok. UI-Rauchtest (`npx tsx scripts/shots.ts <ordner> chain` und `nav`) bei 360 px, hell und dunkel, ohne Konsolenfehler.
- Sim (`npm run sim`), alle Ziele erfüllt:
  - erste Bretter 3:47
  - Förster I Level 5 nach 11:41
  - erste Platten 16:02
  - längster Stillstand 1:10
  - Zeitalter 2 nach 23:41
  - weiter: Z3 2 h 02, Z4 4 h 45, Z5 8 h 06, Z6 8 h 44. Im 60-h-Lauf Z7 nach etwa 1 d 4 h, Z9 nach etwa 1 d 10 h.

### Bitte auf dem Handy testen
1. Neues Spiel: Fühlen sich die ersten 5 Minuten bis zu den ersten Brettern gut an, oder zu zäh?
2. Holz-Kette: Ist der Auslastungs-Knopf auf der Karte (tippt 100 → 75 → 50 → 25 → 0 %) gut zu treffen und verständlich?
3. Sägewerk antippen: Ist der Regler Pause/25/50/75/100 % im Blatt gut bedienbar, und sind „Verbraucht/Liefert/Bearbeitung“ verständlich?
4. Das „???“ unter dem Sägewerk: Ist die Benötigt-Liste klar, und springt ein Tipp auf „200 Bretter hergestellt“ zum Rohstoff?
5. Einen Rohstoff oben in der Leiste antippen: Hilft „Wird gebraucht für“, und führen die Chips an die richtige Stelle?
6. Engpass-Zeile unter den Beständen: Stimmt der Hinweis mit dem überein, was du siehst (z. B. „Sägewerk wartet auf Stämme“)?
7. Bleiben die Bäume wirklich bei 10 stehen, wenn der Holzfäller mehr will?
8. Nebel: Siehst du in Rohstoffe und im Dorf nur den Steinzeit-Ring? Erscheinen Bronze & Co. erst nach dem Aufstieg?
9. Ab Level 4 kostet der Förster Bretter statt Bäume: Wirkt das logisch oder überraschend?
10. Alter Spielstand: Lädt er ohne Fehler, und sind pausierte Glieder jetzt auf 0 %?

## Umbau Runde 2 – Phase 1b: Kosten und Offline ✅
Nach dem ersten Spieltest von Phase 1 war das Spiel zu schnell.
- Levelkosten ×2,2 je Level (Verarbeiter ×2,5) statt ×1,6/×1,8.
- Level 4 und 5 brauchen zusätzliche Rohstoffe des Zeitalters (Förster I: Level 4 + Nahrung, Level 5 + Nahrung + Steine). Die alten „späten Kostensätze“ sind entfernt, weil Level 4 dadurch billiger war als Level 3.
- Lager wachsen geometrisch (×2,6 je Level), damit Level 5 hineinpasst.
- Offline-Leistung: Steinzeit 20 %, +10 % je Zeitalter, Zukunft 100 %; Grenze 8 h statt 2 h. „Willkommen zurück“ zeigt die Leistung an.
- Zielzeiten (aktiv) in SPIELDESIGN.md: 20 / 30 / 35 / 45 / 55 / 70 / 90 / 120+ h je Aufstieg. Vorerst nicht eingestellt, weil Zeitalter 1 noch zu wenig Inhalt hat.
- Prüfungen: 92 Tests grün, Typprüfung ok, UI-Rauchtest `chain` ohne Konsolenfehler.
- Sim (12 h): erste Bretter 3:42, Förster I Level 5 nach 41:41 (vorher 11:41), erste Platten 16:07, Zeitalter 2 nach 23:41 (unverändert, der Aufstieg hängt an Leveln und Grundkosten), Zeitalter 3 nach 3 h 46 (vorher 2 h 02), Zeitalter 4 nicht mehr innerhalb von 12 h (vorher 4 h 45). Längste Wartezeit ohne Kauf ab etwa 8 h: 15–20 min.

### Bitte auf dem Handy testen
1. Neues Spiel: Fühlen sich die Level 2–5 des Försters jetzt spürbar teurer an?
2. Förster Level 4: Steht Nahrung in den Kosten, und ist klar, woher sie kommt?
3. Förster Level 5: Stehen Nahrung und Steine in den Kosten?
4. Wird der Lagerausbau (Holzlager, Kornspeicher, Steinlager) jetzt wichtiger, ohne dass etwas unbezahlbar hängt?
5. Spiel schließen, ein paar Minuten warten, wieder öffnen: Zeigt „Willkommen zurück“ die 20 % Leistung, und wirkt die Menge plausibel?
6. Ist der Weg bis zur Bronzezeit (noch etwa 25 min) zu kurz? Das ist der nächste Hebel.

## Startbildschirm ✅
- Neuer Startbildschirm vor dem Spiel: Weiterspielen, Neues Spiel (mit Bestätigung und „Erst sichern“), Spielstand laden (Datei oder Text), Sichern als Datei, Löschen (mit Bestätigung), Version mit „Was ist neu?“.
- Nach großen Updates (Kennzeichen `newGame` in `src/data/changelog.ts`) empfiehlt er ein neues Spiel.
- Offline-Fortschritt wird erst beim Weiterspielen verrechnet; auf dem Startbildschirm steht die Zeit still.
- Einstellungen: „Neu beginnen“ ersetzt durch „Zum Startbildschirm“.
- Prüfungen: 92 Tests grün, Build ok, UI-Rauchtest `title` (hell und dunkel) und `chain` ohne Konsolenfehler.

### Bitte auf dem Handy testen
1. App öffnen: Erscheint der Startbildschirm mit deinem Dorf, der Spielzeit und dem Hinweis auf ein neues Spiel?
2. „Weiterspielen“: Kommt „Willkommen zurück“ mit der Offline-Leistung?
3. „Neues Spiel“ → „Erst sichern“: Landet eine Datei auf dem Handy?
4. „Spielstand laden“ mit dieser Datei: Ist alles wieder da?
5. Einstellungen → „Zum Startbildschirm“ und zurück: Läuft das Spiel normal weiter?
6. „Löschen“ → „Endgültig löschen“: Bleiben danach nur „Neues Spiel“ und „Spielstand laden“?

## Umbau Runde 2 – Phase 2: Nahrung und Tiere ✅
- Nur noch ein Rohstoff **Nahrung**: Getreide, Mehl, Brot, Mühle und Bäckerei sind entfernt. Neu ist der Fischer. Das Feld liefert jetzt Nahrung, der Kornspeicher heißt Nahrungslager, die Windmühle gibt +10 % Nahrung.
- Alle Brot-Kosten sind ersetzt, ebenso die Rezepte (Gelehrte, Priester), Zeitalter-Kosten, Forschung („Kalender“), Hinweise, Sim und Rauchtest.
- **Weide** ab der Bronzezeit mit Schafhirte → Weberei (2 Wolle → 1 Stoff), Hühnerhof (Federn + Eier), Viehweide (Leder + Fleisch/Milch) und Scheune. Wolle, Stoff, Federn und Leder kommen nur von Tieren.
- Die Weide hat Auslastungsregler, Reserve (Wolle 10), Benötigt-Liste, „Wird gebraucht für“ und Nebel wie alle Ketten. Der 120-%-Test deckt die Weberei ab und prüft das jetzt ausdrücklich.
- **Abnehmer:**
  - Stoff und Leder für den Aufstieg in die Eisenzeit
  - Zusatz-Rohstoffe der Bronzezeit-Level 4–5
  - Federn für Pfeile (Türme, Schießstand, Fernkämpfer, Heldenbogen, Jäger)
  - Leder für Rüstungen, Ausbildung, Kaserne und Stall
- **Engine:**
  - Ein Knoten kann mehrere Produkte haben. Nebenprodukte laufen mit eigener Rate, und das Blatt zeigt sie unter „Dazu“.
  - Gebaute Knoten bleiben sichtbar.
  - Inhaltliche Spielstand-Migrationen liegen in `src/data/migrations.ts`.
- **Spielstand Version 7:**
  - Umrechnung: 1 Getreide = 1, 1 Mehl = 3, 1 Brot = 2 Nahrung (Bestände und „hergestellt“).
  - Mühle und Bäckerei werden mit allen bezahlten Leveln erstattet, mit einem Eintrag in der Chronik.
  - Ein Test lädt einen alten v6-Stand.
- **Prüfungen:**
  - 104 Tests grün, Typprüfung und Build ok.
  - UI-Rauchtest `npx tsx scripts/shots.ts <ordner> animals` (Nahrung, Rohstoffe in der Bronzezeit, Weide, Nebel, Blätter) und `nav` bei 360 px, hell und dunkel, ohne Konsolenfehler.
- **Sim** (`npm run sim`, 12 h): Die Phase-1-Ziele sind weiter erfüllt.
  - erste Bretter 3:42
  - längster Stillstand 1:40
  - Zeitalter 2 nach 24:41
  - Zeitalter 3 nach 2 h 53 (vorher 3 h 43), Zeitalter 4 nach 7 h 52
- **Weide in der Sim:**
  - erste Wolle 51 s nach Zeitalter 2
  - erster Stoff nach 3 min 36 s
  - erste Federn nach 5 min 51 s
  - erstes Leder nach 16 min 16 s
- **Bronzezeit:** Nichts liegt dauerhaft am Lagerlimit (≥ 75 % der Zeit). Vorher waren es Stämme 81 % und Bäume 77 %; Federn liegen jetzt 64 %, Wolle 54 % der Zeit am Limit.
  - „Dauerhaft fehlend“ (≥ 50 % fast leer und Käufe blockiert) bleiben Bronze (60 %) und Bretter (54 %).
  - Vor Phase 2 waren es Bronze 52 % und Quader 50 %, Bretter lagen bei 43 %.
  - Der gierige Bot gibt diese Hauptwährungen sofort wieder aus. Siehe „Bekannte Probleme“.

### Bitte auf dem Handy testen
1. Alter Spielstand: Steht in der Chronik „Getreide, Mehl und Brot wurden zu … Nahrung“? Ist die Nahrung entsprechend gestiegen, und sind Mühle und Bäckerei erstattet?
2. Rohstoffleiste: Sind Getreide, Mehl und Brot verschwunden und nur noch „Nahrung“ übrig?
3. Nahrung in der Steinzeit: Erscheint der Fischer erst nach dem Jäger und das Feld erst nach dem Fischer? Ist das Tempo gut?
4. Bronzezeit → Rohstoffe: Taucht die Weide erst nach dem Aufstieg auf (vorher kein „???“)?
5. Weide: Sind Weberei und Hühnerhof erst nach dem Schafhirten sichtbar, die Viehweide erst nach dem Hühnerhof? Ist die Benötigt-Liste verständlich?
6. Weberei: Bleiben 10 Wolle liegen? Lässt der Regler 0–100 % Wolle für Bauten zurückhalten?
7. Viehweide antippen: Sind „Liefert … Leder“ und „Dazu … Nahrung“ verständlich?
8. Federn, Stoff oder Leder in der Leiste antippen: Passen „Wird gebraucht für“ und die Chips?
9. Fühlt sich der Weg in die Eisenzeit (braucht jetzt 40 Stoff und 25 Leder) gut an oder zu zäh?
10. Liegen Wolle oder Federn auf Dauer voll im Lager? Fehlen Bretter oder Bronze ständig?

## Umbau Runde 2 – Phase 2b: Anpassungen nach Phase 2 ✅
- **Kosten nach Position in der Kette:** Jedes Verarbeitungsglied kostet ×1,8 gegenüber seinem Lieferanten, beim Bauen und je Level (`balance.costPerChainStep`). Die Kettenschritte rechnet die Engine aus den Daten (`chainSteps`).
  - Holz: Förster (weiter kostenlos) und Holzfäller wie bisher, Sägewerk 54 statt 30 Stämme, Plattenwerk 130/130 statt 40/40.
  - Nahrung, Kupfer/Zinn, Steinsammler/Steinbruch bleiben ×1. Lager behalten ihre Preise.
  - Gewünscht war etwa ×2. Mit 2 lag Zeitalter 2 über 30 min, siehe `ENTSCHEIDUNGEN.md`.
- **Zweit-Rohstoff ab Level 2:** Sägewerk und Plattenwerk kosten ab Level 2 zusätzlich Steine (Sägewerk Level 2: 135 Stämme + 18 Steine). Alle anderen Verarbeiter kosten schon Rohstoffe aus fremden Ketten; ein Test prüft das für alle.
- **Wellen starten nie von selbst:**
  - Die erste Welle wird nur angekündigt (Toast, Chronik, Leiste „Plünderer am Waldrand – vorbereiten, dann ‚Welle 1 starten‘“).
  - Die Wachglocke bleibt die einzige Automatik, und man schaltet sie selbst ein.
  - Ziel-Leiste: „Plünderer warten am Waldrand. Errichte zuerst eine Palisade.“ und „Tippe auf ‚Welle starten‘, wenn du bereit bist, und wehre drei Wellen ab.“
- **Gegner-Blatt** (Knopf „Gegner“ in der Wellen-Tafel):
  - aktuelle und nächste Welle je Gegnertyp mit Name, Anzahl, Leben, Schaden, Tempo, Rüstung und fliegend
  - der nächste Boss mit seiner Welle
  - das Wachstum je Welle und die eigene Stärke (Held, Türme, Fallen, Truppen, Mauer)
  - Alles kommt aus `planWave` und den Kampfwerten (`waveGroups`, `ownStrength`).
- **Pfeile in Ketten** gibt es nur noch, wo ein Glied das Produkt des vorigen verbraucht (`feedsInto`). Zwischen Sammler, Jäger, Fischer und Feld steht kein Pfeil mehr, ebenso zwischen Kupfer- und Zinnmine und zwischen Steinsammler und Steinbruch.
- **Toasts** erscheinen über dem offenen Blatt (CSS-Variable `--sheet-h`) und verdecken den Hauptknopf nicht mehr.
- **Begleitende Änderungen:**
  - Zeitalter 2 kostet 20 statt 30 Platten.
  - Das Holzlager gibt +140 statt +90 je Level-Grundwert, das Stämme-Grundlager fasst 70 statt 50.
  - Das Holzlager erscheint erst ab 65 Stämmen oder mit dem Sägewerk.
- **Bot:** Er spart bei Neubauten zuerst für neue Kettenglieder und schont dabei die Eingänge des Herstellers (z. B. Bäume, wenn er für das Sägewerk Stämme spart). Wellen startet er nur bei vorhergesagtem Sieg.
- **Plan:** `UMBAU-PLAN.md` enthält jetzt Schilf → Seilerei → Seile (Phase 3) und „Epoche 2 erst ab Welle 50“ (Phase 8). Beides ist noch nicht umgesetzt.
- **Spielstand Version 8:**
  - Die Migration entfernt den Wellen-Countdown.
  - Ein Test lädt einen v7-Stand: Die Welle startet nicht von selbst und lässt sich danach von Hand starten.
- **Prüfungen:**
  - 111 Tests grün, Typprüfung und Build ok.
  - UI-Rauchtest `npx tsx scripts/shots.ts <ordner> phase2b` (Nahrung, Holz mit Pfeilen, Sägewerk-Blatt mit Toast, wartende Welle, Gegner-Blatt) bei 360 px, hell und dunkel. Dazu `waves`, `nav`, `chain` und `animals`. Keine Konsolenfehler.
- **Sim** (`npm run sim`, 12 h). Die Phase-1-Ziele halten:
  - erste Bretter 4:27 (vorher 3:42)
  - längster Stillstand 2:25 (vorher 1:40)
  - Zeitalter 2 nach 28:56 (vorher 24:41)
  - Zeitalter 3 nach 3 h 49 (vorher 2 h 53), Zeitalter 4 nach 10 h 53 (vorher 7 h 52)
  - erste Platten nach 24:12 statt etwa 15 min: eine gewollte Folge des teureren Plattenwerks, begründet in `ENTSCHEIDUNGEN.md`

### Bitte auf dem Handy testen
1. Holz: Kostet das Sägewerk 54 Stämme und ab Level 2 zusätzlich Steine? Kostet das Plattenwerk 130 Bretter + 130 Stämme? Fühlt sich der Weg zu den ersten Platten noch gut an, oder ist er zu zäh?
2. Erscheint das Holzlager jetzt erst nach dem Sägewerk (oder bei fast vollem Stämme-Lager)? Ist das Stämme-Lager (70) am Anfang nie im Weg?
3. Nahrung: Stehen Sammler, Jäger, Fischer und Feld ohne Pfeile untereinander? Sind die Pfeile in der Holz-Kette noch da?
4. Erste Welle: Kommt nach der Ankündigung kein Angriff von selbst, auch nicht nach langem Warten oder offline? Sind die Texte in der Leiste und im Ziel verständlich?
5. Wachglocke: Läuft die Automatik nur, wenn du sie einschaltest? Geht sie nach einer Niederlage aus?
6. Tippe in der Wellen-Tafel auf „Gegner“: Sind Anzahl, Leben, Schaden, Tempo, Rüstung und „fliegend“ verständlich? Hilft der Vergleich mit der eigenen Stärke bei der Entscheidung, die Welle zu starten?
7. Öffne ein Blatt (z. B. Sägewerk) und warte auf einen Hinweis: Erscheint er über dem Blatt, und bleibt „Leveln auf 2“ frei tippbar?
8. Alter Spielstand mit laufendem Wellen-Countdown: Wartet die Welle nach dem Laden auf dich?
9. Bronzezeit: Reichen 20 Platten für den Aufstieg? Liegen Stämme oder Nahrung auffällig oft voll im Lager?

## Umbau Runde 2 – Phase 2c: Gegner-Wissen nur durch Aufklärung ✅
- **Ohne Aufklärung** zeigt die Wellen-Tafel nur Wellennummer, „Boss“, das letzte Ergebnis und die eigenen Werte (Held, Türme, Mauer). Statt der Prognose steht: „Wie stark die Gegner sind, weißt du nicht.“
- **Neue Kategorie Aufklärung** im Reich Verteidigung. Sie erscheint mit der ersten angekündigten Welle. Ihre Knoten haben Level 1–5, Stufen, Kosten aus dem Zeitalter, Nebel und Benötigt-Liste:
  - **Spähtrupp:** Level 1 Anzahl und Gegnertypen, Level 2 Leben und Schaden (+3 % Ruhm je Level)
  - **Kundschafter** (ab Spähtrupp Level 2): Level 1 Tempo, Rüstung, fliegend; Level 3 Boss-Werte (+2 % Gegner langsamer)
  - **Kriegsrat** (ab Kundschafter Level 3): Level 1 übernächste Welle; Level 3 Sieg-Prognose (+3 % Turmschaden)
  - Welches Wissen woher kommt, steht in den Daten (Effekt `intel`, Namen in `combat.intel`).
- **Gegner-Blatt:** zeigt nur freigeschaltete Werte, den Rest als „???“ mit Hinweis auf den Knoten. Antippen springt hin. Unbekannte Knoten werden als „weitere Aufklärung“ umschrieben. Die eigene Stärke ist immer sichtbar.
- **Knoten-Blatt** der Aufklärung: Liste „✓ … / ab Level N: …“. Nebenbei behoben: Lange Werte im Blatt überdeckten die Beschriftung „Jetzt“.
- **Engine:** `scoutReport` liefert nur das freigeschaltete Wissen. Die UI holt Gegnerwerte und Prognose nur noch daraus.
- **Bot:** Er entscheidet intern weiter mit dem Probelauf, kauft die Aufklärung aber mit (Spähtrupp nach 12 min, Prognose nach etwa 78 min).
- **Plan:** In `UMBAU-PLAN.md` stehen bei Phase 6 die Held-Ultimates (ab Welle 50, 100, 150 …; Grenzen nach Phase 8 festlegen). Noch nicht umgesetzt.
- **Spielstand:** Keine neue Version, der Zustand ändert sich nicht. Ein Test lädt einen v8-Stand, und es gibt keine geschenkte Aufklärung.
- **Prüfungen:**
  - 117 Tests grün, Typprüfung und Build ok. Neu getestet: ohne Aufklärung keine Gegnerwerte und keine Prognose in den UI-Daten; jedes Level schaltet genau sein Wissen frei; jedes Wissen hat genau einen Knoten.
  - UI-Rauchtest `npx tsx scripts/shots.ts <ordner> phase2c` (Wellen-Tafel und Gegner-Blatt ohne, teilweise und voll, Kategorie, Kundschafter-Blatt, Sprung aus „???“) bei 360 px, hell und dunkel. Dazu `phase2b`, `waves`, `nav`, `chain`, `animals` und `research`. Keine Konsolenfehler.
- **Sim** (`npm run sim`, 12 h). Die Phase-1-Ziele halten:
  - erste Bretter 4:27
  - längster Stillstand 2:25
  - Zeitalter 2 nach 26:51
  - Zeitalter 3 nach 3 h 31, Zeitalter 4 nach 9 h 48
  - Bronzezeit: nichts mehr dauerhaft am Lagerlimit (in 2b lagen Stämme und Nahrung 75 % der Zeit voll). Bretter fehlen weiter 70 % der Zeit.

### Bitte auf dem Handy testen
1. Wellen-Tafel ohne Aufklärung: Steht dort keine Prognose mehr, aber Wellennummer, „Boss“, letztes Ergebnis und deine Werte?
2. Erscheint die Kategorie „Aufklärung“ mit der ersten angekündigten Welle? Ist der Spähtrupp sofort kaufbar?
3. Gegner-Blatt ohne Aufklärung: Sind die „???“-Zeilen verständlich? Springt das Antippen zum richtigen Knoten?
4. Spähtrupp Level 1 und 2: Erscheinen erst Anzahl und Typen, dann Leben und Schaden?
5. Kundschafter Level 1 und 3: Kommen Tempo, Rüstung, fliegend und dann die Boss-Werte dazu?
6. Kriegsrat Level 1 und 3: Erst die übernächste Welle, dann die Prognose in Tafel und Blatt?
7. Fühlen sich die Kosten richtig an? Ist die Prognose ein spürbares, aber erreichbares Ziel?
8. Alter Spielstand: Ist die Prognose nach dem Laden weg, bis du den Kriegsrat auf Level 3 hast?
9. Blätter allgemein: Überdeckt nichts mehr die Beschriftungen links (z. B. „Jetzt“)?

## Umbau Runde 2 – Phase 3: Gegenstände, Schmiede, Schilf und Seile ✅
- **Schilf** (neue Kategorie im Reich Rohstoffe, erscheint mit dem Sägewerk):
  - Schilfsammler → Seilerei → Seile, Lager Schilfschuppen
  - Seile brauchen: Sägewerk ab Level 2 (+ Steine), Palisade ab Level 2, Langhaus, Holzfällerlager, Bogenbauer
  - Tragekörbe kosten Schilf statt Bretter
- **Waffenkammer** (neue Kategorie, erscheint mit dem Holzturm, Lager Zeughaus):
  - Spitzenmacher (Stein → Pfeilspitzen)
  - Pfeilmacher (Brett + Spitzen → Pfeile, ab Stufe II mit Federn)
  - Bogenbauer (Z2, Bretter + Seil → Bogen)
  - Rüstmacher (Z2, Leder → Rüstung)
  - Waffenschmied (Z3, Eisen + Brett → Schwert)
- **Sockel:** Schwerter 2, Rüstungen 2, Bögen 1. Im Blatt steht „Sockel: n (leer)“, der Kopf sagt „Gegenstand“.
- **Abnehmer umgestellt** (Einzelheiten in `ENTSCHEIDUNGEN.md`):
  - Pfeile statt Federn: Holzturm (Stufe II, ab Level 2), Bogenturm, Schießstand, Jäger II, Fernkämpfer
  - Bögen: Fernkämpfer (Schleuderer zahlen Spitzen), Held-Fernwaffe
  - Rüstungen: Truppen ab Stufe II, Held-Rüstung
  - Schwerter: Truppen ab der Eisenzeit, Held-Nahkampfwaffe Stufe III
- **Engine:**
  - Rezept je Stufe (`tierInputs`, `convertInput`, `allInputs`)
  - `usedFor` liest jetzt auch `cost.second` (Fehler behoben: Die Steine des Sägewerks fehlten unter „Wird gebraucht für“)
  - Felder `sockets` und `item` an Rohstoffen
- **Oberfläche:**
  - Kategorien im Reich werden je Ring verzahnt, damit Beschriftungen nicht überlappen.
  - Die Kopfzeile der Kategorie bricht um.
- **Spielstand:** keine neue Version (keine neuen Zustandsfelder). Ein Test lädt einen v8-Stand: neue Güter 0, alles läuft.
- **Prüfungen:**
  - 125 Tests grün (neu `tests/phase3.test.ts`), Typprüfung und Build ok.
  - Der 120-%-Test deckt jetzt Seilerei und Pfeilmacher ab.
  - UI-Rauchtest `npx tsx scripts/shots.ts <ordner> phase3` (Schilf-Kette, Waffenkammer, Reich Rohstoffe, Blätter Schwerter/Seile/Pfeilmacher/Sägewerk) bei 360 px, hell und dunkel. Dazu `phase2c`, `phase2b`, `waves`, `nav`, `chain` und `animals`. Keine Konsolenfehler.
- **Sim** (`npm run sim`, 12 h):
  - erste Bretter 4:27 ✓, längster Stillstand bis Z2 2:30 ✓, Zeitalter 2 nach 27:51 ✓
  - Zeitalter 3 nach 2 h 50, Zeitalter 4 nach 8 h 56
  - erstes Schilf 5:37, **erste Seile 8:12** (Sägewerk Level 2 erst nach 31:41)
  - erste Pfeilspitzen 30:12, **erste Pfeile 30:57**, erste Bögen 1 h 24, **erste Rüstung 1 h 24**, **erstes Schwert 3 h 20**
  - Bronzezeit: Pfeile 77 % der Zeit am Lagerlimit (wenige Abnehmer, der Pfeilmacher stoppt dann von selbst), Bretter fehlen 80 % der Zeit (vorher 70 %)
- **Pushen:** ab jetzt nach jedem Commit automatisch (`CLAUDE.md`, `UMBAU-PLAN.md` Abschnitt 3).

### Bitte auf dem Handy testen
1. Erscheint „Schilf“ im Reich Rohstoffe, sobald das Sägewerk steht? Sind die ersten Seile da, bevor du das Sägewerk auf Level 2 bringen willst?
2. Sägewerk-Blatt: Stehen bei Level 2 Stämme, Steine und Seile als Kosten?
3. Palisade: Level 1 ohne Seile, Level 2 mit Seilen?
4. Erscheint die Waffenkammer mit dem Holzturm? Laufen Spitzenmacher und Pfeilmacher flüssig, ohne dir die Bretter wegzufressen?
5. Blatt eines Gegenstands (z. B. Seile, Pfeile, Schwerter antippen): Steht oben „Gegenstand“, darunter „Sockel: n (leer)“ und „Wird gebraucht für“?
6. Holzturm Level 2 und Bogenturm: Kosten sie jetzt Pfeile statt Federn?
7. Pfeilmacher Stufe II: Braucht er Federn, und zeigt das Blatt das an?
8. Truppen und Held ab der Bronzezeit: Fühlen sich die Kosten mit Bögen, Rüstungen und Schwertern machbar an?
9. Reich Rohstoffe in der Eisenzeit: Überlappen Beschriftungen der Kategorien noch irgendwo?
10. Alter Spielstand: Lädt er, und stehen Schilf, Seile und Gegenstände auf 0?

## Umbau Runde 2 – Phase 4: Gilden – Bewohner und Berufe ✅
- **Neues Reich „Gilden“** (Ring 1, erscheint mit dem Holzfäller):
  - Wohnhaus mit „Bewohner aufnehmen“ (erster gratis, dann 6 Nahrung ×1,5, nach dem ersten Stoff + Stoff), Platzgrenze 3 + 5 je Wohnhaus-Level, kein Unterhalt.
  - Je Beruf eine Gilde mit Gilden-Level (+15 % Leistung je Level, „Holzfäller L3“ = ×1,45) und zwei Talenten (Lehrlinge: schneller lernen, Meisterstück).
  - Berufe aus B.5 (14 bis Zeitalter 3, später Baumeister bis Physiker; Miliz ab Z4 nur als Daten). Jedes Kettenglied hat einen Beruf.
- **Bewohner:** Name und Geschlecht aus dem gespeicherten Zufallsgenerator, Fähigkeit je Beruf, Lernen nur im ausgeübten Beruf (abnehmende Kurve, Obergrenze ×1,8), auch offline.
- **Arbeitsplätze:** jedes Glied hat je Stufe einen Platz; leer arbeitet es mit 65 %. Automatisches Einteilen (abschaltbar), selbst Eingeteilte bleiben, wo sie sind.
- **Verwundung und Krankenhaus:** Verlorene Wellen verwunden Bewohner (5 min Ausfall), das Krankenhaus (Dorf) heilt schneller.
- **Oberfläche:**
  - Bewohnerkarte (Arbeitsplatz wechseln, Fähigkeitsbalken, unbekannte Berufe als „???“).
  - Bewohner-Menü (aus Wohnhaus und Dorf-Blatt).
  - Gilden-Ansicht mit „bei der Arbeit“-Liste.
  - Knotenblatt mit Abschnitt „Arbeiter“ und Rechnung „Grundrate × Beruf × Bewohner = …“, Einteilen und Abziehen.
  - Knotenkarte mit Anzeige der Arbeiter (n/Plätze, gelb wenn leer); Meldung beim Einzug.
- **Spielstand v9** mit Migration: alte Stände bekommen Bewohner auf allen laufenden Gliedern, das Wohnhaus wächst mit.
- **Bot** kauft Bewohner als normale Kaufoption, baut das Wohnhaus bei vollem Haus; die Automatik teilt ein.
- **Prüfungen:**
  - 141 Tests grün (neu `tests/phase4.test.ts`: Kosten, Platzgrenze, Zufall, Rechnung, Lernen, offline, Verwundung, Krankenhaus, Nebel, v8-Stand), Typprüfung und Build ok.
  - UI-Rauchtest `npx tsx scripts/shots.ts <ordner> phase4` bei 360 px, hell und dunkel, keine Konsolenfehler; dazu `phase3`.
  - Das ältere Szenario `wood` bricht beim Neuladen mit Tempo 20 ab („Rohstoffe“ nicht gefunden). Es tat das schon vor Phase 4.
- **Sim** (`npm run sim`, 12 h):
  - erste Bretter 4:47 ✓, längster Stillstand bis Z2 2:45 ✓, **Zeitalter 2 nach 27:51** ✓
  - Zeitalter 3 nach 2 h 51, Zeitalter 4 nach 7 h 57 (Schwellen ab Z4 angehoben, siehe ENTSCHEIDUNGEN)
  - erste Seile 11:02 (vor Sägewerk L2 bei 35:16) ✓, erste Pfeile 36:17, erste Schwerter 3 h 29
  - erste Platten 23:52, Förster I L5 erst nach 2 h 8 (beide Ziele aus Phase 1 schon vorher verfehlt, siehe Bekannte Probleme)
  - Bewohner: 7 nach 30 min, 9 nach 1 h, 13 nach 3 h, 14 nach 12 h; Ø Fähigkeit ×1,08 → ×1,35 (2 h) → ×1,79 (12 h)
  - Leerlauf durch fehlende Bewohner beim gierigen Bot: etwa 60–70 % der Arbeitsplatz-Zeit. Der Bot kauft lieber Level, als Plätze zu füllen. Leere Plätze kosten nur 35 %, das ist also gewollt spürbar, aber nicht hart.

### Bitte auf dem Handy testen
1. Neues Spiel: Arbeitet der Gratis-Bewohner zuerst im Förster und wechselt er von selbst zum Holzfäller, sobald der steht? Kommen die ersten Bretter nach 3–5 min?
2. Erscheint das Reich „Gilden“ mit dem Holzfäller und die Nahrung spätestens mit dem Sägewerk? Kannst du den zweiten Bewohner bald bezahlen?
3. Wohnhaus: Stimmen Kosten (×1,5) und die Platzgrenze (+5 je Level)? Kommt nach dem ersten Stoff Stoff zu den Kosten?
4. Knotenblatt eines Glieds (z. B. Förster): Ist die Rechnung „Grundrate × Beruf × Bewohner“ verständlich, und klappen Einteilen und Abziehen mit dem Daumen?
5. Bewohnerkarte: Name, Frau/Mann, Fähigkeitsbalken lesbar? Unbekannte Berufe als „???“ mit Hinweis?
6. Automatisch einteilen: Bleibt ein selbst eingeteilter Bewohner wirklich, wo er ist? Ist die Automatik ohne Haken still?
7. Steigt die Fähigkeit beim Spielen sichtbar (z. B. ×1,2 nach etwa 30 min) – auch nach einer Offline-Pause?
8. Eine Welle verlieren: Werden Bewohner verwundet (rot, mit Restzeit), und heilt das Krankenhaus schneller?
9. Alter Spielstand: Laufen alle Glieder nach dem Laden mit voller Leistung weiter, und hat das Wohnhaus genug Platz?
10. Gilden-Knoten: Fühlt sich „Holzfäller-Gilde“ leveln lohnend an (Leistung +15 % je Level)?

## Umbau Runde 2 – Phase 4b: Verflechtung (Epoche 1–3) ✅
- **Quelle:** `VERFLECHTUNG.md` (vom Cloud-Branch geholt), Tabelle als Daten in `src/data/weave.ts`.
- **Engine:**
  - Hürden je Level und Stufe (`gates`): Kauf gesperrt, Liste „Benötigt“ im Blatt (antippbar), Karte zeigt „Hürde: …“.
  - Neue Bedingungen: Bewohner-Fähigkeit (`skill`), Anzahl Bewohner, beste Welle, „mindestens n von“.
  - Verschleiß (`wear`) am Herstellungs-Effekt ab Stufe II (Schmelze ab I): fehlt der Betriebsstoff, 50 % Leistung, nie Stillstand. Anzeige „Verschleiß“ im Blatt, „arbeitet stumpf“ auf der Karte, im Rohstoff-Blatt „Verschleiß – wird abgenutzt von“.
  - Querverbindungen `node%:<id>` mit Vorschau im Blatt („+15 % durch Förster L5“), wachsen mit dem Gesamtlevel.
  - Zeitalter-Aufstieg mit Bedingungsliste (`require` in ages.ts), im Dorf-Blatt als „Benötigt“-Liste.
  - Inhaltsprüfung kennt Hürden, Berufe, Forschungs-Schlüssel, Betriebsstoffe, Zusatzrohstoffe, Querverbindungen.
- **Daten:** Lagerfeuer in Epoche 1; Kategorie „Urwissen“ (Reich Wissen, Ring 1) mit 10 Forschungen; Forschungen der Bronze-/Eisenzeit nach 3.2/3.3 als Schlüssel; jeder Knoten aus Abschnitt 4 mit Kostenleiter, Hürden, Verschleiß, Querverbindung; Palisade, Holzturm, Fallen, Aufklärung, Held-Ausrüstung; Aufstieg nach Abschnitt 7; Kostenfaktoren ×2,0 / Verarbeiter ×2,2, Zusätze 30/40/50 %.
- **Spielstand v10** mit Migration (gekaufte Level bleiben).
- **Prüfungen:**
  - 155 Tests grün (neu `tests/phase4b.test.ts`: alle 8 Regeln aus Abschnitt 9, Hürde im Blatt, Querverbindung, Aufstiegsbedingungen, v9-Stand), Typprüfung und Build ok.
  - UI-Rauchtest `npx tsx scripts/shots.ts <ordner> phase4b` bei 360 px, hell und dunkel, keine Konsolenfehler (gesperrtes Level 5 mit Hürden-Liste, Forschung „Urwissen“, Holzfäller mit Verschleiß, Querverbindung, Werkzeuge-Blatt, Aufstiegsbedingungen).
- **Sim** (`npm run sim -- --hours 24`):
  - erste Bretter 4:42 ✓, erste Platten 26:07, erste Seile 12:47, erste Pfeile 32:27
  - **Epoche 2 nach 3 h 44 min** (Ziel etwa 20 h ✗), **Epoche 3 nach 16 h 12 min** (12 h 27 min nach Epoche 2, Ziel etwa 30 h)
  - längster echter Stillstand (nichts bezahlbar) bis Epoche 3: 32 min 45 s (Ziel 5 min ✗), 9 Stillstände über 5 min, alle in der Bronzezeit; Steinzeit höchstens 2 min
  - längste Hürden: Meister-Fähigkeit (Hirte, Gerber, Bergmann ≥ 60 % – nur für Meisterstück), Köhlerei L1 (Pech-Falle, kommt erst in Epoche 3), 20 Bewohner, Schreiber L4
  - Kaufoptionen ab 1 h nie unter 4 (meist 60–150 sinnvolle, d. h. nur Rohstoffe fehlen)

### Bitte auf dem Handy testen
1. Förster auf Level 4 bringen: Steht im Blatt „Level 5 ist gesperrt, bis das erfüllt ist“ mit „Forschung: Waldpflege“? Springt ein Tipp darauf ins Urwissen?
2. Lagerfeuer bauen: Erscheint das Reich Wissen mit „Urwissen“ schon in der Steinzeit? Sind die Heureka-Texte verständlich, und halbiert sich die Zeit wirklich?
3. Dorf-Blatt: Ist die Liste „Benötigt“ für die Bronzezeit (Welle 25, Langhaus L3, 8 Bewohner, je Kette ein Glied auf L5) lesbar, und führen die Einträge an die richtige Stelle?
4. In der Bronzezeit ein Glied auf Stufe II heben: Steht „Verschleiß: 1 Werkzeuge je … – fehlt er, nur 50 % Leistung“? Zeigt die Karte „arbeitet stumpf“, wenn Werkzeuge fehlen?
5. Querverbindung: Zeigt der Jäger „+x % durch Förster L…“ und steigt es mit dem Förster?
6. Fühlt sich die Bronzezeit flüssig an, oder gibt es lange Stellen, an denen nichts bezahlbar ist (Bronze und Werkzeuge)?
7. Alter Spielstand: Bleiben alle Level erhalten, und steht in der Chronik der Hinweis auf die Hürden?

## Nachbesserung Phase 4: Pause gibt Bewohner frei ✅
- **Fehler:** Bewohner blieben auf pausierten Gliedern (0 %) sitzen, ohne zu arbeiten oder zu lernen, während anderswo Plätze leer waren. In der Sim betraf das nach 7 h 3 von 16 Bewohnern bei 14 freien Plätzen.
- **Lösung:**
  - Die Automatik gibt Bewohner auf pausierten Gliedern frei, selbst eingeteilte bleiben.
  - `setLoad` stößt die Automatik sofort an.
  - Das Knotenblatt zeigt bei Pause einen Hinweis statt der Rechnung.
  - Die Auswahl „Wen einteilen?“ schließt beim Wechsel zu einem anderen Knoten.
- **Prüfungen:**
  - 156 Tests grün (neuer Test in `tests/phase4.test.ts`), Typprüfung und Build ok.
  - Rauchtest `phase4` mit neuem Bild „blatt-foerster-pausiert“, dazu `phase4b` und `phase3`, keine Konsolenfehler.
- **Sim** (24 h):
  - Alle Bewohner arbeiten.
  - Leerlauf 51 % → 46 %. Der Rest kommt daher, dass der Bot zu wenige Bewohner kauft.
  - Epoche 2 nach 3 h 09, Epoche 3 nach 16 h 36.
  - Längster Stillstand bis Epoche 3: 3:20 (vorher 32:45).

## Prototyp: 3D-Karte (eigenes Modul, außerhalb der Phasen)
- Eigene Seite `karte.html` mit Three.js (`src/map3d/`); liest den Spielstand nur, die Spiellogik bleibt unberührt.
- Eine Karte, drei Ringe: Kern (Hauptgebäude, Held, Militär), Stadt (Verarbeitung), Ring (Rohstoffzonen). Knöpfe Kern/Stadt/Ring fliegen die Kamera auf die Zoomstufe; ein Finger verschiebt, zwei zoomen und drehen.
- Feste Platz-IDs in `src/data/map.ts`: 44 Gebäude-/Zonenplätze, 3 Mauerringe, Turmplätze 8/12/16 (`t_kern_1` …) in der Bau-Reihenfolge aus Abschnitt 9 (Wellenseite Süd, gegenüber, Seiten, Diagonalen). Zone und Verarbeitung eines Rohstoffs liegen im selben Winkel.
- Nebel wie im Skilltree: gebaut = Modell (größer je Stufe), sichtbar = Baustelle mit „?“, sonst nichts.
- Modi: „Mein Spielstand“ (wenn vorhanden) und Vorschau je Zeitalter (1, 2, 3, 5, 7). Baustoffe wechseln mit dem Zeitalter (Palisade/Stroh → Stein/Ziegel).
- Alle Modelle Low-Poly aus Grundformen im Code (`src/map3d/models.ts`), mit kleinen Animationen (Rauch, Mühle, Wasserrad, Boot, Tiere, Fahne). Austauschbar gegen glTF-Dateien.
- „Probe-Welle“: Gegner kommen über die Südstraße, Türme schießen Pfeile (nur Optik, kein Kampf).
- Tests: `tests/map.test.ts` (Platz-IDs eindeutig, Knoten existieren, Ringe, Turm-Reihenfolge, Belegung aus Spielstand und Vorschau).
- Aus dem Spiel erreichbar: Knopf „Karte“ oben rechts neben dem Dorf (speichert vorher). Version 0.4.6.
- Offen (Mindmap „Karte“): Bewohner bei der Arbeit zeigen; Baustellen erst nach Erforschung statt bei Sichtbarkeit; Lücke zwischen Turm und Mauer im Südwesten prüfen. Außerdem: Wellen aus dem echten Kampf, Held auf der Karte, eigene Turmtypen-Modelle, Leistung auf schwachen Handys messen.

## Plan überarbeitet, Updates auf dem Handy (0.4.7) ✅
- **Umbau-Plan:** freie Entscheidungen und unterschiedliche Spiele als Leitlinie (Abschnitt 3), keine Zielzeiten mehr – nur noch Stillstand-Grenzen (2–3 min in den ersten 30 min, danach 5 min), neue Phase 4c (Werkzeuge als einzelne Güter), Phase 9 geteilt in 9a/9b, neue Phasen 11–14 (Aufgaben und Herausforderungen, Online-Spielstand, Prolog/Tutorial, App). Phase 1 und 2 als erledigt markiert, 3D-Karten-Prototyp eingetragen.
- `CLAUDE.md` und `SPIELDESIGN.md` angepasst (Kernprinzip 5, Zielzeiten als veraltet).
- **Sim:** Zeiten nur noch zur Info, ✓/✗ nur für Stillstand.
- **Handy blieb auf alter Version:** Der Service Worker gab die Startseite immer aus dem Cache. Jetzt kommt sie zuerst aus dem Netz (3 s Frist, offline aus dem Cache). Kehrt man zur App zurück, sucht sie nach Updates und lädt eine neue Version, sobald man die App wieder verlässt (Spielstand ist dann gespeichert).
- `scripts/pwa-check.ts` erkennt jetzt den Startbildschirm (suchte noch nach „Dorf“/„Förster“).
- **Mindmap:** auf den Stand des Codes gebracht, neue Ideen eingetragen, „Karte“ und „3D-Karte“ zusammengelegt.
- **Prüfungen:** 162 Tests grün, Typprüfung und Build ok, PWA-Prüfung (Worker aktiv, offline geladen) ok, Sim läuft.

### Bitte auf dem Handy testen
1. App einmal öffnen, schließen und wieder öffnen: Steht auf dem Startbildschirm Version 0.4.7? (Wenn nicht: App ganz beenden und neu starten – einmal kann das bei der alten Version noch nötig sein.)
2. Ohne Netz öffnen (Flugmodus): Startet die App trotzdem?
3. Gibt es den Knopf „Karte“ oben rechts (0.4.6)?

## Umbau Runde 2 – Phase 4c: Werkzeuge als einzelne Güter ✅ (0.5.0)
- **Zwölf Werkzeuge statt „Werkzeuge“** (je vier pro Epoche, Lager „Werkzeugkammer“, Kategorie „Werkzeuge“ im Reich Rohstoffe):
  - Steinzeit, **Werkbank** (neuer Beruf Werkzeugmacher): Steinhammer (Stamm + Stein + 2 Seile), Steinaxt, Grabstock, Schaber.
  - Bronzezeit, **Gießerei**: Bronzemeißel, Sichel, Schere, Blasebalg (Leder mit Bronzedüse).
  - Eisenzeit, **Zeugschmiede** (neu, Schmied): Säge, Spitzhacke, Zange & Amboss, Pflug.
- **Rezeptwahl:** Werkbank, Gießerei und Zeugschmiede stellen eines nach dem anderen her – gewählt im Blatt oder Automatik („macht, was am knappsten ist“, wartet bei vollem Bedarf: „Vorrat reicht“).
- **Verschleiß je Werkzeug:** Holzfäller und Sägewerk Steinaxt, Plattenwerk und Bogenbauer Schaber, Feld und Sammler Grabstock, Steinbruch, Steinmetz und Minen Steinhammer, Schafhirte und Rüstmacher Schere, Gießerei und Rennofen Blasebalg, Eisen- und Goldmine Bronzemeißel. Steinwerkzeuge greifen schon ab Stufe I Level 4. Fehlt das Werkzeug: 50 %, nie Stillstand.
- **Echte Wahl je Glied (Blatt „Werkzeug“):** billiges Grundwerkzeug oder ein besseres, das dreimal so lange hält und +20–40 % Leistung gibt (z. B. Feld: Grabstock / Sichel +20 % / Pflug +40 %; Steinbruch: Steinhammer / Meißel +20 % / Spitzhacke +30 %). Automatik = das beste vorhandene.
- Alle Kosten, Hürden („10 Sägen im Lager“) und Zeitalter-Kosten auf einzelne Werkzeuge umgestellt; jedes Werkzeug zeigt „Hergestellt von“, „Wird gebraucht für“ und „Verschleiß – wird abgenutzt von“. „Werkzeuge“ zählt weiter als Summe (Heureka, Ziele).
- **Spielstand v11:** alter Werkzeug-Vorrat wird auf die Werkzeuge der Epoche verteilt; wer eine Gießerei hat, bekommt die Werkbank dazu.
- **Balancing:** Bewohner-Stoff wächst flacher (×1,25 statt ×1,5, Bewohner 20: 167 statt 2 800 Stoff), Wolle 14/min, Weberei 5,5 Gänge/min – damit verschwinden die Stillstände der Bronzezeit aus Phase 4b.
- **Neue Entscheidungen für den Spieler:**
  1. Je Glied: billiges Werkzeug oft ersetzen oder teures, langlebiges mit Bonus (kostet Bronze/Eisen, die anderswo fehlen).
  2. Je Werkstatt: was wird hergestellt (Automatik oder gezielt, z. B. nur Sicheln für den Aufstieg).
  3. Wofür die Seile reichen: Werkbank (Hämmer, Äxte) gegen Sägewerk, Palisade und Fischer.
- **Prüfungen:**
  - 174 Tests grün (neu `tests/phase4c.test.ts`: 12 Werkzeuge, Hersteller und drei Abnehmer je Werkzeug, Regeln für die neuen Knoten, Verschleiß ab Level 4, Rezeptwahl und Automatik, Werkzeugwahl mit Bonus und Haltbarkeit, 50 % ohne Werkzeug, Sammelzähler, Spielstand, v10-Ladetest, Bot „billig“), Typprüfung und Build ok. Die Regel-Tests aus `tests/phase4b.test.ts` laufen über die neuen Knoten (Regel 5 zählt jetzt alle Werkzeuge eines Verschleißes).
  - UI-Rauchtest `npx tsx scripts/shots.ts <ordner> phase4c` bei 360 px, hell und dunkel, keine Konsolenfehler (Kategorie Werkzeuge, Werkbank mit Rezeptwahl, Feld mit Werkzeugwahl, Steinbruch, Steinaxt-Blatt); `phase4` und `phase4b` ebenfalls fehlerfrei.
- **Sim** (`npm run sim -- --hours 24`):
  - erste Bretter 4:42, erste Werkzeuge 13:52, Epoche 2 nach 3 h 14, Epoche 3 nach 7 h 12 (Zeiten nur zur Info)
  - ✓ längster Stillstand in den ersten 30 min 1:50; ✓ danach über die ganzen 24 h höchstens 2:30 (Phase 4b: bis 33 min)
  - zwei Bots (12 h): Automatik (bestes Werkzeug) Epoche 3 nach 7 h 12, 1 073 Level; „immer billig“ Epoche 3 nach 7 h 0, 1 141 Level, Stillstand höchstens 2:05 – beide Wege spielbar. Die Automatik verschleißt vor allem Sägen, Scheren und Sicheln, der billige Bot Steinäxte und Steinhämmer.
  - Bronzezeit: Bronze ist 60 % der Zeit fast leer (Werkzeuge der Gießerei konkurrieren mit Leveln) – gewollter Engpass, kein Stillstand.

### Bitte auf dem Handy testen
1. Mit der Seilerei erscheint die Kategorie „Werkzeuge“: Ist die Werkbank verständlich, und kommen die ersten Steinwerkzeuge?
2. Werkbank-Blatt: Lässt sich „Herstellen“ (Automatik / Steinhammer / …) mit dem Daumen gut wählen? Steht bei Automatik, was gerade gemacht wird, und „Vorrat reicht – wartet“, wenn genug da ist?
3. Holzfäller auf Level 4 bringen: Steht im Blatt „Verschleiß: 1 Steinaxt je 400 Stämme“, und zeigt die Karte „arbeitet stumpf“, wenn keine Steinäxte da sind?
4. Feld-Blatt in der Bronzezeit: Werkzeug wählen (Grabstock / Sichel +20 % / Pflug +40 %) – merkst du den Unterschied in Nahrung/min?
5. Steinaxt antippen (Rohstoffleiste): Sind „Hergestellt von“, „Wird gebraucht für“ und „wird abgenutzt von“ richtig?
6. Gießerei in der Bronzezeit: Macht sie Meißel, Sicheln, Scheren und Blasebälge, ohne die ganze Bronze aufzufressen?
7. Alter Spielstand aus der Bronzezeit: Sind die alten Werkzeuge als Meißel, Sicheln, Scheren und Blasebälge da (Chronik-Hinweis), und steht eine Werkbank?
8. Fühlt sich die Bronzezeit flüssiger an als vorher (Bewohner kosten weniger Stoff)?

## Umbau Runde 2 – Phase 5: Militär-Umbau ✅ (0.6.0)
- **Ausbildung statt Truppgröße aus Leveln:**
  - Soldaten werden bestellt (Kosten sofort) und je Gebäude einer nach dem anderen ausgebildet, mit sichtbarer Warteschlange; Abbrechen erstattet.
  - Kaserne, **Schießhaus** (früher Schießstand) und Stall haben Plätze (4/4/3 je Level) und bilden mit jedem Level schneller aus.
  - Die Einheiten-Knoten heißen jetzt „Drillen“: Level 1 erlaubt die Ausbildung, jedes Level gibt +10 % Angriff, Verteidigung und Leben; Angriff/Verteidigung/Leben/Tempo bleiben einzeln levelbar.
- **Kosten:** Nahrung, ab der Eisenzeit Nahrung + Stoff (Bogenschützen dazu Pfeile, Späher Leder). Kein Unterhalt.
- **Einfach oder ausgerüstet** (je Bestellung): Ausrüstung aus Phase 3 (Rüstungen, Schwerter, Bögen, Pfeile, Spitzen) macht einen Soldaten stärker (Angriff ×1,5, Verteidigung ×1,6, Leben ×1,4) und lässt ihn seltener fallen, dauert aber ×1,5.
- **Soldaten können fallen:** Nach jeder Welle stirbt ein Teil, je nachdem, wie viel Leben die Armee verloren hat. Nachschub (Aus / Einfach / Ausgerüstet) bestellt Gefallene automatisch nach.
- **Miliz:** neue **Bürgerwehr** (Militär › Miliz, ab der Kaserne).
  - Bewohner werden dort eingeteilt, kämpfen ohne Kosten mit und sammeln Kampferfahrung (vor allem in Wellen).
  - Sie werden verwundet statt getötet, fehlen dafür aber in den Ketten.
- **Krankenhaus:** heilt verwundete Milizionäre schneller, und der Feldscher rettet +5 % je Level der Soldaten, die sonst fallen würden.
- **Verflechtung:** Bürgerwehr und die Drill-Knoten der Epochen 2–3 stehen in `weave.ts`. Sie haben jeweils:
  - eine eigene Leiter
  - Hürden für Level 5 und Stufe II
  - Querverbindungen: Mauer, Bogenturm, Krankenhaus

  Die Regel-Tests aus Phase 4b laufen über sie.
- **Spielstand v12:** Alte Trupps werden ausgebildete, ausgerüstete Soldaten, und die Level zählen als Drill – kein Stand wird schwächer (Ladetest).
- **Neue Entscheidungen für den Spieler:**
  1. **Viele billige oder wenige gut ausgerüstete Soldaten:** Ausrüstung kostet Rüstungen/Schwerter/Bögen und Zeit, spart aber Verluste. Die Plätze sind begrenzt, also zählt jeder Platz.
  2. **Miliz oder Berufssoldaten:** Die Miliz kostet nichts und stirbt nicht, nimmt aber Arbeiter aus den Ketten. Berufssoldaten kosten Nahrung, Stoff und Ausrüstung und können fallen.
  3. **Welche Einheit in welches Gebäude:** Die Plätze teilen sich alle Einheiten eines Gebäudes.
  4. **Nachschub automatisch oder von Hand:** Automatisch hält die Truppe voll, frisst aber Nahrung, die für Level fehlt.
  5. **Krankenhaus ausbauen** (weniger Gefallene, schnellere Miliz) oder lieber Kaserne (mehr Plätze).
- **Prüfungen:**
  - 193 Tests grün. Neu ist `tests/phase5.test.ts` mit 19 Tests:
    - Daten
    - Ausbildung: Zeit, Warteschlange, Abbrechen, Plätze, Tempo, ausgerüstet, Drill, kein Unterhalt
    - Verluste und Krankenhaus, Nachschub
    - Miliz: kämpft, lernt, wird verwundet und heilt
    - Kampf mit Gefallenen, Probelauf
    - Spielstand und v11-Ladetest
    - beide Bot-Strategien
  - Typprüfung und Build ok.
  - UI-Rauchtest `npx tsx scripts/shots.ts <ordner> phase5` bei 360 px, hell und dunkel: keine Konsolenfehler. Geprüft wurden Fußtruppen, Keulenkrieger-Blatt mit Ausbildung/Warteschlange/Nachschub, Bürgerwehr mit Miliz, Schießhaus und das Militär-Reich.
  - `phase4`, `phase4b`, `phase4c` und `military` ebenfalls fehlerfrei.
- **Sim** (`npm run sim -- --hours 24`):
  - Epoche 2 nach 3 h 14, Epoche 3 nach 6 h 38, 1 210 Level, beste Welle 49.
  - ✓ längster Stillstand in den ersten 30 min: 1:50
  - ✓ danach über 24 h: höchstens 1:20
  - Zwei Bots (12 h):

    | Bot | Epoche 3 nach | Level | beste Welle | Truppen | ausgebildet / gefallen |
    |---|---|---|---|---|---|
    | „Berufssoldaten“ (ausgerüstet, keine Miliz) | 6 h 38 | 1 110 | 48 | 52 Soldaten, alle ausgerüstet | 76 / 24 |
    | „Miliz + billig“ | 6 h 17 | 1 100 | 40 | 56 einfache Soldaten + 6 Milizionäre (Erfahrung ×1,64) | 94 / 38 |

  - ✓ Beide Wege sind spielbar und fühlen sich verschieden an: Berufssoldaten halten Wellen besser, Miliz und billige Truppen sparen Ausrüstung und kommen schneller in die Eisenzeit.

### Bitte auf dem Handy testen
1. Militär › Fußtruppen › Keulenkrieger: Ist „Drillen“ (Level) gegenüber „Ausbildung“ (Soldaten) verständlich?
2. Ausbildung: „+1“ / „+5“ einfach und ausgerüstet bestellen – läuft der Balken in der Warteschlange, und kommen die Soldaten einer nach dem anderen?
3. Kaserne voll: Erscheint „Kaserne ist voll“, und bringt ein Kasernen-Level wirklich 4 Plätze mehr?
4. Eine Welle verlieren oder knapp gewinnen: Steht in der Chronik „Gefallen: …“, und schrumpft der Trupp? Bestellt „Nachschub“ nach?
5. Bürgerwehr bauen und Bewohner einteilen: Kämpft die Miliz mit (Kampf-Anzeige), steigt die Erfahrung nach Wellen, und werden Verwundete rot markiert?
6. Krankenhaus ausbauen: Rettet der Feldscher Soldaten („Das Krankenhaus rettet …“), und heilen Milizionäre schneller?
7. Heißt der Schießstand überall „Schießhaus“?
8. Alter Spielstand mit Truppen: Sind alle Krieger als ausgerüstete Soldaten da (Hinweis in der Chronik)?
9. Fühlt sich die Wahl „Miliz oder Berufssoldaten“ echt an – fehlen die Milizionäre spürbar in den Ketten?

## Runde 3 – Phase 0: Design zusammengeführt ✅ (nur Dokumente)
- **`SPIELDESIGN.md` neu** als vollständige Quelle für Runde 3:
  - 10 Epochen mit Energie, Brennstoff, neuem System, Schlüsselgütern und Offline-Leistung je Epoche
  - Aufstieg mit drei Bedingungen (Wellenziel, Tribut, Epochen-Meilenstein) als Tabelle mit Startwerten
  - Produktion: Rezepte, Puffer 15 %, Nebenprodukte, Verschleiß 25 %, Verderb, Energie, Brennstoff, Logistik
  - Nahrung als Mischform mit Nährwert-Tabelle
  - Bewohner: Hauptberuf, Beförderung, 15 % ohne Bewohner (Starttätigkeiten 50 %), Herkunft, Teamjobs, **fünf Meisterberufe** und der vollständige Berufsbaum (ergänzt um den Priesterzweig zum Hohepriester und den Hexenmeister)
  - Forschung, Held, Militär mit Konter-Dreieck, Türme je Epoche, Wellen (Wellenziele, flacheres Wachstum, Gegnertypen je Epoche, zwölf in Epoche 10), Aufklärung in 11 Stufen, KI, Epoche 10 mit Gott/Satan/Bann, Prestige, Drehbuch der Urzeit
  - **feste Zuordnungstabelle** (Abschnitt 23): jedes Gut, jeder Knoten, jede Forschung und jeder Beruf aus `src/data/` mit neuer Epoche, aus dem Code ausgelesen
  - Markierungen: [GEPLANT: Phase N], [VERALTET: Phase N], (ergänzt)
- **`docs/REZEPTE.md` neu:** alle Güter der Epochen 1–4 (rund 90 Zeilen) mit Herkunft, Gebäude, Beruf, Inputs, Output, Nebenprodukt, Energie, Verderb/Nährwert, mindestens 3 Abnehmern und Quelle; Lücken als **ergänzt** markiert (z. B. Rinde: Bast, Rindendach, Holzfäller L3; Pferch und Ahnenfeuer in Epoche 2; Leim auf Epoche 3 vorgezogen).
- **`VERFLECHTUNG.md`:**
  - Kostenleiter auf „Level n = n Ressourcen“ mit Umrechnungsregel für die Runde-2-Tabellen
  - Verschleiß 25 %
  - 10 Epochen
  - neue Schlüsselgüter-Tabelle nach den Produktionsketten
  - Aufstieg nach Plan 2.5
  - Tests 1, 2 und 7 angepasst
- **`CLAUDE.md`:** 10 Epochen, Abschnitt „Aktuelle Runde“ mit Verweis auf `UMBAU-PLAN.md` und `docs/`, Arbeitsweise auf Phasen umgestellt, alte Meilensteine als „Runde 1 – erledigt“.
- **`ENTSCHEIDUNGEN.md`:** alle Entscheidungen aus Plan 2.1–2.6 und 29 eigene Entscheidungen dieser Phase.
- **Prüfungen:** Es wurde kein Code geändert. `npm test`: 193 Tests grün (18 Dateien). `npm run build` ok.

### Offene Fragen an den Spieler (beantwortet, siehe Phase 0b und UMBAU-PLAN 2.7)
1. **Kaserne schon in der Urzeit?** Ich habe Kaserne, Schießhaus, Keulenkrieger und Schleuderer in die Urzeit gelegt (spät, nach der Palisade), weil die Armee-Strategie Urzeit-Einheiten vorsieht. Oder soll die Urzeit nur Held + Palisade haben?
2. **Hohepriester-Weg:** Passt der neue Priesterzweig Mönch → Prediger → Pfarrer → Seelsorger → Theologe → Hohepriester? Und passt der Hexenmeister über den Datenanalysten?
3. **Tribut-Mengen** (z. B. 1 → 2: 150 Fleisch, 300 Holz, 20 Steinwerkzeuge) und die **Gegnertypen je Epoche** sind Vorschläge. Gibt es Wünsche?
4. **Neue Namen:** Holz statt Stämme, Holzkohle, Werkplatz, Lyzeum statt Universität, Volksbildung statt Schulen. Einverstanden?
5. **Wald in der Urzeit:** Bäume wachsen langsam nach, der Wald schrumpft beim Fällen, und Jäger und Sammler werden langsamer, wenn der Wald kleiner wird. Ist das zu hart für den Start?
6. **Weihe als Doktrin von Epoche 10** (Kirche / Unterwelt / Gleichgewicht): Soll man sie später ändern dürfen, oder bleibt sie fest bis zum Prestige?
7. **Trebuchet-Turm:** Er fällt weg und wird zum Bogenschützenturm mit Langbögen. In Ordnung?

## Runde 3 – Phase 0b: Antworten eingearbeitet, Rezepte für Epoche 5–10 ✅ (nur Dokumente)
- **Antworten des Spielers** auf die 7 offenen Fragen aus Phase 0 als neuer Abschnitt 2.7 in `UMBAU-PLAN.md` und in `ENTSCHEIDUNGEN.md`:
  1. Kaserne bleibt spät in der Urzeit.
  2. Priesterzweig passt. Neu: Psychologe → **Parapsychologe** (Epoche 9) → Hexenmeister. Der Datenanalyst kommt aus dem Professor, die KI-Berufe nur noch aus dem Professor.
  3. Tribut und Gegnertypen bleiben als Startwerte.
  4. Neue Namen bestätigt.
  5. Wald: schrumpft wie geplant, bremst Jäger und Sammler in der Urzeit höchstens um 25 %, ab Epoche 2 voll.
  6. Weihe fest bis zum Prestige.
  7. Trebuchet-Turm bleibt (Epoche 5); Langbögen werden ein Upgrade des Bogenturms.
- **`SPIELDESIGN.md`:** Berufsbaum 9.5 und Meisterberufe 9.4 (Parapsychologe, Datenanalyst aus Professor), Turmtabelle mit Trebuchet-Turm, Bogenturm-Upgrade „Langbögen“, Wald-Regel im Drehbuch und in der Zuordnung, Weihe fest, Tribut bestätigt, Sandgrube auf Epoche 5, Abschnitt 8 verweist für alle 10 Epochen auf `docs/REZEPTE.md`.
- **`docs/REZEPTE.md` erweitert auf Epoche 1–10:** rund 140 neue Zeilen für Epoche 5–10 im selben Format (Herkunft, Gebäude, Beruf, Inputs, Output, Nebenprodukt, Energie, Verderb, mindestens 3 Abnehmer in der eigenen Epoche, Quelle). Lücken aus den Produktionsketten sind als **ergänzt** markiert, z. B.:
  - Kalk, Kies, Mist, Pergament, Fass, Glocke, Pech, Bier
  - Armbrust, Pike, Hellebarde, Kürass, Kanonenkugeln, Granaten, Panzer, Exo-Anzug
  - Segen, Engel, Dämon
  - Bei jeder Epoche stehen Bauwerke, Türme und Einheiten dabei. Die Prüfliste ist für Phase 10–13 ergänzt.
- **`UMBAU-PLAN.md`:** Phase 0b eingetragen. Die Phasen 10–13 bauen jetzt aus `docs/REZEPTE.md`. Phase 2 (Wald), 3 (Berufsbaum), 8 (Trebuchet, Langbögen) und 13 (Weihe fest) verweisen auf 2.7.
- **`CLAUDE.md`:** Verweis auf `docs/REZEPTE.md` für die Epochen 1–10.
- **Prüfungen:** Es wurde kein Code geändert. `npm test`: 193 Tests grün (18 Dateien). `npm run build` ok.

### Bitte prüfen (am Handy oder am Rechner lesen)
1. `docs/REZEPTE.md`, Epoche 5–10: Passen die ergänzten Güter (z. B. Pergament für den Mönch, Bier für den Brauer, Segen/Engel/Dämon)?
2. Berufsbaum (`SPIELDESIGN.md` 9.5): Datenanalyst führt jetzt zu Weiser und Runenmeister, der Parapsychologe zu Hexenmeister, Schattenhexer und Hellseher. Einverstanden?
3. Trebuchet-Turm: Wucht mit Fläche und großer Reichweite, Munition Quader. Passt das?
4. Sand schon im Mittelalter (für Mörtel). In Ordnung?

## Runde 3 – Phase 1: Gerüst – 10 Epochen, Rezept-Engine, neue Grundregeln ✅ (0.7.0)

### Fertig
- **10 Epochen** (`src/data/ages.ts`): Urzeit, Jungsteinzeit, Bronzezeit, Eisenzeit (Antike), Mittelalter, Renaissance, Industrialisierung, Moderne, Zukunft, Zeitalter der Magie und des Glaubens. Epoche 10 ist sichtbar, aber gesperrt (`locked`, „kommt später“ im Dorf-Blatt und als Ring mit Schloss). Doktrinen ab der Jungsteinzeit; Eisenzeit und Antike zusammengelegt.
- **Inhalte umgehängt** nach SPIELDESIGN 23: Kategorien, Knoten, Forschung (Urwissen Epoche 1, Jungsteinzeit 2, Bronzezeit 3 …), Gebäude, Einheiten, Türme, Gegner- und Bossnamen (10), Ausrüstungsnamen (Stufe T = Epoche T), Wunder, Berufe, Leitfaden, Kosten der Urzeit ohne Bretter. Knoten mit eigener Epoche erscheinen erst in dieser Epoche („???“ mit Epochen-Hinweis). Offline-Tabelle auf 10 Einträge, Wellenziele 20/60/…/900 in `balance.ts` (wirken ab Phase 4).
- **Hürden passen zu den Epochen:** Hürden, die nach dem Umhängen auf eine spätere Epoche zeigten (55), werden beim Zusammenbau angepasst (`fitGatesToEpochs`); Test.
- **Rezept-Engine mit Puffern** (`src/engine/recipes.ts`, `runRecipe` in `game.ts`): Alle Ketten laufen über Rezepte (Eingänge, Ausgänge, Nebenprodukte, Takt, Epoche, Energie, Beruf). Je Gebäude Eingangs- und Ausgangspuffer (je 15 % der Lagergrenze); Lager voll → Ausgangspuffer füllt sich → Gebäude hält an. Puffer zählen nicht zum Lager und stehen als zwei Balken im Knoten-Blatt. Nebenprodukte der Weide sind echte Rezept-Ausgaben, Schalter „blockiert ab Epoche“ liegt in den Daten (wirkt ab Phase 6).
- **Level n = n Ressourcen** (`src/data/levels.ts`, `cost.levels`): Level 1 ein Gut … Level 5 fünf verschiedene, aus Grundkosten + alter Leiter, aufgefüllt mit Gütern der Epoche aus anderen Ästen. Ersetzt `cost.second`, `ladderShares`-Zusätze und `levelExtras.perAge`. Test für jeden Knoten.
- **Verschleiß ohne Werkzeug 25 %** statt 50 %.
- **Spielstand-Schnitt:** `SAVE_VERSION` 13; alte Stände werden abgelehnt (`OldSaveError`), der Startbildschirm erklärt den Umbau, bietet „Alten Stand sichern“ (Datei mit dem unveränderten alten Stand) und „Neu beginnen“. Der alte Stand bleibt im Speicher, bis „Neu beginnen“ gewählt wird. Tests: v12 wird abgelehnt, nichts stürzt ab, Sichern funktioniert.
- **3D-Karte:** behält Kern, Stadt, Ring; die Plätze tragen die Epoche ihres Knotens, Holz bis zur Jungsteinzeit, Stein ab der Bronzezeit.
- **Sim:** 10 Epochen in der Ausgabe, neue Messgröße „längste Strecke ohne Neuigkeit“ (erste Stunde) und Stillstand (erste 30 min / danach).

### Sim (12 h, gieriger Bot, `npm run sim`)
- Jungsteinzeit nach 54 min, Bronzezeit nach 2 h 14, Eisenzeit (Antike) nach 4 h 47; Ende Epoche 4, 1 223 Level, beste Welle 49.
- Längster Stillstand (nichts bezahlbar): erste 30 min 2 min ✓, danach 0 s ✓.
- Längste Strecke ohne Neuigkeit in der ersten Stunde: 1 min 59 s ✗ (ganz am Anfang: der Förster pflanzt die ersten 20 Bäume). Das Urzeit-Drehbuch kommt mit Phase 2.
- Werkzeug-Bots: beide Wege spielbar (billig: Stillstand 0 s).
- Militär-Bots (12 h): Berufssoldaten ✓ (Stillstand 0 s, Welle 49); Miliz + billig: Bronzezeit nach 3 h 13, Welle 39, aber einzelne Stillstände bis 12 min in der Bronzezeit (Seile). Im 4-h-Test spielbar.
- Bronzezeit: Nahrung 88 % und Schilf 79 % der Zeit am Lagerlimit, Quader 63 % knapp.

### Offen / bekannte Probleme
- Miliz-Bot: Stillstände von 6–12 min ab etwa 6 h (Bronzezeit), weil die Seile ständig leer sind – Bewohner der Miliz fehlen in der Seilerei, und Seile stehen in vielen Kosten-Reihen. Seile ohne Füll-Güter auszuprobieren hat es verschlimmert (zurückgenommen). Seile werden in Phase 2/3 neu aufgebaut. → **Wird im Balancing (Phase 14) geklärt, nicht vorher** (Spieler, 04.12.).
- Erste zwei Minuten ohne Neuigkeit (Förster wartet auf 20 Bäume) – Phase 2 (Start mit Jäger, Sammler, Holzfäller).
- Rüstmacher (Jungsteinzeit) braucht Leder, das es erst mit der Weide (Bronzezeit) gibt – Häute kommen in Phase 2/3.
- Speerträger kosten vorerst Holz statt Stoff und tragen Spitzen statt Rüstung, bis Leder und Stoff früher kommen.
- ~~Viele Bezeichner und Texte sprechen noch von „Zeitalter“~~ – in Ordnung so (Spieler, 04.12.); die neuen Namen (Holz statt Stämme, Werkplatz, Lyzeum …) kommen mit ihren Phasen.

### Bitte auf dem Handy testen
1. Startbildschirm mit deinem alten Spielstand: Erscheint der Hinweis „Neues Spiel mit 10 Epochen“? Lädt „Alten Stand sichern“ eine Datei herunter? Startet „Neu beginnen“ ein frisches Spiel?
2. Die ersten 30 Minuten: Förster, Holzfäller, Palisade, Holzlager, Sammler, Steinsammler, Schilf, Seilerei, Werkbank, Lagerfeuer – fühlt es sich flüssig an, gibt es Stillstand?
3. Sägewerk, Steinbruch, Fischer und Feld erscheinen erst in der Jungsteinzeit als „???“ mit Hinweis – verständlich?
4. Puffer-Balken im Blatt eines Gebäudes (z. B. Holzfäller, Sägewerk): verständlich? Was passiert, wenn das Lager voll ist?
5. Neue Kosten (Level 1 ein Gut, Level 5 fünf verschiedene): Lesbar in den Kosten-Chips, nichts unbezahlbar?
6. Kaserne und Schießhaus nach der Palisade (Level 2) noch in der Urzeit – Keulenkrieger und Schleuderer ausbilden.
7. Aufstieg in die Jungsteinzeit (Welle 10, Langhaus L2, 5 Bewohner, je Kette ein Glied auf L3): klar, was fehlt?
8. Dorf-Ansicht: Ringe mit den neuen Epochen-Namen; später (Zukunft) der gesperrte Ring „Zeitalter der Magie und des Glaubens – kommt später“.
9. 3D-Karte: drei Ringe wie bisher, Gebäude passend zur Epoche.
10. Ohne Werkzeug arbeitet ein Glied nur noch mit 25 % – merkt man das, ist es zu hart?

## Runde 3 – Phase 1.5: 3D-Karte – Bebauungsplan für alle 10 Epochen und Versteck ✅ (0.7.1)

### Fertig
- **Bebauungsplan** (`src/data/map.ts`, Tabelle in `docs/KARTE.md`, neu erzeugbar mit `npm run karte:doc`):
  - 230 feste Plätze mit ID, Ring, Sektor, Winkel, Radius, Fußabdruck, Epoche und Knoten bzw. geplanter Knoten-ID.
  - Jedes Gebäude aus `docs/REZEPTE.md` (Epoche 1–10) und jeder vorhandene Knoten mit Ort hat einen Platz.
  - 8 Sektoren je Kette, 19 Reserveplätze (mindestens einer je Sektor und im Kern).
  - Alle 44 alten Platz-IDs bleiben.
- **Feste Landschaft:**
  - Fluss im Westen mit Ufer, Brücken und 4 Fluss-Knoten für Wasserräder.
  - Wald im Nordwesten, so dicht wie das Lager „Bäume“.
  - Berge im Osten.
  - Straßenachsen: ab Epoche 4 gepflastert, ab 7 mit Bahn.
  - Ley-Knoten ab Epoche 10.
- **Versteck:**
  - Ein Platz ist unsichtbar, bis sein Knoten freigeschaltet ist; „???“ reicht nicht.
  - Freigeschaltet = Baustelle (Pflöcke, Schnur, Gerüst, Wimpel), gebaut = Modell.
  - Die Stufe bestimmt Baustoff und Form, das Level Größe und Details.
- **Türme einzeln** in fester Reihenfolge (Wellenseite, gegenüber, Seiten, Diagonalen); bis Phase 8 ist jeder Turmtyp ein Turm, mit Kopfteil je Typ, Baustoff je Stufe und Höhe je Level.
- **Mauern 1–3:** Mauer 1 = `d_wall` mit dem Baustoff ihrer Stufe (Palisade → Erdwall → Stein → … → Kraftfeld → Bannkreis), dazu Zinnen, Wachglocke und Ausbesserung. Mauer 2 und 3 sind geplant.
- **Bedienung:** nur der eigene Spielstand (keine Vorschau). Ein Tipp zeigt Name, Stufe und Level; „Im Skillbaum zeigen“ springt zum Knoten, „← Karte“ zurück auf denselben Platz.
- **Modelle:**
  - Neu für die Urzeit und Jungsteinzeit: Holzfällerplatz, Förster, Werkplatz, Steinsammler, Rüstmacher, Fischersteg, Brunnen, Lehmgrube, Köhlerei, Gerberei, Töpferei, Brennofen, Steinofen, Pferch, Ahnenfeuer und das Wasserrad.
  - Spätere Plätze zeigen einen schlichten Platzhalter in der Farbe ihres Sektors.
- **Tests** (`tests/map.test.ts`, 21):
  - IDs eindeutig und stabil (`tests/map-ids.json`).
  - REZEPTE- und Knoten-Abdeckung.
  - Keine Überlappung von Plätzen, Türmen, Mauern, Straßen und Fluss.
  - Jedes Modell passt auf seinen Platz.
  - Versteck-Regeln, Turm n nur mit Freischaltung, Mauer-Baustoff je Stufe, Wald, Ley.
  - Tipp → Knoten.
- **Leistung:**
  - Unbewegte Teile werden je Material zusammengefasst.
  - Zeichenaufrufe: früher Stand 42, Mittelalter 121, alles gebaut (Epoche 10) 168 statt 989; jeweils rund 86 000–102 000 Dreiecke.
  - Schwache Geräte bekommen eine kleinere Schattenkarte und eine niedrigere Pixeldichte.
  - Einschätzung: Auf einem schwachen Handy (4 Kerne, Mali/Adreno der unteren Klasse) sollten 30 fps erreichbar sein. Der größte Kostenpunkt sind die Schatten; falls es ruckelt, wäre der nächste Schritt, sie auf schwachen Geräten ganz abzuschalten.
- **Bildschirmfotos** (360 px, hell und dunkel, `npx tsx scripts/shots.ts <ordner> karte`): früher Stand (Urzeit) und später Stand (Mittelalter) je Kern, Stadt und Ring, dazu alles gebaut (Epoche 10), echtes Antippen, Sprung zum Knoten und zurück. Keine Konsolenfehler.

### Offen / bekannte Probleme
- Turm 1 steht im Tor (Wellenseite); das Torhaus umrahmt ihn. Ab Phase 8 eventuell ein eigener Torturm.
- Die Karte hat kein Hell/Dunkel-Thema (eigene Szene mit Himmel); beide Modi sehen gleich aus.
- Die Ansicht „Ring“ zeigt im Hochformat nicht den ganzen Ring; Verschieben ist nötig, um den Fluss im Westen zu sehen.
- `docs/KARTE.md` wird nicht automatisch geprüft; nach Änderungen an `src/data/map.ts` `npm run karte:doc` ausführen.
- Der Build warnt wie bisher vor der Größe des three.js-Pakets der Karte.

### Neue Entscheidungen
- Die Karte zeigt sichtbar, welche Ketten gewählt wurden: Jeder Sektor füllt sich nur, wenn die Kette ausgebaut wird; der Wald zeigt, ob Förster und Holzfäller im Gleichgewicht sind. Details in `ENTSCHEIDUNGEN.md` („Runde 3, Phase 1.5“).

### Bitte auf dem Handy testen
1. Karte öffnen (Kartensymbol oben): Siehst du nur, was du freigeschaltet hast? Erscheint ein neu freigeschalteter Knoten als Baustelle?
2. Ein Gebäude antippen: Stimmen Name, Stufe und Level? Führt „Im Skillbaum zeigen“ zum richtigen Knoten?
3. Im Skillbaum: Bringt dich „← Karte“ zurück auf denselben Platz?
4. Wächst ein Gebäude sichtbar, wenn du ein Level kaufst (bis Level 5 größer, dann Kisten und Wimpel)?
5. Wald im Nordwesten: Wird er lichter, wenn der Holzfäller mehr fällt, als der Förster pflanzt?
6. Mauer und Holzturm: Steht der erste Turm im Süden am Tor? Sieht man Zinnen und Wachglocke, wenn du sie kaufst?
7. Läuft die Karte flüssig (Verschieben mit einem Finger, Zoomen mit zwei)? Wird das Handy warm?
8. Fluss, Berge, Straßen: Passt die Landschaft? Stört etwas beim Bauen?
9. Ohne Spielstand (z. B. im privaten Fenster): Zeigt die Karte den Hinweis und nur das Hauptgebäude?

## Runde 3 – Phase 2: Urzeit neu (Epoche 1) ✅ (0.8.0)

### Fertig
- **Neuer Start:**
  - Gratis ist der **Holzfäller** (1 Baum → 8 Holz + 1 Rinde; „Stämme“ heißen jetzt „Holz“).
  - **Sammler** für 10 Holz: Beeren, Fasern, selten Feuerstein.
  - **Jäger:** Fleisch, Fell, Knochen; ab Level 3 verschleißt er Knochenspeere.
  - **Steinsammler:** Lesesteine, selten Feuerstein.
  - **Schilf** als zweite Faserquelle.
- **Lagerfeuer** (kommt mit dem ersten Feuerstein): Seil aus 3 Fasern oder aus 2 Schilf + 1 Faser, gebratenes Fleisch, Wissen.
- **Werkplatz** statt Werkbank (Forschung „Werkzeugbau“), alles aus REZEPTE.md:
  - Steinaxt, Schaber und Pfeilspitzen brauchen Feuerstein, der Knochenspeer eine Pfeilspitze → Feuerstein ist eine echte Wahl.
  - Dazu Steinhammer, Grabstock und Bast (2 Rinde → 1 Faser).
- **Rinde, Fell, Knochen, Fasern, Feuerstein, Seil, Knochenspeer und Pfeilspitzen** haben je mindestens 3 Abnehmer in der Urzeit; ein Test prüft das.
- **In die Jungsteinzeit verschoben:** Förster, Seilerei, Spitzenmacher, Sägewerk, Steinmetz, Fischer und Feld, auch auf der 3D-Karte (`docs/KARTE.md` neu erzeugt).
- **Wald-Knoten** (Landschaft, steht ab Start):
  - 400 Bäume, wächst 2/min nach.
  - Ein kleiner Wald bremst Jäger und Sammler: in der Urzeit höchstens 25 %, ab Epoche 2 voll.
  - Sichtbar im Holz-Blatt, im Jäger- und Sammler-Blatt („Wald: 136 / 400 Bäume – 16 % langsamer“) und auf der Karte (dichter oder lichter Wald).
- **Nahrung als Mischform:**
  - Beeren (Nährwert 1), Fleisch (2), gebratenes Fleisch (3); Vorrat = Summe × Nährwert.
  - Die Leiste zeigt nur „Nahrung“. Ein Tipp öffnet das Blatt mit den Sorten und der **Ess-Reihenfolge**: ↑ je Sorte, „Zurück zur Automatik“. Voreinstellung: was am schnellsten verdirbt, zuerst.
  - Kein Verderb (Kennzahl `spoil` schon in den Daten); `foodPerHouse = 0` vorbereitet.
  - Migration v13 → v14 mit Ladetest.
- **Forschung:** Feuer machen (Lagerfeuer +25 %), Vorratsgruben 1, Werkzeugbau, Fallen (Jäger +25 %, solange 5 Beeren als Köder da sind).
- **Verteidigung:**
  - Palisade aus Holz + Seil.
  - Kaserne (Holz, Nahrung, Fell) und Schießhaus (Holz, Knochen, Pfeilspitzen) nach Palisade L2.
  - Keulenkrieger (Nahrung + Fell, ausgerüstet mit Knochenspeer) und Schleuderer (Nahrung + Fasern, ausgerüstet mit Pfeilspitzen).
  - Wellen nach AS B.7: eine Gegnerklasse je Welle, keine Rüstung vor Epoche 3; Wachstum 1,10 je Welle und Sprung ×1,5 je Epoche getrennt in `balance.ts`.
- **Aufstieg 1 → 2** kostet Urzeit-Güter: 200 Holz, 200 Nahrung, 80 Stein, 30 Seile, 25 Fell, 6 Knochenspeere. Dazu Welle 10, Langhaus L2, 7 Bewohner und alle Urzeit-Ketten auf L3.
- **Tempo:**
  - Bewohner wachsen langsamer (×1,6 je Bewohner).
  - Leere Plätze arbeiten mit 15 %, Holzfäller, Sammler und Jäger leer mit 50 %.
  - Offline: Urzeit 15 %, +5 % je Epoche bis 50 %, nach 2 h halbiert, höchstens 8 h; „Willkommen zurück“ zeigt beides.
- **Sim:** zwei Wahl-Bot-Paare (`prefer`-Gewichtung); Bot-Verbesserungen (siehe ENTSCHEIDUNGEN).
- **Tests:** 244 grün (vorher 226).
  - Neu: `tests/urzeit.test.ts` mit 18 Tests – Rezepte mit Nebenprodukten, Lagerfeuer-Automatik, Werkplatz, Forschung, ≥ 3 Abnehmer, Aufstieg, Nahrungsvorrat und Ess-Reihenfolge, Migration und Ladetest.
  - Dazu Wald-Tests (`wood`), Offline 15 % / Halbierung (`engine`) und leere Plätze 15 % / 50 % (`phase4`).
  - Tests zu abgelösten Regeln wurden umgeschrieben (Start mit Förster → Holzfäller, 60 → 400 Bäume, 4 → 8 Holz, Offline-Tabelle, Werkbank → Werkplatz, Bewohnerpreis, Wellenwachstum); keiner wurde gelöscht.
- **Bildschirmfotos** (360 px, hell und dunkel, ohne Konsolenfehler):
  - `npx tsx scripts/shots.ts` (Start, Rohstoffe, Holz, Wald).
  - Neues Szenario `urzeit`: Dorf, Nahrung mit Sorten und Reihenfolge, Jäger mit Waldbremse, Wald, Lagerfeuer, Werkzeuge mit Werkplatz.

### Drehbuch der ersten 30 Minuten (Sim, Standard-Bot)
| Zeit | Was passiert |
|---|---|
| 0:01 | Holzfäller gratis eingestellt (der erste Bewohner arbeitet dort); Wald voll, Nahrung offen |
| 0:41 | Sammler (10 Holz) → Beeren und Fasern; der Jäger zeigt sich |
| 1:16 | Kategorie Stein mit dem Steinsammler |
| 1:56 | Jäger: Fleisch, Fell, Knochen |
| 2:41 | Held: erste Waffe (Keule) |
| 3:12 | erster Feuerstein → Lagerfeuer sichtbar; 3:44 Verteidigung, Fähigkeiten, Türme |
| 4:11–4:16 | Steinsammler und Lagerfeuer gebaut → Wissen (4 Urzeit-Forschungen), Schilf |
| 4:19 | erstes Seil |
| 5:41–6:26 | Wohnhaus, Holzfäller L2, Schilfsammler, Fellumhang |
| 7:01 | Welle 5 gewonnen; 7:51 Palisade und Fallgruben |
| 8:56 | Langhaus |
| 10:21–10:51 | Schilf-, Stein- und Holzlager; 10:59 Welle 10 |
| 13:31 | vier Gilden |
| 15–19 | Jäger L2, Holzfällerlager, Held-Talente, Spähtrupp |
| 20:41 | Werkplatz (nach „Werkzeugbau“) und Werkzeugmacher-Gilde |
| 22–26 | Lagerfeuer L3, Holzfäller L4, Steinsammler L4 |
| 29:26 | Lehrlinge in drei Gilden |
| danach | Vorratsgrube (35 min), Palisade L2 → Kaserne und Schießhaus, Aufstieg in die Jungsteinzeit (42–63 min je nach Bot) |

### Sim-Zahlen (`npm run sim`, 4 h)
- Jungsteinzeit nach 1 h 3 min, Bronzezeit nach 2 h 33 min; 538 Level, beste Welle 39.
- ✓ Kein Stillstand ohne bezahlbaren Kauf in den ersten 30 min (0 s) und danach (0 s; Ziel 2–3 bzw. 5 min).
- ✗ Längste Strecke ohne Kauf des gierigen Bots in den ersten 30 min: 5 min 25 s (29:31; er spart für die Vorratsgrube, obwohl anderes bezahlbar wäre).
- ✗ Längste Strecke ohne Neuigkeit in der ersten Stunde: 5 min 10 s ab 42 min (Bot spart fürs Langhaus L2 / den Aufstieg). In den ersten 30 min liegen die Lücken bei höchstens 2–3 min (z. B. 18:16 → 20:41).
- ✓ Seile: erstes Seil nach 4 min 19 s, nie der Engpass der Urzeit (Fasern kommen aus Sammler, Bast und Schilf; das Lagerfeuer verarbeitet bevorzugt, was überläuft).
- ✓ Beide Militär-Bots: Berufssoldaten (Jungsteinzeit 1 h 3 min, Bronzezeit 2 h 33 min) und Miliz + billig (1 h 3 min, 2 h 56 min), Stillstand 0 s.
- ✓ Werkzeug-Bots: Automatik und „immer billig“ spielbar.
- ✓ **Zwei echte Wahlen**, je zwei unterschiedlich gewichtete Bots, 1 h, beide spielbar (Stillstand in 30 min 0 s):
  - **Jagd oder Sammeln:**
    - Jäger-Dorf: Jungsteinzeit nach 42 min, 135 Level, Jäger L4, 207 gebratenes Fleisch.
    - Sammler-Dorf: Jungsteinzeit nach 47 min, 121 Level, Sammler L4, 127 gebratenes Fleisch.
  - **Feuerstein: Werkzeug oder Waffen:**
    - Werkzeug: Jungsteinzeit nach 41 min, Palisade L1, kein Schießhaus.
    - Waffen: Jungsteinzeit nach 47 min, Palisade L2, Schießhaus, beste Welle 20 statt 18.
  - Die Unterschiede sind sichtbar, aber mäßig: Der Aufstieg verlangt alle Urzeit-Ketten auf L3, und die Zahlen schwanken mit den Gewichten.

### Offen / bekannte Probleme
- **„Jede Minute etwas Neues“ in der ersten Stunde** misst die Sim am gierigen Bot. Er spart vor teuren Käufen und vor dem Aufstieg mehrere Minuten, obwohl Bezahlbares da ist; daher 5 min 10 s statt 1 min. Ein Spieler kauft in der Zeit Kleinigkeiten. Bot oder Messung bei Gelegenheit verbessern (z. B. Sparen nur für einen Rohstoff).
- Die Kaserne kommt beim Bot erst in der Jungsteinzeit (1 h 28 min), weil er Palisade L2 spät kauft. Für Spieler ist sie spät in der Urzeit erreichbar.
- Die Wahl-Bots unterscheiden sich nur mäßig; stärkere Wahlen kommen mit späteren Phasen (Verderb, Spezialisierungen).
- Der Wald zeigt bei vollem Lager „Lager voll – Puffer füllt sich“ (Text der allgemeinen Engpass-Anzeige); in der Leiste ist das „+x/min“ bei vollem Lager jetzt ausgeblendet.
- `package-lock.json` steht noch auf Version 0.6.0 (war schon vorher so; nicht angefasst).

### Neue Entscheidungen
Siehe `ENTSCHEIDUNGEN.md`, Abschnitt „Runde 3, Phase 2 – Urzeit neu (0.8.0)“. Die wichtigste: **Gratis ist der Holzfäller**, der Sammler kostet 10 Holz, wie in 0.7.3 gewünscht; Nahrung gibt es trotzdem nach 41 s.

### Bitte auf dem Handy testen
1. **Neues Spiel:** Ist sofort klar, dass du den Holzfäller gratis einstellst und danach den Sammler für 10 Holz? Gibt es vor Minute 1 Nahrung?
2. **Wald:** Im Holz-Blatt und beim Tipp auf den Wald: Sinkt der Bestand, wenn du den Holzfäller levelst, und wächst er langsam nach? Zeigt der Jäger „x % langsamer“, wenn der Wald klein wird?
3. **Nahrung:** Oben steht nur „Nahrung“. Öffnet ein Tipp die Sorten (Beeren, Fleisch, gebratenes Fleisch)? Funktionieren ↑ und „Zurück zur Automatik“? Zahlst du beim Kaufen mit der richtigen Sorte?
4. **Lagerfeuer:** Erscheint es mit dem ersten Feuerstein? Dreht es Seile (aus Fasern oder Schilf), brät Fleisch und gibt Wissen? Ist die Rezeptwahl verständlich?
5. **Feuerstein:** Fühlt es sich wie eine Wahl an, ob er in Steinaxt und Schaber oder in Pfeilspitzen und Knochenspeere geht?
6. **Werkplatz:** Ist die Karte mit sieben Rezepten auf 360 px noch lesbar?
7. **Jäger und Knochenspeer:** Merkst du ab Jäger Level 3, dass Knochenspeere verbraucht werden, und weißt du, wo neue herkommen?
8. **Wellen:** Kommt je Welle nur eine Gegnerart? Sind die ersten Wellen mit Held, Palisade und Turm gut machbar?
9. **Tempo:** Kommen neue Bewohner spürbar langsamer? Fühlen sich leere Arbeitsplätze (15 %) zu streng an?
10. **Offline:** Nach einer Pause von 1 h und von über 2 h: Stimmen die Angaben in „Willkommen zurück“ (15 %, danach die Hälfte)?

## Runde 3 – Phase 2.4: Aufräumen ✅ (0.8.1)

Kein geändertes Spielverhalten. **Nächste Phase: 2.5 (Hotfix).**

### Fertig
- **Engine aufgeteilt:** `src/engine/game.ts` (1 694 → 731 Zeilen) behält Zustand, Nachschlage-Tabellen, Rohstoff-Helfer und die öffentliche Schnittstelle. Die Logik liegt in `src/engine/game/`:
  - `conditions.ts` Bedingungen, Sichtbarkeit, Entdecken, Hürden
  - `effects.ts` Kennzahlen, Lager, Querverbindungen, Aufklärung, Kostenfaktoren
  - `production.ts` Tick, Rezepte, Puffer, Verschleiß, Wald
  - `shop.ts` Kaufen und Wahlen · `waves.ts` Wellen und Fähigkeiten · `research.ts` Forschung
  - `age.ts` Aufstieg · `prestige.ts` Prestige · `machine.ts` `isMachine`
- **Oberfläche aufgeteilt:** `src/ui/sheets/` (node, village, resource, settings, offline, cost) und `src/ui/views/` (village, realm, category, hero, common). `sheets.tsx` und `views.tsx` sammeln nur noch die Exporte.
- Nur verschoben: keine IDs, Spielstand-Felder oder Balance-Werte geändert, kein Test angefasst.
- **Prüfung vorher und nachher:**
  - `npm test` 244 grün, `npm run typecheck` und `npm run build` grün.
  - `npm run sim -- --timeline`: Ausgabe identisch (`diff`, 849 Zeilen).
  - UI-Rauchtest (`urzeit`, 360 px, hell und dunkel): Bilder wie vorher, keine Konsolenfehler.
- **`CLAUDE.md` neu:** Projekt und Rangfolge, Ordner-Landkarte, Ablauf jeder Phase in 8 Schritten, feste Regeln. Die Meilensteine der Runde 1 liegen jetzt in `docs/archiv/MEILENSTEINE-Runde1.md`. `UMBAU-PLAN.md` Abschnitt 3 „Ablauf“ verweist auf `CLAUDE.md`.
- **Plan ergänzt:**
  - Abschnitt 2.8 „Spieltest 0.8.0“ mit den Entscheidungen des Spielers.
  - Neue Phasen 2.5–2.9, 3.5, 3.6, 13.5 und 13.6.
  - Ergänzungen in den Phasen 3, 4–14 und 17, in den Leitlinien und bei den offenen Punkten.
- **Spieltest-Unterlagen** nach `docs/spieltest-0.8.0/` verschoben.

### Regel → steht jetzt in
| Regel (alte `CLAUDE.md` / alter Abschnitt „Ablauf“) | steht jetzt in |
|---|---|
| Handy-Incremental aus radialen Skillbäumen, 10 Epochen | `CLAUDE.md` 1 |
| `SPIELDESIGN.md` vollständiges Design; `prototyp-v2.html` nur optische Referenz | `CLAUDE.md` 1 |
| `UMBAU-PLAN.md` ist der Arbeitsplan (Entscheidungen, Regeln, Phasen) | `CLAUDE.md` 1 |
| Immer nur eine Phase pro Auftrag, danach anhalten | `CLAUDE.md` 3.8 und 4; `UMBAU-PLAN.md` Kopf |
| Design-Dokumente in `docs/` und `docs/REZEPTE.md` | `CLAUDE.md` 2 (Dokumente) |
| Rangfolge bei Widersprüchen | `CLAUDE.md` 1; `UMBAU-PLAN.md` Kopf |
| Vor jeder Phase lesen (CLAUDE, Plan, docs, SPIELDESIGN, VERFLECHTUNG, PROGRESS, ENTSCHEIDUNGEN) | `CLAUDE.md` 3.1 |
| Plan Runde 2 in `docs/archiv/` | `CLAUDE.md` 2 und 4 |
| Phasen der Reihe nach, ohne Rückfragen | `CLAUDE.md` 4 |
| Unklares entscheiden, eine Zeile mit Begründung in `ENTSCHEIDUNGEN.md` | `CLAUDE.md` 3.2 |
| Nach jeder Phase Tests und Typprüfung, Fehler beheben | `CLAUDE.md` 3.4 |
| `PROGRESS.md` aktualisieren (fertig, offen, bekannte Probleme) | `CLAUDE.md` 3.6 |
| Commit mit klarer Nachricht | `CLAUDE.md` 3.7 |
| Nie committete Arbeit verwerfen | `CLAUDE.md` 4 |
| Nach jedem Commit `git push origin main`; Fehlschlag in `PROGRESS.md`; nie force-pushen | `CLAUDE.md` 3.7 |
| Sonst nichts veröffentlichen, nichts außerhalb des Projektordners anfassen | `CLAUDE.md` 4 |
| Steckt etwas fest: in `PROGRESS.md` beschreiben, committen, Rest fertig machen | `CLAUDE.md` 4 |
| Datengetrieben: Inhalte in `src/data/`, Engine ohne Inhalte, Balancing in `balance.ts` | `CLAUDE.md` 3.3 und 2 |
| Spiellogik getrennt von der Oberfläche, Engine ohne Browser testbar | `CLAUDE.md` 3.3 |
| localStorage mit Versionsnummer und Migrationen, Offline-Fortschritt beim Laden | `CLAUDE.md` 4 |
| `npm run sim` nach jeder Inhalts-Phase, grob balancieren | `CLAUDE.md` 3.4 |
| Keine Zielzeiten, mehrere hundert Stunden erwünscht | `UMBAU-PLAN.md` 3 Leitlinien (Tempo); Verweis in `CLAUDE.md` 4 |
| Keine langen Stillstände (2–3 / 5 min), jede Minute etwas Neues | `UMBAU-PLAN.md` 3 Leitlinien (Tempo); `CLAUDE.md` 3.4 und 4 |
| Freie Entscheidungen, regelbasiert in den Daten, keine KI zur Laufzeit | `UMBAU-PLAN.md` 3 Leitlinien; Verweis in `CLAUDE.md` 4 |
| Texte deutsch, Code englisch | `CLAUDE.md` 4 |
| Mobile-first 360–430 px, Tippziele ≥ 44 px, Dunkel- und Hellmodus | `CLAUDE.md` 4 |
| Meilensteine Runde 1 | `docs/archiv/MEILENSTEINE-Runde1.md` (Verweis in `CLAUDE.md` 4) |
| Neue Arbeit nur nach `UMBAU-PLAN.md` (Runde 3) | `CLAUDE.md` 1 und 4 |
| Spielstände: Phase 1 setzt neu auf, danach jede Zustandsänderung = Version + Migration + Ladetest | `CLAUDE.md` 3.3 (Neustart-Ausnahme); Phase-1-Schnitt in `UMBAU-PLAN.md` 2.1 |
| Zufall nur über den gespeicherten Zufallsgenerator mit Startwert | `CLAUDE.md` 3.3 |
| Keine Tests löschen oder abschwächen; abgelöste Regeln umschreiben + `ENTSCHEIDUNGEN.md` | `CLAUDE.md` 3.3 |
| `npm test`, `typecheck`, `build` grün | `CLAUDE.md` 3.4 |
| Sim: Stillstand, „jede Minute etwas Neues“, zwei Bots | `CLAUDE.md` 3.4 |
| UI-Rauchtest 360 px hell und dunkel, Fotos ansehen, Konsolenfehler beheben | `CLAUDE.md` 3.4 |
| `PROGRESS.md` mit „Bitte auf dem Handy testen“ (5–10 Punkte) und neuen Entscheidungen | `CLAUDE.md` 3.6 |
| `SPIELDESIGN.md`: [GEPLANT] → umgesetzt | `CLAUDE.md` 3.6 |
| Version in `package.json`, Eintrag in `src/data/changelog.ts` | `CLAUDE.md` 3.6 |
| 3D-Karte: neue Gebäude auf reservierte Plätze (Phase 1.5) | `CLAUDE.md` 3.5; `UMBAU-PLAN.md` Phase 1.5 |

### Offen / bekannte Probleme
- Im Rauchtest steht Holz über der Lagergrenze (83 / 70); das ist schon der bekannte Fehler „Lager kappen“ aus Phase 2.5, nicht neu.
- Die Spieltest-Notizen (`.docx`) werden nicht automatisch gelesen; die Entscheidungen daraus stehen in `UMBAU-PLAN.md` 2.8.

### Neue Entscheidungen
Siehe `ENTSCHEIDUNGEN.md`, Abschnitt „Runde 3, Phase 2.4 – Aufräumen (0.8.1)“.

### Bitte auf dem Handy testen
1. Das Spiel startet, auf dem Startbildschirm steht „0.8.1 – Aufgeräumt“.
2. Dein Spielstand lädt, Bestände und Level sind wie vorher.
3. Dorf, Reich, Kategorie, Knoten-Blatt, Rohstoff-Blatt, Dorf-Blatt und Einstellungen öffnen sich wie gewohnt.
4. Kaufen, Wellen, Forschung und die 3D-Karte funktionieren wie vorher.

## Runde 3 – Phase 2.5: Hotfix ✅ (0.8.2)

### Fertig
- **Wellenzähler:** Jeder Sieg erhöht `waves.won`; Spielstand v15 übernimmt den alten Bestwert (`waves.best`). Mission „drei Wellen“, Auto-Wellen ab 5, Verteidigungsknoten ab 10 und Heureka bei 25 greifen wieder.
- **„(Querverbindung)“** → „Jäger gestärkt +3 %“; unbekanntes Ziel → nichts. Zeile im Knoten-Blatt heißt „Gestärkt durch“.
- **Nichts zappelt:** Rohstoff-Kacheln mit fester Breite (168 px), Rate immer reserviert, gleich breite Ziffern; Status- und Engpass-Zeile der Produktionskarten mit festem Platz (2 Zeilen); „+1“ über der Karte statt über dem Titel.
- **Nur der nächste Schritt:** Andeutungen („???“) höchstens eine Epoche voraus (`withinReach`), auch bei Gilden (Dampfmaschine/Chipfabrik weg); Vermächtnis-Reich auf Ring 4; gleiche Bedingungen in der Benötigt-Liste nur einmal.
- **Fähigkeiten** nur in einer laufenden Welle; Abklingzeit × 3 (`balance.abilityCooldownMult`).
- **Heldenbegriffe je Klasse:** ohne Klasse Angriff/Geschwindigkeit/Reichweite, Fernkampf Schuss/Schussgeschwindigkeit/Reichweite, Nahkampf Schlagstärke/Schlaggeschwindigkeit/Schlagreichweite (`nameBy` im Knoten).
- **Langhaus → Rathaus:** Name, Mission, Texte, Karte; Kennung `b_townhall`, Spielstand v16 benennt alte Kennungen und Chronik-Texte um. `docs/KARTE.md` neu erzeugt.
- **Lager kappen:** Ursachen gefunden und mit Tests belegt: (1) Beute zählte gegen die Grenze der Sorte statt des Nahrungs-Pools; (2) Lager-Stufe II Level 1 gab weniger Platz als Stufe I Level 5. Behoben (Lagerwert steigt nur noch), dazu eine Sicherung am Ende jedes Ticks.
- **Waffen nur für Kampf:** Güter mit `weapon` (Knochenspeer, Pfeile, Bögen, Rüstungen, Schwerter), Reiche/Kategorien mit `combat`; neue Prüfung in `validate.ts` (Kosten, Verschleiß, Zutaten, Tribut, Füllgut) – grün. Neues Werkzeug **Jagdspeer** (Werkplatz: Knochen, 2 Holz, Pfeilspitze): Verschleiß des Jägers, Tribut E1→E2 (10), Fischer und Rinderzucht Level 3, Jäger Stufe II statt Pfeilen. Pfeile/Schwerter aus `levelFill`; der Keulenkrieger nimmt den Knochenspeer auf L4.
- Tests: `tests/hotfix.test.ts` (Lager, Wellenzähler, Migrationen, Waffenprüfung, Heldennamen, Andeutungen, Fähigkeiten). 259 Tests grün.

### Sim (vorher → nachher)
- Jungsteinzeit nach 1 h 3 min → 43 min (Rathaus L2 kommt früher, weil Lager nicht mehr schrumpfen und Wellen zählen); Bronzezeit 2 h 33 → 3 h 47 (Bretter knapp). Keine Zielzeiten, die Untergrenze im Test (40 min) hält.
- Längster Stillstand in den ersten 30 min: 5 min 25 s ✗ → 2 min 50 s ✓.

### Offen / bekannte Probleme
- Sim: Jagdspeer beim gierigen Bot 70 % der Zeit knapp (vorher Knochenspeer 75 %); eine Strecke von 6 min ohne Neuigkeit ab 30 min; Schwerter nie in 20 h.
- Die Rezeptliste auf der Werkplatz-Karte bricht unschön um – gehört zu Phase 2.6 (aufklappbare Gruppen).

### Neue Entscheidungen
Siehe `ENTSCHEIDUNGEN.md`, Abschnitt „Runde 3, Phase 2.5 – Hotfix (0.8.2)“.

### Bitte auf dem Handy testen
1. Dein Spielstand lädt; im Dorf heißt das Langhaus jetzt Rathaus, auch in der Chronik und auf der 3D-Karte.
2. Die Mission „drei Wellen“ zählt mit; ab 5 gewonnenen Wellen gibt es Auto-Wellen.
3. Rohstoff-Leiste: Die Kacheln bleiben beim Laufen ruhig, nichts springt hin und her.
4. Produktionskarten: Status- und Engpass-Zeile ändern die Kartenhöhe nicht mehr; „+1“ verdeckt den Namen nicht.
5. Kein Bestand steht über seiner Lagergrenze (z. B. nach Beute oder nach dem Kauf einer Lager-Stufe).
6. Im Knoten-Blatt steht „Jäger gestärkt +3 %“ statt „(Querverbindung)“.
7. Im Dorf und bei den Gilden gibt es keine Andeutungen mehr, die mehr als eine Epoche voraus liegen.
8. Fähigkeiten lassen sich nur in einer Welle auslösen und brauchen länger zum Aufladen.
9. Fernkampf-Held: „Schuss“, „Schussgeschwindigkeit“, „Reichweite“.
10. Der Jäger braucht ab Level 3 Jagdspeere; der Werkplatz baut sie.

## Runde 3 – Phase 2.6: Entrümpelung der Oberfläche ✅ (0.8.3)

### Fertig
- **Bewohnerkosten an den Lagern** (Spieltest 0.8.0, blockierte den Spieler): Statt ×1,6 je Bewohner kostet der Aufstiegs-Bewohner jeder Epoche (7, 8, 20, 35; danach Marken in `balance.ts`) 85 % der Lagergrenze seiner Epoche; dazwischen geometrisch. Mehrere Güter mit eigenem Anker (Nahrung, Bretter ab 10, Stoff sobald hergestellt, Steinhammer ab 30 mit 5 %). Bewohner 35 kostet jetzt 8 Mio Nahrung statt 87 Mio und passt in die Lager der Eisenzeit. Keine Migration (Kosten werden berechnet).
- **Rohstoff-Leiste mit festen Gruppen** (Daten `src/data/bargroups.ts`, Prüfung in `validate.ts`): Gruppe erscheint mit ihrem ersten Gut, leuchtet bei voll/leer, klappt beim Antippen die Güter auf.
- **Wellen-Tafel entrümpelt** (Bild 17/18): nächste Welle, Prognose, Start, Gegner, Mauer-Leben und das letzte Ergebnis in einer Zeile; Schaden je Verteidiger und Beute/Plünderung hinter „Details“, gruppiert nach Leisten-Gruppen.
- **Knotenkarte schlank:** nur Name, Level, Effekt, Status, Kaufknopf; Werkstätten zeigen das laufende Rezept „+n weitere Rezepte“, Querverbindungen nur im Blatt.
- **Knoten-Blatt:** keine „0 …/min“-Zeilen, nur das laufende Rezept; Rezeptwahl in aufklappbaren Gruppen (Werkzeuge, Waffen, Bauteile …); „Vorrat reicht – wartet auf Bedarf“.
- **Gesperrtes:** „Noch nicht freigeschaltet“, Voraussetzungen hinter einem Knopf („x von y erfüllt“) – auf Karten, im Knoten-Blatt und beim Epochenaufstieg. „Wird gebraucht für“ im Rohstoff-Blatt aufklappbar. Bedingung „5 Werkzeuge hergestellt“ statt „5 tools“.
- Plan ergänzt: Spieltest-Punkte A und B in Phase 2.6, Punkt C (Bewohner-Level sichtbar, Regel gilt nach dem Umbau weiter) in Phase 3. Bilder 16–18 vom Branch übernommen.
- Tests: Lager-Regel (jeder Bewohner bis zur höchsten Grenze 188 passt in seine Epoche, Aufstiegs-Bewohner ≥ 70 %), Marken aus `ages.ts`, Ladetest 29 Bewohner in E4 bei vollen Lagern. 262 Tests grün.

### Sim (30 h, gieriger Bot)
- Volllaufen für den Aufstiegs-Bewohner: **E1** Bewohner 7 nach 48 min (19 min nach dem vorigen, 281 Nahrung) · **E2** Bewohner 8 nach 3 h 16 (2 h 28 nach dem vorigen, 11,7 k Nahrung) · **E3** Bewohner 20 nach 12 h 48 (41 min nach dem vorigen; 206 k Nahrung, 155 k Bretter) · **E4** nicht erreicht (der Bot kommt in 30 h nicht in die Eisenzeit, wie schon in 0.8.2).
- Epochen: Jungsteinzeit 1 h 11, Bronzezeit 3 h 43 (0.8.2: 43 min / 3 h 47). Stillstand (nichts bezahlbar) höchstens 1 min 10 s ✓; „jede Minute etwas Neues“: längste Lücke 3 min 5 s (vorher 6 min 10 s).

### Offen / bekannte Probleme
- Der Bot baut die Lager der Bronzezeit langsam aus (Bretter-Grenze 30 k gegenüber 192 k Bezug); Bewohner 9–20 brauchen dadurch etwa 9 h. Echte Spieler mit vollen Lagern sind schneller – beobachten.
- Sim-Zeile „längster Stillstand in den ersten 30 min“ (Wartezeit zwischen zwei Käufen) 4 min 15 s ✗; „nichts bezahlbar“ bleibt 0 s ✓.
- Die Statuszeile der Werkstatt-Karte kürzt die Rate („0,28 G…“), wenn Arbeiter-Abzeichen und Auslastungsknopf daneben stehen.
- Rohstoff-Gruppen mit einem leeren Gut leuchten rot, auch wenn das Gut gerade niemand braucht (z. B. Feuerstein am Anfang).

### Neue Entscheidungen
Siehe `ENTSCHEIDUNGEN.md`, Abschnitt „Runde 3, Phase 2.6 – Entrümpelung der Oberfläche (0.8.3)“.

### Bitte auf dem Handy testen
1. **Dein Spielstand mit 29 Bewohnern:** Im Bewohner-Blatt steht ein bezahlbarer Preis; mit vollen Lagern kannst du wieder Bewohner aufnehmen.
2. Der Bewohner für den nächsten Aufstieg kostet etwa 85 % deiner Lager – fühlt sich das teuer, aber machbar an?
3. Rohstoff-Leiste: Gruppen antippen klappt die Güter auf und wieder zu; volle Gruppen leuchten gelb, leere rot.
4. Wellen-Tafel nach einem Sieg und nach einer Niederlage: eine Ergebniszeile, „Details“ zeigt Schaden und Beute nach Gruppen.
5. Werkplatz: Die Karte zeigt nur das laufende Rezept; im Blatt sind die Rezepte in aufklappbaren Gruppen.
6. Knoten-Blatt einer wartenden Werkstatt: keine „0 …/min“-Zeilen mehr.
7. „???“-Karten: „Noch nicht freigeschaltet“, Voraussetzungen erst nach Antippen von „Voraussetzungen“.
8. Dorf-Blatt: Die Bedingungen für den Epochenaufstieg sind hinter „Voraussetzungen“.
9. Rohstoff-Blatt: „Wird gebraucht für“ klappt auf.

## Runde 3 – Phase 2.7, Nachtrag (0.8.6)

### Fertig
- **Wellen-Tafel wieder direkt sichtbar** (Spielerwunsch „ich finde die Wellen gar nicht“): in jeder Verteidigungs-Kategorie über dem Baum, nicht mehr im Blatt hinter der Mitte. Rauchtest `waves` hell und dunkel geprüft.

### Bitte auf dem Handy testen
1. Verteidigung → Mauern: Tafel oben mit „Welle starten“, Baum darunter noch gut bedienbar?
2. Während des Kampfs: Fortschritt oben sichtbar, Baum verschiebbar?
3. „Details“ aufklappen: Tafel scrollt, ohne den Baum zu verdrängen?

## Runde 3 – Phase 2.7: Baum-Ansicht (0.8.5)

### Fertig
- **Ebene 3 ist ein radialer Baum** mit Epochenringen statt der Kartenliste: Knoten im Ring ihrer Epoche, Eltern datengetrieben (Zutat, Kettenvorgänger, Gruppenkopf, Mitte), weitere Lieferanten als dünne Querverbindung. Antippen öffnet das Knoten-Blatt (jetzt mit Lieferkette „… von / … an“, Fähigkeit, Truppwerten), die Mitte das neue Kategorie-Blatt (Bestände, Engpass, Wellen, Held, Haus, Beruf, Forschung, Wahlen). Kaufbare Knoten tragen einen kleinen Pfeil, wartende zeigen „fehlt: …“.
- **Anordnung ohne Kreuzungen und Überlappung** für alle drei Ebenen (`src/ui/layout.ts`, Tests in `tests/layout.test.ts`: Holz-Beispiel aus Bild 9, 40 Knoten, 25 Zufallsbäume ohne Überlappung und Kreuzung).
- **Dorf und Gilden** ordnen sich damit ohne Überlappung (Bild 12); der Gilden-Baum hängt Berufe an ihren Lieferanten (Holzfäller → Zimmermann, Köhler → Schmelzer …).
- **Militär:** Einheiten als Knoten im Ring ihrer Epoche, Ausbildung und Werte-Knoten im Blatt der Einheit.
- Rauchtest-Szenario `baum` (Dorf, Gilden, Reich und Kategorie in Epoche 3, 5, 9, Blätter, Leistung); `urzeit`, `waves`, `chain` angepasst.
- **Leistung:** mit 4-fach gedrosselter CPU (Handy) 24 Knoten (Gilden E9) bzw. Fußtruppen: etwa 16–17 ms je Neuzeichnung, also im Takt eines Bildes. Die Anordnung wird zwischengespeichert und nur neu berechnet, wenn Knoten, Ringe, Eltern oder Namen sich ändern.
- Tests 268 grün, Typecheck und Build grün; Sim unverändert (nur Oberfläche).

### Bekannte Probleme
- Phase 6: Der Bot erreicht Epoche 5 in 60 h nicht – Wellenziel E5 (und schon E4 nach 31 h) zu hoch für ihn, und den Tribut (Eisenbarren, Nägel, Münzen) verbaut er laufend. Wellenziele gehören zu Phase 7 (Wellen-Aufbau neu).
- In Epoche 9 sind die Bäume auf Ebene 2 groß (bis zu 8 belegte Ringe) – die Anfangsansicht zeigt alles, die Knoten sind dann klein; heranzoomen hilft.
- Breitenschätzung der Beschriftung ist eine Faustregel (Cinzel); sehr lange Namen könnten knapp werden.
- Sim wie 0.8.4: Stillstand in den ersten 30 min 4 min 15 s, erste Schwerter nie (unverändert, kein Teil dieser Phase).

### Bitte auf dem Handy testen
1. Kategorie Holz: Steht alles im Ring seiner Epoche, und passt die Kette Holzfäller → Sägewerk → Plattenwerk, Holzfäller → Köhlerei?
2. Knoten antippen: Öffnet das Blatt, ohne zu zoomen? „Leveln“ und „… von / … an“ verständlich?
3. Mitte antippen: Bestände, Engpass, Wellen (bei Mauern) im Kategorie-Blatt?
4. Wellen-Leiste oben antippen: Öffnet sich die Wellen-Tafel gleich mit?
5. Fußtruppen: Jede Einheit im Ring ihrer Epoche, Ausbildung und Werte im Blatt der Einheit – reicht das?
6. Dorf (Bild 12) und Gilden ab Epoche 3: keine Überlappung mehr, lesbar?
7. „???“ antippen: Hinweis und Voraussetzungen, ohne den Namen zu verraten?
8. Läuft der Baum flüssig (Zoomen, Verschieben) mit vielen Knoten?

## Runde 3 – Phase 2.6, Nachtrag (0.8.4)

### Fertig
- **Wellen-Tafel: eigene Verluste** (Spielerwunsch): Zeile „Verluste: x gefallen, y Bewohner verwundet“; unter „Details“ je Einheit, gerettet vom Krankenhaus, Namen der Verwundeten. Spielstand v17 mit Migration und Ladetest.
- **Rohstoff-Leiste:** „leer“ zählt nur, wenn ein laufendes Gebäude das Gut verarbeitet oder verschleißt, und geht dann vor „voll“.
- Tests: Verluste nach einer verlorenen Welle, Migration v16 → v17. 264 Tests grün.

### Bitte auf dem Handy testen
1. Nach einer Welle mit Truppen: Stimmt die Zeile „Verluste“, und zeigt „Details“ die Gefallenen je Einheit und die Namen der Verwundeten?
2. Nach einer Welle ohne Verluste steht „Keine eigenen Verluste.“
3. Leiste: Eine Gruppe mit einem vollen und einem leeren, gebrauchten Gut leuchtet rot und nennt das leere Gut.
4. Ein leeres Gut, das niemand verbraucht (z. B. Feuerstein ganz am Anfang), färbt die Gruppe nicht rot.

## Runde 3 – Phase 2.8: Stufen als eigene Knoten ✅ (0.9.0, Spielstand-Neustart)

### Fertig
- **Jede Stufe ist ein eigener Knoten** im Ring ihrer Epoche, am Vorgänger (Holzlager I → II, Angriff I → II → III), datengetrieben aus `tiers`/`tierNames` (`src/data/stages.ts`); aus 341 Knoten werden rund 2000.
- **Nachfolger löst Vorgänger ab:** Stufe I bleibt auf Level 5 stehen und wirkt nicht mehr; Bewohner, Auslastung, Werkzeug, Rezept und Puffer wandern mit. Werte (auch Lager) sinken beim Ablösen nie.
- **Einheitenlinien** wie in UMBAU-PLAN 2.8: Fußtruppen, Fernkämpfer, Reiterei, Kriegsgerät – jede Einheit hängt an ihrem Vorgänger.
- **Prüfung** in `validate.ts`: Jeder Stufen-Knoten hat seinen Vorgänger (Stufe − 1 derselben Linie) und steht genau eine Epoche danach.
- Alle Kennungen umgestellt: Engine, Bot, Bedingungen und Hürden (`{node, tier}` → Stufen-Kennung), Ziele, Aufstieg, Bewohner-Lagerbezug, Baum-Eltern, Knoten-Blatt (Werte je aktueller Stufe), 3D-Karte (Platz der Stufe I, Modell der höchsten Stufe).
- **Neustart:** Spielstand v18, ältere Stände werden sauber abgelehnt; der Startbildschirm erklärt es und bietet „Alten Stand sichern“ (Test in `tests/savecut.test.ts`).
- Leistung: Takt, Entdecken und Arbeitsplätze überspringen ungebaute Stufen; Baum-Eltern zwischengespeichert (Gilden-Baum E9 wieder im Bildtakt).
- Tests: 275 grün (5 neue für Stufen), Typprüfung und Build grün, Rauchtest `stufen` (Militär-Zweige, Holzlager II, Keulenkrieger-Blatt) hell und dunkel ohne Konsolenfehler.
- Sim (6 h): Jungsteinzeit 1 h 11, Bronzezeit 3 h 23 (vorher 1 h 11 / 3 h 43); längster Stillstand nach 30 min 1 min 10 s, über 5 min: 0; beide Wege spielbar. Unverändert ✗ wie vorher: Wartezeit zwischen zwei Käufen in den ersten 30 min 4 min 15 s, 3 min ohne Neuigkeit ab Minute 31.

### Offen / bekannte Probleme
- Das Blatt der letzten Einheit einer Stufe zeigt „Höchste Stufe erreicht“, nicht „weiter mit Speerträger“.
- Der gierige Bot reagiert chaotisch: je nach Denktakt Bronzezeit nach 3 h 35 bis über 5 h (schon beim alten Stand so).

### Neue Entscheidungen
Siehe `ENTSCHEIDUNGEN.md`, Abschnitt „Runde 3, Phase 2.8 – Stufen als eigene Knoten (0.9.0)“.

### Bitte auf dem Handy testen
1. Startbildschirm mit altem Spielstand: Hinweis lesbar, „Alten Stand sichern“ lädt eine Datei, „Neu beginnen“ startet sauber.
2. Holz-Baum: Holzfäller I auf Level 5 → „Holzfäller II“ erscheint im nächsten Ring am Vorgänger; Kauf → Bewohner wandert mit.
3. Holzlager II kaufen: Lagerplatz wird größer, nie kleiner.
4. Militär → Fußtruppen: Keulenkrieger → Speerträger als Kette, jede Einheit ausbildbar.
5. Blatt einer Einheit: „Werte verbessern“ zeigt Angriff I, nach Level 5 Angriff II.
6. Abgelöste Stufe antippen: Level 5, wirkt nicht mehr – ist das verständlich?
7. Gilden-Ansicht und große Bäume (Holz, Nahrung) in späten Epochen: flüssig?
8. 3D-Karte: Gebäude auf Stufe II zeigt das größere Modell.

## Runde 3 – Phase 2.8, Nachtrag (0.9.1)

### Fertig
- **Heldenklasse wieder wählbar** (Spielerwunsch „unter Held kann ich keine Klasse auswählen“): Die Kategorie Klasse hat keine Knoten und zeigte seit 0.8.5 nur eine leere Liste. Die Wahl steht jetzt dort; offene Wahlen stehen in jeder Kategorie über dem Baum.
- Rauchtest `hero` angepasst (Fähigkeit im Blatt während einer Welle), hell und dunkel ohne Konsolenfehler.

### Bitte auf dem Handy testen
1. Held → Klasse: Nahkampf/Fernkampf antippen, „… wählen“ – danach erscheinen Angriff, Verteidigung, Fähigkeiten?
2. Nach der Wahl: Klasse zeigt die gewählte Klasse.

## Runde 3 – Phase 2.9: Wirtschaft und Lagerung ✅ (0.9.2)

### Fertig
- **Herstellung in der Wirtschaft:** Werkzeuge (Werkplatz, Gießerei, Zeugschmiede) und Waffenkammer (Spitzenmacher, Pfeilmacher, Bogenbauer, Rüstmacher, Waffenschmied) gehören zum Reich Wirtschaft; in Rohstoffe bleibt nur Rohstoff → Rohstoff (Sägewerk, Köhlerei, Schmelze, Seilerei, Steinmetz, Lagerfeuer …). Kennungen bleiben.
- **Lagerung als eigener Dorf-Ast** mit Rohstofflager, Vorräte, Werkstattlager, Großlager – alle Lager samt Stufen-Knoten, dazu das Lagerhaus.
- **Forschungszweig „Lagerung“** im Wissen: ein Punkt je Material (15 Punkte, Epoche 1–9) schaltet sein Lager frei; „Vorratsgruben 1“ ist dorthin umgezogen.
- **Baukosten je Stufe:** Stufe II Level 1 kostet zwei Güter, Stufe III drei … (höchstens fünf); Kaserne mit Stein, Stufe IV Eisen, V Stahl; Schießhaus mit Seilen und Spitzen; Stall und Schmiede passend. Prüfung in `validate.ts`.
- **„Weiter mit Speerträger“** statt „Höchste Stufe erreicht“ im Blatt (Einheiten und Stufen), antippbar; Stufen-Blätter heißen „Kaserne II“ auch vor dem Kauf.
- **Spielstand v19** mit Migration (gebaute/entdeckte Lager behalten ihre Freischaltung) und Ladetest; Bot, Ziele, Karten-Test mitgezogen. 3D-Karte: keine Änderung nötig (Kennungen gleich, alle Lager und Werkstätten hatten schon Plätze).
- Tests 285 grün (neu: `tests/phase29.test.ts`), Typprüfung und Build grün. Rauchtest `lager` (Dorf mit Lagerung, Reich Lagerung, Rohstofflager, Wirtschaft, Werkzeuge, Forschung Lagerung, Kaserne-II-Blatt, Keulenkrieger „Weiter mit“) hell und dunkel ohne Konsolenfehler.
- **Sim (6 h) vorher → nachher:** längste Wartezeit ohne Kauf in den ersten 30 min 4 min 15 s ✗ → 2 min 10 s ✓; längste Strecke ohne Neuigkeit (1. Stunde) 3 min 5 s → 2 min 30 s (Ziel 1 min, weiter ✗); Stillstand (nichts bezahlbar) 0 s / 1 min 10 s → 0 s / 0 s; Jungsteinzeit 1 h 11 → 49 min, Bronzezeit 3 h 23 → 3 h 31; „dauerhaft am Lagerlimit“ nichts. Über acht Denktakte gemittelt: Neuigkeit 5:01 → 4:38, Wartezeit 30 min 3:28 → 3:03. Beide Bots spielbar (Miliz-Bot Bronzezeit 5 h 4).

### Offen / bekannte Probleme
- „Jede Minute etwas Neues“ bleibt verfehlt (2–7 min je nach Denktakt, meist kurz vor dem Aufstieg in die Jungsteinzeit, wenn der Bot für den Aufstieg spart).
- Längere Wartezeiten zwischen zwei Käufen in der Bronzezeit (bis 9 min, vorher 7 min) – Stillstand „nichts bezahlbar“ bleibt 0.
- Spätere Lager-Punkte (Epoche 5–9) sind grob bepreist; das Balancing dort kommt mit Phase 10–12.

### Neue Entscheidungen
Siehe `ENTSCHEIDUNGEN.md`, Abschnitt „Runde 3, Phase 2.9 – Wirtschaft und Lagerung (0.9.2)“. Freie Wahl: welches Lager man zuerst erforscht.

### Bitte auf dem Handy testen
1. Alter Spielstand (0.9.1) lädt: Lager stehen jetzt unter Dorf › Lagerung, gebaut und mit Level wie vorher; Chronik nennt den Umzug.
2. Neues Spiel: Nach dem Lagerfeuer erscheint im Wissen „Lagerung“ – „Holz stapeln“ für 1 Wissen erforschen, dann taucht das Holzlager auf.
3. Ist der Ast Lagerung im Dorf gut zu finden und die Aufteilung (Rohstofflager, Vorräte, Werkstattlager) verständlich?
4. Wirtschaft › Werkzeuge: Werkplatz (Urzeit), später Gießerei (Bronzezeit) und Zeugschmiede.
5. Kaserne II / Holzlager II antippen: Level 1 kostet zwei Güter; passen die Mengen?
6. Keulenkrieger auf Level 5: „Weiter mit Speerträger“ antippen springt zum Speerträger.
7. Schießhaus: Spitzen ab Level 2, Seile ab Level 4 – fühlt sich die Urzeit noch flüssig an?

## Nachtrag 0.9.3: Wellen als eigener Reiter ✅
Spielerwunsch direkt nach 0.9.2 (kein Plan-Schritt, kein neuer Spielstand).
- **Wellen-Reiter:** Die Zeile „Wellen · nächste: Welle N“ steht oben, sobald Wellen bekannt sind (auch im Kampf und bei Ruhe), und öffnet `karte.html?wellen=1`. Ziel „Welle starten“ und die Toasts nach einer Welle führen ebenfalls dorthin.
- **Karte:** Die echte Wellen-Tafel (`WavePanel`) steht oben, einklappbar; „Gegner“ öffnet das Gegner-Blatt. Die Probe-Welle ist weg, eine echte Welle schickt Gegner über die Südstraße. Das Spiel läuft auf der Karte weiter (gleicher Store, Speichern beim Verlassen); Sprünge zu Knoten führen zurück in den Skillbaum.
- **Verteidigung:** keine Wellen-Tafel mehr über dem Baum.
- **Helden-Fähigkeiten:** „Auslösen“ nur noch in der Wellen-Tafel (während einer Welle); das Knoten-Blatt im Helden-Ast verweist dorthin.
- Geprüft: Tests 285 grün, Typprüfung, Build; Rauchtest `waves` hell/dunkel ohne Konsolenfehler.

### Bitte auf dem Handy testen (0.9.3)
1. Oben die Zeile „Wellen“ antippen: Die Karte öffnet sich mit der Wellen-Tafel.
2. Welle starten: Kommen Gegner über die Südstraße? Läuft der Balken in der Tafel?
3. Während der Welle „Auslösen“ bei der Helden-Fähigkeit antippen.
4. Tafel einklappen/aufklappen; bleibt sie beim nächsten Öffnen so?
5. Zurück zum Skillbaum: Sind Ruhm und Beute angekommen (Spielstand gespeichert)?
6. Verteidigung › Mauern: Der Baum hat oben wieder Platz.

## Runde 3 – Phase 3: Berufe und Berufslinien ✅ (0.9.4, Spielstand v20)
- **Berufsbaum als Daten** (`src/data/professions.ts`): 127 Berufe in 10 Epochen nach SPIELDESIGN 9.5, Verzweigungen und Zusammenführungen (z. B. Zimmermann aus Stellmacher und Mühlenbauer), Priesterzweig, Parapsychologe, KI-Berufe aus dem Professor, fünf Meisterberufe mit ihrer Wurzel. `validate.ts` prüft Vorberufe und Epochen.
- **Bewohner-Level 1–5 je Tätigkeit** nach Arbeitsminuten (6/16/32/80 min). Erster Startberuf auf Level 4 = **Hauptberuf** (Beginn der Laufbahn), andere Startberufe danach bis Level 3, Berufe außerhalb der Laufbahn nur Level 1 (Hilfskraft) – kein Quereinstieg. Herkunft „Wurzel“ an jedem Bewohner.
- **Beförderung** ab Level 4 im Vorberuf, wenn die Epoche erreicht ist und es eine Tätigkeit gibt; aus jedem Beruf nur einmal (Wahl). Der neue Beruf wird Hauptberuf. Toasts für Hauptberuf, Meister und „kann befördert werden“.
- **Tätigkeiten** nach dem Baum: Werkplatz → Holzfäller, Lagerfeuer/Steine/Schilf → Sammler, Fischer → Jäger, Förster/Sägewerk → Förster, Seilerei/Feld → Bauer usw. Gilden je Beruf bleiben, Gilden-Level bleibt.
- **Teamjobs** als Engine-Regel (`team: true`): Paare, Tempo nach Durchschnitt beider Level, allein Stillstand. Noch kein Inhalt (Phase 10).
- **Gilden-Reich:** neuer Ast „Berufsbaum“ (radial, Ringe je Epoche, nächste Epoche als „???“), Berufs-Blatt (entsteht aus, führt zu, Tätigkeit, wer befördert werden kann, wer am nächsten dran ist).
- **Bewohner-Menü:** Zähler (Plätze besetzt/frei, ohne Arbeit, verwundet), Filter (Alle, Beförderung möglich, Ohne Arbeit, Linie …), Level als Zahl, Meister-Stern. **Bewohnerkarte:** Herkunft, Hauptberuf, Laufbahn, Beförderungs-Knöpfe, nächste Schritte, Berufe mit Level-Balken („nicht die Stufe des Gebäudes“), weitere Berufe einklappbar. Arbeiter-Block im Knoten-Blatt mit „Lv“ und Erklärung.
- **Wohnhaus ohne Obergrenze:** +5, +6, +7 … Plätze, Level n = n Güter (bis zu Chips), ×1,32 je Level.
- **Automatik** setzt Bewohner in ihren Hauptberuf (Tausch nur bei Gewinn).
- **Spielstand v20** mit Migration (Erfahrung, Laufbahn, Gilden, Entdeckungen ziehen um); Ladetest in `tests/berufe.test.ts`.
- **Bot:** befördert, schreibt „Hauptberuf:“ und „befördert:“ in die Chronik; die Sim zeigt einen Abschnitt „Phase 3 – Berufe“.
- **Sim (6 h) vorher → nachher:** Jungsteinzeit 49:31 → 49:16, Bronzezeit 3:31 → 2:58, längste Strecke ohne Neuigkeit (1. Stunde) 2:30 → 2:32 (ab 41:54, vor dem Aufstieg), Stillstand erste 30 min 2:10 → 2:30, danach 0. Ohne die neuen Bewohner-Ereignisse gezählt wären es 6:35 – die Hauptberufe (38–42 min) füllen genau die Wartezeit vor dem Aufstieg. Erster Hauptberuf nach 38:32, erste Beförderung 49:21 (Bauer), 15 Beförderungen in 6 h.
- Geprüft: Tests 299 grün, Typprüfung, Build; Rauchtest `berufe` hell und dunkel ohne Konsolenfehler.

### Offen / bekannte Probleme (Phase 3)
- Die 1-h-Vergleichs-Bots (Jäger- gegen Sammler-Dorf, Werkzeug gegen Waffen) liegen knapp an der Stundengrenze: Jäger-Dorf und Werkzeug schaffen die Jungsteinzeit jetzt erst nach 1 h (vorher 56 bzw. 53 min), dafür Waffen in 52 min (vorher nie). Engpass ist jeweils der Jagdspeer (Verschleiß beim Jäger) – Balancing Phase 10.
- Miliz-Bot: Bronzezeit 5:04 → 3:02, aber beste Welle 49 → 29 (Miliz-Meister ×1,5 statt bis ×1,8).
- Viele Berufe haben noch keine Tätigkeit (Viehhalter, Schamane, Heiler, Erzähler …); sie kommen mit ihren Epochen-Inhalten ab Phase 4.
- Der Bot befördert gern in denselben Beruf (am Ende 5 Weber) – echte Spieler wählen bewusster.

### Neue Entscheidungen
Siehe `ENTSCHEIDUNGEN.md`, Abschnitt „Runde 3, Phase 3 – Berufe und Berufslinien (0.9.4)“. Freie Wahl: welchen Weg ein Bewohner nach Level 4 nimmt.

### Bitte auf dem Handy testen (0.9.4)
1. Alter Spielstand lädt: Bewohner haben Level statt Fähigkeit, Gilden sind noch da (Fischer → Jäger, Werkzeugmacher → Holzfäller).
2. Gilden › Berufsbaum: Ist der Baum lesbar? Beruf antippen → Blatt mit „Entsteht aus“, „Führt zu“, „Am nächsten dran“.
3. Einen Bewohner bis Level 4 arbeiten lassen: Kommt der Toast „Hauptberuf erreicht“?
4. In der Jungsteinzeit: Bewohnerkarte → „Befördern zu Förster“ (oder Köhler/Steinmetz). Ist klar, dass die andere Wahl dann weg ist?
5. Bewohner-Liste: Filter „Beförderung möglich“ und „Linie …“, Zähler „Arbeitsplätze besetzt/frei“.
6. Knoten-Blatt › Arbeiter: Ist der Unterschied zwischen Gebäude-Stufe und Bewohner-Level (Lv) klar?
7. Wohnhaus über Level 5 hinaus: Kommen Bretter dazu, und fühlen sich die Kosten fair an?
8. Automatisch einteilen: Landet ein beförderter Bewohner von selbst an seinem neuen Arbeitsplatz?

## Runde 3 – Phase 3.5: Hilfe überall ✅ (0.9.5)
- **Engine:** `Game.sourcesOf(res)` (Art, Knoten/Quelle, Epoche, sichtbar, läuft), `missingCosts(cost)` mit nächstliegender Quelle, `sourceReach` (sichtbar / nächste Epoche / später). Inhaltsprüfung `sourceErrors` in `validate.ts`: jeder Rohstoff der Epochen 1–4 hat eine Quelle (geprüft auch bis Epoche 10: keine Lücke).
- **?-Knopf** in Knoten-, Rohstoff-, Kategorie- und Dorf-Blatt (`src/ui/help.tsx`). Knoten: Ast, was er herstellt, Beruf, Eingänge mit ihren Quellen (antippbar), „Freigeschaltet durch“. Kategorie: ein Satz zu Ast und Reich, Freischaltung. Dorf: ein Satz je Reich.
- **Rohstoff-Blatt:** oben „Woher?“ (nächstliegende Quelle, antippbar), volle Liste hinter dem ?; die alte Zeile „Hergestellt von“ ist dorthin gewandert.
- **Fehlende Kosten:** rote/gelbe Kosten-Chips (Knoten, Aufstieg, Truppen) sind antippbar → „fehlt: 32,5 Steine · Quelle: Steinsammler ›“; zu kleines Lager → „Lager zu klein: Holzlager ausbauen ›“. Bewohner zeigen die Liste direkt, Forschung einen Knopf „fehlt: … – woher?“.
- Tests: `tests/hilfe.test.ts` (Quellen, Reihenfolge, kein Teaser über die nächste Epoche, Sprung auf sichtbaren Knoten für alle Knotenkosten bis E3, Inhaltsprüfung schlägt an). 305 Tests grün, Typprüfung, Build. Rauchtest `hilfe` hell/dunkel ohne Konsolenfehler; der Sprung von fehlenden Kosten landet auf einem sichtbaren Knoten. Sim unverändert (nur Oberfläche).

### Offen (Phase 3.5)
- Die Mitte eines Reichs (Ebene 2) hat kein eigenes Blatt; der Satz zum Reich steht im Dorf- und im Kategorie-?.
- „Wird gebraucht für“ zählt bei Ruhm „0 + 114 unbekannt“ – die Zahl ist ehrlich, wirkt aber erschlagend; eventuell später kürzen.

### Bitte auf dem Handy testen (0.9.5)
1. Ein Gebäude antippen, oben auf **?**: Stimmen „Eingänge – woher?“ und „Freigeschaltet durch“? Springen die Chips richtig?
2. Rohstoff-Leiste → Wissen: Steht oben „Woher? Lagerfeuer“? Dasselbe für Ruhm (Wellen) und Nahrung (Sorten).
3. Ein Gebäude, das du dir noch nicht leisten kannst: rote Kosten antippen → Liste „fehlt …“ → Zeile antippen springt zur Quelle.
4. Kosten über der Lagergrenze (gelb): führt der Tipp zum richtigen Lager?
5. Bewohner aufnehmen ohne genug Nahrung: Steht darunter, was fehlt und woher?
6. Forschung ohne genug Wissen: Knopf „fehlt: … – woher?“.
7. Kategorie-Mitte und Dorf-Mitte: ? zeigt einen Satz je Ast/Reich – hilfreich oder zu viel?

## Runde 3 – Phase 3.6: Bauzeiten und Bauarbeiter ✅ (0.9.6, Spielstand v21)
- **Bauzeiten** (`src/engine/game/build.ts`, Werte in `balance.build`): Kauf bezahlt sofort und stellt einen Auftrag in die Bauschlange; das Level kommt, wenn der Bau fertig ist. Platzhalter aus Plan 2.8 (Level 5: E1 6 min … E10 30 Tage, Level 1 ein Zehntel). Bauzeit haben alle Gebäude-Reiche und das Wohnhaus; Held, Einheiten, Miliz, Forschung, Gilden-Talente, Logistik und das kostenlose erste Level sind sofort. Abbrechen erstattet alles.
- **Bauarbeiter** (neuer Beruf außerhalb des Baums, Rathaus): jeder ist ein Bauplatz, Plätze je Epoche 2 · 2 · 3 · 3 · 3 · 4 · 4 · 4 · 4 · 5, Tempo ×1 … ×1,8 nach Level, lernt nur beim Bauen, auf Level 5 lernt er nichts anderes mehr. Ohne Bauarbeiter baut das Dorf selbst auf einem Platz. Schlange: Bauplätze + 2. Die Automatik besetzt Bauplätze nur, wenn Aufträge warten.
- **Ausbildung ×3** (Keulenkrieger 60 s). **Offline:** alle Zeitgeber voll, nur die Produktion gebremst; „Willkommen zurück“ nennt fertige Bauten.
- **Oberfläche:** Bauleiste oben (erster Auftrag mit Balken, Restzeit, „+n“) → Blatt „Bauschlange“ mit Bauplätzen und Abbrechen; Balken und Restzeit über Knoten im Baum („baut L3 · 1 min 29 s“ / „wartet“); Knoten-Blatt mit „Wird gebaut“, Bauzeit im Kaufknopf und Hinweis bei voller Schlange; Rathaus-Blatt mit Bauarbeitern; Toast „Fertig gebaut“.
- **Spielstand v21** mit Migration (leere Schlange: alte Käufe sind fertig) und Ladetest (`tests/bauen.test.ts`, 12 Tests).
- **Sim/Bot:** Ein laufender Bau zählt nicht als Stillstand; neuer Abschnitt „Phase 3.6 – Bauen“ mit längster Bauzeit je Epoche.
- **Sim (6 h) vorher → nachher:** Jungsteinzeit 49:16 → 52:46, Bronzezeit 2:58 → 3:13, längste Strecke ohne Neuigkeit (1. Stunde) 2:32 → 1:46, Stillstand 0. Längste Bauzeit: E1 6:54 (Wohnhaus L6), E2 8:26 (Spitzenmacher L4), E3 25:18 (Kupfermine L4). Beide Bot-Paare spielbar.
- Geprüft: Tests 317 grün, Typprüfung, Build; Rauchtest `bauen` hell und dunkel ohne Konsolenfehler. 3D-Karte: keine Änderung nötig (keine neuen Gebäude; ein Gebäude erscheint, wenn es fertig ist).

### Offen / bekannte Probleme (Phase 3.6)
- „Jede Minute etwas Neues“ bleibt knapp verfehlt (1:46).
- Die echten Dauern (vor allem ab Epoche 4: Stunden bis Tage) kommen erst mit Phase 13.6; Bot und Sim prüfen bisher nur bis Epoche 3.
- Der Bot setzt höchstens zwei Bauarbeiter ein; ob sich Bauarbeiter für Spieler lohnen, bitte testen.

### Neue Entscheidungen
Siehe `ENTSCHEIDUNGEN.md`, Abschnitt „Runde 3, Phase 3.6“. Freie Wahl: wie viele Bewohner man zu Bauarbeitern macht (Bauplätze gegen Produktion) und wen man zum Meister-Bauarbeiter werden lässt.

### Bitte auf dem Handy testen (0.9.6)
1. Alter Spielstand lädt ohne Fehler, alle Gebäude stehen wie vorher.
2. Ein Gebäude kaufen: Zeile „Bau“ oben erscheint, Balken und Restzeit über dem Knoten im Baum.
3. Die Bauleiste antippen: Bauschlange mit Bauplätzen; „Abbrechen“ gibt die Kosten zurück.
4. Knoten im Bau antippen: „Wird gebaut: Level n“ oben im Blatt; der Kaufknopf zeigt die Bauzeit.
5. Mehr als drei Gebäude in Auftrag geben: Hinweis „Bauschlange ist voll“.
6. Rathaus: einen Bewohner als Bauarbeiter einteilen – laufen jetzt zwei Bauten gleichzeitig?
7. Fühlen sich die Wartezeiten in Urzeit und Jungsteinzeit gut an oder zäh?
8. Kommt beim Fertigstellen der Toast „Fertig gebaut“?
9. App schließen, einige Minuten warten: Sind Bauten fertig geworden, und nennt „Willkommen zurück“ sie?
10. Ausbildung von Soldaten: dauert jetzt dreimal so lang – passt das?

## Runde 3 – Phase 4: Jungsteinzeit, Forschung und Aufstieg neu ✅ (0.9.7, Spielstand v22)
- **Jungsteinzeit-Inhalte:**
  - Brunnen (Wasser) und Feld mit Saatgut: 1 Korn + 1 Wasser → 3 Korn, 10 Korn bleiben als Rücklage, das Feld bringt beim Bau 10 Korn mit.
  - Steinofen (Fladenbrot + Asche), Pferch (Fleisch + Fell), Gerberei (Leder).
  - Lehmgrube und Brennofen (Ziegel + Asche) bei den Rohstoffen („Stein & Erden“).
  - Töpferei (Tongefäße) als neue Wirtschafts-Kategorie.
  - Ahnenfeuer (Wissen aus Holz und Knochen).
  - Der Förster gießt mit Wasser; die Köhlerei gibt Asche ab; „Kohle“ heißt „Holzkohle“.
  - Alle neuen Gebäude haben Bauzeiten, Kostenleitern, Hürden (Stufe II braucht Kalender, Mauerbau, Gerben, Töpfern, Schrift) und einen Platz auf der 3D-Karte.
- **Forschung neu:** 1 aktiv + 1 wartend. Jede Forschung ist bis Level 5 levelbar: +25 % des Grundbonus je Level, Kosten ×1,8 und Zeit ×1,6 je Level, alle Zeiten ×2.
- **Aufstieg = Wellenziel + Tribut + Meilenstein.**
  - E2: Welle 20, Tribut, 4 Hauptberufe.
  - E3: Welle 60, Tribut, 8 Forschungs-Level und 3 Beförderungen.
  - Das Dorf-Blatt zeigt die drei Bedingungen. Wellen wachsen nur noch ×1,055 je Welle.
- **Rezept-Ampel** im Knoten-Blatt: Jede Zutat ist grün, gelb oder rot (mit Epoche). Ein Tipp springt zur Quelle; dazu gibt es einen Knopf „Zum ersten fehlenden“.
- **Produktionslinien** im Ketten-Baum: Linien zwischen Lieferant und Abnehmer, mit wandernden Punkten, wenn beide laufen, rot gestrichelt bei Mangel.
  - Linien in andere Bäume enden an Anschluss-Kreisen am Rand; ein Tipp springt hin.
  - In den Einstellungen ausblendbar.
- **Leistung der Linien** (Headless-Chrome, CPU 4× gedrosselt, Nahrungsbaum mit 7 gebauten Knoten und 13 Linien): 60 fps mit und ohne Linien, 95 % der Bilder ≤ 17 ms; das Berechnen der Linien dauert 1,6 ms. Ein echtes Handy ist noch zu prüfen (Punkt 4 unten).
- **Nebenbei behoben:** In der Wellen-Tafel stand jede Helden-Fähigkeit einmal je Stufe (seit 2.8); jetzt erscheint je Fähigkeit nur die höchste Stufe.
- **Spielstand v22:**
  - Erforschtes wird Level 1, eine alte Warteschlange (auch mit 3 Einträgen) samt Fortschritt bleibt, ein Feld bekommt bei Bedarf 10 Korn.
  - Ladetest in `tests/jungstein.test.ts` (12 Tests: Forschung, Migration, Saatgut, Brunnen, Aufstieg, Ampel, Linien).
- **Sim/Bot:**
  - Neuer Abschnitt „Phase 4 – Aufstieg und Versorgung“: welche Bedingung zuletzt erfüllt war, und Holz/Schilf leer/voll je Epoche.
  - Der Bot levelt Forschung für den Meilenstein und sucht Erzeuger für Tribut-Güter.
- **Sim (12 h) vorher → nachher:**

  | Messwert | Vorher (0.9.6) | Nachher (0.9.7) |
  |---|---|---|
  | Jungsteinzeit erreicht | 52:46 | 1 h 10 (zuletzt erfüllt: Tribut; in einzelnen Läufen 55–70 min) |
  | Bronzezeit erreicht | 3 h 13 | 3 h 39 (Wellenziel und Tribut fast gleichzeitig) |
  | Längste Strecke ohne Neuigkeit (1. Stunde) | 1:46 | 1:44 |

  Stillstand blieb 0.
- **Versorgung Holz und Schilf:**
  - Holz ist in E1 und E2 nie leer (voll 21 % bzw. 10 % der Zeit).
  - Schilf ist in der Urzeit 14 % der Zeit leer, wird dort aber kaum gebraucht; in der Jungsteinzeit ist es nie leer (34 % voll).
- **Geprüft:**
  - Tests 329 grün, Typprüfung und Build grün.
  - Rauchtests `jungstein` (hell und dunkel), `bauen` und `karte` ohne Konsolenfehler; die Fotos habe ich angesehen.
  - Leistung: `PERF=1 npx tsx scripts/shots.ts <ordner> jungstein`.

### Offen / bekannte Probleme (Phase 4)
- ~~Tribut-Werte weichen von den in SPIELDESIGN 4.1 bestätigten ab~~ – erledigt in Phase 5: Der Spieler hat die neuen Werte bestätigt.
- ~~Bronzezeit beim Bot: Knochen (80 %) und Quader (79 %) fehlen oft~~ – Phase 5: Das war die Jungsteinzeit. Knochen fehlen nicht mehr, Quader nur noch etwa 60 % (zweite Quellen, Steinmetz günstiger).
- Die Bot-Zeiten schwanken stark zwischen Läufen (E2 55–70 min, Wellenziel 60 zwischen 3 h 20 und 4 h 06).
- Ab Epoche 4 noch kein Meilenstein (kommt mit dem System der jeweiligen Phase) – Phase 5: E4 hat jetzt einen, ab E5 folgt er.
- Die Urzeit-Bauzeit Level 5 ist jetzt 5,5 min (vorher 6 min), damit „jede Minute etwas Neues“ nicht schlechter wird.

### Neue Entscheidungen
Siehe `ENTSCHEIDUNGEN.md`, Abschnitt „Runde 3, Phase 4“.

### Bitte auf dem Handy testen (0.9.7)
1. Alter Spielstand lädt; eine laufende Forschung läuft weiter.
2. Forschung: Nur ein Platz wartet. Eine fertige Forschung lässt sich weiter leveln („Level 2“). Passen die längeren Zeiten?
3. Dorf-Blatt: Stehen Wellenziel, Tribut und Meilenstein verständlich da? Lassen sich die Zeilen antippen?
4. Nahrungs- und Stein-Baum mit Linien: Läuft das Wischen und Zoomen flüssig, und laufen die Punkte ruckelfrei?
5. Linien in den Einstellungen ausblenden und wieder einblenden.
6. Einen Anschluss-Kreis am Rand des Baums antippen: Springt er in den anderen Baum?
7. Brennofen ohne Köhlerei öffnen: Holzkohle rot? Führt „Zum ersten fehlenden“ zur Köhlerei?
8. Feld: Bleiben 10 Korn liegen, und läuft das Feld mit Wasser aus dem Brunnen an?
9. Fühlt sich die Jungsteinzeit (Brunnen, Ofen, Lehm, Ziegel, Töpferei) gut an oder zu dicht?
10. Sind Welle 20 und Welle 60 als Aufstiegsziele machbar?

## Runde 3 – Phase 5: Bronzezeit – Verderb und Energie ✅ (0.9.8, Spielstand v23)
- **Verderb (ab Bronzezeit):**
  - Jede Nahrungssorte hat eine Halbwertszeit: Beeren, Fleisch, Fisch, Milch und Eier 30 min; Fladenbrot und gebratenes Fleisch 90 min; Getreide 6 h; Pökelfleisch etwa 2 Tage.
  - Kornspeicher-Stufen und die Forschung Einsalzen bremsen den Verderb.
  - Das Verdorbene wird als eigenes Gut „Verdorbenes“ gesammelt (für Epoche 10).
  - Nahrungs-Blatt: je Sorte „verdirbt: Hälfte in …“ und Verlust/min, oben die Summe. Rohstoff-Blatt: Haltbarkeit und Verderb.
- **Leiste bleibt ruhig:** Salz und Verdorbenes stehen unter Nahrung; Ochsen, Flachs und Leinen unter „Tiere & Stoffe“; Schlacke unter Metall.
- **Energie als allgemeine Regel** (`src/engine/game/energy.ts`, Inhalte `src/data/energy.ts`):
  - Einheiten und Unterhalt je Art; Gebäude mit Anschluss bekommen einen Bonus.
  - Bei Mangel an Einheiten oder Unterhalt laufen alle angeschlossenen Gebäude anteilig schwächer. Wasser, Wind, Dampf und Strom können dieselbe Regel nutzen.
  - Erste Art: Ochsen aus der Ochsenzucht (Getreide + Wasser), je Ochse 1 Getreide/min.
  - Anschluss: Feld und Flachsfeld +50 %, Brunnen und Steinbruch +40 %, Lehmgrube +30 %. Joch und Geschirr sowie Joch und Pflug geben +10 % je Stufe.
- **Ochsen verteilen:**
  - Wirtschaft › Energie: Leiste über dem Baum, Tafel mit einer Zeile je Gebäude und großem Schalter (76×48 px), dazu „Automatisch verteilen“.
  - Im Knoten-Blatt: „Energie (Zugtiere): mit Ochse 155 %, ohne 100 %“ und ein breiter Schalter.
- **Neue Ketten:**
  - Saline (Salz) mit Brennstoff Holz oder Holzkohle (Wahl „Brennstoff“ im Blatt, ebenso an der Schmelze) und Pökelei (Fleisch + Salz + Tongefäß).
  - Flachsfeld und Webstube (Leinen).
  - Schlacke aus der Schmelze, Bronzespeer aus der Gießerei.
  - Abnehmer für Leinen, Salz, Ochsen und Bronzespeer in Leitern und Stufen-Kosten; jedes neue Gut hat mindestens 3 Abnehmer.
- **Einheiten:** Bogenschützen hängen am Schleuderer, der Späher beginnt die Reiterei (war seit 2.8 so, jetzt getestet und im Rauchtest).
- **Aufstieg in die Eisenzeit:**
  - Welle 120.
  - Tribut: 120 Bronze, 15 Bronzemeißel, 15 Sicheln, 60 Pökelfleisch, 40 Leinen, 30 Platten, 30 Stoff.
  - Meilenstein: 4 Gebäude mit Energie und 150 haltbare Nahrung konserviert.
  - Tribute E2/E3 aus Phase 4 sind bestätigt und in SPIELDESIGN 4.1 eingetragen.
- **Knochen und Quader:**
  - Gräten vom Fischer, Knochen von der Viehweide.
  - Steinmetz 2 statt 3 Steine je Quader; der Steinbruch liefert nebenbei Quader.
  - Metall-Grundlager 150 statt 100; Saline 2 Wasser je Salz, 4 Gänge/min.
- **Spielstand v23:** Energie-Zuteilung (leer bei alten Ständen). Ladetest und 20 weitere Tests in `tests/bronze.test.ts`.
- **Bot/Sim:**
  - Der Bot verteilt Ochsen und verfolgt Energie-, „hergestellt“- und Tribut-Ziele über die ganze Kette.
  - Die Sim zeigt die E4-Bedingungen, Verderb, Energie, einen Vergleichs-Bot ohne Ochsen und die Versorgung mit Holz, Schilf, Bronze, Salz und Leinen auch in Epoche 3.
  - Die Phase-4-Zeile „Bronzezeit“ war die Jungsteinzeit; jetzt stehen beide Epochen da.
- **Sim (16 h) vorher → nachher** – „fehlt“ = fast leer und blockiert Käufe:

  | Messwert | Vorher (0.9.7) | Nachher (0.9.8) |
  |---|---|---|
  | Jungsteinzeit: Knochen fehlt | 80 % | – (fast leer höchstens 23 %) |
  | Jungsteinzeit: Quader fehlt | 79 % | 60 % |
  | Bronzezeit: Quader fehlt | 60 % | – (fast leer 18 %) |
  | Bronzezeit: Knochen fehlt | 49 % | – (fast leer 35–43 %) |
  | Epoche 2 / 3 erreicht | 1 h 10 / 3 h 39 | 1 h 10 / 3 h 36 (E3 zuletzt: Wellenziel) |
  | Epoche 4 | – (kein Meilenstein) | Meilenstein 8 h 24, Wellenziel und Tribut nie (Welle 79) |
  | Holz / Schilf Bronzezeit | nie leer / nie leer | nie leer, voll 44 % / nie leer, voll 96 % |
  | Bronze / Salz / Leinen Bronzezeit leer | Bronze 43 % | 36 % / 20 % / 12 % |
  | Mit gegen ohne Ochsen (12 h) | – | 635 gegen 595 Level, E4-Meilenstein 8 h 24 gegen nie |

  Stillstand blieb 0. Neuer Engpass: Tongefäße fehlen in der Bronzezeit 56 % (die Pökelei braucht je Gang eins).

- **Geprüft:**
  - Tests 349 grün, Typprüfung und Build grün, `npm run karte:doc`.
  - Rauchtest `bronze` hell und dunkel (360 px) ohne Konsolenfehler, Fotos angesehen: Energie-Leiste, Verteilen, Abziehen, Automatik, Feld-Blatt, Nahrung mit Verderb, Fleisch, Bronzekette, Brennstoffwahl, Bogenschützen am Schleuderer, Reiterei, Aufstieg E4, Dorf.

### Offen / bekannte Probleme (Phase 5)
- **Epoche 4 erreicht der Bot in 16 h nicht.** Der Meilenstein ist nach etwa 9 h erfüllt. Die Wellen bleiben bei 79 hängen (Ziel 120, ab etwa 4 h kaum Fortschritt), und der Tribut scheitert an Bronze und Bronzewerkzeug: Bronze kommt beim Bot erst nach 5–8 h, die Gießerei kostet 81 Bronze. Die Bot-Läufe streuen hier stark. Rückfrage: Wellenziel E4 senken (z. B. 90) oder das Bronzezeit-Militär stärken?
- Quader fehlen in der Jungsteinzeit weiter etwa 60 % der Zeit (vorher 79 %); Quader sind Leiter-Gut auf Level 4/5 fast aller Knoten. Weiter im Balancing (Phase 10).
- In der Bronzezeit liegen viele Güter beim gierigen Bot am Lagerlimit (Schilf, Feuerstein, Leder, Flachs …); Tongefäße fehlen 56 % (Pökelei).
- Viel Nahrung verdirbt beim Bot (Beeren, Fisch und Fleisch je über 10 000 in 16 h) – so gewollt, aber für echte Spieler beobachten.

### Neue Entscheidungen
Siehe `ENTSCHEIDUNGEN.md`, Abschnitt „Runde 3, Phase 5“.

### Bitte auf dem Handy testen (0.9.8)
1. Alter Spielstand (Bronzezeit) lädt, nichts fehlt; Wirtschaft › Energie ist da.
2. Ochsenzucht bauen, dann unter Wirtschaft › Energie Ochsen mit dem Daumen ein- und ausschalten: Triffst du die Schalter gut?
3. „Automatisch verteilen“: Landen die Ochsen dort, wo du sie erwartest?
4. Feld-Blatt: Ist „mit Ochse 155 %, ohne 100 %“ verständlich?
5. Nahrungs-Blatt: Sind „verdirbt: Hälfte in …“ und der Verlust je Minute verständlich, oder ist es zu viel Text?
6. Fühlt sich der Verderb fair an? Oder verschwindet zu viel Nahrung?
7. Saline und Pökelei: Läuft die Kette an, und hilft Pökelfleisch spürbar?
8. Schmelze/Saline: Ist die Wahl „Brennstoff: Holz oder Holzkohle“ klar?
9. Leiste oben: Bleibt sie trotz Salz, Ochsen, Leinen ruhig genug?
10. Dorf-Blatt: Sind die drei Bedingungen für die Eisenzeit machbar? Vor allem Welle 120.

## Hotfix 0.9.9: Bewohner günstiger ✅ (Spielstand bleibt v23)
- Spieltest: 35 leere Arbeitsplätze, Bewohner kaum bezahlbar. Bewohner 8 kostete 12 000 Nahrung bei 7 000 Lager.
- Bezug eine Lager-Stufe tiefer, kleinere Anteile, Marken 10/20/32/45, Obergrenze 60 % des jetzigen Lagers (ENTSCHEIDUNGEN.md).
- Sim 16 h vorher → nachher: leere Arbeitsplatz-Zeit 78 % → 23 %; Bewohner nach 2 h 7 → 18, nach 8 h 7 → 36; Bronzezeit 3 h 36 → 2 h 26; Level gesamt 719 → 1092; beste Welle 79 → 99. Eisenzeit weiter nie (Wellenziel 120).
- Tests 351 grün (2 neue, 2 abgelöste umgeschrieben).
- Nebenwirkungen in der Sim (Bot kauft jetzt gierig Bewohner): längste Strecke ohne Neuigkeit in Stunde 1 6:50 (vorher 1:44; das Wissen für „Vorratsgruben“ kommt später), Jungsteinzeit kürzer (1 h 15) und dort knapp Quader 83 %, Rinde 82 %, Nahrung 71 %; Bronzezeit knapp Sichel 82 %, Bronzemeißel 71 % (Tongefäße nicht mehr). Kein Stillstand (nichts bezahlbar) über 0 s. Gehört ins Balancing (Phase 10).

### Bitte auf dem Handy testen (0.9.9)
1. Alter Spielstand lädt; der nächste Bewohner ist jetzt viel günstiger.
2. Füllen sich die leeren Arbeitsplätze in angenehmem Tempo – oder ist es jetzt zu billig?
3. Steigt der Preis spürbar, aber nicht abrupt?
4. Kann man den nächsten Bewohner immer irgendwann bezahlen, ohne das Lager auszubauen?
5. Fühlt sich die Bronzezeit mit mehr Bewohnern flüssiger an?

## 0.9.10: Bewohner – Lager geben den Takt ✅ (Spielstand v24)
- Spieler-Idee als Mischform: Kurve und 60 %-Deckel bleiben; nach 3 Bewohnern zum Höchstpreis muss ein Lager der gedeckelten Güter wachsen (Level, Stufe oder Forschung). Ohne sichtbares Lager keine Sperre.
- Wohnhaus/Bewohner-Liste: „Höchstpreis (60 % des Lagers): noch n Bewohner, dann muss ein Lager für … wachsen“; bei der Sperre Sprung-Zeilen zu den passenden Lagern (Fotos `bewohner`, hell und dunkel).
- Migration v23 → v24 (leerer Zähler), Ladetest; 5 neue Tests (`bewohner.test.ts`), 356 grün.
- Sim unverändert (1092 Level, Bronzezeit 2 h 26): Der Bot liegt in 8 h 74 min am Höchstpreis, baut aber laufend Lager – nie mehr als 1 Höchstpreis-Kauf in Folge, Sperre nie erreicht. Die Regel trifft nur, wer Lager lange nicht ausbaut.

### Bitte auf dem Handy testen (0.9.10)
1. Alter Spielstand lädt (v23 → v24).
2. Wohnhaus › Alle Bewohner: Ist der Hinweis „Höchstpreis … noch n Bewohner“ verständlich?
3. Nach drei Höchstpreis-Käufen: Führen die Sprung-Zeilen zum richtigen Lager, und ist der Kauf nach einem Level wieder frei?
4. Fühlt sich der Takt „3 Bewohner, dann Lager“ gut an – oder nervt er?

## 0.9.11: Bewohner lernen langsamer ✅ (Spielstand v25)
- Lerntabelle 6/16/32/80 → 12/35/75/180 Arbeitsminuten; Migration v24 → v25 rechnet die Erfahrung um (Level und Fortschritt bleiben).
- Sim 16 h: erster Hauptberuf 34 min → 1 h 1 min, erste Beförderung 1 h 8 min; Jungsteinzeit 1 h 7 (zuletzt jetzt der Meilenstein „4 Hauptberufe“), Bronzezeit 2 h 29 (vorher 2 h 26); Stunde 1 ohne Neuigkeit höchstens 2:40 (vorher 6:50); kein Stillstand; 1176 Level, beste Welle 118.
- Tests 358 grün (2 neue, 2 abgelöste umgeschrieben).

### Bitte auf dem Handy testen (0.9.11)
1. Alter Spielstand lädt; deine Bewohner haben dasselbe Level wie vorher.
2. Fühlt sich das Lerntempo jetzt richtig an – Hauptberuf nach gut einer Stunde Arbeit?
3. Ist die Jungsteinzeit (Meilenstein 4 Hauptberufe) dadurch zu zäh geworden?

## 0.9.12: Bewohner lernen langsamer, Mittelweg ✅ (Spielstand v26)
- Lerntabelle 12/35/75/180 → **30 min / 75 min / 2,5 h / 5 h**; Migration v25 → v26 rechnet die Erfahrung um. Der Versuch mit 1 h / 10 h brachte Stillstände bis 11 min (ENTSCHEIDUNGEN.md).
- Bot: Bei der Miliz-Strategie bleibt die Bürgerwehr zu, solange Hauptberufe für den Aufstieg fehlen.
- Sim 16 h: erster Hauptberuf 1 h 48, erste Beförderung 1 h 54; Jungsteinzeit 1 h 53 (zuletzt der Meilenstein), Bronzezeit 2 h 59; Stunde 1 ohne Neuigkeit höchstens 2:01; kein Stillstand; 972 Level, beste Welle 98; Eisenzeit weiter nie.
- Tests 359 grün.

### Bitte auf dem Handy testen (0.9.12)
1. Alter Spielstand lädt; deine Bewohner haben dasselbe Level wie vorher.
2. Passt das Lerntempo jetzt (Level 2 nach etwa 30 min, Hauptberuf nach etwa 2,5 h Arbeit)?
3. Zieht sich die Urzeit (etwa 2 h bis zu 4 Hauptberufen) zu sehr?

## Runde 3 – Phase 6: Eisenzeit/Antike – Nebenprodukte, Wasserkraft, Logistik ✅ (0.10.0, Spielstand v27)
- **Neue Ketten (PK Epoche 4):** Rennofen macht jetzt **Roheisen + Schlacke**; **Grobschmiede** (Roheisen → Eisenbarren, Eisen → Nägel, Blei → Bleirohr; „Grobschmiede“, weil „Schmiede“ das Militärgebäude ist), **Bleimine** und **Bleihütte**, **Mühle** (Getreide → Mehl + Spreu), **Bäckerei** (Brot), **Räucherei** (Räucherfleisch), **Siederei** (Asche → Pottasche), **Wagnerei** (Karren), **Wegebau** (Schlacke + Stein → Straßen). Waffenschmied braucht Eisenbarren; Truppen ab Epoche 4 kosten Brot. Jedes neue Gut hat mindestens 3 Abnehmer.
- **Nebenprodukte blockieren** ab Epoche 4 – nur bei Linien (Stufe I) aus Epoche 4 oder später (Holzfäller IV blockiert nicht wegen Rinde). Neuer Schalter **„Ablassen“** im Knoten-Blatt: das Gebäude läuft mit 75 %, das Nebenprodukt verfällt (`dumped:`). Status „Nebenprodukt X voll – steht“, Engpass-Hinweis in der Kette.
- **Wasserkraft:** zweite Energie-Art auf der Engine aus Phase 5; Kategorie Wirtschaft › Wasserkraft mit **4 Wasserrädern** (Fluss-Plätze der Karte), je Rad 2 Antriebe; Anschluss Mühle (+100 %), Rennofen, Sägewerk. Ochsen fressen jetzt zuerst **Spreu** (2 Spreu = 1 Getreide). Energie-Automatik wechselt auf die stärkere Art, wenn eine Einheit frei ist.
- **Logistik:** Wirtschaft › **Fuhrwesen** mit Trägerdienst (Bewohner als Träger), Wagnerei und Wegebau. Gebäude aus Linien ab Epoche 4 liefern ohne Träger 70 %, mit genug Trägern 100 %; Karren verdoppeln einen Träger (verschleißen), Straßen +0,5 % je Stück bis +50 % (verfallen langsam). Anzeige „Lieferung x %“ im Blatt, im Status und als Leiste im Fuhrwesen.
- **Aufstieg ins Mittelalter:** Tribut Eisenbarren 150, Nägel 150, Brot 50, Räucherfleisch 60, Bleirohr 40, Münzen 300, Marmor 200, Glaubenspunkte 200; **Meilenstein 20 Soldaten, davon 10 Schwertkämpfer, und 5 Träger im Einsatz** (neue Bedingungen `soldiers`, `carriers`).
- **Soldaten entlassen** („1 entlassen“ im Ausbildungs-Block): Platz frei für eine stärkere Einheit, Ausrüstung kommt zurück – sonst ist die in Epoche 4 voll ausgebaute Kaserne mit Speerträgern eine Sackgasse.
- Umbenennungen: Universität → **Lyzeum** (der Name ist für Epoche 9 frei), Schulen → **Volksbildung**, Glaube → **Glaubenspunkte**, Eisen → **Eisenbarren**.
- **3D-Karte:** Plätze von „geplant“ auf echte Knoten (Grobschmiede, Wagnerei, Wegebau, Mühle, Bäckerei, Siederei, Räucherei, Bleimine, Wasserräder 1–4), Reserveplatz `s_erz_res1` ist die Bleihütte; Modelle für alle neuen Plätze.
- **Migration v26 → v27:** Wer schon einen Rennofen hat, bekommt die Grobschmiede auf Level 1 (sonst stünde die Eisenkette), Chronik-Eintrag.
- **Bot/Sim:** Bot teilt Träger ein, lässt bei vollem Nebenprodukt ab, bildet die Meilenstein-Einheit gezielt aus (entlässt bei voller Kaserne), lässt Vorstufen fehlender Güter laufen, darf für ein neues Ziel-Kettenglied Gespartes ausgeben. `npm run sim` hat einen Abschnitt „Phase 6“ (eigener 6-h-Lauf ab Epoche 4, zwei Bots „verteilen + ablassen“ gegen „ohne“): Eisenbarren und Brot kommen an, kein Stillstand, beide Wege spielbar; Holz und Schilf gehen in Epoche 4 auf.
- **Tests:** neu `tests/eisenzeit.test.ts` (17 Tests: Blockade, Ablassen, Abnehmer, Wasserkraft, Spreu, Logistik, Karren/Straßen, Meilenstein, Entlassen, Migration v27); abgelöste Tests umgeschrieben: Versionsnummer v27, „Mehl/Brot gibt es nicht“ → „erst ab Epoche 4“, Forschungstest (E5 hat jetzt einen Meilenstein).

### Offen nach der Prüfung (Antigravity, 4 Runden – letzter Bericht `.tmp/agy-report.md`)
Alle gemeldeten Fehler sind behoben und selbst nachgeprüft (376 Tests grün, Sim ohne Stillstand). Eine fünfte Prüfrunde gab es nicht mehr, deshalb nicht von Antigravity bestätigt:
- Mittelkreis mit langen Namen (WASSERKRAFT, FUHRWESEN) wird jetzt gestaucht – auf den Fotos im Hellmodus noch nicht geprüft.
- Knopf „1 entlassen“ (≥ 44 px) noch nicht auf Fotos geprüft.
- Bot erreicht Epoche 5 in 60 h nicht: Meilenstein nach 1 d 13 h erfüllt, aber **Wellenziel E5** nie (wie schon E4, offenes Thema aus Phase 5) und den **Tribut** spart er nicht an, weil er Eisen, Nägel und Münzen laufend verbaut, solange die Welle fehlt.
- „Jede Minute etwas Neues“ in Stunde 1: längste Lücke 2 min 24 s (vorbestehend, 0.9.12: 2 min 01–2 min 35).

### Bitte auf dem Handy testen (0.10.0)
1. Alten Spielstand laden: Ist die Grobschmiede da (wenn du einen Rennofen hattest), läuft die Eisenkette weiter (Roheisen → Eisenbarren)?
2. Rennofen mit voller Schlacke: steht er mit „Nebenprodukt Schlacke voll – steht“? Hilft „Ablassen“ (läuft mit 75 %)?
3. Wegebau, Siederei und Spreu-Futter: nehmen sie Schlacke, Asche und Spreu ab?
4. Wirtschaft › Fuhrwesen: Bewohner als Träger einteilen – steigt „Lieferung x %“ von 70 % auf 100 %? Karren und Straßen sichtbar?
5. Wirtschaft › Wasserkraft: Wasserrad bauen, Antrieb an die Mühle anschließen – Text und Tempo richtig?
6. Mühle → Bäckerei → Brot: kommt Brot an und kosten Schwertkämpfer/Reiter Brot?
7. Aufstieg ins Mittelalter im Dorf-Blatt: Tribut und Meilenstein (Soldaten, Schwertkämpfer, Träger) verständlich?
8. Kaserne voll: „1 entlassen“ im Blatt einer Einheit – macht es Platz für Schwertkämpfer?
9. Mittelkreis „WASSERKRAFT“/„FUHRWESEN“ hell und dunkel lesbar?
10. Lyzeum, Volksbildung, Glaubenspunkte: neue Namen überall richtig?

## Runde 3 – Phase 6.1: Hotfix Speichern und Ladezeit ✅ (0.10.1, Spielstand bleibt v27)
- **Sofort speichern:** Jedes Antippen (`click`) und jede Auswahl (`change`) speichert gleich nach der Handlung (`store.saveSoon`, ein Speichern je Handlung) – Kauf, Bauauftrag, Abbruch, Ausbildung, Beförderung, Wahl, Wellen-Start. Dazu sofort nach den Ereignissen Bau fertig, Forschung, Aufstieg, Prestige, Wellenende, Beförderung, neuer Bewohner, Heureka, und bei `freeze` (neben `pagehide`/`visibilitychange`). **Nachgestellt:** kaufen und die Seite sofort neu laden – vorher war der Bauauftrag weg (gespeichert wurde nur alle 10 s), jetzt bleibt er (Test im Store und Browser-Prüfung durch Antigravity).
- **Offline-Nachrechnung schneller** (`OfflineRun` in `save.ts`, Zahlen in `balance.offlineCalc`): Schritte 10 s in den ersten 2 h, danach 30 s, nie über das Ende eines Baus hinweg (`Game.nextBuildIn`), im Kampf 1 s; Entdeckungen und die teuren Auffrischungen (Rezept-Bedarf, Gelerntes) nur alle 600 s Spielzeit. Dazu: Energie löst nur noch bei Änderung der eingesetzten Einheiten eine Neuberechnung aus (vorher bei jedem neuen Ochsen – auch online), der Takt läuft nur über erzeugende Knoten, Rezeptlisten zwischengespeichert, die Rezept-Automatik stellt höchstens bis zum Bedarf her.
- **Ladebildschirm** bei „Weiterspielen“ und bei der Rückkehr aus dem Hintergrund: „Dein Dorf hat x weitergearbeitet …“ mit Fortschrittsbalken; die Rechnung läuft in Stücken (30 ms je Bild), die Seite friert nicht ein. Kurze Abwesenheit (fertig in 40 ms) ohne Ladebildschirm. Während der Nachrechnung wird nie gespeichert (sonst doppelte Nachrechnung).
- **Messwerte** (Mac, Bot-Stände; alt → neu):

| Stand | 15 min | 1 h | 8 h |
|---|---|---|---|
| 2 h, Epoche 2 | 820 → 38 ms | 1226 → 64 ms | 9397 → 289 ms |
| 10 h, Epoche 3 | 577 → 23 ms | 1001 → 80 ms | 8161 → 363 ms |
| 25 h, Epoche 3 | 540 → 19 ms | 930 → 67 ms | 7390 → 316 ms |

  In Chrome (Antigravity) 8 h ≈ 117 ms. Handy mit Faktor 4 geschätzt 0,5–1,4 s.
- **Tests:** neu `tests/speichern.test.ts` (11 Tests: Ladetest Bauauftrag, Store speichert nach Antippen/Auswahl/Einfrieren/fertigem Bau, kein Speichern während der Nachrechnung, alte gegen neue Rechnung für 15 min/1 h/3 h/8 h, höchstens 1500 Takte für 8 h, kein Schritt über ein Bau-Ende). Prüfung Antigravity: OK in Runde 1 (387 Tests, Build, Sim unverändert, Fotos hell/dunkel).
- **Neue Entscheidungen:** siehe `ENTSCHEIDUNGEN.md` (Schrittweiten, Toleranz, Speichern nach jedem Antippen).

### Bekannt
- Ziel „8 h in ≤ 1 s auf dem Handy“ knapp: am Mac 0,29–0,36 s (× 4 = 1,2–1,4 s), in Chrome deutlich schneller. Größere Schritte wären schneller, weichen aber stärker ab.
- Zwischengüter mit Rezept-Automatik (Fasern beim Werkzeugmacher) weichen nach 8 h bis ~17 % ihres Lagers von der alten Rechnung ab; alle anderen Güter ≤ 5 %, die Summe ≤ 1 %.

### Bitte auf dem Handy testen (0.10.1)
1. Etwas mit Bauzeit kaufen und die App sofort schließen (wegwischen) – ist der Bau beim Öffnen noch in der Bauschlange?
2. Bau abbrechen, Bewohner befördern, Truppen ausbilden, Welle starten – jeweils gleich danach schließen: bleibt alles erhalten?
3. App einige Stunden liegen lassen, dann „Weiterspielen“: erscheint der Ladebildschirm mit Balken, und wie lange dauert er?
4. App in den Hintergrund und nach einer Weile zurück: Ladebildschirm, dann „Willkommen zurück“ – ohne Ruckeln?
5. Nach kurzer Pause (ein paar Minuten): kein Aufblitzen des Ladebildschirms?
6. Stimmen die Gewinne in „Willkommen zurück“ ungefähr mit dem Gefühl von früher?
7. Hell- und Dunkelmodus des Ladebildschirms lesbar?

## Runde 3 – Phase 6.2: Bedienung (Spieltest 0.10.0) ✅ (0.10.2, Spielstand bleibt v27)
- **Handlung oben:** Knoten-Blatt mit „Level n: Wirkung“, Kosten und Kaufknopf direkt unter Name und Level, danach Sperr-Hinweise, Ausbildung/Miliz, Beschreibung und Werte; die ?-Hilfe klappt direkt unter dem Kopf auf. Ausbildung: +1/+5 zuerst. Bewohnerkarte: Befördern ganz oben; Bewohnerliste: „Bewohner aufnehmen“ vor der Liste; Berufs-Blatt: „Kann befördert werden“ oben; Bauschlange: Aufträge vor der Erklärung. Auf 360 px ohne Scrollen erreichbar (Antigravity nachgemessen).
- **Abgelöste Stufen** im Baum grau mit „abgelöst“ (antippbar, kein Bereit-Pfeil); im Blatt „Abgelöst durch …“ mit Sprung, ohne Kaufknopf und ohne Regler (`Game.supersededBy`).
- **„Gelagert in“** im ?-Fenster jedes Rohstoffs: Füllstand mit Balken, Grundplatz, Lagergebäude mit Platz (Sprung), Bonus, noch nicht gebaute Lager; bei Nahrung die Sorten (`Game.storedIn`).
- **Bewohner schneller:** Zeichen „↑ n“ oben in der Pfad-Zeile öffnet die Liste mit Filter „Beförderung möglich“; nach einer Beförderung öffnet sich direkt der nächste Kandidat, dazu „Weiter mit …“ auf jeder Bewohnerkarte (`promotable`). Pfad-Zeile: auf Ebene 3 ohne „Dorf“, bei „← Karte“ kein zweiter Karten-Knopf.
- **Verwundete einzeln** mit Name, Ort und „gesund in …“ im Miliz-Blatt und in der Wellen-Tafel unter „Details“ (`woundedList`, `src/ui/wounded.tsx`).
- `.usechip` (antippbare Chips) überall 44 px hoch.
- **Tests:** neu `tests/bedienung.test.ts` (5). Prüfung Antigravity: OK in Runde 4 (392 Tests, Build, Sim unverändert, Fotos 360 px hell/dunkel); Runden 1–3 fanden Überlauf der Pfad-Zeile, Hilfe außer Sicht, Regler bei abgelösten Stufen, 40-px-Chips – behoben.
- **Neue Entscheidungen:** siehe `ENTSCHEIDUNGEN.md` (Reihenfolge im Blatt, abgelöste Stufe, Vorrat → Sorten, nächster Kandidat, Pfad-Zeile). Der Spieler hat „↑ n“ bestätigt.

### Bekannt
- Mit „↑ n“ (und „← Karte“) wird ein kurzer Titel wie „Holz“ in der Pfad-Zeile leicht zu „Ho…“ gekürzt, obwohl der Reich-Name daneben noch Platz abgeben könnte (`flex-shrink` 4 : 1; stärkeres Verhältnis wäre besser).
- `.crumb` ist weiter nur 40 px hoch (aus früheren Phasen).

### Bitte auf dem Handy testen (0.10.2)
1. Ein Gebäude-Blatt öffnen: Kaufknopf ohne Scrollen sichtbar, darüber „Level n: …“?
2. Eine Einheit öffnen: +1/+5 zum Ausbilden gleich oben?
3. Förster II bauen: Förster I im Baum grau, antippen → „Abgelöst durch Förster II“ springt hin?
4. Holz antippen, dann ?: „Gelagert in“ mit Füllstand und Holzlager, Sprung zum Lager?
5. Wenn jemand befördert werden kann: grünes „↑ n“ oben, antippen → gefilterte Liste; nach dem Befördern gleich der nächste?
6. Nach einer verlorenen Welle: Wellen → Details zeigt die Verwundeten mit Restzeit; ebenso das Miliz-Blatt?
7. Pfad-Zeile oben nach dem Sprung von der Karte: alle Knöpfe erreichbar?
8. Hell- und Dunkelmodus der neuen Teile lesbar?

## Runde 3 – Phase 6.3: Beförderungen und Berufe (Spieltest 0.10.0) ✅ (0.10.3, Spielstand v28)
- **Einhandbedienung:** Die Mitte geht in jedem Baum eine Ebene zurück (Kategorie → Reich, Berufsbaum → Gilden-Reich, Reich → Dorf; im Dorf weiter das Dorf-Blatt). Übersicht/Vorräte bzw. „Bewohner“ (Berufsbaum) sind ein Knopf unten links (48 px) mit Punkt bei offener Wahl, startbarer Forschung bzw. Beförderung; einmaliger Tipp. Toasts stehen jetzt über dem Knopf; ein neues Blatt beginnt immer oben.
- **Einheiten befördern:** Im Blatt der alten Einheit „Befördern zu …“ (+1 / alle), zur nächsten Einheit derselben Linie (Keulenkrieger → Speerträger → Schwertkämpfer …), Zeit wie die Ausbildung der neuen Einheit, Kosten = Unterschied der Ausrüstung + halbe Nahrung; Abbruch gibt alles zurück; Entlassen bleibt. Der Bot befördert bei voller Kaserne.
- **Miliz-Ränge:** Rekrut → Wache (3 Wellen) → Veteran (8) → Feldwebel (15) → Hauptmann (25), +5 … +25 % Angriff und Leben, Befördern gegen Nahrung im Miliz-Blatt („Ränge“) und auf der Bewohnerkarte; zählt beim „↑ n“ mit, Toast sobald möglich.
- **Berufe – Ursache gefunden:** 11 Berufe der Epochen 2–4 hatten keine Tätigkeit (Heiler, Erzähler, Töpfer, Sattler, Wahrsager, Kräuterkundiger, Mühlenbauer, Fuhrmann, Viehzüchter, Tuchmacher, Bader). Damit waren auch Schreiber, Baumeister, Orakelpriester … unerreichbar, wer dort arbeitete, blieb ewig Hilfskraft Level 1. Jetzt hat jeder Beruf bis Epoche 4 eine Tätigkeit (teils ab einer Stufe, `jobFrom`). Die Bewohnerkarte sagt, warum jemand nicht lernt (Grenze, Gebäude steht, nur beim Bauen …).
- **Lernen langsamer:** Level 5 nach 10 h statt 5 h Arbeit; Lehrlinge helfen nur bis Level 4. Level 2–4 unverändert (sonst kam die Jungsteinzeit 20–30 min später). Migration v27 → v28 rechnet die Erfahrung um.
- **Bewohner zu Arbeitsplätzen (Sim, Schnitt · Ende der Epoche):** E1 8 / 8 · 9 / 9 · E2 16 / 24 · 24 / 27 · E3 31 / 52 · 41 / 71 · E4 43 / 92 · 43 / 98 (besetzt 90 / 64 / 61 / 46 %). Bestätigt den Spieltest (Eisenzeit ~ halb besetzt), blockiert aber nichts (kein Stillstand) → Ausgleich in Phase 14.
- **Sim:** Stillstand erste 30 min 1:15, danach 0 s; Berufssoldaten-Bot E2 2 h 0, E3 2 h 54, 36 Beförderungen; Miliz-Bot E2 1 h 49, E3 2 h 40, 4 Ränge, 155 Beförderungen.
- **Tests:** neu `tests/befoerdern.test.ts` (14: Tätigkeit und Erreichbarkeit je Beruf, Erfahrung je Beruf, Lernen, Migration v28, Befördern, Abbruch, Bot, Ränge). Abgelöst/umgeschrieben: Versionsnummer v28, Lerntabelle in `bewohner`. Prüfung Antigravity: OK in Runde 2 (Runde 1: Knopf-Kontrast, Toasts über dem Knopf, Blatt nicht oben – behoben).
- **Neue Entscheidungen:** siehe `ENTSCHEIDUNGEN.md` (Phase 6.3).

### Bekannt
- Heilerhütte, Joch und Geschirr, Wasserräder, Ochsenkarren: Besetzung bringt nur Lernen/Beförderung, keine Wirkung (Phase 14).
- Punkt am Übersicht-Knopf von Gilden-Kategorien zeigt keine Beförderungen (dafür „↑ n“ und der Bewohner-Knopf).
- „Jede Minute etwas Neues“: längste Lücke 2 min 24 s (vorbestehend).

### Bitte auf dem Handy testen (0.10.3)
1. Kategorie öffnen, Mitte antippen: landest du im Reich? Ist der Knopf „Übersicht“/„Vorräte“ unten links gut mit dem Daumen erreichbar?
2. Erscheint der Tipp einmal und verschwindet er danach?
3. Berufsbaum: Mitte → Gilden, Knopf „Bewohner“ mit Punkt, wenn jemand befördert werden kann?
4. Kaserne voll: Keulenkrieger/Speerträger öffnen – „Befördern zu …“ verständlich, Kosten und Zeit fair?
5. Bürgerwehr nach ein paar Wellen: Liste „Ränge“, Befördern zur Wache klappt, ↑ n zählt sie mit?
6. Alter Spielstand: Level der Bewohner gleich geblieben? Wer auf Level 5 war, bleibt Level 5?
7. Erreichst du jetzt Erzähler/Schreiber, Töpfer/Baumeister, Wahrsager/Orakelpriester per Beförderung?
8. Fühlt sich Level 5 jetzt eher wie das Ende der Epoche an?
9. Hell- und Dunkelmodus der neuen Knöpfe lesbar?

## Runde 3 – Phase 7: Kampf – Schadensarten, Rüstungen, Konter ✅ (0.11.0, Spielstand v29)
- **Schadensarten und Rüstungen (AS B.1/B.2/B.6):** Stich, Hieb, Wucht, Feuer, Explosion, Elektro, Energie gegen keine/Leder/Kette/Platte/Holz/Stahl/Schild-Generator als Prozent-Tabelle in `src/data/combat.ts`; Durchschlag hebt den Faktor, Mindestschaden je Sekunde, Immunität = 0. Türme, Einheiten, Miliz und Held haben eine Schadensart (Held: Hieb nah, Stich fern).
- **Klassen und Konter (AS B.3):** Fußvolk, Lanzenträger, Reiter, Fernkämpfer, Belagerung, Flieger; Bonus-Tabelle (Lanze +150 % gegen Reiter, Reiter +100 % gegen Fernkampf/Belagerung …). Holzturm = Speerstellung (+100 % gegen Reiter), Balliste/Trebuchet gegen Belagerung. Feindliche Fernkämpfer bleiben 15 m vor der Mauer stehen, Nahkämpfer laufen hin.
- **Gegner je Epoche:** jede Epoche neue Arten (Wolfsrudel, Speerkrieger, Streitwagen, Schildwall, Ramme, Ritter, Feuerfeste, Getarnte, Heiler, Schwarm, Zerfall, Ballon, Panzer, Bomber, Mech, Schilddrohne) und Rüstung je Epoche; Eigenschaften Schild, feuerfest, getarnt, Regeneration, Schwarm, Zerfall, EMP. Immun/getarnt nie allein (≥ 1/3 gewöhnlich). **Prüfungen** ab Epoche 6 jede 5. Welle.
- **Wellenstärke** = Grundwert der Epoche × g^(Wellen seit Epochenbeginn); E1–2 g = 1,055 wie bisher, Bronzezeit 1,045, ab E4 1,035, ab E6 1,03 (`waveGrowthAge`).
- **Verschleiß und Feldküche:** 5 % der Ausgerüsteten verlieren je Welle die Ausrüstung (×3 nach Niederlage), Ersatz automatisch aus dem Lager; 1 Nahrung je Soldat und Minute nur während Wellen, hungrig −30 % Angriff (auch in der Prognose).
- **Wellen-Tafel:** Tempo ×1/×2 und „Sofort auswerten“ (Fähigkeiten laufen in Kampfzeit ab), Kampfbericht unter „Details“ (Schaden je Art, % abgeprallt, Verschleiß, Feldküche), Gegnerkarten mit Klasse/Rüstung/Eigenschaften.
- **„Nach Tageszeit“** (aus 6.5 vorgezogen): hell zwischen Sonnenauf- und -untergang (50° N), Standard für neue Spieler (`src/ui/daylight.ts`).
- **Umbenannt:** Späher → Streitwagen, Schützen → Scharfschützen, Scharfschützen → MG-Schützen, Soldaten → Sturmtruppe, Drohnenpiloten → Kampfdrohnen, Kampfroboter → Mechs.
- **Sim (40 h, ein Bot):** E2 1 h 48 (vorher 2 h 0), E3 2 h 56 (2 h 54), E4 18 h 17 (18 h 7); Stillstand erste 30 min 1:15, danach 0 s; längste Lücke ohne Neuigkeit 1:49 (vorher 2:24). Zwei-Bot-Prüfungen grün.
- **Tests:** neu `tests/kampf.test.ts` (26), `tests/tageszeit.test.ts` (2); umgeschrieben: Flieger-Test (`waves`), Bauzeit (`bauen`), Versionsnummern v29. Antigravity: Runde 1 drei Fehler (Hunger im Bericht, Fähigkeiten bei Tempo ×2/Sofort, Prognose ohne Feldküche) – behoben, Runde 2 OK.
- **Neue Entscheidungen:** siehe `ENTSCHEIDUNGEN.md` (Phase 7).

### Bekannt
- Gegner treffen Mauer, Held und Armee pauschal (kein Konter in Gegenrichtung); Schaden an einzelnen Gebäuden und der Wachturm mit Fernrohr kommen mit Phase 8.
- Feldküche nimmt beliebige Nahrung; Brot/Konserven je Einheit erst mit den späteren Ketten.
- Der Bot kennt Konter nicht gezielt (kauft wie bisher); Eisenzeit-Wellenziel 200 erreicht er in 40 h weiter nicht (beste Welle ~130).
- Kartenstil-Probe (`src/map3d/styles.ts`) kennt „Nach Tageszeit“ noch nicht → Phase 6.5.

### Bitte auf dem Handy testen (0.11.0)
1. Welle starten: „Tempo ×2“ und „Sofort auswerten“ – fühlt sich das gut an, stimmt das Ergebnis?
2. Nach der Welle „Details“: Ist der Kampfbericht (Schaden je Art, % abgeprallt) verständlich? Lernst du daraus, was gegen wen hilft?
3. Gegner-Blatt („Was die Aufklärung weiß“): Klasse, Rüstung, Eigenschaften gut lesbar?
4. Bronzezeit: Merkst du, dass Kettenrüstung Pfeile abprallen lässt und Schwerter besser wirken?
5. Reiter/Streitwagen gegen Speerträger bzw. Holzturm – wirkt das Dreieck spürbar?
6. Ausrüstung: Wird nach Wellen ersetzt, und wird die Waffenkammer jetzt gebraucht?
7. Feldküche: Nahrung sinkt nur während der Welle; ohne Nahrung meldet der Bericht Hunger?
8. Einstellungen › „Nach Tageszeit“: wechselt abends auf dunkel, morgens auf hell?
9. Alter Spielstand mitten in einer Welle: Hinweis im Protokoll, sonst alles da?

## Runde 3 – Phase 6.5: Karte realistisch – Zwischenstand (Gemini baut, Claude prüft; noch keine neue Version)
Fertig:
- Realistische Probe `?stil=real` (Licht, Boden, Fluss, Tag/Dämmerung/Nacht) mit Quaternius-Modellen (CC0, Quellen in `docs/KARTE-STIL.md`). Der Spieler mag die Richtung, die Häuser sind ihm aber zu verspielt.
- Modelle per lokaler KI auf dem Windows-PC des Spielers (RTX 3090): Anleitung `docs/KI-MODELLE.md`, Skripte `scripts/ki-modelle/` (`liste.ts` → `gebaeude.json` mit 215 Gebäuden und Prompts aus einem Stil-Rahmen in `stil.ts`; `erzeugen.py`/`.ps1` auf dem PC; `uebernehmen.ts` verkleinert und komprimiert auf dem Mac mit gltf-transform).
- Werkzeuge: Bild-Modell Z-Image-Turbo (Apache 2.0), Freistellen mit BiRefNet (MIT), 3D mit TRELLIS.2 über `memgrafter/conjure3d` unter WSL2 (uvrast statt nvdiffrast) oder SPAR3D (Stability Community License, Registrierung durch den Spieler). Ausgeschlossen: Hunyuan3D, nvdiffrast, nvdiffrec, RMBG-2.0.
- Alle 215 Objekte in `fest` (193) und `beweglich` (22) eingeteilt (`MOVABLE_BUILDINGS` in `stil.ts`, Filter `--bauart`); bewegliche Teile (Wasserrad, Flügel, Geschütze …) setzt später Three.js ein.
- Claude-Prüfung Runde 1: Weg A war nicht installierbar (`uvrast`-Ordner fehlte, angenommener Drop-in-Ersatz unbelegt) → Gemini stellte auf den erprobten conjure3d-Weg um. Runde 2: Aufrufe (`run.py --job/--profile`, `setup.sh env|weights`, `config.env`) gegen die Quellen geprüft, OK.
- **DINOv3 ohne Hugging-Face-Freigabe (Schritt 1):** Die HF-Freigabe für Meta DINOv3 hängt. Neu `scripts/ki-modelle/dinov3_lokal.py`: wandelt Metas eigenen Download (`dinov3_vitl16_pretrain_lvd1689m-8aa4cbdd.pth`, Formular unter ai.meta.com) in den Ordner um, den conjure3d erwartet (Bildtest gegen Metas Referenzwerte), lädt die übrigen Gewichte und startet conjure3d mit lokalen DINOv3-Prüfsummen; `erzeugen.py` nutzt das automatisch. Anleitung `docs/KI-MODELLE.md` A6b, SPAR3D als Ausweichweg. Von Antigravity geprüft (Runde 2 OK); auf dem PC noch nicht gelaufen.
- **DINOv3 ganz ohne Freigabe:** Meta antwortete nicht. `dinov3_lokal.py umwandeln` holt jetzt standardmäßig die freie Kopie `timm/vit_large_patch16_dinov3.lvd1689m` (DINOv3 License, Revision und SHA-256 gepinnt); `--pth` für Metas Datei bleibt. Auf dem Mac echt getestet: Bildtest trifft Metas Referenzwerte, `model.safetensors` ist byte-gleich mit der von conjure3d gepinnten HF-Datei, nur `config.json` weicht ab. Anleitung `docs/KI-MODELLE.md` A6b.

Offen:
- Spieler: Einrichtung auf dem PC und die 3 Probe-Gebäude (Lagerfeuer, Rennofen, Bäckerei; die Mühle bekommt ein eigenes bewegliches Wasserrad), dann Entscheidung über den Look.
- ~~Punkte 2–4 und 6 der Phase~~ – erledigt: „Nach Tageszeit“ mit Phase 7 (0.11.0), Grundlage, Nachladen und Leistung mit 0.14.4 (Abschnitt unten).

## Spielerwunsch nach 0.11.0: Gebäude-Übersicht, Verbraucher-Hinweis, Grafik-Liste ✅ (0.11.1, Spielstand bleibt v29)
- **Verbraucher-Hinweis:** Fehlt beim Kauf ein Gut, nennt das Knoten-Blatt Abnehmer, die selbst stehen, als „würde es verbrauchen, steht aber selbst (wartet auf …)“ mit Sprung zur fehlenden Zutat; Gebäude mit mehreren Rezepten, deren laufendes Rezept das Gut nicht nimmt, als „verbraucht es nur abwechselnd“. Nur wer wirklich verbraucht, bekommt „auf 0 %“.
- **Engine:** Kann ein Mehrfach-Rezept-Gebäude gar nicht laufen, wartet es lieber auf eine Zutat, die es schon einmal gab (Grobschmiede: Roheisen statt Blei).
- **Gebäude-Übersicht:** Dorf-Blatt → „Gebäude – was läuft, was steht“ (`src/ui/buildings.tsx`); Filter Steht/Eingeschränkt/Läuft/Kein Bedarf/Pausiert, „Steht“ = unter 2 % Leistung, Sprung „Woher kommt X?“, Auslastungsregler.
- **Grafik-Liste:** `docs/GRAFIK-LISTE.md` aus den Spieldaten (`npm run grafik:doc`): 563 Einträge – Gebäude, Landschaft (Wald, Fluss, Berge, Straßen, Ley-Steine), Türme, Mauern, bewegliche Teile, Held, Armee, Miliz, Gegner je Epoche, Bosse, Berufe, Tiere, Fahrzeuge.
- Auslastungsregler überall 44 px hoch (vorher 40), Links in Hinweisen 44 px.
- Geprüft von Antigravity (Runde 2 OK): Tests 436 grün, Build, Sim unverändert, Fotos 360 px hell/dunkel (Szenario `gebaeude`).
- **Offen:** Figuren, Tiere und Fahrzeuge fehlen noch in der KI-Kette (`gebaeude.json`); Tiere und Fahrzeuge stehen von Hand im Skript.

### Bitte auf dem Handy testen (0.11.1)
1. Dorf antippen → „Gebäude – was läuft, was steht“ öffnen.
2. Filter „Steht“: Stimmen die Gründe („wartet auf …“)? Führt „Woher kommt …?“ zum richtigen Rohstoff?
3. Auslastungsregler in der Liste antippen – ändert sich die Auslastung?
4. Ein Gebäude in der Liste antippen → Knoten-Blatt öffnet sich.
5. Zeugschmiede leveln ohne Eisen: Sagt der Hinweis, dass die Grobschmiede selbst steht bzw. nur abwechselnd verbraucht?
6. Grobschmiede ohne Roheisen: Status „wartet auf Roheisen“ (nicht Blei).
7. Auslastungsregler auf den Kategorie-Karten: passt die etwas größere Höhe?

## Runde 3 – Phase 8: Festung und Türme ✅ (0.12.0, Spielstand v30)
- **Drei Reihen als Tabs:** Verteidigung › Kern / Stadt / Ring (`def_kern`, `def_stadt` ab Kern-Turm 7, `def_ring` ab Stadt-Turm 11). 36 Turmplätze `tp_<reihe>_<n>` (8/12/16) mit festen Kennungen und Winkeln aus `src/data/map.ts`; Turm n+1 erst, wenn Turm n Level 2 hat. Mittlere Mauer (`d_wall2`, E3) nach Kern-Turm 8, äußere (`d_wall3`, E6) nach Stadt-Turm 12; Mauern sind Schichten (fällt die äußere, laufen die Gegner zur nächsten).
- **19 Turmtypen** nach AS B.4 (Palisade mit Speerstellung … Drohnenhangar) plus Unterstützung (Steinturm, Wachturm, Rüstungsbrecher, Frost, Radar) in „Turmtypen“; Langbögen als Ausbau des Bogenturms (E5), Trebuchet bleibt. Jeder Platz nimmt automatisch den stärksten Fernkampfturm oder einen fest gewählten Typ.
- **Spezialisierung je Turm:** drei Optionen je Typ, zwei ab Level 3, die dritte ab Level 5, bezahlt mit Kettengütern; Typwechsel verwirft sie.
- **Munition:** echte Güter je Turm und Welle (Stämme, Steine, Pfeile, Brot, Kohle, Quader …), beim Wellenstart verbraucht; fehlt sie, 50 % Schaden – der Kampfbericht nennt die Lücke.
- **Richtungen:** Epoche 1–2 nur von Süden, ab Epoche 3 von allen vier Seiten; Abdeckung je Winkel (voll / halb / Viertel).
- **Schaden und Reparatur:** Mauern behalten 50 % des verlorenen Lebens, Türme nach Abdeckung, nach Niederlagen werden Produktionsgebäude geplündert (−50 %, gespeicherter Zufall). Beschädigtes wirkt bzw. produziert anteilig weniger. „Reparieren“ im Knoten-Blatt: 30 % der Level-Kosten × Schaden, Bauzeit über die Bauschlange; die Ausbesserung heilt Mauern zwischen den Wellen.
- **Oberfläche:** Reihen-Tabs über dem Baum, Turmplatz-Block (Typ, Werte, stark/schwach, Munition, Spezialisierung), Schadensblock mit Reparatur, Wellen-Tafel mit Mauern je Reihe, Schadenszeile und Schadensliste mit Sprung, „Reparatur“ in der Bauschlange.
- **3D-Karte:** Türme stehen auf ihren Plätzen mit dem Modell ihres Typs; Gegner folgen dem echten Kampf (Richtung, Abstand zur vordersten Mauer, Leben), Kamera auf die Angriffsseite.
- **Migration v29 → v30:** alte Türme der Reihe nach auf Kern 1–8 mit ihrem Typ, alte Spezialisierungen entfallen (Hinweis im Protokoll).
- **Bot:** repariert ab 20 % Schaden, kauft Spezialisierungen (zweiter Bot eine andere Option).
- **Sim (12 h):** E2 1 h 50 (vorher 1 h 48), E3 3 h 33 (2 h 56 – der Tribut kommt später, weil Turmplätze, Mittlere Mauer und Reparaturen Holz/Quader binden), beste Welle 99 (99); Stillstand erste 30 min 1:15, danach 0 s; längste Lücke ohne Neuigkeit 2:10 (vorher 1:49, schon vorher über 1 min). Festung im Haupt-Lauf: 8 Plätze (3 Palisaden, 5 Bogentürme, alle spezialisiert), Munition 448 Holz / 204 Steine / 124 Pfeile, 52 Schäden, 11 Reparaturen. Zwei Bots ab E4 (andere Spezialisierung) beide ohne Stillstand.
- **Tests:** neu `tests/festung.test.ts` (15); umgeschrieben: Spezialisierung (`waves`), Turmplätze (`map`), Getarnte (`kampf`), Versionsnummern v30. Offline-Nachrechnung: Rezept-Bedarf wird nach jedem fertigen Bau neu berechnet (vorher wich die Steinaxt nach 15 min um 5,6 % ab).
- **Neue Entscheidungen:** siehe `ENTSCHEIDUNGEN.md` (Phase 8).

### Bekannt
- Epoche 3 kommt im Bot-Lauf gut 30 min später (Tribut); beobachten, ob sich das beim Spielen zu zäh anfühlt – dann Turmplätze der Bronzezeit billiger.
- Zonen (Felder, Minen als Flächen) werden noch nicht beschädigt, nur Gebäude mit Produktion.
- Neue Turmtypen haben auf der Karte noch kein eigenes Modell (KI-Modelle 6.5–6.7); Plätze ab Epoche 8 fehlen noch.
- Der Lauf ab Epoche 4 der Sim startet keine Wellen (Wellenziel E4 weiter nie) – Festungswerte dort sind die des Haupt-Laufs.

### Bitte auf dem Handy testen (0.12.0)
1. Verteidigung › Kern: Sind die Tabs Kern / Stadt / Ring gut tippbar, und ist klar, warum „Ring“ gesperrt ist?
2. Turm 1 bauen, auf Level 2 bringen – erscheint Turm 2? Fühlt sich die Reihenfolge richtig an?
3. Turm-Blatt: Typ „Automatisch“ gegen festen Typ – verständlich? Stark/Schwach und Munition gut lesbar?
4. Ab Level 3 eine Spezialisierung kaufen: Preis klar, Wirkung im Kampf spürbar?
5. Ohne Pfeile eine Welle starten: Zeigt der Kampfbericht „Munition fehlte“?
6. Nach einer verlorenen Welle: Welche Gebäude sind beschädigt, findest du sie über „Details“ und reparierst du sie gern?
7. Bauschlange: Steht die Reparatur dort als „Reparatur“, mit Zeit und Abbrechen?
8. Bronzezeit: Kommen die Wellen auf der Karte jetzt von verschiedenen Seiten und laufen die Gegner passend zum Kampf?
9. Alter Spielstand: Stehen deine Türme danach auf den Kern-Plätzen?
10. Kommst du in die Bronzezeit ähnlich schnell wie vorher, oder bremst die Festung zu sehr?

## Runde 3 – Phase 9: Aufklärung in Stufen und Held ✅ (0.13.0, Spielstand v31)
- **Aufklärung in Stufen 0–10** (DE, SPIELDESIGN 15): je Stufe ein levelbarer Knoten in Verteidigung › Aufklärung – Wachposten (E1, Nahrung), Späher (E3, Pökelfleisch), Signalfeuer (E4, Holz), Berittene Kundschafter (E5, Brot), Wachturm mit Fernrohr (E6, Bücher), Ballon und Telegraf (E7, Holzkohle), Radar (E8, Strom), Aufklärungsdrohnen (E9, Strom + Chips), Satellit (E9, Treibstoff), Seherkugel (vorerst E9, Glaubenspunkte). Stufe n+1 erscheint mit Stufe n auf Level 2. Es wirkt die höchste versorgte Stufe; nur sie verbraucht; fehlt die Versorgung, sinkt die Stufe (Protokoll). Knoten-Blatt zeigt Stufe, „wirkt gerade“ und was fehlt.
- **Schätzungen bis Stufe 6:** Spanne mit der echten Zahl darin (Stufe 1 grob, Stufe 3 „± n“), Level macht sie enger; Stufe 4 häufigste Klasse, Stufe 5 Anteile je Klasse, Stufe 6 Gegnertypen mit „ca.“-Zahl (bis 10 % daneben). Ab Stufe 7 genau mit Werten, Boss und Sieg-Prognose; Stufe 8 Richtung und Ankunft je Gruppe, Stufe 9 die nächsten drei Wellen. Getarnte erst ab Stufe 7. Ohne Aufklärung: „Eine Welle kommt.“ Die Schätzung einer Welle ist fest (gespeicherter Startwert).
- **Held (AS B.9):** Nahkampf hält Gegner auf (25 % langsamer) und trifft Fernkämpfer und Belagerung +50 %; Fernkampf +50 % gegen Lanzenträger, trifft Flieger, kleine Tarnerkennung. **Ausdauer** sinkt im Kampf (leer nach 2 min) bis 70 % Leistung, Boni bis 90 %, voll nach 45 s Pause; Anzeige im Helden-Reich und in der Wellen-Tafel.
- **Schmuck:** Halskette (früher „Schmuck“), Armband, Ohrringe; jedes Level würfelt einen Bonus aus dem Pool des Stücks (gespeicherter Zufall), „Alle neu würfeln“ für Ruhm.
- **Edelsteine:** 8 % je Sieg, Boss sicher, sobald Waffe oder Rüstung steht; sechs Arten mit Zufallswert (höher je Epoche). Sockel: Schwert 2, Rüstung 2, Bogen 1; Einsetzen/Herausnehmen im Knoten-Blatt.
- **Ultimates** je Klasse an Welle 60, 200, 420 (Titanenschlag, Bollwerk, Zorn der Ahnen / Sturmsalve, Todesschuss, Himmelsfeuer), nur Ruhm. Fähigkeiten: Ruhm-Kosten ×2, Abklingzeit-Faktor 3 → 4.
- **Vorbereitet:** `state.hero.ai` (KI-Hilfe, E9) und `state.hero.align` (Ausrichtung, E10).
- **Migration v30 → v31:** Spähtrupp → Wachposten, Kundschafter + Kriegsrat → Späher (ab Epoche 3, sonst Wachposten), Held und Aufklärung neu (Hinweis im Protokoll).
- **Bot:** setzt Edelsteine in freie Sockel.
- **Sim (12 h):** E2 1 h 57 min (vorher 1 h 50), E3 3 h 34 min (3 h 33), beste Welle 119 (99); Stillstand erste 30 min 1:15, danach 0 s; längste Lücke ohne Neuigkeit 2:00 (vorher 2:10). Berufssoldaten und Miliz beide spielbar, zwei Bots ab E4 ohne Stillstand. Ein erster Lauf mit Ultimate-Kosten in Wissen brachte E2 erst nach 3 h 9 min – deshalb kosten Ultimates nur Ruhm.
- **Tests:** neu `tests/held.test.ts` (10); umgeschrieben `phase2c` (Stufen), Versionsnummern v31. 3D-Karte: keine neuen Gebäude mit Kartenplatz (Aufklärungsstufen sind Dienste, keine Bauten).
- **Neue Entscheidungen:** siehe `ENTSCHEIDUNGEN.md` (Phase 9).

### Bekannt
- Versorgung der Stufen 4–6 und 8 nutzt Ersatzgüter (Brot, Bücher, Holzkohle, Chips statt Pferd, Linse, Gas, Akkus) bis Phase 10–12.
- Die Seherkugel steht vorerst in Epoche 9; „magische Gegner“ gibt es erst mit Phase 13.
- Die Wellen-Tafel auf der Karte zeigt die Ausdauer nur während eines Kampfes.

### Bitte auf dem Handy testen (0.13.0)
1. Verteidigung › Aufklärung: Wachposten bauen – zeigt das Gegner-Blatt jetzt eine Spanne („7–23 Gegner“)? Ist klar, dass es eine Schätzung ist?
2. Wachposten auf Level 2–3: wird die Spanne enger? Erscheinen die Späher?
3. Nahrung ausgehen lassen: sinkt die Aufklärung (Meldung im Protokoll, Blatt zeigt „fehlt“)?
4. Alter Spielstand: stehen deine Späher als Wachposten/Späher da?
5. Halskette leveln: steht unter „Gewürfelte Boni“ ein neuer Bonus? „Alle neu würfeln“ verständlich und den Ruhm wert?
6. Nach einer Bosswelle: Edelstein gefunden? In der Waffe einsetzen und wieder herausnehmen.
7. Langer Kampf: sinkt die Ausdauer des Helden sichtbar, und erholt er sich zwischen den Wellen?
8. Nahkampf-Held gegen Bogenschützen: merkst du den Unterschied?
9. Welle 60: erscheint die erste Ultimate, und fühlt sie sich stark an?
10. Fähigkeiten: zu teuer oder zu lange Abklingzeit?

## Runde 3 – Phase 10: Mittelalter und Renaissance ✅ (0.14.0, Spielstand v31 unverändert)
- **Neue Ketten Epoche 5** (REZEPTE E5): Gestüt (Haferfeld mit oder ohne Mist, Pferdezucht → Pferde + Mist), Schafzucht in der Viehzucht, Tuch (Färbergarten, Walkmühle, Färberei), Baustoffe (Sandgrube, Kalkofen, Mörtelmischer), Zimmerei (Leimsiederei, **Zimmerei** als Teamjob mit zwei Paaren, Pechsiederei), Stahlschmiede, Glockengießerei (Teamjob), Plattnerei, Bogner; Stahlwerkzeug in der Werkzeugschmiede, Piken in der Waffenschmiede.
- **Neue Ketten Epoche 6:** Kohlemine (Steinkohle), Hochofen jetzt Gusseisen aus Steinkohle, Glashütte (Teamjob), Linsenschleiferei, Papiermühle, Tintensiederei, Druckerpresse (Teamjob), Salpetersiederei aus Mist, Schwefelgrube, Pulvermühle, Büchsenmacherei (Musketen, Kugeln, Hellebarden, Kürasse), Kanonengießerei (Teamjob).
- **Energie:** Windmühle (Wind schwankt 50–150 %, fest über die Spielzeit, Anzeige „Wind gerade X %“), Hammerwerk (Schmieden), Pumpwerk (Minen, E6). Mühle, Sägewerk, Walkmühle, Zimmerei nehmen Wind; Schmiede, Werkzeug- und Waffenschmiede Hammer; Eisen-, Blei- und Goldmine Pumpe.
- **Teamjobs:** `teamPairs` (mehrere Paare je Stufe), die Automatik besetzt Teamjobs nur paarweise. Neuer Meilenstein-Typ „n Teams bei der Arbeit“.
- **Bücher für Forschung:** ab Epoche 6 kosten Forschungen ab Ring 6 zusätzlich Bücher (Karte zeigt „X Wissen + N Bücher“, „Was fehlt“ nennt sie, Abbrechen gibt sie zurück).
- **Militär:** Pikeniere, Armbrustschützen, Ritter, Hellebardiere, Musketiere, Kürassiere, Kanonen mit neuen Ausbildungskosten; Reiter essen Hafer, Musketen und Kanonen verbrauchen Pulver und Kugeln je Welle (fehlt es, kämpfen sie schwächer). Türme: Pech, Kanonenkugeln, Musketenkugeln als Munition, neue Spezialisierungen (Teer, Vollkugeln, Linse, Brandsätze), Kosten mit Balken, Kanonen, Mörtel, Linsen, Glocken, Piken, Armbrüsten, Hellebarden, Kürassen. Held: Waffe und Rüstung Stufe 5/6.
- **Aufstieg:** E5 → E6 Tribut Stahl 400, Pferde 30, Quader 300; Meilenstein 4 Teams + 10 Reiter. E6 → E7 Tribut Bücher 200, Pulver 400, Glas 300; Meilenstein 25 Forschungs-Level mit Büchern + Wachturm mit Fernrohr. Reiter-Aufklärung braucht jetzt Hafer, Pferd und Linse stecken in den Baukosten der Stufen 4/5.
- **Berufe:** alle E5/E6-Berufe haben einen Arbeitsplatz; Berufe-Migration v19 → v20 löscht verschobene Gilden-Kennungen sauber (Zimmermann).
- **3D-Karte:** 22 geplante Plätze sind jetzt Gebäude (Sandgrube auf E5), `docs/KARTE.md` neu erzeugt.
- **Bot:** ab Epoche 5 baut er Energie (Forschung, dann Windmühle/Hammerwerk), lässt Hersteller fehlender Tribut-Güter laufen und ab Epoche 6 auch Stahl für neue Gebäude; Teamjobs werden paarweise besetzt.
- **Tests:** neu `tests/mittelalter.test.ts` (18); umgeschrieben `research` (Meilensteine E6/E7), `phase4c` (14 Werkzeuge), `phase5` (Tuch-Varianten, neue Ausrüstung). `npm test` 480/480 grün, Build ok, Fotos `mittelalter` hell/dunkel ohne Konsolenfehler.
- **Sim:** Hauptlauf 12 h wie vorher (E2 1 h 57, E3 3 h 30, beste Welle 99, längster Stillstand nach 30 min 0 s). Eigener Lauf 6 h ab E5: Hafer 4 472, Pferde 109, Tuch 387, Balken 595, Mörtel 2 470, **Stahl 325** (vor der Bot-Anpassung 0), Wasser/Wind/Hammer je 2 Gebäude angetrieben, Stillstand 0 s. Lauf 6 h ab E6: erstes Papier (80), Stillstand 0 s. Ohne Energie-Automatik: E5 kein Stahl, E6 gleich (Zuteilung bleibt aus E5 stehen). Die E5/E6-Läufe wurden nach der Bot-Anpassung einzeln nachgerechnet (deterministisch, gleicher Startstand); die übrigen Abschnitte sind davon nicht betroffen (Änderungen erst ab E5).
- **Neue Entscheidungen:** siehe `ENTSCHEIDUNGEN.md` (Phase 10).

### Bekannt
- **Eisen ist der Engpass ab E5:** Im Bot-Lauf blockiert Eisen über 100 Käufe; die Schmiede hält bis zu 15 % des Eisenlagers in ihrem Nägel-Puffer fest, Rennofen und Schmiede bleiben wegen Blasebalg und Quadern auf Level 1–2. Bücher, Pulver und Glas kommen im 6-h-Lauf des Bots deshalb noch nicht an; ohne Hammerwerk macht der Bot keinen Stahl.
- Im Phase-6-Vergleich („ohne Energie, nie ablassen“) kommt der zweite Bot jetzt auf 0 Eisenbarren (vorher 368): Er bekommt im leicht veränderten Hauptlauf zu wenig Quader für die Schmiede – kein Stillstand, aber ✗ in der Sim.
- Weggelassen (später): Kutsche, Schiff/Werft, Brauerei, Apotheke, Böttcherei, Pergament, Sternwarte, Belagerungswerkstatt – Kartenplätze bleiben geplant.
- Forschungen, die vor Epoche 6 eingereiht wurden, zählen ohne Bücher für den Meilenstein „Forschung mit Büchern“.

### Bitte auf dem Handy testen (0.14.0)
1. Alter Spielstand laden: alles noch da, keine Fehlermeldung, Berufe stimmen?
2. Epoche 5: Gestüt öffnen – Haferfeld, Pferdezucht; kommt Mist an und taugt er fürs Haferfeld?
3. Zimmerei bauen: zwei Bewohner auf einen Platz – läuft sie erst mit beiden? Ist das im Blatt verständlich?
4. Windmühle bauen und verteilen: schwankt „Wind gerade X %“ über einige Minuten?
5. Hammerwerk an die Schmiede: merkst du das Tempo? Stahl aus der Stahlschmiede – reicht das Eisen?
6. Aufstieg-Liste: sind „4 Teams“ und „10 Reiter“ klar, und wie lange dauern 400 Stahl?
7. Epoche 6: Forschung kostet Bücher – steht das auf der Karte, und hilft „Was fehlt“?
8. Musketiere oder Kanonen ausbilden, dann eine Welle ohne Pulver: kämpfen sie sichtbar schwächer?
9. Druckerpresse und Pulvermühle: findest du den Weg dahin (Papier → Tinte → Bücher, Mist → Salpeter → Pulver)?
10. Hell- und Dunkelmodus: sind die neuen Gebäude-Karten gut lesbar?

## Füllstände der Lager auf der Karte (0.14.1) ✅
Spielerwunsch 15.12.2026, außerhalb der Phasen-Reihe.
- Jedes gebaute Lagergebäude (Knoten mit `storage`-Effekt oder `storage%:`-Kennzahl, auch das Lagerhaus) hat auf der Karte eine Füllstufe: leer, 25, 50, 75, 100 % (`FILL_STAGES`/`fillStage` in `src/data/map.ts`, `storageFill` in `src/map3d/layout.ts`).
- Füllung = Mittel aus Bestand/Kapazität der vorrätigen Güter seiner Lagergruppen; der Förster (Wald = Landschaft) hat keine.
- Modelle `store` (Kisten auf vier Paletten, 3 Lagen) und `granary` (Sackhaufen 5-4-3 auf Strohmatte) vor dem Eingang; der Platz für die Waren ist fest reserviert, das Gebäude schrumpft beim Füllen nicht.
- Die Karte prüft alle 5 s, ob sich eine Füllstufe geändert hat, und baut nur dann neu auf.
- Spielstand unverändert (keine neue Version).
- **Offen:** KI-Modelle (Phase 6.6) bleiben ein Modell je Lager; die Waren je Füllstand setzt die Karte als eigene Teile davor. Im Stil `?stil=real` fehlen die Waren noch.

### Bitte auf dem Handy testen (0.14.1)
1. Karte öffnen: Haben Holz-, Stein-, Werkzeuglager und Vorratsgrube Kisten bzw. Säcke vor dem Eingang?
2. Ein Lager fast leeren (z. B. viel bauen): Werden die Stapel kleiner, bis nur Paletten bleiben?
3. Ein Lager volllaufen lassen und auf der Karte bleiben: Wächst der Stapel nach ein paar Sekunden?
4. Lagerhaus (Epoche 2): zeigt es den Durchschnitt aller Lager?
5. Ruckelt die Karte, wenn sich ein Füllstand ändert?
6. Hell- und Dunkelmodus: Sind die Stapel gut zu sehen?

## KI-Modelle: Karte lädt sie (0.14.2, Teil von Phase 6.6) ✅
Spielerwunsch 15.12.2026: Die KI-Kette liefert jetzt alle Modelle, das Spiel war darauf nicht vorbereitet.
- `src/map3d/ki.ts`: liest `public/models/ki/modelle.json`, lädt nur die Modelle gebauter Plätze und Türme (Meshopt, WebP), dreht die Vorderseite (glTF +Z) zur Stadtmitte und passt sie auf den Fußabdruck mal Level-Größe ein. Stufen-Varianten `<id>_s2`/`_s3` werden bevorzugt. Fehlt ein Modell oder ist es defekt, bleibt das Grundformen-Modell. `?ki=0` schaltet sie zum Vergleich ab.
- Lager mit Füllstand: KI-Modell rückt nach hinten, die Waren stehen davor.
- `uebernehmen.ts` schreibt `modelle.json` (alle .glb im Zielordner); von Hand gesetzte `drehung` (Grad) und `groesse` (Faktor) bleiben erhalten.
- Modell-ID je Platz (`kiModelId`) liegt jetzt in `src/data/map.ts`, `liste.ts` nutzt dieselbe Regel.
- Geprüft mit drei Stand-in-Modellen (Holzlager, Vorratsgrube, Hauptgebäude): richtig herum, passende Größe, Waren davor, keine Fehler in der Konsole.
- **Offen (Rest von 6.6):** bewegliche Teile der 22 beweglichen Objekte (Wasserräder, Mühlenflügel …) sind noch nicht angebunden, die KI-Modelle stehen dort ohne Bewegung; Rauch/Feuer der Grundformen-Modelle fehlt bei KI-Modellen; Mauern bleiben Grundformen.

### Bitte auf dem Handy testen (0.14.2)
1. Fertige Modelle übernehmen (`npx tsx scripts/ki-modelle/uebernehmen.ts --quelle .tmp/ki-roh --ziel public/models/ki`), `npm run dev`, Karte öffnen: stehen sie auf ihren Plätzen?
2. Schaut der Eingang jeweils zur Stadtmitte? Falls nicht: `drehung` in `public/models/ki/modelle.json` setzen (z. B. 90, 180).
3. Wirkt ein Modell zu groß oder zu klein? `groesse` (z. B. 0.8) setzen.
4. Ruckelt die Karte mit vielen Modellen? Vergleich mit `karte.html?ki=0`.
5. Lager mit Waren davor: passt der Stapel zum Modell?

## Runde 3 – Phase 6.5: Karte realistisch – Grundlage, Nachladen, Leistung ✅ (0.14.4, Spielstand bleibt v31)
Rest der Phase (Punkte 2, 3, 6); Gemini/Antigravity hat gebaut (2 Runden), Claude geprüft. Rückmeldung des Spielers (17.12.): „Die Gebäude sind gut, aber die Karte selbst sieht noch viel zu digital aus.“
- **Realistische Grundlage ist jetzt Standard** (`src/map3d/grund.ts`, ohne URL-Parameter): Gelände mit fünf PBR-Texturen (Gras, Erde, Kies/Sand, Fels, Pflaster) über eine Splat-Maske, Erdwege mit Fahrspuren bis Epoche 3, Pflaster ab Epoche 4, Kies-Umfeld nur um gebaute Gebäude (Versteck bleibt), sanfte Bodenwellen außerhalb der Plätze, Hügel und Bergkette am Rand.
- **Fluss** mit animiertem Wasser (Fresnel, Tiefenverlauf), Ufersaum, Ufersteinen und Schilf; Brücken je Epoche (Holz, Stein, Gleise). Lauf unverändert.
- **Wald** aus instanzierten Laub- und Nadelbäumen mit echten Blatt-/Rindentexturen, Unterholz, Stümpfe beim Schrumpfen.
- **Tag, Dämmerung, Nacht nach der Geräteuhr** (Sonnenzeiten aus `src/ui/daylight.ts`, `?zeit=` zum Testen): Himmel-Shader, Umgebungslicht, Sterne und Mond, Lagerfeuer-Flammen, Laternen, warmes Fensterlicht.
- **Modelle:** Texturen der 215 KI-Modelle auf 512 px WebP, Geometrie quantisiert (130 → 71 MB); neue Fernstufe (LOD1, ~3 900 Dreiecke, zusammen 5 MB) unter `public/models/ki/lod/`. Welche Stufe ein Gebäude zeigt, hängt von seiner Größe auf dem Bildschirm ab: Kern und Stadt voll, nur Kleines im Hintergrund vereinfacht. Geladen wird nach Sichtfeld und Nähe, der Rest im Leerlauf; bis dahin steht der Platzhalter. `uebernehmen.ts` erzeugt das LOD1 neuer Modelle mit (`scripts/ki-modelle/optimieren.ts`).
- **Sparmodus** (automatisch bei schwacher Hardware, `?spar=1`): Pixelverhältnis 1, ohne Schatten, kleine Bodentexturen, nur LOD1 (zusammengefasst), weniger Deko.
- **Messung** (`scripts/shots.ts … karte`, Stand „alles“, Epoche 10): vorher 155 Zeichenaufrufe / 1,89 Mio Dreiecke; jetzt 79–184 / 0,72–1,39 Mio, Sparmodus 51–108 / 0,33–0,58 Mio. Ladegröße Grundlage + eine Epoche (alles LOD0): 4,8–13,4 MB (Epoche 2 am größten), Sparmodus „alles“ 3,5–4,2 MB.
- Texturen nur CC0 (Poly Haven, ambientCG), Quelle je Datei in `docs/KARTE-STIL.md` („Grundlage 6.5“). Keine neuen npm-Pakete.
- Service-Worker-Cache auf `zeitalter-v4`, damit die alten 1024-px-Modelle vom Handy verschwinden.
- Szenario `karte`: früh, mittel (Eisenzeit), spät je bei Tag, Dämmerung und Nacht, dazu „alles“ normal und sparsam, mit Messwerten.
- **Sim (12 h):** unverändert (Engine nicht berührt): Stillstand erste 30 min 1:15, danach 0 s; längste Lücke ohne Neuigkeit 2:00 wie in Phase 9; zwei Bots ab E4 ohne Stillstand. Tests 483/483, Build OK, Fotos 360 px hell/dunkel ohne Konsolenfehler.

**Offen:**
- Einstellung „Sparmodus“ in der Oberfläche (Claude, später); heute nur automatisch oder per `?spar=1`.
- Phase 6.6: Mauern/Türme im neuen Look (bisher nur Materialien), Effekte (Mühlenflügel, Feuerball, Höllentor, Rauch), Gebäude am Wasser.
- Die alte Probe `public/models/real/` (4,8 MB, Quaternius) wird nicht mehr geladen und kann weg; die Vergleichsstile `?stil=diorama|atlas|aquarell` gibt es noch.
- Platz `s_carpentry` (Knoten `joiner`) findet sein Modell `carpentry.glb` über einen Rückfall auf die Platz-ID; `kiModelId` könnte das sauber regeln.
- Im Stand „alles“ bleiben in der Stadt-Ansicht bis 1,4 Mio Dreiecke (volle Modelle bewusst für die Qualität); auf schwachen Handys greift der Sparmodus.

### Bitte auf dem Handy testen (0.14.4)
1. Karte öffnen: Wirkt sie jetzt realistisch (Gras, Wege, Fluss, Wald) und passt sie zu den Gebäuden?
2. Abends/nachts öffnen: Stimmen Dämmerung und Nacht zur Uhrzeit, sind Lagerfeuer und Fenster zu sehen, ist es hell genug?
3. Zwischen Kern, Stadt und Ring wechseln und zoomen: Sehen die Gebäude in Kern und Stadt scharf aus? Fällt der Wechsel auf die vereinfachten Modelle im Hintergrund auf?
4. Läuft die Karte flüssig, wird das Handy warm? Zum Vergleich `karte.html?spar=1`.
5. Wie lange dauert das erste Öffnen der Karte, und wie lange stehen Platzhalter, bis die Gebäude da sind?
6. Fluss: Sieht das Wasser echt aus, passt das Ufer?
7. Wald fällen lassen: Werden Stümpfe sichtbar, schrumpft der Wald?
8. Ohne Netz (Flugmodus) noch einmal öffnen: Kommen die schon geladenen Gebäude aus dem Speicher?

## Runde 3 – Phase 6.6, Schritt 1: Probe „Gebäude im Code“ (Gemini baut, Claude prüft) ✅ (0.14.5, Spielstand bleibt v31)

**Fertig:**
- Entscheidung des Spielers (17.12.): Gebäude baut Gemini im Code statt der KI-Modelle (TRELLIS). Probe mit 4 Gebäuden aus verschiedenen Epochen: Holzfällerplatz (E1), Schmiede (E4), Dom (E6), Rechenzentrum (E9).
- Baukasten `src/map3d/bau/` (`kit.ts` ~40 parametrische Bauteile: Dächer mit Überstand/Sparrenköpfen, Fachwerk, Fenster mit Laibung und Kreuz, Türen, Schornstein/Esse, Kuppel, Glasfassade, Requisiten; `materials.ts`, `buildings.ts`, `index.ts`). Nur bei `karte.html?bau=1`; ohne Parameter bleibt die Karte wie in 0.14.4 (Zeichenaufrufe/Dreiecke gleich).
- Texturen `public/models/bau/` (1024 px WebP, 4,5 MB): 12 CC0-Sets (Poly Haven, ambientCG), 1 nahtlose Textur „KI-erzeugt (Nano Banana)“ (Server-Glasfassade); Quellen in `docs/KARTE-STIL.md` („Gebäude im Code (6.6)“).
- Nano-Banana-Vorlage je Gebäude, Code-Gebäude in 2 Runden daran angeglichen. Vergleichsbilder (Vorlage | Probe | KI-Modell) in `docs/probe-bau/`.
- Antialiasing jetzt auch im Sparmodus. Karten-Leiste folgt einer fest eingestellten Farbwahl (hell/dunkel/System); Standard „Nach Tageszeit“ unverändert.
- Szenario `karte-bau` in `scripts/shots.ts` (Nahaufnahmen Tag/Nacht, hell/dunkel, KI-Vergleich, ganze Karte).
- Messung (Epoche 9, mit `?bau=1`): +15 bis +28 Zeichenaufrufe gegenüber nur KI; je Gebäude 5–19k Dreiecke. Tests 483/483, Build OK, Engine nicht berührt (Sim unverändert).

**Offen:**
- Der Spieler wählt nach der Probe; erst dann die übrigen 211 Gebäude. Geminis Schätzung: +45–55 Bauteile, +10–14 Material-Sets (alle Texturen zusammen ~9–11 MB), 8–10 Bau-Durchläufe nach Epochen à 1,5–2,5 h; Tiere/Statuen und Effekte der Epoche 10 sind die schwierigsten Teile.
- Holzfällerplatz wirkt noch dunkel und flach gegenüber der Vorlage; Erdhof und Dom-Sockel laufen über Sonderfälle in `updateSplatMask` (beim Ausbau allgemein regeln).
- Rechenzentrum ist bei `?bau=1` ab Epoche 9 immer zu sehen (geplanter Platz, nur für die Probe).

### Bitte auf dem Handy testen (0.14.5)
1. `karte.html?bau=1` öffnen und zu Holzfällerplatz, Schmiede, Dom, Rechenzentrum zoomen (soweit gebaut): Gefällt der Stil? Trägt er von der Urzeit bis in die Zukunft?
2. Dieselbe Karte ohne `?bau=1`: Sind die Probe-Gebäude besser als die KI-Modelle?
3. Ganz nah heranzoomen: Wirken Dächer, Fenster, Balken scharf und detailreich?
4. Abends/nachts: Leuchten die Esse der Schmiede, die Dom-Fenster, die LEDs am Rechenzentrum?
5. Ruckelt die Karte mit `?bau=1` mehr als ohne?
6. `?spar=1`: Sind die Kanten jetzt glatter, läuft es weiter flüssig?
7. Vergleichsbilder in `docs/probe-bau/` ansehen: Soll so für alle 215 Gebäude gebaut werden?

## Runde 3 – Phase 6.6, Probe nachgebessert: Dom (Gemini baut, Claude prüft) ✅ (0.14.6, Spielstand bleibt v31)

**Fertig:**
- Nur der Dom (`r_dome`) wurde nach dem Wunsch des Spielers neu gebaut (3 Vergleichsrunden mit der Vorlage). Holzfällerplatz, Schmiede und Rechenzentrum sind pixelgleich geblieben.
- Längeres lateinisches Kreuz (Langhaus, Querhaus, Apsiden) mit eigenen Satteldächern, Kehlen, Giebeln, Traufgesims und Ziegeltextur. Säulenportikus mit Giebel, Rosette, zwei Glockentürmchen, Pilaster und Gesimse, tiefe Rundbogenfenster, Sockel. Hoher Tambour mit gepaarten Säulen, schlanke Kuppel mit 16 Rippen und Patina-Textur, Laterne mit Kreuz. Platz aus Steinplatten mit Freitreppe.
- Neue Bauteile in `kit.ts`, auch für Kathedrale, Tempel und Rathaus: `cornice`, `pilasterRow`, `deepArchedWindow`, `portico`, `drum`, `dome`, `slopedRoofSlab`, `crossGableRoof`, `hipEnd`, `renaissanceTurret`.
- Texturen: `ashlar`, `plaza` (ambientCG, CC0) und `terracotta_light` (Poly Haven, CC0) sind neu. `copper` ist jetzt eine selbst erzeugte Patina. Zusammen +1,4 MB, nur bei `?bau=1`.
- Der Dom hat 27,4k Dreiecke (vorher 18,6k). Ring-Ansicht mit `?bau=1`: +3 Zeichenaufrufe. Ohne `?bau=1` ist alles gleich geblieben und es gibt keine Konsolenfehler.

**Offen:** Die Kuppel ist noch etwas gleichmäßig türkis, die Vorlage hat mehr Verlauf. Der Platz ist kleiner als in der Vorlage, weil er in die Platzgröße passen muss.

### Bitte auf dem Handy testen (0.14.6)
1. `karte.html?bau=1` öffnen, zum Dom zoomen und von allen Seiten drehen: Schließen die Dächer sauber an?
2. Kuppel nah ansehen: Rippen, Patina, Laterne mit Kreuz, Tambour mit Fenstern.
3. Vorderseite: Portikus, Rosette, Glockentürmchen, Treppe und Platz.
4. Am Abend oder in der Nacht: Leuchten die Fenster im Tambour und im Kirchenschiff?
5. Läuft die Karte mit `?bau=1` noch flüssig?
6. `docs/probe-bau/vergleich-dom.png`: Ist der Dom jetzt nah genug an der Vorlage?

## Runde 3 – Phase 6.5.5: Platz nach Gebäudegröße ✅ (0.14.7, Spielstand bleibt v31)

**Fertig:**
- Jeder Platz hat den Fußabdruck seines Gebäudes, im Verhältnis wie in echt: Brunnen 2 m, Hütten und Schmieden 3,5–4,5 m, Mühlen und Lager 5–6,5 m, Tempel und Hochofen 7–8 m, Fabriken 9–10 m, Wunder 14 m, Zonen 6–10 m (Radius). Vorher hatten fast alle Plätze 3,2–3,5 m (Kern/Stadt) bzw. 8 m (Ring).
- `scripts/karte-plaetze.ts` hat die Lage einmal neu berechnet: Ringe, Sektoren, Reihenfolge und IDs blieben, die Plätze liegen in Reihen von innen nach außen mit mindestens 2 m Abstand. Die Karte wächst dadurch: Kern 26 → 68 m, Stadt bis 160 m, Ring bis 265 m (vorher 112 m).
- Mauern, Turmreihen, Fluss, Wald (bis 480 Bäume), Berge, Straßen, Laternen, Gelände, Licht, Schatten, Himmel, Nebel und die drei Kamera-Ansichten ziehen über die Ringmaße aus `map.ts` mit.
- Werft, Fischer und Schilfsammler stehen jetzt direkt am Ufer, die Wasserräder in der Flussmitte.
- Nach dem ersten Blick des Spielers: Die Gebäude verteilen sich über die ganze Wiese ihres Sektors statt sich innen zu drängen; Gotteshäuser (Schrein, Tempel, Kloster, Dom, Kathedrale …) haben 2–8 m freien Platz rundum.
- Tore: Die Kernmauer hat 4 Tore mit Straßen bis zum Hauptgebäude, Stadt- und Ringmauer an jeder der 8 Straßen ein Tor. Kein Turm steht mehr im Tor; die Türme stehen links und rechts daneben (Stadtmauer: an den Diagonal-Toren nur einer, weil sie 12 Türme hat).
- Kampf unverändert: Mauer- und Turmreihen rechnen weiter mit 25/56/106 m (`balance.fort.rowRadius`); die Karte zeigt die Gegner an der sichtbaren Mauer.
- `docs/KARTE.md` neu erzeugt; Test „IDs sind stabil“ hält die neue Lage fest, neuer Test für Tore und Türme. Alle 484 Tests grün, Build läuft. Ladezeit der Karte wie vorher (Bodenmaske bleibt 1024 px).

**Offen:** Mühlbach und Mühlen am Wasser (6.6 Punkt 5) baut Gemini in 6.6. Die alten Stil-Proben `?stil=…` sind nicht angepasst. Die KI-Modelle und die Probe-Gebäude werden auf ihren neuen Platz skaliert; der Dom ist dadurch deutlich größer.

### Bitte auf dem Handy testen (0.14.7)
1. Karte öffnen: Stimmen die Größen? Brunnen klein, Mühle mittel, Dom und Kathedrale riesig.
2. Kern, Stadt, Ring durchtippen: Passt der Ausschnitt jeder Ansicht?
3. Ganz herauszoomen: Reicht die Entfernung, um die ganze Karte zu sehen?
4. Läuft die Karte so flüssig wie vorher, und lädt sie ähnlich schnell?
5. Am Fluss: Stehen Fischer, Schilf und Werft am Ufer, drehen die Wasserräder im Wasser?
6. Eine Welle starten: Laufen die Gegner auf die richtige Mauer zu?
7. Tore: Hat die Kernmauer 4 Tore mit je einem Turm links und rechts, und steht in keinem Tor ein Turm?
8. Stehen Dom, Kathedrale, Tempel und Kloster frei mit Platz drumherum?
9. Mit `?bau=1`: Dom, Schmiede, Holzfäller und Rechenzentrum in ihrer neuen Größe.

## Runde 3 – Phase 6.6: Dom für seinen neuen Platz ✅ (0.14.8, nur `?bau=1`, Spielstand bleibt v31)

**Fertig (Gemini gebaut, Claude geprüft):**
- Der Dom füllt seinen Fußabdruck (Ø 28 m) mit echten Proportionen: langes lateinisches Kreuz, hoher Tambour mit gepaarten Säulen, hohe Kupferkuppel mit Rippen, Laterne und Kreuz, Säulenportikus, Rosette, zwei offene Glockentürme vorn, drei Apsiden.
- Domplatz im freien Ring (bis `size + free` = 22 m, geprüft 21,7 m): Terrasse mit Brüstung, breite Freitreppe zur Stadtmitte, 6 Laternen, 8 Poller, 2 Brunnen.
- `buildBauSlot` skaliert Gebäude und Vorplatz getrennt (`buildPlaza` in der Spec), damit der Platz das Gebäude nicht verkleinert. Neue Kit-Teile: `plazaSlab`, `plazaParapet`, `plazaPier`, `grandStairs`, `plazaLantern`, `plazaBollard`, `plazaFountain`, `volute`.
- Das Gelände wird jetzt unter `size + free` geglättet (alle Plätze), nicht nur unter `size`.
- Dom 36.900 Dreiecke (vorher 27.400), Karte Ring +1 Zeichenaufruf, keine neuen Texturen. Holzfäller, Schmiede, Rechenzentrum unverändert. Vergleich: `docs/probe-bau/vergleich-dom.png`.

**Offen:** Der Platz liegt nur vor und neben dem Portal, nicht rundum. Auf der Kuppel sitzen kleine Lukarnen, die von weitem wie Punkte wirken.

### Bitte auf dem Handy testen (0.14.8)
1. `karte.html?bau=1`, zum Dom (Ring, Eisen-Sektor): Wirkt er groß und lang gestreckt wie die Vorlage?
2. Zeigen Portal und Treppe zur Stadtmitte?
3. Ragt der Platz in nichts anderes hinein (Mauer, Nachbarn)?
4. Nachts: Leuchten Fenster, Laterne und Platzlaternen?
5. Läuft die Karte mit `?bau=1` so flüssig wie vorher?

## Runde 3 – Phase 6.6: Hauptgebäude in 6 Stufen ✅ (0.14.9, nur `?bau=1`, Spielstand bleibt v31)

**Fertig (Gemini gebaut, Claude geprüft):**
- `k_hall` im Code-Baukasten, Stufe = Epoche (`tier` wird jetzt an `buildBauSlot`/`measureBauSlot` durchgereicht; Stufe 7–10 zeigen vorerst Stufe 6). Alles innerhalb 9 m Radius, Hauptportal nach Süden (180°), Nebeneingänge zu 0°/90°/270°.
- Stufen: 1 Häuptlings-Langhaus mit Fellvorhang, Steinring-Feuer, Totems · 2 Lehm-Langhaus mit Strohdach, Vorratsgruben, Hofzaun · 3 Herrenhaus auf Steinsockel, Holzsäulen-Vorhalle, Bronzebeschläge, Palisade mit Torhaus · 4 Säulenhalle mit Giebel, Ziegeldach, Statuen, Feuerschalen, Pflaster-Vorplatz · 5 Pfalz mit Bergfried, Saalbau, Wehrgang, Wappenbannern · 6 Palazzo mit Arkadenhof, Uhrturm mit Laterne, Pilastern, Balkon.
- Neue Kit-Teile (`kit.ts`): `longhouse`, `totemPole`, `firePit`, `brazier`, `storagePit`, `wickerFence`, `palisadeSegment`, `palisadeGatehouse`, `statuePedestal`, `keepTower`, `battlementWalkway`, `gatehouse`, `arcadeRow`, `balcony`, `clockTowerCrown`, `bannerPole`. Neue Effekte (`effekte.ts`): gebündelte Feuer und Banner, Turmuhr nach Kartenzeit (Instanzen).
- Stufe 6: 11 Meshes / 27.600 Dreiecke; Karte `?bau=1` +8 Zeichenaufrufe (Kern 84, Stadt 92, Ring 108); keine neuen Texturen. Holzfäller, Schmiede, Dom, Rechenzentrum unverändert.
- Vergleich je Stufe (Vorlage | KI-Modell | Ergebnis): `docs/probe-bau/vergleich-halle-1.png` … `-6.png`.

**Nachtrag 0.14.10:** Vorlage 6 nachgeholt, Stufe 6 daran angeglichen (Walmdach rundum, weiter Arkadenhof mit Brunnen, Loggia, Glockengeschoss über der Uhr; 11 Meshes / 36.100 Dreiecke, Zeichenaufrufe unverändert). Vergleich: `docs/probe-bau/vergleich-halle-6.png`.

**Offen:** Stufe 1 wirkt im großen Erdhof eher klein. Das KI-Modell `hall.glb` gibt es nur in einer Stufe.

### Bitte auf dem Handy testen (0.14.9)
1. `karte.html?bau=1`: Steht das Hauptgebäude passend zu deiner Epoche in der Mitte?
2. Sieht es von allen vier Straßen aus gut aus (Hauptportal Süden, Nebeneingänge)?
3. Erkennt man beim Aufstieg die vorige Stufe im neuen Gebäude wieder?
4. Wehen die Banner, flackern die Feuer? Ab Renaissance: zeigt die Turmuhr die richtige Zeit?
5. Nachts: leuchten Fenster, Eingänge und Feuer warm?
6. Läuft die Karte mit `?bau=1` noch flüssig?

## Runde 3 – Phase 6.6: Gotische Kathedrale, Stufe 1 ✅ (0.14.11, nur `?bau=1`, Spielstand bleibt v31)

**Fertig (Gemini gebaut in drei Abschnitten A/B/C, Claude nach jedem geprüft):**
- `r_cathedral` im Code-Baukasten: langes Kreuz (Langhaus, Querhaus, Chor mit Kapellenkranz), Westfassade mit zwei Türmen und Maßwerkhelmen (Spitze ca. 2× Firsthöhe), drei Spitzbogenportale mit Figurengewände, Rosette, Königsgalerie, Dachreiter über der Vierung, Schieferdach.
- Strebewerk mit Fialen, Kreuzblumen, offenen Strebebögen und Wasserspeiern; Lanzettfenster mit Maßwerk, nachts farbiges Buntglas. Kalkstein, Schiefer und Buntglas prozedural (0 KB Download).
- Kathedralplatz im freien Ring (bis 21,7 m ≤ 22 m): Steinplatten, Freitreppe, 4 Laternen, Marktkreuz. Glocken schwingen ab und zu, tagsüber kreisen Tauben (Instanzen).
- Stufe nach Epoche: Stufe 1 ab E5 (auch bei E ≥ 7 vorerst Stufe 1); Teile getrennt, damit Stufe 2 (11.5) und Stufe 3 (13.5) aufsetzen können.
- Neue Kit-Teile: `pinnacle`, `pointedArch`, `pointedPortal`, `gothicRoseWindow`, `kingGallery`, `gothicBalustrade`, `tracerySpire`, `fleche`, `chevet`, `gothicMarketCross`, Glocke; Effekte: Glockenschwingen, kreisende Tauben.
- 17 Meshes / 39.100 Dreiecke; Karte `?bau=1` Kern 86, Stadt 96, Ring 112 (+2); andere Gebäude unverändert. Vergleich: `docs/probe-bau/vergleich-kathedrale.png`.

**Offen:** Stufe 2 (E7) und Stufe 3 (E10) kommen in 11.5 bzw. 13.5.

### Bitte auf dem Handy testen (0.14.11)
1. `karte.html?bau=1` ab Mittelalter mit gebauter Kathedrale (Ring, Erz-Sektor): Wirkt sie lang, hoch und schlank wie eine echte Kathedrale?
2. Zeigen Hauptportal und Treppe zur Stadtmitte?
3. Nachts: Leuchten die Fenster bunt?
4. Schwingen ab und zu die Glocken, kreisen tagsüber Tauben?
5. Ragt der Platz in nichts hinein (Mauer, Nachbarn, Straße)?
6. Läuft die Karte noch flüssig?

## Spielerwunsch: Hauptgebäude und Kathedrale breiter ✅ (0.14.12, nur `?bau=1`, Spielstand bleibt v31)

**Fertig (Claude):**
- Hauptgebäude: Platz `k_hall` 9 → 12 m. Stufe 5 (Pfalz) und 6 (Palazzo) nutzen die volle Fläche, die Höhe bleibt gleich. Palazzo 15,8 × 15,8 m statt 12,2 m, Arkadenhof mit 7 statt 5 Bögen, 5 statt 3 Fensterachsen je Seite der Fassaden. Die Pfalz hat eine weitere Ringmauer und einen breiteren Saalbau. Stufe 1–4 bleiben wie bisher (~9 m), der Hauptplatz drumherum wächst mit.
- Kathedrale: Platz `r_cathedral` 14 → 15 m (`free` 8 bleibt). Langhaus, Seitenschiffe, Querhaus, Westfassade und Türme ≈ 30 % breiter, Länge und Höhe gleich; Terrasse und Vorplatz wachsen mit (`CATHEDRAL_DIMS`).
- Lagerfeuer und Ahnenfeuer bleiben auf ihren Plätzen (Abstand reicht, `tests/map.test.ts` grün). Vergleich: `docs/probe-bau/vergleich-breiter.png`.

### Bitte auf dem Handy testen (0.14.12)
1. `karte.html?bau=1` im Mittelalter: Wirkt die Pfalz breiter, ohne höher zu sein?
2. Renaissance: Kommt der Palazzo der Vorlage näher (lange Fassaden, weiter Hof)?
3. Steht nichts im Hauptgebäude (Lagerfeuer, Ahnenfeuer, Straßen)?
4. Kathedrale von der Seite: Wirkt sie nicht mehr zusammengedrückt?
5. Läuft die Karte noch flüssig?

## Phase 6.6 – Gebäude der Epochen 1–6 (ab 0.14.13, nur `?bau=1`, Spielstand bleibt v31)

**Umstellung am 22.12.2026 (Spieler): Claude baut ab jetzt alle Gebäude, auch Geminis fertige noch einmal.** Reihenfolge, Gruppen, Qualität und Stand: `docs/GEBAEUDE-BAU.md`. Die 14 Gemini-Läufe enden nach Lauf 2, die Nachbesserung „1+2 nach“ entfällt. **Nächster Schritt:** die Urzeit-Gebäude aus Lauf 1 und 2 neu (Gruppen 1.1–1.5); 1.1 (0.14.27), 1.2 (0.14.28), 1.3 (0.14.29), 1.4 (0.14.30) und 1.5 (0.14.32) sind fertig, weiter mit 1.6. **Schalter seit 0.14.25:** Einstellungen → „Gebäude auf der Karte: Neu (Probe)“ (`newBuildings`, `wantsNewBuildings` in `src/map3d/link.ts`), weil die App auf dem Startbildschirm kein `?bau=1` kennt; `?bau=0/1` geht vor. Handy-Test: Töpferei und Holzturm (der Spieler ist in der Jungsteinzeit).

Bisher von Gemini gebaut (Claude hat geprüft), wird ersetzt; Vergleichsbilder `docs/probe-bau/lauf-<n>.png`:

- **Lauf 1 ✅ (0.14.13) E1 Kern und Militär:** Lagerfeuer, Wohnhaus (Fellkuppel), Rathaus (Schilfdach-Versammlungshaus), Kaserne (zwei Fell-Langhütten, Palisade, Speergestelle), Schießhaus (Wurfunterstand, Strohziele), Lager der Krieger (drei Tipis). Neue Gebäude in `src/map3d/bau/e1.ts`, Urzeit-Bauteile in `kit.ts`, Effekte `addCampfireFlames`, `addFireSparks`, `addRisingSmoke`; Lager bekommen im `?bau=1`-Pfad ihre Waren davor. Fotos: `LAUF=<n> npx tsx scripts/shots.ts .tmp/probe-bau karte-bau`. 1 Korrekturrunde (firePit-Standard, Feuerlicht, Flammenkegel). Je Gebäude 3–6 k Dreiecke.
- **Lauf 2 ✅ (0.14.14) E1 Lager und Rohstoffe:** Werkzeuglager, Holzlager, Vorratsgrube, Steinlager, Schilflager, Waffenkammer, Werkplatz, Jagdgrund, Sammelplatz, Steinsammler, Schilfsammler (alle in `e1.ts`, 1,5–5,7 k Dreiecke). Lager lassen vorn Platz für die Waren. Ein Abbruch (Gemini-Kontingent), danach ab Stand fortgesetzt; keine Korrekturrunde nötig.
- **Windmühle ✅ (0.14.15, von Claude gebaut, außerhalb der Läufe):** `s_windmill` in `src/map3d/bau/windmuehle.ts`. Qualität vom Spieler freigegeben (22.12.) und Maßstab für Nahansichten. Zwei Detailstufen über `src/map3d/bau/detail.ts` (`DetailModel`): fern rund 16 k, nah rund 86 k Dreiecke, Umschalten bei etwa 70–75 m; die volle Fassung entsteht erst beim ersten Heranzoomen. Offen: Waldbäume verdecken auf der Karte den Mühlenfuß; auf einem echten Handy noch nicht gemessen.
- **Ladezeit (0.14.26):** Der Spieler meldete längeres Laden mit den neuen Gebäuden (Übergang nah/fern ist flüssig). Ursache: drei volle Aufbauten, je mit neu gezeichneter Boden-Maske, und das Warten auf alle alten Baukasten-Texturen (6 MB). Jetzt höchstens zwei Aufbauten, Boden-Maske nur bei Änderung (`splatKey`), Texturen späterer Epochen im Hintergrund (`pbrFrom`). Messung am Rechner (Epoche 2, ohne Grafikkarte): Aufbau zusammen 4,0 → 1,6 s, Karte fertig nach 17,1 → 14,3 s (der Rest ist hier vor allem Shader-Übersetzen ohne Grafikkarte, auf dem Handy vermutlich deutlich kürzer). **Bitte auf dem Handy testen:** Öffnet die Karte mit „Neu (Probe)“ spürbar schneller?
- **Bekannt:** Zeichenaufrufe der Karte steigen je Gebäude um 3–7 (E1 mit 19 Gebäuden: Kern 37 → 87, Ring 61 → 97); bei den späteren Läufen im Auge behalten, ggf. gleiche Materialien über Gebäude hinweg zusammenfassen. Steinsammler und Holzlager liegen etwas weiter von der Vorlage weg (Haufen wirken klumpig, Holzstapel hell).

### Bitte auf dem Handy testen (Lauf 1)
1. `karte.html?bau=1` in der Urzeit: Passen Lagerfeuer, Wohnhaus, Rathaus, Kaserne, Schießhaus und Kriegerlager zum Holzfällerplatz und zum Hauptgebäude?
2. Flackern die Feuer lebendig, ohne nachts alles orange zu färben?
3. Zeigen die Eingänge zur Stadtmitte?
4. Läuft die Karte noch flüssig?

### Bitte auf dem Handy testen (Lauf 2)
1. Urzeit mit `?bau=1`: Erkennt man jedes Lager an seiner Bauart (Werkzeug, Holz, Stein, Schilf, Waffen)?
2. Stehen die Waren der Lager vor dem Eingang und verdecken nichts Wichtiges?
3. Jagdgrund, Sammelplatz, Steinsammler, Schilfsammler: Füllen sie ihren Platz im Ring gut aus?
4. Läuft die Karte im Ring noch flüssig?

## Offen / Ideen für später
- Wellen: Der Bot hängt ohne Prestige lange um Welle 19 (2–5 h) und erreicht nach 20 h etwa Welle 59; der Gegnerschaden (×1,15/Welle) überholt die Mauer schnell. Spielbar, aber für echte Spieler beobachten.
- Bronzezeit: Kupfer, Zinn, Federn und Wolle liegen oft (etwa 40–65 % der Zeit) am Lagerlimit.
- Zeitalter 7–9 nur grob durchsimuliert; Inhalte dort bewusst schlicht.
- Bot ist gierig und kauft Militär erst spät; echte Spieler können das anders gewichten.

## Bekannte Probleme
- ~~Phase 4b: Stillstände von 5–33 min in der Bronzezeit~~ – erledigt mit Phase 4c (Bewohner-Stoff flacher, Weberei schneller): über 24 h höchstens 2:30. Bronze bleibt der Engpass der Bronzezeit (60 % der Zeit fast leer).
- ~~Phase 4b: Ziel „erste Platten nach etwa 15 min“ und „Förster L5 nach 25–60 min“ verfehlt~~ – erledigt: Seit 04.12.2026 gibt es keine Zielzeiten mehr (UMBAU-PLAN Abschnitt 2).
- Langes Balancing nach Phase 1: Die Abstände zwischen den späten Zeitaltern wachsen nicht gleichmäßig. Z5 → Z6 dauert nur etwa 40 min, Z6 → Z7 fast 20 h mit Plateau, weil Eisen, Münzen, Nahrung (früher Brot) und Stahl knapp sind. Mit Phase 10 sind die E5/E6-Ketten da; Eisen bleibt der Engpass (siehe Phase 10 › Bekannt), Feinabstimmung offen.
- Bronzezeit: Bronze und Bretter sind beim gierigen Bot mehr als die Hälfte der Zeit fast leer und blockieren Käufe (Bronze 60 %, Bretter 54 %). Vor Phase 2: Bronze 52 %, Quader 50 %. Ein Versuch (Schmelze mit Steinen statt Quadern) machte es schlechter und wurde zurückgenommen. Gehört zum Balancing in Phase 10.
- Bronzezeit nach Phase 2b: Stämme und Nahrung lagen beim gierigen Bot 75 % der Zeit am Lagerlimit (nach Phase 2c: 62 % bzw. 67 %), Bretter fehlen 70 % der Zeit. Das teurere Sägewerk (Level 2 braucht Stämme + Steine) wird später gelevelt, deshalb stauen sich die Stämme. Gehört zum Balancing in Phase 10, eventuell auch zu den Seilen in Phase 3.

### Bitte auf dem Handy testen (Windmühle)
1. Epoche 5 mit `?bau=1`, Windmühle gebaut: Sieht sie von nah so aus wie in der 3D-Ansicht?
2. Fällt das Umschalten beim Heran- und Wegzoomen auf?
3. Ruckelt es kurz beim ersten Heranzoomen?
4. Drehen sich die Flügel gleichmäßig weiter?
5. Leuchten nachts Fenster und Laterne?

- **Sternwarte ✅ (0.14.16, von Claude gebaut, außerhalb der Läufe):** `k_observatory` in `src/map3d/bau/sternwarte.ts`. Vom Spieler freigegeben (22.12.). Fern rund 23 k, nah rund 142 k Dreiecke. Der Knoten `observatory` fehlt im Spiel noch: Mit `?bau=1` zeigt die Karte geplante Gebäude mit Code-Modell ab ihrer Epoche. Offen: auf einem echten Handy noch nicht gemessen.
- **Lokwerk ✅ (0.14.17, von Claude gebaut, außerhalb der Läufe):** `r_locoworks` in `src/map3d/bau/lokwerk.ts`, vom Spieler freigegeben (22.12.). **In Karten-Phase 11.5 übernehmen, nicht neu bauen**; mit `?bau=1` zeigt die Karte es wie die Sternwarte ab seiner Epoche, auch solange der Knoten `locoworks` fehlt. Fern rund 18 k, nah rund 174 k Dreiecke (doppelt so viel wie die Windmühle). Offen: auf einem echten Handy noch nicht gemessen, geht erst mit Epoche 7.
- **Holzturm ✅ (0.14.18, von Claude gebaut, außerhalb der Läufe):** `tw_wood` Stufe 1 in `src/map3d/bau/holzturm.ts`. **Beim Bau der Türme auslassen.** Türme laufen in `main.ts` über `layout.towers` (Abzweig `bauTower`), nicht über `buildBauSlot`. Fern rund 2,3 k Dreiecke (bis zu 36 Türme), nah rund 176 k, Umschalten bei 55 m. Offen: **Palisadenwall ist viel dunkler als der Turm und soll beim Bau der Mauern heller werden** (Spieler, 22.12., siehe `UMBAU-PLAN.md` Phase 6.6 Punkt 4); höhere Stufen des Holzturms zeigen noch das alte Modell; auf einem echten Handy noch nicht gemessen.

### Bitte auf dem Handy testen (Sternwarte)
1. Epoche 6 mit `?bau=1`: Steht die Sternwarte im Kern, auch ohne dass du sie gebaut hast?
2. Sieht sie von nah so aus wie in der 3D-Ansicht?
3. Ruckelt es beim ersten Heranzoomen?
4. Dreht sich die Kuppel ruhig, auch beim Umschalten zwischen nah und fern?
5. Leuchten nachts Fenster und Laternen?

- **Fusionsreaktor ✅ (0.14.19, von Claude gebaut, außerhalb der Läufe):** `r_fusion` in `src/map3d/bau/fusionsreaktor.ts`. **In Karten-Phase 12.5 übernehmen, nicht neu bauen.** Vom Spieler freigegeben (22.12.). Fern rund 30 k, nah rund 208 k Dreiecke. Steht auf der Karte, sobald der Knoten `fusion` gebaut ist (Epoche 9). Offen: auf einem echten Handy noch nicht gemessen.

### Bitte auf dem Handy testen (Fusionsreaktor, in der 3D-Ansicht, auf der Karte erst mit Epoche 9)
1. Läuft das Drehen und Heranzoomen flüssig?
2. Bewegt sich der Plasmaring, ohne zu flackern?
3. Kann man durch die Glastüren ins Foyer und durch die Fenster in die Leitwarte sehen?
4. Drehen sich hinten die drei Lüfter?
5. Leuchten nachts Plasma und Lichtlinien?

- **Kraftwerk ✅ (0.14.24, von Claude gebaut, außerhalb der Läufe):** `r_powerplant` in `src/map3d/bau/kraftwerk.ts`. Vom Spieler freigegeben (22.12.). Auf seinen Wunsch mehr Fläche bei gleicher Höhe: Platz 10 → 15,5 m, Lage unverändert. Steht mit `?bau=1` ab Epoche 8 auf seinem Platz, im normalen Spiel also erst, wenn Epoche 8 erreichbar ist (Phase 11); bis dahin nichts auf dem Handy zu testen. Fern rund 30 k, nah rund 230 k Dreiecke, Umschaltung bei 95 m. Offen: auf einem echten Handy noch nicht gemessen.
- **Manaquelle ✅ (0.14.23, von Claude gebaut, außerhalb der Läufe):** `r_mana` in `src/map3d/bau/manaquelle.ts`, Effekte (Mana-Wasser, Kristalle, Nebel, Lichtteilchen) wiederverwendbar in `src/map3d/bau/mystik.ts`. Vom Spieler freigegeben (22.12.). Steht mit `?bau=1` ab Epoche 10 auf ihrem Platz, im normalen Spiel also erst, wenn Epoche 10 erreichbar ist (Phase 13); bis dahin nichts auf dem Handy zu testen. Fern rund 19 k, nah rund 133 k Dreiecke. Offen: auf einem echten Handy noch nicht gemessen; Blitze, Portale, Wolken und Lichtstrahlen aus Prompt 10 fehlen in `mystik.ts` noch.
- **Tempel ✅ (0.14.21, von Claude gebaut, außerhalb der Läufe):** `k_temple` in `src/map3d/bau/tempel.ts`, Tempelhof im freien Ring. Vom Spieler freigegeben (22.12.). Fern rund 23 k, nah rund 260 k Dreiecke. Offen: auf einem echten Handy noch nicht gemessen; Schrein und Priesterhaus sind noch nicht neu gebaut.

### Bitte auf dem Handy testen (Tempel)
1. Epoche 4 mit `?bau=1`, Tempel gebaut: Sieht er von nah so aus wie in der 3D-Ansicht?
2. Ruckelt es beim ersten Heranzoomen?
3. Fällt der Wechsel zwischen einfacher und voller Fassung auf?
4. Sieht man durch das offene Tor die goldene Göttin?
5. Brennen Altar und Feuerschalen, und leuchtet nachts der Kultraum?

### Bitte auf dem Handy testen (Holzturm)
1. Urzeit mit `?bau=1`, Turm in der Kernmauer gebaut: Sieht er von nah so aus wie in der 3D-Ansicht?
2. Ruckelt es beim ersten Heranzoomen oder mit mehreren Türmen im Bild?
3. Fällt das Umschalten zwischen nah und fern auf?
4. Lässt sich der Turm weiter antippen?
5. Weht ab Level 5 der Wimpel an der Dachspitze?

- **Bibliothek ✅ (0.14.20, von Claude gebaut, außerhalb der Läufe):** `k_library` in `src/map3d/bau/bibliothek.ts`. Vom Spieler freigegeben (22.12.). Fern rund 20 k, nah rund 113 k Dreiecke, Umschaltung bei 60 m. Offen: auf einem echten Handy noch nicht gemessen.

### Bitte auf dem Handy testen (Bibliothek)
1. Epoche 3 mit `?bau=1` und gebauter Bibliothek: Steht sie im Kern, mit den Säulen zum Hauptgebäude?
2. Sieht sie von nah so aus wie in der 3D-Ansicht?
3. Ruckelt es beim ersten Heranzoomen?
4. Wehen die beiden Wimpel ruhig, auch beim Umschalten zwischen nah und fern?
5. Leuchten nachts Fenster und Feuerbecken?

- **Töpferei ✅ (0.14.22, von Claude gebaut, außerhalb der Läufe):** `s_pottery` in `src/map3d/bau/toepferei.ts`. Vom Spieler freigegeben (22.12.). Fern unter 16 k, nah rund 148 k Dreiecke, Umschaltung bei 60 m. Dazu bleiben alle Bauplätze eine Gitterzelle weiter eben (`flat` in `grund.ts`), weil das Gras sonst bis zu 26 cm über den Rand der Höfe zog. Offen: auf einem echten Handy noch nicht gemessen.

### Bitte auf dem Handy testen (Töpferei)
1. Epoche 2 mit `?bau=1` und gebauter Töpferei: Sieht sie von nah so aus wie in der 3D-Ansicht?
2. Ruckelt es beim ersten Heranzoomen?
3. Fällt der Wechsel zwischen einfacher und voller Fassung auf?
4. Dreht sich die Töpferscheibe, und steigt Rauch aus dem Ofen?
5. Leuchtet nachts das Feuer im Ofen?
6. Liegt auch bei den anderen Gebäuden der Erdboden frei, ohne Gras darüber?

- **Lagerfeuer, Wohnhaus und Rathaus der Urzeit ✅ (0.14.27, Gruppe 1.1):** `k_fire`, `k_house1`, `k_townhall` in `lagerfeuer.ts`, `wohnhaus.ts`, `rathaus.ts` (`src/map3d/bau/`), gemeinsame Teile der Urzeit in `urzeit.ts`. Vom Spieler freigegeben (22.12.). Fern rund 1,5 k / 2,3 k / 5,6 k, nah rund 46 k / 106 k / 189 k Dreiecke, Umschaltung bei 45 / 55 / 70 m. Offen: auf einem echten Handy noch nicht gemessen; das Rathaus liegt nah knapp über dem Richtwert von 180 k.

### Bitte auf dem Handy testen (Lagerfeuer, Wohnhaus, Rathaus)
1. Urzeit mit „Neu (Probe)“: Sehen die drei von nah so aus wie in der 3D-Ansicht?
2. Ruckelt es beim ersten Heranzoomen, vor allem am Rathaus?
3. Fällt der Wechsel zwischen einfacher und voller Fassung auf?
4. Dreht sich der Braten am Spieß, und steigen Rauch und Funken auf?
5. Leuchten nachts die Feuer und das Innere der Hütte?
6. Lassen sich alle drei weiter antippen?

- **Kaserne, Schießhaus und Lager der Krieger der Urzeit ✅ (0.14.28, Gruppe 1.2):** `k_barracks`, `k_range`, `k_camp` in `kaserne.ts`, `schiesshaus.ts`, `kriegerlager.ts` (`src/map3d/bau/`), gemeinsame Kriegerteile in `krieger.ts`. Vom Spieler freigegeben (22.12.). Fern rund 8,8 k / 5,7 k / 5,7 k, nah rund 185 k / 140 k / 119 k Dreiecke, Umschaltung bei 70 / 60 / 65 m. Offen: auf einem echten Handy noch nicht gemessen; die Kaserne liegt nah knapp über dem Richtwert von 180 k.

### Bitte auf dem Handy testen (Kaserne, Schießhaus, Lager der Krieger)
1. Urzeit mit „Neu (Probe)“: Sehen die drei von nah so aus wie in der 3D-Ansicht?
2. Ruckelt es beim ersten Heranzoomen, vor allem an der Kaserne?
3. Fällt der Wechsel zwischen einfacher und voller Fassung auf?
4. Bewegen sich Banner, Pendelziel, Feuer und Rauch?
5. Leuchten nachts die Zelte, Feuer und Fackeln?
6. Lassen sich alle drei weiter antippen?

- **Fünf Lager der Urzeit ✅ (0.14.29, Gruppe 1.3):** `s_toolstore`, `s_woodstore`, `s_stonestore`, `s_reedstore`, `s_armorystore` in `werkzeuglager.ts`, `holzlager.ts`, `steinlager.ts`, `schilflager.ts`, `waffenkammer.ts`, gemeinsame Teile in `lager.ts` (`src/map3d/bau/`). Vom Spieler freigegeben (22.12.). Die Ware liegt im Lager und wächst in fünf Stufen, die Kisten davor entfallen (`ownStock`). Voll fern 2,5–6,2 k, nah 58–137 k Dreiecke, Umschaltung bei 58 m. Offen: auf einem echten Handy nicht gemessen; spätere Lager behalten die Kisten bis zu ihrem Neubau.

### Bitte auf dem Handy testen (Lager der Urzeit)
1. Urzeit mit „Neu (Probe)“: Erkennt man jedes Lager auf den ersten Blick?
2. Wird das Holzlager leerer, wenn du viel Holz ausgibst, und wieder voller?
3. Ruckelt die Karte, wenn sich ein Füllstand ändert?
4. Fällt der Wechsel zwischen einfacher und voller Fassung auf?
5. Bewegen sich Banner, Fackeln und der hängende Stein?
6. Lassen sich alle fünf weiter antippen?

- **Vorratsgrube, Werkplatz, Steinsammler ✅ (0.14.30, Gruppe 1.4):** `s_granary`, `s_workbench`, `r_stones` in `vorratsgrube.ts`, `werkplatz.ts`, `steinsammler.ts` (`src/map3d/bau/`). Vom Spieler freigegeben (22.12.). Die Vorratsgrube zeigt ihren Füllstand selbst (`ownStock`). Fern 5,5 / 2,2 / 5,4 k, nah 172 / 72 / 163 k Dreiecke, Umschaltung bei 58 / 50 / 68 m. Offen: auf einem echten Handy nicht gemessen.

### Bitte auf dem Handy testen (Vorratsgrube, Werkplatz, Steinsammler)
1. Urzeit mit „Neu (Probe)“: Wird die Vorratsgrube leerer und voller, wenn sich deine Nahrung ändert?
2. Bewegen sich am Werkplatz Bohrer und Feuer?
3. Wackelt beim Steinsammler der Findling an den Hebeln, weht das Banner?
4. Ruckelt es beim Heranzoomen, vor allem an Vorratsgrube und Steinsammler?
5. Sieht der Platz des Steinsammlers ganz gefüllt aus?
6. Lassen sich alle drei weiter antippen?

- **Boden der Gebäude passt in die Landschaft ✅ (0.14.31):** Die Höfe aller von Claude gebauten Gebäude nehmen Erde und Kies der Karte (`src/map3d/boden.ts`, `soil`/`mound` in `teile.ts`) statt eigener heller Farben; am Rand wächst Gras hinein, das Gelände ist rundherum unregelmäßig abgetreten (`earthYard`). Regel für alle weiteren Gebäude: `docs/GEBAEUDE-BAU.md`, Abschnitt Qualität. Geprüft auf der Karte nah, fern, nachts und im Sparmodus. Vom Spieler freigegeben (22.12.). Offen: auf einem echten Handy noch nicht angesehen.

### Bitte auf dem Handy testen (Boden)
1. Stadt von schräg oben mit „Neu (Probe)“: Sind die weißen Flecken weg?
2. Passt die Erde der Höfe zu den Wegen?
3. Wächst das Gras am Rand natürlich hinein, auch von nahem?
4. Sieht es abends und nachts stimmig aus?
5. Läuft die Karte so flüssig wie vorher?

- **Jagdgrund, Sammelplatz, Schilfsammler ✅ (0.14.32, Gruppe 1.5):** `r_hunt`, `r_bushes`, `r_reeds` in `jagdgrund.ts`, `sammelplatz.ts`, `schilfsammler.ts` (`src/map3d/bau/`), gemeinsame Pflanzen in `natur.ts`, Lage des Flusses in `ufer.ts`. Vom Spieler freigegeben (22.12.). Steg und Boot des Schilfsammlers ragen bis 3 m über den Platz in den echten Fluss (`waterReach`), deshalb hat er immer seine volle Größe. Fern 10,3 / 12,0 / 8,5 k, nah 189 / 185 / 152 k Dreiecke, Umschaltung bei 72 / 68 / 62 m. Offen: auf einem echten Handy nicht gemessen.

### Bitte auf dem Handy testen (Jagdgrund, Sammelplatz, Schilfsammler)
1. Urzeit mit „Neu (Probe)“: Gehen die Böden der drei Plätze ohne Kante ins Gras über?
2. Liegt das Boot im Fluss, ohne dass Wasser darin steht?
3. Schwirren tagsüber Bienen um den hohlen Stamm am Sammelplatz?
4. Leuchten nachts Feuer und Fackeln?
5. Ruckelt es beim Heranzoomen, vor allem an Jagdgrund und Sammelplatz?
6. Lassen sich alle drei weiter antippen?

- **Hauptgebäude Stufe 1, Holzfällerplatz, Palisadenwall mit Toren ✅ (0.14.33, Gruppe 1.6):** `k_hall` Stufe 1 (`haeuptlingshalle.ts`), `r_lumber` (`holzfaellerplatz.ts`), innere und mittlere Mauer aus Palisade oder Erdwall (`palisade.ts`), alle in `src/map3d/bau/`. Vom Spieler freigegeben (22.12.). Der Ahnenbaum im Hauptgebäude wächst in allen späteren Stufen mit (Plan in `docs/GEBAEUDE-BAU.md`). Der dunkle Kreis um das Hauptgebäude ist in den Epochen ohne Pflaster weg. Damit sind alle Urzeit-Gebäude von Claude gebaut. Offen: Messung auf einem echten Handy; nah am Tor ist am meisten zu zeichnen (rund 885k Dreiecke im Bild, vorher rund 573k aus ähnlicher Sicht).

### Bitte auf dem Handy testen (Hauptgebäude, Holzfällerplatz, Palisade)
1. „Neu (Probe)“: Sind Wall und Tore so hell wie der Holzturm?
2. Ruckelt es beim Heranzoomen am Tor mit den zwei Türmen?
3. Jungsteinzeit: Geht die Erde am Fuß des Walls weich ins Gras über?
4. Holzfällerplatz: Pendelt der Stamm am Dreibein, klopft der Specht?
5. Neues Spiel in der Urzeit: Gefällt die Halle mit dem Baum, auch nachts?
6. Lassen sich Mauer, Tore und beide Gebäude weiter antippen?

- **Hauptgebäude Stufe 2, Ahnenfeuer, Heilerhütte, Lagerhaus ✅ (0.14.34, Gruppe 2.1):** `k_hall` Stufe 2 (`langhaus.ts`, ersetzt Geminis Modell), `k_ancestor` (`ahnenfeuer.ts`), `k_hospital` (`heilerhuette.ts`), `s_warehouse` (`lagerhaus.ts`, Füllstand im Haus), alle in `src/map3d/bau/`. Vom Spieler freigegeben (22.12.). Der Ahnenbaum liegt jetzt für alle Stufen in `ahnenbaum.ts` und ist in Stufe 2 15 m hoch. Gemeinsame Teile der Jungsteinzeit in `jungstein.ts` (auch für die Töpferei). Fern rund 13,8 / 4,3 / 6,3 / 7,1k, nah rund 190 / 71 / 91 / 120k Dreiecke. Offen: auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur Kartenmodelle geändert wurden.

### Bitte auf dem Handy testen (Kern der Jungsteinzeit)
1. „Neu (Probe)“: Steht der Baum im Langhaus, und verdeckt er von oben nicht zu viel?
2. Ruckelt es beim Heranzoomen an das Langhaus?
3. Lagerhaus: Liegt mehr darin, wenn deine Lager voller werden?
4. Leuchten nachts Ahnenfeuer, Fackeln und Fenster?
5. Lassen sich alle vier weiter antippen?

- **Förster, Feld, Pferch ✅ (0.14.35, Gruppe 2.2):** `r_forest` (`forsthaus.ts`), `r_field` (`feld.ts`), `r_pen` (`pferch.ts`), alle in `src/map3d/bau/`. Vom Spieler freigegeben (22.12.). Gemeinsame Teile für Äcker und Weiden in `landbau.ts`. Auf Wunsch des Spielers steht der Förster mitten im Wald (Baumgürtel bleibt stehen), und der Pferch-Platz ist von 7 auf 11 m gewachsen. Fern rund 13,3 / 11,5 / 11,7k, nah rund 154 / 186 / 172k Dreiecke. Offen: Feld und Pferch wachsen mit jeder Epoche (Plan in `docs/GEBAEUDE-BAU.md`, noch nicht gebaut); Ziegen kommen in 6.8; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Land der Jungsteinzeit)
1. „Neu (Probe)“: Steht der Förster mitten im Wald, und findest du ihn gut?
2. Bleiben die Bäume um ihn stehen, wenn du viel fällst?
3. Wiegt sich das Getreide im Wind, und ruckelt es dabei?
4. Ist der Pferch jetzt groß genug?
5. Lassen sich alle drei weiter antippen?

- **Steinbruch, Lehmgrube, Steinmetz, Brunnen ✅ (0.14.36, Gruppe 2.3):** `r_quarry` (`steinbruch.ts`), `r_clay` (`lehmgrube.ts`), `s_mason` (`steinmetz.ts`), `s_well` (`brunnen.ts`), alle in `src/map3d/bau/`. Vom Spieler freigegeben (22.12.). Gemeinsame Teile in `fels.ts`. Gruben und Brunnenschacht sind echte Löcher im Gelände (`boden.ts`). Plätze größer: Steinbruch 11,5, Lehmgrube 9,5, Brunnen 2,8 m. Fern rund 13,8 / 8,3 / 5,5 / 5,4k, nah rund 183 / 88 / 64 / 72k Dreiecke. Offen: auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Stein und Lehm der Jungsteinzeit)
1. „Neu (Probe)“: Wirken Steinbruch und Lehmgrube tief, und siehst du nirgends Lücken am Rand?
2. Ruckelt es, wenn du nah an den Steinbruch heranzoomst?
3. Bewegen sich Hebebaum, Lehmkorb, Steinbohrer und Brunneneimer?
4. Leuchten nachts die Fackeln?
5. Lassen sich alle vier weiter antippen?

- **Köhlerei, Brennofen, Steinofen ✅ (0.14.37, Gruppe 2.4):** `s_charcoal` (`koehlerei.ts`), `s_brickkiln` (`brennofen.ts`), `s_oven` (`steinofen.ts`), alle in `src/map3d/bau/`. Vom Spieler freigegeben (22.12.). Gemeinsame Teile in `ofen.ts`. Glut, Flammen und Rauch sind Effekte. Fern rund 8,2 / 5,4 / 5,4k, nah rund 130 / 74 / 98k Dreiecke. Offen: auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Öfen der Jungsteinzeit)
1. „Neu (Probe)“: Passen Köhlerei, Brennofen und Steinofen in der Größe zu den Nachbarn?
2. Steigt überall Rauch auf, und flackert die Glut?
3. Leuchten nachts Glut und Fackeln?
4. Ruckelt es, wenn du nah heranzoomst?
5. Lassen sich alle drei weiter antippen?

- **Sägewerk, Spitzenmacher, Rüstmacher ✅ (0.14.38, Gruppe 2.5):** `s_sawmill` (`saegewerk.ts`), `s_tipmaker` (`spitzenmacher.ts`), `s_armorer` (`ruestmacher.ts`), alle in `src/map3d/bau/`. Vom Spieler freigegeben (22.12.). Gemeinsame Teile in `werkhof.ts`, `holz.ts`, `leder.ts`. Fern rund 6,1 / 4,9 / 6,6k, nah rund 74 / 76 / 112k Dreiecke. Behoben: Beim ersten Heranzoomen stand die nahe Fassung ein Bild lang in der Kartenmitte, das Gebäude blitzte weg (`detail.ts`). Offen: auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Holz und Waffen der Jungsteinzeit)
1. „Neu (Probe)“: Passen Sägewerk, Spitzenmacher und Rüstmacher in der Größe zu den Nachbarn?
2. Bewegt sich die Säge, und schaukeln die Häute beim Rüstmacher?
3. Leuchten nachts Fackeln und Feuer?
4. Ruckelt oder blitzt etwas, wenn du nah heranzoomst?
5. Lassen sich alle drei weiter antippen?

- **Seilerei, Gerberei, Fischer ✅ (0.14.39, Gruppe 2.6):** `s_ropery` (`seilerei.ts`), `s_tannery` (`gerberei.ts`), `r_fish` (`fischer.ts`), alle in `src/map3d/bau/`. Vom Spieler freigegeben (22.12.). Gemeinsame Teile in `fasern.ts`, Uferteile aus dem Schilfsammler nach `ufer.ts` gezogen (sein Modell ist unverändert). Fern rund 5,0 / 4,6 / 7,2k, nah rund 123 / 75 / 123k Dreiecke. Damit sind die Grundgebäude der Jungsteinzeit komplett. Offen: auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Fasern und Fluss der Jungsteinzeit)
1. „Neu (Probe)“: Passen Seilerei, Gerberei und Fischer in der Größe zu den Nachbarn?
2. Drehen sich die Stränge der Seilbahn, und raucht das Räucherzelt?
3. Steht der Fischer richtig am Fluss, und bleibt das Boot innen trocken?
4. Ruckelt es, wenn du nah heranzoomst?
5. Lassen sich alle drei weiter antippen?

- **Kern der Bronzezeit ✅ (0.14.40, Gruppe 3.1):** Hauptgebäude Stufe 3 `k_hall` (`palast.ts`, ersetzt Geminis Modell), `s_scribe` (`schreiber.ts`), `k_stable` (`stall.ts`), `s_barn` (`scheune.ts`, zeigt den Füllstand), alle in `src/map3d/bau/`. Vom Spieler freigegeben (22.12.). Ahnenbaum Stufe 3 rund 19 m mit Bronzeringen. Gemeinsame Teile aus der Bibliothek nach `bronze.ts` gezogen, Rahmen in `bronzehof.ts`. Fern rund 19,7 / 3,9 / 7,4 / 6,1k, nah rund 189 / 37 / 52 / 117k Dreiecke. Offen: Pferde im Stall erst mit Phase 6.8; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Kern der Bronzezeit, ab der Bronzezeit sichtbar)
1. „Neu (Probe)“: Passen Palast, Schreiber, Stall und Scheune in der Größe zu den Nachbarn?
2. Ist der Ahnenbaum im Innenhof gut zu sehen, auch von oben?
3. Wird die Scheune voller, wenn mehr Waren darin liegen?
4. Leuchten nachts Feuerbecken und Fenster?
5. Ruckelt es, wenn du nah an den Palast heranzoomst?
6. Lassen sich alle vier weiter antippen?

- **Weiden der Bronzezeit ✅ (0.14.41, Gruppe 3.2):** `r_pasture` (`schafhirte.ts`), `r_cattle` (`viehweide.ts`), `r_oxen` (`ochsenzucht.ts`), `r_chickens` (`huehnerhof.ts`), `r_flax` (`flachsfeld.ts`), alle in `src/map3d/bau/`. Vom Spieler freigegeben (22.12.). Gemeinsame Teile in `weide.ts`. Feld und Pferch wachsen zum ersten Mal: drei Äcker und zwei Koppeln (`mapPlots` in `src/data/map.ts`, `flur.ts`). Fern rund 11,0 / 9,9 / 9,1 / 5,0 / 8,0k, nah rund 150 / 86 / 61 / 62 / 176k Dreiecke. Offen: Tiere erst mit Phase 6.8; ab Epoche 7 stehen Fabriken auf den drei Äckern, eine Land-Gruppe davor legt Ersatz an; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Weiden der Bronzezeit, ab der Bronzezeit sichtbar)
1. „Neu (Probe)“: Passen die fünf Höfe in der Größe zu den Nachbarn?
2. Sind Feld und Pferch jetzt groß genug?
3. Wogen Korn und Flachs im Wind, schwingt der Buttersack, dreht sich der Wetterhahn?
4. Öffnet ein Tipp auf Acker oder Koppel das Feld oder den Pferch?
5. Ruckelt es, wenn du nah an Flachsfeld oder Äcker heranzoomst?

- **Bronze der Bronzezeit ✅ (0.14.42, Gruppe 3.3):** `r_copper` (`kupfermine.ts`), `r_tin` (`zinnmine.ts`), `s_metalstore` (`metalllager.ts`), `s_smelter` (`schmelze.ts`), `s_foundry` (`giesserei.ts`), alle in `src/map3d/bau/`. Vom Spieler freigegeben (22.12.). Gemeinsame Teile in `erz.ts` und `fliessen.ts` (Wasser, flüssiges Metall, rutschende Brocken). Fern rund 10,0 / 10,9 / 4 / 6,7 / 6,3k, nah rund 138 / 138 / 60 / 75 / 59k Dreiecke. Offen: Menschen erst mit Phase 6.9, bis dahin verschwinden fertige Güsse von selbst aus der Form; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Bronze, ab der Bronzezeit sichtbar)
1. „Neu (Probe)“: Passen die fünf Gebäude in der Größe zu den Nachbarn?
2. Rutscht in der Kupfermine ständig Erz auf den Haufen?
3. Fließt das Wasser der Zinnmine bis in den Tümpel?
4. Läuft in der Schmelze das Metall in die Barrenform, und gießt der Kran der Gießerei alle fünf Formen aus?
5. Zeigt das Metalllager, wie voll es ist?
6. Ruckelt es, wenn du nah an die Minen heranzoomst?

- **Handwerk der Bronzezeit ✅ (0.14.43, Gruppe 3.4):** `s_weaver` (`weberei.ts`), `s_linen` (`webstube.ts`), `s_bowyer` (`bogenbauer.ts`), `s_fletcher` (`pfeilmacher.ts`), alle in `src/map3d/bau/`. Vom Spieler freigegeben (22.12.). Gemeinsame Teile in `weben.ts` (Webstühle, wehende Tücher, Garn) und `pfeilbogen.ts` (Pfeile, Bogenstäbe, biegsamer Bogen). Fern rund 8,0 / 3,8 / 3,8 / 3,4k, nah rund 151 / 44 / 46 / 67k Dreiecke. Offen: Menschen erst mit Phase 6.9, bis dahin laufen Webstühle, Winde und Drehbank von selbst; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Handwerk, ab der Bronzezeit sichtbar)
1. „Neu (Probe)“: Passen die vier Gebäude in der Größe zu den Nachbarn?
2. Wächst an beiden Webstühlen das Tuch und rollt es sich auf?
3. Biegt sich beim Bogenbauer der Bogen und federt zurück?
4. Rollen beim Pfeilmacher die Pfeile bis in den Trog?
5. Erkennst du Weberei und Webstube, Bogenbauer und Pfeilmacher schon von weitem?
6. Ruckelt es, wenn du nah an die Weberei heranzoomst?

- **Platten und Salz der Bronzezeit ✅ (0.14.44, Gruppe 3.5):** `s_platemill` (`plattenwerk.ts`), `s_pickling` (`poekelei.ts`), `s_saltworks` (`salzsiederei.ts`), alle in `src/map3d/bau/`. Vom Spieler freigegeben (22.12.). Gemeinsame Teile in `salz.ts`, dazu in `fliessen.ts` Wasser mit Anfang und Ende und wachsende Salzkruste. Fern rund 6,8 / 4,8 / 5,5k, nah rund 49 / 53 / 101k Dreiecke. Damit sind die Grundgebäude der Bronzezeit komplett. Offen: Menschen erst mit Phase 6.9, bis dahin laufen Presse, Hängebahn und Schöpfbaum von selbst; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Platten und Salz, ab der Bronzezeit sichtbar)
1. „Neu (Probe)“: Passen die drei Gebäude in der Größe zu den Nachbarn?
2. Senkt sich im Plattenwerk die Presse, und rollt die fertige Platte ins Haus?
3. Rieselt in der Pökelei das Salz auf den Schinken, und taucht er in die Lake?
4. Füllt sich in der Salzsiederei die Pfanne, dampft sie, und schiebt der Rechen das Salz heraus?
5. Erkennst du Pökelei und Salzsiederei schon von weitem?
6. Ruckelt es, wenn du nah an die Salzsiederei heranzoomst?

- **Glaube und Hauptgebäude der Eisenzeit ✅ (0.14.45, Gruppe 4.1):** `s_shrine` (`schrein.ts`), `k_priests` (`priesterhaus.ts`), `k_pilgrims` (`pilgerweg.ts`), Hauptgebäude Stufe 4 (`saeulenhof.ts`, ersetzt Geminis Modell), alle in `src/map3d/bau/`. Vom Spieler freigegeben (22.12.). Gemeinsame Teile der Antike in `antike.ts` und `antikhof.ts`. Der Ahnenbaum ist jetzt rund 24 m hoch. Der Säulenhof liegt knapp unter den Grenzen (nah rund 185,5k, fern rund 19,9k Dreiecke). Offen: Menschen erst mit Phase 6.9; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Glaube und Hauptgebäude, ab der Eisenzeit sichtbar)
1. „Neu (Probe)“: Passen die vier Gebäude in der Größe zu den Nachbarn?
2. Laufen am Hauptgebäude die Löwenbrunnen, und fallen Blätter aus dem Ahnenbaum?
3. Kippt am Schrein die volle Schale, und läuft das Wasser durch die Rinne ab?
4. Gehen am Priesterhaus die Tempeltüren auf, wenn das Altarfeuer auflodert, und danach wieder zu?
5. Wehen am Pilgerweg die Bänder in der Eiche, und schlagen die Ketten an den Kessel?
6. Ruckelt es, wenn du nah an das Hauptgebäude heranzoomst?

- **Bildung und Kultur der Eisenzeit ✅ (0.14.46, Gruppe 4.2):** `k_university` (`lyzeum.ts`), `s_theater` (`theater.ts`), `s_schools` (`volksbildung.ts`), `s_festivals` (`festplatz.ts`), `s_artists` (`bildhauer.ts`), alle in `src/map3d/bau/`. Vom Spieler freigegeben (23.12.). Gemeinsame Teile in `kultur.ts`. Nah 58k bis 148k, fern 5k bis 13k Dreiecke. Offen: Menschen erst mit Phase 6.9; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Bildung und Kultur, ab der Eisenzeit sichtbar)
1. „Neu (Probe)“: Passen die fünf Gebäude in der Größe zu den Nachbarn?
2. Dreht sich am Lyzeum das Himmelsmodell, und läuft das Wasser am Rad ab?
3. Wechseln im Theater Meer, Sonnenwagen und Masken, und drehen sich die Kulissen mit?
4. Verstummen in der Volksbildung die Vögel, wenn die Eule sich umdreht?
5. Heben und senken sich auf dem Festplatz die Pferde, während das Karussell fährt?
6. Sinkt beim Bildhauer die Säge langsam in den Block und hebt sich danach wieder?
7. Ruckelt es, wenn du nah an Theater oder Lyzeum heranzoomst?

- **Schmieden und Werkstatt der Eisenzeit ✅ (0.14.47, Gruppe 4.3):** `s_forge` (`schmiede.ts`, ersetzt Geminis Modell), `k_smithy` (`kriegsschmiede.ts`), `s_weaponsmith` (`waffenschmiede.ts`), `s_toolsmith` (`zeugschmiede.ts`), `k_workshop` (`werkstatt.ts`), alle in `src/map3d/bau/`. Vom Spieler freigegeben (23.12.). Gemeinsame Teile in `esse.ts`. Nah 37k bis 44k, fern 4k bis 7k Dreiecke. Offen: Menschen erst mit Phase 6.9; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Schmieden und Werkstatt, ab der Eisenzeit sichtbar)
1. „Neu (Probe)“: Sind die fünf Gebäude in der Stadtansicht auf den ersten Blick zu unterscheiden?
2. Hebt in der Schmiede das Wasserrad den Hammer, und wird aus dem glühenden Klumpen ein Barren?
3. Entstehen vor dem Helm der Kriegsschmiede Schilde, und läuft das Löschwasser ab?
4. Zischt in der Waffenschmiede das Schwert im Wasser, und sprühen am Schleifstein Funken?
5. Bekommt in der Zeugschmiede das Sägeblatt bei jedem Schlag einen Zahn?
6. Trifft das Katapult der Werkstatt die Zielwand, und rollt die Kugel zurück in den Löffel?
7. Ruckelt es, wenn du nah an eines der Gebäude heranzoomst?

- **Minen und Marmorbruch der Eisenzeit ✅ (0.14.48, Gruppe 4.4):** `r_iron` (`eisenmine.ts`), `r_lead` (`bleimine.ts`), `r_goldmine` (`goldmine.ts`), `r_marble` (`marmorbruch.ts`), alle in `src/map3d/bau/`. Vom Spieler freigegeben (23.12.). Gemeinsame Teile in `bergwerk.ts`. Nah 90k bis 168k, fern 8k bis 12k Dreiecke. Offen: Menschen erst mit Phase 6.9; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Minen und Marmorbruch, ab der Eisenzeit sichtbar)
1. „Neu (Probe)“: Sind die vier Minen in der Stadtansicht auf den ersten Blick zu unterscheiden, auch von Kupfer- und Zinnmine?
2. Zieht in der Eisenmine die volle Lore die leere hoch, und kippt sie das Erz auf die Halde?
3. Hebt an der Bleimine die Schraube das Wasser, und läuft es über den Waschplatz in den Gully?
4. Schießt in der Goldmine die Flut aus der Höhle, nachdem oben das Schütz aufgeht?
5. Hebt im Marmorbruch der Kran den Block aus der Grube, und rollt der Block in die Halle?
6. Sieht man in Schacht und Grube wirklich in die Tiefe?
7. Ruckelt es, wenn du nah an eine der Minen heranzoomst?

- **Verhüttung und Münzen der Eisenzeit ✅ (0.14.49, Gruppe 4.5):** `s_bloomery` (`rennofen.ts`), `s_erz_res1` (`bleihuette.ts`), `s_mint` (`muenzpraegung.ts`), `s_treasury` (`schatzkammer.ts`, zeigt den Füllstand selbst), alle in `src/map3d/bau/`. Vom Spieler freigegeben (23.12.); der Rennofen hatte zuerst ein Gesicht und wurde auf Wunsch schlicht umgebaut. Nah 50k bis 90k, fern 6k bis 8k Dreiecke. Offen: Menschen erst mit Phase 6.9; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Verhüttung und Münzen, ab der Eisenzeit sichtbar)
1. „Neu (Probe)“: Sind Rennofen und Bleihütte in der Stadtansicht sofort zu unterscheiden, auch von Schmelze und Gießerei?
2. Läuft im Rennofen die Schlacke in die Pfanne, erkaltet sie und kippt auf die Halde?
3. Füllen sich in der Bleihütte die Formen nacheinander, und rutschen die Barren in den Kasten?
4. Trifft in der Münzprägung der Hammer die Münze, und rollt sie in die Truhe?
5. Siehst du durch das Dach der Schatzkammer, wie voll sie ist, und wächst der Schatz mit deinem Lager?
6. Geht das Tor der Schatzkammer auf, wenn die Wasseruhr voll ist?
7. Ruckelt es, wenn du nah an eines der Gebäude heranzoomst?

- **Am Wasser, Eisenzeit ✅ (0.14.50, Gruppe 4.6):** `f_wheel1`–`f_wheel4` (`wasserrad.ts`, ein Modell), `r_goldpan` (`goldwaesche.ts`), `s_mill` (`muehle.ts`), gemeinsame Teile in `wasserbau.ts`, alle in `src/map3d/bau/`. Vom Spieler freigegeben (23.12.). Nah 32k bis 86k, fern 3k bis 8k Dreiecke. Offen: Menschen erst mit Phase 6.9; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Am Wasser, ab der Eisenzeit sichtbar)
1. „Neu (Probe)“: Stehen alle vier Wasserräder richtig im Fluss, und drehen sie sich mit der Strömung?
2. Läuft das Wasser vom Rad über die Rinne ins Becken und wieder in den Fluss?
3. Kippt in der Goldwäsche die Pfanne in den Goldkasten, wenn der Eimer voll ist?
4. Fließt der Bach aus dem Fels in den Teich und vorn durch den Durchlass ab?
5. Drehen sich in der Mühle beide Räder und die Mahlsteine, und fällt Mehl in die Kästen?
6. Ist die Mühle sofort von der Windmühle zu unterscheiden?
7. Ruckelt es, wenn du nah an eines der Gebäude heranzoomst?

- **Nahrung, Eisenzeit ✅ (0.14.51, Gruppe 4.7):** `s_bakery` (`baeckerei.ts`), `s_smokehouse` (`raeucherei.ts`), `s_potash` (`siederei.ts`), alle in `src/map3d/bau/`. Vom Spieler freigegeben (23.12.). Nah 30k bis 45k, fern 4k bis 6k Dreiecke. Erste Gruppe mit vorgemerkten Arbeitsplätzen (`arbeit.ts`, `work` in der Gebäudetabelle, Test `tests/arbeit.test.ts`). Offen: Menschen erst mit Phase 6.9; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Nahrung, ab der Eisenzeit sichtbar)
1. „Neu (Probe)“: Fahren die Teigkugeln in den Ofen, und rutschen braune Brote in den Korb?
2. Dreht sich das Wasserrad unter dem Knettrog, und läuft das Wasser vorn wieder ab?
3. Werden Schinken, Speck und Würste im Rauch braun, und rutschen sie danach nach rechts?
4. Rollt in der Räucherei ein Holzscheit ins Feuer nach?
5. Kocht die braune Lauge in der Siederei zu weißen Brocken ein, und kippt die Pfanne sie in den Kasten?
6. Sind die drei sofort von Steinofen, Pökelei und Salzsiederei zu unterscheiden?
7. Ruckelt es, wenn du nah an eines der Gebäude heranzoomst?

- **Stein und Wege, Eisenzeit ✅ (0.14.52, Gruppe 4.8):** `s_marblestore` (`marmorlager.ts`), `s_polisher` (`steinschleiferei.ts`), `s_cartwright` (`wagnerei.ts`), `s_roads` (`wegebau.ts`), alle in `src/map3d/bau/`. Vom Spieler freigegeben (23.12.). Nah 17k bis 46k, fern 4k bis 8,5k Dreiecke, je zwei Arbeitsplätze vorgemerkt. Offen: Menschen erst mit Phase 6.9; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Stein und Wege, ab der Eisenzeit sichtbar)
1. „Neu (Probe)“: Siehst du im Marmorlager, wie voll es ist, und stehen keine Kisten davor?
2. Hebt die Steinwaage den Block vom linken Torhaus ins rechte?
3. Wird die raue Säule in der Steinschleiferei hinter dem Schleifstein glatt und bunt, und wechselt die Farbe jede Runde?
4. Glüht der Reifen in der Wagnerei, zischt er im Wasser, und rollt das fertige Rad in den Schuppen?
5. Heben und fallen die Stempel im Wegebau, und kippt die blaue Mulde den Schotter auf den Haufen?
6. Läuft das Wasser überall wieder ab?
7. Ruckelt es, wenn du nah an eines der Gebäude heranzoomst?

- **Pyramide, Eisenzeit ✅ (0.14.53, Gruppe 4.9):** `r_pyramid` (`pyramide.ts`, gemeinsame Teile Ägyptens in `aegypten.ts`). Vom Spieler freigegeben (23.12.). Nah rund 180k, fern rund 10k Dreiecke, Platz von 14 auf 19,5 m vergrößert, drei Arbeitsplätze vorgemerkt. Damit sind die Grundgebäude der Eisenzeit komplett. Offen: Menschen erst mit Phase 6.9; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Pyramide, ab der Eisenzeit sichtbar)
1. „Neu (Probe)“: Ist die Pyramide von weitem gleich als Wunder zu erkennen?
2. Setzt die Barke ihr Segel, fährt eine Runde und legt wieder an?
3. Hebt das Schöpfwerk Wasser aus dem See, und läuft es durch die Rinne zu den Palmen?
4. Leuchten nachts die Feuer vor dem Tempel?
5. Ruckelt es, wenn du nah heranzoomst?

- **Hauptgebäude Stufe 5, Mittelalter ✅ (0.14.54, Gruppe 5.1):** `k_hall` Stufe 5 (`burg.ts`, gemeinsame Teile des Mittelalters in `mittelalter.ts`), Ahnenbaum Stufe 5 rund 30 m. Ersetzt Geminis Modell. Vom Spieler freigegeben (23.12.). Nah rund 177k, fern rund 18k Dreiecke, drei Arbeitsplätze vorgemerkt (`workTier`). Offen: Menschen erst mit Phase 6.9; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Burg, ab dem Mittelalter sichtbar)
1. „Neu (Probe)“: Erkennst du den Ahnenbaum aus den früheren Epochen wieder?
2. Fährt der Aufzug am Baum hoch und wieder hinunter, und dreht sich dabei das Tretrad?
3. Läutet die Glocke am Baumhaus von Zeit zu Zeit?
4. Leuchten nachts die Fenster und die Feuer am Tor warm?
5. Ruckelt es, wenn du nah heranzoomst?

- **Kathedrale Stufe 1, Mittelalter ✅ (0.14.55, Gruppe 5.2):** `r_cathedral` (`kathedrale.ts`, Platz in `kathedralplatz.ts`, gemeinsame gotische Teile in `gotik.ts`). Ersetzt Geminis Modell; dessen gotische Bauteile und Texturen sind aus `kit.ts`, `materials.ts` und `effekte.ts` entfernt. Vom Spieler freigegeben (23.12.). Kirche nah rund 186k, fern rund 16k Dreiecke, Platz nah rund 88k, fern rund 12k; zwei Arbeitsplätze vorgemerkt. Offen: Menschen erst mit Phase 6.9; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde. Stufe 2 (Phase 11.5) pflastert den Platz rundum.

### Bitte auf dem Handy testen (Kathedrale, ab dem Mittelalter sichtbar)
1. „Neu (Probe)“: Wirkt die Kathedrale von weitem und von nahem gleich groß und ohne Sprung beim Heranzoomen?
2. Kannst du durch das offene Hauptportal bis zum Altar schauen?
3. Läuten die Glocken von Zeit zu Zeit und pendeln wieder aus?
4. Läuft das Wasser am Brunnen über die Rinne ab?
5. Leuchten nachts die bunten Fenster und die Feuerschalen?
6. Ruckelt es, wenn du nah heranzoomst?

- **Hauptgebäude der Renaissance ✅ (0.14.60, Gruppe 6.1):** `k_hall` Stufe 6, Palazzo um den Ahnenbaum (`palazzo.ts`, gemeinsame Teile in `renaissance.ts` und `baumwerk.ts`). Vom Spieler freigegeben (23.12., „cool“). Arbeitsplätze vorgemerkt. Offen: Menschen erst mit Phase 6.9; nah und fern knapp unter den Dreiecksgrenzen; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Palazzo, ab der Renaissance sichtbar)
1. „Neu (Probe)“: Steht der Palazzo mit dem großen Baum in der Mitte?
2. Fahren die beiden Körbe am Baum gegengleich hoch und herunter?
3. Läuft die Uhr am Turm, und schwingt zur vollen Stunde die Glocke?
4. Leuchten nachts die Laternen in den Ästen und die Fenster?
5. Ist der Übergang zwischen nah und fern flüssig, und ruckelt nichts?

- **Land im Mittelalter ✅ (0.14.56, Gruppe 5.3):** Gestüt `r_stud`, Schäferei `r_sheep`, Haferfeld `r_oats` (`gestuet.ts`, `schaeferei.ts`, `haferfeld.ts`, gemeinsame Teile in `landgut.ts`), dazu elf neue Flächen ab dem Mittelalter und Ersatzflächen für Epoche 7 und 9 (`mapPlots`, Aussehen in `mittelflur.ts`). Vom Spieler freigegeben (23.12.). Je Gebäude zwei bis drei Arbeitsplätze vorgemerkt. Offen: Tiere erst mit Phase 6.8, Menschen mit 6.9; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Land, ab dem Mittelalter sichtbar)
1. „Neu (Probe)“: Rollt der Heuwagen am Gestüt heraus und wieder hinein?
2. Läuft das Becken der Schäferei leer und wieder voll?
3. Kippt der Schwingbrunnen am Haferfeld das Wasser in den Trog?
4. Liegen die neuen Felder und Koppeln sauber im Gras, ohne Bäume darauf?
5. Leuchten nachts Fenster und Feuerkörbe?
6. Ruckelt es, wenn du nah heranzoomst?

- **Stahl im Mittelalter ✅ (0.14.57, Gruppe 5.4):** Stahlschmiede `s_steelworks`, Hammerwerk `s_hammer`, Plattnerei `s_plater`, Stahllager `s_steelstore`, Glockengießerei `s_bellfoundry` (gemeinsame Teile in `stahl.ts`). Vom Spieler freigegeben (23.12.); auf seinen Wunsch hat das Stahllager statt des schwarzen Lochs einen echten Keller mit Stahl. Löcher im Gelände: 11 von höchstens 12. Je Gebäude zwei bis drei Arbeitsplätze vorgemerkt. Offen: Menschen erst mit Phase 6.9; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Stahl, ab dem Mittelalter sichtbar)
1. „Neu (Probe)“: Fließt der Stahl in der Stahlschmiede in alle vier Formen?
2. Läuft das Wasser am Hammerwerk über das Rad und wieder ab?
3. Hebt der Kran am Stahllager die Bündel in den Keller, ohne dass dort etwas flackert?
4. Ändert sich im Stahllager die Menge Stahl mit deinem Vorrat?
5. Kommt in der Glockengießerei die goldene Glocke heraus?
6. Ruckelt es, wenn du nah heranzoomst?

- **Baustoffe im Mittelalter ✅ (0.14.58, Gruppe 5.5):** Sandgrube `r_sand`, Kalkofen `s_limekiln`, Mörtelmischer `s_mortar` (gemeinsame Teile in `baustoff.ts`). Vom Spieler freigegeben (23.12.). Löcher im Gelände: 12 von höchstens 12, weitere Gruben brauchen erst mehr Platz in `boden.ts` (`MAX_HOLES`). Arbeitsplätze vorgemerkt. Offen: Fließender Mörtel und Wasser sind von nah nur eine dünne Scheibe, physikalische Themen kommen auf Wunsch des Spielers später allgemein dran; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Baustoffe, ab dem Mittelalter sichtbar)
1. „Neu (Probe)“: Kippt der Kran an der Sandgrube den Sand auf das Sieb und fällt er in den Karren?
2. Ist die Sandgrube wirklich ein Loch, ohne Gras darin?
3. Läuft am Kalkofen der ganze Ablauf ohne Sprung durch?
4. Wird im Mörtelmischer aus Sand, Kalk und Wasser eine Farbe, und läuft der Mörtel in den Karren?
5. Ruckelt es, wenn du nah heranzoomst?

- **Holz im Mittelalter ✅ (0.14.59, Gruppe 5.6):** Zimmerei `s_carpentry`, Bogner `s_longbow`, Leimsiederei `s_glue`, Pechsiederei `s_pitch`. Vom Spieler freigegeben (23.12., „passt“). Arbeitsplätze vorgemerkt. Offen: Menschen erst mit Phase 6.9; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Holz, ab dem Mittelalter sichtbar)
1. „Neu (Probe)“: Wird in der Zimmerei aus dem Stamm ein Balken, ohne dass etwas springt?
2. Trifft beim Bogner der Bolzen die Scheibe?
3. Läuft der Leim in der Leimsiederei in die Form und rollt sie ins Trockenhaus?
4. Kippt in der Pechsiederei der Kessel und füllt die Fässer?
5. Leuchten nachts Fenster und Feuer?
6. Ruckelt es, wenn du nah heranzoomst?

- **Stoffe im Mittelalter ✅ (0.14.61, Gruppe 5.7):** Walkmühle `s_fulling`, Färberei `s_dyeworks`, Färbergarten `r_dyegarden` (gemeinsame Teile in `tuch.ts`). Vom Spieler freigegeben (23.12., „passt“). Arbeitsplätze vorgemerkt. Offen: Zugtier am Mühlstein erst mit Phase 6.8; ältere Gebäude haben noch schwarze Gullys und dünne Wasserstrahlen; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Stoffe, ab dem Mittelalter sichtbar)
1. „Neu (Probe)“: Heben sich in der Walkmühle die Hämmer im Takt des Wasserrads?
2. Gehen die Schiebetüren auf, bevor neues Tuch kommt, und danach wieder zu?
3. Kommt das Tuch in der Färberei farbig aus den Bottichen?
4. Öffnen sich die Klappen für die Farbpflanzen, ohne dass etwas flackert?
5. Rollt im Färbergarten der Mühlstein, und fährt der Karren in den Schuppen?
6. Ruckelt es, wenn du nah heranzoomst?

- **Dom der Renaissance ✅ (0.14.62, Gruppe 6.2):** `r_dome` mit Domplatz (`dom.ts`, `domplatz.ts`, gemeinsame Teile in `marmorbau.ts`), Geminis Modell entfernt. Vom Spieler freigegeben (23.12., „passt“). Arbeitsplätze vorgemerkt. Neue Entscheidung des Spielers: Dom und Hauptgebäude müssen in ihrer nächsten Stufe größer werden (`docs/GEBAEUDE-BAU.md`, Stand 6.2). Offen: Dom nah knapp unter der Dreiecksgrenze; auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Dom, ab der Renaissance sichtbar)
1. „Neu (Probe)“: Sieht der Platz rundum fertig aus?
2. Siehst du durch das offene Portal in den Innenraum?
3. Schwingen die Glocken im Turm?
4. Läuft das Wasser am Brunnen über und in den Ablauf?
5. Leuchten nachts die Fenster?
6. Flackert etwas oder ruckelt es, wenn du nah heranzoomst?

- **Druck der Renaissance ✅ (0.14.63, Gruppe 6.3):** Papiermühle `s_papermill`, Druckerei `s_printer`, Tintenküche `s_ink` (gemeinsame Teile in `druck.ts`, Tabelle `e6.ts`). Vom Spieler freigegeben (23.12., „sehr gut“). Arbeitsplätze vorgemerkt. Offen: auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Druck, ab der Renaissance sichtbar)
1. Papiermühle: Dreht das Rad mit dem Wasser, und fallen die Stampfer in den Trog?
2. Gehen die Klappen auf, bevor Lumpen, Papier und Ruß kommen?
3. Druckerei: Ist die Seite nach dem Pressen bedruckt, und wandert sie an der Leine weiter?
4. Tintenküche: Füllen sich die Gläser, und dreht sich die Drehlade?
5. Leuchten nachts die Fenster?
6. Flackert etwas oder ruckelt es, wenn du nah heranzoomst?

- **Glas und Technik der Renaissance ✅ (0.14.64, Gruppe 6.4):** Glashütte `s_glass`, Schleiferei `s_lens`, Pumpwerk `s_pumpworks` (gemeinsame Teile in `glas.ts`, Wasser in Schaufelrädern: `bucketWater` in `wasserbau.ts`). Vom Spieler freigegeben (23.12., „passt. ist das beste wasserrad von allen bisher“). Für alle Gebäude: Pflaster verschwindet von weitem nicht mehr unter der Erde, Felgen der Schaufelräder ohne Fugen. Arbeitsplätze vorgemerkt. Offen: auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Glas und Technik, ab der Renaissance sichtbar)
1. Glashütte: Wird aus der Blase in der Form eine Flasche, und erkaltet sie auf dem Band?
2. Schleiferei: Liegt das Wasser in den Schaufeln und kippt es unten aus?
3. Schleiferei: Gehen die Luken auf, bevor Linsen kommen oder verschwinden?
4. Pumpwerk: Heben die Pumpen im Wechsel, und wird das Wasser im Becken klar?
5. Bleibt das Pflaster der Höfe auch von weitem sichtbar?
6. Flackert etwas oder ruckelt es, wenn du nah heranzoomst?

- **Kohle und Eisen der Renaissance ✅ (0.14.65, Gruppe 6.5):** Kohlemine `r_coal`, Schwefelgrube `r_sulfur`, Hochofen `s_blastfurnace` (`tipBox` in `baustoff.ts`, Löcher im Gelände jetzt bis 14, 13 belegt). Vom Spieler freigegeben (24.12., „passt“). Arbeitsplätze vorgemerkt. Offen: auf einem echten Handy nicht gemessen; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Kohle und Eisen, ab der Renaissance sichtbar)
1. Kohlemine: Fahren die Kübel gegenläufig, und rutscht die Kohle in den Karren?
2. Kohlemine: Sieht man in den Schacht hinein, ohne dass Gras darin liegt?
3. Schwefelgrube: Wird der Schwefel auf dem Drehtisch fest und gelb?
4. Hochofen: Fließt das Eisen in die Formen, und lädt der Kran es auf den Wagen?
5. Gehen die Tore auf, bevor die Karren kommen?
6. Flackert etwas oder ruckelt es, wenn du nah heranzoomst?

- **Pulver und Kanonen der Renaissance ✅ (0.14.66, Gruppe 6.6):** Salpetersiederei `s_saltpeter`, Pulvermühle `s_powdermill`, Pulvermagazin `s_magazine`, Kanonengießerei `s_cannonfoundry`, Büchsenmacherei `s_gunsmith` (gemeinsame Teile `kanone.ts`). Vom Spieler freigegeben (24.12., „passt“). Grundgebäude der Renaissance damit komplett. Arbeitsplätze vorgemerkt. Offen: auf einem echten Handy nicht gemessen; Laden der Karte am Rechner rund eine halbe Sekunde länger; Sim nicht gelaufen, weil nur die Karte geändert wurde.

### Bitte auf dem Handy testen (Pulver und Kanonen, ab der Renaissance sichtbar)
1. Kanonengießerei: Fließt das Eisen in die Form, und legt der Kran das Rohr auf den Wagen?
2. Pulvermühle: Rollen die Mahlsteine, und kippt das Wasser unten aus dem Rad?
3. Salpetersiederei: Wachsen die Kristalle in der Pfanne?
4. Pulvermagazin: Passt der Füllstand zu deinen Vorräten?
5. Büchsenmacherei: Gehen die Luken auf, bevor ein Lauf kommt?
6. Flackert etwas oder ruckelt es, wenn du nah heranzoomst?

- **Ausbaustufen, Gruppe A1.1 ✅ (0.14.67):** Lagerfeuer, Rathaus und Werkplatz mit den Stufen 2–6 (15 Modelle, Muster `stufen.ts`), dazu das Wohnhaus mit eigenem Aussehen je Epoche 2–6 (`wohnhaus-stufen.ts`, Auswahl nach Epoche). Vom Spieler freigegeben (24.12., „passt“). Lagerfeuer 5 und Werkplatz 5 nach Rückmeldung aus Stein. Offen: auf einem echten Handy nicht gemessen; Kartendatei 81 kB größer. Als Nächstes: Gruppe A1.2 (Kaserne, Schießhaus, Lager der Krieger).

### Bitte auf dem Handy testen (Ausbaustufen A1.1, Schalter „Neu (Probe)“)
1. Wohnhaus in der Jungsteinzeit ist das runde Lehmhaus.
2. Schaukel und Wäsche bewegen sich.
3. Lagerfeuer nach dem Ausbau auf Stufe II ist die Kochstelle mit Strohdach.
4. Rathaus und Werkplatz wechseln beim Ausbau ebenso.
5. Heran- und Wegzoomen ohne Ruckeln.
6. Karte lädt nicht spürbar länger.

- **Ausbaustufen, Gruppe A1.2 ✅ (0.14.68):** Kaserne, Schießhaus und Lager der Krieger mit den Stufen 2–6 (15 Modelle, gemeinsame Teile `krieger-stufen.ts`). Vom Spieler freigegeben (24.12.) mit einer Änderung: Mammut und Hirsch im Schießhaus sind auf jeder Stufe Strohziele statt Standbilder. Offen: auf einem echten Handy nicht gemessen. Als Nächstes: Gruppe A1.3 (Holzlager, Steinlager, Schilflager).

### Bitte auf dem Handy testen (Ausbaustufen A1.2, Schalter „Neu (Probe)“)
1. Kaserne nach dem Ausbau auf Stufe II ist ein Langhaus mit zwei Lehmtürmen.
2. Schießhaus auf Stufe II hat ein Schützenhaus mit Ausguck, Mammut und Hirsch sind aus Stroh.
3. Lager der Krieger auf Stufe II hat drei Rundhütten, der Kessel schwingt über dem Feuer.
4. Heran- und Wegzoomen ohne Ruckeln.
5. Karte lädt nicht spürbar länger.

- **Ausbaustufen, Gruppe A1.3 ✅ (0.14.69):** Holzlager, Steinlager und Schilflager mit den Stufen 2–6 (15 Modelle, gemeinsame Teile `lager-stufen.ts`), jede Stufe mit sichtbarem Füllstand. Vom Spieler freigegeben (24.12.) mit einer Änderung: Mit jeder Stufe wächst auch der Vorrat selbst, nicht nur das Haus. Offen: auf einem echten Handy nicht gemessen. Als Nächstes: Gruppe A1.4 (Werkzeuglager, Waffenkammer, Vorratsgrube).

### Bitte auf dem Handy testen (Ausbaustufen A1.3, Schalter „Neu (Probe)“)
1. Holzlager nach dem Ausbau auf Stufe II ist ein Langhaus aus Lehm, ein Kranbalken hebt Bündel in den Speicher.
2. Steinlager auf Stufe II ist ein runder Hof unter Stroh, der Hebebaum schwenkt einen Stein.
3. Schilflager auf Stufe II ist ein Pfahlhaus voller Garben, am Webrahmen wächst eine Matte.
4. Wird Ware verbraucht, liegt weniger im Lager.
5. Heran- und Wegzoomen ohne Ruckeln.
6. Karte lädt nicht spürbar länger.

- **Ausbaustufen, Gruppe A1.4 ✅ (0.14.70):** Werkzeuglager, Waffenkammer und Vorratsgrube mit den Stufen 2–6 (15 Modelle), jede Stufe mit sichtbarem Füllstand. Vom Spieler freigegeben (24.12.). Neue Regel von ihm: Höhere Stufen und spätere Epochen brauchen mehr Grundfläche, nicht nur Höhe (`docs/GEBAEUDE-BAU.md`). Offen: auf einem echten Handy nicht gemessen. Als Nächstes: Gruppe A1.5.

### Bitte auf dem Handy testen
1. Einstellungen → „Gebäude auf der Karte“ auf „Neu (Probe)“: Sehen die drei Lager nach dem Ausbau auf Stufe II neu aus?
2. Erkennst du von oben, wie voll Werkzeuglager, Waffenkammer und Vorratsgrube sind?
3. Laufen Steinbohrer, Aufzug und Drehkran flüssig?
4. Flackert etwas beim Heranzoomen oder Drehen?
5. Dauert das Laden der Karte spürbar länger als vorher?

- **Ausbaustufen, Gruppe A1.5 ✅ (0.14.71):** Jagdgrund, Sammelplatz und Schilfsammler mit den Stufen 2–6 (15 Modelle, gemeinsame Teile `haus-stufen.ts`). Die Plätze wachsen zum ersten Mal auch in Breite und Tiefe. Vom Spieler freigegeben (24.12.) mit einer Korrektur: Das Schilf am Ufer schwebte an den Enden und steht jetzt im Boden, auch in Stufe 1 und beim Fischer (dort auch die Pfosten). Offen: auf einem echten Handy nicht gemessen.

### Bitte auf dem Handy testen (Ausbaustufen A1.5, Schalter „Neu (Probe)“)
1. Steht das Schilf beim Schilfsammler überall im Boden oder im Wasser, auch von der Seite?
2. Hebt der Kran die Garben aus dem Kahn an Land, und fährt der Kahn danach ins Schilf?
3. Läuft im Jagdgrund der Strohhirsch zwischen den Zielscheiben?
4. Kommt am Sammelplatz ab Stufe II der Apfelkorb am Seil herunter?
5. Heran- und Wegzoomen ohne Ruckeln, auch bei den höheren Stufen?

- **Ausbaustufen, Gruppe A1.6 ✅ (0.14.72):** Steinsammler und Holzfällerplatz mit den Stufen 2–6 (10 Modelle). Die Plätze wachsen auf 8,4 m und 13,5 m, der Wald hält Abstand dazu. Vom Spieler freigegeben (24.12.). Offen: auf einem echten Handy nicht gemessen.

### Bitte auf dem Handy testen (Ausbaustufen A1.6, Schalter „Neu (Probe)“)
1. Rutscht am Holzfällerplatz der Stamm herunter, und hebt ihn der Kran auf den Wagen?
2. Gehen die Tore der Holzhalle auf, bevor der Wagen hineinfährt?
3. Rollt beim Steinsammler der Wagen hinunter und kippt unten aus, ab Stufe IV zwei im Wechsel?
4. Stehen keine Bäume oder Stümpfe im Hof des Holzfällerplatzes?
5. Heran- und Wegzoomen ohne Ruckeln und ohne Flackern?

- **Ausbaustufen, Gruppe A2.1 ✅ (0.14.73):** Ahnenfeuer, Heilerhütte, Lagerhaus und Brunnen mit den Stufen 2–5 (16 Modelle). Die Karte lädt die Ausbaustufen jetzt je Epoche als eigene Datei nach, erst wenn der Spielstand sie braucht. Vom Spieler freigegeben (24.12.) mit einer Korrektur: Heilerhütte und Ahnenfeuer zeigten auf Stufe 2 noch das Modell der Stufe 1 (doppelter Name, jetzt durch einen Test abgesichert). Offen: auf einem echten Handy nicht gemessen. Pause auf Wunsch des Spielers; danach käme Gruppe A2.2.

### Bitte auf dem Handy testen (Ausbaustufen A2.1, Schalter „Neu (Probe)“)
1. Sehen Heilerhütte und Ahnenfeuer nach dem Ausbau auf Stufe II sofort neu aus?
2. Hebt der Kran am Lagerhaus die Ware vom Wagen in die Halle?
3. Erkennst du von oben, wie voll das Lagerhaus ist?
4. Laufen am Brunnen die Wasserstrahlen, und fließt das Wasser vorn wieder ab?
5. Öffnet sich die Karte schneller oder gleich schnell wie vorher?

- **Ausbaustufen, Gruppe A2.2 ✅ (0.14.74):** Förster, Feld, Pferch und Fischer mit den Stufen 2–5 (16 Modelle), alle mit wachsender Fläche. Vom Spieler freigegeben (24.12.) mit einer Korrektur: Auf Stufe 5 lief der Überlauf des Fischbeckens in ein Boot, die Liegeplätze sind versetzt und durch einen Test abgesichert. Offen: auf einem echten Handy nicht gemessen; das Feld in Stufe 5 ist mit rund 196.000 Dreiecken von nah das schwerste. Nächste Gruppe erst auf das Wort des Spielers.

### Bitte auf dem Handy testen (Ausbaustufen A2.2, Schalter „Neu (Probe)“)
1. Sehen alle vier Gebäude nach dem Ausbau auf Stufe II sofort neu aus?
2. Hebt das Netz beim Fischer die Fische aus dem Fluss und lässt sie ins Becken?
3. Fährt der Futterwagen im Pferch durch das offene Tor der Heuscheune?
4. Bleibt die Karte beim Heranzoomen an das Feld flüssig?
5. Schwebt am Ufer nichts, wenn du den Fischer flach von der Seite ansiehst?

- **Ausbaustufen, Gruppe A2.3 ✅ (0.14.75):** Steinbruch, Lehmgrube, Steinmetz und Sägewerk mit den Stufen 2–5 (16 Modelle). Gruben werden breiter und tiefer, Höfe größer, jede Arbeit läuft als geschlossener Kreislauf mit Wagen, die durch offene Tore fahren. Vom Spieler freigegeben (24.12.). Offen: auf einem echten Handy nicht gemessen; der Steinbruch ist mit rund 133.000 Dreiecken von nah der schwerste der Gruppe. Nächste Gruppe erst auf das Wort des Spielers.

### Bitte auf dem Handy testen (Ausbaustufen A2.3, Schalter „Neu (Probe)“)
1. Sehen alle vier Gebäude nach dem Ausbau auf Stufe II sofort neu aus?
2. Fährt der Wagen im Steinbruch auf der Schrägbahn aus der Grube bis ins Haus?
3. Wird die Lehmgrube mit jeder Stufe sichtbar größer und tiefer, ohne Lücken am Rand?
4. Sägt die Steinsäge beim Steinmetz den Block von oben nach unten durch?
5. Rollt im Sägewerk der Stamm vom Wagen auf die Bahn und kommt als Bretter zurück?
6. Fließt das Wasser am Rad des Sägewerks (ab Stufe IV) vorn wieder ab?

- **Ausbaustufen, Gruppe A2.4 ✅ (0.14.76):** Köhlerei, Brennofen, Steinofen und Töpferei mit den Stufen 2–5 (16 Modelle). Höfe, Öfen, Ladung und Auslagen wachsen mit jeder Stufe, jede Arbeit läuft als geschlossener Kreislauf. Nach Rückmeldung (25.12.): Masten stehen frei neben den Pfeilern (auch bei A2.3), Eingänge führen bis zur Arbeit, Kohlenlager der Köhlerei neu. Vom Spieler freigegeben (25.12.). Offen: auf einem echten Handy nicht gemessen; am schwersten sind Töpferei und Köhlerei mit rund 100.000 Dreiecken von nah. Nächste Gruppe (A2.5) erst auf das Wort des Spielers.

### Bitte auf dem Handy testen (Ausbaustufen A2.4, Schalter „Neu (Probe)“)
1. Sehen alle vier Gebäude nach dem Ausbau auf Stufe II sofort neu aus?
2. Kippt der Aufzug der Köhlerei das Holz oben in den Meiler, und rutscht unten Kohle in den Wagen?
3. Fahren beim Brennofen helle Ziegel hinein und rote heraus, jeweils durch ein offenes Tor?
4. Kommen beim Steinofen braune Brote aus dem Ofen und landen im Korb?
5. Läuft der Drehtisch der Töpferei ruhig weiter, und senkt sich die Haube nur über ein stehendes Gefäß?
6. Bleibt die Karte beim Heranzoomen an Brennofen und Töpferei flüssig?

- **Ausbaustufen, Gruppe A2.5 (gebaut, Freigabe offen):** Spitzenmacher, Rüstmacher, Seilerei und Gerberei mit den Stufen 2–5 (16 Modelle). Höfe, Werkstätten, Maschinen und Auslagen wachsen mit jeder Stufe, jede Arbeit läuft als geschlossener Kreislauf. Fahnenmasten bei Holzfällerplatz und Steinsammler stehen jetzt frei. Offen: auf einem echten Handy nicht gemessen. Danach Pause (Spieler, 25.12.: „danach stop“), nächste Gruppe (A3.1) erst auf das Wort des Spielers.

### Bitte auf dem Handy testen (Ausbaustufen A2.5, Schalter „Neu (Probe)“)
1. Sehen alle vier Gebäude nach dem Ausbau auf Stufe II sofort neu aus?
2. Rutschen beim Spitzenmacher die Knollen auf das Band, und fallen fertige Spitzen in die Kiste?
3. Wandern beim Rüstmacher die Panzer ruhig durch Feuer, Bottich und Bürsten?
4. Entsteht in der Seilerei hinter dem Wagen das Seil, und zieht die Trommel es danach ein?
5. Tauchen in der Gerberei die Häute in die Becken und kommen in neuer Farbe heraus?
6. Bleibt die Karte beim Heranzoomen an Seilerei und Gerberei flüssig?
