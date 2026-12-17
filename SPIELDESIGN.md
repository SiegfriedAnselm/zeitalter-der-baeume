# Zeitalter der Bäume – Spieldesign (Runde 3)

Ein Incremental-/Idle-Spiel fürs Handy, das **nur aus Skillbäumen** besteht. Es gibt keine Spielwelt zum Steuern, nur Bäume, Zahlen und Entscheidungen (die 3D-Karte zeigt nur den Stand). Inhaltlich ist es ein Crossover aus Age of Empires (Epochen, Einheiten, Konter), Civilization (Forschung, Kultur, Wunder), Factorio (Produktionsketten mit Rezepten, Nebenprodukten und Engpässen) und Tower Defense (Türme, Wellen).

> **Stand: Runde 3, Phase 0 (04.12.2026).** Dieses Dokument ist die vollständige Quelle der Wahrheit für Runde 3. Es führt zusammen:
> - `UMBAU-PLAN.md` (Runde 3, kurz **Plan**), vor allem Abschnitt 2 (Entscheidungen 2.1–2.6)
> - `docs/Designentscheidungen Zeitalter der Baeume.md` (**DE**)
> - `docs/Produktionsketten Zeitalter der Baeume.md` (**PK**)
> - `docs/Armee-Strategie Zeitalter der Baeume.md` (**AS**)
> - `docs/REZEPTE.md` (alle Güter der Epochen 1–4 mit Rezepten und Abnehmern)
>
> **Rangfolge bei Widersprüchen:** Plan → DE → PK → AS → `VERFLECHTUNG.md` → dieses Dokument → `PROJEKTWISSEN.md` → `ENTSCHEIDUNGEN.md`. Dieses Dokument versucht, alle Widersprüche bereits aufzulösen; wo es das nicht schafft, gilt die Rangfolge.
>
> **Markierungen:**
> - ohne Markierung = so im Spiel (Version 0.8.0, Phasen 1 und 2 umgesetzt) und bleibt so
> - **[umgesetzt: Phase N, Version]** = war geplant, ist jetzt so im Spiel
> - **[GEPLANT: Phase N]** = kommt mit Phase N aus Plan Abschnitt 4
> - **[VERALTET]** = heute im Spiel, wird abgelöst (mit Phase, in der es ersetzt wird); durchgestrichen, wenn die Regel nur noch zur Erklärung dasteht
> - **(ergänzt)** = Lücke in PK/AS, in Phase 0 sinnvoll gefüllt (Begründung in `ENTSCHEIDUNGEN.md`)
>
> Alle Mengen, Zeiten und Prozentwerte sind **Startwerte zum Balancen** (Sim), keine festen Zahlen. Sie stehen später zentral in `src/data/balance.ts`.

Optische Referenz: `prototyp-v2.html`. Die Dorf-Übersicht als **radialer Baum** ist der Stil für alle Baum-Ebenen. Tabellen-Ansichten der Bäume sind **nicht** gewünscht – Bäume müssen echte Bäume sein.

---

## 1. Kernprinzipien

1. **Alles ist ein Baum.** Jede Ebene ist ein radialer Baum, den man antippt, um tiefer zu gehen. Erst auf der untersten Ebene öffnet sich eine Kette/Liste mit levelbaren Knoten.
2. **Nebel überall.** Man sieht nur Erreichbares; direkte Nachbarn erscheinen als „???“. Der Ring einer Epoche ist erst sichtbar, wenn man in ihr ist. In jedem Zweig ist nur der nächste Schritt sichtbar. Gesperrte Knoten zeigen „Benötigt“ (✓/rot, antippbar, auch über Bäume hinweg). Jedes Gut zeigt „Wird gebraucht für“ und „Hergestellt von“.
3. **Leveln statt nur Freischalten.** Jeder Knoten hat Level 1–5, danach die nächste Stufe (I, II, III …), unendlich skalierend.
4. **Langsamer Start, aber jede Minute etwas Neues** (DE). Die Urzeit beginnt mit drei Tätigkeiten: **Jäger, Sammler, Holzfäller** [umgesetzt: Phase 2, 0.8.0; gratis ist der Holzfäller, der Sammler kostet 10 Holz]. ~~Start mit einem einzigen Förster~~ [VERALTET: Phase 2].
5. **Freie Entscheidungen, unterschiedliche Spiele (Kernziel).** Kein vorgegebener Weg; jede Wahl verändert sichtbar etwas (Berufswege, Werkzeugwahl, Energie-Verteilung, Turm-Spezialisierung, göttlich/satanisch/Bann, KI schnell oder sicher …). Regelbasiert in den Daten, keine KI zur Laufzeit. Man muss nicht alles erforschen, um aufzusteigen.
6. **Factorio-Anteil deutlich stärker** (DE, PK): Rezepte mit Mengen, Stillstand ohne Inputs, Nebenprodukte, Puffer, Energie, Logistik. Alte Rohstoffe bleiben bis zum Ende wichtig (PK Anhang A). Jedes Gut hat in seiner Epoche mindestens **3 Abnehmer**.
7. **10 Epochen als Ringe.** 10 Epochen = 10 Ringe nach außen.
8. **Systeme dort, wo sie historisch hingehören** (PK 0.0): Die erste Epoche ist die einfachste, die letzte die umfangreichste.
9. **Prestige** setzt nicht alles zurück (DE) [GEPLANT: Phase 14].
10. **Endlos-Modus:** Nach Epoche 10 wird nichts Neues mehr freigeschaltet, nur weiter gelevelt; Wellen wachsen weiter. Keine Zielzeiten: mehrere hundert Stunden sind erwünscht. Einzige Zeitregeln: **keine langen Stillstände** (erste 30 min höchstens 2–3 min ohne bezahlbaren Kauf, danach höchstens 5 min) und **in der ersten Stunde keine Minute ohne Neuigkeit** (Knoten, Level, Gut, Beförderung) (Messgröße in `npm run sim`).

---

## 2. Aufbau und Navigation (3 Ebenen)

```
Ebene 1  Dorf (Mitte) ── Reiche: Held, Rohstoffe, Wirtschaft, Lagerung, Gebäude, Verteidigung, Militär, Wissen, Glaube, Gilden
            Epochen-Ringe um das Dorf (1 bis 10)
Ebene 2  Ein Reich als radialer Baum, z. B. Rohstoffe → Wald, Nahrung, Stein, Lehm & Ton, Erze …
            Auch hier Epochen-Ringe: Kategorien weiter außen kommen erst in späteren Epochen
Ebene 3  Eine Kategorie als radialer Baum mit Epochenringen, z. B. Holz → Holzfäller → Sägewerk → Plattenwerk,
            Holzfäller → Köhlerei. Knoten antippen = Knoten-Blatt (Level, Effekt, Kosten, „Leveln“), Knopf „Übersicht“ unten links = Kategorie-Blatt, Mitte = eine Ebene zurück [Phase 6.3]
```

- Alle drei Ebenen: radiale SVG-Bäume mit Pinch-Zoom und Verschieben; Ringe = Epochen. Jeder Knoten steht im Ring seiner Epoche. Ringe späterer Epochen werden nur gezeichnet, wenn dort schon ein „???“ steht (gesperrt). Anordnung ohne Kreuzungen und Überlappung (`src/ui/layout.ts`): Teilbaum-Keile nach Platzbedarf, Kinder nahe am Eltern-Winkel, volle Ringe wachsen, leere Ringe bleiben schmal (umgesetzt 0.8.5).
- Eltern im Baum (datengetrieben): Ebene 3 ein Knoten derselben Kategorie, der eine Zutat liefert, sonst der Vorgänger in der Kette, sonst die Mitte; weitere Lieferanten als dünne Querverbindung. Ebene 2 die Kategorie, deren Knoten (bei Gilden: die Kettenglieder des Berufs) eine Zutat liefern. Ebene 1 alle an der Mitte.
- Wellen sind ein eigener Reiter (0.9.3): Die Zeile „Wellen“ oben öffnet die 3D-Karte mit der Wellen-Tafel (Start, Kampf, Ergebnis, Helden-Fähigkeiten auslösen). Im Helden-Ast werden Fähigkeiten nur gelevelt.
- Ebene 3: Bestände, Engpass und die übrigen Tafeln (Held, Bewohner/Haus, Beruf, Forschung, Wahlen) stehen im Kategorie-Blatt (Knopf „Übersicht“ unten links; ~~Mitte antippen~~ [VERALTET: Phase 6.3 – die Mitte geht in jedem Baum eine Ebene zurück, nur im Dorf öffnet sie das Dorf-Blatt]); Lieferkette, Puffer und Flüsse im Knoten-Blatt. Kategorien nur mit Forschung bleiben eine Liste. Militär: jede Einheit ist ein Knoten im Ring ihrer Epoche, Ausbildung und Werte (Angriff, Verteidigung, Leben, Tempo) im Blatt der Einheit.
- Breadcrumb, Zurück-Knopf, Wischgeste. Unten ein Blatt (Bottom Sheet) mit großem „Leveln“-Knopf. Oben die Rohstoffleiste (nur bekannte Güter) und der Wellen-Reiter.
- **Hilfe überall** [umgesetzt: Phase 3.5, 0.9.5]: Ein ?-Knopf in jedem Blatt (Knoten, Rohstoff, Kategorie, Dorf) zeigt kurz, was es ist, woher die Eingänge kommen und was es freischaltet; Reiche und Kategorien mit einem Satz. Das Rohstoff-Blatt hat oben „Woher?“ (nächstliegende Quelle), die volle Liste steht hinter dem ?. Herkunft wird aus den Daten abgeleitet (`Game.sourcesOf`: Rezepte, Nebenprodukte, Sorten, Wellenbeute, Ruhm, Prestige, Startbestand; sonst `source`-Text). Gesperrte Quellen heißen „kommt mit … in der …“ höchstens eine Epoche voraus, sonst „später“. Ausgegraute Kosten-Chips sind antippbar: „fehlt: 120 Bretter · Quelle: Sägewerk“, jede Zeile springt zur Quelle (bei zu kleinem Lager zum Lager).
- **Produktionslinien im Baum** [umgesetzt: Phase 4, 0.9.7] (DE): Linien zwischen verknüpften Knoten auch über Bäume hinweg (z. B. Eisenmine → Schmiede → Schwerter → Kaserne), wandernde Punkte, wenn die Kette läuft, rote Linie, wenn etwas fehlt. Ein- und ausblendbar. Die Linien ergeben sich automatisch aus den Rezepten (wer liefert wem, PK Anhang C).
- **Zutaten-Status** [umgesetzt: Phase 4, 0.9.7] (DE): Jedes gesperrte Rezept zeigt jede Zutat grün (vorhanden), gelb (erforscht, nicht produziert), rot (fehlt, mit Epoche); ein Tipp springt zum ersten fehlenden Knoten, auch in früheren Epochen.

---

## 3. Level, Stufen und Kosten

- Knoten haben **Stufe T** (I, II, III …) und **Level L** (1–5).
- **Ertrag:** Level 1–5 = ×1 / ×1,5 / ×2,2 / ×3,2 / ×4,6; neue Stufe = ×3 auf Level 5 der alten (kein Einbruch).
- **Mengen der Kosten:** `Basiskosten × 2,2^(L − 1) × 16^(T − 1)`, Verarbeitungsglieder `× 2,5^(L − 1)`; jedes Verarbeitungsglied kostet ×1,8 gegenüber dem Glied, dessen Produkt es verbraucht (`costPerChainStep`). Kein Level ist billiger als das vorige (Test).
- **Level n = n Ressourcen** (PK 0.6, Plan 3): Level 1 kostet **eine** Ressource, Level 2 zwei verschiedene, … Level 5 fünf verschiedene. Die zusätzlichen kommen möglichst aus **anderen Ästen**. Umgesetzt (Phase 1): Es zählen nur Güter, die es in der Epoche der Stufe schon gibt; Leiter-Güter einer späteren Epoche rücken nur nach, wenn die Epoche nicht genug hergibt – sonst hingen Level 4/5 bis zur nächsten Epoche fest (Stillstand, siehe `ENTSCHEIDUNGEN.md`). Beispiel Holzfäller:

  | Level | Kosten |
  |---|---|
  | 1 | Holz |
  | 2 | Holz, Steinwerkzeug (Steinaxt) |
  | 3 | Holz, Steinaxt, Seil |
  | 4 | Holz, Bronzewerkzeug, Seil, Brot |
  | 5 | Holz, Eisenwerkzeug, Seil, Brot, Leder |

  - Die Leitern aus `src/data/weave.ts` werden dabei übernommen: Bau → L1, „+L2“ → L2, neue dritte Ressource für L3, „+L4“ → L4, „+L5“ → L5 (siehe `VERFLECHTUNG.md` Abschnitt 4).
  - Gilt auch für Stufe II+: jede Stufe beginnt wieder mit der Ressourcenzahl ihres Levels, die Güter dürfen aber aus späteren Epochen sein.
- **Lager** wachsen geometrisch (×2,6 je Level, ×16 je Stufe).
- **Nächste Stufe** braucht Level 5 der aktuellen Stufe und die passende Epoche: Stufe I im Ring der Kategorie, jede weitere Stufe eine Epoche später. ~~Ab Epoche 10 ohne weitere Sperre unendlich.~~ [VERALTET: Phase 2.8]
- **Baukosten je Stufe** [umgesetzt: Phase 2.9, 0.9.2]: Stufe T kostet auf Level L min(5, L + T − 1) verschiedene Güter (Stufe II Level 1 = zwei). Militärgebäude passend: Kaserne aus Holz und Stein, Stufe II Bretter/Quader/Seile, IV Eisen, V Stahl; Schießhaus mit Seilen und Spitzen (später Pfeile, Bögen), Stall ab Stufe II mit Quadern, Schmiede mit Stahl.
- **Stufen als eigene Knoten** [umgesetzt: Phase 2.8, 0.9.0]: Stufe II, III … ist ein eigener Knoten im Ring ihrer Epoche, an der vorigen Stufe angehängt (Holzlager I → II). Der Nachfolger löst den Vorgänger ab (der bleibt auf Level 5 stehen und wirkt nicht mehr; Bewohner wandern mit), Werte sinken dabei nie. Die Linie endet mit der Stufe der Epoche 9. Einheiten bilden Linien (Keulenkrieger → Speerträger → …), jede Einheit ein Knoten an ihrem Vorgänger.
- **Bauzeiten und Bauschlange** [umgesetzt: Phase 3.6, 0.9.6; echte Dauern: Phase 13.6]: Bau und Ausbau aller Gebäude (Rohstoffe, Wirtschaft, Lagerung, Gebäude, Verteidigung, Glaube & Kultur, Wohnhaus) kosten Zeit. Bezahlt wird beim Auftrag, das Level kommt, wenn der Bau fertig ist; Abbrechen erstattet alles. Platzhalter für Level 5 je Epoche des Knotens: E1 6 min, E2 15 min, E3 45 min, E4 2 h, E5 5 h, E6 14 h, E7 1,5 Tage, E8 4 Tage, E9 12 Tage, E10 30 Tage; Level 1 ein Zehntel, dazwischen geometrisch; über Level 5 ×1,15 je Level. Sofort (ohne Bauzeit): Held, Einheiten, Miliz, Forschung, Gilden-Talente, Logistik, Vermächtnis und das kostenlose erste Level. **Bauarbeiter** (Beruf außerhalb des Baums, im Rathaus): jeder ist ein Bauplatz; Plätze je Epoche 2 · 2 · 3 · 3 · 3 · 4 · 4 · 4 · 4 · 5; Tempo nach Level ×1 … ×1,8; lernt nur beim Bauen; wer Level 5 erreicht, lernt nichts anderes mehr. Ohne Bauarbeiter baut das Dorf selbst auf einem Platz (Tempo 1). Die Schlange fasst Bauplätze + 2 Aufträge. Ein laufender Bau zählt nicht als Stillstand.
- Große Zahlen über `break_infinity.js`, Anzeige mit Kürzeln.
- ~~Zielzeiten je Aufstieg (20 h, 30 h …)~~ [VERALTET seit 04.12.2026]: Es gibt keine Zielzeiten.

---

