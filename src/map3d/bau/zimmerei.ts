// Zimmerei (Epoche 5, s_carpentry): Sägehalle mit Tretrad. Das große Tretrad dreht über ein Kammrad die Kurbel, die Kurbel zieht über den Wippbaum das
// Sägegatter auf und ab. Links rollt ein Stamm aus dem Holzschuppen auf den Schlitten, fährt zweimal durchs Gatter (dazwischen wird er gewendet)
// und liegt danach als kantiger Balken im rechten Schuppen. Die Schwarten kippen zur Seite auf ihre Stapel. Meter, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, paving, type AntikYard } from './antikhof';
import type { AntikBin } from './antike';
import type { WorkSpot } from './arbeit';
import { spot } from './erz';
import { IRON, IRON_DARK, piece, tool } from './esse';
import { cycle, pour, track } from './fliessen';
import { boardStack, sawdust, shavings } from './holz';
import { hash01, type BauKit } from './kit';
import { gear } from './kultur';
import { kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { BEAM, IRONWORK, OAK, OAK_DARK, OAK_LIGHT, QUOIN, SHINGLE, gableRoof, onFace, tiles, timberGable, timberWall, treeShield, wall, type Box } from './mittelalter';
import { fir } from './natur';
import { hofOf } from './stahl';
import { barrel, frame, GOLD, pick, range, RED, shade, soft, TAU, v3, WHITE, type V } from './teile';
import { bark, dressYard, FRESH, urzeitMaterials, yard, type UrzeitMaterials } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 5.5, rim = (a: number) => 5.2 + 0.12 * Math.sin(a * 3 + 1.4) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 9801) - 0.5) * 0.4;
const HALL: Box = { x0: -1.8, x1: 1.8, z0: -3.3, z1: 0.3 }, EAVE = 3.4, RISE = 2.1, ROOF_Z = 0.95;
const WING = { x: 4.45, z0: -3.3, z1: -0.25, y0: 3.12, y1: 2.12 };
/** Schnittebene: Der Stamm liegt entlang X bei Z0, die Blätter stehen bei x = 0. */
const Z0 = 1.4, LEN = 2.2, RAD = 0.3, HALF = 0.17, BED = 0.86, Y1 = BED + RAD, Y2 = BED + HALF;
const WHEEL = v3(0, 1.66, -1.72), WR = 1.42, WW = 0.95, GEAR = { r: 1.0, z: -0.95 }, PINION = { y: 0.42, r: 0.235 }, CRANK = { r: 0.17, z: -0.62 };
const ROCK = v3(0, 3.02, 0.35), BACK = CRANK.z - ROCK.z, FORE = Z0 - ROCK.z;
const LOAD = -3.05, REST = 3.25, STACK_Y = 0.72;

// ── Ablauf ──────────────────────────────────────────
const T = 58, STROKE = 1.5, RATIO = PINION.r / GEAR.r, IN1 = -LEN / 2, OUT1 = LEN / 2;
const turn = (t: number) => (t / STROKE) * TAU;
/** Neigung des Wippbaums und Hub des Gatters. */
const rock = (t: number) => Math.asin((CRANK.r * Math.cos(turn(t))) / -BACK);
const lift = (t: number) => Math.sin(rock(t)) * FORE;
/** Mitte des Schlittens. */
const sled = (t: number) => { const c = cycle(t, T); return c < 6 ? track(c, [[2.3, LOAD], [5.5, IN1 - 0.12]]) : c < 21 ? lerp(IN1 - 0.12, OUT1 + 0.1, (c - 6) / 15) : c < 29 ? track(c, [[22.6, OUT1 + 0.1], [26, IN1 - 0.12]]) : c < 44 ? lerp(IN1 - 0.12, OUT1 + 0.1, (c - 29) / 15) : track(c, [[45.4, OUT1 + 0.1], [47.6, REST], [51.5, REST], [57, LOAD]]); };

