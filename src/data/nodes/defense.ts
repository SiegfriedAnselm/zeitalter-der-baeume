import type { ChoiceDef, CostDef, NodeDef } from '../../engine/types';
import { combat } from '../combat';
import { tiered } from '../costs';

/** Turm-Knoten: Grundschaden je Zeitalter, Kosten aus den Rohstoffen ihres Zeitalters. */
const towerData: Array<{ id: string; ring: number; dps: number; icon: string; desc: string; cost: CostDef }> = [
  { id: 'wood', ring: 1, dps: 4, icon: 'tower', desc: 'Ein Bogenschütze auf einem Holzgerüst. Trifft auch Vögel.', cost: { tiers: [{ logs: 20, stone: 10 }, { stonehammer: 6, blocks: 6, arrows: 12 }, { iron: 6, coins: 3 }], second: { arrows: 4 } } },
  { id: 'bow', ring: 2, dps: 10, icon: 'bow', desc: 'Mehrere Schützen, große Reichweite.', cost: { tiers: [{ bronze: 20, planks: 30, arrows: 20 }, { iron: 8, coins: 4 }, { iron: 20, coins: 10 }] } },
  { id: 'fire', ring: 3, dps: 16, icon: 'fire', desc: 'Schleudert brennendes Pech auf zwei Gegner zugleich.', cost: { tiers: [{ iron: 30, coal: 30 }, { iron: 30, coins: 15 }] } },
  { id: 'ballista', ring: 4, dps: 45, icon: 'bow', desc: 'Riesige Armbrust, durchschlägt Rüstung.', cost: tiered(4, 3) },
  { id: 'trebuchet', ring: 5, dps: 70, icon: 'stone', desc: 'Wirft Felsbrocken weit über das Feld. Trifft keine Fliegenden.', cost: tiered(5, 3) },
  { id: 'cannon', ring: 6, dps: 180, icon: 'bolt', desc: 'Donnernde Kanonen gegen Gruppen.', cost: tiered(6, 3) },
  { id: 'mortar', ring: 7, dps: 350, icon: 'target', desc: 'Steilfeuer auf viele Gegner. Trifft keine Fliegenden.', cost: tiered(7, 3) },
  { id: 'tesla', ring: 8, dps: 900, icon: 'bolt', desc: 'Blitze springen von Gegner zu Gegner.', cost: tiered(8, 3) },
  { id: 'laser', ring: 9, dps: 3500, icon: 'star', desc: 'Ein Strahl, der alles durchschneidet.', cost: tiered(9, 3) },
];

const towerNodes: NodeDef[] = towerData.map((t, i) => {
  const def = combat.towers.find((x) => x.id === t.id)!;
  return {
    id: def.node,
    category: 'def_towers',
    ring: t.ring,
    name: def.name,
    icon: t.icon,
    hireLabel: 'Bauen',
    desc: `${t.desc} Reichweite ${def.range} m.`,
    unlock: i === 0 ? undefined : { age: t.ring },
    hint: `Neuer Turmtyp im Zeitalter ${t.ring}.`,
    discoverText: i === 0 ? undefined : `Ein neuer Turmtyp ist möglich: ${def.name}.`,
    effects: [
      { type: 'stat', key: `tw.${t.id}.dps`, amount: t.dps },
      ...(t.id === 'ballista' ? [{ type: 'stat' as const, key: 'tw.ballista.armorPen', amount: 0.3, growth: 0, tierFactor: 1 }] : []),
    ],
    cost: t.cost,
  };
});

/** Spezialisierung je Turm (eine Wahl, bis Prestige fest). */
const specChoices: ChoiceDef[] = combat.towers.map((t) => {
  const node = `tw_${t.id}`;
  const options = [
    { id: 'range', name: 'Reichweite', desc: '+20 m Reichweite', icon: 'target', effects: [{ type: 'stat' as const, key: `tw.${t.id}.range`, amount: 20 }] },
    { id: 'multi', name: 'Mehrfachschuss', desc: '+2 Ziele gleichzeitig', icon: 'bow', effects: [{ type: 'stat' as const, key: `tw.${t.id}.targets`, amount: 2 }] },
    { id: 'damage', name: 'Schaden', desc: '+60 % Schaden', icon: 'sword', effects: [{ type: 'stat' as const, key: `tw.${t.id}.dps%`, amount: 0.6 }] },
    t.id === 'fire'
      ? { id: 'burn', name: 'Brand', desc: 'Alle Gegner in Reichweite brennen (50 % des Schadens zusätzlich)', icon: 'fire', effects: [{ type: 'stat' as const, key: `tw.${t.id}.burn%`, amount: 0.5 }] }
      : t.id === 'tesla'
        ? { id: 'chain', name: 'Kettenblitz', desc: '+5 Ziele – der Blitz springt weiter', icon: 'bolt', effects: [{ type: 'stat' as const, key: `tw.${t.id}.targets`, amount: 5 }] }
        : { id: 'slow', name: 'Verlangsamung', desc: 'Getroffene Gegner −30 % Tempo', icon: 'clock', effects: [{ type: 'stat' as const, key: `tw.${t.id}.slow`, amount: 0.3 }] },
  ];
  return {
    id: `spec_${t.id}`,
    category: 'def_towers',
    name: `Spezialisierung: ${t.name}`,
    desc: 'Eine Wahl pro Turmtyp – sie gilt bis zum Prestige.',
    icon: 'gear',
    unlock: { node, level: 2 },
    options,
  };
});

