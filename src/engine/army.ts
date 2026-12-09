// Militär (Phase 5): Soldaten werden ausgebildet (Zeit, Warteschlange), können sterben; die Miliz aus den Bewohnern
// kämpft mit, sammelt Kampferfahrung und wird verwundet statt getötet. Kein Unterhalt.
// Die Engine kennt keine Einheiten – sie kommen aus `content.combat.units` und `content.combat.militia`.
import type { MilitiaDef, UnitDef } from './combat';
import type { Game } from './game';
import { D, type Decimal } from './num';
import { gainXp, isWounded, skillOf, woundResidents } from './residents';
import type { ArmyState, Id, Resident, Troop } from './types';

export function newArmy(): ArmyState {
  return { units: {}, queue: [], refill: {}, due: {} };
}

const st = (g: Game, k: string) => g.stats[k] ?? 0;

export function troop(g: Game, id: Id): Troop {
  return g.state.army.units[id] ?? { plain: 0, geared: 0 };
}

export function troopSize(g: Game, id: Id): number {
  const t = troop(g, id);
  return t.plain + t.geared;
}

export function unitDef(g: Game, id: Id): UnitDef | undefined {
  return g.content.combat.units.find((u) => u.id === id);
}

/** Plätze eines Militärgebäudes (Soldaten aller seiner Einheiten zusammen, Warteschlange eingerechnet). */
export function armyCap(g: Game, building: Id): number {
  return Math.floor(st(g, 'army.cap.' + building));
}

/** Belegte Plätze: Soldaten + bestellte. */
export function armyUsed(g: Game, building: Id): number {
  let n = 0;
  for (const u of g.content.combat.units) if (u.building === building) n += troopSize(g, u.id);
  for (const o of g.state.army.queue) if (unitDef(g, o.unit)?.building === building) n += o.n;
  return n;
}

/**
 * Runde 3, Phase 6: Soldaten entlassen (Platz frei für eine stärkere Einheit, z. B. Speerträger → Schwertkämpfer).
 * Einfache zuerst; bei ausgerüsteten kommt die Ausrüstung zurück ins Lager (soweit Platz). Nichts sonst wird erstattet.
 */
export function dismiss(g: Game, unit: Id, n = 1): number {
  const t = g.state.army.units[unit];
  const u = unitDef(g, unit);
  if (!t || !u || n <= 0) return 0;
  const plain = Math.min(t.plain, n);
  t.plain -= plain;
  const geared = Math.min(t.geared, n - plain);
  t.geared -= geared;
  if (geared && u.train) for (const [r, v] of Object.entries(u.train.gear)) g.gain(r, D(v * geared));
  if (plain + geared) {
    g.addStat('army.dismissed', D(plain + geared));
    g.markDirty();
  }
  return plain + geared;
}

/** Kosten eines Soldaten (einfach oder ausgerüstet). */
export function soldierCost(_g: Game, u: UnitDef, geared: boolean): Record<Id, Decimal> {
  const out: Record<Id, Decimal> = {};
  if (!u.train) return out;
  for (const [r, v] of Object.entries(u.train.cost)) out[r] = D(v);
  if (geared) for (const [r, v] of Object.entries(u.train.gear)) out[r] = (out[r] ?? D(0)).add(v);
  return out;
}

/** Ausbildungszeit eines Soldaten in Sekunden (Gebäude-Level machen schneller). */
export function trainSec(g: Game, u: UnitDef, geared: boolean): number {
  const base = (u.train?.sec ?? 30) * (geared ? g.balance.army.gearTime : 1) * (g.balance.army.trainMult ?? 1);
  return base / (1 + st(g, 'train%:' + u.building) + st(g, 'train%'));
}

export type TrainBlock = { kind: 'locked' } | { kind: 'cap'; cap: number } | { kind: 'res'; missing: Id[] } | null;

/** Warum `n` Soldaten gerade nicht bestellt werden können (null = geht). */
export function trainBlock(g: Game, unit: Id, geared: boolean, n = 1): TrainBlock {
  const u = unitDef(g, unit);
  if (!u?.train || !g.isBuilt(u.building) || (u.node && g.node(u.node).level < 1) || g.state.age < u.ring) return { kind: 'locked' };
  const cap = armyCap(g, u.building);
  if (armyUsed(g, u.building) + n > cap) return { kind: 'cap', cap };
  const cost = soldierCost(g, u, geared);
  const missing = Object.entries(cost).filter(([r, v]) => g.res(r).lt(v.mul(n))).map(([r]) => r);
  return missing.length ? { kind: 'res', missing } : null;
}

