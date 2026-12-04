# Rezepte und Güter – Epoche 1 bis 10

Stand: Runde 3, Phase 0 (Epoche 1–4) und Phase 0b (Epoche 5–10, 04.12.2026). Grundlage: `docs/Produktionsketten Zeitalter der Baeume.md` (**PK**), `UMBAU-PLAN.md` Abschnitt 2.3, der heutige Code (`src/data/`, Version 0.6.0) und `SPIELDESIGN.md`. Aus dieser Liste werden in Phase 2–6 (Epoche 1–4) und Phase 10–13 (Epoche 5–10) die Rezepte in `src/data/` gebaut.

**Lesart**
- **Herkunft:** *Abbau* (Gebäude ohne Inputs außer Verschleiß) oder *Rezept* (Inputs → Outputs) oder *Nebenprodukt*.
- **Mengen** sind Mengen je Arbeitsgang, alle **Startwerte zum Balancen**. Wo der heutige Code andere Mengen hat, steht „heute: …“ dabei.
- **Energie:** *Muskel* = Grundtempo. Ab Epoche 3 können Gebäude mit Anschluss von Ochsen (Pflug, Göpel) profitieren, ab Epoche 4 vom Wasserrad (je Rad 2 Gebäude).
- **Verderb** gilt erst **ab Epoche 3** (vorher verdirbt nichts): *schnell* / *mittel* / *langsam* / *kaum* / – (verdirbt nicht).
- **Nährwert** nur bei essbaren Sorten (zählt zum Nahrungsvorrat, `SPIELDESIGN.md` Abschnitt 7).
- **Abnehmer:** Zahl in Klammern = Epoche des Abnehmers. Kürzel: **R** Rezept-Input, **K** Baukosten/Level-Kosten (Level n = n Ressourcen), **V** Verschleiß/laufender Bedarf, **E** Einheiten (Ausbildung, Ausrüstung), **T** Tribut beim Aufstieg, **M** Epochen-Meilenstein. Ziel: **mindestens 3 Abnehmer in der eigenen Epoche**; wo das ein Nebenprodukt der Epochen 1–3 nicht schafft, ist das gewollt (es verfällt einfach, PK 0.4) und vermerkt.
- **Nahrungssorten** haben immer den Sammel-Abnehmer **Nahrungsvorrat** (Bewohner-Aufnahme, Ausbildung, Bauten mit „Nahrung“, Wellen-Proviant der Soldaten); er zählt als ein Abnehmer.
- **Quelle:** *PK* = aus den Produktionsketten, *heute* = so im Spiel, *Plan* = UMBAU-PLAN 2.3, **ergänzt** = in Phase 0 gefüllte Lücke (Begründung in `ENTSCHEIDUNGEN.md`).

---

## Epoche 1 – Urzeit

Berufe: Jäger, Sammler, Holzfäller. Energie: Muskelkraft. Kein Verderb. Engpass: Fasern → Seil; Feuerstein (Werkzeug **oder** Speer).

| Gut | Ep. | Herkunft | Gebäude | Beruf | Inputs | Output | Nebenprodukt | Energie | Verderb | Abnehmer (mind. 3) | Quelle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Bäume (Waldbestand) | 1 | Abbau: wächst von selbst langsam nach (2/min), ab E2 aus Setzlingen | Wald-Knoten | – | – | +2 Bäume/min (bis Waldgrenze) | – | – | – | R Holzfäller fällt (1); V Jäger-Tempo hängt am Waldbestand: Wild braucht Wald (1, **ergänzt**); V Sammler-Tempo hängt am Waldbestand (1, **ergänzt**) – in der Urzeit höchstens −25 %, ab Epoche 2 volle Wirkung (Spieler, Phase 0b); R Förster pflanzt nach (2) | Plan, ergänzt |
| Holz | 1 | Abbau | Holzfällerplatz (Wald) | Holzfäller | 1 Baum; V Steinaxt ab L4 | 4 Holz (heute: 5 Stämme) | 1 Rinde | Muskel | – | R Lagerfeuer: Braten, Wissen (1); R Werkplatz: Steinaxt, Steinhammer, Grabstock, Knochenspeer (1); K Palisade, fast alle L1 (1); R Köhlerei, Sägewerk, Steinofen (2); T 1→2 | PK, heute (Stämme) |
| Rinde | 1 | Nebenprodukt | Holzfällerplatz | Holzfäller | – | – | (aus Holz) | – | – | R Werkplatz: Bast 2 Rinde → 1 Faser (1, **ergänzt**); K Vorratsgrube L2, Langhaus L2 (Rindendach, 1, **ergänzt**); K Holzfäller L3 (1, **ergänzt**); R Gerberei: Gerbstoff (2) | PK, ergänzt |
| Fleisch | 1 | Abbau | Jagdgrund | Jäger | V Knochenspeer (1 je 30 Gänge) | 2 Fleisch | 1 Fell + 1 Knochen | Muskel | schnell; Nährwert 2 | R Lagerfeuer: gebratenes Fleisch (1); Nahrungsvorrat (1); E Krieger mit Knochenspeer, laufend (1, PK Anhang B); T 1→2; R Pökelei (3), Räucherei (4) | PK |
| Fell | 1 | Nebenprodukt | Jagdgrund (ab E2 auch Pferch, ab E3 Viehweide) | Jäger | – | – | (aus Fleisch) | – | – | K Langhaus/Wohnhaus L2 (Decken, 1, **ergänzt**); E Keulenkrieger „ausgerüstet“: Fellumhang (1, **ergänzt**); K Held-Rüstung Stufe I L2 (1, **ergänzt**); R Gerberei (2) | PK, ergänzt |
| Knochen | 1 | Nebenprodukt | Jagdgrund | Jäger | – | – | (aus Fleisch) | – | – | R Werkplatz: Knochenspeer (1); K Held-Waffe Stufe I L2: Knochenkeule (1, **ergänzt**); K Sammler L3: Knochennadel (1, **ergänzt**); R Ahnenfeuer (2, **ergänzt**); R Leimsiederei (3) | PK, ergänzt |
| Beeren | 1 | Abbau | Sammelplatz | Sammler | V Grabstock ab L4 | 2 Beeren | – | Muskel | schnell; Nährwert 1 | Nahrungsvorrat (1); V Fallen: Köder, Forschung „Fallen“ gibt Jäger +Tempo, solange Beeren da sind (1, **ergänzt**); K Lagerfeuer L2 (Beerensud, 1, **ergänzt**); R Heilerhütte: Heiltee (2, **ergänzt**) | PK, ergänzt |
| Fasern | 1 | Abbau | Sammelplatz | Sammler | – | 1 Faser | – | Muskel | – | R Lagerfeuer: Seil (1); K Sammler L2: Tragenetz (1, **ergänzt**); K Jäger L2: Schlingen (1, **ergänzt**); R Seilerei (2); K Fischer L1: Netz (2) | PK, ergänzt |
| Feuerstein | 1 | Abbau, selten | Sammelplatz (1 von 4 Gängen), Steinsammler (1 von 8, **ergänzt**) | Sammler | – | 1 Feuerstein | – | Muskel | – | R Werkplatz: Steinaxt, Schaber, Pfeilspitzen (1); K Lagerfeuer L1 (Feuer machen) (1, **ergänzt**); K Jäger L4 (Feuersteinklinge, 1, **ergänzt**) | PK, ergänzt |
| Steine (Lesesteine) | 1 | Abbau | Steinsammler (ab E2 auch Steinbruch) | Sammler | – | 1 Stein (heute 6/min) | selten Feuerstein (**ergänzt**) | Muskel | – | R Werkplatz: Steinhammer (1); K Lagerfeuer (Feuerstelle), Palisade L2+, Vorratsgrube (1); R Steinmetz: Quader (2); K Feld L2 (2) | heute, Plan |
| Schilf | 1 | Abbau | Schilfsammler (Ufer) | Sammler | – | 1 Schilf (heute 8/min) | – | Muskel | – | R Lagerfeuer: Seil aus 2 Schilf + 1 Faser (1, **ergänzt**); K Tragekörbe (1); K Langhaus L2 (Dach, 1); R Seilerei (2) | heute, Plan |
| Seil | 1 | Rezept | Lagerfeuer (ab E2 auch Seilerei: 2 Schilf/Fasern → 1) | Sammler (E2 Bauer) | 3 Fasern | 1 Seil | – | Muskel | – | R Werkplatz: Steinwerkzeuge, Knochenspeer (1); K Palisade (1); K Level 3 fast aller Gebäude (1); V Fischer (2); R Bogen (3) | PK, heute |
| Steinaxt | 1 | Rezept | Werkplatz | Holzfäller | 1 Feuerstein + 1 Holz + 1 Seil (heute: 1 Stamm + 2 Steine + 1 Seil) | 1 Steinaxt | – | Muskel | – | V Holzfäller (1); K Holzfäller L2 (1); V Spaltplatz/Sägewerk (2); T 1→2 (als Steinwerkzeug) | PK, heute |
| Steinhammer | 1 | Rezept | Werkplatz | Holzfäller | 1 Holz + 1 Stein + 1 Seil (heute: 2 Seile) | 1 Steinhammer | – | Muskel | – | K Palisade L3 (1, **ergänzt**); K Bewohner ab dem 30. (heute); V Steinbruch, Steinmetz (2); V Kupfer-, Zinnmine (3) | heute |
| Grabstock | 1 | Rezept | Werkplatz | Holzfäller | 2 Holz | 1 Grabstock | – | Muskel | – | V Sammler ab L4 (1); K Sammler L2 (1, **ergänzt**); V Feld (2); K Lehmgrube (2) | heute |
| Schaber | 1 | Rezept | Werkplatz | Jäger | 1 Feuerstein + 1 Stein (heute: 2 Steine) | 1 Schaber | – | Muskel | – | K Jäger L3: Felle abziehen (1, **ergänzt**); V Gerberei (2, **ergänzt**); V Plattenwerk, Bogenbauer (3) | heute, ergänzt |
| Knochenspeer | 1 | Rezept | Werkplatz | Jäger | 2 Knochen + 1 Holz + 1 Seil | 1 Knochenspeer | – | Muskel | – | V Jäger (1); E Knochenspeer-Krieger (1); K Palisade mit Speerstellung L2 (1, AS); E Speerträger (2) | PK, AS |
| Pfeilspitzen | 1 | Rezept | Werkplatz (heute Spitzenmacher) | Jäger | 1 Feuerstein (heute: 1 Stein) | 3 Pfeilspitzen | – | Muskel | – | E Steinschleuderer „ausgerüstet“ (1, heute); K Jäger L5, Sammler L5, Schilfsammler L4 (1, heute); R Pfeile (3) | heute |
| Gebratenes Fleisch | 1 | Rezept | Lagerfeuer | Sammler (Jäger) | 2 Fleisch + 1 Holz | 2 gebratenes Fleisch | – | Muskel | mittel; Nährwert 3 | Nahrungsvorrat (1); E Kriegerausbildung bevorzugt (1, **ergänzt**); V Wellen-Proviant (1); T 1→2 (**ergänzt**) | PK |
| Wissen | 1 | Rezept | Lagerfeuer (E2 Ahnenfeuer, E3 Schreiber, E4 Lyzeum) | Sammler (E2 Erzähler) | 1 Holz | 1 Wissen | – | Muskel | – | R Forschung, alle (1); K Bibliothek, Schreiber (3); K heutige Aufstiegskosten | heute |
| *Nahrung (Summe)* | 1 | – | – | – | Summe aller essbaren Sorten × Nährwert | – | – | – | – | Bewohner-Aufnahme, Ausbildung, Bauten, Wellen-Proviant der Soldaten | Plan 2.2 |

**Palisade** (Bauwerk, kein Gut): Holz + Seil (PK). **Vorratsgrube**: Lager für Nahrung (Forschung Vorratsgruben 1).

---

## Epoche 2 – Jungsteinzeit

Neue Berufe: Förster, Köhler, Steinmetz · Gerber, Viehhalter, Schamane · Bauer, Heiler, Erzähler. Energie: Muskelkraft. Kein Verderb. Engpass: Holzkohle; Holz wird dreifach gebraucht (Bau, Holzkohle, Backen).

