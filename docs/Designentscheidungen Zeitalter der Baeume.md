# Zeitalter der Bäume – Designentscheidungen und offene Punkte

## Karte
- Zeigt nur den aktuellen Stand, keine Vorschau und keine Steuerung.
- Ein Tipp auf ein Kartenfeld springt direkt zum passenden Knoten im Baum.

## Bewohner und Arbeit
- Im aktuellen Stand kommen viel zu früh zu viele Bewohner. Das Wachstum muss deutlich langsamer werden.
- Epoche 1: nur wenige Berufe, z. B. Jäger, Sammler und Holzfäller.
- Freier Jobwechsel: Bei Bedarf kann man 3–5 Leute auf einen Rohstoff setzen. Im fremden Job ist ein Bewohner aber langsamer als im spezialisierten.
- Erfahrung gibt es in jeder Tätigkeit. Wer in einem Beruf Level 4 erreicht, hat damit seinen Hauptberuf; alle anderen Tätigkeiten gehen danach nur noch bis Level 3.
- Beförderung: Ein höherer Beruf setzt mindestens Level 4 im Vorberuf voraus (z. B. Holzfäller Level 4 → Förster).
- Berufe laufen als Linien von Epoche 1 bis 10 durch (z. B. Holzfäller → Förster → … → Druide). Kein Quereinstieg: Ein neuer Bewohner in Epoche 10 kann nicht direkt Magier werden. Einstieg ab Epoche 7 über die Schule auf der Stufe der Epoche 3 (Level 1, muss hochgelevelt werden). Ab Epoche 9 kann die Universität über ein Geschichtsstudium die Stufen der Epochen 4–5 nachholen; sie erzeugt aber keine fertigen Bewohner.
- In Epoche 10 gibt es genau 3 Meisterberufe (wie die 3 Berufe in Epoche 1), die nur Bewohner erreichen, die in Epoche 1 angefangen haben. Fehlt einer, muss ein neuer Bewohner in Epoche 1 starten. Die 3 Meisterberufe: Erzmagier (aus Sammler), Druide (aus Holzfäller), Bestienbändiger (aus Jäger).
- Epoche 1 hat nur 3 Berufe: Jäger, Sammler, Holzfäller. Erzähler gibt es, aber erst ab Epoche 2 (Wissens-Linie).
- Berufe verzweigen sich: Aus einem Beruf können in der nächsten Epoche 1, 2 oder 3 verschiedene Berufe werden (z. B. Holzfäller → Förster, Köhler oder Steinmetz). Es gibt nicht nur einen Weg pro Beruf.
- Wissens-Linie (Erzähler) kommt aus dem Sammler.
- Bewohner werden nach Herkunft gekennzeichnet (z. B. Wurzel = Start in Epoche 1), damit man sieht, wen man für Meisterberufe hochleveln muss.
- Teamjobs ab Epoche 5/6: Manche Arbeitsplätze brauchen 2 Bewohner für 100 %; mit nur einem wird nicht gearbeitet.
- Nahrungsverbrauch durchrechnen lassen. Pro Bewohner (wie bei Kittens Game) kann zu viel Nahrung fordern; Alternativen: Verbrauch nur für Soldaten oder pro Haus.
- Transport-Arbeiter (Logistik): machen die Produktion schneller und effizienter. Werden per Forschung freigeschaltet, aber erst ab Stufe 4–5.

## Forschung
- Maximal 2 Forschungen gleichzeitig: eine aktiv, eine in der Warteschlange.
- Jede Forschung ist weiter levelbar (z. B. Vorratsgruben 1, später 2 usw.).

## Wirtschaft und Produktionsketten
- Der Factorio-Anteil ist im aktuellen Stand noch viel zu gering und muss deutlich stärker ins Spiel.
- Ressourcen-Regel pro Level: Ab Level 2 braucht jeder Bereich eine zweite Ressource, ab Level 3 drei Ressourcen, bei Level 5 dann fünf.
- Produktionsketten im Baum sichtbar machen: Linien zwischen verknüpften Knoten (z. B. Eisenmine → Schmied → Schwerter → Kaserne). Punkte wandern entlang der Linie, wenn die Kette läuft; die Linie färbt sich rot, wenn etwas fehlt.

## Türme und Wellen
- Spezialisierung für jeden Turm einzeln, nicht pro Turmtyp.
- Wellen werden im Spielverlauf immer wichtiger: anfangs einfach, später unterschiedliche Gegnertypen. Der Spieler muss selbst analysieren, welcher Turm gegen wen stark ist und welche Armee passt.
- Genaue Aufklärung über die nächste Welle gibt es erst in der vorletzten oder letzten Epoche (Radar, Drohnen). Davor wird sie schrittweise genauer (siehe Abschnitt Aufklärung).

## Aufklärung (wird schrittweise freigeschaltet)
Die Wellen-Vorschau wird über das Spiel hinweg Stufe für Stufe genauer. Jede Stufe ist eine eigene, levelbare Forschung und braucht laufend Ressourcen (Späher brauchen Nahrung, Radar braucht Strom). Fällt die Versorgung aus, sinkt die Anzeige auf die nächstniedrigere Stufe.

