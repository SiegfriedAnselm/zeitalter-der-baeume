import type { NodeDef } from '../../engine/types';

/**
 * Werkzeuge als einzelne Güter (Umbau Phase 4c). Jedes Werkzeug hat eine eigene Herstellung und wird von passenden
 * Gliedern verschlissen (`wear` in weave.ts). Lager: Werkzeugkammer.
 *   Werkplatz (Urzeit, Werkzeugmacher)    2 Gänge/min: Steinaxt, Steinhammer, Grabstock, Schaber, Knochenspeer,
 *                                         Pfeilspitzen, Bast (PK Epoche 1, docs/REZEPTE.md)
 *   Gießerei (Bronzezeit, metal.ts)       2 Gänge/min: Bronzemeißel, Sichel, Schere, Blasebalg
 *   Zeugschmiede (Eisenzeit, Schmied)     1,5 Gänge/min: Säge, Spitzhacke, Zange & Amboss, Pflug
 * Glieder mit mehreren Rezepten stellen eines nach dem anderen her: gewählt oder (Automatik) das knappste.
 * Bessere Werkzeuge halten länger und geben einen Bonus – die Wahl „billig und oft ersetzen oder teuer und langlebig“.
 */
export const toolNodes: NodeDef[] = [
  {
    // Runde 3, Phase 2: „Werkplatz“ (ersetzt die Werkbank, Kennung bleibt) mit den Rezepten aus docs/REZEPTE.md.
    // Feuerstein ist knapp: Steinaxt, Schaber und Pfeilspitzen (für den Knochenspeer) brauchen ihn – Werkzeug oder Speer.
    id: 'workbench', category: 'tools', name: 'Werkplatz', icon: 'hammer', hireLabel: 'Aufbauen',
    desc: 'Der Werkzeugmacher bindet Feuerstein, Holz, Knochen und Seil zu Werkzeugen, Jagd- und Knochenspeeren – eines nach dem anderen. Wähle, was er macht, oder lass ihn das Knappste machen. Feuerstein reicht nicht für alles: Werkzeug oder Speer?',
    effects: [
      { type: 'convert', input: { flint: 1, logs: 1, ropes: 1 }, output: { stoneaxe: 1 }, perMin: 2 },
      { type: 'convert', input: { logs: 1, stone: 1, ropes: 1 }, output: { stonehammer: 1 }, perMin: 2 },
      { type: 'convert', input: { logs: 2 }, output: { diggingstick: 1 }, perMin: 2 },
      { type: 'convert', input: { flint: 1, stone: 1 }, output: { scraper: 1 }, perMin: 2 },
      { type: 'convert', input: { bones: 2, logs: 1, ropes: 1, arrowheads: 1 }, output: { bonespear: 1 }, perMin: 2 },
      // Runde 3, Phase 2.5: Jagdspeer – das Werkzeug des Jägers (Waffen gehen nur noch an Kämpfer)
      { type: 'convert', input: { bones: 1, logs: 2, arrowheads: 1 }, output: { huntspear: 1 }, perMin: 2 },
      { type: 'convert', input: { flint: 1 }, output: { arrowheads: 3 }, perMin: 2 },
      // Bast: aus Rinde werden Fasern (Abnehmer für die Rinde, docs/REZEPTE.md)
      { type: 'convert', input: { bark: 2 }, output: { fibers: 1 }, perMin: 2 },
    ],
    cost: { tiers: [{ logs: 25, stone: 15 }, { bronze: 6, planks: 30 }, { iron: 6, coins: 3 }] },
  },
  {
    // Runde 3, Phase 4 (PK Epoche 2): Töpferei – Gefäße sind Herstellung und stehen deshalb in der Wirtschaft (Plan 2.8)
    id: 'potworks', category: 'vessels', name: 'Töpferei', icon: 'food', hireLabel: 'Bauen', ring: 2,
    desc: 'Dreht zwei Lehm auf der Scheibe und brennt sie mit einer Holzkohle zu einem Tongefäß. Gefäße brauchen Speicher, Brunnen und Heilerhütte.',
    effects: [{ type: 'convert', input: { clay: 2, coal: 1 }, output: { pots: 1 }, perMin: 2 }],
    cost: { tiers: [{ logs: 30, clay: 20 }, { bricks: 20, bronze: 5 }] },
  },
  {
    // Runde 3, Phase 2.9: im Dorf-Ast Lagerung, freigeschaltet durch die Forschung „Werkzeughaken“
    id: 'toolstore', category: 'st_goods', name: 'Werkzeugkammer', icon: 'warehouse', hireLabel: 'Bauen',
    desc: 'Haken und Regale: Jedes Werkzeug hat seinen Platz, dazu Felle und Knochen.',
    unlock: { all: [{ flag: 'research:store_tools' }, { stat: 'made:tools', gte: 5 }] },
    tease: { visible: 'workbench' },
    hint: 'Werkzeuge liegen überall herum. Erforsche „Werkzeughaken“ (Wissen › Lagerung).',
    effects: [{ type: 'storage', group: 'toolshed', amount: 20 }],
    cost: { tiers: [{ logs: 20, stone: 15 }, { blocks: 10, bronze: 4 }, { iron: 8, blocks: 12 }] },
  },
  {
    id: 'toolsmith', category: 'tools', name: 'Zeugschmiede', icon: 'anvil', hireLabel: 'Bauen', ring: 4,
    desc: 'Eisen hält länger als Bronze: Sägen, Spitzhacken, Zangen und Pflüge – eines nach dem anderen. Ab dem Mittelalter auch Stahlwerkzeug. Mit Hammerwerk doppelt so schnell.',
    unlock: { all: [{ age: 4 }, { stat: 'made:iron', gte: 10 }] },
    hint: 'Ab der Eisenzeit, wenn das erste Eisen geschmolzen ist.',
    discoverText: 'Die erste eiserne Säge! Eine Zeugschmiede baut ihre Esse auf.',
    energy: { hammer: 1 },
    effects: [
      { type: 'convert', input: { iron: 1, planks: 1 }, output: { saw: 1 }, perMin: 1.5 },
      { type: 'convert', input: { iron: 1, logs: 1 }, output: { pickaxe: 1 }, perMin: 1.5 },
      { type: 'convert', input: { iron: 2, coal: 1 }, output: { tongs: 1 }, perMin: 1.5 },
      { type: 'convert', input: { iron: 1, planks: 2 }, output: { plow: 1 }, perMin: 1.5 },
      // Runde 3, Phase 10 (PK Epoche 5): Stahlwerkzeug – hält dreimal so lange (Minen, Steinbruch, Kohlemine, Schleiferei)
      { type: 'convert', input: { steel: 1, logs: 1, leather: 1 }, output: { steeltool: 1 }, perMin: 1.5 },
    ],
    cost: { tiers: [{ iron: 15, coal: 10, planks: 25 }, { iron: 30, coins: 10 }] },
  },
];
