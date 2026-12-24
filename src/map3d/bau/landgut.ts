// Gemeinsame Teile der Höfe und Fluren des Mittelalters (Gruppe 5.3): Leiterwagen, Heubündel, Räderpflug, Egge, Stalltüren, offener
// Fachwerkstall, Strohdach, Misthaufen, Steintrog, Wacholder und Heidekraut. Alles in Metern, Boden bei y = 0.
import * as THREE from 'three';
import type { Antik } from './antikhof';
import { STRAW as THATCH, ridgeRoll, thatch, type Ctx } from './jungstein';
import { hash01 } from './kit';
import { litter, still, WATER } from './landbau';
import { cresset, BEAM, gableRoof, IRONWORK, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, SHINGLE, tiles, timberGable, timberWall, wall, type Box, type Mittel } from './mittelalter';
import { frame, GREEN, pick, pol, range, RED, shade, soft, TAU, v3, wheel, WHITE, type V } from './teile';
import type { UrzeitBuilder } from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

/** Alles, was ein Hof braucht: Teile der Urzeit (Pflanzen, Stroh), der Antike (Pflaster, Becken) und des Mittelalters. */
export interface Hof { t: UrzeitBuilder; a: Antik; M: Mittel; x: Ctx }
export const HAY = [0xe0c878, 0xccb866, 0xf0dc94, 0xbfae5e];
const iron = new THREE.Color(IRONWORK).multiplyScalar(0.8);

// ── Heu und Wagen ───────────────────────────────────

/** Gebundenes Heu, Ursprung = Mitte der Unterseite; halbe Maße `rx`, `rz`, Höhe `h`. */
export function hayBundle({ t }: Hof, rx: number, h: number, rz: number, seed: number) {
  const { b, m, hi } = t;
  b.blob(m.straw, v3(0, h / 2, 0), rx, h / 2, rz, shade(HAY[seed % 4], seed, 0.06), seed, 0.72, 0.09, hi ? 16 : 7, hi ? 10 : 4);
  if (hi) for (let i = 0; i < 520; i++) {
    const s = seed + i * 5, a = hash01(s) * TAU, e = Math.asin(lerp(-0.7, 1, hash01(s + 1))), n = v3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    const p = v3(n.x * rx * 0.97, h / 2 + n.y * h * 0.49, n.z * rz * 0.97), d = n.clone().multiplyScalar(0.45).add(v3((hash01(s + 2) - 0.5) * 1.6, (hash01(s + 3) - 0.65) * 1.1, (hash01(s + 4) - 0.5) * 1.6)).normalize();
    t.blade(m.straw, p, d, 0.13 + hash01(s + 6) * 0.14, 0.014, n, shade(HAY[i % 4], s, 0.12), 0.75, 1.15);
  }
  for (const s of [-0.42, 0.42]) t.tube(m.rope, range(0, TAU, hi ? 18 : 6).map((q) => v3(s * rx, h / 2 + Math.cos(q) * h * 0.5, Math.sin(q) * rz * 0.94)), hi ? 0.02 : 0.03, v3(1, 0, 0), shade(0xcaa060, seed + s), { sides: hi ? 5 : 3 });
}

export const WAGON = { r: 0.46, bed: 0.82, L: 2.5, w: 1.24, axle: 0.82 };
/** Leiterwagen ohne Räder: Boden, schräge Leitern, Deichsel nach +Z; Räder drehen als eigene Teile bei ±axle. */
export function hayWagon({ M }: Hof, seed: number, pole = 1.1) {
  const { b, m } = M, { bed, L, w, r, axle } = WAGON, n = b.far ? 1 : 6;
  for (let i = 0; i < n; i++) b.slab(m.wood, lerp(-w / 2, w / 2, i / n) + 0.005, lerp(-w / 2, w / 2, (i + 1) / n) - 0.005, bed - 0.06, bed, -L / 2, L / 2, shade(OAK_LIGHT, seed + i, 0.12), { bev: 0, under: true, tile: 0.9 });
  for (const s of [-1, 1]) {
    b.beam(m.wood, v3(s * w * 0.36, bed - 0.12, -L / 2 - 0.1), v3(s * w * 0.36, bed - 0.12, L / 2 + 0.1), 0.1, 0.12, shade(OAK, seed + s), { bevel: 0.1 });
    // Leitern
    for (const [y, o] of [[bed + 0.04, 0], [bed + 0.34, 0.1], [bed + 0.66, 0.21]] as const) b.beam(m.wood, v3(s * (w / 2 + o), y, -L / 2 - 0.16), v3(s * (w / 2 + o), y, L / 2 + 0.16), 0.05, 0.06, shade(OAK, seed + y * 9 + s), { bevel: 0.2 });
    const k = b.far ? 2 : 9;
    for (let i = 0; i <= k; i++) b.beam(m.wood, v3(s * w * 0.5, bed, lerp(-L / 2, L / 2, i / k)), v3(s * (w / 2 + 0.23), bed + 0.72, lerp(-L / 2, L / 2, i / k)), 0.035, 0.035, shade(OAK_LIGHT, seed + i, 0.12), { bevel: 0, ends: !b.far });
    b.beam(m.wood, v3(-w / 2 - 0.2, r, s * axle), v3(w / 2 + 0.2, r, s * axle), 0.1, 0.11, shade(OAK_DARK, seed + 20 + s), { bevel: 0.1 });
    b.block(m.wood, 0, (r + bed) / 2, s * axle, w * 0.8, bed - r - 0.06, 0.12, shade(OAK, seed + 24 + s), 'x', 0.05);
  }
  b.beam(m.wood, v3(0, r, axle), v3(0, r - 0.16, L / 2 + pole), 0.08, 0.08, shade(OAK, seed + 30), { bevel: 0.2 });
  b.beam(m.wood, v3(-0.3, r - 0.13, L / 2 + pole - 0.08), v3(0.3, r - 0.13, L / 2 + pole - 0.08), 0.05, 0.06, shade(OAK_DARK, seed + 31), { bevel: 0.2 });
  // Kipphölzer halten den Wagen vorn fest
}
/** Stellen der vier Räder (Achse entlang X). */
export const WHEELS = [-1, 1].flatMap((s) => [-1, 1].map((f) => v3(s * (WAGON.w / 2 + 0.17), WAGON.r, f * WAGON.axle)));
export const wagonWheel = ({ M }: Hof, seed: number) => wheel(M.b, M.m.parts, v3(0, 0, 0), WAGON.r, 8, Math.PI / 2, seed % 2 ? RED : OAK);

