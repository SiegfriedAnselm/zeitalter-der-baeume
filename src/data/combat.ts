import type { CombatConfig, TowerDef, UnitDef } from '../engine/combat';
import { balance } from './balance';
import { ageCost } from './costs';
import { mapSlots, mapTowerRows, towerMapAngles } from './map';

/** Runde 3, Phase 8: Mauer-Knoten je Reihe der Festung. */
const fortWalls: Record<string, string> = { kern: 'd_wall', stadt: 'd_wall2', ring: 'd_wall3' };

/** Spezialisierung (AS B.5): A und B ab Level 3, C ab Level 5. */
const spec = (id: string, name: string, desc: string, minLevel: number, cost: Record<string, number>, mods: NonNullable<TowerDef['specs']>[number]['mods']) => ({ id, name, desc, minLevel, cost, mods });

/**
 * Runde 3, Phase 8 (AS B.4, B.5, SPIELDESIGN 13): Turmtypen je Epoche. `ring` = Epoche des Typ-Knotens, `ammo` = Munition
 * je Turm und Welle, `specs` = Spezialisierungen je einzelnem Turm. Unterstützungstürme (`support`) machen keinen Schaden.
 */
const towers: TowerDef[] = [
  {
    id: 'wood', name: 'Palisade mit Speerstellung', node: 'tw_wood', ring: 1, range: 35, targets: 1, antiAir: true, dmg: 'pierce', bonus: { cavalry: 1 },
    ammo: { logs: 2 }, strong: 'Reiter (Aufspießen)', weak: 'Fernkämpfer',
    specs: [
      spec('longspear', 'Lange Spieße', '+50 % gegen Reiter', 3, { logs: 60, bones: 20 }, { bonus: { cavalry: 0.5 } }),
      spec('double', 'Doppelreihe', '+1 Ziel', 3, { logs: 60, ropes: 10 }, { targets: 1 }),
      spec('stakes', 'Pfahlgraben', 'Getroffene −20 % Tempo', 5, { logs: 120, stone: 60 }, { slow: 0.2 }),
    ],
  },
  {
    id: 'sling', name: 'Schleuderturm', node: 'tw_sling', ring: 2, range: 40, targets: 1, antiAir: true, dmg: 'blunt',
    ammo: { stone: 3 }, strong: 'gepanzertes Fußvolk', weak: 'schnelle Gegner',
    specs: [
      spec('heavy', 'Schwere Steine', '+30 % Schaden, ignoriert 20 % Rüstung', 3, { stone: 120, ropes: 15 }, { 'dps%': 0.3, armorPen: 0.2 }),
      spec('scatter', 'Streusteine', '+2 Ziele', 3, { stone: 120, fibers: 30 }, { targets: 2 }),
      spec('far', 'Weitwurf', '+15 m Reichweite', 5, { planks: 60, ropes: 30 }, { range: 15 }),
    ],
  },
  {
    id: 'bow', name: 'Bogenturm', node: 'tw_bow', ring: 3, range: 55, targets: 1, antiAir: true, dmg: 'pierce',
    ammo: { arrows: 2 }, strong: 'ungepanzertes Fußvolk, Lanzenträger', weak: 'Platte, Schilde',
    specs: [
      spec('firearrow', 'Brandpfeile', 'Brand: +30 % als Feuer auf alle in Reichweite', 3, { arrows: 40, coal: 30 }, { 'burn%': 0.3 }),
      spec('pierce', 'Panzerbrechende Spitzen', 'ignoriert 30 % Rüstung', 3, { arrowheads: 40, bronze: 15 }, { armorPen: 0.3 }),
      spec('rapid', 'Schnellfeuer', '+40 % Schaden', 5, { arrows: 80, feathers: 40 }, { 'dps%': 0.4 }),
    ],
  },
  {
    id: 'stone', name: 'Steinturm', node: 'tw_stone', ring: 3, range: 0, targets: 0, antiAir: false, dmg: 'blunt', support: true,
    strong: 'hält die Mauer: mehr Mauer-Leben', weak: 'macht keinen Schaden',
    specs: [
      spec('thick', 'Dicke Mauern', '+50 % Mauer-Leben dieses Turms', 3, { blocks: 40, stone: 80 }, { 'wall%': 0.5 }),
      spec('lookout', 'Ausguck', 'Erkennt Getarnte im Umkreis von 30 m', 3, { planks: 40, ropes: 15 }, { detect: 30 }),
    ],
  },
  {
    id: 'ballista', name: 'Ballistenturm', node: 'tw_ballista', ring: 4, range: 70, targets: 1, antiAir: true, dmg: 'pierce', bonus: { siege: 1 },
    ammo: { arrows: 1, nails: 1 }, strong: 'einzelne schwere Ziele, Belagerung', weak: 'Schwärme',
    specs: [
      spec('punch', 'Durchschlag', 'ignoriert 30 % Rüstung', 3, { iron: 20, nails: 30 }, { armorPen: 0.3 }),
      spec('chain', 'Kettenbolzen', '+2 Ziele', 3, { iron: 20, ropes: 30 }, { targets: 2 }),
      spec('siege', 'Schwere Bolzen', '+50 % gegen Belagerung', 5, { crossbow: 6, iron: 40 }, { bonus: { siege: 0.5 } }),
    ],
  },
  {
    id: 'gate', name: 'Torwache', node: 'tw_gate', ring: 4, range: 12, targets: 2, antiAir: false, dmg: 'slash', melee: true, slow: 0.3,
    ammo: { bread: 2 }, strong: 'hält Gegner am Tor auf', weak: 'Reiter-Überrennen, Explosion',
    specs: [
      spec('wall', 'Schildwall', 'Gehaltene Gegner −20 % Tempo mehr', 3, { leather: 20, iron: 15 }, { slow: 0.2 }),
      spec('sally', 'Ausfall', '+50 % Schaden', 3, { swords: 6, bread: 30 }, { 'dps%': 0.5 }),
      spec('portcullis', 'Fallgitter', '+1 Ziel, +10 m', 5, { iron: 40, nails: 40 }, { targets: 1, range: 10 }),
    ],
  },
  {
    id: 'fire', name: 'Pechnase', node: 'tw_fire', ring: 5, range: 30, targets: 2, antiAir: false, dmg: 'fire',
    ammo: { pitch: 2 }, strong: 'Schwärme, Belagerung aus Holz', weak: 'feuerfeste Gegner',
    specs: [
      spec('tar', 'Teerfässer', 'Brand: +50 % auf alle in Reichweite', 3, { pitch: 60, pots: 20 }, { 'burn%': 0.5 }),
      spec('gutter', 'Lange Rinnen', '+1 Ziel, +10 m', 3, { steel: 15, blocks: 40 }, { targets: 1, range: 10 }),
      spec('greek', 'Griechisches Feuer', '+40 % Schaden, ignoriert 20 % Rüstung', 5, { coal: 160, marble: 40 }, { 'dps%': 0.4, armorPen: 0.2 }),
    ],
  },
  {
    id: 'trebuchet', name: 'Trebuchet-Turm', node: 'tw_trebuchet', ring: 5, range: 90, targets: 3, antiAir: false, dmg: 'blunt', bonus: { siege: 0.5 },
    ammo: { blocks: 2 }, strong: 'Belagerung, dichte Gruppen, gepanzertes Fußvolk', weak: 'schnelle Gegner, nah am Turm',
    specs: [
      spec('hail', 'Steinhagel', '+2 Ziele', 3, { blocks: 80, ropes: 40 }, { targets: 2 }),
      spec('boulder', 'Felsbrocken', '+50 % gegen Belagerung, ignoriert 20 % Rüstung', 3, { marble: 40, steel: 10 }, { bonus: { siege: 0.5 }, armorPen: 0.2 }),
      spec('firepot', 'Brandtöpfe', 'Brand: +40 % als Feuer', 5, { pots: 40, coal: 120 }, { 'burn%': 0.4 }),
    ],
  },
  {
    id: 'cannon', name: 'Kanonenturm', node: 'tw_cannon', ring: 6, range: 60, targets: 3, antiAir: false, dmg: 'explosion',
    ammo: { gunpowder: 1, cannonballs: 4 }, strong: 'Gruppen, gepanzerte Ziele', weak: 'schnelle Reiter, Flieger',
    specs: [
      spec('grape', 'Kartätsche', '+3 Ziele, −15 m Reichweite', 3, { gunpowder: 30, nails: 60 }, { targets: 3, range: -15 }),
      spec('solid', 'Vollkugel', 'ignoriert 40 % Rüstung, +50 % gegen Belagerung', 3, { cannonballs: 60, steel: 20 }, { armorPen: 0.4, bonus: { siege: 0.5 } }),
      spec('incendiary', 'Brandgeschosse', 'Brand: +40 % als Feuer', 5, { gunpowder: 60, sulfur: 30 }, { 'burn%': 0.4 }),
    ],
  },
  {
    id: 'watch', name: 'Wachturm mit Fernrohr', node: 'tw_watch', ring: 6, range: 60, targets: 0, antiAir: false, dmg: 'pierce', support: true, detect: 40,
    strong: 'erkennt Getarnte im Umkreis', weak: 'macht keinen Schaden',
    specs: [
      spec('lens', 'Bessere Linsen', '+30 m Tarnerkennung', 3, { lens: 6, books: 10 }, { detect: 30 }),
      spec('signal', 'Signalfeuer', 'Gegner im Umkreis −10 % Tempo', 3, { coal: 60, planks: 40 }, { slow: 0.1 }),
    ],
  },
  {
    id: 'mg', name: 'Maschinengewehrturm', node: 'tw_mg', ring: 7, range: 55, targets: 2, antiAir: true, airMult: 0.5, dmg: 'pierce',
    ammo: { gunpowder: 2, musketballs: 10 }, strong: 'Infanterie, Schwärme', weak: 'Stahl-Fahrzeuge',
    specs: [
      spec('ap', 'Panzerbrechende Munition', 'ignoriert 40 % Rüstung', 3, { steel: 40, gunpowder: 40 }, { armorPen: 0.4 }),
      spec('spray', 'Streufeuer', '+3 Ziele', 3, { goods: 20, gunpowder: 40 }, { targets: 3 }),
      spec('tracer', 'Leuchtspur', 'Erkennt Getarnte (40 m), trifft Flieger besser', 5, { goods: 40, saltpeter: 40 }, { detect: 40, 'air%': 0.5 }),
    ],
  },
  {
    id: 'mortar', name: 'Mörserturm', node: 'tw_mortar', ring: 7, range: 80, targets: 5, antiAir: false, dmg: 'explosion',
    ammo: { gunpowder: 2, iron: 1 }, strong: 'dichte Gruppen, Belagerung', weak: 'einzelne schnelle Ziele',
    specs: [
      spec('frag', 'Splittergranaten', '+3 Ziele', 3, { gunpowder: 60, nails: 80 }, { targets: 3 }),
      spec('heavy', 'Schwere Granaten', '+50 % Schaden', 3, { steel: 40, gunpowder: 60 }, { 'dps%': 0.5 }),
      spec('smoke', 'Nebelgranaten', 'Getroffene −25 % Tempo', 5, { saltpeter: 60, goods: 30 }, { slow: 0.25 }),
    ],
  },
  {
    id: 'breaker', name: 'Rüstungsbrecher', node: 'tw_breaker', ring: 7, range: 45, targets: 0, antiAir: true, dmg: 'fire', support: true, shred: 0.25,
    ammo: { saltpeter: 1 }, strong: 'senkt die Rüstung aller Gegner im Umkreis', weak: 'macht keinen Schaden',
    specs: [
      spec('acid', 'Säure', 'Rüstung −15 % mehr', 3, { saltpeter: 60, goods: 20 }, { shred: 0.15 }),
      spec('thermite', 'Thermit', 'Rüstung −25 % mehr', 5, { gunpowder: 80, steel: 40 }, { shred: 0.25 }),
    ],
  },
  {
    id: 'flak', name: 'Flakturm', node: 'tw_flak', ring: 8, range: 80, targets: 3, antiAir: true, airOnly: true, dmg: 'explosion',
    ammo: { gunpowder: 2, steel: 1 }, strong: 'Flieger', weak: 'Bodenziele (trifft sie nicht)',
    specs: [
      spec('quick', 'Schnellfeuer', '+40 % Schaden', 3, { steel: 60, fuel: 20 }, { 'dps%': 0.4 }),
      spec('fuse', 'Zeitzünder', '+2 Ziele', 3, { goods: 40, gunpowder: 60 }, { targets: 2 }),
      spec('radar', 'Radarleitung', '+30 m Reichweite', 5, { goods: 60, power: 60 }, { range: 30 }),
    ],
  },
  {
    id: 'tesla', name: 'Elektroturm', node: 'tw_tesla', ring: 8, range: 45, targets: 4, antiAir: true, dmg: 'electro',
    ammo: { power: 3 }, strong: 'Schwärme, Fahrzeuge, Maschinen', weak: 'EMP-geschützt, Schild-Generatoren',
    specs: [
      spec('chain', 'Kettenblitz', 'springt auf 4 Ziele mehr', 3, { goods: 40, power: 60 }, { targets: 4 }),
      spec('overload', 'Überladung', '+80 % Schaden, ein Ziel weniger', 3, { steel: 60, power: 60 }, { 'dps%': 0.8, targets: -1 }),
      spec('emp', 'EMP-Feld', 'Getroffene −30 % Tempo', 5, { goods: 60, fuel: 40 }, { slow: 0.3 }),
    ],
  },
  {
    id: 'frost', name: 'Frostturm', node: 'tw_frost', ring: 8, range: 45, targets: 0, antiAir: true, dmg: 'electro', support: true, slow: 0.25,
    ammo: { power: 2 }, strong: 'verlangsamt alle Gegner im Umkreis', weak: 'macht keinen Schaden',
    specs: [
      spec('ice', 'Eisnebel', '−15 % Tempo mehr', 3, { power: 60, goods: 30 }, { slow: 0.15 }),
      spec('brittle', 'Kältebruch', 'Rüstung −15 %', 5, { fuel: 40, steel: 40 }, { shred: 0.15 }),
    ],
  },
  {
    id: 'radar', name: 'Radarturm', node: 'tw_radar', ring: 8, range: 100, targets: 0, antiAir: false, dmg: 'pierce', support: true, detect: 80,
    ammo: { power: 1 }, strong: 'erkennt Getarnte im großen Umkreis', weak: 'macht keinen Schaden',
    specs: [
      spec('wide', 'Weitwinkel', '+40 m Tarnerkennung', 3, { goods: 30, power: 40 }, { detect: 40 }),
      spec('jam', 'Störsender', 'Gegner im Umkreis −10 % Tempo', 5, { chips: 10, power: 60 }, { slow: 0.1 }),
    ],
  },
  {
    id: 'laser', name: 'Laserturm', node: 'tw_laser', ring: 9, range: 100, targets: 1, antiAir: true, dmg: 'energy',
    ammo: { power: 5 }, strong: 'schwer gepanzert, Einzelziele', weak: 'Schild-Generatoren',
    specs: [
      spec('focus', 'Fokus', '+60 % Schaden', 3, { chips: 20, power: 80 }, { 'dps%': 0.6 }),
      spec('prism', 'Prisma', '+2 Ziele', 3, { silicon: 40, power: 80 }, { targets: 2 }),
      spec('shieldbreak', 'Schildbrecher', 'ignoriert 50 % Rüstung', 5, { chips: 40, fuel: 60 }, { armorPen: 0.5 }),
    ],
  },
  {
    id: 'drone', name: 'Drohnenhangar', node: 'tw_drone', ring: 9, range: 120, targets: 3, antiAir: true, dmg: 'explosion',
    ammo: { fuel: 1, chips: 1 }, strong: 'alles mit wenig Schaden, schnell', weak: 'starke Flächenangriffe',
    specs: [
      spec('swarm', 'Schwarm', '+3 Ziele', 3, { chips: 30, fuel: 40 }, { targets: 3 }),
      spec('rockets', 'Raketen', '+50 % Schaden', 3, { fuel: 60, steel: 60 }, { 'dps%': 0.5 }),
      spec('scout', 'Aufklärer', 'Erkennt Getarnte (60 m)', 5, { chips: 40, silicon: 40 }, { detect: 60 }),
    ],
  },
];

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
  // Runde 3, Phase 10 (PK/AS Epoche 5–6): die Waffen der neuen Ketten – Piken, Kettenhemd, Armbrust, Pferd und Hafer,
  // Hellebarde, Kürass, Muskete, Kanone
  pike: { sec: 50, cost: { food: 55, bread: 10, fulledcloth: 4 }, gear: { pikes: 1, chainmail: 1 } },
  xbow: { sec: 50, cost: { food: 50, bread: 8, cloth: 6 }, gear: { crossbow: 1, armor: 2 } },
  knight: { sec: 70, cost: { food: 100, bread: 14, horse: 1, oats: 10, dyedcloth: 2 }, gear: { swords: 2, chainmail: 2 } },
  halberd: { sec: 60, cost: { food: 80, bread: 12, fulledcloth: 6, pikes: 1 }, gear: { halberd: 1, cuirass: 1 } },
  musket: { sec: 60, cost: { food: 70, bread: 10, fulledcloth: 4 }, gear: { musket: 1, chainmail: 1 } },
  cuirassier: { sec: 80, cost: { food: 120, bread: 16, horse: 1, oats: 10 }, gear: { cuirass: 2, musket: 1 } },
  cannon: { sec: 90, cost: { food: 80, beams: 6, horse: 1 }, gear: { cannons: 1 } },
};

