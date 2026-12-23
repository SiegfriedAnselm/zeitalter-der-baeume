// Münzprägung (Epoche 4, s_mint): das Haus ist ein Stapel riesiger Münzen, die oberste liegt schräg auf kleinen Säulen und zeigt die Eule.
// Davor prägt Wasser das Geld: Es läuft aus dem Löwenkopf in den Löffel eines Balkens. Ist der Löffel voll, kippt er, schüttet aus, und auf der
// anderen Seite fällt der Prägestempel herunter. Bei jedem Hub rückt das Band ein Stück weiter: Flüssiges Gold läuft aus dem Ofen in die
// Schale, kühlt ab, wird geprägt, und die fertige Münze rollt durch die Schiene in die Truhe. Alles in Metern (Platz 5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { amphora, antikMaterials, BLUE, BRONZE, GOLD, lampStand, marble, OAK, palmette, RED, type AntikBin, type AntikMaterials } from './antike';
import { antikModel, buildAntikYard, doorLeaf, drainChannel, drainWater, lionHead, paving, waterMaterial, type Antik, type AntikYard } from './antikhof';
import { addSoftSmoke } from './effekte';
import { bar, spot } from './erz';
import { HEARTH, hotMetal, IRON_DARK, piece, sparks, swarm } from './esse';
import { cycle, moltenMaterial, poolMaterial, ribbon, sheet, track, wayLength } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcStones, gear, letters, owl } from './kultur';
import { coalHeap, kilnFire } from './ofen';
import { frame, pick, pol, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

const R = 4.85;
const rim = (a: number) => 4.5 + 0.12 * Math.sin(a * 3 + 0.4) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 5601) - 0.5) * 0.4;
const SILVER = 0xdfe6ee, GOLDS = [0xffbf4a, 0xf4aa3a, 0xffc858, 0xeca236];

/** Haus aus Münzen: Mitte, Radius, Höhe je Münze, Neigung der obersten. */
const H = v3(-0.2, 0, -2.72), HR = 1.85, CH = 0.56, STACK = 4, BASE = 0.2, LEAN = 0.24, TOP = BASE + STACK * CH;
/** Hammerwerk: Ebene des Balkens, Drehpunkt, Arme. */
const HX = 0.42, PIV = v3(HX, 1.75, 0.95), ARM = 1.05, SPOON = 1.12, LIFT = -0.42, SL = 0.3, SW = 0.23;
/** Band: Achse, Trommeln, Radius, Schritt. */
const BZ = 2.0, X0 = -2.55, X1 = 1.86, DR = 0.2, BY = 0.66, STEP = 0.84, ST0 = HX - 3 * STEP, ON = BY + DR + 0.055;
const G = v3(-3.55, 0, 1.85), GR = 0.6;
const LION = v3(HX, 2.24, -0.62), BASIN = v3(HX, 0, -0.42);
const DRAIN = [v3(HX + 0.62, 0.1, -0.42), v3(2.2, 0.09, -0.36), v3(3.55, 0.08, -0.1)];
const CHEST = v3(-1.35, 0, 3.5), CR = 0.3, CT = 0.032;

const T = 5.2, HIT = 2.4;
const beamAt = (t: number) => (t < 2.12 ? track(t, [[0, 0], [0.6, LIFT], [2.12, LIFT]]) : t < HIT ? LIFT * (1 - Math.pow((t - 2.12) / (HIT - 2.12), 2)) : track(t, [[HIT, 0], [HIT + 0.09, -0.05], [HIT + 0.2, 0]]));
const shift = (t: number) => track(t, [[0.25, 0], [1.05, 1]]);

/** Drehkörper mit scharfen Kanten; von weitem ohne Muster, damit große Metallflächen glatt bleiben. */
function turned(b: AntikBin, mat: THREE.Material, prof: Array<[number, number]>, seg: number, tint: (k: number, a: number) => THREE.Color) {
  const p = prof.flatMap((q, i) => (i && i < prof.length - 1 ? [q, q] : [q])), n = b.far ? Math.max(10, Math.round(seg / 2.6)) : seg;
  b.grid(mat, range(0, TAU, n), p.map((_, i) => i), (a, k) => ({ p: pol(a, p[k][0], p[k][1]), uv: b.far ? [0.1, 0.1] : [a * p[k][0], p[k][0] + p[k][1]], c: tint(k, a) }), { closed: true, skip: (_a, k) => Math.floor(k) % 2 === 1 });
}
/** Münze um den Ursprung: Radius, halbe Dicke, Rand. */
const coin = (b: AntikBin, mat: THREE.Material, r: number, h: number, tone: number, seg: number, seed = 1) => turned(b, mat, b.far ? [[0.001, -h], [r, -h], [r, h], [0.001, h]] : [[0.001, -h * 0.75], [r * 0.85, -h * 0.75], [r * 0.88, -h], [r * 0.98, -h], [r, -h * 0.9], [r, h * 0.9], [r * 0.98, h], [r * 0.88, h], [r * 0.85, h * 0.75], [0.001, h * 0.75]], seg, (k) => shade(tone, seed, 0.06).multiplyScalar(!b.far && (k > 14 || k < 3) ? 0.93 : 1));
/** Kleine geprägte Eule auf der Oberseite. */
function smallOwl(b: AntikBin, mat: THREE.Material, r: number, y: number, tone: number) {
  const c = new THREE.Color(tone).multiplyScalar(1.12), d = c.clone().multiplyScalar(0.6);
  b.blob(mat, v3(0, y, r * 0.18), r * 0.26, r * 0.1, r * 0.42, c, 1, 1, 0, 12, 6); b.blob(mat, v3(0, y, -r * 0.3), r * 0.3, r * 0.12, r * 0.24, c, 2, 1, 0, 12, 6);
  for (const s of [-1, 1]) { b.blob(mat, v3(s * r * 0.12, y + r * 0.1, -r * 0.32), r * 0.08, r * 0.05, r * 0.08, d, 3, 1, 0, 8, 5); b.blob(mat, v3(s * r * 0.48, y, r * 0.05), r * 0.05, r * 0.05, r * 0.2, c, 4, 1, 0, 7, 4); }
}