// ── Ackergerät ──────────────────────────────────────

/** Räderpflug des Mittelalters: Radvorgestell, Grindel, Sech, eiserne Schar, Streichbrett, zwei Sterzen; fährt nach +Z. */
export function wheelPlough({ M }: Hof, at: V, ry: number, seed: number) {
  const { b, m } = M, wood = (i: number) => shade(OAK, seed + i, 0.1);
  b.within(frame(at, ry), () => {
    b.beam(m.wood, v3(0, 0.52, -0.75), v3(0, 0.66, 1.75), 0.12, 0.13, wood(1), { bevel: 0.2 });
    for (const s of [-1, 1]) { b.beam(m.wood, v3(s * 0.06, 0.12, -0.45), v3(s * 0.34, 0.98, -1.55), 0.055, 0.07, wood(2 + s), { bevel: 0.2 }); b.beam(m.wood, v3(s * 0.34, 0.98, -1.55), v3(s * 0.36, 0.96, -1.74), 0.06, 0.06, shade(OAK_LIGHT, seed + s), { bevel: 0.25 }); }
    b.beam(m.wood, v3(-0.23, 0.68, -1.15), v3(0.23, 0.68, -1.15), 0.04, 0.05, wood(6), { bevel: 0.2 });
    b.beam(m.wood, v3(0, 0.56, -0.2), v3(0, 0.05, -0.05), 0.09, 0.12, wood(7), { bevel: 0.1 });
    b.beam(m.wood, v3(0, 0.07, -0.6), v3(0, 0.07, 0.3), 0.12, 0.1, wood(8), { bevel: 0.1 });
    // Streichbrett, Schar und Sech
    b.quad(m.wood, v3(0.07, 0.02, 0.42), v3(0.42, 0.04, -0.55), v3(0.5, 0.44, -0.62), v3(0.07, 0.4, 0.3), shade(OAK_LIGHT, seed + 9), 0.9); b.quad(m.wood, v3(0.07, 0.4, 0.3), v3(0.5, 0.44, -0.62), v3(0.42, 0.04, -0.55), v3(0.07, 0.02, 0.42), shade(OAK_DARK, seed + 9), 0.9);
    b.beam(m.iron, v3(0.02, 0.07, 0.24), v3(0, 0.0, 0.78), 0.26, 0.05, iron, { w1: 0.03, h1: 0.03, bevel: 0.2 });
    b.beam(m.iron, v3(0, 0.86, 0.72), v3(0, 0.06, 0.96), 0.035, 0.09, iron, { bevel: 0.2 });
    // Vorgestell
    b.beam(m.wood, v3(-0.62, 0.42, 1.7), v3(0.62, 0.42, 1.7), 0.09, 0.09, shade(OAK_DARK, seed + 10), { bevel: 0.2 });
    b.block(m.wood, 0, 0.56, 1.7, 0.5, 0.2, 0.12, wood(11), 'x', 0.1);
    for (const s of [-1, 1]) wheel(b, m.parts, v3(s * 0.6, 0.42, 1.7), 0.42, 7, Math.PI / 2, OAK);
    b.beam(m.wood, v3(0, 0.44, 1.75), v3(0, 0.5, 2.55), 0.06, 0.06, wood(12), { bevel: 0.2 }); b.beam(m.wood, v3(-0.42, 0.52, 2.5), v3(0.42, 0.52, 2.5), 0.05, 0.06, wood(13), { bevel: 0.2 });
  });
}
/** Egge: Holzrahmen mit Zinken, Unterseite bei y = 0 im System `local`. */
export function harrow({ M }: Hof, local: THREE.Matrix4, seed: number) {
  const { b, m } = M, n = b.far ? 3 : 5;
  b.within(local, () => {
    for (const x of range(-0.6, 0.6, n - 1)) { b.beam(m.wood, v3(x, 0.18, -0.6), v3(x * 0.8, 0.18, 0.6), 0.08, 0.08, shade(OAK, seed + x * 9), { bevel: 0.1 }); if (!b.far) for (const z of range(-0.48, 0.48, 4)) b.beam(m.iron, v3(x * (1 - (z + 0.6) / 6), 0.2, z), v3(x * (1 - (z + 0.6) / 6), 0, z + 0.03), 0.028, 0.028, iron, { bevel: 0, w1: 0.008, h1: 0.008 }); }
    for (const z of [-0.42, 0, 0.42]) b.beam(m.wood, v3(-0.66, 0.24, z), v3(0.66, 0.24, z), 0.07, 0.05, shade(OAK_LIGHT, seed + z * 9), { bevel: 0.1 });
  });
}

