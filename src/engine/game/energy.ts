// Energie (Runde 3, Phase 5; PK 0.2a, SPIELDESIGN 6.6) als allgemeine Engine-Regel ohne Inhalte: Energie-Arten haben
// Einheiten (Bestand eines Guts und/oder Kennzahl `energy:<art>`), der Spieler teilt sie Gebäuden mit Anschluss
// (`NodeDef.energy`) zu. Eingesetzte Einheiten verbrauchen Unterhalt. Sind mehr Gebäude angeschlossen als Einheiten da
// oder fehlt Unterhalt, laufen alle angeschlossenen anteilig schwächer (so funktionieren später auch Dampf und Strom).
// Ochsen (Bronzezeit) sind die erste Art, Wasserräder (Eisenzeit, Phase 6) die zweite; Wind (10) und Dampf/Strom (11)
// nutzen dieselbe Regel.
// Teil der Klasse Game (../game.ts).
import { D, ZERO, dmin } from '../num';
import type { EnergyDef, Id, NodeDef } from '../types';

import type { Game } from '../game';

/** Energie-Art nach Kennung. */
export function energyDef(game: Game, kind: Id): EnergyDef | undefined {
  return game.content.energy?.find((e) => e.id === kind);
}

/** Energie-Arten, die es schon gibt (Epoche erreicht). */
export function energyKinds(game: Game): EnergyDef[] {
  return (game.content.energy ?? []).filter((e) => game.state.age >= e.age);
}

/** Einheiten einer Art: ganze Stück des Guts plus Kennzahl `energy:<art>` (Quellen-Knoten). */
export function energySupply(game: Game, kind: Id): number {
  const def = energyDef(game, kind);
  if (!def) return 0;
  const fromRes = def.res ? Math.floor(game.res(def.res).toNumber() + 1e-9) : 0;
  return Math.max(0, fromRes + Math.floor(game.stats['energy:' + kind] ?? 0));
}

/** Grundkennung einer Linie (Stufe I steht für alle Stufen). */
function baseOf(game: Game, id: Id): Id {
  return game.nodeById.get(id)?.base ?? id;
}

/** Aktive Stufe einer Linie (gebaut, nicht abgelöst) – oder undefined. */
function activeStage(game: Game, base: Id): NodeDef | undefined {
  for (const n of game.stagesOf.get(base) ?? []) if (game.isActive(n.id)) return n;
  return undefined;
}

/** Gebäude-Linien (Grundkennung), denen eine Art zugeteilt ist und die gerade gebaut sind. */
export function energyUsers(game: Game, kind: Id): Id[] {
  const out: Id[] = [];
  for (const [base, k] of Object.entries(game.state.energy ?? {})) if (k === kind && activeStage(game, base)) out.push(base);
  return out;
}

/** Linien mit Anschluss für diese Art (sichtbar oder gebaut), in der Reihenfolge der Inhalte. */
export function energyHooks(game: Game, kind: Id): NodeDef[] {
  return game.content.nodes.filter((n) => (n.stage ?? 1) === 1 && n.energy?.[kind] !== undefined && (game.isBuilt(n.id) || game.isVisible(n.id)));
}

/**
 * Versorgung einer Art (0..1): Einheiten / angeschlossene Gebäude (höchstens 1) × Anteil des gedeckten Unterhalts
 * (zuletzt im Tick gemessen).
 */
export function energyRatio(game: Game, kind: Id): number {
  const users = energyUsers(game, kind).length;
  if (!users) return 0;
  const cover = Math.min(1, energySupply(game, kind) / users);
  return cover * (game.energyFed[kind] ?? 1) * energySwing(game, kind);
}

/**
 * Runde 3, Phase 10: Schwankung einer Art (Wind) als Faktor zwischen `swing.min` und `swing.max`, rein aus der
 * Spielzeit (zwei überlagerte Sinuswellen) – ohne Zufall und ohne Spielstand, auch offline gleich. Ohne `swing` = 1.
 */
