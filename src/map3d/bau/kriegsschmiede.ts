// Kriegsschmiede (Epoche 4, k_smithy): das Haus ist ein riesiger korinthischer Helm aus Bronze mit rot-weiß-blauem Helmbusch; in Augen und Mund
// glüht das Schmiedefeuer. Unter den Wangenklappen dreht sich ein Tisch mit vier Schilden heraus: glühende Scheiben kommen aus dem Feuer,
// rechts treibt der Rammbock sie in drei Schlägen rund, vorn löscht Wasser sie zischend ab, links drückt der Stempel das Zeichen auf,
// dann gehen sie zurück ins Haus. Alles in Metern (Platz 5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { AntikBin, antikMaterials, BLUE, BRONZE, GOLD, IVORY, marble, OAK, palmette, RED, type AntikMaterials } from './antike';
import { antikModel, buildAntikYard, drainChannel, drainWater, paving, type Antik, type AntikYard } from './antikhof';
import { addSoftSmoke } from './effekte';
import { anvil, aspis, domeAt, embers, emblem, HEARTH, hotMetal, IRON, IRON_DARK, piece, sparks, steam, STEEL, sword, xiphos, blade, type Emblem, stack } from './esse';
import { cycle, streamMaterial, ribbon, track, waterMaterial } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones, gear } from './kultur';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, yard } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

const R = 4.9;
const rim = (a: number) => 4.6 + 0.12 * Math.sin(a * 3 + 0.8) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 2801) - 0.5) * 0.4;
/** Helm: Mitte, halbe Breite und Tiefe, Unterkante, Höhe. */
const C = v3(0, 0, -1.35), RX = 2.0, RZ = 2.3, BASE = 1.22, H = 3.4;
/** Drehtisch: Mitte, Radius, Höhe, Bahn der Schilde, Schildradius. */
const T = v3(0, 0, 1.35), TR = 1.56, TY = 0.72, ORBIT = 1.05, SR = 0.43;
const STEP = 5, DWELL = 3.8, HITS = [0.75, 1.75, 2.75], POUR = 0.4, STAMP = 1.3;
/** Fuß des Schlots. */
const FLUE = v3(1.42, 0, -3.72);
const PIPE = v3(0, 1.72, T.z + ORBIT), OUT = [v3(0.62, 0.15, 3.12), v3(0.85, 0.11, 3.5), v3(1.2, 0.09, 3.85)];

// ── Helm ────────────────────────────────────────────

/** Öffnung im Gesicht: halbe Breite (Anteil von RX) je Höhe 0…1; unten der Mundspalt, oben die Augen. */
const FACE: Array<[number, number]> = [[0, 0.31], [0.16, 0.25], [0.34, 0.21], [0.395, 0.26], [0.42, 0.52], [0.45, 0.66], [0.49, 0.7], [0.53, 0.62], [0.565, 0.42], [0.59, 0.2], [0.6, 0]];
const faceAt = (y: number) => { for (let i = 1; i < FACE.length; i++) if (y <= FACE[i][0]) { const [a, p] = FACE[i - 1], [b, q] = FACE[i]; return lerp(p, q, (y - a) / (b - a)); } return 0; };
/** Punkt der Helmschale, Einheit: halbe Breite 1, Höhe 1; `a` = Winkel ab vorn. */
function shell(a: number, y: number, grow = 0): V {
  const back = Math.max(0, -Math.cos(a)), front = Math.max(0, Math.cos(a)), low = Math.max(0, 1 - y / 0.3);
  const f = y < 0.5 ? 0.95 + 0.05 * Math.sin((y / 0.5) * Math.PI * 0.5) + back * low * low * 0.2 - 0.03 * front * low : Math.sqrt(Math.max(0, 1 - Math.pow((y - 0.5) / 0.5, 2.15)));
  return v3(Math.sin(a) * (f + grow), y + grow * 0.4 * Math.max(0, (y - 0.5) * 2), Math.cos(a) * (f + grow));
}
const inner = (y: number) => { const f = Math.hypot(shell(0, y).z, 0); return Math.asin(clamp(faceAt(y) / Math.max(0.2, f), 0, 1)); };

