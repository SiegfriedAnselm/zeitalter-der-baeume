import type { NodeDef } from '../../engine/types';

/** Bronzezeit: Kupfermine, Zinnmine → Schmelze (Bronze) → Gießerei (Bronzewerkzeuge), Metalllager. */
export const bronzeNodes: NodeDef[] = [
  {
    id: 'coppermine', category: 'bronze', name: 'Kupfermine', icon: 'copper', hireLabel: 'Graben',
    desc: 'Fördert grünlich schimmerndes Kupfer.',
    effects: [{ type: 'produce', res: 'copper', perMin: 10 }],
    cost: { tiers: [{ stone: 60, planks: 30 }, { iron: 6, blocks: 8 }, { iron: 15, coins: 8 }] },
  },
  {
    id: 'tinmine', category: 'bronze', name: 'Zinnmine', icon: 'tin', hireLabel: 'Graben',
    desc: 'Zinn ist selten – aber ohne Zinn keine Bronze.',
    unlock: { stat: 'made:copper', gte: 20 },
    hint: 'Kupfer allein ist zu weich.',
    discoverText: 'Ein Händler erzählt von Zinn in den Hügeln.',
    effects: [{ type: 'produce', res: 'tin', perMin: 4 }],
    cost: { tiers: [{ stone: 60, food: 40 }, { iron: 6, leather: 5 }, { iron: 15, coins: 8 }] },
  },
  {
    id: 'smelter', category: 'bronze', name: 'Schmelze', icon: 'fire', hireLabel: 'Bauen',
    desc: 'Schmilzt drei Kupfer und ein Zinn zu zwei Bronze (24 s je Guss).',
    unlock: { stat: 'made:tin', gte: 5 },
    hint: 'Was passiert, wenn man Kupfer und Zinn zusammen schmilzt?',
    discoverText: 'Kupfer und Zinn zusammen geschmolzen: Bronze!',
    effects: [{ type: 'convert', input: { copper: 3, tin: 1 }, output: { bronze: 2 }, perMin: 2.5 }],
    cost: { tiers: [{ blocks: 15, copper: 30 }, { iron: 8, coal: 8 }, { iron: 20, coins: 10 }] },
  },
  {
    id: 'foundry', category: 'bronze', name: 'Gießerei', icon: 'anvil', hireLabel: 'Bauen',
    desc: 'Gießt Bronzewerkzeuge, eines nach dem anderen: Meißel und Sichel (Bronze + Stiel), Schere (zwei Bronze), Blasebalg (Leder mit Bronzedüse).',
    unlock: { stat: 'made:bronze', gte: 20 },
    hint: 'Aus Bronze lassen sich Formen gießen.',
    discoverText: 'Die ersten Bronzewerkzeuge! Damit wird alles leichter.',
    effects: [
      { type: 'convert', input: { bronze: 1, logs: 1 }, output: { chisel: 1 }, perMin: 2 },
      { type: 'convert', input: { bronze: 1, logs: 1 }, output: { sickle: 1 }, perMin: 2 },
      { type: 'convert', input: { bronze: 2 }, output: { shears: 1 }, perMin: 2 },
      { type: 'convert', input: { leather: 2, bronze: 1 }, output: { bellows: 1 }, perMin: 2 },
    ],
    cost: { tiers: [{ bronze: 25, blocks: 20 }, { iron: 8, coins: 4 }, { iron: 20, coins: 10 }] },
  },
  {
    id: 'metalstore', category: 'bronze', name: 'Metalllager', icon: 'warehouse', hireLabel: 'Bauen',
    desc: 'Verschließbarer Raum für Erze, Metalle und Werkzeuge.',
    unlock: { stat: 'made:copper', gte: 40 },
    tease: { visible: 'tinmine' },
    hint: 'Metall will sicher verwahrt sein.',
    effects: [{ type: 'storage', group: 'metal', amount: 80 }],
    cost: { tiers: [{ blocks: 20, planks: 20 }, { iron: 6, blocks: 10 }, { iron: 15, blocks: 20 }] },
  },
];

