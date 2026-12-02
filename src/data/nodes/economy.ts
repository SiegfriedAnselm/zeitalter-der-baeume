import type { NodeDef } from '../../engine/types';

/** Wirtschaft: globale Boni (Logistik). */
export const economyNodes: NodeDef[] = [
  {
    id: 'baskets', category: 'logistics', name: 'Tragekörbe', icon: 'resources',
    desc: 'Wer mehr tragen kann, schafft mehr. Gilt für alle Rohstoffe.',
    effects: [{ type: 'stat', key: 'prod%:*', amount: 0.05, growth: 1 }],
    cost: { tiers: [{ planks: 10 }, { tools: 5, plates: 5 }, { iron: 5, coins: 5 }] },
  },
  {
    id: 'stacking', category: 'logistics', name: 'Ordentliches Stapeln', icon: 'warehouse',
    desc: 'Sauber gestapelt passt mehr ins Holzlager.',
    unlock: { node: 'woodstore' },
    effects: [{ type: 'stat', key: 'storage%:wood', amount: 0.1, growth: 1 }],
    cost: { tiers: [{ planks: 20, logs: 20 }, { blocks: 6, plates: 6 }, { iron: 6, coins: 3 }] },
  },
];
