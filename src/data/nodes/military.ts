import type { Cond, NodeDef } from '../../engine/types';
import { combat } from '../combat';
import { tiered } from '../costs';

// ------------------------------------------------------------ Gebäude-Reich

export const buildingNodes: NodeDef[] = [
  // Dorfgebäude (ab 50 Brettern)
  {
    id: 'b_longhouse', category: 'b_village', name: 'Langhaus', icon: 'village', hireLabel: 'Bauen',
    desc: 'Mehr Leute unter einem Dach: +8 % Produktion je Level.',
    effects: [{ type: 'stat', key: 'prod%:*', amount: 0.08, growth: 1 }],
    cost: { tiers: [{ planks: 40, stone: 30, ropes: 8 }, { blocks: 20, bronze: 6 }, { iron: 15, blocks: 30 }] },
  },
  {
    id: 'b_camp', category: 'b_village', name: 'Holzfällerlager', icon: 'axe', hireLabel: 'Bauen',
    desc: 'Ausbau für die Holzfäller: +15 % Stämme und Bäume je Level.',
    unlock: { node: 'b_longhouse' },
    hint: 'Erst ein Langhaus.',
    effects: [
      { type: 'stat', key: 'prod%:logs', amount: 0.15, growth: 1 },
      { type: 'stat', key: 'prod%:trees', amount: 0.15, growth: 1 },
    ],
    cost: { tiers: [{ planks: 30, logs: 40, ropes: 6 }, { stoneaxe: 8, planks: 60 }, { iron: 10, plates: 20 }] },
  },
  {
    id: 'b_warehouse', category: 'b_village', name: 'Lagerhaus', icon: 'warehouse', hireLabel: 'Bauen',
    desc: '+10 % Platz in allen Lagern je Level.',
    unlock: { node: 'b_longhouse' },
    hint: 'Erst ein Langhaus.',
    effects: [{ type: 'stat', key: 'storage%:*', amount: 0.1, growth: 1 }],
    cost: { tiers: [{ planks: 50, stone: 50 }, { blocks: 30, bronze: 10 }, { iron: 20, blocks: 40 }] },
  },
  {
    id: 'b_windmill', category: 'b_village', name: 'Windmühle', icon: 'wheat', hireLabel: 'Bauen', ring: 2,
    desc: 'Mahlt das Korn der Felder: +10 % Nahrung je Level.',
    unlock: { age: 2 },
    hint: 'Ab der Bronzezeit.',
    effects: [
      { type: 'stat', key: 'prod%:food', amount: 0.1, growth: 1 },
    ],
    cost: { tiers: [{ planks: 80, bronze: 10 }, { iron: 10, blocks: 30 }, { iron: 30, coins: 10 }] },
  },
  {
    id: 'b_workshop', category: 'b_village', name: 'Werkstatt', icon: 'hammer', hireLabel: 'Bauen', ring: 4,
    desc: '−4 % Kosten aller Knoten je Level. Baut später Kriegsgerät.',
    unlock: { age: 4 },
    hint: 'Ab der Antike.',
    effects: [{ type: 'stat', key: 'cost%:*', amount: -0.04, growth: 1, tierFactor: 1.2 }],
    cost: tiered(4, 3),
  },
  // Militärgebäude (ab Bronzezeit)
  {
    id: 'b_barracks', category: 'b_military', name: 'Kaserne', icon: 'military', hireLabel: 'Bauen', ring: 2,
    desc: 'Bildet Fußtruppen aus. Jedes Level: +10 % Angriff der Fußtruppen.',
    unlock: { age: 2 },
    hint: 'Ab der Bronzezeit lassen sich Krieger ausbilden.',
    discoverText: 'Eine Kaserne ist möglich – das Dorf bekommt eigene Krieger.',
    effects: [{ type: 'stat', key: 'army.b_barracks%', amount: 0.1, growth: 1 }],
    cost: { tiers: [{ planks: 25, bronze: 10, food: 50 }, { iron: 12, leather: 15 }, { iron: 30, coins: 12 }] },
  },
  {
    id: 'b_range', category: 'b_military', name: 'Schießstand', icon: 'bow', hireLabel: 'Bauen', ring: 2,
    desc: 'Bildet Fernkämpfer aus. Jedes Level: +10 % Angriff der Fernkämpfer.',
    unlock: { node: 'b_barracks' },
    hint: 'Erst eine Kaserne.',
    effects: [{ type: 'stat', key: 'army.b_range%', amount: 0.1, growth: 1 }],
    cost: { tiers: [{ planks: 35, bronze: 15, arrows: 30 }, { iron: 15, planks: 100 }, { iron: 35, coins: 15 }] },
  },
  {
    id: 'b_stable', category: 'b_military', name: 'Stall', icon: 'horse', hireLabel: 'Bauen', ring: 3,
    desc: 'Pferde für Späher und Reiter. Jedes Level: +10 % Angriff der Reiterei.',
    unlock: { all: [{ age: 3 }, { node: 'b_barracks' }] },
    hint: 'Ab der Eisenzeit, mit Kaserne.',
    effects: [{ type: 'stat', key: 'army.b_stable%', amount: 0.1, growth: 1 }],
    cost: { tiers: [{ planks: 80, iron: 15, leather: 20 }, { iron: 40, coins: 15 }, { iron: 100, coins: 40 }] },
  },
  {
    id: 'b_smithy', category: 'b_military', name: 'Schmiede', icon: 'anvil', hireLabel: 'Bauen', ring: 3,
    desc: 'Bessere Waffen und Rüstungen: +8 % Angriff und Verteidigung aller Einheiten je Level.',
    unlock: { all: [{ age: 3 }, { node: 'b_barracks' }] },
    hint: 'Ab der Eisenzeit, mit Kaserne.',
    effects: [
      { type: 'stat', key: 'army.atk%', amount: 0.08, growth: 1 },
      { type: 'stat', key: 'army.def%', amount: 0.08, growth: 1 },
    ],
    cost: { tiers: [{ iron: 25, coal: 25, tongs: 5 }, { iron: 60, coins: 20 }, { iron: 150, coins: 50 }] },
  },
];