/** Korinthischer Helm; Ursprung = Mitte der Unterkante, Blick nach +Z. */
export function corinthian(b: AntikBin, m: AntikMaterials, rx: number, rz: number, h: number, crest: number[], fine: number) {
  const P = (a: number, y: number, g = 0) => { const p = shell(a, y, g); return v3(p.x * rx, p.y * h, p.z * rz); };
  const skin = new THREE.Color(b.far ? 0xf2b765 : 0xd89d52), dark = new THREE.Color(0x34241a), gold = new THREE.Color(GOLD);
  const ys = b.far ? [0, 0.2, 0.39, 0.49, 0.6, 0.76, 0.92, 1] : [...range(0, 0.36, Math.round(5 * fine)), ...range(0.36, 0.62, Math.round(14 * fine)).slice(1), ...range(0.62, 1, Math.round(12 * fine)).slice(1)], n = b.far ? 6 : Math.round(24 * fine);
  for (const s of [-1, 1]) {
    const at = (k: number, y: number) => s * lerp(inner(y), Math.PI, Math.pow(k, 0.9));
    b.grid(m.bronze, range(0, 1, n), ys, (k, y) => ({ p: P(at(k, y), y), uv: b.far ? [0.1, 0.1] : [k * 4, y * 3], c: skin, s: 0.8 + 0.24 * smoothstep(y, 0, 0.5) + (b.far ? 0 : 0.05 * (hash01(Math.round(k * 40) * 7 + Math.round(y * 60)) - 0.5)) }), { flip: s < 0 });
    if (fine >= 1) b.grid(m.marble, range(0, 1, b.far ? 3 : 10), ys.filter((_, i) => b.far || i % 2 === 0 || i === ys.length - 1), (k, y) => ({ p: P(at(k, y), y, -0.05), uv: [k, y], c: dark }), { flip: s > 0 });
    if (b.far) continue;
    // Goldwulst um Mund und Augen, Braue, Unterkante
    const r = 0.028 * rx, edge = ys.filter((y) => y <= 0.601);
    b.tube(m.gold, edge.map((y) => P(s * inner(y), y, 0.004)), [r], gold, 7);
    b.tube(m.gold, range(0, 1, 14).map((k) => P(s * lerp(0.02, 1.0, k), 0.625 + 0.05 * Math.sin(k * 2.6) - k * 0.09, 0.012)), range(0, 1, 14).map((k) => r * (1.5 - k * 1.1)), gold, 7);
    b.tube(m.gold, range(inner(0), Math.PI, 22).map((a) => P(s * a, 0.004, 0.006)), [r], gold, 7);
    b.tube(m.gold, range(0, 1, 22).map((k) => P(s * lerp(1.05, Math.PI, k), 0.3 - 0.04 * Math.sin(k * 3), 0.006)), [r * 0.7], gold, 6);
    // Spirale auf der Wange
    b.tube(m.gold, range(0, 1, 26).map((k) => { const q = k * 9, w = 0.2 * (1 - k * 0.85); return P(s * (0.92 + Math.cos(q) * w), 0.17 + Math.sin(q) * w * 0.42, 0.01); }), [r * 0.75, r * 0.6], gold, 6);
  }
  // Nasensteg
  const nose = (k: number) => P(0, lerp(0.62, 0.22, k), 0.02 + 0.03 * k), w = (k: number) => rx * (0.075 + 0.045 * k * k);
  b.grid(m.bronze, [-1, -0.4, 0.4, 1], range(0, 1, b.far ? 1 : 8), (u, k) => ({ p: nose(k).add(v3(u * w(k), 0, -Math.abs(u) * 0.05 * rx)), uv: [u, k], c: skin, s: 0.92 }), { flip: true });
  if (!b.far) for (const s of [-1, 1]) b.tube(m.gold, range(0, 1, 9).map((k) => nose(k).add(v3(s * w(k), 0, -0.05 * rx))), [0.022 * rx], gold, 6);
  if (fine >= 1) b.within(frame(P(0, 0.67, 0.02), 0, -0.32).multiply(new THREE.Matrix4().makeScale(0.62, 0.62, 0.62)), () => palmette(b, m.gold, new THREE.Matrix4(), gold, 9, true));
  // Helmbusch: Bügel und Haar
  const line = (k: number) => { const q = k * 2; const y = q < 1 ? lerp(0.78, 1, Math.sin(q * Math.PI * 0.5)) : lerp(1, 0.3, 1 - Math.cos((q - 1) * Math.PI * 0.5)); return P(q < 1 ? 0 : Math.PI, Math.min(y, 0.99999)); };
  const N = b.far ? 9 : Math.round(54 * fine), pts = range(0, 1, N).map(line), mid = v3(0, h * 0.45, 0), out = (p: V) => { const d = p.clone().sub(mid); return d.setX(0).normalize(); };
  b.tube(m.gold, pts.map((p) => p.clone().addScaledVector(out(p), 0.05 * rx)), [0.075 * rx], gold, 8);
  for (let i = 0; i < N; i++) {
    const p = pts[i], q = pts[i + 1], c = shade(crest[Math.floor((i / N) * crest.length * 2) % crest.length], i, 0.1), len = rx * (0.4 + 0.1 * Math.sin((i / N) * Math.PI)) * (1 + (b.far ? 0 : (hash01(i) - 0.5) * 0.08)), W = 0.085 * rx;
    const lo = [p, q].map((e) => e.clone().addScaledVector(out(e), 0.07 * rx)), hi = [p, q].map((e) => e.clone().addScaledVector(out(e), len).add(v3(0, 0, -0.06 * rx)));
    for (const s of [-1, 1]) { const o = v3(s * W, 0, 0), t = v3(s * W * 1.35, 0, 0), k = [lo[0].clone().add(o), lo[1].clone().add(o), hi[1].clone().add(t), hi[0].clone().add(t)]; if (s > 0) b.quad(m.clay, k[0], k[1], k[2], k[3], c, 0.5, [0, 0], [0.7, 1.05]); else b.quad(m.clay, k[1], k[0], k[3], k[2], c, 0.5, [0, 0], [0.7, 1.05]); }
    const t = v3(W * 1.35, 0, 0); b.quad(m.clay, hi[0].clone().sub(t), hi[0].clone().add(t), hi[1].clone().add(t), hi[1].clone().sub(t), c.clone().multiplyScalar(1.1), 0.5);
    if (i === 0 || i === N - 1) { const o = v3(W, 0, 0), j = i ? 1 : 0, f = [lo[j].clone().sub(o), lo[j].clone().add(o), hi[j].clone().add(t), hi[j].clone().sub(t)]; if (i) f.reverse(); b.quad(m.clay, f[0], f[1], f[2], f[3], c, 0.5); }
  }
}

