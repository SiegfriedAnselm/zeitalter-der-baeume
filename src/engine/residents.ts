// Gilden: Bewohner, Arbeitsplätze, Lernen durch Tun, Verwundung.
// Die Engine kennt keine Berufe oder Namen – sie kommen aus `content.professions` und `content.names`.
import type { Game } from './game';
import { D, type Decimal } from './num';
import { pick, rand } from './rng';
import type { Content, Id, NodeDef, Resident, ResidentsState } from './types';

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
  if (!def?.job || !st || st.level <= 0 || st.off) return 0;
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

/**
 * Runde 3, Phase 2.6: Bewohner-Marken je Epoche – die Bewohnerzahl, die der Aufstieg aus dieser Epoche verlangt
 * (Bedingung `residents` im Zeitalter n+1), sonst `balance.residents.marks`. Aufsteigend nach Epoche und Zahl.
 */
export function residentMarks(g: Game): Array<[number, number]> {
  const out = new Map<number, number>();
  for (const a of g.content.ages)
    for (const q of a.require ?? []) if (typeof q === 'object' && 'residents' in q) out.set(a.n - 1, q.residents);
  for (const [e, n] of Object.entries(g.balance.residents.marks)) if (!out.has(+e)) out.set(+e, n);
  const sorted = [...out.entries()].sort((a, b) => a[0] - b[0]);
  const res: Array<[number, number]> = [];
  for (const m of sorted) if (!res.length || m[1] > res[res.length - 1][1]) res.push(m);
  return res;
}

const refStores = new WeakMap<Content, Map<number, Game>>();

/**
 * Lagergrenzen einer Epoche als Bezug für die Bewohnerkosten: jedes Lager (Knoten mit Lager-Effekt oder Lager-%) bis
 * zu dieser Epoche auf der Stufe, die in der Epoche frei wird, Level `storeRefLevel`; Lager-Forschung der Epoche
 * erforscht; ohne Vermächtnis, Doktrinen und Wahlen. Einmal je Inhalt berechnet.
 */
export function epochStores(g: Game, epoch: number): Game {
  let m = refStores.get(g.content);
  if (!m) refStores.set(g.content, (m = new Map()));
  const hit = m.get(epoch);
  if (hit) return hit;
  const b = g.balance;
  const ref = new (g.constructor as new (c: Content) => Game)(g.content);
  ref.state.age = epoch;
  const isStore = (n: NodeDef) => n.effects.some((e) => e.type === 'storage' || (e.type === 'stat' && e.key.startsWith('storage%')));
  for (const n of g.content.nodes) {
    const cat = ref.catById.get(n.category);
    if ((n.stage ?? 1) > 1 || !cat || cat.realm === 'legacy' || !isStore(n) || ref.epochOf(n.id) > epoch) continue;
    // Runde 3, Phase 2.8: die höchste Stufe (eigener Knoten), die es in dieser Epoche schon gibt
    const stages = ref.stagesOf.get(n.id) ?? [n];
    const t = stages.filter((s) => ref.epochOf(s.id) <= epoch).length;
    ref.setStage(n.id, t, Math.min(b.residents.storeRefLevel, n.maxLevel ?? b.maxLevel));
  }
  for (const r of g.content.research) if (r.ring <= epoch) ref.state.research.done[r.id] = 1;
  ref.recompute();
  m.set(epoch, ref);
  return ref;
}

/**
 * Lagergrenze eines Guts in einer Epoche (Bezug für die Bewohnerkosten). Ein Sammel-Vorrat (Nahrung) zählt nur die
 * Rohsorten (`raw`), die bis zu dieser Epoche jemand herstellt – verarbeitete Sorten (Gebratenes Fleisch, Milch) machen
 * es leichter, sind aber keine Pflicht; Getreide füllt in der Urzeit kein Lager.
 */
