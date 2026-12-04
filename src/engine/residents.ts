// Gilden: Bewohner, Arbeitsplätze, Lernen durch Tun, Verwundung.
// Die Engine kennt keine Berufe oder Namen – sie kommen aus `content.professions` und `content.names`.
import type { Game } from './game';
import { D, type Decimal } from './num';
import { pick, rand } from './rng';
import type { Content, Id, Resident, ResidentsState } from './types';

/** Neuer Bewohner mit zufälligem Namen und Geschlecht (über den gespeicherten Zufallsgenerator). */
export function newResident(rs: ResidentsState, content: Content): Resident {
  const female = rand(rs) < 0.5;
  const pool = female ? content.names.female : content.names.male;
  const taken = new Set(rs.list.map((r) => r.name));
  let name = pick(rs, pool);
  for (let i = 0; i < 6 && taken.has(name); i++) name = pick(rs, pool);
  if (taken.has(name)) name = `${name} ${romanSuffix(rs.list.filter((r) => r.name.startsWith(name)).length + 1)}`;
  const r: Resident = { id: rs.nextId++, name, female, at: null, xp: {} };
  return r;
}

function romanSuffix(n: number): string {
  return ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] ?? String(n);
}

/** Bewohner-Zustand eines neuen Spiels: ein Bewohner, gratis, noch ohne Arbeitsplatz. */
export function newResidents(content: Content, seed = content.balance.residents.seed): ResidentsState {
  const rs: ResidentsState = { list: [], nextId: 1, rng: seed | 0, auto: true };
  rs.list.push(newResident(rs, content));
  return rs;
}

/** Fähigkeit eines Bewohners in einem Beruf (1 = Anfänger), abnehmende Lernkurve. */
export function skillOf(g: Game, r: Resident, job: Id): number {
  const b = g.balance.residents;
  const min = r.xp[job] ?? 0;
  return 1 + b.skillMax * (1 - Math.pow(0.5, min / b.skillHalfMin));
}

/** Bester Fähigkeitsanteil (0..1) eines Bewohners in einem Beruf ('*' = in irgendeinem Beruf) – für Hürden. */
export function bestSkillShare(g: Game, job: Id): number {
  let best = 0;
  for (const r of g.state.residents.list) {
    const jobs = job === '*' ? Object.keys(r.xp) : [job];
    for (const j of jobs) best = Math.max(best, skillShare(g, r, j));
  }
  return best;
}

/** Anteil der möglichen Fähigkeit (0..1) – für Fähigkeitsbalken. */
export function skillShare(g: Game, r: Resident, job: Id): number {
  return (skillOf(g, r, job) - 1) / g.balance.residents.skillMax;
}

export function isWounded(g: Game, r: Resident): boolean {
  return r.woundedUntil !== undefined && r.woundedUntil > g.state.time;
}

/** Arbeitsplätze eines Kettenglieds (0 ohne Beruf oder solange nicht gebaut). */
export function slotsOf(g: Game, id: Id): number {
  const def = g.nodeById.get(id);
  const st = g.state.nodes[id];
  if (!def?.job || !st || st.level <= 0) return 0;
  if (def.slotsPerLevel) return def.slotsPerLevel * st.level * st.tier;
  return st.tier * g.balance.residents.slotsPerTier;
}

/** Alle Bewohner mit diesem Arbeitsplatz (auch verwundete – ihr Platz bleibt reserviert). */
export function assignedTo(g: Game, id: Id): Resident[] {
  return g.state.residents.list.filter((r) => r.at === id);
}

export interface WorkInfo {
  slots: number;
  /** Arbeitende Bewohner (nicht verwundet). */
  working: Resident[];
  /** Beruf-Multiplikator aus der Gilde (Level und Talente), z. B. 1,45. */
  jobMult: number;
  /** Durchschnittliche Fähigkeit der Arbeitenden. */
  avgSkill: number;
  /** Gesamtfaktor auf die Grundrate. */
  factor: number;
}

/**
 * Leistung eines Kettenglieds: Jeder besetzte Platz leistet Beruf × Fähigkeit des Bewohners, jeder leere Platz
 * nur `unstaffed`. Rechnung wie im Design: Grundrate × Beruf × Bewohner (bei einem Platz genau das Produkt).
 */
export function workInfo(g: Game, id: Id): WorkInfo {
  const def = g.nodeById.get(id);
  const slots = slotsOf(g, id);
  if (!def?.job || slots === 0) return { slots, working: [], jobMult: 1, avgSkill: 1, factor: 1 };
  const working = assignedTo(g, id).filter((r) => !isWounded(g, r)).slice(0, slots);
  const jobMult = 1 + (g.stats['job%:' + def.job] ?? 0);
  const avgSkill = working.length ? working.reduce((s, r) => s + skillOf(g, r, def.job!), 0) / working.length : 1;
  const u = g.balance.residents.unstaffedJobs?.[def.job] ?? g.balance.residents.unstaffed;
  const factor = (working.length * jobMult * avgSkill + (slots - working.length) * u) / slots;
  return { slots, working, jobMult, avgSkill, factor };
}