## 4. Die 10 Epochen

[GEPLANT: Phase 1 als Gerüst, Inhalte je Phase.] Die heutigen 9 Zeitalter werden so umgeformt: Steinzeit → **Urzeit + Jungsteinzeit**, Eisenzeit + Antike → **Eisenzeit (Antike)**, neue **Epoche 10**.

| # | Epoche | Energie | Brennstoff | Neues System | Schlüsselgüter | Offline-Leistung |
|---|---|---|---|---|---|---|
| 1 | **Urzeit** | Muskelkraft | Holz | Rezepte, Level-Regel, Verschleiß, Nebenprodukte als Zusatz, Bewohner und Berufe | Seil, Feuerstein, Steinwerkzeug, Knochen | 15 % |
| 2 | **Jungsteinzeit** | Muskelkraft | Holzkohle | Landwirtschaft mit Saatgut, levelbare Forschung, erste Beförderung (Förster) | Holzkohle, Holz, Getreide, Leder | 20 % |
| 3 | **Bronzezeit** | Zugtiere (Ochsen) | Holzkohle | **Verderb und Konservierung**, **Energie**, Legierung 3 : 1 | Bronze, Zinn, Salz, Holzkohle | 25 % |
| 4 | **Eisenzeit (Antike)** | Wasserrad | Holzkohle | **Nebenprodukte blockieren**, **Logistik (Träger)**, Glaube & Kultur, Wunder | Eisenbarren, Holzkohle, Nägel, Brot | 30 % |
| 5 | **Mittelalter** | Windmühle, Hammerwerk | Holzkohle | **Teamjobs**, Pferde | Stahl, Pferd, Leim, Quaderstein | 35 % |
| 6 | **Renaissance** | Pumpwerke, bessere Wasserräder | Holzkohle + Steinkohle | **Bücher als Forschungsressource**, Schießpulver | Bücher, Schießpulver, Glas | 40 % |
| 7 | **Industrialisierung** | Dampf | Koks, Dampf | Dampfnetz, Eisenbahn, **Schule** | Maschinenteile, Stahl, Koks | 45 % |
| 8 | **Moderne** | Strom (mit Prioritäten) | Strom aus Kohle/Öl | Strom-Prioritäten, Raffinerie, Radar | Strom, Kunststoff, Kupferdraht | 50 % |
| 9 | **Zukunft** | Fusion, Solar, Akkus | Strom | **KI**, Drohnen, Roboter, Recycling, **Universität** | Chips, Prozessoren, Daten | 50 % |
| 10 | **Zeitalter der Magie und des Glaubens** | Mana | Mana + Strom | **Magie, Glaube, Verderbnis, Meisterberufe** | Weisheit, Mana, Glaubenspunkte | 50 % |

Ringe, Kosten-Epochen, Aufstiegs-Daten, Stufen-Sperren, Offline-Tabelle, Doktrinen, 3D-Karte und Sim werden in Phase 1 vollständig auf 10 umgestellt, auch wenn Inhalte fehlen; leere Epochen sind mit vorhandenen Inhalten spielbar, Epoche 10 ist bis Phase 13 gesperrt.

### 4.1 Aufstieg: drei Bedingungen [umgesetzt: Phase 4, 0.9.7 – E2 und E3; E4 mit Phase 5, 0.9.8; ab E5 kommt der Meilenstein mit der jeweiligen Phase]

Jeder Aufstieg braucht **alle drei** (Plan 2.5):
1. **Wellenziel** – eine bestimmte Welle überstehen (Abschnitt 14).
2. **Tribut** – typische Güter der Epoche opfern (sie sind danach weg).
3. **Epochen-Meilenstein** – eine Mindestzahl in dem System, das diese Epoche neu einführt.

| Aufstieg | Wellenziel | Tribut (E2/E3 vom Spieler bestätigt in Phase 5, E4 Startwert aus Phase 5, ab E5 Startwerte aus Phase 0b) | Epochen-Meilenstein |
|---|---|---|---|
| 1 → 2 | Welle **20** | **200 Stämme, 200 Nahrung, 80 Steine, 30 Seile, 25 Felle, 10 Jagdspeere** (bestätigt; ~~150 Fleisch, 300 Holz, 20 Steinwerkzeuge~~ [VERALTET: Phase 5]) | **4 Bewohner mit Hauptberuf** (Level 4 in einer Tätigkeit) |
| 2 → 3 | Welle **60** | **60 Bretter, 30 Quader, 40 Ziegel, 40 Fladenbrot, 15 Leder, 10 Tongefäße, 30 Holzkohle** (bestätigt; ~~400 Getreide, 200 Ziegel, 60 Leder~~ [VERALTET: Phase 5]) | **8 Forschungs-Level** und **3 Beförderungen** |
| 3 → 4 | Welle **120** | **120 Bronze, 15 Bronzemeißel, 15 Sicheln, 60 Pökelfleisch, 40 Leinen, 30 Platten, 30 Stoff** (umgesetzt 0.9.8; ~~300 Bronze, 200 Pökelfleisch, 100 Leinen~~) | **4 Gebäude mit Energie** (Ochsen) und **150 haltbare Nahrung konserviert** (hergestellt, nicht im Vorrat – sonst wäre es ein zweiter Tribut) |
| 4 → 5 | Welle **200** | 500 Eisenbarren, 600 Brot, 60 Schwerter | **20 Soldaten** (davon 10 Schwertkämpfer) und **5 Träger** im Einsatz |
| 5 → 6 | Welle **300** | 400 Stahl, 30 Pferde, 300 Quaderstein | **4 Teamjobs voll besetzt** und **10 Reiter** |
| 6 → 7 | Welle **420** | 200 Bücher, 400 Schießpulver, 300 Glas | **25 Forschungs-Level mit Büchern** und **Aufklärung Stufe 5** |
| 7 → 8 | Welle **560** | 300 Maschinenteile, 600 Beton, 400 Konserven | **10 Gebäude mit Dampf** und **5 Bewohner aus der Schule** |
| 8 → 9 | Welle **720** | 300 Elektronikbauteile, 600 Kunststoff, 600 Stahlbeton | **15 Gebäude am Strom** und **Aufklärung Stufe 7** (Radar) |
| 9 → 10 | Welle **900** | 100 Prozessoren, 1 Satellit | **KI-Modell Stufe 3** mit **Ausrichtung ≥ Fähigkeit** (der Satellit entdeckt die Ley-Linien) |

- Wellenziele, Tribute und Meilensteine sind Startwerte; die Sim zeigt, welche Bedingung zuletzt erfüllt wird. Keine der drei soll im Schnitt allein um Stunden verzögern.
- Epochen, deren System erst in einer späteren Phase kommt, haben bis dahin nur Welle + Tribut.
- Im Dorf-Blatt stehen alle drei als Benötigt-Liste mit Fortschritt („Bewohner mit Hauptberuf 2/4“), jede antippbar.
- **Nicht alles nötig:** Man muss nicht alles erforschen. Man kann mehrere Epochen überspringen. Nicht Erforschtes bleibt im Baum verfügbar; braucht man es später, muss man die **komplette Kette nachholen** (Forschung, Gebäude, Bewohner, die die Berufe hochleveln). Keine Abkürzung.
- ~~Aufstieg über Bedingungsliste (Forschung, Gebäude, Bewohner, Welle, Level) + Rohstoffe; Erzkunde/Metallurgie/Philosophie als Pflicht-Forschung; „in jeder Steinzeit-Kette ein Glied auf L5“~~ [VERALTET: Phase 4]. Die heutige Bedingungsliste wird zur Anzeige der drei Bedingungen.
- **Doktrinen** bleiben: Jeder Aufstieg erlaubt die Wahl einer Doktrin (Wirtschaft / Geist / Krieg), fest bis Prestige. Zuordnung: Aufstieg in 2 = heute Bronzezeit-Satz (Handwerk/Handel/Krieg), in 3 = heute Eisenzeit-Satz (Zünfte/Vorratshaltung/Eroberung), in 4–9 = heute Antike … Zukunft (Republik/Kult/Legion … Automation/Singularität/Roboterarmee). **In 10 ist die Doktrin die Weihe** (Abschnitt 18): „Der Kirche geweiht“ / „Pakt mit der Unterwelt“ / „Gleichgewicht des Banns“.

---

## 5. Reiche (Hauptäste)

| Reich | Erscheint | Inhalt |
|---|---|---|
| **Held** | Start | Klasse, Angriff, Verteidigung, Fähigkeiten, Führung, Ausrüstung |
| **Rohstoffe** | Start | Kategorien mit Produktionsketten (Rezepte); nur Rohstoff → Rohstoff (Sägewerk, Köhlerei, Schmelze …) [Phase 2.9] |
| **Gilden** | erster Bewohner | Bewohner, Berufe, Berufsbaum, Wohnhaus |
| **Verteidigung** | erste Welle angekündigt | Mauern, Türme, Fallen, Aufklärung |
| **Wirtschaft** | Forschung „Werkzeugbau“ (oder erstes Lager) | Herstellung von Gegenständen (Werkzeuge mit Werkplatz/Gießerei/Zeugschmiede, Waffenkammer), Logistik; ab Epoche 3 **Energie**, ab 4 **Träger** [umgesetzt: Phase 2.9, 0.9.2] |
| **Lagerung** | erster Lager-Punkt im Wissen | Alle Lager samt Stufen: Rohstofflager (Holz, Stein, Schilf, Marmor, Lagerhaus), Vorräte (Vorratsgrube, Scheune), Werkstattlager (Werkzeugkammer, Zeughaus, Metall, Gold, Stahl), Großlager (ab Epoche 6) [umgesetzt: Phase 2.9, 0.9.2] |
| **Gebäude** | erste Bauten | Dorfgebäude (Rathaus, Lager, Heilerhütte …) und Militärgebäude |
| **Militär** | Kaserne | Einheiten, Miliz |
| **Wissen** | Lagerfeuer (Urzeit) | Forschung (1 aktiv + 1 Warteschlange, levelbar), Heureka |
| **Glaube & Kultur** | Epoche 4 | Schrein, Tempel, Priester, Kultur, Wunder; in Epoche 10 göttlich/satanisch |
| **Magie** [GEPLANT: Phase 13] | Epoche 10 | Weisheit, Mana, göttliche Magie, satanische Magie, Bann |

Alle Freischaltbedingungen stehen in den Daten.

---

## 6. Produktion

### 6.1 Rezepte
- Jedes Gebäude verarbeitet **Inputs zu Outputs** nach einem Rezept (Gebäude, Inputs mit Mengen, Outputs inkl. Nebenprodukte, Zykluszeit, Epoche, Energiebedarf, Beruf) – PK 0.1 und Anhang C. Abbau-Gebäude (Jäger, Sammler, Holzfäller, Minen) haben keine Inputs außer Verschleiß.
- Ein Gebäude ohne **vollständige** Inputs steht still. Kein Teil-Output.
- Mehrere Rezepte je Gebäude: Es stellt eines nach dem anderen her (Wahl im Blatt oder Automatik „macht, was am knappsten ist“) – so heute schon bei Werkbank, Gießerei, Zeugschmiede.
- Die heutigen Glieder (Umwandlung mit Rate, Verbraucher-Ketten) laufen ab Phase 1 über dieselbe Rezept-Engine. **Bleibt:** Auslastungsregler 0/25/50/75/100 %, Reserve, Engpass-Zeile („wartet auf Holz“, „Lager voll“), Rohstoff-Blatt, Benötigt-Liste, „Wird gebraucht für“.
- Kettenregel: Jedes Glied liefert bei gleichem Level mindestens 120 % dessen, was das nächste verbraucht (Test).

### 6.2 Puffer je Gebäude
- Jedes Produktionsgebäude hat einen **Eingangspuffer und einen Ausgangspuffer von je 15 % der Lagergrenze** des jeweiligen Guts.
- Das Gebäude holt seine Inputs in den Eingangspuffer und überbrückt damit kurze Lücken. Fertige Ware geht in den Ausgangspuffer und von dort ins Lager.
- Ist das Lager voll, füllt sich der Ausgangspuffer; ist auch er voll, **steht das Gebäude**. Ab Epoche 4 auch dann, wenn nur ein **Nebenprodukt** nicht abgenommen wird.
- Pufferinhalt zählt nicht zum Lagerbestand und ist im Gebäude-Blatt sichtbar (zwei kleine Balken).

### 6.3 Nebenprodukte [umgesetzt: Phase 1 (Zusatzertrag), Phase 6, 0.10.0 (Blockade, Ablassen mit 75 %)]
- Viele Rezepte erzeugen ein zweites Produkt (Fell, Knochen, Rinde, Asche, Teer, Schlacke, Spreu, Gas, Schrott, Verfall – PK 0.4).
- **Epoche 1–3:** nur Zusatzertrag; nicht gebraucht = verfällt.
- **Ab Epoche 4:** nicht abgenommen → Ausgangspuffer voll → Gebäude stoppt (Datenfeld „blockiert ab Epoche“). Verwertung: Straßen (Schlacke + Stein), Pottasche (Asche), Viehfutter (Spreu).
- Nebenprodukte (Eier, Fleisch an Weide-Gliedern) sind echte Rezept-Outputs.

### 6.4 Verschleiß
- Werkzeuge haben Haltbarkeit; jeder Arbeitsplatz verbraucht z. B. 1 Werkzeug je 50 Zyklen. Werkzeugstufen: Steinwerkzeug → Bronzewerkzeug → Eisenwerkzeug → Stahlwerkzeug → Maschinenteile.
- Zwölf Werkzeuge als einzelne Güter (Runde 2, Phase 4c): Steinhammer, Steinaxt, Grabstock, Schaber (Urzeit, Werkplatz) · Bronzemeißel, Sichel, Schere, Blasebalg (Bronzezeit, Gießerei) · Säge, Spitzhacke, Zange & Amboss, Pflug (Eisenzeit, Zeugschmiede). Werkzeugwahl je Glied (billig oder besser: hält 3× so lange, +20–40 %), Automatik = bestes vorhandenes.
- **Ohne Werkzeug 25 % Tempo** (PK 0.3). Das Spiel bleibt nie ganz stehen.
- Auch **Waffen und Rüstungen** gehen nach jeder Welle zum Teil kaputt [umgesetzt: Phase 7, 0.11.0 – 5 % der Ausgerüsteten je Welle, Ersatz automatisch aus dem Lager].
- Betriebsstoffe statt Werkzeug bleiben, wo sie passen (Jäger: Knochenspeer statt heute Pfeile [Phase 2], Fischer: Seile).

### 6.5 Verderb und Konservierung [umgesetzt: Phase 5, 0.9.8 – Salz und Pökelfleisch; Räucherei usw. mit ihren Epochen]
- Epoche 1–2: nichts verdirbt, nur das Lager ist begrenzt.
- Ab Epoche 3 verdirbt Nahrung: Fleisch, Fisch, Beeren, Eier schnell; Brot, Fladenbrot, gebratenes Fleisch mittel; Getreide, Mehl langsam; Pökel- und Räucherfleisch kaum.
- Gegenmittel nach Epoche: Salz → Pökelfleisch (3), Räucherei (4), Konserven (7), Kühlhaus mit Strom (8), Stasis-Rune (10).
- Anzeige „verdirbt in …“ und Verderb-Verlust im Nahrungs-Blatt. **Verdorbenes zählt als Gut** (Rohstoff für Verfall in Epoche 10).
- Umgesetzt als Halbwertszeit je Gut (`shelfMin`): Beeren, Fleisch, Fisch, Milch und Eier 30 min; Fladenbrot und gebratenes Fleisch 90 min; Getreide 6 h; Pökelfleisch ~50 h. Kornspeicher-Stufen (−4 % je Level, bis −50 %) und die Forschung Einsalzen (−10 %) bremsen. Was verdirbt, landet (bis zum Lager) als „Verdorbenes“ im Kornspeicher. Offline verdirbt es im selben Tempo wie die Produktion läuft.

