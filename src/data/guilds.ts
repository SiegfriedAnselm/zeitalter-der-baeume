import type { CategoryDef, Cond, NodeDef, ProfessionDef } from '../engine/types';
import { stageId } from '../engine/formulas';
import { balance } from './balance';
import { tiered } from './costs';
import { jobAtEpoch } from './stages';

import { treeProfessions } from './professions';

/**
 * Berufe: der Berufsbaum (Runde 3, Phase 3, `professions.ts`) und die Miliz (eigene Rangfolge, nicht im Baum).
 * `ring` = Epoche; die Gilde erscheint früher, wenn ein Kettenglied mit diesem Beruf schon früher kommt (`withJobs`).
 */
export const professions: ProfessionDef[] = [
  ...treeProfessions,
  { id: 'militia', name: 'Milizionär', female: 'Milizionärin', icon: 'shield', ring: 1, desc: 'Verteidigt das Dorf, lernt im Kampf', learn: 0.2 },
  // Runde 3, Phase 3.6 (UMBAU-PLAN 2.8): Bauarbeiter im Rathaus – außerhalb des Baums (jeder lernt ihn bis Level 5),
  // lernt nur beim Bauen; wer Level 5 erreicht, lernt nichts anderes mehr
  { id: 'buildworker', name: 'Bauarbeiter', female: 'Bauarbeiterin', icon: 'hammer', ring: 1, desc: 'Baut und baut aus – jeder Bauarbeiter ist ein Bauplatz', exclusive: true },
  // Runde 3, Phase 6 (UMBAU-PLAN 2.4): Träger – außerhalb des Baums, jeder kann tragen; Fähigkeit = Tragkraft
  { id: 'porter', name: 'Träger', female: 'Trägerin', icon: 'resources', ring: 4, desc: 'Trägt die Ware der Eisenzeit-Gebäude ins Lager' },
];

/**
 * Beruf je Kettenglied (Tätigkeit). Jedes Glied mit Herstellung oder Umwandlung hat einen Beruf (Test).
 * Runde 3, Phase 3: nach den Tätigkeiten aus SPIELDESIGN 9.5 – Urzeit: Sammler (Sammelplatz, Steine, Schilf,
 * Lagerfeuer), Jäger (Jagd, ab Epoche 2 Fischen), Holzfäller (Holz, Werkplatz); Jungsteinzeit: Förster (Förster,
 * Sägewerk), Köhler, Steinmetz (Steinbruch, Steinmetz, Spitzen), Gerber (Rüstmacher), Bauer (Feld, Seilerei);
 * spätere Glieder nach dem Beruf ihrer Epoche.
 */