// ── Holz mit Rinde und frischem Schnitt ─────────────
type Edge = { y: number; z: number; bark: boolean };
const arc = (a0: number, a1: number, n: number): Edge[] => range(a0, a1, n).map((a) => { const r = RAD * (1 + 0.035 * Math.sin(a * 2 + 1) + 0.03 * Math.sin(a * 3)); return { y: Math.cos(a) * r, z: Math.sin(a) * r, bark: true }; });
const Q = Math.asin(HALF / RAD);
const cut = (list: Edge[]): Edge[] => list.map((e, i) => (i === list.length - 1 ? { ...e, bark: false } : e));
const PROFILE = {
  round: () => arc(0, TAU, 20).slice(0, 20),
  flats: () => [...cut(arc(-Q, Q, 5)), ...cut(arc(Math.PI - Q, Math.PI + Q, 5))],
  beam: (): Edge[] => [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([y, z]) => ({ y: y * HALF, z: z * HALF, bark: false })),
  slab: (s: number) => (s > 0 ? cut(arc(Q + 0.02, Math.PI - Q - 0.02, 9)) : cut(arc(Math.PI + Q + 0.02, TAU - Q - 0.02, 9))),
};
/** Stück Holz entlang X, Ursprung = Mitte, mit dem Querschnitt `shape`. */
function timber(b: AntikBin, m: { bark: THREE.Material; end: THREE.Material; wood: THREE.Material }, shape: Edge[], len: number, seed: number) {
  const n = b.far ? 1 : 7, xs = range(-len / 2, len / 2, n), c = bark(seed), f = shade(FRESH, seed, 0.06);
  let way = 0;
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length], L = Math.hypot(q.y - p.y, q.z - p.z), mat = p.bark ? m.bark : m.wood;
    const N = v3(0, q.z - p.z, p.y - q.y).normalize(), rn = (e: Edge) => (p.bark ? v3(0, e.y, e.z).normalize() : N);
    for (let k = 0; k < n; k++) for (const [e, x] of [[p, xs[k]], [q, xs[k]], [q, xs[k + 1]], [p, xs[k]], [q, xs[k + 1]], [p, xs[k + 1]]] as Array<[Edge, number]>) b.vertex(mat, v3(x, e.y, e.z), rn(e), p.bark ? (way + (e === q ? L : 0)) / 0.5 : (e === q ? L : 0) * 1.1 + seed * 0.37, x / 0.9 + seed * 0.3, p.bark ? c : f, 1);
    way += L;
  });
  const cy = shape.reduce((s, e) => s + e.y, 0) / shape.length, cz = shape.reduce((s, e) => s + e.z, 0) / shape.length, uv = (y: number, z: number) => [0.5 + (z / RAD) * 0.47, 0.5 + (y / RAD) * 0.47] as const;
  for (const s of [-1, 1]) shape.forEach((p, i) => { const q = shape[(i + 1) % shape.length], tri = [[cy, cz], s > 0 ? [p.y, p.z] : [q.y, q.z], s > 0 ? [q.y, q.z] : [p.y, p.z]]; for (const [y, z] of tri) b.vertex(m.end, v3((s * len) / 2, y, z), v3(s, 0, 0), ...uv(y, z), shade(FRESH, seed + 3, 0.05)); });
}
/** Baustoff, der hinter der Schnittebene (Welt-X des Gebäudes > `cut`) nicht gezeichnet wird: So wächst der Schnitt ohne Sprünge durch den Stamm. */
function sawnAt(mat: THREE.Material): { mat: THREE.Material; at: { value: number } } {
  const c = mat.clone(), at = { value: 99 };
  c.onBeforeCompile = (s) => {
    s.uniforms.uCut = at;
    s.vertexShader = `varying float vAlong;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong = position.x;')}`;
    s.fragmentShader = `uniform float uCut;\nvarying float vAlong;\n${s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vAlong > uCut) discard;')}`;
  };
  c.customProgramCacheKey = () => 'sawnAt';
  return { mat: c, at };
}