/** Eisenzeit: Eisenmine + Köhlerei (Kohle) → Rennofen → Hochofen. */
export const ironNodes: NodeDef[] = [
  {
    id: 'ironmine', category: 'iron', name: 'Eisenmine', icon: 'ore', hireLabel: 'Graben',
    desc: 'Fördert rostrotes Eisenerz.',
    effects: [{ type: 'produce', res: 'ironOre', perMin: 8 }],
    cost: { tiers: [{ chisel: 30, blocks: 30 }, { iron: 20, coins: 10 }] },
  },
  {
    id: 'charcoal', category: 'iron', name: 'Köhlerei', icon: 'coal', hireLabel: 'Bauen',
    desc: 'Verkohlt drei Stämme langsam zu zwei Kohle.',
    unlock: { node: 'ironmine' },
    hint: 'Für Eisen braucht es heißeres Feuer als für Bronze.',
    discoverText: 'Holz, langsam unter Erde verbrannt, wird zu Kohle – heiß genug für Eisen.',
    effects: [{ type: 'convert', input: { logs: 3 }, output: { coal: 2 }, perMin: 3 }],
    cost: { tiers: [{ stoneaxe: 20, logs: 60 }, { iron: 15, coins: 8 }] },
  },
  {
    id: 'bloomery', category: 'iron', name: 'Rennofen', icon: 'fire', hireLabel: 'Bauen',
    desc: 'Schmilzt zwei Eisenerz mit einer Kohle zu einem Eisen.',
    unlock: { stat: 'made:coal', gte: 5 },
    hint: 'Erz und Kohle – fehlt nur der Ofen.',
    discoverText: 'Der erste Rennofen glüht. Eisen!',
    effects: [{ type: 'convert', input: { ironOre: 2, coal: 1 }, output: { iron: 1 }, perMin: 3 }],
    cost: { tiers: [{ blocks: 40, bellows: 10 }, { iron: 20, coins: 10 }] },
  },
  {
    id: 'blastfurnace', category: 'iron', name: 'Hochofen', icon: 'tower', hireLabel: 'Bauen',
    desc: 'Größer und heißer: drei Eisenerz und eine Kohle werden zu zwei Eisen.',
    unlock: { stat: 'made:iron', gte: 60 },
    hint: 'Ein höherer Ofen wäre heißer …',
    discoverText: 'Baumeister schlagen einen Hochofen vor – mehr Eisen aus weniger Erz.',
    effects: [{ type: 'convert', input: { ironOre: 3, coal: 1 }, output: { iron: 2 }, perMin: 2 }],
    cost: { tiers: [{ iron: 50, blocks: 60 }, { iron: 40, coins: 20 }] },
  },
];

/** Gold: Goldwäsche → Goldmine → Münzprägung, Schatzkammer. */
export const goldNodes: NodeDef[] = [
  {
    id: 'goldpan', category: 'gold', name: 'Goldwäsche', icon: 'gold', hireLabel: 'Einrichten',
    desc: 'Wäscht Goldkörnchen aus dem Flusssand.',
    effects: [{ type: 'produce', res: 'gold', perMin: 2 }],
    cost: { tiers: [{ diggingstick: 25, food: 80 }, { iron: 15, coins: 10 }] },
  },
  {
    id: 'goldmine', category: 'gold', name: 'Goldmine', icon: 'ore', hireLabel: 'Graben',
    desc: 'Folgt der Goldader in den Berg.',
    unlock: { stat: 'made:gold', gte: 15 },
    hint: 'Das Gold im Fluss kommt irgendwoher …',
    discoverText: 'Die Goldkörner führen zu einer Ader im Berg.',
    effects: [{ type: 'produce', res: 'gold', perMin: 5 }],
    cost: { tiers: [{ iron: 40, pickaxe: 10 }, { iron: 30, coins: 20 }] },
  },
  {
    id: 'mint', category: 'gold', name: 'Münzprägung', icon: 'coin', hireLabel: 'Bauen',
    desc: 'Prägt aus zwei Gold fünf Münzen. Münzen sind die Sprache des Handels.',
    unlock: { stat: 'made:gold', gte: 40 },
    hint: 'Gold in Stücken ist unpraktisch.',
    discoverText: 'Das erste geprägte Geld des Dorfes!',
    effects: [{ type: 'convert', input: { gold: 2 }, output: { coins: 5 }, perMin: 2 }],
    cost: { tiers: [{ iron: 40, gold: 30 }, { iron: 30, gold: 20 }] },
  },
  {
    id: 'treasury', category: 'gold', name: 'Schatzkammer', icon: 'warehouse', hireLabel: 'Bauen',
    desc: 'Gut bewacht: Platz für Gold und Münzen.',
    unlock: { stat: 'made:gold', gte: 20 },
    tease: { visible: 'goldmine' },
    hint: 'Gold will bewacht werden.',
    effects: [{ type: 'storage', group: 'treasury', amount: 100 }],
    cost: { tiers: [{ blocks: 40, iron: 20 }, { iron: 30, blocks: 30 }] },
  },
];
