// Tick, Rezepte und Puffer, Verschleiß/Werkzeuge, Lebensraum (Wald), Auslastung, Wird-gebraucht-für.
// Teil der Klasse Game (../game.ts): Game reicht die Methoden hierher weiter (Runde 3, Phase 2.4).
import { prodDamage } from './fort';
import { D, Decimal, ZERO, dmin } from '../num';
import { allInputs, convertInput, costResources, mainOutput, wearActive, wearOptions } from '../formulas';
import type { Effect, Id, NodeDef, NodeState, WearOption, RecipeDef } from '../types';
import { recipeInput } from '../recipes';
import { tickArmy } from '../army';
import { autoAssign, tickResidents } from '../residents';
import { tickBuild } from './build';
import { tickEnergy } from './energy';
import { tickLogistics } from './logistics';

import type { Game, Limit, UsedFor, MachineInfo, BufferSlot } from '../game';

export function tick(game: Game, dt: number) {
  if (dt <= 0) return;
  if (game.dirty) game.recompute();
  const before = game.state.time;
  game.state.time += dt;
  for (const a of Object.values(game.state.abilities)) if (a.until > before && a.until <= game.state.time) game.dirty = true;
  if (game.dirty) game.recompute();
  game.flowIn = {};
  game.flowOut = {};
  // Runde 3, Phase 6.1: nur Knoten mit Erzeugung (gleiche Reihenfolge wie die Inhalte) statt aller Knoten
  for (const def of machineNodes(game)) {
    const m = game.machines[def.id];
    if (!m) continue;
    const st = game.state.nodes[def.id];
    if (!st || st.level <= 0 || st.off) {
      m.limit = 'idle';
      continue;
    }
    const recipe = game.activeRecipe(def);
    const multi = game.recipesOf(def).length > 1;
    m.recipe = multi ? recipe : undefined;
    if (multi && recipe < 0) {
      m.limit = game.load(def.id) <= 0 ? 'paused' : 'stocked';
      m.limitRes = undefined;
      m.worn = undefined;
      game.smooth(m, 0, dt);
      continue;
    }
    const list = game.recipesByNode.get(def.id) ?? [];
    const r = multi ? list.find((x) => x.effect === recipe) : list[0];
    // Runde 3, Phase 3.6: Offline nur die Produktion gebremst (prodScale), alle Zeitgeber laufen voll
    // Runde 3, Phase 6.1: Die Automatik stellt höchstens so viel her, wie bis zum Bedarf fehlt – sonst schießt ein großer
    // Schritt (Offline-Nachrechnung) über das Ziel hinaus (bei 0,1-s-Takten praktisch ohne Wirkung)
    let maxRuns: number | undefined;
    if (r && multi && st.recipe === undefined) {
      const out = mainOutput(def.effects[r.effect])!;
      maxRuns = Math.max(0, game.stockNeed(out.res) - game.res(out.res).toNumber()) / out.amount;
    }
    // Runde 3, Phase 8: beschädigte Gebäude arbeiten anteilig langsamer, zerstörte gar nicht
    if (r) game.runRecipe(def, st, r, m, dt * game.prodScale * prodDamage(game, def), maxRuns);
  }
  // Runde 3, Phase 5: Unterhalt der Energie (Ochsen fressen Getreide) und Verderb – offline gebremst wie die Produktion
  tickEnergy(game, dt * game.prodScale);
  tickSpoil(game, dt * game.prodScale);
  // Runde 3, Phase 6: Karren verschleißen, Straßen verfallen (offline gebremst wie die Produktion)
  tickLogistics(game, dt * game.prodScale);
  // Sammel-Vorrat: Fluss = Summe der Sorten × Nährwert (für Raten und die Leiste)
  for (const [pool, sorts] of game.poolSorts) {
    let inn = ZERO;
    let out = ZERO;
    for (const r of sorts) {
      inn = inn.add((game.flowIn[r.id] ?? ZERO).mul(r.nutrition ?? 1));
      out = out.add((game.flowOut[r.id] ?? ZERO).mul(r.nutrition ?? 1));
    }
    if (inn.gt(0)) game.flowIn[pool] = inn;
    if (out.gt(0)) game.flowOut[pool] = out;
  }
  // Geglättete Nettoraten
  const alpha = 1 - Math.exp(-dt / game.balance.rateSmoothingSec);
  const touched = new Set([...Object.keys(game.flowIn), ...Object.keys(game.flowOut), ...Object.keys(game.net)]);
  const fin = (v: number) => (Number.isFinite(v) ? v : 0);
  for (const r of touched) {
    const inn = fin((game.flowIn[r] ?? ZERO).toNumber() / dt);
    const out = fin((game.flowOut[r] ?? ZERO).toNumber() / dt);
    game.net[r] = (game.net[r] ?? 0) + (inn - out - (game.net[r] ?? 0)) * alpha;
    game.made[r] = (game.made[r] ?? 0) + (inn - (game.made[r] ?? 0)) * alpha;
    game.used[r] = (game.used[r] ?? 0) + (out - (game.used[r] ?? 0)) * alpha;
  }
  if (tickResidents(game, dt)) {
    if (game.state.residents.auto) autoAssign(game);
    game.dirty = true;
  }
  if (tickArmy(game, dt)) game.dirty = true;
  tickBuild(game, dt);
  // Lernen durch Tun: die Produktion übernimmt die neue Fähigkeit in festen Abständen
  if (game.state.time - game.learnRefreshedAt >= Math.max(game.balance.residents.learnRefreshSec, game.refreshEvery)) {
    game.learnRefreshedAt = game.state.time;
    game.dirty = true;
  }
  game.tickResearch(dt);
  game.tickWaves(dt);
  clampToCaps(game);
  const t = game.state.time;
  if (game.discoverEvery <= 0 || t - game.discoverAt >= game.discoverEvery || t < game.discoverAt) {
    game.discoverAt = t;
    game.checkDiscoveries(false);
  }
}

