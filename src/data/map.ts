// 3D-Karte (Prototyp): feste Plätze für Gebäude, Zonen, Mauern und Türme.
// Eine Karte mit drei Ringen: Kern (Hauptgebäude, Held, Militär), Stadt (Verarbeitung), Ring (Rohstoffzonen).
// Winkel in Grad, 0 = Norden, im Uhrzeigersinn. Radius in Metern. Die Wellen kommen von Süden (180°).
// Jeder abgebaute Rohstoff hat seine Zone im Ring und sein Verarbeitungsgebäude in der Stadt im selben Winkel.

export type MapRingId = 'kern' | 'stadt' | 'ring';

/** Modelle, die die Karte aus Grundformen baut (siehe src/map3d/models.ts). */
export type MapModel =
  | 'hall' | 'house' | 'campfire' | 'barracks' | 'range' | 'stable' | 'smithy' | 'hospital'
  | 'sawmill' | 'store' | 'workshop' | 'mason' | 'granary' | 'weaver' | 'smelter' | 'windmill'
  | 'library' | 'temple' | 'mint'
  | 'forest' | 'bushes' | 'hunt' | 'fish' | 'field' | 'pasture' | 'quarry' | 'mine' | 'goldpan' | 'reeds';

export interface MapSlotDef {
  /** Feste Platz-ID (bleibt für immer gleich, auch wenn sich der Knoten ändert). */
  id: string;
  ring: MapRingId;
  angle: number;
  radius: number;
  model: MapModel;
  /** Knoten im Skilltree, der den Platz bebaut. Fehlt er, steht der Platz immer (Hauptgebäude). */
  node?: string;
  /** Epoche (1–10, Runde 3), in der der Platz bebaut wird (nur für die Vorschau „Epoche n“); bei Knoten = Epoche des Knotens. */
  age: number;
  /** Drehung des Modells in Grad (zusätzlich zur Ausrichtung zur Mitte). */
  turn?: number;
}

export interface MapWallDef {
  id: string;
  ring: MapRingId;
  radius: number;
  node?: string;
  age: number;
}

export interface MapTowerRowDef {
  ring: MapRingId;
  radius: number;
  count: number;
  /** Zeitalter, ab dem die Reihe in der Vorschau gefüllt wird, und wie viele Türme je Zeitalter dazukommen. */
  ages: Array<{ age: number; upTo: number }>;
}

export const mapRings: Array<{ id: MapRingId; name: string; inner: number; outer: number }> = [
  { id: 'kern', name: 'Kern', inner: 0, outer: 26 },
  { id: 'stadt', name: 'Stadt', inner: 26, outer: 58 },
  { id: 'ring', name: 'Ring', inner: 58, outer: 112 },
];

