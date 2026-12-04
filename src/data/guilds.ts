import type { CategoryDef, Cond, NodeDef, ProfessionDef } from '../engine/types';
import { tiered } from './costs';

/**
 * Gilden (Phase 4): Berufe nach PROJEKTWISSEN.md B.5. `ring` = Epoche aus B.5; die Gilde erscheint früher,
 * wenn ein Kettenglied mit diesem Beruf schon früher kommt (siehe `withJobs`).
 */
export const professions: ProfessionDef[] = [
  // Epoche 1 (Urzeit)
  { id: 'gatherer', name: 'Sammler', female: 'Sammlerin', icon: 'food', ring: 1, desc: 'Beeren und Fasern, Lesesteine, Schilf am Ufer' },
  { id: 'woodcutter', name: 'Holzfäller', female: 'Holzfällerin', icon: 'axe', ring: 1, desc: 'Fällen im Wald, später auch Pflanzen' },
  { id: 'hunter', name: 'Jäger', female: 'Jägerin', icon: 'bow', ring: 1, desc: 'Fleisch, Fell und Knochen' },
  { id: 'fisher', name: 'Fischer', female: 'Fischerin', icon: 'fish', ring: 2, desc: 'Netze und Reusen am Fluss' },
  { id: 'farmer', name: 'Bauer', female: 'Bäuerin', icon: 'wheat', ring: 2, desc: 'Felder bestellen, Seile drehen' },
  // Phase 4c / Runde 3, Phase 2: Werkplatz (Steinwerkzeuge, Knochenspeer, Pfeilspitzen)
  { id: 'toolmaker', name: 'Werkzeugmacher', female: 'Werkzeugmacherin', icon: 'hammer', ring: 1, desc: 'Axt, Hammer, Grabstock, Schaber und Speer' },
  // Epoche 2 (Jungsteinzeit); der Hirte kommt mit der Weide in der Bronzezeit
  { id: 'herder', name: 'Hirte', female: 'Hirtin', icon: 'sheep', ring: 3, desc: 'Schafe, Hühner, Wolle und Stoff' },
  { id: 'stonemason', name: 'Steinmetz', female: 'Steinmetzin', icon: 'wall', ring: 2, desc: 'Fels brechen, Quader und Spitzen schlagen' },
  { id: 'carpenter', name: 'Zimmermann', female: 'Zimmerin', icon: 'saw', ring: 2, desc: 'Sägen, Leimen, Schäfte schnitzen' },
  { id: 'charcoaler', name: 'Köhler', female: 'Köhlerin', icon: 'coal', ring: 2, desc: 'Meiler für Holzkohle' },
  { id: 'tanner', name: 'Gerber', female: 'Gerberin', icon: 'hide', ring: 2, desc: 'Häute zu Leder, Leder zu Rüstung' },
  // Epoche 3 (Bronzezeit)
  { id: 'miner', name: 'Bergmann', female: 'Bergfrau', icon: 'ore', ring: 3, desc: 'Erz, Gold und Kohle aus dem Berg' },
  { id: 'smelter', name: 'Schmelzer', female: 'Schmelzerin', icon: 'fire', ring: 3, desc: 'Öfen für Bronze, Eisen und Stahl' },
  { id: 'smith', name: 'Schmied', female: 'Schmiedin', icon: 'anvil', ring: 3, desc: 'Werkzeuge und Klingen' },
  { id: 'bowyer', name: 'Bogenbauer', female: 'Bogenbauerin', icon: 'bow', ring: 3, desc: 'Bögen mit Sehne' },
  // Epoche 4 (Eisenzeit/Antike)
  { id: 'builder', name: 'Baumeister', female: 'Baumeisterin', icon: 'hammer', ring: 4, desc: 'Repariert schneller (ab Phase 8)' },
  { id: 'trader', name: 'Händler', female: 'Händlerin', icon: 'coin', ring: 4, desc: 'Münzen und Handel' },
  { id: 'scholar', name: 'Gelehrter', female: 'Gelehrte', icon: 'book', ring: 4, desc: 'Wissen, Schrift, Bücher' },
  { id: 'priest', name: 'Priester', female: 'Priesterin', icon: 'temple', ring: 4, desc: 'Glaube und Kultur' },
  { id: 'militia', name: 'Milizionär', female: 'Milizionärin', icon: 'shield', ring: 1, desc: 'Verteidigt das Dorf, lernt im Kampf', learn: 0.2 },
  // Moderne
  { id: 'mathematician', name: 'Mathematiker', female: 'Mathematikerin', icon: 'target', ring: 7, desc: 'Rechnen für Technik und Handel' },
  { id: 'engineer', name: 'Ingenieur', female: 'Ingenieurin', icon: 'gear', ring: 7, desc: 'Dampf, Fabriken, Kraftwerke' },
  { id: 'chemist', name: 'Chemiker', female: 'Chemikerin', icon: 'fire', ring: 8, desc: 'Pulver, Öl, Silizium' },
  { id: 'physicist', name: 'Physiker', female: 'Physikerin', icon: 'bolt', ring: 8, desc: 'Chips und Fusion' },
];

