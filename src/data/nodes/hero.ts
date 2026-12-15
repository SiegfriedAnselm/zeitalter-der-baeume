import type { ChoiceDef, Cond, CostDef, NodeDef } from '../../engine/types';

const melee: Cond = { flag: 'choice:heroClass', eq: 'melee' };
const ranged: Cond = { flag: 'choice:heroClass', eq: 'ranged' };
const hasClass: Cond = { flag: 'choice:heroClass' };

/** Kosten-Schablonen: Stufe I mit Rohstoffen der Urzeit, danach Ruhm + Epochen-Rohstoff (Stufe II Jungsteinzeit, III Bronzezeit). */
const atkCost = (base: number): CostDef => ({
  tiers: [{ food: base }, { fame: base * 1.5, food: base * 2, planks: Math.ceil(base / 4) }, { fame: base * 4, bronze: Math.ceil(base / 2), leather: Math.ceil(base / 6) }],
});
const fameCost = (base: number, extra: Record<string, number> = {}): CostDef => ({
  tiers: [{ fame: base, ...extra }, { fame: base * 2, planks: base / 2 }, { fame: base * 4, bronze: base / 2 }],
});

export const heroChoices: ChoiceDef[] = [
  {
    id: 'heroClass', category: 'hero_class', name: 'Klasse des Helden', icon: 'hero',
    desc: 'Die Wahl gilt bis zum nächsten Zeitalter der Menschheit (Prestige).',
    options: [
      {
        id: 'melee', name: 'Nahkampf', icon: 'sword',
        desc: 'Robust, trifft mehrere Gegner, bricht Rüstung, hält Gegner auf und trifft Fernkämpfer und Belagerung stärker. Fliegende Gegner trifft er schlecht.',
        effects: [
          { type: 'stat', key: 'hero.hp', amount: 60, growth: 0, tierFactor: 1 },
          { type: 'stat', key: 'hero.armor', amount: 3, growth: 0, tierFactor: 1 },
          { type: 'stat', key: 'hero.atk', amount: 4, growth: 0, tierFactor: 1 },
          // Runde 3, Phase 9 (AS B.9): blockiert wie eine Torwache, stärker gegen Fernkämpfer und Belagerung
          { type: 'stat', key: 'hero.block', amount: 1, growth: 0 },
        ],
      },
      {
        id: 'ranged', name: 'Fernkampf', icon: 'bow',
        desc: 'Schießt früh und weit, trifft auch Fliegende. Weniger Leben.',
        effects: [
          { type: 'stat', key: 'hero.range', amount: 2, growth: 0, tierFactor: 1 },
          { type: 'stat', key: 'hero.antiAir', amount: 1, growth: 0, tierFactor: 1 },
          { type: 'stat', key: 'hero.aps%', amount: 0.2, growth: 0, tierFactor: 1 },
        ],
      },
    ],
  },
];

/**
 * Runde 3, Phase 9 (SPIELDESIGN 11): sehr starke Fähigkeiten je Klasse an Wellen-Meilensteinen (neue Zählung: Welle 60,
 * 200, 420). Lange Abklingzeit, teuer.
 */
