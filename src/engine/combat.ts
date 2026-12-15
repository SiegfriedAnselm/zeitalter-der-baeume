// Abstrakte Kampfsimulation: Gegner laufen eine Strecke auf die Mauer zu,
// Verteidiger mit Reichweite (Meter vor der Mauer) machen Schaden pro Sekunde.
// Keine Grafik – nur Zahlen, Balken und ein kurzes Protokoll.
import { militiaStats, troop } from './army';
import type { Game, WavePrediction } from './game';
import { ammoSupply, cover, coverMean, dmgOf, fortWalls, slotLevelFactor, slotNodes, slotSpec, slotType, waveDirs } from './game/fort';
import { D, type Decimal } from './num';
import { hash01 } from './rng';
import { scoutStage } from './game/scout';
import { staminaFactor } from './game/hero';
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
  /** Runde 3, Phase 7: Schadensart je Klasse (Nahkampf/Fernkampf) und Tarnerkennung des Fernkampf-Helden (m). */
  dmgMelee: Id;
  dmgRanged: Id;
  detectRanged: number;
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
  /** Runde 3, Phase 7 (AS B.4): Schadensart des Turms und seiner Brand-/Flächenwirkung (Standard: wie `dmg`). */
  dmg: Id;
  auraDmg?: Id;
  /** Bonus gegen Gegnerklassen (z. B. Speerstellung gegen Reiter +100 %). */
  bonus?: Record<Id, number>;
  /** Tarnerkennung im Umkreis (m). */
  detect?: number;
  /** Runde 3, Phase 8 (AS B.4/B.5): Epoche des Turmtyps (Knoten `node` schaltet ihn frei). */
  ring?: number;
  /** Munition je Turm und Welle (echte Güter); fehlt sie, schießt der Turm schwächer (`balance.fort.noAmmo`). */
  ammo?: Record<Id, number>;
  /** Spezialisierungen je einzelnem Turm: zwei ab Level 3, eine dritte ab Level 5 (`minLevel`). */
  specs?: TowerSpecDef[];
  /** Trifft nur Fliegende (Flak). */
  airOnly?: boolean;
  /** Schadensfaktor gegen Fliegende (fehlt = 1; MG „eingeschränkt“). */
  airMult?: number;
  /** Unterstützungsturm: kein eigener Schaden, wirkt im Umkreis (Verlangsamen, Rüstung brechen, Tarnung erkennen, Mauer). */
  support?: boolean;
  /** Verlangsamt Gegner in Reichweite (Unterstützung) bzw. getroffene (Torwache). */
  slow?: number;
  /** Senkt die Rüstung der Gegner in Reichweite um diesen Anteil (Rüstungsbrecher). */
  shred?: number;
  /** Nahkampf am Tor (Schilde halten ihn nicht ab). */
  melee?: boolean;
  /** Kurztext für das Turm-Blatt: stark/schwach gegen. */
  strong?: string;
  weak?: string;
}

/** Runde 3, Phase 8: Was eine Spezialisierung am Turm ändert (alles additiv). */
export interface TowerMods {
  'dps%'?: number;
  range?: number;
  targets?: number;
  armorPen?: number;
  slow?: number;
  'burn%'?: number;
  detect?: number;
  shred?: number;
  'air%'?: number;
  /** Steinturm: Mauer-Leben dieses Turms. */
  'wall%'?: number;
  /** Bonus gegen Gegnerklassen (wie `TowerDef.bonus`). */
  bonus?: Record<Id, number>;
}

/** Runde 3, Phase 8 (AS B.5): Spezialisierung eines einzelnen Turms, einmal bezahlt mit Gütern aus den Ketten. */
export interface TowerSpecDef {
  id: Id;
  name: string;
  desc: string;
  /** Ab diesem Level des Turmplatzes (3 oder 5). */
  minLevel: number;
  cost: Record<Id, number>;
  mods: TowerMods;
}

/** Runde 3, Phase 8: Reihe der Festung (Kern, Stadt, Ring) mit Mauer und Turmplätzen. */
export interface FortRowDef {
  id: Id;
  name: string;
  radius: number;
  /** Turmplätze der Reihe; Platz n steht bei `angles[n−1]` (Grad, 0 = Norden). */
  angles: number[];
  /** Mauer-Knoten und der Stat, der ihr Leben trägt (die innere Mauer hat dazu `wallBaseHp`). */
  wall: Id;
  wallStat: string;
  /** Kategorie der Reihe im Verteidigungsbaum (Tab). */
  cat: Id;
}

export interface FortConfig {
  rows: FortRowDef[];
  /** Lage der Gebäude mit Platz auf der Karte (Grundkennung → Winkel, Reihe) – für Plünderungen nach Richtung. */
  places: Record<Id, { a: number; row: Id }>;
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
  /** Runde 3, Phase 7 (AS B.3): Klasse (Konter-Dreieck) und Schadensart. */
  cls: Id;
  dmg: Id;
  desc: string;
  /** Knoten, dessen Level 1 die Ausbildung freischaltet (Drill). */
  node?: Id;
  /** Ausbildung je Soldat: Zeit (s), Kosten, Ausrüstung (nur für „ausgerüstet“). */
  train?: { sec: number; cost: Record<Id, number>; gear: Record<Id, number> };
  /**
   * Runde 3, Phase 10 (PK Anhang B): laufender Bedarf je Soldat und Welle (Hafer für Ritter, Pulver und Kugeln für
   * Musketiere …), beim Wellenstart verbraucht wie die Munition der Türme. Fehlt er, kämpft die Einheit mit
   * `balance.fort.noAmmo`.
   */
  ammo?: Record<Id, number>;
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
  /** Runde 3, Phase 7: Klasse und Schadensart. */
  cls: Id;
  dmg: Id;
}

export interface EnemyTypeDef {
  id: Id;
  /** Namen je Zeitalter (Index Zeitalter−1, letzter gilt weiter). */
  names: string[];
  hp: number;
  speed: number;
  dmg: number;
  /** Runde 3, Phase 7 (AS B.2): Klasse (`flier` fliegt) und Rüstungsart – eine für alle Epochen oder je Epoche. */
  cls: Id;
  armor: Id | Id[];
  /** Eigenschaften (Schild, feuerfest, getarnt …), Kennungen aus `CombatConfig.traits`. */
  traits?: Id[];
  /** Fernkämpfer bleiben in dieser Entfernung (m) vor der Mauer stehen und schießen von dort. */
  range?: number;
  /** Ab welchem Zeitalter und ab welcher Welle diese Art vorkommt (bis `toAge`). */
  fromAge: number;
  fromWave: number;
  toAge?: number;
  /** Anteil an der Welle, wenn verfügbar. */
  share: number;
}

