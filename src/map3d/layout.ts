// Was steht wo? Übersetzt den Spielstand in Plätze auf der Karte (Runde 3, Phase 1.5: nur der echte Spielstand, keine Vorschau).
// Ohne Browser und ohne three.js – testbar wie die Engine.
//
// Versteck: Ein Platz ist unsichtbar, bis sein Knoten freigeschaltet ist (im Skillbaum mit Namen zu sehen, nicht nur als „???“).
// Freigeschaltet, aber nicht gebaut = Baustelle; gebaut = Modell mit Stufe (Baustoff/Form) und Level (Größe/Details).
import {
  fillStage, mapLandscape, mapSlots, mapTowerRows, mapWalls, towerMapAngles, towerSlotNode, wallDetails, wallMaterial,
  type FillStage, type MapRingId, type MapSlotDef, type WallMaterial,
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
  /** Rohstoffe mit ihrer Lagergruppe (für den Füllstand der Lagergebäude). Fehlt = keine Füllstände. */
  resById?: Map<string, { storage?: string; quietFull?: boolean }>;
  /** Runde 3, Phase 8: Typ eines Turmplatzes (Knoten des Turmtyps) und Schaden (0..1). Fehlt = alter Stand ohne Plätze. */
  slotType?(id: string): { node: string } | undefined;
  dmgOf?(id: string): number;
}

export type SlotStatus = 'built' | 'site' | 'hidden';

export interface PlacedSlot {
  def: MapSlotDef; status: SlotStatus; tier: number; level: number;
  /** Füllstand eines gebauten Lagergebäudes (leer/25/50/75/100 %); fehlt bei allen anderen Gebäuden. */
  fill?: FillStage;
}
export interface PlacedWall {
  id: string; ring: MapRingId; radius: number; node?: string;
  status: SlotStatus; tier: number; level: number; material: WallMaterial;
  details: Array<'crenels' | 'bell' | 'repair'>;
  /** Tor-Winkel in Grad (Phase 6.5.5: Kern 4 Tore, Stadt und Ring 8). */
  gates: number[];
}
export interface PlacedTower {
  id: string; ring: MapRingId; angle: number; radius: number; index: number;
  /** `node` = Turmtyp (bestimmt das Modell), `slot` = Knoten des Turmplatzes (Tipp springt dorthin). */
  status: SlotStatus; node?: string; slot?: string; tier: number; level: number;
  /** Runde 3, Phase 8: Schaden (0..1). */
  dmg?: number;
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
    const placed: PlacedSlot = { def, status, ...tierLevel(g, def.node) };
    if (status === 'built') {
      const share = storageFill(g, def.node);
      if (share !== undefined) placed.fill = fillStage(share);
    }
    return placed;
  });

  const walls: PlacedWall[] = mapWalls.map((w) => {
    const status = nodeStatus(g, w.node);
    const { tier, level } = tierLevel(g, w.node);
    const details = Object.entries(wallDetails).filter(([n]) => w.id === 'w_inner' && g.nodeById.has(n) && g.isBuilt(n)).map(([, d]) => d);
    return { id: w.id, ring: w.ring, radius: w.radius, node: w.node ?? w.planned, status, tier, level, material: wallMaterial(tier, w.materials), details,
      gates: mapTowerRows.find((r) => r.wall === w.id)?.gates ?? [180] };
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

/** Lagergruppen, die ein Knoten vergrößert (`storage`-Effekt oder Kennzahl `storage%:<Gruppe>`, `*` = alle). */
export function storageGroupsOf(node: unknown): string[] {
  const effects = (node as { effects?: Array<{ type: string; group?: string; key?: string }> } | undefined)?.effects ?? [];
  const out: string[] = [];
  for (const e of effects) {
    if (e.type === 'storage' && e.group) out.push(e.group);
    else if (e.type === 'stat' && e.key?.startsWith('storage%:')) out.push(e.key.slice('storage%:'.length));
  }
  return out;
}

/**
 * Füllstand (0–1) eines Lagergebäudes: Mittel der Füllung aller Güter seiner Lagergruppen, die gerade vorrätig sind
 * (leere Güter späterer Epochen ziehen das Lager nicht nach unten). `undefined` = kein Lagergebäude.
 */
export function storageFill(g: MapSource, node: string | undefined): number | undefined {
  if (!node || !g.resById) return undefined;
  const groups = storageGroupsOf(g.nodeById.get(node));
  if (!groups.length) return undefined;
  let counted = false;
  const all = groups.includes('*');
  let sum = 0, n = 0;
  for (const [id, r] of g.resById) {
    // Landschaft (Wald) ist kein Lager: Der Förster bekommt keinen Füllstand.
    if (!r.storage || r.quietFull || (!all && !groups.includes(r.storage))) continue;
    const cap = g.cap(id)?.toNumber() ?? 0;
    const have = g.res(id).toNumber();
    counted = true;
    if (cap <= 0 || have <= 0) continue;
    sum += Math.min(1, have / cap);
    n++;
  }
  if (!counted) return undefined;
  return n ? sum / n : 0;
}

/**
 * Türme einzeln (Runde 3, Phase 8): Platz `t_<ring>_<n>` gehört dem Knoten `tp_<ring>_<n>`. Unsichtbar, bis der Platz
 * freigeschaltet ist; gebaut zeigt er das Modell seines Turmtyps (Stufe des Typs = Baustoff, Level des Platzes = Höhe).
 */
export function placeTowers(g: MapSource): PlacedTower[] {
  const out: PlacedTower[] = [];
  for (const row of mapTowerRows) {
    towerMapAngles(row).forEach((angle, i) => {
      const slot = towerSlotNode(row.ring, i + 1);
      const base = { id: `t_${row.ring}_${i + 1}`, ring: row.ring, angle, radius: row.radius, index: i + 1, slot };
      const status = nodeStatus(g, slot);
      if (status === 'hidden') { out.push({ ...base, status, tier: 1, level: 0 }); return; }
      const type = g.slotType?.(slot)?.node;
      const level = g.state.nodes[slot]?.level ?? 0;
      out.push({ ...base, status, node: type, tier: tierLevel(g, type).tier, level, dmg: g.dmgOf?.(slot) ?? 0 });
    });
  }
  return out;
}
