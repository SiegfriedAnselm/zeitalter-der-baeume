import type { NodeDef } from '../../engine/types';

/**
 * Holz-Kette (Referenzkette): Förster → Holzfäller → Sägewerk → Plattenwerk, dazu das Holzlager.
 *
 * Absichtlich leicht unausgeglichen, damit Engpässe wandern:
 *   Förster      10 Bäume/min
 *   Holzfäller    6 Bäume/min → 12 Stämme/min   (Wald füllt sich langsam → Holzfäller leveln)
 *   Sägewerk     10 Stämme/min → 5 Bretter/min  (Stämme stapeln sich → Holzlager)
 *   Plattenwerk   6 Bretter/min → 2 Platten/min (frisst alle Bretter → Sägewerk leveln oder pausieren)
 */
export const woodNodes: NodeDef[] = [
  {
    id: 'forester', category: 'wood', name: 'Förster', icon: 'sapling', firstFree: true, hireLabel: 'Einstellen',
    desc: 'Pflanzt Bäume am Waldrand. Jedes Level macht den Wald größer.',
    effects: [
      { type: 'produce', res: 'trees', perMin: 10 },
      { type: 'storage', group: 'forest', amount: 10, growth: 1 },
    ],
    cost: { tiers: [{ trees: 6 }, { tools: 4, plates: 4 }, { iron: 4 }] },
  },
  {
    id: 'lumberjack', category: 'wood', name: 'Holzfäller', icon: 'axe', hireLabel: 'Einstellen',
    desc: 'Fällt ausgewachsene Bäume. Aus jedem Baum werden zwei Stämme.',
    unlock: { stat: 'made:trees', gte: 20 },
    hint: 'Wenn genug Bäume gepflanzt sind, kommt vielleicht jemand mit einer Axt.',
    discoverText: 'Ein Holzfäller kommt ins Dorf – die ersten Bäume sind groß genug.',
    effects: [{ type: 'convert', input: { trees: 1 }, output: { logs: 2 }, perMin: 6 }],
    cost: { tiers: [{ trees: 8 }, { tools: 5, plates: 5 }, { iron: 5 }] },
  },
  {
    id: 'sawmill', category: 'wood', name: 'Sägewerk', icon: 'saw', hireLabel: 'Bauen',
    desc: 'Sägt aus zwei Stämmen ein Brett.',
    unlock: { stat: 'made:logs', gte: 5 },
    hint: 'Stämme allein bauen noch kein Haus.',
    discoverText: 'Die ersten Stämme liegen bereit. Ein Sägewerk könnte daraus Bretter machen.',
    effects: [{ type: 'convert', input: { logs: 2 }, output: { planks: 1 }, perMin: 5 }],
    cost: { tiers: [{ logs: 18 }, { tools: 6, blocks: 4 }, { iron: 6, coins: 3 }] },
  },
  {
    id: 'platemill', category: 'wood', name: 'Plattenwerk', icon: 'plate', hireLabel: 'Bauen',
    desc: 'Leimt drei Bretter zu einer festen Platte. Platten braucht man für Größeres.',
    unlock: { stat: 'made:planks', gte: 25 },
    hint: 'Aus vielen Brettern ließe sich etwas Festeres machen.',
    discoverText: 'Bretter stapeln sich. Im Plattenwerk werden sie zu festen Platten verleimt.',
    effects: [{ type: 'convert', input: { planks: 3 }, output: { plates: 1 }, perMin: 2 }],
    cost: { tiers: [{ planks: 25, logs: 25 }, { tools: 8, bronze: 6 }, { iron: 8, coins: 4 }] },
  },
  {
    id: 'woodstore', category: 'wood', name: 'Holzlager', icon: 'warehouse', hireLabel: 'Bauen',
    desc: 'Überdachter Platz für Stämme, Bretter und Platten.',
    unlock: { any: [{ node: 'sawmill' }, { res: 'logs', gte: 40 }] },
    tease: { visible: 'lumberjack' },
    hint: 'Irgendwann wird der Platz für all das Holz knapp.',
    discoverText: 'Die Stämme stapeln sich. Ein Holzlager schafft Platz.',
    effects: [{ type: 'storage', group: 'wood', amount: 50, growth: 1 }],
    cost: { tiers: [{ logs: 25 }, { blocks: 5, plates: 5 }, { iron: 5, blocks: 10 }] },
  },
];