// ── Halle und Schuppen ──────────────────────────────
function buildHall(h: Hof) {
  const { M, t } = h, { b, m } = M, q = HALL, wood = (s: number) => shade(BEAM, 9810 + s, 0.09), W = WING, base = 0.6;
  // Rückwand über die ganze Breite: Bruchsteinsockel, darüber Fachwerk
  onFace(b, { x0: -W.x, x1: W.x, z0: W.z0, z1: W.z1 }, 'back', 0, (w) => { wall(M, w, base, [], 9811); b.slab(m.stone, -w / 2 - 0.04, w / 2 + 0.04, base, base + 0.09, -0.28, 0.05, pick(QUOIN, 9812), { bev: 0.03 }); });
  onFace(b, q, 'back', base + 0.08, (w) => timberWall(M, w, EAVE - base - 0.08, [{ x: 0, y: 1.25, w: 0.8, h: 0.9, shutters: true }], 9813));
  for (const s of [-1, 1]) {
    const y = (x: number) => lerp(W.y0, W.y1, (x - q.x1) / (W.x - q.x1)), mid = (q.x1 + W.x) / 2, w = W.x - q.x1;
    b.within(frame(v3(s * mid, base + 0.08, W.z0), Math.PI), () => timberWall(M, w, W.y1 - base - 0.08, [], 9820 + s, { field: 1.3, mid: 0.7 }));
    b.within(frame(v3(s * mid, W.y1, W.z0), Math.PI), () => b.tri(m.plaster, v3(-w / 2, 0, 0), v3(w / 2, 0, 0), v3((s * w) / 2, W.y0 - W.y1, 0), new THREE.Color(0xf2e6cc), 2.4));
    onFace(b, { x0: -W.x, x1: W.x, z0: W.z0, z1: W.z1 }, s < 0 ? 'left' : 'right', 0, (d) => { wall(M, d, base, [], 9823 + s); b.slab(m.stone, -d / 2 - 0.04, d / 2 + 0.04, base, base + 0.09, -0.28, 0.05, pick(QUOIN, 9824 + s), { bev: 0.03 }); b.within(frame(v3(0, base + 0.08, 0)), () => timberWall(M, d, W.y1 - base - 0.08, [], 9825 + s, { field: 1.0, mid: 0.7 })); });
    // innen: warme Bretter, damit man hineinsieht
    const Zi = W.z0 + 0.12, Xi = s * (W.x - 0.1), dark = shade(OAK, 9828 + s), ink = (e: V[]) => b.quad(m.wood, ...(s < 0 ? e : [e[1], e[0], e[3], e[2]]) as [V, V, V, V], dark, 0.9, [0, 0], [0.72, 0.5]);
    ink([v3(Xi, 0, W.z1), v3(Xi, 0, Zi), v3(Xi, W.y1, Zi), v3(Xi, W.y1, W.z1)]); ink([v3(Xi, 0, Zi), v3(s * q.x1, 0, Zi), v3(s * q.x1, W.y0, Zi), v3(Xi, W.y1, Zi)]); ink([v3(s * q.x1, 0, Zi), v3(0, 0, Zi), v3(0, EAVE + 0.1, Zi), v3(s * q.x1, EAVE + 0.1, Zi)]); ink([v3(s * q.x1, EAVE, Zi), v3(0, EAVE, Zi), v3(0, EAVE + RISE, Zi), v3(s * q.x1, EAVE + 0.02, Zi)]);
    // Pultdach: fällt nach außen
    const slope = Math.atan2(W.y0 - W.y1, w), run = w / Math.cos(slope) + 0.42, D = W.z1 - W.z0 + 0.7, X = W.x + 0.42 * Math.cos(slope), Yb = W.y1 - 0.42 * Math.sin(slope) + 0.1;
    const f = new THREE.Matrix4().makeBasis(v3(0, 0, -s), v3(-s * Math.cos(slope), Math.sin(slope), 0), v3(s * Math.sin(slope), Math.cos(slope), 0)); f.setPosition(v3(s * X, Yb, (W.z0 + W.z1) / 2 + 0.05));
    b.within(f, () => { tiles(M, D, run, 9830 + s * 40, { tones: SHINGLE, mat: m.wood, w: 0.2, e: 0.3 }); b.quad(m.wood, v3(D / 2, 0, -0.07), v3(-D / 2, 0, -0.07), v3(-D / 2, run, -0.07), v3(D / 2, run, -0.07), shade(OAK, 9833 + s), 0.9, [0, 0], [0.75, 0.6]); for (const e of [-1, 1]) b.beam(m.wood, v3((e * D) / 2, -0.04, -0.05), v3((e * D) / 2, run, -0.05), 0.07, 0.22, shade(WHITE, 9834 + e, 0.04), { up: v3(0, 0, 1), bevel: 0 }); });
    // Front des Schuppens
    for (const [i, x] of [W.x - 0.12, mid].entries()) { const H = y(x); b.block(m.wood, s * x, H / 2, W.z1 - 0.1, 0.19, H, 0.19, wood(i + s), 'y', 0.12); b.block(m.stone, s * x, 0.08, W.z1 - 0.1, 0.36, 0.18, 0.36, pick(QUOIN, 9836 + i + s), 'y', 0.1); }
    b.beam(m.wood, v3(s * (W.x + 0.05), W.y1 - 0.04, W.z1 - 0.1), v3(s * q.x1, W.y0 - 0.04, W.z1 - 0.1), 0.2, 0.2, wood(8 + s), { bevel: 0.1 });
    // Hallenständer, Rähm, Kopfbänder
    for (const [i, z] of [q.z1, -1.0, q.z0 + 0.12].entries()) { b.block(m.wood, s * q.x1, EAVE / 2, z, 0.24, EAVE, 0.24, wood(12 + i * 2 + s), 'y', 0.12); b.block(m.stone, s * q.x1, 0.1, z, 0.44, 0.22, 0.44, pick(QUOIN, 9840 + i + s), 'y', 0.1); }
    b.beam(m.wood, v3(s * q.x1, EAVE, q.z0), v3(s * q.x1, EAVE, ROOF_Z - 0.1), 0.22, 0.24, wood(20 + s), { bevel: 0.08 });
    if (!b.far) { b.beam(m.wood, v3(s * q.x1, EAVE - 0.75, q.z1), v3(s * (q.x1 - 0.72), EAVE - 0.05, q.z1), 0.13, 0.15, wood(22 + s), { bevel: 0.1 }); b.beam(m.wood, v3(s * q.x1, EAVE - 0.6, q.z1), v3(s * q.x1, EAVE - 0.08, q.z1 + 0.5), 0.12, 0.13, wood(24 + s), { bevel: 0.1 }); }
  }
  // offener Dachstuhl im Giebel: Spannbalken, Kehlbalken, Hängesäule, Streben
  const H = RISE, at = (yy: number) => q.x1 * (1 - yy / H);
  for (const [i, z] of (b.far ? [q.z1] : [q.z1, -1.0]).entries()) b.within(frame(v3(0, EAVE, z)), () => {
    b.beam(m.wood, v3(-q.x1 - 0.1, 0.05, 0), v3(q.x1 + 0.1, 0.05, 0), 0.22, 0.24, wood(30 + i), { bevel: 0.08 });
    for (const s of [-1, 1]) { b.beam(m.wood, v3(s * q.x1, 0.1, 0), v3(0, H - 0.02, 0), 0.17, 0.2, wood(32 + s + i), { bevel: 0.08 }); b.beam(m.wood, v3(0, 0.35, 0), v3(s * at(1.05), 1.0, 0), 0.12, 0.13, wood(35 + s + i), { bevel: 0.1 }); }
    b.beam(m.wood, v3(0, 0.1, 0), v3(0, H - 0.1, 0), 0.17, 0.17, wood(38 + i), { up: v3(0, 0, 1), bevel: 0.1 }); b.beam(m.wood, v3(-at(1.15), 1.15, 0), v3(at(1.15), 1.15, 0), 0.14, 0.15, wood(39 + i), { bevel: 0.1 });
  });
  b.within(frame(v3(0, EAVE, q.z0), Math.PI), () => timberGable(M, q.x1, H, 9843));
  b.within(frame(v3(0, 0, (q.z0 + ROOF_Z) / 2 - 0.15), Math.PI / 2), () => gableRoof(M, { L: (ROOF_Z - q.z0) / 2 + 0.2, d: q.x1, y: EAVE + 0.12, rise: H, over: 0.42, seed: 9845, tones: SHINGLE, mat: m.wood, w: 0.2, e: 0.3, boards: [-1, 1] }));
  // Zunftwappen am Giebel, Richtbaum mit Bändern auf dem First
  b.within(frame(v3(0, EAVE + 0.72, q.z1 + 0.12)), () => treeShield(M, 0.62, 0x2f6b4f, 9846));
  fir(t, v3(0, EAVE + H + 0.24, ROOF_Z - 0.25), b.far ? 1.28 : 1.05, 0.34, 9847);
  if (!b.far) for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 0.28 + (i / 9) * 0.55, r = 0.36 * (1.1 - y), c = new THREE.Color([RED, 0xffffff, GOLD, 0x3d78b0][i % 4]), p = v3(Math.sin(a) * r, EAVE + H + 0.24 + y, ROOF_Z - 0.25 + Math.cos(a) * r), o = v3(Math.sin(a), 0, Math.cos(a)); for (const f of [0, 1]) { const w = v3(o.z, 0, -o.x).multiplyScalar(0.022), e = p.clone().addScaledVector(o, 0.05).add(v3(0, -0.26, 0)), u = [p.clone().sub(w), p.clone().add(w), e.clone().add(w), e.clone().sub(w)]; b.quad(m.plaster, ...(f ? u : [u[1], u[0], u[3], u[2]]) as [V, V, V, V], c); } }
}
/** Holzschuppen links mit schräger Rollbahn, Balkenlager rechts. */
function buildSheds(h: Hof) {
  const { M, t } = h, { b, m } = M, c = (s: number) => shade(OAK, 9850 + s, 0.08);
  for (const s of [-1, 1]) {
    // Rollbahn: fällt leicht zum Schlitten hin
    const x = LOAD + s * 0.74, y = (z: number) => rollY(z) - RAD; b.beam(m.wood, v3(x, y(-3.0) - 0.08, -3.0), v3(x, y(Z0 - 0.24) - 0.08, Z0 - 0.24), 0.15, 0.17, c(s), { bevel: 0.1 });
    for (const [i, z] of [-2.8, -1.5, -0.35, 0.85].entries()) { const H = y(z) - 0.16; b.block(m.wood, x, H / 2, z, 0.14, H, 0.14, c(4 + i + s), 'y', 0.12); if (i > 1) b.block(m.stone, x, 0.05, z, 0.3, 0.12, 0.3, pick(QUOIN, 9855 + i + s), 'y', 0.1); }
    // Rutsche ins Balkenlager
    const X = REST + s * 0.72; b.beam(m.wood, v3(X, BED - 0.07, Z0 - 0.24), v3(X, STACK_Y - 0.07, -0.35), 0.13, 0.15, c(10 + s), { bevel: 0.1 }); for (const z of [0.95, -0.15]) { const H = lerp(STACK_Y, BED, (z + 0.35) / 1.5) - 0.14; b.block(m.wood, X, H / 2, z, 0.13, H, 0.13, c(12 + z + s), 'y', 0.12); b.block(m.stone, X, 0.05, z, 0.3, 0.12, 0.3, pick(QUOIN, 9858 + z + s), 'y', 0.1); }
  }
  for (const z of [-0.35, 0.85]) b.block(m.wood, LOAD, 0.32, z, 1.5, 0.1, 0.1, c(20 + z), 'x', 0.1);
  // Balkenstapel, oben eben
  const mats = { bark: t.m.bark, end: b.far ? m.wood : t.m.end, wood: m.wood };
  for (const s of [-1, 1]) b.block(m.wood, REST + s * 0.72, 0.02, -1.75, 0.16, 0.1, 2.6, c(24 + s), 'z', 0.1);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 7; i++) if (b.far) b.block(m.wood, REST, 0.06 + (j + 0.5) * 0.33, -0.7 - i * 0.36, LEN, 0.32, 0.33, shade(FRESH, i + j * 9, 0.08), 'x', 0); else b.within(frame(v3(REST + (hash01(i + j * 9) - 0.5) * 0.08, 0.055 + (j + 0.5) * 0.332, -0.7 - i * 0.36), 0, (i + j) % 2 ? Math.PI / 2 : 0).multiply(new THREE.Matrix4().makeScale(1, 0.97, 0.97)), () => timber(b, mats, PROFILE.beam(), LEN * (0.98 + hash01(i * 3 + j) * 0.05), 9860 + i + j * 9));

  // Schwartenstapel vor und hinter der Säge
  for (const s of [-1, 1]) for (let j = 0; j < 2; j++) b.within(frame(slabAt(s, j), 0, (s * Math.PI) / 2), () => { if (b.far) b.block(m.wood, 0, 0, s * 0.22, LEN, 0.46, 0.12, shade(FRESH, j, 0.1), 'x', 0); else timber(b, mats, PROFILE.slab(s), LEN * 0.98, 9880 + j + s * 3); });
}
/** Höhe der Stamm-Mitte auf der Rollbahn, Ort der Schwarten auf dem Stapel (Lage j). */
const rollY = (z: number) => Y1 + 0.17 * clamp((Z0 - z) / 4, 0, 1.2);
const slabAt = (s: number, j: number) => v3(1.25, 0.31 + j * 0.13, Z0 + s * 0.86);

