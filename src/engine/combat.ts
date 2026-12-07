// Abstrakte Kampfsimulation: Gegner laufen eine Strecke auf die Mauer zu,
// Verteidiger mit Reichweite (Meter vor der Mauer) machen Schaden pro Sekunde.
// Keine Grafik – nur Zahlen, Balken und ein kurzes Protokoll.
import { militiaStats, troop } from './army';
import type { Game, WavePrediction } from './game';
import { D, type Decimal } from './num';
import type { Cond, Id } from './types';

/** Grundwerte des Helden (aus den Daten). */
export interface HeroBase {
  atk: number;
  aps: number;
  hp: number;
  /** Reichweite in „Schritten“; 1 Schritt = metersPerRange Meter. */
  range: number;
  crit: number;
  critDmg: number;
}

export interface TowerDef {
  id: Id;
  name: string;
  /** Knoten, der den Turm baut (sein Stat `tw.<id>.dps` kommt aus dem Knoten). */
  node: Id;
  range: number;
  targets: number;
  /** Trifft Fliegende. */
  antiAir: boolean;
}

/** Einheit des Militärs. Werte je Soldat; Truppgröße kommt aus `unit.<id>.size`. */
export interface UnitDef {
  id: Id;
  name: string;
  /** Gebäude-Knoten, der die Einheit ausbildet. */
  building: Id;
  ring: number;
  atk: number;
  def: number;
  hp: number;
  speed: number;
  /** Fernkämpfer mit fester Reichweite (m); Nahkämpfer laufen den Gegnern entgegen. */
  range?: number;
  antiAir?: boolean;
  desc: string;
  /** Knoten, dessen Level 1 die Ausbildung freischaltet (Drill). */
  node?: Id;
  /** Ausbildung je Soldat: Zeit (s), Kosten, Ausrüstung (nur für „ausgerüstet“). */
  train?: { sec: number; cost: Record<Id, number>; gear: Record<Id, number> };
}

/** Miliz: Bewohner mit Arbeitsplatz `node` kämpfen mit. Werte je Bewohner, × `ageGrowth` je Epoche ab `ageFrom` (Standard 2). */
export interface MilitiaDef {
  node: Id;
  job: Id;
  atk: number;
  def: number;
  hp: number;
  speed: number;
  ageGrowth: number;
  /** Ab dieser Epoche wächst die Miliz (Standard 2). */
  ageFrom?: number;
}

export interface EnemyTypeDef {
  id: Id;
  /** Namen je Zeitalter (Index Zeitalter−1, letzter gilt weiter). */
  names: string[];
  hp: number;
  speed: number;
  dmg: number;
  /** Anteil Schaden, der abgefangen wird (0..0,9). */
  armor: number;
  flying?: boolean;
  /** Ab welchem Zeitalter und ab welcher Welle diese Art vorkommt. */
  fromAge: number;
  fromWave: number;
  /** Anteil an der Welle, wenn verfügbar. */
  share: number;
}

export interface WaveConfig {
  baseCount: number;
  countPerWave: number;
  maxCount: number;
  spawnGap: number;
  bossEvery: number;
  bossHp: number;
  bossDmg: number;
  bossNames: string[];
  /** Strecke bis zur Mauer in Metern. */
  distance: number;
  metersPerRange: number;
  /** Anteil des Mauer-Schadens, den die Armee abfängt, solange sie steht. */
  armyShare: number;
  /** Anteil des Mauer-Schadens, den der Held einsteckt (Nahkampf / Fernkampf). */
  heroShareMelee: number;
  heroShareRanged: number;
  wallBaseHp: number;
  /** Fallen wirken auf den letzten Metern. */
  trapZone: number;
  restSec: number;
  maxSec: number;
  /**
   * Erste Welle: Ankündigung, sobald die Bedingung erfüllt ist. Wellen starten nie von selbst – nur über
   * „Welle starten“ oder die Automatik (Wachglocke), die der Spieler selbst einschaltet.
   */
  firstWave: { cond: Cond; text: string };
  reward: { fame: number; fameGrowth: number; bossFameMult: number; loot: Record<Id, number>; lootGrowth: number };
  defeatLoss: number;
}