### 6.6 Energie [umgesetzt: Phase 5, 0.9.8 – Gerüst und Ochsen; Phase 6, 0.10.0 – Wasserrad (4 Fluss-Plätze, je 2 Antriebe); Wind, Dampf, Strom folgen]
- Gebäude mit Energie-Anschluss laufen ohne Energie mit Grundtempo, mit Energie deutlich schneller. Energiequellen versorgen eine begrenzte Zahl Gebäude; **der Spieler verteilt**.
- Muskelkraft (1–2) → **Ochsen** (3: Pflug +50 % Ernte, Göpel; fressen Getreide) → **Wasserrad** (4: nur auf begrenzten **Fluss-Knoten**, je Rad 2 Gebäude: Mühle, Blasebalg am Rennofen, Sägewerk) → **Windmühle** (5, schwankend 50–150 %), Hammerwerk → Pumpwerke (6) → **Dampf** (7: Kessel versorgt z. B. 4 Fabriken; fehlt Dampf, laufen alle anteilig langsamer) → **Strom** (8: Prioritäten; bei Mangel fallen zuerst Gebäude mit niedriger Priorität aus) → **Fusion, Solar, Akkus** (9) → **Mana** (10, nur magische Gebäude).
- Umgesetzt als allgemeine Regel (`src/engine/game/energy.ts`, Inhalte in `src/data/energy.ts`): Energie-Art mit Einheiten (Bestand eines Guts, z. B. Ochsen, plus Kennzahl `energy:<art>` für Quellen-Knoten) und Unterhalt; Gebäude mit Anschluss (`NodeDef.energy`, Bonus je Art); der Spieler teilt Einheiten zu (Wirtschaft › Energie, oder im Knoten-Blatt). Mehr angeschlossene Gebäude als Einheiten oder fehlender Unterhalt → alle anteilig schwächer. Ochsen: Ochsenzucht (Getreide + Wasser → Ochse), je Ochse 1 Getreide/min; Anschluss Feld +50 %, Flachsfeld +50 %, Brunnen +40 %, Steinbruch +40 %, Lehmgrube +30 %; Joch und Geschirr / Forschung Joch und Pflug +10 % je Stufe.

### 6.7 Brennstoff als roter Faden (PK 0.2)
Holz (1) → Holzkohle (2–5) → + Steinkohle (6) → Koks, Dampf (7) → Strom (8) → Solar/Fusion + Akkus (9) → Mana (10). Alte Brennstoffe verschwinden nicht: Ein Gebäude läuft mit dem alten Brennstoff weiter, bis es per Upgrade umgestellt wird. Holz bleibt bis zum Ende Baumaterial. [umgesetzt für Holz/Holzkohle: Phase 5, 0.9.8 – Schmelze und Saline verbrennen Holz oder (länger, +25 %) Holzkohle, Wahl „Brennstoff“ im Blatt; ab Epoche 6 weiter]

### 6.8 Logistik
- **Bis Epoche 3:** wie heute. Lieferung startet bei 100 %, Logistik-Knoten (Tragekörbe, Ordentliches Stapeln, Trampelpfade, Ochsenkarren) steigern multiplikativ über 100 % hinaus, wirken auf alles aus den Abbauzonen.
- **Ab Epoche 4** [umgesetzt: Phase 6, 0.10.0 – Fuhrwesen mit Trägerdienst, Wagnerei, Wegebau]: **Träger** (Bewohner-Tätigkeit, Forschung „Logistik 1“). Gebäude der Epoche 4 und später laufen **ohne Träger mit 70 %**, ältere bleiben bei 100 %. Karren verdoppeln einen Träger (verschleißen: Nägel, Leder), Straßen (Schlacke + Stein) machen schneller. Anzeige je Gebäude „Lieferung x %“. Später: Pferdewagen (5), Lagerhäuser als Zwischenpuffer (Logistik 2), Kanäle (6), Eisenbahn (7, Bahnhof ersetzt 10 Träger), LKW-Routen (8), Drohnen (9).

### 6.9 Lager
Lagergruppen je Gut (Holzlager, Nahrungslager/Vorratsgrube, Steinlager, Schilfschuppen, Werkzeugkammer, Zeughaus, Scheune, Metalllager, Schatzkammer …). Tongefäße erweitern ab Epoche 2 das Lager für Getreide und Wasser (Speicher Level 2). Forschung „Vorratsgruben 1, 2, 3 …“.
**Lagerung zweigeteilt** [umgesetzt: Phase 2.9, 0.9.2]: Im Wissen schaltet der Forschungszweig „Lagerung“ je Material ein Lager frei (Holz stapeln, Steinhaufen, Trockenboden, Vorratsgruben 1, Werkzeughaken, Waffengestelle, Erzkisten, Heuboden, Tresorbau, Steinhof, Stahlhalle, Pulvermagazin, Fabriklager, Tanklager, Reinraumtechnik); gebaut und erweitert werden die Lager im eigenen Dorf-Ast „Lagerung“. Die Urzeit-Punkte kosten nur 1 Wissen. Die bisherigen Bedingungen (z. B. 30 Pfeilspitzen fürs Zeughaus) gelten zusätzlich.

### 6.10 Abbauzonen
Abgebaute Rohstoffe liegen im äußeren Ring (Wald, Felder, Steinbruch, Minen, Weide, Fluss-Knoten, später Ley-Knoten). Veredeltes entsteht in der Stadt. Rohstoffe werden pro Minute angezeigt, intern pro Sekunde gerechnet.

---

## 7. Nahrung (Mischform) [umgesetzt: Phase 2, 0.8.0]

- **Nahrungssorten sind echte Güter** mit eigener Kette und eigenem Verderb.
- Jede essbare Sorte hat einen **Nährwert**. Bewohner, Soldaten und alle Kosten, auf denen nur „Nahrung“ steht, ziehen aus dem **Nahrungsvorrat** = Summe aller essbaren Sorten × Nährwert. Verbraucht wird zuerst, was am schnellsten verdirbt (Einstellung „was zuerst essen“ im Nahrungs-Blatt).
- Rezepte und Einheiten dürfen bestimmte Sorten verlangen (Pökelei: Fleisch; Soldaten ab Epoche 4: Brot; Reiter: Hafer).
- Die Leiste zeigt oben nur „Nahrung“ (Summe); ein Tipp öffnet die Sorten.
- **Rohstoff-Leiste mit festen Gruppen** [umgesetzt: Phase 2.6, 0.8.3]: Holz, Nahrung, Stein, Schilf, Werkstatt, Wolle & Leder, Erze & Metall, Papier & Pulver, Industrie, Wissen & Ruhm (Daten in `src/data/bargroups.ts`). Eine Gruppe erscheint mit ihrem ersten Gut, leuchtet rot, wenn ein Gut leer ist, das ein laufendes Gebäude verarbeitet oder verschleißt (geht vor), sonst gelb, wenn etwas voll ist, und klappt beim Antippen ihre Güter auf (0.8.4).
- **Verbrauch:** Kein Unterhalt pro Bewohner. Nahrung kosten Aufnahme, Ausbildung und Bauten. **Nur Soldaten** verbrauchen laufend Nahrung, und zwar **nur während einer Welle** (Feldküche). Wird Nahrung im Test zu locker, ist „Verbrauch pro Haus“ der nächste Hebel (Kennzahl in `balance.ts` vorbereitet).
- ~~Ein einziger Rohstoff „Nahrung“ ohne Sorten~~ [VERALTET: Phase 2].

| Sorte | Epoche | Herkunft | Nährwert (Start) | Verderb (ab E3) |
|---|---|---|---|---|
| Beeren | 1 | Sammler | 1 | schnell |
| Fleisch | 1 | Jäger, Pferch, Viehweide | 2 | schnell |
| Gebratenes Fleisch | 1 | Lagerfeuer | 3 | mittel |
| Fisch | 2 | Fischer | 2 | schnell |
| Getreide | 2 | Feld | 1 | langsam |
| Fladenbrot | 2 | Steinofen | 3 | mittel |
| Eier | 3 | Hühnerhof | 1 | schnell |
| Pökelfleisch | 3 | Pökelei | 3 | kaum |
| Brot | 4 | Bäckerei | 4 | mittel |
| Räucherfleisch | 4 | Räucherei | 4 | kaum |
| Mehl, Hafer, Saatgut | 2–5 | – | 0 (nicht essbar) | langsam |
| Konserven | 7 | Konservenfabrik | 5 | nie |

---

## 8. Güter und Ketten je Epoche

Alle 10 Epochen vollständig in **`docs/REZEPTE.md`** (Rezept, Beruf, Energie, Verderb, mindestens 3 Abnehmer je Gut): Epoche 1–4 aus Phase 0, Epoche 5–10 aus Phase 0b. Die Phasen 10–13 bauen daraus.

| Epoche | Gebäude und Güter (Kurzfassung) | Engpass | Phase |
|---|---|---|---|
| 1 Urzeit | Wald (schrumpft ohne Förster), Holzfäller (Holz + Rinde), Jäger (Fleisch + Fell + Knochen), Sammler (Beeren, Fasern, selten Feuerstein), Steinsammler (Lesesteine), Schilfsammler; Lagerfeuer (Seil aus 3 Fasern, gebratenes Fleisch, Wissen), Werkplatz (4 Steinwerkzeuge, Knochenspeer, Pfeilspitzen); Vorratsgrube, Holzlager, Palisade | Fasern → Seil; Feuerstein (Werkzeug **oder** Speer) | 2 |
| 2 Jungsteinzeit | Feld mit Saatgut-Rücklage, Brunnen (Wasser), Steinbruch, Steinmetz (Quader), Lehmgrube, Förster (Setzlinge), Köhlerei (Holzkohle + Asche, ab L3 Teer), Gerberei (Leder), Rüstmacher (Lederrüstung), Töpferei (Tongefäß), Brennofen (Ziegel), Steinofen (Fladenbrot), Fischer, Spaltplatz/Sägewerk (Bretter), Seilerei, Pferch (ergänzt), Ahnenfeuer (ergänzt), Heilerhütte | Holzkohle; Holz dreifach gebraucht | 4 |
| 3 Bronzezeit | Kupfer- und Zinnmine, Schmelze (Barren + Schlacke), Gießerei (Bronze 3 : 1, Bronzewerkzeuge, Bronzespeer), Salzsiederei, Pökelei, Weide (Ochsen), Flachsfeld, Webstube (Leinen), Schafe/Wolle/Weberei (Stoff), Hühnerhof (Federn, Eier), Viehweide, Leimsiederei (ergänzt aus E5), Plattenwerk, Pfeilmacher, Bogenbauer, Schreiber | Zinn (3 : 1), Salz ↔ Schmelze um Holzkohle | 5 |
| 4 Eisenzeit (Antike) | Eisenmine, Rennofen (Roheisen + Schlacke), Schmiede (Eisenbarren, Nägel, Eisenwerkzeuge), Waffenschmiede (Schwert), Wasserrad, Mühle (Mehl + Spreu), Bäckerei (Brot), Räucherei, Wagnerei (Karren), Siederei (Pottasche), Bleimine, Blei, Bleirohr, Goldwäsche, Goldmine, Münzprägung, Marmor, Glaube & Kultur, Straßen | Holzkohle (Rennofen), Schlacke | 6 |
| 5 Mittelalter | Hafer, Gestüt (Pferd, Mist), Schäferei, Walkmühle (Tuch), Färberei, Stahl, Stahlwerkzeug, Kettenhemd, Langbogen, Armbrust, Pike, Balken (Teamjob), Quader mit Stahlwerkzeug, Kalk, Sand, Mörtel, Glocke (Teamjob), Pergament, Skriptorium, Apotheke, Böttcherei, Pech, Windmühle, Hammerwerk, Trebuchet-Turm | Pferde (Militär ↔ Logistik) | 10 |
| 6 Renaissance | Steinkohle, Glas, Linse, Papier, Buch, Tinte, Salpeter (aus Mist), Schwefel, Schießpulver, Hochofen (Gusseisen), Kanone, Muskete, Musketenkugeln | Bücher (Forschung), Salpeter | 10 |
| 7 Industrialisierung | Koks (+ Teer, Gas), Bessemer-Stahl, Dampf, Zahnrad, Rohr, Dampfmaschine, Maschinenteile, Kalk, Zement, Beton, Schiene, Lokomotive, Weißblech, Konserve, Gewehr, Patronen | Dampf | 11 |
| 8 Moderne | Rohöl, Raffinerie (Benzin, Diesel, Bitumen, Gas), Kunststoff, Kraftwerke, Kupferdraht, Kabel, Elektromotor, Elektronik, Radar, Asphalt, Dünger, Gummi, Reifen, LKW, Lötzinn, Leiterplatte, Funkgerät, Stahlbeton, Kühlhaus | Strom, Raffinerie-Gleichgewicht | 11 |
| 9 Zukunft | Silizium, Chip, Lithium, Akku, Solarpanel, Drohne, Roboter, Laser, Platine, Prozessor, Kühlmittel, Daten, Recycling, Nanomaterial, Fusionsreaktor, Satellit; KI (Abschnitt 17) | Daten (KI ↔ später Magie) | 12 |
| 10 Magie und Glaube | Weisheit, Ley-Energie, Mana, Mana-Kristall; Licht-Essenz, Heiltrank, Segensrune, Lichtstab; Verfall, Schatten-Essenz, Fluchrune, Schattenstab, Grimoire; Kaltes Eisen, Bannstein, Bannklinge, Bannamulett; Kräuter, Manatrank, Stasis-Rune, Golem, Seherkugel (Abschnitt 18) | Weisheit, Ley-Knoten | 13 |

**Langlebige Rohstoffe** (PK Anhang A): Holz, Leder, Knochen, Asche/Pottasche, Sand, Kupfer, Zinn, Blei, Glas, Salz, Bücher bleiben bis Epoche 9–10 gefragt.

---

## 9. Bewohner und Berufe

### 9.1 Bewohner (heute)
- Bewohner werden aufgenommen (Kosten Nahrung, sobald es Stoff gibt dazu Stoff, ab dem 10. Bretter, ab dem 30. Steinhammer), ein Wohnhaus (~~Level 1–20, +5 Plätze je Level~~ [VERALTET: Phase 3] → ohne Obergrenze, +5, +6, +7 … Plätze, Kosten Level n = n Güter bis zu den Chips der Zukunft [umgesetzt: Phase 3, 0.9.4]). Namen und Geschlecht zufällig (gespeicherter Zufall). Kein Unterhalt. Bewohner sterben nicht, sie werden verwundet; die Heilerhütte/Krankenhaus heilt schneller.
- Arbeitsplätze je Kettenglied und Stufe; Automatik zum Einteilen (abschaltbar); Pause gibt Bewohner frei.
- **Gilden** (Skilltree-Ebene): Gilden-Level +15 % für alle Bewohner eines Berufs, Talente „Lehrlinge“ und „Meisterstück“. Bleiben in Runde 3; eine Gilde erscheint mit dem ersten Bewohner im Beruf [Anpassung Phase 3].
- **Miliz** (Bürgerwehr): Bewohner kämpfen ohne Kosten mit, lernen im Kampf, werden verwundet statt getötet. **Ränge** [umgesetzt: Phase 6.3, 0.10.3]: Rekrut → Wache (3 Wellen) → Veteran (8) → Feldwebel (15) → Hauptmann (25), +5 … +25 % Angriff und Leben; gezählt werden mitgekämpfte Wellen, befördert wird vom Spieler gegen Nahrung.
- ~~Fähigkeit je Beruf bis ×1,8 (`1 + 0,8 × (1 − 0,5^(min/90))`)~~ [VERALTET: Phase 3] → Level 1–5 je Tätigkeit.
- ~~Leerer Arbeitsplatz arbeitet mit 65 %~~ [VERALTET: Phase 2] → 15 % (9.3).
- **Wachstum deutlich langsamer** (DE: „viel zu früh viel zu viele Bewohner“) [umgesetzt: Phase 2, 0.8.0].
- **Kosten an den Lagern ausgerichtet** (Spieltest 0.8.0) [umgesetzt: Phase 2.6, 0.8.3; Hotfix 0.9.9]: Marken-Bewohner am Ende jeder Epoche (10 → E1, 20 → E2, 32 → E3, 45 → E4; spätere über `balance.ts`) kosten einen Anteil der Lagergrenze ihrer Epoche (E1 50 %, E2 60 %, danach 35 %), Bezug eine Lager-Stufe tiefer als in der Epoche frei wird; kein Gut kostet mehr als 60 % des Lagers, das der Spieler gerade füllen kann. Nach 3 Bewohnern zum Höchstpreis muss erst eines dieser Lager wachsen (Level oder Lager-Forschung) [umgesetzt: 0.9.10]; ohne sichtbares Lager gibt es keine Sperre. ~~7 → E2, 8 → E3, 20 → E4, 35 → E5, 85 %~~ [VERALTET: Hotfix 0.9.9 – Bewohner 8 kostete 12 000 Nahrung bei 7 000 Lager]. Vorher: dazwischen steigen die Kosten gleichmäßig. Lagergrenze der Epoche = jedes Lager auf der Stufe, die in der Epoche frei wird, Level 1, mit der Lager-Forschung der Epoche; bei Nahrung zählen nur die Rohsorten. Werkzeuge haben einen kleinen Anker (5 %). ~~×1,6 je Bewohner~~ [VERALTET: Phase 2.6].