const machineDefs = new WeakMap<object, NodeDef[]>();
/** Knoten mit Erzeugung (produce/convert), in der Reihenfolge der Inhalte – je Inhalt zwischengespeichert. */
function machineNodes(game: Game): NodeDef[] {
  let list = machineDefs.get(game.content);
  if (!list) machineDefs.set(game.content, (list = game.content.nodes.filter((d) => d.effects.some((e) => e.type === 'produce' || e.type === 'convert'))));
  return list;
}

/** Verderb-Faktor eines Guts: 1 + Kennzahlen `spoil%:<gut>`, `spoil%:<lagergruppe>`, `spoil%:*` (nicht unter 0). */
export function spoilMult(game: Game, id: Id): number {
  const r = game.resById.get(id);
  const s = game.stats;
  return Math.max(0, 1 + (s['spoil%:' + id] ?? 0) + (r?.storage ? s['spoil%:' + r.storage] ?? 0 : 0) + (s['spoil%:*'] ?? 0));
}

/** Verderb je Sekunde als Anteil des Bestands (0 = verdirbt nicht oder noch nicht in dieser Epoche). */
export function spoilRate(game: Game, id: Id): number {
  const r = game.resById.get(id);
  const sp = game.balance.spoil;
  if (!r?.shelfMin || !sp || game.state.age < sp.fromAge) return 0;
  return (Math.LN2 / (r.shelfMin * 60)) * spoilMult(game, id);
}

/**
 * Runde 3, Phase 5: Verderb. Jedes Gut mit Haltbarkeit verliert je Sekunde einen festen Anteil seines Lagerbestands
 * (über der Rücklage; Pufferinhalt verdirbt nicht). Verlorenes wird zum Gut „Verdorbenes“ (1 : 1, bis zu seiner
 * Lagergrenze) und zählt als `spoiled:<gut>`.
 */
export function tickSpoil(game: Game, dt: number) {
  const sp = game.balance.spoil;
  if (!sp || dt <= 0 || game.state.age < sp.fromAge) return;
  let lost = 0;
  for (const r of game.content.resources) {
    if (!r.shelfMin) continue;
    const have = game.state.res[r.id];
    if (!have) continue;
    const above = have.sub(r.reserve ?? 0);
    if (above.lte(0)) continue;
    const rate = game.spoilRate(r.id);
    if (rate <= 0) continue;
    const loss = above.mul(1 - Math.exp(-rate * dt));
    if (loss.lte(0)) continue;
    game.subRes(r.id, loss);
    game.addStat('spoiled:' + r.id, loss);
    lost += loss.toNumber();
  }
  if (lost > 0) {
    const sp2 = game.space(sp.into);
    const add = sp2 ? Math.min(lost, sp2.toNumber()) : lost;
    if (add > 0) {
      game.state.res[sp.into] = game.res(sp.into).add(add);
      game.flowIn[sp.into] = (game.flowIn[sp.into] ?? ZERO).add(add);
      game.addStat('made:' + sp.into, D(add));
    }
  }
}

