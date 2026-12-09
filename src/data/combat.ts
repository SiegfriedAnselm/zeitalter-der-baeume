import type { CombatConfig, UnitDef } from '../engine/combat';
import { ageCost } from './costs';

/**
 * Ausbildung je Soldat (Phase 5): Zeit, Kosten (Nahrung, ab der Eisenzeit dazu Stoff) und Ausrüstung aus der
 * Waffenkammer (nur „ausgerüstet“). Bis zum Mittelalter feste Werte, danach wachsend nach Zeitalter (grob).
 */
const trainTable: Record<string, NonNullable<UnitDef['train']>> = {
  // Runde 3, Phase 2: Urzeit-Truppen kosten Urzeit-Güter – Keulenkrieger: Nahrung + Fell, ausgerüstet mit Knochenspeer
  club: { sec: 20, cost: { food: 15, fur: 1 }, gear: { bonespear: 1 } },
  // Schleuderer: Nahrung + Fasern (Schleuder), ausgerüstet mit Pfeilspitzen aus Feuerstein als Geschosse
  sling: { sec: 20, cost: { food: 12, fibers: 2 }, gear: { arrowheads: 3 } },
  // Speerträger (Jungsteinzeit): Knochenspeer statt Holz, Fell als Schutz – kein Stoff/Leder vor der Bronzezeit
  spear: { sec: 30, cost: { food: 25, bonespear: 1 }, gear: { fur: 2, arrowheads: 3 } },
  archer: { sec: 30, cost: { food: 20, cloth: 2, arrows: 4 }, gear: { bows: 1, armor: 1 } },
  scout: { sec: 40, cost: { food: 40, cloth: 2, leather: 2 }, gear: { armor: 1, swords: 1 } },
  // Runde 3, Phase 6: ab der Eisenzeit essen Truppen Brot (Mühle → Bäckerei) als Marschverpflegung
  sword: { sec: 40, cost: { food: 30, bread: 6, cloth: 4 }, gear: { swords: 1, armor: 2 } },
  rider: { sec: 50, cost: { food: 45, bread: 8, cloth: 4, leather: 4 }, gear: { swords: 1, armor: 2 } },
  pike: { sec: 50, cost: { food: 55, bread: 10, cloth: 6 }, gear: { swords: 1, armor: 3 } },
  xbow: { sec: 50, cost: { food: 50, bread: 8, cloth: 6, arrows: 10 }, gear: { bows: 2, armor: 2 } },
  knight: { sec: 70, cost: { food: 100, bread: 14, cloth: 8, leather: 6 }, gear: { swords: 2, armor: 4 } },
};

function training(u: UnitDef): NonNullable<UnitDef['train']> {
  if (trainTable[u.id]) return trainTable[u.id];
  const k = Math.pow(1.8, u.ring - 5);
  const r = (v: number) => Math.max(1, Math.round(v * k));
  return { sec: Math.round(50 * Math.pow(1.2, u.ring - 5)), cost: { food: r(80), cloth: r(6) }, gear: ageCost(u.ring, 0.25) };
}

const withTraining = (units: UnitDef[]): UnitDef[] => units.map((u) => ({ ...u, node: `u_${u.id}`, train: training(u) }));

