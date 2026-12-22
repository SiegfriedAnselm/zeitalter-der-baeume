// Seilerei (Epoche 2, s_ropery): vorn die Seilbahn über die ganze Breite. Links drehen drei Kurbeln je eine Litze, in der Mitte laufen sie
// durch das Leitholz zusammen, rechts zieht ein Gewicht am fertigen Seil. Dahinter ein langes Haus mit geschwungenem Firstdach: links die
// Kammer aus Lehm, rechts die offene Halle voller Faserzöpfe. Davor Seilringe, Seiltrommel, Hechelbank und Röstbottich.
// Alles in Metern (Fußabdruck 5 m), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { DYES, FIBER, laidRope, ropeLadder, ropePile, spool, tress } from './fasern';
import { daubDots, daubSpiral, daubStripe, daubWall, doorFrame, flatWall, lashing, log, OCHRE as RED, POLE, pot, ridgeRoll, SPLIT, thatch, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { sheaf } from './lager';
import { trough, WATER } from './landbau';
import { frame, pol, range, shade, soft, v3 } from './teile';
import { basket, BONE, dressYard, peeled, ROPE, seat, yard, type UrzeitBuilder } from './urzeit';
import { buildWorkYard, yardModel, type Moving, type WorkYard } from './werkhof';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 4.9;
const rim = (a: number) => 4.6 + 0.13 * Math.sin(a * 5 + 1) + (soft(Math.cos(a) * 3.5 + 10, Math.sin(a) * 3.5 + 10, 901) - 0.5) * 0.4;
const X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);
/** Haus: halbe Länge, Tiefe, Kammer bis `mid`, Traufen, First in der Mitte und Anstieg des Firsts zu den Giebeln. */
const H = { w: 3.0, z0: -3.3, z1: -1.35, mid: -0.75, ridge: -2.32, top: 3.35, rise: 0.75, eaveF: -0.8, yF: 1.95, eaveB: -3.75, yB: 1.6 };
const HL = H.w * 2 + 1.0, topAt = (x: number) => H.top + H.rise * Math.pow(Math.abs(x) / (HL / 2), 2.2);
/** Unterkante des Dachs. */
const under = (x: number, z: number) => (z > H.ridge ? lerp(topAt(x), H.yF, (z - H.ridge) / (H.eaveF - H.ridge)) : lerp(topAt(x), H.yB, (H.ridge - z) / (H.ridge - H.eaveB)));
/** Seilbahn: Achse, Kurbelbock, Leitholz, Ende. */
const B = { z: 0.75, y: 1.08, x0: -3.75, cone: 0.35, x1: 3.55, fan: 0.34 };
const STRAND: [number, number][] = [[-1, DYES.red], [0, FIBER[0]], [1, DYES.teal]];