function buildHouse(a: Antik) {
  const { b, m } = a, k = RZ / RX, open = 0.98;
  b.within(frame(C).multiply(new THREE.Matrix4().makeScale(1, 1, k)), () => {
    // Unterbau aus Bruchstein, vorn offen für den Drehtisch
    for (let j = 0; j < 4; j++) arcStones(b, m.marble, { r0: RX - 0.34, r1: RX + 0.1 - j * 0.015, y0: j * 0.27 - 0.03, y1: (j + 1) * 0.27 - 0.03, a0: open, a1: TAU - open }, 0.52, (s) => pick(HEARTH, s), 100 + j * 40, { outer: true, bev: 0.02 });
    arcStones(b, m.marble, { r0: RX - 0.36, r1: RX + 0.24, y0: 1.05, y1: BASE, a0: open - 0.05, a1: TAU - open + 0.05 }, 0.7, marble, 300, { outer: true, bev: 0.02 });
    b.grid(m.marble, range(0, TAU, b.far ? 12 : 40), [0.001, RX - 0.2], (q, r) => ({ p: pol(q, r, 0.05), uv: [Math.sin(q) * r, Math.cos(q) * r], c: new THREE.Color(0x4a3a30) }), { closed: true, flip: true });
  });
  b.within(frame(C.clone().setY(BASE)), () => corinthian(b, m, RX, RZ, H, [RED, IVORY, BLUE, IVORY], 1));
  // Zwei Pfeiler unter den Wangen
  for (const s of [-1, 1]) { const p = pol(s * 0.93, 1, 0), x = p.x * RX, z = C.z + p.z * RZ; b.slab(m.marble, x - 0.2, x + 0.2, 0, BASE, z - 0.2, z + 0.2, marble(310 + s), { bev: 0.02 }); }
  // Gemauerter Schlot hinten neben dem Helmbusch
  stack(b, m, FLUE, 0.4, 0.25, 3.5, 320, { soot: 0.7 });
}

