// Was steht wo? Übersetzt den Spielstand in Plätze auf der Karte (Runde 3, Phase 1.5: nur der echte Spielstand, keine Vorschau).
// Ohne Browser und ohne three.js – testbar wie die Engine.
//
// Versteck: Ein Platz ist unsichtbar, bis sein Knoten freigeschaltet ist (im Skillbaum mit Namen zu sehen, nicht nur als „???“).
// Freigeschaltet, aber nicht gebaut = Baustelle; gebaut = Modell mit Stufe (Baustoff/Form) und Level (Größe/Details).
import {
  mapLandscape, mapSlots, mapTowerNodes, mapTowerRows, mapWalls, towerAngles, wallDetails, wallMaterial,
  type MapRingId, type MapSlotDef, type WallMaterial,
} from '../data/map';

import { stageId } from '../engine/formulas';

export { polar } from '../data/map';

/** Was die Karte vom Spiel wissen muss. `Game` aus der Engine erfüllt das. */
export interface MapSource {
  state: { age: number; nodes: Record<string, { tier: number; level: number } | undefined> };
  nodeById: Map<string, unknown>;
  isBuilt(id: string): boolean;
  isVisible(id: string): boolean;
  res(id: string): { toNumber(): number };
  cap(id: string): { toNumber(): number } | null;
}

export type SlotStatus = 'built' | 'site' | 'hidden';

export interface PlacedSlot { def: MapSlotDef; status: SlotStatus; tier: number; level: number }
export interface PlacedWall {
  id: string; ring: MapRingId; radius: number; node?: string;
  status: SlotStatus; tier: number; level: number; material: WallMaterial;
  details: Array<'crenels' | 'bell' | 'repair'>;
}
export interface PlacedTower {
  id: string; ring: MapRingId; angle: number; radius: number; index: number;
  status: SlotStatus; node?: string; tier: number; level: number;
}
export interface MapLandscapeState {
  /** Anteil der Bäume im Wald (0–1). */
  forest: number;
  /** Ley-Knoten sichtbar (ab Epoche 10). */
  ley: boolean;
  paved: boolean;
  rail: boolean;
}
export interface MapLayout { age: number; slots: PlacedSlot[]; walls: PlacedWall[]; towers: PlacedTower[]; land: MapLandscapeState }

function nodeStatus(g: MapSource, node: string | undefined): SlotStatus {
  // Geplante Knoten gibt es noch nicht: Ihr Platz bleibt unsichtbar.
  if (!node || !g.nodeById.has(node)) return 'hidden';
  if (g.isBuilt(node)) return 'built';
  return g.isVisible(node) ? 'site' : 'hidden';
}

const tierLevel = (g: MapSource, node?: string) => {
  // Runde 3, Phase 2.8: Stufen sind eigene Knoten (`<id>_t<T>`) auf dem Platz ihrer Stufe I – das Modell zeigt die
  // höchste gebaute Stufe
  let t = 1;
  while (node && (g.state.nodes[stageId(node, t + 1)]?.level ?? 0) > 0) t++;
  const n = node ? g.state.nodes[stageId(node, t)] : undefined;
  return { tier: t, level: n?.level ?? 0 };
};

/** Karte aus dem echten Spielstand. */
export function layoutFromGame(g: MapSource): MapLayout {
  const age = g.state.age;
  const slots: PlacedSlot[] = mapSlots.map((def) => {
    // Das Hauptgebäude steht immer und wächst mit der Epoche.
    if (!def.node && !def.planned && !def.reserve) return { def, status: 'built', tier: age, level: 1 };
    const status = def.reserve ? 'hidden' : nodeStatus(g, def.node);
    return { def, status, ...tierLevel(g, def.node) };
  });

  const walls: PlacedWall[] = mapWalls.map((w) => {
    const status = nodeStatus(g, w.node);
    const { tier, level } = tierLevel(g, w.node);
    const details = Object.entries(wallDetails).filter(([n]) => w.id === 'w_inner' && g.nodeById.has(n) && g.isBuilt(n)).map(([, d]) => d);
    return { id: w.id, ring: w.ring, radius: w.radius, node: w.node ?? w.planned, status, tier, level, material: wallMaterial(tier), details };
  });

  const towers = placeTowers(g);

  const trees = g.res(mapLandscape.forest.resource).toNumber();
  const cap = g.cap(mapLandscape.forest.resource)?.toNumber() ?? 0;
  const L = mapLandscape;
  const land: MapLandscapeState = {
    forest: cap > 0 ? Math.max(0, Math.min(1, trees / cap)) : 1,
    ley: age >= L.ley.from,
    paved: age >= L.roads.pavedFrom,
    rail: age >= L.roads.railFrom,
  };
  return { age, slots, walls, towers, land };
}

/**
 * Türme einzeln: Platz n ist unsichtbar, bis genau dieser Turm freigeschaltet ist. Bis Phase 8 ist jeder freigeschaltete
 * Turmtyp ein Turm; die Turmtypen belegen die Plätze in fester Reihenfolge (Wellenseite, gegenüber, Seiten, Diagonalen).
 */
export function placeTowers(g: MapSource): PlacedTower[] {
  const unlocked = mapTowerNodes.filter((id) => g.nodeById.has(id) && (g.isBuilt(id) || g.isVisible(id)));
  const out: PlacedTower[] = [];
  let k = 0;
  for (const row of mapTowerRows) {
    towerAngles(row.count).forEach((angle, i) => {
      const node = unlocked[k];
      k++;
      const base = { id: `t_${row.ring}_${i + 1}`, ring: row.ring, angle, radius: row.radius, index: i + 1 };
      if (!node) { out.push({ ...base, status: 'hidden', tier: 1, level: 0 }); return; }
      const status: SlotStatus = g.isBuilt(node) ? 'built' : 'site';
      out.push({ ...base, status, node, ...tierLevel(g, node) });
    });
  }
  return out;
}