function buildHouse(t: UrzeitBuilder, x: Ctx) {
  const { hi } = t, D = H.z1 - H.z0, W = H.mid + H.w, tint = 0xf5d3a0, front = flatWall(v3(-H.w, 0, H.z1), v3(H.mid, 0, H.z1)), left = flatWall(v3(-H.w, 0, H.z0), v3(-H.w, 0, H.z1)), back = flatWall(v3(H.mid, 0, H.z0), v3(-H.w, 0, H.z0)), right = flatWall(v3(H.mid, 0, H.z1), v3(H.mid, 0, H.z0));
  const door = { s: 1.55, y: 0.05, w: 0.86, h: 1.62, door: true }, win = { s: 0.52, y: 0.95, w: 0.42, h: 0.42 }, off = (s: number) => [door, win].some((q) => Math.abs(s - q.s) < q.w / 2 + 0.16);
  daubWall(x, front, { s0: 0, s1: W, top: under(-1.9, H.z1) - 0.05, seed: 101000, tint, holes: [door, win], dado: [0.36, 0xc98a3c], cell: 0.28 });
  doorFrame(x, front, door, 101010, 0.09);
  daubStripe(x, front, 0.1, W - 0.1, 0.56, 0.05, RED, off, 0.07, 0.24); daubDots(x, front, 0.12, W - 0.12, 1.96, 0.03, 0.16, RED);
  daubWall(x, left, { s0: 0, s1: D, top: (s) => under(-H.w, H.z0 + s) - 0.05, seed: 101020, tint, dado: [0.36, 0xc98a3c], cell: 0.28 });
  daubSpiral(x, left, D * 0.5, 1.2, 0.44, RED); daubSpiral(x, left, D * 0.5, 2.5, 0.24, 0x5a3626, { dir: -1 }); daubStripe(x, left, 0.1, D - 0.1, 1.86, 0.05, 0x5a3626, undefined, 0.07, 0.26);
  daubWall(x, back, { s0: 0, s1: W, top: under(-1.9, H.z0) - 0.05, seed: 101030, tint, dado: [0.36, 0xc98a3c], posts: 1.1, cell: 0.32, bare: [{ s: 1.5, y: 0.85, rs: 0.36, ry: 0.34 }] });
  daubWall(x, right, { s0: 0, s1: D, top: (s) => under(H.mid, H.z1 - s) - 0.05, seed: 101040, tint, dado: [0.36, 0xc98a3c], cell: 0.32 });
  // Pfosten, Pfetten, hohe Firstsäulen an den Giebeln
  for (const [i, px] of [-H.w, H.mid, 1.15, H.w].entries()) for (const z of [H.z1, H.z0]) {
    const y = under(px, z) - 0.12;
    log(x, v3(px, -0.05, z), v3(px, y, z), 0.12, 0.1, POLE, 101050 + i * 2 + z, 0.012); if (i > 1) lashing(x, v3(px, y - 0.05, z), X, 0.13, 101060 + i + z, 5);
    if (i > 1) for (let k = 0; k < (hi ? 5 : 2); k++) t.pebble(pol(k * 1.26, 0.18, 0.05).add(v3(px, 0, z)), 0.12, 0.09, 0.11, 101070 + k + i * 6 + z);
  }
  log(x, v3(H.w, -0.05, H.ridge), v3(H.w, topAt(H.w) - 0.1, H.ridge), 0.14, 0.11, POLE, 101100, 0.01, 'none');
  for (const z of [H.z1, H.z0]) log(x, v3(-H.w - 0.35, under(0, z) - 0.1, z), v3(H.w + 0.35, under(0, z) - 0.08, z), 0.085, 0.08, POLE, 101104 + z, 0.008, 'both');
  if (hi) for (let i = 0; i < 6; i++) { const px = lerp(H.mid + 0.3, H.w + 0.3, i / 5); log(x, v3(px, under(px, H.eaveF) - 0.05, H.eaveF), v3(px, topAt(px) - 0.06, H.ridge), 0.045, 0.04, POLE, 101110 + i, 0.006, 'both'); log(x, v3(px, under(px, H.eaveB) - 0.05, H.eaveB), v3(px, topAt(px) - 0.06, H.ridge), 0.045, 0.04, POLE, 101120 + i, 0.006, 'both'); }
  const o = { S: HL, closed: false, density: 0.5, cell: 0.26, thick: 0.18 }, h = HL / 2;
  thatch(x, (s, k) => v3(s - h, lerp(H.yF + 0.1 * Math.pow((s - h) / h, 2), topAt(s - h), k), lerp(H.eaveF, H.ridge, k)), { ...o, courses: 6, run: 2.2, seed: 101200 });
  thatch(x, (s, k) => v3(h - s, lerp(H.yB + 0.1 * Math.pow((s - h) / h, 2), topAt(h - s), k), lerp(H.eaveB, H.ridge, k)), { ...o, courses: 6, run: 2.3, seed: 101300 });
  ridgeRoll(x, (k) => { const px = lerp(-h - 0.12, h + 0.12, k); return v3(px, topAt(px) + 0.19, H.ridge); }, Z, 0.15, 5, 101400);
  // Windbretter an den Giebeln, oben gekreuzt und rot bemalt
  for (const s of [-1, 1]) for (const f of [-1, 1]) { const px = s * (h + 0.05), e = v3(px, topAt(h) + 0.62, H.ridge - f * 0.3), a = v3(px, under(h, f > 0 ? H.eaveF : H.eaveB) - 0.02, f > 0 ? H.eaveF + 0.05 : H.eaveB - 0.05); x.b.beam(t.m.wood, a, e, 0.05, 0.13, shade(f * s > 0 ? 0xd9a066 : 0xcf8a50, 101410 + s + f, 0.06), { up: X, bevel: 0.15 }); }
}

