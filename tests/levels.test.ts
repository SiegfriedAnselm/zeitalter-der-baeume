import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { levelCost } from '../src/engine/formulas';

/**
 * Runde 3, Phase 1: Level n = n Ressourcen. Level 1 kostet ein Gut, Level 5 fünf verschiedene (höchstens so viele,
 * wie der Knoten Level hat). Ausnahmen (ENTSCHEIDUNGEN.md): Vermächtnis-Knoten (nur Vermächtnis-Punkte) und der gratis
 * Startknoten auf Level 1.
 */
describe('Level n = n Ressourcen', () => {
  const legacy = content.balance.prestige.resource;
  const isLegacy = (id: string) => content.nodes.find((n) => n.id === id)!.cost.tiers.every((t) => Object.keys(t).every((r) => r === legacy));

  // Runde 3, Phase 2.9: Stufe T kostet auf Level L min(5, L + T − 1) Güter (Stufe II Level 1 = zwei Güter)
  it('jeder Knoten kostet auf Level n genau n verschiedene Güter (ab Stufe II je Stufe eines mehr)', () => {
    const bad: string[] = [];
    for (const n of content.nodes) {
      if (isLegacy(n.id)) continue;
      const tiers = Math.max(1, n.cost.levels?.length ?? 0);
      const maxL = Math.min(5, n.maxLevel ?? content.balance.maxLevel);
      for (let T = 1; T <= Math.min(tiers, n.maxTier ?? 99); T++)
        for (let L = 1; L <= maxL; L++) {
          if (n.firstFree && T === 1 && L === 1) continue;
          const k = Object.keys(levelCost(n, T, L, content.balance)).length;
          const want = Math.min(maxL, L + (T - 1) * (content.balance.stageExtraGoods ?? 0));
          if (k !== want) bad.push(`${n.id} T${T} L${L}: ${k}`);
        }
    }
    expect(bad).toEqual([]);
  });

  it('Level 1–3 brauchen nur Güter, die es in der Epoche der Stufe schon gibt', () => {
    const g = content;
    const cat = new Map(g.categories.map((c) => [c.id, c.ring]));
    const first = new Map<string, number>([['fame', 1]]);
    for (const r of g.recipes ?? []) for (const o of [...Object.keys(r.output), ...Object.keys(r.byproducts)]) first.set(o, Math.min(first.get(o) ?? 99, r.age));
    const bad: string[] = [];
    for (const n of g.nodes) {
      const age = Math.max(n.ring ?? 0, cat.get(n.category) ?? 1);
      const l = n.cost.levels?.[0];
      if (!l) continue;
      for (const [r] of l.slice(0, 3)) if ((first.get(r) ?? 99) > age && !Object.keys(n.cost.tiers[0]).includes(r)) bad.push(`${n.id}: ${r}`);
    }
    expect(bad).toEqual([]);
  });
});