// ── Stall ───────────────────────────────────────────

/** Halbtür eines Stalls vor einer Öffnung (Ursprung = Mitte der Schwelle, Blick nach +Z): unten zu, oben stehen die Läden offen; `side` = Seite der Angel. */
export function halfDoor({ M }: Hof, w: number, h: number, side: 1 | -1, seed: number) {
  const { b, m } = M, c = shade(GREEN, seed, 0.06), low = 1.22, leaf = (x0: number, y0: number, hh: number) => {
    const n = b.far ? 1 : 5;
    for (let i = 0; i < n; i++) b.slab(m.wood, x0 + (i / n) * w + 0.004, x0 + ((i + 1) / n) * w - 0.004, y0, y0 + hh, -0.025, 0.025, c.clone().multiplyScalar(0.94 + 0.1 * hash01(seed + i)), { bev: 0, tile: 0.9, under: true });
    if (b.far) return;
    for (const y of [y0 + 0.14, y0 + hh - 0.14]) b.block(m.wood, x0 + w / 2, y, 0.045, w - 0.06, 0.1, 0.04, new THREE.Color(WHITE), 'x', 0);
    b.beam(m.wood, v3(x0 + 0.08, y0 + 0.2, 0.045), v3(x0 + w - 0.08, y0 + hh - 0.2, 0.045), 0.035, 0.09, new THREE.Color(WHITE), { up: v3(0, 0, 1), bevel: 0 });
  };
  b.within(frame(v3(0, 0.02, -0.16)), () => leaf(-w / 2, 0, low));
  // Oben zwei schmale Läden, nach außen geklappt
  for (const s of [-1, 1]) b.within(frame(v3(s * (w / 2 + 0.06), low + 0.08, 0.075), s * -0.2), () => {
    const W = 0.4, hh = h - low - 0.42;
    b.slab(m.wood, s > 0 ? 0 : -W, s > 0 ? W : 0, 0, hh, -0.02, 0.02, c, { bev: 0, tile: 0.9, under: true });
    if (!b.far) for (const y of [0.12, hh - 0.12]) b.block(m.wood, (s * W) / 2, y, 0.035, W - 0.04, 0.08, 0.03, new THREE.Color(WHITE), 'x', 0);
  });
  if (!b.far) b.block(m.iron, side * -(w / 2 - 0.14), low - 0.3, -0.1, 0.16, 0.05, 0.04, iron, 'x', 0);
}
/** Brettertür von x0 bis x1, Unterkante bei y = 0, Vorderseite bei z = 0, mit weißen Querleisten. */
export function plankDoor({ M }: Hof, x0: number, x1: number, h: number, color: number, seed: number) {
  const { b, m } = M, n = b.far ? 1 : Math.max(2, Math.round((x1 - x0) / 0.21)), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) b.slab(m.wood, x0 + i * w + 0.004, x0 + (i + 1) * w - 0.004, 0, h, -0.03, 0.03, shade(color, seed + i, 0.1), { bev: 0, tile: 0.9, under: true });
  if (!b.far) for (const f of [-1, 1]) for (const y of [0.16, 0.84]) b.block(m.wood, (x0 + x1) / 2, y * h, f * 0.045, x1 - x0 - 0.05, 0.12, 0.03, new THREE.Color(WHITE), 'x', 0);
}
/** Pfosten mit Feuerkorb (Korb nach +Z), beleuchtet den Hof bei Nacht; die Flamme dazu: `torchFlame(at)`. */
export function torchPost({ M }: Hof, at: V, seed: number) {
  const { b, m } = M;
  b.within(frame(at), () => { b.block(m.wood, 0, 1.12, 0, 0.16, 2.24, 0.16, shade(OAK_DARK, seed), 'y', 0.14); b.within(frame(v3(0, 2.0, 0.06)), () => cresset(M)); });
}
export const torchFlame = (at: V) => ({ at: at.clone().add(v3(0, 2.12, 0.48)), r: 0.1, h: 0.4, light: 4 });
/** Steinerner Boden einer Rinne unter dem Wasser, damit sie auch leer fertig aussieht. */
export function channelBed({ M }: Hof, path: V[], w: number, seed: number) {
  const { b, m } = M;
  for (let i = 0; i + 1 < path.length; i++) { const p = path[i], q = path[i + 1], d = q.clone().sub(p).setY(0).normalize(), s = v3(d.z, 0, -d.x).multiplyScalar(w / 2 + 0.02); b.quad(m.stone, p.clone().add(s), q.clone().add(s), q.clone().sub(s), p.clone().sub(s), pick(QUOIN, seed + i).multiplyScalar(0.8), 1.2); }
}
/** Dunkle Box hinter einer Öffnung: Wände aus Bohlen, Stroh auf dem Boden (`d` = Tiefe). */
export function stall({ t, M, x }: Hof, w: number, h: number, d: number, seed: number) {
  const { b, m } = M, c = shade(OAK_DARK, seed, 0.06), W = w / 2 + 0.25;
  if (b.far) { b.quad(m.wood, v3(-w / 2, 0, -0.1), v3(w / 2, 0, -0.1), v3(w / 2, h, -0.1), v3(-w / 2, h, -0.1), shade(0x4a3526, seed)); return; }
  b.quad(m.wood, v3(-W, 0, -d), v3(W, 0, -d), v3(W, h + 0.2, -d), v3(-W, h + 0.2, -d), c, 0.9, [0, 0], [0.5, 0.32]);
  b.quad(m.wood, v3(-W, 0, -0.35), v3(-W, 0, -d), v3(-W, h + 0.2, -d), v3(-W, h + 0.2, -0.35), c, 0.9, [0, 0], [0.55, 0.35]); b.quad(m.wood, v3(W, 0, -d), v3(W, 0, -0.35), v3(W, h + 0.2, -0.35), v3(W, h + 0.2, -d), c, 0.9, [0, 0], [0.55, 0.35]);
  b.quad(m.wood, v3(-W, h + 0.2, -d), v3(W, h + 0.2, -d), v3(W, h + 0.2, -0.35), v3(-W, h + 0.2, -0.35), c, 0.9, [0, 0], [0.3, 0.3]);
  b.quad(t.m.straw, v3(-W, 0.06, -0.3), v3(W, 0.06, -0.3), v3(W, 0.12, -d), v3(-W, 0.12, -d), shade(0xd9b56c, seed), 0.8, [0, 0], [0.85, 0.5]);
  litter(t, x, 40, (i) => v3((hash01(seed + i * 3) - 0.5) * w, 0.1, -0.35 - hash01(seed + i * 3 + 1) * (d - 0.5)), seed, 0.3);
}

