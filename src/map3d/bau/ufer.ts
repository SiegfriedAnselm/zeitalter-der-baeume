// Gebäude am Wasser: Lage des echten Flusses (`grund.ts`) im System des Gebäudes, damit Ufer, Steg und Boot daran ausgerichtet sind.
// Solche Gebäude brauchen `fixedScale` (1 Einheit = 1 m, sonst wandert das Ufer mit dem Level) und `waterReach` (Steg und Boot ragen über den Platz ins Wasser).
import * as THREE from 'three';
import { mapLandscape, mapSlots, polar } from '../../data/map';
import { RIVER_MARGIN, WATER_Y } from '../grund';
import { range, soft, TAU, v3, type V } from './teile';
import { FRESH, peeled, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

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
  /** Nächster Punkt der Flussmitte und Richtung, in die das Wasser fließt. */
  mid: THREE.Vector3; flow: THREE.Vector3;
}

/** Uferlinie am Platz `slotId`; auf der Länge eines Bauplatzes ist der Fluss praktisch gerade. Vorderseite +Z zeigt zur Stadtmitte. */
export function shoreOf(slotId: string): Shore {
  const slot = mapSlots.find((s) => s.id === slotId)!, o = polar(slot.angle, slot.radius), len = Math.hypot(o.x, o.z);
  // Achsen des Gebäudes in der Welt
  const fz = v(-o.x / len, -o.z / len), fx = v(fz.z, -fz.x), origin = v(o.x, o.z);
  const curve = new THREE.CatmullRomCurve3(mapLandscape.river.points.map(([a, r]) => { const p = polar(a, r); return v(p.x, p.z); }));
  let best = 0, d0 = Infinity;
  for (let i = 0; i <= 3000; i++) { const d = curve.getPoint(i / 3000).distanceTo(origin); if (d < d0) { d0 = d; best = i / 3000; } }
  const c = curve.getPoint(best).sub(origin), w = c.clone().normalize(), f = curve.getTangent(best), toRiver = v(w.dot(fx), w.dot(fz)), along = v(-toRiver.z, toRiver.x);
  return {
    dist: (x, z) => d0 - toRiver.x * x - toRiver.z * z, toRiver, along, edge: mapLandscape.river.halfWidth + RIVER_MARGIN,
    at: (d, s, y = 0) => toRiver.clone().multiplyScalar(d0 - d).addScaledVector(along, s).setY(y),
    mid: v(c.dot(fx), c.dot(fz)), flow: v(f.dot(fx), f.dot(fz)).normalize(),
  };
}
const v = (x: number, z: number) => new THREE.Vector3(x, 0, z);

/** Höhe der Böschung und des Geländes daneben; `shift` rückt alles näher ans Wasser (Plätze, die dichter am Fluss liegen). */
export function bankOf(S: Shore, shift = 0) {
  return {
    /** Vorn eben, am Wasser genau auf Höhe der Wasserkante, dann weiter hinab. */
    bank(x: number, z: number): number {
      const d = S.dist(x, z), n = soft(x * 0.9 + 30, z * 0.9 + 30, 392);
      return d < S.edge ? WATER_Y - 0.01 - (S.edge - d) * 0.4 : (WATER_Y - 0.01) * (1 - smoothstep(d + (n - 0.5) * 0.8 * smoothstep(d, S.edge, S.edge + 1), S.edge, 8.9 - shift));
    },
    /** Das Gelände der Karte sinkt zum Fluss hin ab (grob gerastert, deshalb nur ungefähr); die Seiten der Böschung reichen bis darunter. */
    terrain: (x: number, z: number) => Math.min(0, -0.175 * (13 - S.dist(x, z))),
  };
}

/** Anteil der Flussseite in Richtung `a` und Reichweite der Böschung dort. */
const riverSide = (S: Shore, a: number) => smoothstep(Math.sin(a) * S.toRiver.x + Math.cos(a) * S.toRiver.z, 0.68, 0.86);
export const reachOf = (S: Shore, R: number, a: number) => { const w = Math.sin(a) * S.toRiver.x + Math.cos(a) * S.toRiver.z; return lerp(R, Math.min(7.6, S.dist(0, 0) - 3.6) / Math.max(0.7, w), riverSide(S, a)); };