/** Bett des Schlittens mit Rollen, Führung des Gatters, Lager des Wippbaums. */
function buildSaw(h: Hof) {
  const { M } = h, { b, m } = M, c = (s: number) => shade(OAK_DARK, 9900 + s, 0.08), iron = new THREE.Color(IRON_DARK);
  for (const s of [-1, 1]) { for (const e of [-1, 1]) { b.beam(m.wood, v3(e * 0.3, 0.52, Z0 + s * 0.21), v3(e * 4.75, 0.52, Z0 + s * 0.21), 0.09, 0.16, c(s + e), { bevel: 0.08 }); b.beam(m.wood, v3(e * 0.3, 0.07, Z0 + s * 0.27), v3(e * 4.75, 0.07, Z0 + s * 0.27), 0.14, 0.14, c(4 + s + e), { bevel: 0.08 }); } }
  for (const [i, x] of [-4.6, -3.45, -2.1, -0.62, 0.62, 2.1, 3.45, 4.6].entries()) {
    for (const s of [-1, 1]) b.block(m.wood, x, 0.28, Z0 + s * 0.23, 0.13, 0.5, 0.12, c(10 + i + s), 'y', 0.1);
    if (!b.far) b.within(frame(v3(x, 0.46, Z0), 0, Math.PI / 2), () => b.lathe(m.iron, [[0.001, -0.15], [0.055, -0.15], [0.055, 0.15], [0.001, 0.15]], 9, () => new THREE.Color(IRON)));
  }
  // Führungsständer mit Holm
  for (const s of [-1, 1]) { const z = Z0 + s * 0.62; b.block(m.wood, 0, 1.4, z, 0.22, 2.8, 0.17, c(30 + s), 'y', 0.1); b.block(m.stone, 0, 0.07, z, 0.5, 0.2, 0.34, pick(QUOIN, 9905 + s), 'y', 0.1); for (const e of [-1, 1]) b.beam(m.wood, v3(e * 0.62, 0.05, z + s * 0.06), v3(0, 1.15, z + s * 0.02), 0.11, 0.11, c(33 + s + e), { bevel: 0.1 }); if (!b.far) for (const y of [0.7, 1.9, 2.55]) b.block(m.iron, 0, y, z, 0.24, 0.06, 0.19, iron, 'y', 0); }
  b.block(m.wood, 0, 2.78, Z0 + 0.62, 0.6, 0.12, 0.14, c(38), 'x', 0.1);
  for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.12, 2.76, Z0 - 0.7), v3(s * 0.12, 2.76, Z0 + 0.7), 0.09, 0.13, c(39 + s), { bevel: 0.08 });
  // Lager des Wippbaums am Spannbalken
  for (const s of [-1, 1]) b.block(m.wood, s * 0.17, EAVE - 0.28, ROCK.z, 0.12, 0.66, 0.2, c(42 + s), 'y', 0.1);
  // Böcke von Tretrad und Kurbel
  for (const z of [WHEEL.z - WW / 2 - 0.22, CRANK.z + 0.24]) { for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.62, 0.1, z), v3(s * 0.1, WHEEL.y - 0.08, z), 0.16, 0.17, c(50 + s + z), { bevel: 0.1 }); b.block(m.wood, 0, 0.12, z, 1.6, 0.17, 0.2, c(53 + z), 'x', 0.1); b.block(m.iron, 0, WHEEL.y, z, 0.32, 0.26, 0.2, iron, 'y', 0.15); b.block(m.iron, 0, PINION.y, z, 0.24, 0.2, 0.18, iron, 'y', 0.15); }
  if (!b.far) b.block(m.wood, 0, 0.78, CRANK.z + 0.24, 0.95, 0.12, 0.12, c(56), 'x', 0.1);
}
function buildYard(h: Hof) {
  const { M, t, a } = h, { b, m } = M;
  paving(b, a.m, HALL.x0 - 0.05, HALL.x1 + 0.05, HALL.z0 + 0.15, 0.45, 0.58, 0.09, 9910); kerbs(h, HALL.x0 - 0.12, HALL.x1 + 0.12, 0.45, 0.45, 0.12, 9911, 'f');
  for (const s of [-1, 1]) paving(b, a.m, s < 0 ? -WING.x + 0.1 : HALL.x1 + 0.15, s < 0 ? HALL.x0 - 0.15 : WING.x - 0.1, WING.z0 + 0.15, WING.z1, 0.62, 0.05, 9913 + s);
  // Zimmerplatz: Balken auf Böcken, halb behauen, Äxte, Späne
  const Z = 3.75;
  for (const x of [-2.45, -0.75]) { for (const s of [-1, 1]) for (const e of [-1, 1]) b.beam(m.wood, v3(x + e * 0.13, 0, Z + s * 0.34), v3(x + e * 0.03, 0.56, Z + s * 0.12), 0.08, 0.08, shade(OAK, 9920 + x + s + e), { bevel: 0.1 }); b.block(m.wood, x, 0.58, Z, 0.15, 0.13, 0.78, shade(OAK_DARK, 9925 + x), 'z', 0.1); }
  const X0 = -3.0, Xm = -1.35, X1 = -0.2, y = 0.645;
  t.log(v3(Xm, y + 0.17, Z), v3(X0, y + 0.17, Z), 0.175, 0.165, { tint: bark(9926), seed: 9926, seg: 12, bend: 0, caps: [false, true] });
  b.block(m.wood, (Xm + X1) / 2, y + 0.155, Z, X1 - Xm, 0.29, 0.29, shade(FRESH, 9927), 'x', 0.03);
  if (!b.far) for (let i = 0; i < 5; i++) b.within(frame(v3(Xm - 0.03 - i * 0.05, y + 0.3 - i * 0.01, Z), 0, 0, 0.5), () => b.block(m.wood, 0, 0, 0, 0.1, 0.02, 0.2, shade(FRESH, 9930 + i, 0.1), 'x', 0));
  shavings(t, v3(-1.2, 0, Z + 0.1), 0.95, 90, 9935, 0.25);
  tool(b, a.m, frame(v3(-0.95, y + 0.36, Z + 0.02), 0.5, 0, 2.5), 'axe', 0.72, 9936);
  tool(b, a.m, frame(v3(HALL.x0 - 0.02, 1.95, HALL.z1 + 0.15), 0, 0, 0), 'saw', 0.95, 9937); tool(b, a.m, frame(v3(HALL.x1 + 0.02, 1.95, HALL.z1 + 0.15)), 'axe', 0.8, 9938);
  // Bretterstapel, Nagelfass, Sägemehl unter dem Gatter
  boardStack(t, h.x, v3(3.35, 0, 3.0), 0.42, 1.9, 3, 5, 9940);
  barrel(b, m.parts, v3(1.5, 0, 4.05), 0.62, 9945); if (!b.far) for (let i = 0; i < 40; i++) { const q = hash01(i) * TAU, r = Math.sqrt(hash01(i + 50)) * 0.17; b.beam(m.iron, v3(1.5 + Math.sin(q) * r, 0.6, 4.05 + Math.cos(q) * r), v3(1.5 + Math.sin(q) * r * 1.4, 0.71 + hash01(i + 9) * 0.04, 4.05 + Math.cos(q) * r * 1.4), 0.014, 0.014, new THREE.Color(IRONWORK), { bevel: 0 }); }
  sawdust(t, v3(0.05, 0, Z0), 0.42, 0.2, 9948); sawdust(t, v3(0.5, 0, Z0 + 0.36), 0.3, 0.09, 9949);
}

