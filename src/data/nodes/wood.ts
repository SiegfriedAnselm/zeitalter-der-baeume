import type { NodeDef } from '../../engine/types';

/**
 * Holz-Kette (Referenzkette): Förster → Holzfäller → Sägewerk → Plattenwerk, dazu das Holzlager.
 *
 * Zerlegen vervielfacht, Veredeln verdichtet: 1 Baum → 5 Stämme, 1 Stamm → 2 Bretter, 2 Bretter → 1 Platte.
 * Jedes Glied liefert bei gleichem Level mindestens 120 % dessen, was das nächste verbraucht (Test):
 *   Förster      10 Bäume/min
 *   Holzfäller    6 Bäume/min → 30 Stämme/min    (10 s je Baum)
 *   Sägewerk     12 Stämme/min → 24 Bretter/min  (5 s je Stamm)
 *   Plattenwerk   8 Bretter/min → 4 Platten/min  (15 s je Platte)
 * Der Überschuss jedes Glieds landet im Lager und bezahlt die Level.
 * Frühe Level kosten viele einfache Güter, Level 4–5 wenige veredelte (`late`).
 */
export const woodNodes: NodeDef[] = [
  {
    id: 'forester', category: 'wood', name: 'Förster', icon: 'sapling', firstFree: true, hireLabel: 'Einstellen',
    desc: 'Pflanzt Bäume am Waldrand. Jedes Level macht den Wald größer.',
    effects: [
      { type: 'produce', res: 'trees', perMin: 10 },
      { type: 'storage', group: 'forest', amount: 10, growth: 1 },
    ],
    cost: { tiers: [{ trees: 6 }, { tools: 4, plates: 4 }, { iron: 4 }], late: [{ planks: 5 }, { tools: 3, plates: 6 }, { iron: 4 }] },
  },
  {
    id: 'lumberjack', category: 'wood', name: 'Holzfäller', icon: 'axe', hireLabel: 'Einstellen',
    desc: 'Fällt ausgewachsene Bäume und zerlegt sie: Aus jedem Baum werden fünf Stämme. Lässt immer 10 Bäume stehen.',
    unlock: { stat: 'made:trees', gte: 20 },
    hint: 'Wenn genug Bäume gepflanzt sind, kommt vielleicht jemand mit einer Axt.',
    discoverText: 'Ein Holzfäller kommt ins Dorf – die ersten Bäume sind groß genug.',
    effects: [{ type: 'convert', input: { trees: 1 }, output: { logs: 5 }, perMin: 6 }],
    cost: { tiers: [{ trees: 8 }, { tools: 5, plates: 5 }, { iron: 5 }], late: [{ planks: 10 }, { tools: 4, plates: 6 }, { iron: 5 }] },
  },
  {
    id: 'sawmill', category: 'wood', name: 'Sägewerk', icon: 'saw', hireLabel: 'Bauen',
    desc: 'Sägt jeden Stamm in zwei Bretter.',
    unlock: { stat: 'made:logs', gte: 10 },
    hint: 'Stämme allein bauen noch kein Haus.',
    discoverText: 'Die ersten Stämme liegen bereit. Ein Sägewerk könnte daraus Bretter machen.',
    effects: [{ type: 'convert', input: { logs: 1 }, output: { planks: 2 }, perMin: 12 }],
    cost: { tiers: [{ logs: 30 }, { tools: 6, blocks: 4 }, { iron: 6, coins: 3 }], late: [{ plates: 8 }, { tools: 6, plates: 8 }, { iron: 6, coins: 3 }] },
  },
  {
    id: 'platemill', category: 'wood', name: 'Plattenwerk', icon: 'plate', hireLabel: 'Bauen',
    desc: 'Leimt zwei Bretter zu einer festen Platte. Platten braucht man für Größeres.',
    unlock: { stat: 'made:planks', gte: 200 },
    hint: 'Aus vielen Brettern ließe sich etwas Festeres machen.',
    discoverText: 'Bretter stapeln sich. Im Plattenwerk werden sie zu festen Platten verleimt.',
    effects: [{ type: 'convert', input: { planks: 2 }, output: { plates: 1 }, perMin: 4 }],
    cost: { tiers: [{ planks: 40, logs: 40 }, { tools: 8, bronze: 6 }, { iron: 8, coins: 4 }], late: [{ plates: 12 }, { tools: 8, bronze: 6 }, { iron: 8, coins: 4 }] },
  },
  {
    id: 'woodstore', category: 'wood', name: 'Holzlager', icon: 'warehouse', hireLabel: 'Bauen',
    desc: 'Überdachter Platz für Stämme, Bretter und Platten.',
    unlock: { any: [{ node: 'sawmill' }, { res: 'logs', gte: 40 }] },
    tease: { visible: 'lumberjack' },
    hint: 'Irgendwann wird der Platz für all das Holz knapp.',
    discoverText: 'Die Stämme stapeln sich. Ein Holzlager schafft Platz.',
    effects: [{ type: 'storage', group: 'wood', amount: 60, growth: 1 }],
    cost: { tiers: [{ logs: 40 }, { blocks: 5, plates: 5 }, { iron: 5, blocks: 10 }], late: [{ planks: 40, plates: 6 }, { blocks: 6, plates: 8 }, { iron: 5, blocks: 10 }] },
  },
];
