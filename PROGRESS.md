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

## Offen / Ideen für später
- Wellen: Der Bot hängt ohne Prestige lange um Welle 19 (2–5 h) und erreicht nach 20 h etwa Welle 59; der Gegnerschaden (×1,15/Welle) überholt die Mauer schnell. Spielbar, aber für echte Spieler beobachten.
- Bronzezeit: Getreide/Mehl/Brot/Zinn liegen oft am Lagerlimit, Kupfer und Stämme sind knapp.
- Zeitalter 7–9 nur grob durchsimuliert (Sim erreicht Industrie nach ≈ 25 h); Inhalte dort bewusst schlicht.
- Bot ist gierig und kauft Militär erst spät; echte Spieler können das anders gewichten.

## Bekannte Probleme
- keine