export interface CombatConfig {
  /**
   * Gegner-Wissen, das Aufklärungs-Knoten freischalten (Kennung → Anzeigename). Die Engine kennt die Kennungen
   * count (Anzahl und Typen), vitals (Leben, Schaden), traits (Tempo, Rüstung, fliegend), boss (Boss-Werte),
   * next (übernächste Welle) und forecast (Sieg-Prognose); welcher Knoten welche freischaltet, steht in den Daten.
   */
  intel: Record<Id, string>;
  hero: HeroBase;
  towers: TowerDef[];
  units: UnitDef[];
  militia?: MilitiaDef;
  enemies: EnemyTypeDef[];
  waves: WaveConfig;
}

export interface HeroStats {
  atk: number;
  aps: number;
  dps: number;
  hp: number;
  armor: number;
  regen: number;
  dodge: number;
  range: number;
  crit: number;
  targets: number;
  armorPen: number;
  antiAir: boolean;
  airMult: number;
  dot: number;
}

const st = (g: Game, k: string) => g.stats[k] ?? 0;

/** Abgeleitete Kampfwerte des Helden aus Grundwerten + Kennzahlen. */
export function heroStats(g: Game, base: HeroBase): HeroStats {
  const power = 1 + st(g, 'power%');
  const atk = (base.atk + st(g, 'hero.atk')) * (1 + st(g, 'hero.atk%')) * power;
  const aps = base.aps * (1 + st(g, 'hero.aps%'));
  const crit = Math.min(1, base.crit + st(g, 'hero.crit'));
  const dps = atk * aps * (1 + crit * (base.critDmg - 1));
  return {
    atk,
    aps,
    dps,
    hp: (base.hp + st(g, 'hero.hp')) * power,
    armor: st(g, 'hero.armor'),
    regen: st(g, 'hero.regen'),
    dodge: Math.min(0.75, st(g, 'hero.dodge')),
    range: base.range + st(g, 'hero.range'),
    crit,
    targets: 1 + st(g, 'hero.targets'),
    armorPen: Math.min(0.9, st(g, 'hero.armorPen')),
    antiAir: st(g, 'hero.antiAir') > 0,
    airMult: 1 + st(g, 'hero.airDmg%'),
    dot: st(g, 'hero.dot') * power,
  };
}

// ------------------------------------------------------------ Verteidiger

export interface Defender {
  id: string;
  name: string;
  dps: number;
  range: number;
  targets: number;
  antiAir: boolean;
  airMult: number;
  armorPen: number;
  /** Verlangsamt getroffene Gegner um diesen Anteil. */
  slow: number;
  /** Zusätzlicher Schaden pro Sekunde auf alle Gegner in Reichweite (Gift, Brand). */
  aura: number;
  groundOnly?: boolean;
}

export interface TowerStats extends Defender {
  built: boolean;
}

export function towerStats(g: Game, t: TowerDef): TowerStats {
  const p = `tw.${t.id}.`;
  const power = (1 + st(g, 'power%')) * (1 + st(g, 'tower%'));
  const dps = st(g, p + 'dps') * (1 + st(g, p + 'dps%')) * power;
  return {
    id: t.id,
    name: t.name,
    built: g.node(t.node).level > 0,
    dps,
    range: t.range + st(g, p + 'range'),
    targets: t.targets + st(g, p + 'targets'),
    antiAir: t.antiAir,
    airMult: 1,
    armorPen: st(g, p + 'armorPen'),
    slow: st(g, p + 'slow'),
    aura: st(g, p + 'burn') * power + dps * st(g, p + 'burn%'),
  };
}

export interface UnitStats {
  id: Id;
  name: string;
  size: number;
  atk: number;
  def: number;
  hp: number;
  speed: number;
  range: number;
  antiAir: boolean;
  /** Schaden/s der ganzen Truppe. */
  dps: number;
}

export function unitStats(g: Game, u: UnitDef): UnitStats {
  const p = `unit.${u.id}.`;
  const power = (1 + st(g, 'power%')) * (1 + st(g, 'army%'));
  // Phase 5: Truppgröße = ausgebildete Soldaten; Ausgerüstete zählen stärker (Durchschnitt je Kopf)
  const t = troop(g, u.id);
  const size = t.plain + t.geared;
  const ab = g.balance.army;
  const mix = (f: number) => (size ? (t.plain + t.geared * f) / size : 1);
  const atk = u.atk * mix(ab.gearAtk) * (1 + st(g, p + 'atk%')) * (1 + st(g, 'army.atk%')) * (1 + st(g, `army.${u.building}%`)) * power;
  const def = u.def * mix(ab.gearDef) * (1 + st(g, p + 'def%')) * (1 + st(g, 'army.def%'));
  const hp = u.hp * mix(ab.gearHp) * (1 + st(g, p + 'hp%')) * power;
  const speed = u.speed * (1 + st(g, p + 'speed%'));
  const range = u.range ?? 6 + speed * 2;
  return { id: u.id, name: u.name, size, atk, def, hp, speed, range, antiAir: !!u.antiAir, dps: atk * size };
}

