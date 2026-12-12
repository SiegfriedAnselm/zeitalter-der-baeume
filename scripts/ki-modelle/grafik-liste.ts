// Erzeugt docs/GRAFIK-LISTE.md: alles, was als Grafik (3D-Modell oder Bild) entstehen muss – Gebäude, Türme, Mauern,
// bewegliche Teile, Held, Armee, Miliz, Gegner, Bosse, Bewohner (Berufe), Tiere, Fahrzeuge.
// Quelle sind die Spieldaten selbst, damit die Liste nie veraltet. Aufruf: npm run grafik:doc

import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { content } from '../../src/data';
import { mapLandscape, mapSlots, mapTowerNodes, wallMaterials } from '../../src/data/map';
import { MOVABLE_BUILDINGS } from './stil';

const AGE = ['', 'Urzeit', 'Jungsteinzeit', 'Bronzezeit', 'Eisenzeit', 'Mittelalter', 'Renaissance', 'Industrialisierung', 'Moderne', 'Zukunft', 'Magie & Glaube'];
const ageName = (n: number) => (n >= 1 && n <= 10 ? `${n} ${AGE[n]}` : '–');
const out: string[] = [];
const row = (cells: Array<string | number>) => out.push('| ' + cells.map((c) => String(c).replace(/\|/g, '/')).join(' | ') + ' |');
const head = (cols: string[]) => {
  row(cols);
  out.push('|' + cols.map(() => '---').join('|') + '|');
};
const nodeName = (id: string) => content.nodes.find((n) => n.id === id)?.name ?? id;
const counts: Array<[string, number]> = [];

out.push('# Grafik-Liste: alles, was gebaut oder gezeichnet werden muss');
out.push('');
out.push('Automatisch erzeugt aus den Spieldaten (`npm run grafik:doc`, Skript `scripts/ki-modelle/grafik-liste.ts`) – nicht von Hand ändern.');
out.push('Gebäude laufen über die KI-Kette auf dem PC (`docs/KI-MODELLE.md`, `scripts/ki-modelle/gebaeude.json`); Figuren, Tiere und Fahrzeuge sind dort noch nicht enthalten.');
out.push('**Status:** „vorhanden“ = im Spiel, „geplant“ = Platz/Name steht fest, Inhalt kommt in einer späteren Phase.');
out.push('');
const summaryAt = out.length;

// ---------------------------------------------------------------- 1. Gebäude und Zonen (Kartenplätze)
const slots = mapSlots.filter((s) => !s.reserve);
out.push('## 1. Gebäude, Zonen und Wunder (Kartenplätze)');
out.push('');
out.push('Je Platz ein 3D-Modell. Wasserräder teilen sich ein Modell. „beweglich“ = ohne das bewegliche Teil bauen (siehe Abschnitt 4).');
out.push('');
for (let a = 1; a <= 10; a++) {
  const list = slots.filter((s) => s.age === a);
  if (!list.length) continue;
  out.push(`### Epoche ${ageName(a)} (${list.length})`);
  out.push('');
  head(['Name', 'Kennung', 'Status', 'Bauart']);
  for (const s of list) {
    const key = s.node ?? s.planned ?? s.id;
    row([s.name, key, s.node ? 'vorhanden' : 'geplant', MOVABLE_BUILDINGS[key] ? `beweglich (${MOVABLE_BUILDINGS[key].teilName})` : 'fest']);
  }
  out.push('');
}
counts.push(['Gebäude, Zonen, Wunder (Kartenplätze)', slots.length]);

