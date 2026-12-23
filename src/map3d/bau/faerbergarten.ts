// Färbergarten (Epoche 5, r_dyegarden): eingezäunter Garten mit gepflasterten Wegen und Hochbeeten: Waid (Blau), Färberdistel (Orange),
// Kornblumen, Krapp an Stangen (Rot), Stockrosen. In der Mitte ein Laufbrunnen, sein Überlauf fließt durch zwei Steinrinnen zwischen den
// Beeten in die Gullys. Hinten die Waidmühle nach Thüringer Vorbild: Waidblätter rutschen in den runden Steintrog, der stehende
// Mühlstein rollt darüber, bis sie Brei sind; dann hält er an, der Karren fährt heran, der Brei läuft hinein und kommt in den
// Trockenschuppen, wo die Waidballen auf Gestellen liegen. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, drainChannel, drainWater, paving, pool, sink, spout, toRim, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { chute, crate, plankway, truck, TRUCK, truckWheel, truckWheels, tub } from './baustoff';
import { IRON_DARK, piece } from './esse';
import { cycle, mixMaterial, poolMaterial, pour, ribbon, stream, streamMaterial, track, waterMaterial, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones } from './kultur';
import { sheaf } from './lager';
import { blowWind, cropWind } from './landbau';
import { channelBed, kerbs, lane, timberShed, torchFlame, torchPost, type Hof } from './landgut';
import { BEAM, OAK, OAK_DARK, OAK_LIGHT, QUOIN, treeShield, type Box } from './mittelalter';
import { hofOf } from './stahl';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, type UrzeitBuilder } from './urzeit';
import { pasture, worn } from './weide';

const { lerp } = THREE.MathUtils;

// ── Aufteilung ──────────────────────────────────────
const R = 7, rim = (a: number) => 6.52 + 0.08 * Math.sin(a * 4 + 1), GATE = 0.12;
type Kind = 'waid' | 'rosette' | 'distel' | 'kornblume' | 'krapp';
const BEDS: Array<{ q: Box; kind: Kind }> = [
  { q: { x0: -4.7, x1: -1.42, z0: 3.0, z1: 4.62 }, kind: 'distel' }, { q: { x0: 1.42, x1: 4.7, z0: 3.0, z1: 4.62 }, kind: 'kornblume' },
  { q: { x0: -3.55, x1: -1.42, z0: 0.25, z1: 2.2 }, kind: 'waid' }, { q: { x0: -5.75, x1: -3.85, z0: 0.25, z1: 2.2 }, kind: 'rosette' }, { q: { x0: 1.42, x1: 5.75, z0: 0.25, z1: 2.2 }, kind: 'krapp' },
];
const FOUNT = v3(0, 0, 2.6), CROSS = { x: 5.0, z0: -1.3, z1: -0.1 }, BH = 0.24;
/** Mühle: Trog, Stein, Zugbaum. */
const C = v3(2.6, 0, -3.35), FLOOR = 0.7, TOP = 1.0, RI = 1.32, RO = 1.5, HUB = 0.86, ROLL = 1.09, SR = 0.58, SY = FLOOR + SR + 0.02;
const SHED: Box = { x0: -1.5, x1: 1.5, z0: -1.3, z1: 1.3 }, SHED_AT = v3(-3.12, 0, C.z), HOP = v3(5.12, 0, C.z);
/** Karren: gefüllt wird am Trog, entladen im Schuppen. */
const DOCK = C.x - RO - 0.5, INSIDE = -3.05, TUBR = 0.36, TUBH = 0.36, SLIP = [v3(HOP.x - 0.32, 2.5, C.z), v3(C.x + ROLL + 0.12, 2.06, C.z)];

// ── Ablauf ──────────────────────────────────────────
const T = 56, PARK = 0.75;
const turn = (t: number) => { const c = cycle(t, T), a = 3, b = 33, k = c < a ? (c * c) / (2 * a) : c < b ? a / 2 + (c - a) : a / 2 + b - a + (c < 36 ? (c - b) - (c - b) ** 2 / 6 : 1.5); return PARK + (k / (a / 2 + b - a + 1.5)) * TAU * 4; };
const level = (t: number) => track(cycle(t, T), [[1.5, 0], [10, 1], [39, 1], [46, 0]]);
const cart = (t: number) => track(cycle(t, T), [[34.5, INSIDE], [38, DOCK], [47, DOCK], [51.5, INSIDE]]);
const loaded = (t: number) => track(cycle(t, T, -39.4), [[0.2, 0], [7, 1], [13, 1], [28, 0]]);
const gate = (t: number) => track(cycle(t, T), [[38.3, 0], [39, 1], [46.4, 1], [47, 0]]);

