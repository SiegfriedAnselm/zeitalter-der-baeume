import type { NodeDef } from '../../engine/types';

/**
 * Holz-Kette (Runde 3, Phase 2: Urzeit neu, PK Epoche 1):
 *   Wald (Urzeit)     wächst von selbst nach (2 Bäume/min bis zur Waldgrenze), steht in jedem Spiel
 *   Holzfäller        1 Baum → 8 Holz + 1 Rinde (Holzfällerplatz im Wald), 2 Gänge/min – auf Level 1 so viel, wie nachwächst
 *   Förster (Jungsteinzeit) pflanzt nach – die Antwort auf den schrumpfenden Wald (Beförderung aus Holzfäller L4: Phase 3)
 *   Sägewerk (Jungsteinzeit) 1 Holz → 2 Bretter, Plattenwerk (Bronzezeit) 2 Bretter → 1 Platte, Holzlager
 * Ohne Förster schrumpft der Wald, wenn mehr gefällt wird, als nachwächst; ein kleiner Wald bremst Jäger und Sammler
 * (Lebensraum, in der Urzeit höchstens −25 %, `balance.habitatBrake`).
 */
export const woodNodes: NodeDef[] = [
  {
    // Runde 3, Phase 2: Der Wald ist ein Knoten (Landschaft auf der 3D-Karte) und steht von Anfang an
    id: 'forest', category: 'wood', name: 'Wald', icon: 'tree', maxTier: 1, maxLevel: 1, firstFree: true, hireLabel: 'Betreten',
    desc: 'Der Urwald rund ums Dorf: 400 Bäume. Er wächst von selbst langsam nach (2 Bäume je Minute). Wird mehr gefällt, als nachwächst, schrumpft er – und ein kleiner Wald bremst Jäger und Sammler (in der Urzeit höchstens um 25 %). Erst der Förster der Jungsteinzeit pflanzt nach.',
    // Waldgrenze 40 (Grundlager) + 360 = 400 Bäume: Er schrumpft langsam, über die ganze Urzeit (Plan 2.7)
    effects: [
      { type: 'produce', res: 'trees', perMin: 2 },
      { type: 'storage', group: 'forest', amount: 360 },
    ],
    cost: { tiers: [{}] },
  },
  {
    // Runde 3, Phase 2: gratis Startberuf (der Sammler kostet 10 Holz – Wunsch des Spielers aus 0.7.3)
    id: 'lumberjack', category: 'wood', name: 'Holzfäller', icon: 'axe', hireLabel: 'Einstellen', firstFree: true,
    desc: 'Fällt Bäume im Wald und zerlegt sie: Aus jedem Baum werden acht Holz, dazu ein Stück Rinde. Auf Level 1 fällt er so viel, wie nachwächst – jedes weitere Level lässt den Wald schrumpfen. Lässt immer 10 Bäume stehen.',
    hint: 'Im Wald stehen genug Bäume – wer nimmt die Axt?',
    discoverText: 'Ein Holzfäller kommt ins Dorf.',
    effects: [{ type: 'convert', input: { trees: 1 }, output: { logs: 8 }, byproducts: { bark: 1 }, perMin: 2 }],
    cost: { tiers: [{ food: 8 }, { stoneaxe: 5, planks: 10 }, { iron: 5 }] },
  },
  {
    // Runde 3, Phase 2: Jungsteinzeit (Beförderung aus Holzfäller L4 kommt mit Phase 3) – Antwort auf den schrumpfenden Wald
    id: 'forester', category: 'wood', name: 'Förster', icon: 'sapling', hireLabel: 'Einstellen', ring: 2, after: 'lumberjack',
    desc: 'Zieht Setzlinge und gießt sie: Aus einem Wasser werden zwei junge Bäume. Der Wald schrumpft nicht mehr, und jedes Level macht ihn größer.',
    hint: 'Der Wald wird kleiner … Jemand müsste nachpflanzen. (Jungsteinzeit)',
    discoverText: 'Ein Förster setzt die ersten Setzlinge: Der Wald wächst wieder.',
    effects: [
      // Runde 3, Phase 4 (PK Epoche 2): Setzlinge brauchen Wasser (10 Bäume je Minute wie bisher, dafür 5 Wasser)
      { type: 'convert', input: { water: 1 }, output: { trees: 2 }, perMin: 5 },
      { type: 'storage', group: 'forest', amount: 20 },
    ],
    cost: { tiers: [{ logs: 40, food: 30 }, { diggingstick: 4, plates: 4 }, { iron: 4 }] },
  },
  {
    // Runde 3: Jungsteinzeit (Spaltplatz für Bohlen)
    id: 'sawmill', category: 'wood', name: 'Sägewerk', icon: 'saw', hireLabel: 'Bauen', ring: 2, after: 'lumberjack',
    desc: 'Spaltet und sägt jedes Holz in zwei Bretter.',
    unlock: { stat: 'made:logs', gte: 10 },
    hint: 'Holz allein baut noch kein Haus. (Jungsteinzeit)',
    discoverText: 'Das Holz liegt bereit. Ein Sägewerk könnte daraus Bretter machen.',
    // Runde 3, Phase 6: Ein Wasserrad treibt das Sägegatter (+50 %)
    energy: { water: 0.5, wind: 0.5 },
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
    // Runde 3, Phase 2.9: im Dorf-Ast Lagerung, freigeschaltet durch die Forschung „Holz stapeln“
    id: 'woodstore', category: 'st_raw', name: 'Holzlager', icon: 'warehouse', hireLabel: 'Bauen',
    desc: 'Überdachter Platz für Holz, Rinde, Bretter und Platten.',
    unlock: { all: [{ flag: 'research:store_wood' }, { any: [{ node: 'sawmill' }, { res: 'logs', gte: 50 }, { stat: 'made:logs', gte: 150 }] }] },
    tease: { visible: 'lumberjack' },
    hint: 'Irgendwann wird der Platz für all das Holz knapp. Erforsche „Holz stapeln“ (Wissen › Lagerung).',
    discoverText: 'Das Holz stapelt sich. Ein Holzlager schafft Platz.',
    effects: [{ type: 'storage', group: 'wood', amount: 140 }],
    cost: { tiers: [{ logs: 40 }, { blocks: 5, plates: 5 }, { iron: 5, blocks: 10 }] },
  },
  {
    // Runde 3: Köhlerei in der Jungsteinzeit (PK: Holzkohle ist ab Epoche 2 der rote Faden); früher in der Eisen-Kette
    id: 'charcoal', category: 'wood', name: 'Köhlerei', icon: 'coal', hireLabel: 'Bauen', ring: 2, after: 'lumberjack',
    desc: 'Verkohlt drei Holz langsam zu zwei Holzkohle; dabei fällt Asche ab. Holzkohle brauchen Brennofen und Töpferei, später jede Schmelze.',
    unlock: { stat: 'made:planks', gte: 40 },
    hint: 'Holz, langsam unter Erde verbrannt … (Jungsteinzeit)',
    discoverText: 'Holz, langsam unter Erde verbrannt, wird zu Holzkohle – heiß genug für Pech und später für Metall.',
    effects: [{ type: 'convert', input: { logs: 3 }, output: { coal: 2 }, byproducts: { ash: 1 }, perMin: 3 }],
    cost: { tiers: [{ logs: 60, stoneaxe: 10 }, { iron: 15, coins: 8 }] },
  },
  {
    // Runde 3, Phase 6 (PK Epoche 4): Siederei – Asche aus Köhlerei, Brennofen, Steinofen und Bäckerei wird Pottasche
    id: 'potashworks', category: 'wood', name: 'Siederei', icon: 'fire', hireLabel: 'Bauen', ring: 4, after: 'charcoal',
    desc: 'Laugt drei Asche mit Wasser aus und siedet die Lauge zu einer Pottasche – für Schmiede, Bäckerei und Bleihütte. So wird die Asche aus Öfen und Meilern etwas wert.',
    unlock: { all: [{ age: 4 }, { stat: 'made:ash', gte: 30 }] },
    tease: { age: 4 },
    hint: 'Die Asche türmt sich. Man könnte sie auslaugen … (Eisenzeit)',
    discoverText: 'Aus Asche wird Lauge, aus Lauge Pottasche: Die Siederei.',
    effects: [{ type: 'convert', input: { ash: 3, water: 1 }, output: { potash: 1 }, perMin: 2 }],
    cost: { tiers: [{ bricks: 30, pots: 10, coal: 10 }, { iron: 10, coins: 6 }] },
  },
];