export interface ShedOptions { bays: number; rise: number; seed: number; roof: 'tile' | 'shingle'; tint?: number }
/** Offener Fachwerkstall: Rückwand und Giebel auf niedrigem Steinsockel, vorn (+Z) offen zwischen Eichenständern mit Kopfbändern. */
export function timberShed(H: Hof, q: Box, eave: number, o: ShedOptions) {
  const { M, t, x } = H, { b, m } = M, W = q.x1 - q.x0, D = q.z1 - q.z0, cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, base = 0.55;
  for (const f of ['back', 'left', 'right'] as const) {
    onFace(b, q, f, 0, (w) => { wall(M, w + 0.1, base, [], o.seed + w, { mat: 'rubble' }); b.slab(m.stone, -w / 2 - 0.05, w / 2 + 0.05, base, base + 0.09, -0.3, 0.05, pick(QUOIN, o.seed + w), { bev: 0.03 }); }, 0.03);
    onFace(b, q, f, base + 0.05, (w) => timberWall(M, w, eave - base - 0.05, [], o.seed + 7 + w, { field: 1.4, mid: (eave - base) * 0.5 }));
  }
  for (const s of [-1, 1]) b.within(frame(v3(s < 0 ? q.x0 : q.x1, eave, cz), (s * Math.PI) / 2), () => timberGable(M, D / 2, o.rise, o.seed + 20 + s, false));
  // innen: Rückwand, Balken, Einstreu
  b.quad(m.plaster, v3(q.x0 + 0.12, 0, q.z0 + 0.15), v3(q.x1 - 0.12, 0, q.z0 + 0.15), v3(q.x1 - 0.12, eave, q.z0 + 0.15), v3(q.x0 + 0.12, eave, q.z0 + 0.15), new THREE.Color(0xd9c49c), 2.4, [0, 0], [0.7, 0.55]);
  for (const s of [-1, 1]) { const X = s < 0 ? q.x0 + 0.13 : q.x1 - 0.13, e = [v3(X, 0, q.z1), v3(X, 0, q.z0), v3(X, eave, q.z0), v3(X, eave, q.z1)]; b.quad(m.wood, ...(s < 0 ? e : [e[1], e[0], e[3], e[2]]) as [V, V, V, V], shade(OAK, o.seed + s), 0.9, [0, 0], [0.7, 0.5]); }
  for (let i = 0; i <= o.bays; i++) {
    const X = lerp(q.x0 + 0.115, q.x1 - 0.115, i / o.bays);
    b.block(m.wood, X, eave / 2, q.z1 - 0.1, 0.2, eave, 0.2, shade(BEAM, o.seed + i, 0.1), 'y', 0.12); b.block(m.stone, X, 0.08, q.z1 - 0.1, 0.36, 0.18, 0.36, pick(QUOIN, o.seed + i), 'y', 0.1);
    if (!b.far) for (const s of [-1, 1]) if (X + s * 0.6 > q.x0 && X + s * 0.6 < q.x1) b.beam(m.wood, v3(X, eave - 0.62, q.z1 - 0.1), v3(X + s * 0.55, eave - 0.05, q.z1 - 0.1), 0.11, 0.12, shade(BEAM, o.seed + i * 3 + s), { bevel: 0.1 });
    if (!b.far) b.beam(m.wood, v3(X, eave - 0.05, q.z0 + 0.1), v3(X, eave - 0.05, q.z1), 0.14, 0.16, shade(OAK, o.seed + 40 + i), { bevel: 0.1 });
  }
  b.block(m.wood, cx, eave - 0.02, q.z1 - 0.1, W + 0.1, 0.22, 0.22, shade(BEAM, o.seed + 50), 'x', 0.1);
  b.quad(t.m.straw, v3(q.x0 + 0.12, 0.06, q.z1), v3(q.x1 - 0.12, 0.06, q.z1), v3(q.x1 - 0.12, 0.12, q.z0 + 0.12), v3(q.x0 + 0.12, 0.12, q.z0 + 0.12), shade(0xe2c07c, o.seed), 0.9, [0, 0], [0.95, 0.7]);
  litter(t, x, Math.round(W * 34), (i) => v3(lerp(q.x0 + 0.3, q.x1 - 0.3, hash01(o.seed + i * 3)), 0.1, lerp(q.z0 + 0.3, q.z1 + 0.1, hash01(o.seed + i * 3 + 1))), o.seed + 60, 0.34);
  b.within(frame(v3(cx, 0, cz)), () => gableRoof(M, { L: W / 2 + 0.3, d: D / 2, y: eave + 0.06, rise: o.rise, over: 0.38, seed: o.seed + 70, boards: [-1, 1], ...(o.roof === 'shingle' ? { tones: SHINGLE, mat: m.wood, w: 0.2, e: 0.3 } : {}) }));
}