/** Bewohnerplätze: Grundwert + Wohnhaus. */
export function residentCap(g: Game): number {
  return g.balance.residents.baseCap + Math.floor(g.stats['residents.cap'] ?? 0);
}

/** Kosten des nächsten Bewohners. Der erste ist gratis; Zusatzkosten (z. B. Stoff), sobald es den Rohstoff gibt. */
export function residentCost(g: Game): Record<Id, Decimal> {
  const b = g.balance.residents;
  const n = g.state.residents.list.length;
  if (n === 0) return {};
  const f = Math.pow(b.costGrowth, n - 1) * g.costFactor();
  const out: Record<Id, Decimal> = {};
  for (const [r, v] of Object.entries(b.cost)) out[r] = D(v * f).ceil();
  for (const x of b.extraCost) {
    if (n + 1 < x.from) continue;
    const fx = x.growth !== undefined ? Math.pow(x.growth, n + 1 - x.from) * g.costFactor() : f;
    for (const [r, v] of Object.entries(x.cost)) if (!x.made || g.stat('made:' + r).gt(0)) out[r] = D(v * fx).ceil();
  }
  return out;
}

export type ResidentBlock = { kind: 'cap' } | { kind: 'res'; missing: Id[] } | null;

export function residentBlock(g: Game): ResidentBlock {
  if (g.state.residents.list.length >= residentCap(g)) return { kind: 'cap' };
  const missing = Object.entries(residentCost(g))
    .filter(([r, v]) => g.res(r).lt(v))
    .map(([r]) => r);
  return missing.length ? { kind: 'res', missing } : null;
}

export function buyResident(g: Game): Resident | null {
  if (residentBlock(g)) return null;
  for (const [r, v] of Object.entries(residentCost(g))) {
    g.spend(r, v);
    g.addStat('spent:' + r, v);
  }
  const rs = g.state.residents;
  const r = newResident(rs, g.content);
  rs.list.push(r);
  g.addStat('residents.bought', D(1));
  g.log(`${r.name} zieht ins Dorf.`, 'level');
  g.events.push({ type: 'resident', id: r.id });
  if (rs.auto) autoAssign(g);
  g.markDirty();
  return r;
}

/**
 * Bewohner einem Kettenglied zuweisen (null = ohne Arbeit). Scheitert, wenn dort kein Platz frei ist.
 * `byPlayer`: vom Spieler eingeteilt – die Automatik versetzt ihn danach nicht mehr.
 */
export function assign(g: Game, rid: number, id: Id | null, byPlayer = true): boolean {
  const r = g.state.residents.list.find((x) => x.id === rid);
  if (!r) return false;
  if (id !== null) {
    if (r.at === id) return true;
    if (assignedTo(g, id).length >= slotsOf(g, id)) return false;
  }
  r.at = id;
  if (byPlayer) r.fixed = id !== null;
  g.markDirty();
  return true;
}

/** Freie Plätze aller gebauten, laufenden Glieder (Inhaltsreihenfolge). */
export function openSlots(g: Game): Id[] {
  const out: Id[] = [];
  for (const def of g.content.nodes) {
    if (!def.job || g.load(def.id) <= 0) continue;
    const free = slotsOf(g, def.id) - assignedTo(g, def.id).length;
    for (let i = 0; i < free; i++) out.push(def.id);
  }
  return out;
}

/**
 * Automatik (Komfort, abschaltbar):
 * 0. Bewohner auf pausierten Gliedern (Auslastung 0 %) werden frei – dort lernen und leisten sie nichts.
 *    Vom Spieler eingeteilte (`fixed`) bleiben.
 * 1. Freie, gesunde Bewohner auf leere Plätze setzen – wer im Beruf am meisten kann, zuerst.
 * 2. Bleibt ein Platz leer, wandert ein Bewohner vom Lieferanten zu dem Glied, das dessen Produkt verarbeitet,
 *    solange der Lieferant Überschuss hat (z. B. Förster → Holzfäller: der Wald wächst auch ohne ihn halb so schnell).
 *    Vom Spieler eingeteilte Bewohner (`fixed`) bleiben, wo sie sind.
 */