/** Runde 3, Phase 7 (AS B.1): Schadensart. */
export interface DamageTypeDef {
  name: string;
  fromAge: number;
}

/** Rüstungsart: Faktor je Schadensart (fehlt = 100 %). */
export interface ArmorDef {
  name: string;
  vs: Record<Id, number>;
}

/**
 * Eigenschaft eines Gegners (AS B.2). Die Engine kennt nur die Wirkungen, die Daten setzen sie zusammen:
 * immun gegen Schadensarten, Schild gegen Fernkampf (außer `shieldPass`), Tarnung, Regeneration, Schwarm, Zerfall.
 */
export interface TraitDef {
  name: string;
  fromAge: number;
  immune?: Id[];
  /** Anteil des Fernkampfschadens, den der Schild abhält; `shieldPass` = Schadensarten, die durchgehen. */
  shield?: number;
  shieldPass?: Id[];
  camo?: boolean;
  /** Heilt je Sekunde diesen Anteil des Lebens, wenn er 1 s lang nicht getroffen wurde. */
  regen?: number;
  /** Ein Gegner kommt als so viele schwache. */
  swarm?: number;
  /** Zerfällt beim Tod in so viele kleinere Gegner. */
  split?: number;
}

/** Prüfung (AS B.7): ab `fromAge` jede `every`. Welle mit vielen Gegnern einer Klasse oder Eigenschaft. */
export interface TrialDef {
  name: string;
  cls?: Id;
  trait?: Id;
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
  /** Runde 3, Phase 7: Mindestschaden je Sekunde und Ziel (AS B.6: „mindestens 1“), Immunität bleibt 0. */
  minDps: number;
  /** Getarnte Gegner sieht jeder auf den letzten Metern (m) – sonst nur mit Tarnerkennung. */
  camoReveal: number;
  /** Fallen: Schadensart. */
  trapDmg: Id;
  /** Prüfungen: ab Epoche, jede n-te Welle, Anteil der Welle. */
  trials: { fromAge: number; every: number; share: number; list: TrialDef[] };
  /** Schwarm: Leben und Schaden je Einzelgegner (× 1/n); Zerfall: Anteil von Leben/Schaden der Teile. */
  swarmHp: number;
  splitShare: number;
}

export interface CombatConfig {
  /**
   * Gegner-Wissen, das Aufklärungs-Knoten freischalten (Kennung → Anzeigename). Die Engine kennt die Kennungen
   * count (Anzahl und Typen), vitals (Leben, Schaden), traits (Tempo, Rüstung, fliegend), boss (Boss-Werte),
   * next (übernächste Welle) und forecast (Sieg-Prognose); welcher Knoten welche freischaltet, steht in den Daten.
   */
  intel: Record<Id, string>;
  /** Runde 3, Phase 9: ab welcher Aufklärungsstufe dieses Wissen da ist (Kennung → Stufe). */
  intelStage: Record<Id, number>;
  /** Runde 3, Phase 7 (AS B.1–B.3): Schadensarten, Rüstungsarten, Klassen, Bonus je Klasse, Eigenschaften. */
  dmgTypes: Record<Id, DamageTypeDef>;
  armors: Record<Id, ArmorDef>;
  classes: Record<Id, string>;
  /** Bonus des Angreifers (Klasse) gegen die Klasse des Ziels, z. B. spear → cavalry 1,5 = +150 %. */
  bonus: Record<Id, Record<Id, number>>;
  traits: Record<Id, TraitDef>;
  hero: HeroBase;
  towers: TowerDef[];
  /** Runde 3, Phase 8: Festung (Reihen, Mauern, Turmplätze, Lage der Gebäude). */
  fort: FortConfig;
  /** Runde 3, Phase 9: Edelsteinarten für die Sockel des Helden. */
  gems: import('./types').GemDef[];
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
  /** Runde 3, Phase 7: Schadensart (Treffer und Fläche), Klasse für das Konter-Dreieck, eigener Bonus je Gegnerklasse. */
  dmgType: Id;
  auraType: Id;
  cls?: Id;
  bonus?: Record<Id, number>;
  /** Fernkampf (Schilde halten ihn ab); Nahkämpfer laufen stehenden Fernkämpfern entgegen. */
  ranged: boolean;
  /** Tarnerkennung im Umkreis (m). */
  detect: number;
  /** Runde 3, Phase 8: Turm auf einem Platz der Festung (Radius der Reihe, Winkel) – Reichweite und Abdeckung je Richtung. */
  pos?: { r: number; a: number };
  /** Trifft nur Fliegende (Flak). */
  airOnly?: boolean;
  /** Senkt die Rüstung der Gegner in Reichweite (Anteil). */
  shred?: number;
}

export interface TowerStats extends Defender {
  built: boolean;
}

/**
 * Runde 3, Phase 8: Werte eines Turmplatzes – Typ (Grundwerte + Stats des Typ-Knotens), Level des Platzes,
 * Spezialisierung, Schaden am Turm und Munition (`ammo` = Versorgung 0..1, fehlt = voll).
 */