// ── Haus ────────────────────────────────────────────

function buildHouse(t: UrzeitBuilder, a: Antik) {
  const { b, m, bronze } = a;
  b.within(frame(H), () => {
    arcStones(b, m.marble, { r0: 0.8, r1: HR + 0.24, y0: -0.05, y1: 0.1, a0: 0, a1: TAU }, 0.8, marble, 5610, { outer: true, inner: false });
    arcStones(b, m.marble, { r0: 0.8, r1: HR + 0.1, y0: 0.1, y1: BASE, a0: 0, a1: TAU }, 0.8, marble, 5650, { outer: true, inner: false });
    for (let j = 0; j < STACK; j++) {
      const r = HR - (j % 2) * 0.05, h = CH / 2, tone = j === 2 ? SILVER : GOLDS[j], mat = j === 2 ? m.bronze : m.gold;
      b.within(frame(v3((hash01(j + 5670) - 0.5) * 0.1, BASE + (j + 0.5) * CH, (hash01(j + 5680) - 0.5) * 0.08), j), () => {
        coin(b, mat, r, h * 0.99, tone, 72, j);
        // geriffelter Rand
        const n = b.far ? 0 : 76, c = new THREE.Color(tone).multiplyScalar(0.9);
        for (let i = 0; i < n; i++) b.beam(mat, pol((i / n) * TAU, r, -h * 0.76), pol((i / n) * TAU, r, h * 0.76), 0.07, 0.05, c, { bevel: 0.25, ends: false, up: pol((i / n) * TAU, 1, 0) });
      });
    }
    // Lichtkranz aus kleinen Säulen, darauf schräg die oberste Münze mit der Eule
    const q = HR + 0.06, lid = (z: number) => TOP + 0.12 + (q - z) * Math.sin(LEAN), n = b.far ? 16 : 40;
    b.grid(bronze.glow, range(0, TAU, n), [0, 1], (w, k) => { const p = pol(w, 1.4, 0); return { p: p.setY(k ? lid(p.z) - 0.02 : TOP - 0.05), uv: [w, k], c: new THREE.Color(0xffffff) }; }, { closed: true });
    for (let i = 0; i < 12; i++) { const p = pol(((i + 0.5) / 12) * TAU, 1.58, 0), y = lid(p.z); if (y - TOP < 0.12) continue; b.within(frame(p.setY(TOP - 0.03)), () => b.lathe(m.marble, [[0.12, 0], [0.12, 0.05], [0.075, 0.08], [0.066, y - TOP - 0.05], [0.12, y - TOP], [0.12, y - TOP + 0.04]], 12, () => marble(i))); }
    b.within(frame(v3(0, lid(0) + 0.13, 0), 0, LEAN), () => {
      const h = 0.15, r = q, c = new THREE.Color(0xffd878);
      coin(b, m.gold, r, h, GOLDS[2], 84, 9);
      for (let i = 0; i < (b.far ? 0 : 84); i++) b.beam(m.gold, pol((i / 84) * TAU, r, -h * 0.75), pol((i / 84) * TAU, r, h * 0.75), 0.07, 0.05, new THREE.Color(0xeab042), { bevel: 0.25, ends: false, up: pol((i / 84) * TAU, 1, 0) });
      for (let i = 0; i < (b.far ? 0 : 60); i++) b.blob(m.gold, pol((i / 60) * TAU, r * 0.8, h * 0.78), 0.04, 0.03, 0.04, c, i, 1, 0, 7, 4);
      // Eule, Ölzweig, Schrift
      b.within(frame(v3(0.12, h * 0.6, 0.98), 0, -Math.PI / 2).multiply(new THREE.Matrix4().makeScale(1.25, 1, 0.5)), () => owl(b, m, 1.82, new THREE.Color(0xf4b83e)));
      const twig = [v3(-1.38, h + 0.03, 0.2), v3(-1.2, h + 0.05, -0.3), v3(-0.82, h + 0.05, -0.78)], bend = new THREE.QuadraticBezierCurve3(twig[0], v3(-1.32, h + 0.05, -0.42), twig[2]);
      b.tube(m.gold, bend.getPoints(8), [0.05, 0.03], new THREE.Color(0xc98a2c), 6);
      for (let i = 0; i < 9; i++) { const k = 0.08 + i * 0.115, q = bend.getPoint(k), d = bend.getTangent(k), s = i === 8 ? 0 : i % 2 ? 1 : -1, w = v3(-d.z * s, 0.05, d.x * s).add(d).normalize(); b.within(frame(q.clone().addScaledVector(w, 0.2).setY(h + 0.02), Math.atan2(w.x, w.z)), () => b.blob(m.gold, v3(0, 0, 0), 0.075, 0.035, 0.2, new THREE.Color(0xe09a34), i, 1, 0, 9, 5)); }
      if (!b.far) for (const [i, ch] of ['Α', 'Θ', 'Ε'].entries()) letters(t, ch, 0.34, (x, y) => v3(1.04 - Math.abs(i - 1) * 0.14 + x, h + 0.02, -0.42 + i * 0.52 - y), () => v3(0, 1, 0), 0xd99a34, { w: 0.2 });
    });
  });
  // Eingang links vorn: Marmorrahmen mit kleinem Giebel
  b.within(frame(H, -0.62), () => {
    const z = HR + 0.02, W = 0.42, h = 1.55;
    b.slab(m.marble, -W - 0.4, W + 0.4, -0.04, 0.11, z, z + 0.75, marble(1), { bev: 0.02 }); b.slab(m.marble, -W - 0.28, W + 0.28, 0.11, BASE + 0.02, z - 0.2, z + 0.5, marble(2), { bev: 0.02 });
    for (const s of [-1, 1]) { b.slab(m.marble, s * (W + 0.12) - 0.12, s * (W + 0.12) + 0.12, BASE, BASE + h, z - 0.4, z + 0.26, marble(s + 5), { bev: 0.02 }); b.slab(m.marble, s * (W + 0.12) - 0.15, s * (W + 0.12) + 0.15, BASE + h - 0.12, BASE + h, z - 0.4, z + 0.3, marble(s + 9), { bev: 0.015, under: true }); }
    b.slab(m.marble, -W - 0.3, W + 0.3, BASE + h, BASE + h + 0.2, z - 0.5, z + 0.32, marble(11), { bev: 0.02, under: true });
    b.slab(m.marble, -W - 0.22, W + 0.22, BASE + h + 0.05, BASE + h + 0.15, z, z + 0.33, new THREE.Color(BLUE), { bev: 0 });
    for (const s of [-1, 1]) b.within(frame(v3(s * W, BASE + 0.02, z + 0.08)), () => doorLeaf(a, -s, W, h - 0.03, 5700 + s));
    const y = BASE + h + 0.2, w = W + 0.36, g = 0.42;
    b.tri(m.marble, v3(-w, y, z + 0.2), v3(w, y, z + 0.2), v3(0, y + g, z + 0.2), new THREE.Color(RED));
    for (const s of [-1, 1]) { b.beam(m.marble, v3(s * (w + 0.08), y + 0.02, z - 0.06), v3(0, y + g + 0.06, z - 0.06), 0.8, 0.1, marble(s + 14), { bevel: 0.08 }); palmette(b, m.gold, frame(v3(s * (w + 0.02), y + 0.08, z + 0.24)).multiply(new THREE.Matrix4().makeScale(0.16, 0.16, 0.16)), new THREE.Color(GOLD), 5, !b.far); }
    b.within(frame(v3(0, y + 0.17, z + 0.2), 0, Math.PI / 2), () => coin(b, m.gold, 0.13, 0.03, GOLD, 22));
    palmette(b, m.gold, frame(v3(0, y + g + 0.08, z + 0.24)).multiply(new THREE.Matrix4().makeScale(0.22, 0.22, 0.22)), new THREE.Color(GOLD), 7, !b.far);
  });
  // Löwenkopf auf einem Marmorblock in der Hauswand
  b.slab(m.marble, HX - 0.32, HX + 0.32, LION.y - 0.42, LION.y + 0.3, -1.4, LION.z - 0.12, marble(21), { bev: 0.04, under: true });
  b.slab(m.marble, HX - 0.4, HX + 0.4, LION.y + 0.3, LION.y + 0.38, -1.5, LION.z - 0.02, marble(22), { bev: 0.03, under: true });
  b.slab(m.marble, HX - 0.26, HX + 0.26, BASE, LION.y - 0.42, -1.4, LION.z - 0.3, marble(23), { bev: 0.03 });
  lionHead(b, m.gold, LION, 0.26);
}

