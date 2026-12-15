// Gilden: Bewohner, Arbeitsplätze, Lernen durch Tun, Verwundung.
// Die Engine kennt keine Berufe oder Namen – sie kommen aus `content.professions` und `content.names`.
import type { Game } from './game';
import { D, type Decimal } from './num';
import { pick, rand } from './rng';
import type { Content, Id, NodeDef, ProfessionDef, Resident, ResidentsState } from './types';

/** Neuer Bewohner mit zufälligem Namen und Geschlecht (über den gespeicherten Zufallsgenerator). */
export function newResident(rs: ResidentsState, content: Content): Resident {
  const female = rand(rs) < 0.5;
  const pool = female ? content.names.female : content.names.male;
  const taken = new Set(rs.list.map((r) => r.name));
  let name = pick(rs, pool);
  for (let i = 0; i < 6 && taken.has(name); i++) name = pick(rs, pool);
  if (taken.has(name)) name = `${name} ${romanSuffix(rs.list.filter((r) => r.name.startsWith(name)).length + 1)}`;
  // Runde 3, Phase 3: Herkunft Wurzel – Einstieg als Jäger, Sammler oder Holzfäller (kein Quereinstieg)
  const r: Resident = { id: rs.nextId++, name, female, at: null, xp: {}, career: [], origin: 'root' };
  return r;
}

function romanSuffix(n: number): string {
  return ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] ?? String(n);
}

/** Bewohner-Zustand eines neuen Spiels: ein Bewohner, gratis, noch ohne Arbeitsplatz. */
export function newResidents(content: Content, seed = content.balance.residents.seed): ResidentsState {
  const rs: ResidentsState = { list: [], nextId: 1, rng: seed | 0, auto: true, capBuys: { n: 0, caps: {} } };
  rs.list.push(newResident(rs, content));
  return rs;
}

const profMaps = new WeakMap<Content, Map<Id, ProfessionDef>>();
/** Beruf nach Kennung (zwischengespeichert je Inhalt). */
export function profession(content: Content, id: Id): ProfessionDef | undefined {
  let m = profMaps.get(content);
  if (!m) profMaps.set(content, (m = new Map(content.professions.map((p) => [p.id, p]))));
  return m.get(id);
}

/** Runde 3, Phase 3: Hauptberuf (letzter Eintrag der Laufbahn) oder undefined, solange noch nicht festgelegt. */
export function mainJob(r: Resident): Id | undefined {
  const c = r.career;
  return c && c.length ? c[c.length - 1].job : undefined;
}

/** Level aus Arbeitsminuten (ohne Grenzen): 1 … 5. */
export function xpLevel(g: Game, minutes: number): number {
  const t = g.balance.residents.levelMin;
  let l = 1;
  for (const m of t) if (minutes >= m - 1e-9) l++;
  return Math.min(l, t.length + 1);
}

/**
 * Höchstes Level, das ein Bewohner in einem Beruf erreichen kann (SPIELDESIGN 9.2):
 * - Berufe außerhalb des Baums (Miliz) und Berufe der eigenen Laufbahn: 5.
 * - Startberufe (Wurzel): 5, solange noch kein Hauptberuf feststeht, danach `sideCap` (3).
 * - Alle anderen Berufe (kein Quereinstieg): `outsideCap` (1, Hilfskraft) – erst die Beförderung öffnet sie.
 */
export function jobCap(g: Game, r: Resident, job: Id): number {
  const b = g.balance.residents;
  const max = b.levelMin.length + 1;
  const p = profession(g.content, job);
  if (!p || p.epoch === undefined) return max;
  if (r.career?.some((c) => c.job === job)) return max;
  if (p.root) return mainJob(r) ? b.sideCap : max;
  return b.outsideCap;
}

/** Bewohner-Level (1–5) in einem Beruf, mit den Grenzen aus `jobCap`. */
export function jobLevel(g: Game, r: Resident, job: Id): number {
  return Math.min(xpLevel(g, r.xp[job] ?? 0), jobCap(g, r, job));
}

/** Fortschritt im aktuellen Level (0..1); an der Grenze oder auf Level 5: 1. */
export function levelProgress(g: Game, r: Resident, job: Id): number {
  const t = g.balance.residents.levelMin;
  const lvl = jobLevel(g, r, job);
  if (lvl >= jobCap(g, r, job) || lvl > t.length) return 1;
  const lo = lvl === 1 ? 0 : t[lvl - 2];
  const hi = t[lvl - 1];
  return Math.max(0, Math.min(1, ((r.xp[job] ?? 0) - lo) / (hi - lo)));
}