// ── Bewegte Teile ───────────────────────────────────
/** Breites Tretrad mit Kammrad, Achse Z. */
const treadWheel = (h: Hof) => {
  const { b, m } = h.M, n = b.far ? 12 : 24, P3 = (a: number, r: number, z: number) => v3(Math.sin(a) * r, Math.cos(a) * r, z), c = (s: number) => shade(OAK, 9950 + s, 0.09);
  for (const s of [-1, 1]) { for (let i = 0; i < n; i++) b.beam(m.wood, P3((i / n) * TAU, WR, (s * WW) / 2), P3(((i + 1) / n) * TAU, WR, (s * WW) / 2), 0.07, 0.17, c(i + s), { up: P3(((i + 0.5) / n) * TAU, 1, 0), bevel: 0.08, ends: false }); for (const e of [-1, 1]) for (const d of [0, 1]) b.beam(m.wood, d ? v3(-WR * 0.98, e * 0.16, (s * WW) / 2) : v3(e * 0.16, -WR * 0.98, (s * WW) / 2), d ? v3(WR * 0.98, e * 0.16, (s * WW) / 2) : v3(e * 0.16, WR * 0.98, (s * WW) / 2), 0.06, 0.1, c(40 + e + d * 3), { up: v3(0, 0, 1), bevel: 0.1 }); }
  const N = b.far ? n : 40; for (let i = 0; i < N; i++) { const a = (i / N) * TAU; b.beam(m.wood, P3(a, WR + 0.03, -WW / 2), P3(a, WR + 0.03, WW / 2), ((WR * TAU) / N) * 0.93, 0.035, c(i + 60), { up: P3(a, 1, 0), bevel: 0.05 }); if (!b.far && i % 2 === 0) b.beam(m.wood, P3(a, WR - 0.0, -WW / 2 + 0.04), P3(a, WR - 0.0, WW / 2 - 0.04), 0.045, 0.045, c(i + 110), { up: P3(a, 1, 0), bevel: 0.1 }); }
  b.beam(m.wood, v3(0, 0, -WW / 2 - 0.3), v3(0, 0, CRANK.z + 0.3 - WHEEL.z), 0.22, 0.22, shade(OAK_DARK, 9955), { bevel: 0.28 });
  b.within(frame(v3(0, 0, GEAR.z - WHEEL.z), 0, Math.PI / 2), () => gear(b, m.wood, GEAR.r, 0.13, 42, shade(OAK_LIGHT, 9956)));
};
/** Ritzel mit Kurbel, Achse Z. */
const pinion = (h: Hof) => {
  const { b, m } = h.M, iron = new THREE.Color(IRON);
  b.within(frame(v3(0, 0, GEAR.z - CRANK.z), 0, Math.PI / 2), () => gear(b, m.wood, PINION.r - 0.02, 0.2, 10, shade(OAK_LIGHT, 9957)));
  b.block(m.iron, 0, 0, (GEAR.z - CRANK.z) / 2 + 0.05, 0.09, 0.09, 0.5, iron, 'z', 0.25);
  b.block(m.iron, 0, CRANK.r / 2, -0.05, 0.11, CRANK.r + 0.12, 0.06, iron, 'y', 0.1); b.block(m.iron, 0, CRANK.r, 0.01, 0.07, 0.07, 0.16, iron, 'z', 0.25); b.block(m.iron, 0, 0, 0.18, 0.08, 0.08, 0.34, iron, 'z', 0.25); b.block(m.iron, 0, CRANK.r / 2, 0.07, 0.11, CRANK.r + 0.12, 0.05, iron, 'y', 0.1);
};
const ROD = ROCK.y - PINION.y;
const rod = (h: Hof) => { const { b, m } = h.M, iron = new THREE.Color(IRON_DARK); b.beam(m.wood, v3(0, 0.05, 0), v3(0, ROD, 0), 0.09, 0.07, shade(OAK_LIGHT, 9958), { up: v3(0, 0, 1), bevel: 0.15 }); for (const y of [0, ROD]) b.block(m.iron, 0, y, 0, 0.14, 0.2, 0.09, iron, 'y', 0.2); };
const rocker = (h: Hof) => {
  const { b, m } = h.M, iron = new THREE.Color(IRON_DARK);
  b.beam(m.wood, v3(0, 0, BACK - 0.12), v3(0, 0, FORE + 0.12), 0.17, 0.2, shade(OAK, 9959), { bevel: 0.12 }); b.block(m.iron, 0, 0, 0, 0.5, 0.08, 0.08, iron, 'x', 0.25);
  if (!b.far) for (const z of [BACK, 0, FORE]) b.block(m.iron, 0, 0, z, 0.19, 0.22, 0.12, iron, 'y', 0.05);
};
/** Sägegatter: Rahmen mit zwei Blättern, Ursprung in Höhe des Betts. */
const gate = (h: Hof) => {
  const { b, m } = h.M, c = (s: number) => shade(OAK_LIGHT, 9960 + s, 0.06), y0 = -0.5, y1 = 1.42, steel = new THREE.Color(0xdfe6ec);
  for (const s of [-1, 1]) b.block(m.wood, 0, (y0 + y1) / 2, s * 0.46, 0.12, y1 - y0, 0.1, c(s), 'y', 0.1);
  for (const [i, y] of [y0 + 0.06, y1 - 0.06].entries()) b.block(m.wood, 0, y, 0, 0.14, 0.13, 1.02, c(4 + i), 'z', 0.1);
  for (const s of [-1, 1]) {
    b.slab(m.iron, -0.07, 0.08, y0 + 0.1, y1 - 0.1, s * HALF - 0.008, s * HALF + 0.008, steel, { bev: 0 });
    for (const y of [y0 + 0.1, y1 - 0.12]) b.block(m.iron, 0, y, s * HALF, 0.17, 0.12, 0.06, new THREE.Color(IRON_DARK), 'y', 0.1);
    if (!b.far) { const n = 24, H = y1 - y0 - 0.3; for (let i = 0; i < n; i++) { const y = y0 + 0.15 + (i / n) * H, e = H / n; for (const f of [1, -1]) { const p = [v3(-0.07, y, s * HALF + f * 0.008), v3(-0.07, y + e, s * HALF + f * 0.008), v3(-0.115, y + e * 0.2, s * HALF + f * 0.008)]; b.tri(m.iron, p[0], p[f > 0 ? 1 : 2], p[f > 0 ? 2 : 1], steel); } } }
  }
  // Zugstange zum Wippbaum
  b.beam(m.wood, v3(0, y1, 0), v3(0, ROCK.y - BED - 0.05, 0), 0.08, 0.08, c(9), { up: v3(0, 0, 1), bevel: 0.15 }); b.block(m.iron, 0, ROCK.y - BED, 0, 0.21, 0.16, 0.07, new THREE.Color(IRON_DARK), 'y', 0.2);
};
/** Schlitten: schmaler Balken, der zwischen den Blättern hindurchpasst, mit zwei Auflagern. */
const sledge = (h: Hof) => {
  const { b, m } = h.M, c = (s: number) => shade(OAK_LIGHT, 9970 + s, 0.07);
  b.block(m.wood, 0, 0.6, 0, LEN + 0.9, 0.16, 0.2, c(1), 'x', 0.08); if (!b.far) b.block(m.iron, 0, 0.512, 0, LEN + 0.7, 0.025, 0.12, new THREE.Color(IRON_DARK), 'x', 0);
  for (const s of [-1, 1]) { b.block(m.wood, s * 0.82, 0.77, 0, 0.17, 0.18, 0.24, c(3 + s), 'z', 0.08); if (!b.far) for (const e of [-1, 1]) b.beam(m.iron, v3(s * 0.82, 0.84, e * 0.09), v3(s * 0.82, 0.9, e * 0.11), 0.05, 0.03, new THREE.Color(IRON), { w1: 0.012, h1: 0.012, bevel: 0 }); }
};
const WINCH = v3(-0.95, 0.44, Z0 + 0.42), WIND = 0.13;
/** Handrad, das den Schlitten vorschiebt, Achse Z. */
const winch = (h: Hof) => {
  const { b, m } = h.M, r = 0.36, c = (s: number) => shade(OAK_LIGHT, 9980 + s, 0.07);
  b.block(m.iron, 0, 0, -0.18, 0.07, 0.07, 0.5, new THREE.Color(IRON), 'z', 0.25);
  for (let i = 0; i < 12; i++) { const p = (k: number) => v3(Math.sin((k / 12) * TAU) * r, Math.cos((k / 12) * TAU) * r, 0); b.beam(m.wood, p(i), p(i + 1), 0.06, 0.07, c(i), { up: v3(0, 0, 1), bevel: 0.1, ends: false }); }
  for (let k = 0; k < 6; k++) b.beam(m.wood, v3(0, 0, 0), v3(Math.sin((k / 6) * TAU) * (r + 0.13), Math.cos((k / 6) * TAU) * (r + 0.13), 0), 0.045, 0.045, c(20 + k), { up: v3(0, 0, 1), bevel: 0.2 });
};