### 9.2 Erfahrung, Hauptberuf, Beförderung [umgesetzt: Phase 3, 0.9.4]
- Jeder Bewohner sammelt Erfahrung in **jeder** Tätigkeit, die er ausübt (Level 1–5).
- **Lerntempo** [0.10.3, Phase 6.3]: Level 2 / 3 / 4 / 5 nach 30 min / 75 min / 2,5 h / **10 h** Arbeit (Level 5 eher am Ende der Epoche; ~~5 h~~ [VERALTET: Phase 6.3]); das Gilden-Talent Lehrlinge hilft nur bis zum Hauptberuf. Vorher [0.9.12]: Level 2 / 3 / 4 / 5 nach 30 min / 75 min / 2,5 h / 5 h Arbeit (bei voller Auslastung; Lehrlinge, Lagerfeuer, Schreiber beschleunigen). ~~6 / 16 / 32 / 80~~ [VERALTET: 0.9.11], ~~12 / 35 / 75 / 180 min~~ [VERALTET: 0.9.12, Spieler wollte es langsamer; 1 h / 10 h streckte die Urzeit auf 3 h mit Stillständen, daher der Mittelweg]. Meilensteine (4 Hauptberufe, 3 Beförderungen) bleiben – Balancing später.
- Wer in einer Tätigkeit **Level 4** erreicht, hat damit seinen **Hauptberuf**; alle anderen Tätigkeiten gehen danach nur bis Level 3. Vorher ist er nicht festgelegt.
- **Beförderung:** Ein höherer Beruf setzt **Level 4 im Vorberuf** voraus; der neue Beruf wird Hauptberuf.
- **Freier Jobwechsel:** 3–5 Leute dürfen auf einen Rohstoff gesetzt werden; im fremden Job arbeiten sie langsamer als im spezialisierten.
- **Kein Quereinstieg:** Berufe späterer Epochen erreicht man nur über die Linie.

| Epoche des Spielers | Einstieg neuer Bewohner |
|---|---|
| 1–6 | immer als Jäger, Sammler oder Holzfäller (Level 1) – Herkunft **Wurzel** [umgesetzt: Phase 3] |
| ab 7 | **Schule:** Einstieg in der eigenen Linie auf dem Beruf der Epoche 3 (Level 1), kostet Bücher – Herkunft **Setzling** [GEPLANT: Phase 11] |
| ab 9 | **Universität:** Bewohner mit Level 4 in Epoche 3 seiner Linie studiert die Berufe der Epochen 4–5 („Geschichtsstudium“, kostet Bücher + Daten, belegt einen Studienplatz) und steht danach in Epoche 5 auf Level 1 – Herkunft **Pfropfreis**. Erzeugt keine fertigen Bewohner [GEPLANT: Phase 12] |

- **Herkunft** sichtbar an jedem Bewohner (Wurzel / Setzling / Pfropfreis), Laufbahn einsehbar (z. B. Holzfäller → Förster → Köhler …), Filter „Wurzel-Bewohner je Linie“ und „Wie weit bis zum Meisterberuf“.
- **Teamjobs** (ab Epoche 5, PK 0.8): Hauptkraft + Gehilfe derselben Linie mit niedrigerem Level; Tempo nach dem Durchschnitt beider Level; einer allein = Stillstand (0 %). Roboter/KI nie beide Plätze. Teamjobs: Zweimann-Säge (5), Großguss (5), Glashütte (6), Druckerpresse (6), Kanonengießerei (6), Lokomotive (7), Hochofen-Abstich (7), Raffinerie-Leitstand (8), Reinraum (9), Ritualkreis (10). [Engine umgesetzt: Phase 3; Inhalte E5/E6 umgesetzt: Phase 10, 0.14.0 – Zweimann-Säge = Zimmerei, Großguss = Glockengießerei; später GEPLANT Phase 11 ff.]
- **Ältestenrat** (Epoche 10): Bewohner mit einer Linie über **≥ 6 Epochen** können aufsteigen und erzeugen laufend Weisheit statt zu produzieren. Meister zählen automatisch dazu.

### 9.3 Arbeiten ohne Bewohner [umgesetzt: Phase 2, 0.8.0]
Gebäude ohne Bewohner laufen mit **15 %** (Spanne 10–20 %, Wert in `balance.ts`), nie ganz still, weil Bewohner bewusst schwer zu bekommen sind. **Ausnahme:** die drei Start-Tätigkeiten der Urzeit (Jäger, Sammler, Holzfäller) laufen leer mit **50 %**, damit der erste Start nicht hängt.

### 9.4 Fünf Meisterberufe (Epoche 10) [GEPLANT: Phase 13]
- Nur für **Wurzel-Bewohner** der passenden Linie (keine Setzlinge, keine Pfropfreiser), **je eine Meisterstelle**. Fehlt ein Meister, muss ein neuer Bewohner in Epoche 1 anfangen.
- Zwei Startberufe führen zu **zwei** Meisterberufen; der Bewohner entscheidet sich unterwegs.

| Meisterberuf | Wurzel | Linie (Beispielweg) | Wirkung (Vorschlag) |
|---|---|---|---|
| **Erzmagier** | Sammler | Wissen (Erzähler → Schreiber → Lehrer → Mönch → Drucker → Wissenschaftler → Professor → KI-Forscher/Programmierer) oder Heilkunde (Heiler → … → Mediziner) | stärkster Zauberwirker, schaltet Großzauber frei |
| **Hohepriester** (göttlich) | Sammler | Wissens-Linie über den Priesterzweig: Erzähler → Schreiber → Lehrer → Mönch → **Prediger → Pfarrer → Seelsorger → Theologe** (ergänzt) | führt die göttliche Magie, wandelt Glaubenspunkte effizient in Segen, Engel |
| **Bestienbändiger** | Jäger | Viehhalter → … → Tierarzt → Genetiker oder Gerber → … → Drohnenpilot | zähmt magische Kreaturen (Greifen) für Armee und Logistik |
| **Hexenmeister** (satanisch) | Jäger | Schamanen-Linie: Schamane → Wahrsager → Orakelpriester → Astrologe → Okkultist → Spiritist → Psychologe → **Parapsychologe** (Spieler, Phase 0b) | führt die satanische Magie, schließt Pakte zu besseren Bedingungen |
| **Druide** | Holzfäller | Förster → … → Holzchemiker → Bio-Ingenieur | kontrolliert Ley-Knoten und Natur, verdoppelt Ley-Energie |

Wird eine Meisterstelle frei, zeigt das Spiel, welche Wurzel-Bewohner am nächsten dran sind (für alle fünf). Andere Bewohner auf demselben Weg werden stattdessen Alchemist, Lichtmagier, Schattenhexer usw.

### 9.5 Berufsbaum Epoche 1–10 [umgesetzt: Phase 3 (Daten in `src/data/professions.ts`, Berufsbaum bei den Gilden); Tätigkeiten je Epoche GEPLANT ab Phase 4]
Nach PK „Berufslinien“, ergänzt um den Priesterzweig der Wissens-Linie (Hohepriester) und den Hexenmeister. **Phase 0b (Spieler):** Der Psychologe führt nicht mehr zum Datenanalysten, sondern zum neuen **Parapsychologen** (Epoche 9) und von dort zum Hexenmeister. Der Datenanalyst bleibt in Epoche 9 und kommt aus dem **Professor**; die KI-Berufe (KI-Forscher, KI-Aufseher) kommen nur noch aus dem Professor. Beförderung immer ab Level 4. Ein Beruf kann aus mehreren Vorberufen entstehen (Wege treffen sich). Meisterberufe fett.

| Ep. | Beruf | entsteht aus | wird befördert zu (nächste Epoche) |
|---|---|---|---|
| 1 | Holzfäller | Start | Förster, Köhler, Steinmetz |
| 1 | Jäger | Start | Gerber, Viehhalter, Schamane |
| 1 | Sammler | Start | Bauer, Heiler, Erzähler |
| 2 | Förster | Holzfäller | Holzhandwerker |
| 2 | Köhler | Holzfäller | Schmelzer, Töpfer |
| 2 | Steinmetz | Holzfäller | Bergmann |
| 2 | Gerber | Jäger | Sattler |
| 2 | Viehhalter | Jäger | Ochsenhirte |
| 2 | Schamane | Jäger | Wahrsager |
| 2 | Bauer | Sammler | Ackermann, Weber, Salzsieder |
| 2 | Heiler | Sammler | Kräuterkundiger |
| 2 | Erzähler | Sammler | Schreiber |
| 3 | Holzhandwerker | Förster | Wagner, Mühlenbauer |
| 3 | Schmelzer | Köhler | Eisenhüttenmann, Schmied |
| 3 | Töpfer | Köhler | Baumeister |
| 3 | Bergmann | Steinmetz | Steiger |
| 3 | Sattler | Gerber | Fuhrmann |
| 3 | Ochsenhirte | Viehhalter | Viehzüchter |
| 3 | Wahrsager | Schamane | Orakelpriester |
| 3 | Ackermann | Bauer | Müller |
| 3 | Weber | Bauer | Tuchmacher |
| 3 | Salzsieder | Bauer | Räucherer |
| 3 | Kräuterkundiger | Heiler | Bader |
| 3 | Schreiber | Erzähler | Lehrer |
| 4 | Wagner | Holzhandwerker | Zimmermann, Bogner |
| 4 | Mühlenbauer | Holzhandwerker | Zimmermann |
| 4 | Eisenhüttenmann | Schmelzer | Stahlschmied |
| 4 | Schmied | Schmelzer | Stahlschmied, Waffenschmied, Plattner |
| 4 | Baumeister | Töpfer | Steinmetzmeister |
| 4 | Steiger | Bergmann | Bergmeister |
| 4 | Fuhrmann | Sattler | Pferdezüchter |
| 4 | Viehzüchter | Ochsenhirte | Pferdezüchter, Schafhirte |
| 4 | Orakelpriester | Wahrsager | Astrologe |
| 4 | Müller | Ackermann | Bäcker |
| 4 | Tuchmacher | Weber | Färber |
| 4 | Räucherer | Salzsieder | Vorratsmeister |
| 4 | Bader | Kräuterkundiger | Apotheker |
| 4 | Lehrer | Schreiber | Mönch |
| 5 | Zimmermann | Wagner, Mühlenbauer | Schiffbauer, Papiermacher |
| 5 | Bogner | Wagner | Büchsenmacher |
| 5 | Stahlschmied | Eisenhüttenmann, Schmied | Kanonengießer |
| 5 | Waffenschmied | Schmied | Büchsenmacher |
| 5 | Plattner | Schmied | Büchsenmacher |
| 5 | Steinmetzmeister | Baumeister | Glasbläser |
| 5 | Bergmeister | Steiger | Kohlebergmann |
| 5 | Pferdezüchter | Fuhrmann, Viehzüchter | Kutscher, Tierzüchter, Salpetersieder |
| 5 | Schafhirte | Viehzüchter | Salpetersieder |
| 5 | Astrologe | Orakelpriester | Okkultist |
| 5 | Bäcker | Müller | Brauer |
| 5 | Färber | Tuchmacher | Pulvermacher |
| 5 | Vorratsmeister | Räucherer | Brauer |
| 5 | Apotheker | Bader | Arzt |
| 5 | Mönch | Lehrer | Drucker, **Prediger** (ergänzt) |
| 6 | Schiffbauer | Zimmermann | Sägewerker, Heizer |
| 6 | Papiermacher | Zimmermann | Sägewerker |
| 6 | Kanonengießer | Stahlschmied | Maschinenbauer, Hüttenmann |
| 6 | Büchsenmacher | Bogner, Waffenschmied, Plattner | Waffenfabrikant |
| 6 | Glasbläser | Steinmetzmeister | Ingenieur |
| 6 | Kohlebergmann | Bergmeister | Bergbauingenieur, Heizer |
| 6 | Kutscher | Pferdezüchter | Lokführer |
| 6 | Tierzüchter | Pferdezüchter | Viehwirt |
| 6 | Salpetersieder | Pferdezüchter, Schafhirte | Chemiearbeiter |
| 6 | Okkultist | Astrologe | Spiritist |
| 6 | Brauer | Bäcker, Vorratsmeister | Konservenmeister |
| 6 | Pulvermacher | Färber | Chemiearbeiter |
| 6 | Arzt | Apotheker | Chirurg |
| 6 | Drucker | Mönch | Wissenschaftler |
| 6 | Prediger (ergänzt) | Mönch | Pfarrer |
| 7 | Sägewerker | Schiffbauer, Papiermacher | Holzchemiker |
| 7 | Heizer | Schiffbauer, Kohlebergmann | Kraftwerker |
| 7 | Maschinenbauer | Kanonengießer | Elektriker, Techniker |
| 7 | Hüttenmann | Kanonengießer | Techniker |
| 7 | Waffenfabrikant | Büchsenmacher | Waffentechniker |
| 7 | Ingenieur | Glasbläser | Elektriker, Techniker |
| 7 | Bergbauingenieur | Kohlebergmann | Ölarbeiter |
| 7 | Lokführer | Kutscher | Mechaniker |
| 7 | Viehwirt | Tierzüchter | Tierarzt |
| 7 | Chemiearbeiter | Salpetersieder, Pulvermacher | Chemiker |
| 7 | Spiritist | Okkultist | Psychologe |
| 7 | Konservenmeister | Brauer | Agrartechniker |
| 7 | Chirurg | Arzt | Pharmazeut |
| 7 | Wissenschaftler | Drucker | Professor, Chemiker |
| 7 | Pfarrer (ergänzt) | Prediger | Seelsorger |
| 8 | Holzchemiker | Sägewerker | Bio-Ingenieur |
| 8 | Kraftwerker | Heizer | Fusionstechniker |
| 8 | Elektriker | Maschinenbauer, Ingenieur | Robotiker |
| 8 | Techniker | Maschinenbauer, Hüttenmann, Ingenieur | Robotiker, Fusionstechniker, Reinraumtechniker |
| 8 | Waffentechniker | Waffenfabrikant | Rüstungsingenieur |
| 8 | Ölarbeiter | Bergbauingenieur | Rohstofftechniker |
| 8 | Mechaniker | Lokführer | Drohnenpilot |
| 8 | Tierarzt | Viehwirt | Genetiker |
| 8 | Chemiker | Chemiearbeiter, Wissenschaftler | Bio-Ingenieur, Reinraumtechniker |
| 8 | Psychologe | Spiritist | Parapsychologe (Phase 0b) |
| 8 | Agrartechniker | Konservenmeister | Bio-Ingenieur |
| 8 | Pharmazeut | Chirurg | Mediziner |
| 8 | Professor | Wissenschaftler | KI-Forscher, Programmierer, KI-Aufseher, Datenanalyst (Phase 0b), Theologe (ergänzt) |
| 8 | Seelsorger (ergänzt) | Pfarrer | Theologe |
| 9 | Bio-Ingenieur | Holzchemiker, Chemiker, Agrartechniker | **Druide**, Alchemist |
| 9 | Fusionstechniker | Kraftwerker, Techniker | Runenmeister |
| 9 | Robotiker | Elektriker, Techniker | Artefaktschmied, Golemmeister |
| 9 | Reinraumtechniker | Techniker, Chemiker | Artefaktschmied |
| 9 | Rüstungsingenieur | Waffentechniker | Bannschmied, Bannritter |
| 9 | Rohstofftechniker | Ölarbeiter | Runenmeister |
| 9 | Drohnenpilot | Mechaniker | **Bestienbändiger** |
| 9 | Genetiker | Tierarzt | **Bestienbändiger**, Alchemist |
| 9 | Datenanalyst | Professor (Phase 0b) | Weiser, Runenmeister (Phase 0b) |
| 9 | Parapsychologe (Phase 0b) | Psychologe | **Hexenmeister**, Schattenhexer, Hellseher |
| 9 | Mediziner | Pharmazeut | Lichtmagier, **Erzmagier** |
| 9 | Programmierer | Professor | Runenmeister, **Erzmagier** |
| 9 | KI-Forscher | Professor | **Erzmagier**, Weiser |
| 9 | KI-Aufseher | Professor (Phase 0b) | Weiser |
| 9 | Theologe (ergänzt) | Seelsorger, Professor | **Hohepriester**, Lichtmagier, Weiser |
| 10 | Endberufe | siehe oben | **Erzmagier, Hohepriester, Bestienbändiger, Hexenmeister, Druide** (Meister); Weiser, Hellseher, Runenmeister, Alchemist, Artefaktschmied, Golemmeister, Lichtmagier, Schattenhexer, Bannschmied, Bannritter |

