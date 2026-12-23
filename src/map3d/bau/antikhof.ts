// Rahmen für Gebäude der Antike (zuerst Schrein, Priesterhaus, Pilgerweg, Hauptgebäude Stufe 4): derselbe wie in der Bronzezeit
// (`bronzehof.ts`: zwei Fassungen, Wimpel, bewegte Teile), dazu die Bauteile und Materialien aus `antike.ts`, Feuer in Schalen und auf
// Altären sowie Wasser, das aus einem Löwenkopf durch Becken und Rinne in einen Abfluss läuft.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { AntikBin, antikMaterials, ASHLAR_TILE, BAND, BLUE, BRONZE, entablatureSide, gabledRoof, GOLD, marble, OAK, OVER, PAVING, SLOPE, type AntikMaterials } from './antike';
import type { BronzeMaterials } from './bronze';
import { bronzeModel, buildBronzeYard, type BronzeYard, type Flag } from './bronzehof';
import { addCampfireFlames } from './effekte';
import { ribbon, waterMaterial } from './fliessen';
import type { Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { frame, pick, pol, range, shade, TAU, v3, type V } from './teile';
import type { UrzeitBuilder } from './urzeit';

export interface Antik { b: AntikBin; m: AntikMaterials; bronze: BronzeMaterials; x: Ctx }
export interface AntikFire { at: V; r: number; h: number; light?: number; halo?: boolean }
export interface AntikYard {
  key: string; distance: number;
  fill: (t: UrzeitBuilder, a: Antik) => void;
  flags?: Flag[]; fires?: AntikFire[];
  moving?: Array<{ name: string; at: V; ry?: number; build: (t: UrzeitBuilder, a: Antik) => void; move: (o: THREE.Object3D, t: number) => void }>;
}

function asYard(kit: BauKit, s: AntikYard, day?: DaylightState): BronzeYard {
  const wrap = (fn: (t: UrzeitBuilder, a: Antik) => void) => (t: UrzeitBuilder, bronze: BronzeMaterials, x: Ctx) => fn(t, { b: t.b as AntikBin, m: antikMaterials(kit, day, t.b.far), bronze, x });
  return { key: s.key, distance: s.distance, bin: (far) => new AntikBin(far), flags: s.flags ?? [], flames: [], fill: wrap(s.fill), moving: s.moving?.map((p) => ({ ...p, build: wrap(p.build) })) };
}

/** Eine Fassung des Gebäudes. */
export const antikModel = (kit: BauKit, far: boolean, s: AntikYard, day?: DaylightState): THREE.Group => bronzeModel(kit, far, asYard(kit, s, day));

/** Gebäude fürs Spiel mit allen Feuern. */
export function buildAntikYard(kit: BauKit, daylight: DaylightState, anims: Anim[], s: AntikYard): THREE.Group {
  const g = buildBronzeYard(kit, daylight, anims, asYard(kit, s, daylight));
  for (const [i, f] of (s.fires ?? []).entries()) addCampfireFlames(g, daylight, anims, { x: f.at.x, y: f.at.y, z: f.at.z, radius: f.r, height: f.h, dayOpacity: 0.9, seed: 5 + i * 3, halo: f.halo ?? true, light: !!f.light, lightIntensity: f.light, lightRange: 15 });
  return g;
}

// ── Pflaster ────────────────────────────────────────

/** Unregelmäßige Platten auf dem Rechteck; `keep` lässt Stellen frei (Rand, Beete). Fugen und Höhe schwanken leicht. */
export function paving(b: AntikBin, m: AntikMaterials, x0: number, x1: number, z0: number, z1: number, size: number, y: number, seed: number, keep: (x: number, z: number) => boolean = () => true) {
  const s = b.far ? size * 1.6 : size, nz = Math.max(1, Math.round((z1 - z0) / s)), dz = (z1 - z0) / nz;
  for (let j = 0; j < nz; j++) {
    const n = Math.max(1, Math.round((x1 - x0) / (s * 1.25))), cut = (i: number) => (i <= 0 ? x0 : i >= n ? x1 : x0 + ((i + (hash01(seed + j * 31 + i * 7) - 0.5) * 0.45) * (x1 - x0)) / n);
    for (let i = 0; i < n; i++) {
      const a = cut(i), c = cut(i + 1), z = z0 + j * dz, id = seed + j * 57 + i * 13;
      if (keep((a + c) / 2, z + dz / 2)) b.slab(m.marble, a + 0.01, c - 0.01, y - 0.14, y - hash01(id) * 0.014, z + 0.01, z + dz - 0.01, pick(PAVING, id), { bev: 0.016, low: 0.7 });
    }
  }
}

// ── Wasser aus dem Löwenkopf ────────────────────────

/** Löwenkopf aus Bronze, Blick nach +Z, Maul im Ursprung; Radius etwa `r`. */
export function lionHead(b: AntikBin, mat: THREE.Material, at: V, r: number) {
  const c = new THREE.Color(GOLD), dark = new THREE.Color(0x9a6a34);
  b.within(frame(at), () => {
    if (b.far) { b.blob(mat, v3(0, r * 0.35, -r * 0.2), r, r, r * 0.6, c, 1, 1, 0); return; }
    for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 14; k++) {
      const a = ((k + ring * 0.5) / 14) * TAU, q = r * (0.86 - ring * 0.2);
      b.within(frame(v3(Math.sin(a) * q, r * 0.35 + Math.cos(a) * q, -r * (0.32 - ring * 0.14)), 0, 0, -a), () => b.blob(mat, v3(0, 0, 0), r * 0.17, r * 0.3, r * 0.13, shade(ring ? GOLD : 0xc98d3c, k, 0.08), k, 1, 0, b.lean ? 5 : 6, b.lean ? 3 : 4));
    }
    b.blob(mat, v3(0, r * 0.35, -r * 0.1), r * 0.62, r * 0.64, r * 0.5, c, 2, 1, 0, b.lean ? 12 : 16, b.lean ? 7 : 10);
    b.blob(mat, v3(0, r * 0.18, r * 0.3), r * 0.32, r * 0.22, r * 0.26, c, 3, 1, 0, 12, 7);
    b.blob(mat, v3(0, r * 0.33, r * 0.5), r * 0.13, r * 0.09, r * 0.09, dark, 4, 1, 0, 8, 5);
    b.blob(mat, v3(0, -r * 0.03, r * 0.36), r * 0.2, r * 0.09, r * 0.16, dark, 5, 1, 0, 9, 5);
    for (const s of [-1, 1]) {
      b.blob(mat, v3(s * r * 0.24, r * 0.52, r * 0.3), r * 0.09, r * 0.07, r * 0.07, dark, 6, 1, 0, 8, 5);
      b.blob(mat, v3(s * r * 0.25, r * 0.63, r * 0.28), r * 0.15, r * 0.05, r * 0.08, c, 7, 1, 0, 8, 4);
      b.blob(mat, v3(s * r * 0.5, r * 0.82, r * 0.02), r * 0.15, r * 0.17, r * 0.09, c, 8, 1, 0, 8, 5);
    }
  });
}