/** Offene Halle: Stangen voller Faserzöpfe (die vorderen sind bewegte Teile), Garben und Ringe. */
const HANG = [1.35, 1.72, 2.1, 2.47].map((px, i) => ({ at: v3(px, 1.82, -1.32), color: [null, DYES.red, null, DYES.teal][i] as number | null }));
function buildHallParts(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  log(x, v3(H.mid, 1.86, -2.5), v3(H.w + 0.2, 1.86, -2.5), 0.045, 0.04, POLE, 101500, 0.008, 'both');
  for (let i = 0; i < (hi ? 10 : 4); i++) b.within(frame(v3(lerp(H.mid + 0.3, H.w - 0.15, i / (hi ? 9 : 3)), 1.86, -2.5), (hash01(i) - 0.5) * 0.4), () => tress(t, 1.1 + hash01(i + 3) * 0.3, 0.13, [null, null, DYES.sun, null, DYES.red][i % 5], 101510 + i * 17, 45));
  for (const [i, px] of [-0.35, 0.05, 0.45, 2.6].entries()) b.within(frame(v3(px, 0, -3.0), hash01(i), -0.1), () => sheaf(t, 1.5, 0.19, 101700 + i * 13, { plume: true, blades: 45 }));
  // Fertige Ware im Regal am Boden
  ropePile(t, v3(0.1, 0, -1.95), 0.36, 0.04, 6, ROPE, 101750); ropePile(t, v3(1.0, 0, -2.2), 0.38, 0.045, 4, DYES.red, 101751); ropePile(t, v3(1.0, 0.36, -2.2), 0.32, 0.04, 4, ROPE, 101752); ropePile(t, v3(2.0, 0, -2.2), 0.4, 0.045, 5, DYES.teal, 101753);
  // Strickleiter am Giebel, Seilbunde am vorderen Pfosten
  b.within(frame(v3(H.w + 0.2, 2.0, -1.9), Math.PI / 2), () => ropeLadder(t, 1.75, 0.42, 101800));
  for (const [i, [px, py, c]] of ([[1.15, 1.3, ROPE], [1.15, 0.82, DYES.red]] as const).entries()) if (hi) for (let k = 0; k < 4; k++) t.tube(m.rope, range(0, Math.PI * 2, 16).slice(0, 16).map((a) => v3(px + Math.sin(a) * (0.14 + k * 0.008), py + Math.cos(a) * (0.2 + k * 0.01), H.z1 + 0.14 + k * 0.03)), 0.019, Z, shade(c, i + k, 0.08), { sides: 5, closed: true, vScale: 8 });
}

