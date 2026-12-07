// Runde 3, Phase 3.5: Hilfe überall – woher bekommt man einen Rohstoff? Möglichst aus den Daten abgeleitet.
import type { Decimal } from '../num';
import type { Id } from '../types';
import type { Game } from '../game';

/**
 * Art einer Quelle: Herstellung (Rezept/Ertrag), Nebenprodukt, Sorte eines Sammel-Vorrats (Nahrung), Beute aus
 * Wellen, Ruhm aus Wellen, Prestige, Startbestand oder ein kurzer Text aus den Daten (`ResourceDef.source`).
 */
export type SourceKind = 'make' | 'byproduct' | 'pool' | 'loot' | 'fame' | 'prestige' | 'start' | 'text';

export interface Source {
  kind: SourceKind;
  /** Knoten (Stufe I der Linie) bei Herstellung und Nebenprodukt. */
  node?: Id;
  /** Sorte bei `pool`. */
  res?: Id;
  /** Text bei `text`. */
  text?: string;
  /** Epoche, in der die Quelle frühestens da ist. */
  epoch: number;
  /** Für den Spieler schon sichtbar (Knoten entdeckt, Wellen bekannt …). */
  visible: boolean;
  /** Läuft schon (Knoten gebaut). */
  active: boolean;
}

/** Alle Quellen eines Rohstoffs; die nächstliegende zuerst (läuft → sichtbar → frühe Epoche). */
export function sourcesOf(game: Game, res: Id): Source[] {
  const out: Source[] = [];
  const def = game.resById.get(res);
  const seen = new Set<Id>();
  for (const r of game.recipes) {
    const main = r.output[res] !== undefined;
    const by = r.byproducts[res] !== undefined;
    if (!main && !by) continue;
    const base = game.nodeById.get(r.node)?.base ?? r.node;
    const key = base + (main ? ':m' : ':b');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      kind: main ? 'make' : 'byproduct',
      node: base,
      epoch: game.epochOf(base),
      visible: lineVisible(game, base),
      active: lineVisible(game, base) && lineLevel(game, base) > 0,
    });
  }
  // Ertrag in Haupt- und Nebenprodukt derselben Linie: einmal als Herstellung
  for (const s of out.filter((x) => x.kind === 'byproduct'))
    if (out.some((x) => x.kind === 'make' && x.node === s.node)) out.splice(out.indexOf(s), 1);
  if (game.isPool(res))
    for (const sort of game.content.resources.filter((x) => x.pool === res))
      out.push({ kind: 'pool', res: sort.id, epoch: firstEpoch(game, sort.id), visible: game.isResourceKnown(sort.id), active: game.res(sort.id).gt(0) });
  const waves = !!game.state.flags.waveSeen;
  if (game.content.combat.waves.reward.loot[res] !== undefined) out.push({ kind: 'loot', epoch: 1, visible: waves, active: waves });
  if (res === 'fame') out.push({ kind: 'fame', epoch: 1, visible: waves, active: waves });
  if (game.balance.prestige.resource === res) out.push({ kind: 'prestige', epoch: game.balance.prestige.minAge, visible: game.state.age >= game.balance.prestige.minAge || !!game.state.flags.prestiged, active: false });
  if (game.content.start.resources?.[res]) out.push({ kind: 'start', epoch: 1, visible: true, active: false });
  if (def?.source) out.push({ kind: 'text', text: def.source, epoch: 1, visible: true, active: false });
  return out.sort((a, b) => rank(a) - rank(b) || a.epoch - b.epoch);
}

function rank(s: Source): number {
  if (s.kind === 'start' || s.kind === 'text') return 3;
  return s.active ? 0 : s.visible ? 1 : 2;
}

/** Früheste Epoche, in der ein Rohstoff hergestellt werden kann (99 = nie). */
function firstEpoch(game: Game, res: Id): number {
  const ms = game.makersOf(res);
  return ms.length ? Math.min(...ms.map((n) => game.epochOf(n.id))) : 99;
}

/** Eine Stufe der Linie ist sichtbar. */
function lineVisible(game: Game, base: Id): boolean {
  return (game.stagesOf.get(base) ?? [game.nodeById.get(base)!]).some((n) => game.isVisible(n.id));
}

function lineLevel(game: Game, base: Id): number {
  return (game.stagesOf.get(base) ?? [game.nodeById.get(base)!]).reduce((m, n) => Math.max(m, game.node(n.id).level), 0);
}

/**
 * Was der Spieler über eine (noch gesperrte) Quelle erfahren darf: höchstens eine Epoche voraus (Regel aus 2.5,
 * keine Teaser). `later` = weiter entfernt, nur „später“.
 */
export function sourceReach(game: Game, s: Source): 'now' | 'next' | 'later' {
  if (s.visible) return 'now';
  return s.epoch <= game.state.age + 1 ? 'next' : 'later';
}

export interface MissingCost {
  res: Id;
  need: Decimal;
  have: Decimal;
  missing: Decimal;
  /** Nächstliegende Quelle (sichtbar zuerst) – Sprungziel. */
  source?: Source;
}

/** Fehlende Kosten mit der nächstliegenden Quelle je Rohstoff. */
export function missingCosts(game: Game, cost: Record<Id, Decimal>): MissingCost[] {
  const out: MissingCost[] = [];
  for (const [res, need] of Object.entries(cost)) {
    const have = game.res(res);
    if (have.gte(need)) continue;
    out.push({ res, need, have, missing: need.sub(have), source: sourcesOf(game, res)[0] });
  }
  return out;
}