/** Leistung eines Bewohners in einem Beruf (×1 auf Level 1 … ×1,7 auf Level 5). */
export function skillOf(g: Game, r: Resident, job: Id): number {
  const m = g.balance.residents.levelMult;
  return m[Math.min(m.length, jobLevel(g, r, job)) - 1];
}

/** Bestes Level (1–5) eines Bewohners in einem Beruf ('*' = in irgendeinem Beruf) – für Bedingungen. */
export function bestJobLevel(g: Game, job: Id): number {
  let best = 0;
  for (const r of g.state.residents.list) {
    const jobs = job === '*' ? Object.keys(r.xp) : [job];
    for (const j of jobs) best = Math.max(best, jobLevel(g, r, j));
  }
  return best;
}

/** Bewohner mit Hauptberuf (Level 4 in einer Tätigkeit). */
export function mainJobCount(g: Game): number {
  return g.state.residents.list.filter((r) => mainJob(r)).length;
}

/** Anteil am Weg zu Level 5 (0..1) – für Balken: Level 1 = 0, Level 5 = 1. */
export function skillShare(g: Game, r: Resident, job: Id): number {
  const lvl = jobLevel(g, r, job);
  const max = g.balance.residents.levelMin.length + 1;
  return Math.min(1, (lvl - 1 + (lvl >= max ? 0 : levelProgress(g, r, job) * (lvl < jobCap(g, r, job) ? 1 : 0))) / (max - 1));
}

/** Gibt es für diesen Beruf schon eine Tätigkeit (ein sichtbares Glied mit diesem Beruf)? */
export function hasWorkplace(g: Game, job: Id): boolean {
  return g.content.nodes.some((n) => n.job === job && g.isVisible(n.id));
}

/**
 * Runde 3, Phase 3: Berufe, zu denen ein Bewohner jetzt befördert werden kann. Voraussetzung: Level 4 in einem
 * Vorberuf aus der eigenen Laufbahn, von dem aus er noch nicht befördert wurde (jede Verzweigung ist eine Wahl),
 * die Epoche des Berufs ist erreicht und es gibt dafür schon eine Tätigkeit.
 */
export function promotionsFor(g: Game, r: Resident): Array<{ job: Id; from: Id }> {
  const out: Array<{ job: Id; from: Id }> = [];
  const career = r.career ?? [];
  const used = new Set(career.map((c) => c.from).filter(Boolean));
  for (const c of career) {
    if (used.has(c.job) || jobLevel(g, r, c.job) < g.balance.residents.mainLevel) continue;
    for (const p of g.content.professions) {
      if (!p.from?.includes(c.job) || career.some((x) => x.job === p.id)) continue;
      if ((p.epoch ?? 99) > g.state.age || !hasWorkplace(g, p.id)) continue;
      out.push({ job: p.id, from: c.job });
    }
  }
  return out;
}

/** Bewohner befördern: Der neue Beruf wird Hauptberuf (Level 1). Liefert false, wenn es nicht erlaubt ist. */
export function promote(g: Game, rid: number, job: Id): boolean {
  const r = g.state.residents.list.find((x) => x.id === rid);
  if (!r) return false;
  const opt = promotionsFor(g, r).find((o) => o.job === job);
  if (!opt) return false;
  (r.career ??= []).push({ job, from: opt.from, t: g.state.time });
  g.addStat('promotions', D(1));
  const name = jobName(g.content, job, r.female);
  g.log(`${r.name} wird ${name} (aus ${jobName(g.content, opt.from, r.female)}).`, 'level');
  g.events.push({ type: 'promotion', id: r.id, job, from: opt.from });
  g.markDirty();
  return true;
}

export function isWounded(g: Game, r: Resident): boolean {
  return r.woundedUntil !== undefined && r.woundedUntil > g.state.time;
}

/** Runde 3, Phase 6.2: Bewohner, die gerade befördert werden können (für das Zeichen oben und „nächster Kandidat“). */
export function promotable(g: Game): Resident[] {
  // Runde 3, Phase 6.3: dazu Milizionäre, die einen Rang aufsteigen können
  return g.state.residents.list.filter((r) => promotionsFor(g, r).length > 0 || canRankUp(g, r));
}