export function slotStats(g: Game, id: Id, ammo = 1): (TowerStats & { slot: Id; type: TowerDef }) | null {
  const def = g.nodeById.get(id);
  const t = slotType(g, id);
  if (!def?.towerSlot || !t) return null;
  const row = g.content.combat.fort.rows.find((r) => r.id === def.towerSlot!.row);
  const p = `tw.${t.id}.`;
  const m = slotSpec(g, id)?.mods ?? {};
  const power = (1 + st(g, 'power%')) * (1 + st(g, 'tower%'));
  const hurt = 1 - dmgOf(g, id);
  const lvl = slotLevelFactor(g, id);
  const supply = t.ammo ? g.balance.fort.noAmmo + (1 - g.balance.fort.noAmmo) * Math.max(0, Math.min(1, ammo)) : 1;
  const dps = t.support ? 0 : st(g, p + 'dps') * (1 + st(g, p + 'dps%') + (m['dps%'] ?? 0)) * power * lvl * hurt * supply;
  const bonus: Record<Id, number> = { ...(t.bonus ?? {}) };
  for (const [k, v] of Object.entries(m.bonus ?? {})) bonus[k] = (bonus[k] ?? 0) + v;
  return {
    id: id,
    slot: id,
    type: t,
    name: `${t.name} (${def.name}${row ? ' · ' + row.name : ''})`,
    built: g.node(id).level > 0 && hurt > 0,
    dps,
    range: t.range + st(g, p + 'range') + (m.range ?? 0),
    targets: t.support ? 0 : t.targets + st(g, p + 'targets') + (m.targets ?? 0),
    antiAir: t.antiAir,
    airOnly: t.airOnly,
    airMult: (t.airMult ?? 1) * (1 + (m['air%'] ?? 0)),
    armorPen: Math.min(0.9, st(g, p + 'armorPen') + (m.armorPen ?? 0)),
    slow: ((t.slow ?? 0) + st(g, p + 'slow') + (m.slow ?? 0)) * (t.support ? hurt : 1),
    aura: st(g, p + 'burn') * power * lvl * hurt + dps * (st(g, p + 'burn%') + (m['burn%'] ?? 0)),
    dmgType: t.dmg,
    auraType: t.auraDmg ?? (st(g, p + 'burn') + st(g, p + 'burn%') + (m['burn%'] ?? 0) > 0 ? 'fire' : t.dmg),
    bonus,
    ranged: !t.melee,
    detect: ((t.detect ?? 0) + st(g, p + 'detect') + (m.detect ?? 0)) * (hurt > 0 ? 1 : 0),
    shred: Math.min(0.9, ((t.shred ?? 0) + st(g, p + 'shred') + (m.shred ?? 0)) * hurt),
    pos: { r: row?.radius ?? 0, a: row?.angles[def.towerSlot.index - 1] ?? 0 },
  };
}

