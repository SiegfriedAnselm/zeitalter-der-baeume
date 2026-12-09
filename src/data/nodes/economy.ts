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
  // ---------------------------------------------------------------- Fuhrwesen (Runde 3, Phase 6; SPIELDESIGN 6.8)
  {
    // Träger: Bewohner, die die Ware der Eisenzeit-Gebäude ins Lager bringen (game/logistics.ts)
    id: 'porters', category: 'transport', name: 'Trägerdienst', icon: 'resources', hireLabel: 'Einrichten', ring: 4,
    carriers: true, slotsPerLevel: 2,
    desc: 'Träger bringen die Ware der Eisenzeit-Gebäude ins Lager: Jeder versorgt zwei Gebäude, mit Karren vier. Ohne Träger liefern diese Gebäude nur 70 %. 2 Plätze je Level, +5 % Tragkraft je Level.',
    unlock: { flag: 'research:logistics1' },
    tease: { age: 4 },
    hint: 'Die Wege werden länger, die Lasten schwerer. Erforsche „Logistik“ (Wissen › Gesellschaft).',
    discoverText: 'Wer trägt die Last? Der Trägerdienst wird eingerichtet.',
    effects: [{ type: 'stat', key: 'carry%', amount: 0.05, growth: 1 }],
    cost: { tiers: [{ food: 120, leather: 10, ropes: 20 }, { cloth: 30, coins: 10 }] },
  },
  {
    // Karren: verdoppeln einen Träger, verschleißen im Einsatz (Nägel, Leder)
    id: 'cartwright', category: 'transport', name: 'Wagnerei', icon: 'gear', hireLabel: 'Bauen', ring: 4,
    desc: 'Baut aus vier Holz, zehn Nägeln und einem Leder einen Karren. Ein Karren verdoppelt einen Träger und hält etwa eine Stunde im Einsatz.',
    unlock: { all: [{ node: 'porters' }, { stat: 'made:nails', gte: 20 }] },
    hint: 'Mit Rädern trägt ein Träger das Doppelte. (Trägerdienst, Nägel)',
    discoverText: 'Speichen, Felge, Nabe: Die Wagnerei baut Karren.',
    effects: [{ type: 'convert', input: { logs: 4, nails: 10, leather: 1 }, output: { cart: 1 }, perMin: 0.5 }],
    cost: { tiers: [{ planks: 40, iron: 10, leather: 10 }, { iron: 20, coins: 10 }] },
  },
  {
    // Straßen: verwerten die Schlacke (PK 0.4), machen die Träger schneller; verfallen langsam
    id: 'roadworks', category: 'transport', name: 'Wegebau', icon: 'wall', hireLabel: 'Anlegen', ring: 4,
    desc: 'Walzt zwei Schlacke mit einem Stein zu einem Stück Straße. Jede Straße gibt +0,5 % Tragkraft (höchstens +50 %); Straßen verfallen langsam und wollen ausgebessert werden. So wird die Schlacke von Rennofen und Bleihütte etwas wert.',
    unlock: { all: [{ flag: 'research:roads' }, { node: 'porters' }] },
    hint: 'Schlacke und Steine – daraus ließen sich feste Wege walzen. Erforsche „Straßenbau“ (Wissen › Handwerk).',
    discoverText: 'Schlacke unter die Steine: Der Wegebau beginnt.',
    effects: [{ type: 'convert', input: { slag: 2, stone: 1 }, output: { road: 1 }, perMin: 2 }],
    cost: { tiers: [{ stone: 80, blocks: 20, slag: 20 }, { iron: 10, coins: 6 }] },
  },
  // ---------------------------------------------------------------- Wasserkraft (Runde 3, Phase 6; PK 0.2a)
  // Vier Fluss-Plätze (Karte: f_wheel1–4). Jedes Rad gibt zwei Antriebe; Level verstärken alle Wasserräder.
  ...[1, 2, 3, 4].map((i): NodeDef => ({
    id: `waterwheel${i}`, category: 'waterpower', name: ['Wasserrad an der Furt', 'Wasserrad am Wehr', 'Wasserrad an der Biegung', 'Wasserrad an der Stromschnelle'][i - 1],
    icon: 'wave', hireLabel: 'Bauen', ring: 4, maxTier: 1, after: i > 1 ? `waterwheel${i - 1}` : null,
    desc: 'Ein Rad im Fluss treibt zwei Gebäude an (Mühle, Blasebalg am Rennofen, Sägegatter). Verteile die Antriebe unter Wirtschaft › Wasserkraft. Jedes Level: +5 % Wasserkraft.',
    unlock: i === 1 ? { flag: 'research:waterwheel' } : { node: `waterwheel${i - 1}`, level: 2 },
    tease: i === 1 ? { age: 4 } : undefined,
    hint: i === 1 ? 'Der Fluss hat Kraft. Erforsche „Wasserrad“ (Wissen › Handwerk).' : 'Flussabwärts ist noch ein Platz frei. (voriges Wasserrad Level 2)',
    discoverText: i === 1 ? 'Das erste Rad dreht sich im Fluss: Wasserkraft!' : undefined,
    effects: [
      { type: 'stat', key: 'energy:water', amount: 2, growth: 0 },
      { type: 'stat', key: 'energy%:water', amount: 0.05, growth: 1 },
    ],
    cost: { tiers: [{ logs: 60 * i, nails: 40 * i, stone: 30 * i, pigIron: 8 * i }] },
  })),
];