| Gut | Ep. | Herkunft | Gebäude | Beruf | Inputs | Output | Nebenprodukt | Energie | Verderb | Abnehmer (mind. 3) | Quelle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Wasser | 2 | Abbau | Brunnen | Bauer | – | 2 Wasser | – | Muskel | – | R Feld, Lehmgrube, Gerberei, Steinofen, Förster (2); R Salzsiederei, Leimsiederei, Weide (3) | PK |
| Getreide | 2 | Rezept (Abbau mit Saatgut) | Feld | Bauer | 1 Getreide als Saatgut + 1 Wasser; V Grabstock | 3 Getreide (heute: Feld 16 Nahrung/min) | – | Muskel; ab E3 Pflug (Ochse) +50 % | langsam; Nährwert 1 | R Feld: Saatgut-Rücklage (2); R Steinofen (2); R Pferch (2, **ergänzt**); T 2→3; R Weide/Ochse (3); R Mühle (4) | PK |
| Setzlinge | 2 | Rezept | Förster | Förster | 1 Holz + 1 Wasser | 3 Setzlinge | – | Muskel | – | R Wald-Knoten: Setzling → Baum (2); V Holzfäller im Wald mit Förster: +50 % Holz, Wald schrumpft nicht (2); K Pferch L2: Hecke (2, **ergänzt**) | PK |
| Lehm | 2 | Rezept | Lehmgrube | Steinmetz | 1 Wasser; V Grabstock | 2 Lehm | – | Muskel | – | R Töpferei, Brennofen (2); K Steinofen, Wohnhaus L6+ (2, **ergänzt**); K Schmelze (3) | PK |
| Holzkohle | 2 | Rezept | Köhlerei | Köhler | 4 Holz (heute: 3 Stämme → 2 Kohle) | 2 Holzkohle | 1 Asche; ab Köhlerei L3 zusätzlich 1 Teer | Muskel | – | R Töpferei, Brennofen (2); R Schmelze, Gießerei, Salzsiederei, Leimsiederei (3); R Rennofen, Schmiede, Bäckerei (4) | PK, heute (Kohle) |
| Asche | 2 | Nebenprodukt | Köhlerei, Brennofen, Steinofen (ab E4 Bäckerei) | – | – | – | – | – | – | V Feld: Aschedüngung +10 %, solange Asche da ist (2, **ergänzt**); R Gerberei-Lauge: alternatives Rezept 2 Fell + 1 Asche + 1 Wasser (2, **ergänzt**); K Brennofen L3: Glasur (2, **ergänzt**); R Pottasche (4); R Verfall (10) | PK, ergänzt |
| Teer | 2 | Nebenprodukt | Köhlerei ab L3 | – | – | – | – | – | – | K Falle „Pech“ (2); K Palisade L4: imprägnieren (2, **ergänzt**); K Fischer L4: Boot abdichten (2, **ergänzt**); R Pechnase, Brandpfeile (5) | PK, ergänzt |
| Leder | 2 | Rezept | Gerberei | Gerber | 2 Fell + 1 Rinde + 1 Wasser; V Schaber | 1 Leder | – | Muskel | – | R Rüstmacher: Lederrüstung (2); K Kaserne L2, Heilerhütte L5 (2); R Bronzewerkzeuge, Blasebalg (3); R Schwert, Eisenwerkzeuge, Karren (4); T 2→3 | PK, heute (dort aus der Viehweide) |
| Lederrüstung (heute „Rüstungen“) | 2 | Rezept | Rüstmacher | Gerber | 2 Leder (heute + Verschleiß Schere ab E3) | 1 Rüstung | – | Muskel | – | E Krieger mit Lederschild, Speerträger ausgerüstet (2); K Held-Rüstung ab Stufe II (2); V Schwertkämpfer, laufend (4) | heute, AS |
| Tongefäß | 2 | Rezept | Töpferei | Köhler (E3 Töpfer) | 2 Lehm + 1 Holzkohle | 1 Tongefäß | – | Muskel | – | K Vorratsgrube/Speicher L2: Lager für Getreide und Wasser (2); K Brunnen L2: Krüge (2, **ergänzt**); K Heilerhütte L2 (2, **ergänzt**); R Pökelei (3) | PK |
| Ziegel | 2 | Rezept | Brennofen | Köhler (E3 Töpfer) | 3 Lehm + 1 Holzkohle | 4 Ziegel | 1 Asche | Muskel | – | K Steinofen, Töpferei L2 (2); K Wohnhaus L6–10 (2); T 2→3; K Steinturm, Schmelze (3) | PK |
| Fladenbrot | 2 | Rezept | Steinofen | Bauer | 2 Getreide + 1 Wasser + 1 Holz | 3 Fladenbrot | 1 Asche | Muskel | mittel; Nährwert 3 | Nahrungsvorrat (2); E Speerträger-Ausbildung (2, **ergänzt**); R Schreiber: Wissen (3) | PK |
| Fisch | 2 | Abbau | Fischer (Ufer) | Jäger (Tätigkeit) | V Seil (Netz) | 2 Fisch (heute: 12 Nahrung/min) | – | Muskel | schnell; Nährwert 2 | Nahrungsvorrat (2); R Leimsiederei: Fischleim als Alternative zu Knochen (3, **ergänzt**); R Pökelei: Fisch statt Fleisch (3, **ergänzt**); R Räucherei (4) | Plan, heute |
| Bretter | 2 | Rezept | Spaltplatz/Sägewerk | Förster (E3 Holzhandwerker) | 1 Holz; V Steinaxt | 2 Bretter | – | Muskel; ab E4 Wasserrad | – | K Langhaus, Lager, Feld, Jäger, Fischer (2); R Plattenwerk, Pfeile, Bögen (3); R Säge, Pflug (4) | heute, Plan |
| Steine (Steinbruch) | 2 | Abbau (zweite Quelle) | Steinbruch | Steinmetz | V Steinhammer | 2 Steine (heute 12/min) | – | Muskel | – | siehe Steine (Epoche 1) | PK, heute |
| Quader | 2 | Rezept | Steinmetz | Steinmetz | 3 Steine; V Steinhammer | 1 Quader | – | Muskel | – | K Sägewerk L4, Lager, Feld, Lagerfeuer L4 (2); K Schmelze, Gießerei, Steinturm (3); K Wasserrad (4); R Steinschleiferei → Marmor (4) | heute |
| Fleisch (Pferch) | 2 | Rezept (zweite Quelle) | Pferch (Ziegen) | Viehhalter | 2 Getreide + 1 Wasser | 1 Fleisch | 1 Fell | Muskel | (siehe Fleisch) | (siehe Fleisch); entlastet Fell für die Gerberei | **ergänzt** |
| Wissen (Ahnenfeuer) | 2 | Rezept (zweite Quelle) | Ahnenfeuer | Schamane | 1 Holz + 1 Knochen | 2 Wissen | – | Muskel | – | (siehe Wissen) | **ergänzt** |
| Heilung (Heilerhütte) | 2 | Dienst, kein Gut | Heilerhütte (heute Krankenhaus) | Heiler | Beeren (Heiltee) | schnellere Heilung, Feldscher | – | – | – | – | heute, ergänzt |

---

## Epoche 3 – Bronzezeit

Neue Berufe: Holzhandwerker, Schmelzer, Töpfer, Bergmann, Sattler, Ochsenhirte, Wahrsager, Ackermann, Weber, Salzsieder, Kräuterkundiger, Schreiber. Neu: **Verderb**, **Energie (Ochsen)**. Engpass: Zinn (3 : 1); Salz und Schmelze konkurrieren um Holzkohle.

| Gut | Ep. | Herkunft | Gebäude | Beruf | Inputs | Output | Nebenprodukt | Energie | Verderb | Abnehmer (mind. 3) | Quelle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Kupfererz (heute „Kupfer“) | 3 | Abbau | Kupfermine | Bergmann | V Steinhammer | 2 Kupfererz (heute 10/min) | – | Muskel | – | R Schmelze (3); K Schmelze, Gießerei (3, heute); K Metalllager L2 (3, **ergänzt**) | PK, heute |
| Zinnerz (heute „Zinn“) | 3 | Abbau (seltener) | Zinnmine | Bergmann | V Steinhammer | 1 Zinnerz (heute 4/min) | – | Muskel | – | R Schmelze (3); K Gießerei (3, **ergänzt**); K Metalllager L3 (3, **ergänzt**) | PK, heute |
| Kupferbarren | 3 | Rezept | Schmelze | Schmelzer | 2 Kupfererz + 1 Holzkohle | 1 Kupferbarren | 1 Schlacke | Muskel | – | R Gießerei: Bronze (3); K Salzsiederei: Siedepfanne (3, **ergänzt**); K Held-Schmuck: Kupferarmreif (3, **ergänzt**); R Patronen (7), Kupferdraht (8) | PK |
| Zinnbarren | 3 | Rezept | Schmelze | Schmelzer | 2 Zinnerz + 1 Holzkohle | 1 Zinnbarren | 1 Schlacke | Muskel | – | R Gießerei: Bronze (3); R Töpferei Stufe II: Zinnglasur, Tongefäß hält mehr (3, **ergänzt**); K Metalllager L4 (3, **ergänzt**); R Weißblech (7), Lötzinn (8) | PK |
| Schlacke | 3 | Nebenprodukt | Schmelze (ab E4 Rennofen, blockiert) | – | – | – | – | – | – | in E3 nur Zusatzertrag, verfällt (PK 0.4); R Straßen (4); R Zement (7); R Verfall (10) | PK |
| Bronze | 3 | Rezept | Gießerei | Schmelzer | 3 Kupferbarren + 1 Zinnbarren + 1 Holzkohle (heute Schmelze: 3 Kupfer + 1 Zinn → 2 Bronze) | 2 Bronze | – | Muskel | – | R Bronzewerkzeuge, Bronzespeer (3); K Steinturm, Bogenturm, Kaserne II (3); T 3→4; R Kanone (6) | PK, heute |
| Bronzemeißel | 3 | Rezept | Gießerei | Schmelzer | 1 Bronze + 1 Holz + 1 Leder (heute ohne Leder) | 1 Meißel | – | Muskel | – | V Steinbruch/Steinmetz Stufe II (3); K Steinmetz II, Aufstieg heute (3); V Eisen- und Goldmine (4) | heute, PK |
| Sichel | 3 | Rezept | Gießerei | Schmelzer | 1 Bronze + 1 Holz + 1 Leder (heute ohne Leder) | 1 Sichel | – | Muskel | – | V Feld, Sammler (Werkzeugwahl +20 %) (3); V Flachsfeld (3, **ergänzt**); K heutige Aufstiegskosten | heute, PK |
| Schere | 3 | Rezept | Gießerei | Schmelzer | 2 Bronze | 1 Schere | – | Muskel | – | V Schafhirte (3); V Rüstmacher (3); K Weberei L4 (3) | heute |
| Blasebalg | 3 | Rezept | Gießerei | Sattler | 2 Leder + 1 Bronze | 1 Blasebalg | – | Muskel | – | V Gießerei (3); K Schmelze L2 (3, heute „Leder (Blasebalg)“); V Rennofen (4) | heute |
| Bronzespeer | 3 | Rezept | Gießerei | Schmelzer | 1 Bronze + 2 Holz | 1 Bronzespeer | – | Muskel | – | E Bronze-Speerträger (3); V Jäger: Werkzeugwahl, hält doppelt (3); K Palisade mit Speerstellung L3+ (3, **ergänzt**) | PK, AS |
| Salz | 3 | Rezept | Salzsiederei | Salzsieder | 3 Wasser + 1 Holzkohle | 1 Salz | – | Muskel | – | R Pökelei (3); R Gerberei Stufe II: Salzgerbung schneller (3, **ergänzt**); K Nahrungslager L4: Salzkammer (3, **ergänzt**); R Räucherei (4); R Kaltes Eisen, Bannstein (10) | PK |
| Pökelfleisch | 3 | Rezept | Pökelei | Salzsieder | 2 Fleisch + 1 Salz + 1 Tongefäß | 2 Pökelfleisch | – | Muskel | kaum; Nährwert 3 | Nahrungsvorrat (3); V Späher, Aufklärung Stufe 2 (3, DE); M 3→4: 100 haltbare Nahrung; T 3→4 | PK, DE |
| Ochse | 3 | Rezept (lang) | Weide | Ochsenhirte | 4 Getreide + 2 Wasser | 1 Ochse | – | Muskel | – (frisst laufend 1 Getreide/min, **ergänzt**) | V Energie: Pflug (Feld +50 %), Göpel (3); K Ochsenkarren (3); E Streitwagen (3, **ergänzt**); M 3→4: 4 Gebäude mit Energie | PK |
| Flachs | 3 | Abbau | Flachsfeld | Ackermann | 1 Wasser; V Sichel | 2 Flachs | – | Ochse (Pflug) | – | R Webstube: Leinen (3); R Seilerei Stufe II: Flachsseil, ×1,5 Seil (3, **ergänzt**); K Bogenbauer L2: Sehne (3, **ergänzt**) | PK |
| Leinen | 3 | Rezept | Webstube | Weber | 3 Flachs | 1 Leinen | – | Muskel | – | R Bogen (3); K Heilerhütte L3: Verbände (3, **ergänzt**); T 3→4; R Segel, Windmühle (5) | PK |
| Wolle | 3 | Abbau | Schafhirte | Ochsenhirte (heute Hirte) | V Schere | 2 Wolle (heute 14/min, Reserve 10) | etwas Fleisch | Muskel | – | R Weberei: Stoff (3); K Hühnerhof, Viehweide, Scheune (3, heute); R Seilerei II (3, heute) | heute |
| Stoff | 3 | Rezept | Weberei | Weber | 2 Wolle | 1 Stoff | – | Muskel | – | K Bewohner-Aufnahme ab dem 2. (heute); E Soldaten ab Speerträger (heute); K Rüstmacher L2, Schreiber, Heilerhütte L4 (3, heute) | heute |
| Federn | 3 | Abbau | Hühnerhof | Ochsenhirte | – | Federn (heute 5/min) | Eier | Muskel | – | R Pfeile ab Stufe II (3, heute); K Bogenbauer L5, Schießhaus L5 (3, heute); K Held-Bogen II, Jäger II (3, heute) | heute |
| Eier | 3 | Nebenprodukt | Hühnerhof | Ochsenhirte | – | – | (aus Federn) | – | schnell; Nährwert 1 | Nahrungsvorrat (3); R Bäckerei Stufe II: Eierbrot (4, **ergänzt**); R Leim (Eiweißleim) als Alternative (3, **ergänzt**) | heute (als Nahrung), ergänzt |
| Fleisch und Fell (Viehweide) | 3 | Rezept (dritte Quelle) | Viehweide (Rinder, Schweine) | Ochsenhirte | 2 Getreide + 1 Wasser | 2 Fleisch | 1 Fell | Muskel | (siehe Fleisch) | (siehe Fleisch, Fell); ersetzt heute „Viehweide → Leder“ | **ergänzt** |
| Leim | 3 | Rezept | Leimsiederei | Sattler | 3 Knochen + 1 Wasser + 1 Holzkohle | 1 Leim | – | Muskel | – | R Plattenwerk (3, Plan 2.3); K Bogenbauer L3 (3, **ergänzt**); K Bronzewerkzeug-Griffe: Gießerei L4 (3, **ergänzt**); R Langbogen (5); R Papier, Tinte (6) | PK (dort E5), **ergänzt: auf E3 vorgezogen** |
| Platten | 3 | Rezept | Plattenwerk | Holzhandwerker | 2 Bretter + 1 Leim (heute: 2 Bretter → 1 Platte) | 1 Platte | – | Muskel | – | K Steinbruch L4, Minen L4, Langhaus L5 (3, heute); K Ochsenkarren (3); K Förster/Holzfäller Stufe II (heute) | heute, Plan |
| Pfeile | 3 | Rezept | Pfeilmacher | Holzhandwerker | 1 Brett + 2 Pfeilspitzen (+ 2 Federn ab Stufe II) | 4 Pfeile | – | Muskel | – | V Bogenturm, Bogenschützen, laufend (3); V Jäger mit Bogen (3); K Held-Fernkampf (3) | heute, Plan |
| Bögen | 3 | Rezept | Bogenbauer | Holzhandwerker | 2 Holz + 1 Seil + 1 Leinen (PK; heute 2 Bretter + 1 Seil); V Schaber | 1 Bogen | – | Muskel | – | E Bogenschützen (3); K Held-Fernwaffe Stufe II (3); K Bogenturm (3); V Jäger: Werkzeugwahl Bogen (3, **ergänzt**) | PK, heute |
| Wissen (Schreiber) | 3 | Rezept (dritte Quelle) | Schreiber | Schreiber | 2 Fladenbrot (heute 2 Nahrung) | 3 Wissen | – | Muskel | – | (siehe Wissen) | heute |