/** Drehtisch-Unterbau, Ritzel-Bock, Rammbock und Stempel, Löschrohr. */
function buildTable(a: Antik) {
  const { b, m } = a, iron = new THREE.Color(IRON_DARK);
  b.within(frame(T), () => b.lathe(m.marble, [[1.2, 0], [1.2, 0.12], [1.08, 0.16], [1.02, 0.46], [1.1, 0.5], [1.1, 0.56], [0.001, 0.56]], 40, (q) => pick(HEARTH, 340 + Math.floor(q * 2.5))));
  for (const s of [-1, 1]) {
    const x = s * 2.12, X = s * ORBIT;
    b.slab(m.marble, x - 0.3, x + 0.3, -0.03, 0.34, T.z - 0.34, T.z + 0.34, marble(350 + s), { bev: 0.025 });
    b.beam(m.wood, v3(x, 0.3, T.z), v3(x, 2.75, T.z), 0.26, 0.3, shade(OAK, 352 + s), { bevel: 0.12 });
    b.beam(m.wood, v3(x + s * 0.24, 2.62, T.z), v3(X - s * 0.3, 2.62, T.z), 0.26, 0.24, shade(OAK, 355 + s), { bevel: 0.12 });
    b.beam(m.wood, v3(x - s * 0.04, 1.85, T.z), v3(X + s * 0.42, 2.52, T.z), 0.14, 0.14, shade(OAK, 358 + s), { bevel: 0.15 });
    b.beam(m.wood, v3(x, 2.62, T.z + 0.1), v3(x, 2.62, C.z + 0.55), 0.18, 0.18, shade(OAK, 361 + s), { bevel: 0.12 });
    if (!b.far) for (const y of [0.5, 1.5, 2.3]) b.slab(m.bronze, x - 0.14, x + 0.14, y, y + 0.07, T.z - 0.16, T.z + 0.16, iron, { bev: 0 });
    // Führung und Seilrolle
    for (const f of [-1, 1]) b.beam(m.bronze, v3(X + f * 0.2, 1.72, T.z), v3(X + f * 0.2, 2.5, T.z), 0.05, 0.09, iron, { bevel: 0.15 });
    b.block(m.bronze, X, 1.75, T.z, 0.5, 0.06, 0.32, iron, 'x', 0.1);
    b.within(frame(v3(X, 2.86, T.z), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, -0.06], [0.17, -0.06], [0.13, 0], [0.17, 0.06], [0.001, 0.06]], 18, () => new THREE.Color(GOLD)));
    for (const f of [-1, 1]) b.beam(m.wood, v3(X, 2.7, T.z + f * 0.11), v3(X, 2.94, T.z + f * 0.11), 0.09, 0.05, shade(OAK, 364 + f), { bevel: 0.1 });
    b.tube(m.wood, [v3(X, 3.03, T.z), v3(s * 1.3, 2.98, C.z + 1.6)], [0.022], new THREE.Color(0xe8c890), 6);
  }
  // Löschrohr aus Bronze: steigt vorn auf und biegt sich über den Tisch
  b.slab(m.marble, -0.2, 0.2, 0, 0.3, 3.14, 3.54, marble(370), { bev: 0.02 });
  b.tube(m.bronze, [v3(0, 0.28, 3.34), v3(0, 1.5, 3.34), v3(0, 1.86, 3.22), v3(0, 2.0, 2.9), v3(0, 1.98, 2.62), v3(0, 1.88, PIPE.z), v3(0, PIPE.y, PIPE.z)], [0.05], new THREE.Color(BRONZE), 10);
  b.within(frame(PIPE), () => b.lathe(m.gold, [[0.05, 0.1], [0.13, 0.0], [0.13, -0.03], [0.001, -0.03]], 16, () => new THREE.Color(GOLD)));
  drainChannel(b, m, OUT, 0.17, 380);
}

const SIGNS: Emblem[] = ['tree', 'star', 'bolt', 'lambda'];

