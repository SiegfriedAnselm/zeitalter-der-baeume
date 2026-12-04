# Projekt: Zeitalter der Bäume

Handy-Incremental-Spiel, das nur aus radialen Skillbäumen besteht. Das vollständige Design steht in `SPIELDESIGN.md` – das ist die Quelle der Wahrheit. `prototyp-v2.html` ist der alte Prototyp und nur optische Referenz (Farben, Dorf-Übersicht als radialer Baum).

## Arbeitsweise (wichtig für lange, unbeaufsichtigte Läufe)

- Arbeite die **Meilensteine unten der Reihe nach** ab, ohne Rückfragen. Wenn etwas unklar ist: sinnvoll entscheiden, in `ENTSCHEIDUNGEN.md` notieren (eine Zeile pro Entscheidung, mit Begründung) und weitermachen.
- Nach **jedem Meilenstein**: Tests und Typprüfung laufen lassen, Fehler beheben, `PROGRESS.md` aktualisieren (was fertig ist, was offen ist, bekannte Probleme), dann **git commit** mit klarer Nachricht.
- Nie Arbeit verwerfen, die bereits committet ist. Nach jedem Commit automatisch nach origin/main pushen (`git push origin main`; schlägt er fehl: in `PROGRESS.md` notieren, nie force-pushen). Sonst nichts veröffentlichen, nichts außerhalb des Projektordners anfassen.
- Wenn ein Meilenstein feststeckt: Problem in `PROGRESS.md` beschreiben und mit dem nächsten Meilenstein weitermachen.

## Technik

- **Datengetrieben:** Alle Inhalte (Reiche, Kategorien, Knoten, Ketten, Kosten, Effekte, Zeitalter, Turmtypen, Einheiten) liegen in `src/data/` als typisierte Objekte. Die Engine (`src/engine/`) kennt keine konkreten Inhalte. Balancing-Konstanten zentral in `src/data/balance.ts`.
- Spiellogik getrennt von der Oberfläche (Engine ist ohne Browser testbar).
- Speichern in localStorage mit Versionsnummer und Migrationen. Offline-Fortschritt beim Laden.
- `npm run sim`: Bot-Spieler, der gierig kauft, simuliert z. B. 12 Spielstunden und gibt aus, wann welches Zeitalter erreicht wird, wie viele Level es gibt und wo es hängt. Nach jedem Inhalts-Meilenstein laufen lassen und grob balancieren. Es gibt **keine Zielzeiten** mehr: Das Spiel dauert, so lange es dauert (mehrere hundert Stunden sind erwünscht). Die einzige Zeitregel: **keine langen Stillstände** (erste 30 min höchstens 2–3 min ohne bezahlbaren Kauf, danach höchstens 5 min), siehe `UMBAU-PLAN.md` Abschnitt 3.
- **Freie Entscheidungen und unterschiedliche Spiele** sind ein Kernziel: kein stur vorgegebener Weg, jede Wahl verändert sichtbar etwas. Umgesetzt regelbasiert in den Daten, ohne KI zur Laufzeit (Details `UMBAU-PLAN.md` Abschnitt 3).

## Sprache und Stil

- Alle Texte im Spiel auf **Deutsch**. Code und Bezeichner auf Englisch.
- Mobile-first (Hochformat, 360–430 px Breite), Tippziele mindestens 44 px, Dunkel- und Hellmodus.

## Meilensteine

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
