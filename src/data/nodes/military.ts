import { balance } from '../balance';
import type { Cond, NodeDef } from '../../engine/types';
import { combat } from '../combat';
import { tiered } from '../costs';

// ------------------------------------------------------------ Gebäude-Reich

/** Militärgebäude (Phase 5): Plätze für Soldaten, Ausbildungstempo und etwas Angriff je Level. */
function barracksEffects(id: string, cap: number): NodeDef['effects'] {
  return [
    { type: 'stat', key: 'army.cap.' + id, amount: cap, growth: 1, tierFactor: 2.5 },
    { type: 'stat', key: 'train%:' + id, amount: 0.1, growth: 1 },
    { type: 'stat', key: `army.${id}%`, amount: 0.05, growth: 1 },
  ];
}

export const buildingNodes: NodeDef[] = [
  // Dorfgebäude (ab 150 Holz)
  {
    id: 'b_townhall', category: 'b_village', name: 'Rathaus', icon: 'village', hireLabel: 'Bauen',
    desc: 'Das Herz des Dorfes: Hier wird geplant und verteilt. +8 % Produktion je Level. Bauarbeiter im Rathaus sind Bauplätze: Jeder baut ein Gebäude gleichzeitig.',
    // Runde 3, Phase 3.6: Bauarbeiter-Plätze je Epoche (1 in der Urzeit … 5 in Epoche 10)
    builders: true,
    slotsByAge: balance.build.slots,
    effects: [{ type: 'stat', key: 'prod%:*', amount: 0.08, growth: 1 }],
    cost: { tiers: [{ logs: 50, stone: 30, ropes: 8 }, { blocks: 20, bronze: 6 }, { iron: 15, blocks: 30 }] },
  },
  {
    id: 'b_camp', category: 'b_village', name: 'Holzfällerlager', icon: 'axe', hireLabel: 'Bauen',
    desc: 'Ausbau für die Holzfäller: +15 % Holz und Bäume je Level.',
    unlock: { node: 'b_townhall' },
    hint: 'Erst ein Rathaus.',
    effects: [
      { type: 'stat', key: 'prod%:logs', amount: 0.15, growth: 1 },
      { type: 'stat', key: 'prod%:trees', amount: 0.15, growth: 1 },
    ],
    cost: { tiers: [{ logs: 60, ropes: 6 }, { stoneaxe: 8, planks: 60 }, { iron: 10, plates: 20 }] },
  },
  {
    // Runde 3: Jungsteinzeit (Sesshaftigkeit)
    // Runde 3, Phase 2.9: im Dorf-Ast Lagerung
    id: 'b_warehouse', category: 'st_raw', name: 'Lagerhaus', icon: 'warehouse', hireLabel: 'Bauen', ring: 2,
    desc: '+10 % Platz in allen Lagern je Level.',
    unlock: { node: 'b_townhall' },
    hint: 'Erst ein Rathaus.',
    effects: [{ type: 'stat', key: 'storage%:*', amount: 0.1, growth: 1 }],
    cost: { tiers: [{ planks: 50, stone: 50 }, { blocks: 30, bronze: 10 }, { iron: 20, blocks: 40 }] },
  },
  {
    // Runde 3: Windkraft gehört ins Mittelalter (PK); die Mühle der Eisenzeit kommt in Phase 6
    id: 'b_windmill', category: 'b_village', name: 'Windmühle', icon: 'wheat', hireLabel: 'Bauen', ring: 5,
    desc: 'Mahlt das Korn der Felder: +10 % Nahrung je Level.',
    unlock: { age: 5 },
    hint: 'Ab dem Mittelalter.',
    effects: [
      { type: 'stat', key: 'prod%:food', amount: 0.1, growth: 1 },
    ],
    cost: { tiers: [{ planks: 80, steel: 10 }, { iron: 10, books: 6 }, { iron: 30, coins: 10 }] },
  },
  {
    id: 'b_workshop', category: 'b_village', name: 'Werkstatt', icon: 'hammer', hireLabel: 'Bauen', ring: 4,
    desc: '−4 % Kosten aller Knoten je Level. Baut später Kriegsgerät.',
    unlock: { age: 4 },
    hint: 'Ab der Eisenzeit (Antike).',
    effects: [{ type: 'stat', key: 'cost%:*', amount: -0.04, growth: 1, tierFactor: 1.2 }, { type: 'stat', key: 'army.cap.b_workshop', amount: 2, growth: 1, tierFactor: 2.5 }],
    cost: tiered(4, 3),
  },
  // Militärgebäude (Runde 3: Kaserne und Schießhaus spät in der Urzeit, nach der Palisade)
  {
    id: 'b_barracks', category: 'b_military', name: 'Kaserne', icon: 'military', hireLabel: 'Bauen',
    desc: 'Bildet Fußtruppen aus. Jedes Level: Platz für 4 weitere Soldaten, schnellere Ausbildung, +5 % Angriff der Fußtruppen.',
    hint: 'Nach der Palisade lassen sich Krieger ausbilden.',
    discoverText: 'Eine Kaserne ist möglich – das Dorf bekommt eigene Krieger.',
    effects: barracksEffects('b_barracks', 4),
    // Runde 3, Phase 2: aus Urzeit-Gütern (Fell statt Leder). Phase 2.9: auch Stein; Stufe IV Eisen, Stufe V Stahl
    cost: { tiers: [{ logs: 50, stone: 30, food: 40, fur: 10 }, { planks: 30, blocks: 10, ropes: 8 }, { bronze: 12, blocks: 20, armor: 10, bronzespear: 8 }, { iron: 15, blocks: 30, armor: 15 }, { steel: 10, iron: 25, marble: 20 }] },
  },
  {
    id: 'b_range', category: 'b_military', name: 'Schießhaus', icon: 'bow', hireLabel: 'Bauen',
    desc: 'Bildet Fernkämpfer aus (früher Schießstand). Jedes Level: Platz für 4 weitere Schützen, schnellere Ausbildung, +5 % Angriff der Fernkämpfer.',
    unlock: { node: 'b_barracks' },
    hint: 'Erst eine Kaserne.',
    effects: barracksEffects('b_range', 4),
    // Runde 3, Phase 2.9: Zielscheiben aus Holz und Seil, Spitzen zum Üben – auf jeder Stufe; ab Stufe IV Eisen, V Stahl
    cost: { tiers: [{ logs: 60, arrowheads: 12, bones: 10, ropes: 8 }, { planks: 40, ropes: 12, arrowheads: 20, blocks: 10 }, { bronze: 15, ropes: 20, arrows: 20, bows: 6, linen: 8 }, { iron: 15, ropes: 30, arrows: 40, bows: 10 }, { steel: 10, iron: 25, arrows: 60 }] },
  },
  {
    id: 'b_stable', category: 'b_military', name: 'Stall', icon: 'horse', hireLabel: 'Bauen', ring: 3,
    desc: 'Pferde für Streitwagen und Reiter. Jedes Level: Platz für 3 weitere Reiter, schnellere Ausbildung, +5 % Angriff der Reiterei.',
    unlock: { all: [{ age: 3 }, { node: 'b_barracks' }] },
    hint: 'Ab der Bronzezeit (Streitwagen), mit Kaserne.',
    effects: barracksEffects('b_stable', 3),
    // Runde 3, Phase 2.9: Stufe II mit Steinfundament, Stufe III Stahl
    // Runde 3, Phase 5: Lanzen (Bronzespeer) für die ersten Späher
    cost: { tiers: [{ planks: 80, bronze: 15, leather: 20, bronzespear: 6 }, { iron: 40, blocks: 30, coins: 15 }, { steel: 15, iron: 60, coins: 40 }] },
  },
  {
    id: 'b_smithy', category: 'b_military', name: 'Schmiede', icon: 'anvil', hireLabel: 'Bauen', ring: 4,
    desc: 'Bessere Waffen und Rüstungen: +8 % Angriff und Verteidigung aller Einheiten je Level.',
    unlock: { all: [{ age: 4 }, { node: 'b_barracks' }] },
    hint: 'Ab der Eisenzeit, mit Kaserne.',
    effects: [
      { type: 'stat', key: 'army.atk%', amount: 0.08, growth: 1 },
      { type: 'stat', key: 'army.def%', amount: 0.08, growth: 1 },
    ],
    // Runde 3, Phase 2.9: Esse aus Stein, ab Stufe II Stahl
    cost: { tiers: [{ iron: 25, coal: 25, blocks: 20, tongs: 5 }, { steel: 12, iron: 60, coins: 20 }, { steel: 30, iron: 150, coins: 50 }] },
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
  if (r > u.ring && r >= 3) out.armor = 3 * (r - u.ring); // Rüstung (Leder) ab der Bronzezeit
  if (r >= 4) out.swords = 2 * (r - 3); // Schwerter ab der Eisenzeit (Epoche 4)
  return out;
}

function unitNodes(): NodeDef[] {
  const out: NodeDef[] = [];
  for (const u of combat.units) {
    const cat = catOfBuilding[u.building];
    // Runde 3, Phase 2.8: Einheitenlinien (UMBAU-PLAN 2.8) – die nächste Einheit desselben Gebäudes ist die nächste
    // Stufe: Keulenkrieger → Speerträger → Schwertkämpfer …, Schleuderer → Bogenschützen …
    const line = combat.units.filter((x) => x.building === u.building).sort((a, b) => a.ring - b.ring);
    const prevUnit = line[line.indexOf(u) - 1];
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
      cost: tiered(u.ring, 0.6, (r) => ({ fame: Math.max(1, Math.round(fame * Math.pow(3, r - u.ring) * Math.pow(2.5, u.ring - 2))) })),
      // Runde 3, Phase 2.8: Angriff I → II → III als eigene Knoten im Blatt der Einheit; höchstens drei Stufen
      maxTier: 3,
    });
    out.push({
      id: `u_${u.id}`,
      category: cat,
      group: u.id,
      ring: u.ring,
      name: u.name,
      icon: u.range ? 'bow' : u.building === 'b_stable' ? 'horse' : 'sword',
      hireLabel: 'Drillen',
      after: prevUnit ? `u_${prevUnit.id}` : undefined,
      maxTier: 1,
      desc: `${u.desc} Level 1 erlaubt die Ausbildung, jedes Level: +10 % Angriff, Verteidigung und Leben.`,
      unlock: base,
      tease: u.ring > 1 ? { node: u.building } : undefined,
      hint: `Ab Epoche ${u.ring}.`,
      discoverText: `Neue Einheit: ${u.name}.`,
      // Phase 5: Die Truppgröße kommt aus der Ausbildung; Level verbessern die Werte (Drill)
      effects: (['atk', 'def', 'hp'] as const).map((k) => ({ type: 'stat' as const, key: `unit.${u.id}.${k}%`, amount: 0.1, growth: 1, tierFactor: 2 })),
      cost: tiered(u.ring, 1, (r) => unitGear(u, r)),
    });
    out.push(stat('atk', 'Angriff', 'sword', 'Härter zuschlagen.', 1, 0.2, 10));
    out.push(stat('def', 'Verteidigung', 'shield', 'Weniger Verluste an der Mauer.', 2, 0.2, 10));
    out.push(stat('hp', 'Leben', 'heart', 'Halten länger durch.', 2, 0.2, 10));
    out.push(stat('speed', 'Tempo', 'bolt', u.range ? 'Schneller in Stellung.' : 'Fangen Gegner früher ab.', 3, 0.2, 15));
  }
  return out;
}