/** Fertige Ware: Schildwand, Speerständer, Helme und Schwerter. */
function buildGoods(a: Antik) {
  const { b, m } = a;
  b.within(frame(v3(-3.72, 0, 1.0), 0.85), () => {
    for (const x of [-1.05, 1.05]) { b.beam(m.wood, v3(x, 0, 0.1), v3(x, 1.95, -0.12), 0.11, 0.11, shade(OAK, x + 400), { bevel: 0.15 }); b.beam(m.wood, v3(x, 0, -0.55), v3(x, 1.3, -0.08), 0.08, 0.08, shade(OAK, x + 404), { bevel: 0.15 }); }
    for (const y of [0.35, 1.28]) b.beam(m.wood, v3(-1.15, y, 0.05 - y * 0.1), v3(1.15, y, 0.05 - y * 0.1), 0.09, 0.09, shade(OAK, y + 410), { bevel: 0.15 });
    for (let k = 0; k < 4; k++) aspis(b, m, frame(v3(k % 2 ? 0.52 : -0.52, k < 2 ? 0.56 : 1.48, k < 2 ? 0.12 : 0.02), 0, -0.1), 0.44, [0xb8402e, 0x2f72b4, 0xe8dcc0, 0x3a3f48][k], SIGNS[k], [0xffcf62, IVORY, 0xb8402e, 0xffcf62][k], k);
  });
  b.within(frame(v3(3.75, 0, 0.9), -0.85), () => {
    for (const x of [-0.85, 0.85]) { b.beam(m.wood, v3(x, 0, 0), v3(x, 1.5, 0), 0.11, 0.11, shade(OAK, x + 420), { bevel: 0.15 }); b.slab(m.marble, x - 0.17, x + 0.17, 0, 0.12, -0.24, 0.24, marble(422 + x), { bev: 0.015 }); }
    for (const y of [0.5, 1.4]) b.beam(m.wood, v3(-0.95, y, 0), v3(0.95, y, 0), 0.09, 0.1, shade(OAK, y + 424), { bevel: 0.15 });
    for (let k = 0; k < (b.far ? 3 : 7); k++) { const x = -0.66 + k * (b.far ? 0.66 : 0.22); b.tube(m.wood, [v3(x, 0.02, 0.26), v3(x, 2.35, 0.02)], [0.022, 0.018], shade(0xc99a62, k, 0.1), 6); b.within(frame(v3(x, 2.3, 0.02), 0, Math.PI + 0.1), () => blade(b, m.bronze, 0.36, xiphos(0.05), 0.014, shade(STEEL, k, 0.05))); }
  });
  // Bank mit drei Helmen und zwei Schwertern
  b.within(frame(v3(-2.55, 0, 3.15), 0.62), () => {
    b.slab(m.wood, -0.95, 0.95, 0.5, 0.58, -0.26, 0.26, shade(OAK, 430), { bev: 0.014, under: true });
    for (const x of [-0.75, 0.75]) b.slab(m.wood, x - 0.05, x + 0.05, 0, 0.5, -0.22, 0.22, shade(OAK, 432 + x), { bev: 0.01 });
    for (let k = 0; k < 3; k++) b.within(frame(v3(-0.6 + k * 0.6, 0.58, 0), (k - 1) * -0.2), () => corinthian(b, m, 0.155, 0.19, 0.36, [[RED], [BLUE], [IVORY, RED]][k], 0.42));
  });
  anvil(b, m, frame(v3(2.55, 0, 3.05), -0.5), 0.74, 1, 440);
  if (!b.far) b.within(frame(v3(2.5, 0.775, 3.06), -0.5 + 0.3, 0, Math.PI / 2), () => sword(b, m, frame(v3(0, 0.35, 0), Math.PI / 2), 0.72, 0x7a3a26, 5));
  for (let k = 0; k < (b.far ? 3 : 9); k++) b.within(frame(v3(3.05 + (k % 3) * 0.2 - 0.2, 0.03 + Math.floor(k / 3) * 0.085, 2.35 - (k % 3) * 0.04), 0.9), () => b.slab(m.bronze, -0.34, 0.34, 0, 0.08, -0.07, 0.07, shade(IRON, k, 0.1), { bev: 0.018 }));
}