export function energySwing(game: Game, kind: Id): number {
  const sw = energyDef(game, kind)?.swing;
  if (!sw) return 1;
  const t = game.state.time ?? 0;
  const p = Math.max(1, sw.periodSec);
  const wave = 0.65 * Math.sin((2 * Math.PI * t) / p) + 0.35 * Math.sin((2 * Math.PI * t) / (p * 0.37) + 1.3);
  const mid = (sw.min + sw.max) / 2;
  const amp = (sw.max - sw.min) / 2;
  return Math.max(sw.min, Math.min(sw.max, mid + amp * wave));
}

/** Bonus einer Linie mit dieser Art bei voller Versorgung (0,5 = +50 %), inkl. Kennzahl `energy%:<art>`. */
export function energyBonus(game: Game, id: Id, kind: Id): number {
  const def = game.nodeById.get(id);
  const b = def?.energy?.[kind];
  if (b === undefined) return 0;
  return b * (1 + (game.stats['energy%:' + kind] ?? 0));
}

/** Tempo-Faktor eines Gebäudes aus Energie (1 = ohne). */
export function energyFactor(game: Game, id: Id): number {
  const kind = game.state.energy?.[baseOf(game, id)];
  if (!kind) return 1;
  return 1 + energyBonus(game, id, kind) * energyRatio(game, kind);
}

/** Wie viele Gebäude laufen gerade mit Energie (einer Art oder aller Arten)? Teilversorgte zählen anteilig (abgerundet). */
export function energizedCount(game: Game, kind?: Id): number {
  const kinds = kind ? [kind] : (game.content.energy ?? []).map((e) => e.id);
  let n = 0;
  for (const k of kinds) n += Math.floor(energyUsers(game, k).length * Math.min(1, energyRatio(game, k) / energySwing(game, k)) + 1e-6);
  return n;
}

/**
 * Energie zuteilen (`kind`) oder abziehen (undefined). Nur für Linien mit Anschluss dieser Art; zuteilen nur, solange
 * freie Einheiten da sind. Liefert, ob sich etwas geändert hat.
 */
export function setEnergy(game: Game, id: Id, kind: Id | undefined): boolean {
  const base = baseOf(game, id);
  const map = (game.state.energy ??= {});
  if (!kind) {
    if (!map[base]) return false;
    delete map[base];
    game.dirty = true;
    return true;
  }
  const def = game.nodeById.get(base);
  if (!def?.energy || def.energy[kind] === undefined || !energyDef(game, kind)) return false;
  if (!activeStage(game, base)) return false;
  if (map[base] === kind) return false;
  if (energyFree(game, kind) < 1) return false;
  map[base] = kind;
  game.dirty = true;
  return true;
}

/** Freie Einheiten einer Art (Einheiten − angeschlossene Gebäude, nicht unter 0). */
export function energyFree(game: Game, kind: Id): number {
  return Math.max(0, energySupply(game, kind) - energyUsers(game, kind).length);
}

/**
 * Automatisch verteilen: freie Einheiten an gebaute Gebäude ohne Energie, größter Bonus zuerst (bei Gleichstand die
 * Reihenfolge der Inhalte). Sind mehr Gebäude angeschlossen als Einheiten da, werden die mit dem kleinsten Bonus
 * abgezogen. Liefert die Zahl der Änderungen.
 */