/** Reetdach über einem Rechteck, First entlang X, mit Strohwulst und Windbrettern; `eave` = Oberkante der Wand. */
export function reedRoof({ M, x }: Hof, q: Box, eave: number, rise: number, seed: number, o: { density?: number; over?: number; boards?: number[] } = {}) {
  const { b, m } = M, D = (q.z1 - q.z0) / 2, zc = (q.z0 + q.z1) / 2, cx = (q.x0 + q.x1) / 2, ov = o.over ?? 0.5, L = q.x1 - q.x0 + 0.8, top = eave + rise, k0 = ov / (D + ov);
  for (const e of [-1, 1]) {
    thatch(x, (s, k) => v3(cx + e * (s - L / 2), lerp(eave - (ov * rise) / D, top, k) - 0.1 * Math.sin(clamp(k, 0, 1) * Math.PI), zc + e * lerp(D + ov, 0.01, k)), { S: L, closed: false, courses: 6, run: Math.hypot(D + ov, rise) * (1 + k0 * 0.1), thick: 0.26, seed: seed + e, density: o.density ?? 0.32, cell: 0.3 });
    b.quad(m.wood, v3(cx + L / 2, eave - (ov * rise) / D - 0.05, zc + e * (D + ov - 0.05)), v3(cx - L / 2, eave - (ov * rise) / D - 0.05, zc + e * (D + ov - 0.05)), v3(cx - L / 2, top - 0.1, zc), v3(cx + L / 2, top - 0.1, zc), shade(OAK_DARK, seed), 0.9, [0, 0], e > 0 ? [0.7, 0.5] : [0.7, 0.5]);
  }
  ridgeRoll(x, (k) => v3(lerp(cx - L / 2 - 0.05, cx + L / 2 + 0.05, k), top + 0.14, zc), v3(0, 0, 1), 0.22, Math.round(L / 1.1), seed + 80);
  // Windbretter, die sich über dem First kreuzen
  for (const s of o.boards ?? [-1, 1]) for (const e of [-1, 1]) b.beam(m.wood, v3(cx + s * (L / 2 + 0.05), eave - (ov * rise) / D + 0.02, zc + e * (D + ov)), v3(cx + s * (L / 2 + 0.05 + e * 0.02), top + 0.72, zc - e * 0.5), 0.07, 0.22, shade(OAK, seed + s + e), { up: v3(1, 0, 0), bevel: 0.1 });
}
export { THATCH };

// ── Hof ─────────────────────────────────────────────

/** Langer Trog aus einem Sandsteinblock entlang X; Wasserspiegel bei `level` (undefined = Aufrufer legt ihn selbst hinein). */
export function stoneTrough({ M, t }: Hof, local: THREE.Matrix4, L: number, w: number, h: number, seed: number, level?: number) {
  const { b, m } = M, T = 0.13, n = b.far ? 1 : Math.max(1, Math.round(L / 1.3));
  b.within(local, () => {
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) b.slab(m.stone, lerp(-L / 2, L / 2, i / n) + 0.004, lerp(-L / 2, L / 2, (i + 1) / n) - 0.004, 0, h, s > 0 ? w / 2 - T : -w / 2, s > 0 ? w / 2 : -w / 2 + T, pick(QUOIN, seed + i * 3 + s), { bev: 0.03 });
    for (const s of [-1, 1]) b.slab(m.stone, s > 0 ? L / 2 - T : -L / 2, s > 0 ? L / 2 : -L / 2 + T, 0, h + 0.004, -w / 2 + T, w / 2 - T, pick(QUOIN, seed + 30 + s), { bev: 0.03 });
    b.quad(m.stone, v3(-L / 2, h * 0.3, w / 2), v3(L / 2, h * 0.3, w / 2), v3(L / 2, h * 0.3, -w / 2), v3(-L / 2, h * 0.3, -w / 2), shade(0x9a9478, seed), 1.4, [0, 0], [0.8, 0.8]);
    if (level !== undefined) b.quad(still(t), v3(-L / 2 + T, level, w / 2 - T), v3(L / 2 - T, level, w / 2 - T), v3(L / 2 - T, level, -w / 2 + T), v3(-L / 2 + T, level, -w / 2 + T), new THREE.Color(WATER));
  });
}
/** Misthaufen: dunkles Stroh in Lagen, mit Halmen und Mistgabel. */
export function dungHeap({ t, M, x }: Hof, at: V, R: number, H: number, seed: number) {
  const { hi } = t, { b, m } = M, rad = (a: number) => R * (0.92 + 0.12 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 5));
  b.within(frame(at), () => {
    b.grid(t.m.straw, range(0, TAU, hi ? 30 : 9), hi ? range(0, 1, 7) : [0, 0.6, 1], (a, k) => ({ p: pol(a, rad(a) * (1 - k) * (1 + 0.25 * Math.sin(k * Math.PI)), H * Math.sin(k * Math.PI * 0.5) * (0.92 + 0.16 * soft(a * 2 + 9, k * 5 + 9, seed))), uv: [a * R * 0.7, k * R], c: pick([0x8a6238, 0x74502e, 0xa87c44, 0x94703c], Math.floor(a * 3) + Math.floor(k * 6) * 17 + seed) }), { closed: true });
    litter(t, x, Math.round(R * R * 90), (i) => { const a = hash01(seed + i * 3) * TAU, k = hash01(seed + i * 3 + 1); return pol(a, rad(a) * (1 - k) * (1 + 0.25 * Math.sin(k * Math.PI)), H * Math.sin(k * Math.PI * 0.5) * 0.97); }, seed + 30, 0.32);
    const p = v3(R * 0.25, H * 0.85, R * 0.3), q = p.clone().add(v3(0.35, 1.15, 0.2));
    b.beam(m.wood, p, q, 0.04, 0.04, shade(OAK_LIGHT, seed), { bevel: 0.25 });
  });
}

