# Projekt: Zeitalter der Bäume

## 1. Projekt

Handy-Incremental-Spiel nur aus radialen Skillbäumen, mit **10 Epochen** (1 Urzeit, 2 Jungsteinzeit, 3 Bronzezeit, 4 Eisenzeit (Antike), 5 Mittelalter, 6 Renaissance, 7 Industrialisierung, 8 Moderne, 9 Zukunft, 10 Zeitalter der Magie und des Glaubens). Arbeitsplan ist **`UMBAU-PLAN.md`** (Runde 3, Phasen in Abschnitt 4); das vollständige Design steht in `SPIELDESIGN.md`. `prototyp-v2.html` ist nur optische Referenz (Farben, Dorf als radialer Baum).

**Rangfolge bei Widersprüchen:** `UMBAU-PLAN.md` → Designentscheidungen → Produktionsketten → Armee-Strategie → `VERFLECHTUNG.md` → `SPIELDESIGN.md` → `PROJEKTWISSEN.md` → `ENTSCHEIDUNGEN.md`.

## 2. Ordner-Landkarte

**Engine** `src/engine/` (ohne Browser testbar, kennt keine Inhalte)
- `game.ts` – Klasse `Game`: Zustand, Nachschlage-Tabellen, Rohstoff-Helfer (res/spend/gain/cap), öffentliche Schnittstelle; reicht die Logik an `game/` weiter:
  - `game/conditions.ts` Bedingungen, Sichtbarkeit/„???“, Entdecken, Hürden, Benötigt-Liste
  - `game/effects.ts` Kennzahlen aus Effekten, Lagergrenzen, Querverbindungen, Aufklärung, Kostenfaktoren
  - `game/production.ts` Tick, Rezepte, Puffer, Verschleiß/Werkzeuge, Wald, Auslastung, Wird-gebraucht-für
  - `game/shop.ts` Kaufinfo, Kaufen, Knotennamen, Wahlen
  - `game/waves.ts` Wellen, Auto-Wellen, Prognose, Fähigkeiten · `game/research.ts` Forschung, Heureka
  - `game/sources.ts` Herkunft je Rohstoff (`sourcesOf`), fehlende Kosten, Rezept-Ampel · `game/flows.ts` Produktionslinien (Lieferant → Abnehmer) · `game/build.ts` Bauzeiten, Bauschlange, Bauarbeiter · `game/energy.ts` Energie (Einheiten, Zuteilung, Unterhalt; inhaltsfrei) · `game/age.ts` Epochen-Aufstieg · `game/prestige.ts` Prestige/Vermächtnis · `game/machine.ts` `isMachine`
- `formulas.ts` Kosten-/Effektformeln · `recipes.ts` Rezepte aus Effekten · `combat.ts` Kampfsimulation, Held-/Einheitenwerte · `army.ts` Ausbildung, Miliz, Verluste · `residents.ts` Bewohner, Arbeitsplätze, Lernen
- `state.ts` neuer Zustand, (De-)Serialisierung · `save.ts` Speichern, Laden, Offline, Export/Import · `rng.ts` Zufall mit Startwert · `num.ts` Decimal, Zahlenformat · `types.ts` alle Typen · `validate.ts` Inhaltsprüfung · `bot.ts` Bot für die Sim

**Daten** `src/data/` (alle Inhalte; `index.ts` setzt sie zusammen)
- `balance.ts` alle Balancing-Zahlen · `migrations.ts` Spielstand-Migrationen · `changelog.ts` Versionshinweise im Spiel
- `ages.ts` Epochen, Doktrinen, Offline · `energy.ts` Energie-Arten (Ochsen) · `realms.ts` Reiche · `categories.ts` Kategorien (Wirtschaft: Logistik, Werkzeuge, Waffenkammer; Lagerung: `st_*`) · `resources.ts` Güter, Lager · `recipes.ts` Rezepte · `research.ts` Forschung · `professions.ts` Berufsbaum (Epoche 1–10) · `guilds.ts` Gilden, Tätigkeiten je Knoten · `combat.ts` Gegner, Wellen, Einheiten · `goals.ts` Zielleiste · `labels.ts` Kennzahl-Texte
- `levels.ts` „Level n = n Ressourcen“ · `costs.ts` Kostengüter je Epoche · `weave.ts` Verflechtung (Hürden, Querverbindungen)
- `nodes/` Knoten je Kette/Reich: `wood` `food` (inkl. Weide) `stone` `items` (Schilf, Rüstmacher) `tools` `metal` (Bronze, Eisen, Gold) `later` (Epoche 4–9: Marmor, Stahl, Druck, Industrie, Öl, Zukunft) `lore` (Wissen) `economy` (Logistik) `defense` `military` (Gebäude-Reich + Einheiten) `hero` `faith` `legacy`

