import type { NodeDef } from '../../engine/types';

/** Bronzezeit (Epoche 3): Kupfermine, Zinnmine → Schmelze (Bronze) → Gießerei (Bronzewerkzeuge), Metalllager. */
export const bronzeNodes: NodeDef[] = [
  {
    id: 'coppermine', category: 'bronze', name: 'Kupfermine', icon: 'copper', hireLabel: 'Graben',
    desc: 'Fördert grünlich schimmerndes Kupfer.',
    effects: [{ type: 'produce', res: 'copper', perMin: 10 }],
    cost: { tiers: [{ stone: 60, planks: 30 }, { iron: 6, blocks: 8 }, { iron: 15, coins: 8 }] },
  },
  {
    id: 'tinmine', category: 'bronze', name: 'Zinnmine', icon: 'tin', hireLabel: 'Graben',
    desc: 'Zinn ist selten – aber ohne Zinn keine Bronze.',
    unlock: { stat: 'made:copper', gte: 20 },
    hint: 'Kupfer allein ist zu weich.',
    discoverText: 'Ein Händler erzählt von Zinn in den Hügeln.',
    effects: [{ type: 'produce', res: 'tin', perMin: 4 }],
    cost: { tiers: [{ stone: 60, food: 40 }, { iron: 6, leather: 5 }, { iron: 15, coins: 8 }] },
  },
  {
    id: 'smelter', category: 'bronze', name: 'Schmelze', icon: 'fire', hireLabel: 'Bauen',
    desc: 'Schmilzt drei Kupfer und ein Zinn zu zwei Bronze (24 s je Guss); dabei bleibt Schlacke zurück. Das Feuer brennt mit Holz – oder heißer mit Holzkohle (Wahl im Blatt).',
    unlock: { stat: 'made:tin', gte: 5 },
    hint: 'Was passiert, wenn man Kupfer und Zinn zusammen schmilzt?',
    discoverText: 'Kupfer und Zinn zusammen geschmolzen: Bronze!',
    // Runde 3, Phase 5: Schlacke als Nebenprodukt (verfällt bis zur Eisenzeit, PK 0.4)
    effects: [{ type: 'convert', input: { copper: 3, tin: 1 }, output: { bronze: 2 }, byproducts: { slag: 1 }, perMin: 2.5 }],
    cost: { tiers: [{ blocks: 15, copper: 30 }, { iron: 8, coal: 8 }, { iron: 20, coins: 10 }] },
  },
  {
    // Runde 3, Phase 2.9: stellt Gegenstände her → Wirtschaft › Werkzeuge (Bronzezeit, Kettenschritt wie bisher hinter der Schmelze)
    id: 'foundry', category: 'tools', name: 'Gießerei', icon: 'anvil', hireLabel: 'Bauen', ring: 3, chainStep: 2, after: 'workbench',
    desc: 'Gießt Bronzewerkzeuge, eines nach dem anderen: Meißel und Sichel (Bronze + Stiel), Schere (zwei Bronze), Blasebalg (Leder mit Bronzedüse) und den Bronzespeer für die Truppen.',
    unlock: { stat: 'made:bronze', gte: 20 },
    hint: 'Aus Bronze lassen sich Formen gießen.',
    discoverText: 'Die ersten Bronzewerkzeuge! Damit wird alles leichter.',
    effects: [
      { type: 'convert', input: { bronze: 1, logs: 1 }, output: { chisel: 1 }, perMin: 2 },
      { type: 'convert', input: { bronze: 1, logs: 1 }, output: { sickle: 1 }, perMin: 2 },
      { type: 'convert', input: { bronze: 2 }, output: { shears: 1 }, perMin: 2 },
      { type: 'convert', input: { leather: 2, bronze: 1 }, output: { bellows: 1 }, perMin: 2 },
      // Runde 3, Phase 5 (PK Epoche 3): Bronzespeer – Waffe für Speerträger, Späher und Kaserne III
      { type: 'convert', input: { bronze: 1, logs: 2 }, output: { bronzespear: 1 }, perMin: 2 },
    ],
    cost: { tiers: [{ bronze: 25, blocks: 20 }, { iron: 8, coins: 4 }, { iron: 20, coins: 10 }] },
  },
  {
    // Runde 3, Phase 2.9: im Dorf-Ast Lagerung, freigeschaltet durch die Forschung „Erzkisten“
    id: 'metalstore', category: 'st_goods', name: 'Metalllager', icon: 'warehouse', hireLabel: 'Bauen', ring: 3,
    desc: 'Verschließbarer Raum für Erze, Metalle und Werkzeuge.',
    unlock: { all: [{ flag: 'research:store_metal' }, { stat: 'made:copper', gte: 40 }] },
    tease: { visible: 'coppermine' },
    hint: 'Metall will sicher verwahrt sein. Erforsche „Erzkisten“ (Wissen › Lagerung).',
    effects: [{ type: 'storage', group: 'metal', amount: 80 }],
    cost: { tiers: [{ blocks: 20, planks: 20 }, { iron: 6, blocks: 10 }, { iron: 15, blocks: 20 }] },
  },
];

