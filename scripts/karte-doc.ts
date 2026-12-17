// Schreibt docs/KARTE.md aus src/data/map.ts (Bebauungsplan der 3D-Karte). Aufruf: npm run karte:doc
import { writeFileSync } from 'node:fs';
import { mapLandscape, mapRings, mapSectors, mapSlots, mapTowerNodes, mapTowerRows, mapWalls, towerMapAngles, wallMaterials } from '../src/data/map';

const ringName = (id: string) => mapRings.find((r) => r.id === id)!.name;
const lines: string[] = [];
const p = (s = '') => lines.push(s);
p('# Bebauungsplan der 3D-Karte');
p();
p('Stand: Runde 3, Phase 1.5, Größen und Lage seit Phase 6.5.5. **Erzeugt aus `src/data/map.ts`** mit `npm run karte:doc` – nicht von Hand ändern, sondern die Daten.');
p();
p('## Regeln');
p('- Die Karte ist **einmal** für das ganze Spiel geplant. Neue Gebäude kommen nur auf diese Plätze, mit eigenem Modell. Die Aufteilung wird nicht umgebaut; Plätze werden nie umbenannt und nicht mehr verschoben (Test „IDs sind stabil“ mit `tests/map-ids.json`).');
p('- **Größe nach Gebäude (Phase 6.5.5):** Jeder Platz hat den Fußabdruck seines Gebäudes (Radius in Metern), im Verhältnis wie in echt: winzig 2–3 m (Brunnen, Schrein, Lagerfeuer), klein 3,5–4,5 m (Hütte, Wohnhaus, Schmiede), mittel 5–6,5 m (Mühle, Sägewerk, Lager), groß 7–8 m (Tempel, Rathaus, Hochofen), sehr groß 9–10 m (Fabriken, Kraftwerk, Kathedrale der Magie), Wunder 14 m; Zonen (Felder, Weiden, Minen) 6–10 m. Lage einmalig mit `scripts/karte-plaetze.ts` berechnet (Reihen von innen nach außen, mind. 2 m Abstand), seitdem nur noch einzeln setzen.');
p('- Fehlt ein Platz, wird ein **Reserveplatz** des Sektors genutzt und hier (über die Daten) eingetragen.');
p('- Führt eine Phase einen geplanten Knoten ein, setzt sie beim Platz `node` statt `planned` (der Test verlangt das) und baut das Modell; bis dahin zeigt der Platz nach der Freischaltung einen schlichten Platzhalter.');
p('- **Versteck:** Ein Platz ist unsichtbar, bis sein Knoten freigeschaltet ist (im Baum mit Namen sichtbar, „???“ reicht nicht). Freigeschaltet = Baustelle, gebaut = Modell. Stufe = Baustoff/Form, Level = Größe (80 % bei Level 1 bis 100 % ab Level 5) und Details (Kisten ab Level 3, Wimpel ab 5 und 10).');
p('- Ein Tipp auf einen Platz zeigt Name, Stufe und Level und springt mit „Im Skillbaum zeigen“ zum Knoten; „← Karte“ führt zurück auf denselben Platz.');
p();
p('## Aufbau');
p(`- **Drei Ringe:** ${mapRings.map((r) => `${r.name} (${r.inner}–${r.outer} m)`).join(', ')}. Winkel 0° = Norden, im Uhrzeigersinn; die Wellen kommen von Süden (180°).`);
p('- **Kern:** Hauptgebäude, Wohnen, Wissen, Glaube, Militär. Das Hauptgebäude in der Mitte, die übrigen Plätze in Reihen darum.');
p('- **Stadt:** Lager (innere Reihe) und Verarbeitung (Reihen nach außen) je Sektor.');
p('- **Ring:** Abbauzonen und Wunder (innere Reihen) und ab Epoche 7 Industrie (äußere Reihen). Am Fluss: Schilf, Fischer, Werft, Färbergarten, vier Wasserräder.');
p('- **Acht Sektoren** zu 45°, getrennt durch Straßenachsen:');
for (const s of mapSectors) p(`  - ${s.from}–${s.to}°: **${s.name}**`);
p();
p('## Landschaft');
p(`- **Fluss** im Westen (Linie ${mapLandscape.river.points.map(([a, r]) => `${a}°/${r} m`).join(' → ')}, halbe Breite ${mapLandscape.river.halfWidth} m), Brücken, wo Straßen ihn kreuzen.`);
p(`- **Wald** im Sektor Holz (${mapLandscape.forest.from}–${mapLandscape.forest.to}°, ${mapLandscape.forest.inner}–${mapLandscape.forest.outer} m, bis ${mapLandscape.forest.maxTrees} Bäume): so dicht, wie das Lager „Bäume“ gefüllt ist; zuerst fallen die Bäume nahe am Holzfällerplatz.`);
p(`- **Berge** im Osten (${mapLandscape.mountains.from}–${mapLandscape.mountains.to}°, ab ${mapLandscape.mountains.inner} m) hinter den Minen.`);
p(`- **Straßen** auf den Sektorgrenzen (${mapLandscape.roads.axes.join('°, ')}°), Torstraße im Süden breiter; ab Epoche ${mapLandscape.roads.pavedFrom} gepflastert, ab Epoche ${mapLandscape.roads.railFrom} Bahn auf ${mapLandscape.roads.railAxes.join('° und ')}°.`);
p(`- **Ley-Knoten** ab Epoche ${mapLandscape.ley.from} (Plätze ${mapLandscape.ley.slots.join(', ')}).`);
p();
p('## Mauern und Türme');
p('| ID | Ring | Radius | Knoten | Epoche |');
p('|---|---|---|---|---|');
for (const w of mapWalls) p(`| ${w.id} | ${ringName(w.ring)} | ${w.radius} m | ${w.node ?? `*geplant:* ${w.planned}`} | ${w.age} |`);
p();
p(`Baustoff je Stufe: ${wallMaterials.map((m, i) => `${i + 1} ${m}`).join(', ')}.`);
p();
p('Turmplätze in Bau-Reihenfolge (Wellenseite, gegenüber, Seiten, Diagonalen):');
for (const r of mapTowerRows) p(`- ${ringName(r.ring)} (${r.radius} m, Mauer ${r.wall}): Tore ${r.gates.join('°, ')}° – ${towerMapAngles(r).map((a, i) => `t_${r.ring}_${i + 1} ${a}°`).join(', ')}`);
p();
p('Seit Phase 8 bebaut der Knoten `tp_<reihe>_<n>` den Platz `t_<reihe>_<n>`; das Modell kommt vom Turmtyp des Platzes (Verteidigung › Turmtypen).');
p(`Alte Turmtypen vor Phase 8 (Migration v29 → v30 auf Kern 1–8): ${mapTowerNodes.join(', ')}.`);
p();
p('## Plätze');
const sectors = [{ id: 'kern', name: 'Kern' }, ...mapSectors.map((s) => ({ id: s.id, name: `${s.name} (${s.from}–${s.to}°)` }))];
for (const sec of sectors) {
  const list = mapSlots.filter((s) => s.sector === sec.id).sort((a, b) => a.radius - b.radius || a.angle - b.angle);
  p();
  p(`### ${sec.name}`);
  p('| ID | Gebäude | Ring | Winkel | Radius | Größe | Epoche | Knoten | Modell |');
  p('|---|---|---|---|---|---|---|---|---|');
  for (const s of list) {
    const node = s.reserve ? '*Reserve*' : s.node ? s.node : `*geplant:* ${s.planned}`;
    p(`| ${s.id} | ${s.name}${s.aka ? ` (auch: ${s.aka.join(', ')})` : ''} | ${ringName(s.ring)} | ${s.angle}° | ${s.radius} m | ${s.size} m | ${s.age || '–'} | ${node} | ${s.model ?? 'Platzhalter'} |`);
  }
}
p();
p(`Insgesamt ${mapSlots.length} Plätze, davon ${mapSlots.filter((s) => s.reserve).length} Reserve, ${mapSlots.filter((s) => s.node).length} mit vorhandenem Knoten, ${mapSlots.filter((s) => s.planned).length} geplant.`);
writeFileSync('docs/KARTE.md', lines.join('\n') + '\n');
console.log('docs/KARTE.md geschrieben');