**Oberfläche** `src/ui/`
- `App.tsx` Rahmen, Leiste, Navigation · `store.ts` Spiel-Instanz, Speichern · `RadialTree.tsx` radialer Baum · `describe.ts` Texte zu Effekten/Bedingungen
- `views/` Ebenen: `village.tsx` (1 Dorf), `realm.tsx` (2 Reich), `category.tsx` (3 Kategorie, Knotenkarten), `hero.tsx` (Wahlen, Fähigkeiten, Held), `professions.tsx` (Berufsbaum, Berufs-Blatt), `common.tsx` (Ringe, Status, Benötigt-Liste); `views.tsx` sammelt die Exporte
- `sheets/` Blätter: `node.tsx` Knoten, `village.tsx` Dorf/Aufstieg/Prestige, `resource.tsx` Rohstoff/Nahrung, `settings.tsx`, `offline.tsx`, `cost.tsx` Kosten-Chips; `sheets.tsx` sammelt die Exporte
- `help.tsx` ?-Knopf, „Woher?“, fehlende Kosten mit Sprung · `build.tsx` Bauleiste, Bauschlange, Bauarbeiter, Bau im Knoten-Blatt · `energy.tsx` Energie verteilen (Tafel, Leiste, Knoten-Block) · `guilds.tsx` Bewohner/Gilden · `army.tsx` Ausbildung · `waves.tsx` Wellen-Tafel · `research.tsx` Forschung · `title.tsx` Startbildschirm · `icons.tsx` · `styles.css`

**3D-Karte:** `src/map3d/` (`main.ts`, `layout.ts`, `models.ts`, `link.ts`, `merge.ts`), Gebäude im Code `src/map3d/bau/` (`kit.ts` Baukasten, `teile.ts` feine Teile und helle Texturen, `urzeit.ts` gemeinsame Teile der Urzeit, `krieger.ts` Kriegerteile der Urzeit, `jungstein.ts` gemeinsame Teile der Jungsteinzeit, `bronze.ts` gemeinsame Teile der Bronzezeit (Rahmen: `bronzehof.ts`), `antike.ts` gemeinsame Teile der Antike (Marmor, Säulen, Gebälk, Dächer, Figuren, Bäume; Rahmen mit Mauern, Pflaster, Brunnen: `antikhof.ts`; Rundbauten, Zahnräder, Schrift, Masken, Pferde: `kultur.ts`; Schmieden: glühendes Metall, Funken, Dampf, Amboss, Schwerter, Schilde, Werkzeug: `esse.ts`; Minen: Berge, Stollenportale, Loren: `bergwerk.ts`; Ägypten: Pyramidenmantel, Bildzeichen, Papyrussäulen, Sphinx, Palmen, Barke: `aegypten.ts`), `mittelalter.ts` gemeinsame Teile des Mittelalters (Mauern mit Öffnungen, Fachwerk, Ziegeldächer, Zinnen, Rundtürme, Wappen; Vorbild `burg.ts`), `gotik.ts` gotische Teile (Maßwerkfenster, Buntglas, Rosette, Portale, Fialen, Strebewerk, Figuren, Turmhelm; Vorbild `kathedrale.ts`), `renaissance.ts` gemeinsame Teile der Renaissance (Fassaden mit Kreuzfenstern, Rustika, Pilaster, Sternenfries, Arkaden, Balustraden, Pfannendächer, Kuppeln, Uhr; Vorbilder `palazzo.ts`, `sternwarte.ts`), `baumwerk.ts` Wendeltreppe und Plattform am Ahnenbaum, `landbau.ts` Äcker und Weiden (Getreide, Furchen, Heu, Tröge), `weide.ts` Weiden (Gras, Mauer, Zäune, Tor, offener Stall, Joch, Pflug), `flur.ts` Äcker und Koppeln, die mit den Epochen dazukommen (Tabelle `mapPlots` in `src/data/map.ts`; die des Mittelalters in `mittelflur.ts`, gemeinsame Ackerteile in `acker.ts`), `landgut.ts` Landwirtschaft des Mittelalters (Reetdach, Boxen, Leiterwagen, Räderpflug, Schäferkarren, Tränken, Heide, Fackelpfosten; Vorbild `gestuet.ts`), `stahl.ts` Stahl des Mittelalters (Gussrinne, Barren und Bündel, Karren, Seilrolle, Hammerschlag, dunkler Raum hinter Toren; Vorbild `stahlschmiede.ts`), `fels.ts` Stein und Gruben (Blöcke, Halden, Leitern, Reliefs; Löcher im Gelände: `boden.ts`), `ofen.ts` Ofenteile (Glut und Flammen, Ofenmund, Kohle, Ziegel), `holz.ts` Bretter und Spaltholz, `leder.ts` Panzer, Helme und Häute, `fasern.ts` Seile, Netze und Reusen, `ufer.ts` Uferböschung und Einbaum, `werkhof.ts` Rahmen für Werkplätze (Banner, Fackeln, bewegte Teile), `ahnenbaum.ts` Ahnenbaum je Hauptgebäude-Stufe, `palisade.ts` Palisadenwall und Tore, `lager.ts` Lagerteile und Füllstand (`stock`), `detail.ts` Nah-/Fern-Umschaltung, `erz.ts` Bergbau und Metall (Fels, Stollen, Erzhaufen, Barren, Tiegel, Gebläse), `fliessen.ts` was fließt und rutscht (Wasser in Rinnen, flüssiges Metall, das Formen füllt und erkaltet, rutschende Brocken, Zeitpläne für Abläufe), `wasserbau.ts` Wasserbauten der Antike (Aquädukt auf Bögen mit Rinne, fallende Tropfen), `weben.ts` (Webstühle mit wachsendem Tuch, wehende Tücher, Garn), `pfeilbogen.ts` (Pfeile, Bogenstäbe, Bogen, der sich biegt), `salz.ts` (Salzkegel, Salzkörbe, Schinken, verschlossene Töpfe, rieselndes Salz), `arbeit.ts` vorgemerkte Arbeitsplätze für die Menschen aus Phase 6.9, Vorbild `windmuehle.ts`), Bebauungsplan `src/data/map.ts`, Tabelle `docs/KARTE.md` (`npm run karte:doc`).