/** Lebenspunkte und durchschnittliche Verteidigung der ganzen Armee. */
export function armyTotals(g: Game): { hp: number; def: number; size: number } {
  let hp = 0;
  let def = 0;
  let size = 0;
  for (const u of g.content.combat.units) {
    const s = unitStats(g, u);
    if (s.size <= 0) continue;
    hp += s.hp * s.size;
    def += s.def * s.size;
    size += s.size;
  }
  const m = militiaStats(g);
  hp += m.hp * m.count;
  def += m.def * m.count;
  size += m.count;
  return { hp, def: size ? def / size : 0, size };
}

/** Alle Verteidiger, die in einem Kampf mitwirken. `armyFrac` = verbliebener Anteil der Armee. */
export function defenders(g: Game, heroAlive = true, armyFrac = 1): Defender[] {
  const c = g.content.combat;
  const out: Defender[] = [];
  if (heroAlive) {
    const h = heroStats(g, c.hero);
    out.push({
      id: 'hero',
      name: 'Held',
      dps: h.dps,
      range: h.range * c.waves.metersPerRange,
      targets: Math.floor(h.targets),
      antiAir: h.antiAir,
      airMult: h.airMult,
      armorPen: h.armorPen,
      slow: 0,
      aura: h.dot,
    });
  }
  for (const t of c.towers) {
    const ts = towerStats(g, t);
    if (ts.built && ts.dps > 0) out.push(ts);
  }
  const trapDps = st(g, 'trap.dps') * (1 + st(g, 'power%')) * (1 + st(g, 'trap%'));
  if (trapDps > 0 || st(g, 'trap.slow%') > 0)
    out.push({
      id: 'traps', name: 'Fallen', dps: 0, range: c.waves.trapZone, targets: 0, antiAir: false, airMult: 1,
      armorPen: 0, slow: st(g, 'trap.slow%'), aura: trapDps, groundOnly: true,
    });
  if (armyFrac > 0)
    for (const u of c.units) {
      const us = unitStats(g, u);
      if (us.size <= 0) continue;
      out.push({
        id: 'u:' + u.id, name: u.name, dps: us.dps * (0.3 + 0.7 * armyFrac), range: us.range,
        targets: Math.max(1, Math.ceil(us.size / 4)), antiAir: us.antiAir, airMult: 1, armorPen: 0, slow: 0, aura: 0,
      });
    }
  const m = militiaStats(g);
  if (armyFrac > 0 && m.count > 0)
    out.push({
      id: 'militia', name: 'Miliz', dps: m.dps * (0.3 + 0.7 * armyFrac), range: 6 + m.speed * 2,
      targets: Math.max(1, Math.ceil(m.count / 4)), antiAir: false, airMult: 1, armorPen: 0, slow: 0, aura: 0,
    });
  return out;
}

export function wallMaxHp(g: Game): number {
  return (g.content.combat.waves.wallBaseHp + st(g, 'wall.hp')) * (1 + st(g, 'wall.hp%'));
}

// ------------------------------------------------------------ Wellen

export interface EnemyState {
  type: Id;
  name: string;
  hp: number;
  max: number;
  dist: number;
  speed: number;
  dmg: number;
  armor: number;
  flying: boolean;
  boss: boolean;
  spawnAt: number;
  slow: number;
}

export interface BattleState {
  wave: number;
  t: number;
  enemies: EnemyState[];
  wallHp: number;
  wallMax: number;
  heroHp: number;
  heroMax: number;
  heroDown: boolean;
  armyHp?: number;
  armyMax?: number;
  killed: number;
  total: number;
  log: string[];
  /** Schaden je Verteidiger (für die Auswertung). */
  dmgBy: Record<string, number>;
}