export function autoAssign(g: Game): number {
  let moved = 0;
  for (const r of g.state.residents.list) {
    if (r.at === null || r.fixed || g.load(r.at) > 0) continue;
    r.at = null;
    moved++;
  }
  for (const id of openSlots(g)) {
    const def = g.nodeById.get(id)!;
    const job = def.job!;
    const idle = g.state.residents.list.filter((r) => r.at === null && !isWounded(g, r));
    if (idle.length) {
      idle.sort((a, b) => (b.xp[job] ?? 0) - (a.xp[job] ?? 0) || a.id - b.id);
      idle[0].at = id;
      moved++;
      continue;
    }
    const ins = new Set<Id>();
    for (const e of def.effects) if (e.type === 'convert') Object.keys(e.input).forEach((r) => ins.add(r));
    const donor = g.state.residents.list.find((r) => {
      if (r.fixed || r.at === null || r.at === id || isWounded(g, r)) return false;
      const from = g.nodeById.get(r.at);
      if (!from) return false;
      const feeds = from.effects.some((e) => (e.type === 'produce' && ins.has(e.res)) || (e.type === 'convert' && Object.keys(e.output).some((o) => ins.has(o))));
      if (!feeds) return false;
      // Lieferant hat Überschuss: sein Produkt wächst noch oder liegt am Lagerlimit
      return [...ins].some((res) => (g.net[res] ?? 0) > 0 || (g.cap(res) && g.res(res).gte(g.cap(res)!.mul(0.9))));
    });
    if (donor) {
      donor.at = id;
      moved++;
    }
  }
  if (moved) g.markDirty();
  return moved;
}

/** Lernen durch Tun und Heilung. Liefert true, wenn sich die Leistung ändert (neu berechnen). */
export function tickResidents(g: Game, dt: number): boolean {
  let changed = false;
  const t = g.state.time;
  for (const r of g.state.residents.list) {
    if (r.woundedUntil !== undefined && r.woundedUntil <= t) {
      delete r.woundedUntil;
      g.log(`${r.name} ist wieder gesund.`, 'info');
      changed = true;
      continue;
    }
    if (r.at === null || r.woundedUntil !== undefined) continue;
    const def = g.nodeById.get(r.at);
    const st = g.state.nodes[r.at];
    if (!def?.job || !st || st.level <= 0) continue;
    const load = g.load(r.at);
    if (load <= 0) continue;
    const base = g.content.professions.find((p) => p.id === def.job)?.learn ?? 1;
    const learn = base * (1 + (g.stats['learn%:' + def.job] ?? 0) + (g.stats['learn%:*'] ?? 0));
    r.xp[def.job] = (r.xp[def.job] ?? 0) + (dt / 60) * load * learn;
  }
  return changed;
}

/** Verwundet `n` zufällige gesunde Bewohner (aus `pool`, sonst aus allen). Dauer: woundSec / (1 + Heilung). */
export function woundResidents(g: Game, n: number, pool?: Resident[]): Resident[] {
  const b = g.balance.residents;
  const rs = g.state.residents;
  const healthy = (pool ?? rs.list).filter((r) => !isWounded(g, r));
  const out: Resident[] = [];
  const dur = b.woundSec / (1 + (g.stats['heal%'] ?? 0));
  for (let i = 0; i < n && healthy.length; i++) {
    const r = healthy.splice(Math.floor(rand(rs) * healthy.length), 1)[0];
    r.woundedUntil = g.state.time + dur;
    out.push(r);
  }
  if (out.length) {
    g.log(`${out.map((r) => r.name).join(', ')} ${out.length === 1 ? 'ist' : 'sind'} verwundet und ${out.length === 1 ? 'fällt' : 'fallen'} eine Weile aus.`, 'warn');
    g.markDirty();
  }
  return out;
}

/** Name des Berufs passend zum Geschlecht. */
export function jobName(content: Content, job: Id, female: boolean): string {
  const p = content.professions.find((x) => x.id === job);
  return p ? (female ? p.female : p.name) : job;
}

/** Neuer Startwert für einen weiteren Durchgang (Prestige), abgeleitet vom alten Zustand. */
export function rngSeedFrom(rng: number, run: number): number {
  return (Math.imul(rng ^ (run * 0x9e3779b9), 0x85ebca6b) ^ 0x27d4eb2f) | 0;
}

/**
 * Alle leeren Arbeitsplätze gebauter Glieder mit neuen Bewohnern besetzen (ohne Kosten, ohne Platzgrenze).
 * Für Tests und Werkzeuge (z. B. Bildschirmfotos), nicht fürs Spiel.
 */
export function fillWorkplaces(g: Game): number {
  const rs = g.state.residents;
  let n = 0;
  for (const def of g.content.nodes) {
    const free = slotsOf(g, def.id) - assignedTo(g, def.id).length;
    for (let i = 0; i < free; i++) {
      const idle = rs.list.find((r) => r.at === null && !isWounded(g, r));
      const r = idle ?? newResident(rs, g.content);
      if (!idle) rs.list.push(r);
      r.at = def.id;
      n++;
    }
  }
  g.markDirty();
  g.recompute();
  return n;
}
