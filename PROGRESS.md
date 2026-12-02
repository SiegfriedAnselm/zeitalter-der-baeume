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

## Offen
- Meilensteine 3–10.

## Bekannte Probleme
- keine