// ── Beete ───────────────────────────────────────────
const GREEN: Record<Kind, number[]> = { waid: [0x7fa05a, 0x92b066, 0x6f9452], rosette: [0x5f9478, 0x6fa584, 0x527f6c], distel: [0x7a9c48, 0x8cae54, 0x688c40], kornblume: [0x87a884, 0x76996f, 0x98b890], krapp: [0x6f9a3e, 0x84b04a, 0x5c8436] };
const FLOWER: Record<Kind, number[]> = { waid: [0xffd92e, 0xf6c81c, 0xffe65c], rosette: [0x6fa584], distel: [0xff8a1e, 0xf26a14, 0xffa838], kornblume: [0x4a62e6, 0x5b7af2, 0x3b4fd0], krapp: [0xc8d060, 0x9a2a26, 0x7c1e24] };
const HIGH: Record<Kind, number> = { waid: 0.92, rosette: 0.3, distel: 0.68, kornblume: 0.66, krapp: 1.35 };
/** Pflanzen eines Beets in Reihen; alles neigt sich im Wind (`cropWind`). */
function plants(t: UrzeitBuilder, q: Box, kind: Kind, seed: number) {
  const { b, hi } = t, mat = cropWind(), H = HIGH[kind], G = GREEN[kind], F = FLOWER[kind], e = 0.13, x0 = q.x0 + e, x1 = q.x1 - e, z0 = q.z0 + e, z1 = q.z1 - e, up = v3(0, 1, 0);
  const put = (p: V, n: V, k: number, c: THREE.Color, s: number) => b.vertex(mat, p.clone().setY(p.y + BH - 0.04), n, 0, k, c, s);
  const leaf = (p: V, d: V, len: number, w: number, k: number, c: THREE.Color) => { const side = v3(d.z, 0, -d.x).normalize().multiplyScalar(w / 2), m = p.clone().addScaledVector(d, len * 0.45).add(v3(0, len * 0.14, 0)), n = v3(d.x * 0.3, 1, d.z * 0.3).normalize(); for (const [a, s] of [[p, 0.62], [m.clone().add(side), 1], [m.clone().sub(side), 1], [m.clone().sub(side), 1], [m.clone().add(side), 1], [p.clone().addScaledVector(d, len), 1.16]] as const) put(a, n, k, c, s); };
  if (!hi) {
    // von weitem: hügelige Fläche in Blüten- und Blattfarbe
    const nx = Math.ceil((x1 - x0) / 0.32), nz = Math.ceil((z1 - z0) / 0.32);
    b.grid(mat, range(x0, x1, nx), range(z1, z0, nz), (x, z) => { const s = Math.round(x * 40) * 3 + Math.round(z * 40) * 7, k = x < x0 + 0.01 || x > x1 - 0.01 || z < z0 + 0.01 || z > z1 - 0.01 ? 0.35 : 1, r = kind === 'krapp' ? 0.72 + 0.2 * Math.cos(((x - x0) / 0.72) * TAU) : 0.9; return { p: v3(x, BH + H * k * r * (0.86 + 0.24 * hash01(s)), z), uv: [0, k * 0.8], c: pick(G, s).lerp(pick(F, s + 1), kind === 'rosette' || kind === 'krapp' ? 0.12 : 0.62 * k), s: 0.72 + 0.34 * k }; });
    return;
  }
  const gap = kind === 'rosette' ? 0.25 : kind === 'krapp' ? 0.36 : 0.122, nx = Math.max(1, Math.round((x1 - x0) / gap)), nz = Math.max(1, Math.round((z1 - z0) / gap));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const s = seed + i * 131 + j * 17, x = lerp(x0, x1, (i + 0.5 + (hash01(s) - 0.5) * 0.6) / nx), z = lerp(z0, z1, (j + 0.5 + (hash01(s + 1) - 0.5) * 0.6) / nz), a = hash01(s + 2) * TAU, c = pick(G, s + 3), fc = pick(F, s + 4);
    if (kind === 'rosette') { for (let k = 0; k < 11; k++) { const d = pol(a + k * 2.4, 1, 0.25 + k * 0.1).normalize(); leaf(v3(x, 0.02 + k * 0.004, z), d, 0.24 - k * 0.008, 0.075, 0.25, shade(G[k % 3], s + k, 0.12)); } continue; }
    if (kind === 'krapp') continue;
    const h = H * (0.8 + hash01(s + 5) * 0.32), tilt = pol(a, 0.1 * h, 0), top = v3(x, h, z).add(tilt), foot = v3(x, 0, z), side = pol(a + 1.57, 0.008, 0);
    for (const [p, k, l] of [[foot.clone().sub(side), 0, 0.5], [foot.clone().add(side), 0, 0.5], [top, 1, 1]] as const) put(p, up, k, c, l);
    const n = kind === 'kornblume' ? 4 : 5;
    for (let k = 0; k < n; k++) leaf(foot.clone().lerp(top, 0.08 + k * 0.15), pol(a + k * 2.4, 1, 0.5).normalize(), (kind === 'kornblume' ? 0.17 : 0.22) * (1 - k * 0.1), kind === 'kornblume' ? 0.018 : 0.045, 0.3 + k * 0.14, shade(G[k % 3], s + k, 0.1));
    if (kind === 'waid') for (let k = 0; k < 9; k++) { const o = top.clone().add(pol(k * 2.4 + a, 0.022 + 0.03 * Math.sqrt(k), 0.035 - k * 0.013)), r = 0.036, cc = shade(F[k % 3], s + k, 0.08); for (const y of [0, 1]) put(o.clone().add(pol(y * 2.1 + k, r, 0.005)), up, 1, cc, 1.05); put(o.clone().add(pol(4.2 + k, r, 0.005)), up, 1, cc, 1.05); }
    if (kind === 'distel') { b.within(frame(v3(0, 0, 0)), () => { for (let k = 0; k < 9; k++) { const d = pol(k * 0.7 + a, k % 3 ? 0.75 : 0.25, 0.7).normalize(), w = pol(k * 0.9 + a + 1.57, 0.018, 0); put(top.clone().sub(w), up, 1, fc, 0.72); put(top.clone().add(w), up, 1, fc, 0.72); put(top.clone().addScaledVector(d, 0.062), up, 1, fc, 1.18); } for (let k = 0; k < 3; k++) { const g = top.clone().add(v3(0, -0.045, 0)); put(g.clone().add(pol(k * 2.1, 0.03, 0.03)), up, 1, c, 0.8); put(g.clone().add(pol(k * 2.1 + 2.1, 0.03, 0.03)), up, 1, c, 0.8); put(g.clone().add(v3(0, -0.03, 0)), up, 1, c, 0.7); } }); }
    if (kind === 'kornblume') for (let k = 0; k < 7; k++) { const d = pol(k * 0.9 + a, 1, 0.35).normalize(), w = pol(k * 0.9 + a + 1.57, 0.024, 0), o = top.clone().addScaledVector(d, 0.066); put(top, up, 1, fc, 0.6); put(o.clone().sub(w), up, 1, fc, 1.14); put(o.clone().add(w), up, 1, fc, 1.14); }
  }
  if (kind !== 'krapp') return;
  // Krapp klettert an Stangenzelten: Quirle aus schmalen Blättern, dunkelrote Beeren
  const cols = Math.round((x1 - x0) / 0.72);
  for (let i = 0; i < cols; i++) for (const z of [z0 + 0.42, z1 - 0.42]) {
    const x = lerp(x0, x1, (i + 0.5) / cols), tip = v3(x, H + 0.08, z);
    for (let p = 0; p < 4; p++) {
      const foot = v3(x, 0, z).add(pol(p * 1.57 + 0.78, 0.36, 0)); b.beam(t.m.wood, foot.clone().setY(BH - 0.05), tip.clone().addScaledVector(tip.clone().sub(foot), 0.1).setY(tip.y + BH + 0.1), 0.028, 0.028, shade(OAK_LIGHT, seed + p + i), { bevel: 0, ends: false });
      for (let k = 0; k < 17; k++) { const s = seed + i * 97 + p * 31 + k * 5, o = foot.clone().lerp(tip, k / 17.5).add(pol(k * 1.9, 0.045, 0)); for (let l = 0; l < 5; l++) leaf(o, pol(l * 1.257 + k, 1, 0.2 - (k % 3) * 0.15).normalize(), 0.175, 0.062, (k / 17) * 0.55, shade(G[(l + k) % 3], s + l, 0.12)); if (k % 3 === 1) for (let l = 0; l < 3; l++) b.blob(t.m.plant, o.clone().add(pol(l * 2.1 + k, 0.075, BH - 0.02)), 0.02, 0.02, 0.02, pick(F, s + l), l, 1, 0, 5, 3); }
    }
  }
}
function buildBeds(h: Hof) {
  const { M, t } = h, { b, m } = M;
  for (const [i, { q, kind }] of BEDS.entries()) {
    const nx = b.far ? 2 : Math.round((q.x1 - q.x0) / 0.3), nz = b.far ? 2 : Math.round((q.z1 - q.z0) / 0.3);
    b.grid(t.m.parts.mound, range(q.x0, q.x1, nx), range(q.z1, q.z0, nz), (x, z) => ({ p: v3(x, BH - 0.05 + (b.far ? 0 : 0.035 * soft(x * 5 + 40, z * 5 + 40, 11300)), z), uv: [x * 0.9, z * 0.9], c: new THREE.Color(0x8a6444) }));
    for (const f of [-1, 1]) for (const k of b.far ? [0] : [0, 1]) { const y = [k * 0.125 + 0.0, b.far ? BH : (k + 1) * 0.125 - 0.004]; b.slab(m.wood, q.x0, q.x1, y[0], y[1], (f < 0 ? q.z0 : q.z1) - 0.025, (f < 0 ? q.z0 : q.z1) + 0.025, shade(OAK, 11310 + i * 7 + f + k * 3, 0.1), { bev: 0.008 }); b.slab(m.wood, (f < 0 ? q.x0 : q.x1) - 0.025, (f < 0 ? q.x0 : q.x1) + 0.025, y[0], y[1], q.z0, q.z1, shade(OAK, 11314 + i * 7 + f + k * 3, 0.1), { bev: 0.008 }); }
    for (const x of [q.x0, q.x1]) for (const z of [q.z0, q.z1]) b.block(m.wood, x, 0.16, z, 0.1, 0.34, 0.1, shade(OAK_DARK, 11320 + x + z), 'y', 0.12);
    plants(t, q, kind, 12000 + i * 9000);
  }
}
/** Stockrosen am Zaun: hohe Stängel mit runden Blüten von Dunkelrot bis Rosa. */
function hollyhock(t: UrzeitBuilder, x: number, z: number, H: number, seed: number) {
  const { b, m, hi } = t, tone = [0x8e1c3a, 0xb62a4e, 0x6c1430, 0xd8587c][Math.floor(hash01(seed) * 4)], lean = pol(hash01(seed + 1) * TAU, 0.12, 0), at = (k: number) => v3(x, H * k, z).addScaledVector(lean, k * k);
  if (!hi) { b.beam(m.plant, at(0), at(1), 0.24, 0.24, shade(tone, seed, 0.1).lerp(new THREE.Color(0x6f9a4a), 0.45), { bevel: 0.2, w1: 0.09, h1: 0.09 }); return; }
  t.log(at(0), at(1), 0.022, 0.009, { mat: m.plant, tint: new THREE.Color(0x7f9c4a), seed, seg: 5, rings: 3 });
  for (let k = 0; k < 9; k++) { const p = at(0.03 + k * 0.055), a = k * 2.4 + seed; for (const e of [-0.5, 0, 0.5]) t.blade(m.plant, p, pol(a + e, 1, 0.35).normalize(), 0.27 - k * 0.012, 0.13, v3(0, 1, 0), shade(0x7ba04a, seed + k, 0.14), 0.7, 1.1); }
  for (let k = 0; k < 15; k++) { const y = 0.36 + k * 0.042, a = k * 2.4 + seed, d = pol(a, 1, 0.25).normalize(), p = at(y).addScaledVector(d, 0.045), r = 0.125 * (1 - k * 0.045), X = v3(d.z, 0, -d.x).normalize(), Y = d.clone().cross(X), c = shade(tone, seed + k, 0.1); if (k > 12) { b.blob(m.plant, p, 0.03, 0.035, 0.03, new THREE.Color(0x8aa84e), k, 1, 0, 5, 3); continue; } for (let e = 0; e < 5; e++) t.blade(m.plant, p, X.clone().multiplyScalar(Math.cos(e * 1.257)).addScaledVector(Y, Math.sin(e * 1.257)).addScaledVector(d, 0.35).normalize(), r, r * 1.2, d, c, 0.72, 1.12); b.blob(m.plant, p.clone().addScaledVector(d, 0.02), 0.018, 0.018, 0.018, new THREE.Color(0xf6dc7a), k, 1, 0, 5, 3); }
}