**Tests** `tests/*.test.ts` (Vitest, `fixture.ts`, `map-ids.json`). **Skripte** `scripts/`: `sim.ts` (`npm run sim`), `shots.ts` (UI-Rauchtest, `npx tsx scripts/shots.ts <ordner> [szenario]`, `LIGHT=1` für hell), `pwa-check.ts`, `icons.ts`, `karte-doc.ts`. Temporäres nach `.tmp/` (gitignoriert).

**Dokumente:** `docs/` Designentscheidungen, Produktionsketten, Armee-Strategie, `REZEPTE.md` (alle Güter E1–10), `KARTE.md`, **`GEBAEUDE-BAU.md` (wer baut welches Gebäude wann, Qualität, Stand)**, `prompts-aufwendig/` (Beschreibungen aufwendiger Gebäude), `spieltest-0.8.0/` (Notizen und Bilder des Spielers), `archiv/` (Plan Runde 2, Meilensteine Runde 1 in `MEILENSTEINE-Runde1.md`). Im Hauptordner: `UMBAU-PLAN.md`, `SPIELDESIGN.md`, `VERFLECHTUNG.md`, `PROGRESS.md`, `ENTSCHEIDUNGEN.md`, `PROJEKTWISSEN.md`.

## 3. Ablauf jeder Phase