/** Wie tief ein Halm an der Stelle `p` unter die Böschung reichen muss: 0 auf dem Platz; daneben fällt das Gelände der Karte ab, dort stünde Schilf sonst in der Luft. */
export function rootDepth(S: Shore, R: number, p: V, flat = 0.74, shift = 0): number {
  const a = Math.atan2(p.x, p.z), k = Math.hypot(p.x, p.z) / reachOf(S, R, a), { bank, terrain } = bankOf(S, shift);
  return k < lerp(flat - 0.14, 0.8, riverSide(S, a)) ? 0 : Math.max(0, bank(p.x, p.z) - terrain(p.x, p.z) + 0.4);
}
/** Schilf im Wind: Die Halme neigen sich, der Fuß bleibt am Boden (beim Drehen des ganzen Gürtels höben sich die Enden). */
export function sway(o: THREE.Object3D, x: number, z: number) {
  o.matrixAutoUpdate = false; o.matrix.set(1, x, 0, o.position.x, 0, 1, 0, o.position.y, 0, z, 1, o.position.z, 0, 0, 0, 1); o.matrixWorldNeedsUpdate = true;
}

/** Uferplatz mit Radius `R`: Böschung, die hinten in den Fluss taucht, darüber festgetretene Erde, die in Wiese und Sand ausläuft. Ab `flat`·R senkt sich der Rand zum Gelände. */
export function riverBank(t: UrzeitBuilder, S: Shore, R: number, rim: (a: number) => number, shift = 0, flat = 0.74) {
  const { b, m, hi } = t, { bank, terrain } = bankOf(S, shift), sand = new THREE.Color(0xc9a572), wet = new THREE.Color(0x8d6e4a), pale = new THREE.Color(0xe0c394), grass = new THREE.Color(0x7f9a48);
  const river = (a: number) => riverSide(S, a), out = (a: number) => reachOf(S, R, a);
  // Böschung: undurchsichtig, vorn taucht sie unter die Wiese
  b.grid(m.parts.mound, range(0, TAU, hi ? 96 : 30), hi ? range(0.001, 1, 26) : [0.001, 0.35, 0.55, 0.7, 0.82, 0.91, 1], (a, k) => {
    const r = k * out(a), x = Math.sin(a) * r, z = Math.cos(a) * r, d = S.dist(x, z), e = d + shift, n = soft(x * 1.6 + 30, z * 1.6 + 30, 393), f = soft(x * 6 + 30, z * 6 + 30, 394);
    const side = smoothstep(k + (n - 0.5) * 0.22, flat, 0.98) * (1 - river(a)), top = bank(x, z) + (hi ? (f - 0.5) * 0.035 : 0) - 0.09 * smoothstep(e, 13.2, 14.4), y = lerp(lerp(top, terrain(x, z) - 0.12, side), terrain(x, z) - 0.3, smoothstep(k, 0.92, 1)); // die Kante reicht überall bis ins Gelände
    const c = sand.clone().lerp(pale, f * 0.6).lerp(wet, 1 - smoothstep(d + n * 0.7, S.edge + 0.3, S.edge + 1.7)).lerp(grass, 0.85 * smoothstep(n, 0.55, 0.8) * smoothstep(e, 6.6, 8));
    // Zum Rand hin wie die Karte: am Fluss blanke Erde, weiter vorn bemoost
    c.lerp(new THREE.Color(0xb8956a).lerp(new THREE.Color(0x76a34a), smoothstep(e + n, 9, 12)), smoothstep(k + (n - 0.5) * 0.16, 0.7, 0.86) * (1 - river(a)));
    return { p: v3(x, y, z), uv: [x * 0.8, z * 0.8], c };
  }, { closed: true, flip: true });
  // Festgetretene Erde darüber, läuft vorn in die Wiese und hinten in den Sand aus
  const A = new THREE.Color(0xcba878), B = new THREE.Color(0xa98458), C = new THREE.Color(0xe2c898);
  b.grid(m.soil, range(0, TAU, hi ? 72 : 24), range(0.001, 1, hi ? 22 : 7), (a, k) => {
    const r = k * R, x = Math.sin(a) * r, z = Math.cos(a) * r, n1 = soft(x * 1.1 + 20, z * 1.1 + 20, 82), n2 = soft(x * 3.2 + 30, z * 3.2 + 30, 83);
    return { p: v3(x, bank(x, z) + 0.028, z), uv: [x * 0.7, z * 0.7], c: A.clone().lerp(B, n1 * 0.7).lerp(C, smoothstep(n2, 0.5, 0.95) * 0.5), a: smoothstep(rim(a % TAU) - r + (n2 - 0.5) * 0.9 + (n1 - 0.5) * 0.9, -0.05, 1.7) * smoothstep(R - r, 0, 0.3) * smoothstep(S.dist(x, z) + shift + (n1 - 0.5), 8.2, 9.6) };
  }, { closed: true, flip: true });
}

