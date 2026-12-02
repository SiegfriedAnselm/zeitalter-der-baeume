import type { CombatConfig } from '../engine/combat';

/** Kampf-Grundwerte, Turmtypen, Gegner und Wellen. */
export const combat: CombatConfig = {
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
  enemies: [
    {
      id: 'normal', share: 3, fromAge: 1, fromWave: 1, hp: 18, speed: 6, dmg: 2.5, armor: 0,
      names: ['Plünderer', 'Krieger', 'Söldner', 'Legionär', 'Fußknecht', 'Landsknecht', 'Infanterist', 'Soldat', 'Kampfdroide'],
    },
    {
      id: 'fast', share: 1.5, fromAge: 1, fromWave: 3, hp: 10, speed: 12, dmg: 1.5, armor: 0,
      names: ['Wolf', 'Streitwagen', 'Reiter', 'Kavallerist', 'Husar', 'Dragoner', 'Kradmelder', 'Jeep', 'Schwebegleiter'],
    },
    {
      id: 'armored', share: 1, fromAge: 1, fromWave: 6, hp: 40, speed: 4, dmg: 4, armor: 0.45,
      names: ['Bär', 'Schildträger', 'Panzerreiter', 'Kriegselefant', 'Panzerritter', 'Kürassier', 'Panzerzug', 'Panzer', 'Mech'],
    },
    {
      id: 'flying', share: 1, fromAge: 2, fromWave: 4, hp: 12, speed: 9, dmg: 2, armor: 0, flying: true,
      names: ['Krähenschwarm', 'Raubvögel', 'Brandvögel', 'Kriegsadler', 'Falkner', 'Ballon', 'Doppeldecker', 'Kampfjet', 'Drohne'],
    },
  ],
  waves: {
    growth: 1.15,
    baseCount: 5,
    countPerWave: 0.5,
    maxCount: 30,
    spawnGap: 1.4,
    bossEvery: 10,
    bossHp: 12,
    bossDmg: 5,
    bossNames: ['Höhlenbär', 'Kriegsherr', 'Eisenkönig', 'Feldherr', 'Schwarzer Ritter', 'Kanonenmeister', 'Panzerzug', 'Kampfpanzer', 'Titan'],
    distance: 100,
    metersPerRange: 5,
    heroShareMelee: 0.5,
    heroShareRanged: 0.15,
    wallBaseHp: 150,
    trapZone: 25,
    restSec: 20,
    maxSec: 300,
    firstWave: {
      cond: { stat: 'made:planks', gte: 15 },
      delay: 150,
      text: 'Späher melden Bewegung am Waldrand! In wenigen Minuten greifen Plünderer an.',
    },
    reward: { fame: 4, fameGrowth: 1.13, bossFameMult: 5, loot: { food: 8, logs: 8 }, lootGrowth: 1.12 },
    defeatLoss: 0.1,
  },
};
