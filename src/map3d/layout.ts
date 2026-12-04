// Was steht wo? Übersetzt den Spielstand (oder eine Vorschau „Zeitalter n“) in Plätze auf der Karte.
// Ohne Browser und ohne three.js – testbar wie die Engine.
import { mapSlots, mapTowerRows, mapWalls, towerAngles, type MapRingId, type MapSlotDef } from '../data/map';

/** Was die Karte vom Spiel wissen muss. `Game` aus der Engine erfüllt das. */
export interface MapSource {
  state: { age: number; nodes: Record<string, { tier: number; level: number } | undefined> };
  isBuilt(id: string): boolean;
  isVisible(id: string): boolean;
}

export type SlotStatus = 'built' | 'plot' | 'hidden';

export interface PlacedSlot { def: MapSlotDef; status: SlotStatus; tier: number }
export interface PlacedWall { id: string; ring: MapRingId; radius: number; stone: boolean }
export interface PlacedTower { id: string; ring: MapRingId; angle: number; radius: number; built: boolean }
export interface MapLayout { age: number; slots: PlacedSlot[]; walls: PlacedWall[]; towers: PlacedTower[] }

const TOWER_NODES = ['tw_wood', 'tw_bow', 'tw_fire', 'tw_ballista', 'tw_trebuchet', 'tw_cannon', 'tw_mortar', 'tw_tesla', 'tw_laser'];

/** Karte aus dem echten Spielstand: gebaut = Knoten gebaut, Baustelle = Knoten sichtbar, sonst Nebel. */
export function layoutFromGame(g: MapSource): MapLayout {
  const age = g.state.age;
  const slots: PlacedSlot[] = mapSlots.map((def) => {
    if (!def.node) return { def, status: 'built', tier: Math.min(3, age) };
    if (g.isBuilt(def.node)) return { def, status: 'built', tier: g.state.nodes[def.node]?.tier ?? 1 };
    return { def, status: g.isVisible(def.node) ? 'plot' : 'hidden', tier: 1 };
  });
  const walls: PlacedWall[] = mapWalls
    .filter((w) => w.node && g.isBuilt(w.node))
    .map((w) => ({ id: w.id, ring: w.ring, radius: w.radius, stone: age >= 3 })); // Runde 3: Holz in Ur- und Jungsteinzeit, Stein ab der Bronzezeit
  // Noch gibt es Türme nur als Typen mit Level (Phase 7 macht jeden Turm einzeln). Bis dahin:
  // so viele innere Turmplätze bebaut, wie Turm-Level gekauft sind.
  const levels = TOWER_NODES.reduce((sum, id) => sum + (g.isBuilt(id) ? g.state.nodes[id]?.level ?? 0 : 0), 0);
  const towers = towerSlots((ring, i) => ring === 'kern' && i < levels);
  return { age, slots, walls, towers };
}

/** Vorschau: So sähe die Karte am Ende von Zeitalter `age` aus (alles, was bis dahin üblich ist). */
export function layoutPreview(age: number): MapLayout {
  const slots: PlacedSlot[] = mapSlots.map((def) => {
    if (def.age <= age) return { def, status: 'built', tier: Math.max(1, Math.min(3, age - def.age + 1)) };
    return { def, status: def.age === age + 1 ? 'plot' : 'hidden', tier: 1 };
  });
  const walls: PlacedWall[] = mapWalls
    .filter((w) => w.age <= age)
    .map((w) => ({ id: w.id, ring: w.ring, radius: w.radius, stone: age > w.age || w.ring === 'ring' }));
  const towers = towerSlots((ring, i) => {
    const row = mapTowerRows.find((r) => r.ring === ring)!;
    let upTo = 0;
    for (const step of row.ages) if (step.age <= age) upTo = step.upTo;
    return i < upTo;
  });
  return { age, slots, walls, towers };
}

function towerSlots(built: (ring: MapRingId, index: number) => boolean): PlacedTower[] {
  const out: PlacedTower[] = [];
  for (const row of mapTowerRows) {
    towerAngles(row.count).forEach((angle, i) => {
      out.push({ id: `t_${row.ring}_${i + 1}`, ring: row.ring, angle, radius: row.radius, built: built(row.ring, i) });
    });
  }
  return out;
}

/** Polarkoordinaten der Karte (0° = Norden, im Uhrzeigersinn) in x/z der Szene. */
export function polar(angleDeg: number, radius: number): { x: number; z: number } {
  const a = (angleDeg * Math.PI) / 180;
  return { x: Math.sin(a) * radius, z: -Math.cos(a) * radius };
}