export interface WaveResult {
  wave: number;
  won: boolean;
  killed: number;
  total: number;
  fame: number;
  loot: Record<Id, number>;
  lost: Record<Id, number>;
  boss: boolean;
  /** Runde 3, Phase 2.6 (0.8.4): gefallene eigene Einheiten je Einheit, vom Krankenhaus gerettete. */
  fallen: Record<Id, number>;
  saved: number;
  /** Verwundete Bewohner (Wellen-Schaden und Miliz), mit Namen. */
  wounded: string[];
}

export function isBossWave(cfg: WaveConfig, wave: number) {
  return wave % cfg.bossEvery === 0;
}

function pickName(names: string[], age: number) {
  return names[Math.min(age, names.length) - 1] ?? names[names.length - 1];
}

/**
 * Stärke einer Welle (Runde 3, Phase 2): Wachstum je Welle und Sprung je Epoche getrennt und deutlich flacher als die
 * alten ×1,15 je Welle (`balance.waveGrowth`, `balance.waveAgeJump`).
 */
export function waveStrength(g: Game, wave: number, age = g.state.age): number {
  const b = g.balance;
  return Math.pow(b.waveGrowth, wave - 1) * Math.pow(b.waveAgeJump, age - 1);
}

/** Gegnerklassen je Welle in der aktuellen Epoche (AS B.7). */
export function classesPerWave(g: Game): number {
  let n = 99;
  for (const [age, k] of Object.entries(g.balance.waveClasses)) if (g.state.age >= Number(age)) n = k;
  return n;
}

/** Zusammensetzung einer Welle (deterministisch). */
export function planWave(g: Game, wave: number): EnemyState[] {
  const c = g.content.combat;
  const w = c.waves;
  const age = g.state.age;
  const strength = waveStrength(g, wave);
  const count = Math.min(w.maxCount, Math.floor(w.baseCount + w.countPerWave * (wave - 1)));
  // AS B.7: je Welle nur eine Auswahl der Gegnerklassen (Epoche 1–2 eine, 3–4 zwei, ab 5 drei), reihum je Welle
  const all = c.enemies.filter((e) => age >= e.fromAge && wave >= e.fromWave);
  const n = classesPerWave(g);
  const avail = n >= all.length ? all : Array.from({ length: n }, (_, i) => all[(wave - 1 + i) % all.length]);
  const totalShare = avail.reduce((s, e) => s + e.share, 0);
  const out: EnemyState[] = [];
  // Gleichmäßig nach Anteilen verteilen (ohne Zufall, damit die Vorschau stimmt)
  let acc = 0;
  for (let i = 0; i < count; i++) {
    acc += totalShare / count;
    let pick = avail[0];
    let x = ((i * 0.618034) % 1) * totalShare;
    for (const e of avail) {
      if (x < e.share) {
        pick = e;
        break;
      }
      x -= e.share;
    }
    const hp = pick.hp * strength;
    out.push({
      type: pick.id,
      name: pickName(pick.names, age),
      hp,
      max: hp,
      dist: w.distance,
      speed: pick.speed,
      dmg: pick.dmg * strength,
      armor: pick.armor,
      flying: !!pick.flying,
      boss: false,
      spawnAt: i * w.spawnGap,
      slow: 0,
    });
  }
  if (isBossWave(w, wave)) {
    const base = avail.find((e) => !e.flying) ?? avail[0];
    const hp = base.hp * strength * w.bossHp;
    out.push({
      type: 'boss',
      name: pickName(w.bossNames, age),
      hp,
      max: hp,
      dist: w.distance,
      speed: base.speed * 0.7,
      dmg: base.dmg * strength * w.bossDmg,
      armor: Math.min(0.5, base.armor + 0.2),
      flying: false,
      boss: true,
      spawnAt: count * w.spawnGap + 2,
      slow: 0,
    });
  }
  return out;
}

export function startBattle(g: Game, wave: number): BattleState {
  const enemies = planWave(g, wave);
  const h = heroStats(g, g.content.combat.hero);
  const wallMax = wallMaxHp(g);
  const army = armyTotals(g);
  return {
    armyHp: army.hp,
    armyMax: army.hp,
    wave,
    t: 0,
    enemies,
    wallHp: wallMax,
    wallMax,
    heroHp: h.hp,
    heroMax: h.hp,
    heroDown: false,
    killed: 0,
    total: enemies.length,
    log: [`Welle ${wave}: ${enemies.length} Gegner${isBossWave(g.content.combat.waves, wave) ? ', darunter ein Boss!' : ''}`],
    dmgBy: {},
  };
}