/** Weg des Strahls aus dem Maul in ein Becken: fällt im Bogen `out` Meter nach vorn und `drop` Meter tief. */
export const spout = (at: V, dir: V, out: number, drop: number, n = 9): V[] => range(0, 1, n).map((k) => at.clone().addScaledVector(dir, out * k).setY(at.y - drop * k * k));

/** Rundes oder ovales Marmorbecken auf dem Boden; Wasserspiegel legt der Aufrufer hinein. Ursprung = Mitte am Boden. */
export function stoneBasin(b: AntikBin, m: AntikMaterials, at: V, r: number, h: number, seed: number) {
  b.within(frame(at), () => {
    b.lathe(m.marble, [[r * 0.8, 0], [r * 0.86, h * 0.12], [r * 0.8, h * 0.22], [r * 0.95, h * 0.72], [r * 1.02, h * 0.8], [r * 1.02, h], [r * 0.88, h], [r * 0.86, h * 0.8]], 32, () => marble(seed), 1.4);
    b.lathe(m.marble, [[r * 0.87, h * 0.82], [r * 0.6, h * 0.42], [0.001, h * 0.4]], 32, () => new THREE.Color(0x86a5a6), 1.4);
    b.lathe(m.marble, [[r * 0.955, h * 0.7], [r * 0.99, h * 0.74], [r * 1.0, h * 0.785]], 32, () => new THREE.Color(BLUE));
  });
}
/** Runder Wasserspiegel (Material: `poolMaterial`). */
export function pool(r: number, y: number, at: V, mat: THREE.Material, depth = 0): THREE.Mesh {
  const pos: number[] = [], uv: number[] = [], index: number[] = [], n = 28, rows = 5;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, q = (j / rows) * r, p = pol(a, q, y).add(at); pos.push(p.x, p.y, p.z); uv.push(p.x - at.x, p.z - at.z); if (i < n && j < rows) { const k = j * (n + 1) + i; index.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } }
  // Seitenwand: durch Öffnungen im Becken sieht man einen Körper statt einer Scheibe
  if (depth) for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, k = pos.length / 3; for (const d of [0, depth]) { const p = pol(a, r, y - d).add(at); pos.push(p.x, p.y, p.z); uv.push(p.x - at.x, p.z - at.z); } if (i < n) index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(index); geo.computeVertexNormals();
  const o = new THREE.Mesh(geo, mat); o.userData.live = true; o.receiveShadow = true;
  return o;
}

