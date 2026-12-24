// Lagerfeuer, Ausbaustufen 2–6 (k_fire). Immer dasselbe Bild: Feuer in der Mitte, darüber der Braten am Spieß, ringsum Sitzplätze, vorn offen.
// Das Dach darüber wächst mit den Epochen: 2 Flechtwand mit Ringdach aus Stroh, 3 Säulenring um den bemalten Herd (wie im Megaron von Mykene),
// 4 Rundtempel mit offenem Scheitel (Tholos, Herd der Hestia), 5 achteckige gotische Küchenhalle aus Stein mit Rauchlaterne (Vorbild Abbot's Kitchen, Glastonbury),
// 6 Loggia mit Kuppel, in der heiße Luft über einen Flügel den Spieß dreht (Bratenwender nach Leonardo). Meter (Platz 2,5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import { amphora, BAND, bench, column as doric, garland, GOLD, IVORY, marble, offering, PAVING, TILES } from './antike';
import { arcRoof } from './esse';
import { BLACK, BLUE, BRONZE, column, CREAM, horns, LIMESTONE, OCHRE, PLASTER, RED, STONE_TONES, WOOD } from './bronze';
import { clayOven, daubSpiral, daubStripe, daubWall, log, OCHRE as EARTH_RED, POLE, pot, roundWall, STRAW, thatch, tube, type WallSurface } from './jungstein';
import { hash01 } from './kit';
import { arcSlab, arcStones, ringBand, ringEntablature, roundPaving } from './kultur';
import { buildSpit } from './lagerfeuer';
import { crockets, finial, pinnacle } from './gotik';
import { cornice, OAK, QUOIN, treeShield, wall } from './mittelalter';
import { ASHLAR_TONES, arcade, balustrade, BLUE as REN_BLUE, dome, domeLantern, PAVE_TONES, slimColumn, star, starCornice, stoneArch, tone } from './renaissance';
import { corner, eachSide, openFire, polyRoof, polySlab, sideWidth, type Kits, type Stages } from './stufen';
import { barrel, frame, pick, pol, range, shade, soft, TAU, v3 } from './teile';
import { basket, dressYard, firewood, fireplace, seat, yard } from './urzeit';

const { lerp } = THREE.MathUtils;

const R = 2.46, rim = (a: number) => 2.3 + 0.08 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 141) - 0.5) * 0.3;
const TURN = 0.55;
/** Höhe des Feuers und der Spießachse je Stufe. */
const FIRE = [0, 0, 0.16, 0.3, 0.52, 0.56, 0.6], SPIT = (n: number) => FIRE[n] + 0.9;

const ground = ({ t }: Kits, tufts = 44) => { yard(t, R, rim, (x, z, c) => { const r = Math.hypot(x, z); c.lerp(new THREE.Color(0xe6cfa2), 0.4 * Math.exp(-Math.pow((r - 1.3) / 0.35, 2))); }); dressYard(t, R, rim, 34, tufts, (x, z) => Math.hypot(x, z) > 2.1 && !(Math.abs(x) < 0.6 && z > 0)); };
/** Ständer mit Gabel, auf dem der Spieß liegt. */
function stands({ b, t, a, M, far }: Kits, n: number, y0: number, kind: 'fork' | 'bronze' | 'iron') {
  const y = SPIT(n), mat = kind === 'bronze' ? a.m.bronze : M.m.iron, c = new THREE.Color(kind === 'bronze' ? BRONZE : 0x77726e);
  for (const s of [-1, 1]) {
    const x = s * 0.88;
    if (kind === 'fork') { t.log(v3(x + s * 0.02, y0 - 0.05, 0), v3(x, y - 0.06, 0), 0.045, 0.038, { mat: t.m.wood, tint: shade(POLE, 3 + s), seed: 30 + s, seg: 10, rings: 5 }); for (const z of [-1, 1]) t.log(v3(x, y - 0.1, 0), v3(x, y + 0.13, z * 0.1), 0.03, 0.022, { mat: t.m.wood, tint: shade(POLE, 5 + z), seed: 33 + z, seg: 8 }); t.coil(v3(x, y - 0.14, 0), v3(0, 1, 0), 0.042, 4, 0.012, 34 + s); continue; }
    b.beam(mat, v3(x, y0, 0), v3(x, y - 0.03, 0), 0.06, 0.06, c, { bevel: 0.2 });
    for (const z of [-1, 1]) { b.beam(mat, v3(x, y - 0.05, 0), v3(x, y + 0.09, z * 0.07), 0.035, 0.035, c, { bevel: 0.2 }); b.beam(mat, v3(x, y0 + 0.02, z * 0.2), v3(x, y0 + 0.18, 0), 0.04, 0.04, c, { bevel: 0.2 }); }
    if (!far) { b.blob(mat, v3(x, y0 + (y - y0) * 0.5, 0), 0.055, 0.07, 0.055, c, 1, 1, 0, 9, 6); }
  }
}
/** Der Braten dreht sich; auf jeder Stufe kommt links und rechts Geflügel dazu. */
const roast = (n: number, speed = TURN) => ({
  name: 'spiess', at: v3(0, SPIT(n), 0),
  build: ({ t, b, far }: Kits) => {
    buildSpit(t);
    if (n > 2) for (const s of [-1, 1]) for (const k of n > 4 ? [0, 1] : [0]) b.within(frame(v3(s * (0.4 + k * 0.19), 0, 0), 0, k * 1.6), () => {
      b.blob(t.m.stone, v3(0, 0, 0), 0.075, 0.085, 0.07, shade(0xc88444, n + s, 0.08), 3 + s, 0.95, 0.03, 12, 8);
      if (!far) for (const z of [-1, 1]) { b.blob(t.m.stone, v3(0.02, -0.055, z * 0.055), 0.028, 0.05, 0.028, shade(0xb5683a, z, 0.08), z, 1, 0.04, 8, 6); b.blob(t.m.stone, v3(0.03, -0.11, z * 0.07), 0.012, 0.03, 0.012, new THREE.Color(0xf3e4c4), z, 1, 0, 6, 4); }
    });
  },
  move: (o: THREE.Object3D, t: number) => { o.rotation.x = (t * speed) % TAU; },
});
/** Kessel mit Suppe, Ursprung = Mitte unten. */
function kettle(b: Kits['b'], mat: THREE.Material, r: number, c: THREE.Color, soup = 0xb4622c) {
  b.lathe(mat, [[0.001, 0], [r * 0.6, r * 0.06], [r * 0.95, r * 0.4], [r, r * 0.8], [r * 0.9, r * 1.15], [r * 1.02, r * 1.25], [r * 0.92, r * 1.25], [r * 0.84, r * 1.0]], 22, () => c);
  b.lathe(mat, [[r * 0.88, r * 1.05], [0.001, r * 1.06]], 16, () => new THREE.Color(soup));
}

