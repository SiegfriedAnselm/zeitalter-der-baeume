// Gemeinsame Teile für die Baustoff-Gebäude des Mittelalters (zuerst Sandgrube, Kalkofen, Mörtelmischer), gedacht auch für Glashütte und
// spätere Baustellen: rieselnder und liegender Sand, Kalk, Tretrad, Bütten aus Dauben, Bretterkästen, kleine Karren und Karrenhäuser.
import * as THREE from 'three';
import type { Anim } from '../models';
import { IRON_DARK } from './esse';
import { streamMaterial, type Stream } from './fliessen';
import { hash01 } from './kit';
import type { Hof } from './landgut';
import { BEAM, cornice, gableRoof, IRONWORK, joists, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, SHINGLE, timberGable, timberWall, wall, type Box, type Mittel } from './mittelalter';
import { room } from './stahl';
import { frame, pick, pol, range, shade, soft, TAU, v3, wheel, type V } from './teile';

const { lerp, smoothstep } = THREE.MathUtils;

/** Sand in der Sonne, feuchter Sand, rostige und helle Schicht. */
export const SAND = 0xd6ac68, SAND_WET = 0xb48a52, SAND_RUST = 0xc4824a, SAND_PALE = 0xe4c48c;
export const SAND_GRAINS = [0xdcb474, 0xcfa462, 0xe6c68e];
/** Kalkstein vor dem Brand, gebrannter Kalk, Kalkmilch, fertiger Mörtel. */
export const LIME_ROCK = [0xd6c6a2, 0xc6b48e, 0xe0d2b2, 0xb8a684];
export const LIME = 0xe8dcc2, MORTEL = 0xccb083;

/** Rieselnder Sand auf einer Bahn. */
export const sandStream = (anims: Anim[], speed = 1.7): Stream => streamMaterial(anims, SAND, speed, { streak: SAND_PALE, amount: 0.75, fine: 2.2, rough: 1 });

/** Glatter Sandhaufen im Schüttwinkel mit feinen Rutschbahnen; Ursprung = Mitte am Boden. */
export function sandHeap({ b, m }: Mittel, at: V, R: number, H: number, seed: number, tone = SAND) {
  const base = new THREE.Color(tone), dark = new THREE.Color(SAND_WET);
  b.within(frame(at), () => b.grid(m.stone, range(0, TAU, b.far ? 10 : 40), b.far ? [0, 0.55, 1] : range(0, 1, 11), (a, k) => {
    const ra = a % TAU, n = soft(Math.sin(ra) * 4 + 20, Math.cos(ra) * 4 + k * 2 + 20, seed), r = R * (1 - k) * (1 + 0.1 * Math.sin(ra * 3 + seed) * (1 - k)), slip = b.far ? 0 : 0.03 * Math.sin(ra * 17 + seed + n * 5) * Math.sin(k * Math.PI);
    return { p: pol(a, Math.max(0.001, r), H * (k - 0.09 * smoothstep(k, 0.78, 1) - 0.1 * Math.sin(k * Math.PI)) + slip), uv: [r * a * 0.5, k * R], c: base.clone().lerp(dark, 0.5 * (1 - smoothstep(k, 0, 0.3)) + 0.22 * n), s: 0.94 + 0.1 * n };
  }, { closed: true }));
}

