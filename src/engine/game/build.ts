// Runde 3, Phase 3.6 (UMBAU-PLAN 2.8): Bauzeiten, Bauschlange und Bauarbeiter.
// Teil der Klasse Game (../game.ts): Game reicht die Methoden hierher weiter.
// Ein Kauf bezahlt sofort und stellt einen Bauauftrag in die Schlange; das Level steigt erst, wenn der Bau fertig ist.
// Die ersten Aufträge (so viele wie Bauplätze) laufen gleichzeitig. Jeder Bauarbeiter im Rathaus ist ein Bauplatz und
// baut nach seinem Level schneller; ohne Bauarbeiter baut das Dorf selbst auf einem Platz mit halbem Tempo.
import type { BuildOrder, Id, Resident } from '../types';
import { assignedTo, autoAssign, gainXp, isWounded, jobLevel, learnRate } from '../residents';
import type { Game } from '../game';
import { repaired } from './fort';

/** Hat dieser Knoten Bauzeit? (Gebäude-Reiche, außer Sofort-Kategorien und Fähigkeiten; `NodeDef.build` überstimmt.) */
export function hasBuildTime(game: Game, id: Id): boolean {
  const def = game.nodeById.get(id);
  if (!def) return false;
  if (def.build !== undefined) return def.build;
  if (def.ability) return false;
  const b = game.balance.build;
  const cat = game.catById.get(def.category);
  if (!cat || b.instantCats.includes(cat.id)) return false;
  return b.realms.includes(cat.realm);
}

/**
 * Bauzeit (Sekunden bei Tempo 1) für Level `level` eines Knotens: Level 5 nach der Epoche des Knotens (Platzhalter aus
 * UMBAU-PLAN 2.8), Level 1 ein Zehntel davon, geometrisch dazwischen; über Level 5 nur noch `aboveGrowth` je Level.
 * 0 = sofort (keine Bauzeit, oder das kostenlose erste Level).
 */
export function buildTime(game: Game, id: Id, level: number): number {
  if (!hasBuildTime(game, id)) return 0;
  const def = game.nodeById.get(id)!;
  if (level === 1 && def.firstFree && (def.stage ?? 1) === 1) return 0;
  const b = game.balance.build;
  const t = b.l5Sec;
  const l5 = t[Math.min(game.epochOf(id), t.length) - 1];
  const sec = level <= 5 ? l5 * Math.pow(b.l1Share, (5 - level) / 4) : l5 * Math.pow(b.aboveGrowth, level - 5);
  return Math.round(sec);
}

/** Arbeitende Bauarbeiter (gesund, auf einem gebauten Bauplatz), bestes Level zuerst. */
export function builders(game: Game): Resident[] {
  const out: Resident[] = [];
  for (const def of game.activeNodes) {
    if (!def.builders || !def.job) continue;
    for (const r of assignedTo(game, def.id)) if (!isWounded(game, r)) out.push(r);
  }
  const job = builderJob(game);
  return job ? out.sort((a, b) => jobLevel(game, b, job) - jobLevel(game, a, job) || a.id - b.id) : out;
}

/** Beruf der Bauarbeiter (aus dem ersten Knoten mit Bauplätzen). */
export function builderJob(game: Game): Id | undefined {
  return game.content.nodes.find((n) => n.builders && n.job)?.job;
}

/** Bauplätze: so viele wie Bauarbeiter, mindestens einer (das Dorf baut selbst). */
export function buildSlots(game: Game): number {
  return Math.max(1, builders(game).length);
}

/** Bautempo des Bauplatzes `i` (Bauarbeiter nach Level und Gilde, sonst das Dorf selbst). */
export function slotSpeed(game: Game, i: number): number {
  const b = game.balance.build;
  const bonus = 1 + (game.stats['build%'] ?? 0);
  const r = builders(game)[i];
  const job = builderJob(game);
  if (!r || !job) return b.noBuilder * bonus;
  const lvl = jobLevel(game, r, job);
  return b.levelSpeed[Math.min(lvl, b.levelSpeed.length) - 1] * (1 + (game.stats['job%:' + job] ?? 0)) * bonus;
}

/** Wie viele Aufträge passen in die Schlange (laufende + wartende)? */
export function queueCap(game: Game): number {
  return buildSlots(game) + game.balance.build.queueExtra;
}

/** Wird dieser Knoten gerade gebaut (oder wartet er in der Schlange)? */
export function buildOrder(game: Game, id: Id): BuildOrder | undefined {
  return game.state.build.queue.find((o) => o.id === id);
}