Meister nur mit passender Wurzel: Erzmagier und Hohepriester nur Sammler-Wurzeln, Bestienbändiger und Hexenmeister nur Jäger-Wurzeln, Druide nur Holzfäller-Wurzeln. Ein Bewohner, der über eine Zusammenführung in eine fremde Linie kommt (z. B. Sammler-Wurzel über Wissenschaftler → Chemiker → Bio-Ingenieur), wird dort Alchemist statt Druide.

**Tätigkeiten in den frühen Epochen** (wer welches Gebäude bedient; im fremden Job langsamer):
- Urzeit: Sammler – Sammelplatz, Steinsammler, Schilfsammler, Lagerfeuer; Jäger – Jagdgrund, Werkplatz (Knochenspeer, Pfeilspitzen); Holzfäller – Holzfällerplatz, Werkplatz (Steinwerkzeuge).
- [umgesetzt: Phase 6.3, 0.10.3] Jeder Beruf bis Epoche 4 hat eine Tätigkeit; spätere Stufen eines Gebäudes können einem neuen Beruf gehören (Datenfeld `jobFrom`): Lagerfeuer ab E2 Erzähler, Töpferei/Brennofen ab E3 Töpfer, Ahnenfeuer ab E3 Wahrsager, Heilerhütte → Krankenhaus → Hospital: Heiler → Kräuterkundiger → Bader, Joch und Geschirr Sattler, Wasserräder Mühlenbauer, Ochsenkarren ab E4 Fuhrmann, Viehweide/Schafhirte ab E4 Viehzüchter, Weberei ab E4 Tuchmacher.
- Jungsteinzeit: Förster – Förster, Spaltplatz/Sägewerk; Köhler – Köhlerei, Töpferei, Brennofen; Steinmetz – Steinbruch, Steinmetz, Lehmgrube; Gerber – Gerberei, Rüstmacher; Viehhalter – Pferch; Jäger – auch Fischer; Schamane – Ahnenfeuer; Bauer – Feld, Brunnen, Steinofen, Seilerei; Heiler – Heilerhütte; Erzähler – Lagerfeuer (Wissen).
- Bronzezeit und Eisenzeit: siehe `docs/REZEPTE.md` (Spalte Beruf).

---

## 10. Forschung (Wissen)

- Forschungen kosten Wissen **und Zeit**; Heureka halbiert die Zeit, das Heureka kommt immer aus einem **anderen** Baum. Boni je Forschung bzw. Level höchstens +10 % (große Sprünge +15 %). Forschung ist **Schlüssel** für Level 5 und Stufen (Hürden, `VERFLECHTUNG.md`).
- **1 aktiv + 1 Warteschlange** [umgesetzt: Phase 4, 0.9.7] (DE); die KI gibt in Epoche 9 einen dritten Platz. ~~3 Plätze~~ [VERALTET: Phase 4].
- **Jede Forschung ist levelbar** [umgesetzt: Phase 4, 0.9.7] (Vorratsgruben 1, 2, 3 …, Baumpflege 1, 2 …), Bonus je Level klein: bis Level 5, je Level +25 % des Grundbonus, Kosten ×1,8 und Zeit ×1,6 je Level. ~~Forschung einmalig~~ [VERALTET: Phase 4].
- **Ab Epoche 6 kosten Forschungen Bücher** [umgesetzt: Phase 10, 0.14.0 – Forschungen ab Ring 6 kosten zusätzlich Bücher, `balance.research.books`].
- Forschungen je Epoche (PK, ergänzt um die heutigen):
  - 1: Feuer machen, Werkzeugbau, Fallen (heute Fallenstellen), Vorratsgruben 1, Knotenkunde, Flechtwerk, Feuerhärtung
  - 2: Ackerbau, Töpferei, Brennofen, Gerben, Vorratsgruben 2, Baumpflege (heute Waldpflege), Steinschliff, Mondkalender, Flechtkunst, Kräuterkunde, Erzkunde
  - 3: Bergbau (heute Grubenbau), Metallguss (heute Bronzeguss), Legierungen, Weben (heute Webstuhl), Konservierung, Schrift, Rad, Kalender, Zimmerei, Bogenschießen, Mauerbau, Viehzucht, Leimsieden, Metallurgie
  - 4: Eisenverhüttung, Mühlenbau, Straßenbau, Logistik 1, Vorratsgruben 3, Forstwirtschaft, Eisenpflug, Seilerkunst, Klingenhärtung, Mathematik, Währung, Taktik, Philosophie, Ingenieurwesen, Bankwesen, Damaszener, Mystik, Baukunst, Mechanik
  - 5: Stahlhärtung, Pferdezucht, Burgenbau, Logistik 2, Dreifelderwirtschaft, Theologie, Rittertum, Bildung
  - 6: Buchdruck, Metallurgie II, Ballistik, Fernhandel, Logistik 3, Schießpulver, Astronomie, Hochofenbau
  - 7: Dampfkraft, Massenproduktion, Eisenbahn, Logistik 4, Lagerhallen
  - 8: Elektrifizierung, Petrochemie, Elektronik, Logistik 5, Verbrennungsmotor
  - 9: Computer, Robotik, KI-Forschung
  - 10: Weisheitslehre, Ley-Kunde, Göttliche Magie 1–5 (PK: Lichtmagie), Satanische Magie 1–5 (PK: Schattenmagie), Bannkunst, Alchemie, Runenkunde
- Zuordnung der heutigen Forschungen: Abschnitt 23.3.

---

## 11. Held

- **Klassenwahl Nahkampf oder Fernkampf** (bis Prestige). Unteräste: Angriff, Verteidigung, Fähigkeiten (je Klasse vier aktive mit Abklingzeit), Führung, Ausrüstung (Waffe, Rüstung, Schmuck; Stufennamen je Epoche). Bezahlt mit Ruhm aus Wellen, Ausrüstung ab Level 2 mit echten Gegenständen.
- **Rolle gegen Klassen** [Phase 9] (AS B.9): Nahkampf-Held blockiert wie eine Torwache (Getroffene 25 % langsamer), Bonus gegen Fernkämpfer und Belagerung. Fernkampf-Held trifft Flieger und getarnte Gegner (kleine eigene Erkennung), Bonus gegen Lanzenträger. Er ersetzt keine Turmklasse.
- **Ausdauer** [Phase 9]: Balken sinkt im Kampf; leer = 70 % Leistung, Boni heben das bis höchstens 90 %; füllt sich zwischen Wellen.
- **Schmuck** [Phase 9]: Halskette (Leben, Ausdauer, Standhaftigkeit, Resistenz), Armband (Stärke, Schlaggeschwindigkeit, Reichweite), Ohrringe (Beweglichkeit, Ausweichen, Geschicklichkeit); Zufallsboni beim Leveln (gespeicherter Zufall), Neuwürfeln.
- **Edelsteine** [Phase 9]: seltene Funde nach Siegen (Boss sicher) mit Zufallswerten für die Sockel (Schwerter 2, Rüstungen 2, Bögen 1).
- **Ultimates** [Phase 9]: sehr starke aktive Fähigkeiten je Klasse an Wellen-Meilensteinen: Welle 60, 200 und 420 (statt 50/100/150).
- Ab Epoche 9 **KI-Hilfe** im Kampf (markiert Schwachstellen und Prioritätsziele, nur bei guter Ausrichtung zuverlässig) [Phase 12]; ab Epoche 10 **Ausrichtung**: göttlich (Heilung, Schutz), satanisch (Flüche, Lebensraub) oder Bann (Anti-Magie, immun gegen Flüche) [Phase 13].

---

## 12. Militär

- **Ausbildung dauert länger** [umgesetzt: Phase 3.6, 0.9.6]: alle Ausbildungszeiten ×3 (Keulenkrieger 60 s), Platzhalter bis Phase 13.6.
- **Ausbildung** (Runde 2, Phase 5): Soldaten werden bestellt und je Gebäude einer nach dem anderen ausgebildet (Warteschlange, Plätze je Gebäude-Level, Abbrechen erstattet). Einheiten-Knoten „Drillen“ (Level 1 = Ausbildung frei, +10 % je Level). Einfach oder ausgerüstet (Gegenstände aus der Waffenkammer). Soldaten können fallen; Nachschub automatisch oder von Hand; Heilerhütte/Feldscher rettet einen Teil. Miliz siehe 9.1. **Befördern** [umgesetzt: Phase 6.3, 0.10.3]: Soldaten einer alten Einheit werden zur nächsten Einheit ihrer Linie befördert (Keulenkrieger → Speerträger → Schwertkämpfer …), mit Ausbildungszeit der neuen Einheit, Kosten = Unterschied der Ausrüstung + halbe Nahrung; Entlassen bleibt möglich.
- **Kein Unterhalt außer Nahrung während Wellen** (Abschnitt 7) [umgesetzt: Phase 7, 0.11.0 – Feldküche 1 Nahrung je Soldat und Minute, hungrig −30 % Angriff] und **Verschleiß der Ausrüstung** nach jeder Welle [umgesetzt: Phase 7, 0.11.0]. Laufender Bedarf nach PK Anhang B (Krieger: Fleisch; Bogenschütze: Brot, Bögen; Schwertkämpfer: Brot, Schwert, Lederrüstung; Ritter: Brot, Hafer, Pferd, Schwert, Kettenhemd; Musketier: Brot, Muskete, Schießpulver; Infanterie: Konserven, Gewehr, Patronen; Mechanisiert: Diesel, Ersatzteile, Konserven; Drohnen/Roboter: Akkus, Chips; Magie siehe 18).
- **Konter-Dreieck** [umgesetzt: Phase 7, 0.11.0; Plänkler und Schaden an Gebäuden mit Phase 8/10] (AS B.3): Lanzenträger > Reiter > Fernkämpfer > Lanzenträger; Fußvolk > Lanzenträger; Belagerung > Türme/Gebäude/dichte Formationen. Bonusschaden: Lanzenträger gegen Reiter +150 %, Reiter gegen Fernkämpfer/Belagerung +100 %, Fernkämpfer gegen Lanzenträger und Fußvolk ohne Schild +50 %, Fußvolk gegen Lanzenträger +50 %, Plänkler gegen Fernkämpfer +100 % (und −50 % Fernkampfschaden), Belagerung gegen Gebäude/Belagerung +200 %. Konter-Einheiten sind **billig, aber einseitig**.
- **Einheiten je Epoche** (AS B.3):

  | Ep. | Fußvolk | Lanzenträger | Reiter | Fernkämpfer | Belagerung |
  |---|---|---|---|---|---|
  | 1 | Krieger (Keule) | Knochenspeer-Krieger | – | Steinschleuderer | – |
  | 2 | Krieger mit Lederschild | Speerträger | – | Steinschleuderer | – |
  | 3 | Bronzekrieger | Bronze-Speerträger | Streitwagen | Bogenschütze | – |
  | 4 | Schwertkämpfer | Speerwall | leichte Reiter | Bogenschütze | Ramme |
  | 5 | Ritter zu Fuß | Pikenier | Ritter (schwer) | Langbogenschütze, Armbrust | Tribok |
  | 6 | Hellebardier | Pikenier (Pike + Muskete) | Kürassier | Musketier | Kanone |
  | 7 | Infanterie | Bajonett-Infanterie | Kavallerie | Scharfschütze | Feldartillerie |
  | 8 | Sturmtruppe | Panzerabwehr | Panzer | MG-Schütze | Mörser, Raketenwerfer |
  | 9 | Exo-Soldat | Anti-Mech-Einheit | Mech | Lasergewehr | Kampfdrohnen |
  | 10 | Bannritter | Golem (Wächter) | Greifenreiter | Lichtmagier, Schattenhexer; Engel (göttlich), Dämonen (satanisch) | Beschwörungskreis |

  In Epoche 8–9 übernimmt die Panzerabwehr die Rolle der Lanzenträger. Die heutigen 21 Einheiten werden darauf abgebildet (Abschnitt 23.2).
- Gebäude: Kaserne (Fußvolk, Lanzenträger), Schießhaus (Fernkämpfer), Stall (Reiter), Werkstatt (Belagerung); ab Epoche 10 zusätzlich Kathedrale/Höllenschlund für Engel bzw. Dämonen [Phase 13].

---

## 13. Verteidigung und Türme

- **Mauern** (Palisade → Steinmauer → Burgmauer → Beton …): Leben, Ausbesserung, Zinnen, Wachglocke (freiwillige Auto-Wellen), Siegesfeier. Palisade in der Urzeit aus **Holz + Seil**.
- **Fallen:** Gruben, Fußangeln, Pech, Minen.
- **Festung** [umgesetzt: Phase 8 – Plätze `tp_<reihe>_<n>`, Turm n+1 ab Turm n Level 2, Mauern der Reihen als Schichten]: drei Ringe (Kern, Stadt, Ring) als Tabs; Turmplätze innen 8, Mitte 12, außen 16 mit festen Platz-IDs (`src/data/map.ts`); Reihenfolge Wellenseite → gegenüber → Seiten → Diagonalen; die mittlere Mauer erst, wenn alle 8 inneren Türme stehen. Epoche 1–2 Wellen aus einer Richtung, ab Epoche 3 von allen Seiten.
- **Schaden und Reparatur** [umgesetzt: Phase 8; Zonen folgen mit den Zonen]: Gegner beschädigen Mauern, Türme, Gebäude und Zonen; Beschädigtes produziert anteilig weniger, Zerstörtes nichts; Reparatur ≈ 30 % der Baukosten mit Zeit, der Baumeister macht es schneller.
- **Turmtypen je Epoche** [umgesetzt: Phase 8 bis Epoche 9; Epoche 10 GEPLANT: Phase 13] (AS B.4):

  | Turm | Ep. | Schadensart | stark gegen | schwach gegen | Flieger |
  |---|---|---|---|---|---|
  | Palisade mit Speerstellung | 1 | Stich | Reiter | Fernkämpfer | nein |
  | Schleuderturm | 2 | Wucht | gepanzertes Fußvolk | schnelle Gegner | nein |
  | Bogenturm | 3 | Stich | ungepanzertes Fußvolk, Lanzenträger | Platte, Schilde | ja |
  | Steinturm (PK) | 3 | – (Mauerturm, mehr Leben) | – | – | – |
  | Ballistenturm | 4 | Stich, durchschlagend | einzelne schwere Ziele, Belagerung | Schwärme | ja |
  | Kaserne/Torwache | 4 | Hieb | hält Gegner auf | Reiter-Überrennen, Explosion | nein |
  | Pechnase/Brandturm | 5 | Feuer | Schwärme, Holz-Belagerung | feuerfeste Gegner | nein |
  | Trebuchet-Turm (Spieler, Phase 0b) | 5 | Wucht (Fläche, große Reichweite) | Belagerung, dichte Gruppen, gepanzertes Fußvolk | schnelle Gegner, nah am Turm | nein |
  | Kanonenturm | 6 | Explosion | Gruppen, Panzerung | schnelle Reiter, Flieger | nein |
  | Maschinengewehrturm | 7 | Stich (Dauerfeuer) | Infanterie, Schwärme | Stahl-Fahrzeuge | eingeschränkt |
  | Mörserturm | 7 | Explosion (Fläche) | dichte Gruppen, Belagerung | einzelne schnelle Ziele | nein |
  | Flakturm | 8 | Explosion | Flieger | Bodenziele | nur Flieger |
  | Elektroturm | 8 | Elektro (springt) | Schwärme, Fahrzeuge | EMP-geschützt, Schild-Generatoren | ja |
  | Laserturm | 9 | Energie | schwer gepanzert, Einzelziele | Schild-Generatoren | ja |
  | Drohnenhangar | 9 | wechselnd | alles mit wenig Schaden | starke Flächenangriffe | ja |
  | Kathedralturm (ex Lichtturm) | 10 | göttliche Magie | Dämonen, Untote, Nekromanten | gefallene Engel, Bannfelder | ja |
  | Höllenschlund (ex Schattenobelisk) | 10 | satanische Magie (Fluch) | Engel/Lichtwesen, gepanzerte Gruppen (senkt Rüstung) | Dämonen; erzeugt Verderbnis | ja |
  | Runenturm | 10 | je Rune | flexibel, stärkt Nachbarn | Bannfelder | ja |
  | Bannturm | 10 | Anti-Magie (Feld) | Golems, Elementare, Schutzzauber, Illusionen, Flüche | normale Einheiten; schwächt eigene Magietürme | ja |

  **Unterstützungstürme:** Wachturm mit Fernrohr (6, Tarnerkennung), Rüstungsbrecher (7, −25/−50 % Rüstung), Frostturm (8, verlangsamt), Radarturm (8, große Tarnerkennung + Aufklärung).
