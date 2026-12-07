import type { AgeDef, Cond } from '../engine/types';
import { balance } from './balance';

/**
 * Kettenglieder (Herstellung/Verarbeitung) je Kette und Epoche – für „in jeder Kette ein Glied auf …“.
 * Urzeit: nur die Glieder der Epoche 1; Jungsteinzeit: dazu die umgezogenen Glieder (Sägewerk, Fischer, Feld, Steinbruch, Steinmetz).
 */
// Runde 3, Phase 2: die Urzeit-Ketten nach PK Epoche 1 (Förster und Seilerei gehören jetzt in die Jungsteinzeit)
const chainsAge1: Record<string, string[]> = {
  wood: ['lumberjack'],
  food: ['gatherer', 'hunter'],
  stone: ['stonecollector'],
  fire: ['campfire'],
  tools: ['workbench'],
};
const chainsAge2: Record<string, string[]> = {
  wood: ['forester', 'sawmill'],
  food: ['hunter', 'fisher', 'field'],
  stone: ['quarry', 'mason'],
  reed: ['reedcutter', 'ropery'],
  armory: ['tipmaker'],
};
const eachChain = (chains: Record<string, string[]>, c: (id: string) => Cond): Cond[] => Object.values(chains).map((ids) => ({ any: ids.map(c) }));
const guildsAtL3: Cond = {
  atLeast: 3,
  // Runde 3, Phase 3: Gilden der Berufe mit Tätigkeit bis zur Bronzezeit (Berufsbaum)
  of: ['woodcutter', 'gatherer', 'hunter', 'farmer', 'stonemason', 'forester', 'charcoaler', 'tanner', 'woodworker', 'oxherd', 'weaver', 'miner', 'smelter', 'scribe'].map(
    (j): Cond => ({ node: 'guild_' + j, level: 3 }),
  ),
};

/**
 * Die 10 Epochen (Runde 3, Phase 1). `cost` und `levels` gelten für den Aufstieg IN diese Epoche.
 * Umgeformt aus den 9 Zeitaltern von Runde 2: Steinzeit → Urzeit + Jungsteinzeit, Eisenzeit + Antike → Eisenzeit (Antike),
 * neu Epoche 10 (gesperrt bis Phase 13). Die Bedingungen sind die alten, auf die neuen Epochen verteilt; Wellenziel +
 * Tribut + Epochen-Meilenstein ersetzen sie in Phase 4 (Wellenziele schon in `balance.ageWaveTargets`).
 */