export function autoEnergy(game: Game, kind: Id): number {
  let changes = 0;
  const map = (game.state.energy ??= {});
  const users = energyUsers(game, kind)
    .map((b) => ({ b, v: energyBonus(game, b, kind) }))
    .sort((x, y) => x.v - y.v);
  let over = users.length - energySupply(game, kind);
  for (const u of users) {
    if (over <= 0) break;
    delete map[u.b];
    over--;
    changes++;
  }
  // Runde 3, Phase 6: Auch Gebäude, die eine schwächere Art haben (Mühle mit Ochse, Wasserrad frei), wechseln – die
  // frei werdende Einheit verteilt der nächste Durchlauf ihrer Art. Größter Gewinn zuerst.
  const gain = (id: Id) => energyBonus(game, id, kind) - (map[id] ? energyBonus(game, id, map[id]) : 0);
  const free = game.content.nodes
    .filter((n) => (n.stage ?? 1) === 1 && n.energy?.[kind] !== undefined && map[n.id] !== kind && activeStage(game, n.id) && gain(n.id) > 1e-9)
    .sort((a, b) => gain(b.id) - gain(a.id));
  for (const n of free) {
    if (energyFree(game, kind) < 1) break;
    if (setEnergy(game, n.id, kind)) changes++;
  }
  if (changes) game.dirty = true;
  return changes;
}

/**
 * Unterhalt im Tick: Jede eingesetzte Einheit (höchstens so viele wie Gebäude angeschlossen sind) verbraucht ihren
 * Unterhalt (über der Rücklage, z. B. Saatgut). Der gedeckte Anteil bestimmt die Versorgung bis zum nächsten Tick.
 */
export function tickEnergy(game: Game, dt: number) {
  for (const def of game.content.energy ?? []) {
    const users = energyUsers(game, def.id).length;
    const supply = energySupply(game, def.id);
    // Neue oder fehlende Einheiten ändern das Tempo der angeschlossenen Gebäude → neu berechnen. Runde 3, Phase 6.1:
    // nur die eingesetzten zählen (Tempo hängt an min(Gebäude, Einheiten)) – eine wachsende Herde löst sonst jeden Takt aus
    // Wind (Phase 10): Schwankung in Schritten von 5 % → nur dann neu rechnen
    const swing = def.swing ? Math.round(energySwing(game, def.id) * 20) : 0;
    const seen = `${users}/${Math.min(users, supply)}/${swing}`;
    if (game.energySeen[def.id] !== seen) {
      game.energySeen[def.id] = seen;
      game.dirty = true;
    }
    const used = Math.min(users, supply);
    const before = game.energyFed[def.id] ?? 1;
    if (!used || !def.upkeep) {
      game.energyFed[def.id] = 1;
      if (Math.abs(before - 1) > 0.01) game.dirty = true;
      continue;
    }
    let fed = 1;
    for (const [res, perMin] of Object.entries(def.upkeep)) {
      let need = (used * perMin * dt) / 60;
      if (need <= 0) continue;
      const full = need;
      // Runde 3, Phase 6: Ersatzfutter zuerst (z. B. Spreu statt Getreide)
      const alt = def.upkeepAlt?.[res];
      if (alt && alt.per > 0) {
        const altTake = dmin(game.res(alt.res), D(need * alt.per));
        if (altTake.gt(ZERO)) {
          game.subRes(alt.res, altTake);
          game.addStat('upkeep:' + alt.res, altTake);
          need -= altTake.toNumber() / alt.per;
        }
        if (need <= 1e-12) continue;
      }
      const keep = game.resById.get(res)?.reserve ?? 0;
      const have = game.res(res).sub(keep).max(0);
      const take = dmin(have, D(need));
      if (take.gt(ZERO)) {
        game.subRes(res, take);
        game.addStat('upkeep:' + res, take);
      }
      fed = Math.min(fed, (full - need + take.toNumber()) / full);
    }
    game.energyFed[def.id] = fed;
    if (Math.abs(before - fed) > 0.01) game.dirty = true;
  }
}

/** Unterhalt einer Art je Minute bei der aktuellen Zahl eingesetzter Einheiten (für die Anzeige). */
export function energyUpkeep(game: Game, kind: Id): Record<Id, number> {
  const def = energyDef(game, kind);
  const used = Math.min(energyUsers(game, kind).length, energySupply(game, kind));
  const out: Record<Id, number> = {};
  for (const [r, v] of Object.entries(def?.upkeep ?? {})) out[r] = v * used;
  return out;
}