/** Runde 3, Phase 8: alle gebauten Türme (Turmplätze) mit Wirkung. */
export function towerDefenders(g: Game, ammo?: Record<Id, number>): Array<TowerStats & { slot: Id; type: TowerDef }> {
  const out: Array<TowerStats & { slot: Id; type: TowerDef }> = [];
  for (const n of slotNodes(g)) {
    if (!g.isBuilt(n.id)) continue;
    const ts = slotStats(g, n.id, ammo?.[n.id] ?? 1);
    if (ts && ts.built && (ts.dps > 0 || ts.slow > 0 || (ts.shred ?? 0) > 0 || ts.detect > 0)) out.push(ts);
  }
  return out;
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
    dmgType: t.dmg,
    auraType: t.auraDmg ?? (st(g, p + 'burn') + st(g, p + 'burn%') > 0 ? 'fire' : t.dmg),
    bonus: t.bonus,
    ranged: true,
    detect: (t.detect ?? 0) + st(g, p + 'detect'),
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

/** Ist der Held ein Fernkämpfer? (Die Klassenwahl schaltet „trifft Fliegende“ frei.) */
function heroRanged(h: HeroStats) {
  return h.antiAir;
}

/**
 * Alle Verteidiger, die in einem Kampf mitwirken. `armyFrac` = verbliebener Anteil der Armee; `hungry` = die Soldaten
 * haben während der Welle nichts zu essen (Runde 3, Phase 7: Feldküche, PK Anhang B).
 */
export function defenders(g: Game, heroAlive = true, armyFrac = 1, hungry = false, ammo?: Record<Id, number>): Defender[] {
  const c = g.content.combat;
  const out: Defender[] = [];
  if (heroAlive) {
    const h = heroStats(g, c.hero);
    const ranged = heroRanged(h);
    const dmgType = ranged ? c.hero.dmgRanged : c.hero.dmgMelee;
    // Runde 3, Phase 9 (AS B.9): Rolle gegen Klassen – Nahkampf blockiert (verlangsamt Getroffene) und trifft Fernkämpfer
    // und Belagerung stärker, Fernkampf die Lanzenträger; Ausdauer senkt die Leistung im langen Kampf
    const hb = g.balance.hero;
    const block = !ranged && st(g, 'hero.block') > 0;
    out.push({
      id: 'hero',
      name: 'Held',
      dps: h.dps * staminaFactor(g),
      bonus: ranged ? hb.rangedBonus : block ? hb.meleeBonus : undefined,
      range: h.range * c.waves.metersPerRange,
      targets: Math.floor(h.targets),
      antiAir: h.antiAir,
      airMult: h.airMult,
      armorPen: h.armorPen,
      slow: block ? hb.meleeSlow : 0,
      aura: h.dot,
      dmgType,
      auraType: dmgType,
      ranged,
      detect: ranged ? c.hero.detectRanged : 0,
    });
  }
  // Runde 3, Phase 8: Türme stehen einzeln auf Turmplätzen (Typ, Level, Spezialisierung, Schaden, Munition)
  out.push(...towerDefenders(g, ammo));
  const trapDps = st(g, 'trap.dps') * (1 + st(g, 'power%')) * (1 + st(g, 'trap%'));
  if (trapDps > 0 || st(g, 'trap.slow%') > 0)
    out.push({
      id: 'traps', name: 'Fallen', dps: 0, range: c.waves.trapZone, targets: 0, antiAir: false, airMult: 1,
      armorPen: 0, slow: st(g, 'trap.slow%'), aura: trapDps, groundOnly: true,
      dmgType: c.waves.trapDmg, auraType: c.waves.trapDmg, ranged: false, detect: 0,
    });
  const food = hungry ? g.balance.army.hungryAtk : 1;
  if (armyFrac > 0)
    for (const u of c.units) {
      const us = unitStats(g, u);
      if (us.size <= 0) continue;
      // Runde 3, Phase 10: fehlt der Bedarf (Hafer, Pulver, Kugeln), kämpft die Truppe schwächer wie ein Turm ohne Munition
      const sup = u.ammo ? g.balance.fort.noAmmo + (1 - g.balance.fort.noAmmo) * Math.max(0, Math.min(1, ammo?.['u:' + u.id] ?? 1)) : 1;
      out.push({
        id: 'u:' + u.id, name: u.name, dps: us.dps * (0.3 + 0.7 * armyFrac) * food * sup, range: us.range,
        targets: Math.max(1, Math.ceil(us.size / 4)), antiAir: us.antiAir, airMult: 1, armorPen: 0, slow: 0, aura: 0,
        dmgType: u.dmg, auraType: u.dmg, cls: u.cls, ranged: !!u.range, detect: 0,
      });
    }
  const m = militiaStats(g);
  if (armyFrac > 0 && m.count > 0 && c.militia)
    out.push({
      id: 'militia', name: 'Miliz', dps: m.dps * (0.3 + 0.7 * armyFrac), range: 6 + m.speed * 2,
      targets: Math.max(1, Math.ceil(m.count / 4)), antiAir: false, airMult: 1, armorPen: 0, slow: 0, aura: 0,
      dmgType: c.militia.dmg, auraType: c.militia.dmg, cls: c.militia.cls, ranged: false, detect: 0,
    });
  return out;
}

/** Runde 3, Phase 8: Leben aller gebauten Mauern zusammen (mit bleibendem Schaden). */
export function wallMaxHp(g: Game): number {
  return fortWalls(g).reduce((s, w) => s + w.hp, 0);
}

// ------------------------------------------------------------ Schaden (Runde 3, Phase 7, AS B.6)

/** Rüstungsfaktor einer Rüstungsart gegen eine Schadensart (Tabelle AS B.2, fehlt = 100 %). */
export function armorFactor(c: CombatConfig, armor: Id, dmgType: Id): number {
  return c.armors[armor]?.vs[dmgType] ?? 1;
}

/** Ist der Gegner gegen diese Schadensart immun (Eigenschaft)? */
export function isImmune(c: CombatConfig, traits: Id[], dmgType: Id): boolean {
  return traits.some((t) => c.traits[t]?.immune?.includes(dmgType));
}

/**
 * Schadensfaktor eines Verteidigers gegen einen Gegner (AS B.6): Rüstungsfaktor (Durchschlag hebt ihn Richtung 100 %)
 * × (1 + Bonus gegen die Klasse) × Schild gegen Fernkampf. Immunität = 0.
 */
export function damageFactor(
  c: CombatConfig,
  d: { dmgType: Id; cls?: Id; bonus?: Record<Id, number>; ranged: boolean; armorPen: number },
  e: { armor: Id; cls: Id; traits: Id[] },
  dmgType = d.dmgType,
): number {
  if (isImmune(c, e.traits, dmgType)) return 0;
  let f = armorFactor(c, e.armor, dmgType);
  if (f < 1 && d.armorPen > 0) f += (1 - f) * Math.min(1, d.armorPen);
  const bonus = (d.cls ? c.bonus[d.cls]?.[e.cls] ?? 0 : 0) + (d.bonus?.[e.cls] ?? 0);
  f *= Math.max(0, 1 + bonus);
  if (d.ranged)
    for (const t of e.traits) {
      const tr = c.traits[t];
      if (tr?.shield && !tr.shieldPass?.includes(dmgType)) f *= 1 - tr.shield;
    }
  return f;
}

function hasTrait(c: CombatConfig, traits: Id[], key: keyof TraitDef): number {
  let v = 0;
  for (const t of traits) {
    const x = c.traits[t]?.[key];
    if (typeof x === 'number') v = Math.max(v, x);
    else if (x) v = Math.max(v, 1);
  }
  return v;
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
  /** Runde 3, Phase 7: Rüstungsart, Klasse, Eigenschaften, Schussweite (m), zuletzt getroffen (Kampfzeit). */
  armor: Id;
  cls: Id;
  traits: Id[];
  range: number;
  hitAt: number;
  flying: boolean;
  boss: boolean;
  spawnAt: number;
  slow: number;
  /** Runde 3, Phase 8: Angriffsrichtung (Grad, 0 = Norden; fehlt = Süden) und Rüstungsbruch in diesem Schritt. */
  dir?: number;
  shred?: number;
}

/** Runde 3, Phase 8: eine Mauer im Kampf (von außen nach innen); `start` = Leben zu Beginn (für den bleibenden Schaden). */
export interface BattleWall {
  node: Id;
  row: Id;
  r: number;
  hp: number;
  max: number;
  start: number;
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
  /** Runde 3, Phase 7: Kampfbericht – Schaden je Schadensart und was an Rüstung, Schild oder Immunität abprallte. */
  dealt: Record<Id, number>;
  blocked: Record<Id, number>;
  /** Prüfung (AS B.7): Name der Prüfung dieser Welle. */
  trial?: string;
  /** Die Soldaten haben während der Welle nichts zu essen (schwächer); gegessene Nahrung. */
  hungry?: boolean;
  /** Phase 7: irgendwann in dieser Welle hungrig (für den Kampfbericht) */
  starved?: boolean;
  eaten?: number;
  /** Runde 3, Phase 8: Mauern von außen nach innen, vorderste stehende Mauer, Munition je Turm, fehlende Munition. */
  walls?: BattleWall[];
  front?: number;
  ammo?: Record<Id, number>;
  ammoShort?: Record<Id, number>;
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
  /** Runde 3, Phase 7: Kampfbericht (Schaden und Abgeprallt je Schadensart), Prüfung, Verschleiß, Feldküche. */
  dealt?: Record<Id, number>;
  blocked?: Record<Id, number>;
  trial?: string;
  /** Ersetzte Ausrüstung (Gut → Menge) und Soldaten, deren Ausrüstung kaputtging, ohne Ersatz im Lager. */
  worn?: Record<Id, number>;
  unequipped?: number;
  eaten?: number;
  hungry?: boolean;
  /** Runde 3, Phase 8: beschädigte Knoten (Grundkennung, Schaden danach) und fehlende Munition (Gut → Menge). */
  damaged?: Array<{ id: Id; dmg: number; was: number }>;
  ammoShort?: Record<Id, number>;
  /** Runde 3, Phase 9: gefundener Edelstein. */
  gem?: import('./types').Gem;
}

export function isBossWave(cfg: WaveConfig, wave: number) {
  return wave % cfg.bossEvery === 0;
}

function pickName(names: string[], age: number) {
  return names[Math.min(age, names.length) - 1] ?? names[names.length - 1];
}

function pickArmor(armor: Id | Id[], age: number): Id {
  return Array.isArray(armor) ? pickName(armor, age) : armor;
}

/** Wachstum je Welle in einer Epoche (`balance.waveGrowth`, ab einer Epoche überschrieben durch `waveGrowthAge`). */
export function growthAt(g: Game, age: number): number {
  let v = g.balance.waveGrowth;
  for (const [a, k] of Object.entries(g.balance.waveGrowthAge ?? {})) if (age >= Number(a)) v = k;
  return v;
}

/** Erste Welle einer Epoche: das Wellenziel des Aufstiegs dorthin (Urzeit: 1). */
function ageStartWave(g: Game, age: number): number {
  return age <= 1 ? 1 : g.balance.ageWaveTargets[age] ?? 1;
}

/**
 * Stärke einer Welle (Runde 3, Phase 7, SPIELDESIGN 14): Grundwert der Epoche × Wachstum^(Wellen seit Epochenbeginn).
 * Der Grundwert setzt die Kurve der Vorepochen fort und springt einmal um `waveAgeJump`; so ist bei gleichem Wachstum
 * alles wie vorher (Wachstum^(Welle−1) × Sprung^(Epoche−1)), und ab `waveGrowthAge` wird es je Epoche flacher.
 */
export function waveStrength(g: Game, wave: number, age = g.state.age): number {
  const b = g.balance;
  let base = 1;
  for (let a = 2; a <= age; a++) base *= Math.pow(growthAt(g, a - 1), ageStartWave(g, a) - ageStartWave(g, a - 1)) * b.waveAgeJump;
  return base * Math.pow(growthAt(g, age), wave - ageStartWave(g, age));
}

/** Gegnerklassen je Welle in der aktuellen Epoche (AS B.7). */
export function classesPerWave(g: Game): number {
  let n = 99;
  for (const [age, k] of Object.entries(g.balance.waveClasses)) if (g.state.age >= Number(age)) n = k;
  return n;
}

/** Gegner mit Immunität oder Tarnung tauchen nie allein auf (AS B.7). */
function isHardType(c: CombatConfig, e: EnemyTypeDef) {
  return (e.traits ?? []).some((t) => !!c.traits[t]?.immune?.length || !!c.traits[t]?.camo);
}

/** Gegnerarten der Epoche, die in dieser Welle vorkommen können. */
export function enemyPool(g: Game, wave: number): EnemyTypeDef[] {
  const age = g.state.age;
  return g.content.combat.enemies.filter((e) => age >= e.fromAge && age <= (e.toAge ?? 99) && wave >= e.fromWave);
}

/** Prüfung dieser Welle (ab `trials.fromAge` jede `every`. Welle, nie in einer Boss-Welle), sonst null. */
export function waveTrial(g: Game, wave: number): { def: TrialDef; types: EnemyTypeDef[] } | null {
  const c = g.content.combat;
  const tr = c.waves.trials;
  if (g.state.age < tr.fromAge || wave % tr.every !== 0 || isBossWave(c.waves, wave) || !tr.list.length) return null;
  const def = tr.list[Math.floor(wave / tr.every) % tr.list.length];
  const types = enemyPool(g, wave).filter((e) => (def.cls && e.cls === def.cls) || (def.trait && e.traits?.includes(def.trait)));
  return types.length ? { def, types } : null;
}

function spread(list: EnemyTypeDef[], i: number, salt = 0): EnemyTypeDef {
  const total = list.reduce((s, e) => s + e.share, 0);
  let x = (((i + salt) * 0.618034) % 1) * total;
  for (const e of list) {
    if (x < e.share) return e;
    x -= e.share;
  }
  return list[0];
}

/** Gegner einer Art anlegen; ein Schwarm kommt als mehrere schwache (AS B.2). */
function makeEnemies(g: Game, pick: EnemyTypeDef, strength: number, spawnAt: number): EnemyState[] {
  const c = g.content.combat;
  const w = c.waves;
  const age = g.state.age;
  const traits = pick.traits ?? [];
  const n = Math.max(1, Math.round(hasTrait(c, traits, 'swarm')));
  const share = n > 1 ? w.swarmHp / n : 1;
  const out: EnemyState[] = [];
  for (let k = 0; k < n; k++) {
    const hp = pick.hp * strength * share;
    out.push({
      type: pick.id,
      name: pickName(pick.names, age),
      hp,
      max: hp,
      dist: w.distance,
      speed: pick.speed,
      dmg: pick.dmg * strength * (n > 1 ? 1 / n : 1),
      armor: pickArmor(pick.armor, age),
      cls: pick.cls,
      traits,
      range: pick.range ?? 0,
      hitAt: -9,
      flying: pick.cls === 'flier',
      boss: false,
      spawnAt: spawnAt + k * 0.25,
      slow: 0,
    });
  }
  return out;
}

/** Zusammensetzung einer Welle (deterministisch). */
export function planWave(g: Game, wave: number): EnemyState[] {
  const c = g.content.combat;
  const w = c.waves;
  const age = g.state.age;
  const strength = waveStrength(g, wave);
  const count = Math.min(w.maxCount, Math.floor(w.baseCount + w.countPerWave * (wave - 1)));
  // AS B.7: je Welle nur eine Auswahl der Gegnerarten (Epoche 1–2 eine, 3–4 zwei, ab 5 drei), reihum je Welle
  const all = enemyPool(g, wave);
  const n = classesPerWave(g);
  const avail = n >= all.length ? [...all] : Array.from({ length: n }, (_, i) => all[(wave - 1 + i) % all.length]);
  // Immune und getarnte Gegner nie allein: dann kommt die erste gewöhnliche Art dazu
  const plain = all.find((e) => !isHardType(c, e));
  if (plain && avail.every((e) => isHardType(c, e))) avail.push(plain);
  const trial = waveTrial(g, wave);
  const picks: EnemyTypeDef[] = [];
  for (let i = 0; i < count; i++) {
    const useTrial = !!trial && ((i * 0.381966) % 1) < w.trials.share;
    picks.push(useTrial ? spread(trial!.types, i, 7) : spread(avail, i));
  }
  // … auch nicht in der Verteilung: mindestens ein Drittel der Plätze gewöhnliche Gegner, sobald Harte dabei sind
  if (plain && picks.some((e) => isHardType(c, e))) {
    const need = Math.ceil(count / 3) - picks.filter((e) => !isHardType(c, e)).length;
    for (let i = count - 1, k = 0; i >= 0 && k < need; i--)
      if (isHardType(c, picks[i])) {
        picks[i] = avail.find((e) => !isHardType(c, e)) ?? plain;
        k++;
      }
  }
  const out: EnemyState[] = [];
  // Runde 3, Phase 8: Epoche 1–2 von einer Seite, danach reihum von allen Seiten
  const dirs = waveDirs(g);
  picks.forEach((pick, i) => out.push(...makeEnemies(g, pick, strength, i * w.spawnGap).map((e) => ({ ...e, dir: dirs[i % dirs.length] }))));
  if (isBossWave(w, wave)) {
    const base = avail.find((e) => e.cls !== 'flier' && !isHardType(c, e)) ?? avail[0];
    const hp = base.hp * strength * w.bossHp;
    out.push({
      type: 'boss',
      name: pickName(w.bossNames, age),
      hp,
      max: hp,
      dist: w.distance,
      speed: base.speed * 0.7,
      dmg: base.dmg * strength * w.bossDmg,
      armor: pickArmor(base.armor, age),
      cls: base.cls,
      traits: [],
      range: 0,
      hitAt: -9,
      flying: false,
      boss: true,
      spawnAt: count * w.spawnGap + 2,
      slow: 0,
      dir: dirs[0],
    });
  }
  return out;
}

export function startBattle(g: Game, wave: number): BattleState {
  const enemies = planWave(g, wave);
  const h = heroStats(g, g.content.combat.hero);
  // Runde 3, Phase 8: Mauern von außen nach innen (mit bleibendem Schaden), Munition wird jetzt verbraucht
  const walls = fortWalls(g).map((x) => ({ node: x.node, row: x.row, r: x.r, hp: x.hp, max: x.max, start: x.hp }));
  const wallMax = walls.reduce((s, x) => s + x.max, 0);
  const supply = ammoSupply(g, true);
  const army = armyTotals(g);
  const trial = waveTrial(g, wave);
  return {
    walls,
    front: 0,
    ammo: supply.factor,
    ammoShort: Object.keys(supply.short).length ? supply.short : undefined,
    armyHp: army.hp,
    armyMax: army.hp,
    wave,
    t: 0,
    enemies,
    wallHp: walls.reduce((s, x) => s + x.hp, 0),
    wallMax,
    heroHp: h.hp,
    heroMax: h.hp,
    heroDown: false,
    killed: 0,
    total: enemies.length,
    log: [
      `Welle ${wave}: ${enemies.length} Gegner${isBossWave(g.content.combat.waves, wave) ? ', darunter ein Boss!' : ''}${trial ? ` – Prüfung: ${trial.def.name}` : ''}`,
    ],
    dmgBy: {},
    dealt: {},
    blocked: {},
    trial: trial?.def.name,
  };
}

/** Sieht dieser Verteidiger den Gegner (Tarnung)? */
function visible(c: CombatConfig, e: EnemyState, detect: number): boolean {
  if (!hasTrait(c, e.traits, 'camo')) return true;
  return e.dist <= Math.max(c.waves.camoReveal, detect);
}

/**
 * Runde 3, Phase 8: Mauern eines Kampfs aus einem älteren Spielstand (nur Gesamtleben) – eine innere Mauer.
 */
function ensureWalls(g: Game, b: BattleState): BattleWall[] {
  if (b.walls?.length) return b.walls;
  const inner = [...g.content.combat.fort.rows].sort((x, y) => x.radius - y.radius)[0];
  b.walls = [{ node: inner?.wall ?? 'd_wall', row: inner?.id ?? 'kern', r: inner?.radius ?? 25, hp: b.wallHp, max: b.wallMax, start: b.wallHp }];
  b.front = 0;
  return b.walls;
}

/** Einen kleinen Schritt simulieren. Liefert true, wenn der Kampf vorbei ist. */
export function stepBattle(g: Game, b: BattleState, dt: number): 'win' | 'lose' | null {
  const c = g.content.combat;
  const w = c.waves;
  b.t += dt;
  b.dealt ??= {};
  b.blocked ??= {};
  const walls = ensureWalls(g, b);
  b.front = Math.min(b.front ?? 0, walls.length - 1);
  const frontR = walls[b.front].r;
  const side = g.balance.fort.side;
  const enemySlow = st(g, 'enemy.slow%');
  const alive = b.enemies.filter((e) => e.hp > 0 && e.spawnAt <= b.t);
  // Bewegung: Fernkämpfer bleiben in Schussweite vor der Mauer stehen
  for (const e of alive) {
    const stop = e.range ?? 0;
    if (e.dist > stop) {
      const slow = Math.min(0.85, e.slow + enemySlow);
      e.dist = Math.max(stop, e.dist - e.speed * (1 - slow) * dt);
    }
    e.slow = 0; // wird von Verteidigern in diesem Schritt neu gesetzt
    e.shred = 0;
  }
  // Verteidiger
  const armyFrac = b.armyMax ? Math.max(0, (b.armyHp ?? 0) / b.armyMax) : 1;
  const defs = defenders(g, !b.heroDown, armyFrac, !!b.hungry, b.ammo);
  // Tarnerkennung: ein Späher (Turm, Fernkampf-Held, Stat `detect.range`) deckt Getarnte für alle auf
  const detect = Math.max(st(g, 'detect.range'), ...defs.map((d) => d.detect));
  const hit = (d: Defender, e: EnemyState, raw: number, type: Id) => {
    if (raw <= 0 || e.hp <= 0) return;
    // Runde 3, Phase 8: Rüstungsbrecher in der Nähe senken die Rüstung wie Durchschlag
    const pen = e.shred ? 1 - (1 - d.armorPen) * (1 - e.shred) : d.armorPen;
    const f = damageFactor(c, pen === d.armorPen ? d : { ...d, armorPen: pen }, e, type);
    const dmg = f <= 0 ? 0 : Math.max(raw * f, w.minDps * dt);
    e.hp -= dmg;
    // ein wirkungsloser Treffer (Immunität) hält die Regeneration nicht auf
    if (dmg > 0) e.hitAt = b.t;
    b.dmgBy[d.id] = (b.dmgBy[d.id] ?? 0) + dmg;
    b.dealt[type] = (b.dealt[type] ?? 0) + dmg;
    if (raw > dmg) b.blocked[type] = (b.blocked[type] ?? 0) + raw - dmg;
  };
  for (const d of defs) {
    // Runde 3, Phase 8: Türme der inneren Reihen schießen über die vordere Mauer nur mit dem Rest ihrer Reichweite;
    // ihr Schaden hängt davon ab, wie gut sie die Seite des Gegners abdecken
    const extra = d.pos ? Math.max(0, frontR - d.pos.r) : 0;
    const inRange = alive.filter(
      (e) =>
        e.hp > 0 &&
        // Nahkämpfer laufen stehenden Fernkämpfern entgegen (AS B.9: „rennt hin“)
        (e.dist + extra <= d.range || (!d.ranged && !d.pos && d.id !== 'traps' && e.range > 0 && e.dist <= e.range)) &&
        (!e.flying || (d.antiAir && !d.groundOnly)) &&
        (!d.airOnly || e.flying) &&
        visible(c, e, detect),
    );
    if (!inRange.length) continue;
    const cov = (e: EnemyState) => (d.pos ? cover(g, d.pos.a, e.dir ?? side) : 1);
    if (d.pos) inRange.sort((a, z) => a.dist / cov(a) - z.dist / cov(z));
    else inRange.sort((a, z) => a.dist - z.dist);
    const targets = d.targets > 0 ? inRange.slice(0, d.targets) : [];
    for (const e of targets) {
      hit(d, e, d.dps * dt * (e.flying ? d.airMult : 1) * cov(e), d.dmgType);
      if (d.slow > 0) e.slow = Math.max(e.slow, d.slow);
    }
    if (d.aura > 0 || (d.targets === 0 && d.slow > 0) || (d.shred ?? 0) > 0) {
      for (const e of inRange) {
        hit(d, e, d.aura * dt * cov(e), d.auraType);
        if (d.targets === 0 && d.slow > 0) e.slow = Math.max(e.slow, d.slow * cov(e));
        if (d.shred) e.shred = Math.max(e.shred ?? 0, d.shred * cov(e));
      }
    }
  }
  // Regeneration (AS B.2): wer 1 s nicht getroffen wurde, heilt sich
  for (const e of alive) {
    if (e.hp <= 0) continue;
    const r = hasTrait(c, e.traits, 'regen');
    if (r > 0 && b.t - e.hitAt > 1) e.hp = Math.min(e.max, e.hp + e.max * r * dt);
  }
  // Tote zählen, Zerfall (AS B.2): beim Tod in kleinere Gegner
  for (const e of alive) {
    if (e.hp <= 0 && e.max > 0) {
      e.max = -e.max; // als gezählt markieren
      b.killed++;
      g.addStat('kills', D(1));
      g.addStat('kills:' + e.type, D(1));
      if (e.boss) b.log.unshift(`${e.name} ist besiegt!`);
      const parts = Math.round(hasTrait(c, e.traits, 'split'));
      if (parts > 0) {
        const hp = -e.max * w.splitShare;
        const traits = e.traits.filter((t) => !c.traits[t]?.split);
        for (let k = 0; k < parts; k++)
          b.enemies.push({ ...e, hp, max: hp, dmg: e.dmg * w.splitShare, traits, hitAt: -9, spawnAt: b.t, dist: e.dist + k * 2 });
        b.total += parts;
      }
    }
  }
  // Angriffe an der Mauer (Fernkämpfer aus ihrer Schussweite)
  const h = heroStats(g, c.hero);
  const melee = !heroRanged(h);
  let atWall = 0;
  for (const e of alive) if (e.hp > 0 && e.dist <= (e.range ?? 0)) atWall += e.dmg;
  const wall = walls[b.front];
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
    wall.hp -= Math.max(0, atWall - toHero - toArmy) * dt;
  }
  if (!b.heroDown) b.heroHp = Math.min(b.heroMax, b.heroHp + h.regen * dt);
  if (wall.hp > 0) wall.hp = Math.min(wall.max, wall.hp + st(g, 'wall.repair') * dt);
  let lost = false;
  if (wall.hp <= 0) {
    wall.hp = 0;
    // Runde 3, Phase 8: Fällt eine äußere Mauer, laufen die Gegner weiter zur nächsten
    if (b.front < walls.length - 1) {
      b.front++;
      const gap = wall.r - walls[b.front].r;
      for (const e of b.enemies) if (e.hp > 0) e.dist += gap;
      const name = c.fort.rows.find((r) => r.id === wall.row)?.name;
      b.log.unshift(`Die Mauer ${name ? `(${name}) ` : ''}ist gefallen – die Gegner stürmen zur nächsten Mauer.`);
    } else lost = true;
  }
  b.wallHp = walls.reduce((s, x) => s + Math.max(0, x.hp), 0);
  b.wallMax = walls.reduce((s, x) => s + x.max, 0);
  if (lost) return 'lose';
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
  return {
    wave: b.wave, won, killed: b.killed, total: b.total, fame, loot, lost, boss, fallen: {}, saved: 0, wounded: [],
    dealt: { ...(b.dealt ?? {}) }, blocked: { ...(b.blocked ?? {}) }, trial: b.trial, hungry: b.hungry || b.starved,
  };
}