**Bauwerke:** Steinturm = Stein + Ziegel + Bronze (PK). Bogenturm: Bogen = Holz + Seil + Leinen.

---

## Epoche 4 – Eisenzeit (Antike)

Neue Berufe: Wagner, Mühlenbauer, Eisenhüttenmann, Schmied, Baumeister, Steiger, Fuhrmann, Viehzüchter, Orakelpriester, Müller, Tuchmacher, Räucherer, Bader, Lehrer. Neu: **Nebenprodukte blockieren**, **Wasserkraft**, **Träger**, Glaube & Kultur. Engpass: Holzkohle (Rennofen), Schlacke.

| Gut | Ep. | Herkunft | Gebäude | Beruf | Inputs | Output | Nebenprodukt | Energie | Verderb | Abnehmer (mind. 3) | Quelle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Eisenerz | 4 | Abbau | Eisenmine | Steiger | V Bronzemeißel | 2 Eisenerz (heute 8/min) | – | Muskel | – | R Rennofen (4); K Schmiede-Bau (4, **ergänzt**); K Zeugschmiede-Bau (4, **ergänzt**); R Hochofen (6) | PK, heute |
| Roheisen | 4 | Rezept | Rennofen | Eisenhüttenmann | 3 Eisenerz + 2 Holzkohle; V Blasebalg | 1 Roheisen | 2 Schlacke (blockiert) | Wasserrad am Blasebalg | – | R Schmiede: Eisenbarren (4); K Wagnerei: Radreifen (4, **ergänzt**); K Rammbock (4, **ergänzt**); R Bessemer-Werk (7) | PK |
| Eisenbarren (heute „Eisen“) | 4 | Rezept | Schmiede | Schmied | 2 Roheisen + 1 Holzkohle (heute Rennofen: 2 Erz + 1 Kohle → 1 Eisen) | 1 Eisenbarren | – | Muskel; ab E5 Hammerwerk | – | R Nägel, Säge, Spitzhacke, Zange & Amboss, Pflug, Schwert (4); K Ballistenturm, Stall, Schmiede (4); T 4→5; R Stahl (5); R Kaltes Eisen (10) | PK, heute |
| Nägel | 4 | Rezept | Schmiede | Schmied | 1 Eisenbarren | 10 Nägel | – | Muskel | – | K Wasserrad (4); R Wagnerei: Karren (4); K Ballistenturm (4); V Karren-Reparatur (4); R Balken (5) | PK |
| Säge | 4 | Rezept | Zeugschmiede | Schmied | 1 Eisenbarren + 1 Brett | 1 Säge | – | Muskel | – | V Holzfäller/Sägewerk (Werkzeugwahl) (4); K Sägewerk III: 10 Sägen im Lager (4, heute); K Wasserrad (4, **ergänzt**) | heute |
| Spitzhacke | 4 | Rezept | Zeugschmiede | Schmied | 1 Eisenbarren + 1 Holz | 1 Spitzhacke | – | Muskel | – | V Steinbruch, Minen (Werkzeugwahl) (4); K Goldmine (4, heute); K Bleimine (4, **ergänzt**) | heute |
| Zange & Amboss | 4 | Rezept | Zeugschmiede | Schmied | 2 Eisenbarren + 1 Holzkohle | 1 Zange & Amboss | – | Muskel | – | K Schmiede (Gebäude) (4, heute); V Schmiede, Waffenschmiede (4, **ergänzt**); K Münzprägung L3 (4, **ergänzt**) | heute |
| Pflug | 4 | Rezept | Zeugschmiede | Schmied | 1 Eisenbarren + 2 Bretter | 1 Pflug | – | Muskel | – | V Feld (Werkzeugwahl +40 %) (4); K Feld III, Viehweide III (4, heute); V Flachsfeld (4, **ergänzt**) | heute |
| Schwert | 4 | Rezept | Waffenschmiede | Schmied | 2 Eisenbarren + 1 Leder + 1 Holz (heute 2 Eisen + 1 Brett; V Holzkohle) | 1 Schwert | – | Muskel | – | E Schwertkämpfer, leichte Reiter (4); K Held-Nahkampfwaffe Stufe III (4); T 4→5; M 4→5 (10 Schwertkämpfer); E Ritter (5) | PK, heute |
| Mehl | 4 | Rezept | Mühle | Müller | 3 Getreide | 2 Mehl | 1 Spreu (blockiert) | Wasserrad ×2 (ohne: Grundtempo; Göpel mit Ochse ×1,5) | langsam; nicht essbar | R Bäckerei (4); R Steinofen Stufe II: Mehl statt Getreide, ×1,5 (4, **ergänzt**); R Plattenwerk: Mehlkleister statt Leim (4, **ergänzt**) | PK |
| Spreu | 4 | Nebenprodukt | Mühle | – | – | – | – | – | – | V Viehfutter: Weide und Viehweide nehmen Spreu statt eines Teils Getreide (4, **ergänzt**); R Brennofen Stufe II: Magerung, mehr Ziegel (4, **ergänzt**); K Strohdach Wohnhaus L11+ (4, **ergänzt**); R Gestüt, Schäferei (5) | PK, ergänzt |
| Brot | 4 | Rezept | Bäckerei | Müller (E5 Bäcker) | 2 Mehl + 1 Wasser + 1 Holzkohle | 4 Brot | 1 Asche | Muskel | mittel; Nährwert 4 | Nahrungsvorrat (4); E Soldaten ab E4 verlangen Brot, laufend während Wellen (4); K Level 4 vieler Gebäude, z. B. Holzfäller (4, PK 0.6); T 4→5 | PK |
| Räucherfleisch | 4 | Rezept | Räucherei | Räucherer | 3 Fleisch + 1 Holz + 1 Salz | 3 Räucherfleisch | – | Muskel | kaum; Nährwert 4 | Nahrungsvorrat (4); V Träger/Fuhrleute auf langen Wegen: +10 % Lieferung (4, **ergänzt**); V Späher Stufe 3 (4, **ergänzt**) | PK |
| Karren | 4 | Rezept | Wagnerei | Wagner | 4 Holz + 10 Nägel + 1 Leder | 1 Karren | – | Muskel | – (verschleißt: Nägel, Leder) | V Träger: Karren verdoppelt (4); E Ramme (4, **ergänzt**); K Steinbruch/Minen L5: Förderkarren (4, **ergänzt**); R Pferdewagen (5) | PK |
| Wasserrad (Bauwerk) | 4 | Rezept | Zimmerei am Fluss-Knoten | Mühlenbauer | 6 Holz + 20 Nägel + 2 Stein | Energie für 2 Gebäude | – | – | – | V Mühle, Blasebalg am Rennofen, Sägewerk (4); R Hammerwerk (5) | PK |
| Pottasche | 4 | Rezept | Siederei | Räucherer | 3 Asche + 1 Wasser | 1 Pottasche | – | Muskel | – | R Badehaus des Baders: Seife, Heilung +, Zufriedenheit (4, **ergänzt**); K Bäckerei L3 (4, **ergänzt**); R Färberei (5); R Glas (6); R Dünger (8) | PK, ergänzt |
| Bleierz | 4 | Abbau (selten) | Bleimine | Steiger | V Bronzemeißel | 1 Bleierz | – | Muskel | – | R Schmelze: Blei (4); K Schmelze L5 (4, **ergänzt**); K Münzprägung: Bleisiegel (4, **ergänzt**) | PK |
| Blei | 4 | Rezept | Schmelze | Schmelzer | 2 Bleierz + 1 Holzkohle | 1 Blei | 1 Schlacke (blockiert) | Muskel | – | R Bleirohr (4); E Schleuderer Stufe II: Schleuderblei (4, **ergänzt**); K Tempel: Dachdeckung (4, **ergänzt**); R Musketenkugeln (6); R Lötzinn (8) | PK |
| Bleirohr | 4 | Rezept | Schmiede | Schmied | 1 Blei | 2 Bleirohre | – | Muskel | – | K Brunnen-Upgrade „Wasserleitung“: +50 % (4); K Badehaus (4, **ergänzt**); K Mühle L4 (4, **ergänzt**) | PK |
| Straße (Bauwerk) | 4 | Rezept | Wegebau | Baumeister | 2 Schlacke + 1 Stein | +Trägertempo | – | – | – | verwertet Schlacke (PK) | PK |
| Gold | 4 | Abbau | Goldwäsche (2/min), Goldmine (5/min) | Steiger | V Bronzemeißel (Mine) | Gold | – | Muskel | – | R Münzprägung (4); K Schmuck des Helden (4); K Tempel, Pyramiden (4) | heute |
| Münzen | 4 | Rezept | Münzprägung | Schmied (heute Händler) | 2 Gold | 5 Münzen | – | Muskel | – | R Lyzeum: Wissen (4); R Priester: Glaube; R Theater: Kultur (4); K Rennofen L5, Waffenschmied L5, Schmiede, Schatzkammer (4, heute) | heute |
| Marmor | 4 | Abbau / Rezept | Marmorbruch (8/min) / Steinschleiferei (2 Quader → 3 Marmor) | Steiger / Baumeister | – / 2 Quader | Marmor | – | Muskel | – | R Bildhauer: Kultur (4); K Tempel, Pyramiden (4); K heutige Aufstiegskosten; T Wunder | heute |
| Glaubenspunkte (heute „Glaube“) | 4 | Rezept | Schrein (3 Nahrung → 1), Priester (6 Nahrung + 1 Münze → 3) | Orakelpriester | – | Glaube | – | Muskel | – | K Tempel, Pilgerweg, Wunder (4); K Aufstieg heute (5); R göttliche Magie (10) | heute, Plan 2.6 |
| Kultur | 4 | Rezept | Theater (2 Münzen → 1), Bildhauer (2 Marmor → 3) | Lehrer, Baumeister | – | Kultur | – | Muskel | – | K Festspiele, Volksbildung, Wunder (4); K Aufstieg heute (6) | heute |
| Wissen (Lyzeum) | 4 | Rezept (vierte Quelle) | Lyzeum (heute Universität) | Lehrer | 1 Münze + 3 Nahrung | 8 Wissen | – | Muskel | – | (siehe Wissen) | heute |