// ── Hammerwerk, Band, Ofen ──────────────────────────

function buildWorks(t: UrzeitBuilder, a: Antik) {
  const { b, m, bronze } = a, iron = new THREE.Color(IRON_DARK), wood = (s: number) => shade(OAK, s, 0.08);
  // Becken unter dem Löffel, Überlauf in die Rinne
  const { x, z } = BASIN;
  for (const s of [-1, 1]) { b.slab(m.marble, x - 0.52, x + 0.52, -0.03, 0.42, z + s * 0.42 - 0.07, z + s * 0.42 + 0.07, marble(s + 30), { bev: 0.025 }); if (s < 0) b.slab(m.marble, x - 0.52, x - 0.38, -0.03, 0.42, z - 0.36, z + 0.36, marble(33), { bev: 0.025 }); else for (const f of [-1, 1]) b.slab(m.marble, x + 0.38, x + 0.52, -0.03, 0.42, z + f * 0.24 - 0.12, z + f * 0.24 + 0.12, marble(35 + f), { bev: 0.025 }); }
  b.slab(m.marble, x + 0.38, x + 0.56, -0.03, 0.28, z - 0.13, z + 0.13, marble(38), { bev: 0.02 });
  b.slab(m.marble, x - 0.4, x + 0.4, 0, 0.1, z - 0.38, z + 0.38, new THREE.Color(0x86a5a6), { bev: 0 });
  drainChannel(b, m, DRAIN, 0.26, 5720);
  // Lagerböcke der Welle
  for (const s of [-1, 1]) {
    const q = HX + s * 0.36;
    b.slab(m.marble, q - 0.13, q + 0.13, -0.03, 0.16, PIV.z - 0.36, PIV.z + 0.36, marble(s + 40), { bev: 0.02 });
    for (const f of [-1, 1]) b.beam(m.wood, v3(q, 0.12, PIV.z + f * 0.27), v3(q, PIV.y - 0.04, PIV.z + f * 0.05), 0.11, 0.12, wood(s * 3 + f), { bevel: 0.14 });
    b.slab(m.gold, q - 0.08, q + 0.08, PIV.y - 0.11, PIV.y + 0.11, PIV.z - 0.11, PIV.z + 0.11, new THREE.Color(GOLD), { bev: 0.03, under: true });
    // Führung des Stempels
    b.beam(m.bronze, v3(HX + s * 0.27, 0.8, BZ - 0.05), v3(HX + s * 0.27, 2.0, BZ - 0.05), 0.05, 0.07, iron, { bevel: 0.2 });
  }
  b.beam(m.wood, v3(HX - 0.36, 0.55, PIV.z), v3(HX + 0.36, 0.55, PIV.z), 0.09, 0.1, wood(9), { bevel: 0.15 });
  // Amboss: Steinbrücke zwischen den beiden Bändern
  b.slab(m.marble, HX - 0.34, HX + 0.34, 0.55, 0.82, BZ - 0.52, BZ + 0.52, pick(HEARTH, 1), { bev: 0.03, under: true });
  for (const s of [-1, 1]) b.slab(m.marble, HX - 0.34, HX + 0.34, -0.03, 0.55, BZ + s * 0.5 - 0.1, BZ + s * 0.5 + 0.1, pick(HEARTH, s + 4), { bev: 0.03 });
  // Bandgestell
  for (const s of [-1, 1]) {
    b.beam(m.wood, v3(X0 - 0.3, BY, BZ + s * 0.42), v3(HX - 0.34, BY, BZ + s * 0.42), 0.09, 0.15, wood(s + 12), { bevel: 0.14 }); b.beam(m.wood, v3(HX + 0.34, BY, BZ + s * 0.42), v3(X1 + 0.3, BY, BZ + s * 0.42), 0.09, 0.15, wood(s + 15), { bevel: 0.14 });
    for (const q of [X0, -1.25, X1]) { b.beam(m.wood, v3(q, -0.02, BZ + s * 0.5), v3(q, BY - 0.02, BZ + s * 0.42), 0.12, 0.12, wood(q * 3 + s), { bevel: 0.14 }); if (q !== -1.25) b.slab(m.gold, q - 0.07, q + 0.07, BY - 0.07, BY + 0.07, BZ + s * 0.42 - 0.07, BZ + s * 0.42 + 0.07, new THREE.Color(GOLD), { bev: 0.02, under: true }); }
  }
  // Goldofen: weiß verputzt, blaues Band, goldener Deckel mit Abzug
  b.within(frame(G), () => {
    turned(b, m.marble, [[GR + 0.16, -0.04], [GR + 0.16, 0.12], [GR + 0.04, 0.12], [GR + 0.04, 0.16], [GR, 0.9], [GR * 0.92, 1.3]], 34, (_k, q) => pick(HEARTH, 5740 + Math.floor(q * 2)));
    turned(b, m.marble, [[GR + 0.02, 0.88], [GR + 0.05, 0.9], [GR + 0.05, 1.02], [GR + 0.01, 1.04]], 34, () => new THREE.Color(BLUE));
    turned(b, m.gold, [[GR * 0.98, 1.28], [GR * 1.02, 1.36], [GR * 0.8, 1.56], [0.26, 1.74], [0.2, 1.8], [0.2, 2.2], [0.27, 2.24], [0.27, 2.32], [0.15, 2.32], [0.13, 2.1]], 34, (k) => new THREE.Color(k > 15 ? 0x3a2c22 : GOLD));
    b.slab(m.marble, -0.3, 0.3, 0.1, 0.66, GR - 0.12, GR + 0.1, marble(50), { bev: 0.03 }); b.slab(m.marble, -0.36, 0.36, 0.66, 0.76, GR - 0.12, GR + 0.16, marble(51), { bev: 0.02, under: true });
  });
  // Rinne aus Stein zum Band
  b.beam(m.marble, v3(G.x + GR - 0.1, 1.13, G.z + 0.05), v3(ST0 - 0.22, 1.03, BZ), 0.26, 0.08, pick(HEARTH, 7), { bevel: 0.06 });
  for (const s of [-1, 1]) b.beam(m.marble, v3(G.x + GR - 0.1, 1.2, G.z + 0.05 + s * 0.12), v3(ST0 - 0.22, 1.1, BZ + s * 0.12), 0.06, 0.14, pick(HEARTH, 8 + s), { bevel: 0.15 });
  b.beam(m.bronze, v3(-2.72, 0, 1.6), v3(-2.72, 1.06, BZ - 0.02), 0.06, 0.06, iron, { bevel: 0.2 }); b.beam(m.bronze, v3(-2.72, 0, 2.34), v3(-2.72, 1.06, BZ), 0.06, 0.06, iron, { bevel: 0.2 });
  // Schiene, durch die die Münzen rollen
  const pts = RAIL.getPoints(b.far ? 9 : 30);
  for (const s of [-1, 1]) for (const up of [0, 0.17]) b.tube(m.bronze, pts.map((p, i) => { const d = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).setY(0).normalize(); return p.clone().add(v3(-d.z * s * 0.075, up - CR, d.x * s * 0.075)); }), [0.032], up ? iron : new THREE.Color(BRONZE), 6);
  for (const k of [0.06, 0.3, 0.52, 0.76, 0.96]) { const p = RAIL.getPoint(k), d = RAIL.getTangent(k).setY(0).normalize(); for (const s of [-1, 1]) b.beam(m.bronze, v3(p.x - d.z * s * 0.16, 0, p.z + d.x * s * 0.16), v3(p.x - d.z * s * 0.09, p.y - CR + 0.18, p.z + d.x * s * 0.09), 0.045, 0.045, iron, { bevel: 0.2 }); b.beam(m.bronze, v3(p.x - d.z * 0.1, p.y - CR - 0.03, p.z + d.x * 0.1), v3(p.x + d.z * 0.1, p.y - CR - 0.03, p.z - d.x * 0.1), 0.045, 0.045, iron, { bevel: 0.2 }); }
  // Truhe, halb voll
  b.within(frame(CHEST), () => {
    const hx = 0.5, hz = 0.4, h = 0.46;
    for (const s of [-1, 1]) { b.slab(m.wood, -hx, hx, 0.02, h, s * hz - 0.035, s * hz + 0.035, wood(s + 60), { bev: 0.012 }); b.slab(m.wood, s * hx - 0.035, s * hx + 0.035, 0.02, s > 0 ? 0.2 : h, -hz, hz, wood(s + 63), { bev: 0.012 }); for (const q of [-0.34, 0.34]) b.slab(m.gold, q - 0.04, q + 0.04, 0, h + 0.01, s * hz - 0.045, s * hz + 0.045, new THREE.Color(GOLD), { bev: 0.008 }); }
    b.within(frame(v3(-hx, h, 0), Math.PI / 2, -2.15), () => { b.slab(m.wood, -hz, hz, -0.03, 0.05, 0, hx * 2, wood(67), { bev: 0.02, under: true }); for (const q of [-0.25, 0.25]) b.slab(m.gold, q - 0.04, q + 0.04, -0.04, 0.06, 0, hx * 2 + 0.01, new THREE.Color(GOLD), { bev: 0.008, under: true }); });
    b.slab(m.gold, -hx + 0.03, hx - 0.03, 0.03, 0.2, -hz + 0.03, hz - 0.03, new THREE.Color(0xc98a30), { bev: 0 });
    for (let i = 0; i < (b.far ? 5 : 34); i++) { const p = v3((hash01(i + 5760) - 0.5) * 0.72, 0, (hash01(i + 5800) - 0.5) * 0.5), y = 0.2 + 0.16 * (1 - Math.hypot(p.x / 0.5, p.z / 0.4)) + i * 0.0015; b.within(frame(p.setY(y), hash01(i + 5840) * TAU, (hash01(i + 5880) - 0.5) * 0.9, (hash01(i + 5920) - 0.5) * 0.7), () => coin(b, m.gold, b.far ? 0.26 : 0.15, 0.018, GOLDS[i % 4], 14, i)); }
  });
  // Münzsäulen auf einer Marmorbank, Goldbarren am Ofen, Kohle, Krüge
  b.within(frame(v3(3.75, 0, 1.35), -0.35), () => {
    b.slab(m.marble, -0.42, 0.42, 0.34, 0.46, -0.75, 0.75, marble(70), { bev: 0.025, under: true }); for (const s of [-1, 1]) b.slab(m.marble, -0.3, 0.3, -0.03, 0.34, s * 0.5 - 0.1, s * 0.5 + 0.1, marble(s + 72), { bev: 0.02 });
    for (const [i, [px, pz, n]] of ([[-0.14, -0.5, 9], [0.18, -0.3, 5], [-0.12, 0.02, 12], [0.17, 0.26, 7], [-0.13, 0.52, 4]] as const).entries()) for (let k = 0; k < (b.far ? 1 : n); k++) b.within(frame(v3(px + (hash01(i * 20 + k) - 0.5) * 0.03, 0.46 + (b.far ? n * 0.0225 : k * 0.045 + 0.022), pz + (hash01(i * 20 + k + 9) - 0.5) * 0.03)), () => coin(b, i % 3 === 1 ? m.bronze : m.gold, 0.15, b.far ? n * 0.0225 : 0.021, i % 3 === 1 ? SILVER : GOLDS[k % 4], 18, k));
  });
  b.within(frame(v3(-3.35, 0, 3.05), 0.5), () => { for (const s of [-1, 1]) b.beam(m.wood, v3(-0.42, 0.05, s * 0.2), v3(0.42, 0.05, s * 0.2), 0.09, 0.09, wood(s + 80), { bevel: 0.15 }); for (let j = 0; j < 4; j++) for (let k = 0; k < 4 - j; k++) bar(t, bronze, frame(v3((k - (3 - j) / 2) * 0.2, 0.1 + j * 0.1, 0), Math.PI / 2), 0.56, 0.095, 0.18, GOLD, 5960 + j * 5 + k); });
  coalHeap(t, v3(-4.05, 0, 0.75), 0.42, 0.36, 0.1, 5980);
  amphora(b, m, v3(3.3, 0, 2.95), 0.78, 5990); amphora(b, m, v3(3.7, 0, 2.7), 0.62, 5993);
  lampStand(b, m, LAMP.clone().setY(0), LAMP.y);
  paving(b, m, -2.9, 2.9, 0.4, 3.2, 0.62, 0.1, 6000, (px, pz) => !(px > 2 && pz > 2.4) && !(px < -2.3 && pz < 1.2) && !(Math.abs(px - HX) < 0.6 && pz < 0.9));
}
const LAMP = v3(-2.75, 1.25, 0.1);
/** Weg der Münzmitte durch die Schiene. */
const RAIL = new THREE.CatmullRomCurve3([v3(2.24, 0.76, BZ), v3(2.72, 0.72, 2.34), v3(2.72, 0.67, 2.98), v3(2.1, 0.63, 3.4), v3(1.0, 0.58, 3.55), v3(-0.62, 0.52, 3.52)], false, 'centripetal');

