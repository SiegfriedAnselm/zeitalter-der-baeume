// Ableitungen aus Effekten: Kennzahlen, Lagergrenzen, Querverbindungen (Push), Aufklärung, Kostenfaktoren.
// Teil der Klasse Game (../game.ts): Game reicht die Methoden hierher weiter (Runde 3, Phase 2.4).
import { heroExtraStats } from './hero';
import { D, Decimal, ZERO } from '../num';
import { effectValue, intelActive } from '../formulas';
import type { Effect, Id } from '../types';
import { workInfo } from '../residents';

import { computeLogistics } from './logistics';
import type { Game } from '../game';

/** Alle aktiven Effekte (Knoten, Wahlen, Doktrinen) durchlaufen. */
export function forEachEffect(game: Game, fn: (e: Effect, tier: number, level: number, src: Id) => void) {
  for (const def of game.activeNodes) {
    const st = game.state.nodes[def.id]!;
    if (def.ability && !game.isAbilityActive(def.id)) continue;
    for (const e of def.effects) fn(e, st.tier, st.level, def.id);
  }
  for (const ch of game.content.choices) {
    const opt = game.chosen(ch.id);
    const o = ch.options.find((x) => x.id === opt);
    if (o) for (const e of o.effects) fn(e, 1, 1, 'choice:' + ch.id);
  }
  // Runde 3, Phase 4: Forschung wirkt nach ihrem Level (kleiner Bonus je weiterem Level)
  for (const id of Object.keys(game.state.research.done)) {
    for (const e of game.researchEffects(id, game.researchLevel(id))) fn(e, 1, 1, 'research:' + id);
  }
  for (const [age, docId] of Object.entries(game.state.doctrines)) {
    const ageDef = game.content.ages.find((a) => a.n === Number(age));
    const doc = ageDef?.doctrines.find((d) => d.id === docId);
    if (doc) for (const e of doc.effects) fn(e, 1, 1, 'doctrine:' + doc.id);
  }
}