/** Tretrad, Achse Z, Mitte im Ursprung: zwei Kränze mit Speichen, Laufbohlen, Welle von `z0` bis `z1`. */
export function treadWheel({ b, m }: Mittel, R: number, W: number, z0: number, z1: number, seed: number) {
  const n = b.far ? 10 : 22, P = (a: number, r: number, z: number) => v3(Math.sin(a) * r, Math.cos(a) * r, z), c = (s: number) => shade(OAK, seed + s, 0.1);
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) b.beam(m.wood, P((i / n) * TAU, R, (s * W) / 2), P(((i + 1) / n) * TAU, R, (s * W) / 2), 0.06, 0.16, c(i + s), { up: P(((i + 0.5) / n) * TAU, 1, 0), bevel: 0.08, ends: false });
    // Speichenkreuze neben der Welle, damit man hineinsteigen kann
    for (const e of [-1, 1]) for (const q of [0, Math.PI / 2]) { const d = P(q + Math.PI / 2, 0.2 * e, 0), x = Math.sqrt(R * R - 0.04); b.beam(m.wood, P(q, -x, (s * W) / 2).add(d), P(q, x, (s * W) / 2).add(d), 0.07, 0.1, c(40 + e + q * 3), { up: v3(0, 0, 1), bevel: 0.1 }); }
  }
  const k = b.far ? n : Math.round(R * 26);
  for (let i = 0; i < k; i++) { const a = ((i + 0.5) / k) * TAU; b.beam(m.wood, P(a, R + 0.02, -W / 2), P(a, R + 0.02, W / 2), ((TAU * R) / k) * 0.86, 0.035, c(i + 60), { up: P(a, 1, 0), bevel: 0.05 }); }
  b.beam(m.wood, v3(0, 0, z0), v3(0, 0, z1), 0.2, 0.2, shade(OAK_DARK, seed + 5), { bevel: 0.28 });
  for (const z of [z0 + 0.05, z1 - 0.05]) b.block(m.iron, 0, 0, z, 0.215, 0.215, 0.05, new THREE.Color(IRON_DARK), 'z', 0.28);
}
/** Seiltrommel entlang Z um den Ursprung, mit Wicklungen. */
export function ropeDrum({ b, m }: Mittel, r: number, L: number, seed: number) {
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => {
    b.lathe(m.wood, [[0.001, -L / 2], [r + 0.09, -L / 2], [r + 0.09, -L / 2 + 0.05], [r, -L / 2 + 0.06], [r, L / 2 - 0.06], [r + 0.09, L / 2 - 0.05], [r + 0.09, L / 2], [0.001, L / 2]], b.far ? 12 : 20, (q) => shade(OAK, seed + Math.floor(q * 2), 0.1));
    if (!b.far) for (let i = 0; i < Math.floor((L - 0.16) / 0.045); i++) b.within(frame(v3(0, -L / 2 + 0.1 + i * 0.045, 0)), () => b.lathe(m.wood, [[r, -0.022], [r + 0.028, 0], [r, 0.022]], 16, () => new THREE.Color(0xe0c08a)));
  });
}
/** Bock aus zwei gespreizten Beinen in der XY-Ebene, trägt ein Lager in Höhe `h`. */
export function trestle({ b, m }: Mittel, at: V, h: number, spread: number, seed: number) {
  b.within(frame(at), () => {
    for (const s of [-1, 1]) { b.beam(m.wood, v3(s * spread, 0, 0), v3(s * 0.06, h + 0.02, 0), 0.14, 0.14, shade(OAK, seed + s), { up: v3(0, 0, 1), bevel: 0.12 }); b.block(m.stone, s * spread, 0.04, 0, 0.32, 0.16, 0.32, pick(QUOIN, seed + s), 'y', 0.1); }
    b.block(m.wood, 0, h * 0.42, 0, spread * 1.24, 0.12, 0.1, shade(OAK, seed + 5), 'x', 0.1);
    b.block(m.iron, 0, h, 0, 0.27, 0.25, 0.13, new THREE.Color(IRON_DARK), 'y', 0.15);
  });
}