// ------------------------------------------------------------ Miliz-Ränge (Runde 3, Phase 6.3)

function ranks(g: Game) {
  return g.balance.army.militiaRanks ?? [];
}

/** Miliz-Rang eines Bewohners (0 = Anfangsrang). */
export function militiaRank(g: Game, r: Resident): number {
  return Math.min(r.mrank ?? 0, Math.max(0, ranks(g).length - 1));
}

/** Name eines Miliz-Rangs (passend zum Geschlecht). */
export function rankName(g: Game, rank: number, female: boolean): string {
  const k = ranks(g)[rank];
  return k ? (female ? k.female : k.name) : '';
}

/** Kampfbonus des Rangs (z. B. 0,1 = +10 % Angriff und Leben). */
export function rankBonus(g: Game, r: Resident): number {
  return ranks(g)[militiaRank(g, r)]?.bonus ?? 0;
}

/** Nächster Rang mit Bedingung, oder undefined auf dem höchsten Rang. */
export function nextRank(g: Game, r: Resident) {
  const i = militiaRank(g, r) + 1;
  const k = ranks(g)[i];
  return k ? { rank: i, ...k } : undefined;
}

/** Kann der Bewohner einen Miliz-Rang aufsteigen (genug Wellen mitgekämpft)? Kosten prüft `rankUp`. */
export function canRankUp(g: Game, r: Resident): boolean {
  const k = nextRank(g, r);
  return !!k && (r.battles ?? 0) >= k.battles;
}

/** Fehlende Güter für den nächsten Rang (leer = bezahlbar). */
export function rankUpMissing(g: Game, r: Resident): Id[] {
  const k = nextRank(g, r);
  return Object.entries(k?.cost ?? {}).filter(([res, v]) => g.res(res).lt(v)).map(([res]) => res);
}

/** Milizionär befördern: kostet die Güter des Rangs. Liefert false, wenn es (noch) nicht geht. */
export function rankUp(g: Game, rid: number): boolean {
  const r = g.state.residents.list.find((x) => x.id === rid);
  if (!r || !canRankUp(g, r) || rankUpMissing(g, r).length) return false;
  const k = nextRank(g, r)!;
  for (const [res, v] of Object.entries(k.cost ?? {})) {
    g.spend(res, D(v));
    g.addStat('spent:' + res, D(v));
  }
  r.mrank = k.rank;
  g.addStat('militia.ranks', D(1));
  g.log(`${r.name} ist jetzt ${r.female ? k.female : k.name} der Bürgerwehr.`, 'level');
  g.events.push({ type: 'rank', id: r.id, rank: k.rank, ready: false });
  g.markDirty();
  return true;
}

/** Runde 3, Phase 6.2: Verwundete mit Restzeit bis zur Genesung (s), kürzeste zuerst; optional nur an einem Arbeitsplatz. */
export function woundedList(g: Game, at?: Id): Array<{ r: Resident; left: number }> {
  return g.state.residents.list
    .filter((r) => isWounded(g, r) && (at === undefined || r.at === at))
    .map((r) => ({ r, left: r.woundedUntil! - g.state.time }))
    .sort((a, b) => a.left - b.left);
}

/** Arbeitsplätze eines Kettenglieds (0 ohne Beruf oder solange nicht gebaut). */
export function slotsOf(g: Game, id: Id): number {
  const def = g.nodeById.get(id);
  const st = g.state.nodes[id];
  if (!def?.job || !st || st.level <= 0 || st.off) return 0;
  if (def.slotsPerLevel) return def.slotsPerLevel * st.level * st.tier;
  // Runde 3, Phase 3.6: Plätze je erreichter Epoche (Bauarbeiter im Rathaus)
  if (def.slotsByAge) return def.slotsByAge[Math.min(g.state.age, def.slotsByAge.length) - 1] ?? 0;
  // Runde 3, Phase 3: Teamjob – je Platz Hauptkraft und Gehilfe
  // Runde 3, Phase 10: `teamPairs` Teamjob-Plätze je Stufe (z. B. zwei Zweimann-Sägen)
  return st.tier * g.balance.residents.slotsPerTier * (def.team ? 2 * (def.teamPairs ?? 1) : 1);
}

/**
 * Runde 3, Phase 10 (Meilenstein 5 → 6): voll besetzte Teamjob-Plätze – je Paar aus zwei arbeitenden Bewohnern
 * (Hauptkraft und Gehilfe) an einem laufenden Teamjob-Gebäude ein Platz.
 */
