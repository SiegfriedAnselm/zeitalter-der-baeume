// Runde 3, Phase 8: Festung – Turmplätze (Typ, Spezialisierung), Mauern in drei Reihen, Munition, Richtung der Wellen,
// Schaden und Reparatur. Teil der Klasse Game (../game.ts): Game reicht die Methoden hierher weiter.
// Inhaltsfrei: Reihen, Turmtypen und Lage der Gebäude stehen in den Daten (`content.combat.fort`, `combat.towers`),
// alle Zahlen in `balance.fort`.
import { D, type Decimal } from '../num';
import { levelCost } from '../formulas';
import type { Id, NodeDef } from '../types';
import type { BattleState, FortRowDef, TowerDef, TowerSpecDef } from '../combat';
import { rand } from '../rng';
import { buildOrder, buildTime, queueCap } from './build';
export { newFort } from '../state';

import type { Game } from '../game';

const slotCache = new WeakMap<object, NodeDef[]>();
/** Alle Turmplätze (Knoten mit `towerSlot`), in der Reihenfolge der Inhalte. */
export function slotNodes(game: Game): NodeDef[] {
  let list = slotCache.get(game.content);
  if (!list) slotCache.set(game.content, (list = game.content.nodes.filter((n) => n.towerSlot)));
  return list;
}

export function fortRow(game: Game, row: Id): FortRowDef | undefined {
  return game.content.combat.fort.rows.find((r) => r.id === row);
}

/** Turmtypen, die gebaut werden können (ihr Typ-Knoten hat mindestens Level 1). */
export function towerTypes(game: Game): TowerDef[] {
  return game.content.combat.towers.filter((t) => game.isBuilt(t.node));
}

/**
 * Stärkster verfügbarer Fernkampfturm (jüngste Epoche) – der Typ, den ein Platz ohne eigene Wahl bekommt.
 * Unterstützung und Torwache (Nahkampf, kurze Reichweite) nur auf eigene Wahl.
 */
export function bestTowerType(game: Game): TowerDef | undefined {
  let best: TowerDef | undefined;
  for (const t of towerTypes(game)) if (!t.support && !t.melee && (!best || (t.ring ?? 1) >= (best.ring ?? 1))) best = t;
  return best ?? towerTypes(game)[0];
}

/** Typ eines Turmplatzes: die eigene Wahl (falls verfügbar), sonst automatisch der stärkste. */
export function slotType(game: Game, id: Id): TowerDef | undefined {
  const want = game.state.fort.slots[id]?.type;
  const t = want ? game.content.combat.towers.find((x) => x.id === want) : undefined;
  return t && game.isBuilt(t.node) ? t : bestTowerType(game);
}

/** Ist der Typ des Platzes fest gewählt (sonst wechselt er automatisch zum stärksten)? */
export function slotPinned(game: Game, id: Id): boolean {
  return !!game.state.fort.slots[id]?.type;
}

/** Gekaufte Spezialisierung des Platzes (nur gültig für den aktuellen Typ). */
export function slotSpec(game: Game, id: Id): TowerSpecDef | undefined {
  const s = game.state.fort.slots[id];
  const t = slotType(game, id);
  if (!s?.spec || !t) return undefined;
  return t.specs?.find((x) => x.id === s.spec);
}

/** Typ wählen (undefined = automatisch). Ein Wechsel verwirft die Spezialisierung (sie gehört zum alten Typ). */
export function setSlotType(game: Game, id: Id, type: Id | undefined): boolean {
  const def = game.nodeById.get(id);
  if (!def?.towerSlot) return false;
  if (type) {
    const t = game.content.combat.towers.find((x) => x.id === type);
    if (!t || !game.isBuilt(t.node)) return false;
  }
  const before = slotType(game, id)?.id;
  const cur = game.state.fort.slots[id] ?? {};
  const next = { ...cur, type };
  if (!type) delete next.type;
  const after = type ?? bestTowerType(game)?.id;
  if (after !== before) delete next.spec;
  game.state.fort.slots[id] = next;
  if (after !== before && after) game.log(`${def.name}: umgerüstet zum ${game.content.combat.towers.find((x) => x.id === after)!.name}.`, 'info');
  game.markDirty();
  return true;
}