// ── Zaun, Tor, Brunnen ──────────────────────────────
function buildFence(h: Hof) {
  const { M } = h, { b, m } = M, a0 = GATE + 0.02, a1 = TAU - GATE - 0.02, n = b.far ? 24 : 40, H = 0.92, at = (a: number, y = 0) => pol(a, rim(a), y);
  for (let i = 0; i < n; i++) {
    const p = lerp(a0, a1, i / n), q = lerp(a0, a1, (i + 1) / n);
    b.beam(m.wood, at(p), at(p, H + 0.14), 0.12, 0.12, shade(OAK_DARK, 11400 + i), { up: at(p).normalize(), bevel: b.far ? 0 : 0.15 });
    for (const y of [0.28, 0.72]) b.beam(m.wood, at(p, y), at(q, y), 0.05, 0.075, shade(OAK, 11410 + i + y * 9), { bevel: 0, ends: false });
    const k = b.far ? 3 : 6;
    for (let j = 0; j < k; j++) { const a = lerp(p, q, (j + 0.75) / (k + 0.5)), out = pol(a, 1, 0), s = v3(out.z, 0, -out.x), w = b.far ? 0.12 : 0.05, o = at(a).addScaledVector(out, 0.045), c = shade(OAK_LIGHT, 11420 + i * 7 + j, 0.13), y1 = H - 0.08 + hash01(i * 7 + j) * 0.05; for (const f of [1, -1]) { const e = out.clone().multiplyScalar(f * 0.014), u = s.clone().multiplyScalar(w * f), P = (x: number, y: number) => o.clone().add(e).addScaledVector(u, x).setY(y); b.quad(m.wood, P(-1, 0.06), P(1, 0.06), P(1, y1), P(-1, y1), c, 0.9); b.tri(m.wood, P(-1, y1), P(1, y1), P(0, y1 + 0.1), c, 0.9); } }
  }
  // Tor: zwei Pfosten mit Schindeldach und Wappen, der Flügel steht offen
  const W = rim(0) * Math.sin(GATE) + 0.08, z = rim(0) - 0.1;
  for (const s of [-1, 1]) { b.block(m.wood, s * W, 1.2, z, 0.18, 2.4, 0.18, shade(BEAM, 11450 + s), 'y', 0.12); b.block(m.stone, s * W, 0.07, z, 0.36, 0.2, 0.36, pick(QUOIN, 11452 + s), 'y', 0.1); b.beam(m.wood, v3(s * W, 1.85, z), v3(s * (W - 0.4), 2.3, z), 0.1, 0.1, shade(BEAM, 11454 + s), { bevel: 0.1 }); b.beam(m.wood, v3(s * (W + 0.06), 2.36, z - 0.34), v3(s * (W + 0.06), 2.36, z + 0.34), 0.1, 0.1, shade(BEAM, 11456 + s), { bevel: 0.1 }); }
  b.block(m.wood, 0, 2.36, z, W * 2 + 0.3, 0.17, 0.17, shade(BEAM, 11458), 'x', 0.1);
  for (const f of [-1, 1]) for (let r = 0; r < (b.far ? 1 : 3); r++) for (let k = 0; k < (b.far ? 3 : 12); k++) { const N = b.far ? 3 : 12, L = W * 2 + 0.5, x = lerp(-L / 2, L / 2, (k + 0.5) / N), u0 = b.far ? 0 : r / 3, u1 = b.far ? 1 : (r + 1.15) / 3; b.beam(m.wood, v3(x, lerp(2.4, 2.78, u0) + 0.03, z + f * lerp(0.44, 0.01, u0)), v3(x, lerp(2.4, 2.78, Math.min(1, u1)), z + f * lerp(0.44, 0.01, Math.min(1, u1))), (L / N) * 0.94, 0.035, shade([0xb08a60, 0xa67c52, 0xc09a70][(k + r) % 3], 11460 + k + r * 13, 0.1), { up: v3(0, 0.7, f), bevel: 0 }); }
  b.within(frame(v3(0, 2.22, z + 0.12)), () => treeShield(M, 0.4, 0x35588c, 11470));
  b.within(frame(v3(-W + 0.1, 0.1, z - 0.08), Math.PI / 2 - 0.15), () => { const w = W * 2 - 0.24, k = b.far ? 3 : 7; for (let i = 0; i < k; i++) b.slab(m.wood, (i * w) / k + 0.006, ((i + 1) * w) / k - 0.006, 0, 0.9 + 0.12 * Math.sin(((i + 0.5) / k) * Math.PI), -0.02, 0.02, shade(OAK_LIGHT, 11475 + i, 0.1), { bev: b.far ? 0 : 0.008, under: true }); for (const y of [0.2, 0.7]) b.block(m.wood, w / 2, y, 0.035, w, 0.09, 0.04, shade(OAK, y * 9), 'x', 0.1); });
}
const RACES = [-1, 1].map((s) => [v3(s * 0.62, 0.12, FOUNT.z), v3(s * 5.15, 0.1, FOUNT.z)]);
function buildFountain(h: Hof) {
  const { M, a } = h, { b, m } = M;
  b.within(frame(FOUNT), () => {
    arcStones(b, m.stone, { r0: 0.4, r1: 0.54, y0: 0, y1: 0.42, a0: 0, a1: TAU }, 0.24, (s) => pick(QUOIN, s), 11500, { outer: true, inner: true, bev: 0.02 }); arcStones(b, m.stone, { r0: 0.38, r1: 0.58, y0: 0.42, y1: 0.5, a0: 0, a1: TAU }, 0.26, (s) => pick(QUOIN, s), 11510, { outer: true, inner: true, bev: 0.02 });
    b.lathe(m.stone, [[0.41, 0.2], [0.001, 0.2]], 18, () => new THREE.Color(0x7d9088)); b.block(m.stone, 0, 0.62, 0, 0.2, 1.1, 0.2, pick(QUOIN, 11520), 'y', 0.15); b.slab(m.stone, -0.15, 0.15, 1.17, 1.24, -0.15, 0.15, pick(QUOIN, 11521), { bev: 0.02, under: true }); b.blob(b.far ? m.wood : m.gold, v3(0, 1.33, 0), 0.1, 0.1, 0.1, new THREE.Color(0xf0c050), 1, 1, 0, 12, 8);
    for (const s of [-1, 1]) { b.beam(m.iron, v3(s * 0.09, 0.98, 0), v3(s * 0.2, 1.0, 0), 0.05, 0.05, new THREE.Color(IRON_DARK), { bevel: 0.28 }); b.slab(m.stone, Math.min(s * 0.36, s * 0.68), Math.max(s * 0.36, s * 0.68), 0.485, 0.515, -0.1, 0.1, pick(QUOIN, 11522 + s), { bev: 0.01, under: true }); }
  });
  for (const [i, r] of RACES.entries()) { channelBed(h, r.map((p) => p.clone().setY(p.y - 0.05)), 0.26, 11530 + i); drainChannel(b, a.m, r, 0.24, 11535 + i * 9, true); }
}

