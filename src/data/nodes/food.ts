import type { NodeDef } from '../../engine/types';

/** Nahrung: Sammler → Jäger → Feld → Mühle → Bäckerei, Lager: Kornspeicher. */
export const foodNodes: NodeDef[] = [
  {
    id: 'gatherer', category: 'food', name: 'Sammler', icon: 'food', hireLabel: 'Einstellen',
    desc: 'Sammelt Beeren, Pilze und Wurzeln.',
    effects: [{ type: 'produce', res: 'food', perMin: 8 }],
    cost: { tiers: [{ logs: 10 }, { tools: 4, bread: 5 }, { iron: 4, bread: 10 }], late: [{ planks: 12 }] },
  },
  {
    id: 'hunter', category: 'food', name: 'Jäger', icon: 'bow', hireLabel: 'Einstellen',
    desc: 'Jagt im Wald. Bringt viel Nahrung, braucht aber Bretter für Bögen und Fallen.',
    unlock: { stat: 'made:food', gte: 30 },
    hint: 'Im Wald gibt es mehr als Beeren …',
    discoverText: 'Spuren im Wald! Ein Jäger könnte mehr Nahrung bringen.',
    effects: [{ type: 'produce', res: 'food', perMin: 14 }],
    cost: { tiers: [{ planks: 15, food: 15 }, { bronze: 5, bread: 5 }, { iron: 5, coins: 3 }], late: [{ plates: 5, food: 10 }] },
  },
  {
    id: 'field', category: 'food', name: 'Feld', icon: 'wheat', hireLabel: 'Anlegen',
    desc: 'Getreide wächst langsam, aber verlässlich.',
    unlock: { stat: 'made:food', gte: 150 },
    hint: 'Wer sesshaft wird, könnte selbst etwas anbauen.',
    discoverText: 'Die Sammler haben Körner gefunden, die man aussäen kann. Das erste Feld!',
    effects: [{ type: 'produce', res: 'grain', perMin: 10 }],
    cost: { tiers: [{ planks: 25, food: 30 }, { tools: 6 }, { iron: 6 }], late: [{ plates: 8 }] },
  },
  {
    id: 'mill', category: 'food', ring: 2, name: 'Mühle', icon: 'gear', hireLabel: 'Bauen',
    desc: 'Mahlt zwei Getreide zu einem Mehl.',
    unlock: { all: [{ age: 2 }, { node: 'field' }] },
    hint: 'Mit dem richtigen Werkzeug ließe sich Getreide mahlen. (Bronzezeit)',
    discoverText: 'Mit Bronzewerkzeug lässt sich eine Mühle bauen.',
    effects: [{ type: 'convert', input: { grain: 2 }, output: { flour: 1 }, perMin: 4 }],
    cost: { tiers: [{ blocks: 20, planks: 30 }, { iron: 6, blocks: 8 }, { iron: 15, coins: 8 }] },
  },
  {
    id: 'bakery', category: 'food', ring: 2, name: 'Bäckerei', icon: 'fire', hireLabel: 'Bauen',
    desc: 'Backt aus Mehl nahrhaftes Brot. Brot ist haltbar und sehr begehrt.',
    unlock: { stat: 'made:flour', gte: 10 },
    hint: 'Mehl allein macht nicht satt.',
    discoverText: 'Aus Mehl und Feuer wird Brot – die Bäckerei öffnet.',
    effects: [{ type: 'convert', input: { flour: 1 }, output: { bread: 2 }, perMin: 3 }],
    cost: { tiers: [{ blocks: 25, bronze: 10 }, { iron: 8, coins: 4 }, { iron: 15, coins: 10 }] },
  },
  {
    id: 'granary', category: 'food', name: 'Kornspeicher', icon: 'warehouse', hireLabel: 'Bauen',
    desc: 'Trocken und mäusesicher: Platz für Nahrung, Getreide, Mehl und Brot.',
    unlock: { stat: 'made:food', gte: 50 },
    tease: { visible: 'hunter' },
    hint: 'Nahrung verdirbt, wenn sie herumliegt.',
    effects: [{ type: 'storage', group: 'granary', amount: 60, growth: 1 }],
    cost: { tiers: [{ planks: 15, logs: 15 }, { blocks: 6, plates: 6 }, { iron: 6, blocks: 10 }], late: [{ plates: 6 }] },
  },
];