/** Offene Steinrinne entlang des Wegs (Punkte = Wasserhöhe), am Ende ein Gully aus Marmor mit dunklem Schacht: Dort läuft das Wasser ab. `open` lässt die Wange an Abschnitt i und Seite ±1 weg, wo eine andere Rinne mündet. */
export function drainChannel(b: AntikBin, m: AntikMaterials, path: V[], w: number, seed: number, wet = false, open: (i: number, side: number) => boolean = () => false) {
  const run = wet ? toRim(path, w) : path;
  for (let i = 0; i < path.length - 1; i++) {
    const p = run[i], q = run[i + 1], d = q.clone().sub(p).setY(0).normalize(), side = v3(d.z, 0, -d.x);
    for (const s of [-1, 1]) if (!open(i, s)) b.beam(m.marble, p.clone().addScaledVector(side, s * (w / 2 + 0.05)).setY(p.y - 0.01), q.clone().addScaledVector(side, s * (w / 2 + 0.05)).setY(q.y - 0.01), 0.1, 0.12, pick(PAVING, seed + i * 3 + s), { bevel: 0.15 });
  }
  const e = path[path.length - 1], R = w * 0.95;
  b.within(frame(v3(e.x, 0, e.z)), () => {
    b.lathe(m.marble, [[R + 0.09, -0.04], [R + 0.08, e.y + 0.05], [R, e.y + 0.055], [R * 0.96, e.y - 0.015]], 22, () => marble(seed + 9));
    b.grid(m.bronze, range(0, TAU, b.far ? 6 : 20), [0.001, R * 0.97], (a, r) => ({ p: pol(a, r, e.y - 0.012), uv: [a, r], c: new THREE.Color(wet ? 0x7c7566 : 0x1c2422) }), { closed: true, flip: true });
    if (!b.far) for (let k = -2; k <= 2; k++) { const x = (k / 2.6) * R, z = Math.sqrt(R * R - x * x); b.block(m.bronze, x, e.y + 0.012, 0, 0.022, 0.02, z * 2, new THREE.Color(0xa87a44), 'z', 0.2); }
  });
}
/** Das Wasser dazu: läuft in der Rinne und fällt im Gully durch das Gitter. */
export const drainWater = (path: V[], w: number, mat: THREE.Material): THREE.Mesh => { const e = path[path.length - 1]; return ribbon([...path.map((p) => p.clone()), e.clone().add(v3(0, -0.02, 0))], w * 0.96, mat); };
export { waterMaterial };
/** Rinnenweg, der am Rand des Gullys endet statt in der Mitte (für Gullys mit `sink`). */
export const toRim = (path: V[], w: number): V[] => { const e = path[path.length - 1], p = path[path.length - 2]; return [...path.slice(0, -1), e.clone().addScaledVector(p.clone().sub(e).setY(0).normalize(), w * 0.82)]; };
/** Wasser im Gully: strömt mit leichtem Drall zur Mitte, statt an einer dunklen Fläche zu enden. `way` = Weg bis hierher (für Ströme mit Anfang und Ende). */
export function sink(e: V, w: number, mat: THREE.Material, way = 0): THREE.Mesh {
  const R = w * 0.93, o = pool(R, 0, v3(0, 0, 0), mat), p = o.geometry.getAttribute('position'), uv = o.geometry.getAttribute('uv');
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)), a = Math.atan2(p.getX(i), p.getZ(i)) + 1.8 * (1 - r / R); uv.setXY(i, Math.sin(a) * r, way + R - r); }
  o.position.set(e.x, e.y - 0.002, e.z);
  return o;
}

// ── Mauern mit Öffnungen ────────────────────────────

