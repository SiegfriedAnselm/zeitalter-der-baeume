import type { NodeDef } from '../../engine/types';

/**
 * Werkzeuge als einzelne Güter (Umbau Phase 4c). Jedes Werkzeug hat eine eigene Herstellung und wird von passenden
 * Gliedern verschlissen (`wear` in weave.ts). Lager: Werkzeugkammer.
 *   Werkbank (Steinzeit, Werkzeugmacher)  2 Gänge/min: Steinhammer, Steinaxt, Grabstock, Schaber
 *   Gießerei (Bronzezeit, metal.ts)       2 Gänge/min: Bronzemeißel, Sichel, Schere, Blasebalg
 *   Zeugschmiede (Eisenzeit, Schmied)     1,5 Gänge/min: Säge, Spitzhacke, Zange & Amboss, Pflug
 * Glieder mit mehreren Rezepten stellen eines nach dem anderen her: gewählt oder (Automatik) das knappste.
 * Bessere Werkzeuge halten länger und geben einen Bonus – die Wahl „billig und oft ersetzen oder teuer und langlebig“.
 */
export const toolNodes: NodeDef[] = [
  {
    // Runde 3: heißt im Spiel „Werkplatz“ erst mit Phase 2 (dann mit Knochenspeer und Spitzen); Kennung bleibt
    id: 'workbench', category: 'tools', name: 'Werkbank', icon: 'hammer', hireLabel: 'Aufbauen',
    desc: 'Der Werkzeugmacher bindet Stein, Holz und Seil zu Werkzeugen – eines nach dem anderen. Wähle, was er macht, oder lass ihn das Knappste machen.',
    effects: [
      { type: 'convert', input: { logs: 1, stone: 1, ropes: 2 }, output: { stonehammer: 1 }, perMin: 2 },
      { type: 'convert', input: { logs: 1, stone: 2, ropes: 1 }, output: { stoneaxe: 1 }, perMin: 2 },
      { type: 'convert', input: { logs: 2 }, output: { diggingstick: 1 }, perMin: 2 },
      { type: 'convert', input: { stone: 2 }, output: { scraper: 1 }, perMin: 2 },
    ],
    cost: { tiers: [{ logs: 25, stone: 15 }, { bronze: 6, planks: 30 }, { iron: 6, coins: 3 }] },
  },
  {
    id: 'toolstore', category: 'tools', name: 'Werkzeugkammer', icon: 'warehouse', hireLabel: 'Bauen',
    desc: 'Haken und Regale: Jedes Werkzeug hat seinen Platz.',
    unlock: { stat: 'made:tools', gte: 5 },
    tease: { visible: 'workbench' },
    hint: 'Werkzeuge liegen überall herum.',
    effects: [{ type: 'storage', group: 'toolshed', amount: 20 }],
    cost: { tiers: [{ logs: 20, stone: 15 }, { blocks: 10, bronze: 4 }, { iron: 8, blocks: 12 }] },
  },
  {
    id: 'toolsmith', category: 'tools', name: 'Zeugschmiede', icon: 'anvil', hireLabel: 'Bauen', ring: 4,
    desc: 'Eisen hält länger als Bronze: Sägen, Spitzhacken, Zangen und Pflüge – eines nach dem anderen.',
    unlock: { all: [{ age: 4 }, { stat: 'made:iron', gte: 10 }] },
    hint: 'Ab der Eisenzeit, wenn das erste Eisen geschmolzen ist.',
    discoverText: 'Die erste eiserne Säge! Eine Zeugschmiede baut ihre Esse auf.',
    effects: [
      { type: 'convert', input: { iron: 1, planks: 1 }, output: { saw: 1 }, perMin: 1.5 },
      { type: 'convert', input: { iron: 1, logs: 1 }, output: { pickaxe: 1 }, perMin: 1.5 },
      { type: 'convert', input: { iron: 2, coal: 1 }, output: { tongs: 1 }, perMin: 1.5 },
      { type: 'convert', input: { iron: 1, planks: 2 }, output: { plow: 1 }, perMin: 1.5 },
    ],
    cost: { tiers: [{ iron: 15, coal: 10, planks: 25 }, { iron: 30, coins: 10 }] },
  },
];
