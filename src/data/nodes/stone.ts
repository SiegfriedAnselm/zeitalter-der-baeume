import type { NodeDef } from '../../engine/types';

/** Stein: Steinsammler → Steinbruch → Steinmetz (Quader), Lager: Steinlager. */
export const stoneNodes: NodeDef[] = [
  {
    id: 'stonecollector', category: 'stone', name: 'Steinsammler', icon: 'stone', hireLabel: 'Einstellen',
    desc: 'Liest lose Steine am Flussufer auf.',
    // Runde 3: einzige Stein-Quelle der Urzeit (Steinbruch erst Jungsteinzeit) – 6 → 9 je Minute
    effects: [{ type: 'produce', res: 'stone', perMin: 9 }],
    cost: { tiers: [{ food: 15, logs: 10 }, { diggingstick: 4, food: 12 }, { iron: 4 }] },
  },
  {
    // Runde 3: Jungsteinzeit
    id: 'quarry', category: 'stone', name: 'Steinbruch', icon: 'hammer', hireLabel: 'Anlegen', ring: 2,
    desc: 'Bricht Steine direkt aus dem Fels.',
    unlock: { stat: 'made:stone', gte: 30 },
    hint: 'Am Hang liegt viel mehr Stein, als man aufsammeln kann.',
    discoverText: 'Am Hang wurde eine Felswand entdeckt. Ein Steinbruch lohnt sich.',
    effects: [{ type: 'produce', res: 'stone', perMin: 12 }],
    cost: { tiers: [{ planks: 25, food: 25 }, { chisel: 6, leather: 4 }, { iron: 6, coins: 3 }] },
  },
  {
    // Runde 3: Jungsteinzeit
    id: 'mason', category: 'stone', name: 'Steinmetz', icon: 'wall', hireLabel: 'Einstellen', ring: 2,
    desc: 'Behaut drei Steine zu einem Quader. Quader braucht man für Mauern und große Bauten.',
    unlock: { stat: 'made:stone', gte: 80 },
    hint: 'Behauene Steine halten besser als lose.',
    discoverText: 'Ein Steinmetz bietet seine Dienste an.',
    effects: [{ type: 'convert', input: { stone: 3 }, output: { blocks: 1 }, perMin: 3 }],
    cost: { tiers: [{ stone: 30, planks: 20 }, { chisel: 6, bronze: 4 }, { iron: 6, coins: 3 }] },
  },
  {
    id: 'stonestore', category: 'stone', name: 'Steinlager', icon: 'warehouse', hireLabel: 'Bauen',
    desc: 'Ein umzäunter Platz für Steine und Quader.',
    unlock: { stat: 'made:stone', gte: 40 },
    tease: { visible: 'stonecollector' },
    hint: 'Steine stapeln sich schnell.',
    effects: [{ type: 'storage', group: 'stone', amount: 60 }],
    cost: { tiers: [{ stone: 25, logs: 10 }, { blocks: 6, plates: 6 }, { iron: 6, blocks: 10 }] },
  },
];