/** Höhe des Rammbocks bzw. Stempels über seiner tiefsten Lage. */
const ram = (t: number) => { const d = cycle(t, STEP); for (const h of HITS) { if (d > h - 0.14 && d <= h) return 0.62 * (1 - Math.pow((d - h + 0.14) / 0.14, 2)); if (d > h && d < h + 0.12) return 0; if (d >= h + 0.12 && d < h + 0.86) return 0.62 * smoothstep(d, h + 0.12, h + 0.8); } return 0.62; };
const stamp = (t: number) => track(cycle(t, STEP), [[0.7, 0.62], [STAMP - 0.1, 0.02], [STAMP, 0], [STAMP + 0.6, 0], [STAMP + 1.5, 0.62]]);
const turns = (t: number) => { const n = Math.floor(t / STEP); return n + smoothstep(t - n * STEP, DWELL, STEP); };
const LOW = TY + 0.05 + SR * 0.36;

const S: AntikYard = {
  key: 'kriegsschmiede-1', distance: 58,
  fires: [{ at: v3(-0.5, 0.95, C.z + 0.5), r: 0.42, h: 1.1, light: 9 }, { at: v3(0.55, 0.95, C.z + 0.3), r: 0.38, h: 1.0 }],
  flags: [{ at: v3(-3.9, 0, -1.5), top: 3.5, len: 1.2, h: 0.55, dir: -1 as const, color: RED }, { at: v3(3.9, 0, -1.5), top: 3.5, len: 1.2, h: 0.55, dir: 1 as const, color: BLUE }].map((f) => ({ ...f, len: 0.95 })),
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x6e5a4a), 0.35 * (1 - smoothstep(Math.hypot(x, z - T.z), 1.4, 2.6))); return 0.84 + 0.16 * smoothstep(Math.hypot(x / RX, (z - C.z) / RZ), 1.05, 1.4); }, 0.95);
    buildHouse(a); buildTable(a); buildGoods(a);
    // Glutbank im Haus
    a.b.within(frame(v3(0, 0, C.z + 0.4)), () => { a.b.slab(a.m.marble, -1.15, 1.15, 0, 0.86, -0.7, 0.6, pick(HEARTH, 460), { bev: 0.02 }); });
    paving(a.b, a.m, -2.9, 2.9, 2.0, 4.5, 0.6, 0.1, 340, (x, z) => Math.hypot(x, z) < 4.4 && Math.hypot(x, z - T.z) > 1.35 && !(x > 0.3 && x < 1.5 && z > 2.9) && Math.abs(x) < 1.9 && !(Math.abs(x) < 0.3 && z > 3 && z < 3.6));
    dressYard(t, R, rim, 60, 90, (x, z) => Math.hypot(x, z - T.z) > 2.4 && Math.hypot(x / RX, (z - C.z) / RZ) > 1.3 && Math.hypot(x + 2.5, z - 3.1) > 1.1 && Math.hypot(x - 2.7, z - 2.8) > 0.9 && Math.hypot(Math.abs(x) - 3.7, z - 1) > 1.2 && Math.abs(x) > 1.6);
  },
  moving: [
    {
      name: 'tisch', at: v3(T.x, TY, T.z),
      build: (_t, a) => {
        const { b, m } = a;
        b.lathe(m.wood, [[1.05, -0.16], [TR - 0.06, -0.16], [TR - 0.06, -0.03], [0.001, -0.025]], 44, (q) => shade(OAK, 500 + Math.floor(q * 2.55), 0.1));
        b.lathe(m.bronze, [[TR - 0.07, -0.13], [TR, -0.12], [TR, -0.01], [TR - 0.14, 0], [TR - 0.15, -0.03]], 44, () => new THREE.Color(IRON_DARK));
        if (!b.far) for (let k = 0; k < 56; k++) { const q = (k / 56) * TAU; b.beam(m.bronze, pol(q, TR - 0.01, -0.07), pol(q, TR + 0.06, -0.07), 0.085, 0.09, new THREE.Color(IRON), { w1: 0.05, bevel: 0 }); }
        for (let k = 0; k < 4; k++) b.within(frame(pol((k / 4) * TAU, ORBIT, 0)), () => b.lathe(m.bronze, [[SR + 0.07, -0.03], [SR + 0.07, 0.03], [SR + 0.01, 0.035], [0.001, 0.03]], 28, (_q, i) => new THREE.Color(i > 2 ? 0x59616a : IRON)));
        b.lathe(m.gold, [[0.34, -0.03], [0.34, 0.03], [0.2, 0.08], [0.12, 0.2], [0.001, 0.26]], 20, () => new THREE.Color(GOLD));
      },
      move: (o, t) => { o.rotation.y = -turns(t) * (Math.PI / 2); },
    },
    {
      name: 'ritzel', at: v3(-1.12, TY - 0.07, T.z + 1.5),
      build: (_t, a) => { const { b, m } = a; b.lathe(m.wood, [[0.07, -0.65], [0.07, 0.1], [0.001, 0.12]], 10, () => shade(OAK, 520)); gear(b, m.gold, 0.25, 0.1, 10, new THREE.Color(GOLD)); },
      move: (o, t) => { o.rotation.y = turns(t) * (Math.PI / 2) * (TR / 0.27); },
    },
    {
      name: 'ramme', at: v3(ORBIT, LOW, T.z),
      build: (_t, a) => { const { b, m } = a; b.lathe(m.bronze, [[SR * 0.8, 0.03], [SR * 0.9, 0], [SR * 0.95, 0.06], [SR * 0.9, 0.34], [0.12, 0.42], [0.001, 0.42]], 24, (_q, i) => new THREE.Color(i < 3 ? IRON : IRON_DARK)); b.quad(m.bronze, v3(-0.3, 0.03, -0.3), v3(0.3, 0.03, -0.3), v3(0.3, 0.03, 0.3), v3(-0.3, 0.03, 0.3), new THREE.Color(IRON)); b.block(m.bronze, 0, 0.85, 0, 0.13, 0.9, 0.13, new THREE.Color(IRON), 'y', 0.15); b.tube(m.wood, [v3(0, 1.28, 0), v3(0, 1.55, 0)], [0.022], new THREE.Color(0xe8c890), 6); },
      move: (o, t) => { o.position.y = ram(t); },
    },
    {
      name: 'stempel', at: v3(-ORBIT, LOW, T.z),
      build: (_t, a) => { const { b, m } = a; b.lathe(m.gold, [[0.001, 0.01], [0.26, 0.0], [0.28, 0.05], [0.2, 0.12], [0.09, 0.2], [0.001, 0.2]], 22, () => new THREE.Color(GOLD)); b.block(m.bronze, 0, 0.75, 0, 0.12, 1.1, 0.12, new THREE.Color(BRONZE), 'y', 0.15); b.tube(m.wood, [v3(0, 1.28, 0), v3(0, 1.55, 0)], [0.022], new THREE.Color(0xe8c890), 6); },
      move: (o, t) => { o.position.y = stamp(t); },
    },
  ],
};