// Gebäude im Spiel ohne Kartenplatz (Stufen-Knoten `_t2` usw. zählen zum Grundgebäude)
const onMap = new Set(slots.map((s) => s.node ?? s.planned));
for (const s of slots) if (s.node) onMap.add(s.node.replace(/\d+$/, ''));
onMap.add(mapLandscape.forest.node); // Wald = Landschaft (Abschnitt 2)
const buildRealms = new Set(['resources', 'economy', 'military', 'defense', 'faith', 'village']);
const missing = content.nodes.filter((n) => {
  const realm = content.categories.find((c) => c.id === n.category)?.realm ?? '';
  if (!buildRealms.has(realm) || /_t\d+$/.test(n.id) || n.id.startsWith('u_') || n.id.startsWith('tw_')) return false;
  if (onMap.has(n.id)) return false;
  return n.effects.some((e) => e.type === 'produce' || e.type === 'convert');
});
if (missing.length) {
  out.push('### Im Spiel, aber noch ohne Kartenplatz');
  out.push('');
  out.push('Herstellende Knoten, die auf der Karte (`src/data/map.ts`) keinen eigenen Platz haben – prüfen, ob sie ein Modell brauchen.');
  out.push('');
  head(['Name', 'Kennung', 'Kategorie']);
  for (const n of missing) row([n.name, n.id, content.categories.find((c) => c.id === n.category)?.name ?? n.category]);
  out.push('');
  counts.push(['Knoten ohne Kartenplatz (prüfen)', missing.length]);
}

// ---------------------------------------------------------------- 1b. Landschaft (kein Bauplatz, aber eigene Modelle)
const L = mapLandscape;
const land: Array<[string, string, string]> = [
  [`Wald (Knoten „${nodeName(L.forest.node)}“)`, `bis ${L.forest.maxTrees} Bäume im Sektor Holz, dichter oder lichter je nach Vorrat „Bäume“`, 'Baum-Modelle (2–3 Arten, als Instanzen), Baumstumpf, Setzling (Förster)'],
  ['Wilde Bäume', 'verstreut rund um das Dorf', 'dieselben Baum-Modelle, dunkler'],
  ['Fluss', 'im Westen, mit Ufer für Schilf, Fischer und Wasserräder', 'Wasser-Material, Ufer, Schilfbüschel'],
  ['Brücke', 'wo Straßen den Fluss kreuzen', `Holzbrücke; ab Epoche ${L.roads.pavedFrom} Stein`],
  ['Berge und Hänge', 'hinter den Minen im Osten', 'Felsen, Hangkulisse'],
  ['Straßen', 'auf den Sektorgrenzen, breite Torstraße im Süden', `Erdweg; gepflastert ab Epoche ${L.roads.pavedFrom}, Bahngleise ab Epoche ${L.roads.railFrom}`],
  ['Ley-Steine', `${L.ley.slots.length} Ley-Knoten, erst ab Epoche ${L.ley.from}`, 'leuchtender Stein (Magie)'],
];
out.push('## 2. Landschaft');
out.push('');
out.push('Kein Bauplatz, aber auf der Karte sichtbar – braucht eigenes Design. Quelle: `mapLandscape` in `src/data/map.ts`.');
out.push('');
head(['Was', 'Wo', 'Modelle']);
for (const [a, b, c] of land) row([a, b, c]);
out.push('');
counts.push(['Landschaft', land.length]);

// ---------------------------------------------------------------- 2. Türme und Mauern
out.push('## 3. Türme und Mauern');
out.push('');
head(['Name', 'Kennung', 'Schadensart']);
for (const id of mapTowerNodes) {
  const t = content.combat.towers.find((x) => x.node === id);
  row([t?.name ?? nodeName(id), id, t ? content.combat.dmgTypes[t.dmg]?.name ?? t.dmg : '–']);
}
out.push('');
out.push(`Mauer-Materialien je Stufe (je ein Mauerstück + Tor): ${wallMaterials.join(', ')}.`);
out.push('');
counts.push(['Türme', mapTowerNodes.length], ['Mauer-Materialien', wallMaterials.length]);

// ---------------------------------------------------------------- 3. bewegliche Teile
const parts = new Map<string, { name: string; quelle: string; an: string[] }>();
for (const [b, p] of Object.entries(MOVABLE_BUILDINGS)) {
  const e = parts.get(p.teilId) ?? { name: p.teilName, quelle: p.quelle, an: [] };
  e.an.push(b);
  parts.set(p.teilId, e);
}
out.push('## 4. Bewegliche Teile (eigene Modelle, Three.js dreht sie)');
out.push('');
head(['Teil', 'Kennung', 'Herkunft', 'an']);
for (const [id, p] of parts) row([p.name, id, p.quelle === 'threejs-pbr' ? 'Three.js (Code)' : 'KI-Modell', p.an.join(', ')]);
out.push('');
counts.push(['Bewegliche Teile', parts.size]);

