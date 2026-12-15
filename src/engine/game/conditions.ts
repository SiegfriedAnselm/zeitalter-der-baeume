// Bedingungen, Sichtbarkeit/Nebel („???“), Entdecken, Hürden und Benötigt-Liste.
// Teil der Klasse Game (../game.ts): Game reicht die Methoden hierher weiter (Runde 3, Phase 2.4).
import type { Cond, Id } from '../types';
import { bestJobLevel, mainJobCount } from '../residents';
import { stageId } from '../formulas';

import type { Game, ReqItem } from '../game';

export function check(game: Game, c: Cond | undefined): boolean {
  if (c === undefined || c === true) return true;
  if ('all' in c) return c.all.every((x) => game.check(x));
  if ('any' in c) return c.any.some((x) => game.check(x));
  if ('not' in c) return !game.check(c.not);
  if ('stat' in c) return game.stat(c.stat).gte(c.gte);
  if ('res' in c) return game.res(c.res).gte(c.gte);
  if ('node' in c) {
    // Runde 3, Phase 2.8: Stufen sind eigene Knoten (Inhalte schreiben `tier` um; hier nur zur Sicherheit)
    const n = game.node(c.tier && c.tier > 1 ? stageId(c.node, c.tier) : c.node);
    return n.level >= (c.level ?? 1);
  }
  if ('levels' in c) return game.totalLevels >= c.levels;
  if ('age' in c) return game.state.age >= c.age;
  if ('flag' in c) {
    const f = game.state.flags[c.flag];
    return c.eq === undefined ? f !== undefined : f === c.eq;
  }
  if ('visible' in c) return game.isVisible(c.visible);
  if ('jobLevel' in c) return bestJobLevel(game, c.jobLevel) >= c.gte;
  if ('mainJobs' in c) return mainJobCount(game) >= c.mainJobs;
  if ('promotions' in c) return game.stat('promotions').gte(c.promotions);
  if ('researchLevels' in c) return game.researchLevelSum() >= c.researchLevels;
  if ('energized' in c) return game.energizedCount(c.kind) >= c.energized;
  if ('soldiers' in c) return soldierCount(game, c.unit, c.cls) >= c.soldiers;
  if ('teams' in c) return game.teamsAtWork() >= c.teams;
  if ('carriers' in c) return game.carriersAtWork() >= c.carriers;
  if ('residents' in c) return game.state.residents.list.length >= c.residents;
  if ('wave' in c) return game.state.waves.best >= c.wave;
  if ('atLeast' in c) return c.of.filter((x) => game.check(x)).length >= c.atLeast;
  return false;
}

/**
 * Fortschritt zu einer Bedingung (für Hinweise wie „14 / 20 Bäume gepflanzt“).
 * Liefert den am wenigsten erfüllten Teil einer einfachen Bedingung.
 */
export function condProgress(game: Game, c: Cond | undefined): { cur: number; need: number; cond: Cond } | null {
  if (c === undefined || c === true) return null;
  if ('all' in c) {
    let worst: { cur: number; need: number; cond: Cond } | null = null;
    for (const x of c.all) {
      if (game.check(x)) continue;
      const p = game.condProgress(x);
      if (p && (!worst || p.cur / p.need < worst.cur / worst.need)) worst = p;
    }
    return worst;
  }
  if ('stat' in c) return { cur: game.stat(c.stat).toNumber(), need: c.gte, cond: c };
  if ('res' in c) return { cur: game.res(c.res).toNumber(), need: c.gte, cond: c };
  if ('levels' in c) return { cur: game.totalLevels, need: c.levels, cond: c };
  if ('residents' in c) return { cur: game.state.residents.list.length, need: c.residents, cond: c };
  if ('wave' in c) return { cur: game.state.waves.best, need: c.wave, cond: c };
  if ('jobLevel' in c) return { cur: bestJobLevel(game, c.jobLevel), need: c.gte, cond: c };
  if ('mainJobs' in c) return { cur: mainJobCount(game), need: c.mainJobs, cond: c };
  if ('promotions' in c) return { cur: game.stat('promotions').toNumber(), need: c.promotions, cond: c };
  if ('researchLevels' in c) return { cur: game.researchLevelSum(), need: c.researchLevels, cond: c };
  if ('energized' in c) return { cur: game.energizedCount(c.kind), need: c.energized, cond: c };
  if ('soldiers' in c) return { cur: soldierCount(game, c.unit, c.cls), need: c.soldiers, cond: c };
  if ('teams' in c) return { cur: game.teamsAtWork(), need: c.teams, cond: c };
  if ('carriers' in c) return { cur: game.carriersAtWork(), need: c.carriers, cond: c };
  if ('atLeast' in c) return { cur: c.of.filter((x) => game.check(x)).length, need: c.atLeast, cond: c };
  if ('node' in c) {
    const n = game.node(c.tier && c.tier > 1 ? stageId(c.node, c.tier) : c.node);
    const want = c.level ?? 1;
    return { cur: Math.min(n.level, want), need: want, cond: c };
  }
  return null;
}

