import type { NodeDef } from '../../engine/types';
import { bootstrap, tiered } from '../costs';

/** Glaube & Kultur (ab Antike) und Wunder (eines je Zeitalter 4–9). */
export const faithNodes: NodeDef[] = [
  // ---------------------------------------------------------------- Glaube
  {
    id: 'shrine', category: 'f_faith', name: 'Schrein', icon: 'temple', hireLabel: 'Errichten',
    desc: 'Opfergaben stärken den Glauben: 3 Nahrung → 1 Glaubenspunkt.',
    effects: [{ type: 'convert', input: { food: 3 }, output: { faith: 1 }, perMin: 6 }],
    cost: bootstrap(4, 2),
  },
  {
    id: 'temple', category: 'f_faith', name: 'Tempel', icon: 'temple', hireLabel: 'Bauen',
    desc: '+20 % Glaubenspunkte je Level.',
    unlock: { stat: 'made:faith', gte: 30 },
    hint: 'Der Schrein wird zu klein für so viel Glauben.',
    discoverText: 'Die Gläubigen wollen einen Tempel.',
    effects: [{ type: 'stat', key: 'prod%:faith', amount: 0.2, growth: 1 }],
    cost: tiered(4, 2),
  },
  {
    id: 'priests', category: 'f_faith', name: 'Priester', icon: 'scroll', hireLabel: 'Weihen',
    desc: 'Predigen gegen Speisung und Münzen: 6 Nahrung + 1 Münze → 3 Glaubenspunkte.',
    unlock: { node: 'temple' },
    effects: [{ type: 'convert', input: { food: 6, coins: 1 }, output: { faith: 3 }, perMin: 4 }],
    cost: tiered(4, 1.5),
  },
  {
    id: 'pilgrims', category: 'f_faith', name: 'Pilgerweg', icon: 'star', hireLabel: 'Anlegen',
    desc: 'Pilger bringen Ruhm und Handel: +10 % Ruhm, +4 % Produktion je Level.',
    unlock: { node: 'priests' },
    effects: [
      { type: 'stat', key: 'fame%', amount: 0.1, growth: 1 },
      { type: 'stat', key: 'prod%:*', amount: 0.04, growth: 1 },
    ],
    cost: { tiers: [{ faith: 60, marble: 20 }, { faith: 120, steel: 15 }, { faith: 240, books: 15 }] },
  },
  // ---------------------------------------------------------------- Kultur
  {
    id: 'theater', category: 'f_culture', name: 'Theater', icon: 'star', hireLabel: 'Bauen',
    desc: 'Aufführungen gegen Eintritt: 2 Münzen → 1 Kultur.',
    effects: [{ type: 'convert', input: { coins: 2 }, output: { culture: 1 }, perMin: 5 }],
    cost: bootstrap(4, 2),
  },
  {
    id: 'artists', category: 'f_culture', name: 'Bildhauer', icon: 'hammer', hireLabel: 'Einladen',
    desc: '2 Marmor → 3 Kultur.',
    unlock: { stat: 'made:culture', gte: 20 },
    hint: 'Aus Marmor ließe sich mehr machen als Säulen.',
    effects: [{ type: 'convert', input: { marble: 2 }, output: { culture: 3 }, perMin: 4 }],
    cost: tiered(4, 1.5),
  },
  {
    id: 'festivals', category: 'f_culture', name: 'Festspiele', icon: 'sun', hireLabel: 'Ausrichten',
    desc: 'Feste beflügeln alle: +6 % Produktion je Level.',
    unlock: { stat: 'made:culture', gte: 50 },
    hint: 'Kultur will gefeiert werden.',
    effects: [{ type: 'stat', key: 'prod%:*', amount: 0.06, growth: 1 }],
    cost: { tiers: [{ culture: 50 }, { culture: 120, steel: 10 }, { culture: 250, books: 10 }] },
  },
  {
    // Runde 3, Phase 6: heißt Volksbildung („Schule“ kommt in Epoche 7); Kennung bleibt
    id: 'schools', category: 'f_culture', name: 'Volksbildung', icon: 'book', hireLabel: 'Gründen',
    desc: '+10 % Forschungstempo je Level.',
    unlock: { node: 'festivals' },
    effects: [{ type: 'stat', key: 'research%', amount: 0.1, growth: 1 }],
    cost: { tiers: [{ culture: 80, knowledge: 500 }, { culture: 200, books: 15 }, { culture: 400, goods: 10 }] },
  },
  // ---------------------------------------------------------------- Wunder
  ...wonders(),
];