// ── Stufe 2: Ringdach aus Stroh ─────────────────────
const OPEN = 0.92;
function ringHut(k: Kits) {
  const { t, x, b, far } = k, r = 2.12, eave = v3(2.3, 1.62, 0), top = v3(1.22, 2.62, 0), s0 = OPEN * r, s1 = (TAU - OPEN) * r, H = 1.12;
  ground(k);
  // Herd mit Lehmrand
  b.lathe(x.m.daub, [[0.86, 0], [0.87, 0.1], [0.8, 0.19], [0.68, 0.2], [0.6, 0.14], [0.001, 0.13]], 30, (a, i) => shade(i > 3 ? 0xb9a48e : 0xeab888, Math.floor(a * 3), 0.06));
  fireplace(t, v3(0, 0.1, 0), 0.52, 211, 110);
  if (!far) for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; b.within(frame(pol(a, 0.83, 0.12), a, -0.5), () => b.beam(x.m.daub, v3(-0.05, i % 2 ? 0.045 : -0.045, 0.02), v3(0.05, i % 2 ? -0.045 : 0.045, 0.02), 0.022, 0.012, new THREE.Color(EARTH_RED), { up: v3(0, 0, 1), bevel: 0 })); }
  stands(k, 2, 0, 'fork');
  // Flechtwand mit Lehmputz, außen und innen bemalt
  const out = roundWall(v3(0, 0, 0), r), inn: WallSurface = (s, y, off = 0) => pol(-s / r, r - 0.2 - off, y);
  daubWall(x, out, { s0, s1, top: H, seed: 41, dado: [0.3, EARTH_RED], bare: [{ s: r * 2.3, y: 0.7, rs: 0.3, ry: 0.22 }] });
  daubWall(x, inn, { s0: -s1, s1: -s0, top: H, seed: 43, footless: true, tint: 0xf8dcae });
  b.grid(x.m.daub, range(OPEN, TAU - OPEN, far ? 14 : 54), [0, 0.5, 1], (a, q) => ({ p: pol(a, r + 0.03 - q * 0.27, H + 0.05 * Math.sin(q * Math.PI)), uv: [a * 2, q * 0.2], c: shade(0xf4c98e, Math.floor(a * 3), 0.05) }));
  for (const s of [-1, 1]) b.block(x.m.daub, Math.sin(s * OPEN) * (r - 0.1), H / 2 + 0.01, Math.cos(OPEN) * (r - 0.1), 0.3, H + 0.06, 0.3, shade(0xf4c98e, s, 0.05), 'y', 0.25);
  if (!far) { daubStripe(x, out, s0 + 0.2, s1 - 0.2, 0.95, 0.045, 0x9c4a2c, () => false, 0.05, 0.28); for (let i = 0; i < 7; i++) { const s = lerp(s0 + 0.7, s1 - 0.7, i / 6); daubSpiral(x, out, s, 0.62, 0.17, i % 2 ? 0x9c4a2c : 0x7a4a2e, { dir: i % 2 ? 1 : -1 }); } daubStripe(x, inn, -s1 + 0.2, -s0 - 0.2, 0.9, 0.04, 0xb5482c, () => false, 0.045, 0.3); }
  // Pfosten, Ringbalken und Sparren
  const S = (TAU - 2 * OPEN + 0.24) * eave.x, A0 = OPEN - 0.12, base = (s: number, q: number) => pol(A0 + s / eave.x, lerp(eave.x, top.x, q), lerp(eave.y, top.y, q) + 0.06 * Math.sin(q * Math.PI) * -1), n = 9;
  for (let i = 0; i < n; i++) {
    const a = lerp(OPEN + 0.02, TAU - OPEN - 0.02, i / (n - 1)), p = pol(a, r - 0.1, 0), q = pol(a, r - 0.1, 1.82);
    log(x, p, q, 0.075, 0.065, POLE, 60 + i, 0.01, 'none');
    log(x, pol(a, 2.36, 1.62), pol(a, 1.2, 2.58), 0.05, 0.04, POLE, 80 + i, 0.01, 'both');
    if (i < n - 1) { const e = lerp(OPEN + 0.02, TAU - OPEN - 0.02, (i + 1) / (n - 1)); log(x, pol(a, r - 0.1, 1.78), pol(e, r - 0.1, 1.78), 0.05, 0.05, POLE, 100 + i, 0.01, 'none'); log(x, pol(a, 1.32, 2.42), pol(e, 1.32, 2.42), 0.05, 0.05, POLE, 120 + i, 0.01, 'none'); }
  }
  for (const a of [1.35, 2.5, -2.5, -1.35]) log(x, pol(a, 1.32, 0), pol(a, 1.32, 2.42), 0.065, 0.055, POLE, 140 + a, 0.012, 'none');
  thatch(x, base, { S, closed: false, courses: 5, run: Math.hypot(eave.x - top.x, top.y - eave.y), thick: 0.17, seed: 5, density: 0.62, weight: (q) => lerp(1, top.x / eave.x, q) });
  tube(x, x.m.straw, range(0, S, far ? 12 : 40).map((s) => base(s, 0.98).add(v3(0, 0.17, 0))), (i) => 0.13 * (1 + 0.1 * hash01(i)), far ? 5 : 10, shade(STRAW[2], 5), { tile: 0.7, dark: 0.25 });
  // Sitzstämme mit Fell, Backofen, Töpfe
  for (const [i, a] of [1.75, 2.72, -2.72, -1.75].entries()) seat(t, pol(a, 1.68, 0), a, 0.98, 0.17, 150 + i * 9, i % 2 ? [0xc78552, 0xf5e3c4, 0x8f5732] : undefined);
  b.within(frame(pol(1.02, 1.66, 0), -2.3), () => clayOven(x, 0.33, 170));
  for (const [i, [a, q, h]] of ([[-1.02, 1.7, 0.42], [-1.26, 1.62, 0.3], [-0.86, 1.92, 0.26]] as const).entries()) pot(x, (['jar', 'kumpf', 'jug'] as const)[i], (['band', 'wave', 'red'] as const)[i], pol(a, q, 0), h, 180 + i);
  b.within(frame(pol(2.6, 0.72, 0.17)), () => pot(x, 'kumpf', 'brown', v3(0, 0, 0), 0.24, 190));
  firewood(t, pol(Math.PI, 1.72, 0.01), Math.PI, 4, 2, 0.4, 195);
}