export function teamsAtWork(g: Game): number {
  let n = 0;
  for (const def of g.content.nodes) {
    if (!def.team || !g.isActive(def.id) || g.load(def.id) <= 0) continue;
    const slots = slotsOf(g, def.id);
    const working = assignedTo(g, def.id).filter((r) => !isWounded(g, r)).length;
    n += Math.floor(Math.min(slots, working) / 2);
  }
  return n;
}

/** Alle Bewohner mit diesem Arbeitsplatz (auch verwundete – ihr Platz bleibt reserviert). */
export function assignedTo(g: Game, id: Id): Resident[] {
  return g.state.residents.list.filter((r) => r.at === id);
}

/** Leistung eines leeren Platzes in diesem Glied (0..1). */
export function emptyRate(g: Game, id: Id): number {
  const def = g.nodeById.get(id);
  const b = g.balance.residents;
  return b.unstaffedNodes?.[def?.base ?? id] ?? b.unstaffed;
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
  if (def.team) {
    // Runde 3, Phase 3 (SPIELDESIGN 9.2): Teamjob – je Paar (Hauptkraft + Gehilfe) Tempo nach dem Durchschnitt beider
    // Level; einer allein arbeitet nicht (0 %), leere Plätze auch nicht.
    const pairs = Math.floor(working.length / 2);
    const used = working.slice(0, pairs * 2);
    const avg = used.length ? used.reduce((s, r) => s + skillOf(g, r, def.job!), 0) / used.length : 1;
    return { slots, working, jobMult, avgSkill: avg, factor: (pairs * jobMult * avg) / (slots / 2) };
  }
  const u = emptyRate(g, id);
  const factor = (working.length * jobMult * avgSkill + (slots - working.length) * u) / slots;
  return { slots, working, jobMult, avgSkill, factor };
}

/** Bewohnerplätze: Grundwert + Wohnhaus. */
export function residentCap(g: Game): number {
  return g.balance.residents.baseCap + Math.floor(g.stats['residents.cap'] ?? 0);
}

/**
 * Runde 3, Phase 2.6: Bewohner-Marken je Epoche – die Bewohnerzahl, die der Aufstieg aus dieser Epoche verlangt
 * (Runde 3, Phase 4: Anker `residents` im Zeitalter n+1, keine Bedingung mehr), sonst `balance.residents.marks`. Aufsteigend nach Epoche und Zahl.
 */
export function residentMarks(g: Game): Array<[number, number]> {
  const out = new Map<number, number>();
  for (const a of g.content.ages) if (a.residents) out.set(a.n - 1, a.residents);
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
    ref.setStage(n.id, Math.max(1, t - b.residents.storeRefStageLag), Math.min(b.residents.storeRefLevel, n.maxLevel ?? b.maxLevel));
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
  // Runde 3, Phase 3: Das Wohnhaus hat keine Obergrenze mehr – jenseits der letzten Marke wachsen die Kosten im Tempo
  // des letzten Abschnitts weiter (sonst würden weitere Bewohner nie teurer)
  // (letzter Abschnitt mit echtem Anstieg – in Epoche 10 gibt es keine neuen Lager, dort ist er flach)
  for (let i = pts.length - 1; i >= 1; i--) {
    const [k0, v0] = pts[i - 1];
    const [k1, v1] = pts[i];
    if (v1 > v0 * 1.0001) return pts[pts.length - 1][1] * Math.pow(v1 / v0, (k - pts[pts.length - 1][0]) / (k1 - k0));
  }
  return pts[pts.length - 1][1];
}

/**
 * Kosten des nächsten Bewohners. Der erste ist gratis, der zweite kostet `cost`; danach steigen alle Güter gleichmäßig
 * auf die Marken ihrer Epochen zu (Runde 3, Phase 2.6). Zusatzgüter ab ihrer Schwelle, `made` erst nach dem ersten Stück.
 */
export function residentCost(g: Game): Record<Id, Decimal> {
  return residentPrice(g).cost;
}

/**
 * Preis des nächsten Bewohners und die Güter, die auf dem Höchstpreis stehen (Hotfix 0.9.9: nie mehr als `capShare`
 * des Lagers, das man jetzt füllen kann – der nächste Bewohner ist immer erreichbar).
 */
