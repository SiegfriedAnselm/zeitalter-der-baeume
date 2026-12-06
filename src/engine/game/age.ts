// Epochen-Aufstieg: nächste Epoche, Bedingungen, Aufstieg mit Doktrin.
// Teil der Klasse Game (../game.ts): Game reicht die Methoden hierher weiter (Runde 3, Phase 2.4).
import { D, Decimal } from '../num';
import type { AgeDef, Id } from '../types';

import type { Game, ReqItem } from '../game';

export function nextAge(game: Game): AgeDef | undefined {
  return game.content.ages.find((a) => a.n === game.state.age + 1);
}

export function ageInfo(game: Game): {
  def?: AgeDef;
  ok: boolean;
  levelsOk: boolean;
  missing: Id[];
  missingResearch: Id[];
  cost: Record<Id, Decimal>;
  /** Weitere Bedingungen des Aufstiegs (Querschnitt). */
  reqs: ReqItem[];
  reqsOk: boolean;
  /** Die nächste Epoche ist noch gesperrt („kommt später“). */
  locked?: boolean;
} {
  const def = game.nextAge();
  if (!def) return { ok: false, levelsOk: false, missing: [], missingResearch: [], cost: {}, reqs: [], reqsOk: false };
  if (def.locked) return { def, ok: false, locked: true, levelsOk: false, missing: [], missingResearch: [], cost: {}, reqs: [], reqsOk: false };
  const missingResearch = (def.research ?? []).filter((r) => !game.isResearched(r));
  const cost: Record<Id, Decimal> = {};
  for (const [r, v] of Object.entries(def.cost)) cost[r] = D(v);
  const missing = Object.keys(cost).filter((r) => game.res(r).lt(cost[r]));
  const levelsOk = game.totalLevels >= def.levels;
  const reqs = (def.require ?? []).flatMap((c) => game.reqItems(c));
  const reqsOk = reqs.every((x) => x.ok);
  return { def, ok: levelsOk && reqsOk && missing.length === 0 && missingResearch.length === 0, levelsOk, missing, missingResearch, cost, reqs, reqsOk };
}

export function ageUp(game: Game, doctrine: Id): boolean {
  const info = game.ageInfo();
  if (!info.ok || !info.def) return false;
  if (info.def.doctrines.length && !info.def.doctrines.some((d) => d.id === doctrine)) return false;
  for (const [r, v] of Object.entries(info.cost)) game.spend(r, v);
  game.state.age = info.def.n;
  if (info.def.doctrines.length) game.state.doctrines[info.def.n] = doctrine;
  game.events.push({ type: 'age', age: info.def.n });
  game.log(`Das Dorf erreicht die ${info.def.name}.`, 'age');
  game.recompute();
  game.checkDiscoveries(false);
  return true;
}