// ── Stufe 3: Säulenring um den bemalten Herd ────────
function megaron(k: Kits) {
  const { t, a, b, far } = k, m = a.bronze, P = 0.24, ap = 1.98, y0 = 2.36, stone = (s: number) => pick(STONE_TONES, s), plaster = new THREE.Color(PLASTER);
  ground(k, 30);
  polySlab(b, m.stone, 2.28, 0, 0.12, stone); polySlab(b, m.stone, 2.14, 0.12, P, (i) => stone(i + 20));
  if (!far) roundPaving(b, a.m, 0.95, 1.95, P + 0.012, 0.36, 300, (r, s) => shade(r > 1.6 ? 0x86aab0 : 0xe9d3a4, s, 0.08));
  // Großer runder Herd: Flammenmuster auf der Stirn, Spiralen auf dem Rand
  b.lathe(m.plaster, [[0.88, P], [0.88, P + 0.1], [0.93, P + 0.11], [0.93, P + 0.2], [0.66, P + 0.21], [0.6, P + 0.1], [0.001, P + 0.09]], 36, (_q, i) => (i > 3 ? new THREE.Color(0xa89a8c) : plaster));
  for (let i = 0; i < (far ? 14 : 28); i++) { const n = far ? 14 : 28, q = (i / n) * TAU, w = (TAU / n) * 0.93 * 0.48; b.within(frame(pol(q, 0.932, P + 0.112), q), () => b.tri(m.plaster, v3(-w, 0, 0.004), v3(w, 0, 0.004), v3(0, 0.082, 0.004), new THREE.Color([RED, BLACK, OCHRE][i % 3]))); if (!far) b.within(frame(pol(q, 0.8, P + 0.209), q, -Math.PI / 2), () => b.lathe(m.plaster, [[0.05, 0], [0.05, 0.004], [0.001, 0.005]], 10, () => new THREE.Color(i % 2 ? BLUE : RED))); }
  fireplace(t, v3(0, P + 0.07, 0), 0.5, 311, 110); stands(k, 3, P, 'bronze');
  // Rundbank mit Malerei
  arcSlab(b, m.plaster, { r0: 1.42, r1: 1.78, y0: P, y1: P + 0.4, a0: 1.02, a1: TAU - 1.02 }, plaster, { bev: 0.03 });
  arcSlab(b, m.stone, { r0: 1.4, r1: 1.76, y0: P + 0.4, y1: P + 0.46, a0: 1.0, a1: TAU - 1.0 }, new THREE.Color(LIMESTONE), { bev: 0.01 });
  for (const [i, q] of [1.6, 2.4, -2.4, -1.6].entries()) b.within(frame(pol(q, 1.57, P + 0.47), q), () => b.blob(m.cloth, v3(0, 0.03, 0), 0.24, 0.06, 0.17, new THREE.Color([RED, BLUE, OCHRE, RED][i]), i, 0.6, 0.02, 14, 6));
  // Acht rote Säulen, Gebälk mit Spiralen, flaches Ringdach, Stierhörner
  for (let i = 0; i < 8; i++) { const c = corner(ap - 0.14, i, 0); column(b, m, c.x, c.z, P, y0, 0.72, 320 + i); }
  eachSide(b, ap, y0, (i, w) => {
    b.block(m.wood, 0, 0.08, -0.15, w + 0.06, 0.16, 0.3, shade(WOOD, 330 + i), 'x', 0.05);
    if (!far) for (let j = 0; j < 4; j++) b.within(frame(v3(lerp(-w / 2 + 0.18, w / 2 - 0.18, j / 3), 0.25, 0.03), 0, Math.PI / 2), () => b.lathe(m.wood, [[0.065, -0.1], [0.065, 0.03], [0.001, 0.035]], 12, () => new THREE.Color(j % 2 ? BLUE : RED)));
    b.block(m.plaster, 0, 0.25, -0.12, w, 0.18, 0.2, new THREE.Color(CREAM), 'x', 0);
    b.block(m.wood, 0, 0.37, -0.06, w + 0.1, 0.07, 0.3, new THREE.Color(BLUE), 'x', 0.05);
    b.grid(m.spiral, range(-w / 2 - 0.03, w / 2 + 0.03, 3), [0, 1], (x, q) => ({ p: v3(x, 0.4 + q * 0.26, 0.05), uv: [(x / w + 0.5) * 2, q], c: new THREE.Color(0xfffaf0) }));
    b.block(m.stone, 0, 0.71, 0.0, w + 0.16, 0.1, 0.34, pick(STONE_TONES, 340 + i), 'x', 0.1);
    if (i % 2 === 0) horns(b, m, v3(0, 0.76, 0.0), 0.72);
  });
  polySlab(b, m.plaster, ap + 0.02, y0 + 0.42, y0 + 0.72, (i) => shade(0xe6c89a, i, 0.05), { r0: 1.12, under: true });
  polySlab(b, m.wood, 1.2, y0 + 0.7, y0 + 0.86, () => new THREE.Color(RED), { r0: 1.08 });
  for (let i = 0; i < 8; i++) b.beam(m.wood, corner(1.75, i, y0 + 0.33), corner(1.1, i, y0 + 0.33), 0.12, 0.14, shade(WOOD, 350 + i), { bevel: 0.15 });
  // Bronzekessel auf Dreifuß, Schürbecken
  const K = pol(-0.92, 1.42, P);
  for (let i = 0; i < 3; i++) b.beam(m.bronze, pol(i * 2.1, 0.23, 0).add(K), pol(i * 2.1, 0.15, 0.42).add(K), 0.035, 0.035, new THREE.Color(BRONZE), { bevel: 0.2 });
  b.within(frame(K.clone().add(v3(0, 0.3, 0))), () => kettle(b, m.bronze, 0.21, new THREE.Color(BRONZE)));
  b.within(frame(pol(0.92, 1.46, P)), () => basket(t, 0.17, 0.24, 360, true));
}