/** Eisenzeit (Antike): Eisenmine + Holzkohle (Köhlerei, Jungsteinzeit) → Rennofen; Hochofen erst in der Renaissance (Runde 3). */
export const ironNodes: NodeDef[] = [
  {
    id: 'ironmine', category: 'iron', name: 'Eisenmine', icon: 'ore', hireLabel: 'Graben',
    desc: 'Fördert rostrotes Eisenerz.',
    energy: { pump: 0.5 },
    effects: [{ type: 'produce', res: 'ironOre', perMin: 8 }],
    cost: { tiers: [{ chisel: 30, blocks: 30 }, { iron: 20, coins: 10 }] },
  },
  {
    // Runde 3, Phase 6 (PK Epoche 4): Der Rennofen liefert Roheisen (Luppe) und Schlacke. Die Schlacke blockiert ab der
    // Eisenzeit, wenn sie niemand abnimmt (Wegebau) – oder man kippt sie auf die Halde. Ein Wasserrad am Blasebalg macht
    // ihn schneller.
    id: 'bloomery', category: 'iron', name: 'Rennofen', icon: 'fire', hireLabel: 'Bauen',
    desc: 'Schmilzt zwei Eisenerz mit einer Holzkohle zu einem Roheisen; dabei fließt Schlacke ab. Roheisen schmiedet die Grobschmiede zu Eisenbarren.',
    unlock: { stat: 'made:ironOre', gte: 10 },
    hint: 'Erz und Holzkohle – fehlt nur der Ofen.',
    discoverText: 'Der erste Rennofen glüht. Roheisen!',
    energy: { water: 0.6 },
    effects: [{ type: 'convert', input: { ironOre: 2, coal: 1 }, output: { pigIron: 1 }, byproducts: { slag: 1 }, perMin: 3 }],
    cost: { tiers: [{ blocks: 40, bellows: 10 }, { iron: 20, coins: 10 }] },
  },
  {
    // Runde 3, Phase 6 (PK Epoche 4: „Schmiede“; heißt Grobschmiede, weil die Schmiede schon das Militärgebäude ist):
    // Roheisen → Eisenbarren, Eisenbarren → Nägel, Blei → Bleirohre – eines nach dem anderen
    id: 'forge', category: 'iron', name: 'Grobschmiede', icon: 'anvil', hireLabel: 'Bauen', after: 'bloomery',
    desc: 'Schmiedet zwei Roheisen mit einer Holzkohle zu zwei Eisenbarren, schlägt aus einem Barren zehn Nägel und biegt Blei zu Rohren.',
    unlock: { stat: 'made:pigIron', gte: 4 },
    hint: 'Das Roheisen ist voller Schlacke – es muss ausgeschmiedet werden.',
    discoverText: 'Hammer, Amboss, Glut: Die Grobschmiede macht aus Roheisen Eisenbarren und Nägel.',
    energy: { hammer: 1 },
    effects: [
      { type: 'convert', input: { pigIron: 2, coal: 1 }, output: { iron: 2 }, perMin: 1.25 },
      { type: 'convert', input: { iron: 1 }, output: { nails: 10 }, perMin: 1.25 },
      { type: 'convert', input: { lead: 1 }, output: { leadpipe: 2 }, perMin: 1.25 },
    ],
    cost: { tiers: [{ blocks: 40, bellows: 6, coal: 20 }, { iron: 30, coins: 10 }] },
  },
  {
    // Runde 3, Phase 10 (PK Epoche 6): Der Hochofen gießt Gusseisen aus Erz und Steinkohle (für Kanonen, Kugeln, Pumpen)
    id: 'blastfurnace', category: 'iron', name: 'Hochofen', icon: 'tower', hireLabel: 'Bauen', ring: 6,
    desc: 'Größer und heißer: drei Eisenerz und zwei Steinkohle werden zu zwei Gusseisen; viel Schlacke fließt ab. Gusseisen brauchen Kanonengießerei und Pumpwerk. Mit Wasserrad oder Pumpwerk am Gebläse +50 %.',
    unlock: { all: [{ age: 6 }, { stat: 'made:hardcoal', gte: 20 }] },
    hint: 'Mit Steinkohle würde ein höherer Ofen flüssiges Eisen geben. (Renaissance, Kohlemine)',
    discoverText: 'Der Hochofen wird angeblasen – flüssiges Gusseisen!',
    energy: { water: 0.5, pump: 0.5 },
    effects: [{ type: 'convert', input: { ironOre: 3, hardcoal: 2 }, output: { castiron: 2 }, byproducts: { slag: 2 }, perMin: 1.5 }],
    cost: { tiers: [{ iron: 50, blocks: 60, hardcoal: 30 }, { books: 20, castiron: 40 }] },
  },
  {
    // Runde 3, Phase 6 (PK Epoche 4): Blei – selten, für Rohre, Schleuderblei und Dächer
    id: 'leadmine', category: 'iron', name: 'Bleimine', icon: 'ore', hireLabel: 'Graben', after: 'forge',
    desc: 'Folgt einer schmalen Ader grauen Bleiglanzes. Wenig Erz, aber ohne Blei keine Rohre.',
    unlock: { all: [{ age: 4 }, { node: 'forge' }] },
    hint: 'Im Eisenberg glänzt noch ein anderes Erz. (Grobschmiede)',
    discoverText: 'Bleiglanz im Berg: Die Bleimine öffnet sich.',
    energy: { pump: 0.5 },
    effects: [{ type: 'produce', res: 'leadOre', perMin: 3 }],
    cost: { tiers: [{ chisel: 20, blocks: 30, ropes: 20 }, { iron: 20, coins: 10 }] },
  },
  {
    id: 'leadsmelter', category: 'iron', name: 'Bleihütte', icon: 'fire', hireLabel: 'Bauen', after: 'leadmine',
    desc: 'Schmilzt zwei Bleierz mit einer Holzkohle zu einem Blei. Auch hier bleibt Schlacke zurück.',
    unlock: { stat: 'made:leadOre', gte: 6 },
    hint: 'Bleierz schmilzt schon bei kleiner Glut. (Bleimine)',
    discoverText: 'Silbrig fließt das Blei aus der Hütte.',
    effects: [{ type: 'convert', input: { leadOre: 2, coal: 1 }, output: { lead: 1 }, byproducts: { slag: 1 }, perMin: 1.25 }],
    cost: { tiers: [{ bricks: 40, coal: 20, bellows: 4 }, { iron: 25, coins: 10 }] },
  },
];