function ultimates(): NodeDef[] {
  const ult = (id: string, cls: Cond, clsName: string, wave: number, name: string, icon: string, desc: string, sec: number, effects: NodeDef['effects'], fame: number): NodeDef => ({
    id, category: 'hero_skills', name, icon, ability: { cooldown: 300, duration: sec }, maxLevel: 3,
    desc: `Ultimate: ${desc}`, unlock: { all: [cls, { wave }] }, tease: cls,
    hint: `Ultimate der ${clsName} ab Welle ${wave}.`,
    discoverText: `Welle ${wave} gehalten – der Held lernt eine Ultimate: ${name}.`,
    effects,
    cost: { tiers: [{ fame }] },
  });
  return [
    ult('ult_titan', melee, 'Nahkämpfer', 60, 'Titanenschlag', 'sword', '12 s lang vierfacher Schaden des Helden.', 12, [{ type: 'stat', key: 'hero.atk%', amount: 3, growth: 0.5 }], 600),
    ult('ult_bulwark', melee, 'Nahkämpfer', 200, 'Bollwerk', 'shield', '20 s lang kämpft das ganze Dorf viel stärker.', 20, [{ type: 'stat', key: 'power%', amount: 0.6, growth: 0.2 }], 3000),
    ult('ult_wrath', melee, 'Nahkämpfer', 420, 'Zorn der Ahnen', 'military', '15 s lang trifft jeder Schlag eine ganze Schar mit vielfachem Schaden.', 15, [{ type: 'stat', key: 'hero.targets', amount: 12 }, { type: 'stat', key: 'hero.atk%', amount: 4, growth: 0.5 }], 12000),
    ult('ult_volley', ranged, 'Fernkämpfer', 60, 'Sturmsalve', 'bow', '12 s lang treffen die Pfeile zehn Gegner mehr.', 12, [{ type: 'stat', key: 'hero.targets', amount: 10, growth: 0.3 }], 600),
    ult('ult_sniper', ranged, 'Fernkämpfer', 200, 'Todesschuss', 'target', '15 s lang trifft jeder Schuss kritisch und durchschlägt die halbe Rüstung.', 15, [{ type: 'stat', key: 'hero.crit', amount: 1 }, { type: 'stat', key: 'hero.armorPen', amount: 0.5 }], 3000),
    ult('ult_storm', ranged, 'Fernkämpfer', 420, 'Himmelsfeuer', 'bolt', '15 s lang brennt der Himmel über allen Gegnern.', 15, [{ type: 'stat', key: 'hero.dot', amount: 60, growth: 0.5 }, { type: 'stat', key: 'hero.targets', amount: 12 }], 12000),
  ];
}