// ── Stufe 4: Rundtempel ─────────────────────────────
function tholos(k: Kits) {
  const { t, a, b, far } = k, m = a.m, P = 0.36, H = 2.45, Rc = 1.86;
  ground(k, 26);
  arcStones(b, m.marble, { r0: 1.9, r1: 2.42, y0: -0.05, y1: 0.13, a0: 0, a1: TAU }, 0.62, marble, 400, { outer: true, inner: false, ends: false });
  arcStones(b, m.marble, { r0: 1.8, r1: 2.26, y0: 0.1, y1: 0.25, a0: 0.1, a1: TAU + 0.1 }, 0.58, marble, 430, { outer: true, inner: false, ends: false });
  arcStones(b, m.marble, { r0: 1.6, r1: 2.1, y0: 0.22, y1: P, a0: 0.05, a1: TAU + 0.05 }, 0.55, marble, 460, { outer: true, inner: false, ends: false });
  roundPaving(b, m, 0.6, 1.62, P, 0.34, 470, (r, s) => (r < 0.95 ? shade(0x7fb0b4, s, 0.08) : pick(r > 1.3 ? PAVING : [0xe8a070, 0xd98a5c], s)));
  // Herd der Hestia: runder Marmoraltar mit Girlanden
  const y = FIRE[4];
  b.lathe(m.marble, [[0.78, P], [0.78, P + 0.08], [0.68, P + 0.11], [0.68, y + 0.02], [0.76, y + 0.06], [0.76, y + 0.14], [0.62, y + 0.14], [0.56, y + 0.05], [0.001, y + 0.04]], 36, (_q, i) => (i > 6 ? new THREE.Color(0xa89a8c) : marble(3)));
  ringBand(b, m, 0.763, y + 0.065, y + 0.135, BAND.meander, 30);
  fireplace(t, v3(0, y + 0.02, 0), 0.46, 411, 90); stands(k, 4, P, 'bronze');
  for (let i = 0; i < 8; i++) { const q = ((i + 0.5) / 8) * TAU, c = pol(q, Rc, 0); doric(b, m, c.x, c.z, P, H, 0.155, 480 + i, 14); }
  const top = ringEntablature(b, m, Rc + 0.17, P + H, 0.52, 8, 490, 40);
  arcRoof(b, m, { r0: 0.66, r1: 1.38, y0: top + 0.92, y1: top + 0.42, a0: 0, a1: TAU }, TILES, 500); arcRoof(b, m, { r0: 1.38, r1: Rc + 0.4, y0: top + 0.42, y1: top + 0.02, a0: 0, a1: TAU }, TILES, 540);
  // Offener Scheitel: Bronzering mit Palmetten
  b.lathe(m.gold, [[0.6, top + 0.84], [0.7, top + 0.86], [0.76, top + 0.98], [0.72, top + 1.1], [0.62, top + 1.12], [0.58, top + 1.0], [0.6, top + 0.84]], 32, () => new THREE.Color(GOLD));
  for (let i = 0; i < 16; i++) { const q = (i / 16) * TAU; b.within(frame(pol(q, 0.7, top + 1.08), q), () => { for (const f of far ? [0] : [-1, 0, 1]) b.within(frame(v3(0, 0, 0), 0, 0, -f * 0.6), () => b.blob(m.marble, v3(0, 0.1, 0), far ? 0.07 : 0.03, 0.11, 0.025, new THREE.Color(i % 2 ? IVORY : 0xe9a13e), i, 1, 0, 6, 4)); }); }
  for (let i = 0; i < 16 && !far; i++) { const q = ((i + 0.5) / 16) * TAU; b.within(frame(pol(q, Rc + 0.4, top + 0.1), q), () => b.blob(m.marble, v3(0, 0.07, 0), 0.05, 0.1, 0.03, new THREE.Color(i % 2 ? IVORY : 0xe9a13e), i, 1, 0, 7, 5)); }
  // Marmorbänke, Girlanden zwischen den Säulen, Gaben
  for (const q of [Math.PI / 2, -Math.PI / 2, Math.PI]) bench(b, m, frame(pol(q, 1.42, P), q).multiply(new THREE.Matrix4().makeScale(0.66, 0.92, 0.8)), 550 + q);
  if (!far) for (const i of [1, 2, 3, 4, 5, 6]) { const p = pol(((i + 0.5) / 8) * TAU, Rc, P + H - 0.28), q = pol(((i + 1.5) / 8) * TAU, Rc, P + H - 0.28); garland(b, m, p, q, 0.2, pol(((i + 1) / 8) * TAU, 1, 0), 560 + i * 20); }
  for (const s of [-1, 1]) { amphora(b, m, pol(s * 0.85, 1.52, P), 0.55, 570 + s); if (!far) offering(b, m, pol(s * 2.42, 1.4, P), 0.13, 575 + s); }
}