/**
 * Bürgerwehr (Phase 5): Bewohner als Miliz. Jedes Level 2 Plätze (× Stufe). Die Miliz kämpft ohne Kosten mit,
 * lernt im Kampf (Kampferfahrung) und wird verwundet statt getötet – fehlt dafür aber bei der Arbeit.
 */
export const militiaNode: NodeDef = {
  id: 'm_militia', category: 'm_guard', name: 'Bürgerwehr', icon: 'shield', hireLabel: 'Aufstellen', ring: 1,
  slotsPerLevel: 2,
  desc: 'Bewohner greifen zur Waffe: 2 Plätze je Level, +8 % Kampfkraft der Miliz je Level. Kostet keine Ausrüstung, niemand stirbt – Verwundete fehlen eine Weile bei der Arbeit und beim Kampf.',
  unlock: { node: 'b_barracks' },
  hint: 'Mit der Kaserne können sich Bewohner zur Bürgerwehr melden.',
  discoverText: 'Die Bewohner wollen ihr Dorf selbst verteidigen – eine Bürgerwehr ist möglich.',
  effects: [{ type: 'stat', key: 'militia%', amount: 0.08, growth: 1 }],
  cost: tiered(1, 0.8),
};

export const militaryNodes: NodeDef[] = [militiaNode, ...unitNodes()];