export function recompute(game: Game) {
  game.visCache.clear();
  const b = game.balance;
  const stats: Record<string, number> = {};
  const storage: Record<Id, Decimal> = {};
  // Runde 3, Phase 2.8: Summe der Level aller Stufen-Knoten = früher (Stufe − 1) × 5 + Level
  let levels = 0;
  const active = [];
  for (const def of game.content.nodes) {
    const st = game.state.nodes[def.id];
    if (!st) continue;
    levels += st.level;
    if (st.level > 0 && !st.off) active.push(def);
  }
  game.totalLevels = levels;
  game.activeNodes = active;
  // Querverbindungen zuerst: „node%:<id>“ verstärkt alle Effekte genau eines Knotens (z. B. Förster → Jäger).
  const push: Record<string, number> = {};
  game.forEachEffect((e, tier, level) => {
    if (e.type === 'stat' && e.key.startsWith('node%:') && (!e.when || game.check(e.when)))
      push[e.key] = (push[e.key] ?? 0) + effectValue(e, tier, level, b).toNumber();
  });
  game.push = push;
  // Erst Stat-Effekte (ohne when), dann bedingte – damit Bedingungen auf Stats verweisen könnten.
  game.forEachEffect((e, tier, level, src) => {
    const pm = e.type === 'stat' && e.key.startsWith('node%:') ? 1 : game.pushMult(src);
    if (e.type === 'stat' && (!e.when || game.check(e.when))) {
      const v = effectValue(e, tier, level, b).toNumber() * pm;
      // „x:“-Kennzahlen wirken multiplikativ (z. B. Lieferung 100 % × 1,1 × 1,2 …)
      if (e.key.startsWith('x:')) stats[e.key] = (stats[e.key] ?? 1) * (1 + v);
      else stats[e.key] = (stats[e.key] ?? 0) + v;
    } else if (e.type === 'storage') {
      storage[e.group] = (storage[e.group] ?? ZERO).add(effectValue(e, tier, level, b).mul(pm));
    }
  });
  // Runde 3, Phase 9: Schmuck-Würfe und Edelsteine des Helden
  heroExtraStats(game, stats);
  game.stats = stats;
  const caps: Record<Id, Decimal | null> = {};
  for (const r of game.content.resources) {
    if (r.baseCap === undefined) {
      caps[r.id] = null;
      continue;
    }
    let c = D(r.baseCap);
    if (r.storage) {
      c = c.add(storage[r.storage] ?? ZERO);
      c = c.mul(1 + (stats['storage%:' + r.storage] ?? 0) + (stats['storage%:*'] ?? 0));
    }
    caps[r.id] = c.floor();
  }
  // Sammel-Vorrat: Grenze = Summe der Grenzen seiner Sorten × Nährwert
  for (const [pool, sorts] of game.poolSorts) {
    let sum: Decimal | null = ZERO;
    for (const r of sorts) {
      const c = caps[r.id];
      sum = c && sum ? sum.add(c.mul(r.nutrition ?? 1)) : null;
    }
    caps[pool] = sum;
  }
  game.caps = caps;
  // Runde 3, Phase 6: Logistik (Träger) vor der Maschinenleistung – sie hängt an Kennzahlen und Bewohnern
  game.logi = computeLogistics(game);
  // Maschinenleistung
  for (const def of game.content.nodes) {
    const st0 = game.state.nodes[def.id];
    const st = st0 && !st0.off ? st0 : undefined;
    const prod = def.effects.find((e) => e.type === 'produce' || e.type === 'convert');
    if (!prod) continue;
    // Gilden: Grundrate × Beruf × Bewohner (leere Arbeitsplätze leisten nur einen kleinen Teil); gilt auch für Nebenprodukte
    const work = def.job && st ? workInfo(game, def.id).factor : 1;
    const pm = game.pushMult(def.id);
    let max = st ? effectValue(prod, st.tier, st.level, b).div(60) : ZERO;
    max = max.mul(game.prodMult(prod)).mul(work).mul(pm);
    // Runde 3, Phase 5: Energie (Ochsen …) macht angeschlossene Gebäude schneller
    if (st && def.energy) max = max.mul(game.energyFactor(def.id));
    // Runde 3, Phase 6: Gebäude ab der Eisenzeit liefern ohne Träger nur 70 %
    if (st) max = max.mul(game.carryFactor(def.id));
    const prev = game.machines[def.id];
    game.machines[def.id] = {
      max,
      actual: prev?.actual ?? 0,
      limit: prev?.limit ?? 'idle',
      limitRes: prev?.limitRes,
      progress: prev?.progress ?? 0,
      worn: prev?.worn,
    };
  }
  game.dirty = false;
}

/** Faktor aus Querverbindungen für einen Knoten (1 = keine). */
/** Runde 3, Phase 6.2: ein Lagergebäude für einen Rohstoff – wie viel Platz es gibt (0, solange nicht gebaut oder abgelöst). */
export interface StoreSlot {
  id: Id;
  amount: Decimal;
  active: boolean;
}

/**
 * Runde 3, Phase 6.2: „Gelagert in“ – Grundplatz, Lagergebäude (mit Platz je Gebäude) und Lager-Bonus in % für einen
 * Rohstoff. null = ohne Lagergrenze (oder ein Vorrat wie Nahrung: der lagert in seinen Sorten).
 */