/** Eimer aus Dauben mit Henkel; `fill` = Wasser oder Hafer. */
export function bucket({ M, t }: Hof, at: V, seed: number, fill?: number, bail = true) {
  const { b, m } = M, n = b.far ? 6 : 14;
  b.within(frame(at, hash01(seed) * 6), () => {
    b.lathe(m.wood, [[0.12, 0], [0.165, 0.3], [0.145, 0.3], [0.11, 0.05], [0.001, 0.05]], n, (a) => shade(OAK_LIGHT, seed + Math.floor(a * 2.2), 0.14));
    if (!b.far) for (const y of [0.06, 0.22]) b.lathe(m.iron, [[0.12 + y * 0.15 + 0.002, y - 0.02], [0.12 + y * 0.15 + 0.012, y], [0.12 + y * 0.15 + 0.002, y + 0.02]], n, () => iron);
    if (fill !== undefined) b.lathe(fill === WATER ? still(t) : t.m.straw, [[0.142, 0.25], [0.001, 0.255]], n, () => new THREE.Color(fill));
    if (!b.far && bail) b.tube(m.iron, range(-1.5, 1.5, 8).map((a) => v3(Math.sin(a) * 0.165, 0.29 + Math.cos(a) * 0.17, 0)), [0.009], iron, 5);
  });
}
/** Sattel über einer Stange entlang X (Ursprung = Oberkante der Stange): Sitz, Blätter, Steigbügel. */
export function saddle({ M }: Hof, local: THREE.Matrix4, color: number, seed: number) {
  const { b, m } = M, c = shade(color, seed, 0.05), na = b.far ? 4 : 12, nz = b.far ? 2 : 9;
  b.within(local, () => {
    for (const f of [false, true]) b.grid(m.parts.cloth, range(-1.9, 1.9, na), range(-0.27, 0.27, nz), (a, z) => { const r = 0.17 + (f ? 0 : 0.03), up = 0.13 * Math.pow(Math.abs(z) / 0.27, 2.2) * Math.max(0, Math.cos(a)), long = Math.max(0, Math.abs(a) - 1.35) * 0.42; return { p: v3(z, 0.02 + Math.cos(Math.min(1.35, Math.abs(a))) * r * 0.9 + up - long, Math.sin(Math.sign(a) * Math.min(1.35, Math.abs(a))) * r), uv: [a, z], c: Math.abs(a) > 1.5 ? c.clone().multiplyScalar(0.82) : c }; }, { flip: f });
    if (b.far) return;
    for (const s of [-1, 1]) { b.beam(m.wood, v3(0.03, -0.1, s * 0.2), v3(0.03, -0.42, s * 0.21), 0.035, 0.012, shade(OAK_DARK, seed), { bevel: 0 }); b.tube(m.iron, range(-2.6, 2.6, 9).map((a) => v3(0.03 + Math.sin(a) * 0.055, -0.49 + Math.cos(a) * 0.07, s * 0.21)), [0.01], iron, 5); }
  });
}
/** Efeu oder Kletterrose an einer Wand (Ursprung = Wurzel, Wand in der XY-Ebene, +Z nach außen); Breite `w`, Höhe `h`. */
export function climber({ t }: Hof, w: number, h: number, n: number, seed: number, bloom?: number) {
  const { m, hi } = t, TONES = [0x6f9a40, 0x5a8638, 0x86ad50, 0x4e7834], reach = (x: number) => h * (0.55 + 0.45 * soft(x * 1.6 + 20, 5, seed)) * (1 - Math.pow(Math.abs(x) / (w * 0.62), 3));
  if (hi) for (let i = 0; i < 5; i++) { const x = ((i - 2) / 5) * w * 0.8; t.tube(m.wood, range(0, 1, 9).map((k) => v3(x * Math.pow(k, 0.7) + 0.07 * Math.sin(k * 9 + i), k * reach(x) * 0.9, 0.03)), (k) => 0.03 * (1.05 - k), v3(0, 0, 1), shade(0x8a6a48, seed + i), { sides: 5 }); }
  for (let i = 0; i < (hi ? n : n / 16); i++) {
    const s = seed + i * 6, x = (hash01(s) - 0.5) * w, y = (hi ? 0 : 0.35) + Math.pow(hash01(s + 1), 0.8) * Math.max(0.1, reach(x) - (hi ? 0 : 0.35)), d = v3((hash01(s + 2) - 0.5) * 1.3, -0.6 + hash01(s + 3) * 0.5, 0.35).normalize(), p = v3(x, y, 0.05 + hash01(s + 4) * 0.09);
    if (bloom !== undefined && i % 9 === 0) { t.b.blob(m.plant, p.clone().setZ(0.15), hi ? 0.055 : 0.11, hi ? 0.05 : 0.1, 0.04, shade(bloom, s, 0.12), i, 0.85, 0.15, hi ? 7 : 5, hi ? 4 : 3); continue; }
    t.blade(m.plant, p, d, hi ? 0.15 : 0.5, hi ? 0.1 : 0.42, v3(0, 0.35, 1), shade(TONES[i % 4], s, 0.14), 0.8, 1.12);
  }
}