/** Bütte aus Dauben mit Eisenreifen, oben offen; Ursprung = Mitte des Bodens. */
export function tub({ b, m }: Mittel, r: number, h: number, seed: number, floor = 0.06) {
  const n = b.far ? 9 : 20, R = (y: number) => r * (0.88 + 0.12 * (y / h));
  b.lathe(m.wood, [[R(0), 0], [R(h), h], [R(h) - 0.045, h], [R(floor) - 0.045, floor], [0.001, floor]], b.far ? 27 : n, (a, k) => shade(k > 2 ? OAK_DARK : OAK_LIGHT, seed + Math.floor((a / TAU) * n), 0.14));
  b.lathe(m.wood, [[0.001, 0], [R(0), 0]], b.far ? 27 : n, () => shade(OAK_DARK, seed));
  for (const y of b.far ? [h * 0.8] : [h * 0.18, h * 0.8]) b.lathe(m.iron, [[R(y) + 0.002, y - 0.03], [R(y) + 0.016, y - 0.028], [R(y) + 0.018, y + 0.028], [R(y) + 0.004, y + 0.03]], b.far ? 27 : n, () => new THREE.Color(IRONWORK));
}
/** Kasten aus Brettern, oben offen, mit Eckpfosten außen; Ursprung = Mitte des Bodens, `y0` = Unterkante. `open` = offene Seite. */
export function crate({ b, m }: Mittel, w: number, d: number, y0: number, h: number, seed: number, legs = false) {
  const n = b.far ? 1 : Math.max(2, Math.round(h / 0.2)), T = 0.04;
  b.slab(m.wood, -w / 2, w / 2, y0, y0 + 0.05, -d / 2, d / 2, shade(OAK, seed), { bev: 0, under: true });
  for (let i = 0; i < n; i++) { const a = y0 + (i / n) * h + 0.004, c = y0 + ((i + 1) / n) * h - 0.004; for (const s of [-1, 1]) { b.slab(m.wood, -w / 2, w / 2, a, c, (s * d) / 2 - T / 2, (s * d) / 2 + T / 2, shade(OAK_LIGHT, seed + i * 3 + s, 0.11), { bev: 0.007 }); b.slab(m.wood, (s * w) / 2 - T / 2, (s * w) / 2 + T / 2, a, c, -d / 2, d / 2, shade(OAK_LIGHT, seed + i * 5 + s, 0.11), { bev: 0.007 }); } }
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const lo = legs ? 0 : y0, X = x * (w / 2 + 0.05), Z = z * (d / 2 - 0.04);
    b.block(m.wood, X, (lo + y0 + h + 0.05) / 2, Z, 0.11, y0 + h + 0.05 - lo, 0.11, shade(OAK_DARK, seed + x + z * 3), 'y', 0.12);
    if (legs) b.block(m.stone, X, 0.05, Z, 0.27, 0.16, 0.27, pick(QUOIN, seed + x + z * 3), 'y', 0.1);
  }
}
/** Rutsche aus Brettern mit Seitenwangen von p nach q (Oberkante des Bodens). */
export function chute({ b, m }: Mittel, p: V, q: V, w: number, seed: number, side = 0.17) {
  const d = q.clone().sub(p), s = v3(d.z, 0, -d.x).normalize(), n = s.clone().cross(d).normalize();
  if (n.y < 0) n.negate();
  b.beam(m.wood, p.clone().addScaledVector(n, -0.022), q.clone().addScaledVector(n, -0.022), w, 0.044, shade(OAK, seed), { up: n, bevel: 0 });
  for (const e of [-1, 1]) b.beam(m.wood, p.clone().addScaledVector(s, (e * w) / 2).addScaledVector(n, side / 2 - 0.04), q.clone().addScaledVector(s, (e * w) / 2).addScaledVector(n, side / 2 - 0.04), 0.045, side, shade(OAK_LIGHT, seed + e), { up: n, bevel: 0.08 });
}