/** Feste Teile der Seilbahn: Kurbelbock, Stützböcke, Leitholz auf dem Schlitten, Zugbock mit Umlenkung. */
function buildWalk(t: UrzeitBuilder, x: Ctx) {
  const { b, m } = t, { z, y, x0, cone, x1, fan } = B;
  // Kurbelbock: zwei Pfosten, dazwischen das Lochbrett
  for (const s of [-1, 1]) { log(x, v3(x0, -0.05, z + s * 0.62), v3(x0, y + 0.55, z + s * 0.62), 0.095, 0.08, POLE, 101900 + s, 0.008); log(x, v3(x0 + 0.62, 0, z + s * 0.62), v3(x0 + 0.02, y - 0.1, z + s * 0.62), 0.055, 0.05, POLE, 101904 + s, 0.006, 'none'); for (let k = 0; k < 4; k++) t.pebble(pol(k * 1.57 + 0.4, 0.17, 0.05).add(v3(x0, 0, z + s * 0.62)), 0.12, 0.09, 0.11, 101910 + k + s * 5); }
  b.block(m.wood, x0, y, z, 0.075, 0.26, 1.46, shade(0xcf8a50, 101920, 0.05), 'z', 0.12);
  log(x, v3(x0, y + 0.42, z - 0.85), v3(x0, y + 0.42, z + 0.85), 0.06, 0.055, POLE, 101921, 0.006, 'both'); for (const s of [-1, 1]) lashing(x, v3(x0, y + 0.42, z + s * 0.62), Z, 0.1, 101922 + s, 5);
  // Stützböcke mit Zinken: halten die Litzen auseinander
  for (const [i, k] of [0.32, 0.66].entries()) {
    const px = lerp(x0, cone, k), w = fan * (1 - k) + 0.12;
    for (const s of [-1, 1]) log(x, v3(px, -0.05, z + s * 0.34), v3(px, y - 0.1, z + s * 0.16), 0.045, 0.04, POLE, 101930 + i * 3 + s, 0.005, 'none');
    b.block(m.wood, px, y - 0.1, z, 0.07, 0.07, w * 2 + 0.2, shade(SPLIT, 101940 + i), 'z', 0.15);
    for (const q of [-1.5, -0.5, 0.5, 1.5]) log(x, v3(px, y - 0.1, z + q * (fan * (1 - k) + 0.05)), v3(px, y + 0.14, z + q * (fan * (1 - k) + 0.05)), 0.018, 0.015, POLE, 101950 + q, 0);
  }
  // Zugbock: das Seil läuft über die Gabel, daran hängt der Stein (bewegtes Teil)
  for (const s of [-1, 1]) log(x, v3(x1 + 0.08, -0.05, z + s * 0.45), v3(x1, y + 0.36, z - s * 0.1), 0.08, 0.065, POLE, 101960 + s, 0.008);
  log(x, v3(x1 - 0.6, 0, z), v3(x1 - 0.02, y - 0.12, z), 0.05, 0.045, POLE, 101964, 0.006, 'none'); lashing(x, v3(x1, y + 0.1, z), X, 0.13, 101965, 6);
  log(x, v3(x1, y - 0.09, z - 0.3), v3(x1, y - 0.09, z + 0.3), 0.05, 0.05, POLE, 101966, 0, 'both');
}