/** Runde 3, Phase 6: ausgebildete Soldaten einer Einheit (oder aller Einheiten); Phase 10: oder einer Klasse (Reiterei). */
export function soldierCount(game: Game, unit?: Id, cls?: Id): number {
  let n = 0;
  for (const [id, t] of Object.entries(game.state.army.units)) {
    if (unit && id !== unit) continue;
    if (cls && game.content.combat.units.find((u) => u.id === id)?.cls !== cls) continue;
    n += t.plain + t.geared;
  }
  return n;
}

/** Heureka-Ziel mit Bibliotheks-Bonus: Mengen-Ziele (Zähler, Bestand) sinken um `eureka%` (höchstens −50 %). */
export function eurekaCond(game: Game, c: Cond): Cond {
  const f = Math.max(0.5, 1 + (game.stats['eureka%'] ?? 0));
  if (f === 1 || c === true) return c;
  if ('stat' in c) return { stat: c.stat, gte: Math.ceil(c.gte * f) };
  if ('res' in c) return { res: c.res, gte: Math.ceil(c.gte * f) };
  if ('all' in c) return { all: c.all.map((x) => game.eurekaCond(x)) };
  if ('any' in c) return { any: c.any.map((x) => game.eurekaCond(x)) };
  return c;
}

/** Sichtbar = Bedingung erfüllt und Elternteil sichtbar. Einmal sichtbar bleibt sichtbar. */
export function isVisible(game: Game, id: Id): boolean {
  if (game.state.discovered[id] !== undefined) return true;
  const cached = game.visCache.get(id);
  if (cached !== undefined) return cached;
  game.visCache.set(id, false); // Schutz gegen Zyklen
  let v = false;
  const realm = game.realmById.get(id);
  const cat = game.catById.get(id);
  const node = game.nodeById.get(id);
  const choice = game.choiceById.get(id);
  const research = game.researchById.get(id);
  if (research)
    v = game.isVisible(research.category) && game.state.age >= research.ring && (research.requires ?? []).every((r) => game.isResearched(r));
  if (choice) v = game.isVisible(choice.category) && game.check(choice.unlock);
  if (realm) v = game.check(realm.unlock);
  else if (cat) v = game.isVisible(cat.realm) && game.state.age >= cat.ring && game.check(cat.unlock);
  else if (node) {
    const prev = game.prevStep.get(node.id);
    // Gebautes bleibt sichtbar (z. B. wenn sich Freischaltbedingungen durch ein Update ändern).
    // Runde 3: Ein Knoten mit eigener Epoche (`ring`) erscheint erst in dieser Epoche – auch in einer früheren Kategorie
    const ageOk = game.state.age >= (node.ring ?? 0);
    v = (game.isBuilt(node.id) && game.isVisible(node.category)) || (game.isVisible(node.category) && ageOk && (!prev || game.isBuilt(prev)) && game.check(node.unlock));
  }
  game.visCache.set(id, v);
  return v;
}

/**
 * Als „???“ angedeutet: noch nicht sichtbar, aber ein direkter Nachbar
 * (Vorgänger in der Reihenfolge) ist sichtbar – oder eigene tease-Bedingung.
 */