// ---------------------------------------------------------------- 4. Held
out.push('## 5. Held');
out.push('');
out.push('Eine Figur je Klasse. Vorschlag: Ausrüstung wächst mit der Epoche (bis zu 10 Varianten je Klasse).');
out.push('');
head(['Klasse', 'Waffe / Schadensart']);
const hc = content.choices.find((c) => c.id === 'heroClass');
for (const o of hc?.options ?? []) row([`Held ${o.name}`, o.id === 'melee' ? 'Nahkampf, Hieb' : 'Fernkampf, Stich']);
out.push('');
counts.push(['Held (Klassen)', hc?.options.length ?? 0]);

// ---------------------------------------------------------------- 5. Armee
const bld = (id: string) => content.nodes.find((n) => n.id === id)?.name ?? id;
out.push('## 6. Armee-Einheiten');
out.push('');
head(['Einheit', 'Kennung', 'Epoche', 'Gebäude', 'Klasse', 'Schadensart']);
for (const u of [...content.combat.units].sort((a, b) => a.ring - b.ring)) {
  row([u.name, u.id, ageName(u.ring), bld(u.building), content.combat.classes[u.cls] ?? u.cls, content.combat.dmgTypes[u.dmg]?.name ?? u.dmg]);
}
out.push('');
counts.push(['Armee-Einheiten', content.combat.units.length]);
const ranks = content.balance.army.militiaRanks ?? [];
out.push('**Miliz (Bürgerwehr):** Bewohner mit einfacher Bewaffnung, je Epoche besser ausgerüstet. Ränge (Abzeichen/Kleidung unterscheiden): ' + ranks.map((r) => (r.female && r.female !== r.name ? `${r.name}/${r.female}` : r.name)).join(', ') + '.');
out.push('');
counts.push(['Miliz-Ränge', ranks.length]);

// ---------------------------------------------------------------- 6. Gegner
out.push('## 7. Gegner');
out.push('');
out.push('Gegner-Arten ziehen mit jeder Epoche unter neuem Namen und neuem Aussehen mit. Jede Zeile ist eine eigene Figur. Heißt ein Gegner wie eine eigene Einheit (z. B. Bogenschützen, Ritter), kann er deren Modell in Feindfarben nutzen.');
out.push('');
head(['Gegner', 'Art (Kennung)', 'Epochen', 'Klasse', 'Rüstung']);
let enemyLooks = 0;
for (const e of content.combat.enemies) {
  const from = e.fromAge ?? 1;
  const to = e.toAge ?? 10;
  const looks = new Map<string, number[]>();
  for (let a = from; a <= to; a++) {
    const nm = e.names[a - 1];
    if (!looks.has(nm)) looks.set(nm, []);
    looks.get(nm)!.push(a);
  }
  for (const [nm, ages] of looks) {
    const arm = Array.isArray(e.armor) ? e.armor[ages[0] - 1] : e.armor;
    const span = ages.length > 1 ? `${ages[0]}–${ages[ages.length - 1]}` : `${ages[0]}`;
    row([nm, e.id, span, content.combat.classes[e.cls] ?? e.cls, content.combat.armors[arm]?.name ?? arm]);
    enemyLooks++;
  }
}
out.push('');
counts.push(['Gegner-Figuren', enemyLooks]);
const w = content.combat.waves;
out.push('### Bosse (jede ' + w.bossEvery + '. Welle, einer je Epoche)');
out.push('');
head(['Epoche', 'Boss']);
w.bossNames.forEach((b, i) => row([ageName(i + 1), b]));
out.push('');
counts.push(['Bosse', w.bossNames.length]);

