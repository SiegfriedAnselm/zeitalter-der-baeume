// Gebäude am Wasser: Lage des echten Flusses (`grund.ts`) im System des Gebäudes, damit Ufer, Steg und Boot daran ausgerichtet sind.
// Solche Gebäude brauchen `fixedScale` (1 Einheit = 1 m, sonst wandert das Ufer mit dem Level) und `waterReach` (Steg und Boot ragen über den Platz ins Wasser).
import * as THREE from 'three';
import { mapLandscape, mapSlots, polar } from '../../data/map';
import { RIVER_MARGIN, WATER_Y } from '../grund';

export { WATER_Y };

export interface Shore {
  /** Abstand zur Flussmitte an der Stelle (x, z) des Gebäudes. */
  dist: (x: number, z: number) => number;
  /** Richtung zum Fluss und am Ufer entlang (Einheitsvektoren). */
  toRiver: THREE.Vector3; along: THREE.Vector3;
  /** Abstand der sichtbaren Wasserkante zur Flussmitte. */
  edge: number;
  /** Punkt mit Abstand `d` zur Flussmitte, um `s` am Ufer entlang verschoben (0 = genau hinter dem Gebäude). */
  at: (d: number, s: number, y?: number) => THREE.Vector3;
}

/** Uferlinie am Platz `slotId`; auf der Länge eines Bauplatzes ist der Fluss praktisch gerade. Vorderseite +Z zeigt zur Stadtmitte. */
export function shoreOf(slotId: string): Shore {
  const slot = mapSlots.find((s) => s.id === slotId)!, o = polar(slot.angle, slot.radius), len = Math.hypot(o.x, o.z);
  // Achsen des Gebäudes in der Welt
  const fz = v(-o.x / len, -o.z / len), fx = v(fz.z, -fz.x), origin = v(o.x, o.z);
  const curve = new THREE.CatmullRomCurve3(mapLandscape.river.points.map(([a, r]) => { const p = polar(a, r); return v(p.x, p.z); }));
  let best = 0, d0 = Infinity;
  for (let i = 0; i <= 3000; i++) { const d = curve.getPoint(i / 3000).distanceTo(origin); if (d < d0) { d0 = d; best = i / 3000; } }
  const w = curve.getPoint(best).sub(origin).normalize(), toRiver = v(w.dot(fx), w.dot(fz)), along = v(-toRiver.z, toRiver.x);
  return {
    dist: (x, z) => d0 - toRiver.x * x - toRiver.z * z, toRiver, along, edge: mapLandscape.river.halfWidth + RIVER_MARGIN,
    at: (d, s, y = 0) => toRiver.clone().multiplyScalar(d0 - d).addScaledVector(along, s).setY(y),
  };
}
const v = (x: number, z: number) => new THREE.Vector3(x, 0, z);