- **Spezialisierung je einzelnem Turm ab Level 3** [umgesetzt: Phase 8] (AS B.5): zwei Wahlen, ab Level 5 eine dritte (z. B. Bogenturm: Brandpfeile / Panzerbrechende Spitzen / Schnellfeuer, dazu ab Epoche 5 das Upgrade **„Langbögen“** (Spieler, Phase 0b); Kanonenturm: Kartätsche / Vollkugel / Brandgeschosse). Bezahlt mit Gütern aus den Ketten. Munition als echte Güter mit Verbrauch je Welle. ~~Spezialisierung je Turmtyp ab Level 2~~ [VERALTET: Phase 8].
- ~~9 Turmtypen als einzelne Knoten (Holzturm, Bogenturm, Feuerturm, Ballista, Trebuchet, Kanonenturm, Mörser, Elektroturm, Laserturm)~~ [VERALTET: Phase 8] – werden umgewidmet (Abschnitt 23.2, Spielstand-Migration).

---

## 14. Wellen und Kampf

- Wellen **starten nie von selbst** (außer mit eingeschalteter Wachglocke). Kampf **abstrakt simuliert** (Schaden je Sekunde von Türmen, Einheiten, Held gegen Leben/Rüstung über die Zeit). Sieg: Ruhm, Beute, Heureka-Fortschritt. Niederlage: ein Teil der Vorräte geht verloren, Bewohner werden verwundet.
- **Wellenziele** [umgesetzt als Aufstiegsbedingung: Phase 4; Wellen-Aufbau: Phase 7]: 1 → 2 Welle **20**, 2 → 3 **60**, 3 → 4 **120**, 4 → 5 **200**, 5 → 6 **300**, 6 → 7 **420**, 7 → 8 **560**, 8 → 9 **720**, 9 → 10 **900** (Startwerte). Die Wellenzahl läuft über alle Epochen durch. ~~Aufstieg in Epoche 2 bei Welle 25/50~~ [VERALTET: Phase 4].
- **Flacheres Wachstum** [umgesetzt: Phase 7, 0.11.0 – Epoche 1–2 g = 1,055 wie bisher, Bronzezeit 1,045, ab Epoche 4 1,035, ab Epoche 6 1,03 (`waveGrowthAge`)]: Stärke = Grundwert der Epoche × g^(Wellen seit Epochenbeginn), mit g ≈ 1,03 (Startwert) und einem eigenen **Sprung je Epoche**; beide getrennt in `balance.ts`. ~~×1,15 je Welle~~ [VERALTET: Phase 7].
- **Bosse:** alle 10 Wellen; die Welle des Wellenziels ist immer eine **Epochen-Boss-Welle** (ergänzt). Bosse der Epoche 10: Erzdämonen bzw. ein gefallener Erzengel.
- **Gegner mit Klasse, Rüstung und Eigenschaften** [umgesetzt: Phase 7, 0.11.0 – bis Epoche 9; Magie mit Phase 13] (AS B.2): Klassen Fußvolk, Lanzenträger, Reiter, Fernkämpfer, Belagerung, Flieger. Rüstungsarten prozentual (Stoff, Leder, Kette, Platte, Holz, Stahl, Schild-Generator; magische Rüstungen in Epoche 10). Eigenschaften: Schild (4), feuerfest (5), getarnt (6), Regeneration (6), Schwarm (7), Zerfall (7), EMP-geschützt (9), Wiederbelebung, Illusion, Fluch, Beschwörung (10). Immun-Gegner nie allein. ~~Gegnertypen normal/schnell/gepanzert/fliegend~~ [VERALTET: Phase 7].
- **Schadensarten** (AS B.1): Stich (1), Wucht (3), Hieb (4), Feuer (5), Explosion (6), Elektro (8), Energie (9), göttliche Magie, satanische Magie, Anti-Magie (10). **Formel** (AS B.6): Basisschaden × Rüstungsfaktor × (1 + Bonus gegen Klasse) × Spezialisierungsfaktor, mindestens 1; Immunität = 0.
- **Mindestens ein neuer Gegnertyp je Epoche**, in Epoche 10 **mindestens 10**; jede Welle nutzt nur eine **Auswahl** (Startwerte, AS B.7):

  | Ep. | neue Gegnertypen (Vorschlag) | Wellen-Charakter |
  |---|---|---|
  | 1 | Plünderer (Fußvolk, Stoff), Steinwerfer (Fernkämpfer), Wolfsrudel (schnell) | eine Klasse je Welle, keine Rüstung |
  | 2 | Speerjäger (Lanzenträger), Krieger mit Lederschild (Leder) | eine Klasse je Welle |
  | 3 | Streitwagen (Reiter), Bogenschützen (Leder), Bronzekrieger | 2 Klassen gemischt, Leder und Kette |
  | 4 | Schwertkämpfer (Kette), Schildwall (Schild), Ramme (Belagerung, Holz) | Konter-Dreieck |
  | 5 | Ritter (Platte), Söldner mit nassen Fellen (feuerfest), Armbrustschützen | 3 Klassen, Schadensarten mischen |
  | 6 | Kundschafter (getarnt), Feldscher-Trupp (Regeneration), Musketiere, Belagerungskanone | Erkennung, Fläche |
  | 7 | Mob (Schwarm), Sappeur (Zerfall), Infanterie, Ballon (Flieger) | Turm-Kombos |
  | 8 | Panzer (Stahl), Bomber (Flieger), Panzergrenadier (Kombi) | Flak, Elektro, Panzerabwehr |
  | 9 | Mech (EMP-geschützt), Schilddrohne (Schild-Generator), Koloss (mehrere Immunitäten) | alle Werkzeuge gleichzeitig |
  | 10 | Hexe, Nekromant, Skelettkrieger (Untote), Höllenhund (Dämon, ex Schattenbestie), Illusionist, Beschwörer, Feuer-, Eis- und Blitzelementar, Golem, gefallener Engel (ex gefallener Lichtpriester), Sukkubus (Dämon, verführt Soldaten) | Magie, Anti-Magie und Technik kombinieren; Zielreihenfolge |

- **Prüfungen:** Ab Epoche 6 ist jede fünfte Welle eine „Prüfung“, die gezielt eine Lücke testet.
- **Verderbnis-Kopplung** (Epoche 10): Je mehr satanische Magie der Spieler nutzt, desto mehr Dämonen in den Wellen.
- Konter-Hinweise sind **nicht** sichtbar (der Spieler soll lernen); nur der Kampfbericht nach der Welle zeigt Schaden je Schadensart und was abgeprallt ist [umgesetzt: Phase 7, 0.11.0 – Wellen-Tafel › Details › Kampfbericht].
- **Kampftempo** [umgesetzt: Phase 7, 0.11.0] (Spieltest 0.8.0): laufende Welle ×2 oder „Sofort auswerten“.
- **Prüfungen** [umgesetzt: Phase 7, 0.11.0]: Luftangriff, Unsichtbare, Reitersturm, Belagerung, Schwarm (60 % der Plätze).

---

## 15. Aufklärung [Phase 9]

Die Wellen-Vorschau wird Stufe für Stufe genauer (DE). Jede Stufe ist ein eigener, levelbarer Knoten (Kategorie Aufklärung) mit **laufender Versorgung** (Späher brauchen Nahrung, Radar Strom). Fällt die Versorgung aus, sinkt die Anzeige auf die nächstniedrigere Stufe.

| Stufe | Ep. | durch | Anzeige |
|---|---|---|---|
| 0 | 1 | – | „Eine Welle kommt.“ |
| 1 | 1–2 | Wachposten (Holz + Seil) | „15–30 Einheiten, Typ unbekannt“ |
| 2 | 2–3 | Späher (Bewohner + Pökelfleisch) | „15–25 Einheiten, Typ unbekannt“ |
| 3 | 4 | Späher L2 + Signalfeuer | „18 ± 3, Typ unbekannt“ |
| 4 | 5 | Berittene Kundschafter (Pferd) | „18 ± 3, größtenteils vermutlich Fußsoldaten“ |
| 5 | 6 | Wachturm mit Fernrohr (Linse) | „18 ± 2, ca. 60 % Fußsoldaten, ca. 40 % Reiter“ |
| 6 | 7 | Beobachtungsballon + Telegraf | „17–19: ~11 Fußsoldaten, ~7 Reiter, Rüstung unbekannt“ |
| 7 | 8 | Radar (Strom) | genaue Zusammensetzung mit Rüstungsklasse |
| 8 | 9 | Aufklärungsdrohnen (Akkus) | + Weg und Ankunftszeit je Gruppe |
| 9 | 9 | Satellit | + die nächsten 3 Wellen |
| 10 | 10 (vorerst 9) | Seherkugel (Magie) | magische und unsichtbare Gegner, entlarvt Trugbilder |

Bis Stufe 6 nur **Schätzungen** (echte Welle in der Spanne, Typ-Angaben bis 10 % daneben); höheres Level macht die Spanne enger; getarnte Gegner erst ab Stufe 7. Die eigene Stärke ist immer sichtbar. ~~Spähtrupp/Kundschafter/Kriegsrat (früh genaue Werte und Sieg-Prognose)~~ [VERALTET: Phase 9] – Level werden auf Stufen umgerechnet.

---

## 16. Glaube & Kultur, Wunder

- Ab Epoche 4 (heute Ring 4 = Antike): Schrein, Tempel, Priester, Pilgerweg; Kultur mit Theater, Bildhauer, Festspielen, Schulen; **ein Wunder je Epoche** als Endpunkt (Pyramiden 4, Kathedrale 5, Dom der Gelehrten 6, Kristallpalast 7, Stahlturm 8, Weltraumlift 9).
- Bis Epoche 9 getragen von der **Schamanen-Linie** (Schamane → Wahrsager → Orakelpriester → … → Okkultist/Spiritist) und dem Priester-Beruf (Orakelpriester) [Phase 3/6].
- Glaube erzeugt **Glaubenspunkte** (heute Rohstoff „Glaube“) [Vorbereitung Phase 6, Nutzung Phase 13].
- In Epoche 10 ein **letztes Wunder je Seite**: „Himmelspforte“ (göttlich) / „Höllentor“ (satanisch) [Phase 13].

---

## 17. Künstliche Intelligenz (Epoche 9) [GEPLANT: Phase 12]

- KI ist **im Grundsatz ein positiver Helfer** für Wirtschaft und Kampf in Echtzeit.
- Produktion: Trainingsdaten (Daten + Bücher) → KI-Modell (Stufe 1–5, KI-Labor) ; Ethikrat (KI-Aufseher + Professor oder Weiser, Bücher + Daten) → Ausrichtungspunkte.
- **Fähigkeit gegen Ausrichtung:** Solange Ausrichtung ≥ Fähigkeit, volle Boni. Sonst gelegentliche Fehlentscheidungen, bei großem Abstand Befehlsverweigerung. Spielerwahl: schnell und riskant oder langsam und sicher.
- Stufen: 1 Assistent (zeigt Engpässe), 2 Planer (verteilt Arbeiter auf Wunsch), 3 Forschung (dritter Forschungsplatz), 4 Taktik (markiert Ziele im Kampf), 5 Kommandant (steuert Drohnen und Türme mit).
- Grenzen: keine Meisterberufe, keine Berufslinien, nie beide Plätze eines Teamjobs; braucht laufend Strom, Kühlmittel, Prozessoren.
- In Epoche 10 hilft eine gut ausgerichtete KI beim Finden von Ley-Knoten (+1 Ley-Brunnen) und beim Analysieren von Zaubern.

---

## 18. Epoche 10: Zeitalter der Magie und des Glaubens [GEPLANT: Phase 13]

Magie entsteht aus **Wissen und Erfahrung**: Bücher, Daten und erfahrene Bewohner erzeugen Weisheit, aus Weisheit wird Mana. Technik verschwindet nicht; magische Rezepte brauchen Material aus allen Epochen. Glaube und Magie werden zusammengeführt (Plan 2.6):

- **Grundlage (Weisheits-Strang):** Weisheit aus Bibliothek (2 Bücher + Weiser), Akademie (5 Daten + Weiser + Strom), Ältestenrat (Bewohner mit ≥ 6 Epochen Laufbahn); Ley-Energie aus Ley-Brunnen auf begrenzten **Ley-Knoten**; Mana in der Manaquelle (2 Weisheit + 1 Ley-Energie → 3 Mana); Mana nur in **Mana-Kristallen** lagerbar, sonst verfliegt es.
- **Göttliche Magie (Gott)** = Helle Magie aus PK: Licht, Segen, Heilung, **Engel** als eigene Einheiten; gespeist aus Mana **und Glaubenspunkten** (Gebete, Kathedrale, Heilige). Hängt an Strom, Lasern, Solar (Licht-Essenz: 2 Mana + Laser oder 2 Solarpanels + Strom). Produkte: Licht-Essenz, Heiltrank, Segensrune, Lichtstab.
- **Satanische Magie (Satan)** = Dunkle Magie aus PK: Flüche, **Pakte**, **Dämonen**; gespeist aus Mana und **Verfall** (verdorbene Nahrung, Asche, Schlacke, Schrott), erzeugt **Verderbnis**. Produkte: Verfall, Schatten-Essenz, Fluchrune, Schattenstab, Grimoire. Ein **Pakt** gibt starke, sofortige Boni gegen einen Preis (Verderbnis, Bewohner fallen vom Glauben ab, mehr dämonische Gegner).
- **Anti-Magie (Bann)** bleibt die neutrale, weltliche Seite: Kaltes Eisen (Eisen ohne Mana + Salz + Wasser), Bannstein, Bannklinge, Bannamulett. Schützt vor beiden Seiten, **blockiert aber auch eigene Magie** im selben Feld.
- **Gleichgewicht:** Verderbnis senkt die Zufriedenheit und stärkt Dämonen in den Wellen; göttliche Magie baut sie ab (**Reinigungsschrein** mit Licht-Essenz).
- **Weihe** als Keystone-artige Wahl und zugleich Doktrin dieses Aufstiegs (Abschnitt 4.1): „Der Kirche geweiht“ (göttlich stark, satanisch gesperrt) / „Pakt mit der Unterwelt“ (satanisch stark, göttlich gesperrt) / „Gleichgewicht des Banns“ (beide schwächer, Bann stärker). Die Weihe ist **fest bis zum Prestige** (Spieler, Phase 0b).
- **Weitere Produktion:** Kräuter (Druide), Manatrank, Stasis-Rune (Lager verdirbt nicht), Golem-Kern, Golem (braucht laufend Mana), Seherkugel.
- **Gegner:** Schattenwesen/Untote werden Dämonen und Untote, gefallene Lichtpriester werden gefallene Engel; Bosse sind Erzdämonen bzw. ein gefallener Erzengel; magische Rüstungen (göttlich/satanisch/Bann-Faktor) nach AS B.2.
- **Türme:** Kathedralturm (göttlich), Höllenschlund (satanisch), Runenturm, Bannturm (Abschnitt 13).
- **Einheiten:** Bannritter, Golem, Greifenreiter (Bestienbändiger), Lichtmagier, Schattenhexer, Engel, Dämonen, Beschwörungskreis; laufender Bedarf: Licht- bzw. Schatten-Essenz, Manatränke, Bannklinge/Bannamulett, Mana.
- **Meisterberufe:** Abschnitt 9.4. Teamjob Ritualkreis (2 Magier).
- **Wunder:** Himmelspforte / Höllentor. **Aufklärung** Stufe 10: Seherkugel.

