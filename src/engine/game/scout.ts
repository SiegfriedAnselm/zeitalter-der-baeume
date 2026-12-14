// Runde 3, Phase 9 (DE „Aufklärung“): Stufen 0–10 als levelbare Knoten mit laufender Versorgung. Es zählt die höchste
// gebaute Stufe, deren Versorgung da ist; nur sie verbraucht. Bis Stufe 6 zeigt die Vorschau Schätzungen (die echte
// Welle liegt in der Spanne), ab Stufe 7 die genaue Zusammensetzung. Inhaltsfrei: Stufen und Versorgung in den Daten.
import type { Game } from '../game';
import type { Id, NodeDef } from '../types';
import { D } from '../num';

const cache = new WeakMap<object, NodeDef[]>();

/** Knoten der Aufklärungsstufen, höchste Stufe zuerst. */
export function scoutNodes(game: Game): NodeDef[] {
  let list = cache.get(game.content);
  if (!list) {
    list = game.content.nodes.filter((n) => n.scout).sort((a, b) => b.scout!.stage - a.scout!.stage);
    cache.set(game.content, list);
  }
  return list;
}

/** Knoten einer Stufe (oder undefined). */
export function scoutNode(game: Game, stage: number): NodeDef | undefined {
  return scoutNodes(game).find((n) => n.scout!.stage === stage);
}

/** Aktive Stufe (0 = keine Aufklärung) und das Level ihres Knotens. */
export function scoutStage(game: Game): { stage: number; level: number; node?: NodeDef } {
  const stage = game.state.scout?.stage ?? 0;
  const node = stage ? scoutNode(game, stage) : undefined;
  if (!node || !game.isBuilt(node.id)) return { stage: 0, level: 0 };
  return { stage, level: game.node(node.id).level, node };
}

/** Fehlt die Versorgung dieser Stufe für `dt` Sekunden? (Gut → fehlende Menge) */
function shortOf(game: Game, n: NodeDef, dt: number): Id[] {
  return Object.entries(n.scout!.upkeep).filter(([r, v]) => game.res(r).lt(D((v * dt) / 60))).map(([r]) => r);
}

/** Gebaute Stufe, deren Versorgung fehlt (für die Anzeige im Knoten-Blatt). */
export function scoutShort(game: Game, id: Id): Id[] {
  const n = game.nodeById.get(id);
  if (!n?.scout || !game.isBuilt(id)) return [];
  return shortOf(game, n, 60);
}

/** Je Tick: höchste versorgte Stufe wählen und ihre Versorgung verbrauchen; Wechsel ins Protokoll. */
export function tickScout(game: Game, dt: number) {
  if (dt <= 0) return;
  const st = game.state.scout;
  let stage = 0;
  for (const n of scoutNodes(game)) {
    if (!game.isBuilt(n.id)) continue;
    // Aufsteigen erst mit Vorrat für eine Minute (sonst springt die Stufe bei knapper Versorgung hin und her)
    if (shortOf(game, n, n.scout!.stage > st.stage ? Math.max(dt, 60) : dt).length) continue;
    for (const [r, v] of Object.entries(n.scout!.upkeep)) {
      const amt = D((v * dt) / 60);
      game.spend(r, amt);
      game.addStat('spent:' + r, amt);
    }
    stage = n.scout!.stage;
    break;
  }
  if (stage !== st.stage) {
    const built = scoutNodes(game).find((n) => game.isBuilt(n.id));
    if (stage < st.stage && built && built.scout!.stage > stage) {
      const miss = shortOf(game, built, dt).map((r) => game.resById.get(r)?.name ?? r).join(', ');
      game.log(`Aufklärung sinkt auf Stufe ${stage}: ${built.name} fehlt ${miss}.`, 'warn');
    } else if (stage > st.stage) game.log(`Aufklärung: Stufe ${stage}${scoutNode(game, stage) ? ` (${scoutNode(game, stage)!.name})` : ''}.`, 'info');
    st.stage = stage;
    game.markDirty();
  }
}