export function residentPrice(g: Game): { cost: Record<Id, Decimal>; capped: Id[] } {
  const n = g.state.residents.list.length;
  if (n === 0) return { cost: {}, capped: [] };
  const cost = residentCostAt(g, n + 1);
  const capped: Id[] = [];
  const share = g.balance.residents.capShare;
  for (const [r, v] of Object.entries(cost)) {
    const cap = fillableCap(g, r);
    if (!cap || cap.lte(0)) continue;
    const max = cap.mul(share).ceil();
    if (v.gte(max)) {
      cost[r] = max;
      capped.push(r);
    }
  }
  return { cost, capped };
}

/**
 * Lager-Knoten, die die Grenze eines Guts heben (Sammel-Vorrat: die Lagergruppe seiner Sorten), nur sichtbare und nicht
 * ausgereizte – für die Höchstpreis-Sperre (Hinweis, Bot).
 */
export function storeNodesFor(g: Game, res: Id): NodeDef[] {
  const grp = g.resById.get(res)?.storage ?? g.content.resources.find((x) => x.pool === res && x.storage)?.storage;
  if (!grp) return [];
  return g.content.nodes.filter(
    (n) => g.isVisible(n.id) && g.buyInfo(n.id).block?.kind !== 'max' && n.effects.some((e) => (e.type === 'storage' && e.group === grp) || (e.type === 'stat' && e.key === 'storage%:' + grp)),
  );
}

/** 0.9.10: Wurde seit dem ersten Höchstpreis-Kauf eines der damals gedeckelten Lager größer? */
function capGrown(g: Game): boolean {
  const caps = g.state.residents.capBuys.caps;
  return Object.entries(caps).some(([r, c]) => (fillableCap(g, r)?.toNumber() ?? 0) > c);
}

/**
 * 0.9.10: Höchstpreis-Sperre – nach `capBuys` Bewohnern zum Höchstpreis ohne Lagerausbau die gedeckelten Güter, deren
 * Lager wachsen muss; sonst null.
 */