---

## Epoche 5 – Mittelalter

Neue Berufe: Zimmermann, Bogner, Stahlschmied, Waffenschmied, Plattner, Steinmetzmeister, Bergmeister, Pferdezüchter, Schafhirte, Astrologe, Bäcker, Färber, Vorratsmeister, Apotheker, Mönch. Neu: **Teamjobs** (Zweimann-Säge, Großguss), **Windkraft** (schwankend 50–150 %), **Hammerwerk** am Wasserrad, **Pferde**. Engpass: Pferde (Militär ↔ Logistik ↔ ab E6 Mist für Pulver); Stahl frisst Holzkohle.

| Gut | Ep. | Herkunft | Gebäude | Beruf | Inputs | Output | Nebenprodukt | Energie | Verderb | Abnehmer (mind. 3) | Quelle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Hafer | 5 | Rezept (Abbau mit Saatgut) | Haferfeld | Pferdezüchter | 1 Hafer als Saatgut + 1 Wasser; V Pflug | 3 Hafer | – | Ochse (Pflug); Mist-Düngung +20 % | langsam; Nährwert 1 (Haferbrei) | R Gestüt (5); E Ritter, leichte Reiter, laufend (5, PK Anhang B); Nahrungsvorrat (5); K Stall L2 (5, **ergänzt**); R Brauerei (6) | PK, ergänzt |
| Pferd | 5 | Rezept (lang) | Gestüt | Pferdezüchter | 4 Hafer + 2 Spreu + 2 Wasser | 1 Pferd | 1 Mist (**ergänzt**) | Muskel | – (frisst laufend 1 Hafer/min, **ergänzt**) | E Ritter (5); V Pferdewagen: Karren ×2 (5); E Berittene Kundschafter, Aufklärung Stufe 4 (5); T 5→6; M 5→6: 10 Reiter; E Kürassier (6); R Kutsche (6) | PK |
| Mist | 5 | Nebenprodukt (blockiert, PK 0.4) | Gestüt, Stall | – | – | – | (aus Pferd) | – | – | V Haferfeld, Feld: Düngung +20 %, solange Mist da ist (5, **ergänzt**); R Gerberei Stufe III: Beize, Leder schneller (5, **ergänzt**); K Fachwerk-Wohnhaus L11+: Lehmputz (5, **ergänzt**); R Salpetersiederei (6) | PK (E6), ergänzt |
| Wolle (Schäferei) | 5 | Rezept (zweite Quelle) | Schäferei | Schafhirte | 2 Spreu + 1 Wasser | 2 Wolle | gelegentlich 1 Fleisch | Muskel | – | siehe Wolle (3); dazu R Walkmühle über Stoff (5) | PK |
| Tuch | 5 | Rezept | Walkmühle | Färber (heute Tuchmacher-Linie) | 2 Stoff + 1 Wasser (PK: 3 Wolle; **ergänzt**: Tuch ist gewalkter Stoff) | 1 Tuch | – | Hammerwerk/Wasserrad ×2 | – | R Färberei (5); R Kettenhemd: Polsterung (5); K Windmühle: Segel (5); R Schiff, Ballon (6–7) | PK, ergänzt |
| Farbpflanzen (Waid, Krapp) | 5 | Abbau | Färbergarten | Färber | 1 Wasser | 2 Farbpflanzen | – | Muskel | – | R Färberei (5); R Apotheke: Krapp-Arznei (5, **ergänzt**); R Skriptorium: Buchmalerei (5, **ergänzt**) | PK (nur genannt), **ergänzt** |
| Gefärbtes Tuch | 5 | Rezept | Färberei | Färber | 1 Tuch + 1 Pottasche + 1 Farbpflanzen | 1 Gefärbtes Tuch | – | Muskel | – | E Ritter ausgerüstet: Wappenrock (5, **ergänzt**); K Wunder Kathedrale, Kirche (5, **ergänzt**); K Wohnhaus L11+: Kleidung, +Zufriedenheit (5, **ergänzt**); V Fernhandel (6) | PK, ergänzt |
| Stahl | 5 | Rezept | Stahlschmiede | Stahlschmied | 2 Eisenbarren + 2 Holzkohle | 1 Stahl | 1 Schlacke (blockiert) | Hammerwerk +100 % | – | R Stahlwerkzeug, Kettenhemd, Pike, Armbrust (5); K Hammerwerk, Burgtor (5); T 5→6; R Muskete, Hellebarde, Kürass (6); R Zahnrad, Rohr (7) | PK, heute |
| Stahlwerkzeug | 5 | Rezept | Schmiede | Stahlschmied | 1 Stahl + 1 Holz + 1 Leder | 1 Stahlwerkzeug | – | Hammerwerk +100 % | – | V Steinmetz: Quader aus 2 statt 3 Steinen (5); V Minen, Steinbruch: Werkzeugwahl, hält dreifach (5); K Level 5 vieler Gebäude der E3–4 (5, PK 0.6); V Kohlemine, Schleiferei (6) | PK |
| Kettenhemd | 5 | Rezept | Plattnerei | Plattner | 2 Stahl + 1 Leder + 1 Tuch | 1 Kettenhemd | – | Muskel | – | E Ritter, Ritter zu Fuß (5); K Held-Rüstung Stufe IV (5); V Ersatz nach Wellen, laufend (5, PK 0.3) | PK, AS |
| Langbogen | 5 | Rezept | Bogner | Bogner | 2 Holz + 1 Leinen + 1 Leim | 1 Langbogen | – | Muskel | – | E Langbogenschütze (5); K Bogenturm-Upgrade „Langbögen“ (5, Spieler 0b); K Held-Fernwaffe Stufe IV (5); V Jäger: Werkzeugwahl (5, **ergänzt**) | PK, Spieler |
| Armbrust | 5 | Rezept | Bogner | Bogner | 1 Stahl + 2 Bretter + 1 Seil | 1 Armbrust | – | Muskel | – | E Armbrustschütze (5, AS); K Torwache L3 (5, **ergänzt**); K Burgmauer: Schießscharten (5, **ergänzt**) | AS, **ergänzt** |
| Pike | 5 | Rezept | Waffenschmiede | Waffenschmied | 2 Holz + 1 Stahl | 2 Piken | – | Muskel | – | E Pikenier (5–6, AS); K Palisade mit Speerstellung L5 (5, **ergänzt**); K Torwache L2 (5, **ergänzt**) | AS, **ergänzt** |
| Leim (Epoche 5) | 5 | Rezept (siehe E3) | Leimsiederei | Sattler | siehe Leim (3) | – | – | – | – | zusätzlich R Langbogen (5), R Papier, Tinte (6) | PK |
| Balken | 5 | Rezept | Zimmerei, **Teamjob** Zweimann-Säge | Zimmermann (2) | 2 Holz + 5 Nägel | 1 Balken | – | Windmühle/Wasserrad ×1,5 | – | K Windmühle, Hammerwerk, Burgtor (5); K Tribok, Trebuchet-Turm (5); K Fachwerk-Wohnhaus L11+ (5, **ergänzt**); R Kanone, Muskete, Schiff (6) | PK |
| Quader (Stufe III „Quaderstein“) | 5 | Rezept (siehe E2) | Steinmetz | Steinmetzmeister | 2 Steine; V Stahlwerkzeug (PK: Quaderstein) | 1 Quader | – | Muskel | – | K Windmühle, Burgmauer (5); K Trebuchet-Turm, Munition (5); T 5→6 (300 Quaderstein); K Kanonenturm (6); R Runen (10) | PK, **ergänzt: Quaderstein = Quader** |
| Kalk | 5 | Rezept | Kalkofen | Steinmetzmeister | 3 Steine + 1 Holzkohle | 2 Kalk | 1 Asche | Muskel | – | R Mörtel (5); V Gerberei Stufe III: Äscher, Kalk statt Asche (5, **ergänzt**); R Pergament (5, **ergänzt**); R Zement (7) | PK (E7 genannt), **ergänzt** |
| Sand | 5 | Abbau | Sandgrube | Bergmeister | – | 3 Sand | – | Muskel | – | R Mörtel (5); V Gießerei: Formsand für Großguss (5, **ergänzt**); K Wegebau Stufe II: Sandbett, Träger +10 % (5, **ergänzt**); R Glas (6); R Beton (7); R Silizium (9) | PK (E6), **ergänzt: auf E5 vorgezogen** |
| Mörtel | 5 | Rezept | Mörtelmischer | Steinmetzmeister | 1 Kalk + 2 Sand + 1 Wasser | 3 Mörtel | – | Muskel | – (härtet nicht, Spielvereinfachung) | K Burgmauer (5, PK); K Wunder Kathedrale (5); K Steinhaus-Wohnhaus L11+ (5, **ergänzt**); K Windmühle: Fundament (5, **ergänzt**) | PK |
| Glocke | 5 | Rezept | Glockengießerei, **Teamjob** Großguss | Stahlschmied + Gehilfe | 4 Bronze + 2 Sand (Formsand) | 1 Glocke | – | Muskel | – | K Wunder Kathedrale (5); K Mauer: Wachglocke Stufe II, längere Vorwarnung (5, **ergänzt**); K Tempel/Kirche L4 (5, **ergänzt**) | PK (Teamjob), **ergänzt** |
| Pergament | 5 | Rezept | Pergamenterei | Mönch | 2 Fell + 1 Kalk | 2 Pergament | – | Muskel | – | R Skriptorium: Wissen (5); K Kloster L2 (5, **ergänzt**); K Kartenraum: Aufklärung Stufe 4 (5, **ergänzt**) | **ergänzt** |
| Wissen (Skriptorium) | 5 | Rezept (fünfte Quelle) | Skriptorium (Kloster) | Mönch | 1 Pergament + 1 Farbpflanzen | 12 Wissen | – | Muskel | – | (siehe Wissen) | **ergänzt** |
| Arznei | 5 | Rezept | Apotheke | Apotheker | 2 Beeren + 1 Farbpflanzen (Krapp) + 1 Tongefäß | 2 Arznei | – | Muskel | langsam | V Heilerhütte/Krankenhaus: Feldscher rettet +20 % (5, **ergänzt**); K Kloster-Spital L3 (5, **ergänzt**); K Held: Heiltrank Stufe I (5, **ergänzt**); R Hospital des Arztes (6) | **ergänzt** |
| Fass | 5 | Rezept | Böttcherei | Vorratsmeister | 2 Bretter + 1 Eisenbarren | 2 Fässer | – | Muskel | – | K Lagerhaus (Logistik 2) (5, **ergänzt**); R Pökelei Stufe II: Fass statt Tongefäß, ×1,5 (5, **ergänzt**); K Räucherei L4 (5, **ergänzt**); R Brauerei, Pulvermagazin (6) | **ergänzt** |
| Pech | 5 | Rezept | Pechsiederei | Köhler-Linie (Stahlschmied) | 2 Teer + 1 Holzkohle | 2 Pech | – | Muskel | – | V Pechnase/Brandturm, laufend (5, PK); R Brandpfeile: Bogenturm-Spezialisierung A (5, AS B.5); K Falle „Pech“ Stufe II (5, **ergänzt**); K Schiff (6) | PK |
| Windmühle (Bauwerk) | 5 | Rezept | Zimmerei | Zimmermann | 4 Balken + 2 Tuch (Segel) + 2 Quader | Energie für 2 Gebäude, schwankend 50–150 % | – | – | – | V Mühle, Sägewerk, Walkmühle (5); V Pumpwerk (6) | PK |
| Hammerwerk (Bauwerk) | 5 | Rezept | Schmiede am Wasserrad | Stahlschmied | 2 Balken + 1 Stahl + 1 Wasserrad | +100 % Tempo für 1 Schmiede-Gebäude | – | – | – | V Schmiede, Stahlschmiede, Waffenschmiede, Walkmühle (5) | PK |

**Bauwerke und Einheiten:** Burgmauer = Quader + Balken + Mörtel + Eisenbarren (PK „Eisenbeschläge“ = Eisenbarren). **Trebuchet-Turm** (Spieler, Phase 0b: bleibt als Turm der Epoche 5) = 6 Balken + 2 Seil + 2 Quader + 1 Eisenbarren, schießt mit Steinen (laufend 1 Quader je 10 Schuss). **Tribok** (Belagerungseinheit, AS) = 4 Balken + 2 Seil + 1 Eisenbarren. Bogenturm bekommt das Upgrade „Langbögen“ (Langbögen statt Bögen, +Reichweite). Ritter = Bewohner + Pferd + Schwert + Kettenhemd, laufend Hafer und Brot (PK).

---

## Epoche 6 – Renaissance / Frühe Neuzeit

