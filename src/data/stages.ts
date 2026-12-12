// Runde 3, Phase 2.8: Stufen als eigene Knoten.
//
// Aus jedem Knoten mit mehreren Stufen werden eigene Knoten erzeugt: Stufe I behält die Kennung, Stufe T heißt
// `<id>_t<T>`, steht im Ring der Epoche, die sie freischaltet (früher die Stufen-Sperre `tierAgeCap`), hängt am
// Vorgänger (`after`) und erscheint, wenn der Vorgänger fertig gelevelt ist. Kosten, Effekte, Verschleiß und Hürden
// bleiben die der Stufe (der Knoten trägt seine Stufe fest in `stage`), damit Balancing und Kostenleitern gleich bleiben.
// Bedingungen auf „Knoten X ab Stufe T“ werden auf den Stufen-Knoten umgeschrieben.
import type { Balance, CategoryDef, Id, NodeDef } from '../engine/types';

import { stageId } from '../engine/formulas';
export { stageId };

/** Epoche der Stufe T eines Knotens mit Start-Epoche `ring` (wie bisher die Stufen-Sperre). */
export const stageRing = (ring: number, stage: number, b: Balance): number => Math.min(ring + stage - 1, b.tierAgeCap);

/** Wie viele Stufen hat der Knoten? `maxTier`, sonst bis zur Epoche `tierAgeCap` (je Epoche eine). */
export function stageCount(n: NodeDef, ring: number, b: Balance): number {
  return Math.max(1, Math.min(n.maxTier ?? Infinity, b.tierAgeCap - ring + 1));
}

/** Beruf eines Knotens in einer Epoche: `jobFrom` überschreibt den Grundberuf ab seiner Epoche. */
export function jobAtEpoch(n: NodeDef, epoch: number): Id | undefined {
  let job = n.job;
  for (const [e, j] of Object.entries(n.jobFrom ?? {}).sort((a, c) => Number(a[0]) - Number(c[0]))) if (Number(e) <= epoch) job = j;
  return job;
}

export function splitStages(nodes: NodeDef[], categories: CategoryDef[], b: Balance): { nodes: NodeDef[]; count: Map<Id, number> } {
  const catRing = new Map(categories.map((c) => [c.id, c.ring]));
  const out: NodeDef[] = [];
  const count = new Map<Id, number>();
  for (const n of nodes) {
    const ring = Math.max(n.ring ?? 0, catRing.get(n.category) ?? 1);
    const S = stageCount(n, ring, b);
    count.set(n.id, S);
    const maxL = n.maxLevel ?? b.maxLevel;
    // `maxTier` bleibt (Anzahl Stufen der Linie); die Engine kauft je Knoten nur noch Level
    out.push({ ...n, stage: 1, base: n.id });
    for (let T = 2; T <= S; T++) {
      const prev = stageId(n.id, T - 1);
      const name = n.tierNames?.[T - 1] ?? n.name;
      out.push({
        ...n,
        id: stageId(n.id, T),
        name,
        stage: T,
        base: n.id,
        ring: stageRing(ring, T, b),
        // Runde 3, Phase 6.3: Beruf ab einer Epoche (z. B. Töpferei ab der Bronzezeit beim Töpfer)
        ...(n.jobFrom ? { job: jobAtEpoch(n, stageRing(ring, T, b)) } : {}),
        after: prev,
        firstFree: false,
        unlock: { node: prev, level: maxL },
        tease: { node: prev },
        hint: `${n.tierNames?.[T - 2] ?? n.name} auf Level ${maxL}.`,
        discoverText: `Neue Stufe: ${n.tierNames?.[T - 1] ?? n.name} ${T > 1 && !n.tierNames?.[T - 1] ? roman(T) : ''}`.trim() + '.',
      });
    }
  }
  // Bedingungen „Knoten X ab Stufe T“ → Stufen-Knoten (fehlt die Stufe: höchste Stufe fertig gelevelt)
  const rewritten = out.map((n) => rewriteConds(n, count, b));
  return { nodes: fitStageGates(rewritten, catRing, b), count };
}

/**
 * Hürden, die nach dem Umschreiben auf einen Stufen-Knoten einer späteren Epoche zeigen als die gesperrte Stufe,
 * auf die letzte Stufe kürzen, die es in der Epoche schon gibt (fertig gelevelt) – sonst wäre z. B. Holzfäller II
 * (Epoche 2) erst mit Förster II (Epoche 3) kaufbar.
 */
function fitStageGates(nodes: NodeDef[], catRing: Map<Id, number>, b: Balance): NodeDef[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const ep = (n: NodeDef) => Math.max(n.ring ?? 0, catRing.get(n.category) ?? 1);
  const fit = (c: any, epoch: number): any => {
    if (Array.isArray(c)) return c.map((x) => fit(x, epoch));
    if (!c || typeof c !== 'object') return c;
    if (typeof c.node === 'string') {
      let t = byId.get(c.node);
      if (!t || ep(t) <= epoch) return c;
      while (t && (t.stage ?? 1) > 1 && ep(t) > epoch) t = t.after ? byId.get(t.after) : undefined;
      if (!t || ep(t) > epoch) return c;
      return { ...c, node: t.id, level: t.maxLevel ?? b.maxLevel };
    }
    const o: any = {};
    for (const [k, v] of Object.entries(c)) o[k] = fit(v, epoch);
    return o;
  };
  return nodes.map((n) => {
    if (!n.gates) return n;
    const e = ep(n);
    const level: Record<number, any> = {};
    for (const [k, c] of Object.entries(n.gates.level ?? {})) level[Number(k)] = fit(c, e);
    const tier: Record<number, any> = {};
    for (const [k, c] of Object.entries(n.gates.tier ?? {})) tier[Number(k)] = Number(k) === (n.stage ?? 1) ? fit(c, e) : c;
    return { ...n, gates: { level, tier } };
  });
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const roman = (n: number) => ROMAN[n] ?? String(n);

/** Schreibt in einem beliebigen Inhalt alle Bedingungen `{ node, tier }` auf die Stufen-Knoten um (rekursiv). */
export function rewriteConds<T>(x: T, count: Map<Id, number>, b: Balance): T {
  const walk = (v: any): any => {
    if (Array.isArray(v)) return v.map(walk);
    if (!v || typeof v !== 'object') return v;
    if (typeof v.node === 'string' && typeof v.tier === 'number') {
      const S = count.get(v.node) ?? 1;
      const { tier, ...rest } = v as { node: Id; tier: number; level?: number };
      if (tier <= 1) return rest;
      if (tier <= S) return { ...rest, node: stageId(v.node, tier) };
      return { ...rest, node: stageId(v.node, S), level: b.maxLevel };
    }
    const o: any = {};
    for (const [k, val] of Object.entries(v)) o[k] = walk(val);
    return o;
  };
  return walk(x);
}