export interface SpecInfo {
  ok: boolean;
  cost: Record<Id, Decimal>;
  block?: 'level' | 'res' | 'has' | 'built';
  missing?: Id[];
}

/** Kann die Spezialisierung `opt` für diesen Platz gekauft werden? */
export function specInfo(game: Game, id: Id, opt: Id): SpecInfo {
  const t = slotType(game, id);
  const spec = t?.specs?.find((x) => x.id === opt);
  const cost: Record<Id, Decimal> = {};
  if (!spec) return { ok: false, cost, block: 'built' };
  for (const [r, v] of Object.entries(spec.cost)) cost[r] = D(v).mul(game.costFactor());
  if (game.state.fort.slots[id]?.spec) return { ok: false, cost, block: 'has' };
  if (game.node(id).level < spec.minLevel) return { ok: false, cost, block: 'level' };
  const missing = Object.keys(cost).filter((r) => game.res(r).lt(cost[r]));
  if (missing.length) return { ok: false, cost, block: 'res', missing };
  return { ok: true, cost };
}

/** Spezialisierung kaufen: bezahlt einmal und legt den Typ des Platzes fest. */
export function buySpec(game: Game, id: Id, opt: Id): boolean {
  const info = specInfo(game, id, opt);
  if (!info.ok) return false;
  for (const [r, v] of Object.entries(info.cost)) {
    game.spend(r, v);
    game.addStat('spent:' + r, v);
  }
  const t = slotType(game, id)!;
  game.state.fort.slots[id] = { type: t.id, spec: opt };
  game.addStat('fort.specs', D(1));
  const spec = t.specs!.find((x) => x.id === opt)!;
  game.log(`${game.nodeById.get(id)!.name}: Spezialisierung „${spec.name}“.`, 'level');
  game.events.push({ type: 'choice', id, option: opt });
  game.markDirty();
  return true;
}

// ------------------------------------------------------------ Richtung und Abdeckung

/** Aus welchen Richtungen (Grad, 0 = Norden) die Wellen kommen: anfangs nur von einer Seite, später von allen. */
export function waveDirs(game: Game): number[] {
  const f = game.balance.fort;
  return game.state.age <= f.oneSideUntil ? [f.side] : f.sides;
}

export function angleDist(a: number, b: number): number {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return Math.min(d, 360 - d);
}

/** Abdeckung eines Turms bei Winkel `a` gegen Gegner aus Richtung `dir` (Faktor auf den Schaden). */
export function cover(game: Game, a: number, dir: number): number {
  const d = angleDist(a, dir);
  for (const [deg, f] of game.balance.fort.cover) if (d <= deg) return f;
  return game.balance.fort.cover[game.balance.fort.cover.length - 1]?.[1] ?? 1;
}

/** Mittlere Abdeckung über alle Angriffsrichtungen der aktuellen Epoche. */
export function coverMean(game: Game, a: number): number {
  const dirs = waveDirs(game);
  return dirs.reduce((s, d) => s + cover(game, a, d), 0) / Math.max(1, dirs.length);
}

// ------------------------------------------------------------ Schaden

/** Schaden eines Knotens (0..1); Stufen teilen sich den Schaden ihrer Grundkennung. */
export function dmgOf(game: Game, id: Id): number {
  const base = game.nodeById.get(id)?.base ?? id;
  return Math.max(0, Math.min(1, game.state.fort.dmg[base] ?? 0));
}

function setDmg(game: Game, base: Id, v: number) {
  const x = Math.max(0, Math.min(1, v));
  if (x <= 1e-4) delete game.state.fort.dmg[base];
  else game.state.fort.dmg[base] = x;
}

/** Faktor auf die Produktion eines beschädigten Gebäudes (zerstört = 0). */
export function prodDamage(game: Game, def: NodeDef): number {
  const d = game.state.fort.dmg[def.base ?? def.id];
  return d ? Math.max(0, 1 - d) : 1;
}

/** Aktive Stufe einer Linie (höchste gebaute), z. B. für die Reparaturkosten. */
export function activeStage(game: Game, id: Id): NodeDef | undefined {
  const def = game.nodeById.get(id);
  if (!def) return undefined;
  let cur: NodeDef | undefined;
  for (const n of game.stagesOf.get(def.base ?? id) ?? [def]) if (game.isBuilt(n.id)) cur = n;
  return cur;
}