export const kriegsschmiedeModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

/** Vier Schilde auf dem Tisch: Station 0 = im Feuer, 1 = Ramme, 2 = Wasser, 3 = Stempel. */
function shields(g: THREE.Group, m: AntikMaterials, anims: Anim[]) {
  const all = SIGNS.map((kind, i) => {
    const hot = hotMetal(), o = new THREE.Group(), body = piece(o, (b) => b.lathe(hot.mat, [[SR, 0], [SR, 0.05 * SR], ...range(0, 1, 12).map((k): [number, number] => { const r = lerp(0.95, 0.001, k); return [r * SR, domeAt(r) * SR]; })], 40, (_q, k) => new THREE.Color(k < 4 ? 0xe0a758 : 0xc4ccd4))), sign = piece(o, (b) => b.within(frame(v3(0, 0, 0), 0, -Math.PI / 2), () => emblem(b, m.bronze, SR, kind, new THREE.Color([0x3f8a4a, 0xb8402e, 0x2f72b4, 0xb8402e][i]))));
    live(o); g.add(o);
    return { hot, o, body, sign, i };
  });
  const step = (t: number) => {
    const q = turns(t), d = cycle(t, STEP);
    for (const s of all) {
      const at = (((q + s.i) % 4) + 4) % 4, st = ((Math.floor(t / STEP) + s.i) % 4 + 4) % 4, p = pol(Math.PI - at * (Math.PI / 2), ORBIT, TY + 0.035).add(T);
      const dome = st === 0 ? (d < 1.9 ? 1 : 0) : st === 1 ? HITS.filter((h) => d >= h).length / 3 : 1;
      s.sign.rotation.y = Math.PI / 2; s.o.position.copy(p); s.o.rotation.y = Math.PI - at * (Math.PI / 2);
      s.body.scale.y = lerp(0.2, 1, dome); s.sign.visible = (st === 3 && d > STAMP) || (st === 0 && d < 1.9);
      s.hot.set(st === 0 ? track(d, [[1.9, 0], [3.4, 1]]) : st === 1 ? 1 - 0.3 * (d / STEP) : st === 2 ? track(d, [[0, 0.7], [POUR + 0.1, 0.68], [POUR + 1.0, 0]]) : 0);
    }
  };
  step(0); anims.push(step);
}

