/**
 * Was ist neu – erscheint auf dem Startbildschirm. Neueste Version zuerst.
 * `newGame`: Nach diesem Update ist ein neues Spiel empfohlen (große Umbauten an Kosten oder Ketten).
 */
export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  points: string[];
  newGame?: boolean;
}

export const changelog: ChangelogEntry[] = [
  {
    version: '0.12.0',
    date: '14.12.2026',
    title: 'Festung und Türme',
    points: [
      'Die Verteidigung ist jetzt eine Festung mit drei Reihen: Kern, Stadt und Ring (Tabs oben). Jeder Turm steht auf einem eigenen Platz und wird einzeln gebaut und gelevelt.',
      '19 Turmtypen von der Palisade mit Speerstellung bis zum Drohnenhangar, dazu Unterstützungstürme (Steinturm, Wachturm, Rüstungsbrecher, Frost, Radar). Ein Turm nimmt automatisch den stärksten Typ – oder du legst ihn fest.',
      'Ab Level 3 spezialisierst du jeden Turm einzeln, bezahlt mit Gütern aus deinen Ketten.',
      'Türme brauchen Munition (Stämme, Steine, Pfeile …) für jede Welle. Fehlt sie, schießen sie nur halb so stark.',
      'Ab der Bronzezeit kommen Wellen von allen Seiten. Mauern, Türme und – nach Niederlagen – Gebäude werden beschädigt und arbeiten schwächer, bis du sie reparierst.',
      'Auf der Karte laufen die Gegner jetzt so, wie der Kampf wirklich verläuft, und aus ihrer Richtung.',
      'Alte Türme stehen nach dem Laden auf den Plätzen im Kern.',
    ],
  },
  {
    version: '0.11.1',
    date: '12.12.2026',
    title: 'Was läuft, was steht',
    points: [
      'Neu im Dorf: die Gebäude-Übersicht. Sie zeigt, welche Gebäude laufen, welche gedrosselt sind und welche stehen – mit Sprung zur fehlenden Zutat.',
      'Fehlt dir ein Gut, sagt das Blatt jetzt ehrlich, ob ein anderes Gebäude es wirklich verbraucht oder selbst steht.',
      'Die Grobschmiede wartet ohne Zutaten auf Roheisen statt auf Blei.',
    ],
  },
  {
    version: '0.11.0',
    date: '12.12.2026',
    title: 'Kampf mit Köpfchen',
    points: [
      'Schadensarten und Rüstungen: Stich, Hieb, Wucht, später Feuer, Explosion, Elektro und Energie wirken unterschiedlich gegen Leder, Kette, Platte, Holz und Stahl.',
      'Gegner haben jetzt eine Klasse (Fußvolk, Lanzenträger, Reiter, Fernkämpfer, Belagerung, Flieger) und später Eigenschaften wie Schild, feuerfest, getarnt oder Schwarm. Jede Epoche bringt neue Gegner.',
      'Konter: Speerträger gegen Reiter, Reiter gegen Schützen, Schützen gegen Fußvolk. Was wirkt, verrät nur der Kampfbericht unter „Details“.',
      'Ausrüstung verschleißt nach jeder Welle und wird aus dem Lager ersetzt. Soldaten essen während einer Welle.',
      'Wellen: Tempo ×2 und „Sofort auswerten“. Ab der Eisenzeit wachsen die Wellen langsamer.',
      'Neue Darstellung „Nach Tageszeit“: tagsüber hell, abends dunkel.',
    ],
  },
  {
    version: '0.10.3',
    date: '12.12.2026',
    title: 'Befördern und Berufe',
    points: [
      'Einhändig: Die Mitte eines Baums führt jetzt eine Ebene zurück. Übersicht und Bewohner öffnest du mit dem Knopf unten links (mit Punkt, wenn dort etwas wartet).',
      'Alte Truppen lassen sich befördern statt entlassen – Keulenkrieger zu Speerträgern, Speerträger zu Schwertkämpfern … mit Ausbildungszeit.',
      'Die Miliz sammelt Erfahrung in Wellen und steigt in Rängen auf (Wache, Veteran, Feldwebel, Hauptmann) – du beförderst selbst.',
      'Berufe repariert: Erzähler, Heiler, Töpfer, Wahrsager, Sattler, Mühlenbauer und weitere haben jetzt eine Tätigkeit – Schreiber, Baumeister und Orakelpriester sind wieder erreichbar.',
      'Level 5 (Meister) braucht jetzt 10 statt 5 Stunden Arbeit; die Lehrlinge helfen nur bis zum Hauptberuf. Dein Fortschritt wird umgerechnet.',
    ],
  },
  {
    version: '0.10.2',
    date: '12.12.2026',
    title: 'Wichtiges oben',
    points: [
      'Kaufen, Ausbilden und Befördern stehen in den Blättern ganz oben – kein Scrollen mehr bis zum Knopf.',
      'Abgelöste Stufen (Förster I neben Förster II) sind im Baum grau und verweisen auf ihren Nachfolger.',
      'Im ?-Fenster jedes Rohstoffs: „Gelagert in“ – welche Lager wie viel Platz geben, mit Sprung dorthin.',
      'Oben zeigt „↑ n“, wie viele Bewohner befördert werden können; nach einer Beförderung kommt gleich der nächste.',
      'Verwundete einzeln mit Restzeit bis zur Genesung – im Miliz-Blatt und in den Wellen-Details.',
    ],
  },
  {
    version: '0.10.1',
    date: '12.12.2026',
    title: 'Speichern sofort, Laden schneller',
    points: [
      'Jede Handlung wird sofort gespeichert – Käufe, Bauaufträge, Beförderungen und Ausbildungen gehen nicht mehr verloren, wenn du die App gleich danach schließt.',
      'Die Zeit, in der du weg warst, wird viel schneller nachgerechnet (8 Stunden in etwa einer Sekunde statt in mehreren).',
      'Neuer Ladebildschirm: „Dein Dorf hat … weitergearbeitet“ mit Fortschrittsbalken, statt dass die Seite stehen bleibt.',
    ],
  },
  {
    version: '0.10.0',
    date: '09.12.2026',
    title: 'Eisenzeit: Nebenprodukte, Wasserkraft, Träger',
    points: [
      'Der Rennofen macht Roheisen und Schlacke; die neue Grobschmiede schmiedet Eisenbarren, Nägel und Bleirohr. Neu: Bleimine, Bleihütte, Mühle, Bäckerei, Räucherei, Siederei.',
      'Ab der Eisenzeit blockieren Nebenprodukte: Ist die Schlacke voll, steht der Ofen. Baue Abnehmer (Wegebau, Siederei, Spreu als Ochsenfutter) oder lass ab – dann läuft er mit 75 %.',
      'Wasserräder am Fluss treiben Mühle, Rennofen und Sägewerk an (Wirtschaft › Wasserkraft).',
      'Träger: Neue Gebäude liefern ohne Träger nur 70 %. Wirtschaft › Fuhrwesen – Träger, Karren und Straßen bringen es auf 100 %.',
      'Aufstieg ins Mittelalter: 20 Soldaten (10 Schwertkämpfer) und 5 Träger. Soldaten lassen sich jetzt entlassen, um Platz zu machen.',
      'Neue Namen: Lyzeum, Volksbildung, Glaubenspunkte, Eisenbarren. Hattest du einen Rennofen, steht die Grobschmiede schon.',
    ],
  },
  {
    version: '0.9.12',
    date: '08.12.2026',
    title: 'Bewohner lernen deutlich langsamer',
    points: [
      'Level 2 nach 30 Minuten Arbeit, Level 3 nach 75 Minuten, Hauptberuf (Level 4) nach 2,5 Stunden, Level 5 nach 5 Stunden.',
      'Dein Spielstand bleibt fair: Jeder Bewohner behält sein Level und seinen Fortschritt darin.',
      'Der Aufstieg in die Jungsteinzeit (4 Hauptberufe) dauert dadurch etwa 2 Stunden statt 1.',
    ],
  },
  {
    version: '0.9.11',
    date: '08.12.2026',
    title: 'Bewohner lernen langsamer',
    points: [
      'Bewohner brauchen etwa 2,5-mal so lange für ihre Level: Level 2 nach 12, Hauptberuf (Level 4) nach 75, Level 5 nach 180 Arbeitsminuten.',
      'Dein Spielstand bleibt fair: Jeder Bewohner behält sein Level und seinen Fortschritt darin.',
      'Lehrlinge (Gilde), Lagerfeuer und Schreiber beschleunigen das Lernen weiterhin.',
    ],
  },
  {
    version: '0.9.10',
    date: '08.12.2026',
    title: 'Bewohner: Lager geben den Takt',
    points: [
      'Erreicht der Preis eines Bewohners 60 % deines Lagers, bleibt er dort stehen (Höchstpreis) – auch mehrere hintereinander kosten dann gleich viel.',
      'Nach drei Bewohnern zum Höchstpreis musst du ein Lager ausbauen (ein Level oder eine Lager-Forschung), dann gibt es wieder drei.',
      'Das Wohnhaus zeigt, wie viele noch gehen, und springt bei der Sperre direkt zum passenden Lager.',
    ],
  },
  {
    version: '0.9.9',
    date: '08.12.2026',
    title: 'Bewohner günstiger',
    points: [
      'Neue Bewohner kosten deutlich weniger: Die ersten 20 kosten höchstens etwa 450 Nahrung (vorher kostete der 8. schon über 12 000).',
      'Kein Bewohner kostet mehr als 60 % von dem, was dein Lager gerade fassen kann – der nächste ist also immer erreichbar.',
      'Die Kosten steigen gleichmäßiger: Marken bei 10, 20, 32 und 45 Bewohnern statt 7, 8, 20 und 35.',
    ],
  },
  {
    version: '0.9.8',
    date: '08.12.2026',
    title: 'Bronzezeit: Verderb, Salz und Ochsen',
    points: [
      'Ab der Bronzezeit verdirbt Nahrung: Beeren, Fleisch und Fisch schnell, Fladenbrot langsamer, Getreide kaum. Das Nahrungs-Blatt zeigt je Sorte „verdirbt: Hälfte in …“ und den Verlust je Minute. Verdorbenes wird gesammelt.',
      'Gegen den Verderb: Saline (Salz), Pökelei (Pökelfleisch hält tagelang), Kornspeicher-Stufen und die Forschung Einsalzen.',
      'Ochsen als erste Energie: Ochsenzucht, dann unter Wirtschaft › Energie die Ochsen auf Feld, Flachsfeld, Brunnen, Steinbruch und Lehmgrube verteilen (+30 bis +55 %). Jeder Ochse frisst Getreide. Im Knoten-Blatt: „mit Ochse 155 %, ohne 100 %“.',
      'Flachsfeld und Webstube (Leinen), Schlacke aus der Schmelze, Bronzespeer aus der Gießerei. Schmelze und Saline brennen mit Holz oder länger mit Holzkohle.',
      'Aufstieg in die Eisenzeit: Welle 120, Tribut aus Bronze, Bronzewerkzeug, Pökelfleisch und Leinen, Meilenstein „4 Gebäude mit Energie“ und „150 haltbare Nahrung konserviert“.',
      'Mehr Knochen (Gräten vom Fischer, Knochen von der Viehweide) und mehr Quader (Steinmetz braucht 2 statt 3 Steine, der Steinbruch liefert nebenbei Quader). Metall-Lager etwas größer.',
    ],
  },
  {
    version: '0.9.7',
    date: '08.12.2026',
    title: 'Jungsteinzeit, Forschung mit Leveln, neuer Aufstieg',
    points: [
      'Jungsteinzeit: Brunnen und Wasser, Feld mit Saatgut (10 Korn bleiben immer liegen), Steinofen (Fladenbrot), Pferch, Gerberei (Leder), Lehmgrube, Brennofen (Ziegel), Töpferei (Tongefäße) und Ahnenfeuer. Der Förster gießt jetzt mit Wasser.',
      'Forschung: eine läuft, eine wartet. Jede Forschung lässt sich bis Level 5 weiter erforschen, jedes Level bringt etwas mehr und dauert länger.',
      'Aufstieg nur noch über drei Bedingungen: Wellenziel, Tribut (wird beim Aufstieg bezahlt) und einen Meilenstein der Epoche. Die Wellen werden dafür langsamer stärker.',
      'Zutaten-Ampel im Knoten-Blatt: grün vorhanden, gelb bekannt, rot fehlt. Ein Tipp springt zum ersten fehlenden Knoten.',
      'Produktionslinien im Baum: wandernde Punkte, wenn eine Kette läuft, rot, wenn etwas fehlt; Anschlüsse am Rand führen in andere Bäume. In den Einstellungen ausblendbar.',
      'Eine laufende Forschung aus dem alten Spielstand läuft weiter.',
    ],
  },
  {
    version: '0.9.6',
    date: '07.12.2026',
    title: 'Bauzeiten und Bauarbeiter',
    points: [
      'Bauen kostet jetzt Zeit: Bezahlt wird beim Auftrag, das Level kommt, wenn der Bau fertig ist. In der Urzeit dauert Level 5 sechs Minuten, spätere Epochen deutlich länger.',
      'Oben zeigt eine Zeile, was gerade gebaut wird; antippen öffnet die Bauschlange. Abbrechen gibt alle Kosten zurück.',
      'Im Baum steht über jedem Gebäude im Bau ein Fortschrittsbalken mit der Restzeit.',
      'Neuer Beruf Bauarbeiter im Rathaus: Jeder Bauarbeiter ist ein Bauplatz und baut mit höherem Level schneller. Wer Level 5 erreicht, lernt nichts anderes mehr.',
      'Soldaten brauchen länger in der Ausbildung.',
      'Offline laufen Bauen, Forschen, Ausbilden und Lernen mit voller Geschwindigkeit weiter, nur die Produktion ist gebremst.',
    ],
  },
  {
    version: '0.9.5',
    date: '07.12.2026',
    title: 'Hilfe überall',
    points: [
      'Neuer ?-Knopf oben in jedem Blatt: Er erklärt kurz, was ein Gebäude, Rohstoff oder Ast tut, woher die Zutaten kommen und was es freigeschaltet hat.',
      'Rohstoffe zeigen oben „Woher?“ – zum Beispiel Wissen: Lagerfeuer, Ruhm: aus den Wellen. Die ganze Liste steht hinter dem ?.',
      'Rote Kosten antippen: „fehlt: 120 Bretter · Quelle: Sägewerk“. Ein Tipp auf die Zeile springt direkt dorthin.',
      'Ist das Lager zu klein, führt der Tipp zum passenden Lager.',
      'Bei Bewohnern und Forschung steht, was fehlt und woher es kommt.',
    ],
  },
  {
    version: '0.9.4',
    date: '07.12.2026',
    title: 'Berufe und Berufslinien',
    points: [
      'Bewohner haben Level 1–5 je Tätigkeit. Wer zuerst Level 4 erreicht, hat seinen Hauptberuf; andere Tätigkeiten gehen dann nur bis Level 3.',
      'Beförderung: Ab Level 4 kann ein Bewohner einen Beruf der nächsten Epoche lernen (Holzfäller → Förster, Köhler oder Steinmetz). Aus jedem Beruf nur einmal – du entscheidest.',
      'Neu bei den Gilden: der Berufsbaum mit allen Linien bis zur Zukunft. Herkunft und Laufbahn stehen auf jeder Bewohnerkarte.',
      'Bewohner-Liste mit Filtern (Beförderung möglich, ohne Arbeit, je Linie) und Zähler für freie Arbeitsplätze.',
      'Das Wohnhaus hat keine Obergrenze mehr: +5, +6, +7 … Plätze; höhere Level brauchen Güter späterer Epochen.',
      'Alte Spielstände bleiben: Erfahrung zieht zum passenden neuen Beruf um.',
    ],
  },
  {
    version: '0.9.3',
    date: '07.12.2026',
    title: 'Wellen als eigener Reiter',
    points: [
      'Wellen haben einen eigenen Reiter: die Zeile „Wellen“ oben öffnet die Karte mit der Wellen-Tafel. Dort startest du Wellen und siehst den Kampf.',
      'Die Tafel über dem Verteidigungs-Baum ist weg – der Baum hat wieder Platz.',
      'Fähigkeiten des Helden löst du jetzt in der Wellen-Tafel aus. Im Helden-Ast werden sie nur gelevelt.',
      'Die Probe-Welle auf der Karte ist weg; startest du eine echte Welle, laufen die Gegner über die Südstraße.',
      'Auf der Karte lässt sich die Tafel einklappen.',
    ],
  },
  {
    version: '0.9.2',
    date: '07.12.2026',
    title: 'Wirtschaft und Lagerung',
    points: [
      'Neuer Ast im Dorf: Lagerung. Alle Lager (Holz, Stein, Schilf, Vorräte, Werkzeug, Zeughaus …) stehen jetzt dort, samt ihren Stufen.',
      'Neu im Wissen: der Zweig „Lagerung“ – ein Punkt je Material schaltet sein Lager frei (in der Urzeit für je 1 Wissen).',
      'Werkzeuge und Waffenkammer (Werkplatz, Gießerei, Zeugschmiede, Pfeilmacher …) stehen jetzt in der Wirtschaft. In den Rohstoffen bleibt, was aus einem Rohstoff einen anderen macht.',
      'Stufe II und höher kostet schon auf Level 1 zwei Güter. Kaserne mit Stein, später Eisen und Stahl; Schießhaus mit Seilen und Spitzen.',
      'Eine Einheit auf ihrem Endstand zeigt „Weiter mit …“ (z. B. Speerträger) zum Antippen.',
      'Dein Spielstand bleibt: Gebaute Lager behalten ihre Freischaltung.',
    ],
  },
  {
    version: '0.9.1',
    date: '07.12.2026',
    title: 'Heldenklasse wieder wählbar',
    points: ['Held → Klasse zeigt wieder die Wahl Nahkampf oder Fernkampf (fehlte seit der Baum-Ansicht). Offene Wahlen stehen jetzt immer direkt über dem Baum.'],
  },
  {
    version: '0.9.0',
    date: '07.12.2026',
    title: 'Stufen als eigene Knoten',
    newGame: true,
    points: [
      'Jede Stufe ist jetzt ein eigener Knoten im Ring ihrer Epoche, angehängt an die vorige: Holzlager I → Holzlager II → …, Angriff I → II → III.',
      'Die neue Stufe löst die alte ab: Bewohner, Auslastung und Rezept wandern mit, Lager und Werte werden nie kleiner.',
      'Einheiten bilden Linien: Keulenkrieger → Speerträger → Schwertkämpfer …, Schleuderer → Bogenschützen → Armbrustschützen …, Späher → Reiter → Ritter …, Feldkanonen → Panzer → Kampfroboter.',
      'Neustart: Alte Spielstände passen nicht mehr. Der Startbildschirm bietet „Alten Stand sichern“.',
    ],
  },
  {
    version: '0.8.6',
    date: '07.12.2026',
    title: 'Wellen wieder im Blick',
    points: ['Die Wellen-Tafel steht in jeder Verteidigungs-Kategorie (Mauern, Türme, Aufklärung …) direkt über dem Baum – Welle starten, Kampf verfolgen, Ergebnis und Details, ohne erst die Mitte anzutippen.'],
  },
  {
    version: '0.8.5',
    date: '07.12.2026',
    title: 'Baum-Ansicht',
    points: [
      'Kategorien sind jetzt radiale Bäume mit Epochenringen: Jeder Knoten steht im Ring seiner Epoche, an dem Knoten, der ihn beliefert. Antippen öffnet das Blatt, die Mitte die Übersicht der Kategorie (Vorräte, Engpass, Wellen, Bewohner, Forschung).',
      'Dorf, Reiche und Gilden ordnen sich ohne Überlappungen und Kreuzungen.',
      'Militär: Jede Einheit ist ein eigener Knoten im Ring ihrer Epoche; Ausbildung und Werte stehen im Blatt der Einheit.',
      'Knoten-Blatt mit Lieferkette: von wem ein Gebäude seine Zutaten bekommt und an wen es liefert.',
    ],
  },
  {
    version: '0.8.4',
    date: '07.12.2026',
    title: 'Verluste im Blick',
    points: [
      'Wellen-Tafel: eine Zeile „Verluste“ zeigt, wie viele eigene Einheiten gefallen und wie viele Bewohner verwundet sind; unter „Details“ je Einheit, mit Namen der Verwundeten und den vom Krankenhaus Geretteten.',
      'Rohstoff-Leiste: Eine Gruppe leuchtet rot, wenn ein Gut leer ist, das gerade gebraucht wird – das geht vor „voll“. Leere Güter, die niemand braucht, leuchten nicht mehr.',
    ],
  },
  {
    version: '0.8.3',
    date: '07.12.2026',
    title: 'Aufgeräumt und bezahlbar',
    points: [
      'Bewohner kosten nicht mehr Millionen: Der Bewohner, den ein Aufstieg verlangt, kostet etwa 85 % deiner Lager – lass sie fast volllaufen. Wer festhing, kann wieder Bewohner aufnehmen.',
      'Neue Rohstoff-Leiste mit Gruppen (Holz, Nahrung, Stein, Schilf, Werkstatt …): Sie leuchtet, wenn etwas voll oder leer ist; antippen klappt die Güter auf.',
      'Wellen-Tafel: oben nur das Wichtigste und das letzte Ergebnis in einer Zeile; Schaden je Verteidiger und Beute hinter „Details“, nach Gruppen sortiert.',
      'Knotenkarten zeigen nur noch den Effekt; Werkstätten das laufende Rezept, die übrigen in aufklappbaren Gruppen im Blatt.',
      'Gesperrtes zeigt „Noch nicht freigeschaltet“; die Voraussetzungen kommen auf Knopfdruck – auch beim Aufstieg.',
      'Keine „0 …/min“-Zeilen mehr im Knoten-Blatt; „Wird gebraucht für“ ist aufklappbar.',
    ],
  },
  {
    version: '0.8.2',
    date: '07.12.2026',
    title: 'Hotfix',
    points: [
      'Gewonnene Wellen werden gezählt – Mission „drei Wellen“ und Auto-Wellen funktionieren (dein Bestwert wird übernommen).',
      'Das Langhaus heißt jetzt Rathaus.',
      'Lager halten ihre Grenze: Beute, Lager-Stufen und Überschüsse lassen keinen Bestand mehr darüber steigen.',
      'Rohstoff-Leiste und Produktionskarten zappeln nicht mehr; „Querverbindung“ heißt jetzt z. B. „Jäger gestärkt +3 %“.',
      'Andeutungen nur noch eine Epoche voraus; das Vermächtnis steht im Ring der Eisenzeit.',
      'Fähigkeiten nur während einer Welle, mit dreifacher Abklingzeit. Heldenwerte heißen je Klasse passend (Schuss, Schlag …).',
      'Waffen nur für Kämpfer: Der Jäger nutzt jetzt einen Jagdspeer (Werkplatz), auch im Aufstieg zur Jungsteinzeit.',
    ],
  },
  {
    version: '0.8.1',
    date: '06.12.2026',
    title: 'Aufgeräumt',
    points: ['Hinter den Kulissen aufgeräumt – das Spiel bleibt, wie es ist.'],
  },
  {
    version: '0.8.0',
    date: '05.12.2026',
    title: 'Die Urzeit neu',
    newGame: true,
    points: [
      'Neuer Start: Der Holzfäller ist gratis und fällt Bäume im Wald – Holz (früher „Stämme“) und Rinde. Der Sammler (10 Holz) bringt Beeren und Fasern, der Jäger Fleisch, Fell und Knochen, der Steinsammler Lesesteine. Manchmal findet sich ein Feuerstein.',
      'Der Wald ist jetzt ein eigener Knoten: 400 Bäume, wächst langsam nach (2 je Minute). Wird er kleiner, arbeiten Jäger und Sammler langsamer (in der Urzeit höchstens 25 %).',
      'Nahrung besteht aus Sorten: Beeren (1), Fleisch (2), gebratenes Fleisch (3). Oben steht nur „Nahrung“; ein Tipp zeigt die Sorten, und du kannst einstellen, was zuerst gegessen wird.',
      'Lagerfeuer: Seil aus Fasern oder aus Schilf und Faser, gebratenes Fleisch und Wissen. Erste Forschungen: Feuer machen, Werkzeugbau, Fallen, Vorratsgruben.',
      'Der Werkplatz ersetzt die Werkbank: Steinaxt, Steinhammer, Grabstock, Schaber, Knochenspeer, Pfeilspitzen und Bast. Feuerstein ist knapp – Werkzeug oder Waffen?',
      'Förster, Sägewerk, Seilerei, Steinmetz, Fischer und Feld kommen erst in der Jungsteinzeit. Kaserne, Schießhaus und Truppen kosten Urzeit-Güter; jede Welle bringt jetzt nur eine Gegnerart.',
      'Bewohner kommen langsamer; leere Arbeitsplätze laufen mit 15 % (Holzfäller, Sammler, Jäger mit 50 %). Offline zählt in der Urzeit 15 %, nach 2 Stunden nur noch die Hälfte.',
      'Alte Spielstände laufen weiter (Nahrung wird zu Beeren), ein neues Spiel wird aber empfohlen.',
    ],
  },
  {
    version: '0.7.3',
    date: '04.12.2026',
    title: 'Nahrung von Anfang an',
    points: [
      'Die Kategorie Nahrung mit dem Sammler erscheint jetzt gleich mit dem Förster, nicht erst mit dem Holzlager.',
      'Der Sammler kostet 10 Holz und ist damit schon kurz nach dem Holzfäller bezahlbar. So gibt es Nahrung für Förster- und Holzfäller-Level, den Helden und die Gilden schon in den ersten Minuten.',
    ],
  },
  {
    version: '0.7.2',
    date: '04.12.2026',
    title: 'Zurück von der Karte',
    points: ['Der Pfeil oben links auf der Karte führt jetzt zurück ins Dorf und nicht mehr auf den Startbildschirm.'],
  },
  {
    version: '0.7.1',
    date: '04.12.2026',
    title: 'Die Karte für alle 10 Epochen',
    points: [
      'Die 3D-Karte hat jetzt einen festen Plan für das ganze Spiel: Jede Kette hat ihren Sektor, mit dem Abbau außen und der Verarbeitung in der Stadt. Dazu kommen ein Fluss im Westen, Wald im Nordwesten, Berge im Osten und Straßen.',
      'Auf der Karte erscheint nur, was du freigeschaltet hast: zuerst als Baustelle, gebaut dann als Gebäude. Größe und Details wachsen mit dem Level, Baustoff und Form mit der Stufe.',
      'Türme stehen einzeln auf ihren Plätzen, der erste auf der Wellenseite im Süden. Die Mauer zeigt ihren Baustoff (Palisade, Erdwall, Stein …), dazu Zinnen und Wachglocke.',
      'Der Wald wird lichter, wenn mehr gefällt als nachgepflanzt wird.',
      'Tippe auf ein Gebäude und dann auf „Im Skillbaum zeigen“: Du landest direkt beim Knoten. Mit „← Karte“ geht es zurück zum selben Platz.',
      'Die Vorschau je Epoche gibt es nicht mehr, die Karte zeigt immer deinen Spielstand.',
    ],
  },
  {
    version: '0.7.0',
    date: '04.12.2026',
    title: 'Neues Spiel mit 10 Epochen',
    newGame: true,
    points: [
      'Das Spiel wurde von Grund auf umgebaut – dein bisheriger Spielstand passt nicht mehr und muss neu beginnen. Auf dem Startbildschirm kannst du ihn vorher als Datei sichern.',
      'Statt 9 Zeitaltern gibt es jetzt 10 Epochen: Urzeit, Jungsteinzeit, Bronzezeit, Eisenzeit (Antike), Mittelalter, Renaissance, Industrialisierung, Moderne, Zukunft – und ganz außen das Zeitalter der Magie und des Glaubens (kommt später).',
      'Die Urzeit kommt ohne Bretter aus: Sägewerk, Steinbruch, Fischer und Feld gibt es ab der Jungsteinzeit, Kaserne und Schießhaus schon spät in der Urzeit.',
      'Jedes Gebäude hat jetzt einen kleinen Eingangs- und Ausgangspuffer. Ist das Lager voll, füllt sich erst der Puffer, dann hält das Gebäude an. Im Blatt siehst du beide als Balken.',
      'Neue Kostenregel: Level 1 kostet ein Gut, Level 2 zwei verschiedene … Level 5 fünf verschiedene.',
      'Ohne Werkzeug arbeitet ein Glied nur noch mit 25 % statt 50 %.',
    ],
  },
  {
    version: '0.6.0',
    date: '04.12.2026',
    title: 'Militär: Soldaten werden ausgebildet',
    points: [
      'Soldaten werden jetzt ausgebildet: Im Blatt einer Einheit bestellst du einfache oder ausgerüstete Soldaten, sie kommen einer nach dem anderen aus Kaserne, Schießhaus (früher Schießstand) und Stall. Die Gebäude haben begrenzte Plätze.',
      'Ausgerüstete Soldaten (mit Rüstung, Schwert, Bogen …) sind stärker und fallen seltener. Kein Unterhalt – aber nach einer Welle können Soldaten fallen. „Nachschub“ bestellt sie automatisch nach.',
      'Die Level einer Einheit heißen jetzt Drill und machen sie stärker.',
      'Neu: die Bürgerwehr. Bewohner kämpfen ohne Kosten mit, sammeln Kampferfahrung und werden verwundet statt getötet – fehlen dafür aber bei der Arbeit.',
      'Das Krankenhaus rettet Soldaten, die sonst fallen würden. Deine bisherigen Krieger stehen als ausgerüstete Soldaten bereit.',
    ],
  },
  {
    version: '0.5.0',
    date: '04.12.2026',
    title: 'Werkzeuge als einzelne Güter',
    points: [
      'Statt „Werkzeuge“ gibt es jetzt zwölf einzelne: Steinhammer, Steinaxt, Grabstock und Schaber von der neuen Werkbank (Steinzeit), Bronzemeißel, Sichel, Schere und Blasebalg aus der Gießerei, Säge, Spitzhacke, Zange & Amboss und Pflug aus der Zeugschmiede (Eisenzeit).',
      'Werkbank & Co. stellen eines nach dem anderen her. Wähle, was – oder lass die Automatik das Knappste machen; reicht der Vorrat, wartet sie.',
      'Glieder nutzen ihr Werkzeug ab (Steinwerkzeuge schon ab Level 4). Im Blatt wählst du: billig und oft ersetzen oder ein besseres, das länger hält und mehr leistet (z. B. Feld: Grabstock, Sichel +20 %, Pflug +40 %). Fehlt es, arbeitet das Glied stumpf mit 50 %.',
      'Dein alter Vorrat an Werkzeugen wurde auf die Werkzeuge deiner Epoche verteilt.',
    ],
  },
  {
    version: '0.4.7',
    date: '04.12.2026',
    title: 'Updates kommen schneller an',
    points: [
      'Die installierte App lädt neue Versionen jetzt selbst: Beim Öffnen kommt die Startseite zuerst aus dem Netz, und wenn du zur App zurückkehrst, sucht sie nach einem Update. Ist eines da, wird es geladen, sobald du die App das nächste Mal verlässt. Offline startet sie wie bisher.',
    ],
  },
  {
    version: '0.4.6',
    date: '04.12.2026',
    title: 'Prototyp: 3D-Karte',
    points: [
      'Neuer Knopf oben rechts (Karte): Dein Dorf als 3D-Karte mit drei Ringen – Kern, Stadt und Ring. Ein Finger verschiebt, zwei zoomen und drehen.',
      'Gebautes steht auf festen Plätzen, Gebäude antippen zeigt Name und Stufe. Oben links gibt es eine Vorschau je Zeitalter und unten eine Probe-Welle.',
      'Noch ein Prototyp: Die Karte zeigt nur, gespielt wird weiter im Skilltree.',
    ],
  },
  {
    version: '0.4.5',
    date: '04.12.2026',
    title: 'Pause gibt Bewohner frei',
    points: [
      'Stellst du ein Glied auf Pause, wechseln seine Bewohner automatisch auf freie Plätze anderswo. Selbst eingeteilte bleiben, wo sie sind; das Blatt sagt dann, dass sie gerade nichts tun.',
    ],
  },
  {
    version: '0.4.4',
    date: '03.12.2026',
    title: 'Gilden: Bewohner und Berufe',
    points: [
      'Neues Reich Gilden: Nimm im Wohnhaus Bewohner auf – der erste ist gratis, jeder weitere kostet Nahrung (später auch Stoff). Jedes Wohnhaus-Level gibt Platz für 5 mehr.',
      'Jedes Kettenglied hat je Stufe einen Arbeitsplatz. Ohne Bewohner arbeitet es nur mit 65 %. Bewohner werden automatisch eingeteilt – oder von dir, dann bleiben sie dort.',
      'Bewohner lernen durch Tun: Je länger sie einen Beruf ausüben, desto besser werden sie (auch offline). Jede Bewohnerkarte zeigt die Fähigkeiten je Beruf.',
      'Jeder Beruf hat eine Gilde mit Leveln und Talenten, die für alle Bewohner dieses Berufs gelten. Das Knotenblatt zeigt die Rechnung: Grundrate × Beruf × Bewohner.',
      'Verlorene Wellen verwunden Bewohner. Das neue Krankenhaus im Dorf heilt sie schneller.',
      'Alte Spielstände bekommen Bewohner für alle laufenden Glieder – nichts wird langsamer.',
    ],
  },
  {
    version: '0.4.3',
    date: '03.12.2026',
    title: 'Gegenstände, Schilf und Seile',
    points: [
      'Neu im Reich Rohstoffe: Schilf. Der Schilfsammler schneidet am Ufer, die Seilerei dreht daraus Seile. Das Sägewerk braucht ab Level 2 Seile, die Palisade ebenso; Tragekörbe werden aus Schilf geflochten.',
      'Neu: die Waffenkammer. Pfeilspitzen, Pfeile, Bögen, Rüstungen und Schwerter sind jetzt echte Güter mit eigener Kette und Lager (Zeughaus).',
      'Türme, Schießstand, Jäger, Truppen und Held bezahlen ihre Ausrüstung mit diesen Gegenständen statt mit Federn und Leder. Der Pfeilmacher braucht ab Stufe II Federn.',
      'Schwerter, Rüstungen und Bögen haben Sockel für Edelsteine – noch leer, Edelsteine kommen später.',
      '„Wird gebraucht für“ zeigt jetzt auch Rohstoffe, die erst ab Level 2 gebraucht werden (z. B. Steine und Seile für das Sägewerk).',
    ],
  },
  {
    version: '0.4.2',
    date: '03.12.2026',
    title: 'Aufklärung',
    points: [
      'Wie stark die nächste Welle ist, weißt du jetzt nicht mehr von selbst. Die Wellen-Tafel zeigt ohne Aufklärung keine Prognose.',
      'Neu im Reich Verteidigung: Aufklärung mit Spähtrupp, Kundschafter und Kriegsrat. Sie verraten nach und nach Anzahl, Leben, Schaden, Tempo, Rüstung, Boss, die übernächste Welle und zuletzt die Sieg-Prognose.',
      'Im Gegner-Blatt steht Unbekanntes als „???“ – antippen führt zum passenden Aufklärungs-Knoten. Deine eigene Stärke siehst du immer.',
    ],
  },
  {
    version: '0.4.1',
    date: '03.12.2026',
    title: 'Ketten, Wellen und Gegner',
    points: [
      'Je weiter hinten ein Glied in der Kette steht, desto teurer ist es: Das Sägewerk kostet etwa das Doppelte, das Plattenwerk mehr als das Dreifache. Sägewerk und Plattenwerk brauchen ab Level 2 zusätzlich Steine.',
      'Wellen starten nie mehr von selbst. Die Plünderer warten, bis du „Welle starten“ tippst. Die Wachglocke bleibt als Automatik zum Einschalten.',
      'Neu in der Wellen-Tafel: „Gegner“ zeigt Leben, Schaden, Tempo und Rüstung der nächsten Wellen, den nächsten Boss und deine eigene Stärke.',
      'Nahrung: keine Pfeile mehr zwischen Sammler, Jäger, Fischer und Feld – sie arbeiten unabhängig.',
      'Hinweise erscheinen über dem offenen Blatt und verdecken den Leveln-Knopf nicht mehr.',
      'Für die Bronzezeit reichen jetzt 20 Platten, das Holzlager fasst mehr.',
    ],
  },
  {
    version: '0.4.0',
    date: '03.12.2026',
    title: 'Nahrung und Tiere',
    points: [
      'Getreide, Mehl und Brot sind jetzt einfach Nahrung. Dein Spielstand wird umgerechnet, Mühle und Bäckerei werden erstattet.',
      'Neu in der Steinzeit: der Fischer. Felder liefern direkt Nahrung, die Windmühle gibt +10 % Nahrung.',
      'Neu ab der Bronzezeit: die Weide mit Schafen (Wolle → Stoff), Hühnern (Federn, Eier) sowie Schweinen und Kühen (Leder, Fleisch, Milch).',
      'Stoff, Leder und Federn werden für Pfeile, Rüstungen, Ausbildung und den Aufstieg in die Eisenzeit gebraucht.',
    ],
  },
  {
    version: '0.3.0',
    date: '03.12.2026',
    title: 'Startbildschirm',
    points: [
      'Neuer Startbildschirm: weiterspielen, neues Spiel, Spielstand laden, sichern oder löschen.',
      'Offline-Fortschritt wird erst beim Weiterspielen verrechnet.',
    ],
  },
  {
    version: '0.2.0',
    date: '03.12.2026',
    title: 'Umbau Phase 1 und neues Balancing',
    points: [
      'Level wirken multiplikativ, neue Kettenverhältnisse (1 Baum → 5 Stämme → 10 Bretter → 5 Platten).',
      'Auslastungsregler, „Benötigt“-Liste und „Wird gebraucht für“.',
      'Upgrades deutlich teurer; Level 4 und 5 brauchen zusätzliche Rohstoffe.',
      'Offline arbeitet das Dorf mit 20 % Leistung, jedes Zeitalter mehr.',
    ],
    newGame: true,
  },
];

export const appVersion = changelog[0].version;