Neue Berufe: Schiffbauer, Papiermacher, Kanonengießer, Büchsenmacher, Glasbläser, Kohlebergmann, Kutscher, Tierzüchter, Salpetersieder, Okkultist, Brauer, Pulvermacher, Arzt, Drucker. Neu: **Bücher als Forschungsressource**, **Schießpulver**, **Pumpwerke**, **Fernhandel**. Brennstoff: Holzkohle + Steinkohle. Engpass: Bücher (Forschung), Salpeter (Mist → Pferde).

| Gut | Ep. | Herkunft | Gebäude | Beruf | Inputs | Output | Nebenprodukt | Energie | Verderb | Abnehmer (mind. 3) | Quelle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Steinkohle | 6 | Abbau | Kohlemine | Kohlebergmann | V Stahlwerkzeug | 3 Steinkohle | – | Pumpwerk +50 % | – | R Glashütte, Hochofen (6); V Schmiede Stufe IV: Steinkohle statt Holzkohle (6, **ergänzt**); R Kalkofen Stufe II (6, **ergänzt**); R Kokerei, Kessel (7); R Kraftwerk (8) | PK |
| Glas | 6 | Rezept | Glashütte, **Teamjob** | Glasbläser + Gehilfe | 2 Sand + 1 Pottasche + 1 Steinkohle | 2 Glas | – | Muskel | – | R Linse (6); K Fenster: Wohnhaus L16+, Druckerei, Kirche (6, **ergänzt**); R Hospital: Glasgefäße (6, **ergänzt**); T 6→7; R Elektronik (8), Solarpanel (9), Tränke (10) | PK |
| Linse | 6 | Rezept | Schleiferei | Glasbläser | 1 Glas; V Stahlwerkzeug | 1 Linse | – | Muskel | – | K Wachturm mit Fernrohr: Aufklärung Stufe 5 (6, DE); K Lesebrille: Druckerei, Skriptorium L4 (6, **ergänzt**); K Sternwarte des Okkultisten (6, **ergänzt**); R Laser (9); R Seherkugel (10) | PK |
| Papier | 6 | Rezept | Papiermühle | Papiermacher | 2 Holz + 2 Wasser + 1 Leim | 3 Papier | – | Wasserrad ×2 | – | R Buch (6); R Kartusche: Pulverladung der Kanone (6, **ergänzt**); K Kontor (Fernhandel) (6, **ergänzt**) | PK |
| Tinte | 6 | Rezept | Tintenküche | Drucker | 1 Asche + 1 Leim | 3 Tinte | – | Muskel | – | R Buch (6, PK); V Schreiber, Lyzeum Stufe II: Wissen ×1,5 (6, **ergänzt**); K Kontor (6, **ergänzt**) | PK |
| Buch | 6 | Rezept | Druckerei, **Teamjob** | Drucker + Setzer | 5 Papier + 1 Leder + 1 Tinte | 1 Buch | – | Wasserrad ×1,5 | – | R Forschung ab E6 (6); M 6→7: 25 Forschungs-Level mit Büchern; T 6→7; K Wunder Dom der Gelehrten (6); R Schule (7); R Trainingsdaten (9); R Weisheit (10) | PK |
| Salpeter | 6 | Rezept | Salpetersiederei | Salpetersieder | 3 Mist + 1 Pottasche | 1 Salpeter | – | Muskel | – | R Schießpulver (6); V Pökelei Stufe III: Pökelsalz, Pökelfleisch ×1,5 (6, **ergänzt**); R Feuerwerk für Festspiele: Kultur (6, **ergänzt**); R Dünger als Alternative (8) | PK |
| Schwefel | 6 | Abbau | Schwefelgrube | Pulvermacher | – | 1 Schwefel | – | Muskel | – | R Schießpulver (6); R Hospital: Schwefelsalbe (6, **ergänzt**); V Brauerei: Fässer ausschwefeln, Bier verdirbt langsamer (6, **ergänzt**); R Schwefelsäure (7); R Gummi (8) | PK |
| Schießpulver | 6 | Rezept | Pulvermühle | Pulvermacher | 6 Salpeter + 1 Schwefel + 1 Holzkohle | 2 Schießpulver | – | Wasserrad/Pumpwerk ×1,5 | – | E Musketier, laufend (6); V Kanonenturm, laufend (6); T 6→7; K Kohlemine L4: Sprengung (6, **ergänzt**); R Patronen, Granaten (7) | PK |
| Gusseisen | 6 | Rezept | Hochofen | Kanonengießer | 3 Eisenerz + 2 Steinkohle | 2 Gusseisen | 2 Schlacke (blockiert) | Pumpwerk/Wasserrad ×1,5 (Gebläse) | – | R Kanone, Kanonenkugeln (6); K Pumpwerk: Gussrohre (6, **ergänzt**); K Kanonenturm (6); R Bessemer-Werk: zählt als Roheisen (7) | PK |
| Kanonenkugeln | 6 | Rezept | Gießerei | Kanonengießer | 1 Gusseisen | 4 Kanonenkugeln | – | Muskel | – | V Kanonenturm (Vollkugel), laufend (6, **ergänzt**); E Kanone (Belagerung), laufend (6, **ergänzt**); K Schiff: Bewaffnung (6, **ergänzt**) | **ergänzt** |
| Kanone | 6 | Rezept | Kanonengießerei, **Teamjob** | Kanonengießer + Gehilfe | 4 Bronze oder 6 Gusseisen + 2 Balken | 1 Kanone | – | Muskel | – | K Kanonenturm (6); E Kanone als Belagerungseinheit (6, AS); K Schiff: Bewaffnung (6, **ergänzt**); R Panzer (8) | PK |
| Muskete | 6 | Rezept | Büchsenmacherei | Büchsenmacher | 1 Stahl + 1 Balken + 2 Nägel | 1 Muskete | – | Muskel | – | E Musketier, Pikenier Stufe II (6, AS); K Held-Fernwaffe Stufe V (6, **ergänzt**); V Jäger: Werkzeugwahl Flinte (6, **ergänzt**) | PK |
| Musketenkugeln | 6 | Rezept | Gießerei | Büchsenmacher | 1 Blei | 20 Kugeln | – | Muskel | – | E Musketier, laufend (6, PK); E Pikenier Stufe II, laufend (6); V Jäger mit Flinte (6, **ergänzt**) | PK |
| Hellebarde | 6 | Rezept | Waffenschmiede | Büchsenmacher (Waffenschmied-Linie) | 1 Stahl + 1 Holz | 1 Hellebarde | – | Hammerwerk +100 % | – | E Hellebardier (6, AS); K Torwache Stufe II (6, **ergänzt**); K Held-Nahkampfwaffe Stufe V (6, **ergänzt**) | AS, **ergänzt** |
| Kürass | 6 | Rezept | Plattnerei | Büchsenmacher (Plattner-Linie) | 2 Stahl + 1 Leder | 1 Kürass | – | Hammerwerk +100 % | – | E Kürassier (6, AS); E Hellebardier ausgerüstet (6, **ergänzt**); K Held-Rüstung Stufe V (6, **ergänzt**) | AS, **ergänzt** |
| Bier | 6 | Rezept | Brauerei | Brauer | 3 Getreide oder Hafer + 2 Wasser + 1 Fass | 4 Bier | – | Muskel | mittel; Nährwert 2 | Nahrungsvorrat (6); K Wirtshaus: Zufriedenheit (6, **ergänzt**); V Wellen-Proviant: Soldaten +5 % Moral (6, **ergänzt**) | **ergänzt** |
| Kutsche | 6 | Rezept | Wagnerei | Kutscher | 1 Karren + 1 Balken + 2 Leder | 1 Kutsche | – | – (braucht laufend 2 Pferde) | – (verschleißt) | V Träger: Kutsche ×3 statt Karren ×2 (6, **ergänzt**); K Kontor: Landroute im Fernhandel (6, **ergänzt**); V Kurier: Aufklärung hält eine Stufe länger bei Ausfall (6, **ergänzt**) | PK (Kutscher), **ergänzt** |
| Schiff | 6 | Rezept | Werft | Schiffbauer | 10 Balken + 4 Tuch (Segel) + 2 Pech + 2 Seil | 1 Schiff | – | – | – (verschleißt) | V Fernhandel: Hafen tauscht Überschüsse gegen seltene Güter (6, PK); K Hafen (6); V Fischer Stufe III: Hochseefischerei ×2 (6, **ergänzt**); R Dampfschiff (7) | PK, **ergänzt** |
| Pumpwerk (Bauwerk) | 6 | Rezept | Zimmerei | Kohlebergmann | 2 Balken + 2 Gusseisen + 1 Wasserrad oder Windmühle | Energie: Mine +50 % | – | – | – | V Kohlemine, Eisen-, Blei-, Goldmine (6); V Pulvermühle (6) | PK |
| Glaubenspunkte (Sternwarte) | 6 | Rezept (zweite Quelle) | Sternwarte | Okkultist | 1 Linse (einmalig) + 2 Bier | 2 Glaubenspunkte | – | Muskel | – | (siehe Glaubenspunkte) | **ergänzt** |

**Türme und Einheiten:** Kanonenturm = Kanone + Quader, laufend Schießpulver + Kanonenkugeln (PK). Wachturm mit Fernrohr = Linse + Balken + Quader (Aufklärung Stufe 5, Tarnerkennung). Musketier = Bewohner + Muskete, laufend Brot, Schießpulver, Musketenkugeln (PK Anhang B). Fernhandel: Der Hafen tauscht Überschüsse gegen knappe Güter (z. B. Zinn, Schwefel, Salpeter); Kurse sind Daten in `balance.ts`.

---

## Epoche 7 – Industrialisierung

Neue Berufe: Sägewerker, Heizer, Maschinenbauer, Hüttenmann, Waffenfabrikant, Ingenieur, Bergbauingenieur, Lokführer, Viehwirt, Chemiearbeiter, Spiritist, Konservenmeister, Chirurg, Wissenschaftler. Neu: **Dampf** (ein Kessel versorgt 4 Fabriken; fehlt Dampf, laufen alle angeschlossenen anteilig langsamer), **Eisenbahn**, **Schule**, **Schrott**. Engpass: Dampf (Kohle + Wasser), Zahnräder.