export function residentStoreBlock(g: Game): Id[] | null {
  const cb = g.state.residents.capBuys;
  if (cb.n < g.balance.residents.capBuys || capGrown(g)) return null;
  const { capped } = residentPrice(g);
  if (!capped.length) return null;
  // Nur Güter, deren Lager man jetzt ausbauen kann – ohne sichtbares Lager (Forschung fehlt) gibt es keine Sperre,
  // sonst säße das Dorf fest
  const res = Object.keys(cb.caps).filter((r) => storeNodesFor(g, r).length > 0);
  return res.length ? res : null;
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

export type ResidentBlock = { kind: 'cap' } | { kind: 'store'; res: Id[] } | { kind: 'res'; missing: Id[] } | null;

export function residentBlock(g: Game): ResidentBlock {
  if (g.state.residents.list.length >= residentCap(g)) return { kind: 'cap' };
  const store = residentStoreBlock(g);
  if (store) return { kind: 'store', res: store };
  const missing = Object.entries(residentCost(g))
    .filter(([r, v]) => g.res(r).lt(v))
    .map(([r]) => r);
  return missing.length ? { kind: 'res', missing } : null;
}

export function buyResident(g: Game): Resident | null {
  if (residentBlock(g)) return null;
  const { cost, capped } = residentPrice(g);
  for (const [r, v] of Object.entries(cost)) {
    g.spend(r, v);
    g.addStat('spent:' + r, v);
  }
  const rs = g.state.residents;
  // 0.9.10: Höchstpreis-Käufe zählen; ein größeres Lager (oder ein Kauf unter dem Höchstpreis) beginnt neu
  if (!capped.length) rs.capBuys = { n: 0, caps: {} };
  else if (rs.capBuys.n === 0 || capGrown(g))
    rs.capBuys = { n: 1, caps: Object.fromEntries(capped.map((x) => [x, fillableCap(g, x)?.toNumber() ?? 0])) };
  else rs.capBuys = { ...rs.capBuys, n: rs.capBuys.n + 1 };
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
 * Automatik (Komfort, abschaltbar). Bauplätze (Rathaus) besetzt sie nur, solange Bauaufträge auf einen Platz warten.
 * 0. Bewohner auf pausierten Gliedern (Auslastung 0 %) werden frei – dort lernen und leisten sie nichts.
 *    Vom Spieler eingeteilte (`fixed`) bleiben.
 * 1. Freie, gesunde Bewohner auf leere Plätze setzen – wer im Beruf am meisten kann, zuerst.
 * 2. Bleibt ein Platz leer, wandert ein Bewohner vom Lieferanten zu dem Glied, das dessen Produkt verarbeitet,
 *    solange der Lieferant Überschuss hat (z. B. Förster → Holzfäller: der Wald wächst auch ohne ihn halb so schnell).
 *    Vom Spieler eingeteilte Bewohner (`fixed`) bleiben, wo sie sind.
 * 3. Runde 3, Phase 3: Hauptberuf zuerst – arbeitet ein Bewohner nicht in seinem Hauptberuf, wechselt er auf einen
 *    Platz dieses Berufs (frei oder im Tausch mit einem schwächeren Bewohner), wenn das zusammen mehr leistet.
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
    // Runde 3, Phase 3.6: Bauplätze nur besetzen, wenn Aufträge auf einen Platz warten (mehr Aufträge als Bauarbeiter) –
    // sonst nähme die Automatik der Produktion Arbeitskräfte weg, die nichts zu bauen haben
    if (def.builders && g.state.build.queue.length <= assignedTo(g, id).filter((r) => !isWounded(g, r)).length) continue;
    const idle = g.state.residents.list.filter((r) => r.at === null && !isWounded(g, r));
    // Runde 3, Phase 10: Teamjobs nur paarweise besetzen – einer allein leistet nichts (ein Partner wartet schon: einer reicht)
    if (def.team) {
      const here = assignedTo(g, id).filter((r) => !isWounded(g, r)).length;
      if (here % 2 === 0 && idle.length < 2) continue;
    }
    if (idle.length) {
      // Runde 3, Phase 3: wer im Beruf das höchste Level hat (Hauptberuf zuerst), dann die meiste Erfahrung
      idle.sort((a, b) => jobLevel(g, b, job) - jobLevel(g, a, job) || (b.xp[job] ?? 0) - (a.xp[job] ?? 0) || a.id - b.id);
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
  moved += mainJobMoves(g);
  if (moved) g.markDirty();
  return moved;
}

/** Leistung eines Bewohners an einem Glied (null = leerer Platz). */
function perfAt(g: Game, r: Resident | null, id: Id): number {
  return r ? skillOf(g, r, g.nodeById.get(id)!.job!) : emptyRate(g, id);
}

/** Schritt 3 der Automatik: Bewohner in ihren Hauptberuf bringen (nur bei echtem Gewinn, damit nichts hin- und herspringt). */
function mainJobMoves(g: Game): number {
  let moved = 0;
  const list = g.state.residents.list;
  for (const r of list) {
    const m = mainJob(r);
    if (!m || r.fixed || r.at === null || isWounded(g, r)) continue;
    const cur = r.at;
    if (g.nodeById.get(cur)?.job === m) continue;
    let best: { gain: number; id: Id; other: Resident | null } | undefined;
    for (const def of g.content.nodes) {
      if (def.job !== m || !(g.state.nodes[def.id]?.level > 0) || g.load(def.id) <= 0) continue;
      const here = list.filter((o) => o.at === def.id && !isWounded(g, o));
      const cands: Array<Resident | null> = here.length < slotsOf(g, def.id) ? [null] : here.filter((o) => !o.fixed);
      for (const o of cands) {
        const before = perfAt(g, r, cur) + perfAt(g, o, def.id);
        const after = perfAt(g, r, def.id) + perfAt(g, o, cur);
        const gain = after - before;
        if (gain > 0.01 && (!best || gain > best.gain)) best = { gain, id: def.id, other: o };
      }
    }
    if (!best) continue;
    if (best.other) best.other.at = cur;
    r.at = best.id;
    moved++;
  }
  return moved;
}

/**
 * Lerntempo (Arbeitsminuten je Minute) eines Bewohners in einem Beruf: Grundtempo des Berufs × (1 + Lern-Boni).
 * Runde 3, Phase 6.3: Das Gilden-Talent „Lehrlinge“ (`learn%:<Beruf>`) hilft nur bis zum Hauptberuf (Level 4) – Level 5
 * (Meister) kommt aus eigener Arbeit, sonst wäre er wieder nach wenigen Stunden erreicht.
 */
export function learnRate(g: Game, r: Resident, job: Id): number {
  const base = profession(g.content, job)?.learn ?? 1;
  const apprentice = jobLevel(g, r, job) < g.balance.residents.mainLevel ? (g.stats['learn%:' + job] ?? 0) : 0;
  return base * (1 + apprentice + (g.stats['learn%:*'] ?? 0));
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
    // Runde 3, Phase 3.6: Bauarbeiter lernen nur beim Bauen (tickBuild)
    if (def.builders) continue;
    const load = g.load(r.at);
    if (load <= 0) continue;
    const job = def.job;
    if (gainXp(g, r, job, (dt / 60) * load * learnRate(g, r, job))) changed = true;
  }
  return changed;
}

/**
 * Runde 3, Phase 3: Erfahrung gutschreiben, an der Grenze des Berufs anhalten (keine verborgene Erfahrung) und
 * Level-Aufstiege melden. Wer in einem Startberuf als Erster Level 4 erreicht, hat damit seinen Hauptberuf.
 * Liefert true, wenn sich das Level geändert hat.
 */
export function gainXp(g: Game, r: Resident, job: Id, minutes: number): boolean {
  const b = g.balance.residents;
  // Runde 3, Phase 3.6: Wer einen exklusiven Beruf (Bauarbeiter) fertig gelevelt hat, lernt nichts anderes mehr
  const lock = lockedBy(g, r);
  if (lock && lock !== job) return false;
  const before = jobLevel(g, r, job);
  const cap = jobCap(g, r, job);
  const limit = cap <= b.levelMin.length ? b.levelMin[cap - 1] : Infinity;
  const cur = r.xp[job] ?? 0;
  r.xp[job] = cur >= limit ? cur : Math.min(limit, cur + minutes);
  const after = jobLevel(g, r, job);
  if (after <= before) return false;
  const p = profession(g.content, job);
  if (p?.root && after >= b.mainLevel && !mainJob(r)) {
    r.career = [{ job, t: g.state.time }];
    g.log(`${r.name} hat einen Hauptberuf: ${jobName(g.content, job, r.female)}. Andere Tätigkeiten lernt ${r.female ? 'sie' : 'er'} jetzt nur noch bis Level ${b.sideCap}.`, 'level');
  } else {
    g.log(`${r.name} ist jetzt ${jobName(g.content, job, r.female)} Level ${after}.`, 'info');
  }
  g.events.push({ type: 'residentLevel', id: r.id, job, level: after });
  return true;
}

/**
 * Runde 3, Phase 6.3 (Spieltest 0.10.0: „nicht alle Berufe sammeln Erfahrung“): Warum ein Bewohner an seinem Arbeitsplatz
 * gerade nichts lernt – null = er lernt. 'cap' Grenze des Berufs (Hilfskraft/Nebenberuf), 'max' Level 5, 'locked' fertiger
 * Bauarbeiter, 'wounded', 'idle' (Gebäude aus/abgelöst/0 %), 'build' Bauarbeiter ohne Bauauftrag.
 */
export type LearnStop = 'cap' | 'max' | 'locked' | 'wounded' | 'idle' | 'build' | null;
export function learnStop(g: Game, r: Resident): LearnStop {
  if (r.at === null) return 'idle';
  const def = g.nodeById.get(r.at);
  const st = g.state.nodes[r.at];
  if (!def?.job || !st || st.level <= 0 || st.off || g.load(r.at) <= 0) return 'idle';
  if (isWounded(g, r)) return 'wounded';
  const lock = lockedBy(g, r);
  if (lock && lock !== def.job) return 'locked';
  const b = g.balance.residents;
  const cap = jobCap(g, r, def.job);
  const xp = r.xp[def.job] ?? 0;
  if (cap > b.levelMin.length) {
    if (xp >= b.levelMin[b.levelMin.length - 1] - 1e-9 && jobCap(g, r, def.job) === b.levelMin.length + 1) return 'max';
  } else if (xp >= b.levelMin[cap - 1] - 1e-9) return 'cap';
  if (def.builders && !g.state.build.queue.length) return 'build';
  return null;
}

/** Runde 3, Phase 3.6: exklusiver Beruf (Bauarbeiter) auf dem höchsten Level – dann lernt der Bewohner nichts anderes mehr. */
export function lockedBy(g: Game, r: Resident): Id | undefined {
  const max = g.balance.residents.levelMin.length + 1;
  for (const job of Object.keys(r.xp)) if (profession(g.content, job)?.exclusive && xpLevel(g, r.xp[job]) >= max) return job;
  return undefined;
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
  const p = profession(content, job);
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