// ── Waidmühle ───────────────────────────────────────
function buildMill(h: Hof) {
  const { M, t } = h, { b, m } = M, seg = b.far ? 14 : 44, g = -Math.PI / 2, half = 0.17 / RO;
  b.within(frame(C), () => {
    // über dem Auslauf ist die Mauer offen
    const SILL = FLOOR - 0.06, wall = (a0: number, a1: number, y0: number, y1: number) => b.grid(m.rubble, range(a0, a1, b.far ? 14 : 40), [y0, y1], (a, y) => ({ p: pol(a, RO, y), uv: [(a * RO) / 2.7, (y + RO) / 2.7], c: new THREE.Color(0xf6ead2) }));
    wall(g, g + TAU, 0, SILL); wall(g + half, g + TAU - half, SILL, TOP - 0.1);
    arcStones(b, m.stone, { r0: RI, r1: RO + 0.06, y0: TOP - 0.13, y1: TOP, a0: g + half, a1: g + TAU - half }, 0.46, (s) => pick(QUOIN, s), 11600, { outer: true, inner: true, bev: 0.02 });
    b.lathe(m.stone, [[RI + 0.005, TOP - 0.1], [RI, FLOOR + 0.06], [RI - 0.06, FLOOR], [HUB, FLOOR], [HUB, TOP + 0.02], [HUB - 0.05, TOP + 0.06], [0.14, TOP + 0.16], [0.001, TOP + 0.16]], seg, (a, i) => shade(i < 4 ? 0xb9ab8c : 0xe2d0a8, Math.floor(a * 5) + i, 0.06));
    b.within(frame(v3(0, 0, 0), g), () => { b.slab(m.stone, -0.16, 0.16, FLOOR - 0.12, FLOOR - 0.01, RI - 0.04, RO + 0.2, pick(QUOIN, 11610), { bev: 0.015, under: true }); for (const s of [-1, 1]) b.slab(m.stone, s * 0.22 - 0.07, s * 0.22 + 0.07, FLOOR - 0.2, TOP + 0.05, RI - 0.01, RO + 0.1, pick(QUOIN, 11611 + s), { bev: 0.02 }); });
    if (!b.far) arcStones(b, m.stone, { r0: RO, r1: RO + 0.16, y0: -0.04, y1: 0.12, a0: 0, a1: TAU }, 0.5, (s) => pick(QUOIN, s).multiplyScalar(0.94), 11620, { outer: true, inner: false, bev: 0.015 });
  });
  // Bühne mit Blätterkasten, Leiter und Rutsche
  b.within(frame(v3(HOP.x, 0, HOP.z)), () => {
    for (const x of [-0.3, 0.3]) for (const z of [-0.42, 0.42]) { b.block(m.wood, x, 1.2, z, 0.11, 2.4, 0.11, shade(OAK_DARK, 11630 + x * 9 + z), 'y', 0.12); b.block(m.stone, x, 0.05, z, 0.26, 0.17, 0.26, pick(QUOIN, 11634 + x * 5 + z), 'y', 0.1); }
    for (const z of [-0.42, 0.42]) b.beam(m.wood, v3(-0.3, 0.3, z), v3(0.3, 2.1, z), 0.07, 0.07, shade(OAK, 11638 + z), { bevel: 0.1 }); for (const x of [-0.3, 0.3]) b.beam(m.wood, v3(x, 0.3, -0.42), v3(x, 2.1, 0.42), 0.07, 0.07, shade(OAK, 11640 + x), { bevel: 0.1 });
    b.within(frame(v3(0, 2.36, 0)), () => crate(M, 0.66, 0.9, 0, 0.4, 11645));
    for (let i = 0; i < (b.far ? 14 : 170); i++) { const s = 11650 + i * 5, r = Math.sqrt(hash01(s)), a = hash01(s + 1) * TAU, p = v3(Math.sin(a) * r * 0.3, 2.7 + 0.2 * (1 - r * r), Math.cos(a) * r * 0.42); t.blade(t.m.plant, p, pol(hash01(s + 2) * TAU, 1, 0.5).normalize(), b.far ? 0.3 : 0.2, b.far ? 0.2 : 0.07, v3(0, 1, 0), pick(GREEN.rosette, s), 0.75, 1.15); }
    for (const x of [-0.2, 0.2]) b.beam(m.wood, v3(x, 0, 1.12), v3(x, 2.62, 0.5), 0.07, 0.06, shade(OAK, 11660 + x), { bevel: 0.15 }); if (!b.far) for (let k = 1; k < 9; k++) b.block(m.wood, 0, k * 0.29, 1.12 - k * 0.0686, 0.42, 0.045, 0.05, shade(OAK_LIGHT, 11662 + k), 'x', 0.2);
  });
  chute(M, SLIP[0], SLIP[1], 0.36, 11670, 0.15);
  // Karrenbahn in den Schuppen
  b.within(frame(v3(0, 0, C.z), Math.PI / 2), () => plankway(M, 0, INSIDE - 0.62, DOCK + 0.42, 0.8, 11680));
}
/** Mühlstein auf der Achse mit Zugbaum; dreht sich um die Säule. */
const runner = (h: Hof) => {
  const { b, m } = h.M, iron = new THREE.Color(IRON_DARK);
  b.block(m.wood, 0, (TOP + 2.05) / 2 + 0.08, 0, 0.2, 2.05 - TOP, 0.2, shade(OAK_DARK, 1), 'y', 0.25); for (const y of [TOP + 0.24, 1.98]) b.block(m.iron, 0, y, 0, 0.225, 0.06, 0.225, iron, 'y', 0.25);
  b.block(m.wood, 0, SY, 1.0, 0.13, 0.14, 2.0, shade(OAK, 11690), 'z', 0.12); b.beam(m.wood, v3(0, 1.94, 0.08), v3(0, SY + 0.06, 1.62), 0.09, 0.09, shade(OAK, 11691), { bevel: 0.1 });
  // Ortscheit: hier wird später das Zugtier angespannt
  b.block(m.wood, 0.1, SY - 0.02, 1.95, 0.07, 0.07, 0.62, shade(OAK_LIGHT, 11692), 'z', 0.2); for (const s of [-1, 1]) b.block(m.iron, 0.16, SY - 0.02, 1.95 + s * 0.26, 0.09, 0.05, 0.05, iron, 'x', 0.1);
};
const stone = (h: Hof) => {
  const { b, m } = h.M;
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(m.stone, [[0.1, -0.15], [SR - 0.05, -0.16], [SR, -0.12], [SR, 0.12], [SR - 0.05, 0.16], [0.1, 0.15]], b.far ? 14 : 40, (a, k) => shade(k > 1 && k < 4 ? 0xb4b49a : 0xd2c4a4, Math.floor(a * 3) + k, 0.06)); });
  for (const f of [-1, 1]) for (let k = 0; k < (b.far ? 0 : 8); k++) { const a = (k / 8) * TAU; b.beam(m.stone, v3(Math.sin(a) * 0.17, Math.cos(a) * 0.17, f * 0.162), v3(Math.sin(a + 0.25) * 0.5, Math.cos(a + 0.25) * 0.5, f * 0.164), 0.03, 0.012, new THREE.Color(0x8f836a), { up: v3(0, 0, 1), bevel: 0 }); }
  b.block(m.iron, 0, 0, 0, 0.2, 0.2, 0.36, new THREE.Color(IRON_DARK), 'z', 0.28);
};
/** Trockenschuppen, offen zur Mühle: Gestelle mit Waidballen, darüber hängen Krapp und Wau. */
function buildShed(h: Hof) {
  const { M, t } = h, { b, m } = M;
  b.within(frame(SHED_AT, Math.PI / 2), () => {
    timberShed(h, SHED, 2.35, { bays: 2, rise: 1.5, seed: 11700, roof: 'tile' });
    for (const s of [-1, 1]) {
      const x = s * 1.0;
      for (const [k, y] of [0.42, 0.9, 1.38].entries()) {
        b.slab(m.wood, x - 0.36, x + 0.36, y - 0.04, y, -1.05, 0.9, shade(OAK_LIGHT, 11710 + k + s), { bev: 0.01, under: true });
        if (b.far) { b.block(m.stone, x, y + 0.06, -0.08, 0.6, 0.12, 1.8, new THREE.Color(0x5a7a68), 'z', 0.2); continue; }
        for (let i = 0; i < 24; i++) { const c = i % 3, r = Math.floor(i / 3); b.blob(m.stone, v3(x + (c - 1) * 0.22, y + 0.075, -0.93 + r * 0.235), 0.088, 0.08, 0.09, shade([0x5f8068, 0x4f7472, 0x6f8c62][(i + k) % 3], i + k * 30, 0.14), i, 1, 0.05, 9, 6); }
      }
      for (const z of [-1.0, 0.86]) for (const e of [-0.34, 0.34]) b.block(m.wood, x + e, 0.8, z, 0.07, 1.6, 0.07, shade(OAK_DARK, 11720 + z + e), 'y', 0.12);
    }
    b.block(m.wood, 0, 2.18, 0.82, 2.7, 0.06, 0.06, shade(OAK_DARK, 11730), 'x', 0.2);
    if (!b.far) for (let i = 0; i < 9; i++) b.within(frame(v3(-1.2 + i * 0.3, 2.2, 0.82), i, Math.PI), () => sheaf(t, 0.62, 0.06, 11740 + i * 31, { gold: true, blades: 10, ties: [0.18] }));
  });
}