function training(u: UnitDef): NonNullable<UnitDef['train']> {
  if (trainTable[u.id]) return trainTable[u.id];
  const k = Math.pow(1.8, u.ring - 5);
  const r = (v: number) => Math.max(1, Math.round(v * k));
  return { sec: Math.round(50 * Math.pow(1.2, u.ring - 5)), cost: { food: r(80), cloth: r(6) }, gear: ageCost(u.ring, 0.25) };
}

const withTraining = (units: UnitDef[]): UnitDef[] => units.map((u) => ({ ...u, node: `u_${u.id}`, train: training(u) }));

/**
 * Runde 3, Phase 7 (AS B.1–B.3): Schadensarten, Rüstungsarten (Faktor je Schadensart, fehlt = 100 %), Klassen,
 * Bonus je Klasse (Konter-Dreieck) und Eigenschaften. Magie (göttlich, satanisch, Anti-Magie) kommt mit Phase 13.
 */
const dmgTypes: CombatConfig['dmgTypes'] = {
  pierce: { name: 'Stich', fromAge: 1 },
  blunt: { name: 'Wucht', fromAge: 1 },
  slash: { name: 'Hieb', fromAge: 1 },
  fire: { name: 'Feuer', fromAge: 5 },
  explosion: { name: 'Explosion', fromAge: 6 },
  electro: { name: 'Elektro', fromAge: 8 },
  energy: { name: 'Energie', fromAge: 9 },
};

