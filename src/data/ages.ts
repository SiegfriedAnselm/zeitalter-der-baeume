import type { AgeDef, Cond } from '../engine/types';
import { balance } from './balance';

/** Kettenglieder (Herstellung/Verarbeitung) der Steinzeit-Ketten – für „in jeder Kette ein Glied auf …“. */
const stoneAgeChains: Record<string, string[]> = {
  wood: ['forester', 'lumberjack', 'sawmill', 'platemill'],
  food: ['gatherer', 'hunter', 'fisher', 'field'],
  stone: ['stonecollector', 'quarry', 'mason'],
  reed: ['reedcutter', 'ropery'],
  armory: ['tipmaker', 'fletcher'],
};
const eachChain = (c: (id: string) => Cond): Cond[] => Object.values(stoneAgeChains).map((ids) => ({ any: ids.map(c) }));
const guildsAtL3: Cond = {
  atLeast: 3,
  of: ['woodcutter', 'gatherer', 'hunter', 'fisher', 'farmer', 'stonemason', 'carpenter', 'herder', 'tanner', 'scholar', 'miner', 'smelter', 'smith', 'bowyer'].map(
    (j): Cond => ({ node: 'guild_' + j, level: 3 }),
  ),
};

/**
 * Die 9 Zeitalter. `cost` und `levels` gelten für den Aufstieg IN dieses Zeitalter.
 */
export const ages: AgeDef[] = [
  { n: 1, name: 'Steinzeit', color: '#8a7a64', cost: {}, levels: 0, doctrines: [], desc: 'Holz, Stein, Nahrung' },
  {
    n: 2, name: 'Bronzezeit', color: '#b0793a', levels: 50, research: ['orelore'],
    cost: { plates: 20, food: 120, stone: 70 },
    // Querschnitt (VERFLECHTUNG.md 7): Welle, Langhaus, Bewohner und in jeder Steinzeit-Kette ein Glied auf Level 5
    require: [{ wave: balance.ageWave[2] }, { node: 'b_longhouse', level: 3 }, { residents: 8 }, ...eachChain((id) => ({ node: id, level: 5 }))],
    desc: 'Kupfer, Zinn und Bronze, Wissen. Stufe II aller Knoten wird möglich.',
    doctrines: [
      { id: 'craft', name: 'Handwerk', desc: '+15 % Produktion', effects: [{ type: 'stat', key: 'prod%:*', amount: 0.15 }] },
      { id: 'trade', name: 'Handel', desc: '−12 % Kosten', effects: [{ type: 'stat', key: 'cost%:*', amount: -0.12 }] },
      { id: 'war', name: 'Krieg', desc: '+25 % Kampfkraft', effects: [{ type: 'stat', key: 'power%', amount: 0.25 }] },
    ],
  },
  {
    n: 3, name: 'Eisenzeit', color: '#5b6470', levels: 300, research: ['metallurgy'],
    cost: { bronze: 120, chisel: 20, sickle: 20, knowledge: 200, blocks: 60, cloth: 40, leather: 25 },
    require: [{ node: 'b_barracks', level: 3 }, { residents: 20 }, guildsAtL3, ...eachChain((id) => ({ node: id, level: 1, tier: 2 }))],
    desc: 'Eisenerz, Kohle, Eisen, Gold. Stufe III wird möglich.',
    doctrines: [
      { id: 'craft3', name: 'Zünfte', desc: '+20 % Produktion', effects: [{ type: 'stat', key: 'prod%:*', amount: 0.2 }] },
      { id: 'storage3', name: 'Vorratshaltung', desc: '+50 % Lagerplatz überall', effects: [{ type: 'stat', key: 'storage%:*', amount: 0.5 }] },
      { id: 'war3', name: 'Eroberung', desc: '+40 % Kampfkraft', effects: [{ type: 'stat', key: 'power%', amount: 0.4 }] },
    ],
  },
  {
    n: 4, name: 'Antike', color: '#a88a3c', levels: 570, research: ['philosophy'],
    cost: { iron: 400, coins: 250, knowledge: 1500, food: 600, leather: 80 },
    require: [{ node: 'university' }, { node: 'b_smithy', level: 3 }, { residents: 35 }, { skill: '*', gte: 0.6 }],
    desc: 'Marmor, Glaube & Kultur, erstes Wunder, Ballista.',
    doctrines: doctrines(4, 'Republik', 'Kult', 'Legion'),
  },
  {
    n: 5, name: 'Mittelalter', color: '#6b4f8a', levels: 1050, research: ['mechanics'],
    cost: { marble: 400, coins: 500, faith: 300, knowledge: 6000 },
    desc: 'Stahl, Burgen, Ritter, Trebuchet.',
    doctrines: doctrines(5, 'Gilden', 'Kirche', 'Lehnswesen'),
  },
  {
    n: 6, name: 'Renaissance', color: '#2f7a7a', levels: 1250, research: ['education'],
    cost: { steel: 400, marble: 800, culture: 400, knowledge: 2.5e4 },
    desc: 'Papier, Bücher, Schießpulver, Kanonenturm, Musketiere.',
    doctrines: doctrines(6, 'Kaufleute', 'Humanismus', 'Söldner'),
  },
  {
    n: 7, name: 'Industrie', color: '#7a4a32', levels: 1750, research: ['gunpowder'],
    cost: { books: 400, gunpowder: 300, steel: 1000, knowledge: 1e5 },
    desc: 'Dampf, Fabriken, Förderbänder, Mörser.',
    doctrines: doctrines(7, 'Kapital', 'Aufklärung', 'Wehrpflicht'),
  },
  {
    n: 8, name: 'Moderne', color: '#3d5a8a', levels: 2050, research: ['railroad'],
    cost: { goods: 600, steam: 1000, books: 1000, knowledge: 4e5 },
    desc: 'Öl, Strom, Elektroturm, Panzer.',
    doctrines: doctrines(8, 'Konzerne', 'Wissenschaft', 'Mobilmachung'),
  },
  {
    n: 9, name: 'Zukunft', color: '#2a8aa8', levels: 2200, research: ['combustion'],
    cost: { fuel: 800, power: 2000, goods: 1500, knowledge: 1.5e6 },
    desc: 'Silizium, Chips, Fusion, Laserturm, Drohnen. Danach wächst alles unendlich weiter.',
    doctrines: doctrines(9, 'Automation', 'Singularität', 'Roboterarmee'),
  },
];

/** Drei Doktrinen je spätem Zeitalter: Wirtschaft, Geist, Krieg (je Zeitalter etwas stärker). */
function doctrines(n: number, eco: string, mind: string, war: string): AgeDef['doctrines'] {
  const k = 1 + (n - 4) * 0.25;
  return [
    { id: `eco${n}`, name: eco, desc: `+${Math.round(20 * k)} % Produktion`, effects: [{ type: 'stat', key: 'prod%:*', amount: 0.2 * k }] },
    {
      id: `mind${n}`, name: mind, desc: `+${Math.round(25 * k)} % Forschungstempo, Glaube und Kultur`,
      effects: [
        { type: 'stat', key: 'research%', amount: 0.25 * k },
        { type: 'stat', key: 'prod%:faith', amount: 0.25 * k },
        { type: 'stat', key: 'prod%:culture', amount: 0.25 * k },
      ],
    },
    { id: `war${n}`, name: war, desc: `+${Math.round(40 * k)} % Kampfkraft`, effects: [{ type: 'stat', key: 'power%', amount: 0.4 * k }] },
  ];
}