const moveCart = (o: THREE.Object3D, t: number) => { o.position.x = cart(t) - DOCK; };
const inBed = (x: number, z: number, e: number) => BEDS.some(({ q }) => x > q.x0 - e && x < q.x1 + e && z > q.z0 - e && z < q.z1 + e);
const bare = (x: number, z: number) => Math.max(worn(x, z, C.x, C.z, 2.25, 2.25), inBed(x, z, 0.12) ? 1 : 0, Math.abs(x) < 0.95 && z > -0.4 ? 1 : 0, Math.abs(x) < CROSS.x + 0.1 && z > CROSS.z0 - 0.1 && z < CROSS.z1 + 0.1 ? 1 : 0, Math.hypot(x - FOUNT.x, z - FOUNT.z) < 1.3 ? 1 : 0, Math.abs(z - FOUNT.z) < 0.35 && Math.abs(x) < 5.5 ? 1 : 0, x > -4.6 && x < -1.6 && Math.abs(z - C.z) < 1.65 ? 1 : 0, lane(x, z, [[-1.8, C.z], [0.6, C.z]], 0.55), worn(x, z, HOP.x, HOP.z, 0.7, 1.4) * 0.8);

const spec = (kit: BauKit): AntikYard => ({
  key: 'faerbergarten', distance: 62,
  fires: [torchFlame(v3(-1.12, 0, 5.45)), torchFlame(v3(1.12, 0, 5.45))],
  moving: [
    { name: 'kollergang', at: C, build: (t, a) => runner(hofOf(kit, t, a)), move: (o, t) => { o.rotation.y = turn(t); } },
    { name: 'muehlstein', at: C.clone().setY(SY), build: (t, a) => { const h = hofOf(kit, t, a); h.M.b.within(frame(v3(0, 0, 0)), () => stone(h)); }, move: (o, t) => { const a = turn(t); o.position.set(Math.sin(a) * ROLL, 0, Math.cos(a) * ROLL); o.rotation.set(0, a, -(a * ROLL) / SR, 'YXZ'); } },
    { name: 'schieber', at: C.clone().add(v3(-RO + 0.02, 0, 0)), ry: -Math.PI / 2, build: (t, a) => { const M = hofOf(kit, t, a).M; M.b.slab(M.m.wood, -0.145, 0.145, FLOOR - 0.01, TOP + 0.04, -0.025, 0.025, shade(OAK, 11800), { bev: 0.01, under: true }); M.b.block(M.m.wood, 0, TOP + 0.13, 0, 0.05, 0.2, 0.045, shade(OAK_DARK, 11801), 'y', 0.1); M.b.block(M.m.wood, 0, TOP + 0.23, 0, 0.22, 0.05, 0.05, shade(OAK_DARK, 11802), 'x', 0.1); }, move: (o, t) => { o.position.y = 0.3 * gate(t); } },
    { name: 'karren', at: v3(DOCK, 0, C.z), build: (t, a) => { const M = hofOf(kit, t, a).M; M.b.within(frame(v3(0, 0, 0), Math.PI / 2), () => { truck(M, 0.7, 1.0, 11810); M.b.within(frame(v3(0, TRUCK.bed - 0.12, 0)), () => tub(M, TUBR, TUBH, 11815)); }); }, move: moveCart },
    ...truckWheels(0.7).map((w, i) => ({ name: `rad${i}`, at: v3(DOCK + w.z, w.y, C.z - w.x), build: (t: Hof['t'], a: Hof['a']) => a.b.within(frame(v3(0, 0, 0), Math.PI / 2), () => truckWheel(hofOf(kit, t, a).M, i)), move: (o: THREE.Object3D, t: number) => { moveCart(o, t); o.rotation.z = -(cart(t) - DOCK) / TRUCK.r; } })),
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a), { b } = a;
    pasture(t, R, rim, bare, 5200, 1);
    paving(b, a.m, -0.72, 0.72, 3.5, rim(0) + 0.12, 0.6, 0.09, 11850); paving(b, a.m, -0.72, 0.72, CROSS.z1, 1.7, 0.6, 0.09, 11851); kerbs(h, -0.77, 0.77, 3.5, rim(0) + 0.1, 0.135, 11852, 'lr'); kerbs(h, -0.77, 0.77, CROSS.z1 + 0.05, 1.7, 0.135, 11853, 'lr');
    paving(b, a.m, -CROSS.x, CROSS.x, CROSS.z0, CROSS.z1, 0.6, 0.098, 11854); kerbs(h, -CROSS.x - 0.04, CROSS.x + 0.04, CROSS.z0 - 0.04, CROSS.z1 + 0.04, 0.135, 11855, 'lrb'); kerbs(h, -CROSS.x - 0.04, -0.77, CROSS.z0, CROSS.z1 + 0.04, 0.135, 11856, 'f'); kerbs(h, 0.77, CROSS.x + 0.04, CROSS.z0, CROSS.z1 + 0.04, 0.135, 11857, 'f');
    // Rondell um den Brunnen
    b.within(frame(FOUNT), () => { for (const s of [0, 1]) { const e = 0.16, from = s ? Math.PI + Math.PI / 2 + e : Math.PI / 2 + e; for (const [r0, r1] of [[0.6, 0.86], [0.88, 1.16]]) arcStones(b, a.m.marble, { r0, r1, y0: -0.06, y1: 0.098, a0: from, a1: from + Math.PI - e * 2 }, 0.46, (q) => pick(QUOIN, q).multiplyScalar(0.95), 11860 + s * 7 + r0 * 9, { outer: true, inner: false, bev: 0.012 }); } });
    buildBeds(h); buildFountain(h); buildFence(h); buildMill(h); buildShed(h);
    for (let i = 0; i < 15; i++) { const g = 2.92 + (i - 7) * 0.052 + (hash01(i + 60) - 0.5) * 0.02, r = rim(g) - 0.36 - (i % 2) * 0.24; hollyhock(t, Math.sin(g) * r, Math.cos(g) * r, 1.6 + hash01(i + 70) * 0.55, 11900 + i * 40); }
    for (const s of [-1, 1]) torchPost(h, v3(s * 1.12, 0, 5.45), 11880 + s);
    dressYard(t, R, rim, 30, 40, (x, z) => bare(x, z) < 0.3 && Math.hypot(x, z) < R - 0.3);
  },
});