/** Grobe Einschätzung vor dem Kampf: Verhältnis eigene Stärke / Wellenstärke (≥1 heißt: gute Chancen). */
export function estimateWave(g: Game, wave: number): { ratio: number; enemyHp: number; dps: number } {
  const c = g.content.combat;
  const enemies = planWave(g, wave);
  const enemyHp = enemies.reduce((s, e) => s + e.max / Math.max(0.2, armorFactor(c, e.armor, 'pierce')), 0);
  // Runde 3, Phase 8: Türme mit ihrer mittleren Abdeckung der Angriffsrichtungen und der Munition im Lager
  const defs = defenders(g, true, 1, false, ammoSupply(g, false).factor);
  const dps = defs.reduce((s, d) => s + (d.dps * Math.max(1, Math.min(3, d.targets)) + d.aura * 3) * (d.pos ? coverMean(g, d.pos.a) : 1), 0);
  const w = c.waves;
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
  armor: Id;
  cls: Id;
  traits: Id[];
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
        armor: e.armor, cls: e.cls, traits: e.traits, flying: e.flying, boss: e.boss,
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
  return { strength: growthAt(g, g.state.age), ageJump: g.balance.waveAgeJump, countPerWave: cfg.countPerWave, maxCount: cfg.maxCount, bossEvery: cfg.bossEvery };
}