/** Leerer Einbaum mit Sitzhölzern und Bugseil, halbe Länge `L` entlang Z, halbe Breite `W`; Ursprung = Mitte auf der Wasserlinie. */
export function dugout(t: UrzeitBuilder, L: number, W: number) {
  const { b, m, hi } = t, seg = hi ? 28 : 9, arc = hi ? 12 : 5, wood = new THREE.Color(0xc99a62), inner = new THREE.Color(0xf0c88c), char = new THREE.Color(0x8a6340);
  const w = (k: number) => W * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(k), 3.2)), 0.55), sheer = (k: number) => 0.36 + 0.16 * Math.pow(Math.abs(k), 3), keel = (k: number) => -0.17 + 0.3 * Math.pow(Math.abs(k), 4);
  // Der Innenboden liegt 9 cm über der Wasserlinie (y = 0), sonst stünde beim Schaukeln der Fluss im Boot
  const hull = (k: number, q: number, inn: number): V => { const a = q * Math.PI * 0.5, top = sheer(k), low = keel(k) + inn * lerp(0.26, 0.12, Math.pow(Math.abs(k), 4)); return v3(Math.sin(a) * Math.max(0.001, w(k) - inn * 0.055), low + (top - low) * (1 - Math.cos(a)), k * (L - inn * 0.12)); };
  b.grid(m.wood, range(-1, 1, arc * 2), range(-1, 1, seg), (q, k) => { const p = hull(k, q, 0), adze = hi ? 0.006 * Math.sin(k * 60 + q * 9) : 0; return { p: p.setX(p.x + adze), uv: [q * 0.6, k * L], c: wood.clone().lerp(char, 0.4 * smoothstep(-p.y, -0.1, 0.15)).multiplyScalar(0.94 + 0.12 * soft(k * 20 + 30, q * 5 + 30, 395)) }; });
  b.grid(m.wood, range(-1, 1, arc * 2), range(-1, 1, seg), (q, k) => ({ p: hull(k, q, 1), uv: [q * 0.6, k * L], c: inner.clone().lerp(char, 0.35 * soft(k * 7 + 30, q * 4 + 30, 396)), s: 0.72 + 0.28 * Math.abs(q) }), { flip: true });
  for (const s of [-1, 1]) b.grid(m.wood, [0, 1], range(-1, 1, seg), (e, k) => ({ p: hull(k, s, s > 0 ? e : 1 - e), uv: [e * 0.06, k * L], c: new THREE.Color(FRESH) }), { flip: true });
  for (const z of [-0.95, 1.0]) t.log(v3(-W * 0.9, 0.29, z), v3(W * 0.9, 0.29, z), 0.055, 0.052, { mat: m.wood, tint: peeled(51000 + z), seed: 51000 + z, seg: 9 });
}