export interface Hole { x: number; y: number; w: number; h: number; /** Tür: ohne Gitter, mit Schwelle. */ door?: boolean; /** Leer lassen: Flügel baut der Aufrufer. */ open?: boolean }
/** Quadermauer (oder Putz) mit echten Öffnungen: Laibung, Marmorrahmen mit Verdachung, Fenster mit Bronzegitter und nachts warmem Licht. Ursprung = Mitte unten, Blick nach +Z. */
export function stoneWall(a: Antik, w: number, h: number, holes: Hole[], seed: number, o: { plaster?: number; T?: number; back?: boolean } = {}) {
  const { b, m, bronze } = a, T = o.T ?? 0.32, mat = o.plaster ? bronze.plaster : m.ashlar, tile = o.plaster ? 2.4 : ASHLAR_TILE, c = new THREE.Color(o.plaster ?? 0xffffff);
  const cuts = (lo: number, hi: number, e: number[]) => [...new Set([lo, hi, ...e.filter((k) => k > lo && k < hi)])].sort((p, q) => p - q);
  const us = cuts(-w / 2, w / 2, holes.flatMap((q) => [q.x - q.w / 2, q.x + q.w / 2])), vs = cuts(0, h, holes.flatMap((q) => [q.y, q.y + q.h]));
  const skip = (x: number, y: number) => holes.some((q) => Math.abs(x - q.x) < q.w / 2 && y > q.y && y < q.y + q.h);
  b.grid(mat, us, vs, (x, y) => ({ p: v3(x, y, 0), uv: [(x + seed * 0.31) / tile, y / tile], c, s: 0.86 + 0.14 * Math.min(1, y / 1.2) }), { skip });
  if (o.back && !b.far) b.grid(mat, us, vs, (x, y) => ({ p: v3(x, y, -T), uv: [(x + seed * 0.31) / tile, y / tile], c, s: 0.8 }), { skip, flip: true });
  for (const [i, q] of holes.entries()) b.within(frame(v3(q.x, q.y, 0)), () => {
    const W = q.w / 2, H = q.h, z = -T, white = marble(seed + i);
    if (!b.far || q.open) {
      for (const s of [-1, 1]) { const k = [v3(s * W, 0, 0), v3(s * W, 0, z), v3(s * W, H, z), v3(s * W, H, 0)]; const [p0, p1, p2, p3] = s < 0 ? k : [k[1], k[0], k[3], k[2]]; b.quad(m.marble, p0, p1, p2, p3, white, 1.6, [i, 0], [0.8, 0.8]); }
      b.quad(m.marble, v3(-W, H, z), v3(W, H, z), v3(W, H, 0), v3(-W, H, 0), white, 1.6, [0, 0], [0.7, 0.7]);
      b.quad(m.marble, v3(-W, 0, 0), v3(W, 0, 0), v3(W, 0, z), v3(-W, 0, z), white, 1.6);
    }
    // Rahmen und Verdachung
    const f = 0.11;
    for (const s of [-1, 1]) b.slab(m.marble, s * (W + f / 2) - f / 2, s * (W + f / 2) + f / 2, q.door ? 0 : -0.02, H + f, -0.02, 0.05, marble(seed + i + s), { bev: 0.01 });
    b.slab(m.marble, -W - f, W + f, H, H + f, -0.02, 0.055, marble(seed + i + 5), { bev: 0.01, under: true });
    b.slab(m.marble, -W - f - 0.09, W + f + 0.09, H + f, H + f + 0.08, -0.02, 0.15, marble(seed + i + 6), { bev: 0.012, under: true });
    if (!b.far) b.band(m.paint, v3(-W - f, H + 0.015, 0.058), v3(W + f, H + 0.015, 0.058), v3(W + f, H + f - 0.012, 0.058), v3(-W - f, H + f - 0.012, 0.058), BAND.meander, (q.w + f * 2) / 0.1);
    if (!q.door) b.slab(m.marble, -W - f - 0.05, W + f + 0.05, -0.1, 0, -0.02, 0.13, marble(seed + i + 7), { bev: 0.012, under: true });
    if (q.open) return;
    if (q.door) { doorLeaves(a, W, H, b.far ? 0.01 : z * 0.55, 0, seed + i); return; }
    // Bronzegitter vor warmem Glas
    const g = b.far ? 0.012 : z * 0.6;
    b.quad(bronze.glow, v3(-W, 0, g), v3(W, 0, g), v3(W, H, g), v3(-W, H, g), new THREE.Color(0xffffff));
    if (b.far) return;
    const nx = Math.max(2, Math.round(q.w / 0.22)), ny = Math.max(2, Math.round(q.h / 0.24)), bc = new THREE.Color(0xb98a4a);
    for (let k = 1; k < nx; k++) b.block(m.bronze, -W + (k * q.w) / nx, H / 2, g + 0.03, 0.024, H, 0.024, bc, 'y', 0);
    for (let k = 1; k < ny; k++) b.block(m.bronze, 0, (k * H) / ny, g + 0.03, q.w, 0.024, 0.024, bc, 'x', 0);
  });
}