const armors: CombatConfig['armors'] = {
  none: { name: 'keine', vs: { fire: 1.2 } },
  leather: { name: 'Leder', vs: { pierce: 0.8, slash: 0.9 } },
  chain: { name: 'Kette', vs: { pierce: 0.5, slash: 0.7, fire: 0.9, explosion: 0.9, electro: 1.2 } },
  plate: { name: 'Platte', vs: { pierce: 0.3, slash: 0.5, blunt: 0.9, fire: 0.8, explosion: 0.8, electro: 1.3, energy: 0.9 } },
  wood: { name: 'Holz', vs: { pierce: 0.4, slash: 0.6, blunt: 1.2, fire: 1.5, explosion: 1.2, electro: 0.5 } },
  steel: { name: 'Stahl', vs: { pierce: 0.1, slash: 0.2, blunt: 0.6, fire: 0.5, electro: 1.5 } },
  shieldgen: { name: 'Schild-Generator', vs: { explosion: 0.8, electro: 0.6, energy: 0.3 } },
};

const classes: CombatConfig['classes'] = {
  foot: 'Fußvolk',
  spear: 'Lanzenträger',
  cavalry: 'Reiter',
  ranged: 'Fernkämpfer',
  siege: 'Belagerung',
  flier: 'Flieger',
};