| Gut | Ep. | Herkunft | Gebäude | Beruf | Inputs | Output | Nebenprodukt | Energie | Verderb | Abnehmer (mind. 3) | Quelle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Koks | 7 | Rezept | Kokerei | Hüttenmann | 3 Steinkohle | 2 Koks | 1 Teer + 1 Gas (beide blockieren) | Dampf | – | R Bessemer-Werk (7); R Hochofen Stufe II: Koks statt Steinkohle, ×1,5 (7, **ergänzt**); V Kessel: Koks als Brennstoff ×1,5 (7, **ergänzt**); R Silizium, Nanomaterial (9) | PK |
| Gas | 7 | Nebenprodukt | Kokerei (E8 auch Raffinerie) | – | – | – | – | – | – | K Gaslaternen: Zufriedenheit (7, PK); V Kessel: Gasfeuerung spart Kohle (7, **ergänzt**); R Beobachtungsballon: Aufklärung Stufe 6 (7, **ergänzt**); R Kunststoff, Dünger (8); R Kühlmittel (9) | PK |
| Teer (Kokerei) | 7 | Nebenprodukt (zweite Quelle) | Kokerei | – | – | – | – | – | – | K Schiene: Schwellen tränken (7, **ergänzt**); K Teerstraße, Träger +20 % (7, PK); R Pech (siehe 5) | PK |
| Stahl (Bessemer) | 7 | Rezept (zweite Quelle) | Bessemer-Werk | Hüttenmann | 3 Roheisen oder Gusseisen + 1 Koks | 3 Stahl | 1 Schlacke (blockiert) | Dampf | – | siehe Stahl (5); dazu R Zahnrad, Rohr, Schiene, Weißblech, Gewehr (7) | PK |
| Dampf (Energie) | 7 | Rezept | Kessel | Heizer | 2 Wasser + 1 Steinkohle | Dampf für 4 Fabriken | 1 Asche | – | – | V alle Dampfgebäude (7); M 7→8: 10 Gebäude mit Dampf; V Lokomotive (7) | PK |
| Zahnrad | 7 | Rezept | Maschinenbau | Maschinenbauer | 1 Stahl | 2 Zahnräder | – | Dampf | – | R Dampfmaschine, Maschinenteile, Lokomotive (7); K Uhrturm: alle Gebäude +2 % (7, **ergänzt**); R Elektromotor (8) | PK |
| Rohr | 7 | Rezept | Walzwerk | Maschinenbauer | 1 Stahl | 2 Rohre | – | Dampf | – | R Dampfmaschine (7); K Kessel L2+ (7, **ergänzt**); K Wasserleitung Stufe III: Brunnen +100 % (7, **ergänzt**); K Ölpumpe (8) | PK |
| Dampfmaschine | 7 | Rezept | Maschinenbau | Ingenieur | 4 Zahnräder + 3 Rohre + 2 Stahl + 1 Kupferbarren | 1 Dampfmaschine | – | Dampf | – | R Lokomotive (7); K Fabrik-Upgrade „Dampfbetrieb“ für Gebäude der E4–6 (7, **ergänzt**); R Dampfschiff (7, **ergänzt**) | PK |
| Maschinenteile | 7 | Rezept | Maschinenbau | Maschinenbauer | 2 Zahnräder + 1 Stahl + 1 Leder (Riemen) | 1 Maschinenteile | – | Dampf | – | V Werkzeugstufe 5: Verschleiß aller Dampfgebäude (7, PK 0.3); R Gewehr (7); T 7→8; V Mechanisierte Einheiten: Ersatzteile (8) | PK |
| Schrott | 7 | Nebenprodukt (Verschleiß) | jedes Gebäude, dessen Werkzeug oder Maschine verschleißt | – | – | – | – | – | – | R Siemens-Martin-Ofen: 3 Schrott statt 1 Roheisen im Bessemer-Werk (7, **ergänzt**); R Gießerei: Altguss → Gusseisen (7, **ergänzt**); R Recycling (9); R Verfall (10). Blockiert nichts (kein Gebäude-Ausgang) | PK |
| Kies | 7 | Rezept | Steinbrecher | Bergbauingenieur | 2 Steine | 3 Kies | – | Dampf | – | R Beton (7); K Bahnhof, Gleisbett (7, **ergänzt**); K Schotterstraße, Träger +15 % (7, **ergänzt**); R Asphalt (8) | PK (nur genannt), **ergänzt** |
| Zement | 7 | Rezept | Zementwerk | Ingenieur | 2 Kalk + 1 Schlacke + 1 Steinkohle | 3 Zement | – | Dampf | – | R Beton (7); K Fabrikhallen L3+ (7, **ergänzt**); R Mörtel Stufe II: Zementmörtel ×2 (7, **ergänzt**) | PK |
| Beton | 7 | Rezept | Mischanlage | Ingenieur | 1 Zement + 2 Sand + 2 Wasser + 1 Kies | 2 Beton | – | Dampf | – | K Betonmauer (7); K Mörserturm, Bunker (7, **ergänzt**); T 7→8; R Stahlbeton (8) | PK |
| Schiene | 7 | Rezept | Walzwerk | Maschinenbauer | 2 Stahl | 1 Schiene | – | Dampf | – | K Bahnhof und Strecke (7); K Grubenbahn: Minen L5+ (7, **ergänzt**); K Werksgleis: Lagerhalle (7, **ergänzt**) | PK |
| Lokomotive | 7 | Rezept | Lokwerk | Ingenieur | 1 Dampfmaschine + 10 Stahl + 5 Zahnräder | 1 Lokomotive | – | – (fährt mit Teamjob Lokführer + Heizer, laufend Steinkohle) | – | V Bahnhof: ersetzt 10 Träger (7, PK); K Grubenbahn (7, **ergänzt**); K Kaserne Stufe IV: Truppentransport, Nachschub schneller (7, **ergänzt**) | PK |
| Weißblech | 7 | Rezept | Walzwerk | Konservenmeister | 1 Stahl + 1 Zinnbarren | 2 Weißblech | – | Dampf | – | R Konserve (7, PK); K Feldküche: Soldaten-Proviant ×1,5 (7, **ergänzt**); K Gaslaterne (7, **ergänzt**) | PK |
| Konserve | 7 | Rezept | Konservenfabrik | Konservenmeister | 2 Fleisch oder 2 Fisch + 1 Weißblech | 3 Konserven | – | Dampf | kaum; Nährwert 4 | Nahrungsvorrat (7); E Infanterie, laufend (7, PK); T 7→8; E Mechanisierte Einheiten (8) | PK |
| Schwefelsäure | 7 | Rezept | Chemiefabrik | Chemiearbeiter | 1 Schwefel + 1 Wasser | 2 Säure | – | Dampf | – | V Rüstungsbrecher-Turm (Säure), laufend (7, AS); R Weißblech Stufe II: Beizen ×1,5 (7, **ergänzt**); K Galvanik: Maschinenteile halten länger (7, **ergänzt**); R Dünger, Bleiakku (8) | AS, **ergänzt** |
| Gewehr | 7 | Rezept | Waffenfabrik | Waffenfabrikant | 1 Stahl + 1 Holz + 1 Maschinenteile | 3 Gewehre | – | Dampf | – | E Infanterie, Bajonett-Infanterie, Scharfschütze (7, AS); K MG-Turm: Gewehrmechanik (7, PK); V Jäger: Werkzeugwahl Gewehr (7, **ergänzt**) | PK |
| Patronen | 7 | Rezept | Munitionsfabrik | Waffenfabrikant | 1 Kupferbarren + 1 Schießpulver | 20 Patronen | – | Dampf | – | E Infanterie, laufend (7, PK); V MG-Turm, laufend (7, PK); V Jäger mit Gewehr (7, **ergänzt**) | PK |
| Granaten | 7 | Rezept | Munitionsfabrik | Waffenfabrikant | 1 Gusseisen + 1 Schießpulver | 4 Granaten | – | Dampf | – | V Mörserturm, laufend (7, **ergänzt**); E Feldartillerie, laufend (7, **ergänzt**); K Fallen: Minen (7, **ergänzt**) | **ergänzt** |
| Beobachtungsballon (Bauwerk) | 7 | Rezept | Ballonhalle | Wissenschaftler | 4 Tuch + 2 Gas + 2 Seil | Aufklärung Stufe 6 (mit Telegraf aus Kupferbarren + Glas) | – | – | – | V Aufklärung Stufe 6 (7, DE) | DE, **ergänzt** |

**Türme und Einheiten:** MG-Turm (Gewehrmechanik + Patronen laufend), Mörserturm (Beton + Stahl, Granaten laufend), Rüstungsbrecher (Säure laufend). Infanterie = Bewohner + Gewehr, laufend Konserven + Patronen. **Schule** (Bauwerk): kostet 1 Buch je ausgebildetem Bewohner (Herkunft „Setzling“).

---

## Epoche 8 – Moderne

Neue Berufe: Holzchemiker, Kraftwerker, Elektriker, Techniker, Waffentechniker, Ölarbeiter, Mechaniker, Tierarzt, Chemiker, Psychologe, Agrartechniker, Pharmazeut, Professor. Neu: **Strom mit Prioritäten** (sinkt die Versorgung, fallen zuerst Gebäude mit niedriger Priorität aus), **Raffinerie mit vier Produkten**, **Radar**, Kühlhaus. Engpass: Strom, Gleichgewicht der Raffinerie.

| Gut | Ep. | Herkunft | Gebäude | Beruf | Inputs | Output | Nebenprodukt | Energie | Verderb | Abnehmer (mind. 3) | Quelle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Strom (Energie) | 8 | Rezept | Kohlekraftwerk / Ölkraftwerk | Kraftwerker | 2 Steinkohle + 3 Wasser / 2 Diesel | Strom | 1 Asche (Kohle) | – | – | V alle Stromgebäude (8); M 8→9: 15 Gebäude am Strom; V Radar, Kühlhaus (8) | PK |
| Rohöl | 8 | Abbau | Ölpumpe | Ölarbeiter | – | 3 Rohöl | – | Strom | – | R Raffinerie (8); R Gummi (8); K Ölpumpe L2+: Schmierung (8, **ergänzt**) | PK |
| Benzin | 8 | Rezept | Raffinerie, **Teamjob** Leitstand | 2 Techniker | 4 Rohöl | 2 Benzin | 1 Diesel + 1 Bitumen + 1 Gas (alle blockieren) | Strom | – | R Verbrennungsmotor: Betrieb, laufend (8, **ergänzt**); V LKW, laufend (8, PK); V Flakturm-Generator (8, **ergänzt**) | PK |
| Diesel | 8 | Nebenprodukt | Raffinerie | – | – | – | – | – | – | V Ölkraftwerk (8, PK); E Panzer, Mechanisierte Einheiten, laufend (8, PK Anhang B); V Lokomotive Stufe II: Diesellok (8, **ergänzt**); R Raketentreibstoff (9) | PK |
| Bitumen | 8 | Nebenprodukt | Raffinerie | – | – | – | – | – | – | R Asphalt (8, PK); K Flachdach: Fabriken L5 (8, **ergänzt**); K Kabel: Isolierung Stufe II (8, **ergänzt**) | PK |
| Kunststoff | 8 | Rezept | Chemiewerk | Chemiker | 2 Gas + 1 Steinkohle | 2 Kunststoff | – | Strom | – | R Kabel, Elektronikbauteil, Leiterplatte (8); T 8→9; R Chip, Akku, Drohne (9) | PK |
| Kupferdraht | 8 | Rezept | Drahtzieherei | Elektriker | 1 Kupferbarren | 3 Kupferdraht | – | Strom | – | R Kabel, Elektromotor, Elektronikbauteil, Leiterplatte (8); R Chip, Akku, Platine (9) | PK |
| Kabel | 8 | Rezept | Kabelwerk | Elektriker | 2 Kupferdraht + 1 Kunststoff | 1 Kabel | – | Strom | – | R Radar, Funkgerät (8); K Stromnetz: jedes Stromgebäude L1 (8, **ergänzt**); K Elektroturm (8, PK) | PK |
| Elektromotor | 8 | Rezept | Elektrowerk | Elektriker | 3 Kupferdraht + 1 Stahl + 1 Zahnrad | 1 Elektromotor | – | Strom | – | R Radar (8); K Kühlhaus, Elektroturm (8, PK); K Fabrik-Upgrade „Elektrobetrieb“ für Gebäude der E5–7 (8, **ergänzt**); R Drohne, Roboter (9) | PK |
| Elektronikbauteil | 8 | Rezept | Elektronikwerk | Techniker | 2 Kupferdraht + 1 Kunststoff + 1 Glas | 1 Elektronikbauteil | – | Strom | – | R Radar, Funkgerät (8); T 8→9; K Rechenmaschine: Forschungsplatz-Tempo +10 % (8, **ergänzt**) | PK |
| Radar | 8 | Rezept | Elektronikwerk | Techniker | 5 Elektronikbauteile + 3 Kabel + 2 Stahl + 1 Elektromotor | 1 Radar | – | Strom laufend | – | K Radarturm: Aufklärung Stufe 7 (8, DE); M 8→9: Aufklärung Stufe 7; K Flakturm: Zielerfassung (8, **ergänzt**) | PK |
| Asphalt | 8 | Rezept | Mischanlage | Ölarbeiter | 1 Bitumen + 3 Kies | Straße Stufe 3 (Träger/LKW +30 %) | – | Strom | – | K Straße Stufe 3 (8, PK); K Flugfeld: Drohnenhangar (9); K Festung: Zufahrt der Torwache (8, **ergänzt**) | PK |
| Dünger | 8 | Rezept | Chemiewerk | Agrartechniker | 1 Gas + 1 Pottasche (oder 1 Salpeter) | 2 Dünger | – | Strom | – | V Feld, Haferfeld, Flachsfeld: +50 % Ernte (8, PK); V Förster: Setzlinge +50 % (8, **ergänzt**); R Kräuter (10) | PK |
| Gummi | 8 | Rezept | Chemiewerk | Chemiker | 1 Rohöl + 1 Schwefel | 2 Gummi | – | Strom | – | R Reifen (8); K Kabel Stufe II: Isolierung (8, **ergänzt**); E Gasmaske: Infanterie gegen Gift (8, **ergänzt**) | PK |
| Reifen | 8 | Rezept | Reifenwerk | Mechaniker | 2 Gummi + 1 Stahl | 1 Reifen | – | Strom | – | R LKW (8); V LKW, laufend (8, **ergänzt**); K Feldküche Stufe II: fahrbar (8, **ergänzt**) | PK |
| Verbrennungsmotor | 8 | Rezept | Motorenwerk | Mechaniker | 2 Maschinenteile + 2 Stahl + 1 Elektronikbauteil | 1 Motor | – | Strom | – | R LKW, Panzer (8); K Pumpe Stufe II: Ölpumpe ×1,5 (8, **ergänzt**); K Notstromaggregat: Prioritäten-Puffer (8, **ergänzt**) | PK (nur genannt), **ergänzt** |
| LKW | 8 | Rezept | Fahrzeugwerk | Mechaniker | 1 Motor + 5 Stahl + 4 Reifen | 1 LKW | – | – (fährt mit Benzin) | – (verschleißt) | V Logistik 5: LKW-Route ersetzt 5 Träger (8, PK); E Mechanisierte Einheiten: Nachschub (8, **ergänzt**); K Feldküche Stufe II (8, **ergänzt**) | PK |
| Lötzinn | 8 | Rezept | Schmelze | Elektriker | 1 Zinnbarren + 1 Blei | 2 Lötzinn | – | Strom | – | R Leiterplatte (8); K Funkgerät: Reparatur, laufend (8, **ergänzt**); K Elektroturm L3 (8, **ergänzt**); R Bestückte Platine (9) | PK |
| Leiterplatte | 8 | Rezept | Elektronikwerk | Techniker | 1 Kunststoff + 2 Kupferdraht + 1 Lötzinn | 1 Leiterplatte | – | Strom | – | R Funkgerät (8); K Radar Stufe II (8, **ergänzt**); K Rechenmaschine (8, **ergänzt**); R Bestückte Platine (9) | PK |
| Funkgerät | 8 | Rezept | Elektronikwerk | Techniker | 1 Leiterplatte + 2 Elektronikbauteile + 1 Kabel | 1 Funkgerät | – | Strom | – | K Türme mit Funk: teilen Ziele, +Reichweite (8, PK); E Panzer, Sturmtruppe (8, **ergänzt**); K Kriegsrat des Helden (8, **ergänzt**) | PK |
| Stahlbeton | 8 | Rezept | Mischanlage | Techniker | 2 Beton + 1 Stahl | 2 Stahlbeton | – | Strom | – | K Kühlhaus (8, PK); K Bunkermauer (8, **ergänzt**); T 8→9; R Fusionsreaktor, Golem (9–10) | PK |
| Medikamente | 8 | Rezept | Pharmawerk | Pharmazeut | 1 Gas + 1 Salz + 1 Glas | 3 Medikamente | – | Strom | langsam | V Krankenhaus: Feldscher rettet +30 % (8, **ergänzt**); K Held-Heilung Stufe III (8, **ergänzt**); V Tierarzt: Pferde, Ochsen +20 % (8, **ergänzt**) | **ergänzt** |
| Panzer | 8 | Rezept | Fahrzeugwerk | Waffentechniker | 1 Motor + 10 Stahl + 1 Kanone + 1 Funkgerät | 1 Panzer | – | – (laufend Diesel) | – | E Panzer-Einheit (8, AS); M Armee; V Ersatzteile: Maschinenteile (8) | AS, **ergänzt** |
| Kühlhaus (Bauwerk) | 8 | Rezept | Bau | Techniker | 4 Stahlbeton + 2 Elektromotoren | Nahrung verdirbt nicht mehr | – | Strom laufend | – | V Nahrungslager (8) | PK |