/** Einen kleinen Schritt simulieren. Liefert true, wenn der Kampf vorbei ist. */
export function stepBattle(g: Game, b: BattleState, dt: number): 'win' | 'lose' | null {
  const c = g.content.combat;
  const w = c.waves;
  b.t += dt;
  const enemySlow = st(g, 'enemy.slow%');
  const alive = b.enemies.filter((e) => e.hp > 0 && e.spawnAt <= b.t);
  // Bewegung
  for (const e of alive) {
    if (e.dist > 0) {
      const slow = Math.min(0.85, e.slow + enemySlow);
      e.dist = Math.max(0, e.dist - e.speed * (1 - slow) * dt);
    }
    e.slow = 0; // wird von Verteidigern in diesem Schritt neu gesetzt
  }
  // Verteidiger
  const armyFrac = b.armyMax ? Math.max(0, (b.armyHp ?? 0) / b.armyMax) : 1;
  const defs = defenders(g, !b.heroDown, armyFrac);
  for (const d of defs) {
    const inRange = alive.filter((e) => e.hp > 0 && e.dist <= d.range && (!e.flying || (d.antiAir && !d.groundOnly)));
    if (!inRange.length) continue;
    inRange.sort((a, z) => a.dist - z.dist);
    const hit = d.targets > 0 ? inRange.slice(0, d.targets) : [];
    for (const e of hit) {
      const armor = Math.max(0, e.armor - d.armorPen);
      const dmg = d.dps * dt * (1 - armor) * (e.flying ? d.airMult : 1);
      e.hp -= dmg;
      b.dmgBy[d.id] = (b.dmgBy[d.id] ?? 0) + dmg;
      if (d.slow > 0) e.slow = Math.max(e.slow, d.slow);
    }
    if (d.aura > 0 || (d.targets === 0 && d.slow > 0)) {
      for (const e of inRange) {
        const dmg = d.aura * dt;
        e.hp -= dmg;
        b.dmgBy[d.id] = (b.dmgBy[d.id] ?? 0) + dmg;
        if (d.targets === 0 && d.slow > 0) e.slow = Math.max(e.slow, d.slow);
      }
    }
  }
  // Tote zählen
  for (const e of alive) {
    if (e.hp <= 0 && e.max > 0) {
      e.max = -e.max; // als gezählt markieren
      b.killed++;
      g.addStat('kills', D(1));
      g.addStat('kills:' + e.type, D(1));
      if (e.boss) b.log.unshift(`${e.name} ist besiegt!`);
    }
  }
  // Angriffe an der Mauer
  const h = heroStats(g, c.hero);
  const melee = !h.antiAir;
  let atWall = 0;
  for (const e of alive) if (e.hp > 0 && e.dist <= 0) atWall += e.dmg;
  if (atWall > 0) {
    let toHero = 0;
    if (!b.heroDown) {
      toHero = atWall * (melee ? w.heroShareMelee : w.heroShareRanged);
      const reduce = (1 - h.dodge) * Math.max(0.2, 1 - h.armor / (h.armor + 25));
      b.heroHp -= toHero * reduce * dt;
      if (b.heroHp <= 0) {
        b.heroHp = 0;
        b.heroDown = true;
        b.log.unshift('Der Held ist schwer verwundet und zieht sich zurück.');
      }
    }
    let toArmy = 0;
    if (b.armyHp && b.armyHp > 0) {
      toArmy = atWall * w.armyShare;
      const def = armyTotals(g).def;
      b.armyHp = Math.max(0, b.armyHp - toArmy * Math.max(0.2, 1 - def / (def + 20)) * dt);
      if (b.armyHp <= 0) b.log.unshift('Die Truppen sind aufgerieben.');
    }
    b.wallHp -= Math.max(0, atWall - toHero - toArmy) * dt;
  }
  if (!b.heroDown) b.heroHp = Math.min(b.heroMax, b.heroHp + h.regen * dt);
  b.wallHp = Math.min(b.wallMax, b.wallHp + st(g, 'wall.repair') * dt);
  if (b.wallHp <= 0) {
    b.wallHp = 0;
    return 'lose';
  }
  if (b.enemies.every((e) => e.hp <= 0)) return 'win';
  if (b.t > w.maxSec) return 'lose';
  return null;
}