const S: AntikYard = {
  key: 'muenzpraegung-1', distance: 58,
  fires: [{ at: LAMP.clone().add(v3(0, 0.02, 0)), r: 0.15, h: 0.42, light: 5, halo: false }],
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xa89070), 0.4 * spot(x, z, 0, 1.6, 3.2)); return 0.86 + 0.14 * smoothstep(Math.hypot(x - H.x, z - H.z), 1.9, 2.7); }, 0.95);
    buildHouse(t, a); buildWorks(t, a);
    dressYard(t, R, rim, 60, 90, (x, z) => (z > 3.9 && Math.abs(x + 1.3) > 0.8) || (Math.hypot(x, z) > 4.1 && z < 2.4 && !(x < -3 && z > 0.2) && !(x > 3 && z > -0.6)));
  },
  moving: [
    {
      name: 'balken', at: PIV,
      build: (_t, a) => {
        const { b, m } = a, c = shade(OAK, 6100), z = -SPOON;
        b.beam(m.wood, v3(0, 0, -SPOON + SL - 0.1), v3(0, 0, ARM + 0.24), 0.16, 0.18, c, { bevel: 0.13 });
        for (const q of [-0.55, 0.45]) b.beam(m.gold, v3(0, 0, q - 0.05), v3(0, 0, q + 0.05), 0.18, 0.2, new THREE.Color(GOLD), { bevel: 0.13 });
        b.beam(m.bronze, v3(-0.5, 0, 0), v3(0.5, 0, 0), 0.09, 0.09, new THREE.Color(IRON_DARK), { bevel: 0.28 });
        // Löffel: Kasten aus Bronze, hinten mit niedriger Lippe
        const w = new THREE.Color(BRONZE), y0 = -0.08, y1 = 0.26;
        b.slab(m.bronze, -SW, SW, y0, y0 + 0.05, z - SL, z + SL, w, { bev: 0, under: true });
        for (const s of [-1, 1]) b.slab(m.bronze, s * SW - 0.03, s * SW + 0.03, y0, y1, z - SL, z + SL, w, { bev: 0.012 });
        b.slab(m.bronze, -SW, SW, y0, y1, z + SL - 0.05, z + SL, w, { bev: 0.012 }); b.slab(m.bronze, -SW, SW, y0, y1 - 0.08, z - SL, z - SL + 0.05, w, { bev: 0.012 });
        // Stempel: Bronzezylinder mit Bleigewicht, unten der Prägestock
        b.within(frame(v3(0, 0, ARM)), () => { turned(b, m.bronze, [[0.001, ON - PIV.y + CT], [0.17, ON - PIV.y + CT], [0.17, -0.5], [0.13, -0.47], [0.13, -0.12]], 24, (k) => new THREE.Color(k < 5 ? 0xb9c2ca : BRONZE)); turned(b, m.bronze, [[0.13, -0.12], [0.24, -0.1], [0.24, 0.24], [0.2, 0.3], [0.001, 0.31]], 24, () => new THREE.Color(0x8c98a6)); for (const y of [-0.06, 0.16]) turned(b, m.gold, [[0.242, y], [0.255, y + 0.01], [0.255, y + 0.04], [0.242, y + 0.05]], 24, () => new THREE.Color(GOLD)); });
      },
      move: (o, t) => { o.rotation.x = beamAt(cycle(t, T)); },
    },
    ...[X0, X1].map((x, i): NonNullable<AntikYard['moving']>[number] => ({
      name: `trommel${i}`, at: v3(x, BY, BZ), ry: 0,
      build: (_t, a) => { const { b, m } = a; b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(m.wood, [[0.001, -0.3], [DR - 0.02, -0.3], [DR - 0.02, 0.3], [0.001, 0.3]], 8, (q) => shade(OAK, Math.floor(q * 2))); b.lathe(m.bronze, [[0.001, -0.52], [0.045, -0.52], [0.045, 0.62], [0.001, 0.62]], 10, () => new THREE.Color(IRON_DARK)); b.within(frame(v3(0, 0.55, 0)), () => gear(b, m.gold, 0.24, 0.07, 14, new THREE.Color(GOLD))); }); },
      move: (o, t) => { o.rotation.z = -(Math.floor(t / T) + shift(cycle(t, T))) * (STEP / DR); },
    })),
  ],
};