/** Bewegte Teile der Seilbahn: drei Litzen mit Kurbel, Leitholz, Seil, Gewicht. */
const STEP = Math.atan2(B.fan, B.cone - B.x0), LEN = Math.hypot(B.cone - B.x0, B.fan);
const WALK: Moving[] = [
  ...STRAND.map(([q, color], i): Moving => ({
    name: `litze${i}`, at: v3(B.x0, B.y, B.z + q * B.fan), ry: q * STEP,
    build: (t, x) => {
      const { b, m } = t;
      b.within(frame(v3(0.05, 0, 0)), () => laidRope(t, LEN - 0.02, 0.042, [color, new THREE.Color(color).lerp(new THREE.Color(0xfff0d0), 0.35).getHex(), color], 0.26, 102000 + i));
      // Achse und Kurbel links vom Brett
      log(x, v3(-0.3, 0, 0), v3(0.12, 0, 0), 0.03, 0.03, 0x8a5a36, 102010 + i, 0, 'both');
      b.block(m.wood, -0.26, 0.11, 0, 0.045, 0.3, 0.06, shade(SPLIT, i, 0.08), 'y', 0.15); log(x, v3(-0.44, 0.22, 0), v3(-0.25, 0.22, 0), 0.026, 0.024, color, 102020 + i, 0, 'both');
    },
    move: (o, t) => { o.rotation.x = -t * 2.6; },
  })),
  {
    name: 'seil', at: v3(B.cone + 0.1, B.y, B.z),
    build: (t) => laidRope(t, B.x1 - B.cone - 0.12, 0.068, [DYES.red, FIBER[0], DYES.teal], 0.42, 102100),
    move: (o, t) => { o.rotation.x = t * 1.3; },
  },
  {
    name: 'leitholz', at: v3(B.cone, 0, B.z),
    build: (t, x) => {
      const { b, m, hi } = t;
      b.within(frame(v3(0, B.y, 0), 0, 0, -Math.PI / 2), () => b.lathe(m.wood, [[0.001, -0.17], [0.15, -0.16], [0.165, -0.1], [0.075, 0.14], [0.05, 0.18], [0.001, 0.185]], hi ? 20 : 18, (_, k) => shade(k > 1 && k < 3 ? 0xc4562f : 0xe6b67c, k, 0.05)));
      for (const s of [-1, 1]) log(x, v3(0, 0.12, s * 0.3), v3(0, B.y + 0.03, s * 0.1), 0.04, 0.034, POLE, 102200 + s, 0.004);
      for (const s of [-1, 1]) t.tube(m.wood, range(-0.45, 0.45, hi ? 8 : 2).map((k) => v3(k, 0.06 + Math.pow(Math.max(0, Math.abs(k) - 0.28), 2) * 4, s * 0.3)), 0.04, Y, peeled(102210 + s), { sides: hi ? 7 : 4 });
      for (const k of [-0.2, 0.2]) b.block(m.wood, k, 0.12, 0, 0.09, 0.05, 0.72, shade(SPLIT, k * 9), 'z', 0.12);
      if (hi) { t.pebble(v3(0.02, 0.24, 0.02), 0.16, 0.11, 0.13, 102220); t.coil(v3(0, B.y - 0.12, 0), Y, 0.13, 3, 0.014, 102221); }
    },
    move: (o, t) => { o.rotation.z = 0.012 * Math.sin(t * 2.6); },
  },
  {
    name: 'gewicht', at: v3(B.x1, B.y, B.z),
    build: (t) => {
      const { m, hi } = t, c = new THREE.Color(ROPE);
      t.tube(m.rope, [v3(-0.12, 0.005, 0), v3(0, 0.035, 0), v3(0.1, -0.02, 0), v3(0.15, -0.12, 0), v3(0.16, -0.36, 0)], 0.045, Z, c, { sides: hi ? 7 : 4, vScale: 4 });
      t.b.blob(m.stone, v3(0.16, -0.58, 0), 0.19, 0.23, 0.17, new THREE.Color(0xd6bf9c), 5, 0.9, hi ? 0.04 : 0, hi ? 18 : 6, hi ? 11 : 4);
      if (hi) for (const a of [0, Math.PI / 2]) t.tube(m.rope, range(0, Math.PI * 2, 18).slice(0, 18).map((f) => v3(0.16 + Math.sin(f) * 0.195 * Math.cos(a), -0.58 + Math.cos(f) * 0.24, Math.sin(f) * 0.18 * Math.sin(a))), 0.016, v3(Math.sin(a), 0.01, -Math.cos(a)), shade(ROPE, a), { sides: 4, closed: true });
    },
    move: (o, t) => { o.rotation.z = 0.05 * Math.sin(t * 1.3); o.position.y = 0.02 * Math.sin(t * 0.7); },
  },
];