/** `n` Soldaten bestellen: Kosten sofort, Ausbildung der Reihe nach (je Gebäude ein Soldat gleichzeitig). */
export function train(g: Game, unit: Id, geared: boolean, n = 1): boolean {
  if (n < 1 || trainBlock(g, unit, geared, n)) return false;
  const u = unitDef(g, unit)!;
  for (const [r, v] of Object.entries(soldierCost(g, u, geared))) {
    const all = v.mul(n);
    g.spend(r, all);
    g.addStat('spent:' + r, all);
  }
  const q = g.state.army.queue;
  const last = q[q.length - 1];
  if (last && last.unit === unit && last.geared === geared) last.n += n;
  else q.push({ unit, geared, n, left: trainSec(g, u, geared) });
  g.markDirty();
  return true;
}

/** Auftrag abbrechen: die noch nicht ausgebildeten Soldaten werden voll erstattet. */
export function cancelOrder(g: Game, index: number): boolean {
  const o = g.state.army.queue[index];
  const u = o && unitDef(g, o.unit);
  if (!o || !u) return false;
  for (const [r, v] of Object.entries(soldierCost(g, u, o.geared))) g.gain(r, v.mul(o.n));
  g.state.army.queue.splice(index, 1);
  g.markDirty();
  return true;
}

export function setRefill(g: Game, unit: Id, mode: 'plain' | 'geared' | null) {
  const a = g.state.army;
  if (mode) a.refill[unit] = mode;
  else {
    delete a.refill[unit];
    delete a.due[unit];
  }
  g.markDirty();
}

/** Ausbildung voranbringen und Nachschub bestellen. Liefert true, wenn ein Soldat fertig wurde (neu berechnen). */
export function tickArmy(g: Game, dt: number): boolean {
  const a = g.state.army;
  let done = false;
  const busy = new Set<Id>();
  for (let i = 0; i < a.queue.length; i++) {
    const o = a.queue[i];
    const u = unitDef(g, o.unit);
    if (!u) {
      a.queue.splice(i--, 1);
      continue;
    }
    if (busy.has(u.building)) continue;
    busy.add(u.building);
    let left = dt;
    while (left > 0 && o.n > 0) {
      const step = Math.min(left, o.left);
      o.left -= step;
      left -= step;
      if (o.left > 1e-9) break;
      const t = (a.units[o.unit] ??= { plain: 0, geared: 0 });
      if (o.geared) t.geared++;
      else t.plain++;
      o.n--;
      g.addStat('trained', D(1));
      g.addStat('trained:' + o.unit, D(1));
      o.left = trainSec(g, u, o.geared);
      done = true;
    }
    if (o.n <= 0) a.queue.splice(i--, 1);
  }
  // Nachschub (alle `refillEvery` s): gefallene Soldaten nachbestellen, sobald bezahlbar und Platz ist
  const every = g.balance.army.refillEvery;
  if (Math.floor(g.state.time / every) !== Math.floor((g.state.time - dt) / every))
    for (const [unit, due] of Object.entries(a.due)) {
      const mode = a.refill[unit];
      if (!mode || due <= 0) continue;
      let n = due;
      while (n > 0 && trainBlock(g, unit, mode === 'geared', n)) n--;
      if (n > 0 && train(g, unit, mode === 'geared', n)) a.due[unit] = due - n;
    }
  if (done) g.markDirty();
  return done;
}

// ------------------------------------------------------------ Miliz

export function militiaDef(g: Game): MilitiaDef | undefined {
  return g.content.combat.militia;
}

/** Gesunde Bewohner in der Miliz (Arbeitsplatz der Miliz). */
export function militiaMembers(g: Game): Resident[] {
  const m = militiaDef(g);
  if (!m || !g.isBuilt(m.node) || g.load(m.node) <= 0) return [];
  return g.state.residents.list.filter((r) => r.at === m.node && !isWounded(g, r));
}

