// Runde 3, Phase 9 (SPIELDESIGN 11, AS B.9): Held – Ausdauer im Kampf, Schmuck mit gewürfelten Boni (Neuwürfeln),
// Edelsteine für die Sockel der Ausrüstung. Zufall nur aus `state.hero.rng`. Inhaltsfrei: Pools, Sockel und
// Edelsteinarten stehen in den Daten.
import type { Game } from '../game';
import type { Gem, Id, NodeDef } from '../types';
import { D, type Decimal } from '../num';
import { rand } from '../rng';

/** Leistungsfaktor aus der Ausdauer: leer = `staminaFloor` (+ Boni, höchstens `staminaFloorMax`), voll = 1. */
export function staminaFloor(game: Game): number {
  const b = game.balance.hero;
  return Math.min(b.staminaFloorMax, b.staminaFloor + (game.stats['hero.stamina'] ?? 0));
}

export function staminaFactor(game: Game): number {
  const floor = staminaFloor(game);
  const s = Math.max(0, Math.min(1, game.state.hero?.stamina ?? 1));
  return floor + (1 - floor) * s;
}

/** Im Kampf sinkt die Ausdauer, zwischen den Wellen füllt sie sich. */
export function tickHero(game: Game, dt: number, fighting: boolean) {
  const h = game.state.hero;
  const b = game.balance.hero;
  if (fighting) h.stamina = Math.max(0, h.stamina - b.staminaDrain * Math.max(0.2, 1 + (game.stats['hero.staminaDrain%'] ?? 0)) * dt);
  else if (h.stamina < 1) h.stamina = Math.min(1, h.stamina + b.staminaRegen * dt);
}

// ------------------------------------------------------------ Schmuck

function roll(game: Game, def: NodeDef): { key: string; value: number; stage: number } {
  const b = game.balance.hero;
  const pool = def.jewel!.pool;
  const h = game.state.hero;
  const e = pool[Math.floor(rand(h) * pool.length) % pool.length];
  const stage = def.stage ?? 1;
  const value = e.amount * (b.rollMin + rand(h) * (b.rollMax - b.rollMin)) * (1 + b.rollPerStage * (stage - 1));
  return { key: e.key, value: Math.round(value * 1000) / 1000, stage };
}

/** Ein Level an einem Schmuckstück: einen Bonus würfeln (Hook aus `finishLevel`). */
export function onJewelLevel(game: Game, def: NodeDef) {
  if (!def.jewel) return;
  const base = def.base ?? def.id;
  const r = roll(game, def);
  (game.state.hero.rolls[base] ??= []).push(r);
  game.log(`${def.name}: ein neuer Bonus ist gewürfelt.`, 'level');
}

/** Neuwürfeln aller Boni eines Schmuckstücks: Ruhm je Wurf. */
export function rerollInfo(game: Game, base: Id): { ok: boolean; cost: Record<Id, Decimal> } {
  const n = game.state.hero.rolls[base]?.length ?? 0;
  const cost = { fame: D(game.balance.hero.rerollFame * n).mul(game.costFactor()).ceil() };
  return { ok: n > 0 && game.res('fame').gte(cost.fame), cost };
}

export function reroll(game: Game, base: Id): boolean {
  const info = rerollInfo(game, base);
  if (!info.ok) return false;
  game.spend('fame', info.cost.fame);
  game.addStat('spent:fame', info.cost.fame);
  const stages = game.stagesOf.get(base) ?? [];
  game.state.hero.rolls[base] = game.state.hero.rolls[base].map((old) => {
    const def = stages.find((s) => (s.stage ?? 1) === old.stage) ?? stages[0] ?? game.nodeById.get(base)!;
    return roll(game, def);
  });
  game.log(`${game.nodeById.get(base)?.name ?? base}: neu gewürfelt.`, 'info');
  game.recompute();
  game.markDirty();
  return true;
}

// ------------------------------------------------------------ Edelsteine

/** Nach einer gewonnenen Welle: Chance auf einen Edelstein, in Bosswellen sicher. */
export function dropGem(game: Game, boss: boolean): Gem | null {
  const b = game.balance.hero;
  const h = game.state.hero;
  const kinds = game.content.combat.gems;
  if (!kinds.length) return null;
  if (!boss && rand(h) >= b.gemChance) return null;
  const k = kinds[Math.floor(rand(h) * kinds.length) % kinds.length];
  const value = k.amount * (0.5 + rand(h)) * (1 + b.gemPerAge * (game.state.age - 1));
  const gem = { kind: k.id, value: Math.round(value * 1000) / 1000 };
  h.gems.push(gem);
  game.log(`Gefunden: ein ${k.name} für die Ausrüstung des Helden.`, 'level');
  return gem;
}

/** Sockel eines Ausrüstungsteils (Grundkennung): Zahl der gebauten Stufe mit den meisten Sockeln. */
export function socketCount(game: Game, base: Id): number {
  let n = 0;
  for (const s of game.stagesOf.get(base) ?? []) if (game.isBuilt(s.id)) n = Math.max(n, s.sockets ?? 0);
  return n;
}

/** Ausrüstungsteile mit Sockeln, die gebaut sind. */
export function socketParts(game: Game): Id[] {
  const out: Id[] = [];
  for (const n of game.content.nodes) if (n.sockets && (n.stage ?? 1) === 1 && socketCount(game, n.id) > 0) out.push(n.id);
  return out;
}

export function socketGem(game: Game, base: Id, gemIdx: number): boolean {
  const h = game.state.hero;
  const gem = h.gems[gemIdx];
  const list = (h.sockets[base] ??= []);
  if (!gem || list.length >= socketCount(game, base)) return false;
  h.gems.splice(gemIdx, 1);
  list.push(gem);
  game.recompute();
  game.markDirty();
  return true;
}

export function unsocketGem(game: Game, base: Id, idx: number): boolean {
  const h = game.state.hero;
  const list = h.sockets[base];
  if (!list?.[idx]) return false;
  h.gems.push(...list.splice(idx, 1));
  game.recompute();
  game.markDirty();
  return true;
}

/** Kennzahlen aus Schmuck-Würfen und eingesetzten Edelsteinen (in `recompute`). */
export function heroExtraStats(game: Game, stats: Record<string, number>) {
  const h = game.state.hero;
  if (!h) return;
  for (const [base, list] of Object.entries(h.rolls)) {
    // Würfe wirken nur, solange das Schmuckstück gebaut ist
    if (!(game.stagesOf.get(base) ?? []).some((s) => game.isBuilt(s.id))) continue;
    for (const r of list) stats[r.key] = (stats[r.key] ?? 0) + r.value;
  }
  const kinds = game.content.combat.gems;
  for (const [base, list] of Object.entries(h.sockets)) {
    const cap = socketCount(game, base);
    list.slice(0, cap).forEach((gem) => {
      const k = kinds.find((x) => x.id === gem.kind);
      if (k) stats[k.key] = (stats[k.key] ?? 0) + gem.value;
    });
  }
}