/** Vorplatz: große Seilringe, Trommel, Hechelbank, Röstbottich. */
function buildFront(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t;
  ropePile(t, v3(2.3, 0, 2.55), 0.62, 0.062, 6, ROPE, 102300); ropePile(t, v3(3.45, 0, 2.05), 0.4, 0.05, 5, DYES.red, 102301); ropePile(t, v3(1.35, 0, 3.25), 0.36, 0.045, 4, DYES.teal, 102302);
  spool(t, x, v3(-0.05, 0, 3.05), 0.25, 0.4, 0.85, ROPE, 102310);
  // Hechelbank: Brett mit Knochenzähnen, durch die der Bast gezogen wird
  b.within(frame(v3(-1.75, 0, 2.6), 0.3), () => {
    for (const s of [-1, 1]) for (const f of [-1, 1]) log(x, v3(s * 0.52, 0, f * 0.2), v3(s * 0.46, 0.55, f * 0.12), 0.042, 0.038, POLE, 102320 + s * 3 + f, 0.005, 'none');
    b.block(m.wood, 0, 0.59, 0, 1.3, 0.08, 0.34, shade(SPLIT, 102325, 0.08), 'x', 0.14);
    if (hi) for (let i = 0; i < 24; i++) b.beam(m.stone, v3(-0.44 + (i % 8) * 0.045, 0.62, -0.09 + Math.floor(i / 8) * 0.08), v3(-0.44 + (i % 8) * 0.045, 0.8, -0.09 + Math.floor(i / 8) * 0.08), 0.017, 0.017, shade(BONE, i, 0.08), { w1: 0.004, h1: 0.004, bevel: 0 });
    b.within(frame(v3(-0.26, 0.76, 0.02), Math.PI / 2, -1.2), () => tress(t, 1.0, 0.1, null, 102330, 70));
    b.within(frame(v3(0.4, 0.66, 0.05), 0.4, Math.PI / 2), () => tress(t, 0.55, 0.09, DYES.sun, 102340, 40));
  });
  seat(t, v3(-1.95, 0, 3.4), 0.3, 0.75, 0.16, 102350);
  // Röstbottich: Bast weicht im Wasser
  b.within(frame(v3(-3.4, 0, 2.15), 1.0), () => { trough(t, 1.7, 0.33, 102360, WATER); for (let i = 0; i < (hi ? 5 : 2); i++) b.within(frame(v3(-0.5 + i * 0.25, 0.5, 0.2), (hash01(i) - 0.5) * 0.3, -1.25), () => tress(t, 0.62, 0.08, [0xb9b06a, null, 0xa9a45c][i % 3], 102370 + i * 11, 26)); });
  pot(x, 'jar', 'brown', v3(-2.65, 0, 1.55), 0.5, 102400); pot(x, 'bowl', 'red', v3(3.75, 0, 0.0), 0.16, 102401);
  // Körbe mit Knäueln
  for (const [i, [px, z]] of ([[0.75, 1.85], [3.05, 3.2]] as const).entries()) b.within(frame(v3(px, 0, z)), () => { basket(t, 0.25, 0.27, 102410 + i, false, [DYES.red, FIBER[0]][i]); if (hi) for (let k = 0; k < 6; k++) { const c = [DYES.red, FIBER[0], DYES.teal, DYES.sun][(k + i) % 4], p = pol(k * 2.4, k ? 0.13 : 0, 0.26 + (k ? 0 : 0.07)); b.blob(m.rope, p, 0.088, 0.08, 0.088, shade(c, k), k, 1, 0.02, 12, 8); t.coil(p, v3(hash01(k) - 0.5, 0.5, hash01(k + 4) - 0.5).normalize(), 0.084, 4, 0.011, k); } });
}

const YARD: WorkYard = {
  key: 'seilerei-1', distance: 48, seed: 102900, motif: 'rope', sign: v3(-2.85, 0, 3.45), signH: 2.95, torches: [v3(-4.35, 0, 0.0), v3(4.2, 0, 1.6)],
  fill: (t, x) => {
    const worn = new THREE.Color(0xe8cfa2);
    // Ausgetretener Gang entlang der Seilbahn
    yard(t, R, rim, (px, z, c) => { c.lerp(worn, 0.5 * (1 - smoothstep(Math.abs(z - 1.35), 0.2, 0.75)) * (1 - smoothstep(Math.abs(px), 3.4, 4.3))); return 1.12; });
    buildHouse(t, x); buildHallParts(t, x); buildWalk(t, x); buildFront(t, x);
    log(x, v3(1.0, 1.82, -1.32), v3(2.85, 1.82, -1.32), 0.04, 0.036, POLE, 102910, 0.006, 'both');
    dressYard(t, R, rim, 70, 70, (px, z) => Math.hypot(px, z) < R - 0.1 && !(Math.abs(px) < H.w + 0.2 && z < H.z1 + 0.1 && z > H.z0 - 0.2));
  },
  moving: [
    ...WALK,
    ...HANG.map((h, i): Moving => ({ name: `zopf${i}`, at: h.at, build: (t) => tress(t, 1.05, 0.14, h.color, 102950 + i * 21, 80), move: (o, t) => { o.rotation.x = 0.06 * Math.sin(t * 1.2 + i * 0.9); o.rotation.z = 0.025 * Math.sin(t * 1.9 + i); } })),
  ],
};

export const seilereiModel = (kit: BauKit, far = false): THREE.Group => yardModel(kit, far, YARD);
/** Seilerei fürs Spiel: Die Kurbeln drehen die Litzen, das fertige Seil dreht sich gegenläufig. */
export const buildSeilerei = (kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group => buildWorkYard(kit, daylight, anims, YARD);
