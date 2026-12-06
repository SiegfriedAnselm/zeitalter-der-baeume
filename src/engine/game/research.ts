// Forschung: Zeit, Kosten, Warteschlange, Heureka.
// Teil der Klasse Game (../game.ts): Game reicht die Methoden hierher weiter (Runde 3, Phase 2.4).
import { D, Decimal } from '../num';
import type { Id } from '../types';

import type { Game } from '../game';

export function isResearched(game: Game, id: Id): boolean {
  return game.state.research.done[id] !== undefined;
}

/** Forschungszeit in Sekunden (Heureka halbiert, Forschungstempo beschleunigt). */
export function researchTime(game: Game, id: Id): number {
  const r = game.researchById.get(id)!;
  const eureka = game.state.research.eureka[id] !== undefined ? 0.5 : 1;
  return r.time * eureka;
}

export function researchSpeed(game: Game): number {
  return 1 + (game.stats['research%'] ?? 0);
}

export function researchCost(game: Game, id: Id): Decimal {
  return D(game.researchById.get(id)!.knowledge).mul(game.costFactor()).ceil();
}

export function researchInfo(game: Game, id: Id): { ok: boolean; why?: 'done' | 'queued' | 'hidden' | 'res' | 'full'; cost: Decimal } {
  const rs = game.state.research;
  const cost = game.researchCost(id);
  if (rs.done[id] !== undefined) return { ok: false, why: 'done', cost };
  if (rs.queue.includes(id)) return { ok: false, why: 'queued', cost };
  if (!game.isVisible(id)) return { ok: false, why: 'hidden', cost };
  if (rs.queue.length >= game.content.balance.researchQueue) return { ok: false, why: 'full', cost };
  if (game.res('knowledge').lt(cost)) return { ok: false, why: 'res', cost };
  return { ok: true, cost };
}

/** Forschung in die Warteschlange stellen (Wissen wird sofort bezahlt). */
export function queueResearch(game: Game, id: Id): boolean {
  const info = game.researchInfo(id);
  if (!info.ok) return false;
  game.state.res.knowledge = game.res('knowledge').sub(info.cost);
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
  return true;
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
    rs.done[id] = game.state.time;
    game.state.flags['research:' + id] = '1';
    const r = game.researchById.get(id)!;
    game.events.push({ type: 'research', id, name: r.name });
    game.log(`Erforscht: ${r.name}.`, 'level');
    game.recompute();
    game.checkDiscoveries(false);
  }
}