/** Beruf je Kettenglied. Jedes Glied mit Herstellung oder Umwandlung hat einen Beruf (Test). */
export const jobOfNode: Record<string, string> = {
  forester: 'woodcutter', lumberjack: 'woodcutter', sawmill: 'carpenter', platemill: 'carpenter',
  gatherer: 'gatherer', hunter: 'hunter', fisher: 'fisher', field: 'farmer',
  stonecollector: 'gatherer', quarry: 'stonemason', mason: 'stonemason',
  reedcutter: 'gatherer', ropery: 'farmer', workbench: 'toolmaker', toolsmith: 'smith',
  tipmaker: 'stonemason', fletcher: 'carpenter', bowyer: 'bowyer', armorer: 'tanner', weaponsmith: 'smith',
  coppermine: 'miner', tinmine: 'miner', smelter: 'smelter', foundry: 'smith',
  shepherd: 'herder', weaver: 'herder', chickens: 'herder', cattle: 'tanner',
  campfire: 'scholar', scribe: 'scholar', university: 'scholar',
  ironmine: 'miner', charcoal: 'charcoaler', bloomery: 'smelter', blastfurnace: 'smelter',
  goldpan: 'miner', goldmine: 'miner', mint: 'trader',
  marblequarry: 'stonemason', polisher: 'stonemason',
  steelworks: 'smelter', coalpit: 'miner',
  papermill: 'carpenter', printer: 'scholar', saltpeterworks: 'miner', powdermill: 'chemist',
  steamengine: 'engineer', factory: 'engineer',
  oilrig: 'miner', refinery: 'chemist', powerplant: 'engineer',
  sandpit: 'miner', siliconworks: 'chemist', chipfab: 'physicist', fusion: 'physicist',
  m_militia: 'militia',
  shrine: 'priest', priests: 'priest', theater: 'scholar', artists: 'stonemason',
};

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

/** Wohnhaus-Kategorie und Wohnhaus (ein einziges, jedes Level +5 Bewohnerplätze). */
export const houseCategory: CategoryDef = {
  id: 'g_house', realm: 'guilds', name: 'Wohnhaus', desc: 'Bewohner aufnehmen, Plätze schaffen', icon: 'village', ring: 1, layout: 'list', residents: true,
};

export const houseNode: NodeDef = {
  id: 'house', category: 'g_house', name: 'Wohnhaus', icon: 'village', hireLabel: 'Bauen', maxTier: 1, maxLevel: 20,
  desc: 'Ein einziges, großes Haus für alle Bewohner. Jedes Level: Platz für 5 weitere.',
  unlock: { stat: 'residents.bought', gte: 1 },
  hint: 'Noch ist in den Hütten Platz. Nimm erst einen Bewohner auf.',
  discoverText: 'Die Hütten werden eng – ein Wohnhaus schafft Platz.',
  effects: [{ type: 'stat', key: 'residents.cap', amount: 5, growth: 1 }],
  // Flacher Anstieg (×1,55 je Level), dafür bis Level 20; keine Zusatz-Rohstoffe der hohen Level
  cost: { tiers: [{ logs: 30 }], second: { food: 10 }, levelMult: 1.55, extras: false },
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
    if (!job) return n;
    const guild: Cond = { node: 'guild_' + job, level: 2 };
    const t2 = n.gates?.tier?.[2];
    return { ...n, job, gates: { ...n.gates, tier: { ...n.gates?.tier, 2: t2 ? { all: [t2, guild] } : guild } } };
  });
  const ringOf = (n: NodeDef) => n.ring ?? categories.find((c) => c.id === n.category)?.ring ?? 1;
  const profs = professions.map((p) => {
    const used = jobbed.filter((n) => n.job === p.id);
    return { ...p, ring: Math.min(p.ring, ...used.map(ringOf)) };
  });
  const cats: CategoryDef[] = [houseCategory];
  const guildNodes: NodeDef[] = [houseNode];
  for (const p of profs) {
    const used = jobbed.filter((n) => n.job === p.id);
    if (!used.length) continue; // nur Daten (z. B. Miliz, Mathematiker) – Gilde kommt mit dem ersten Glied
    const first = used[0];
    const cat = 'gj_' + p.id;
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
        desc: `Erfahrene zeigen es den Neuen: Bewohner lernen als ${p.name} schneller (+25 % je Level).`,
        unlock: { node: guild, level: 2 },
        hint: `Gilde auf Level 2.`,
        effects: [{ type: 'stat', key: 'learn%:' + p.id, amount: 0.25, growth: 1 }],
        cost: tiered(p.ring, 0.6),
      },
      {
        id: `talent_${p.id}_master`, category: cat, name: 'Meisterstück', icon: 'star',
        desc: `Wer ein Meisterstück abliefert, arbeitet besser: +8 % je Level für alle ${p.name}.`,
        unlock: { node: guild, level: 3 },
        hint: `Gilde auf Level 3.`,
        // Meisterstück: Level 1 braucht einen Bewohner, der in diesem Beruf Meister ist (Fähigkeit ≥ 60 %)
        gates: { level: { 1: { skill: p.id, gte: 0.6 } } },
        effects: [{ type: 'stat', key: 'job%:' + p.id, amount: 0.08, growth: 1 }],
        cost: tiered(p.ring, 1),
      },
    );
  }
  return { nodes: jobbed, professions: profs, categories: cats, guildNodes };
}
