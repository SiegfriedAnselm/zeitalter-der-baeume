// Logistik (Runde 3, Phase 6; UMBAU-PLAN 2.4, SPIELDESIGN 6.8) als allgemeine Engine-Regel ohne Inhalte:
// Gebäude ab `Balance.logistics.fromAge` (Eisenzeit) brauchen Träger, die ihre Ware ins Lager bringen. Ohne Träger
// liefern sie nur `without` (70 %), voll versorgt 100 %. Träger sind Bewohner auf Knoten mit `carriers: true`; jeder
// versorgt `perCarrier` Gebäude (× seiner Fähigkeit). Ein Karren verdoppelt einen Träger und verschleißt im Einsatz,
// Straßen erhöhen die Tragkraft und verfallen langsam. Ältere Gebäude bleiben bei 100 %.
// Teil der Klasse Game (../game.ts).
import { D, ZERO, dmin } from '../num';
import type { Id, NodeDef } from '../types';
import { isMakeEffect } from '../recipes';
import { assignedTo, isWounded, skillOf, slotsOf } from '../residents';

import type { Game } from '../game';

/** Stand der Logistik (wird bei jedem Neuberechnen erneuert). */
export interface LogisticsInfo {
  /** Laufende Gebäude, die Träger brauchen. */
  demand: number;
  /** Träger im Einsatz (Bewohner, nicht verwundet). */
  carriers: number;
  /** Karren im Einsatz (höchstens einer je Träger). */
  carts: number;
  /** Straßen-Bonus auf die Tragkraft (0,12 = +12 %). */
  roads: number;
  /** Tragkraft in Gebäuden. */
  capacity: number;
  /** Anteil der versorgten Gebäude (0..1). */
  coverage: number;
  /** Lieferung der Gebäude, die Träger brauchen (0,7 .. 1). */
  factor: number;
}

const EMPTY: LogisticsInfo = { demand: 0, carriers: 0, carts: 0, roads: 0, capacity: 0, coverage: 1, factor: 1 };

/** Braucht dieses Gebäude Träger? Herstellende Gebäude, deren Linie (Stufe I) aus der Eisenzeit oder später stammt. */
export function needsCarriers(game: Game, def: NodeDef): boolean {
  const L = game.balance.logistics;
  if (!L || def.carriers || !def.effects.some(isMakeEffect)) return false;
  return game.epochOf(def.base ?? def.id) >= L.fromAge;
}

/** Träger-Knoten (Arbeitsplätze sind Träger). */
function carrierNodes(game: Game): NodeDef[] {
  return game.content.nodes.filter((n) => n.carriers);
}

/** Bewohner, die gerade tragen (gebaut, laufend, nicht verwundet, innerhalb der Plätze). */
export function carriersAtWork(game: Game) {
  const out = [];
  for (const n of carrierNodes(game)) {
    const slots = slotsOf(game, n.id);
    if (!slots || game.load(n.id) <= 0) continue;
    out.push(...assignedTo(game, n.id).filter((r) => !isWounded(game, r)).slice(0, slots));
  }
  return out;
}

/** Straßen-Bonus aus dem Bestand des Straßen-Guts (höchstens `roadCap`). */
export function roadBonus(game: Game): number {
  const L = game.balance.logistics;
  if (!L) return 0;
  return Math.min(L.roadCap, game.res(L.road).toNumber() * L.roadPer);
}

/** Logistik neu berechnen (beim Neuberechnen der Kennzahlen). */
export function computeLogistics(game: Game): LogisticsInfo {
  const L = game.balance.logistics;
  if (!L || game.state.age < L.fromAge) return { ...EMPTY };
  let demand = 0;
  for (const def of game.activeNodes) {
    const st = game.state.nodes[def.id];
    if (!st || st.level <= 0 || st.off || (st.load ?? 1) <= 0) continue;
    if (needsCarriers(game, def)) demand++;
  }
  const people = carriersAtWork(game);
  const job = (r: (typeof people)[number]) => game.nodeById.get(r.at!)?.job;
  const power = people
    .map((r) => {
      const j = job(r);
      return j ? skillOf(game, r, j) * (1 + (game.stats['job%:' + j] ?? 0)) : 1;
    })
    .sort((a, b) => b - a);
  const carts = Math.min(power.length, Math.floor(game.res(L.cart).toNumber() + 1e-9));
  // Ein Karren verdoppelt einen Träger – die stärksten fahren
  const carry = power.reduce((s, p, i) => s + p * (i < carts ? 2 : 1), 0);
  const roads = roadBonus(game);
  const capacity = carry * L.perCarrier * (1 + roads) * (1 + (game.stats['carry%'] ?? 0));
  const coverage = demand ? Math.min(1, capacity / demand) : 1;
  const factor = L.without + (1 - L.without) * coverage;
  return { demand, carriers: people.length, carts, roads, capacity, coverage, factor };
}

/** Lieferung eines Gebäudes (1 = keine Träger nötig). */
export function carryFactor(game: Game, id: Id): number {
  const def = game.nodeById.get(id);
  if (!def || !needsCarriers(game, def)) return 1;
  return game.logi.factor;
}

/**
 * Logistik im Tick: Karren im Einsatz verschleißen (1 je `cartLifeMin` Minuten), Straßen verfallen. Ändert sich die
 * Zahl der Karren oder Straßen spürbar, wird neu berechnet.
 */
export function tickLogistics(game: Game, dt: number) {
  const L = game.balance.logistics;
  if (!L || dt <= 0 || game.state.age < L.fromAge) return;
  const info = game.logi;
  if (info.carts > 0) {
    const need = D((info.carts * dt) / 60 / L.cartLifeMin);
    const take = dmin(need, game.res(L.cart));
    if (take.gt(ZERO)) {
      game.subRes(L.cart, take);
      game.addStat('worn:' + L.cart, take);
    }
  }
  const roads = game.res(L.road);
  if (roads.gt(0) && L.roadDecayPerMin > 0) {
    const loss = roads.mul(1 - Math.exp((-L.roadDecayPerMin * dt) / 60));
    if (loss.gt(ZERO)) {
      game.subRes(L.road, loss);
      game.addStat('decay:' + L.road, loss);
    }
  }
  const seen = `${Math.floor(game.res(L.cart).toNumber() + 1e-9)}/${Math.floor(roadBonus(game) * 100)}`;
  if (game.logiSeen !== seen) {
    game.logiSeen = seen;
    game.dirty = true;
  }
}