/** Kampf-Grundwerte, Turmtypen, Gegner und Wellen. */
export const combat: CombatConfig = {
  // Gegner-Wissen aus der Aufklärung (welcher Knoten was freischaltet: src/data/nodes/defense.ts, Kategorie def_scout)
  intel: {
    count: 'Anzahl und Gegnertypen',
    vitals: 'Leben und Schaden',
    traits: 'Tempo, Rüstung, fliegend',
    boss: 'Boss-Werte',
    next: 'Übernächste Welle',
    forecast: 'Sieg-Prognose',
  },
  hero: { atk: 10, aps: 1, hp: 120, range: 2, crit: 0.05, critDmg: 2 },
  towers: [
    { id: 'wood', name: 'Holzturm', node: 'tw_wood', range: 35, targets: 1, antiAir: true },
    { id: 'bow', name: 'Bogenturm', node: 'tw_bow', range: 55, targets: 1, antiAir: true },
    { id: 'fire', name: 'Feuerturm', node: 'tw_fire', range: 30, targets: 2, antiAir: true },
    { id: 'ballista', name: 'Ballista', node: 'tw_ballista', range: 70, targets: 1, antiAir: true },
    { id: 'trebuchet', name: 'Trebuchet', node: 'tw_trebuchet', range: 90, targets: 3, antiAir: false },
    { id: 'cannon', name: 'Kanonenturm', node: 'tw_cannon', range: 60, targets: 3, antiAir: true },
    { id: 'mortar', name: 'Mörser', node: 'tw_mortar', range: 80, targets: 5, antiAir: false },
    { id: 'tesla', name: 'Elektroturm', node: 'tw_tesla', range: 45, targets: 4, antiAir: true },
    { id: 'laser', name: 'Laserturm', node: 'tw_laser', range: 100, targets: 1, antiAir: true },
  ],
  units: withTraining([
    // Kaserne
    { id: 'club', name: 'Keulenkrieger', building: 'b_barracks', ring: 1, atk: 3, def: 2, hp: 30, speed: 5, desc: 'Billig und zäh – die ersten Krieger des Dorfes.' },
    { id: 'spear', name: 'Speerträger', building: 'b_barracks', ring: 2, atk: 6, def: 4, hp: 50, speed: 5, desc: 'Halten Reiter und schnelle Gegner auf Abstand.' },
    { id: 'sword', name: 'Schwertkämpfer', building: 'b_barracks', ring: 4, atk: 14, def: 8, hp: 90, speed: 5, desc: 'Gut gerüstet, stark im Handgemenge.' },
    { id: 'pike', name: 'Pikenier', building: 'b_barracks', ring: 5, atk: 30, def: 16, hp: 180, speed: 4, desc: 'Lange Spieße gegen schwere Gegner.' },
    { id: 'halberd', name: 'Hellebardier', building: 'b_barracks', ring: 6, atk: 70, def: 30, hp: 380, speed: 4, desc: 'Schlägt und sticht zugleich.' },
    { id: 'infantry', name: 'Infanterie', building: 'b_barracks', ring: 7, atk: 160, def: 60, hp: 800, speed: 6, desc: 'Gedrillte Linien mit Bajonett.' },
    { id: 'soldier', name: 'Soldaten', building: 'b_barracks', ring: 8, atk: 380, def: 120, hp: 1700, speed: 7, desc: 'Moderne Ausrüstung, Funk, Helme.' },
    { id: 'exo', name: 'Exo-Soldaten', building: 'b_barracks', ring: 9, atk: 900, def: 260, hp: 3600, speed: 9, desc: 'Kraftanzüge aus der Zukunft.' },
    // Schießhaus
    { id: 'sling', name: 'Schleuderer', building: 'b_range', ring: 1, atk: 2.5, def: 1, hp: 18, speed: 5, range: 30, antiAir: true, desc: 'Steine treffen auch Vögel.' },
    { id: 'archer', name: 'Bogenschützen', building: 'b_range', ring: 3, atk: 5, def: 2, hp: 30, speed: 5, range: 45, antiAir: true, desc: 'Große Reichweite, trifft Fliegende.' },
    { id: 'xbow', name: 'Armbrustschützen', building: 'b_range', ring: 5, atk: 22, def: 6, hp: 80, speed: 4, range: 50, antiAir: true, desc: 'Langsam, aber durchschlagend.' },
    { id: 'musket', name: 'Musketiere', building: 'b_range', ring: 6, atk: 55, def: 12, hp: 160, speed: 4, range: 55, antiAir: true, desc: 'Pulverdampf und laute Salven.' },
    { id: 'rifle', name: 'Schützen', building: 'b_range', ring: 7, atk: 130, def: 25, hp: 340, speed: 5, range: 70, antiAir: true, desc: 'Gezogene Läufe, weite Schüsse.' },
    { id: 'sniper', name: 'Scharfschützen', building: 'b_range', ring: 8, atk: 320, def: 40, hp: 700, speed: 5, range: 100, antiAir: true, desc: 'Ein Schuss, ein Treffer.' },
    { id: 'drone', name: 'Drohnenpiloten', building: 'b_range', ring: 9, atk: 800, def: 80, hp: 1500, speed: 12, range: 120, antiAir: true, desc: 'Steuern Schwärme aus der Ferne.' },
    // Stall
    { id: 'scout', name: 'Späher', building: 'b_stable', ring: 3, atk: 5, def: 2, hp: 40, speed: 14, desc: 'Schnell draußen, fangen Gegner früh ab.' },
    { id: 'rider', name: 'Reiter', building: 'b_stable', ring: 4, atk: 12, def: 5, hp: 80, speed: 14, desc: 'Wucht des Ansturms.' },
    { id: 'knight', name: 'Ritter', building: 'b_stable', ring: 5, atk: 28, def: 14, hp: 200, speed: 12, desc: 'Schwer gepanzert, tödlich im Angriff.' },
    { id: 'cuirassier', name: 'Kürassiere', building: 'b_stable', ring: 6, atk: 65, def: 26, hp: 420, speed: 13, desc: 'Brustpanzer und Pistolen.' },
    // Werkstatt
    { id: 'cannon', name: 'Feldkanonen', building: 'b_workshop', ring: 6, atk: 110, def: 10, hp: 250, speed: 2, range: 80, desc: 'Schweres Feuer auf Gruppen. Trifft keine Fliegenden.' },
    { id: 'tank', name: 'Panzer', building: 'b_workshop', ring: 8, atk: 700, def: 200, hp: 3000, speed: 8, range: 60, desc: 'Stahl auf Ketten.' },
    { id: 'mech', name: 'Kampfroboter', building: 'b_workshop', ring: 9, atk: 1800, def: 400, hp: 7000, speed: 9, range: 70, antiAir: true, desc: 'Die Zukunft des Krieges.' },
   ]),
  // Miliz (Phase 5): Bewohner mit Arbeitsplatz „Bürgerwehr“ – schwächer als Berufssoldaten, wachsen mit Erfahrung
  // ageFrom 3: Die Miliz wächst ab der Bronzezeit (früher Zeitalter 2) je Epoche ×ageGrowth
  militia: { node: 'm_militia', job: 'militia', atk: 2.5, def: 1.5, hp: 28, speed: 5, ageGrowth: 2.2, ageFrom: 3 },
  enemies: [
    {
      id: 'normal', share: 3, fromAge: 1, fromWave: 1, hp: 18, speed: 6, dmg: 2.5, armor: 0,
      names: ['Plünderer', 'Räuber', 'Krieger', 'Legionär', 'Fußknecht', 'Landsknecht', 'Infanterist', 'Soldat', 'Kampfdroide', 'Untoter'],
    },
    {
      id: 'fast', share: 1.5, fromAge: 1, fromWave: 3, hp: 10, speed: 12, dmg: 1.5, armor: 0,
      names: ['Wolf', 'Wolfsrudel', 'Streitwagen', 'Reiter', 'Husar', 'Dragoner', 'Kradmelder', 'Jeep', 'Schwebegleiter', 'Schattenreiter'],
    },
    {
      // Runde 3, Phase 2 (AS B.7): Rüstung erst ab der Bronzezeit – die Urzeit kennt keine gepanzerten Gegner
      id: 'armored', share: 1, fromAge: 3, fromWave: 1, hp: 40, speed: 4, dmg: 4, armor: 0.45,
      names: ['Bär', 'Höhlenbär', 'Schildträger', 'Kriegselefant', 'Panzerritter', 'Kürassier', 'Panzerzug', 'Panzer', 'Mech', 'Dämon'],
    },
    {
      id: 'flying', share: 1, fromAge: 3, fromWave: 4, hp: 12, speed: 9, dmg: 2, armor: 0, flying: true,
      names: ['Krähenschwarm', 'Krähenschwarm', 'Raubvögel', 'Kriegsadler', 'Falkner', 'Ballon', 'Doppeldecker', 'Kampfjet', 'Drohne', 'Gefallener Engel'],
    },
  ],
  waves: {
    // Runde 3, Phase 2: Wachstum je Welle und Sprung je Epoche stehen jetzt in balance.ts (waveGrowth, waveAgeJump)
    baseCount: 5,
    countPerWave: 0.5,
    maxCount: 30,
    spawnGap: 1.4,
    bossEvery: 10,
    bossHp: 12,
    bossDmg: 5,
    bossNames: ['Höhlenbär', 'Häuptling', 'Kriegsherr', 'Eisenkönig', 'Schwarzer Ritter', 'Kanonenmeister', 'Panzerzug', 'Kampfpanzer', 'Titan', 'Erzdämon'],
    distance: 100,
    metersPerRange: 5,
    armyShare: 0.35,
    heroShareMelee: 0.5,
    heroShareRanged: 0.15,
    wallBaseHp: 150,
    trapZone: 25,
    restSec: 20,
    maxSec: 300,
    firstWave: {
      // Runde 3: Bretter gibt es erst in der Jungsteinzeit – die erste Welle kündigt sich nach den ersten Stämmen an
      cond: { stat: 'made:logs', gte: 60 },
      text: 'Späher melden Plünderer am Waldrand. Sie greifen an, sobald du die Welle startest – bereite dich vor.',
    },
    reward: { fame: 4, fameGrowth: 1.13, bossFameMult: 5, loot: { food: 8, logs: 8 }, lootGrowth: 1.08 },
    defeatLoss: 0.1,
  },
};