/** AS B.3: Lanzenträger > Reiter > Fernkämpfer > Lanzenträger, Fußvolk > Lanzenträger; Konter billig, aber einseitig. */
const bonus: CombatConfig['bonus'] = {
  spear: { cavalry: 1.5, foot: -0.5 },
  cavalry: { ranged: 1, siege: 1, spear: -0.5 },
  ranged: { spear: 0.5, foot: 0.5, cavalry: -0.3 },
  foot: { spear: 0.5 },
  siege: { siege: 2, cavalry: -0.5 },
};

const traits: CombatConfig['traits'] = {
  shield: { name: 'Schild', fromAge: 4, shield: 0.5, shieldPass: ['explosion'] },
  fireproof: { name: 'feuerfest', fromAge: 5, immune: ['fire'] },
  camo: { name: 'getarnt', fromAge: 6, camo: true },
  regen: { name: 'Regeneration', fromAge: 6, regen: 0.04 },
  swarm: { name: 'Schwarm', fromAge: 7, swarm: 4 },
  split: { name: 'Zerfall', fromAge: 7, split: 2 },
  emp: { name: 'EMP-geschützt', fromAge: 9, immune: ['electro'] },
};

/** Kampf-Grundwerte, Turmtypen, Gegner und Wellen. */
export const combat: CombatConfig = {
  // Gegner-Wissen aus der Aufklärung (welcher Knoten was freischaltet: src/data/nodes/defense.ts, Kategorie def_scout)
  // Runde 3, Phase 9: Wissen nach Aufklärungsstufe (DE); welcher Knoten welche Stufe ist: src/data/nodes/defense.ts
  intel: {
    range: 'Anzahl der Gegner (geschätzt)',
    mostly: 'Welche Gegner vor allem kommen',
    shares: 'Anteile je Gegnerklasse',
    count: 'Gegnertypen',
    vitals: 'Leben und Schaden',
    traits: 'Tempo, Klasse, Rüstung, Eigenschaften, Getarnte',
    boss: 'Boss-Werte',
    forecast: 'Sieg-Prognose',
    arrival: 'Richtung und Ankunft je Gruppe',
    next: 'Die nächsten drei Wellen',
    magic: 'Magische Gegner und Trugbilder',
  },
  intelStage: { range: 1, mostly: 4, shares: 5, count: 6, vitals: 7, traits: 7, boss: 7, forecast: 7, arrival: 8, next: 9, magic: 10 },
  // Runde 3, Phase 9: Edelsteine für die Sockel des Helden (Wert 0,5–1,5 × Grundwert, mehr in späteren Epochen)
  gems: [
    { id: 'ruby', name: 'Rubin', key: 'hero.atk%', amount: 0.06 },
    { id: 'emerald', name: 'Smaragd', key: 'hero.aps%', amount: 0.05 },
    { id: 'topaz', name: 'Topas', key: 'hero.crit', amount: 0.03 },
    { id: 'sapphire', name: 'Saphir', key: 'hero.hp', amount: 25 },
    { id: 'diamond', name: 'Diamant', key: 'hero.armor', amount: 1 },
    { id: 'onyx', name: 'Onyx', key: 'hero.dodge', amount: 0.02 },
  ],
  dmgTypes,
  armors,
  classes,
  bonus,
  traits,
  // Runde 3, Phase 7: Nahkampf-Held schlägt (Hieb), Fernkampf-Held schießt (Stich) und erkennt Getarnte im Nahbereich (AS B.9)
  hero: { atk: 10, aps: 1, hp: 120, range: 2, crit: 0.05, critDmg: 2, dmgMelee: 'slash', dmgRanged: 'pierce', detectRanged: 15 },
  // Runde 3, Phase 7 (AS B.4): Schadensart je Turm; der Holzturm ist die Speerstellung der Palisade (stark gegen Reiter)
  // Runde 3, Phase 8 (AS B.4/B.5): Turmtypen je Epoche mit Munition und Spezialisierungen je einzelnem Turm, dazu
  // Unterstützungstürme. Die Kennungen der alten Typen bleiben (wood = Palisade mit Speerstellung, fire = Pechnase).
  towers,
  fort: {
    rows: mapTowerRows.map((row) => ({
      id: row.ring,
      name: { kern: 'Kern', stadt: 'Stadt', ring: 'Ring' }[row.ring],
      radius: balance.fort.rowRadius[row.ring],
      angles: towerMapAngles(row),
      wall: fortWalls[row.ring],
      wallStat: { kern: 'wall.hp', stadt: 'wall2.hp', ring: 'wall3.hp' }[row.ring],
      cat: `def_${row.ring}`,
    })),
    places: Object.fromEntries(mapSlots.filter((x) => x.node).map((x) => [x.node!, { a: x.angle, row: x.ring }])),
  },
  // Runde 3, Phase 7 (AS B.3, SPIELDESIGN 23.2): Klasse und Schadensart je Einheit; Späher → Streitwagen,
  // Schützen → Scharfschützen, Scharfschützen → MG-Schützen, Soldaten → Sturmtruppe, Drohnenpiloten → Kampfdrohnen,
  // Kampfroboter → Mechs
  units: withTraining([
    // Kaserne
    { id: 'club', name: 'Keulenkrieger', building: 'b_barracks', ring: 1, atk: 3, def: 2, hp: 30, speed: 5, cls: 'foot', dmg: 'blunt', desc: 'Billig und zäh – die ersten Krieger des Dorfes.' },
    { id: 'spear', name: 'Speerträger', building: 'b_barracks', ring: 2, atk: 6, def: 4, hp: 50, speed: 5, cls: 'spear', dmg: 'pierce', desc: 'Halten Reiter und schnelle Gegner auf Abstand.' },
    { id: 'sword', name: 'Schwertkämpfer', building: 'b_barracks', ring: 4, atk: 14, def: 8, hp: 90, speed: 5, cls: 'foot', dmg: 'slash', desc: 'Gut gerüstet, stark im Handgemenge.' },
    { id: 'pike', name: 'Pikenier', building: 'b_barracks', ring: 5, atk: 30, def: 16, hp: 180, speed: 4, cls: 'spear', dmg: 'pierce', desc: 'Lange Spieße gegen schwere Reiter.' },
    { id: 'halberd', name: 'Hellebardier', building: 'b_barracks', ring: 6, atk: 70, def: 30, hp: 380, speed: 4, cls: 'foot', dmg: 'slash', desc: 'Schlägt und sticht zugleich.' },
    { id: 'infantry', name: 'Infanterie', building: 'b_barracks', ring: 7, atk: 160, def: 60, hp: 800, speed: 6, cls: 'foot', dmg: 'pierce', desc: 'Gedrillte Linien mit Bajonett.' },
    { id: 'soldier', name: 'Sturmtruppe', building: 'b_barracks', ring: 8, atk: 380, def: 120, hp: 1700, speed: 7, cls: 'foot', dmg: 'explosion', desc: 'Handgranaten, Funk und Helme.' },
    { id: 'exo', name: 'Exo-Soldaten', building: 'b_barracks', ring: 9, atk: 900, def: 260, hp: 3600, speed: 9, cls: 'foot', dmg: 'energy', desc: 'Kraftanzüge aus der Zukunft.' },
    // Schießhaus
    { id: 'sling', name: 'Schleuderer', building: 'b_range', ring: 1, atk: 2.5, def: 1, hp: 18, speed: 5, range: 30, antiAir: true, cls: 'ranged', dmg: 'blunt', desc: 'Steine treffen auch Vögel.' },
    { id: 'archer', name: 'Bogenschützen', building: 'b_range', ring: 3, atk: 5, def: 2, hp: 30, speed: 5, range: 45, antiAir: true, cls: 'ranged', dmg: 'pierce', desc: 'Große Reichweite, trifft Fliegende.' },
    { id: 'xbow', name: 'Armbrustschützen', building: 'b_range', ring: 5, atk: 22, def: 6, hp: 80, speed: 4, range: 50, antiAir: true, cls: 'ranged', dmg: 'pierce', desc: 'Langsam, aber durchschlagend.' },
    { id: 'musket', name: 'Musketiere', building: 'b_range', ring: 6, atk: 55, def: 12, hp: 160, speed: 4, range: 55, antiAir: true, cls: 'ranged', dmg: 'pierce', desc: 'Pulverdampf und laute Salven. Braucht je Welle Pulver und Kugeln.', ammo: { gunpowder: 0.5, musketballs: 5 } },
    { id: 'rifle', name: 'Scharfschützen', building: 'b_range', ring: 7, atk: 130, def: 25, hp: 340, speed: 5, range: 70, antiAir: true, cls: 'ranged', dmg: 'pierce', desc: 'Gezogene Läufe, weite Schüsse.' },
    { id: 'sniper', name: 'MG-Schützen', building: 'b_range', ring: 8, atk: 320, def: 40, hp: 700, speed: 5, range: 100, antiAir: true, cls: 'ranged', dmg: 'pierce', desc: 'Dauerfeuer gegen ganze Linien.' },
    { id: 'drone', name: 'Kampfdrohnen', building: 'b_range', ring: 9, atk: 800, def: 80, hp: 1500, speed: 12, range: 120, antiAir: true, cls: 'siege', dmg: 'explosion', desc: 'Schwärme, aus der Ferne gesteuert.' },
    // Stall
    { id: 'scout', name: 'Streitwagen', building: 'b_stable', ring: 3, atk: 5, def: 2, hp: 40, speed: 14, cls: 'cavalry', dmg: 'pierce', desc: 'Schnell draußen, überrennen Schützen.' },
    { id: 'rider', name: 'Reiter', building: 'b_stable', ring: 4, atk: 12, def: 5, hp: 80, speed: 14, cls: 'cavalry', dmg: 'slash', desc: 'Wucht des Ansturms.' },
    { id: 'knight', name: 'Ritter', building: 'b_stable', ring: 5, atk: 28, def: 14, hp: 200, speed: 12, cls: 'cavalry', dmg: 'slash', desc: 'Schwer gepanzert, tödlich im Angriff. Frisst je Welle Hafer.', ammo: { oats: 2 } },
    { id: 'cuirassier', name: 'Kürassiere', building: 'b_stable', ring: 6, atk: 65, def: 26, hp: 420, speed: 13, cls: 'cavalry', dmg: 'pierce', desc: 'Brustpanzer und Pistolen. Frisst je Welle Hafer und verschießt Kugeln.', ammo: { oats: 2, musketballs: 3 } },
    // Werkstatt
    { id: 'cannon', name: 'Feldkanonen', building: 'b_workshop', ring: 6, atk: 110, def: 10, hp: 250, speed: 2, range: 80, cls: 'siege', dmg: 'explosion', desc: 'Schweres Feuer auf Gruppen. Trifft keine Fliegenden. Braucht je Welle Pulver und Kanonenkugeln.', ammo: { gunpowder: 2, cannonballs: 4 } },
    { id: 'tank', name: 'Panzer', building: 'b_workshop', ring: 8, atk: 700, def: 200, hp: 3000, speed: 8, range: 60, cls: 'cavalry', dmg: 'explosion', desc: 'Stahl auf Ketten.' },
    { id: 'mech', name: 'Mechs', building: 'b_workshop', ring: 9, atk: 1800, def: 400, hp: 7000, speed: 9, range: 70, antiAir: true, cls: 'cavalry', dmg: 'energy', desc: 'Laufende Kampfmaschinen.' },
   ]),
  // Miliz (Phase 5): Bewohner mit Arbeitsplatz „Bürgerwehr“ – schwächer als Berufssoldaten, wachsen mit Erfahrung
  // ageFrom 3: Die Miliz wächst ab der Bronzezeit (früher Zeitalter 2) je Epoche ×ageGrowth
  militia: { node: 'm_militia', job: 'militia', atk: 2.5, def: 1.5, hp: 28, speed: 5, ageGrowth: 2.2, ageFrom: 3, cls: 'foot', dmg: 'pierce' },
  /**
   * Runde 3, Phase 7 (AS B.2, B.7, SPIELDESIGN 14): Gegner mit Klasse, Rüstung (je Epoche) und Eigenschaften; jede
   * Epoche bringt neue Arten, ältere ziehen mit neuem Namen mit. Kennungen normal/fast/armored/flying bleiben (Statistik).
   */
  enemies: [
    // Epoche 1
    {
      id: 'normal', share: 3, fromAge: 1, fromWave: 1, hp: 18, speed: 6, dmg: 2.5, cls: 'foot', armor: 'none',
      names: ['Plünderer', 'Räuber', 'Krieger', 'Legionär', 'Fußknecht', 'Landsknecht', 'Infanterist', 'Soldat', 'Kampfdroide', 'Untoter'],
    },
    {
      id: 'thrower', share: 1.5, fromAge: 1, fromWave: 3, hp: 11, speed: 6, dmg: 2, cls: 'ranged', armor: ['none', 'none', 'leather', 'leather', 'chain', 'leather', 'leather', 'chain', 'chain', 'chain'], range: 15,
      names: ['Steinwerfer', 'Schleuderer', 'Bogenschützen', 'Bogenschützen', 'Armbrustschützen', 'Musketiere', 'Schützen', 'MG-Schützen', 'Lasergewehre', 'Schattenschützen'],
    },
    {
      id: 'fast', share: 1.5, fromAge: 1, toAge: 2, fromWave: 5, hp: 10, speed: 12, dmg: 1.5, cls: 'cavalry', armor: 'none',
      names: Array(10).fill('Wolfsrudel'),
    },
    // Epoche 2
    {
      id: 'spearman', share: 1.5, fromAge: 2, fromWave: 1, hp: 16, speed: 5, dmg: 2.5, cls: 'spear', armor: ['none', 'none', 'leather', 'leather', 'chain', 'chain', 'leather', 'leather', 'chain', 'chain'],
      names: ['Speerjäger', 'Speerjäger', 'Bronze-Speerträger', 'Speerwall', 'Pikeniere', 'Pikeniere', 'Bajonett-Trupp', 'Panzerabwehr', 'Anti-Mech-Trupp', 'Knochenlanzer'],
    },
    {
      id: 'armored', share: 1, fromAge: 2, fromWave: 1, hp: 17, speed: 5, dmg: 3, cls: 'foot', armor: ['none', 'leather', 'chain', 'chain', 'plate', 'plate', 'chain', 'chain', 'plate', 'plate'],
      names: ['Schildkrieger', 'Krieger mit Lederschild', 'Bronzekrieger', 'Schwertkämpfer', 'Ritter zu Fuß', 'Hellebardiere', 'Grenadiere', 'Panzergrenadiere', 'Exo-Krieger', 'Todesritter'],
    },
    // Epoche 3
    {
      id: 'chariot', share: 1.5, fromAge: 3, fromWave: 1, hp: 18, speed: 11, dmg: 2.5, cls: 'cavalry', armor: ['none', 'none', 'leather', 'leather', 'chain', 'chain', 'leather', 'steel', 'steel', 'leather'],
      names: ['Streitwagen', 'Streitwagen', 'Streitwagen', 'Reiter', 'Reisige', 'Dragoner', 'Kavallerie', 'Spähpanzer', 'Schwebegleiter', 'Schattenreiter'],
    },
    {
      id: 'flying', share: 1, fromAge: 3, fromWave: 1, hp: 12, speed: 9, dmg: 2, cls: 'flier', armor: 'none',
      names: ['Krähenschwarm', 'Krähenschwarm', 'Krähenschwarm', 'Kriegsadler', 'Falkner', 'Brieftauben-Spione', 'Doppeldecker', 'Jäger', 'Drohnen', 'Harpyien'],
    },
    // Epoche 4
    {
      id: 'shieldwall', share: 1, fromAge: 4, fromWave: 1, hp: 22, speed: 4.5, dmg: 3.5, cls: 'foot', armor: 'chain', traits: ['shield'],
      names: ['Schildwall', 'Schildwall', 'Schildwall', 'Schildwall', 'Schildwall', 'Schildwall', 'Schildwall', 'Panzergrenadiere', 'Schildtrupp', 'Knochenwall'],
    },
    {
      id: 'ram', share: 0.6, fromAge: 4, fromWave: 1, hp: 60, speed: 2.5, dmg: 9, cls: 'siege', armor: ['wood', 'wood', 'wood', 'wood', 'wood', 'wood', 'wood', 'steel', 'steel', 'wood'],
      names: ['Ramme', 'Ramme', 'Ramme', 'Ramme', 'Belagerungsturm', 'Belagerungskanone', 'Feldartillerie', 'Sturmgeschütz', 'Belagerungsmech', 'Knochenramme'],
    },
    // Epoche 5
    {
      id: 'knight', share: 0.8, fromAge: 5, fromWave: 1, hp: 30, speed: 10, dmg: 5, cls: 'cavalry', armor: 'plate',
      names: ['Ritter', 'Ritter', 'Ritter', 'Ritter', 'Ritter', 'Kürassiere', 'Kürassiere', 'Kürassiere', 'Mech-Reiter', 'Todesreiter'],
    },
    {
      id: 'wetfur', share: 1, fromAge: 5, fromWave: 1, hp: 20, speed: 6, dmg: 3, cls: 'foot', armor: 'leather', traits: ['fireproof'],
      names: ['Söldner mit nassen Fellen', 'Söldner mit nassen Fellen', 'Söldner mit nassen Fellen', 'Söldner mit nassen Fellen', 'Söldner mit nassen Fellen', 'Söldner mit nassen Fellen', 'Feuerwehr-Trupp', 'Brandschutz-Trupp', 'Hitzeschild-Trupp', 'Flammenwandler'],
    },
    // Epoche 6
    {
      id: 'camo', share: 0.8, fromAge: 6, fromWave: 1, hp: 16, speed: 9, dmg: 2.5, cls: 'foot', armor: 'leather', traits: ['camo'],
      names: ['Kundschafter', 'Kundschafter', 'Kundschafter', 'Kundschafter', 'Kundschafter', 'Kundschafter', 'Saboteure', 'Kommandos', 'Tarnkappen-Trupp', 'Schatten'],
    },
    {
      id: 'medic', share: 0.8, fromAge: 6, fromWave: 1, hp: 26, speed: 5, dmg: 3, cls: 'foot', armor: 'chain', traits: ['regen'],
      names: ['Feldscher-Trupp', 'Feldscher-Trupp', 'Feldscher-Trupp', 'Feldscher-Trupp', 'Feldscher-Trupp', 'Feldscher-Trupp', 'Sanitäter', 'Sanitäter', 'Nanoheiler', 'Untote'],
    },
    // Epoche 7
    {
      id: 'mob', share: 1, fromAge: 7, fromWave: 1, hp: 24, speed: 7, dmg: 4, cls: 'foot', armor: 'none', traits: ['swarm'],
      names: ['Mob', 'Mob', 'Mob', 'Mob', 'Mob', 'Mob', 'Mob', 'Aufständische', 'Schwarmdrohnen', 'Ghule'],
    },
    {
      id: 'sapper', share: 0.8, fromAge: 7, fromWave: 1, hp: 24, speed: 5, dmg: 3, cls: 'foot', armor: 'leather', traits: ['split'],
      names: ['Sappeure', 'Sappeure', 'Sappeure', 'Sappeure', 'Sappeure', 'Sappeure', 'Sappeure', 'Pioniere', 'Teilungsdroiden', 'Schleimer'],
    },
    {
      id: 'balloon', share: 0.7, fromAge: 7, fromWave: 1, hp: 30, speed: 4, dmg: 4, cls: 'flier', armor: 'wood',
      names: ['Ballon', 'Ballon', 'Ballon', 'Ballon', 'Ballon', 'Ballon', 'Ballon', 'Zeppelin', 'Lastendrohne', 'Gespensterballon'],
    },
    // Epoche 8
    {
      id: 'tank', share: 0.6, fromAge: 8, fromWave: 1, hp: 100, speed: 4, dmg: 10, cls: 'siege', armor: 'steel',
      names: ['Panzer', 'Panzer', 'Panzer', 'Panzer', 'Panzer', 'Panzer', 'Panzer', 'Panzer', 'Schwebepanzer', 'Knochenkoloss'],
    },
    {
      id: 'bomber', share: 0.7, fromAge: 8, fromWave: 1, hp: 36, speed: 10, dmg: 6, cls: 'flier', armor: 'plate',
      names: ['Bomber', 'Bomber', 'Bomber', 'Bomber', 'Bomber', 'Bomber', 'Bomber', 'Bomber', 'Tarnbomber', 'Gargoyles'],
    },
    // Epoche 9
    {
      id: 'mech', share: 0.6, fromAge: 9, fromWave: 1, hp: 120, speed: 4, dmg: 12, cls: 'siege', armor: 'shieldgen', traits: ['emp'],
      names: ['Mech', 'Mech', 'Mech', 'Mech', 'Mech', 'Mech', 'Mech', 'Mech', 'Mech', 'Eisengolem'],
    },
    {
      id: 'shielddrone', share: 0.8, fromAge: 9, fromWave: 1, hp: 28, speed: 11, dmg: 4, cls: 'flier', armor: 'shieldgen',
      names: ['Schilddrohne', 'Schilddrohne', 'Schilddrohne', 'Schilddrohne', 'Schilddrohne', 'Schilddrohne', 'Schilddrohne', 'Schilddrohne', 'Schilddrohne', 'Irrlicht'],
    },
    // Epoche 10 (Platzhalter bis Phase 13: Magie, Untote und Dämonen kommen dort)
    {
      id: 'undead', share: 1, fromAge: 10, fromWave: 1, hp: 22, speed: 5, dmg: 3, cls: 'foot', armor: 'none', traits: ['regen'],
      names: ['Skelettkrieger', 'Skelettkrieger', 'Skelettkrieger', 'Skelettkrieger', 'Skelettkrieger', 'Skelettkrieger', 'Skelettkrieger', 'Skelettkrieger', 'Skelettkrieger', 'Skelettkrieger'],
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
    // Runde 3, Phase 7 (AS B.6, B.7)
    minDps: 1,
    camoReveal: 5,
    trapDmg: 'pierce',
    trials: {
      fromAge: 6,
      every: 5,
      share: 0.6,
      list: [
        { name: 'Luftangriff', cls: 'flier' },
        { name: 'Unsichtbare', trait: 'camo' },
        { name: 'Reitersturm', cls: 'cavalry' },
        { name: 'Belagerung', cls: 'siege' },
        { name: 'Schwarm', trait: 'swarm' },
      ],
    },
    swarmHp: 1.2,
    splitShare: 0.35,
  },
};