export interface MilitiaStats {
  count: number;
  /** Werte je Kopf (Durchschnitt über die Fähigkeit). */
  atk: number;
  def: number;
  hp: number;
  speed: number;
  dps: number;
  /** Durchschnittliche Leistung nach Bewohner-Level (×1 … ×1,7). */
  skill: number;
}

export function militiaStats(g: Game): MilitiaStats {
  const m = militiaDef(g);
  const members = militiaMembers(g);
  if (!m || !members.length) return { count: 0, atk: 0, def: 0, hp: 0, speed: 0, dps: 0, skill: 1 };
  const age = Math.pow(m.ageGrowth, Math.max(0, g.state.age - (m.ageFrom ?? 2)));
  const skill = members.reduce((s, r) => s + skillOf(g, r, m.job), 0) / members.length;
  const power = (1 + st(g, 'power%')) * (1 + st(g, 'army%'));
  const own = 1 + st(g, 'militia%');
  const atk = m.atk * age * skill * own * power * (1 + st(g, 'army.atk%'));
  const def = m.def * age * own * (1 + st(g, 'army.def%'));
  const hp = m.hp * age * skill * own * power;
  return { count: members.length, atk, def, hp, speed: m.speed, dps: atk * members.length, skill };
}

// ------------------------------------------------------------ Verluste nach dem Kampf

export interface ArmyLosses {
  dead: Record<Id, number>;
  saved: number;
  wounded: number;
  /** Namen der verwundeten Milizionäre (Wellen-Ergebnis). */
  woundedNames: string[];
}

/**
 * Verluste nach einer Welle: `lossFrac` = verlorener Anteil der Lebenspunkte der Armee.
 * Berufssoldaten sterben (× deathShare, ausgerüstete seltener, das Krankenhaus rettet einen Teil),
 * die Miliz wird verwundet (fällt aus wie verwundete Bewohner) und sammelt Kampferfahrung.
 */
export function applyLosses(g: Game, lossFrac: number, fought: boolean): ArmyLosses {
  const b = g.balance.army;
  const a = g.state.army;
  const out: ArmyLosses = { dead: {}, saved: 0, wounded: 0, woundedNames: [] };
  const save = Math.min(b.saveCap, st(g, 'army.save%'));
  const f = Math.max(0, Math.min(1, lossFrac));
  // Miliz: Kampferfahrung für alle, die dabei waren
  const m = militiaDef(g);
  const members = militiaMembers(g);
  if (m && fought) for (const r of members) gainXp(g, r, m.job, b.militiaXpPerWave);
  if (f <= 0) return out;
  for (const [id, t] of Object.entries(a.units)) {
    const lossP = t.plain * f * b.deathShare + (t.cp ?? 0);
    const lossG = t.geared * f * b.deathShare * b.gearDeath + (t.cg ?? 0);
    const killP = Math.min(t.plain, Math.floor(lossP));
    const killG = Math.min(t.geared, Math.floor(lossG));
    t.cp = lossP - Math.floor(lossP);
    t.cg = lossG - Math.floor(lossG);
    // Gerettete (Krankenhaus) bleiben im Trupp
    const savedP = Math.round(killP * save);
    const savedG = Math.round(killG * save);
    const dead = killP - savedP + killG - savedG;
    t.plain -= killP - savedP;
    t.geared -= killG - savedG;
    out.saved += savedP + savedG;
    if (dead > 0) {
      out.dead[id] = dead;
      g.addStat('army.dead', D(dead));
      if (a.refill[id]) a.due[id] = (a.due[id] ?? 0) + dead;
    }
  }
  if (members.length) {
    const w = members.length * f + (a.mcarry ?? 0);
    const n = Math.min(members.length, Math.floor(w));
    a.mcarry = w - Math.floor(w);
    if (n > 0) {
      const hurt = woundResidents(g, n, members);
      out.wounded = hurt.length;
      out.woundedNames = hurt.map((r) => r.name);
    }
  }
  const names = Object.entries(out.dead).map(([id, n]) => `${n} ${unitDef(g, id)?.name ?? id}`);
  if (names.length) g.log(`Gefallen: ${names.join(', ')}.${out.saved ? ` Das Krankenhaus rettet ${out.saved}.` : ''}`, 'warn');
  g.markDirty();
  return out;
}