export const mapSlots: MapSlotDef[] = [
  // ── Kern ──────────────────────────────────────────
  { id: 'k_hall', ring: 'kern', angle: 0, radius: 0, model: 'hall', age: 1 },
  { id: 'k_fire', ring: 'kern', angle: 180, radius: 9, model: 'campfire', node: 'campfire', age: 1 },
  { id: 'k_house1', ring: 'kern', angle: 300, radius: 14, model: 'house', node: 'house', age: 1 },
  { id: 'k_longhouse', ring: 'kern', angle: 45, radius: 14, model: 'house', node: 'b_longhouse', age: 1, turn: 90 },
  { id: 'k_hospital', ring: 'kern', angle: 250, radius: 15, model: 'hospital', node: 'b_hospital', age: 2 },
  { id: 'k_barracks', ring: 'kern', angle: 120, radius: 15, model: 'barracks', node: 'b_barracks', age: 1 },
  { id: 'k_range', ring: 'kern', angle: 150, radius: 18, model: 'range', node: 'b_range', age: 1 },
  { id: 'k_stable', ring: 'kern', angle: 90, radius: 18, model: 'stable', node: 'b_stable', age: 3 },
  { id: 'k_smithy', ring: 'kern', angle: 210, radius: 17, model: 'smithy', node: 'b_smithy', age: 4 },
  { id: 'k_camp', ring: 'kern', angle: 335, radius: 19, model: 'workshop', node: 'b_camp', age: 1 },

  // ── Stadt ─────────────────────────────────────────
  // Holz (Nordwesten bis Norden)
  { id: 's_sawmill', ring: 'stadt', angle: 325, radius: 38, model: 'sawmill', node: 'sawmill', age: 2 },
  { id: 's_platemill', ring: 'stadt', angle: 345, radius: 44, model: 'sawmill', node: 'platemill', age: 3 },
  { id: 's_woodstore', ring: 'stadt', angle: 308, radius: 46, model: 'store', node: 'woodstore', age: 1 },
  // Stein (Nordosten)
  { id: 's_mason', ring: 'stadt', angle: 32, radius: 38, model: 'mason', node: 'mason', age: 2 },
  { id: 's_stonestore', ring: 'stadt', angle: 50, radius: 46, model: 'store', node: 'stonestore', age: 1 },
  // Metall (Osten)
  { id: 's_smelter', ring: 'stadt', angle: 78, radius: 38, model: 'smelter', node: 'smelter', age: 3 },
  { id: 's_foundry', ring: 'stadt', angle: 95, radius: 46, model: 'smelter', node: 'foundry', age: 3 },
  { id: 's_metalstore', ring: 'stadt', angle: 110, radius: 38, model: 'store', node: 'metalstore', age: 3 },
  { id: 's_bloomery', ring: 'stadt', angle: 125, radius: 46, model: 'smelter', node: 'bloomery', age: 4 },
  { id: 's_charcoal', ring: 'stadt', angle: 140, radius: 38, model: 'smelter', node: 'charcoal', age: 2 },
  { id: 's_mint', ring: 'stadt', angle: 150, radius: 48, model: 'mint', node: 'mint', age: 4 },
  // Waffenkammer (Süden, nahe am Tor)
  { id: 's_tipmaker', ring: 'stadt', angle: 162, radius: 38, model: 'workshop', node: 'tipmaker', age: 1 },
  { id: 's_fletcher', ring: 'stadt', angle: 200, radius: 38, model: 'workshop', node: 'fletcher', age: 3 },
  { id: 's_bowyer', ring: 'stadt', angle: 213, radius: 47, model: 'workshop', node: 'bowyer', age: 3 },
  // Nahrung und Stoffe (Südwesten bis Westen)
  { id: 's_granary', ring: 'stadt', angle: 228, radius: 38, model: 'granary', node: 'granary', age: 1 },
  { id: 's_windmill', ring: 'stadt', angle: 240, radius: 48, model: 'windmill', node: 'b_windmill', age: 5 },
  { id: 's_weaver', ring: 'stadt', angle: 255, radius: 38, model: 'weaver', node: 'weaver', age: 3 },
  { id: 's_ropery', ring: 'stadt', angle: 272, radius: 46, model: 'weaver', node: 'ropery', age: 1 },
  { id: 's_warehouse', ring: 'stadt', angle: 288, radius: 37, model: 'store', node: 'b_warehouse', age: 2 },
  // Wissen und Glaube (zwischen den Ketten)
  { id: 's_scribe', ring: 'stadt', angle: 12, radius: 46, model: 'library', node: 'scribe', age: 3 },
  { id: 's_shrine', ring: 'stadt', angle: 62, radius: 33, model: 'temple', node: 'shrine', age: 4 },

  // ── Ring (Rohstoffzonen) ──────────────────────────
  { id: 'r_forest', ring: 'ring', angle: 330, radius: 84, model: 'forest', node: 'forester', age: 1 },
  { id: 'r_bushes', ring: 'ring', angle: 300, radius: 74, model: 'bushes', node: 'gatherer', age: 1 },
  { id: 'r_quarry', ring: 'ring', angle: 35, radius: 82, model: 'quarry', node: 'quarry', age: 2 },
  { id: 'r_stones', ring: 'ring', angle: 15, radius: 70, model: 'quarry', node: 'stonecollector', age: 1 },
  { id: 'r_copper', ring: 'ring', angle: 72, radius: 80, model: 'mine', node: 'coppermine', age: 3 },
  { id: 'r_tin', ring: 'ring', angle: 92, radius: 72, model: 'mine', node: 'tinmine', age: 3 },
  { id: 'r_iron', ring: 'ring', angle: 118, radius: 82, model: 'mine', node: 'ironmine', age: 4 },
  { id: 'r_goldpan', ring: 'ring', angle: 140, radius: 72, model: 'goldpan', node: 'goldpan', age: 4 },
  { id: 'r_hunt', ring: 'ring', angle: 210, radius: 86, model: 'hunt', node: 'hunter', age: 1 },
  { id: 'r_field', ring: 'ring', angle: 230, radius: 70, model: 'field', node: 'field', age: 2 },
  { id: 'r_pasture', ring: 'ring', angle: 248, radius: 88, model: 'pasture', node: 'shepherd', age: 3 },
  { id: 'r_fish', ring: 'ring', angle: 272, radius: 84, model: 'fish', node: 'fisher', age: 2 },
  { id: 'r_reeds', ring: 'ring', angle: 268, radius: 68, model: 'reeds', node: 'reedcutter', age: 1 },
];