/** Stärke eines Turmplatzes nach Level (Effekt `slot.<id>`, ohne Level 0). */
export function slotLevelFactor(game: Game, id: Id): number {
  return game.stats['slot.' + id] ?? 0;
}

/** Volles Leben einer Mauer-Reihe (ohne Schaden); 0 = keine Mauer gebaut (die innere hat immer ihr Grundleben). */
export function wallFull(game: Game, row: FortRowDef, inner: boolean): number {
  const st = (k: string) => game.stats[k] ?? 0;
  const built = inner || game.isBuilt(row.wall);
  if (!built) return 0;
  let hp = (inner ? game.content.combat.waves.wallBaseHp : 0) + st(row.wallStat);
  // Steintürme (Mauertürme) der Reihe
  for (const n of slotNodes(game)) {
    if (n.towerSlot!.row !== row.id || !game.isBuilt(n.id)) continue;
    const t = slotType(game, n.id);
    if (!t) continue;
    const add = st(`tw.${t.id}.wallHp`);
    if (add > 0) hp += add * slotLevelFactor(game, n.id) * (1 - dmgOf(game, n.id)) * (1 + (slotSpec(game, n.id)?.mods['wall%'] ?? 0));
  }
  return hp * (1 + st('wall.hp%'));
}

export interface FortWall { node: Id; row: Id; r: number; max: number; hp: number }

/** Gebaute Mauern von außen nach innen, Leben mit dem bleibenden Schaden. Die innerste gibt es immer. */
export function fortWalls(game: Game): FortWall[] {
  const rows = [...game.content.combat.fort.rows].sort((a, b) => a.radius - b.radius);
  const out: FortWall[] = [];
  rows.forEach((row, i) => {
    const max = wallFull(game, row, i === 0);
    if (max <= 0) return;
    out.push({ node: row.wall, row: row.id, r: row.radius, max, hp: max * (1 - dmgOf(game, row.wall)) });
  });
  return out.reverse();
}

// ------------------------------------------------------------ Munition

/** Munition aller gebauten Türme für eine Welle (Gut → Menge). */
export function ammoNeed(game: Game): Record<Id, number> {
  const need: Record<Id, number> = {};
  for (const n of slotNodes(game)) {
    if (!game.isBuilt(n.id) || dmgOf(game, n.id) >= 1) continue;
    const t = slotType(game, n.id);
    for (const [r, v] of Object.entries(t?.ammo ?? {})) need[r] = (need[r] ?? 0) + v;
  }
  // Runde 3, Phase 10: Truppen mit Bedarf je Soldat und Welle (Ritter Hafer, Musketiere Pulver und Kugeln)
  for (const u of game.content.combat.units) {
    const n = unitCount(game, u.id);
    if (n <= 0) continue;
    for (const [r, v] of Object.entries(u.ammo ?? {})) need[r] = (need[r] ?? 0) + v * n;
  }
  return need;
}

/** Soldaten einer Einheit (mit und ohne Ausrüstung). */
function unitCount(game: Game, id: Id): number {
  const t = game.state.army?.units?.[id];
  return t ? t.plain + t.geared : 0;
}

/**
 * Munition für eine Welle: je Gut der Anteil, der da ist; je Turm das knappste seiner Güter (1 = voll versorgt).
 * Mit `consume` wird die Munition aus dem Lager genommen.
 */
export function ammoSupply(game: Game, consume: boolean): { factor: Record<Id, number>; short: Record<Id, number> } {
  const need = ammoNeed(game);
  const ratio: Record<Id, number> = {};
  const short: Record<Id, number> = {};
  for (const [r, v] of Object.entries(need)) {
    const have = game.res(r).toNumber();
    ratio[r] = v > 0 ? Math.max(0, Math.min(1, have / v)) : 1;
    if (have < v) short[r] = v - Math.max(0, have);
    if (consume && v > 0) {
      const take = Math.min(have, v);
      if (take > 0) {
        game.spend(r, D(take));
        game.addStat('spent:' + r, D(take));
        game.addStat('ammo:' + r, D(take));
      }
    }
  }
  const factor: Record<Id, number> = {};
  for (const n of slotNodes(game)) {
    if (!game.isBuilt(n.id)) continue;
    const t = slotType(game, n.id);
    let f = 1;
    for (const r of Object.keys(t?.ammo ?? {})) f = Math.min(f, ratio[r] ?? 1);
    factor[n.id] = f;
  }
  for (const u of game.content.combat.units) {
    if (!u.ammo || unitCount(game, u.id) <= 0) continue;
    let f = 1;
    for (const r of Object.keys(u.ammo)) f = Math.min(f, ratio[r] ?? 1);
    factor['u:' + u.id] = f;
  }
  return { factor, short };
}