---

## 19. Prestige: „Neues Zeitalter der Menschheit“

- Heute: verfügbar ab Epoche 4; Vermächtnis-Punkte aus höchster Epoche, höchster Welle und Gesamt-Leveln; Vermächtnis-Baum (Wachstum, Erbe, Völker), Rekorde bleiben, alles andere wird zurückgesetzt; Held-Klasse, Turm-Spezialisierungen, Doktrinen danach neu wählbar.
- **Neu** [GEPLANT: Phase 14] (DE): Währung nach **Gesamtfortschritt** (Imperiumswert: Epochen, Wellen, Bewohner-Laufbahnen, Wunder, Güter-Vielfalt). **Nicht alles wird zurückgesetzt**: im Vermächtnis-Baum wählbar, was bleibt (z. B. ein freigeschalteter Ast, Startlevel, ein Wurzel-Bewohner). Was genau, wird im Spiel getestet. **Keystones mit Haken** als seltene, starke Knoten; `runModifiers` für spätere Herausforderungen.
- ~~„Setzt alles zurück außer dem Vermächtnis“~~ [VERALTET: Phase 14].

---

## 20. Der langsame Start (Drehbuch Urzeit) [umgesetzt: Phase 2, 0.8.0]

Umgesetzt in 0.8.0; Zeiten aus der Sim (gieriger Standard-Bot, `npm run sim`), Einzelheiten in `PROGRESS.md` („Runde 3 – Phase 2“).

| Zeit | Was erscheint |
|---|---|
| 0:00 | Dorf, Ast **Rohstoffe** und **Held**. In Rohstoffe: **Holz** mit dem **Wald** (400 Bäume, wächst 2/min nach) und dem **Holzfäller** (gratis, ein Wurzel-Bewohner arbeitet dort): Holz + Rinde. **Nahrung** mit dem Sammler ist schon offen. |
| ~0:40 | **Sammler** für 10 Holz (Beeren, Fasern, selten Feuerstein) – Nahrung vor Minute 1; der **Jäger** zeigt sich. |
| ~1:15 | **Stein** mit dem **Steinsammler** (Lesesteine, selten Feuerstein). |
| ~2:00 | **Jäger** (Fleisch + Fell + Knochen). |
| ~2:40 | Held: erste Ausrüstung (Keule). |
| ~3:10 | Erster **Feuerstein** → **Lagerfeuer** (Seil aus Fasern oder Schilf + Faser, gebratenes Fleisch, Wissen). |
| ~4:15 | Lagerfeuer gebaut → Reich **Wissen** (Feuer machen, Werkzeugbau, Fallen, Vorratsgruben 1) und **Schilf**; erste Seile nach gut 4 min. |
| ~4–8 | Verteidigung: **Palisade** (Holz + Seil), Holzturm, Fallen; erste Wellen (Welle 5 nach 7 min). |
| ~8–15 | **Rathaus** (bis 0.8.1 „Langhaus“), Lager (Schilf, Stein, Holz), Gilden, Level 2–3 der Starttätigkeiten. |
| ~15–30 | **Werkzeugbau** → **Werkplatz** (Steinaxt, Steinhammer, Grabstock, Schaber, Knochenspeer, Pfeilspitzen, Bast); Jäger ab Level 3 mit Knochenspeer-Verschleiß; Lehrlinge. |
| ~30–60 | **Vorratsgrube**, Palisade L2 → **Kaserne** und **Schießhaus** (Keulenkrieger, Schleuderer); Aufstieg in die Jungsteinzeit (Bot: 42–63 min). |

~~Drehbuch mit Förster → Holzfäller (20 Bäume) → Sägewerk → Plattenwerk~~ [VERALTET: Phase 2].

---

## 21. Weitere Systeme

- **Startbildschirm:** Titel, Karte „Dein Dorf“, Weiterspielen, Neues Spiel, Laden (Datei/Text), Sichern, Löschen, Version und „Was ist neu?“. Zeit steht dort still.
- **Spielstand-Schnitt** (Plan 2.1): Mit Phase 1 startet ein neues Spiel. Der Startbildschirm erklärt den Umbau und bietet „Alten Stand sichern“ (Datei) an; der alte Stand wird nicht migriert und sauber abgelehnt. Danach wieder Version + Migration + Ladetest je Zustandsänderung.
- **Offline-Fortschritt** mit „Willkommen zurück“. Angerechnet höchstens 8 h. **Neu** [umgesetzt: Phase 2, 0.8.0]: Leistung Urzeit 15 %, je Epoche +5 % bis höchstens **50 %**; nach 2 h nur noch die Hälfte davon (Rückgang). ~~20 % (Steinzeit) bis 100 % (Zukunft)~~ [VERALTET: Phase 2]. Kennzahl `offline%` bleibt der Anschluss für spätere bezahlte Offline-Boni (nicht jetzt bauen).
- **Offline: alle Zeitgeber voll** [umgesetzt: Phase 3.6, 0.9.6] (Plan 2.8): Bauen, Forschen, Ausbilden, Lernen und die Wellen-Uhr laufen die ganze angerechnete Zeit mit voller Geschwindigkeit; nur die Produktion hat die Offline-Bremse. „Willkommen zurück“ nennt fertig gewordene Bauten.
- **Speichern** automatisch (localStorage, versioniert, Migrationen), Export/Import als Text/Datei. PWA mit Offline-Cache.
- **Sofort speichern und Ladebildschirm** [umgesetzt: Phase 6.1, 0.10.1]: Jede Handlung speichert sofort; die Abwesenheit wird in großen Schritten (10 s, nach 2 h 30 s, nie über ein Bau-Ende) nachgerechnet, in Stücken mit Ladebildschirm „Dein Dorf hat x weitergearbeitet …“ und Fortschrittsbalken.
- **Einstellungen:** Zahlenformat, Hell/Dunkel/Auto, Spieltempo nur im Entwicklermodus.
- **Statistik** und **Chronik**.
- **3D-Karte** (`karte.html`, eigenes Modul): zeigt **nur den aktuellen Stand**, keine Vorschau-Modi; ein Tipp auf einen Platz zeigt Name, Stufe und Level, „Im Skillbaum zeigen“ springt zum Knoten, „← Karte“ zurück auf denselben Platz. Drei räumliche Ringe (Kern, Stadt, Ring) und ein **fester Bebauungsplan für alle 10 Epochen** (`docs/KARTE.md`, Daten in `src/data/map.ts`): acht Sektoren je Kette (Zone im Ring, Verarbeitung in der Stadt im selben Winkel), Reserveplätze je Sektor, ab Epoche 7 Industrie im äußeren Ring. Feste Landschaft: Fluss im Westen mit vier Fluss-Knoten für Wasserräder (Epoche 4), Wald im Nordwesten (so dicht wie das Lager „Bäume“), Berge im Osten hinter den Minen, Straßenachsen (ab Epoche 4 gepflastert, ab 7 Bahn), Ley-Knoten ab Epoche 10. **Versteck:** Nichts ist zu sehen, bis der Knoten freigeschaltet ist; freigeschaltet = Baustelle, gebaut = Modell; Stufe = Baustoff/Form, Level = Größe/Details. Türme einzeln in fester Reihenfolge (bis Phase 8 je Turmtyp ein Turm), Mauern 1–3 je mit dem Baustoff ihrer Stufe (Palisade → Erdwall → Stein → … → Kraftfeld → Bannkreis), Zinnen und Wachglocke sichtbar. Fertige Modelle für alles bis Epoche 2, spätere Plätze zeigen bis zu ihrer Phase einen schlichten Platzhalter. Regel für alle späteren Phasen: neue Gebäude nur auf die reservierten Plätze. ~~Vorschau je Zeitalter~~ [VERALTET: Phase 1.5]. **Look (Phase 6.5, 0.14.4):** realistische Grundlage (PBR-Gelände, Wasser, Wald, Berge, Himmel), Tag/Dämmerung/Nacht nach der Geräteuhr, KI-Gebäudemodelle mit Fernstufe nach Bildschirmgröße, Nachladen nach Sichtfeld, Sparmodus auf schwachen Handys; Quellen in `docs/KARTE-STIL.md`.

---

## 22. Oberfläche (mobile-first)

- Hochformat, 360–430 px, Tippziele mindestens 44 px, Hell- und Dunkelmodus.
- Radiale Bäume mit Pinch-Zoom; Farben je Reich (Rohstoffe Braun-Orange, Wirtschaft Gold, Verteidigung Rot, Wissen Blau, Militär Grün, Held Violett); Schrift Cinzel / Source Sans 3.
- Produktionslinien müssen auf dem Handy flüssig bleiben (Leistung messen, Phase 4).

---

## 23. Zuordnung der bestehenden Inhalte auf die 10 Epochen (fest)

Grundregel: heute Ring 1 (Steinzeit) → Urzeit **oder** Jungsteinzeit nach Plan 2.3; Ring 2 (Bronzezeit) → 3; Ring 3 (Eisenzeit) und Ring 4 (Antike) → 4; Ring 5–9 → 5–9. Abweichungen sind fett und in `ENTSCHEIDUNGEN.md` begründet. „Phase“ = wann umgehängt bzw. umgebaut wird (das Umhängen der Ringe selbst macht Phase 1 für alle).

### 23.1 Güter (`src/data/resources.ts`)

| ID | heute | Ring heute | neue Epoche | Runde 3 |
|---|---|---|---|---|
| trees | Bäume | 1 | 1 | Waldbestand des **Wald-Knotens**; wächst langsam von selbst, schrumpft durch Fällen; bremst Jäger und Sammler in der Urzeit höchstens um 25 %, ab Epoche 2 voll (Spieler, Phase 0b); ab Epoche 2 Förster (Setzlinge) [Phase 2] |
| logs | Stämme | 1 | 1 | heißt **„Holz“** (ein Gut mit PK-Holz) [Phase 2] |
| planks | Bretter | 1 | **2** | Spaltplatz/Sägewerk |
| plates | Platten | 1 | **3** | Plattenwerk braucht Leim |
| reed | Schilf | 1 | 1 | zweite Faserquelle am Ufer |
| ropes | Seile | 1 | 1 | Lagerfeuer (3 Fasern) oder Seilerei (2) |
| arrowheads | Pfeilspitzen | 1 | 1 | aus **Feuerstein** statt Stein [Phase 2] |
| arrows | Pfeile | 1 | **3** | erst mit dem Bogen |
| bows | Bögen | 2 | 3 | Rezept nach PK: Holz + Seil + Leinen [Phase 5] |
| armor | Rüstungen | 2 | **2** | = Lederrüstung (Rüstmacher in der Jungsteinzeit) |
| swords | Schwerter | 3 | 4 | Waffenschmiede |
| stonehammer, stoneaxe, diggingstick, scraper | Steinwerkzeuge | 1 | 1 | Werkplatz; Steinaxt und Schaber brauchen Feuerstein [Phase 2] |
| chisel, sickle, shears, bellows | Bronzewerkzeuge | 2 | 3 | Meißel und Sichel mit Leder-Griff (PK) [Phase 5] |
| saw, pickaxe, tongs, plow | Eisenwerkzeuge | 3 | 4 | Zeugschmiede |
| food | Nahrung | 1 | 1 | wird **Summe der Sorten** (Abschnitt 7) [Phase 2] |
| wool, cloth, feathers | Wolle, Stoff, Federn | 2 | 3 | – |
| leather | Leder | 2 | **2** | nur noch aus der **Gerberei** (Fell + Rinde + Wasser) [Phase 4] |
| stone | Steine | 1 | 1 | Lesesteine (Urzeit), ab Epoche 2 auch Steinbruch |
| blocks | Quader | 1 | **2** | Steinmetz |
| copper | Kupfer | 2 | 3 | heißt **„Kupfererz“**; neu Kupferbarren [Phase 5] |
| tin | Zinn | 2 | 3 | heißt **„Zinnerz“**; neu Zinnbarren [Phase 5] |
| bronze | Bronze | 2 | 3 | Gießerei 3 : 1 |
| ironOre | Eisenerz | 3 | 4 | – |
| coal | Kohle | 3 | **2** | heißt **„Holzkohle“**; Steinkohle wird ein eigenes Gut in Epoche 6 [Phase 4/10] |
| iron | Eisen | 3 | 4 | heißt **„Eisenbarren“**; neu Roheisen [Phase 6] |
| gold, coins | Gold, Münzen | 3 | 4 | – |
| marble | Marmor | 4 | 4 | – |
| steel | Stahl | 5 | 5 | – |
| paper, books, saltpeter, gunpowder | – | 6 | 6 | Bücher werden Forschungsressource [Phase 10] |
| steam | Dampf | 7 | 7 | Energie statt Lagergut [Phase 11] |
| goods | Waren | 7 | 7 | [VERALTET: Phase 11] → Maschinenteile |
| oil | Öl | 8 | 8 | heißt „Rohöl“ |
| fuel | Treibstoff | 8 | 8 | [VERALTET: Phase 11] → Benzin + Diesel |
| power | Strom | 8 | 8 | Energie mit Prioritäten [Phase 11] |
| sand | Sand | 9 | **5** | Sand für Mörtel ab Mittelalter, Glas ab Renaissance (Phase 0b: auf E5 vorgezogen) [Phase 10] |
| silicon, chips | Silizium, Chips | 9 | 9 | – |
| faith | Glaube | 4 | 4 | = **Glaubenspunkte** |
| culture | Kultur | 4 | 4 | – |
| knowledge | Wissen | 1 | 1 | – |
| fame, legacy | Ruhm, Vermächtnis | – | – | ohne Epoche |
| **neu** | Fleisch, Fell, Knochen, Beeren, Fasern, Feuerstein, Rinde, Knochenspeer, gebratenes Fleisch | – | 1 | [Phase 2] |
| **neu** | Getreide, Wasser, Lehm, Setzlinge, Asche, Teer, Tongefäß, Ziegel, Fladenbrot, Fisch | – | 2 | [Phase 4] |
| **neu** | Kupfer-/Zinnbarren, Schlacke, Bronzespeer, Salz, Pökelfleisch, Ochse, Flachs, Leinen, Eier, Leim | – | 3 | [Phase 5] |
| **neu** | Roheisen, Nägel, Mehl, Spreu, Brot, Räucherfleisch, Karren, Pottasche, Bleierz, Blei, Bleirohr | – | 4 | [Phase 6] |

### 23.2 Knoten (`src/data/nodes/*`, `guilds.ts`)

**Rohstoffe**

