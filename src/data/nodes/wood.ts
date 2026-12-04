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
 * Kosten nach Position in der Kette: Förster und Holzfäller wie gehabt, Sägewerk ×1,8, Plattenwerk ×3,24
 * (`balance.costPerChainStep`); Sägewerk und Plattenwerk brauchen ab Level 2 zusätzlich Steine, das Sägewerk auch Seile.
 */
export const woodNodes: NodeDef[] = [
  {
    id: 'forester', category: 'wood', name: 'Förster', icon: 'sapling', firstFree: true, hireLabel: 'Einstellen',
    desc: 'Pflanzt Bäume am Waldrand. Jedes Level macht den Wald größer.',
    effects: [
      { type: 'produce', res: 'trees', perMin: 10 },
      { type: 'storage', group: 'forest', amount: 20 },
    ],
    cost: { tiers: [{ trees: 6 }, { diggingstick: 4, plates: 4 }, { iron: 4 }] },
  },
  {
    id: 'lumberjack', category: 'wood', name: 'Holzfäller', icon: 'axe', hireLabel: 'Einstellen',
    desc: 'Fällt ausgewachsene Bäume und zerlegt sie: Aus jedem Baum werden fünf Stämme. Lässt immer 10 Bäume stehen.',
    unlock: { stat: 'made:trees', gte: 20 },
    hint: 'Wenn genug Bäume gepflanzt sind, kommt vielleicht jemand mit einer Axt.',
    discoverText: 'Ein Holzfäller kommt ins Dorf – die ersten Bäume sind groß genug.',
    effects: [{ type: 'convert', input: { trees: 1 }, output: { logs: 5 }, perMin: 6 }],
    cost: { tiers: [{ trees: 8 }, { stoneaxe: 5, plates: 5 }, { iron: 5 }] },
  },
  {
    // Runde 3: Jungsteinzeit (Spaltplatz für Bohlen)
    id: 'sawmill', category: 'wood', name: 'Sägewerk', icon: 'saw', hireLabel: 'Bauen', ring: 2,
    desc: 'Sägt jeden Stamm in zwei Bretter.',
    unlock: { stat: 'made:logs', gte: 10 },
    hint: 'Stämme allein bauen noch kein Haus.',
    discoverText: 'Die ersten Stämme liegen bereit. Ein Sägewerk könnte daraus Bretter machen.',
    effects: [{ type: 'convert', input: { logs: 1 }, output: { planks: 2 }, perMin: 12 }],
    // Ab Level 2 zusätzlich Steine (Fundament, Schleifsteine) und Seile (Balken binden); ×1,8 als erstes Verarbeitungsglied
    cost: { tiers: [{ logs: 30 }, { stoneaxe: 6, blocks: 4 }, { iron: 6, coins: 3 }], second: { stone: 4, ropes: 1 } },
  },
  {
    // Runde 3: Bronzezeit (braucht später Leim)
    id: 'platemill', category: 'wood', name: 'Plattenwerk', icon: 'plate', hireLabel: 'Bauen', ring: 3, after: 'sawmill',
    desc: 'Leimt zwei Bretter zu einer festen Platte. Platten braucht man für Größeres.',
    unlock: { stat: 'made:planks', gte: 150 },
    hint: 'Aus vielen Brettern ließe sich etwas Festeres machen.',
    discoverText: 'Bretter stapeln sich. Im Plattenwerk werden sie zu festen Platten verleimt.',
    effects: [{ type: 'convert', input: { planks: 2 }, output: { plates: 1 }, perMin: 4 }],
    // Ab Level 2 zusätzlich Steine (Pressgewichte); ×1,8² als zweites Verarbeitungsglied
    cost: { tiers: [{ planks: 40, logs: 40 }, { scraper: 8, bronze: 6 }, { iron: 8, coins: 4 }], second: { stone: 4 } },
  },
  {
    id: 'woodstore', category: 'wood', name: 'Holzlager', icon: 'warehouse', hireLabel: 'Bauen',
    desc: 'Überdachter Platz für Stämme, Bretter und Platten.',
    unlock: { any: [{ node: 'sawmill' }, { res: 'logs', gte: 50 }] },
    tease: { visible: 'lumberjack' },
    hint: 'Irgendwann wird der Platz für all das Holz knapp.',
    discoverText: 'Die Stämme stapeln sich. Ein Holzlager schafft Platz.',
    effects: [{ type: 'storage', group: 'wood', amount: 140 }],
    cost: { tiers: [{ logs: 40 }, { blocks: 5, plates: 5 }, { iron: 5, blocks: 10 }] },
  },
  {
    // Runde 3: Köhlerei in der Jungsteinzeit (PK: Holzkohle ist ab Epoche 2 der rote Faden); früher in der Eisen-Kette
    id: 'charcoal', category: 'wood', name: 'Köhlerei', icon: 'coal', hireLabel: 'Bauen', ring: 2, after: 'lumberjack',
    desc: 'Verkohlt drei Stämme langsam zu zwei Holzkohle.',
    unlock: { stat: 'made:planks', gte: 40 },
    hint: 'Holz, langsam unter Erde verbrannt … (Jungsteinzeit)',
    discoverText: 'Holz, langsam unter Erde verbrannt, wird zu Holzkohle – heiß genug für Pech und später für Metall.',
    effects: [{ type: 'convert', input: { logs: 3 }, output: { coal: 2 }, perMin: 3 }],
    cost: { tiers: [{ logs: 60, stoneaxe: 10 }, { iron: 15, coins: 8 }] },
  },
];