export const muenzpraegungModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, S);

// ── Abläufe ─────────────────────────────────────────

/** Umlaufendes Band: Glieder und Schalen, `s` = Meter ab der ersten Station oben. */
function belt(g: THREE.Group, m: AntikMaterials, anims: Anim[]) {
  const LEN = X1 - X0, L = LEN * 2 + TAU * DR, N = 12, K = N * 4, gap = L / N, p = v3(0, 0, 0), e = new THREE.Euler();
  const links = swarm(g, K, (b) => { b.slab(m.bronze, -gap / 8 + 0.012, gap / 8 - 0.012, -0.018, 0.018, -0.33, 0.33, new THREE.Color(0x8a5a3a), { bev: 0.006, under: true }); });
  const dish = swarm(g, N, (b) => turned(b, m.bronze, [[0.12, 0.0], [0.2, 0.02], [0.35, 0.03], [0.36, 0.07], [0.325, 0.07], [0.315, 0.042], [0.001, 0.042]], 26, (k) => new THREE.Color(k > 7 ? 0x5a4434 : BRONZE)));
  const at = (s: number, r: number) => {
    const w = (((s + ST0 - X0) % L) + L) % L;
    if (w < LEN) { p.set(X0 + w, BY + r, BZ); e.set(0, 0, 0); return; }
    if (w < LEN + Math.PI * DR) { const q = (w - LEN) / DR; p.set(X1 + Math.sin(q) * r, BY + Math.cos(q) * r, BZ); e.set(0, 0, -q); return; }
    if (w < LEN * 2 + Math.PI * DR) { p.set(X1 - (w - LEN - Math.PI * DR), BY - r, BZ); e.set(0, 0, Math.PI); return; }
    const q = (w - LEN * 2 - Math.PI * DR) / DR; p.set(X0 - Math.sin(q) * r, BY - Math.cos(q) * r, BZ); e.set(0, 0, -Math.PI - q);
  };
  const step = (time: number) => {
    // der Abstand der Schalen ist genau ein Hub, deshalb genügt der Bruchteil
    const s = shift(cycle(time, T)) * gap;
    for (let i = 0; i < K; i++) { at(s + (i * gap) / 4, DR); links.put(i, p, e); }
    for (let i = 0; i < N; i++) { at(s + i * gap, DR + 0.012); dish.put(i, p, e); }
    links.done(); dish.done();
  };
  step(0); anims.push(step);
}

