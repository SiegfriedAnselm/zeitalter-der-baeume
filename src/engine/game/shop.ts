// Kosten und Kaufen: Kaufinfo, Kauf, Knotennamen, Wahlen.
// Teil der Klasse Game (../game.ts): Game reicht die Methoden hierher weiter (Runde 3, Phase 2.4).
import { onJewelLevel } from './hero';
import { D, roman } from '../num';
import { levelCost, tierAgeRequirement } from '../formulas';
import type { Id } from '../types';
import { autoAssign } from '../residents';
import { buildOrder, buildTime, queueCap, startBuild } from './build';

import type { Game, BuyInfo } from '../game';

export function buyInfo(game: Game, id: Id): BuyInfo {
  const def = game.nodeById.get(id)!;
  const b = game.balance;
  const st = game.node(id);
  const maxLevel = def.maxLevel ?? b.maxLevel;
  // Runde 3, Phase 2.8: Die Stufe ist fest (eigener Knoten); nach dem letzten Level geht es im Nachfolger weiter
  const nextTier = def.stage ?? 1;
  const nextLevel = st.level + 1;
  const action: BuyInfo['action'] = st.level === 0 ? 'hire' : 'level';
  if (st.level >= maxLevel) return { ok: false, action: 'none', nextTier, nextLevel: st.level, cost: {}, block: { kind: 'max' } };
  // Runde 3, Phase 3.6: Im Bau – das nächste Level kommt erst, wenn der Auftrag fertig ist
  const order = buildOrder(game, id);
  if (order) return { ok: false, action, nextTier, nextLevel, cost: order.cost, block: { kind: 'building' } };
  const ring = def.ring ?? game.catById.get(def.category)?.ring ?? 1;
  const cost = levelCost(def, nextTier, nextLevel, b, game.costFactor() * game.chainCostFactor(id), ring);
  if (!game.isVisible(id)) return { ok: false, action, nextTier, nextLevel, cost, block: { kind: 'hidden' } };
  const needAge = tierAgeRequirement(1, b, ring);
  if (game.state.age < needAge) return { ok: false, action, nextTier, nextLevel, cost, block: { kind: 'age', age: needAge } };
  const gates = game.gateItems(id, nextTier, nextLevel);
  if (gates.some((x) => !x.ok)) return { ok: false, action, nextTier, nextLevel, cost, block: { kind: 'gate', items: gates }, gates };
  const overCap = Object.keys(cost).filter((r) => {
    const c = game.cap(r);
    return c !== null && cost[r].gt(c);
  });
  const missing = Object.keys(cost).filter((r) => game.res(r).lt(cost[r]));
  if (missing.length) {
    return {
      ok: false,
      action,
      nextTier,
      nextLevel,
      cost,
      block: overCap.length ? { kind: 'cap', res: overCap } : { kind: 'res', missing },
      gates,
    };
  }
  // Runde 3, Phase 3.6: Bauschlange voll (nur bei Knoten mit Bauzeit)
  if (buildTime(game, id, nextLevel) > 0 && game.state.build.queue.length >= queueCap(game))
    return { ok: false, action, nextTier, nextLevel, cost, block: { kind: 'queue' }, gates };
  return { ok: true, action, nextTier, nextLevel, cost, gates };
}

export function buy(game: Game, id: Id): boolean {
  const info = game.buyInfo(id);
  if (!info.ok) return false;
  const paid: Record<Id, ReturnType<typeof D>> = {};
  for (const [r, v] of Object.entries(info.cost)) {
    paid[r] = game.spend(r, v);
    game.addStat('spent:' + r, v);
  }
  game.addStat('buys', D(1));
  // Runde 3, Phase 3.6: Gebäude kosten Zeit – Auftrag in die Bauschlange, das Level kommt beim Fertigstellen
  const sec = buildTime(game, id, info.nextLevel);
  if (sec > 0) {
    startBuild(game, id, info.nextTier, info.nextLevel, sec, paid);
    game.recompute();
    return true;
  }
  finishLevel(game, id, info.nextTier, info.nextLevel, false);
  return true;
}

/**
 * Ein Level ist fertig (Kauf ohne Bauzeit oder fertiger Bauauftrag): Stand setzen, Vorgänger ablösen, melden,
 * Arbeitsplätze besetzen, Entdeckungen prüfen.
 */