export const jobOfNode: Record<string, string> = {
  // Epoche 1
  gatherer: 'gatherer', stonecollector: 'gatherer', reedcutter: 'gatherer', campfire: 'gatherer',
  hunter: 'hunter', lumberjack: 'woodcutter', workbench: 'woodcutter',
  // Epoche 2
  forester: 'forester', sawmill: 'forester', charcoal: 'charcoaler', quarry: 'stonemason', mason: 'stonemason',
  tipmaker: 'stonemason', armorer: 'tanner', fisher: 'hunter', field: 'farmer', ropery: 'farmer',
  // Runde 3, Phase 4: neue Gebäude der Jungsteinzeit (Berufsbaum Epoche 2)
  well: 'farmer', oven: 'farmer', pen: 'herder', tannery: 'tanner', claypit: 'stonemason', brickkiln: 'charcoaler',
  potworks: 'charcoaler', ancestorfire: 'shaman',
  // Runde 3, Phase 5: Bronzezeit
  saltworks: 'saltboiler', pickling: 'saltboiler', oxpasture: 'oxherd', flaxfield: 'plowman', linenweaver: 'weaver',
  // Epoche 3
  platemill: 'woodworker', fletcher: 'woodworker', bowyer: 'woodworker',
  coppermine: 'miner', tinmine: 'miner', smelter: 'smelter', foundry: 'smelter',
  shepherd: 'oxherd', chickens: 'oxherd', cattle: 'oxherd', weaver: 'weaver', scribe: 'scribe',
  // Epoche 4
  ironmine: 'miner', goldpan: 'miner', goldmine: 'miner', bloomery: 'ironworker', mint: 'smith',
  toolsmith: 'smith', weaponsmith: 'smith', marblequarry: 'stonemason', polisher: 'stonemason',
  university: 'teacher', theater: 'teacher', artists: 'builder', shrine: 'priest', priests: 'priest',
  // Runde 3, Phase 6: neue Gebäude der Eisenzeit (Berufsbaum Epoche 4); Träger außerhalb des Baums
  forge: 'smith', leadmine: 'foreman', leadsmelter: 'ironworker', mill: 'miller', bakery: 'miller', smokehouse: 'smoker',
  potashworks: 'smoker', cartwright: 'wheelwright', roadworks: 'builder', porters: 'porter',
  // Runde 3, Phase 10: Epoche 5–6 (Berufsbaum, REZEPTE.md)
  oatfield: 'horsebreeder', stud: 'horsebreeder', sheepfarm: 'shepherd',
  dyegarden: 'dyer', fullingmill: 'dyer', dyeworks: 'dyer',
  sandpit: 'minemaster', limekiln: 'mastermason', mortarmixer: 'mastermason', glassworks: 'glassblower', lensgrinder: 'glassblower',
  glueworks: 'saddler', joiner: 'carpenter', pitchworks: 'steelsmith', b_windmill: 'carpenter',
  steelworks: 'steelsmith', bellfoundry: 'steelsmith', hammerworks: 'steelsmith', coalpit: 'coalminer', pumpworks: 'coalminer',
  blastfurnace: 'cannonfounder', cannonfoundry: 'cannonfounder', platery: 'armorsmith', bowmaker: 'bowyer', gunsmith: 'gunsmith',
  papermill: 'papermaker', inkworks: 'printer', printer: 'printer', saltpeterworks: 'saltpeterman', sulfurpit: 'powdermaker', powdermill: 'powdermaker',
  // Epoche 7–9
  steamengine: 'engineer', factory: 'engineer', oilrig: 'oilworker', refinery: 'chemist', powerplant: 'powerworker',
  siliconworks: 'chemist', chipfab: 'cleanroomtech', fusion: 'fusiontech',
  m_militia: 'militia',
  // Runde 3, Phase 3.6: Bauplätze im Rathaus
  b_townhall: 'buildworker',
  // Runde 3, Phase 6.3 (Spieltest 0.10.0: „nicht alle Berufe sammeln Erfahrung“): Berufe ohne Tätigkeit sperrten ganze
  // Linien (Erzähler → Schreiber, Töpfer → Baumeister, Wahrsager → Orakelpriester …). Tätigkeiten nach SPIELDESIGN 9.5
  // und REZEPTE.md: Heiler in der Heilerhütte, Sattler bei Joch und Geschirr, Mühlenbauer an den Wasserrädern.
  b_hospital: 'healer', yokes: 'saddler',
  waterwheel1: 'millwright', waterwheel2: 'millwright', waterwheel3: 'millwright', waterwheel4: 'millwright',
};

/**
 * Runde 3, Phase 6.3: Beruf ab einer Epoche – die Stufen-Knoten dieser Epoche gehören dem neuen Beruf (wer dort schon
 * arbeitet, ist Hilfskraft, bis er befördert wird). Nach REZEPTE.md „Köhler (E3 Töpfer)“, „Sammler (E2 Erzähler)“.
 */
export const jobFromAge: Record<string, Record<number, string>> = {
  campfire: { 2: 'storyteller' },
  b_hospital: { 3: 'herbalist', 4: 'barber', 5: 'apothecary', 6: 'doctor' },
  potworks: { 3: 'potter' }, brickkiln: { 3: 'potter' },
  ancestorfire: { 3: 'seer' },
  carts: { 4: 'carter' },
  cattle: { 4: 'breeder' }, shepherd: { 4: 'breeder' },
  weaver: { 4: 'clothier' },
  // Runde 3, Phase 10: Berufe der Epochen 5–6 an bestehenden Linien (jeder Beruf bis Epoche 6 hat einen Arbeitsplatz)
  weaponsmith: { 5: 'weaponsmith' },
  shrine: { 5: 'astrologer', 6: 'occultist' },
  bakery: { 5: 'baker', 6: 'brewer' },
  smokehouse: { 5: 'storekeeper' },
  library: { 5: 'monk' },
  priests: { 6: 'preacher' },
  stud: { 6: 'animalbreeder' },
  cartwright: { 6: 'coachman' },
  joiner: { 6: 'shipwright' },
  sandpit: { 8: 'rawtech' },
};