export const heroNodes: NodeDef[] = [
  // ---------------------------------------------------------------- Angriff
  {
    id: 'h_power', category: 'hero_attack', name: 'Schlagstärke', icon: 'sword',
    nameBy: { choice: 'heroClass', names: { '': 'Angriff', melee: 'Schlagstärke', ranged: 'Schuss' } },
    desc: 'Mehr Schaden pro Treffer.',
    effects: [{ type: 'stat', key: 'hero.atk', amount: 5 }],
    cost: atkCost(20),
  },
  {
    id: 'h_speed', category: 'hero_attack', name: 'Schlaggeschwindigkeit', icon: 'bolt',
    nameBy: { choice: 'heroClass', names: { '': 'Geschwindigkeit', melee: 'Schlaggeschwindigkeit', ranged: 'Schussgeschwindigkeit' } },
    desc: 'Häufiger angreifen: +10 % Angriffe je Level.',
    unlock: { node: 'h_power', level: 2 },
    hint: 'Kraft allein reicht nicht – Tempo zählt.',
    effects: [{ type: 'stat', key: 'hero.aps%', amount: 0.1, growth: 1 }],
    cost: atkCost(30),
  },
  {
    id: 'h_reach', category: 'hero_attack', name: 'Schlagreichweite', icon: 'target',
    nameBy: { choice: 'heroClass', names: { '': 'Reichweite', melee: 'Schlagreichweite', ranged: 'Reichweite' } },
    desc: 'Trifft Gegner früher, bevor sie die Mauer erreichen.',
    unlock: { node: 'h_power', level: 3 },
    hint: 'Wer weiter reicht, trifft öfter.',
    effects: [{ type: 'stat', key: 'hero.range', amount: 0.5 }],
    cost: atkCost(40),
  },
  {
    id: 'h_crit', category: 'hero_attack', name: 'Kritische Treffer', icon: 'star',
    desc: '+4 % Chance je Level auf doppelten Schaden.',
    unlock: { node: 'h_speed', level: 2 },
    hint: 'Manche Schläge sitzen besser als andere.',
    effects: [{ type: 'stat', key: 'hero.crit', amount: 0.04, growth: 1, tierFactor: 1.5 }],
    cost: atkCost(45),
  },
  {
    id: 'h_cleave', category: 'hero_attack', name: 'Flächenschlag', icon: 'military',
    desc: 'Jeder Schlag trifft zusätzliche Gegner.',
    unlock: { all: [melee, { node: 'h_power', level: 3 }] },
    tease: melee,
    hint: 'Nur für Nahkämpfer: weit ausholen.',
    effects: [{ type: 'stat', key: 'hero.targets', amount: 1, growth: 1, tierFactor: 1.5 }],
    cost: atkCost(50),
  },
  {
    id: 'h_breaker', category: 'hero_attack', name: 'Rüstungsbrecher', icon: 'hammer',
    desc: 'Ignoriert einen Teil der gegnerischen Rüstung.',
    unlock: { all: [melee, { node: 'h_cleave' }] },
    tease: melee,
    hint: 'Nur für Nahkämpfer: durch den Panzer.',
    effects: [{ type: 'stat', key: 'hero.armorPen', amount: 0.1, growth: 1, tierFactor: 1.3 }],
    cost: atkCost(60),
  },
  {
    id: 'h_pierce', category: 'hero_attack', name: 'Durchschuss', icon: 'bow',
    desc: 'Der Pfeil fliegt durch und trifft den nächsten Gegner.',
    unlock: { all: [ranged, { node: 'h_power', level: 3 }] },
    tease: ranged,
    hint: 'Nur für Fernkämpfer: einer reicht nicht.',
    effects: [{ type: 'stat', key: 'hero.targets', amount: 1, growth: 1, tierFactor: 1.5 }],
    cost: atkCost(50),
  },
  {
    id: 'h_multi', category: 'hero_attack', name: 'Mehrfachpfeil', icon: 'bow',
    desc: 'Mehrere Pfeile gleichzeitig: +15 % Angriffe je Level.',
    unlock: { all: [ranged, { node: 'h_pierce' }] },
    tease: ranged,
    hint: 'Nur für Fernkämpfer: zwei Pfeile auf einmal?',
    effects: [{ type: 'stat', key: 'hero.aps%', amount: 0.15, growth: 1 }],
    cost: atkCost(60),
  },
  {
    id: 'h_aimed', category: 'hero_attack', name: 'Gezielter Schuss', icon: 'target',
    desc: '+30 % Schaden gegen Fliegende je Level.',
    unlock: { all: [ranged, { node: 'h_multi' }] },
    tease: ranged,
    hint: 'Nur für Fernkämpfer: auch was am Himmel ist.',
    effects: [{ type: 'stat', key: 'hero.airDmg%', amount: 0.3, growth: 1 }],
    cost: atkCost(70),
  },
  // ---------------------------------------------------------------- Verteidigung
  {
    id: 'h_life', category: 'hero_defense', name: 'Leben', icon: 'faith',
    desc: 'Mehr Lebenspunkte.',
    effects: [{ type: 'stat', key: 'hero.hp', amount: 40 }],
    cost: atkCost(20),
  },
  {
    id: 'h_armor', category: 'hero_defense', name: 'Rüstung', icon: 'shield',
    desc: 'Verringert jeden erlittenen Treffer.',
    unlock: { node: 'h_life', level: 2 },
    hint: 'Leder über der Brust hilft.',
    effects: [{ type: 'stat', key: 'hero.armor', amount: 2 }],
    cost: atkCost(30),
  },
  {
    id: 'h_regen', category: 'hero_defense', name: 'Regeneration', icon: 'sapling',
    desc: 'Heilt Lebenspunkte pro Sekunde.',
    unlock: { node: 'h_life', level: 3 },
    hint: 'Wunden heilen, wenn man sie lässt.',
    effects: [{ type: 'stat', key: 'hero.regen', amount: 2 }],
    cost: atkCost(40),
  },
  {
    id: 'h_dodge', category: 'hero_defense', name: 'Ausweichen', icon: 'wave',
    desc: '+3 % Chance je Level, einem Treffer zu entgehen.',
    unlock: { node: 'h_armor', level: 2 },
    hint: 'Der beste Treffer ist der, der nicht trifft.',
    effects: [{ type: 'stat', key: 'hero.dodge', amount: 0.03, growth: 1, tierFactor: 1.3 }],
    cost: atkCost(45),
  },
  // ---------------------------------------------------------------- Fähigkeiten (aktiv)
  {
    id: 'a_whirl', category: 'hero_skills', name: 'Wirbelwind', icon: 'military', ability: { cooldown: 60, duration: 10 },
    desc: '10 s lang trifft jeder Schlag viele Gegner.', unlock: melee, tease: melee, hint: 'Fähigkeit der Nahkämpfer.',
    effects: [{ type: 'stat', key: 'hero.targets', amount: 4 }],
    cost: fameCost(30),
  },
  {
    id: 'a_charge', category: 'hero_skills', name: 'Ansturm', icon: 'horse', ability: { cooldown: 45, duration: 8 },
    desc: '8 s lang doppelter Schaden – und mehr mit jedem Level.', unlock: { all: [melee, { node: 'a_whirl' }] }, tease: melee, hint: 'Fähigkeit der Nahkämpfer.',
    effects: [{ type: 'stat', key: 'hero.atk%', amount: 1 }],
    cost: fameCost(50),
  },
  {
    id: 'a_quake', category: 'hero_skills', name: 'Erdstoß', icon: 'stone', ability: { cooldown: 50, duration: 6 },
    desc: 'Der Boden bebt: Gegner werden 6 s lang verlangsamt.', unlock: { all: [melee, { node: 'a_charge' }] }, tease: melee, hint: 'Fähigkeit der Nahkämpfer.',
    effects: [{ type: 'stat', key: 'enemy.slow%', amount: 0.4, growth: 0.15, tierFactor: 1.1 }],
    cost: fameCost(70),
  },
  {
    id: 'a_shout', category: 'hero_skills', name: 'Kampfschrei', icon: 'crown', ability: { cooldown: 90, duration: 15 },
    desc: '15 s lang kämpft das ganze Dorf stärker.', unlock: { all: [melee, { node: 'a_quake' }] }, tease: melee, hint: 'Fähigkeit der Nahkämpfer.',
    effects: [{ type: 'stat', key: 'power%', amount: 0.25 }],
    cost: fameCost(100),
  },
  {
    id: 'a_rain', category: 'hero_skills', name: 'Pfeilhagel', icon: 'bow', ability: { cooldown: 60, duration: 8 },
    desc: '8 s lang regnet es Pfeile auf viele Gegner.', unlock: ranged, tease: ranged, hint: 'Fähigkeit der Fernkämpfer.',
    effects: [{ type: 'stat', key: 'hero.targets', amount: 4 }],
    cost: fameCost(30),
  },
  {
    id: 'a_poison', category: 'hero_skills', name: 'Giftpfeil', icon: 'skull', ability: { cooldown: 45, duration: 12 },
    desc: 'Gift schadet allen Getroffenen 12 s lang.', unlock: { all: [ranged, { node: 'a_rain' }] }, tease: ranged, hint: 'Fähigkeit der Fernkämpfer.',
    effects: [{ type: 'stat', key: 'hero.dot', amount: 6 }],
    cost: fameCost(50),
  },
  {
    id: 'a_trap', category: 'hero_skills', name: 'Falle legen', icon: 'trap', ability: { cooldown: 50, duration: 8 },
    desc: 'Gegner tappen in die Falle und werden 8 s lang langsamer.', unlock: { all: [ranged, { node: 'a_poison' }] }, tease: ranged, hint: 'Fähigkeit der Fernkämpfer.',
    effects: [{ type: 'stat', key: 'enemy.slow%', amount: 0.4, growth: 0.15, tierFactor: 1.1 }],
    cost: fameCost(70),
  },
  {
    id: 'a_eagle', category: 'hero_skills', name: 'Adlerauge', icon: 'target', ability: { cooldown: 60, duration: 10 },
    desc: '10 s lang viel höhere Chance auf kritische Treffer.', unlock: { all: [ranged, { node: 'a_trap' }] }, tease: ranged, hint: 'Fähigkeit der Fernkämpfer.',
    effects: [{ type: 'stat', key: 'hero.crit', amount: 0.4, growth: 0.1, tierFactor: 1 }],
    cost: fameCost(100),
  },
  // ---------------------------------------------------------------- Führung (Dorf-Boni)
  {
    id: 'l_example', category: 'hero_lead', name: 'Vorbild', icon: 'crown',
    desc: 'Der Held packt mit an: +3 % Produktion je Level.',
    effects: [{ type: 'stat', key: 'prod%:*', amount: 0.03, growth: 1 }],
    cost: fameCost(30, { knowledge: 20 }),
  },
  {
    id: 'l_haggle', category: 'hero_lead', name: 'Verhandlungsgeschick', icon: 'economy',
    desc: '−2 % Kosten je Level.',
    unlock: { node: 'l_example' },
    effects: [{ type: 'stat', key: 'cost%:*', amount: -0.02, growth: 1, tierFactor: 1.2 }],
    cost: fameCost(40, { knowledge: 30 }),
  },
  {
    id: 'l_tactics', category: 'hero_lead', name: 'Taktik', icon: 'tower',
    desc: '+5 % Turmschaden je Level.',
    unlock: { node: 'l_example' },
    effects: [{ type: 'stat', key: 'tower%', amount: 0.05, growth: 1 }],
    cost: fameCost(40, { knowledge: 30 }),
  },
  {
    id: 'l_drill', category: 'hero_lead', name: 'Drill', icon: 'military',
    desc: '+5 % Kampfkraft der Einheiten je Level.',
    unlock: { node: 'l_tactics' },
    effects: [{ type: 'stat', key: 'army%', amount: 0.05, growth: 1 }],
    cost: fameCost(50, { knowledge: 40 }),
  },
  {
    id: 'l_watch', category: 'hero_lead', name: 'Wachsamkeit', icon: 'moon',
    desc: '+30 min Offline-Fortschritt je Level.',
    unlock: { node: 'l_haggle' },
    effects: [{ type: 'stat', key: 'offlineHours', amount: 0.5, growth: 1, tierFactor: 1.5 }],
    cost: fameCost(50, { knowledge: 40 }),
  },
  // ---------------------------------------------------------------- Ausrüstung (Stufen folgen den Epochen: Stufe T = Epoche T)
  {
    id: 'g_weapon_m', category: 'hero_gear', name: 'Waffe', icon: 'sword', unlock: melee, tease: melee, sockets: 2,
    desc: 'Jede Stufe ist eine neue Waffe ihres Zeitalters.',
    tierNames: ['Keule', 'Steinbeil', 'Bronzeschwert', 'Eisenklinge', 'Stahlschwert', 'Rapier', 'Säbel', 'Kampfmesser', 'Plasmaklinge', 'Runenklinge'],
    effects: [{ type: 'stat', key: 'hero.atk', amount: 8 }],
    // Runde 3, Phase 10: Stahlschwert (Epoche 5) und Rapier mit Hellebarde für die Leibwache (Epoche 6)
    cost: { tiers: [{ logs: 15, stone: 10 }, { blocks: 6, stoneaxe: 3 }, { bronze: 6, chisel: 3 }, { iron: 6, coins: 2, swords: 3 }, { steel: 8, coins: 4, swords: 3 }, { steel: 12, books: 4, halberd: 3 }] },
  },
  {
    id: 'g_weapon_r', category: 'hero_gear', name: 'Waffe', icon: 'bow', unlock: ranged, tease: ranged, sockets: 1,
    desc: 'Jede Stufe ist eine neue Fernwaffe ihres Zeitalters.',
    tierNames: ['Schleuder', 'Speerschleuder', 'Kurzbogen', 'Kompositbogen', 'Langbogen', 'Muskete', 'Büchse', 'Gewehr', 'Lasergewehr', 'Sternenbogen'],
    effects: [{ type: 'stat', key: 'hero.atk', amount: 7 }],
    // Runde 3, Phase 10: Langbogen (Epoche 5) und Muskete (Epoche 6)
    cost: { tiers: [{ logs: 15, stone: 10 }, { planks: 8, scraper: 3, arrowheads: 10 }, { bronze: 6, bows: 2, arrows: 10 }, { iron: 6, coins: 2, bows: 3, arrows: 15 }, { steel: 6, coins: 4, longbow: 3 }, { steel: 10, books: 4, musket: 3 }] },
  },
  {
    id: 'g_armor', category: 'hero_gear', name: 'Rüstung', icon: 'shield', unlock: hasClass, sockets: 2,
    desc: 'Schützt den Helden. Jede Stufe eine neue Rüstung.',
    tierNames: ['Fellumhang', 'Lederwams', 'Bronzepanzer', 'Schuppenpanzer', 'Kettenhemd', 'Kürass', 'Uniform', 'Schutzweste', 'Energieschild', 'Segensrüstung'],
    effects: [
      { type: 'stat', key: 'hero.hp', amount: 30 },
      { type: 'stat', key: 'hero.armor', amount: 1 },
    ],
    // Runde 3, Phase 10: Kettenhemd (Epoche 5) und Kürass (Epoche 6)
    cost: { tiers: [{ logs: 20, food: 20 }, { planks: 8, armor: 2 }, { bronze: 8, armor: 3 }, { iron: 8, coins: 3, armor: 3 }, { steel: 8, coins: 4, chainmail: 3 }, { steel: 12, books: 4, cuirass: 3 }] },
  },
  // Runde 3, Phase 9 (SPIELDESIGN 11): Schmuck – drei Stücke, jedes Level würfelt einen Bonus (Neuwürfeln mit Ruhm)
  {
    id: 'g_trinket', category: 'hero_gear', name: 'Halskette', icon: 'gold', unlock: { all: [hasClass, { node: 'g_armor' }] },
    desc: 'Glücksbringer: etwas mehr Produktion und Kampfkraft. Jedes Level würfelt einen Bonus: Leben, Ausdauer, Standhaftigkeit oder Erholung.',
    tierNames: ['Knochenkette', 'Muschelkette', 'Bronzereif', 'Goldamulett', 'Siegelring', 'Taschenuhr', 'Orden', 'Funkgerät', 'Neuralchip', 'Heiliges Amulett'],
    jewel: { pool: [{ key: 'hero.hp', amount: 15 }, { key: 'hero.stamina', amount: 0.03 }, { key: 'hero.armor', amount: 0.5 }, { key: 'hero.regen', amount: 0.5 }] },
    effects: [
      { type: 'stat', key: 'prod%:*', amount: 0.02, growth: 1, tierFactor: 1.5 },
      { type: 'stat', key: 'power%', amount: 0.03, growth: 1, tierFactor: 1.5 },
    ],
    cost: { tiers: [{ stone: 30, food: 30 }, { blocks: 8, knowledge: 30 }, { bronze: 10, knowledge: 60 }, { gold: 10, iron: 6 }] },
  },
  {
    id: 'j_arm', category: 'hero_gear', name: 'Armband', icon: 'gold', unlock: { all: [hasClass, { node: 'g_trinket' }] }, after: 'g_trinket',
    hint: 'Erst eine Halskette schmieden.',
    desc: 'Jedes Level würfelt einen Bonus: Stärke, Schlaggeschwindigkeit oder Reichweite.',
    tierNames: ['Lederband', 'Knochenreif', 'Bronzearmband', 'Silberreif', 'Goldspange', 'Emailarmband', 'Uhrarmband', 'Fitnessband', 'Nanoreif', 'Runenreif'],
    jewel: { pool: [{ key: 'hero.atk', amount: 2 }, { key: 'hero.aps%', amount: 0.03 }, { key: 'hero.range', amount: 0.15 }] },
    effects: [{ type: 'stat', key: 'hero.atk', amount: 1, growth: 1 }],
    cost: { tiers: [{ fur: 10, bones: 10 }, { blocks: 8, leather: 4 }, { bronze: 12, knowledge: 60 }, { gold: 12, iron: 6 }] },
  },
  {
    id: 'j_ear', category: 'hero_gear', name: 'Ohrringe', icon: 'gold', unlock: { all: [hasClass, { node: 'j_arm' }] }, after: 'j_arm',
    hint: 'Erst ein Armband schmieden.',
    desc: 'Jedes Level würfelt einen Bonus: Beweglichkeit, Ausweichen oder Geschicklichkeit.',
    tierNames: ['Knochenstecker', 'Muschelringe', 'Bronzeringe', 'Silberringe', 'Goldringe', 'Perlenringe', 'Kreolen', 'Funkstecker', 'Implantat', 'Sternenringe'],
    jewel: { pool: [{ key: 'hero.dodge', amount: 0.01 }, { key: 'hero.crit', amount: 0.01 }, { key: 'hero.staminaDrain%', amount: -0.04 }] },
    effects: [{ type: 'stat', key: 'hero.dodge', amount: 0.01, growth: 1 }],
    cost: { tiers: [{ bones: 15, flint: 10 }, { blocks: 6, wool: 6 }, { bronze: 12, knowledge: 80 }, { gold: 14, coins: 4 }] },
  },
  // ---------------------------------------------------------------- Ultimates (Runde 3, Phase 9): an Wellen-Meilensteinen
  ...ultimates(),
];

// Held-Knoten werden „gelernt“, Ausrüstung „geschmiedet“.
for (const n of heroNodes) n.hireLabel ??= n.category === 'hero_gear' ? 'Schmieden' : n.ability ? 'Erlernen' : 'Lernen';
