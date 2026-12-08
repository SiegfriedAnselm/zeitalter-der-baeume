// Runde 3, Phase 4 (UMBAU-PLAN 4): Produktionslinien – welcher Knoten liefert welchem Knoten eine Zutat, und läuft es?
// Teil der Klasse Game (../game.ts). Die Oberfläche zeichnet daraus Linien im Baum, auch über Bäume (Kategorien) hinweg.
import type { Id } from '../types';
import type { Game } from '../game';

export type FlowState = 'run' | 'idle' | 'missing';

export interface Flow {
  /** Liefernder Knoten (konkrete Stufe). */
  from: Id;
  /** Abnehmender Knoten (konkrete Stufe). */
  to: Id;
  res: Id;
  /** run = beide laufen (wandernde Punkte), missing = der Abnehmer wartet auf genau dieses Gut (rot), sonst idle. */
  state: FlowState;
}

const running = (game: Game, id: Id): boolean => {
  const m = game.machines[id];
  return !!m && m.limit === 'ok' && m.max.gt(0);
};

/**
 * Lieferbeziehungen zwischen gebauten, wirkenden Knoten (Abnehmer gebaut; Lieferant gebaut – fehlt jeder gebaute
 * Lieferant, eine rote Linie vom sichtbaren Lieferanten). `cat` begrenzt auf Linien, die diese Kategorie berühren.
 */
export function flows(game: Game, cat?: Id): Flow[] {
  const out: Flow[] = [];
  const seen = new Set<string>();
  const active = new Set(game.activeNodes.map((n) => n.id));
  for (const r of game.recipes) {
    if (!active.has(r.node)) continue;
    const to = r.node;
    const toCat = game.nodeById.get(to)!.category;
    const m = game.machines[to];
    for (const res of Object.keys(r.input)) {
      const makers = game.recipes.filter((x) => x.output[res] !== undefined || x.byproducts[res] !== undefined);
      const built = makers.filter((x) => active.has(x.node) && x.node !== to);
      const list = built.length ? built : makers.filter((x) => x.node !== to && game.isVisible(x.node) && (game.nodeById.get(x.node)!.stage ?? 1) === 1).slice(0, 1);
      for (const mk of list) {
        const from = mk.node;
        if (cat && toCat !== cat && game.nodeById.get(from)!.category !== cat) continue;
        const key = `${from}>${to}>${res}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const starving = !!m && m.limit === 'input' && m.limitRes === res;
        const state: FlowState = !built.length || starving ? 'missing' : running(game, from) && running(game, to) ? 'run' : 'idle';
        out.push({ from, to, res, state });
      }
    }
  }
  return out;
}
