// Forschung: Zeit, Kosten, Warteschlange, Heureka, Level.
// Teil der Klasse Game (../game.ts): Game reicht die Methoden hierher weiter (Runde 3, Phase 2.4).
// Runde 3, Phase 4 (UMBAU-PLAN 2.5): 1 aktive + 1 wartende Forschung; jede Forschung ist levelbar (kleiner Bonus je
// Level, Kosten und Zeit wachsen). Die Warteschlange enthält Kennungen; ein Eintrag erforscht das nächste Level.
import { D, Decimal } from '../num';
import type { Effect, Id } from '../types';

import type { Game } from '../game';

export function isResearched(game: Game, id: Id): boolean {
  return game.state.research.done[id] !== undefined;
}

/** Erforschtes Level (0 = noch nicht erforscht). */
export function researchLevel(game: Game, id: Id): number {
  const rs = game.state.research;
  if (rs.done[id] === undefined) return 0;
  return rs.level?.[id] ?? 1;
}

export function researchMaxLevel(game: Game, id: Id): number {
  return game.researchById.get(id)?.maxLevel ?? game.balance.research.maxLevel;
}

/** Summe aller Forschungs-Level (Epochen-Meilenstein 2 → 3). */
export function researchLevelSum(game: Game): number {
  let n = 0;
  for (const id of Object.keys(game.state.research.done)) n += researchLevel(game, id);
  return n;
}

/** Level, das ein Eintrag in der Warteschlange (oder ein neuer Auftrag) erforscht. */
export function researchTarget(game: Game, id: Id): number {
  return researchLevel(game, id) + 1;
}

/** Forschungszeit in Sekunden für das nächste Level (Heureka halbiert Level 1, Forschungstempo beschleunigt). */
export function researchTime(game: Game, id: Id, level = researchTarget(game, id)): number {
  const r = game.researchById.get(id)!;
  const b = game.balance.research;
  const eureka = level <= 1 && game.state.research.eureka[id] !== undefined ? 0.5 : 1;
  return r.time * b.timeMult * Math.pow(b.timeGrowth, level - 1) * eureka;
}

export function researchSpeed(game: Game): number {
  return 1 + (game.stats['research%'] ?? 0);
}

export function researchCost(game: Game, id: Id, level = researchTarget(game, id)): Decimal {
  const b = game.balance.research;
  return D(game.researchById.get(id)!.knowledge).mul(Math.pow(b.costGrowth, level - 1)).mul(game.costFactor()).ceil();
}

/**
 * Runde 3, Phase 10 (Plan 2.5): Bücher für ein Forschungs-Level – erst ab der Spiel-Epoche `balance.research.books.fromAge`
 * (Renaissance), sonst 0. Spätere Forschungen brauchen mehr Bücher, jedes Level ×`costGrowth`.
 */
export function researchBooks(game: Game, id: Id, level = researchTarget(game, id)): number {
  const b = game.balance.research;
  const cfg = b.books;
  const r = game.researchById.get(id);
  if (!cfg || !r || game.state.age < cfg.fromAge) return 0;
  const base = r.books ?? cfg.base * Math.pow(cfg.perRing, Math.max(0, r.ring - cfg.fromAge + 1));
  return Math.ceil(base * Math.pow(b.costGrowth, level - 1) * game.costFactor());
}

export function researchInfo(game: Game, id: Id): { ok: boolean; why?: 'done' | 'queued' | 'hidden' | 'res' | 'books' | 'full'; cost: Decimal; books: number; level: number } {
  const rs = game.state.research;
  const level = researchTarget(game, id);
  const cost = game.researchCost(id);
  const books = researchBooks(game, id, level);
  if (level > researchMaxLevel(game, id)) return { ok: false, why: 'done', cost, books, level };
  if (rs.queue.includes(id)) return { ok: false, why: 'queued', cost, books, level };
  if (!game.isVisible(id)) return { ok: false, why: 'hidden', cost, books, level };
  if (rs.queue.length >= game.content.balance.researchQueue) return { ok: false, why: 'full', cost, books, level };
  if (game.res('knowledge').lt(cost)) return { ok: false, why: 'res', cost, books, level };
  if (books > 0 && game.res('books').lt(books)) return { ok: false, why: 'books', cost, books, level };
  return { ok: true, cost, books, level };
}

/** Forschung in die Warteschlange stellen (Wissen und ab der Renaissance Bücher werden sofort bezahlt). */
export function queueResearch(game: Game, id: Id): boolean {
  const info = game.researchInfo(id);
  if (!info.ok) return false;
  game.state.res.knowledge = game.res('knowledge').sub(info.cost);
  if (info.books > 0) {
    game.spend('books', D(info.books));
    game.addStat('spent:books', D(info.books));
  }
  game.state.research.queue.push(id);
  return true;
}

/** Aus der Warteschlange nehmen; Wissen wird erstattet, Fortschritt geht verloren. */
export function cancelResearch(game: Game, id: Id): boolean {
  const rs = game.state.research;
  const i = rs.queue.indexOf(id);
  if (i < 0) return false;
  rs.queue.splice(i, 1);
  if (i === 0) rs.progress = 0;
  game.state.res.knowledge = game.res('knowledge').add(game.researchCost(id));
  const books = researchBooks(game, id);
  if (books > 0) game.gain('books', D(books));
  return true;
}

/**
 * Wirkung einer Forschung auf Level L: Level 1 wie bisher; jedes weitere Level verstärkt die Stat-Effekte um
 * `perLevel` des Grundwerts. Ohne Stat-Effekt gibt jedes weitere Level die eigenen `perLevel`-Effekte bzw. den
 * Standard-Bonus (`balance.research.fallback`).
 */
export function researchEffects(game: Game, id: Id, level: number): Effect[] {
  const r = game.researchById.get(id);
  if (!r || level <= 0) return [];
  if (level === 1) return r.effects;
  const b = game.balance.research;
  const hasStat = r.effects.some((e) => e.type === 'stat');
  const k = 1 + b.perLevel * (level - 1);
  const base = r.effects.map((e) => (e.type === 'stat' ? { ...e, amount: e.amount * k } : e));
  if (hasStat && !r.perLevel) return base;
  const extra = (r.perLevel ?? b.fallback).map((e) => (e.type === 'stat' ? { ...e, amount: e.amount * (level - 1) } : e));
  return [...base, ...extra];
}

export function tickResearch(game: Game, dt: number) {
  const rs = game.state.research;
  let left = dt * game.researchSpeed();
  while (left > 0 && rs.queue.length) {
    const id = rs.queue[0];
    const need = game.researchTime(id) - rs.progress;
    if (left < need) {
      rs.progress += left;
      return;
    }
    left -= need;
    rs.queue.shift();
    rs.progress = 0;
    const level = researchTarget(game, id);
    // Runde 3, Phase 10: Level, die mit Büchern bezahlt wurden (Meilenstein 6 → 7)
    if (researchBooks(game, id, level) > 0) game.addStat('research.books', D(1));
    if (rs.done[id] === undefined) rs.done[id] = game.state.time;
    (rs.level ??= {})[id] = level;
    game.state.flags['research:' + id] = '1';
    const r = game.researchById.get(id)!;
    game.events.push({ type: 'research', id, name: r.name, level });
    game.log(level > 1 ? `Erforscht: ${r.name} ${level}.` : `Erforscht: ${r.name}.`, 'level');
    game.recompute();
    game.checkDiscoveries(false);
  }
}