/** Stufen eines Knotens mit ihrer Epoche und ihrem Beruf (Stufe I = Grundberuf, danach nach `jobFrom`). */
function stagesWithJob(n: NodeDef, ring: number): Array<{ id: string; ring: number; job: string | undefined }> {
  const count = Math.max(1, Math.min(n.maxTier ?? Infinity, balance.tierAgeCap - ring + 1));
  const out: Array<{ id: string; ring: number; job: string | undefined }> = [];
  for (let T = 1; T <= count; T++) {
    const r = Math.min(ring + T - 1, balance.tierAgeCap);
    out.push({ id: stageId(n.id, T), ring: r, job: jobAtEpoch(n, r) });
  }
  return out;
}


/** Namen der Bewohner (zufällig über den gespeicherten Zufallsgenerator). */
export const names = {
  female: [
    'Adelheid', 'Agnes', 'Alma', 'Berta', 'Brigitte', 'Clara', 'Dora', 'Edda', 'Elsa', 'Emma', 'Frida', 'Gerda',
    'Grete', 'Hanna', 'Hedwig', 'Hilde', 'Ida', 'Irma', 'Johanna', 'Käthe', 'Lene', 'Liese', 'Luise', 'Magda',
    'Marie', 'Martha', 'Mathilde', 'Minna', 'Ottilie', 'Paula', 'Rosa', 'Ruth', 'Sieglinde', 'Thea', 'Ursel', 'Wilma',
  ],
  male: [
    'Albrecht', 'Anselm', 'Arno', 'Bernhard', 'Bodo', 'Konrad', 'Dietrich', 'Eberhard', 'Egon', 'Emil', 'Friedrich', 'Gernot',
    'Gottfried', 'Hagen', 'Hans', 'Heinrich', 'Hugo', 'Jakob', 'Karl', 'Kuno', 'Ludwig', 'Lutz', 'Matthes', 'Otto',
    'Rainer', 'Rudolf', 'Siegfried', 'Theo', 'Ulrich', 'Veit', 'Volker', 'Walter', 'Wendel', 'Wilhelm', 'Wolf', 'Xaver',
  ],
};

/** Wohnhaus-Kategorie und Wohnhaus (ein einziges, ohne Obergrenze). */
export const houseCategory: CategoryDef = {
  id: 'g_house', realm: 'guilds', name: 'Wohnhaus', desc: 'Bewohner aufnehmen, Plätze schaffen', icon: 'village', ring: 1, layout: 'list', residents: true,
};

/**
 * Runde 3, Phase 3: Berufsbaum als eigene Kategorie – Ebene 3 zeigt die Berufe als radialen Baum (Epochenringe,
 * Anordnung aus Phase 2.7), Antippen öffnet das Berufs-Blatt (Laufbahn, wer befördert werden kann).
 */
export const professionTreeCategory: CategoryDef = {
  id: 'g_tree', realm: 'guilds', name: 'Berufsbaum', desc: 'Wer wird was? Beförderung ab Level 4', icon: 'tree', ring: 1, layout: 'list', professionTree: true,
};

/**
 * Wohnhaus ohne Obergrenze (Runde 3, Phase 3): Platz je Level steigend (+5, +6, +7 …), flacher Kostenanstieg. Ab Level 6
 * kommt je Level ein Gut der nächsten Epoche dazu (Level n = n Ressourcen; kein Gut fällt weg, sonst würde ein Level
 * billiger) – Level 6 erst mit Brettern (Jungsteinzeit), Level 15 erst mit Chips (Zukunft).
 */