// ── Stufe 5: gotische Küchenhalle aus Stein ─────────
const P5 = 0.3, H5 = 2.62, SLATE = [0x8298b4, 0x7088a8, 0x92a6be, 0x6079a0, 0x8a98b8];
function kitchen(k: Kits) {
  const { t, a, b, M, G, far } = k, { m } = M, P = P5, H = H5, ap = 1.98, iron = new THREE.Color(0x6e6a68), stone = (s: number) => pick(QUOIN, s), y0 = P + H;
  ground(k, 26);
  polySlab(b, m.stone, 2.28, 0, 0.15, (i) => stone(600 + i)); polySlab(b, m.stone, 2.14, 0.15, P + 0.008, (i) => stone(610 + i));
  roundPaving(b, a.m, 0.82, 1.92, P + 0.022, 0.36, 620, (r, s) => (Math.abs(r - 1.3) < 0.16 ? shade(0xc4704e, s, 0.08) : pick([0xd8c4a0, 0xc8b28c, 0xe4d2b0], s)));
  // Acht Spitzbögen aus Bruchstein, seitlich halbhohe Mauern mit Sitzbank
  const gap = { x: 0, y: 0, w: 0.94, h: 2.08, arch: 'point' as const, kind: 'open' as const };
  eachSide(b, ap, P, (i, w) => {
    wall(M, w, H, [{ ...gap, T: 0.32 }], 630 + i, { dry: true }); b.within(frame(v3(0, 0, -0.32), Math.PI), () => wall(M, sideWidth(ap - 0.32), H, [{ ...gap, T: 0.01 }], 640 + i, { dry: true }));
    cornice(M, w + 0.06, H - 0.1, 650 + i, false, 0.1);
    if (i === 0 || i === 4) return;
    b.slab(m.rubble, -0.47, 0.47, 0, 0.7, -0.27, -0.07, new THREE.Color(0xffffff), { bev: 0, tile: 2.7 }); b.slab(m.stone, -0.47, 0.47, 0.7, 0.78, -0.31, -0.03, stone(655 + i), { bev: 0.02, under: true });
    b.slab(m.stone, -0.5, 0.5, 0.36, 0.44, -0.68, -0.34, stone(660 + i), { bev: 0.02, under: true }); for (const s of [-1, 1]) b.slab(m.stone, s * 0.36 - 0.07, s * 0.36 + 0.07, 0, 0.36, -0.62, -0.36, stone(665 + s), { bev: 0 });
  });
  // Giebel über jedem Bogen, abwechselnd mit blauem und rotem Wappen
  const gw = sideWidth(ap) / 2 - 0.1, gh = 0.98;
  eachSide(b, ap - 0.02, y0 + 0.05, (i) => {
    b.tri(m.stone, v3(-gw, 0, 0), v3(gw, 0, 0), v3(0, gh, 0), stone(670 + i), 1.6); b.tri(m.stone, v3(gw, 0, -0.18), v3(-gw, 0, -0.18), v3(0, gh, -0.18), stone(670 + i), 1.6);
    for (const s of [-1, 1]) { b.beam(m.stone, v3(s * gw, 0.01, -0.09), v3(0, gh + 0.03, -0.09), 0.25, 0.1, stone(680 + i + s), { up: v3(s * 0.7, 0.7, 0), bevel: 0.15 }); if (!far) crockets(G, v3(s * gw, 0.07, -0.06), v3(0, gh + 0.09, -0.06), v3(s * 0.75, 0.65, 0), 3, 0.09, 685 + i + s); }
    finial(G, v3(0, gh + 0.03, -0.09), 0.2, 690 + i);
    b.within(frame(v3(0, 0.36, 0.025)), () => treeShield(M, 0.2, i % 2 ? 0xb8402e : 0x2f5f9e, 695 + i));
  });
  // Strebepfeiler mit Fialen an den Ecken
  for (let i = 0; i < 8; i++) { const c = corner(ap - 0.02, i, 0), q = ((i + 0.5) / 8) * TAU; b.within(frame(c, q), () => { b.slab(m.stone, -0.15, 0.15, P, P + 1.0, -0.1, 0.2, stone(700 + i), { bev: 0.02 }); b.slab(m.stone, -0.18, 0.18, P + 1.0, P + 1.08, -0.1, 0.23, stone(705 + i), { bev: 0.04, under: true }); b.slab(m.stone, -0.13, 0.13, P + 1.08, y0 - 0.05, -0.1, 0.13, stone(710 + i), { bev: 0.02 }); b.slab(m.stone, -0.18, 0.18, y0 - 0.05, y0 + 0.09, -0.2, 0.19, stone(715 + i), { bev: 0.04, under: true }); pinnacle(G, v3(0, y0 + 0.09, 0), 0.24, 1.15, 720 + i); }); }
  // Steiles Schieferdach, steinerne Rauchlaterne mit spitzem Helm
  const y1 = y0 + 1.75, y2 = y1 + 0.66, roof = { tones: SLATE, w: 0.2, e: 0.22 };
  polyRoof(M, 1.84, y0 + 0.02, 0.62, y1, 740, roof);
  polySlab(b, m.stone, 0.7, y1 - 0.06, y1 + 0.08, (i) => stone(750 + i), { r0: 0.45, under: true });
  for (let i = 0; i < 8; i++) { const c = corner(0.54, i, 0); b.within(frame(v3(c.x, y1 + 0.08, c.z)), () => b.lathe(m.stone, [[0.07, 0], [0.045, 0.06], [0.045, 0.42], [0.075, 0.5], [0.075, y2 - y1 - 0.08]], far ? 5 : 10, () => stone(755 + i))); }
  polySlab(b, m.stone, 0.68, y2, y2 + 0.12, (i) => stone(760 + i), { r0: 0.3, under: true });
  polyRoof(M, 0.7, y2 + 0.1, 0.04, y2 + 1.0, 770, { ...roof, e: 0.17, w: 0.15 });
  b.block(m.iron, 0, y2 + 1.12, 0, 0.035, 0.4, 0.035, iron, 'y', 0); b.blob(m.gold, v3(0, y2 + 1.04, 0), 0.075, 0.075, 0.075, new THREE.Color(GOLD), 1, 1, 0, 10, 7);
  // Gemauerter Herd mit Feuerböcken
  const y = FIRE[5];
  arcStones(b, m.stone, { r0: 0.4, r1: 0.76, y0: P, y1: y - 0.06, a0: 0, a1: TAU }, 0.4, stone, 780, { outer: true, inner: false, ends: false });
  arcStones(b, m.stone, { r0: 0.55, r1: 0.82, y0: y - 0.06, y1: y + 0.07, a0: 0.2, a1: TAU + 0.2 }, 0.42, (s) => pick([0xc4704e, 0xb8624a, 0xce8260], s), 785, { outer: true, ends: false });
  b.lathe(m.stone, [[0.58, y + 0.02], [0.001, y + 0.02]], 20, () => new THREE.Color(0x9c8e80));
  fireplace(t, v3(0, y, 0), 0.46, 511, 90); stands(k, 5, y + 0.05, 'iron');
  // Schinken und Würste an einer Stange, Brote auf den Mauern, Fass und Kessel
  if (!far) for (const [i, s] of [2, 6].entries()) b.within(frame(pol((s / 8) * TAU, 1.5, P + 1.78), (s / 8) * TAU), () => { b.beam(m.iron, v3(-0.62, 0, 0), v3(0.62, 0, 0), 0.025, 0.025, iron, { bevel: 0 }); for (const e of [-1, 1]) b.beam(m.iron, v3(e * 0.6, 0, 0), v3(e * 0.6, 0, 0.18), 0.025, 0.025, iron, { bevel: 0 }); for (let j = 0; j < 3; j++) { const x = (j - 1) * 0.36; b.beam(m.iron, v3(x, 0, 0), v3(x, -0.14, 0), 0.012, 0.012, iron, { bevel: 0 }); b.blob(t.m.stone, v3(x, -0.29, 0), 0.09, 0.16, 0.075, shade(0xa8482f, i * 3 + j, 0.12), j, 0.9, 0.05, 12, 8); } });
  for (const [i, s] of [3, 5, 3, 5].entries()) b.within(frame(pol((s / 8) * TAU, ap - 0.17, P + 0.86), (s / 8) * TAU), () => b.blob(t.m.stone, v3(i < 2 ? -0.2 : 0.2, 0, 0), 0.15, 0.09, 0.12, shade(0xd8944a, i, 0.1), i, 0.9, 0.04, 14, 8));
  b.within(frame(pol(-0.92, 1.3, P)), () => barrel(b, m.parts, v3(0, 0, 0), 0.56, 790)); b.within(frame(pol(0.92, 1.3, P)), () => { for (let i = 0; i < 3; i++) b.beam(m.iron, pol(i * 2.1, 0.22, 0), pol(i * 2.1, 0.14, 0.3), 0.035, 0.035, iron, { bevel: 0 }); b.within(frame(v3(0, 0.2, 0)), () => kettle(b, m.iron, 0.22, new THREE.Color(0x5e5a5a), 0xd8a040)); });
}