export function isTeased(game: Game, id: Id): boolean {
  if (game.isVisible(id)) return false;
  // Runde 3, Phase 2.5: Andeutungen höchstens eine Epoche voraus (Spieltest 0.8.0, Bild 5, 7, 12)
  if (!game.withinReach(id)) return false;
  const realm = game.realmById.get(id);
  if (realm) {
    if (realm.tease) return game.check(realm.tease);
    // Nebel: Äste eines späteren Zeitalter-Rings bleiben ganz verborgen
    if (realm.ring > game.state.age) return false;
    const list = game.content.realms;
    const i = list.indexOf(realm);
    return i > 0 && game.isVisible(list[i - 1].id) && game.firstHiddenIndex(list) === i;
  }
  const cat = game.catById.get(id);
  if (cat) {
    if (!game.isVisible(cat.realm)) return false;
    if (cat.tease) return game.check(cat.tease);
    // Nebel: Ein Zeitalter-Ring ist erst sichtbar, wenn man in diesem Zeitalter ist.
    if (cat.ring > game.state.age) return false;
    const list = game.catsOfRealm.get(cat.realm)!;
    const i = list.indexOf(cat);
    return i > 0 && game.isVisible(list[i - 1].id);
  }
  const research = game.researchById.get(id);
  if (research) {
    if (!game.isVisible(research.category) || research.ring > game.state.age) return false;
    const req = research.requires ?? [];
    // „???“, sobald alle Voraussetzungen sichtbar sind – also genau einen Schritt entfernt
    return req.every((r) => game.isVisible(r));
  }
  const node = game.nodeById.get(id);
  if (node) {
    if (!game.isVisible(node.category)) return false;
    if (node.tease) return game.check(node.tease);
    const prev = game.prevStep.get(node.id);
    if (prev) return game.isVisible(prev);
    // Runde 3, Phase 2.8: Stufen-Knoten zählen hier nicht mit (sie haben ihr eigenes `tease` am Vorgänger)
    const list = game.nodesOfCat.get(node.category)!.filter((n) => (n.stage ?? 1) === 1);
    const i = list.indexOf(node);
    return i > 0 && game.isVisible(list[i - 1].id);
  }
  return false;
}

/** Epoche, in der ein Reich, eine Kategorie, ein Knoten oder eine Forschung erscheint. */
export function epochOf(game: Game, id: Id): number {
  const realm = game.realmById.get(id);
  if (realm) return realm.ring;
  const cat = game.catById.get(id);
  if (cat) return cat.ring;
  const research = game.researchById.get(id);
  if (research) return research.ring;
  const node = game.nodeById.get(id);
  if (node) return Math.max(node.ring ?? 0, game.catById.get(node.category)?.ring ?? 1);
  return 1;
}

/** Darf als „???“ angedeutet werden: höchstens eine Epoche über der aktuellen. */
export function withinReach(game: Game, id: Id): boolean {
  return game.epochOf(id) <= game.state.age + 1;
}

export function firstHiddenIndex<T extends { id: Id }>(game: Game, list: T[]): number {
  return list.findIndex((x) => !game.isVisible(x.id));
}

export function isResourceKnown(game: Game, id: Id): boolean {
  return game.state.discovered['res:' + id] !== undefined;
}

export function checkDiscoveries(game: Game, silent: boolean) {
  game.visCache.clear();
  const disc = game.state.discovered;
  const t = game.state.time;
  const found = (id: Id, kind: 'realm' | 'category' | 'node', name: string, text?: string) => {
    disc[id] = t;
    if (!silent) {
      game.events.push({ type: 'discover', id, kind, name });
      game.log(text ?? `Neu entdeckt: ${name}`, 'discover');
    }
  };
  for (const r of game.content.realms)
    if (disc[r.id] === undefined && game.isVisible(r.id)) found(r.id, 'realm', r.name, r.discoverText ?? `Neues Reich: ${r.name}`);
  for (const c of game.content.categories)
    if (disc[c.id] === undefined && game.isVisible(c.id)) found(c.id, 'category', c.name, c.discoverText);
  for (const n of game.content.nodes)
    // Runde 3, Phase 2.8: eine Stufe erscheint erst, wenn ihr Vorgänger gebaut ist – spart die Prüfung der vielen Stufen
    if (disc[n.id] === undefined && ((n.stage ?? 1) === 1 || (game.state.nodes[n.after!]?.level ?? 0) > 0) && game.isVisible(n.id)) found(n.id, 'node', n.name, n.discoverText);
  for (const c of game.content.choices)
    if (disc[c.id] === undefined && game.isVisible(c.id)) found(c.id, 'node', c.name, c.discoverText);
  for (const r of game.content.research) {
    if (disc[r.id] === undefined && game.isVisible(r.id)) {
      disc[r.id] = t;
      if (!silent) game.events.push({ type: 'discover', id: r.id, kind: 'research', name: r.name });
    }
    const rs = game.state.research;
    if (r.eureka && rs.eureka[r.id] === undefined && rs.done[r.id] === undefined && game.check(game.eurekaCond(r.eureka.cond))) {
      rs.eureka[r.id] = t;
      if (!silent) {
        game.events.push({ type: 'eureka', id: r.id, name: r.name, text: r.eureka.text });
        game.log(`Heureka! ${r.eureka.text} – „${r.name}“ braucht nur noch die halbe Zeit.`, 'discover');
      }
    }
  }
  for (const r of game.content.resources) {
    const key = 'res:' + r.id;
    if (disc[key] === undefined && game.res(r.id).gt(0)) {
      disc[key] = t;
      if (!silent) game.events.push({ type: 'discover', id: r.id, kind: 'resource', name: r.name });
    }
  }
}