const houseLadder: Array<[res: string, base: number, from: number]> = [
  ['logs', 30, 1], ['reed', 12, 2], ['stone', 12, 3], ['fibers', 12, 4], ['bark', 12, 5],
  ['planks', 20, 6], ['blocks', 12, 7], ['cloth', 10, 8], ['iron', 8, 9], ['marble', 12, 10],
  ['steel', 8, 11], ['books', 8, 12], ['goods', 6, 13], ['fuel', 6, 14], ['chips', 4, 15],
];
export const houseLevelMult = 1.32;
export function houseTable(): Array<Record<string, number>> {
  const rows: Array<Record<string, number>> = [];
  for (let L = 1; L <= houseLadder.length; L++) {
    const goods = houseLadder.filter(([, , f]) => f <= L);
    rows.push(Object.fromEntries(goods.map(([r, v, f]) => [r, Math.ceil(v * Math.pow(houseLevelMult, L - f) * (f === 1 ? 1 : Math.pow(houseLevelMult, Math.min(4, f - 1))))])));
  }
  return rows;
}

export const houseNode: NodeDef = {
  id: 'house', category: 'g_house', name: 'Wohnhaus', icon: 'village', hireLabel: 'Bauen', maxTier: 1, maxLevel: 999,
  // Runde 3, Phase 3.6: ein Gebäude – mit Bauzeit, obwohl es im Reich Gilden steht
  build: true,
  desc: 'Ein einziges, großes Haus für alle Bewohner. Jedes Level schafft mehr Platz als das vorige: +5, +6, +7 …',
  unlock: { stat: 'residents.bought', gte: 1 },
  hint: 'Noch ist in den Hütten Platz. Nimm erst einen Bewohner auf.',
  discoverText: 'Die Hütten werden eng – ein Wohnhaus schafft Platz.',
  effects: [{ type: 'stat', key: 'residents.cap', amount: 5, stepGrowth: 1 }],
  cost: { tiers: [{ logs: 30 }], table: houseTable(), levelMult: houseLevelMult },
};

/** Krankenhaus (Gebäude-Reich): heilt verwundete Bewohner schneller. */
export const hospitalNode: NodeDef = {
  // Runde 3: Jungsteinzeit (Heilerhütte)
  id: 'b_hospital', category: 'b_village', name: 'Krankenhaus', icon: 'heart', hireLabel: 'Bauen', ring: 2,
  tierNames: ['Heilerhütte', 'Krankenhaus', 'Hospital'],
  desc: 'Verwundete Bewohner (auch die Miliz) werden schneller gesund, und der Feldscher rettet Soldaten, die sonst fallen würden.',
  unlock: { all: [{ node: 'house' }, { flag: 'waveSeen' }] },
  hint: 'Erst ein Wohnhaus – und Plünderer am Waldrand.',
  discoverText: 'Wer an der Mauer verwundet wird, braucht Pflege: Eine Heilerhütte ist möglich.',
  // Phase 5: Feldscher – rettet einen Teil der Soldaten, die sonst fallen würden (höchstens balance.army.saveCap)
  effects: [{ type: 'stat', key: 'heal%', amount: 0.3, growth: 1 }, { type: 'stat', key: 'army.save%', amount: 0.05, growth: 1 }],
  cost: { tiers: [{ planks: 30, food: 30 }, { blocks: 15, cloth: 10 }, { iron: 10, coins: 5 }] },
};

/**
 * Kettenglieder mit Beruf versehen und je Beruf (der in einem Glied vorkommt) eine Gilden-Kategorie erzeugen:
 * Gilden-Knoten (Beruf ×, wirkt auf alle Bewohner des Berufs), Talente Lehrlinge (schneller lernen) und Meisterstück.
 */
