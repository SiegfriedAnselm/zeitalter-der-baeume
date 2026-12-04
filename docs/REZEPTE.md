# Rezepte und Güter – Epoche 1 bis 4

Stand: Runde 3, Phase 0 (04.12.2026). Grundlage: `docs/Produktionsketten Zeitalter der Baeume.md` (**PK**), `UMBAU-PLAN.md` Abschnitt 2.3, der heutige Code (`src/data/`, Version 0.6.0) und `SPIELDESIGN.md`. Aus dieser Liste werden in Phase 2–6 die Rezepte in `src/data/` gebaut.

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
| Bäume (Waldbestand) | 1 | Abbau: wächst von selbst langsam nach (2/min), ab E2 aus Setzlingen | Wald-Knoten | – | – | +2 Bäume/min (bis Waldgrenze) | – | – | – | R Holzfäller fällt (1); V Jäger-Tempo hängt am Waldbestand: Wild braucht Wald (1, **ergänzt**); V Sammler-Tempo hängt am Waldbestand (1, **ergänzt**); R Förster pflanzt nach (2) | Plan, ergänzt |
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

## Prüfliste für die Umsetzung (Phase 2–6)

- Jedes Gut oben hat mindestens drei Abnehmer; Ausnahme sind nur die Nebenprodukte der Epochen 1–3, die laut PK 0.4 verfallen dürfen (Schlacke in E3). Der Regel-Test aus `tests/phase4b.test.ts` („jedes Gut ≥ 3 Abnehmer in seiner Epoche“) wird in Phase 1 auf Rezepte umgestellt und zählt Nahrungssorten über den Nahrungsvorrat.
- Kettenregel 120 % gilt je Rezept (Liefermenge je Gang × Gänge/min).
- Alle mit **ergänzt** markierten Rezepte und Abnehmer sind Vorschläge; sie dürfen beim Bauen ersetzt werden, solange die Abnehmerzahl stimmt.
- Fünf Ressourcen für Level 5: Für jedes Gebäude der Epochen 1–4 muss es bis zu seiner Level-5-Epoche fünf passende Güter aus mindestens drei Ästen geben – die Liste oben reicht dafür (z. B. Holzfäller: Holz, Steinaxt, Seil, Brot, Leder).