/** Eigene Stärke zum Vergleich: Held, Türme, Fallen, Truppen (Schaden/s) und Mauer (Leben). */
export function ownStrength(g: Game) {
  const c = g.content.combat;
  const h = heroStats(g, c.hero);
  let towers = 0;
  let towerCount = 0;
  for (const ts of towerDefenders(g)) {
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
  /** Ab Stufe 7 genau, Stufe 6 geschätzt (`approx`). */
  count: number;
  approx?: boolean;
  boss: boolean;
  hp?: number;
  dmg?: number;
  speed?: number;
  /** Runde 3, Phase 7: Rüstungsart, Klasse und Eigenschaften (Kennungen) – mit `traits`. */
  armor?: Id;
  cls?: Id;
  traits?: Id[];
  flying?: boolean;
  /** Runde 3, Phase 9 (Stufe 8): Richtung (Grad) und Ankunft der Gruppe (s nach Wellenstart). */
  dir?: number;
  at?: number;
}

export interface KnownWave {
  wave: number;
  boss: boolean;
  /** Runde 3, Phase 9: Spanne der Gegnerzahl (Stufe 1–6, die echte Zahl liegt darin); ab Stufe 7 fehlt sie. */
  range?: [number, number];
  /** Stufe 4: vermutlich häufigste Klasse; Stufe 5: geschätzte Anteile je Klasse (Summe 1). */
  mostly?: Id;
  shares?: Array<{ cls: Id; share: number }>;
  /** Gegnertypen: Stufe 6 mit geschätzter Zahl, ab Stufe 7 genau mit Werten; sonst null. */
  groups: KnownEnemy[] | null;
}

export interface ScoutReport {
  /** Aktive Aufklärungsstufe (0–10) und Level ihres Knotens. */
  stage: number;
  level: number;
  /** Freigeschaltetes Wissen je Kennung aus `combat.intel` (aus der Stufe abgeleitet, siehe `combat.intelStage`). */
  known: Record<Id, boolean>;
  current: KnownWave;
  /** Folgende Wellen (Stufe 9: die nächsten drei). */
  next: KnownWave[];
  /** Nächste Boss-Welle mit Boss-Werten (ab Stufe 7). */
  boss: { wave: number; enemy: KnownEnemy } | null;
  /** Sieg-Prognose (ab Stufe 7). */
  forecast: WavePrediction | null;
}

function exactEnemy(e: EnemyGroup): KnownEnemy {
  return { type: e.type, name: e.name, count: e.count, boss: e.boss, hp: e.hp, dmg: e.dmg, speed: e.speed, armor: e.armor, cls: e.cls, traits: e.traits, flying: e.flying };
}

/**
 * Runde 3, Phase 9: was die Aufklärung über eine Welle zeigt. Die Abweichungen kommen aus dem gespeicherten Startwert
 * (`state.scout.seed`) und der Wellennummer – dieselbe Welle sieht bei jedem Ansehen gleich aus.
 */
function scoutWave(g: Game, wave: number, stage: number, level: number): KnownWave {
  const b = g.balance.scout;
  const boss = isBossWave(g.content.combat.waves, wave);
  const seed = g.state.scout?.seed ?? 0;
  const all = waveGroups(g, wave).filter((e) => !e.boss);
  if (stage >= b.exactFrom) return { wave, boss, groups: all.map(exactEnemy) };
  if (stage <= 0) return { wave, boss, groups: null };
  // Getarnte erst ab der genauen Stufe – vorher fehlen sie ganz
  const seen = all.filter((e) => !e.traits.includes('camo'));
  const n = seen.reduce((a, e) => a + e.count, 0);
  const width = Math.max(0, (b.width[stage] ?? 0) * Math.max(0.2, 1 - b.narrow * (level - 1)));
  const span = Math.max(stage >= 3 ? 2 : 4, Math.round(n * width));
  const lo = Math.max(1, Math.round(n - hash01(seed, wave, stage, 1) * span));
  const out: KnownWave = { wave, boss, range: [lo, Math.max(n, lo + span)], groups: null };
  const err = (k: number, salt: number) => 1 + (hash01(seed, wave, stage, salt, k) * 2 - 1) * b.typeError;
  if (stage === 4 || stage === 5) {
    const by: Record<Id, number> = {};
    for (const e of seen) by[e.cls] = (by[e.cls] ?? 0) + e.count;
    const ids = Object.keys(by);
    const est = ids.map((c, i) => ({ cls: c, share: (by[c] / Math.max(1, n)) * err(i, 2) }));
    const sum = est.reduce((a, x) => a + x.share, 0) || 1;
    for (const x of est) x.share = Math.round((x.share / sum) * 10) / 10;
    est.sort((x, y) => y.share - x.share);
    if (stage === 4) out.mostly = est[0]?.cls;
    else out.shares = est.filter((x) => x.share > 0);
  }
  if (stage === 6) out.groups = seen.map((e, i) => ({ type: e.type, name: e.name, count: Math.max(1, Math.round(e.count * err(i, 3))), approx: true, boss: false }));
  return out;
}

/**
 * Was der Spieler über die nächsten Wellen weiß (Runde 3, Phase 9: nach Aufklärungsstufe, DE). Ohne Aufklärung nur
 * Wellennummer und „Boss“. Die UI zeigt ausschließlich, was hier steht.
 */
export function scoutReport(g: Game): ScoutReport {
  const { stage, level } = scoutStage(g);
  const st = g.content.combat.intelStage;
  const known: Record<Id, boolean> = {};
  for (const id of Object.keys(g.content.combat.intel)) known[id] = stage >= (st[id] ?? 99);
  const w = g.state.waves;
  const cur = w.battle?.wave ?? w.next;
  const cfg = g.content.combat.waves;
  const current = scoutWave(g, cur, stage, level);
  // Stufe 8: Richtung und Ankunft je Gruppe (aus dem Plan der Welle)
  if (known.arrival && current.groups) {
    const plan = planWave(g, cur);
    for (const grp of current.groups) {
      const first = plan.filter((e) => e.type === grp.type && !e.boss).sort((x, y) => x.spawnAt - y.spawnAt)[0];
      if (first) Object.assign(grp, { dir: first.dir ?? 180, at: first.spawnAt });
    }
  }
  const bossAt = nextBossWave(cfg, cur);
  const bossGroup = known.boss ? waveGroups(g, bossAt).find((e) => e.boss) : undefined;
  return {
    stage,
    level,
    known,
    current,
    next: known.next ? [1, 2, 3].map((k) => scoutWave(g, cur + k, stage, level)) : [],
    boss: bossGroup ? { wave: bossAt, enemy: exactEnemy(bossGroup) } : null,
    forecast: known.forecast && !w.battle ? g.predictWave(cur) : null,
  };
}