/**
 * Runde 3, Phase 2.5: Kein Bestand liegt über seiner Lagergrenze. Was darüber liegt (Erstattung, Beute, eine
 * gesunkene Grenze), verfällt wie bei einem vollen Lager.
 */
export function clampToCaps(game: Game) {
  for (const r of game.content.resources) {
    const c = game.caps[r.id];
    const v = game.state.res[r.id];
    if (c && v && v.gt(c)) game.state.res[r.id] = c;
  }
}

export function subRes(game: Game, id: Id, v: Decimal) {
  if (game.isPool(id)) {
    game.spend(id, v);
    return;
  }
  const next = game.res(id).sub(v);
  game.state.res[id] = next.lt(0) ? ZERO : next;
  game.flowOut[id] = (game.flowOut[id] ?? ZERO).add(v);
}

export function space(game: Game, id: Id): Decimal | null {
  const c = game.cap(id);
  if (!c) return null;
  const s = c.sub(game.res(id));
  return s.lt(0) ? ZERO : s;
}

export function smooth(game: Game, m: MachineInfo, perSec: number, dt: number) {
  const alpha = 1 - Math.exp(-dt / game.balance.rateSmoothingSec);
  m.actual += (perSec - m.actual) * alpha;
}

/**
 * Welches Werkzeug ein Glied gerade nutzt (Phase 4c): das gewählte (`NodeState.tool`), sonst das beste vorhandene
 * (Liste von hinten), sonst das Grundwerkzeug. Undefined, wenn kein Verschleiß aktiv ist.
 */
export function activeTool(game: Game, id: Id): WearOption | undefined {
  const def = game.nodeById.get(id);
  const st = game.state.nodes[id];
  if (!def || !st) return undefined;
  const e = game.mainEffect(def);
  if (!e || !wearActive(e, st.tier, st.level) || (e.type !== 'produce' && e.type !== 'convert') || !e.wear) return undefined;
  const opts = wearOptions(e.wear);
  const chosen = st.tool ? opts.find((o) => o.res === st.tool) : undefined;
  if (chosen) return chosen;
  // Automatik: erst ab einem ganzen Stück – ein Rest (0,3 Sägen) reicht nicht und machte das Glied stumpf
  for (let i = opts.length - 1; i >= 0; i--) if (game.res(opts[i].res).gte(1)) return opts[i];
  for (let i = opts.length - 1; i >= 0; i--) if (game.res(opts[i].res).gt(0)) return opts[i];
  return opts[0];
}

/** Werkzeug für ein Glied wählen (undefined = Automatik). */
export function setTool(game: Game, id: Id, tool: Id | undefined) {
  const st = game.state.nodes[id];
  if (!st) return;
  if (tool) st.tool = tool;
  else delete st.tool;
}

/** Rezept für ein Glied mit mehreren Umwandlungen wählen (Index in `effects`, undefined = Automatik). */
export function setRecipe(game: Game, id: Id, recipe: number | undefined) {
  const st = game.state.nodes[id];
  if (!st) return;
  if (recipe === undefined) delete st.recipe;
  else st.recipe = recipe;
}

/** Haupt-Effekt eines Knotens: erste Herstellung bzw. Umwandlung (bei mehreren Rezepten das erste). */
export function mainEffect(_game: Game, def: NodeDef): Effect | undefined {
  return def.effects.find((e) => e.type === 'produce' || e.type === 'convert');
}

/** Indizes der Umwandlungen eines Knotens (mehr als eine = Rezeptwahl). */
export function recipesOf(_game: Game, def: NodeDef): number[] {
  // Runde 3, Phase 6.1: je Knoten zwischengespeichert (Inhalte ändern sich nicht; im Takt sehr oft gefragt)
  let out = recipeIdx.get(def);
  if (!out) {
    out = [];
    def.effects.forEach((e, i) => e.type === 'convert' && out!.push(i));
    recipeIdx.set(def, out);
  }
  return out;
}
const recipeIdx = new WeakMap<NodeDef, number[]>();
/** Erzeugnisse der Knoten mit mehreren Rezepten (je Inhalt zwischengespeichert). */
const multiOuts = new WeakMap<object, Set<Id>>();

/**
 * Bedarf eines Erzeugnisses der Rezeptwahl-Automatik: max(recipeStock, größte nächste Kosten sichtbarer Knoten) +
 * Verschleiß aller Glieder, die es gerade nutzen, für `recipeWearMin` Minuten. Alle 10 s neu berechnet.
 */