export function epochCap(g: Game, epoch: number, res: Id): Decimal | null {
  const ref = epochStores(g, epoch);
  const sorts = ref.poolSorts.get(res);
  if (!sorts) return ref.cap(res);
  let sum = D(0);
  for (const s of sorts) {
    const cap = ref.cap(s.id);
    if (cap && s.raw && g.makersOf(s.id).some((n) => ref.epochOf(n.id) <= epoch)) sum = sum.add(cap.mul(s.nutrition ?? 1));
  }
  return sum;
}

/**
 * Platz, den ein Gut wirklich füllen kann: bei einem Sammel-Vorrat nur die Rohsorten, die schon jemand herstellt
 * (Bot: Ist das Lager das Ziel?). Sonst die normale Grenze.
 */
export function fillableCap(g: Game, res: Id): Decimal | null {
  const sorts = g.poolSorts.get(res);
  if (!sorts) return g.cap(res);
  let sum = D(0);
  for (const s of sorts) {
    const cap = g.cap(s.id);
    if (cap && s.raw && g.makersOf(s.id).some((n) => g.node(n.id).level > 0)) sum = sum.add(cap.mul(s.nutrition ?? 1));
  }
  return sum;
}

/** Epoche, in die der k-te Bewohner fällt (erste Epoche, deren Marke ≥ k; danach die letzte). */
export function residentEpoch(g: Game, k: number): number {
  const marks = residentMarks(g);
  return (marks.find(([, m]) => m >= k) ?? marks[marks.length - 1])[0];
}

/** Menge eines Guts für den k-ten Bewohner: ab `from` die Grundmenge, dann geometrisch auf die Marken der Epochen zu. */
function amountFor(g: Game, res: Id, base: number, from: number, anchor: Record<number, number>, k: number): number {
  const pts: Array<[number, number]> = [[from, base]];
  // Fehlt eine Epoche im Anker, gilt der Wert der vorigen (bzw. der ersten angegebenen)
  let share = anchor[Math.min(...Object.keys(anchor).map(Number))] ?? 0.85;
  for (const [e, m] of residentMarks(g)) {
    share = anchor[e] ?? share;
    if (m <= from) continue;
    const cap = epochCap(g, e, res);
    if (!cap || cap.lte(0)) continue;
    pts.push([m, Math.max(pts[pts.length - 1][1], share * cap.toNumber())]);
  }
  if (k <= pts[0][0]) return base;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [k0, v0] = pts[i];
    const [k1, v1] = pts[i + 1];
    if (k <= k1) return v0 * Math.pow(v1 / v0, (k - k0) / (k1 - k0));
  }
  return pts[pts.length - 1][1];
}

/**
 * Kosten des nächsten Bewohners. Der erste ist gratis, der zweite kostet `cost`; danach steigen alle Güter gleichmäßig
 * auf die Marken ihrer Epochen zu (Runde 3, Phase 2.6). Zusatzgüter ab ihrer Schwelle, `made` erst nach dem ersten Stück.
 */
export function residentCost(g: Game): Record<Id, Decimal> {
  const n = g.state.residents.list.length;
  if (n === 0) return {};
  return residentCostAt(g, n + 1);
}

/** Kosten des k-ten Bewohners (k ≥ 2), ohne die `made`-Prüfung für Tests und Anzeigen schon mit Stoff. */
export function residentCostAt(g: Game, k: number, ignoreMade = false): Record<Id, Decimal> {
  const b = g.balance.residents;
  const f = g.costFactor();
  const out: Record<Id, Decimal> = {};
  for (const [r, v] of Object.entries(b.cost)) out[r] = D(amountFor(g, r, v, 2, b.anchor, k) * f).ceil();
  for (const x of b.extraCost) {
    if (k < x.from) continue;
    for (const [r, v] of Object.entries(x.cost))
      if (ignoreMade || !x.made || g.stat('made:' + r).gt(0)) out[r] = D(amountFor(g, r, v, x.from, x.anchor ?? b.anchor, k) * f).ceil();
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
    if (!def.job || !(g.state.nodes[def.id]?.level > 0) || g.load(def.id) <= 0) continue;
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
    if (!def?.job || !st || st.level <= 0 || st.off) continue;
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
    if (!def.job || !(g.state.nodes[def.id]?.level > 0)) continue;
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