**Türme:** Elektroturm (Elektromotor + Kabel, Strom laufend), Flakturm (Stahlbeton + Elektromotor + Radar-Anschluss, laufend Granaten), Radarturm (Radar). Funkgeräte verbinden Türme.

---

## Epoche 9 – Zukunft

Neue Berufe: Bio-Ingenieur, Fusionstechniker, Robotiker, Reinraumtechniker, Rüstungsingenieur, Rohstofftechniker, Drohnenpilot, Genetiker, Datenanalyst (aus dem Professor, Spieler 0b), Parapsychologe (neu, aus dem Psychologen, Spieler 0b), Mediziner, Programmierer, KI-Forscher, KI-Aufseher. Neu: **KI**, **Drohnen**, **Roboter**, **Recycling**, **Fusion/Solar/Akkus**, **Universität**. Engpass: Daten (KI ↔ später Magie), Chips.

| Gut | Ep. | Herkunft | Gebäude | Beruf | Inputs | Output | Nebenprodukt | Energie | Verderb | Abnehmer (mind. 3) | Quelle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Silizium | 9 | Rezept | Reinraum, **Teamjob** | 2 Reinraumtechniker | 3 Sand + 1 Koks | 1 Silizium | – | viel Strom | – | R Chip, Solarpanel, Nanomaterial (9); R Mana-Kristall (10) | PK |
| Chip | 9 | Rezept | Chipfabrik | Reinraumtechniker | 1 Silizium + 2 Kupferdraht + 1 Kunststoff | 2 Chips | – | Strom | – | R Drohne, Roboter, Laser, Platine, Prozessor, Satellit (9); V Roboter-Wartung (9) | PK |
| Lithium | 9 | Abbau | Lithiummine | Rohstofftechniker | – | 1 Lithium | – | Strom | – | R Akku (9); K Lithiummine L2+: Laugung (9, **ergänzt**); R Medikamente Stufe II: Stimmungsaufheller (9, **ergänzt**) | PK |
| Akku | 9 | Rezept | Akkufabrik | Rohstofftechniker | 2 Lithium + 1 Kupferdraht + 1 Kunststoff | 1 Akku | – | Strom | – | R Drohne, Roboter, Laser, Satellit (9); V Drohnen, Drohnenhangar, laufend (9, PK); V Stromspeicher: Prioritäten-Puffer (9, **ergänzt**) | PK |
| Solarpanel | 9 | Rezept | Solarwerk | Fusionstechniker | 2 Silizium + 1 Glas + 1 Stahl | 1 Solarpanel (Strom ohne Brennstoff) | – | Strom | – (verschleißt langsam → Schrott) | V Solarpark: Strom (9); R Satellit (9); R Licht-Essenz (10) | PK |
| Drohne | 9 | Rezept | Drohnenwerk | Drohnenpilot | 2 Chips + 1 Akku + 2 Kunststoff + 1 Elektromotor | 1 Drohne | – | Strom | – | V Logistik: Drohne ersetzt Träger und LKW (9, PK); K Drohnenhangar, Kampfdrohnen (9, AS); K Aufklärungsdrohnen: Aufklärung Stufe 8 (9, DE) | PK |
| Roboter | 9 | Rezept | Roboterwerk | Robotiker | 4 Chips + 2 Elektromotoren + 3 Stahl + 1 Akku | 1 Roboter | – | Strom | – (Wartung: Chips, Elektromotoren) | V übernimmt einen Beruf, nie Meister, nie beide Teamjob-Plätze (9, PK); E Mech (9, **ergänzt**); R Golem-Kern als Vorstufe (10, **ergänzt**) | PK |
| Laser | 9 | Rezept | Optikwerk | Robotiker | 2 Chips + 2 Linsen + 1 Akku | 1 Laser | – | Strom | – | K Laserturm (9, PK); E Lasergewehr (9, AS); K Bergbau-Laser: Minen L5+ (9, **ergänzt**); R Licht-Essenz (10) | PK |
| Bestückte Platine | 9 | Rezept | Elektronikwerk | Programmierer | 1 Leiterplatte + 2 Chips + 1 Lötzinn + 1 Kupferdraht | 1 Platine | – | Strom | – | R Prozessor (9); K Exo-Anzug (9, **ergänzt**); K Rechenzentrum L2+ (9, **ergänzt**) | PK |
| Kühlmittel | 9 | Rezept | Chemiewerk | Chemiker-Linie (Reinraumtechniker) | 2 Wasser + 1 Gas | 2 Kühlmittel | – | Strom | – | R Prozessor, Rechenzentrum, KI-Modell (9); K Fusionsreaktor (9); R Mana-Kristall (10) | PK |
| Prozessor | 9 | Rezept | Chipfabrik | Programmierer | 4 Chips + 1 Platine + 1 Kühlmittel | 1 Prozessor | – | Strom | – | V Rechenzentrum: Verschleiß (9); R KI-Modell (9); T 9→10 (100 Prozessoren); R Golem-Kern (10) | PK |
| Daten | 9 | Rezept (laufend) | Rechenzentrum | Datenanalyst | Prozessoren (Verschleiß) + Kühlmittel | laufend Daten | 1 Schrott je verbrauchtem Prozessor | viel Strom | – | R Trainingsdaten, Nanomaterial (9); R Ausrichtung (Ethikrat) (9); V Universität: Geschichtsstudium (9, PK); R Weisheit (Akademie) (10) | PK |
| Recycling | 9 | Rezept | Recyclinganlage | Rohstofftechniker | 5 Schrott | 2 Stahl + 1 Kupferbarren + Chance auf 1 Chip | – | Strom | – | verwertet Schrott aller Epochen (PK) | PK |
| Nanomaterial | 9 | Rezept | Nanolabor | Bio-Ingenieur | 1 Silizium + 1 Koks + 2 Daten | 1 Nanomaterial | – | Strom | – | K Fusionsreaktor (9); K Exo-Anzug (9, **ergänzt**); K Mech (9, **ergänzt**); R Golem (10) | PK |
| Raketentreibstoff | 9 | Rezept | Chemiewerk | Rohstofftechniker | 2 Diesel + 1 Kühlmittel | 1 Treibstoff | – | Strom | – | R Satellit (9, PK „Treibstoff“); E Kampfdrohnen Stufe II: Reichweite (9, **ergänzt**); K Raketenwerfer-Einheit (9, **ergänzt**) | PK (nur genannt), **ergänzt** |
| Exo-Anzug | 9 | Rezept | Rüstungswerk | Rüstungsingenieur | 2 Platinen + 2 Nanomaterial + 1 Akku + 4 Stahl | 1 Exo-Anzug | – | Strom | – | E Exo-Soldat (9, AS); K Held-Rüstung Stufe VI (9, **ergänzt**); E Anti-Mech-Einheit (9, **ergänzt**) | AS, **ergänzt** |
| Trainingsdaten | 9 | Rezept | Rechenzentrum | Datenanalyst | 5 Daten + 1 Buch | 1 Trainingsdaten | – | Strom | – | R KI-Modell (9, PK 9.1); K KI-Labor L2+ (9, **ergänzt**); V Universität: Studium schneller (9, **ergänzt**) | PK |
| KI-Modell (Stufe 1–5) | 9 | Rezept | KI-Labor | KI-Forscher | Trainingsdaten + Prozessoren + Kühlmittel | 1 Modellstufe (Fähigkeit +1) | – | viel Strom | – | M 9→10: Stufe 3 mit Ausrichtung ≥ Fähigkeit; Wirkungen der Stufen (PK 9.1); R Ley-Suche (10) | PK |
| Ausrichtung | 9 | Rezept | Ethikrat | KI-Aufseher + Professor oder Weiser | Bücher + Daten | Ausrichtungspunkte | – | Strom | – | M 9→10 (Ausrichtung ≥ Fähigkeit); V Zuverlässigkeit der KI (9, PK 9.1) | PK |
| Fusionsreaktor (Bauwerk) | 9 | Rezept | Großbau | Fusionstechniker | 50 Stahlbeton + 20 Prozessoren + 10 Nanomaterial + 20 Kühlmittel | sehr viel Strom (braucht Wasser) | – | – | – | V Stromnetz (9) | PK |
| Satellit | 9 | Rezept | Raketenwerk | Robotiker | 20 Chips + 10 Solarpanels + 10 Akkus + 30 Stahl + 5 Raketentreibstoff | 1 Satellit | – | Strom | – | V Aufklärung Stufe 9 (9, DE); T 9→10; entdeckt die Ley-Linien (schaltet E10 frei, PK) | PK |

**Türme und Einheiten:** Laserturm (Laser + Strom), Drohnenhangar (Kampfdrohnen, Akku-Verschleiß). Exo-Soldat, Mech (Roboter + Nanomaterial + Stahl), Lasergewehr, Kampfdrohnen (AS). **Universität:** Geschichtsstudium kostet Bücher + Daten (Herkunft „Pfropfreis“).

---

## Epoche 10 – Zeitalter der Magie und des Glaubens

Neue Berufe (nur über Beförderung): Meisterberufe Erzmagier, Hohepriester, Bestienbändiger, Hexenmeister, Druide; dazu Weiser, Hellseher, Runenmeister, Alchemist, Artefaktschmied, Golemmeister, Lichtmagier, Schattenhexer, Bannschmied, Bannritter. Neu: **Mana** (nur in Mana-Kristallen lagerbar), **Ley-Knoten** (begrenzt wie Fluss-Knoten), **göttliche / satanische Magie und Bann** (Plan 2.6), **Verderbnis**, Teamjob Ritualkreis. Die **Weihe** bleibt fest bis zum Prestige (Spieler, Phase 0b). Engpass: Weisheit, Ley-Knoten; Daten werden zwischen KI und Magie geteilt.