/** Kleiner Karren auf vier Eisenrädern, fährt entlang Z; ohne Räder und Aufbau. */
export const TRUCK = { r: 0.17, bed: 0.3, axle: 0.36 };
export function truck({ b, m }: Mittel, w: number, L: number, seed: number) {
  const n = b.far ? 1 : Math.round(L / 0.18);
  for (const s of [-1, 1]) b.block(m.wood, s * (w / 2 - 0.09), TRUCK.bed - 0.1, 0, 0.1, 0.11, L, shade(OAK_DARK, seed + s), 'z', 0.1);
  for (let i = 0; i < n; i++) b.slab(m.wood, -w / 2, w / 2, TRUCK.bed - 0.05, TRUCK.bed, lerp(-L / 2, L / 2, i / n) + 0.004, lerp(-L / 2, L / 2, (i + 1) / n) - 0.004, shade(OAK_LIGHT, seed + i, 0.1), { bev: 0.008, under: true });
  for (const z of [-TRUCK.axle, TRUCK.axle]) b.block(m.iron, 0, TRUCK.r, z, w + 0.1, 0.05, 0.05, new THREE.Color(IRONWORK), 'x', 0.1);
}
export const truckWheels = (w: number): V[] => [-1, 1].flatMap((s) => [-1, 1].map((f) => v3(s * (w / 2 + 0.05), TRUCK.r, f * TRUCK.axle)));
export const truckWheel = (M: Mittel, seed: number) => wheel(M.b, M.m.parts, v3(0, 0, 0), TRUCK.r, 5, Math.PI / 2, shade(OAK, seed).getHex());
/** Kippkasten für den kleinen Karren, vorn mit niedriger Klappe; Ursprung = Kippkante vorn unten, der Kasten liegt nach −Z (gekippt wird um X). */
export function tipBox({ b, m }: Mittel, w: number, L: number, h: number, seed: number) {
  const n = b.far ? 1 : 3, W = w / 2;
  b.slab(m.wood, -W, W, 0, 0.05, -L, 0, shade(OAK, seed, 0.09), { bev: 0, under: true });
  for (let i = 0; i < n; i++) {
    const y0 = (i / n) * h + 0.05, y1 = ((i + 1) / n) * h + 0.045;
    for (const s of [-1, 1]) b.slab(m.wood, s * W - 0.022, s * W + 0.022, y0, y1, -L, 0, shade(OAK_LIGHT, seed + i + s, 0.1), { bev: 0.006 });
    b.slab(m.wood, -W, W, y0, y1, -L - 0.022, -L + 0.022, shade(OAK_LIGHT, seed + 6 + i, 0.1), { bev: 0.006 });
    if (i === 0) b.slab(m.wood, -W, W, y0, b.far ? y0 + h * 0.4 : y1, -0.022, 0.022, shade(OAK_LIGHT, seed + 9, 0.1), { bev: 0.006 });
  }
  for (const s of [-1, 1]) for (const z of [-0.08, -L + 0.1]) b.block(m.iron, s * (W + 0.028), h / 2 + 0.03, z, 0.018, h + 0.05, 0.06, new THREE.Color(IRON_DARK), 'y', 0);
}
/** Bohlenbahn für den Karren entlang Z mit Eisenschienen und Querhölzern; an beiden Enden mit einem Balken abgeschlossen. */
export function plankway({ b, m }: Mittel, x: number, z0: number, z1: number, gauge: number, seed: number) {
  const n = b.far ? 4 : Math.round((z1 - z0) / 0.36);
  for (let i = 0; i <= n; i++) { const end = i === 0 || i === n; b.block(m.wood, x, 0.035, lerp(z0, z1, i / n), gauge + 0.42, end ? 0.1 : 0.07, end ? 0.16 : 0.13, shade(OAK_DARK, seed + i, 0.12), 'x', 0.1); }
  for (const s of [-1, 1]) b.block(m.iron, x + (s * gauge) / 2, 0.055, (z0 + z1) / 2, 0.1, 0.05, z1 - z0, new THREE.Color(IRONWORK), 'z', 0.1);
}