/** Gold vom Ofen bis in die Truhe: sechs Stücke hintereinander, jedes ist einen Hub weiter als das davor. */
function coins(g: THREE.Group, anims: Anim[]) {
  const way = [v3(G.x + GR - 0.02, 1.21, G.z + 0.05), v3(ST0 - 0.28, 1.1, BZ), v3(ST0 - 0.14, 1.07, BZ), v3(ST0 - 0.04, 1.0, BZ), v3(ST0, ON - 0.02, BZ)], L = wayLength(way), run = moltenMaterial(anims, 0x3a2414);
  g.add(ribbon(way, (k) => (k > 0.7 ? 0.09 : 0.15), run.mat));
  const blank = range(0, 3, 3).map(() => { const hot = hotMetal(); return { hot, o: piece(g, (b) => coin(b, hot.mat, CR, CT, GOLD, 30)) }; });
  const done = range(0, 2, 2).map(() => { const hot = hotMetal(); return { hot, o: piece(g, (b) => { coin(b, hot.mat, CR, CT, GOLD, 30); smallOwl(b, hot.mat, CR, CT * 0.8, GOLD); b.within(frame(v3(0, 0, 0), 0, Math.PI), () => smallOwl(b, hot.mat, CR, CT * 0.8, GOLD)); }) }; });
  const LR = RAIL.getLength(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), up = v3(0, 1, 0), start = RAIL.getPoint(0), p = v3(0, 0, 0);
  const on = (o: THREE.Object3D, s: number) => { o.position.set(ST0 + s * STEP, ON, BZ); };
  const step = (time: number) => {
    const t = cycle(time, T), s = shift(t), struck = t > HIT;
    run.set(clamp((t - 1.15) * 1.7, 0, L + 0.1), t < 2.9 ? -1 : (t - 2.9) * 1.9, 1);
    // 0: füllt sich in der Schale; 1 und 2: kühlen ab; 3: unter dem Stempel
    const grow = Math.sqrt(clamp((t - 1.6) / 1.9, 0, 1));
    blank[0].o.visible = t > 1.6; blank[0].o.scale.set(Math.max(0.05, grow), Math.max(0.2, grow), Math.max(0.05, grow)); on(blank[0].o, 0); blank[0].hot.set(1);
    for (const i of [1, 2, 3]) { on(blank[i].o, i - 1 + s); blank[i].hot.set(1 - (i - 1 + t / T) * 0.27); }
    blank[3].o.visible = !struck;
    // fertige Münzen: unter dem Stempel, auf dem Weg zum Ende, in der Schiene
    done[0].o.visible = struck; on(done[0].o, 3); done[0].hot.set(lerp(0.36, 0.2, clamp((t - HIT) / (T - HIT), 0, 1)));
    done[1].o.quaternion.identity(); done[1].hot.set(0.2 * (1 - clamp(t / T, 0, 1))); on(done[1].o, 2 + s + 1);
    const o = done[2].o, x = ST0 + (4 + s) * STEP, drop = 0.72;
    done[2].hot.set(0); o.visible = t < 5.1;
    if (t < drop) { o.position.set(Math.min(x, X1 + 0.06), ON, BZ); o.quaternion.identity(); return; }
    // aufrichten, dann rollen: Achse quer zum Weg
    const k = clamp((t - drop - 0.22) / 3.0, 0, 1), d = LR * Math.pow(k, 1.25), f = clamp(d / LR, 0, 1), dir = RAIL.getTangentAt(f).setY(0).normalize(), axis = v3(dir.z, 0, -dir.x);
    q0.setFromUnitVectors(up, axis); q1.setFromAxisAngle(axis, d / CR); q0.premultiply(q1);
    const fall = clamp((t - drop) / 0.22, 0, 1);
    if (fall < 1) { p.set(X1 + 0.06, ON, BZ).lerp(start, fall); p.y += 0.12 * fall * (1 - fall) * 4 * 0.5; o.position.copy(p); o.quaternion.identity().slerp(q0, fall); return; }
    o.position.copy(RAIL.getPointAt(f)); o.quaternion.copy(q0);
    const land = t - drop - 3.22;
    if (land > 0) { const w = clamp(land / 0.35, 0, 1), sink = smoothstep(land, 0.5, 1.1); o.position.lerp(p.set(CHEST.x + 0.08, 0.4, CHEST.z), w).setY(lerp(0.52, 0.38, w * w) - sink * 0.2); q1.setFromEuler(new THREE.Euler(0.12, 0.6, 0.1)); o.quaternion.slerp(q1, w); }
  };
  step(0); anims.push(step);
  sparks(g, anims, { n: 26, at: v3(HX, ON + 0.03, BZ), dir: v3(0, 0.45, 0.4), spread: 1.6, speed: 2.1, life: 0.5, seed: 6200, age: (t) => { const a = cycle(t, T) - HIT; return a < 0 || a > 0.7 ? -1 : a; } });
}