/** Zwei Türflügel aus Eiche mit Bronzebändern und Goldnägeln, Mitte unten im Ursprung; `open` = Winkel nach innen. */
export function doorLeaves(a: Antik, W: number, H: number, z: number, open: number, seed: number) {
  for (const s of [-1, 1]) a.b.within(frame(v3(s * W * 0.99, 0.02, z), s * open), () => doorLeaf(a, -s, W * 0.98, H - 0.04, seed + s));
}
/** Ein Türflügel; Angel im Ursprung, läuft nach `dir` (±1 entlang X). */
export function doorLeaf(a: Antik, dir: number, L: number, H: number, seed: number) {
  const { b, m } = a, n = b.far ? 1 : 4;
  for (let k = 0; k < n; k++) { const p = (dir * k * L) / n, q = (dir * (k + 1) * L) / n; b.slab(m.wood, Math.min(p, q) + 0.003, Math.max(p, q) - 0.003, 0, H, -0.03, 0.03, shade(OAK, seed + k, 0.1), { bev: 0.004, tile: 0.9 }); }
  if (b.far) return;
  for (const f of b.lean ? [1] : [-1, 1]) for (const y of [0.09, 0.5, 0.91]) {
    b.block(m.bronze, (dir * L) / 2, y * H, f * 0.037, L * 0.97, 0.1, 0.014, new THREE.Color(BRONZE), 'x', 0.1);
    for (let k = 0; k < 4; k++) b.blob(m.gold, v3(dir * L * (0.14 + k * 0.24), y * H, f * 0.046), 0.022, 0.022, 0.014, new THREE.Color(GOLD), k, 1, 0, b.lean ? 5 : 7, b.lean ? 2 : 4);
  }
}

/** Gebälk und Dach über einem Rechteck: First entlang Z, `k` = Maßstab der Bauglieder (1 = Tempel). Rückgabe: Höhe des Firsts. */
export function crown(b: AntikBin, m: AntikMaterials, o: { x: number; z: number; hx: number; hz: number; y: number; k: number; axesX: number[]; axesZ: number[]; slope?: number; seed: number; sides?: Array<'front' | 'back' | 'left' | 'right'>; /** Auf diesen Seiten nur wenige Triglyphen (zum Hof hin, kaum zu sehen). */ sparse?: string[]; relief?: (front: boolean) => void; gables?: number[]; tile?: number }): number {
  const { k, seed } = o, ax = o.hx / k, az = o.hz / k, S = (v: number[]) => v.map((q) => q / k), slope = o.slope ?? SLOPE, zs = (side: string) => (o.sparse?.includes(side) ? [-az + 0.3, 0, az - 0.3] : S(o.axesZ)), sides = o.sides ?? ['front', 'back', 'left', 'right'];
  b.within(frame(v3(o.x, o.y, o.z)).multiply(new THREE.Matrix4().makeScale(k, k, k)), () => {
    if (sides.includes('front')) b.within(frame(v3(0, 0, az)), () => entablatureSide(b, m, S(o.axesX), ax, true, seed));
    if (sides.includes('back')) b.within(frame(v3(0, 0, -az), Math.PI), () => entablatureSide(b, m, S(o.axesX), ax, true, seed + 1));
    if (sides.includes('right')) b.within(frame(v3(ax, 0, 0), Math.PI / 2), () => entablatureSide(b, m, zs('right'), az, false, seed + 2));
    if (sides.includes('left')) b.within(frame(v3(-ax, 0, 0), -Math.PI / 2), () => entablatureSide(b, m, zs('left'), az, false, seed + 3));
    // Decke
    b.quad(m.marble, v3(-ax + 0.5, 0.4, -az + 0.5), v3(ax - 0.5, 0.4, -az + 0.5), v3(ax - 0.5, 0.4, az - 0.5), v3(-ax + 0.5, 0.4, az - 0.5), new THREE.Color(0x3b7fc0), 1.6);
    const t = o.tile ?? 0.44, len = (ax + OVER) * Math.hypot(1, slope);
    gabledRoof(b, m, { ax, az, y: ENTABLATURE, slope, relief: o.relief, gables: o.gables, rows: Math.max(3, Math.round(len / (t * 1.05))), cols: Math.max(4, Math.round((az * 2) / t)), farCols: Math.max(3, Math.round((az * 2) / (t * 1.6))) });
  });
  return o.y + k * (ENTABLATURE + (ax + OVER) * slope + 0.2);
}
/** Höhe des Gebälks im Maßstab 1. */
export const ENTABLATURE = 1.09;
/** `n` gleiche Achsen zwischen -h und h. */
export const axes = (h: number, n: number) => range(-h, h, n - 1);