export const faerbergartenModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const FAERBERGARTEN_WORK: WorkSpot[] = [
  { at: [0, 1.15], face: -Math.PI / 2, job: 'schneidet blühenden Waid', path: [[0, 6.3], [0, 4.1], [-1.0, 3.1], [-1.0, 2.1], [0, 1.15]] },
  { at: [-1.2, -2.3], face: Math.PI, job: 'holt den Waidbrei und formt die Ballen', path: [[0, 6.3], [0, 4.1], [1.0, 3.1], [1.0, 2.1], [0, 1.0], [0, -0.7], [-1.2, -1.5], [-1.2, -2.3]] },
];

function work(g: THREE.Group, anims: Anim[]) {
  // Brunnen, Überlauf, Rinnen
  const jet = waterMaterial(anims, 1.8), run = waterMaterial(anims, 0.9); g.add(pool(0.395, 0.455, FOUNT, poolMaterial(anims)));
  for (const [i, s] of [-1, 1].entries()) {
    g.add(stream(spout(v3(s * 0.21, 1.0, 0).add(FOUNT), v3(s, 0, 0), 0.1, 0.5, 7), 0.045, jet));
    g.add(ribbon([v3(s * 0.34, 0.462, 0), v3(s * 0.4, 0.522, 0), v3(s * 0.68, 0.522, 0), v3(s * 0.72, 0.49, 0), v3(s * 0.75, 0.15, 0)].map((p) => p.add(FOUNT)), 0.14, jet));
    g.add(drainWater(toRim(RACES[i], 0.24).map((p) => p.clone().setY(p.y + 0.02)), 0.26, run), sink(RACES[i][1], 0.24, run));
  }
  // Trog: Blätter werden zu Brei
  const mush = 0x68743e, mix = mixMaterial(0x8ca456, 0x64804a, mush, 0.8), top = pool(RI - 0.01, 0, v3(0, 0, 0), mix.mat, 0.2); g.add(top);
  const fall = [SLIP[0], SLIP[1], SLIP[1].clone().add(v3(-0.07, -0.08, 0)), SLIP[1].clone().add(v3(-0.12, -1.22, 0))].map((p) => p.clone().add(v3(0, 0.03, 0)));
  pour(g, anims, fall, { n: 90, size: 0.045, tones: GREEN.rosette, time: 1.2, during: 7.5, width: 0.32, seed: 11950, age: (t) => cycle(t, T) - 1, ease: 1.4 });
  const x = C.x - RO, out = streamMaterial(anims, mush, 0.55, { streak: 0x8c9658, amount: 0.7, fine: 0.8, rough: 0.7 }), po = [v3(C.x - RI + 0.1, FLOOR + 0.06, C.z), v3(x - 0.05, FLOOR + 0.05, C.z), v3(x - 0.2, FLOOR + 0.02, C.z), v3(x - 0.27, FLOOR - 0.04, C.z), v3(x - 0.33, TRUCK.bed + 0.05, C.z)], OL = wayLength(po); g.add(stream(po, 0.22, out.mat, 0.12));
  const mass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), heap = piece(g, (b) => b.grid(mass, range(0, TAU, 24), range(0.001, 1, 7), (a, k) => { const r = k * (TUBR - 0.05), n = soft(Math.sin(a) * r * 9 + 20, Math.cos(a) * r * 9 + 20, 11960); return { p: pol(a, r, 0.06 * (1 - k * k) + 0.025 * n), uv: [a, k], c: new THREE.Color(mush).multiplyScalar(0.85 + 0.3 * n) }; }, { closed: true, flip: true }));
  const step = (t: number) => {
    const c = cycle(t, T), l = level(t), f = loaded(t);
    top.visible = l > 0.01; top.position.set(C.x, FLOOR + 0.005 + 0.15 * l, C.z); mix.set(track(c, [[11, 0], [33, 1]]), turn(t));
    if (c < 39 || c > 46 + OL / 0.5) out.set(-1); else out.set((c - 39) * 0.5, (c - 46) * 0.5);
    heap.visible = f > 0.02; heap.position.set(cart(t), TRUCK.bed - 0.06 + (TUBH - 0.14) * f, C.z); heap.scale.setScalar(0.9 + 0.1 * f);
  };
  step(0); anims.push(step);
}

/** Färbergarten fürs Spiel. */
export function buildFaerbergarten(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  blowWind(anims); work(g, anims);
  return g;
}