const TORCHES = [v3(2.75, 0, 2.15), v3(-4.55, 0, 2.05)];

const spec = (kit: BauKit): AntikYard => ({
  key: 'zimmerei', distance: 62,
  fires: TORCHES.map(torchFlame),
  moving: [
    { name: 'tretrad', at: WHEEL, build: (t, a) => treadWheel(hofOf(kit, t, a)), move: (o, t) => { o.rotation.z = turn(t) * RATIO; } },
    { name: 'kurbel', at: v3(0, PINION.y, CRANK.z), build: (t, a) => pinion(hofOf(kit, t, a)), move: (o, t) => { o.rotation.z = -turn(t); } },
    { name: 'stange', at: v3(0, PINION.y, CRANK.z), build: (t, a) => rod(hofOf(kit, t, a)), move: (o, t) => { const q = turn(t), x = Math.sin(q) * CRANK.r; o.position.set(x, Math.cos(q) * CRANK.r, 0); o.rotation.z = Math.asin(x / ROD); } },
    { name: 'wippbaum', at: ROCK, build: (t, a) => rocker(hofOf(kit, t, a)), move: (o, t) => { o.rotation.x = rock(t); } },
    { name: 'gatter', at: v3(0, BED, Z0), build: (t, a) => gate(hofOf(kit, t, a)), move: (o, t) => { o.position.y = -lift(t); } },
    { name: 'schlitten', at: v3(0, 0, Z0), build: (t, a) => a.b.within(frame(v3(LOAD, 0, 0)), () => sledge(hofOf(kit, t, a))), move: (o, t) => { o.position.x = sled(t) - LOAD; } },
    { name: 'vorschub', at: WINCH, build: (t, a) => winch(hofOf(kit, t, a)), move: (o, t) => { o.rotation.z = -(sled(t) - LOAD) / WIND; } },
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a), { b } = a, { m } = h.M;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xe8c284), 0.6 * Math.max(spot(x, z, 0.2, Z0, 1.6), spot(x, z, -1.3, 3.75, 1.4))); return 0.95; }, 0.95);
    buildHall(h); buildSheds(h); buildSaw(h); buildYard(h);
    b.block(m.wood, WINCH.x, 0.21, Z0 + 0.3, 0.16, 0.42, 0.1, shade(OAK_DARK, 9990), 'y', 0.1);
    TORCHES.forEach((p, i) => torchPost(h, p, 9992 + i));
    dressYard(t, R, rim, 46, 70, (x, z) => Math.hypot(x, z) < R - 0.3 && (Math.abs(x) > 4.75 || z > 2.5) && !(z > 3 && Math.abs(x + 1.6) < 1.7) && !(Math.abs(x - 0.6) < 0.8) && Math.hypot(x - 3.35, z - 3.0) > 1.35 && Math.hypot(x + 3.7, z - 3) > 0.8);
  },
});