// ── Stufe 6: Loggia mit Kuppel ──────────────────────
const FAN_Y = 2.28, SHAFT_Y = 2.64, PULLEY = v3(-1.16, SHAFT_Y, 0), SPIT_R = 0.13;
function loggia(k: Kits) {
  const { a, b, t, S, far } = k, { m, r } = S, P = 0.3, ap = 1.96, H = 2.72, stone = (s: number) => pick(ASHLAR_TONES, 800 + s);
  ground(k, 22);
  polySlab(b, m.stone, 2.26, 0, 0.15, stone); polySlab(b, m.stone, 2.12, 0.15, P, (i) => stone(i + 9));
  roundPaving(b, a.m, 0.8, 1.95, P + 0.012, 0.3, 810, (q, s) => (Math.abs(q - 1.35) < 0.16 ? shade(0x5d86b8, s, 0.08) : pick(PAVE_TONES, s)));
  eachSide(b, ap, P, (i, w) => {
    arcade(b, r, -w / 2, w / 2, H, 0.3, [{ x: 0, r: 0.56 }], 1.78, 820 + i * 7);
    for (const s of [-1, 1]) slimColumn(S, v3(s * (w / 2 - 0.03), 0, 0.03), H, 0.09, 825 + i);
    if (!far) b.within(frame(v3(0, 1.78 + 0.56 + 0.27, 0.02)), () => star(b, r.brass, 0.08, 8, tone(0xf2c14e), 0.42, 0.2));
    b.within(frame(v3(0, H - 0.02, 0)), () => starCornice(S, w, 0, 840 + i, { corner: 0.11, stars: 0.42 }));
  });
  polySlab(b, m.stone, ap + 0.1, P + H + 0.62, P + H + 0.72, (i) => stone(i + 40), { r0: 1.2 });
  const yb = P + H + 0.72; for (let i = 0; i < 8; i++) balustrade(S, corner(ap - 0.02, i, yb), corner(ap - 0.02, i + 1, yb), 850 + i, { h: 0.5, ends: [true, false], gap: 0.24 });
  // Innendecke, Tambour mit Rundfenstern, Kuppel, Laterne
  polySlab(b, m.plaster, ap - 0.2, P + H - 0.02, P + H + 0.1, () => tone(0xf6e6c4), { r0: 1.1, under: true });
  b.lathe(m.stone, [[1.42, yb - 0.02], [1.42, yb + 0.1], [1.34, yb + 0.13], [1.34, yb + 0.62], [1.46, yb + 0.66], [1.46, yb + 0.74], [1.3, yb + 0.76]], 40, (_q, i) => stone(i));
  for (let i = 0; i < 8; i++) { const q = ((i + 0.5) / 8) * TAU; b.within(frame(pol(q, 1.345, yb + 0.37), q), () => { b.within(frame(v3(0, 0, 0.01), 0, Math.PI / 2), () => b.lathe(m.plaster, [[0.15, 0], [0.001, 0.002]], 18, () => tone(0xbfe0ea))); if (!far) { b.within(frame(v3(0, 0, 0)), () => stoneArch(b, r, 0.15, 0.06, 0.02, 860 + i, true, 0.04)); b.within(frame(v3(0, 0, 0), 0, 0, Math.PI), () => stoneArch(b, r, 0.15, 0.06, 0.02, 865 + i, true, 0.04)); } }); }
  b.within(frame(v3(0, yb + 0.74, 0)), () => { dome(S, 1.34, 1.2, 8, 870); b.within(frame(v3(0, 1.2, 0)), () => domeLantern(S, 0.3, 0.62, 880)); });
  // Marmorherd
  const y = FIRE[6];
  b.lathe(m.stone, [[0.78, P], [0.78, P + 0.07], [0.7, P + 0.1], [0.7, y - 0.03], [0.78, y + 0.01], [0.78, y + 0.09], [0.62, y + 0.09], [0.56, y + 0.03], [0.001, y + 0.03]], 40, (_q, i) => (i > 6 ? tone(0x9c8e80) : i === 2 || i === 3 ? tone(REN_BLUE) : tone(0xfaeac8)));
  if (!far) for (let i = 0; i < 10; i++) { const q = (i / 10) * TAU; b.within(frame(pol(q, 0.702, (P + 0.1 + y) / 2), q), () => star(b, r.brass, 0.07, 6, tone(0xf2c14e), 0.42, 0.2)); }
  fireplace(t, v3(0, y, 0), 0.46, 611, 80); stands(k, 6, y + 0.07, 'iron');
  // Bratenwender: Lagerbalken über dem Feuer
  b.block(m.wood, 0, SHAFT_Y + 0.14, 0, 3.4, 0.12, 0.12, shade(OAK, 890), 'x', 0.1); for (const x of [-0.98, 0.16]) b.block(m.iron, x, SHAFT_Y + 0.03, 0, 0.05, 0.16, 0.09, tone(0x77726e), 'y', 0);
  b.block(m.iron, 0, SHAFT_Y + 0.05, 0, 0.07, 0.1, 0.07, tone(0x77726e), 'y', 0);
  // Endloses Seil von der Welle zur Scheibe am Spieß
  for (const s of [-1, 1]) b.beam(t.m.rope, v3(PULLEY.x, SPIT(6), s * SPIT_R * 0.92), v3(PULLEY.x, SHAFT_Y, s * SPIT_R * 0.92), 0.018, 0.018, tone(0xe8c890), { bevel: 0, ends: false });
  b.within(frame(v3(PULLEY.x, SPIT(6), 0), 0, 0, Math.PI / 2), () => b.lathe(r.brass, [[0.001, -0.03], [SPIT_R, -0.03], [SPIT_R * 0.88, 0], [SPIT_R, 0.03], [0.001, 0.03]], 20, () => tone(0xe8b050)));
  // Bänke, Schalen mit Obst
  for (const q of [Math.PI / 2, -Math.PI / 2, Math.PI]) bench(b, a.m, frame(pol(q, 1.38, P), q).multiply(new THREE.Matrix4().makeScale(0.62, 0.92, 0.8)), 895 + q);
  for (const s of [-1, 1]) b.within(frame(pol(s * 0.8, 1.55, P)), () => { b.lathe(r.patina, [[0.16, 0], [0.12, 0.05], [0.06, 0.12], [0.06, 0.42], [0.22, 0.56], [0.24, 0.6], [0.2, 0.6], [0.001, 0.55]], 18, () => tone(0xb8e0d0)); for (let i = 0; i < 9; i++) b.blob(t.m.stone, pol(i * 2.4, 0.13 * Math.sqrt(i / 9), 0.62), 0.055, 0.055, 0.055, shade([0xd8402c, 0xe8a03a, 0x8ab04a][i % 3], i, 0.1), i, 1, 0, 9, 6); });
}
const fan = ({ b, S, far }: Kits) => {
  const { r } = S, brass = tone(0xe8b050);
  b.block(r.brass, 0, (SHAFT_Y - FAN_Y) / 2, 0, 0.035, SHAFT_Y - FAN_Y, 0.035, brass, 'y', 0.2); b.blob(r.brass, v3(0, 0, 0), 0.07, 0.05, 0.07, brass, 1, 1, 0, 12, 7);
  for (let i = 0; i < 8; i++) b.within(frame(v3(0, 0, 0), (i / 8) * TAU), () => b.within(frame(v3(0, 0, 0.25), 0, 0, 0.6), () => b.block(r.brass, 0, 0, 0, far ? 0.14 : 0.13, 0.012, 0.38, shade(0xe8b050, i, 0.08), 'z', 0)));
  b.lathe(r.brass, [[0.44, -0.012], [0.455, 0], [0.44, 0.012], [0.43, 0], [0.44, -0.012]], 26, () => brass);
  b.within(frame(v3(0, SHAFT_Y - FAN_Y - 0.06, 0)), () => { b.lathe(r.brass, [[0.001, -0.01], [0.1, -0.01], [0.1, 0.012], [0.001, 0.012]], 18, () => brass); for (let i = 0; i < 12 && !far; i++) b.block(r.brass, Math.sin((i / 12) * TAU) * 0.088, 0.03, Math.cos((i / 12) * TAU) * 0.088, 0.018, 0.04, 0.018, brass, 'y', 0); });
};
/** Waagrechte Welle mit Zahnrad innen und Seilscheibe außen; Achse X. */
const shaft = ({ b, S, far }: Kits) => {
  const { r } = S, brass = tone(0xe8b050), disc = (x: number, R0: number, w: number) => b.within(frame(v3(x, 0, 0), 0, 0, Math.PI / 2), () => b.lathe(r.brass, [[0.001, -w], [R0, -w], [R0 * 0.88, 0], [R0, w], [0.001, w]], 20, () => brass));
  b.block(r.iron, -0.6, 0, 0, 1.2, 0.03, 0.03, tone(0x9a9490), 'x', 0.2); disc(PULLEY.x, SPIT_R, 0.03); disc(-0.09, 0.055, 0.012);
  if (!far) for (let i = 0; i < 5; i++) b.within(frame(v3(PULLEY.x - 0.035, 0, 0), (0), (i / 5) * TAU), () => b.block(r.brass, 0, 0.06, 0, 0.012, 0.09, 0.02, tone(0xb87a20), 'y', 0));
};

