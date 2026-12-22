# Hauptgebäude, Stufen Epoche 1–6 (`k_hall`)

> **Gilt für jede Stufe (Spieler, 22.12.):** Der Ahnenbaum steht im oder am Haus und wächst mit, siehe „Ahnenbaum am Hauptgebäude“ in `docs/GEBAEUDE-BAU.md`. Bei Widersprüchen zählt das dort.

**Wann:** jede Stufe zusammen mit ihrer Epoche (`docs/GEBAEUDE-BAU.md`, Gruppen 1.6, 2.1, 3.1, 4.1, 5.1, 6.1). Geminis Modelle (0.14.9–0.14.12) stehen schon und werden ersetzt.

Das Hauptgebäude steht genau in der Mitte der Karte und ist immer im Bild. Es wächst mit der Epoche (`tier` = Epoche, siehe `buildModel` in `src/map3d/models.ts`). Alle anderen Gebäude bleiben unverändert.

## Auftrag

- **Platz:** `k_hall`, Fußabdruck 12 m Radius (Stufe 1–4 bisher etwa 9 m, Stufe 5–6 die volle Fläche). Von der Halle gehen die 4 Straßen zu den Toren der Kernmauer ab. Das Gebäude muss deshalb **von allen Seiten** gut aussehen, mit Hauptportal zur Hauptstraße und Nebeneingängen zu den anderen drei Straßen.
- **Eine Stufe je Epoche, jede sichtbar größer und prächtiger als die vorige**, aber alle im selben Fußabdruck. Die vorige Stufe soll erkennbar „drin“ bleiben (z. B. alter Kern, um den herum neu gebaut wird):
  1. **Urzeit:** Häuptlingshütte bzw. Langhaus aus Stämmen mit Fellvorhang am Eingang, Steinring mit Feuerstelle davor, geschnitzte Totempfähle.
  2. **Jungsteinzeit:** größeres Langhaus aus Flechtwerk und Lehm mit Strohdach, Vorratsgruben, eingezäunter Hof.
  3. **Bronzezeit:** Herrenhaus auf Steinsockel mit Holzsäulen-Vorhalle und Bronzebeschlägen am Tor, Palisade mit Torhaus.
  4. **Eisenzeit (Antike):** Halle mit Säulenportikus, Giebeldreieck und Ziegeldach, Statuen und Feuerschalen an der Treppe, gepflasterter Vorplatz.
  5. **Mittelalter:** Pfalz mit Bergfried, Saalbau mit Rundbogenfenstern, Wehrgang und Wappenbannern.
  6. **Renaissance:** Palazzo mit Arkadenhof, Uhrturm mit Laterne, Pilastern, Gesimsen und Balkon zum Hauptplatz.
- **Bewegliches:** Fahne bzw. Banner wehen (wie heute), ab Stufe 6 eine laufende Turmuhr, Feuer bzw. Feuerschalen flackern als Effekt.
- **Nacht:** warmes Licht in Fenstern und Eingängen, Feuerstellen leuchten.
- Bauteile (Portikus, Turm, Uhr, Arkaden, Wehrgang) gehören in `kit.ts`, weil Rathaus, Palast und die späteren Stufen sie wiederverwenden.

## Bauen und prüfen

Claude baut und prüft nach `docs/GEBAEUDE-BAU.md`. Fotos bei Tag und Nacht: jede Stufe von nah, dazu die ganze Karte mit Stufe 6.