export interface Hut { w: number; d: number; stone: number; eave: number; rise: number; door: [number, number]; seed: number; tones?: number[]; window?: boolean }
/** Karrenhaus: unten Bruchstein mit offenem Rundtor, oben Fachwerk, Satteldach; Ursprung = Mitte der Schwelle, Tor nach +Z, Tiefe nach −Z. */
export function cartHut(h: Hof, o: Hut) {
  const { M } = h, { b, m } = M, q: Box = { x0: -o.w / 2, x1: o.w / 2, z0: -o.d, z1: 0 }, S = o.seed, shingle = !o.tones, up = o.eave - o.stone - 0.06;
  onFace(b, q, 'front', 0, (w) => {
    wall(M, w, o.stone, [{ x: 0, y: 0, w: o.door[0], h: o.door[1], kind: 'open', arch: 'round', T: 0.3 }], S);
    room(M, o.door[0], o.door[1], o.d - 0.12, S + 1);
    joists(M, w, o.stone + 0.02, 0.1, S + 2);
    b.within(frame(v3(0, o.stone + 0.06, 0.1)), () => { timberWall(M, w, up, [], S + 3, { mid: up / 2 }); b.within(frame(v3(0, up, 0)), () => timberGable(M, w / 2, o.rise, S + 4, o.window ?? false)); });
  });
  for (const f of ['left', 'right', 'back'] as const) onFace(b, q, f, 0, (w) => {
    wall(M, w, o.stone, f === 'back' ? [] : [{ x: 0, y: 0.62, w: 0.42, h: 0.6, kind: 'window', arch: 'round' }], S + 5 + w); cornice(M, w, o.stone - 0.1, S + 6);
    b.within(frame(v3(0, o.stone + 0.06, 0.06)), () => { timberWall(M, w, up, [], S + 7 + w, { mid: up / 2 }); if (f === 'back') b.within(frame(v3(0, up, 0)), () => timberGable(M, w / 2, o.rise, S + 8, false)); });
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, o.stone - 0.1, S + 20 + sx * 3 + sz);
  b.within(frame(v3(0, 0, -o.d / 2), Math.PI / 2), () => gableRoof(M, { L: o.d / 2 + 0.3, d: o.w / 2 + 0.06, y: o.eave, rise: o.rise, over: 0.26, seed: S + 30, boards: [-1, 1], ...(shingle ? { tones: SHINGLE, mat: m.wood, w: 0.18, e: 0.24 } : { tones: o.tones, w: 0.22, e: 0.22 }) }));
}
/** Schutzdach auf vier Eichenpfosten mit Kopfbändern; First entlang X. */
export function shelter({ b, m }: Mittel, q: Box, y0: number, eave: number, rise: number, seed: number, tones = SHINGLE, mat = m.wood) {
  const cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, W = q.x1 - q.x0, D = q.z1 - q.z0;
  for (const x of [q.x0, q.x1]) {
    for (const z of [q.z0, q.z1]) { b.block(m.wood, x, (y0 + eave) / 2, z, 0.13, eave - y0, 0.13, shade(BEAM, seed + x * 3 + z), 'y', 0.12); if (y0 < 0.1) b.block(m.stone, x, 0.06, z, 0.28, 0.18, 0.28, pick(QUOIN, seed + x + z * 5), 'y', 0.1); if (!b.far) { const s = z === q.z0 ? 1 : -1, e = x === q.x0 ? 1 : -1; b.beam(m.wood, v3(x, eave - 0.42, z), v3(x, eave - 0.04, z + s * 0.36), 0.08, 0.08, shade(BEAM, seed + s), { bevel: 0.1 }); b.beam(m.wood, v3(x, eave - 0.42, z), v3(x + e * 0.36, eave - 0.04, z), 0.08, 0.08, shade(BEAM, seed + e + 3), { bevel: 0.1 }); } }
    b.block(m.wood, x, eave, cz, 0.13, 0.13, D + 0.2, shade(BEAM, seed + x), 'z', 0.1);
    b.within(frame(v3(x, eave + 0.05, cz), (x === q.x0 ? -1 : 1) * Math.PI / 2), () => { const n = b.far ? 1 : Math.round(D / 0.2); for (let i = 0; i < n; i++) { const x0 = lerp(-D / 2, D / 2, i / n), x1 = lerp(-D / 2, D / 2, (i + 1) / n), y = (u: number) => rise * (1 - Math.abs(u) / (D / 2)); if (n === 1) { b.tri(m.wood, v3(x0, 0, 0), v3(x1, 0, 0), v3(0, rise, 0), shade(OAK_LIGHT, seed)); continue; } b.quad(m.wood, v3(x0 + 0.004, 0, 0), v3(x1 - 0.004, 0, 0), v3(x1 - 0.004, y(x1), 0), v3(x0 + 0.004, y(x0), 0), shade(OAK_LIGHT, seed + i, 0.12), 0.9); b.quad(m.wood, v3(x1, 0, -0.03), v3(x0, 0, -0.03), v3(x0, y(x0), -0.03), v3(x1, y(x1), -0.03), shade(OAK, seed + i), 0.9); } });
  }
  for (const z of [q.z0, q.z1]) b.block(m.wood, cx, eave - 0.02, z, W + 0.2, 0.13, 0.13, shade(BEAM, seed + z + 7), 'x', 0.1);
  b.within(frame(v3(cx, 0, cz)), () => gableRoof({ b, m }, { L: W / 2 + 0.24, d: D / 2, y: eave + 0.05, rise, over: 0.24, seed: seed + 9, boards: [-1, 1], tones, mat, w: 0.17, e: 0.22 }));
}
/** Schaufel von `p` (Griff) nach `q` (Spitze des Blatts), Blatt mit Eisenschuh. */
export function shovel({ b, m }: Mittel, p: V, q: V, seed: number) {
  const d = q.clone().sub(p).normalize(), e = q.clone().addScaledVector(d, -0.32), n = v3(d.y, -d.x, 0).normalize();
  b.beam(m.wood, p, e, 0.036, 0.036, shade(OAK_LIGHT, seed), { bevel: 0.25 });
  b.beam(m.wood, e.clone().addScaledVector(d, -0.03), q.clone().addScaledVector(d, -0.1), 0.2, 0.025, shade(OAK, seed + 1), { up: n, bevel: 0 });
  b.beam(m.iron, q.clone().addScaledVector(d, -0.13), q, 0.21, 0.032, new THREE.Color(IRONWORK), { up: n, w1: 0.17, h1: 0.012, bevel: 0 });
}
/** Schubkarre des Mittelalters: ein Rad vorn, zwei Holme, flache Mulde; Rad zeigt nach +Z. */
export function barrow(M: Mittel, local: THREE.Matrix4, seed: number, fill?: number) {
  const { b, m } = M;
  b.within(local, () => {
    wheel(b, m.parts, v3(0, 0.24, 0.62), 0.24, 6, Math.PI / 2, OAK);
    for (const s of [-1, 1]) { b.beam(m.wood, v3(s * 0.09, 0.25, 0.68), v3(s * 0.3, 0.52, -0.95), 0.055, 0.06, shade(OAK, seed + s), { bevel: 0.15 }); b.beam(m.wood, v3(s * 0.25, 0.44, -0.36), v3(s * 0.27, 0, -0.4), 0.055, 0.055, shade(OAK_DARK, seed + s), { bevel: 0.1 }); }
    b.within(frame(v3(0, 0.38, -0.02), 0, 0.16), () => crate(M, 0.52, 0.72, 0, 0.24, seed + 4));
    if (fill !== undefined) sandHeap(M, v3(0, 0.44, -0.02), 0.3, 0.3, seed + 9, fill);
  });
}
/** Zufallswert je Stück, kurz geschrieben. */
export const rnd = (s: number) => hash01(s) - 0.5;