const front = (jobs: string, r = 1.24, y = 0) => ({ at: [0, r] as [number, number], y, face: Math.PI, job: jobs, path: [[0, 2.7], [0, r]] as Array<[number, number]> });
export const LAGERFEUER_STUFEN: Stages = {
  2: { key: 'lagerfeuer-2', distance: 48, build: ringHut, moving: [roast(2)], effects: openFire(v3(0, 0.2, 0), 0.4, 1.0, { light: 9 }), work: [front('Braten drehen, Glut schüren')] },
  3: { key: 'lagerfeuer-3', distance: 50, build: megaron, moving: [roast(3)], effects: openFire(v3(0, 0.38, 0), 0.42, 1.05, { light: 10 }), work: [front('Braten drehen, Glut schüren', 1.42, 0.24)] },
  4: { key: 'lagerfeuer-4', distance: 52, build: tholos, moving: [roast(4)], effects: openFire(v3(0, 0.62, 0), 0.38, 1.0, { light: 11, smoke: v3(0, 4.3, 0) }), work: [front('Herd der Hestia hüten', 1.27, 0.36)] },
  5: {
    key: 'lagerfeuer-5', distance: 54, build: kitchen, work: [front('kochen und braten', 1.27, P5)], effects: openFire(v3(0, 0.62, 0), 0.38, 1.0, { light: 11, smoke: v3(0, P5 + H5 + 2.1, 0) }),
    moving: [roast(5), {
      // Goldener Wetterhahn auf dem Dach
      name: 'hahn', at: v3(0, P5 + H5 + 3.7, 0),
      build: ({ b, M, far }) => { const g = far ? M.m.wood : M.m.gold, c = new THREE.Color(GOLD); b.beam(g, v3(-0.26, 0, 0), v3(0.24, 0, 0), 0.02, 0.03, c, { bevel: 0 }); b.blob(g, v3(0, 0.1, 0), 0.13, 0.085, 0.035, c, 1, 1, 0, 12, 7); b.beam(g, v3(0.08, 0.12, 0), v3(0.14, 0.26, 0), 0.06, 0.05, c, { bevel: 0.2, w1: 0.04 }); b.blob(g, v3(0.15, 0.27, 0), 0.045, 0.045, 0.035, c, 2, 1, 0, 9, 6); for (const [i, y] of [0.12, 0.2, 0.27].entries()) b.beam(g, v3(-0.08, 0.1, 0), v3(-0.24 + i * 0.03, y + 0.02, 0), 0.05, 0.02, c, { up: v3(0, 0, 1), w1: 0.03, bevel: 0 }); },
      move: (o, t) => { o.rotation.y = 0.5 * Math.sin(t * 0.31) + 0.22 * Math.sin(t * 0.83 + 1); },
    }],
  },
  6: {
    key: 'lagerfeuer-6', distance: 56, build: loggia, work: [front('kochen und anrichten', 1.24, 0.3)], effects: openFire(v3(0, 0.68, 0), 0.38, 0.95, { light: 11, smoke: v3(0, 5.75, 0) }),
    moving: [roast(6, 0.8),
      { name: 'fluegel', at: v3(0, FAN_Y, 0), build: fan, move: (o, t) => { o.rotation.y = (t * 1.6) % TAU; } },
      { name: 'welle', at: v3(0, SHAFT_Y, 0), build: shaft, move: (o, t) => { o.rotation.x = (t * 0.8) % TAU; } },
    ],
  },
};
