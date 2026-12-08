import type { NodeDef } from '../../engine/types';

/**
 * Wirtschaft › Logistik.
 * Lieferung: Was in den Abbauzonen (Wald, Felder, Steinbruch, Minen …) gewonnen wird, kommt
 * anfangs zu 100 % in der Stadt an. Jeder Logistik-Knoten steigert die Lieferung multiplikativ
 * (Kennzahl `x:delivery`), z. B. 110 % × 115 % … – über die Stufen bis 200 %, 300 % und mehr.
 */
export const economyNodes: NodeDef[] = [
  {
    id: 'baskets', category: 'logistics', name: 'Tragekörbe', icon: 'resources',
    desc: 'Aus Schilf geflochten: Wer mehr tragen kann, bringt mehr aus den Abbauzonen in die Stadt. Steigert die Lieferung.',
    effects: [{ type: 'stat', key: 'x:delivery', amount: 0.1 }],
    cost: { tiers: [{ reed: 20, logs: 30 }, { scraper: 5, plates: 5 }, { iron: 5, coins: 5 }] },
  },
  {
    id: 'stacking', category: 'logistics', name: 'Ordentliches Stapeln', icon: 'warehouse',
    desc: 'Sauber gestapelt passt mehr ins Holzlager.',
    unlock: { node: 'woodstore' },
    effects: [{ type: 'stat', key: 'storage%:wood', amount: 0.1, growth: 1 }],
    cost: { tiers: [{ logs: 60, reed: 20 }, { blocks: 6, plates: 6 }, { iron: 6, coins: 3 }] },
  },
  {
    id: 'paths', category: 'logistics', name: 'Trampelpfade', icon: 'sapling', hireLabel: 'Anlegen',
    desc: 'Feste Wege zwischen Abbauzonen und Stadt. Steigert die Lieferung.',
    unlock: { node: 'baskets', level: 3 },
    hint: 'Immer derselbe Weg durchs Gestrüpp … (Tragekörbe Level 3)',
    discoverText: 'Die Träger laufen immer dieselben Wege – daraus werden feste Pfade.',
    effects: [{ type: 'stat', key: 'x:delivery', amount: 0.1 }],
    cost: { tiers: [{ stone: 40, logs: 30 }, { diggingstick: 6, blocks: 6 }, { iron: 6, coins: 4 }] },
  },
  {
    id: 'carts', category: 'logistics', name: 'Ochsenkarren', icon: 'gear', hireLabel: 'Bauen', ring: 3,
    desc: 'Räder und Zugtiere tragen das Vielfache. Steigert die Lieferung.',
    unlock: { all: [{ age: 3 }, { node: 'paths' }] },
    hint: 'Mit Rädern ginge es leichter. (Bronzezeit, Trampelpfade)',
    discoverText: 'Bronzebeschläge machen stabile Räder möglich: Ochsenkarren!',
    effects: [{ type: 'stat', key: 'x:delivery', amount: 0.15 }],
    // Runde 3, Phase 5: Ochsen ziehen die Karren (sie fehlen dann als Energie)
    cost: { tiers: [{ bronze: 10, plates: 10, oxen: 2 }, { iron: 8, coins: 4 }, { iron: 15, coins: 8 }] },
  },
  {
    // Runde 3, Phase 5: Wirtschaft › Energie – verstärkt jeden eingesetzten Ochsen
    id: 'yokes', category: 'energy', name: 'Joch und Geschirr', icon: 'horse', hireLabel: 'Bauen',
    desc: 'Gepolsterte Joche und Lederzeug: Jeder eingesetzte Ochse bringt mehr (+10 % des Bonus je Level, z. B. Pflug +50 % → +55 %).',
    effects: [{ type: 'stat', key: 'energy%:ox', amount: 0.1, growth: 1 }],
    cost: { tiers: [{ leather: 15, ropes: 15, oxen: 1 }, { iron: 6, leather: 20 }] },
  },
];
