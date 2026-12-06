# Meilensteine Runde 1 (erledigt, archiviert)

Aus `CLAUDE.md` hierher verschoben in Runde 3, Phase 2.4 (0.8.1). Umsetzung: `PROGRESS.md`, Meilensteine 1–10.


Diese Liste ist vollständig umgesetzt (siehe `PROGRESS.md`, Meilensteine 1–10). Runde 2 (Phasen 1–5, bis 0.6.0) steht in `docs/archiv/UMBAU-PLAN-Runde2.md`. Neue Arbeit folgt nur noch `UMBAU-PLAN.md` (Runde 3).

1. **Grundgerüst:** Vite-Projekt, Engine-Grundlagen (Spielzustand, Tick, Rohstoffe, Knoten mit Stufe und Level 1–5, Kostenformeln, Speichern, Offline), Tests dafür.
2. **Navigation:** Ebene 1 (Dorf + Reiche, radial, Zeitalter-Ringe), Ebene 2 (Reich als radialer Baum), Ebene 3 (Kategorie als Kette/Liste), Breadcrumb, Bottom Sheet, Zoom/Verschieben. Sichtbarkeit: nur Erreichbares sichtbar, Nachbarn als „???“.
3. **Holz-Kette komplett** (Förster, Holzfäller, Sägewerk, Plattenwerk, Holzlager) mit Engpass-Logik und dem langsamen Start aus Abschnitt 13 des Designs. Das muss sich gut anfühlen, bevor es weitergeht.
4. **Alle Rohstoff-Ketten für Zeitalter 1–3** (Nahrung, Stein, Kupfer/Zinn/Bronze, Eisen/Kohle, Gold, Wissen) und Zeitalter-Aufstieg mit Doktrin.
5. **Held:** Klassenwahl Nahkampf/Fernkampf, Unteräste Angriff, Verteidigung, Fähigkeiten (klassenabhängig, aktiv mit Abklingzeit), Führung, Ausrüstung.
6. **Verteidigung und Wellen:** Mauern, Türme mit Typen je Zeitalter und Spezialisierungswahl, Fallen, abstrakte Kampfsimulation, Gegnertypen, Bosse, Auto-Wellen.
7. **Gebäude und Militär:** Gebäude-Reich, Einheiten mit Angriff/Verteidigung/Leben/Tempo.
8. **Wissen (Forschung mit Zeit und Heureka), Glaube & Kultur, Wunder**, dazu der Rahmen für alle 9 Zeitalter (Inhalte für 4–9 erst grob, aber spielbar und unendlich skalierend).
9. **Prestige** „Neues Zeitalter der Menschheit“ mit Vermächtnis-Baum.
10. **Feinschliff:** Balancing per `npm run sim`, Animationen, PWA (Manifest, Offline-Cache), Export/Import des Spielstands.