export function stockNeed(game: Game, res: Id): number {
  if (game.state.time - game.stockNeedAt >= Math.max(10, game.refreshEvery) || game.state.time < game.stockNeedAt) {
    game.stockNeedAt = game.state.time;
    let outs = multiOuts.get(game.content);
    if (!outs) {
      const set = new Set<Id>();
      for (const def of game.content.nodes)
        if (game.recipesOf(def).length > 1) for (const e of def.effects) if (e.type === 'convert') Object.keys(e.output).forEach((r) => set.add(r));
      multiOuts.set(game.content, (outs = set));
    }
    const need: Record<Id, number> = {};
    for (const r of outs) need[r] = game.balance.recipeStock;
    for (const def of game.content.nodes) {
      if (!game.isVisible(def.id) || game.isLegacy(def.id)) continue;
      const info = game.buyInfo(def.id);
      // Runde 3, Phase 2.8: Ausgereizte Stufen kaufen nichts mehr, verschleißen aber weiter Werkzeug (unten)
      if (info.block?.kind !== 'max' && info.block?.kind !== 'age')
        for (const [r, v] of Object.entries(info.cost)) if (outs.has(r)) need[r] = Math.max(need[r], v.toNumber());
      const tool = game.activeTool(def.id);
      const m = game.machines[def.id];
      const e = game.mainEffect(def);
      if (tool && m && e && outs.has(tool.res)) {
        const perMin = m.max.toNumber() * 60 * (mainOutput(e)?.amount ?? 1) / (tool.per * game.balance.wearPerMult);
        need[tool.res] += perMin * game.balance.recipeWearMin;
      }
    }
    game.stockNeedCache = need;
  }
  return game.stockNeedCache[res] ?? game.balance.recipeStock;
}

/**
 * Laufendes Rezept: das gewählte, sonst (Automatik) das Erzeugnis, das am weitesten unter seinem Bedarf liegt und dessen
 * Zutaten da sind. Liegt alles über dem Bedarf, -1 (das Glied wartet: „Vorrat reicht“).
 */
