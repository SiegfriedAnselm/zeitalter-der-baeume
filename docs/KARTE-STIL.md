# Stil-Vorschlag für die 3D-Karte (Phase 6.5)

> Die Gebäude baut seit 22.12.2026 Claude; Qualität und Reihenfolge stehen in `docs/GEBAEUDE-BAU.md`. Diese Datei bleibt für Gelände, Licht und Quellen/Lizenzen gültig.

Stand: Runde 3, Phase 6.5 (Schritt 1b – realistischer Vorschlag nach Rückmeldung des Spielers).
Ziel: Ein **realistisches Bild** mit einem schönen 3D-Modell für jedes Gebäude und Objekt über alle 10 Epochen, mit **Tag, Dämmerung und Nacht nach der echten Uhrzeit** – flüssig auch auf schwachen Handys.

> **Hinweis zu den Richtungen A–C unten:** Die drei Low-Poly-Proben (*Jahresring-Diorama*, *Kartografen-Atlas*, *Aquarell-Märchen*) sind als **abgelöster Zwischenstand** dokumentiert. Übernommen wurden der Fluss-Fix (Normale nach oben, freies Flusstal) und die Messmethodik. Der aktuelle Vorschlag steht im neuen Abschnitt **[Realistisch (`?stil=real`)](#realistisch-stilreal)** ganz unten.

## Ausgangslage (heutiger Look)

Die bisherige Karte ist ein sauberer Funktions-Prototyp (`MeshLambertMaterial`, einheitliches Olivgrün `#7c9d4e`, spitze Einzelkegel-Tannen in sehr dunklem Grün, keine Anpassung an Hell-/Dunkelmodus). Bei der Bestandsaufnahme fiel außerdem auf, dass das bisherige Fluss-Band in `src/map3d/models.ts` eine umgekehrte Dreiecks-Ausrichtung hat (Normale nach unten) und dadurch von oben unsichtbar war – in den drei Stil-Proben ist der Fluss bereits korrigiert und voll sichtbar.

- **Heutige Leistung (gemessen mit `scripts/shots.ts`):** früh 39 Zeichenaufrufe (86k Dreiecke), spät 157 (103k), alles 230–234 (109k–115k).
- **Budget aus `UMBAU-PLAN.md`:** bei voller Karte höchstens +20 % Zeichenaufrufe gegenüber dem Ausgangswert (214 → max. ~256). Alle drei Vorschläge bleiben klar darunter und kommen **ohne externe Bild- oder 3D-Dateien** aus (0 KB Download, 100 % prozedural im Code).
- **Live-Proben im Dev-Server:** `karte.html?stil=diorama`, `karte.html?stil=atlas`, `karte.html?stil=aquarell` (ohne Parameter bleibt der bisherige Look Standard). Vergleichsfotos aus demselben Blickwinkel liegen unter `.tmp/karte-stil/`.

---

## Richtung A: „Jahresring-Diorama“ (`?stil=diorama`) *(abgelöst – Zwischenstand)*

**Idee:** Die Karte wirkt wie ein liebevoll von Hand gefertigtes Brettspiel-Diorama aus bemaltem Holz, Terrakotta und Filz – passend zum Titel *Zeitalter der Bäume* als konzentrische **Jahresring-Terrassen**. Der Kern liegt leicht erhöht (+0,6 m) wie eine Dorf-Kuppe, die Stadt eine Stufe tiefer, der äußere Ring senkt sich sanft zum eingeschnittenen Flussbett. Alles ist warm, haptisch und sofort als ruhige Miniatur-Welt lesbar.

- **Farbpalette (Hex):**
  - *Boden (Hell / Dunkel):* Kern `#9cb26b` / `#6d8250`, Stadt `#849e58` / `#597045`, Ring `#6e8b4e` / `#4a613c`, Jahresring-Kanten `#a3855d` / `#634d36`, Sandufer `#d8c39b` / `#7a6a52`
  - *Wasser:* `#458fa6` (Hell) / `#2b627a` (Dunkel), Uferschaum `#d9ecee` / `#6ea0b8`
  - *Straßen & Platz:* Lehm `#cbb184` → Pflaster `#b8afa0` (Hell), `#877052` → `#7d7468` (Dunkel)
  - *Wald:* 2-stufige Tannen `#3b6e42`, `#4e8249`, `#628c4a` gemischt mit runden Laubbäumen `#6e964b` und warmen Herbst-/Gold-Akzenten `#b88f46`
  - *Gebäude:* Kalkweiß `#f2e8d5`, Terrakotta `#c05a3e`, Ocker-Stroh `#d6ad58`, Zedernholz `#8c5a36`, Schiefer `#535d6b`
- **Licht und Himmel:**
  - *Hellmodus:* Warmes Nachmittags-Sonnenlicht (`#ffe9c4`) aus niedrigerem Winkel für plastische Diorama-Schatten + sanfte Himmelskuppel von Himmelblau `#9fc2d9` zu warmem Pergament `#ede3d2` (nahtlos zum hellen Spiel-UI `--bg: #e7e3db`).
  - *Dunkelmodus:* Gemütliche blaue Abenddämmerung (`#131929` → `#453b4a`), kühles Mondlicht (`#b8ccf0`) kombiniert mit einem warmen Lichtschein (`#ff9e3d`) über dem Dorfplatz und kleinen geerdeten Weglaternen.
- **Boden, Wasser, Wald:**
  - Flache Terrassen-Plattformen pro Ring (Gebäude stehen immer gerade) mit 3D-Jahresring-Einfassungen.
  - Eingeschnittenes Flussbett mit sandigem Uferhang, Uferschaum und animierter Lichtspur in der Flussmitte.
  - Mischwald aus gestuften Nadelbäumen und rundlichen Laubbäumen (`InstancedMesh`), Stümpfe bleiben beim Schrumpfen klar sichtbar.
- **Gebäude (ab Phase 6.6):** „Chunky“ Miniatur-Proportionen mit überstehenden Dächern, sichtbaren Holzbalken, kleinen Kisten, Fässern und Schornsteinen (wie hochwertige bemalte Spielfiguren). Klare Silhouetten, die selbst bei weitem Zoom sofort erkennbar sind.
- **Entwicklung über 10 Epochen:** Der Diorama-Rahmen trägt alle 10 Zeitalter ohne Stilbruch:
  - *E1–3 (Urzeit–Bronze):* Holz, Stroh, Lehm, Lagerfeuer, einfache Holzstege.
  - *E4–6 (Antike–Renaissance):* Kalkstein, Terrakotta-Ziegel, gepflasterte Straßen, Fachwerk, Marmor-Akzente.
  - *E7–8 (Industrie–Moderne):* Backstein, dunkles Eisen, Schienen, Rauchfahnen, Beton-Sockel.
  - *E9–10 (Zukunft–Magie):* Helle Keramik- & Solarglas-Module, danach goldene Runen-Einfassungen und violett leuchtende Ley-Kristalle wie eingelassene Edelsteine im Holzbrett.
- **Vorbilder:**
  - [Dorfromantik (Toukana Interactive)](https://toukana.com/dorfromantik) – warmes, ruhiges Landschafts-Diorama mit hoher Lesbarkeit
  - [Townscaper (Oskar Stålberg / Raw Fury)](https://rawfury.com/games/townscaper) – haptische Miniatur-Architektur und weiche Lichtstimmungen
  - [Bad North (Plausible Concept)](https://www.badnorth.com) – kompakte Diorama-Geometrie mit klaren Schatten auf kleinen Bildschirmen
  - [Three.js InstancedMesh](https://threejs.org/docs/#api/en/objects/InstancedMesh) & [HemisphereLight](https://threejs.org/docs/#api/en/lights/HemisphereLight)
- **Aufwand:** Mittel (Terrassen-Höhenfunktion für alle Objekte, 3D-Ringkanten, Mischwald-Instanzen). Sehr sauber wartbar für Phase 6.6.
- **Leistung auf dem Handy (gemessen):**
  - Probe: 77 Zeichenaufrufe, 113k Dreiecke
  - Schwerster Fall (`karte-alles`): **246 Zeichenaufrufe** (+7 % vs. heute 230; deutlich unter dem Limit), 126k Dreiecke. Sehr flüssig auch auf schwachen Geräten.

---

## Richtung B: „Kartografen-Atlas“ (`?stil=atlas`) *(abgelöst – Zwischenstand)*

**Idee:** Mutig und grundlegend anders als klassische grüne 3D-Aufbauspiele: Die Karte ist eine **lebendige 3D-Relief-Landkarte** auf feinem Bütten-Pergament mit gezeichneten **Kompass-Ringen, Grad-Strichen und Sektor-Linien**, kombiniert mit druckgrafischem 3-Stufen-Toon-Shading (`MeshToonMaterial`). Im Dunkelmodus verwandelt sie sich in einen edlen **Mitternachts-Atlas** aus dunklem Schiefer mit vergoldeten Messing-Ringen und warmem Kerzenlicht – direkt verwandt mit der `Cinzel`-Typografie und den Pergamentfarben des restlichen Spiels.

- **Farbpalette (Hex):**
  - *Boden (Hell / Dunkel):* Pergament-Ringe `#d6ceb2` / `#c8c4a2` / `#b9bd99` (Hell) bzw. Schiefer-Atlas `#454336` / `#3a3e34` / `#333831` (Dunkel), Kompass-Tusche `#544634` (Hell) / Antikes Gold `#e8bc5c` (Dunkel)
  - *Wasser:* Preußisch-Blau `#527d91` (Hell) / tiefes Tinten-Petrol `#2b576b` (Dunkel), gerahmt von Tusche- bzw. Gold-Uferlinien (`#5c4f3d` / `#d9aa4c`)
  - *Straßen:* Gezeichnete Sepia-Pfade `#b39a72` → `#b5aa94` (Hell), `#5e503b` → `#6b604b` (Dunkel)
  - *Wald:* Gedämpftes Kupferstich-Grün `#546e4c`, `#6a8259`, `#455e43` (Hell), `#3d5942`, `#4d6b4c` (Dunkel) mit dunklen Tusche-Stämmen
  - *Gebäude-Akzente:* Kräftiges Zinnoberrot `#b84435`, Ocker-Gold `#d49a35`, Schieferblau `#475b6e`, Kalk-Elfenbein `#f4ecdc` – heben sich wie handkolorierte Miniaturen vom ruhigen Pergament ab.
- **Licht und Himmel:**
  - *Hellmodus:* Klares Atelier-Tageslicht über Bütten-Elfenbein (`#eae2d1`), gestufte Cel-Schatten (4-Stufen-Gradient-Textur, `NearestFilter`) ohne matschiges Schwarz.
  - *Dunkelmodus:* Mitternachts-Kartentisch (`#181715`), warmes Lampenlicht (`#f7ddb0`) von oben links + goldenes Kerzenglühen im Kern.
- **Boden, Wasser, Wald:**
  - Prozedurale 1024×1024-Canvas-Textur auf der Spielscheibe (0 KB Asset, 1 Zeichenaufruf) mit feinem Papierkorn, Kompassrose am Hauptplatz, Doppelringen bei 26/58/112 m und 5°-Einteilung.
  - Außenhügel als gestufte Relief-Terrassen (Höhenlinien-Effekt).
  - Grafisch gerahmter Aquarell-Fluss und schlanke Zypressen-/Tannen-Silhouetten mit harten Lichtkanten.
- **Gebäude (ab Phase 6.6):** Starke, klar umrissene Silhouetten mit kräftigen Dachfarben (wie historische Merian-Stadtpläne oder *Monument Valley*). Durch das Toon-Shading wirken selbst sehr sparsame Low-Poly-Gebäude bewusst stilisiert statt „einfach“.
- **Entwicklung über 10 Epochen:** Der Atlas selbst kann visuell mitreifen:
  - *E1–3:* Archaische Handzeichnung in Sepia und Ocker.
  - *E4–6:* Kolorierter Renaissance-Kupferstich mit roten Dächern und feinen Pflasterachsen.
  - *E7–8:* Technische Karten-Ästhetik (stählerne Linien, Gleis-Signatur, Industrie-Grau gegen Gold).
  - *E9–10:* Futuristische Blaupausen-/Sternenkarten-Anmutung und leuchtende gold-violette Ley-Geometrie auf dem Kompassnetz. *(Einziges Risiko: In Epoche 8–9 wirkt Pergament bewusst historisierend-abstrakt statt „modern“.)*
- **Vorbilder:**
  - [Monument Valley (ustwo games)](https://www.monumentvalleygame.com) – grafische Flächenwirkung und klare Farb-Hierarchie
  - [Cartographers (Thunderworks Games)](https://thunderworksgames.com) – handgezeichnete Kartografie-Ästhetik
  - [Three.js MeshToonMaterial & Beispiele](https://threejs.org/examples/?q=toon) – gestuftes Cel-Shading ohne Nachbearbeitungs-Shader
- **Aufwand:** Niedrig bis mittel (Boden-Canvas einmalig beim Start gezeichnet, `MeshToonMaterial` ab Werk in three.js).
- **Leistung auf dem Handy (gemessen):**
  - Probe: 70 Zeichenaufrufe, 91k Dreiecke
  - Schwerster Fall (`karte-alles`): **239 Zeichenaufrufe** (+4 % vs. heute 230), **107k Dreiecke** (sogar weniger Dreiecke als heute!). Schnellste und leichtgewichtigste Variante.

---

## Richtung C: „Aquarell-Märchen“ (`?stil=aquarell`) *(abgelöst – Zwischenstand)*

**Idee:** Eine luftige, poetische Bilderbuch-Welt inspiriert von *Tiny Glade* und Studio-Ghibli-Landschaften: weiche, sanft gerundete Hügel, bauschige Wolken-Baumkronen mit zarten Blüten-Akzenten, kristallklares türkises Wasser und ein malerischer **Warm-Kalt-Farbkontrast** – goldene Sonne gegen leuchtend kühl-blaue Schatten. Im Dunkelmodus wird daraus eine verträumte Sternen-Dämmerung in Samt-Indigo und Rosen-Violett.

- **Farbpalette (Hex):**
  - *Boden (Hell / Dunkel):* Frühlings-Wiese `#9ec96b` → `#86b868` → `#6ea65e` (Hell) / sattes Nachtgrün `#5e8758` → `#3e634c` (Dunkel), Sandufer `#ebdbb5` / `#736761`, ferne Berge in Luftperspektive `#8994ab` / `#4c5273`
  - *Wasser:* Kristall-Türkis `#3eb3cc` mit heller Mitte `#80e0ed` und weißem Schaum `#e0faf7` (Hell); tiefes Saphir-Türkis `#317ca3` / `#67b3d9` (Dunkel)
  - *Straßen:* Warmes Kies-Creme `#e3d1ae` → `#d9d2c5` (Hell), `#8f7c66` → `#8a8382` (Dunkel)
  - *Wald:* Weiche runde Wolken-Kronen in Smaragd `#47995e`, Sonnengrün `#7ab857`, Waldgrün `#3b8558` und vereinzelten Aprikosen-/Blütenbäumen `#e8a47c`
  - *Gebäude:* Luftiges Creme `#faf3e6`, Korallen-Terrakotta `#d9634c`, Honigholz `#a36c3e`, Blaugrau `#5a708c`, leuchtendes Gold `#f2be42`
- **Licht und Himmel:**
  - *Hellmodus:* Prozedurale Himmelskuppel von Azurblau `#5fa4d4` über Hellblau `#a8d6ea` zu warmem Pfirsich-Horizont `#f5e5cc`; `FogExp2` taucht ferne Hügel weich in Dunst. Goldene Sonne (`#ffe1a8`) + kühles Himmelblau-Hemisphere (`#bde0ff` / `#6a7aa6`) färben Schatten malerisch blau.
  - *Dunkelmodus:* Sternen-Dämmerung (`#141a36` → `#342f59` → `#784c60`), silberblaues Mondlicht (`#c4d4ff`) + warmes Laternen-Glühen (`#ffb547`).
- **Boden, Wasser, Wald:**
  - Glatt schattiertes (`flatShading: false`), sanft wogendes Gelände mit sonnigen Wiesenflecken.
  - Leuchtend türkiser Fluss im weich abfallenden Sandbett.
  - Bauschige Doppel-Kugel-Kronen (`SphereGeometry` als `InstancedMesh`) statt spitzer Kegel – völlig eigene, organische Baum-Silhouette.
- **Gebäude (ab Phase 6.6):** Freundlich-verspielte Formen mit weichen Dächern, Blumen-/Ranken-Akzenten, bunten Wimpeln und warm leuchtenden Fenstern am Abend.
- **Entwicklung über 10 Epochen:**
  - *E1–3:* Sonnenlichtung im Märchenwald.
  - *E4–6:* Malerische Fachwerk- und Ziegelstadt am türkisen Fluss.
  - *E7–8:* Atmosphärischer Steampunk-/Industrie-Kontrast (warmer Dampf gegen kühle Luftperspektive).
  - *E9–10:* Strahlender **Solarpunk** (Weiß, Glas, Grün) und zauberhafte **Feen- & Kristall-Magie** – Epoche 9 und 10 glänzen in diesem Stil besonders stark.
- **Vorbilder:**
  - [Tiny Glade (Pounce Light)](https://pouncelight.games/tiny-glade) – weiches Licht, warme Farben und märchenhafte Ruhe
  - [The Battle of Polytopia (Midjiwan)](https://polytopia.com) – klare Lesbarkeit durch leuchtende, freundliche Farbcodierung auf dem Handy
  - [Three.js FogExp2](https://threejs.org/docs/#api/en/scenes/FogExp2) – weiche Luftperspektive ohne Nachbearbeitungs-Kosten
- **Aufwand:** Mittel (Himmelskuppel, glatte Gelände- und Baum-Geometrien, feine Lichtabstimmung für Hell/Dunkel).
- **Leistung auf dem Handy (gemessen):**
  - Probe: 70 Zeichenaufrufe, 179k Dreiecke
  - Schwerster Fall (`karte-alles`): **236 Zeichenaufrufe** (+3 % vs. heute 230), 182k Dreiecke (durch runde Doppel-Kronen etwa +65 % mehr Dreiecke als heute; auf ganz alten Einsteiger-Handys im Sparmodus leicht auf einfachere Kronen reduzierbar).

---

## Vergleich auf einen Blick

| Merkmal | A: Jahresring-Diorama | B: Kartografen-Atlas | C: Aquarell-Märchen |
|---|---|---|---|
| **Wiedererkennung** | Hoch (Jahresring-Terrassen, Brettspiel-Haptik) | Sehr hoch (einzigartiger Relief- & Gold-Atlas) | Hoch (Ghibli-/Märchen-Stimmung, Wolken-Bäume) |
| **Passung zum Spiel-UI** | Sehr gut (warmes Pergament & Holz) | Perfekt (1:1 zu `Cinzel` & Pergament/Schiefer) | Gut (frischer, luftiger Kontrast) |
| **10 Epochen (Urzeit–Magie)** | Trägt alle 10 Epochen mühelos | Mutig-abstrakt in E7–9, grandios in E1–6 & E10 | Sehr stark in E1–6 & E9–10, weich in E7–8 |
| **Lesbarkeit bei 120 Gebäuden** | Sehr ruhig und aufgeräumt | Sehr hoch (kräftige Gebäude auf ruhigem Grund) | Gut (bei vielen Farben etwas lebhafter) |
| **Zeichenaufrufe (`alles`)** | 246 (+7 %) | 239 (+4 %) | 236 (+3 %) |
| **Dreiecke (`alles`)** | 126k | 107k (am leichtesten) | 182k |
| **Aufwand (6.5 + 6.6)** | Mittel | Niedrig–Mittel | Mittel |

---

## Empfehlung *(Zwischenstand A–C – abgelöst)*

**Empfehlung: Richtung A („Jahresring-Diorama“) – wahlweise veredelt mit einer Spur von B (feine Ring- & Kompass-Markierungen auf dem Platz/Boden) und dem kühlen Schatten-Fill aus C.**

**Begründung:**
1. **Passt inhaltlich und visuell zum Spieltitel:** Die sanft gestuften Jahresring-Terrassen (Kern → Stadt → Ring) machen den radialen Aufbau des Spiels nicht nur sichtbar, sondern fühlbar – die Karte wird zum hölzernen Gegenstück der radialen Skillbäume.
2. **Trägt alle 10 Epochen ohne Bruch:** Ob Urzeit-Zelt, mittelalterliche Steinmauer, Eisenbahn oder Fusionsreaktor – auf einem warmen Miniatur-Diorama wirken alle Zeitalter aus einem Guss.
3. **Maximale Ruhe auf 360 px:** Wenn im späten Spiel über 120 Gebäude, 3 Mauerringe und Türme stehen, bleiben die gedämpft-warmen Naturtöne und klaren Schatten auf dem kleinen Handy-Display angenehm ruhig.
4. **Sparsam auf schwacher Hardware:** Nur +7 % Zeichenaufrufe und +15 % Dreiecke gegenüber heute, null externe Assets.

**Mutige Alternative:** Falls sich die Karte noch stärker von anderen Aufbauspielen abheben soll, ist **Richtung B („Kartografen-Atlas“)** ein echter Hingucker – besonders der **Mitternachts-Atlas** mit goldenen Kompass-Ringen im Dunkelmodus ist absolut einzigartig und sogar am leichtgewichtigsten auf dem Handy. **Richtung C („Aquarell-Märchen“)** ist die richtige Wahl, wenn der Fokus maximal auf freundlicher, leuchtender Bilderbuch-Wärme liegt.

---

## Quellen & Vorbilder

- Toukana Interactive – *Dorfromantik*: https://toukana.com/dorfromantik
- Oskar Stålberg / Raw Fury – *Townscaper*: https://rawfury.com/games/townscaper
- Plausible Concept / Raw Fury – *Bad North*: https://www.badnorth.com
- Pounce Light – *Tiny Glade*: https://pouncelight.games/tiny-glade
- ustwo games – *Monument Valley*: https://www.monumentvalleygame.com
- Midjiwan – *The Battle of Polytopia*: https://polytopia.com
- Thunderworks Games – *Cartographers*: https://thunderworksgames.com
- Three.js Dokumentation & Beispiele (`InstancedMesh`, `HemisphereLight`, `MeshToonMaterial`, `FogExp2`): https://threejs.org/docs/ und https://threejs.org/examples/
- Keine fremden Modelle oder Texturen eingebunden (0 KB externe Assets; alle Formen, Texturen und Farbverläufe entstehen prozedural im Code).

---

# Realistisch (`?stil=real`)

Stand: Phase 6.5, Schritt 1b. Ziel ist der Abschied von Würfeln und Dreiecken hin zu einer **realistischen, lebendigen 3D-Welt** mit echten 3D-Modellen je Gebäude, PBR-Landschaft und echtem Tag-/Dämmerungs-/Nacht-Wechsel nach Uhrzeit – weiterhin flüssig auf einem 360-px-Handy.

## 1. Technik für Realismus im Browser (Three.js 0.170, WebGL auf dem Handy)

Ein realistisches Bild auf Mobilgeräten entsteht nicht durch Millionen Polygone, sondern durch **physikalisch plausibles Licht, echte Oberflächen-Texturen (PBR) und saubere GPU-Techniken**:

- **PBR-Materialien & Tonemapping:** `MeshStandardMaterial` mit kalibrierter Rauheit (`roughness`) und Metallizität (`metalness`) unter `ACESFilmicToneMapping`. Wichtig aus der Praxis unserer Probe: Viele konvertierte FBX/glTF-Modelle liefern falsche Default-Werte (`metalness: 0.4`, wodurch Holz und Putz plastikartig glänzen) – ein zentraler Material-Normalisierer beim Laden behebt das automatisch.
- **Umgebungslicht (HDRI vs. dynamisches PMREM):** Statt einer schweren statischen 4K-HDRI (die außerdem nicht zur wechselnden Tageszeit passt) rendert `PMREMGenerator.fromScene(...)` den physikalischen Himmel (`Sky` bzw. Nachthimmel) einmalig für die aktuelle Uhrzeit in eine kompakte Umgebungs-CubeMap (`scene.environment`). Ergebnis: echte Himmelsreflexionen auf Wasser, Ziegeldächern, Metall und Glas bei **0 KB Download** – und automatisch synchron mit Tag, Dämmerung und Nacht. Für sehr schwache Handys (Sparmodus) greift stattdessen ein abgestimmtes `HemisphereLight`.
- **Gelände mit Textur-Mischung (PBR-Splatting):** Statt einer riesigen 8K-Bodenkarte mischt ein kleiner Fragment-Shader (`onBeforeCompile` auf `MeshStandardMaterial`) drei kachelbare 512×512-PBR-Textursets (**Gras, Erde/Ufer, Fels** mit Diffuse, Normal und Roughness) über Vertex-Gewichte (`aSplat`) und **Dual-Scale Anti-Tiling** (Mischung aus feiner und gedrehter grober UV-Skala, damit aus der Vogelperspektive kein Kachelmuster entsteht). Das gesamte 700×700-m-Gelände inklusive eingeschnittenem Flusstal (Fluss-Fix erhalten) und Ostbergen kostet damit **genau 1 Zeichenaufruf**.
- **Wasser:** Three.js' eingebautes `Water`-Addon rendert die gesamte Szene pro Bild ein zweites Mal als Spiegeltextur und verdoppelt die Zeichenaufrufe – zu schwer für schwache Handys. Besser: eine nach oben gerichtete Flussfläche im ausgehobenen Flussbett mit animierter Multi-Oktaven-Normal-Map (fBm), niedriger Rauheit (`0.14`) und `PMREM`-Himmelsspiegelung. Kostet **1 Zeichenaufruf** und spiegelt am Abend das goldene Sonnenlicht und nachts den Mond.
- **Bäume & Vegetation (`InstancedMesh` + LOD):** Echte 3D-Bäume und Baumstümpfe werden als `THREE.InstancedMesh` gerendert – Hunderte Bäume kosten zusammen nur ~6 Zeichenaufrufe. Für das weite Umland (ab ~160 m) greift ein **2-stufiges LOD** (nahe Bäume als detaillierte 3D-Modelle, ferne Hügelbäume als leichte Instanzen), was die Dreieckszahl um rund 60 % senkt. Für noch realistischere Bäume mit Astwerk und Laubkarten im Endausbau bietet sich zusätzlich das Open-Source-Werkzeug [`ez-tree`](https://github.com/dgreenheck/ez-tree) (MIT-Lizenz, glTF-Export) an.
- **Schatten & Nebel:** Eine einzelne Schatten-Lichtquelle (Sonne am Tag/Dämmerung, Mond bei Nacht) mit `PCFSoftShadowMap` (`2048×2048` normal, `512×512` im Sparmodus). Linearer Distanznebel (`THREE.Fog` ab 165 m) hält Dorf, Fluss und Wald gestochen scharf und taucht erst die fernen Hügel in Luftperspektive.
- **Tag- und Nacht-Zyklus (0–24 h) & Nachtbeleuchtung:**
  - Die Karte nimmt eine Uhrzeit `0–24` entgegen (Standard: echte Geräteuhr; in der Probe über `&zeit=12`, `&zeit=19`, `&zeit=23` testbar).
  - **Tag (12 Uhr):** Three.js `Sky`-Shader (Rayleigh/Mie-Streuung), steile warme Sonne, frische Schatten, helle UI-Knöpfe.
  - **Dämmerung (19 Uhr):** Flach stehende gold-orange Sonne im Nordwesten, lange dramatische Schatten, rötlich-warmer Horizont, Reflexionen auf dem Fluss; Fenster und Laternen schalten sanft zu.
  - **Nacht (23 Uhr):** Sternenhimmel + Mondscheibe, kühles silberblaues Mondlicht (damit Konturen auf 360 px lesbar bleiben), warm-goldene **emissive Fenster** an jedem Gebäude, flackerndes Lagerfeuer, Weglaternen (`InstancedMesh`) und wenige gezielte warme `PointLight`-Lichtinseln im Kern und an den Stadtachsen (im Sparmodus auf 1 Kern-Licht reduziert).
- **Modell-Kompression & Nachladen (ab Phase 6.5 Schritt 2):**
  - Geometrie: **Meshopt** (`EXT_meshopt_compression` via `gltf-transform`) statt oder neben Draco – dekodiert auf Handy-CPUs deutlich schneller (~30 KB Decoder in Three.js enthalten).
  - Texturen: **KTX2 / Basis Universal** (`KTX2Loader`, in Three.js 0.170 enthalten) – bleibt im GPU-RAM komprimiert (ASTC/ETC2) und verhindert Abstürze auf Handys mit wenig VRAM.
  - **Nachladen je Epoche:** Nur Grundlage + Epoche 1–2 liegen im Grundpaket (Ziel ≤ 15 MB); Epochen 3–10 werden erst beim Erreichen nachgeladen und vom Service Worker offline zwischengespeichert.

### Vorbilder & technische Quellen
- Three.js Offizielle Beispiele (`Sky`, `GLTFLoader`, `PMREMGenerator`, `KTX2Loader`, `MeshoptDecoder`): https://threejs.org/examples/
- Three.js Performance & Mobile WebGL (DPR-Cap, Instancing, KTX2/Meshopt): https://threejsresources.com/ und https://gltf-transform.dev/
- `ez-tree` (realistische prozedurale 3D-Bäume für Three.js, MIT-Lizenz, GLB-Export): https://github.com/dgreenheck/ez-tree und https://eztree.dev/
- Poly Haven Public API & CC0-Lizenz: https://polyhaven.com/license und https://api.polyhaven.com/
- ambientCG CC0 PBR-Bibliothek: https://ambientcg.com/

---

## 2. Vergleich der Modell-Quellen für alle 10 Epochen (`docs/KARTE.md`)

Unser Bebauungsplan umfasst **230 Plätze** (davon ~212 Gebäude/Zonen über **10 sehr verschiedene Epochen**: von Lagerfeuer, Gerberei, Rennofen und Wasserrad über Fachwerk, Buchdruck und Dampf-Walzwerk bis zu Raffinerie, Chipfabrik, Fusionsreaktor, Weltraumlift, Runenwerkstatt und Magierturm). Keine einzelne freie Sammlung deckt alle 10 Epochen ab.

| Quelle / Weg | Lizenz (Web + spätere App) | Kosten | Realismus & Qualität | Abdeckung E1–10 | Einheitlicher Look | Dateigröße / Handy-Tauglichkeit |
|---|---|---|---|---|---|---|
| **Poly Haven** (Texturen, HDRIs, Props) | **CC0** (voll frei, keine Namensnennung) | **0 €** | **Sehr hoch** (echte Fotogrammetrie-PBR) | Texturen: 100 %; Gebäude: **< 5 %** (kaum ganze Häuser) | Sehr gut als Boden/Material-Basis | Texturen nach 512px-Resize top (~50–150 KB); **3D-Bäume unbrauchbar roh** (`fir_tree_01.bin` = **467 MB**, `pine_tree_01.bin` = **926 MB**!) |
| **ambientCG** (PBR-Texturen) | **CC0** (voll frei) | **0 €** | **Sehr hoch** (PBR-Materialien) | Texturen: 100 %; Gebäude: 0 % | Sehr gut für Gelände, Mauern, Straßen | Sehr gut nach Skalierung / KTX2 |
| **Quaternius** (Medieval Village, Fantasy RTS, Nature, Sci-Fi) | **CC0** (voll frei) | **0 €** | **Mittel** (detaillierte stilisierte 3D-Gebäude mit Fachwerk/Ziegeln/Fenstern, aber nicht fotorealistisch) | **~35–45 %** (gut in E2–E5 & Teile E9; Lücken in Urzeit, Antike, E7–E8 Industrie, E10 Magie) | Gut innerhalb eines Packs, Stilbruch zwischen Medieval & Sci-Fi | **Sehr gut** (100–550 KB/GLB, ~4k–8k Dreiecke, mit Meshopt < 100 KB) |
| **Kenney** (Fantasy Town, Castle, City, Space) | **CC0** (voll frei) | **0 €** | Niedrig–Mittel (modular, sehr sauber, aber klar stilisiert/Spielzeug-Look) | ~40 % | Sehr einheitlich, aber nicht „realistisch“ | Hervorragend (sehr leicht) |
| **Sketchfab** (einzelne CC0 / CC-BY Modelle) | **CC0** frei; **CC-BY 4.0** kommerziell nur mit Credits-Liste (Vorsicht: **CC-BY-NC** verboten!) | **0 €** | Sehr schwankend (von Kino-Qualität bis unbrauchbar) | Theoretisch ~70 % zusammensuchbar | **Schlecht** (Flickenteppich aus 50 Autoren, Maßstäbe & Texturstile passen nicht zusammen) | Oft riesig (5–50 MB/Modell), hoher Nachbearbeitungsaufwand in Blender |
| **KI-3D-Generatoren (Cloud: Meshy Pro, Tripo Pro, Hyper3D Rodin)** | Bezahlte Tarife: **volle kommerzielle Eigentumsrechte**, privat, keine Namensnennung (ideal für Web + App!). *(Free-Tarife: CC-BY oder nicht-kommerziell!)* | **~20 $/Monat** (Meshy Pro / Tripo Pro) bzw. **~30 $/Monat** (Rodin Creator); 1–2 Monate reichen für viele Epochen | **Hoch bis sehr hoch** (realistische Silhouetten + PBR-Albedos/Normals; mit festem Stil-Prompt + Image-to-3D sehr stimmig) | **100 %** (jedes noch so spezielle Gebäude aus E1–E10 gezielt erzeugbar!) | **Sehr hoch**, wenn alle Gebäude nach demselben Stil-Leitfaden & Licht-Prompt erzeugt werden | Roh oft 5–15 MB / 50k Tris → nach automatischer **`gltf-transform`-Pipeline** (Decimate + Meshopt + KTX2 512px) **~150–350 KB/Gebäude**! |
| **KI-3D lokal (Open Source: Microsoft TRELLIS / Hunyuan3D 2.0)** | **TRELLIS:** MIT-Lizenz (frei, aber Python-Abhängigkeiten wie `nvdiffrast` prüfen). **Hunyuan3D:** Custom Community License mit Nutzer-/Regional-Klauseln (EU-Prüfung nötig). | **0 €** (aber NVIDIA GPU mit **16–24 GB VRAM** oder Cloud-GPU-Miete nötig) | Hoch (nahe an Meshy/Tripo) | **100 %** | Sehr hoch (per Image-to-3D-Referenz) | Wie Cloud-KI nach `gltf-transform` |
| **Kauf-Pakete (Fab / Unreal, Unity Asset Store, CGTrader, Synty, KitBash3D)** | **Achtung Web-Risiko!** Fast alle Store-EULAs verbieten, dass Roh-Assets (`.glb`/Texturen) aus einem Web-Spiel direkt aus dem Netzwerk-Tab ladbar sind („no raw asset redistribution“). Unity Asset Store zudem grundsätzlich an Unity gebunden. | **~30–150 € je Epoche**, für alle 10 Epochen leicht **300–1.000+ €** | Sehr hoch (KitBash3D, Fab) bis stilisiert (Synty) | ~70–85 % über viele Einzelkäufe | Mittel (verschiedene Studios für Antike, Industrie, Sci-Fi, Magie) | KitBash3D/Fab-Modelle sind oft Film-/Desktop-Assets (zu viele Polygone & 4K-Texturen → aufwendiges Reduzieren nötig) |

### Klare Empfehlung für *Zeitalter der Bäume* (Misch-Strategie)

1. **Landschaft, Boden, Mauern, Straßen & Natur-Basis → Kostenlos & CC0 (`0 €`):**
   - **Poly Haven & ambientCG (CC0)** für alle nahtlosen PBR-Gelände-, Pflaster-, Stein-, Holz- und Feld-Texturen (auf 512×512 skaliert / KTX2-komprimiert).
   - **Optimierte CC0-Bäume / `ez-tree` (MIT)** als instanzierte Bäume mit 2-stufigem LOD.
2. **Gebäude aller 10 Epochen → Gezielte KI-3D-Pipeline (Empfehlung) ODER CC0-Basis + KI-Lückenfüller:**
   - **Option 1 (Beste Realismus- & Einheitlichkeits-Lösung, ~20–40 € gesamt):** Der Spieler bucht bei Bedarf für 1–2 Monate **Meshy Pro (~20 $/Monat)** oder **Tripo Pro (~20 $/Monat)** (alternativ **Hyper3D Rodin Creator ~30 $/Monat**). Alle Gebäude von Epoche 1 bis 10 entstehen aus einem Guss (einheitliche realistische Architektur-Sprache, sauber auf 3.000–6.000 Dreiecke + Meshopt + KTX2 optimiert, ~200 KB/Gebäude). Rechtlich am saubersten für Web **und** spätere App (volles Eigentum, kein Store-EULA-Problem beim Web-Download!).
   - **Option 2 (Komplett kostenlos, 0 €):** Wir starten für Epoche 1–4 mit **Quaternius CC0** (wie in dieser Probe, veredelt durch Poly-Haven-PBR-Texturen & echtes Tag/Nacht-Licht) und ergänzen fehlende Gebäude aus **Sketchfab CC0** / eigenen PBR-Kompositionen. Vorteil: 0 €, sofort baubar; Nachteil: Look bleibt eher „detailliert-stilisiert“ als fotorealistisch, und ab Epoche 7–10 wird die Suche nach passenden CC0-Gebäuden mühsam.
   - **Von Kauf-Paketen (Unity/Fab/KitBash3D)** raten wir für dieses Web-Spiel wegen der hohen Gesamtkosten über 10 Epochen **und** der Web-Extraktions-Klauseln in den Store-Lizenzen ab.

---

## 3. Live-Probe `?stil=real` (Messwerte & Fotos)

- **Aufruf im Dev-Server:** `karte.html?stil=real` (nutzt automatisch die echte Uhrzeit) oder gezielt:
  - Tag (12 Uhr): `karte.html?stil=real&zeit=12&spar=0` (Sparmodus: `&spar=1`)
  - Dämmerung (19 Uhr): `karte.html?stil=real&zeit=19&spar=0` (Sparmodus: `&spar=1`)
  - Nacht (23 Uhr): `karte.html?stil=real&zeit=23&spar=0` (Sparmodus: `&spar=1`)
- **Vergleichsfotos** (exakt derselbe Spielstand und Blickwinkel wie A–C) unter `.tmp/karte-real/`:
  - `real-tag.png`, `real-daemmerung.png`, `real-nacht.png`
  - `real-tag-spar.png`, `real-daemmerung-spar.png`, `real-nacht-spar.png`

### Gemessene Leistung & Ladegröße

| Szenario | Modus | Zeichenaufrufe | Dreiecke | Ladegröße (unoptimierte GLB + 512px JPG) |
|---|---|---|---|---|
| **Heutiger Look** (Probe / Alles) | Standard | 70 / 230 | 95k / 115k | 0,00 MB |
| **Realistisch – Tag (12 Uhr)** | Normal (`spar=0`) | **71** | 851k | **4,79 MB** |
| **Realistisch – Dämmerung (19 Uhr)** | Normal (`spar=0`) | **71** | 836k | **4,79 MB** |
| **Realistisch – Nacht (23 Uhr)** | Normal (`spar=0`) | **72** | 824k | **4,79 MB** |
| **Realistisch – Tag (12 Uhr)** | Sparmodus (`spar=1`) | **71** | 609k | **4,79 MB** |
| **Realistisch – Dämmerung (19 Uhr)** | Sparmodus (`spar=1`) | **71** | 602k | **4,79 MB** |
| **Realistisch – Nacht (23 Uhr)** | Sparmodus (`spar=1`) | **72** | 596k | **4,79 MB** |
| **Schwerster Fall (`Alles`, Epoche 10)** | Normal (`spar=0`) | **113** *(−51 % vs. heute!)* | 1,26 Mio | **4,79 MB** |
| **Schwerster Fall (`Alles`, Epoche 10)** | Sparmodus (`spar=1`) | **116** *(−50 % vs. heute!)* | 541k | **4,79 MB** |

*Einordnung:* Durch Material-Teilung, `mergeStatic` (mit UV-Erhalt) und `InstancedMesh` für alle Bäume halbiert `?stil=real` die Zeichenaufrufe im Schwerstfall sogar gegenüber dem heutigen Low-Poly-Prototyp (113 statt 230). Die unkomprimierte Ladegröße dieser Probe (9 Gebäude/Objekte + 2 Baumarten + Baumstumpf + 4 komplette PBR-Boden-Textursets) liegt bei **4,79 MB** – mit Meshopt + KTX2 im späteren Bau schrumpft das gleiche Paket auf ca. **1,4–1,8 MB** (weit unter dem 15-MB-Limit). Die Dreieckszahl im Normalmodus (851k) kommt primär von den detaillierten CC0-Bäumen im Wald; im eigentlichen Bau senkt Meshopt-Simplifizierung der Baumkronen diesen Wert leicht auf ~250k–350k.

---

## 4. Verwendete Dateien, Quellen & Lizenzen der Probe (`public/models/real/`)

Alle eingebundenen Dateien stehen unter **CC0 1.0 Universal (Public Domain)** – kostenlos, ohne Namensnennungspflicht, ausdrücklich für kommerzielle Web- und App-Spiele erlaubt.

| Datei unter `public/models/real/` | Ursprung / Asset | Quelle | Lizenz |
|---|---|---|---|
| `hall.glb` (458 KB) | `Inn` (Medieval Village Pack) | [Quaternius](https://quaternius.com/packs/medievalvillage.html) | CC0 1.0 |
| `house.glb` (401 KB) | `House_1` (Medieval Village Pack) | [Quaternius](https://quaternius.com/packs/medievalvillage.html) | CC0 1.0 |
| `house2.glb` (498 KB) | `House_2` (Medieval Village Pack) | [Quaternius](https://quaternius.com/packs/medievalvillage.html) | CC0 1.0 |
| `workshop.glb` (655 KB) | `Blacksmith` (Medieval Village Pack) | [Quaternius](https://quaternius.com/packs/medievalvillage.html) | CC0 1.0 |
| `sawmill.glb` (302 KB) | `Sawmill` (Medieval Village Pack) | [Quaternius](https://quaternius.com/packs/medievalvillage.html) | CC0 1.0 |
| `stable.glb` (434 KB) | `Stable` (Medieval Village Pack) | [Quaternius](https://quaternius.com/packs/medievalvillage.html) | CC0 1.0 |
| `mill.glb` (562 KB) | `Mill` (Medieval Village Pack) | [Quaternius](https://quaternius.com/packs/medievalvillage.html) | CC0 1.0 |
| `campfire.glb` (49 KB) | `Bonfire_Lit` (Medieval Village Pack) | [Quaternius](https://quaternius.com/packs/medievalvillage.html) | CC0 1.0 |
| `store.glb` (250 KB) | `Storage_FirstAge_Level2` (Ultimate Fantasy RTS) | [Quaternius](https://quaternius.com/packs/ultimatefantasyrts.html) | CC0 1.0 |
| `pine.glb` (104 KB) | `PineTree_1` (Nature Pack) | [Quaternius](https://quaternius.com/packs/ultimatenature.html) | CC0 1.0 |
| `oak.glb` (155 KB) | `CommonTree_1` (Nature Pack) | [Quaternius](https://quaternius.com/packs/ultimatenature.html) | CC0 1.0 |
| `stump.glb` (16 KB) | `TreeStump` (Nature Pack) | [Quaternius](https://quaternius.com/packs/ultimatenature.html) | CC0 1.0 |
| `tex/grass_{diff,nor,rough}.jpg` (361 KB ges.) | `leafy_grass` (auf 512×512 skaliert) | [Poly Haven](https://polyhaven.com/a/leafy_grass) | CC0 1.0 |
| `tex/dirt_{diff,nor,rough}.jpg` (257 KB ges.) | `dirt_floor` (auf 512×512 skaliert) | [Poly Haven](https://polyhaven.com/a/dirt_floor) | CC0 1.0 |
| `tex/cobble_{diff,nor,rough}.jpg` (150 KB ges.) | `cobblestone_pavement` (auf 512×512 skaliert) | [Poly Haven](https://polyhaven.com/a/cobblestone_pavement) | CC0 1.0 |
| `tex/rock_{diff,nor,rough}.jpg` (252 KB ges.) | `rocky_terrain_02` (auf 512×512 skaliert) | [Poly Haven](https://polyhaven.com/a/rocky_terrain_02) | CC0 1.0 |

---

# Grundlage 6.5 (Standard der 3D-Karte)

Stand: Runde 3, Phase 6.5 (Abschluss – realistische Grundlage als Standard ohne URL-Parameter).

Der realistische Look (`src/map3d/grund.ts`) ersetzt die alte einfarbige Prototyp-Grundlage direkt als **Standard** der 3D-Karte (`karte.html`) und ist farblich, lichttechnisch und materiell auf die 215 fotorealistischen KI-Gebäude (`public/models/ki/`) abgestimmt.

## Aufbau & Technik
- **Gelände (1 Zeichenaufruf):** 5-fach-PBR-Splatting (`Gras`, `Erde/Waldboden`, `Sand/Kies`, `Fels`, `Pflaster`) mit Dual-Scale Anti-Tiling, organischer fBM-Wiesenvariation (ohne Kachel- oder Fleckenmuster), Normal- & Rauheitskarten und einer dynamischen Welt-Splat-Maske (`CanvasTexture` 1024×1024, im Sparmodus 512×512). Dadurch gehen Straßen (Erdwege mit doppelten Fahrspuren früh, verwittertes Gras-Kopfsteinpflaster ab Epoche 4), Dorfplatz, Kies-/Lehm-Umfeld um gebaute Gebäude (Versteck gewahrt) und Flussufer mit organischem Rauschrand weich ins Gras über – ohne harte Bänder. Außerhalb der Plätze, Straßen und Mauern liegen natürliche Bodenwellen; die Ostberge und bewaldete nördliche/nordöstliche Hügel- und Bergketten mit felsigen Gipfeln rahmen die Karte am Horizont der Ring-Ansicht ein.
- **Fluss & Ufer:** Animiertes PBR-Flusswasser mit Dual-Scroll-Wellen-Normalmap, Tiefen-Farbverlauf (durchscheinendes flaches Ufer → tiefes Flussblau), Schlick-Fresnel-Spiegelung und Ufersaum; dazu instanzierte Ufersteine und echte CC0-Schilfbüschel (`InstancedMesh`, im Sparmodus weggelassen).
- **Wald & Umland:** Realistische Fichten/Tannen und Eichen/Buchen aus Rinden-Stämmen und echten CC0-Blatt-/Nadel-Karten (`alphaTest`, gebackenes Kronen-AO, Farbvariation je Baum), Unterholz/Büsche und Rinden-Baumstümpfe beim Schrumpfen des Walds (`InstancedMesh`). Fernbäume im Umland nutzen dieselben Laub-/Nadel-Karten statt digitaler Kegel.
- **Tag, Dämmerung & Nacht:** Synchron zur Geräteuhr und zu `sunTimes()` aus `src/ui/daylight.ts` (`?zeit=<Stunde>` zum Testen). Physikalischer `Sky`-Shader + fein dosiertes PMREM-Umgebungslicht und ausgewogene Belichtung am Tag (ohne ausgewaschene Highlights auf hellen Gebäuden), goldene Dämmerung, Sternenhimmel + Mondlicht bei Nacht, flackernde Lagerfeuer-Flammen, Weglaternen (`InstancedMesh`) und ein einzelnes Additives Glow-Sprite-Feld für warmes Gebäude-/Eingangslicht (höchstens 2 Punktlichter im Kern).
- **Grundformen-Materialien:** Mauern (Rinden-Palisade, Natursteinmauer, Energiefeld), Baustellen, Lagerwaren und Platzhalter nutzen passende PBR-Texturen (`bark`, `wood`, `stonewall`, `dirt`, `rock`).
- **Nachladen, LOD & Sparmodus (`src/map3d/ki.ts`, `src/map3d/main.ts`):** KI-Modelle werden priorisiert nach Sichtfeld und Kamera-Nähe geladen (Fernes/Unsichtbares im Leerlauf); das Detail richtet sich nach **projizierter Bildschirmgröße** – in den Ansichten **Kern** und **Stadt** sowie im nahen Vordergrund der **Ring**-Ansicht stehen alle sichtbaren Gebäude in LOD0 (`512 px WebP`, UV-treu, Ø 338 KB), nur kleine/ferne Hintergrundgebäude nutzen das wasserdicht verschweißte LOD1 (`lod/*.glb`, lineare Vertex-Farben + echte Rauheit/Metalligkeit, Ø ~3,9k Dreiecke, Ø 24 KB, automatischer Rückfall auf LOD0 falls ein LOD1 fehlt). Im **Sparmodus** (`?spar=1` oder automatisch bei schwacher Hardware): DPR 1, keine Schattenkarte, 256-px-Bodentexturen (`public/models/grund/low/`, ~152 KB), weniger Bäume ohne Deko-Büsche/Schilf und räumliches Chunk-Batching aller LOD1-Gebäude auf ein gemeinsames Material.

## Verwendete Texturen, Quellen, Autoren & Lizenzen (`public/models/grund/`)

Alle Dateien stehen unter **CC0 1.0 Universal (Public Domain)** – frei für kommerzielle Web- und App-Veröffentlichungen ohne Namensnennungspflicht. Jede Diffuse- und Laub-Datei liegt zusätzlich in einer 256-px-Sparmodus-Version unter `public/models/grund/low/`.

| Datei(en) unter `public/models/grund/` | Asset / Ursprung | Autor | Quelle & URL | Lizenz |
|---|---|---|---|---|
| `grass_{diff,nor,rough}.webp` (512 px) + `low/grass_diff.webp` (256 px) | `Grass004` (1K-JPG → WebP) | Lennart Demes | [ambientCG – Grass004](https://ambientcg.com/a/Grass004) | CC0 1.0 |
| `dirt_{diff,nor,rough}.webp` (512 px) + `low/dirt_diff.webp` (256 px) | `brown_mud_leaves_01` (1K → WebP) | Rob Tuytel | [Poly Haven – Brown Mud Leaves 01](https://polyhaven.com/a/brown_mud_leaves_01) | CC0 1.0 |
| `sand_{diff,nor,rough}.webp` (512 px) + `low/sand_diff.webp` (256 px) | `gravelly_sand` (1K → WebP) | Dario Barresi | [Poly Haven – Gravelly Sand](https://polyhaven.com/a/gravelly_sand) | CC0 1.0 |
| `rock_{diff,nor,rough}.webp` (512 px) + `low/rock_diff.webp` (256 px) | `rocky_terrain_02` (1K → WebP) | Amal Kumar | [Poly Haven – Rocky Terrain 02](https://polyhaven.com/a/rocky_terrain_02) | CC0 1.0 |
| `cobble_{diff,nor,rough}.webp` (512 px) + `low/cobble_diff.webp` (256 px) | `grassy_cobblestone` (1K → WebP) | Dario Barresi, Charlotte Baglioni | [Poly Haven – Grassy Cobblestone](https://polyhaven.com/a/grassy_cobblestone) | CC0 1.0 |
| `bark_{diff,nor}.webp` (512 px) + `low/bark_diff.webp` (256 px) | `bark_brown_02` (1K → WebP) | Rob Tuytel | [Poly Haven – Bark Brown 02](https://polyhaven.com/a/bark_brown_02) | CC0 1.0 |
| `stonewall_{diff,nor}.webp` (512 px) + `low/stonewall_diff.webp` (256 px) | `rustic_stone_wall` (1K → WebP) | Dimitrios Savva | [Poly Haven – Rustic Stone Wall](https://polyhaven.com/a/rustic_stone_wall) | CC0 1.0 |
| `wood_{diff,nor}.webp` (512 px) + `low/wood_diff.webp` (256 px) | `rough_wood` (1K → WebP) | Rob Tuytel | [Poly Haven – Rough Wood](https://polyhaven.com/a/rough_wood) | CC0 1.0 |
| `pine_bough.webp` (512 px RGBA) + `low/pine_bough.webp` (256 px) | Nadelast-Büschel zusammengesetzt aus `LeafSet019` | Lennart Demes | [ambientCG – LeafSet019](https://ambientcg.com/a/LeafSet019) | CC0 1.0 |
| `oak_cluster.webp` (512 px RGBA) + `low/oak_cluster.webp` (256 px) | Laub-Büschel zusammengesetzt aus `LeafSet005` | Lennart Demes | [ambientCG – LeafSet005](https://ambientcg.com/a/LeafSet005) | CC0 1.0 |
| `reeds.webp` (256 px RGBA) + `low/reeds.webp` (128 px) | Uferschilf-Büschel zusammengesetzt aus `Foliage006` | Lennart Demes | [ambientCG – Foliage006](https://ambientcg.com/a/Foliage006) | CC0 1.0 |
| Wasser-Normalmap, Welt-Splat-Maske, Nacht-Glow-Sprite | Prozedural zur Laufzeit im Canvas (0 KB Download) | Projektcode (`src/map3d/grund.ts`) | – | – |

---

# Gebäude im Code (6.6)

Stand: Runde 3, Phase 6.6 – Schritt 1 (Probe, umschaltbar über `?bau=1`; ohne Parameter bleibt der bisherige Stand mit KI-Modellen unverändert).

## Konzept: Parametrischer Architektur-Baukasten (`src/map3d/bau/`)
Statt einzelner KI-`.glb`-Dateien mit 512-px-Texturen entstehen die Gebäude aus einem wiederverwendbaren, parametrischen **Baukasten im Code** (`src/map3d/bau/kit.ts`, `materials.ts`, `buildings.ts`, `index.ts`), abgestimmt auf die realistische PBR-Grundlage (`src/map3d/grund.ts`) und den Palisadenwall:
- **Bauteile:** abgefaste Blöcke, Naturholz-Stämme mit Rinde & Schnittenden, Trockenmauern, Freitreppen (`steps` inkl. Drehung `ry`), reale Satteldächer mit Überstand/Sparren/Ortgang/First/Windlatten/Gauben, Pultdächer (`leanToRoof` mit Pfosten & Kopfbändern sowie `slopedRoofSlab` mit abwärts laufenden Ziegel-UVs), saubere Kreuz-Satteldächer mit exakten 45°-Kehlen (`crossGableRoof`), Facetten-Zelt-/Halbkegeldächer (`hipEnd`), vertiefte Fenster mit Laibung/Fensterkreuz/Läden (`mullionedWindow`, `archedWindow`, `deepArchedWindow`), Rosettenfenster (`roseWindow`), Rundbogentüren mit Eisenbändern oder klassischer Kassetten-Füllung (`archedDoor`), klassische Bauteile für Monumentalbauten (`cornice`, `pilasterRow`, `portico` mit Relief-Tympanon, `volute`, `drum` mit gepaarten Ecksäulen & verkröpftem Gebälk, `dome` mit Spitzbogen-Profil/plastischen Rippen/2 Ringen Kuppel-Lukarnen/Laterne, `renaissanceTurret`), **Hauptgebäude- & Epochen-Baukasten (E1–6)** (`longhouse`, `totemPole`, `firePit`, `brazier`, `storagePit`, `wickerFence`, `palisadeSegment`, `palisadeGatehouse`, `statuePedestal`, `keepTower`, `battlementWalkway`, `gatehouse`, `arcadeRow`, `balcony`, `clockTowerCrown`, `bannerPole`), **Gotik-Baukasten (Kathedrale E5, wiederverwendbar für Kloster & Sanktum E10)** (`weatheredBox`, `pinnacle`, `pointedArch`, `pointedPortal`, `gothicRoseWindow`, `kingGallery`, `gothicBalustrade`, `tracerySpire`, `fleche`, `chevet`, `lancetWindow`, `gargoyle`, `flyingButtress`, `gothicMarketCross`, `churchBellGeo`), **Platz-Baukasten** für getrennte Vorplätze im freien Ring (`plazaSlab`, `plazaParapet`, `plazaPier`, `grandStairs` inkl. `ry`, `plazaLantern` mit Material-Optionen, `plazaBollard`, `plazaFountain`), Fachwerk-Giebel, verjüngte Feldstein-Schornsteine mit echter Feuerkammer & glühender Esse, moderne Glas-Vorhangfassaden, Kühllamellen, Photovoltaik-Felder, runde Industrie-Dachlüfter, gebogene Kühlrohre, Satellitenschüssel & Requisiten (Holzstapel, Brennholz, Sägebock, Hackklotz mit Axt, Zaun, Kisten, Körbe, Fässer, Amboss auf Stumpf, Kohlehaufen, Barren-Gestell, Schleifstein, Wagenrad).
- **Bewegliche Effekte (`src/map3d/bau/effekte.ts`):** wiederverwendbare Animationen mit `live()`-Schutz vor `mergeStatic` – gebündeltes flackerndes 3D-Feuer (`addFlickeringFires`/`addFlickeringFire`, alle Feuer eines Gebäudes inkl. Glutbasis gemeinsam in 1 `InstancedMesh` + optionales Nacht-Punktlicht/Halo), gebündelt wehende Fahnen & Wappenbanner (`addWavingBanners`/`addWavingBanner`, alle Banner eines Gebäudes gemeinsam in 1 animierten Mesh mit goldener Wappen-Borte), laufende 4-Seiten-Turmuhren (`addClockTowerHands`, prozedurales römisches Zifferblatt + alle 8 3D-Stunden-/Minutenzeiger gemeinsam in 1 `InstancedMesh` synchron zur Karten-Uhrzeit `daylight.hour`), sanft atmendes Buntglas-Nachtlicht (`addStainedGlassNightLight`), periodisch schwingende Bronzeglocken in den Schallarkaden (`addSwingingBells`, alle Glocken in 1 `InstancedMesh`, läuten ab und zu mit weicher Einhüllender) sowie bei Tag über den Türmen kreisende Tauben (`addCirclingDoves`, 1 `InstancedMesh`, nachts inaktiv).
- **Hauptgebäude `k_hall` (Stufen E1–6):** direkt in Weltmetern im 9-m-Fußabdruck (`fixedScale: true`, `flipFront: false`, Hauptportal nach Süden `+Z` zur Torstraße `180°`, Nebeneingänge zu allen drei weiteren Straßen `0°/90°/270°`); wächst sichtbar von Stufe 1 (Urzeit-Langhaus mit Fellvorhang, Feuerstelle & Totempfählen, `r = 4,94 m`) über Stufe 2 (Jungsteinzeit-Lehmlanghaus, Strohdach, Vorratsgruben & Hofzaun, `6,65 m`), Stufe 3 (Bronzezeit-Herrenhaus auf Steinsockel, Holzsäulen-Vorhalle, Bronzebeschläge & Palisade mit Torhaus, `8,57 m`), Stufe 4 (Antike-Steinhalle, 6-Säulen-Portikus, Ziegeldach, Statuen, Feuerschalen & Vorplatz, `8,70 m`) und Stufe 5 (Mittelalter-Pfalz mit Bergfried, Saalbau mit Rundbogenfenstern, überdachtem Wehrgang & Wappenbannern, `8,95 m`) bis Stufe 6 (Renaissance-Palazzo mit offenem Arkadenhof, laufendem 4-Seiten-Uhrturm mit Kupfer-Laterne, Pilastern, Gesimsen & Hauptplatz-Balkon, `8,94 m`; Stufen 7–10 zeigen vorerst Stufe 6).
- **Getrennte Gebäude-/Platz-Skalierung (`src/map3d/bau/index.ts`):** Monumentalbauten mit eigenem Freiraum (`free` in `src/data/map.ts`, zuerst beim Dom `r_dome` mit `size: 14, free: 8`) trennen Gebäude (`build`, skaliert auf `size * levelScale(level)`) und Vorplatz (`buildPlaza`, fest im freien Ring bis strikt `≤ size + free`, euklidisch geprüft), sodass der Vorplatz das Gebäude nicht schrumpft. `grund.ts` flacht Bodenwellen über `size + free` ab.
- **Material- & Zeichenaufruf-Effizienz:** Alle Gebäude teilen sich einen gemeinsamen Satz aus 1024-px-PBR-Texturen (`public/models/bau/`, WebP, nahtlos, echte Weltmaßstab-UVs und subtiles Vertex-AO gegen den Sockel). `mergeStatic()` (`src/map3d/merge.ts`, erweitert um Vertex-Farben) verschmilzt statische Teile je Material über die Karte hinweg, sodass die Zeichenaufrufe auch bei vielen Gebäuden klein bleiben.
- **Kanten & Nachtlicht:** Hardware-Antialiasing (`antialias: true`) greift nun auch im Sparmodus (`?spar=1`). Nachts leuchten nur passende Stellen dezent (Schmiede-Esse & Fenster, Dom-Fenster & Laterne, Rechenzentrum-Server-LEDs & Vordach-Leiste, Werkplatz-Laterne am Holzfäller).
- **Workflow mit Nano Banana:** Vor dem Bauen wurde je Probe-Gebäude ein einheitliches Referenzbild (3/4-Schrägansicht von oben, Mittagssonne, Wiese) erzeugt (`.tmp/probe-bau/vorlage-<gebaeude>.png`) und in mehreren visuellen Durchläufen mit der Code-Umsetzung abgeglichen.

## Verwendete Texturen, Quellen, Autoren & Lizenzen (`public/models/bau/`, 1024×1024 WebP)

Alle CC0-Texturen (14 Sets) stammen von **Poly Haven** oder **ambientCG** (CC0 1.0 Universal – frei für Web und spätere App). Die verwitterte Kupfer-Patina (`copper_{diff,nor,rough}.webp`) wird prozedural im Projektcode (eigene Erzeugung, CC0 / frei verwendbar) mit vertikalem Patina-Verlauf, Regenlaufspuren und Stehfalzen erzeugt. Einzig die moderne Server-Glasfassade (für die es keine passende CC0-Textur gibt) wurde nahtlos mit Nano Banana erzeugt und ist entsprechend gekennzeichnet. Gesamtgröße aller 47 WebP-Dateien: **5,83 MB** (gemeinsam genutzt über alle Epochen).

| Datei(en) unter `public/models/bau/` (alle 1024×1024) | Asset / Ursprung | Autor | Quelle & URL | Lizenz |
|---|---|---|---|---|
| `bark_{diff,nor,rough}.webp` | `bark_brown_02` (1K → WebP) | Rob Tuytel | [Poly Haven – Bark Brown 02](https://polyhaven.com/a/bark_brown_02) | CC0 1.0 |
| `timber_{diff,nor,rough}.webp` | `weathered_planks` (1K → WebP) | Dario Barresi, Dimitrios Savva | [Poly Haven – Weathered Planks](https://polyhaven.com/a/weathered_planks) | CC0 1.0 |
| `thatch_{diff,nor,rough}.webp` | `reed_roof_04` (1K → WebP) | Rob Tuytel | [Poly Haven – Reed Roof 04](https://polyhaven.com/a/reed_roof_04) | CC0 1.0 |
| `shakes_{diff,nor}.webp` | `WoodSiding011` (1K-JPG → WebP) | Lennart Demes | [ambientCG – WoodSiding011](https://ambientcg.com/a/WoodSiding011) | CC0 1.0 |
| `fieldstone_{diff,nor,rough}.webp` | `old_stone_wall` (1K → WebP) | Charlotte Baglioni | [Poly Haven – Old Stone Wall](https://polyhaven.com/a/old_stone_wall) | CC0 1.0 |
| `plaster_{diff,nor,rough}.webp` | `plastered_wall_02` (1K → WebP) | Charlotte Baglioni | [Poly Haven – Plastered Wall 02](https://polyhaven.com/a/plastered_wall_02) | CC0 1.0 |
| `terracotta_{diff,nor,rough}.webp` | `clay_roof_tiles_02` (1K → WebP) | Amal Kumar | [Poly Haven – Clay Roof Tiles 02](https://polyhaven.com/a/clay_roof_tiles_02) | CC0 1.0 |
| `terracotta_light_{diff,nor,rough}.webp` | `roof_tiles` (1K → WebP, leicht aufgehellt/gewärmt) | Stephan Seeliger | [Poly Haven – Roof Tiles](https://polyhaven.com/a/roof_tiles) | CC0 1.0 |
| `limestone_{diff,nor,rough}.webp` | `sandstone_blocks_04` (1K → WebP) | Rob Tuytel | [Poly Haven – Sandstone Blocks 04](https://polyhaven.com/a/sandstone_blocks_04) | CC0 1.0 |
| `ashlar_{diff,nor,rough}.webp` | `Tiles143` (1K-JPG → WebP, Normal-Map aus Displacement + Farbe verstärkt) | Lennart Demes | [ambientCG – Tiles143](https://ambientcg.com/a/Tiles143) | CC0 1.0 |
| `plaza_{diff,nor,rough}.webp` | `PavingStones126A` (1K-JPG → WebP, leicht warm getönt) | Lennart Demes | [ambientCG – PavingStones126A](https://ambientcg.com/a/PavingStones126A) | CC0 1.0 |
| `copper_{diff,nor,rough}.webp` | Prozedurale verwitterte Kupfer-Patina (fBM-Wolken, Regen-Laufspuren, Vertikalverlauf, feine Stehfalze, Sobel-Normal- & Rauheits-Map) | Eigenerzeugung (Projektcode) | Prozedural (deterministisches Skript) | Eigenerzeugung (CC0) |
| `concrete_{diff,nor,rough}.webp` | `concrete_wall_001` (1K → WebP) | Dimitrios Savva, Rico Cilliers | [Poly Haven – Concrete Wall 001](https://polyhaven.com/a/concrete_wall_001) | CC0 1.0 |
| `metal_{diff,nor,rough}.webp` | `Metal032` (1K-JPG → WebP) | Lennart Demes | [ambientCG – Metal032](https://ambientcg.com/a/Metal032) | CC0 1.0 |
| `solar_{diff,nor,rough}.webp` | `SolarPanel003` (1K-JPG → WebP) | Lennart Demes | [ambientCG – SolarPanel003](https://ambientcg.com/a/SolarPanel003) | CC0 1.0 |
| `server_glass_{diff,rough,emissive}.webp` | Nahtlose Rechenzentrum-Glasfassade mit Serverschränken (inkl. abgeleiteter Rauheits- & LED-Emissive-Map) | **KI-erzeugt (Nano Banana)** | Eigenerzeugung (Nano Banana) | KI-erzeugt (Nano Banana) |
| Turmuhr-Zifferblatt (`clockFace`) & Material-Varianten (`bronze`, `fur`, `clay`, `bannerRed`) | Prozedurales 256-px-Canvas-Zifferblatt (römische Ziffern `I–XII`, nachts warm beleuchtet) + Wiederverwendung vorhandener CC0-Texturen (0 KB Download) | Eigenerzeugung (Projektcode) | `src/map3d/bau/materials.ts` | Eigenerzeugung (CC0) |
| Gotisches Schieferdach (`slate`), Blei (`slateLead`), verwitterter Kalkstein (`gothicStone`, `gothicTrim`), Kalkstein-Platzplatten (`gothicPlaza`, Wiederverwendung von `plaza_{diff,nor,rough}.webp`) & gotisches Buntglas (`stainedGlass`, `stainedRose`) | Prozedurale gedeckte Schieferziegel-Reihen, heller grau-beiger Kalkstein mit Quader-Normal-Map & vertikalen Regenspuren, warm-graubeiges Steinplatten-Pflaster (0 KB Zusatz-Download) sowie hochformatiges & radiales Bleiglas-Buntglas (512 px / 256 px im Sparmodus) | Eigenerzeugung (Projektcode) / Lennart Demes (`PavingStones126A`) | `src/map3d/bau/materials.ts` | Eigenerzeugung (CC0) / CC0 1.0 |