/** Restzeit eines Auftrags in Sekunden (wartende: Wartezeit bis zum Start eingerechnet, grob). */
export function buildLeft(game: Game, id: Id): number {
  const q = game.state.build.queue;
  const i = q.findIndex((o) => o.id === id);
  if (i < 0) return 0;
  const slots = buildSlots(game);
  const o = q[i];
  if (i < slots) return (o.total - o.done) / Math.max(1e-9, slotSpeed(game, i));
  // Wartend: startet, sobald der Platz frei wird, der am frühesten fertig ist (Näherung über die Reihenfolge)
  const ends = q.slice(0, slots).map((x, k) => (x.total - x.done) / Math.max(1e-9, slotSpeed(game, k)));
  for (let k = slots; k < i; k++) {
    const m = ends.indexOf(Math.min(...ends));
    ends[m] += q[k].total / Math.max(1e-9, slotSpeed(game, m));
  }
  const m = ends.indexOf(Math.min(...ends));
  return ends[m] + o.total / Math.max(1e-9, slotSpeed(game, m));
}

/** Auftrag anlegen (Kosten sind schon bezahlt). */
export function startBuild(game: Game, id: Id, tier: number, level: number, total: number, cost: BuildOrder['cost']) {
  game.state.build.queue.push({ id, tier, level, total, done: 0, cost });
  game.events.push({ type: 'buildStart', id, tier, level });
  // Automatik: wartet ein Auftrag, kommt ein freier Bewohner auf einen leeren Bauplatz
  if (game.state.residents.auto && autoAssign(game)) game.recompute();
}

/**
 * Bauen: Die laufenden Aufträge kommen mit dem Tempo ihres Bauplatzes voran; Bauarbeiter lernen dabei (und nur dabei).
 * Fertige Aufträge heben das Level (wie früher der Kauf). Liefert true, wenn etwas fertig wurde.
 */
export function tickBuild(game: Game, dt: number): boolean {
  const q = game.state.build.queue;
  if (!q.length) return false;
  const crew = builders(game);
  const slots = Math.max(1, crew.length);
  const job = builderJob(game);
  const done: BuildOrder[] = [];
  for (let i = 0; i < Math.min(slots, q.length); i++) {
    q[i].done += dt * slotSpeed(game, i);
    const r = crew[i];
    if (r && job) {
      if (gainXp(game, r, job, (dt / 60) * learnRate(game, r, job))) game.dirty = true;
    }
    if (q[i].done >= q[i].total - 1e-9) done.push(q[i]);
  }
  if (!done.length) return false;
  game.state.build.queue = q.filter((o) => !done.includes(o));
  for (const o of done) finishOrder(game, o);
  return true;
}

/** Fertiger Auftrag: Level heben – oder (Runde 3, Phase 8) die Reparatur abschließen. */
function finishOrder(game: Game, o: BuildOrder) {
  if (o.repair) repaired(game, o.id);
  else game.finishLevel(o.id, o.tier, o.level, true);
  // Nach einem fertigen Bau ändern sich die nächsten Kosten: Bedarf der Rezept-Automatik sofort neu berechnen
  // (die Offline-Nachrechnung frischt ihn sonst nur alle 10 min auf und stellt zu lange das Falsche her)
  game.stockNeedAt = Infinity;
}

/**
 * Runde 3, Phase 6.1: Sekunden bis zum nächsten fertigen Bau (Infinity = keiner läuft). Die Offline-Nachrechnung macht
 * ihre großen Schritte nur bis hierher, damit kein Bau-Überschuss verloren geht und der nächste Auftrag pünktlich beginnt.
 */
export function nextBuildIn(game: Game): number {
  const q = game.state.build.queue;
  const slots = Math.max(1, builders(game).length);
  let best = Infinity;
  for (let i = 0; i < Math.min(slots, q.length); i++) {
    const v = slotSpeed(game, i);
    if (v > 0) best = Math.min(best, Math.max(0, q[i].total - q[i].done) / v);
  }
  return best;
}

/** Auftrag abbrechen: Die Kosten kommen vollständig zurück. */
export function cancelBuild(game: Game, id: Id): boolean {
  const o = buildOrder(game, id);
  if (!o) return false;
  game.state.build.queue = game.state.build.queue.filter((x) => x !== o);
  for (const [r, v] of Object.entries(o.cost)) game.gain(r, v);
  game.log(`${o.repair ? 'Reparatur' : 'Bau'} abgebrochen: ${game.nodeName(id)}${o.repair ? '' : ` Level ${o.level}`} – die Kosten kommen zurück.`, 'info');
  game.markDirty();
  return true;
}

/** Alle Aufträge sofort fertigstellen (Tests, Rauchtest, Entwicklermodus). */
export function finishBuilds(game: Game): number {
  let n = 0;
  for (let guard = 0; guard < 1000 && game.state.build.queue.length; guard++) {
    const o = game.state.build.queue.shift()!;
    finishOrder(game, o);
    n++;
  }
  return n;
}