/** Kriegsschmiede fürs Spiel: Feuerschein im Helm, Schilde, Funken, Löschwasser und Rauch als Effekte. */
export function buildKriegsschmiede(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), run = waterMaterial(anims, 1.6);
  embers(g, anims, v3(0, 0.88, C.z + 0.35), 2.1, 1.1, 5);
  // Feuerschein hinter Augen und Mund
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), shine = piece(g, (b) => b.grid(glow, range(-1.5, 1.5, 18), range(0.0, 0.62, 10), (a, y) => { const p = shell(a, y, -0.2), k = clamp(1 - y * 1.05 - Math.abs(a) * 0.12, 0, 1); return { p: v3(p.x * RX, BASE + p.y * H, C.z + p.z * RZ), uv: [0, 0], c: new THREE.Color(0x7a1c06).lerp(new THREE.Color(0xffa030), k * k) }; }));
  shine.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  anims.push((t) => glow.color.setScalar(0.86 + 0.12 * Math.sin(t * 5.7) + 0.08 * Math.sin(t * 13.7 + 2)));
  shields(g, antikMaterials(kit, daylight), anims);
  sparks(g, anims, { n: 70, at: v3(ORBIT, TY + 0.14, T.z), dir: v3(0, 0.35, 0), spread: 1.6, speed: 3, life: 0.6, seed: 21, age: (t, h) => { const d = cycle(t, STEP), k = HITS.filter((q) => q <= d).pop(); return k === undefined ? -1 : d - k - h * 0.03; } });
  steam(g, daylight, anims, PIPE.clone().setY(TY + 0.15), (t) => cycle(t, STEP) - POUR - 0.15, { size: 0.95, height: 1.7, during: 0.9 });
  // Löschwasser: aus dem Rohr auf den Schild, über die Tischkante in die Rinne
  const pour = streamMaterial(anims, 0x86adb2, 2.2, { amount: 0.8 }), falls = [-1, 0, 1].map((k) => ribbon([PIPE.clone().add(v3(k * 0.05, -0.03, 0)), PIPE.clone().add(v3(k * 0.09, -0.4, 0.01)), v3(k * 0.13, TY + 0.18, PIPE.z + 0.02)], 0.07, pour.mat));
  const edge = streamMaterial(anims, 0x86adb2, 1.6, { amount: 0.8 }), over = ribbon([v3(0.16, TY + 0.13, PIPE.z + 0.16), v3(0.34, TY + 0.045, PIPE.z + 0.34), v3(0.5, TY + 0.03, 2.9), v3(0.53, TY - 0.05, 2.96), v3(0.56, 0.3, 3.0), v3(0.6, 0.16, 3.1)], (k) => 0.12 + 0.05 * k, edge.mat);
  const drain = drainWater(OUT, 0.17, run);
  g.add(...falls, over, drain);
  anims.push((t) => { const d = cycle(t, STEP) - POUR; pour.set(d * 3.6, (d - 1.7) * 3.6); edge.set((d - 0.25) * 1.9, (d - 2.1) * 1.9); drain.visible = d > 0.7 && d < 3.4; });
  addSoftSmoke(g, daylight, anims, FLUE.clone().setY(4.0), { opacity: 0.45, size: 0.8, height: 3.4, tone: 0.42 });
  for (const s of [-1, 1]) addSoftSmoke(g, daylight, anims, v3(s * 0.85, BASE + 0.52 * H, C.z + 1.95), { opacity: 0.2, size: 0.3, height: 1.5, tone: 0.5 });
  return g;
}
