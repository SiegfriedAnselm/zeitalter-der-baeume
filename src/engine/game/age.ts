// Epochen-Aufstieg: nächste Epoche, Bedingungen, Aufstieg mit Doktrin.
// Teil der Klasse Game (../game.ts): Game reicht die Methoden hierher weiter (Runde 3, Phase 2.4).
// Runde 3, Phase 4 (UMBAU-PLAN 2.5): genau drei Bedingungen – Wellenziel, Tribut, Epochen-Meilenstein.
import { D, Decimal } from '../num';
import type { AgeDef, Id } from '../types';

import type { Game, ReqItem } from '../game';

export function nextAge(game: Game): AgeDef | undefined {
  return game.content.ages.find((a) => a.n === game.state.age + 1);
}

export interface AgeInfo {
  def?: AgeDef;
  ok: boolean;
  /** Tribut: Güter, die fehlen. */
  missing: Id[];
  /** Tribut (wird beim Aufstieg bezahlt). */
  cost: Record<Id, Decimal>;
  tributeOk: boolean;
  /** Wellenziel als Benötigt-Eintrag (beste Welle / Ziel). */
  wave?: ReqItem;
  waveOk: boolean;
  /** Epochen-Meilenstein (leer, solange die Epoche noch keinen hat). */
  milestone: ReqItem[];
  milestoneOk: boolean;
  /** Welle und Meilenstein zusammen (Benötigt-Liste). */
  reqs: ReqItem[];
  reqsOk: boolean;
  /** Die nächste Epoche ist noch gesperrt („kommt später“). */
  locked?: boolean;
}

export function ageInfo(game: Game): AgeInfo {
  const def = game.nextAge();
  const none: AgeInfo = { ok: false, missing: [], cost: {}, tributeOk: false, waveOk: false, milestone: [], milestoneOk: false, reqs: [], reqsOk: false };
  if (!def) return none;
  if (def.locked) return { ...none, def, locked: true };
  const cost: Record<Id, Decimal> = {};
  for (const [r, v] of Object.entries(def.cost)) cost[r] = D(v);
  const missing = Object.keys(cost).filter((r) => game.res(r).lt(cost[r]));
  const wave = def.wave > 0 ? game.reqItems({ wave: def.wave })[0] : undefined;
  const waveOk = !wave || wave.ok;
  const milestone = (def.milestone ?? []).flatMap((c) => game.reqItems(c));
  const milestoneOk = milestone.every((x) => x.ok);
  const reqs = [...(wave ? [wave] : []), ...milestone];
  const tributeOk = missing.length === 0;
  return { def, ok: waveOk && milestoneOk && tributeOk, missing, cost, tributeOk, wave, waveOk, milestone, milestoneOk, reqs, reqsOk: waveOk && milestoneOk };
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