/** Gold: Goldwäsche → Goldmine → Münzprägung, Schatzkammer. */
export const goldNodes: NodeDef[] = [
  {
    id: 'goldpan', category: 'gold', name: 'Goldwäsche', icon: 'gold', hireLabel: 'Einrichten',
    desc: 'Wäscht Goldkörnchen aus dem Flusssand.',
    effects: [{ type: 'produce', res: 'gold', perMin: 2 }],
    cost: { tiers: [{ diggingstick: 25, food: 80 }, { iron: 15, coins: 10 }] },
  },
  {
    id: 'goldmine', category: 'gold', name: 'Goldmine', icon: 'ore', hireLabel: 'Graben',
    desc: 'Folgt der Goldader in den Berg.',
    unlock: { stat: 'made:gold', gte: 15 },
    hint: 'Das Gold im Fluss kommt irgendwoher …',
    discoverText: 'Die Goldkörner führen zu einer Ader im Berg.',
    energy: { pump: 0.5 },
    effects: [{ type: 'produce', res: 'gold', perMin: 5 }],
    cost: { tiers: [{ iron: 40, pickaxe: 10 }, { iron: 30, coins: 20 }] },
  },
  {
    id: 'mint', category: 'gold', name: 'Münzprägung', icon: 'coin', hireLabel: 'Bauen',
    desc: 'Prägt aus zwei Gold fünf Münzen. Münzen sind die Sprache des Handels.',
    unlock: { stat: 'made:gold', gte: 40 },
    hint: 'Gold in Stücken ist unpraktisch.',
    discoverText: 'Das erste geprägte Geld des Dorfes!',
    effects: [{ type: 'convert', input: { gold: 2 }, output: { coins: 5 }, perMin: 2 }],
    cost: { tiers: [{ iron: 40, gold: 30 }, { iron: 30, gold: 20 }] },
  },
  {
    // Runde 3, Phase 2.9: im Dorf-Ast Lagerung, freigeschaltet durch die Forschung „Tresorbau“
    id: 'treasury', category: 'st_goods', name: 'Schatzkammer', icon: 'warehouse', hireLabel: 'Bauen', ring: 4,
    desc: 'Gut bewacht: Platz für Gold und Münzen.',
    unlock: { all: [{ flag: 'research:store_gold' }, { stat: 'made:gold', gte: 20 }] },
    tease: { visible: 'goldpan' },
    hint: 'Gold will bewacht werden. Erforsche „Tresorbau“ (Wissen › Lagerung).',
    effects: [{ type: 'storage', group: 'treasury', amount: 100 }],
    cost: { tiers: [{ blocks: 40, iron: 20 }, { iron: 30, blocks: 30 }] },
  },
];
