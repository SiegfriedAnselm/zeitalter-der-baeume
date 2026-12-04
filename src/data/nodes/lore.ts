import type { NodeDef } from '../../engine/types';

/** Wissen (Rohstoff): Lagerfeuer (Urzeit) → Schreiber → Bibliothek (Bronzezeit) → Universität (Eisenzeit/Antike). */
export const loreNodes: NodeDef[] = [
  {
    id: 'campfire', category: 'lore', name: 'Lagerfeuer', icon: 'campfire', hireLabel: 'Entzünden',
    desc: 'Am Feuer werden Geschichten erzählt – und weitergegeben. Verbrennt einen Stamm für ein Wissen.',
    effects: [{ type: 'convert', input: { logs: 1 }, output: { knowledge: 1 }, perMin: 4 }],
    cost: { tiers: [{ stone: 30, food: 30 }, { iron: 4, cloth: 6 }, { iron: 10, coins: 5 }] },
  },
  {
    id: 'scribe', category: 'lore', name: 'Schreiber', icon: 'scroll', hireLabel: 'Einstellen',
    desc: 'Ritzt Wissen in Tontafeln. Verbraucht Nahrung, um bei Kräften zu bleiben.',
    ring: 3,
    unlock: { all: [{ age: 3 }, { stat: 'made:knowledge', gte: 20 }] },
    hint: 'Geschichten gehen verloren, wenn niemand sie festhält. (Bronzezeit)',
    discoverText: 'Jemand beginnt, Zeichen in Ton zu ritzen. Die Schrift ist erfunden!',
    effects: [{ type: 'convert', input: { food: 2 }, output: { knowledge: 3 }, perMin: 3 }],
    cost: { tiers: [{ bronze: 15, planks: 30 }, { iron: 6, coins: 3 }, { iron: 15, coins: 8 }] },
  },
  {
    id: 'library', category: 'lore', name: 'Bibliothek', icon: 'book', hireLabel: 'Bauen',
    desc: 'Gesammeltes Wissen vermehrt sich: +15 % Wissen je Level.',
    ring: 3,
    unlock: { all: [{ age: 3 }, { stat: 'made:knowledge', gte: 100 }] },
    hint: 'So viele Tafeln – sie bräuchten einen eigenen Raum. (Bronzezeit)',
    discoverText: 'Die Tafeln brauchen einen eigenen Raum: die erste Bibliothek.',
    effects: [{ type: 'stat', key: 'prod%:knowledge', amount: 0.15, growth: 1 }],
    cost: { tiers: [{ blocks: 40, plates: 20 }, { iron: 8, coins: 5 }, { iron: 20, coins: 12 }] },
  },
  {
    id: 'university', category: 'lore', ring: 4, name: 'Universität', icon: 'crown', hireLabel: 'Gründen',
    desc: 'Gelehrte forschen gemeinsam. Wandelt Münzen und Nahrung in viel Wissen.',
    unlock: { all: [{ age: 4 }, { node: 'library', level: 3 }] },
    hint: 'Wenn Gelehrte zusammenkämen … (Eisenzeit, Bibliothek Level 3)',
    discoverText: 'Gelehrte schließen sich zusammen: die Universität.',
    effects: [{ type: 'convert', input: { coins: 1, food: 3 }, output: { knowledge: 8 }, perMin: 3 }],
    cost: { tiers: [{ iron: 60, coins: 40 }, { iron: 60, coins: 40 }] },
  },
];