/** Wasser: vom Löwenkopf in den Löffel, beim Kippen in das Becken und durch die Rinne davon. */
function water(g: THREE.Group, anims: Anim[]) {
  const mat = waterMaterial(anims, 1.6), still = poolMaterial(anims), fall = ribbon([v3(0, 0, 0), v3(0, -0.02, 0.1), v3(0, -0.12, 0.17), v3(0, -0.4, 0.23), v3(0, -1, 0.26)], 0.13, mat);
  live(fall); g.add(fall);
  const arm = new THREE.Group(), level = sheet([[-SW + 0.03, -SL + 0.04], [SW - 0.03, -SL + 0.04], [SW - 0.03, SL - 0.05], [-SW + 0.03, SL - 0.05]], still);
  live(arm); arm.position.copy(PIV); level.position.z = -SPOON; arm.add(level); g.add(arm);
  const spill = ribbon([v3(0, 0.06, 0.12), v3(0, 0, 0), v3(0, -0.12, -0.06), v3(0, -0.45, -0.1), v3(0, -1, -0.11)], 0.34, mat); live(spill); g.add(spill);
  const pond = sheet([[-0.4, -0.37], [0.4, -0.37], [0.4, 0.37], [-0.4, 0.37]], still); g.add(pond);
  g.add(ribbon([v3(HX + 0.3, 0.3, -0.42), v3(HX + 0.54, 0.3, -0.42), v3(HX + 0.6, 0.24, -0.42), v3(HX + 0.63, 0.1, -0.42)], 0.2, mat), drainWater(DRAIN, 0.26, mat));
  const X = v3(1, 0, 0), lip = v3(0, 0, 0);
  const step = (time: number) => {
    const t = cycle(time, T), q = beamAt(t), full = track(t, [[0.4, 1], [1.9, 0], [HIT, 0.04], [T, 1]]);
    arm.rotation.x = q; level.position.y = lerp(-0.02, 0.17, full); level.visible = full > 0.05;
    const y = PIV.y + SPOON * Math.sin(q) + level.position.y;
    fall.position.set(HX, LION.y - 0.03, LION.z + 0.12); fall.scale.y = fall.position.y - y;
    const flow = smoothstep(t, 0.35, 0.6) * (1 - smoothstep(t, 1.6, 2.0));
    spill.visible = flow > 0.02; lip.set(0, 0.17, -SPOON - SL).applyAxisAngle(X, q).add(PIV);
    spill.position.copy(lip); spill.scale.set(Math.max(0.05, flow), Math.max(0.1, lip.y - 0.32), 1);
    pond.position.set(HX, 0.3 + 0.03 * smoothstep(t, 0.6, 1.8) * (1 - smoothstep(t, 2.0, 4.0)), -0.42);
  };
  step(0); anims.push(step);
}

/** Münzprägung fürs Spiel: Gold, Wasser, Funken, Feuer und Rauch als Effekte. */
export function buildMuenzpraegung(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), m = antikMaterials(kit, daylight);
  kilnFire(g, kit, daylight, anims, [{ at: G.clone().add(v3(0, 0.14, GR + 0.11)), ry: 0, w: 0.2, h: 0.44, deep: 0.5, flame: 0.4 }]);
  belt(g, m, anims); coins(g, anims); water(g, anims);
  addSoftSmoke(g, daylight, anims, G.clone().setY(2.35), { opacity: 0.32, size: 0.6, height: 2.2, tone: 0.92 });
  return g;
}
