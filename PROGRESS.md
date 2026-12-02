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

## Offen
- Meilensteine 4–10.

## Bekannte Probleme
- keine