export const defenseChoices: ChoiceDef[] = specChoices;

export const defenseNodes: NodeDef[] = [
  // ---------------------------------------------------------------- Mauern
  {
    id: 'd_wall', category: 'def_walls', name: 'Mauer', icon: 'wall', hireLabel: 'Errichten',
    desc: 'Hält die Gegner auf. Fällt die Mauer, wird geplündert.',
    tierNames: ['Palisade', 'Steinmauer', 'Burgmauer', 'Festungsmauer', 'Bastion', 'Sternschanze', 'Stahlbeton', 'Bunker', 'Kraftfeld'],
    effects: [{ type: 'stat', key: 'wall.hp', amount: 150 }],
    // Ab Level 2 Seile zum Binden der Pfähle – Level 1 geht vor der ersten Welle ohne Seile.
    cost: { tiers: [{ logs: 25 }, { blocks: 10, bronze: 4 }, { iron: 10, blocks: 15 }], second: { ropes: 2 } },
  },
  {
    id: 'd_repair', category: 'def_walls', name: 'Ausbesserung', icon: 'hammer',
    desc: 'Flickt die Mauer während des Kampfes.',
    unlock: { node: 'd_wall' },
    effects: [{ type: 'stat', key: 'wall.repair', amount: 3 }],
    cost: { tiers: [{ logs: 20, food: 20 }, { stonehammer: 5, food: 40 }, { iron: 8, food: 90 }] },
  },
  {
    id: 'd_crenel', category: 'def_walls', name: 'Zinnen', icon: 'tower',
    desc: '+10 % Schaden aller Türme je Level.',
    unlock: { node: 'tw_wood', level: 2 },
    hint: 'Erst den Holzturm auf Level 2 bringen.',
    effects: [{ type: 'stat', key: 'tower%', amount: 0.1, growth: 1 }],
    cost: { tiers: [{ stone: 40, planks: 20 }, { blocks: 15, chisel: 5 }, { iron: 12, blocks: 20 }] },
  },
  {
    id: 'd_bell', category: 'def_walls', name: 'Wachglocke', icon: 'wave', hireLabel: 'Aufhängen', maxLevel: 1, maxTier: 1,
    desc: 'Läutet, sobald die nächste Welle naht: Wellen starten automatisch nach der Pause. Nach einer Niederlage hält sie an.',
    unlock: { stat: 'waves.won', gte: 5 },
    hint: 'Nach fünf gewonnenen Wellen weiß das Dorf, wann der Feind kommt.',
    discoverText: 'Ein Wächter schlägt eine Glocke vor: Dann muss niemand mehr Wellen ausrufen.',
    effects: [{ type: 'stat', key: 'waves.auto', amount: 1, growth: 0, tierFactor: 1 }],
    cost: { tiers: [{ planks: 60, stone: 40 }] },
  },
  {
    id: 'd_feast', category: 'def_walls', name: 'Siegesfeier', icon: 'star',
    desc: '+10 % Ruhm aus Wellen je Level.',
    unlock: { stat: 'waves.won', gte: 10 },
    hint: 'Wer oft siegt, sollte feiern.',
    effects: [{ type: 'stat', key: 'fame%', amount: 0.1, growth: 1 }],
    cost: { tiers: [{ food: 80, planks: 40 }, { food: 120, sickle: 8, cloth: 6 }, { food: 240, coins: 10 }] },
  },
  // ---------------------------------------------------------------- Türme
  ...towerNodes,
  // ---------------------------------------------------------------- Aufklärung
  // Gegner-Wissen gibt es nur durch Aufklärung. Welches Wissen ab welchem Level kommt, steht hier (Effekt „intel“).
  {
    id: 'sc_scout', category: 'def_scout', name: 'Spähtrupp', icon: 'target', hireLabel: 'Aussenden',
    desc: 'Schleicht sich ans Lager der Gegner. Level 1: wie viele und welche Gegner kommen. Level 2: ihr Leben und ihr Schaden.',
    effects: [
      { type: 'intel', info: 'count', level: 1 },
      { type: 'intel', info: 'vitals', level: 2 },
      { type: 'stat', key: 'fame%', amount: 0.03, growth: 1 },
    ],
    cost: tiered(1, 0.5),
  },
  {
    id: 'sc_ranger', category: 'def_scout', name: 'Kundschafter', icon: 'bow', hireLabel: 'Anwerben', after: 'sc_scout',
    desc: 'Beobachtet die Gegner tagelang. Level 1: Tempo, Rüstung und wer fliegt. Level 3: die Werte des nächsten Bosses. Lockt Gegner auf Umwege (langsamer).',
    unlock: { node: 'sc_scout', level: 2 },
    hint: 'Ein Spähtrupp sieht nur, was offen daliegt.',
    discoverText: 'Ein erfahrener Kundschafter bietet an, die Gegner länger zu beobachten.',
    effects: [
      { type: 'intel', info: 'traits', level: 1 },
      { type: 'intel', info: 'boss', level: 3 },
      { type: 'stat', key: 'enemy.slow%', amount: 0.02, growth: 1 },
    ],
    cost: tiered(1, 1.2, (r): Record<string, number> => (r === 1 ? { logs: 40 } : {})),
  },
  {
    id: 'sc_council', category: 'def_scout', name: 'Kriegsrat', icon: 'crown', hireLabel: 'Einberufen', after: 'sc_ranger',
    desc: 'Die Ältesten werten alle Berichte aus. Level 1: auch die übernächste Welle. Level 3: eine Sieg-Prognose vor jeder Welle. Bessere Pläne für die Türme.',
    unlock: { node: 'sc_ranger', level: 3 },
    hint: 'Wenn alle Berichte zusammenkämen …',
    discoverText: 'Die Ältesten wollen einen Kriegsrat bilden.',
    effects: [
      { type: 'intel', info: 'next', level: 1 },
      { type: 'intel', info: 'forecast', level: 3 },
      { type: 'stat', key: 'tower%', amount: 0.03, growth: 1 },
    ],
    cost: tiered(1, 3, (r): Record<string, number> => (r === 1 ? { plates: 8 } : {})),
  },
  // ---------------------------------------------------------------- Fallen
  {
    id: 'trap_pits', category: 'def_traps', name: 'Gruben', icon: 'trap',
    desc: 'Verdeckte Gruben vor der Mauer: Gegner am Boden werden langsamer.',
    effects: [{ type: 'stat', key: 'trap.slow%', amount: 0.1, growth: 0.5, tierFactor: 1.25 }],
    cost: { tiers: [{ logs: 15, food: 10 }, { diggingstick: 5, logs: 40 }, { iron: 6 }] },
  },
  {
    id: 'trap_spikes', category: 'def_traps', name: 'Fußangeln', icon: 'trap',
    desc: 'Spitze Hölzer verletzen alle Gegner am Boden, die näher als 25 m kommen.',
    unlock: { node: 'trap_pits' },
    effects: [{ type: 'stat', key: 'trap.dps', amount: 1.5 }],
    cost: { tiers: [{ planks: 20, stone: 20 }, { bronze: 6, blocks: 6 }, { iron: 8, coal: 8 }] },
  },
  {
    id: 'trap_pitch', category: 'def_traps', name: 'Pech', icon: 'fire', ring: 2,
    desc: 'Brennendes Pech auf dem Boden – viel Schaden auf nahe Gegner.',
    unlock: { age: 2 },
    hint: 'Mit Bronzezeit-Handwerk lässt sich Pech kochen.',
    effects: [{ type: 'stat', key: 'trap.dps', amount: 6 }],
    cost: { tiers: [{ logs: 40, bronze: 10 }, { iron: 10, coal: 10 }, { iron: 25, coins: 10 }] },
  },
  {
    id: 'trap_mines', category: 'def_traps', name: 'Minen', icon: 'bolt', ring: 7,
    desc: 'Sprengsätze im Boden.',
    unlock: { age: 7 },
    hint: 'Erst im Industriezeitalter.',
    effects: [{ type: 'stat', key: 'trap.dps', amount: 400 }],
    cost: tiered(7, 2),
  },
];
