import type { CategoryDef, CostDef, Id, NodeDef } from '../engine/types';
import { balance } from './balance';

/**
 * Level n = n Ressourcen (Runde 3, Phase 1; SPIELDESIGN 3, PK 0.6, VERFLECHTUNG 4).
 *
 * Level 1 kostet ein Gut, Level 2 zwei verschiedene … Level 5 fünf verschiedene. Die Reihenfolge je Stufe entsteht aus
 * den bisherigen Daten: Grundkosten der Stufe (das erste Gut ist das Gut für Level 1), dann die alte Kostenleiter
 * (Zweit-Rohstoff, „+L2“, „+L4“, „+L5“ aus weave.ts). Nur Güter, die es in der Epoche der Stufe schon gibt, zählen;
 * fehlen dann Güter bis 5, wird mit Gütern der Epoche aufgefüllt, bevorzugt aus anderen Ästen (`balance.levelFill`).
 * Leiter-Güter einer späteren Epoche kommen nur ans Ende, wenn die Epoche nicht genug hergibt.
 *
 * Ausnahmen (Test `levels.test.ts`, ENTSCHEIDUNGEN.md): Knoten des Vermächtnisses (kosten nur Vermächtnis-Punkte) und
 * gratis Startknoten auf Level 1 (`firstFree`).
 */
export function withLevels(nodes: NodeDef[], categories: CategoryDef[]): NodeDef[] {
  const cat = new Map(categories.map((c) => [c.id, c]));
  const ageOf = (n: NodeDef) => Math.max(n.ring ?? 0, cat.get(n.category)?.ring ?? 1);
  // Epoche, ab der es ein Gut gibt: früheste Epoche eines Knotens, der es herstellt (auch als Nebenprodukt)
  const resAge = new Map<Id, number>([['fame', 1]]);
  const resCats = new Map<Id, Set<Id>>();
  for (const n of nodes)
    for (const e of n.effects) {
      const outs = e.type === 'produce' ? [e.res, ...Object.keys(e.byproducts ?? {})] : e.type === 'convert' ? [...Object.keys(e.output), ...Object.keys(e.byproducts ?? {})] : [];
      for (const r of outs) {
        resAge.set(r, Math.min(resAge.get(r) ?? Infinity, ageOf(n)));
        if (!resCats.has(r)) resCats.set(r, new Set());
        resCats.get(r)!.add(n.category);
      }
    }
  const ageOfRes = (r: Id) => resAge.get(r) ?? 99;
  const legacy = balance.prestige.resource;
  const fill = balance.levelFill;

  return nodes.map((n) => {
    const c = n.cost;
    if (!c.tiers.length || c.tiers.every((t) => Object.keys(t).every((r) => r === legacy))) return n;
    const own = new Set<Id>();
    for (const e of n.effects) {
      if (e.type === 'produce') own.add(e.res);
      if (e.type === 'convert') Object.keys(e.output).forEach((r) => own.add(r));
    }
    const max = Math.min(5, n.maxLevel ?? balance.maxLevel);
    const ladder: Array<[Id, number]> = [];
    for (const [r, v] of Object.entries(c.second ?? {})) ladder.push([r, v]);
    if (c.extras) for (const l of Object.keys(c.extras).map(Number).sort((a, b) => a - b)) for (const [r, v] of Object.entries(c.extras[l])) ladder.push([r, v]);
    const levels = c.tiers.map((base, i) => {
      const age = Math.min(ageOf(n) + i, balance.tierAgeCap);
      const seen = new Set<Id>();
      const cand: Array<[Id, number]> = [];
      for (const [r, v] of [...Object.entries(base), ...ladder]) {
        if (seen.has(r)) continue;
        seen.add(r);
        cand.push([r, v]);
      }
      const [first, ...rest] = cand;
      // Stabil: erst alles, was es in der Epoche der Stufe schon gibt, dann der Rest nach Epoche
      const key = (r: Id) => (ageOfRes(r) <= age ? 0 : ageOfRes(r));
      rest.sort((a, b) => key(a[0]) - key(b[0]));
      const vals = Object.values(base);
      const amount = Math.max(1, Math.round((vals.reduce((a, v) => a + v, 0) / Math.max(1, vals.length)) * fill.share));
      // Güter der eigenen Epoche, reicht das nicht, auch aus früheren Epochen
      const pool = [...new Set(Array.from({ length: Math.min(age, 9) }, (_, k) => fill.perAge[Math.min(age, 9) - k] ?? []).flat())]
        .filter((r) => !seen.has(r) && !own.has(r) && ageOfRes(r) <= age)
        // andere Äste zuerst (stabil: innerhalb gleich, die jüngere Epoche zuerst)
        .sort((a, b) => Number(resCats.get(a)?.has(n.category) ?? false) - Number(resCats.get(b)?.has(n.category) ?? false));
      const now = [first, ...rest.filter(([r]) => ageOfRes(r) <= age)];
      const later = rest.filter(([r]) => ageOfRes(r) > age);
      // Alle Level der Stufe mit Gütern, die es in ihrer Epoche schon gibt: erst auffüllen, spätere Leiter-Güter nur,
      // wenn die Epoche nicht genug hergibt (sonst hinge Level 4/5 bis zur nächsten Epoche fest – Stillstand)
      while (now.length < max && pool.length) now.push([pool.shift()!, amount]);
      const list = [...now, ...later];
      while (list.length < max && pool.length) list.push([pool.shift()!, amount]);
      return list.slice(0, max);
    });
    const { second: _s, extras: _x, ...rest } = c;
    const cost: CostDef = { ...rest, levels };
    return { ...n, cost };
  });
}