export function withJobs(
  nodes: NodeDef[],
  categories: CategoryDef[],
): { nodes: NodeDef[]; professions: ProfessionDef[]; categories: CategoryDef[]; guildNodes: NodeDef[] } {
  // Verflechtung: Gildenlevel 2 ist Hürde für Stufe II jedes Glieds dieses Berufs (VERFLECHTUNG.md 4, Gilden)
  const jobbed = nodes.map((n): NodeDef => {
    const job = jobOfNode[n.id];
    // Runde 3, Phase 6.3: Knoten ohne Grundberuf, deren spätere Stufen einen Beruf haben (Ochsenkarren → Fuhrmann)
    if (!job) return jobFromAge[n.id] ? { ...n, jobFrom: jobFromAge[n.id] } : n;
    // Gildenlevel 2 des Grundberufs bleibt Hürde für Stufe II, auch wenn Stufe II einem neuen Beruf gehört (dessen
    // Gilde gründet sich erst mit dieser Stufe)
    const guild: Cond = { node: 'guild_' + job, level: 2 };
    const t2 = n.gates?.tier?.[2];
    const jobFrom = jobFromAge[n.id];
    return { ...n, job, ...(jobFrom ? { jobFrom } : {}), gates: { ...n.gates, tier: { ...n.gates?.tier, 2: t2 ? { all: [t2, guild] } : guild } } };
  });
  const ringOf = (n: NodeDef) => Math.max(n.ring ?? 0, categories.find((c) => c.id === n.category)?.ring ?? 1);
  // Arbeitsplätze je Beruf: Stufen-Knoten mit Epoche (Stufen mit eigenem Beruf zählen bei diesem)
  const places = new Map<string, Array<{ id: string; ring: number; name: string }>>();
  for (const n of jobbed) {
    if (!n.job && !n.jobFrom) continue;
    const seen = new Set<string>();
    for (const s of stagesWithJob(n, ringOf(n))) {
      if (!s.job || seen.has(s.job)) continue;
      seen.add(s.job);
      places.set(s.job, [...(places.get(s.job) ?? []), { id: s.id, ring: s.ring, name: n.name }]);
    }
  }
  const profs = professions.map((p) => {
    const used = places.get(p.id) ?? [];
    return { ...p, ring: Math.min(p.ring, ...used.map((u) => u.ring)) };
  });
  const cats: CategoryDef[] = [houseCategory, professionTreeCategory];
  const guildNodes: NodeDef[] = [houseNode];
  for (const p of profs) {
    const used = places.get(p.id) ?? [];
    if (!used.length) continue; // nur Daten (z. B. Mathematiker) – Gilde kommt mit dem ersten Glied
    const first = used[0];
    const cat = 'gj_' + p.id;
    // die erste Stufe je Knoten mit diesem Beruf: gebaut = Gilde gründet sich
    const anyBuilt: Cond = { any: used.map((n) => ({ node: n.id })) };
    cats.push({
      id: cat, realm: 'guilds', name: p.name, desc: p.desc, icon: p.icon, ring: p.ring, layout: 'list', job: p.id,
      unlock: anyBuilt,
      hint: `Sobald ${first.name} arbeitet, gründet sich diese Gilde.`,
      discoverText: `Eine neue Gilde: ${p.name}.`,
    });
    const guild = 'guild_' + p.id;
    guildNodes.push(
      {
        id: guild, category: cat, name: `${p.name}-Gilde`, icon: p.icon, hireLabel: 'Gründen',
        desc: `Gemeinsames Wissen der Gilde: Alle Bewohner, die als ${p.name} arbeiten, leisten mehr (Level 3 = ×1,45).`,
        effects: [{ type: 'stat', key: 'job%:' + p.id, amount: 0.15, growth: 1 }],
        cost: tiered(p.ring, 0.35),
      },
      {
        id: `talent_${p.id}_learn`, category: cat, name: 'Lehrlinge', icon: 'book',
        desc: `Erfahrene zeigen es den Neuen: Bewohner lernen als ${p.name} bis zum Hauptberuf (Level 4) schneller (+25 % je Level). Meister wird man aus eigener Arbeit.`,
        unlock: { node: guild, level: 2 },
        hint: `Gilde auf Level 2.`,
        // Runde 3, Phase 6.3: wirkt nur bis Level 4 (learnRate) – Level 5 sonst wieder in wenigen Stunden
        effects: [{ type: 'stat', key: 'learn%:' + p.id, amount: 0.25, growth: 1 }],
        cost: tiered(p.ring, 0.6),
      },
      {
        id: `talent_${p.id}_master`, category: cat, name: 'Meisterstück', icon: 'star',
        desc: `Wer ein Meisterstück abliefert, arbeitet besser: +8 % je Level für alle ${p.name}.`,
        unlock: { node: guild, level: 3 },
        hint: `Gilde auf Level 3.`,
        // Meisterstück: Level 1 braucht einen Bewohner mit diesem Beruf als Hauptberuf (Level 4, Runde 3, Phase 3)
        gates: { level: { 1: { jobLevel: p.id, gte: 4 } } },
        effects: [{ type: 'stat', key: 'job%:' + p.id, amount: 0.08, growth: 1 }],
        cost: tiered(p.ring, 1),
      },
    );
  }
  return { nodes: jobbed, professions: profs, categories: cats, guildNodes };
}