| Gut | Ep. | Herkunft | Gebäude | Beruf | Inputs | Output | Nebenprodukt | Energie | Verderb | Abnehmer (mind. 3) | Quelle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Weisheit | 10 | Rezept (drei Quellen) | Bibliothek / Akademie / Ältestenrat | Weiser / Weiser / Bewohner mit ≥ 6 Epochen Laufbahn | 2 Bücher / 5 Daten + Strom / – | 1 / 3 / laufend Weisheit | – | – / Strom / – | – | R Manaquelle (10); R Forschung der Magie (10, **ergänzt**: Magie-Forschungen kosten Weisheit statt Bücher); K Meisterstellen: Weihe des Meisters (10, **ergänzt**) | PK |
| Ley-Energie | 10 | Abbau | Ley-Brunnen (auf Ley-Knoten) | Druide (sonst Weiser, halbes Tempo) | – | wenig Ley-Energie | – | – | – (verfliegt ohne Abnahme) | R Manaquelle (10); V Druide: verdoppelt Ley-Energie (10, PK); K Runenturm: Ley-Anschluss (10, **ergänzt**) | PK |
| Mana | 10 | Rezept | Manaquelle | Weiser | 2 Weisheit + 1 Ley-Energie | 3 Mana | – | – | verfliegt ohne Mana-Kristall | R Licht-Essenz, Schatten-Essenz, Mana-Kristall, Manatrank, Stasis-Rune, Segen (10); V Golem, laufend (10); V magische Gebäude: Energie (10) | PK |
| Mana-Kristall | 10 | Rezept | Kristallzüchterei | Alchemist | 1 Silizium + 2 Mana + 1 Kühlmittel | 1 Mana-Kristall (Mana-Speicher) | – | Strom | – | V Mana-Lager (10, PK); R Lichtstab, Schattenstab, Bannamulett (entladen), Golem-Kern, Seherkugel (10) | PK |
| Glaubenspunkte (Epoche 10) | 10 | siehe E4 | Schrein, Priester, Kathedrale | Hohepriester, Theologe | siehe E4 | – | – | – | – | R Segen (10, Plan 2.6); K Wunder Himmelspforte (10); K Kathedralturm (10) | Plan 2.6 |
| Segen | 10 | Rezept | Kathedrale | Hohepriester (sonst Theologe, halbes Tempo) | 2 Glaubenspunkte + 1 Mana | 1 Segen | – | Mana | – | E Engel (10, Plan 2.6); V Reinigungsschrein: baut Verderbnis ab, zusammen mit Licht-Essenz (10, **ergänzt**); K Kathedralturm L3+ (10, **ergänzt**) | Plan 2.6, **ergänzt** |
| Licht-Essenz | 10 | Rezept | Lichtkammer | Lichtmagier | 2 Mana + 1 Laser oder 2 Solarpanels (Verschleiß) | 1 Licht-Essenz | – | Strom | – | R Heiltrank, Segensrune, Lichtstab, Seherkugel (10); V Reinigungsschrein (10, PK); E Lichtmagier, laufend (10, PK Anhang B) | PK |
| Kräuter | 10 | Rezept (Abbau mit Dünger) | Kräutergarten | Druide (sonst Alchemist, halbes Tempo) | 1 Wasser + 1 Dünger | 3 Kräuter | – | – | mittel | R Heiltrank, Manatrank (10, PK); V Druide: Wald-Knoten +50 % (10, **ergänzt**) | PK |
| Heiltrank | 10 | Rezept | Alchemistenlabor | Alchemist | 1 Licht-Essenz + 2 Kräuter + 1 Glas | 3 Heiltränke | – | Mana | langsam | V Krankenhaus: Gefallene kehren zurück (10, **ergänzt**); K Held-Heilung Stufe IV (10, **ergänzt**); E Bannritter-Proviant (10, **ergänzt**) | PK |
| Segensrune | 10 | Rezept | Runenwerkstatt | Runenmeister | 1 Quader + 1 Licht-Essenz | 1 Segensrune (Turm-Buff) | – | Mana | – | V Runenturm: göttliche Rune (10); R Golem-Kern (10); K Mauer: Segen gegen Dämonen (10, **ergänzt**) | PK |
| Lichtstab | 10 | Rezept | Artefaktschmiede | Artefaktschmied | 1 Holz (alte Eiche vom Förster) + 1 Mana-Kristall + 1 Licht-Essenz + 1 Leder | 1 Lichtstab | – | Mana | – | E Lichtmagier (10, AS); K Held: göttliche Ausrichtung, Waffe Stufe VII (10, **ergänzt**); K Kathedralturm (10, **ergänzt**) | PK |
| Verdorbene Nahrung | 10 | Nebenprodukt (Verderb) | jedes Nahrungslager (ab E3 verdirbt Nahrung; gesammelt erst ab E10) | – | – | – | – | – | – | R Verfall (10, PK) – in E3–9 verfällt sie einfach (PK 0.4) | PK |
| Verfall | 10 | Rezept | Verfallsgrube | Schattenhexer | je 1 verdorbene Nahrung, Asche, Schlacke, Schrott | 1 Verfall | – | – | – | R Schatten-Essenz (10); E Dämonen (10, **ergänzt**); K Höllenschlund L2+ (10, **ergänzt**) | PK |
| Schatten-Essenz | 10 | Rezept | Schattenkessel | Schattenhexer (Hexenmeister: ×1,5) | 2 Mana + 3 Verfall | 2 Schatten-Essenz | 1 Verderbnis (Kennzahl, kein Gut) | – | – | R Fluchrune, Schattenstab, Grimoire (10); E Schattenhexer, laufend (10, PK Anhang B); E Dämonen (10, Plan 2.6) | PK |
| Fluchrune | 10 | Rezept | Runenwerkstatt | Runenmeister | 1 Quader + 1 Schatten-Essenz | 1 Fluchrune (Gegner-Debuff) | – | Mana | – | V Runenturm: satanische Rune (10); R Golem-Kern (10); K Fallen: Fluchfalle (10, **ergänzt**) | PK |
| Schattenstab | 10 | Rezept | Artefaktschmiede | Artefaktschmied | 1 Knochen + 1 Mana-Kristall + 1 Schatten-Essenz + 1 Leder | 1 Schattenstab | – | Mana | – | E Schattenhexer (10, AS); K Held: satanische Ausrichtung, Waffe Stufe VII (10, **ergänzt**); K Höllenschlund (10, **ergänzt**) | PK |
| Grimoire | 10 | Rezept | Druckerei | Hexenmeister (sonst Drucker-Linie, halbes Tempo) | 1 Buch + 2 Schatten-Essenz | 1 Grimoire | – | – | – | R Forschung Schattenmagie 1–5 (10, PK); K Pakt: Bedingungen besser (10, Plan 2.6, **ergänzt**); K Wunder Höllentor (10, **ergänzt**) | PK |
| Kaltes Eisen | 10 | Rezept | Bannschmiede | Bannschmied | 2 Eisenbarren (ohne Mana geschmiedet) + 1 Salz + 1 Wasser | 1 Kaltes Eisen | – | – (ohne Mana) | – | R Bannstein, Bannklinge, Bannamulett (10, PK) | PK |
| Bannstein | 10 | Rezept | Runenwerkstatt | Runenmeister | 1 Quader + 1 Kaltes Eisen + 1 Salz | 1 Bannstein (Anti-Magie-Feld) | – | – | – | K Bannturm (10, AS); K Mauer: Bannfeld gegen Flüche (10, **ergänzt**); K Lager: schützt vor Verderbnis-Ereignissen (10, **ergänzt**) | PK |
| Bannklinge | 10 | Rezept | Bannschmiede | Bannschmied | 2 Kaltes Eisen + 1 Leder + 1 Holz | 1 Bannklinge | – | – | – | E Bannritter (10, PK Anhang B); K Held: Bann-Ausrichtung, Waffe Stufe VII (10, **ergänzt**); V Bannritter, laufend (10) | PK |
| Bannamulett | 10 | Rezept | Artefaktschmiede | Bannschmied | 1 Kaltes Eisen + 1 Mana-Kristall (entladen) + 1 Seil | 1 Bannamulett | – | – | – | E Bannritter (10, PK Anhang B); K Magieschutz für alle Einheitenklassen (10, PK); K Held-Schmuck: Bann-Sockel (10, **ergänzt**) | PK |
| Manatrank | 10 | Rezept | Alchemistenlabor | Alchemist | 2 Mana + 1 Kräuter + 1 Glas | 2 Manatränke | – | – | langsam | E Lichtmagier, Schattenhexer, laufend (10, PK Anhang B); K Held: Fähigkeiten-Abklingzeit −20 % (10, **ergänzt**); V Ritualkreis: Großzauber (10, **ergänzt**) | PK |
| Stasis-Rune | 10 | Rezept | Runenwerkstatt | Runenmeister | 1 Quader + 2 Mana | 1 Stasis-Rune | – | – | – | K Lager: Nahrung verdirbt nicht (10, PK 0.5); K Kühlhaus-Ersatz ohne Strom (10, **ergänzt**); V Verfallsgrube: bremst Verfall (Wahl!) (10, **ergänzt**) | PK |
| Golem-Kern | 10 | Rezept | Artefaktschmiede | Golemmeister | 2 Prozessoren + 3 Mana-Kristalle + 1 Segens- oder Fluchrune | 1 Golem-Kern | – | Mana | – | R Golem (10); K Runenturm Stufe II (10, **ergänzt**); K Golemwerk L2+ (10, **ergänzt**) | PK |
| Golem | 10 | Rezept | Golemwerk | Golemmeister | 1 Golem-Kern + 20 Stahlbeton + 5 Nanomaterial | 1 Golem | – | – (laufend Mana) | – | E Golem-Wächter (10, AS); V Arbeiter in einem Gebäude (nie Meister, nie Teamjob ganz) (10, PK); K Mauer: Golemtor (10, **ergänzt**) | PK |
| Seherkugel | 10 | Rezept | Artefaktschmiede | Hellseher | 2 Linsen + 2 Mana-Kristalle + 1 Licht-Essenz | 1 Seherkugel | – | Mana | – | K Aufklärung Stufe 10 (10, DE); K Held: Tarnerkennung (10, **ergänzt**); K Runenturm: entlarvt Illusionen (10, **ergänzt**) | PK |
| Engel | 10 | Rezept (Einheit) | Kathedrale | Hohepriester | 3 Segen + 1 Licht-Essenz + 1 Bewohner | 1 Engel | – | – | – | Einheit (göttlich, Plan 2.6) | Plan 2.6, **ergänzt** |
| Dämon | 10 | Rezept (Einheit) | Höllenschlund (Beschwörungskreis) | Hexenmeister | 3 Schatten-Essenz + 2 Verfall | 1 Dämon (+2 Verderbnis) | – | – | – | Einheit (satanisch, Plan 2.6); braucht keinen Bewohner, kostet aber Verderbnis | Plan 2.6, **ergänzt** |

**Türme und Wunder:** Kathedralturm (Segen + Lichtstab + Quader), Höllenschlund (Schattenstab + Verfall + Quader, erzeugt Verderbnis), Runenturm (Runen je Spezialisierung), Bannturm (Bannstein). Wunder: Himmelspforte (Glaubenspunkte, Segen, Licht-Essenz) / Höllentor (Grimoire, Schatten-Essenz, Verfall). **Ritualkreis** (Teamjob, 2 Magier): Großzauber aus Manatränken.

---

## Prüfliste für die Umsetzung (Phase 2–6 und 10–13)

- Jedes Gut oben hat mindestens drei Abnehmer; Ausnahme sind nur die Nebenprodukte der Epochen 1–3, die laut PK 0.4 verfallen dürfen (Schlacke in E3). Der Regel-Test aus `tests/phase4b.test.ts` („jedes Gut ≥ 3 Abnehmer in seiner Epoche“) wird in Phase 1 auf Rezepte umgestellt und zählt Nahrungssorten über den Nahrungsvorrat.
- Kettenregel 120 % gilt je Rezept (Liefermenge je Gang × Gänge/min).
- Alle mit **ergänzt** markierten Rezepte und Abnehmer sind Vorschläge; sie dürfen beim Bauen ersetzt werden, solange die Abnehmerzahl stimmt.
- Fünf Ressourcen für Level 5: Für jedes Gebäude der Epochen 1–4 muss es bis zu seiner Level-5-Epoche fünf passende Güter aus mindestens drei Ästen geben – die Liste oben reicht dafür (z. B. Holzfäller: Holz, Steinaxt, Seil, Brot, Leder).
- **Epoche 5–10 (Phase 0b):** Jedes Gut hat mindestens drei Abnehmer in seiner Epoche. Ausnahmen: Nebenprodukte, die erst später verwertet werden und kein Gebäude blockieren (Schrott ab E7, verdorbene Nahrung bis E9), sowie Bauwerke, Dienste und Einheiten (Engel, Dämon). Ab Epoche 4 blockieren nicht abgenommene Nebenprodukte das Gebäude; deshalb haben Mist, Gas, Teer, Diesel und Bitumen schon in ihrer eigenen Epoche drei Abnehmer.
- Die Raffinerie (E8) liefert vier Produkte gleichzeitig. Das Gleichgewicht ist gewollt (PK „Factorio-Ölproblem“); Lagerhaus-Puffer und Ölkraftwerk sind die Ventile.
- Bezeichnungen: „Quaderstein“ (PK) ist das Gut **Quader**, ab Epoche 5 mit Stahlwerkzeug aus 2 statt 3 Steinen. „Tuch“ ist gewalkter **Stoff** (Stoff bleibt das Gut der Epoche 3). „Kohle“ in PK ab Epoche 6 ist **Steinkohle**, „Kohlenstoff“ ist **Koks**, „Eisenbeschläge“ sind **Eisenbarren**.
- Die Phasen 10–13 bauen ihre Epochen aus diesen Tabellen. Was als **ergänzt** markiert ist, darf beim Bauen ersetzt werden, solange die Abnehmerzahl stimmt (Zeile in `ENTSCHEIDUNGEN.md`).