export function activeRecipe(game: Game, def: NodeDef): number {
  const list = game.recipesOf(def);
  if (list.length <= 1) return list[0] ?? -1;
  const st = game.state.nodes[def.id];
  if (st?.recipe !== undefined && list.includes(st.recipe)) return st.recipe;
  let best = -1;
  let bestScore = Infinity;
  for (const i of list) {
    const e = def.effects[i] as Extract<Effect, { type: 'convert' }>;
    const out = mainOutput(e)!;
    const fill = game.res(out.res).toNumber() / Math.max(1, game.stockNeed(out.res));
    const cap = game.cap(out.res);
    if (fill >= 1 || (cap && game.res(out.res).gte(cap))) continue;
    const inputs = Object.entries(convertInput(e, st?.tier ?? 1));
    const ready = inputs.every(([r, a]) => game.res(r).sub(game.resById.get(r)?.reserve ?? 0).gte(a));
    // Runde 3, Phase 2: Gleiches Erzeugnis aus verschiedenen Zutaten (Seil aus Fasern oder aus Schilf + Faser):
    // das Rezept, das seine Zutaten am wenigsten belastet (Menge je Gang im Verhältnis zum Vorrat) – so schont die
    // Automatik den Engpass
    const strain = Math.max(0, ...inputs.map(([r, a]) => a / (game.res(r).toNumber() + 1)));
    // Läuft eine Zutat über (Lager voll), wird sie lieber verarbeitet, als dass sie verfällt
    const spills = inputs.some(([r]) => {
      const c = game.cap(r);
      return !!c && c.gt(0) && game.res(r).gte(c.mul(0.95));
    });
    // Spielerwunsch 0.11.0: Kann kein Rezept laufen, wartet das Gebäude lieber auf eine Zutat, die es schon einmal gab
    // (Grobschmiede: Roheisen statt Blei, solange es keine Bleihütte gibt) – sonst nennt der Status die falsche Zutat
    const unknown = !ready && inputs.some(([r]) => !game.state.stats['made:' + r]?.gt(0) && game.res(r).lte(0));
    const score = (ready ? 0 : 10) + (unknown ? 5 : 0) + fill + Math.min(1, strain) * 0.01 - (spills ? 0.5 : 0);
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

/**
 * Verschleiß: Faktor auf die Leistung – mit Werkzeug 1 + Bonus, ohne `wearMissing` (50 %). `amount` = geplanter
 * Hauptertrag (produce: Stück, convert: Arbeitsgänge). Reicht der Vorrat nicht für die volle Menge, läuft das Glied mit 50 %.
 */
export function wearFactor(game: Game, def: NodeDef, e: Effect, st: NodeState, amount: Decimal): number {
  if (!wearActive(e, st.tier, st.level) || (e.type !== 'produce' && e.type !== 'convert') || !e.wear) return 1;
  const tool = game.activeTool(def.id)!;
  const out = mainOutput(e)!;
  const need = amount.mul(out.amount).div(tool.per * game.balance.wearPerMult);
  const have = game.res(tool.res);
  return have.gte(need) && have.gt(0) ? 1 + (tool.bonus ?? 0) : game.balance.wearMissing;
}

/** Betriebsstoff für den tatsächlichen Ertrag abziehen (so viel da ist) und den Zustand merken. */
export function consumeWear(game: Game, def: NodeDef, e: Effect, st: NodeState, amount: Decimal, m: MachineInfo) {
  if (!wearActive(e, st.tier, st.level) || (e.type !== 'produce' && e.type !== 'convert') || !e.wear) {
    m.worn = undefined;
    m.tool = undefined;
    return;
  }
  const tool = game.activeTool(def.id)!;
  const out = mainOutput(e)!;
  const need = amount.mul(out.amount).div(tool.per * game.balance.wearPerMult);
  const have = game.res(tool.res);
  m.worn = have.lt(need) || have.lte(0);
  m.tool = tool.res;
  const take = dmin(need, have);
  if (take.gt(0)) {
    game.subRes(tool.res, take);
    game.addStat('worn:' + tool.res, take);
    const grp = game.resById.get(tool.res)?.group;
    if (grp) game.addStat('worn:' + grp, take);
  }
}

/** Füllstand des Lebensraums eines Knotens (0..1), z. B. Bäume / Waldgrenze; 1 ohne Lebensraum. */
export function habitatFill(game: Game, def: NodeDef): number {
  if (!def.habitat) return 1;
  const c = game.cap(def.habitat);
  if (!c || c.lte(0)) return 1;
  return Math.max(0, Math.min(1, game.res(def.habitat).div(c).toNumber()));
}

/** Bremse durch den Lebensraum: 1 − Bremse(Epoche) × (1 − Füllstand). In der Urzeit höchstens −25 %, ab Epoche 2 voll. */
export function habitatFactor(game: Game, def: NodeDef): number {
  if (!def.habitat) return 1;
  const t = game.balance.habitatBrake;
  const brake = t[Math.min(game.state.age, t.length) - 1] ?? 0;
  return 1 - brake * (1 - game.habitatFill(def));
}

/**
 * Puffergröße eines Guts je Gebäude: `bufferShare` (15 %) der Lagergrenze; Güter ohne Grenze den Bedarf für
 * `bufferUncappedSec` Sekunden (`perSec` = Bedarf pro Sekunde).
 */
export function bufferCap(game: Game, res: Id, perSec = 0): number {
  const c = game.cap(res);
  if (c) return c.toNumber() * game.balance.bufferShare;
  return perSec * game.balance.bufferUncappedSec;
}

/** Füllstand der Puffer eines Gebäudes (Eingang je Input, Ausgang je Output und Nebenprodukt) – für die Anzeige. */
export function buffers(game: Game, id: Id): { in: BufferSlot[]; out: BufferSlot[] } {
  const st = game.state.nodes[id];
  const list = game.recipesByNode.get(id);
  if (!st || !list?.length) return { in: [], out: [] };
  const def = game.nodeById.get(id)!;
  const multi = game.recipesOf(def).length > 1;
  const active = multi ? game.activeRecipe(def) : -1;
  const shown = multi ? list.filter((r) => r.effect === active || Object.keys(recipeInput(r, st.tier)).some((x) => (st.buf?.in?.[x] ?? 0) > 0)) : list;
  const perSec = game.machines[id]?.max.toNumber() ?? 0;
  const ins = new Map<Id, number>();
  const outs = new Set<Id>();
  for (const r of shown.length ? shown : list.slice(0, 1)) {
    for (const [res, amt] of Object.entries(recipeInput(r, st.tier))) ins.set(res, Math.max(ins.get(res) ?? 0, amt));
    for (const res of [...Object.keys(r.output), ...Object.keys(r.byproducts)]) outs.add(game.route(res, 1)[0]);
  }
  return {
    in: [...ins].map(([res, amt]) => ({ res, amount: st.buf?.in?.[res] ?? 0, cap: game.bufferCap(res, perSec * amt) })),
    out: [...outs].filter((res) => game.cap(res)).map((res) => ({ res, amount: st.buf?.out?.[res] ?? 0, cap: game.bufferCap(res) })),
  };
}

/** Menge eines Guts, die gerade in Puffern aller Gebäude liegt (Eingang und Ausgang); zählt nicht zum Lager. */
export function buffered(game: Game, res: Id): number {
  let sum = 0;
  for (const st of Object.values(game.state.nodes)) sum += (st.buf?.in?.[res] ?? 0) + (st.buf?.out?.[res] ?? 0);
  return sum;
}

export function bufOf(_game: Game, st: NodeState): { inn: Record<Id, number>; out: Record<Id, number> } {
  st.buf ??= {};
  return { inn: (st.buf.in ??= {}), out: (st.buf.out ??= {}) };
}

/** Ausgangspuffer ins Lager leeren, so weit Platz ist. */
export function flushOut(game: Game, out: Record<Id, number>) {
  for (const [r, v] of Object.entries(out)) {
    const sp = game.space(r);
    const move = sp ? Math.min(v, sp.toNumber()) : v;
    if (move > 0) game.state.res[r] = game.res(r).add(move);
    const left = v - Math.max(0, move);
    if (left > 1e-9) out[r] = left;
    else delete out[r];
  }
}

/**
 * Ware ablegen: zuerst ins Lager, was nicht passt in den Ausgangspuffer (bis zu seiner Größe). Ein Rest (nur bei
 * Nebenprodukten möglich) verfällt. Zählt nur, was bleibt.
 */
export function deliver(game: Game, res0: Id, v0: number, out: Record<Id, number>): { kept: number; buffered: number } {
  const [res, v] = game.route(res0, v0);
  if (!(v > 0)) return { kept: 0, buffered: 0 };
  const sp = game.space(res);
  const toStore = sp ? Math.min(v, sp.toNumber()) : v;
  if (toStore > 0) game.state.res[res] = game.res(res).add(toStore);
  let buffered = 0;
  if (v - toStore > 1e-12) {
    buffered = Math.min(v - toStore, Math.max(0, game.bufferCap(res) - (out[res] ?? 0)));
    if (buffered > 0) out[res] = (out[res] ?? 0) + buffered;
  }
  const kept = toStore + buffered;
  if (kept > 0) {
    const d = D(kept);
    game.flowIn[res] = (game.flowIn[res] ?? ZERO).add(d);
    game.addStat('made:' + res, d);
    const def = game.resById.get(res);
    if (def?.group) game.addStat('made:' + def.group, d);
    // Nahrung als Mischform: jede Sorte zählt mit ihrem Nährwert auch zum Sammel-Vorrat („made:food“)
    if (def?.pool) game.addStat('made:' + def.pool, d.mul(def.nutrition ?? 1));
  }
  return { kept, buffered };
}

/**
 * Ein Rezept einen Schritt laufen lassen (Runde 3, Phase 1):
 * 1. Ausgangspuffer ins Lager leeren.
 * 2. Eingangspuffer aus dem Lager füllen (laufender Bedarf + langsames Auffüllen bis zur Puffergröße, nur über der Reserve).
 * 3. Arbeitsgänge = Leistung × Zeit × Auslastung × Verschleiß, begrenzt durch den knappsten Input im Puffer (ohne
 *    vollständige Inputs steht das Gebäude) und durch Platz in Lager + Ausgangspuffer des Hauptertrags.
 * 4. Inputs aus dem Puffer nehmen, Hauptertrag und Nebenprodukte abliefern. Ab Epoche 4 begrenzt auch ein volles
 *    Nebenprodukt (Runde 3, Phase 6); auf die Halde gekippt (`dump`) läuft es mit `dumpSpeed` und das Nebenprodukt verfällt.
 */
export function runRecipe(game: Game, def: NodeDef, st: NodeState, r: RecipeDef, m: MachineInfo, dt: number, maxRuns?: number) {
  const e = def.effects[r.effect];
  const { inn, out } = game.bufOf(st);
  game.flushOut(out);
  m.buffering = undefined;
  const load = st.load ?? 1;
  if (load <= 0) {
    m.limit = 'paused';
    m.limitRes = undefined;
    game.smooth(m, 0, dt);
    return;
  }
  // Runde 3, Phase 6: Nebenprodukte, die in dieser Epoche blockieren; auf die Halde gekippt laufen sie langsamer
  const blocking = blockingByproducts(game, r);
  const dump = !!st.dump && blocking.length > 0;
  const perSec = m.max.toNumber() * load * game.habitatFactor(def) * (dump ? game.balance.dumpSpeed : 1);
  let want = perSec * dt;
  want *= game.wearFactor(def, e, st, D(want));
  if (maxRuns !== undefined && want > maxRuns) want = maxRuns;
  let limit: Limit = 'ok';
  let limitRes: Id | undefined;
  const input = recipeInput(r, st.tier);
  const fill = 1 - Math.exp(-dt / game.balance.bufferFillSec);
  for (const [res, amt] of Object.entries(input)) {
    const have = inn[res] ?? 0;
    const cap = game.bufferCap(res, perSec * amt);
    // Runde 3, Phase 4: Die Rücklage (z. B. Saatgut) rührt nur ein Rezept an, das das Gut selbst wieder erzeugt (Feld)
    const keep = r.output[res] !== undefined ? 0 : game.resById.get(res)?.reserve ?? 0;
    const avail = game.res(res).sub(keep).toNumber();
    const pull = Math.min(Math.max(0, avail), Math.max(0, want * amt - have) + Math.max(0, cap - have) * fill);
    if (pull > 0) {
      game.subRes(res, D(pull));
      inn[res] = have + pull;
    }
  }
  for (const [res, amt] of Object.entries(input)) {
    const possible = (inn[res] ?? 0) / amt;
    if (possible < want * 0.999) {
      want = possible;
      limit = 'input';
      limitRes = res;
    }
  }
  for (const [res0, amt0] of Object.entries(r.output)) {
    const [res, amt] = game.route(res0, amt0);
    const sp = game.space(res);
    if (!sp) continue;
    const possible = (sp.toNumber() + Math.max(0, game.bufferCap(res) - (out[res] ?? 0))) / amt;
    if (possible < want * 0.999) {
      want = possible;
      limit = 'output';
      limitRes = res;
      game.warnFull(res);
    }
  }
  // Runde 3, Phase 6 (PK 0.4): Ab Epoche 4 steht das Gebäude, wenn ein Nebenprodukt weder ins Lager noch in den
  // Ausgangspuffer passt – außer es wird auf die Halde gekippt
  if (!dump)
    for (const [res0, bp] of blocking) {
      const [res, amt] = game.route(res0, bp.amount);
      const sp = game.space(res);
      if (!sp || !(amt > 0)) continue;
      const possible = (sp.toNumber() + Math.max(0, game.bufferCap(res) - (out[res] ?? 0))) / amt;
      if (possible < want * 0.999) {
        want = possible;
        limit = 'byproduct';
        limitRes = res;
        game.warnFull(res);
      }
    }
  if (!(want > 0)) want = 0;
  if (want > 0) {
    for (const [res, amt] of Object.entries(input)) {
      const left = (inn[res] ?? 0) - want * amt;
      if (left > 1e-12) inn[res] = left;
      else delete inn[res];
    }
    for (const [res, amt] of Object.entries(r.output)) {
      const d = game.deliver(res, want * amt, out);
      if (d.buffered > 0) {
        m.buffering = game.route(res, 1)[0];
        game.warnFull(m.buffering);
      }
    }
    for (const [res, bp] of Object.entries(r.byproducts)) {
      if (dump && blocking.some(([b]) => b === res)) {
        game.addStat('dumped:' + res, D(want * bp.amount));
        continue;
      }
      game.deliver(res, want * bp.amount, out);
    }
  }
  const done = D(want);
  game.consumeWear(def, e, st, done, m);
  m.limit = limit;
  m.limitRes = limitRes;
  game.smooth(m, want / dt, dt);
  game.advanceProgress(m, done, def);
}

/** Runde 3, Phase 6: Nebenprodukte eines Rezepts, die in der aktuellen Epoche das Gebäude blockieren können. */
export function blockingByproducts(game: Game, r: RecipeDef): Array<[Id, RecipeDef['byproducts'][Id]]> {
  const age = game.state.age;
  return Object.entries(r.byproducts).filter(([, bp]) => bp.blockedFromAge !== undefined && age >= bp.blockedFromAge);
}

/** Runde 3, Phase 6: Kann dieses Gebäude ein Nebenprodukt auf die Halde kippen (blockiert eines in dieser Epoche)? */
export function canDump(game: Game, id: Id): boolean {
  return (game.recipesByNode.get(id) ?? []).some((r) => blockingByproducts(game, r).length > 0);
}

/** Runde 3, Phase 6: Halde an/aus. */
export function setDump(game: Game, id: Id, on: boolean) {
  const st = game.state.nodes[id];
  if (!st) return;
  if (on) st.dump = true;
  else delete st.dump;
  game.dirty = true;
}

export function advanceProgress(_game: Game, m: MachineInfo, amount: Decimal, _def: NodeDef) {
  const a = amount.toNumber();
  if (!Number.isFinite(a) || a > 1) {
    m.progress = 1;
    return;
  }
  m.progress = (m.progress + a) % 1;
}

export function warnFull(game: Game, res: Id) {
  if (game.fullWarned.has(res) || game.resById.get(res)?.quietFull) return;
  game.fullWarned.add(res);
  if (!game.state.flags['full:' + res]) {
    game.state.flags['full:' + res] = '1';
    game.events.push({ type: 'full', res });
    const r = game.resById.get(res);
    const grp = game.content.storageGroups.find((x) => x.id === r?.storage);
    if (r) game.log(`${grp?.name ?? 'Lager'} voll: ${r.name}. Weiterverarbeiten oder mehr Platz schaffen.`, 'warn');
  }
}

/** Laufende Verarbeiter, die diesen Rohstoff verbrauchen. */
export function consumersOf(game: Game, res: Id): NodeDef[] {
  // Runde 3, Phase 2.8: nur gebaute, laufende Knoten (activeNodes, gleiche Reihenfolge wie die Inhalte)
  return game.activeNodes.filter((n) => {
    const st = game.state.nodes[n.id];
    if (!st || st.level <= 0 || st.off || (st.load ?? 1) <= 0) return false;
    return n.effects.some((e) => e.type === 'convert' && convertInput(e, st.tier)[res] !== undefined);
  });
}

/** Auslastung setzen (0 = Pause). Wird auf die erlaubten Stufen gerundet. */
export function setLoad(game: Game, id: Id, load: number) {
  const st = game.state.nodes[id];
  if (!st) return;
  const steps = game.balance.loadSteps;
  const v = steps.reduce((best, x) => (Math.abs(x - load) < Math.abs(best - load) ? x : best), steps[steps.length - 1]);
  if (v >= 1) delete st.load;
  else st.load = v;
  // Pause gibt Bewohner frei, Weiterlaufen holt welche zurück (Automatik)
  if (game.state.residents.auto && autoAssign(game)) game.recompute();
}

/** Pause an/aus (0 % ↔ 100 %). */
export function togglePause(game: Game, id: Id) {
  game.setLoad(id, game.load(id) > 0 ? 0 : 1);
}

/** Wofür wird ein Rohstoff gebraucht? (Inhalte, unabhängig vom Spielstand.) */
export function usedFor(game: Game, res: Id): UsedFor {
  const hit = game.usedForCache.get(res);
  if (hit) return hit;
  const inputs: Id[] = [];
  const costs: Id[] = [];
  const wear: Id[] = [];
  // Runde 3, Phase 2.8: je Gebäude-Linie einmal (Stufe I steht für alle Stufen)
  for (const n of game.content.nodes) {
    if ((n.stage ?? 1) > 1) continue;
    if (n.effects.some((e) => e.type === 'convert' && allInputs(e)[res] !== undefined)) inputs.push(n.id);
    // Kosten aller Stufen und Level (`cost.levels`, Runde 3)
    if (costResources(n.cost).has(res)) costs.push(n.id);
    if (n.effects.some((e) => (e.type === 'produce' || e.type === 'convert') && e.wear && wearOptions(e.wear).some((o) => o.res === res))) wear.push(n.id);
  }
  const ages = game.content.ages.filter((a) => a.cost[res] !== undefined).map((a) => a.n);
  const v = { inputs, costs, ages, wear };
  game.usedForCache.set(res, v);
  return v;
}

/** Knoten, die einen Rohstoff herstellen (als Ertrag oder Nebenprodukt). */
export function makersOf(game: Game, res: Id): NodeDef[] {
  const hit = game.makersCache.get(res);
  if (hit) return hit;
  const ids = new Set(game.recipes.filter((r) => r.output[res] !== undefined || r.byproducts[res] !== undefined).map((r) => r.node));
  // Runde 3, Phase 2.8: je Gebäude-Linie einmal (Stufe I)
  const v = game.content.nodes.filter((n) => ids.has(n.id) && (n.stage ?? 1) === 1);
  game.makersCache.set(res, v);
  return v;
}