// ------------------------------------------------------------ Militär-Reich

const catOfBuilding: Record<string, string> = {
  b_barracks: 'm_infantry',
  b_range: 'm_ranged',
  b_stable: 'm_cavalry',
  b_workshop: 'm_siege',
};

/**
 * Ausrüstung aus der Waffenkammer (bis zum Mittelalter, danach Feuerwaffen und Fabrikware):
 * Fernkämpfer Pfeile und Bögen ab Stufe I, Schleuderer statt Bögen und Pfeilen geschliffene Spitzen als Wurfgeschosse;
 * Fußtruppen und Reiterei Rüstungen ab Stufe II, Schwerter ab der Eisenzeit.
 */
function unitGear(u: { id: string; building: string; ring: number }, r: number): Record<string, number> {
  if (r > 5 || u.building === 'b_workshop') return {};
  const k = r - u.ring + 1;
  if (u.building === 'b_range') return u.id === 'sling' ? { arrowheads: 6 * k } : { arrows: 8 * k, bows: 2 * k };
  const out: Record<string, number> = {};
  if (r > u.ring) out.armor = 3 * (r - u.ring);
  if (r >= 3) out.swords = 2 * (r - 2);
  return out;
}

function unitNodes(): NodeDef[] {
  const out: NodeDef[] = [];
  for (const u of combat.units) {
    const cat = catOfBuilding[u.building];
    const base: Cond = { all: [{ node: u.building }, { age: u.ring }] };
    const trained = (lv: number): Cond => ({ node: `u_${u.id}`, level: lv });
    const stat = (key: string, name: string, icon: string, desc: string, lv: number, amount: number, fame: number): NodeDef => ({
      id: `u_${u.id}_${key}`,
      category: cat,
      group: u.id,
      ring: u.ring,
      name: `${name}`,
      icon,
      desc,
      unlock: trained(lv),
      tease: trained(Math.max(1, lv - 1)),
      hint: `Trupp ${u.name} auf Level ${lv}.`,
      effects: [{ type: 'stat', key: `unit.${u.id}.${key}%`, amount }],
      cost: tiered(u.ring, 0.6, (r) => ({ fame: Math.round(fame * Math.pow(3, r - u.ring) * Math.pow(2.5, u.ring - 2)) })),
    });
    out.push({
      id: `u_${u.id}`,
      category: cat,
      group: u.id,
      ring: u.ring,
      name: u.name,
      icon: u.range ? 'bow' : u.building === 'b_stable' ? 'horse' : 'sword',
      hireLabel: 'Ausbilden',
      desc: `${u.desc} Jedes Level: mehr Krieger im Trupp.`,
      unlock: base,
      tease: u.ring > 2 ? { node: u.building } : undefined,
      hint: `Ab Zeitalter ${u.ring}.`,
      discoverText: `Neue Einheit: ${u.name}.`,
      effects: [{ type: 'stat', key: `unit.${u.id}.size`, amount: 2, growth: 0.5, tierFactor: 3.5 }],
      cost: tiered(u.ring, 1, (r) => unitGear(u, r)),
    });
    out.push(stat('atk', 'Angriff', 'sword', 'Härter zuschlagen.', 1, 0.2, 10));
    out.push(stat('def', 'Verteidigung', 'shield', 'Weniger Verluste an der Mauer.', 2, 0.2, 10));
    out.push(stat('hp', 'Leben', 'heart', 'Halten länger durch.', 2, 0.2, 10));
    out.push(stat('speed', 'Tempo', 'bolt', u.range ? 'Schneller in Stellung.' : 'Fangen Gegner früher ab.', 3, 0.2, 15));
  }
  return out;
}

export const militaryNodes: NodeDef[] = unitNodes();