// ---------------------------------------------------------------- 7. Bewohner
out.push('## 8. Bewohner (Berufe, männlich und weiblich)');
out.push('');
out.push('Bewohner laufen im Dorf herum und haben eine Bewohnerkarte. Mindestens: ein Grundkörper je Epoche (Kleidung) × männlich/weiblich; der Beruf zeigt sich am Werkzeug.');
out.push('');
head(['Epoche', 'Berufe (männlich / weiblich)']);
const profs = content.professions.filter((p) => p.epoch);
for (let a = 1; a <= 10; a++) {
  const list = profs.filter((p) => p.epoch === a);
  if (list.length) row([ageName(a), list.map((p) => (p.female && p.female !== p.name ? `${p.name}/${p.female}` : p.name)).join(', ')]);
}
const extra = content.professions.filter((p) => !p.epoch);
if (extra.length) row(['ohne Baum', extra.map((p) => p.name).join(', ')]);
out.push('');
out.push('Dazu **Träger** (Trägerdienst, ab Eisenzeit) als sichtbare Bewohner auf den Wegen.');
out.push('');
counts.push(['Bewohner-Grundkörper (10 Epochen × m/w)', 20], ['Berufe (Werkzeug/Kleidung)', content.professions.length]);

// ---------------------------------------------------------------- 8. Tiere und Fahrzeuge (Liste von Hand: kein eigenes Datenfeld)
const animals: Array<[string, string, number, string]> = [
  ['Wild (Hirsch, Wildschwein)', 'Jäger (Wald)', 1, 'vorhanden'],
  ['Fische', 'Fischer', 2, 'vorhanden'],
  ['Ziegen', 'Pferch', 2, 'vorhanden'],
  ['Schafe', 'Schafhirte (Weide)', 3, 'vorhanden'],
  ['Hühner', 'Hühnerhof', 3, 'vorhanden'],
  ['Schweine und Kühe', 'Viehweide', 3, 'vorhanden'],
  ['Ochsen (auch eingespannt am Pflug/Göpel)', 'Ochsenzucht, Energie', 3, 'vorhanden'],
  ['Pferde', 'Stall, Streitwagen, Reiter, Ritter', 3, 'vorhanden'],
];
out.push('## 9. Tiere');
out.push('');
out.push('Gegner-Tiere (Wolfsrudel, Krähen, Höhlenbär …) stehen in Abschnitt 7.');
out.push('');
head(['Tier', 'Wo', 'ab Epoche', 'Status']);
for (const [a, b, c, d] of animals) row([a, b, ageName(c), d]);
out.push('');
counts.push(['Tiere', animals.length]);

const vehicles: Array<[string, string, number, string]> = [
  ['Karren', 'Wagnerei, Träger auf Straßen', 4, 'vorhanden'],
  ['Streitwagen', 'Armee (Stall)', 3, 'vorhanden'],
  ['Feldkanone', 'Armee (Werkstatt)', 6, 'vorhanden'],
  ['Eisenbahn (Zug)', 'Logistik', 7, 'geplant'],
  ['LKW', 'Logistik', 8, 'geplant'],
  ['Panzer, Mechs, Kampfdrohnen', 'Armee (Werkstatt, Schießhaus)', 8, 'vorhanden'],
];
out.push('## 10. Fahrzeuge');
out.push('');
head(['Fahrzeug', 'Wo', 'ab Epoche', 'Status']);
for (const [a, b, c, d] of vehicles) row([a, b, ageName(c), d]);
out.push('');
counts.push(['Fahrzeuge', vehicles.length]);

// ---------------------------------------------------------------- Übersicht oben einfügen
const total = counts.reduce((s, [, n]) => s + n, 0);
const summary = ['## Übersicht', '', '| Gruppe | Anzahl |', '|---|---|', ...counts.map(([k, n]) => `| ${k} | ${n} |`), `| **Gesamt** | **${total}** |`, ''];
out.splice(summaryAt, 0, ...summary);

const file = resolve(process.cwd(), 'docs/GRAFIK-LISTE.md');
writeFileSync(file, out.join('\n'));
console.log(`docs/GRAFIK-LISTE.md: ${total} Einträge`);
for (const [k, n] of counts) console.log(`  ${k}: ${n}`);