// ------------------------------------------------------------ Nach der Welle

export interface FortDamage { id: Id; dmg: number; was: number }

/**
 * Nach einer Welle: Mauern behalten einen Teil des verlorenen Lebens als Schaden, Türme auf der angegriffenen Seite
 * werden beschädigt, nach einer Niederlage werden Gebäude geplündert (zufällig, gewichtet nach Seite und Schutz).
 */
export function afterBattle(game: Game, b: BattleState, won: boolean): FortDamage[] {
  const f = game.balance.fort;
  const out: FortDamage[] = [];
  const hit = (base: Id, add: number, cap = 1) => {
    if (add === 0) return;
    const was = game.state.fort.dmg[base] ?? 0;
    const now = Math.max(0, Math.min(cap, was + add));
    if (Math.abs(now - was) < 1e-4) return;
    setDmg(game, base, now);
    if (now > was && now >= 0.01) {
      out.push({ id: base, dmg: now, was });
      game.addStat('fort.damaged', D(1));
    }
  };
  // Mauern: verlorenes Leben (Start → Ende) bleibt zum Teil als Schaden; Ausbesserung im Kampf zählt dagegen
  let lost = 0;
  let full = 0;
  for (const w of b.walls ?? []) {
    const delta = (w.start - Math.max(0, w.hp)) / Math.max(1e-9, w.max);
    lost += Math.max(0, w.start - Math.max(0, w.hp));
    full += w.max;
    const was = game.state.fort.dmg[w.node] ?? 0;
    const cap = Math.max(was, f.wallMaxDmg);
    hit(w.node, delta * f.wallKeep, cap);
  }
  const wallShare = full > 0 ? lost / full : 0;
  // Türme: Schaden nach Abdeckung der angegriffenen Seite
  const rows = game.content.combat.fort.rows;
  for (const n of slotNodes(game)) {
    if (!game.isBuilt(n.id)) continue;
    const row = rows.find((r) => r.id === n.towerSlot!.row);
    const a = row?.angles[n.towerSlot!.index - 1] ?? 0;
    const k = coverMean(game, a);
    hit(n.id, (won ? f.towerWin * wallShare : f.towerLoss) * k);
  }
  // Niederlage: Gebäude werden geplündert (Produktion sinkt, zerstört = steht)
  if (!won) {
    const places = game.content.combat.fort.places;
    const walls = new Set(fortWalls(game).map((w) => w.row));
    const order = [...rows].sort((x, y) => x.radius - y.radius).map((r) => r.id);
    const protectedRow = (row: Id) => order.slice(order.indexOf(row)).some((r) => walls.has(r));
    const cands: Array<{ id: Id; w: number }> = [];
    for (const [base, p] of Object.entries(places)) {
      const def = game.nodeById.get(base);
      if (!def || !activeStage(game, base)) continue;
      if (!def.effects.some((e) => e.type === 'produce' || e.type === 'convert')) continue;
      cands.push({ id: base, w: coverMean(game, p.a) * (protectedRow(p.row) ? 1 : f.openWeight) });
    }
    const n = Math.round(f.plunder + f.plunderPerAge * game.state.age);
    for (let i = 0; i < n && cands.length; i++) {
      const total = cands.reduce((s, c) => s + c.w, 0);
      let x = rand(game.state.fort) * total;
      let k = 0;
      while (k < cands.length - 1 && x >= cands[k].w) x -= cands[k++].w;
      hit(cands[k].id, f.plunderDmg);
      cands.splice(k, 1);
    }
  }
  for (const d of out) {
    const name = game.nodeById.get(d.id) ? game.nodeName(activeStage(game, d.id)?.id ?? d.id) : d.id;
    if (d.dmg >= 1 && d.was < 1) game.log(`${name} ist zerstört – reparieren!`, 'warn');
  }
  if (out.length) game.markDirty();
  return out;
}