| Stufe | Epoche | Freigeschaltet durch | Anzeige für die nächste Welle (Beispiel) |
|---|---|---|---|
| 0 | 1 | – | „Eine Welle kommt.“ Keine Zahl. |
| 1 | 1–2 | Wachposten (Holz + Seil) | „15–30 Einheiten, Typ unbekannt“ |
| 2 | 2–3 | Späher (Bewohner + Pökelfleisch) | „15–25 Einheiten, Typ unbekannt“ |
| 3 | 4 | Späher Level 2 + Signalfeuer | „18 ± 3 Einheiten, Typ unbekannt“ |
| 4 | 5 | Berittene Kundschafter (Pferd) | „18 ± 3, größtenteils vermutlich Fußsoldaten“ |
| 5 | 6 | Wachturm mit Fernrohr (Linse) | „18 ± 2, ca. 60 % Fußsoldaten, ca. 40 % Reiter“ |
| 6 | 7 | Beobachtungsballon + Telegraf | „17–19: ~11 Fußsoldaten, ~7 Reiter, Rüstung unbekannt“ |
| 7 | 8 | Radar (Strom) | Genaue Zusammensetzung: „11 Schwertkämpfer, 7 schwere Reiter“ inkl. Rüstungsklasse |
| 8 | 9 | Aufklärungsdrohnen (Akkus) | Wie Stufe 7 + Weg und Ankunftszeit jeder Gruppe |
| 9 | 9 | Satellit | Wie Stufe 8, zusätzlich die nächsten 3 Wellen |
| 10 | 10 | Seherkugel (Magie) | Zeigt magische und unsichtbare Gegner und entlarvt Trugbilder von Illusionisten |

Regeln:
- Bis Stufe 6 sind alle Angaben **Schätzungen**. Die echte Welle liegt innerhalb der Spanne, die Typ-Angaben können leicht danebenliegen (z. B. 10 % Abweichung).
- Getarnte Gegner (siehe Armee-Strategie) tauchen erst ab Stufe 7 in der Vorschau auf.
- Jede Stufe kann weiter gelevelt werden. Ein höheres Level macht die Spanne innerhalb der Stufe etwas enger (z. B. Stufe 1 Level 3: „17–28“).

## Tempo und Balancing
- Das Spiel ist insgesamt noch zu schnell und zu einfach (Bewohner, Ressourcen, Offline-Fortschritt).
- Offline-Fortschritt ist noch zu schnell und muss gebremst werden.
- Trotz langsamem Start muss jede Minute etwas Neues sichtbar werden (ein neuer Knoten, ein Level-Up).

## Epochenaufstieg
- Man muss nicht alles erforschen, um aufzusteigen. Jeder entscheidet frei, was er wann produziert.
- Aufstieg immer über ein Wellenziel plus einen Tribut (Rohstoffe opfern). Genaue Ziele sind noch festzulegen.
- Man kann mehrere Epochen überspringen, ohne alles erforscht zu haben. Braucht man später etwas aus einer früheren Epoche, muss man es komplett nachholen.
- Der Baum zeigt bei jedem gesperrten Rezept alle Zutaten mit Status (vorhanden / erforscht, aber nicht produziert / fehlt, mit Epoche) und springt per Tipp zum fehlenden Strang. Beispiel Platine: Kupfer vorhanden, Blei aus Epoche 4 fehlt.

## Systeme pro Epoche
- Das Spiel soll mit jeder Epoche komplexer werden, die letzte Epoche ist die umfangreichste.
- Systeme starten dort, wo sie historisch hingehören: Verschleiß ab Epoche 1, Verderb ab Epoche 3, blockierende Nebenprodukte ab Epoche 4.
- Energie folgt der Geschichte: Muskelkraft (1–2), Zugtiere (3), Wasserkraft (4), Windkraft (5), Dampf (7), Strom (8), Fusion/Solar (9), Mana (10).

## KI (Epoche 9)
- KI muss ins Spiel, als großes Thema der Zukunft-Epoche, möglichst als positiver Effekt.
- KI unterstützt in Echtzeit (Wirtschaft und Kampf).
- Gut oder schlecht hängt vom Spieler ab: Fähigkeit gegen Ausrichtung (Ethikrat mit erfahrenen Bewohnern).

## Magie (Epoche 10)
- Epoche 10 kommt nach der Zukunft und führt Magie ein.
- Magie entsteht aus Wissen und Weisheit (Bücher, Daten, erfahrene Bewohner) → Mana.
- Helle Magie, Dunkle Magie und Anti-Magie; Hexen, Zauberer, Magier usw.
- Schwerpunkt bei den Gegnern, aber auch in den eigenen Reihen nutzbar (z. B. Anti-Magie gegen gegnerische Magier).

## Prestige
- Prestige setzt nicht alles zurück; bestimmte Dinge bleiben erhalten (z. B. ein freigeschalteter Ast oder Startlevel). Was genau, wird im Spiel getestet.
- Prestige-Währung am Gesamtfortschritt bemessen, ähnlich dem Imperiumswert in CivIdle.