/** Schäferkarren: Schlafkasten auf zwei Rädern mit rundem Schindeldach, Tür und kleinem Fenster; Deichsel nach +Z, auf Stützen gestellt. */
export function shepherdCart(h: Hof, local: THREE.Matrix4, seed: number) {
  const { M } = h, { b, m } = M, L = 2.3, W = 1.35, y0 = 0.62, H = 1.2, c = (i: number) => shade(GREEN, seed + i, 0.1);
  b.within(local, () => {
    for (const s of [-1, 1]) { b.beam(m.wood, v3(s * 0.45, y0 - 0.07, -L / 2), v3(s * 0.3, y0 - 0.12, L / 2 + 1.2), 0.09, 0.1, shade(OAK, seed + s), { bevel: 0.1 }); wheel(b, m.parts, v3(s * (W / 2 + 0.14), 0.55, -0.1), 0.55, 8, Math.PI / 2, OAK); b.beam(m.wood, v3(s * 0.42, 0, L / 2 - 0.1), v3(s * 0.42, y0 - 0.1, L / 2 - 0.1), 0.07, 0.07, shade(OAK, seed + 5), { bevel: 0.1 }); }
    b.beam(m.wood, v3(-W / 2 - 0.2, 0.55, -0.1), v3(W / 2 + 0.2, 0.55, -0.1), 0.1, 0.1, shade(OAK, seed + 6), { bevel: 0.1 });
    const n = b.far ? 1 : 8, k = b.far ? 1 : 5;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) b.slab(m.wood, s > 0 ? W / 2 - 0.05 : -W / 2, s > 0 ? W / 2 : -W / 2 + 0.05, y0, y0 + H, lerp(-L / 2, L / 2, i / n) + 0.004, lerp(-L / 2, L / 2, (i + 1) / n) - 0.004, c(i), { bev: 0, tile: 0.9 });
    for (const s of [-1, 1]) for (let i = 0; i < k; i++) b.slab(m.wood, lerp(-W / 2, W / 2, i / k) + 0.004, lerp(-W / 2, W / 2, (i + 1) / k) - 0.004, y0, y0 + H, s > 0 ? L / 2 - 0.05 : -L / 2, s > 0 ? L / 2 : -L / 2 + 0.05, c(20 + i), { bev: 0, tile: 0.9 });
    b.slab(m.wood, -W / 2, W / 2, y0 - 0.05, y0, -L / 2, L / 2, shade(OAK, seed + 8), { bev: 0, under: true });
    // Rundes Dach
    const arc = (q: number, r = 1): V => v3(Math.sin(q) * (W / 2 + 0.12) * r, y0 + H - 0.03 + Math.cos(q) * 0.52 * r, 0), qs = range(-Math.PI / 2, Math.PI / 2, b.far ? 4 : 10);
    for (let i = 0; i < qs.length - 1; i++) { const p = arc(qs[i]), q = arc(qs[i + 1]), mid = p.clone().lerp(q, 0.5), len = p.distanceTo(q), dir = q.clone().sub(p).normalize(); if (b.far) { b.quad(m.wood, p.clone().setZ(L / 2 + 0.15), q.clone().setZ(L / 2 + 0.15), q.clone().setZ(-L / 2 - 0.15), p.clone().setZ(-L / 2 - 0.15), shade(SHINGLE[i % 5], seed)); continue; } b.within(new THREE.Matrix4().makeBasis(v3(0, 0, 1), dir.clone().multiplyScalar(mid.x > 0 ? -1 : 1), v3(-dir.y, dir.x, 0).multiplyScalar(1)).setPosition(mid.x > 0 ? q : p), () => tiles(M, L + 0.3, len + 0.02, seed + i * 40, { tones: SHINGLE, mat: m.wood, w: 0.18, e: len / 1.6 })); }
    for (const s of [-1, 1]) for (let i = 0; i < qs.length - 1; i++) { const A = arc(qs[i], 0.9).setZ((s * L) / 2), B = arc(qs[i + 1], 0.9).setZ((s * L) / 2), C = v3(0, y0 + H - 0.03, (s * L) / 2); b.tri(m.wood, ...(s > 0 ? [C, B, A] : [C, A, B]) as [V, V, V], c(40), 0.9); }
    // Tür vorn, Fenster an der Seite
    b.block(m.wood, 0, y0 + 0.62, L / 2 + 0.015, 0.62, 1.1, 0.03, new THREE.Color(WHITE), 'y', 0); b.block(m.wood, 0, y0 + 0.6, L / 2 + 0.03, 0.52, 1.02, 0.03, shade(OAK_LIGHT, seed + 9), 'y', 0);
    for (const s of [-1, 1]) b.within(frame(v3((s * W) / 2, y0 + 0.62, 0.2), (s * Math.PI) / 2), () => { b.block(m.wood, 0, 0, 0.015, 0.5, 0.42, 0.03, new THREE.Color(WHITE), 'x', 0); b.quad(m.glow, v3(-0.19, -0.15, 0.034), v3(0.19, -0.15, 0.034), v3(0.19, 0.15, 0.034), v3(-0.19, 0.15, 0.034), new THREE.Color(0xffffff)); });
    if (!b.far) for (let i = 0; i < 3; i++) b.block(m.wood, 0, 0.14 + i * 0.17, L / 2 + 0.42 - i * 0.13, 0.5, 0.05, 0.16, shade(OAK, seed + 60 + i), 'x', 0.1);
  });
}

// ── Heide ───────────────────────────────────────────