/** Mauern: innen um den Kern, Mitte um die Stadt, außen um den Ring. Tor immer im Süden. */
export const mapWalls: MapWallDef[] = [
  { id: 'w_inner', ring: 'kern', radius: 25, node: 'd_wall', age: 1 },
  { id: 'w_middle', ring: 'stadt', radius: 56, age: 4 },
  { id: 'w_outer', ring: 'ring', radius: 106, age: 6 },
];

/** Turmplätze: innen 8, Mitte 12, außen 16 (SPIELDESIGN Abschnitt 9). */
export const mapTowerRows: MapTowerRowDef[] = [
  { ring: 'kern', radius: 25, count: 8, ages: [{ age: 1, upTo: 3 }, { age: 3, upTo: 6 }, { age: 4, upTo: 8 }] },
  { ring: 'stadt', radius: 56, count: 12, ages: [{ age: 4, upTo: 6 }, { age: 5, upTo: 12 }] },
  { ring: 'ring', radius: 106, count: 16, ages: [{ age: 6, upTo: 8 }, { age: 7, upTo: 16 }] },
];

/**
 * Bau-Reihenfolge der Türme einer Reihe: zuerst die Wellen-Seite (Süden), dann gegenüber, dann die Seiten,
 * dann die Diagonalen. Liefert die Winkel in dieser Reihenfolge; Platz-ID = `t_<ring>_<n>` (n ab 1).
 */
export function towerAngles(count: number): number[] {
  const step = 360 / count;
  const all = Array.from({ length: count }, (_, i) => (180 + i * step) % 360);
  const dist = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
  const order: number[] = [];
  const left = [...all];
  const take = (target: number) => {
    let best = 0;
    for (let i = 1; i < left.length; i++) if (dist(left[i], target) < dist(left[best], target)) best = i;
    order.push(left.splice(best, 1)[0]);
  };
  for (const t of [180, 0, 90, 270, 135, 225, 45, 315]) if (left.length) take(t);
  while (left.length) {
    // Rest: immer der Platz, der am weitesten von allen schon gebauten entfernt ist
    let best = 0, bestD = -1;
    left.forEach((a, i) => {
      const d = Math.min(...order.map((o) => dist(o, a)));
      if (d > bestD) { bestD = d; best = i; }
    });
    order.push(left.splice(best, 1)[0]);
  }
  return order;
}