/** Zwischen den Wellen bessert die Ausbesserung (`wall.repair`) die Mauern langsam aus. */
export function tickFort(game: Game, dt: number) {
  const per = (game.stats['wall.repair'] ?? 0) * game.balance.fort.restRepair * dt;
  if (per <= 0) return;
  const rows = [...game.content.combat.fort.rows].sort((a, b) => a.radius - b.radius);
  rows.forEach((row, i) => {
    const d = game.state.fort.dmg[row.wall];
    if (!d) return;
    const max = wallFull(game, row, i === 0);
    if (max <= 0) return;
    setDmg(game, row.wall, d - per / max);
  });
}

// ------------------------------------------------------------ Reparatur

export interface RepairInfo {
  ok: boolean;
  /** Knoten, der repariert wird (aktive Stufe), Schaden, Kosten, Bauzeit (s bei Tempo 1). */
  id: Id;
  dmg: number;
  cost: Record<Id, Decimal>;
  sec: number;
  block?: 'res' | 'building' | 'queue';
  missing?: Id[];
}

/** Reparatur eines beschädigten Knotens: Anteil der Kosten des aktuellen Levels und Zeit nach dem Schaden. */
export function repairInfo(game: Game, id: Id): RepairInfo | null {
  const dmg = dmgOf(game, id);
  if (dmg <= 0) return null;
  const act = activeStage(game, id);
  if (!act) return null;
  const st = game.node(act.id);
  const f = game.balance.fort;
  const ring = act.ring ?? game.catById.get(act.category)?.ring ?? 1;
  const full = levelCost(act, act.stage ?? 1, Math.max(1, st.level), game.balance, game.costFactor() * game.chainCostFactor(act.id), ring);
  const cost: Record<Id, Decimal> = {};
  for (const [r, v] of Object.entries(full)) cost[r] = v.mul(f.repairShare * dmg).ceil().max(1);
  const sec = Math.round(buildTime(game, act.id, Math.max(1, st.level)) * f.repairTime * dmg);
  const base = { id: act.id, dmg, cost, sec };
  if (buildOrder(game, act.id)) return { ...base, ok: false, block: 'building' };
  const missing = Object.keys(cost).filter((r) => game.res(r).lt(cost[r]));
  if (missing.length) return { ...base, ok: false, block: 'res', missing };
  if (sec > 0 && game.state.build.queue.length >= queueCap(game)) return { ...base, ok: false, block: 'queue' };
  return { ...base, ok: true };
}

/** Reparatur beauftragen: bezahlen, mit Bauzeit in die Bauschlange (der Baumeister macht es schneller). */
export function repair(game: Game, id: Id): boolean {
  const info = repairInfo(game, id);
  if (!info?.ok) return false;
  const paid: Record<Id, Decimal> = {};
  for (const [r, v] of Object.entries(info.cost)) {
    paid[r] = game.spend(r, v);
    game.addStat('spent:' + r, v);
  }
  if (info.sec <= 0) {
    repaired(game, info.id);
    return true;
  }
  const st = game.node(info.id);
  game.state.build.queue.push({ id: info.id, tier: st.tier, level: st.level, total: info.sec, done: 0, cost: paid, repair: true });
  game.events.push({ type: 'buildStart', id: info.id, tier: st.tier, level: st.level });
  game.log(`Reparatur beauftragt: ${game.nodeName(info.id)}.`, 'info');
  game.markDirty();
  return true;
}

/** Reparatur fertig: Schaden weg. */
export function repaired(game: Game, id: Id) {
  const base = game.nodeById.get(id)?.base ?? id;
  setDmg(game, base, 0);
  game.addStat('fort.repairs', D(1));
  game.log(`${game.nodeName(id)} ist repariert.`, 'info');
  game.markDirty();
}

/** Alle beschädigten Knoten (Grundkennung → Schaden), stärkster Schaden zuerst. */
export function damaged(game: Game): Array<{ id: Id; dmg: number }> {
  return Object.entries(game.state.fort.dmg)
    .filter(([id, d]) => d >= 0.01 && game.nodeById.has(id))
    .map(([id, dmg]) => ({ id, dmg }))
    .sort((a, b) => b.dmg - a.dmg);
}