/** Hürden-Bedingung für den Kauf von Stufe/Level (Level-Hürde gilt auf jeder Stufe, Stufen-Hürde beim Wechsel). */
export function gateCond(game: Game, id: Id, tier: number, level: number): Cond | undefined {
  const g = game.nodeById.get(id)?.gates;
  if (!g) return undefined;
  const parts: Cond[] = [];
  if (level === 1 && tier > 1 && g.tier?.[tier]) parts.push(g.tier[tier]);
  if (g.level?.[level]) parts.push(g.level[level]);
  return parts.length === 0 ? undefined : parts.length === 1 ? parts[0] : { all: parts };
}

/** Einträge der Hürden für den nächsten Kauf (leer = keine Hürde). */
export function gateItems(game: Game, id: Id, tier: number, level: number): ReqItem[] {
  return game.reqItems(game.gateCond(id, tier, level));
}

/** Bedingung in einzelne Einträge zerlegen (für die „Benötigt“-Liste). */
export function reqItems(game: Game, c: Cond | undefined): ReqItem[] {
  if (c === undefined || c === true) return [];
  if ('all' in c) return c.all.flatMap((x) => game.reqItems(x));
  if ('any' in c) {
    const items = c.any.flatMap((x) => game.reqItems(x));
    return [{ kind: 'any', items, ok: items.some((i) => i.ok) }];
  }
  if ('atLeast' in c) {
    const items = c.of.flatMap((x) => game.reqItems(x));
    return [{ kind: 'any', items, ok: game.check(c), need: c.atLeast }];
  }
  const ok = game.check(c);
  const p = game.condProgress(c);
  return [{ kind: 'cond', cond: c, ok, cur: p?.cur, need: p?.need }];
}

/** Was fehlt, damit ein Element sichtbar wird: Vorgänger, Zeitalter-Ring, eigene Bedingung. */
export function requirements(game: Game, id: Id): ReqItem[] {
  const out: ReqItem[] = [];
  const node = game.nodeById.get(id);
  const cat = game.catById.get(id);
  const realm = game.realmById.get(id);
  const research = game.researchById.get(id);
  if (node) {
    const prev = game.prevStep.get(id);
    const catRing = game.catById.get(node.category)?.ring ?? 1;
    if ((node.ring ?? 0) > Math.max(1, catRing)) out.push(...game.reqItems({ age: node.ring! }));
    if (prev) out.push(...game.reqItems({ node: prev }));
    out.push(...game.reqItems(node.unlock));
  } else if (cat) {
    if (cat.ring > 1) out.push(...game.reqItems({ age: cat.ring }));
    out.push(...game.reqItems(cat.unlock));
  } else if (realm) {
    out.push(...game.reqItems(realm.unlock));
  } else if (research) {
    if (research.ring > 1) out.push(...game.reqItems({ age: research.ring }));
    for (const q of research.requires ?? []) out.push(...game.reqItems({ flag: 'research:' + q }));
  }
  // Runde 3, Phase 2.5: dieselbe Bedingung nur einmal (z. B. „Zeitalter: Bronzezeit“ aus Ring und Freischaltung, Bild 5)
  const seen = new Set<string>();
  return out.filter((i) => {
    if (i.kind !== 'cond') return true;
    const key = JSON.stringify(i.cond);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