export function finishLevel(game: Game, id: Id, tier: number, level: number, built: boolean) {
  const prev = game.node(id);
  const action = prev.level === 0 ? 'hire' : 'level';
  game.state.nodes[id] = { ...prev, tier, level };
  const def = game.nodeById.get(id)!;
  if (action === 'hire' && (def.stage ?? 1) > 1) supersede(game, id);
  // Runde 3, Phase 4: einmalige Gabe beim ersten Level (Saatkörner fürs Feld)
  if (action === 'hire' && def.grant) for (const [r, v] of Object.entries(def.grant)) game.gain(r, D(v));
  // Runde 3, Phase 9: Schmuck würfelt je Level einen Bonus
  if (def.jewel) onJewelLevel(game, def);
  game.events.push({ type: 'level', id, tier, level });
  if (built) game.events.push({ type: 'built', id, tier, level });
  if (action === 'hire' && (def.stage ?? 1) > 1) game.log(`${game.nodeName(id)} löst die vorige Stufe ab.`, 'level');
  else if (action === 'hire') game.log(`${def.name} beginnt mit der Arbeit.`, 'level');
  else if (built) game.log(`${game.nodeName(id)} ist fertig ausgebaut: Level ${level}.`, 'info');
  game.fullWarned.clear();
  game.recompute();
  // Gilden: neue Arbeitsplätze (neues Glied oder neue Stufe) mit freien Bewohnern besetzen
  if (def.job && action !== 'level' && game.state.residents.auto && autoAssign(game)) game.recompute();
  // Runde 3, Phase 3.6: Plätze je Level (Miliz) oder Bauplätze – auch beim Ausbau
  else if (def.job && def.slotsPerLevel && game.state.residents.auto && autoAssign(game)) game.recompute();
  game.checkDiscoveries(false);
}

/**
 * Runde 3, Phase 2.8: Der Nachfolger löst den Vorgänger ab. Der Vorgänger bleibt gebaut (Bedingungen, Karte), wirkt aber
 * nicht mehr (`off`); Bewohner, Auslastung, Rezept- und Werkzeugwahl und Puffer wandern mit.
 */
export function supersede(game: Game, id: Id) {
  const def = game.nodeById.get(id)!;
  const prevId = def.after;
  if (!prevId) return;
  const p = game.state.nodes[prevId];
  const st = game.state.nodes[id];
  if (!p || !st) return;
  p.off = true;
  if (p.load !== undefined) st.load = p.load;
  if (p.tool !== undefined) st.tool = p.tool;
  if (p.recipe !== undefined) st.recipe = p.recipe;
  if (p.buf) st.buf = p.buf;
  delete p.buf;
  for (const r of game.state.residents.list) if (r.at === prevId) r.at = id;
}

/** Name inkl. Stufe, z. B. „Förster II“ oder eigener Stufenname. */
export function nodeName(game: Game, id: Id, tier?: number): string {
  const def = game.nodeById.get(id)!;
  const t = tier ?? def.stage ?? game.node(id).tier;
  if (def.tierNames && def.tierNames[t - 1]) return def.tierNames[t - 1];
  // Runde 3, Phase 2.8: Linien mit nur einer Stufe (z. B. Einheiten – die nächste Einheit ist ein eigener Knoten) ohne „I“
  if ((game.stagesOf.get(def.base ?? id)?.length ?? 1) <= 1) return game.baseName(id);
  return `${game.baseName(id)} ${roman(t)}`;
}

/** Grundname eines Knotens (ohne Stufe); mit `nameBy` abhängig von einer Wahl (Runde 3, Phase 2.5). */
export function baseName(game: Game, id: Id): string {
  const def = game.nodeById.get(id)!;
  if (!def.nameBy) return def.name;
  return def.nameBy.names[game.chosen(def.nameBy.choice) ?? ''] ?? def.name;
}

/** Gewählte Option einer Wahl oder undefined. */
export function chosen(game: Game, id: Id): Id | undefined {
  return game.state.flags['choice:' + id];
}

export function choose(game: Game, id: Id, option: Id): boolean {
  const ch = game.choiceById.get(id);
  if (!ch || game.chosen(id) || !game.isVisible(id)) return false;
  const opt = ch.options.find((o) => o.id === option);
  if (!opt) return false;
  game.state.flags['choice:' + id] = option;
  game.events.push({ type: 'choice', id, option });
  game.log(`${ch.name}: ${opt.name} gewählt.`, 'level');
  game.recompute();
  game.checkDiscoveries(false);
  return true;
}