/** Säulenwacholder: schmal, spitz, blaugrün, mit einzelnen Nadelbüscheln. */
export function juniper(t: UrzeitBuilder, at: V, H: number, R: number, seed: number) {
  const { b, m, hi } = t, prof = (k: number) => R * Math.pow(Math.sin(Math.PI * Math.pow(clamp(k, 0, 1), 0.62)), 0.75) * (1 - 0.25 * k), TONES = [0x5d8258, 0x4e7450, 0x6f9366, 0x7f9c6c];
  b.within(frame(at, hash01(seed) * 6), () => {
    b.grid(m.plant, range(0, TAU, hi ? 12 : 7), range(0, 1, hi ? 9 : 5), (a, k) => ({ p: pol(a, Math.max(0.004, prof(k) * (hi ? 0.86 : 1) * (1 + 0.12 * Math.sin(a * 3 + k * 9 + seed))), 0.06 + k * H * (hi ? 0.97 : 1)), uv: [0, 0], c: shade(TONES[Math.floor(a * 2 + k * 7) % 4], seed + Math.floor(a * 3) + Math.floor(k * 9), 0.1), s: (hi ? 0.5 : 0.8) + 0.3 * k }), { closed: true });
    if (hi) for (let i = 0; i < Math.round(H * R * 420); i++) { const s = seed + i * 4, a = hash01(s) * TAU, k = Math.pow(hash01(s + 1), 0.8) * 0.98, p = pol(a, prof(k), 0.06 + k * H), n = pol(a, 1, 0.3).normalize(); t.blade(m.plant, p.addScaledVector(n, -0.05), pol(a, 0.55, 1.1 + hash01(s + 2) * 0.5).normalize(), 0.2 + hash01(s + 3) * 0.12, 0.05, n, shade(TONES[i % 4], s, 0.14), 0.7, 1.2); }
  });
}
/** Heidekraut: runde Polster in Rosa und Violett; `spot(i)` liefert die Stellen. */
export function heather(t: UrzeitBuilder, n: number, spot: (i: number) => V | null, seed: number) {
  const { b, m, hi } = t, BLOOM = [0xd884be, 0xc070ac, 0xe8a0cc, 0xb468a4];
  for (let i = 0; i < n; i += hi ? 1 : 3) {
    const p = spot(i); if (!p) continue;
    const s = seed + i * 7, r = (0.24 + hash01(s) * 0.2) * (hi ? 1 : 1.55), h = r * 0.95, c = BLOOM[Math.floor(soft(p.x * 0.5 + 50, p.z * 0.5 + 50, 811) * 3.99)];
    b.blob(m.plant, p.clone().setY(p.y + h * 0.3), r * 0.9, h * 0.55, r * 0.9, shade(c, s, 0.12).lerp(new THREE.Color(0x5e6e3c), hi ? 0.42 : 0.12), s, 0.7, 0.08, hi ? 8 : 5, hi ? 4 : 3);
    if (!hi) continue;
    for (let k = 0; k < 22; k++) { const a = hash01(s + k * 3) * TAU, q = Math.sqrt(hash01(s + k * 3 + 1)) * r * 0.85; t.blade(m.plant, v3(p.x + Math.sin(a) * q, p.y + h * 0.45 * (1 - (q / r) * 0.5), p.z + Math.cos(a) * q), v3(Math.sin(a) * q * 1.6, 0.5, Math.cos(a) * q * 1.6).normalize(), 0.2 + hash01(s + k) * 0.12, 0.06, v3(Math.sin(a), 0.6, Math.cos(a)), shade(k % 5 ? c : 0x7f9450, s + k, 0.14), 0.75, 1.2); }
  }
}
/** Pfad aus getretener Erde: weicher Wert 0…1 entlang eines Streckenzugs. */
export const lane = (x: number, z: number, pts: Array<[number, number]>, w: number) => {
  let best = 9;
  for (let i = 0; i + 1 < pts.length; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], dx = x1 - x0, dz = z1 - z0, k = clamp(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz), 0, 1); best = Math.min(best, Math.hypot(x - x0 - dx * k, z - z0 - dz * k)); }
  return 1 - smoothstep(best + (soft(x * 1.3 + 20, z * 1.3 + 20, 701) - 0.5) * 0.4, w * 0.6, w * 1.4);
};
/** Schmaler gepflasterter Weg mit Bordsteinen: Rechteck, sauber eingefasst. */
export function kerbs({ M }: Hof, x0: number, x1: number, z0: number, z1: number, y: number, seed: number, sides = 'lr') {
  const { b, m } = M, run = (p: V, q: V, i: number) => { const L = p.distanceTo(q), n = b.far ? 1 : Math.round(L / 0.62), ry = Math.atan2(q.x - p.x, q.z - p.z); for (let k = 0; k < n; k++) b.within(frame(p.clone().lerp(q, (k + 0.5) / n), ry), () => b.slab(m.stone, -0.09, 0.09, -0.1, y, -L / n / 2 + 0.006, L / n / 2 - 0.006, pick(QUOIN, seed + k * 3 + i), { bev: 0.025 })); };
  if (sides.includes('l')) run(v3(x0, 0, z0), v3(x0, 0, z1), 100);
  if (sides.includes('r')) run(v3(x1, 0, z0), v3(x1, 0, z1), 200);
  if (sides.includes('f')) run(v3(x0 - 0.09, 0, z1), v3(x1 + 0.09, 0, z1), 300);
  if (sides.includes('b')) run(v3(x0 - 0.09, 0, z0), v3(x1 + 0.09, 0, z0), 400);
}
