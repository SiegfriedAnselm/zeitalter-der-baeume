import type { NodeDef } from '../../engine/types';

/** Wirtschaft: globale Boni (Logistik). */
export const economyNodes: NodeDef[] = [
  {
    id: 'baskets', category: 'logistics', name: 'Tragekörbe', icon: 'resources',
    desc: 'Wer mehr tragen kann, schafft mehr. Gilt für alle Rohstoffe.',
    effects: [{ type: 'stat', key: 'prod%:*', amount: 0.05, growth: 1 }],
    cost: { tiers: [{ planks: 10 }, { plates: 15 }] },
  },
  {
    id: 'stacking', category: 'logistics', name: 'Ordentliches Stapeln', icon: 'warehouse',
    desc: 'Sauber gestapelt passt mehr ins Holzlager.',
    unlock: { node: 'woodstore' },
    effects: [{ type: 'stat', key: 'storage%:wood', amount: 0.1, growth: 1 }],
    cost: { tiers: [{ planks: 20, logs: 20 }, { plates: 20 }] },
  },
];
