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
