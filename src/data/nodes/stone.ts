import type { NodeDef } from '../../engine/types';

/**
 * Stein: Steinsammler (Urzeit, Lesesteine, selten Feuerstein) → Steinbruch → Steinmetz (Quader, beide Jungsteinzeit),
 * Lager: Steinlager (auch für Feuerstein).
 */
export const stoneNodes: NodeDef[] = [
  {
    id: 'stonecollector', category: 'stone', name: 'Steinsammler', icon: 'stone', hireLabel: 'Einstellen',
    desc: 'Liest lose Steine am Flussufer auf – für Feuerstellen, Palisade und Steinhammer. Selten ist ein Feuerstein dabei (etwa jeder zwölfte).',
    // Runde 3: einzige Stein-Quelle der Urzeit (Steinbruch erst Jungsteinzeit), 9 je Minute; Phase 2: dazu selten Feuerstein
    effects: [{ type: 'produce', res: 'stone', perMin: 9, byproducts: { flint: 1 / 12 } }],
    cost: { tiers: [{ food: 15, logs: 10 }, { diggingstick: 4, food: 12 }, { iron: 4 }] },
  },
  {
    // Runde 3: Jungsteinzeit
    id: 'quarry', category: 'stone', name: 'Steinbruch', icon: 'hammer', hireLabel: 'Anlegen', ring: 2,
    desc: 'Bricht Steine direkt aus dem Fels – ab und zu fällt dabei ein fertiger Quader ab.',
    unlock: { stat: 'made:stone', gte: 30 },
    hint: 'Am Hang liegt viel mehr Stein, als man aufsammeln kann.',
    discoverText: 'Am Hang wurde eine Felswand entdeckt. Ein Steinbruch lohnt sich.',
    // Runde 3, Phase 5: Ein Ochse am Göpel zieht die Blöcke aus dem Bruch (+40 %)
    energy: { ox: 0.4 },
    // Runde 3, Phase 5: zweite Quader-Quelle neben dem Steinmetz (1 Quader je 12 Steine) – Quader fehlten 60–80 % der Zeit
    effects: [{ type: 'produce', res: 'stone', perMin: 12, byproducts: { blocks: 1 / 12 } }],
    cost: { tiers: [{ planks: 25, food: 25 }, { chisel: 6, leather: 4 }, { iron: 6, coins: 3 }] },
  },
  {
    // Runde 3: Jungsteinzeit
    id: 'mason', category: 'stone', name: 'Steinmetz', icon: 'wall', hireLabel: 'Einstellen', ring: 2,
    desc: 'Behaut zwei Steine zu einem Quader. Quader braucht man für Mauern und große Bauten.',
    unlock: { stat: 'made:stone', gte: 80 },
    hint: 'Behauene Steine halten besser als lose.',
    discoverText: 'Ein Steinmetz bietet seine Dienste an.',
    // Runde 3, Phase 5: 2 statt 3 Steine je Quader – Quader fehlten in Jungstein- und Bronzezeit 60–80 % der Zeit
    effects: [{ type: 'convert', input: { stone: 2 }, output: { blocks: 1 }, perMin: 3 }],
    cost: { tiers: [{ stone: 30, planks: 12 }, { chisel: 6, bronze: 4 }, { iron: 6, coins: 3 }] },
  },
  {
    // Runde 3, Phase 4 (PK Epoche 2): Lehmgrube – Wasser und Grabstock machen Lehm (Töpferei, Brennofen, Steinofen)
    id: 'claypit', category: 'stone', name: 'Lehmgrube', icon: 'stone', hireLabel: 'Graben', ring: 2, after: 'quarry',
    desc: 'Sticht Lehm am Bachufer und hält ihn mit Wasser geschmeidig: ein Wasser, zwei Lehm.',
    unlock: { any: [{ visible: 'well' }, { stat: 'made:stone', gte: 300 }] },
    hint: 'Am Bach klebt die Erde an den Füßen. (Jungsteinzeit)',
    discoverText: 'Fetter Lehm am Bachufer – daraus lassen sich Gefäße und Ziegel machen.',
    // Runde 3, Phase 5: Ein Ochse tritt den Lehm (+30 %)
    energy: { ox: 0.3 },
    effects: [{ type: 'convert', input: { water: 1 }, output: { clay: 2 }, perMin: 5 }],
    cost: { tiers: [{ logs: 25, stone: 15 }, { bronze: 4, planks: 20 }] },
  },
  {
    // Runde 3, Phase 4 (PK Epoche 2): Brennofen – Ziegel aus Lehm und Holzkohle (Rohstoff → Rohstoff), Asche fällt ab
    id: 'brickkiln', category: 'stone', name: 'Brennofen', icon: 'fire', hireLabel: 'Bauen', ring: 2, after: 'claypit',
    desc: 'Brennt drei Lehm mit einer Holzkohle zu vier Ziegeln. Ziegel tragen Öfen, Wohnhäuser und später die Schmelze.',
    unlock: { all: [{ stat: 'made:clay', gte: 20 }, { stat: 'made:coal', gte: 5 }] },
    hint: 'Lehm, heiß genug gebrannt, wird hart wie Stein. (Lehm und Holzkohle)',
    discoverText: 'Im Brennofen wird Lehm zu Ziegeln.',
    effects: [{ type: 'convert', input: { clay: 3, coal: 1 }, output: { bricks: 4 }, byproducts: { ash: 1 }, perMin: 2 }],
    cost: { tiers: [{ stone: 40, clay: 20 }, { blocks: 20, bronze: 5 }] },
  },
  {
    // Runde 3, Phase 2.9: im Dorf-Ast Lagerung, freigeschaltet durch die Forschung „Steinhaufen“
    id: 'stonestore', category: 'st_raw', name: 'Steinlager', icon: 'warehouse', hireLabel: 'Bauen',
    desc: 'Ein umzäunter Platz für Steine, Feuerstein und Quader.',
    unlock: { all: [{ flag: 'research:store_stone' }, { stat: 'made:stone', gte: 40 }] },
    tease: { visible: 'stonecollector' },
    hint: 'Steine stapeln sich schnell. Erforsche „Steinhaufen“ (Wissen › Lagerung).',
    effects: [{ type: 'storage', group: 'stone', amount: 60 }],
    cost: { tiers: [{ stone: 25, logs: 10 }, { blocks: 6, plates: 6 }, { iron: 6, blocks: 10 }] },
  },
];