/** Belohnung bzw. Verlust nach dem Kampf anwenden. */
export function finishBattle(g: Game, b: BattleState, won: boolean): WaveResult {
  const w = g.content.combat.waves;
  const boss = isBossWave(w, b.wave);
  const loot: Record<Id, number> = {};
  const lost: Record<Id, number> = {};
  let fame = 0;
  if (won) {
    fame = w.reward.fame * Math.pow(w.reward.fameGrowth, b.wave - 1) * (boss ? w.reward.bossFameMult : 1);
    fame *= 1 + st(g, 'fame%');
    for (const [r, v] of Object.entries(w.reward.loot)) {
      if (!g.isResourceKnown(r)) continue;
      const amount = v * Math.pow(w.reward.lootGrowth, b.wave - 1);
      // Runde 3, Phase 2.5: Platz der Sorte zählt, in die die Beute wirklich geht (Nahrung → Ausweich-Sorte)
      const [into, factor] = g.route(r, 1);
      const cap = g.cap(into);
      const add = cap ? Math.min(amount, Math.max(0, cap.sub(g.res(into)).toNumber()) / factor) : amount;
      if (add > 0) {
        g.gain(r, D(add));
        loot[r] = add;
      }
    }
  } else {
    fame = Math.max(1, w.reward.fame * 0.2);
    for (const r of g.content.resources) {
      if (!r.baseCap) continue;
      const have = g.res(r.id);
      if (have.lte(0)) continue;
      const loss: Decimal = have.mul(w.defeatLoss);
      g.state.res[r.id] = have.sub(loss);
      if (loss.gt(0.5)) lost[r.id] = loss.toNumber();
    }
  }
  g.state.res.fame = g.res('fame').add(fame);
  g.addStat('made:fame', D(fame));
  return { wave: b.wave, won, killed: b.killed, total: b.total, fame, loot, lost, boss, fallen: {}, saved: 0, wounded: [] };
}

/** Grobe Einschätzung vor dem Kampf: Verhältnis eigene Stärke / Wellenstärke (≥1 heißt: gute Chancen). */
export function estimateWave(g: Game, wave: number): { ratio: number; enemyHp: number; dps: number } {
  const enemies = planWave(g, wave);
  const enemyHp = enemies.reduce((s, e) => s + e.max * (1 + e.armor), 0);
  const defs = defenders(g);
  const dps = defs.reduce((s, d) => s + d.dps * Math.max(1, Math.min(3, d.targets)) + d.aura * 3, 0);
  const w = g.content.combat.waves;
  // Zeit, die die Gegner brauchen + Zeit, die die Mauer hält
  const timeToWall = w.distance / Math.max(1, enemies[0]?.speed ?? 6);
  const enemyDps = enemies.reduce((s, e) => s + e.dmg, 0) / 2;
  const wallTime = wallMaxHp(g) / Math.max(1e-9, enemyDps);
  const ratio = (dps * (timeToWall + wallTime + enemies.length * w.spawnGap * 0.5)) / Math.max(1e-9, enemyHp);
  return { ratio, enemyHp, dps };
}

// ------------------------------------------------------------ Gegner-Übersicht

/** Ein Gegnertyp einer Welle, zusammengefasst (Werte je Gegner). */
export interface EnemyGroup {
  type: Id;
  name: string;
  count: number;
  hp: number;
  dmg: number;
  speed: number;
  armor: number;
  flying: boolean;
  boss: boolean;
}

/** Zusammensetzung einer Welle je Gegnertyp – direkt aus `planWave`, also genau das, was im Kampf kommt. */
export function waveGroups(g: Game, wave: number): EnemyGroup[] {
  const out = new Map<Id, EnemyGroup>();
  for (const e of planWave(g, wave)) {
    const key = e.boss ? 'boss' : e.type;
    const grp = out.get(key);
    if (grp) grp.count++;
    else
      out.set(key, {
        type: e.type, name: e.name, count: 1, hp: Math.abs(e.max), dmg: e.dmg, speed: e.speed,
        armor: e.armor, flying: e.flying, boss: e.boss,
      });
  }
  return [...out.values()];
}

/** Nächste Boss-Welle ab `from` (einschließlich). */
export function nextBossWave(cfg: WaveConfig, from: number): number {
  return Math.ceil(from / cfg.bossEvery) * cfg.bossEvery;
}