export const zimmereiModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const ZIMMEREI_WORK: WorkSpot[] = [
  { at: [-0.95, 2.6], face: Math.PI, job: 'dreht das Handrad und schiebt den Stamm ins Gatter', path: [[0.35, 5.1], [0.35, 3.15], [-0.4, 2.75], [-0.95, 2.6]] },
  { at: [-3.3, 2.35], face: Math.PI, job: 'rollt den nächsten Stamm auf den Schlitten', path: [[-4.0, 3.5], [-3.3, 2.35]] },
];

/** Stamm, Schwarten, Balken und Späne. */
function work(g: THREE.Group, kit: BauKit, anims: Anim[]) {
  const u: UrzeitMaterials = urzeitMaterials(kit, false), m = { bark: u.bark, end: u.end, wood: u.wood }, cutBark = sawnAt(u.bark), cutEnd = sawnAt(u.end), cutWood = sawnAt(u.wood), sawn = { bark: cutBark.mat, end: cutEnd.mat, wood: cutWood.mat };
  const make = (mats: typeof m, shape: Edge[], seed: number) => piece(g, (b) => timber(b, mats, shape, LEN, seed));
  const queue = [0, 1, 2].map((i) => make(m, PROFILE.round(), 9700 + i)), whole = make(sawn, PROFILE.round(), 9703), flat = make(m, PROFILE.flats(), 9704), half = make(sawn, PROFILE.flats(), 9704), square = make(m, PROFILE.beam(), 9705);
  const slabs = [0, 1].map((k) => [-1, 1].map((s) => make(m, PROFILE.slab(s), 9706 + k * 2 + s)));
  const SPOTS = [Z0, -0.55, -1.2, -1.85, -2.5];
  const step = (time: number) => {
    const c = cycle(time, T), x = sled(time), roll = smoothstep(c, 0.1, 2.1), cutAt = clamp(-x, -LEN / 2, LEN / 2) + 0.001;
    // Warteschlange: rollt weiter, der hinterste kommt aus dem dunklen Schuppen
    queue.forEach((o, i) => { const z = lerp(SPOTS[i + 2] , SPOTS[i + 1], roll); o.visible = true; o.position.set(LOAD, rollY(z), z); o.rotation.x = z / RAD + i; });
    const first = c < 2.3, z = first ? lerp(SPOTS[1], Z0, roll) : Z0, tilt = smoothstep(c, 26.4, 28.2);
    whole.visible = c < 22; whole.position.set(x, first ? rollY(z) : Y1, z); whole.rotation.x = (z - Z0) / RAD; for (const q of [cutBark, cutEnd, cutWood]) q.at.value = c > 5.5 && c < 45 ? cutAt : 99;
    // nach dem ersten Schnitt zwei Flächen; auf dem Rückweg wird der Stamm gewendet und liegt dann flach
    const y = lerp(Y1, Y2, tilt) + Math.sin(tilt * Math.PI) * 0.1;
    flat.visible = c > 5.5 && c < 28.6; flat.position.set(x, y, Z0); flat.rotation.x = (tilt * Math.PI) / 2;
    half.visible = c >= 28.6 && c < 45; half.position.set(x, Y2, Z0); half.rotation.x = Math.PI / 2;
    // fertiger Balken: fährt nach rechts, rutscht ins Lager, hinten im Dunkeln sinkt er in den Stapel
    const out = smoothstep(c, 47.9, 52.5), bz = lerp(Z0, -2.8, out), by = c < 47.9 ? Y2 : lerp(BED, STACK_Y, smoothstep(-bz, -Z0 + 0.1, 0.35)) + HALF;
    square.visible = c >= 28.6 && c < 56; square.position.set(x > REST - 0.01 || c > 47.9 ? REST : x, by - 0.36 * smoothstep(c, 53, 55.8), bz);
    // Schwarten: bleiben neben dem Holz, bis der Schnitt durch ist, kippen dann auf den Stapel
    slabs.forEach((pair, k) => pair.forEach((o, i) => {
      const s = i ? 1 : -1, t0 = k ? 44.0 : 21.0, from = k ? 28.6 : 5.5, age = c - t0, held = c >= from && age < 0, f = clamp(age / 0.9, 0, 1), q = f * f, to = slabAt(s, 2);
      const lying = age >= 0 ? age : age + T, sink = smoothstep(lying, 6, 20) * 0.13;
      o.visible = held || age >= 0 || lying < 24;
      if (held) { o.position.set(x, k ? Y2 : Y1, Z0 + s * 0.012); o.rotation.x = 0; }
      else { const w = age >= 0 ? q : 1, y0 = k ? Y2 : Y1; o.position.set(lerp(OUT1 + 0.1, to.x, w), lerp(y0, to.y, w) - sink, lerp(Z0 + s * 0.012, to.z, 1 - Math.pow(1 - (age >= 0 ? f : 1), 1.6))); o.rotation.x = (s * w * Math.PI) / 2; }
    }));

  };
  step(0); anims.push(step);
  // Sägemehl fällt, solange geschnitten wird
  const age = (t0: number) => (t: number) => cycle(t, T) - t0;
  for (const s of [-1, 1]) for (const t0 of [6.6, 29.6]) pour(g, anims, [v3(0.03, BED + 0.12, Z0 + s * HALF), v3(0.1, 0.5, Z0 + s * (HALF + 0.03)), v3(0.16, 0.12, Z0 + s * (HALF + 0.09))], { n: 60, size: 0.013, tones: [0xffdca0, 0xf2c484, 0xe8b878], time: 0.55, during: 14, width: 0.12, seed: 9720 + s + t0, age: age(t0) });
}

/** Zimmerei fürs Spiel. */
export function buildZimmerei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  work(g, kit, anims);
  return g;
}
