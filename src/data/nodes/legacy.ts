import type { ChoiceDef, NodeDef } from '../../engine/types';

/**
 * Vermächtnis (Prestige-Baum). Bezahlt mit Vermächtnis-Punkten, bleibt bei
 * „Neues Zeitalter der Menschheit“ erhalten.
 */
const lg = (amount: number) => ({ tiers: [{ legacy: amount }] });

export const legacyNodes: NodeDef[] = [
  // ---------------------------------------------------------------- Wachstum
  {
    id: 'lg_hands', category: 'lg_growth', name: 'Fleißige Hände', icon: 'sapling', hireLabel: 'Vererben',
    desc: '+15 % Produktion je Level – in jedem Durchgang.',
    effects: [{ type: 'stat', key: 'prod%:*', amount: 0.15, growth: 1 }],
    cost: lg(3),
  },
  {
    id: 'lg_supplies', category: 'lg_growth', name: 'Vorräte der Ahnen', icon: 'warehouse', hireLabel: 'Vererben',
    desc: 'Jeder Durchgang beginnt mit Stämmen, Nahrung und Steinen.',
    effects: [
      { type: 'stat', key: 'start:logs', amount: 20, growth: 1 },
      { type: 'stat', key: 'start:food', amount: 30, growth: 1 },
      { type: 'stat', key: 'start:stone', amount: 20, growth: 1 },
    ],
    cost: lg(2),
  },
  {
    id: 'lg_cheap', category: 'lg_growth', name: 'Überliefertes Handwerk', icon: 'hammer', hireLabel: 'Vererben',
    desc: '−5 % Kosten aller Knoten je Level.',
    unlock: { node: 'lg_hands' },
    hint: 'Erst Fleißige Hände vererben.',
    effects: [{ type: 'stat', key: 'cost%:*', amount: -0.05, growth: 1, tierFactor: 1.5 }],
    cost: lg(5),
  },
  {
    id: 'lg_offline', category: 'lg_growth', name: 'Treue Verwalter', icon: 'moon', hireLabel: 'Vererben',
    desc: '+1 Stunde Offline-Fortschritt je Level.',
    unlock: { node: 'lg_supplies' },
    hint: 'Erst Vorräte der Ahnen vererben.',
    effects: [{ type: 'stat', key: 'offlineHours', amount: 1, growth: 1 }],
    cost: lg(4),
  },
  // ---------------------------------------------------------------- Erbe
  {
    id: 'lg_fame', category: 'lg_heritage', name: 'Heldensagen', icon: 'star', hireLabel: 'Vererben',
    desc: '+20 % Ruhm aus Wellen je Level.',
    effects: [{ type: 'stat', key: 'fame%', amount: 0.2, growth: 1 }],
    cost: lg(3),
  },
  {
    id: 'lg_power', category: 'lg_heritage', name: 'Kriegerblut', icon: 'sword', hireLabel: 'Vererben',
    desc: '+15 % Kampfkraft von Held, Türmen und Truppen je Level.',
    effects: [{ type: 'stat', key: 'power%', amount: 0.15, growth: 1 }],
    cost: lg(4),
  },
  {
    id: 'lg_cooldown', category: 'lg_heritage', name: 'Meisterschaft', icon: 'bolt', hireLabel: 'Vererben',
    desc: 'Fähigkeiten laden 10 % schneller je Level.',
    unlock: { node: 'lg_power' },
    hint: 'Erst Kriegerblut vererben.',
    maxTier: 1,
    effects: [{ type: 'stat', key: 'ability.cd%', amount: -0.1, growth: 1 }],
    cost: lg(6),
  },
  {
    id: 'lg_scholars', category: 'lg_heritage', name: 'Alte Schriften', icon: 'scroll', hireLabel: 'Vererben',
    desc: '+15 % Forschungstempo und +10 % Wissen je Level.',
    unlock: { node: 'lg_fame' },
    hint: 'Erst Heldensagen vererben.',
    effects: [
      { type: 'stat', key: 'research%', amount: 0.15, growth: 1 },
      { type: 'stat', key: 'prod%:knowledge', amount: 0.1, growth: 1 },
    ],
    cost: lg(5),
  },
  {
    id: 'lg_age', category: 'lg_heritage', name: 'Erbe der Ahnen', icon: 'crown', hireLabel: 'Vererben',
    desc: 'Jeder Durchgang beginnt ein Zeitalter später (höchstens in der Antike).',
    unlock: { all: [{ node: 'lg_hands', level: 3 }, { node: 'lg_power', level: 2 }] },
    hint: 'Erst Fleißige Hände 3 und Kriegerblut 2.',
    maxTier: 1,
    maxLevel: 3,
    effects: [{ type: 'stat', key: 'start.age', amount: 1, growth: 1 }],
    cost: { tiers: [{ legacy: 25 }], levelMult: 3 },
  },
  {
    id: 'lg_legacy', category: 'lg_heritage', name: 'Chronisten', icon: 'book', hireLabel: 'Vererben',
    desc: '+10 % Vermächtnis-Punkte je Level.',
    unlock: { node: 'lg_scholars' },
    hint: 'Erst Alte Schriften vererben.',
    effects: [{ type: 'stat', key: 'legacy%', amount: 0.1, growth: 1 }],
    cost: lg(8),
  },
  // ---------------------------------------------------------------- Völker
  {
    id: 'lg_wander', category: 'lg_peoples', name: 'Wanderung der Völker', icon: 'village', hireLabel: 'Öffnen',
    desc: 'Zu Beginn jedes Durchgangs darfst du ein Volk wählen – jedes hat eine Stärke.',
    maxTier: 1,
    maxLevel: 1,
    effects: [],
    cost: lg(10),
  },
];

export const legacyChoices: ChoiceDef[] = [
  {
    id: 'people', category: 'lg_peoples', name: 'Volk', icon: 'village',
    desc: 'Gilt für diesen Durchgang. Nach dem nächsten Prestige wählst du neu.',
    unlock: { node: 'lg_wander' },
    hint: 'Erst Wanderung der Völker vererben.',
    options: [
      {
        id: 'forest', name: 'Waldvolk', icon: 'tree', desc: '+40 % Bäume, Stämme und Bretter.',
        effects: ['trees', 'logs', 'planks'].map((r) => ({ type: 'stat' as const, key: `prod%:${r}`, amount: 0.4, growth: 0, tierFactor: 1 })),
      },
      {
        id: 'mountain', name: 'Bergvolk', icon: 'stone', desc: '+40 % Steine, Quader, Erz und Eisen.',
        effects: ['stone', 'blocks', 'ironOre', 'iron', 'copper', 'tin'].map((r) => ({ type: 'stat' as const, key: `prod%:${r}`, amount: 0.4, growth: 0, tierFactor: 1 })),
      },
      {
        id: 'riders', name: 'Reitervolk', icon: 'horse', desc: '+30 % Kampfkraft, +30 % Ruhm.',
        effects: [
          { type: 'stat', key: 'power%', amount: 0.3, growth: 0, tierFactor: 1 },
          { type: 'stat', key: 'fame%', amount: 0.3, growth: 0, tierFactor: 1 },
        ],
      },
      {
        id: 'traders', name: 'Händlervolk', icon: 'coin', desc: '−12 % Kosten, +40 % Münzen.',
        effects: [
          { type: 'stat', key: 'cost%:*', amount: -0.12, growth: 0, tierFactor: 1 },
          { type: 'stat', key: 'prod%:coins', amount: 0.4, growth: 0, tierFactor: 1 },
        ],
      },
    ],
  },
];