function wonders(): NodeDef[] {
  const list: Array<{ id: string; ring: number; name: string; desc: string; effects: NodeDef['effects']; cost: Record<string, number> }> = [
    {
      id: 'w_pyramid', ring: 4, name: 'Pyramiden', desc: 'Gewaltige Speicher für die Ewigkeit: +20 % Platz in allen Lagern je Level.',
      effects: [{ type: 'stat', key: 'storage%:*', amount: 0.2, growth: 1 }],
      cost: { marble: 120, coins: 80, faith: 80 },
    },
    {
      id: 'w_cathedral', ring: 5, name: 'Kathedrale', desc: '+25 % Glaube und Kultur, +30 min Offline-Zeit je Level.',
      effects: [
        { type: 'stat', key: 'prod%:faith', amount: 0.25, growth: 1 },
        { type: 'stat', key: 'prod%:culture', amount: 0.25, growth: 1 },
        { type: 'stat', key: 'offlineHours', amount: 0.5, growth: 1 },
      ],
      // Runde 3, Phase 10: Glocken, gefärbtes Tuch und Mörtel (REZEPTE Epoche 5)
      cost: { steel: 60, marble: 150, faith: 300, bell: 4, dyedcloth: 20, mortar: 60 },
    },
    {
      id: 'w_dome', ring: 6, name: 'Dom der Gelehrten', desc: '+20 % Forschungstempo und +15 % Wissen je Level.',
      effects: [
        { type: 'stat', key: 'research%', amount: 0.2, growth: 1 },
        { type: 'stat', key: 'prod%:knowledge', amount: 0.15, growth: 1 },
      ],
      cost: { books: 60, steel: 100, culture: 400, bell: 6 },
    },
    {
      id: 'w_palace', ring: 7, name: 'Kristallpalast', desc: 'Schaufenster der Industrie: +10 % Produktion je Level.',
      effects: [{ type: 'stat', key: 'prod%:*', amount: 0.1, growth: 1 }],
      cost: { goods: 60, steel: 200, culture: 1000 },
    },
    {
      id: 'w_tower', ring: 8, name: 'Stahlturm', desc: '+20 % Ruhm und +10 % Kampfkraft je Level.',
      effects: [
        { type: 'stat', key: 'fame%', amount: 0.2, growth: 1 },
        { type: 'stat', key: 'power%', amount: 0.1, growth: 1 },
      ],
      cost: { fuel: 80, goods: 150, culture: 3000 },
    },
    {
      id: 'w_elevator', ring: 9, name: 'Weltraumlift', desc: 'Bis zu den Sternen: +15 % Produktion und +20 % Forschungstempo je Level.',
      effects: [
        { type: 'stat', key: 'prod%:*', amount: 0.15, growth: 1 },
        { type: 'stat', key: 'research%', amount: 0.2, growth: 1 },
      ],
      cost: { chips: 60, power: 250, culture: 8000 },
    },
  ];
  return list.map((w) => ({
    id: w.id,
    category: 'f_wonders',
    ring: w.ring,
    name: w.name,
    icon: 'wonder',
    hireLabel: 'Grundstein legen',
    desc: w.desc,
    maxTier: 1,
    unlock: { age: w.ring },
    hint: `Ein Wunder des Zeitalters ${w.ring}.`,
    discoverText: `Die Baumeister träumen von einem Wunder: ${w.name}.`,
    effects: w.effects,
    cost: { tiers: [w.cost], levelMult: 1.4 },
  }));
}
