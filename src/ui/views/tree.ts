// Runde 3, Phase 2.7: Eltern im Baum (datengetrieben) und Anordnung der Baum-Elemente.
import type { Game } from '../../engine/game';
import { feedsInto } from '../../engine/formulas';
import type { CategoryDef, Id, NodeDef } from '../../engine/types';
import { itemBox, radialLayout, type LayoutResult } from '../layout';
import type { RItem } from '../RadialTree';

export interface TreeLinks {
  parent: Map<Id, Id | undefined>;
  /** Weitere Lieferanten als dünne Querverbindung (von → nach). */
  links: Array<[Id, Id]>;
}

/** Läuft vom Kandidaten über die schon gesetzten Eltern zurück zu `id`? */
function wouldCycle(parent: Map<Id, Id | undefined>, id: Id, cand: Id): boolean {
  const seen = new Set<Id>();
  for (let q: Id | undefined = cand; q; q = parent.get(q)) {
    if (q === id) return true;
    if (seen.has(q)) return true;
    seen.add(q);
  }
  return false;
}

const catCache = new WeakMap<Game['content'], Map<string, TreeLinks>>();

/**
 * Eltern eines Knotens in seiner Kategorie:
 * 1) ein Knoten derselben Kategorie, der eine Zutat liefert (erster passender, nicht aus einer späteren Epoche, ohne Zyklus),
 * 2) sonst der Vorgänger in der Kette (`prevStep`), 3) bei Einheiten und ihren Werten der Kopf der Gruppe, 4) sonst die Mitte.
 * Stufen-Knoten (Phase 2.8) hängen immer an ihrer vorigen Stufe.
 */
export function nodeParents(g: Game, nodes: NodeDef[]): TreeLinks {
  // Nur Inhalte (Zutaten, Epochen, Vorgänger) – zwischengespeichert wie bei den Kategorien
  const key = 'n:' + nodes.map((n) => n.id).join(',');
  let m = catCache.get(g.content);
  if (!m) catCache.set(g.content, (m = new Map()));
  const hit = m.get(key);
  if (hit) return hit;
  const res = nodeParentsRaw(g, nodes);
  m.set(key, res);
  return res;
}

function nodeParentsRaw(g: Game, nodes: NodeDef[]): TreeLinks {
  const parent = new Map<Id, Id | undefined>();
  const links: Array<[Id, Id]> = [];
  const ids = new Set(nodes.map((n) => n.id));
  for (const n of nodes) {
    // Runde 3, Phase 2.8: Stufe II, III … hängt immer an ihrem Vorgänger (Holzlager I → II); Zulieferer nur an Stufe I
    if ((n.stage ?? 1) > 1 && n.after && ids.has(n.after)) {
      parent.set(n.id, n.after);
      continue;
    }
    const ep = g.epochOf(n.id);
    const sup = nodes.filter((m) => m !== n && g.epochOf(m.id) <= ep && feedsInto(m, n));
    let p = sup.find((m) => !wouldCycle(parent, n.id, m.id))?.id;
    if (!p) {
      const prev = g.prevStep.get(n.id);
      if (prev && ids.has(prev) && !wouldCycle(parent, n.id, prev)) p = prev;
    }
    if (!p && n.group) {
      const head = nodes.find((m) => m !== n && m.group === n.group);
      if (head && !wouldCycle(parent, n.id, head.id)) p = head.id;
    }
    parent.set(n.id, p);
    for (const m of sup) if (m.id !== p) links.push([m.id, n.id]);
  }
  return { parent, links };
}

/** Knoten, die zu einer Kategorie gehören – bei Gilden auch die Kettenglieder ihres Berufs. */
function members(g: Game, c: CategoryDef): NodeDef[] {
  // Runde 3, Phase 2.8: Stufe I steht für die ganze Linie (Stufen liefern dieselben Güter)
  const own = (g.nodesOfCat.get(c.id) ?? []).filter((n) => (n.stage ?? 1) === 1);
  return c.job ? [...own, ...g.content.nodes.filter((n) => n.job === c.job && (n.stage ?? 1) === 1)] : own;
}


/** Eltern einer Kategorie im Reich: eine Kategorie desselben Reichs, deren Knoten eine Zutat liefern (sonst die Mitte). */
export function catParents(g: Game, cats: CategoryDef[]): TreeLinks {
  // Hängt nur von den Inhalten und der Auswahl der Kategorien ab – zwischengespeichert (Neuzeichnen je Takt)
  const key = cats.map((c) => c.id).join(',');
  let m = catCache.get(g.content);
  if (!m) catCache.set(g.content, (m = new Map()));
  const hit = m.get(key);
  if (hit) return hit;
  const res = catParentsRaw(g, cats);
  m.set(key, res);
  return res;
}

function catParentsRaw(g: Game, cats: CategoryDef[]): TreeLinks {
  const parent = new Map<Id, Id | undefined>();
  const links: Array<[Id, Id]> = [];
  const mem = new Map(cats.map((c) => [c.id, members(g, c)]));
  for (const c of cats) {
    const mine = mem.get(c.id)!;
    const sup = cats.filter(
      (d) => d !== c && d.ring <= c.ring && mem.get(d.id)!.some((m) => mine.some((n) => n !== m && !mine.includes(m) && feedsInto(m, n))),
    );
    const p = sup.find((d) => !wouldCycle(parent, c.id, d.id))?.id;
    parent.set(c.id, p);
    for (const d of sup) if (d.id !== p) links.push([d.id, c.id]);
  }
  return { parent, links };
}

/** Nächster gezeigter Vorfahr (versteckte Knoten werden übersprungen). */
export function shownParent(t: TreeLinks, id: Id, shown: Set<Id>): Id | undefined {
  const seen = new Set<Id>();
  for (let q = t.parent.get(id); q; q = t.parent.get(q)) {
    if (seen.has(q)) return undefined;
    seen.add(q);
    if (shown.has(q)) return q;
  }
  return undefined;
}

const cache = new Map<string, LayoutResult>();

/**
 * Winkel und Ringradien für die Baum-Elemente (zwischengespeichert: neu nur, wenn sich Knoten, Ringe, Eltern oder
 * Namen ändern – die Untertitel zählen mit fester Breite, damit ein Level-Kauf nichts verschiebt).
 */
export function arrange(items: RItem[], ringNs: number[], discR = 44): { items: RItem[]; radii: Record<number, number> } {
  const key = ringNs.join(',') + '|' + items.map((i) => `${i.id}:${i.ring}:${i.parent ?? ''}:${i.tease ? '?' : i.label}`).join(';');
  let L = cache.get(key);
  if (!L) {
    L = radialLayout(
      items.map((i) => ({ id: i.id, ring: i.ring, parent: i.parent, ...itemBox(i.tease ? '???' : i.label, i.tease ? undefined : 'Level 10 / 10', discR) })),
      ringNs,
      { base: (k) => 180 + (k - 1) * 115, ringGap: 100, emptyGap: 36, pad: 10, center: 64 },
    );
    if (cache.size > 60) cache.clear();
    cache.set(key, L);
  }
  return { items: items.map((i) => ({ ...i, angle: L!.angle[i.id] ?? 0 })), radii: L.radius };
}