| ID | Name heute | Ring | neue Ep. | Runde 3 |
|---|---|---|---|---|
| forester | Förster | 1 | **2** | Beförderung aus Holzfäller L4; Setzlinge statt Bäume aus dem Nichts [Phase 4]; ~~gratis Start-Knoten~~ [VERALTET: Phase 2] |
| lumberjack | Holzfäller | 1 | 1 | **Startberuf**, fällt im Wald-Knoten: Holz + Rinde [Phase 2] |
| sawmill | Sägewerk | 1 | **2** | Spaltplatz (Bohlen); ab Epoche 4 mit Säge und Wasserrad schneller |
| platemill | Plattenwerk | 1 | **3** | braucht Leim |
| woodstore | Holzlager | 1 | 1 | – |
| gatherer | Sammler | 1 | 1 | **Startberuf**: Beeren, Fasern, selten Feuerstein |
| hunter | Jäger | 1 | 1 | **Startberuf**: Fleisch + Fell + Knochen, Verschleiß Knochenspeer |
| fisher | Fischer | 1 | **2** | Fisch (Tätigkeit der Jäger-Linie) |
| field | Feld | 1 | **2** | Getreide mit Saatgut-Rücklage und Wasser |
| granary | Nahrungslager | 1 | 1 | Vorratsgrube |
| stonecollector | Steinsammler | 1 | 1 | Lesesteine, selten Feuerstein (ergänzt) |
| quarry | Steinbruch | 1 | **2** | – |
| mason | Steinmetz | 1 | **2** | Beförderung aus Holzfäller |
| stonestore | Steinlager | 1 | 1 | – |
| reedcutter | Schilfsammler | 1 | 1 | Sammler-Tätigkeit |
| ropery | Seilerei | 1 | **2** | Schilf/Fasern, schneller als das Lagerfeuer |
| reedstore | Schilfschuppen | 1 | 1 | – |
| workbench | Werkbank | 1 | 1 | heißt **„Werkplatz“**; dazu Knochenspeer und Pfeilspitzen |
| toolstore | Werkzeugkammer | 1 | 1 | – |
| toolsmith | Zeugschmiede | 3 | 4 | Schmied |
| tipmaker | Spitzenmacher | 1 | 1 | geht im Werkplatz auf (Rezept Pfeilspitzen) [Phase 2] |
| fletcher | Pfeilmacher | 1 | **3** | – |
| bowyer | Bogenbauer | 2 | 3 | Holzhandwerker |
| armorer | Rüstmacher | 2 | **2** | Lederrüstung, Gerber |
| weaponsmith | Waffenschmied | 3 | 4 | Waffenschmiede |
| armory_store | Zeughaus | 1 | 1 | – |
| coppermine, tinmine | Kupfer-, Zinnmine | 2 | 3 | – |
| smelter | Schmelze | 2 | 3 | macht Barren (+ Schlacke) statt Bronze [Phase 5] |
| foundry | Gießerei | 2 | 3 | macht Bronze 3 : 1, Bronzewerkzeuge, Bronzespeer [Phase 5] |
| metalstore | Metalllager | 2 | 3 | – |
| shepherd, weaver, chickens | Schafhirte, Weberei, Hühnerhof | 2 | 3 | – |
| cattle | Viehweide | 2 | 3 | liefert Fleisch + Fell statt Leder direkt (ergänzt) [Phase 5] |
| barn | Scheune | 2 | 3 | – |
| campfire | Lagerfeuer | 1 | 1 | dazu Seil und gebratenes Fleisch [Phase 2] |
| scribe | Schreiber | 2 | 3 | – |
| library | Bibliothek | 2 | 3 | – |
| university | Universität | 3 | 4 | heißt **„Lyzeum“** (Name „Universität“ für Epoche 9 frei) [Phase 6] |
| ironmine | Eisenmine | 3 | 4 | – |
| charcoal | Köhlerei | 3 | **2** | Holzkohle + Asche (ab L3 Teer) [Phase 4] |
| bloomery | Rennofen | 3 | 4 | Roheisen + Schlacke [Phase 6] |
| blastfurnace | Hochofen | 3 | **6** | Gusseisen (PK) [Phase 10] |
| goldpan, goldmine, mint, treasury | Gold-Kette | 3 | 4 | – |
| marblequarry, polisher, marblestore | Marmor | 4 | 4 | – |
| steelworks, steelstore | Stahlhütte, Stahllager | 5 | 5 | – |
| coalpit | Kohlenzeche | 5 | **6** | Steinkohle (PK: Kohlemine) [Phase 10] |
| papermill, printer, saltpeterworks, powdermill, magazinestore | Bücher & Pulver | 6 | 6 | Salpeter aus Mist [Phase 10] |
| steamengine, factory, conveyor, depotstore | Industrie | 7 | 7 | Fabrik [VERALTET: Phase 11] → Maschinenbau |
| oilrig, refinery, powerplant, tankstore | Öl & Strom | 8 | 8 | Raffinerie mit 4 Produkten [Phase 11] |
| sandpit | Sandgrube | 9 | **5** | Phase 0b: auf E5 vorgezogen (Mörtel für die Burg) [Phase 10] |
| siliconworks, chipfab, fusion, cleanstore | Zukunft | 9 | 9 | [Phase 12] |

**Wirtschaft, Gebäude, Gilden**

| ID | Name heute | Ring | neue Ep. | Runde 3 |
|---|---|---|---|---|
| baskets, stacking, paths | Tragekörbe, Ordentliches Stapeln, Trampelpfade | 1 | 1 | Logistik-Multiplikator bis Epoche 3 |
| carts | Ochsenkarren | 2 | 3 | braucht Ochsen |
| b_longhouse | Langhaus | 1 | 1 | – |
| b_camp | Holzfällerlager | 1 | 1 | – |
| b_warehouse | Lagerhaus | 1 | **2** | Sesshaftigkeit; Lagerhäuser als Zwischenpuffer erst mit Logistik 2 (Epoche 5) |
| b_windmill | Windmühle | 2 | **5** | Windkraft (PK); bis dahin übernimmt die Mühle (Epoche 4) den Nahrungsbonus |
| b_workshop | Werkstatt | 4 | 4 | Belagerung (Ramme) |
| b_hospital | Krankenhaus | 1 | **2** | Stufe I „Heilerhütte“, Beruf Heiler |
| b_barracks | Kaserne | 2 | **1** | spät in der Urzeit, nach der Palisade (AS B.3: Urzeit-Krieger) |
| b_range | Schießhaus | 2 | **1** | Steinschleuderer |
| b_stable | Stall | 3 | **3** | Streitwagen (AS B.3) |
| b_smithy | Schmiede | 3 | 4 | – |
| house | Wohnhaus | 1 | 1 | – |
| guild_*, talent_* | Gilden | je Beruf | je Beruf | bleiben, Berufe siehe 23.4 [Phase 3] |

**Held, Verteidigung, Militär**

| ID | Name heute | Ring | neue Ep. | Runde 3 |
|---|---|---|---|---|
| h_* (Angriff, Verteidigung), a_* (Fähigkeiten), g_* (Ausrüstung) | Held | 1 | 1 | – |
| l_* | Führung | 2 | **2** | früher als nach Grundregel (3), damit der Held in der Jungsteinzeit wächst |
| d_wall, d_repair, d_crenel, d_bell, d_feast | Mauern | 1 | 1 | Mauer Stufe I = Palisade (Holz + Seil) |
| tw_wood | Holzturm | 1 | 1 | wird **Palisade mit Speerstellung** [Phase 8] |
| tw_bow | Bogenturm | 2 | 3 | – |
| tw_fire | Feuerturm | 3 | **5** | wird **Pechnase/Brandturm** [Phase 8] |
| tw_ballista | Ballista | 4 | 4 | Ballistenturm |
| tw_trebuchet | Trebuchet | 5 | 5 | **bleibt** als Trebuchet-Turm (Spieler, Phase 0b); der Tribok ist zusätzlich eine Belagerungs**einheit**; Langbögen werden ein Upgrade des Bogenturms |
| tw_cannon | Kanonenturm | 6 | 6 | – |
| tw_mortar | Mörser | 7 | 7 | Mörserturm |
| tw_tesla | Elektroturm | 8 | 8 | – |
| tw_laser | Laserturm | 9 | 9 | – |
| sc_scout, sc_ranger, sc_council | Spähtrupp, Kundschafter, Kriegsrat | 1 | 1 | [VERALTET: Phase 9] → Aufklärungsstufen |
| trap_pits, trap_spikes | Gruben, Fußangeln | 1 | 1 | – |
| trap_pitch | Pech | 2 | **2** | Teer aus der Köhlerei (ab L3) |
| trap_mines | Minen | 7 | 7 | – |
| m_militia | Bürgerwehr | 2 | **1** | mit der Kaserne |
| u_club (+ _atk/_def/_hp/_speed) | Keulenkrieger | 2 | **1** | Krieger (Keule) |
| u_sling | Schleuderer | 2 | **1** | Steinschleuderer |
| u_spear | Speerträger | 3 | **2** | Lanzenträger; ~~Urzeit-Variante Knochenspeer-Krieger neu~~ – die Speerstellung des Holzturms übernimmt die Rolle (Phase 7) |
| u_archer | Bogenschützen | 3 | 3 | – |
| u_scout | Späher | 3 | 3 | heißt **Streitwagen** (Reiter-Klasse) [umgesetzt: Phase 7] |
| u_sword | Schwertkämpfer | 4 | 4 | – |
| u_rider | Reiter | 4 | 4 | leichte Reiter |
| u_pike, u_xbow, u_knight | Pikenier, Armbrust, Ritter | 5 | 5 | – |
| u_halberd, u_musket, u_cuirassier, u_cannon | Hellebardier, Musketiere, Kürassiere, Feldkanonen | 6 | 6 | – |
| u_infantry | Infanterie | 7 | 7 | – |
| u_rifle | Schützen | 7 | 7 | wird **Scharfschütze** (AS) |
| u_soldier | Soldaten | 8 | 8 | wird **Sturmtruppe** |
| u_sniper | Scharfschützen | 8 | 8 | wird **MG-Schütze** |
| u_tank | Panzer | 8 | 8 | – |
| u_exo, u_drone, u_mech | Exo-Soldaten, Drohnenpiloten, Kampfroboter | 9 | 9 | Drohnenpiloten → **Kampfdrohnen** (Belagerung), Kampfroboter → **Mechs** [umgesetzt: Phase 7]; dazu Schützen → Scharfschützen, Scharfschützen → MG-Schützen, Soldaten → Sturmtruppe |

**Glaube & Kultur, Vermächtnis**

| ID | Name heute | Ring | neue Ep. | Runde 3 |
|---|---|---|---|---|
| shrine, temple, priests, pilgrims | Glaube | 4 | 4 | Glaubenspunkte; Orakelpriester |
| theater, artists, festivals, schools | Kultur | 4 | 4 | „Schulen“ heißt **„Volksbildung“**, damit „Schule“ (Epoche 7) frei ist [Phase 6] |
| w_pyramid … w_elevator | Wunder | 4–9 | 4–9 | dazu Himmelspforte/Höllentor (10) |
| lg_* | Vermächtnis-Baum | – | – | ohne Epoche, Umbau Phase 14 |

### 23.3 Forschungen (`src/data/research.ts`)

| neue Ep. | Forschungen (heutige ID) |
|---|---|
| 1 | Knotenkunde (knots), Flechtwerk (wickerwork), Vorratsgruben (storagepits, wird levelbar), Fallenstellen → „Fallen“ (trapping), Feuerhärtung (firehardening); neu: Feuer machen, Werkzeugbau |
| 2 | Steinschliff (stoneshaping), Waldpflege → „Baumpflege“ (forestcare), Mondkalender (mooncalendar), Erzkunde (orelore, Schlüssel für die Kupfermine statt Aufstiegsbedingung), Töpferei (pottery), Flechtkunst (weaving), Gerben (tanning), Kräuterkunde (herbalism); neu: Ackerbau, Brennofen |
| 3 | Leimsieden (glueboiling), Schrift (writing), Bronzeguss → „Metallguss“ (bronzecasting), Bogenschießen (archery), Mauerbau (masonry), Rad (wheel), Kalender (calendar), Zimmerei (carpentry), Grubenbau → „Bergbau“ (mining), Webstuhl → „Weben“ (loom), Metallurgie (metallurgy), **Legierungen** (alloys, heute Ring 3, PK Epoche 3), **Viehzucht** (husbandry, Ochsen); neu: Konservierung |
| 4 | Eisenverhüttung, Forstwirtschaft, Eisenpflug, Seilerkunst, Klingenhärtung, Straßenbau, Mathematik, Währung, Taktik, Philosophie, Ingenieurwesen (alle heute Ring 3); Bankwesen, Damaszener, Mystik, Baukunst, Mechanik (Ring 4); neu: Mühlenbau, Logistik 1 |
| 5 | Theologie, Rittertum, Bildung |
| 6 | Buchdruck, Schießpulver, Astronomie; **Hochofenbau** (blastfurnacebuild, heute Ring 4, folgt dem Hochofen) |
| 7 | Dampfkraft, Eisenbahn |
| 8 | Elektrizität, Verbrennungsmotor |
| 9 | Computer, Robotik |
| 10 | neu (Abschnitt 10) |

### 23.4 Berufe (`src/data/guilds.ts`) [umgesetzt: Phase 3, 0.9.4 – Baum in `src/data/professions.ts`]

| ID | heute | Ring | Runde 3 (Berufsbaum 9.5) |
|---|---|---|---|
| gatherer | Sammler | 1 | Startberuf (Epoche 1) |
| woodcutter | Holzfäller | 1 | Startberuf |
| hunter | Jäger | 1 | Startberuf; fischt in Epoche 2 |
| fisher | Fischer | 1 | [VERALTET: Phase 3] → Tätigkeit der Jäger-Linie, kein eigener Beruf |
| farmer | Bauer | 1 | Bauer (Epoche 2, aus Sammler) |
| toolmaker | Werkzeugmacher | 1 | [VERALTET: Phase 3] → Werkplatz-Tätigkeit des Holzfällers (Steinwerkzeuge) bzw. Jägers (Speer, Spitzen) |
| herder | Hirte | 2 | Viehhalter (2) → Ochsenhirte (3) |
| stonemason | Steinmetz | 1 | Steinmetz (2, aus Holzfäller) |
| carpenter | Zimmermann | 1 | Sägewerk in Epoche 2 = Förster-Tätigkeit; Plattenwerk/Pfeile = Holzhandwerker (3); „Zimmermann“ erst in Epoche 5 |
| charcoaler | Köhler | 2 | Köhler (2) |
| tanner | Gerber | 2 | Gerber (2) |
| miner | Bergmann | 3 | Bergmann (3) → Steiger (4) |
| smelter | Schmelzer | 3 | Schmelzer (3) |
| smith | Schmied | 3 | Schmied (4) |
| bowyer | Bogenbauer | 3 | Bögen in Epoche 3 = Holzhandwerker; „Bogner“ erst in Epoche 5 |
| builder | Baumeister | 4 | Baumeister (4, aus Töpfer) |
| trader | Händler | 4 | [VERALTET: Phase 3] → Münzprägung durch den Schmied |
| scholar | Gelehrter | 4 | Wissens-Linie: Erzähler (2) → Schreiber (3) → Lehrer (4) … |
| priest | Priester | 4 | Orakelpriester (4, Schamanen-Linie) |
| militia | Milizionär | 2 | bleibt (eigene Rangfolge der Soldaten) |
| mathematician | Mathematiker | 7 | → Wissenschaftler (7) |
| engineer | Ingenieur | 7 | Ingenieur (7) |
| chemist | Chemiker | 8 | Pulvermacher (6), Chemiearbeiter (7), Chemiker (8) |
| physicist | Physiker | 8 | → Techniker (8) / Fusionstechniker (9) |

---

## 24. Ideen für später (Architektur offen halten)

- [GEPLANT: Phase 6.10/6.11, UMBAU-PLAN 2.10] Kampf selbst steuern auf der 3D-Karte (Third/First Person, Held + Sammelpunkt, Lehren Technik/Glaube, Verwundung mit Rückfall). Außerdem: Küche mit Spezialmahlzeiten, bezahlte Offline-Boni.
- Aufgaben und Herausforderungen (Phase 15), Online-Spielstand (16), Prolog/Tutorial (17), App (18).
- Neue Inhalte nach Epoche 10 per Update.
- Ideen aus `PROJEKTWISSEN.md` F nur, wenn eine Phase sie ausdrücklich nennt.