export const ages: AgeDef[] = [
  { n: 1, name: 'Urzeit', color: '#8a7a64', cost: {}, levels: 0, doctrines: [], desc: 'Holz, Nahrung, Steine, Schilf und die ersten Werkzeuge' },
  {
    n: 2, name: 'Jungsteinzeit', color: '#6f8a4a', levels: 25,
    // Runde 3, Phase 2: Urzeit-Güter (Seil, Fell, Knochenspeer statt nur Holz/Nahrung/Stein)
    cost: { logs: 200, food: 200, stone: 80, ropes: 30, fur: 25, huntspear: 10 },
    // Aus dem alten Steinzeit-Aufstieg: Welle, Rathaus, Bewohner und in jeder Urzeit-Kette ein Glied auf Level 3
    require: [{ wave: balance.ageWave[2] }, { node: 'b_townhall', level: 2 }, { residents: 7 }, ...eachChain(chainsAge1, (id) => ({ node: id, level: 3 }))],
    desc: 'Förster, Sägewerk, Seilerei, Steinbruch und Steinmetz, Fischer und Feld, Köhlerei. Stufe II aller Urzeit-Knoten wird möglich.',
    doctrines: [
      { id: 'craft', name: 'Handwerk', desc: '+15 % Produktion', effects: [{ type: 'stat', key: 'prod%:*', amount: 0.15 }] },
      { id: 'trade', name: 'Handel', desc: '−12 % Kosten', effects: [{ type: 'stat', key: 'cost%:*', amount: -0.12 }] },
      { id: 'war', name: 'Krieg', desc: '+25 % Kampfkraft', effects: [{ type: 'stat', key: 'power%', amount: 0.25 }] },
    ],
  },
  {
    n: 3, name: 'Bronzezeit', color: '#b0793a', levels: 60, research: ['orelore'],
    cost: { planks: 40, food: 120, blocks: 30 },
    require: [{ wave: balance.ageWave[3] }, { node: 'b_townhall', level: 3 }, { residents: 8 }, ...eachChain(chainsAge2, (id) => ({ node: id, level: 4 }))],
    desc: 'Kupfer, Zinn und Bronze, Weide, Schrift. Plattenwerk und Pfeile.',
    doctrines: [
      { id: 'craft3', name: 'Zünfte', desc: '+20 % Produktion', effects: [{ type: 'stat', key: 'prod%:*', amount: 0.2 }] },
      { id: 'storage3', name: 'Vorratshaltung', desc: '+50 % Lagerplatz überall', effects: [{ type: 'stat', key: 'storage%:*', amount: 0.5 }] },
      { id: 'war3', name: 'Eroberung', desc: '+40 % Kampfkraft', effects: [{ type: 'stat', key: 'power%', amount: 0.4 }] },
    ],
  },
  {
    // Eisenzeit und Antike sind eine Epoche: Bedingungen des alten Eisenzeit-Aufstiegs
    n: 4, name: 'Eisenzeit (Antike)', color: '#5b6470', levels: 300, research: ['metallurgy'],
    cost: { bronze: 120, chisel: 20, sickle: 20, knowledge: 200, blocks: 60, cloth: 40, leather: 25 },
    require: [{ node: 'b_barracks', level: 3 }, { residents: 20 }, guildsAtL3, ...eachChain(chainsAge2, (id) => ({ node: id, level: 1, tier: 2 }))],
    desc: 'Eisenerz, Eisen, Gold und Münzen, Marmor, Glaube & Kultur, erstes Wunder, Ballista.',
    doctrines: doctrines(4, 'Republik', 'Kult', 'Legion'),
  },
  {
    // Bedingungen des alten Antike-Aufstiegs (die Antike ist jetzt Teil der Eisenzeit) und Kosten des Mittelalters
    n: 5, name: 'Mittelalter', color: '#6b4f8a', levels: 800, research: ['philosophy', 'mechanics'],
    cost: { marble: 400, coins: 500, faith: 300, knowledge: 6000 },
    require: [{ node: 'university' }, { node: 'b_smithy', level: 3 }, { residents: 35 }, { jobLevel: '*', gte: 4 }],
    desc: 'Stahl, Burgen, Ritter, Feuerturm, Windmühle.',
    doctrines: doctrines(5, 'Gilden', 'Kirche', 'Lehnswesen'),
  },
  {
    n: 6, name: 'Renaissance', color: '#2f7a7a', levels: 1250, research: ['education'],
    cost: { steel: 400, marble: 800, culture: 400, knowledge: 2.5e4 },
    desc: 'Papier, Bücher, Schießpulver, Kohle, Hochofen, Kanonenturm, Musketiere.',
    doctrines: doctrines(6, 'Kaufleute', 'Humanismus', 'Söldner'),
  },
  {
    n: 7, name: 'Industrialisierung', color: '#7a4a32', levels: 1750, research: ['gunpowder'],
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
    desc: 'Silizium, Chips, Fusion, Laserturm, Drohnen.',
    doctrines: doctrines(9, 'Automation', 'Singularität', 'Roboterarmee'),
  },
  {
    // Epoche 10 kommt mit Phase 13 (Magie, Glaube, Verderbnis, Meisterberufe). Bis dahin: Ring sichtbar, Aufstieg gesperrt.
    // Die Doktrin dieser Epoche ist die Weihe (Kirche / Unterwelt / Bann) – ebenfalls Phase 13.
    n: 10, name: 'Zeitalter der Magie und des Glaubens', color: '#8a4ac8', levels: 3000, locked: true,
    cost: { chips: 1000, power: 5000, faith: 1e4 },
    desc: 'Magie und Glaube, Verderbnis, Meisterberufe. Kommt später – danach wächst alles unendlich weiter.',
    doctrines: [],
  },
];

/** Drei Doktrinen je späterer Epoche: Wirtschaft, Geist, Krieg (je Epoche etwas stärker). */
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