/** Wie viel stärker die Gegner je Welle und je Epoche werden (Leben und Schaden) und wie die Anzahl wächst. */
export function waveGrowth(g: Game) {
  const cfg = g.content.combat.waves;
  return { strength: g.balance.waveGrowth, ageJump: g.balance.waveAgeJump, countPerWave: cfg.countPerWave, maxCount: cfg.maxCount, bossEvery: cfg.bossEvery };
}

/** Eigene Stärke zum Vergleich: Held, Türme, Fallen, Truppen (Schaden/s) und Mauer (Leben). */
export function ownStrength(g: Game) {
  const c = g.content.combat;
  const h = heroStats(g, c.hero);
  let towers = 0;
  let towerCount = 0;
  for (const t of c.towers) {
    const ts = towerStats(g, t);
    if (!ts.built) continue;
    towers += ts.dps + ts.aura;
    towerCount++;
  }
  const army = armyTotals(g);
  const armyDps = c.units.reduce((s, u) => s + unitStats(g, u).dps, 0) + militiaStats(g).dps;
  return {
    heroDps: h.dps,
    heroHp: h.hp,
    heroAntiAir: h.antiAir,
    towerDps: towers,
    towerCount,
    trapDps: st(g, 'trap.dps') * (1 + st(g, 'power%')) * (1 + st(g, 'trap%')),
    armyDps,
    armyHp: army.hp,
    wallHp: wallMaxHp(g),
  };
}

// ------------------------------------------------------------ Aufklärung (was der Spieler über die Gegner weiß)

/** Ein Gegnertyp, wie ihn die Aufklärung zeigt: Werte fehlen, solange sie nicht freigeschaltet sind. */
export interface KnownEnemy {
  type: Id;
  name: string;
  count: number;
  boss: boolean;
  hp?: number;
  dmg?: number;
  speed?: number;
  armor?: number;
  flying?: boolean;
}

export interface KnownWave {
  wave: number;
  boss: boolean;
  /** Nur mit `count`; sonst null. */
  groups: KnownEnemy[] | null;
}

export interface ScoutReport {
  /** Freigeschaltetes Wissen je Kennung aus `combat.intel`. */
  known: Record<Id, boolean>;
  current: KnownWave;
  /** Übernächste Welle (nur mit `next`). */
  next: KnownWave | null;
  /** Nächste Boss-Welle mit Boss-Werten (nur mit `boss`). */
  boss: { wave: number; enemy: KnownEnemy } | null;
  /** Sieg-Prognose (nur mit `forecast`). */
  forecast: WavePrediction | null;
}

function knownEnemy(e: EnemyGroup, known: Record<Id, boolean>, all = false): KnownEnemy {
  const out: KnownEnemy = { type: e.type, name: e.name, count: e.count, boss: e.boss };
  if (all || known.vitals) Object.assign(out, { hp: e.hp, dmg: e.dmg });
  if (all || known.traits) Object.assign(out, { speed: e.speed, armor: e.armor, flying: e.flying });
  return out;
}

function knownWave(g: Game, wave: number, known: Record<Id, boolean>): KnownWave {
  const boss = isBossWave(g.content.combat.waves, wave);
  if (!known.count) return { wave, boss, groups: null };
  return { wave, boss, groups: waveGroups(g, wave).filter((e) => !e.boss).map((e) => knownEnemy(e, known)) };
}

/**
 * Was der Spieler über die nächsten Wellen weiß. Ohne Aufklärung nur Wellennummer und „Boss“ – keine Gegnerwerte,
 * keine Prognose. Die UI zeigt ausschließlich, was hier steht.
 */
export function scoutReport(g: Game): ScoutReport {
  const known: Record<Id, boolean> = {};
  for (const id of Object.keys(g.content.combat.intel)) known[id] = g.hasIntel(id);
  const w = g.state.waves;
  const cur = w.battle?.wave ?? w.next;
  const cfg = g.content.combat.waves;
  const bossAt = nextBossWave(cfg, cur);
  const bossGroup = known.boss ? waveGroups(g, bossAt).find((e) => e.boss) : undefined;
  return {
    known,
    current: knownWave(g, cur, known),
    next: known.next ? knownWave(g, cur + 1, known) : null,
    boss: bossGroup ? { wave: bossAt, enemy: knownEnemy(bossGroup, known, true) } : null,
    forecast: known.forecast && !w.battle ? g.predictWave(cur) : null,
  };
}