export function storedIn(game: Game, res: Id): { base: number; slots: StoreSlot[]; bonus: number } | null {
  const def = game.resById.get(res);
  if (!def) return null;
  if (def.baseCap === undefined || game.poolSorts.has(res)) return null;
  const groups = new Set(def.storage ? [def.storage] : []);
  const slots: StoreSlot[] = [];
  for (const n of game.content.nodes) {
    let amount = ZERO;
    let has = false;
    const st = game.state.nodes[n.id];
    const active = !!st && st.level > 0 && !st.off;
    for (const e of n.effects) {
      if (e.type !== 'storage' || !groups.has(e.group)) continue;
      has = true;
      if (active) amount = amount.add(effectValue(e, st!.tier, st!.level, game.balance).mul(pushMult(game, n.id)));
    }
    if (has) slots.push({ id: n.id, amount: amount.floor(), active });
  }
  const bonus = def.storage ? (game.stats['storage%:' + def.storage] ?? 0) + (game.stats['storage%:*'] ?? 0) : 0;
  return { base: def.baseCap, slots, bonus };
}

export function pushMult(game: Game, id: Id): number {
  return 1 + (game.push['node%:' + id] ?? 0);
}

/** Wer verstärkt diesen Knoten (für die Vorschau „+15 % durch Förster L5“)? */
export function pushesOn(game: Game, id: Id): Array<{ src: Id; value: number }> {
  const out: Array<{ src: Id; value: number }> = [];
  const key = 'node%:' + id;
  for (const def of game.content.nodes) {
    const st = game.state.nodes[def.id];
    for (const e of def.effects) {
      if (e.type !== 'stat' || e.key !== key) continue;
      const v = st && st.level > 0 && !st.off ? effectValue(e, st.tier, st.level, game.balance).toNumber() : 0;
      out.push({ src: def.id, value: v });
    }
  }
  return out;
}

/** Produktionsmultiplikator für einen Effekt aus Kennzahlen. */
export function prodMult(game: Game, e: Effect): number {
  const all = game.stats['prod%:*'] ?? 0;
  // Nahrungssorten: auch Boni auf den Sammel-Vorrat („prod%:food“) wirken
  const own1 = (r: Id) => (game.stats['prod%:' + r] ?? 0) + (game.resById.get(r)?.pool ? game.stats['prod%:' + game.resById.get(r)!.pool] ?? 0 : 0);
  if (e.type === 'produce') return (1 + all) * (1 + own1(e.res)) * (game.resById.get(e.res)?.raw ? game.delivery() : 1);
  if (e.type === 'convert') {
    const outs = Object.keys(e.output);
    const own = outs.reduce((s, r) => Math.max(s, own1(r)), 0);
    const raw = outs.some((r) => game.resById.get(r)?.raw);
    return (1 + all) * (1 + own) * (raw ? game.delivery() : 1);
  }
  return 1;
}

/** Lieferung aus den Abbauzonen in die Stadt: startet bei 100 %, Logistik steigert sie multiplikativ. */
export function delivery(game: Game): number {
  return game.stats['x:delivery'] ?? 1;
}

/** Ist dieses Gegner-Wissen (Kennung aus `combat.intel`) durch einen Aufklärungs-Knoten freigeschaltet? */
export function hasIntel(game: Game, info: Id): boolean {
  for (const n of game.content.nodes) {
    const st = game.state.nodes[n.id];
    if (!st || st.level <= 0 || st.off) continue;
    for (const e of n.effects) if (e.type === 'intel' && e.info === info && intelActive(e, st.tier, st.level)) return true;
  }
  return false;
}

/** Welcher Knoten (ab welchem Level) dieses Wissen freischaltet – für den „???“-Hinweis. */
export function intelSource(game: Game, info: Id): { node: Id; level: number } | null {
  for (const n of game.content.nodes)
    for (const e of n.effects) if (e.type === 'intel' && e.info === info) return { node: n.id, level: e.level ?? 1 };
  return null;
}

export function costFactor(game: Game): number {
  return Math.max(0.05, 1 + (game.stats['cost%:*'] ?? 0));
}

/** Kostenfaktor nach Position in der Kette: costPerChainStep ^ Kettenschritte. */
export function chainCostFactor(game: Game, id: Id): number {
  return Math.pow(game.balance.costPerChainStep, game.chainStep.get(id) ?? 0);
}