1. **Lesen:** diese Datei, die Phase in `UMBAU-PLAN.md` samt Abschnitt 2 und 3, `PROGRESS.md`, `ENTSCHEIDUNGEN.md` und die Abschnitte der Dokumente in `docs/` (sowie `SPIELDESIGN.md`, `VERFLECHTUNG.md`), auf die die Phase verweist. Im Zweifel lieber mehr lesen. Die Landkarte zeigt, welche Dateien betroffen sind.
2. **Analysieren:** betroffene Dateien bestimmen; Unklares selbst entscheiden und in `ENTSCHEIDUNGEN.md` notieren (eine Zeile mit Begründung), keine Rückfragen.
3. **Umsetzen:** datengetrieben (Inhalte in `src/data/`, Zahlen in `balance.ts`, Engine ohne Inhalte und ohne Browser testbar, Spiellogik getrennt von der Oberfläche); Zufall nur über den gespeicherten Zufallsgenerator mit Startwert; jede Zustandsänderung = neue Spielstand-Version + Migration + Ladetest (Ausnahme: im Plan angekündigter Neustart); keine Tests löschen oder abschwächen (abgelöste Regeln umschreiben, Zeile in `ENTSCHEIDUNGEN.md`).
4. **3D-Karte anpassen:** neue Gebäude/Epochen auf ihre Plätze aus `src/data/map.ts` (Regel aus Phase 1.5).
5. **Prüfen lassen (Antigravity):** selbst nur `npm run typecheck` und gezielt die Tests der geänderten Stellen. Dann in `.tmp/agy-auftrag.md` kurz notieren, welche Phase, was geändert wurde, was besonders zu prüfen ist und welches `scripts/shots.ts`-Szenario passt – und anhalten, ohne zu committen. Der Stop-Hook `scripts/agy-check.sh` lässt Antigravity alles prüfen (Tests, Build, Sim, Fotos hell/dunkel; Rolle in `GEMINI.md`) und gibt den Bericht als neue Aufgabe zurück: bei **FEHLER** jeden Punkt selbst nachprüfen, echte Fehler beheben, wieder anhalten; bei **OK** weiter mit Schritt 6. Ist der Hook aus oder meldet er, dass Antigravity fehlt, selbst prüfen wie bisher: `npm test`, `npm run build`, `npm run sim` (Stillstand, „jede Minute etwas Neues“, zwei Bots), UI-Rauchtest mit `scripts/shots.ts` auf 360 px hell und dunkel, Fotos ansehen, Konsolenfehler beheben.
6. **Doku:** `PROGRESS.md` (fertig, offen, bekannte Probleme, neue Entscheidungen, **„Bitte auf dem Handy testen“** mit 5–10 Punkten), `SPIELDESIGN.md` ([GEPLANT] → umgesetzt), Version in `package.json`, Eintrag in `src/data/changelog.ts`.
7. **Commit** mit klarer Nachricht und `git push origin main`; nie force-pushen; schlägt der Push fehl, in `PROGRESS.md` notieren.
8. **Kurze Antwort** an den Spieler (höchstens ca. 10 Zeilen): was geändert wurde, was er testen soll, Rückfragen. Danach anhalten – immer nur eine Phase pro Auftrag.

## 4. Feste Regeln

- Phasen aus `UMBAU-PLAN.md` der Reihe nach, je Auftrag eine, ohne Rückfragen.
- **Alle Gebäude der 3D-Karte (Phasen 6.6, 11.5, 12.5, 13.5) baut Claude selbst** (Spieler, 22.12.2026), nicht Gemini. Reihenfolge, Gruppen, Qualität und Ablauf stehen in `docs/GEBAEUDE-BAU.md`; Start erst auf das Wort des Spielers. Auch 6.7–6.9 und den Karten-Teil von 6.11 baut Claude; bei Tieren und Menschen erst die Probe zu Beginn von 6.8.
- Nie committete Arbeit verwerfen. Nichts außerhalb des Projektordners anfassen, außer dem Push nach origin nichts veröffentlichen.
- Steckt etwas fest: in `PROGRESS.md` beschreiben, committen, Rest der Phase fertig machen.
- Texte im Spiel auf **Deutsch**, Code und Bezeichner auf Englisch.
- Mobile-first (Hochformat, 360–430 px), Tippziele ≥ 44 px, Dunkel- und Hellmodus.
- Spielstand in localStorage mit Versionsnummer und Migrationen, Offline-Fortschritt beim Laden.
- Die **Leitlinien für alle Inhalte** (freie Entscheidungen regelbasiert ohne KI zur Laufzeit, Factorio-Anteil, Level n = n Ressourcen, keine Zielzeiten, Stillstand- und „jede Minute etwas Neues“-Regel) stehen in `UMBAU-PLAN.md` Abschnitt 3 und gelten in jeder Phase.
- Meilensteine Runde 1 (erledigt): `docs/archiv/MEILENSTEINE-Runde1.md`; Plan Runde 2: `docs/archiv/UMBAU-PLAN-Runde2.md`.
