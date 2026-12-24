// Rathaus, Ausbaustufen 2–6 (k_townhall). Immer dasselbe Bild: hinten das große Haus mit dem Eingang in der Mitte, davor der Ratskreis um das Feuer,
// rechts der Ahne des Stammes, links der Stein mit den Gesetzen. 2 Langhaus mit Lehmwänden, 3 Palast mit roten Säulen und Terrassen (Knossos),
// 4 Buleuterion mit Säulenvorhalle (Milet), 5 Fachwerk-Rathaus auf offener Halle mit zwei Erkertürmen (Michelstadt, 1484),
// 6 Palazzo Pubblico mit Laubengang und Uhrturm. Meter (Platz 7 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import { BAND, bench, blockRing, IVORY } from './antike';
import * as A from './antike';
import { axes, crown, paving, stoneWall } from './antikhof';
import * as B from './bronze';
import { stack } from './esse';
import { cycle } from './fliessen';
import { daubDots, daubSpiral, daubStripe, daubWall, doorFrame, flatWall, log, OCHRE as EARTH_RED, POLE, ridgeRoll, thatch } from './jungstein';
import { arcStones, letters, ringBand, roundPaving } from './kultur';
import { BEAM, casement, cresset, gableRoof, joists, OAK, OAK_LIGHT, onFace, pyramidRoof, QUOIN, quoins, SHINGLE, timberGable, timberWall, treeShield, wall, type Box } from './mittelalter';
import { buildBell, buildHand } from './palazzo';
import { buildMenhir, buildThrone, buildTotem } from './rathaus';
import { ASHLAR_TONES, arcade, BLUE as REN_BLUE, buildClockFace, CORNICE_H, dome, domeLantern, facade, hipRoof, PAVE_TONES, pilaster, slimColumn, star, starCornice, stringCourse, tone } from './renaissance';
import { corner, eachSide, openFire, polyRoof, polySlab, type Kits, type Stages } from './stufen';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, fireplace, seat, stroke, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 6.92, C = v3(-0.35, 0, 4.35), AHNE = v3(4.35, 0, 2.95), GESETZ = v3(-4.55, 0, 2.95), WAY = 1.95;
const rim = (a: number) => 6.35 + 0.2 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 171) - 0.5) * 0.7;

/** Hof: getretener Weg am Ratskreis vorbei zum Eingang, Gras und Blumen nur am Rand. */
const ground = ({ t }: Kits, tufts = 90) => {
  yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xe9d3a7), 0.5 * smoothstep(2.9 - Math.hypot(x - C.x, z - C.z), 0, 1.2) + 0.4 * Math.exp(-Math.pow((x - WAY) / 0.6, 2)) * smoothstep(z, 1, 2.2)); });
  dressYard(t, R, rim, 60, tufts, (x, z) => Math.hypot(x, z) > 5.9 && !(Math.abs(x) < 2.6 && z > 0));
};
/** Gerundete Bänke links und rechts des Feuers; vorn und zum Haus hin bleibt es offen. */
function rings(k: Kits, mat: THREE.Material, tint: (s: number) => THREE.Color, seed: number, y = 0) {
  k.b.within(frame(C), () => { for (const s of [0, 1]) { const a0 = s ? 0.72 : TAU - 2.42, a1 = s ? 2.42 : TAU - 0.72; arcStones(k.b, mat, { r0: 1.5, r1: 1.72, y0: y, y1: y + 0.34, a0: a0 + 0.04, a1: a1 - 0.04 }, 0.7, tint, seed + s * 40, { outer: true, inner: true }); arcStones(k.b, mat, { r0: 1.42, r1: 1.82, y0: y + 0.34, y1: y + 0.44, a0, a1 }, 0.9, tint, seed + 80 + s * 40, { outer: true, inner: true, bev: 0.02 }); } });
}
/** Feuerschale auf Fuß: Profil in Metern, Glut und Holz darin. */
function fireBowl(k: Kits, at: V, mat: THREE.Material, prof: Array<[number, number]>, tint: (i: number) => THREE.Color, y: number, r: number, seed: number) {
  k.b.within(frame(at), () => { k.b.lathe(mat, prof, 36, (_a, i) => tint(i)); });
  fireplace(k.t, v3(at.x, y, at.z), r, seed, 80);
}

// ── Stufe 2: Langhaus mit Lehmwänden ────────────────
const LH = { x: 3.95, z0: -4.75, z1: 0.35, p: 0.34, eave: 1.62, ex: 4.6 };
const crest = (z: number) => 5.75 + 0.75 * Math.pow(THREE.MathUtils.clamp((z - LH.z0) / (LH.z1 - LH.z0 + 1), 0, 1), 1.7);
const under = (x: number, z: number) => lerp(crest(z), LH.eave + 0.05, Math.abs(x) / LH.ex) - 0.16;
function longhouse(k: Kits) {
  const { t, x, b, far } = k, { x: X, z0, z1, p: P } = LH, m = x.m;
  ground(k);
  // Terrasse aus Feldsteinen
  for (const [p, q] of [[v3(-X - 0.3, 0, z1 + 1.25), v3(X + 0.3, 0, z1 + 1.25)], [v3(X + 0.3, 0, z1 + 1.25), v3(X + 0.3, 0, z0 - 0.2)], [v3(X + 0.3, 0, z0 - 0.2), v3(-X - 0.3, 0, z0 - 0.2)], [v3(-X - 0.3, 0, z0 - 0.2), v3(-X - 0.3, 0, z1 + 1.25)]]) {
    const L = p.distanceTo(q), n = Math.round(L / (far ? 0.7 : 0.36)); for (let i = 0; i < n; i++) { const s = p.clone().lerp(q, (i + 0.5) / n); if (Math.abs(s.x) < 0.95 && s.z > 0) continue; t.pebble(s.setY(0.12), (L / n) * 0.6, 0.24, 0.24, 300 + i + L); }
  }
  b.grid(m.daub, range(-X - 0.3, X + 0.3, far ? 1 : 10), range(z0 - 0.2, z1 + 1.25, far ? 1 : 8), (px, z) => ({ p: v3(px, P + (far ? 0 : 0.015 * soft(px * 2 + 20, z * 2 + 20, 5)), z), uv: [px, z], c: shade(0xe6c294, Math.floor(px + z * 3) + 40, 0.05) }), { flip: true });
  for (let i = 0; i < 2; i++) b.blob(m.stone, v3(0, 0.06 + i * 0.13, z1 + 1.72 - i * 0.34), 0.92, 0.1, 0.27, shade(0xd4b88c, i), 310 + i, 0.6, 0.03, 18, 6);
  // Wände: vorn und hinten Giebel bis unters Dach
  const front = flatWall(v3(-X, P, z1), v3(X, P, z1)), back = flatWall(v3(X, P, z0), v3(-X, P, z0)), door = { s: X, y: 0.02, w: 1.45, h: 2.2, door: true }, win = (s: number, y = 1.0, w = 0.55) => ({ s, y, w, h: 0.55 });
  const holes = [door, win(X - 2.1), win(X + 2.1), win(X - 0.95, 3.0, 0.42), win(X + 0.95, 3.0, 0.42)], off = (s: number) => holes.some((q) => Math.abs(s - q.s) < q.w / 2 + 0.18 && q.y < 2.5);
  daubWall(x, front, { s0: 0, s1: X * 2, top: (s) => under(s - X, z1) - P, seed: 320, tint: 0xfbe2b4, holes, posts: 1.3, dado: [0.42, EARTH_RED], cell: 0.34, bare: [{ s: 0.75, y: 0.95, rs: 0.32, ry: 0.28 }] });
  daubWall(x, back, { s0: 0, s1: X * 2, top: (s) => under(s - X, z0) - P, seed: 330, tint: 0xf6d6a2, holes: [win(X)], posts: 1.6, cell: 0.5 });
  for (const s of [-1, 1]) daubWall(x, s > 0 ? flatWall(v3(X, P, z1), v3(X, P, z0)) : flatWall(v3(-X, P, z0), v3(-X, P, z1)), { s0: 0, s1: z1 - z0, top: under(X, 0) - P, seed: 340 + s, tint: 0xf9dcaa, posts: 1.5, dado: [0.42, EARTH_RED], cell: 0.45 });
  doorFrame(x, front, door, 350, 0.13);
  // Tor aus gespaltenen Bohlen mit Querriegeln und der Sonne
  for (let i = 0; i < 6; i++) b.block(m.wood, -0.61 + i * 0.244, P + 1.12, z1 - 0.1, 0.236, 2.18, 0.08, shade(0xdab583, 352 + i, 0.12), 'y', 0.12);
  for (const y of [0.5, 1.75]) b.block(m.wood, 0, P + y, z1 - 0.03, 1.36, 0.15, 0.07, shade(0xc49a6a, y * 9), 'x', 0.15);
  b.within(frame(v3(0, P + 1.13, z1 - 0.055), 0, Math.PI / 2), () => b.lathe(m.daub, [[0.26, 0], [0.25, 0.025], [0.14, 0.03], [0.001, 0.04]], 22, (_a, i) => new THREE.Color(i > 1 ? 0xf0b040 : EARTH_RED)));
  // Malerei: Spiralen um das Tor, Zickzack und Punkte im Giebel, oben die Sonne des Stammes
  for (const s of [-1, 1]) { daubSpiral(x, front, X + s * 1.3, 1.35, 0.3, 0x9c4a2c, { dir: s as 1 | -1, w: 0.055 }); daubSpiral(x, front, X + s * 3.1, 1.05, 0.26, 0x7a4a2e, { dir: -s as 1 | -1 }); }
  daubStripe(x, front, 1.35, X * 2 - 1.35, 2.62, 0.07, 0x9c4a2c, () => false, 0.09, 0.36); daubStripe(x, front, 1.2, X * 2 - 1.2, 2.45, 0.05, EARTH_RED, off); if (!far) daubDots(x, front, 1.6, X * 2 - 1.6, 2.86, 0.04, 0.24, 0x7a4a2e, off);
  b.within(frame(front(X, 4.28, 0.03)), () => { b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.daub, [[0.46, 0], [0.44, 0.05], [0.3, 0.08], [0.001, 0.12]], 30, (_a, i) => new THREE.Color(i > 1 ? 0xf0b040 : EARTH_RED))); if (!far) for (let i = 0; i < 14; i++) { const q = (i / 14) * TAU; stroke(t, [v3(Math.sin(q) * 0.52, Math.cos(q) * 0.52, 0.0), v3(Math.sin(q) * (i % 2 ? 0.68 : 0.78), Math.cos(q) * (i % 2 ? 0.68 : 0.78), 0.0)], () => v3(0, 0, 1), 0.06, 0xc4512c); } });
  // Dach bis tief herab, der First steigt nach vorn
  const Z0 = z0 - 0.35, Z1 = z1 + 0.62, L = Z1 - Z0, slope = (s: number) => (u: number, q: number) => { const z = s > 0 ? Z1 - u : Z0 + u, zz = z + (z > 0 ? 0.3 * q : 0); return v3(s * LH.ex * (1 - q), lerp(LH.eave, crest(zz) + 0.1, q) - 0.16 * Math.sin(Math.min(1, Math.max(0, q)) * Math.PI), zz); };
  for (const s of [-1, 1]) thatch(x, slope(s), { S: L, closed: false, courses: 9, run: 6.2, thick: 0.24, seed: 360 + s, density: 0.34, cell: 0.36 });
  ridgeRoll(x, (q) => { const z = lerp(Z0 - 0.05, Z1 + 0.42, q); return v3(0, crest(z) + 0.2, z); }, v3(1, 0, 0), 0.24, far ? 4 : 7, 370);
  for (const s of [-1, 1]) { const lo = v3(s * (LH.ex + 0.1), LH.eave - 0.2, Z1 + 0.06), up = v3(-s * 0.62, crest(Z1) + 0.95, Z1 + 0.42 + s * 0.07); t.log(lo, up, 0.12, 0.07, { mat: t.m.wood, tint: shade(POLE, 372 + s), seed: 372 + s, seg: 12, rings: 12, bend: -0.03, point: 0.2 }); }
  // Vordach über dem Tor auf zwei geschnitzten Pfosten
  const Pz = z1 + 1.12, Py = 2.72, W = 1.55;
  for (const s of [-1, 1]) {
    t.log(v3(s * 1.12, P - 0.02, Pz), v3(s * 1.12, Py, Pz), 0.17, 0.14, { mat: t.m.wood, tint: shade(0xe6b67c, 380 + s), seed: 380 + s, seg: 18, rings: 12, bend: 0.01, stops: far ? [] : [0.5, 0.51, 0.7, 0.71, 1.4, 1.41, 1.6, 1.61], paint: (y) => ((y > 0.505 && y < 0.705) || (y > 1.405 && y < 1.605) ? new THREE.Color(0xc4512c) : y > 0.7 && y < 1.41 ? new THREE.Color(0xf6ead0) : null) });
    log(x, v3(s * 1.12, Py - 0.04, z1 - 0.05), v3(s * 1.12, Py - 0.04, Pz + 0.3), 0.09, 0.08, POLE, 384 + s, 0.01, 'both');
    const d = Pz + 0.42 - z1;
    thatch(x, (u, q) => v3(s * W * (1 - q), lerp(Py - 0.1, Py + 1.0, q) - 0.05 * Math.sin(q * Math.PI), s > 0 ? Pz + 0.42 - u : z1 + u), { S: d, closed: false, courses: 3, run: 1.8, thick: 0.15, seed: 390 + s, density: 0.5, cell: 0.26 });
    k.b.within(frame(v3(s * 1.55, P + 0.02, z1 + 0.55)), () => { b.lathe(m.daub, [[0.17, 0], [0.26, 0.2], [0.24, 0.42], [0.13, 0.56], [0.16, 0.62], [0.12, 0.6]], far ? 8 : 20, (_a, i) => shade(i === 1 ? EARTH_RED : 0xe0a878, i, 0.05)); });
  }
  log(x, v3(-W + 0.1, Py + 0.06, Pz), v3(W - 0.1, Py + 0.06, Pz), 0.11, 0.1, POLE, 396, 0.01, 'both');
  ridgeRoll(x, (q) => v3(0, Py + 1.08, lerp(z1 + 0.1, Pz + 0.5, q)), v3(1, 0, 0), 0.14, 2, 398);
  // Ratskreis: Herd mit Lehmrand, Sitzstämme mit Fellen, Ältestensitz
  b.within(frame(C), () => b.lathe(m.daub, [[0.98, 0], [0.99, 0.12], [0.9, 0.22], [0.76, 0.22], [0.7, 0.14], [0.001, 0.13]], far ? 14 : 34, (a, i) => shade(i > 3 ? 0xb9a48e : 0xeab888, Math.floor(a * 3), 0.06)));
  fireplace(t, C.clone().setY(0.1), 0.62, 700, 120);
  const at = (a: number, r: number) => pol(a, r, 0).add(C);
  ([[0.92], [1.44, [0xb7a590, 0xe9dcc4, 0x84705e]], [1.96], [2.48, [0xc78552, 0xf5e3c4, 0x8f5732]], [-0.92, [0xcdb596, 0xf4ead4, 0x9a7c5c]], [-1.44], [-1.96, [0xc78552, 0xf5e3c4, 0x8f5732]], [-2.48]] as Array<[number, [number, number, number]?]>).forEach(([a, pelt], i) => seat(t, at(a, 1.69), a, 0.8, 0.18, 420 + i * 9, pelt));
  buildThrone(t, at(Math.PI, 1.72), 0);
  // Ahnenpfahl auf einer Steinstufe, Gesetzesstein mit Kranz aus Steinen
  b.within(frame(AHNE), () => b.lathe(m.stone, [[0.72, 0], [0.7, 0.26], [0.62, 0.32], [0.001, 0.33]], far ? 10 : 22, (a) => shade(0xd4b88c, Math.floor(a * 2.5), 0.1)));
  buildTotem(t, AHNE.clone().setY(0.32), -0.35); buildMenhir(t, GESETZ, 0.5);
}

// ── Stufe 3: Palast ─────────────────────────────────
const PAL: B.Body = { x0: -4.15, x1: 4.15, z0: -4.95, z1: -0.35, top: 3.55 }, UPPER: B.Body = { x0: -2.75, x1: 2.75, z0: -4.8, z1: -1.75, top: 5.95 }, CROWN: B.Body = { x0: -1.15, x1: 1.15, z0: -4.65, z1: -2.45, top: 7.7 }, PP = 0.5;
function palace(k: Kits) {
  const { a, b, t, far } = k, m = a.bronze, W = PAL.x1, zP = 1.35;
  ground(k);
  for (const s of ['front', 'back', 'left', 'right'] as const) B.onSide(b, { x0: -W - 0.15, x1: W + 0.15, z0: PAL.z0 - 0.15, z1: zP, top: PP }, s, (w) => { const n = Math.round(w / (far ? 1.9 : 0.85)); for (let i = 0; i < n; i++) b.block(m.stone, -w / 2 + ((i + 0.5) * w) / n, PP / 2, -0.15, w / n - 0.012, PP, 0.32, pick(B.STONE_TONES, i * 5 + w * 9), 'x', 0.1); }, 0);
  b.quad(m.stone, v3(-W, PP - 0.004, zP - 0.2), v3(W, PP - 0.004, zP - 0.2), v3(W, PP - 0.004, PAL.z1 - 1.3), v3(-W, PP - 0.004, PAL.z1 - 1.3), shade(0xe0c396, 3), 1.2);
  b.within(frame(v3(0, 0, zP)), () => B.steps(b, m, 3.0, PP, 3, 700, 0.3));
  const h = (px: number, y = 1.0, w = 0.85, hh = 1.05): B.Hole => ({ x: px, y, w, h: hh });
  B.wing(b, m, PAL, PP, 0.36, 710, { front: { windows: [h(-3.25), h(-1.85), h(1.85), h(3.25)], doors: [{ x: 0, y: 0.02, w: 1.5, h: 2.2, open: 0 }] }, left: { windows: [h(-1.2), h(1.2)], shutters: true }, right: { windows: [h(-1.2), h(1.2)], shutters: true }, back: { windows: [h(-2.4), h(0), h(2.4)] } });
  // Obergeschoss mit Terrasse, darüber der Thronsaal
  B.wing(b, m, UPPER, PAL.top, 0.32, 730, { front: { windows: [h(-1.9, 0.6, 0.8, 1.0), h(1.9, 0.6, 0.8, 1.0)], doors: [{ x: 0, y: 0.05, w: 1.1, h: 1.75, open: 0 }], plain: true }, left: { windows: [h(0, 0.6)], plain: true }, right: { windows: [h(0, 0.6)], plain: true }, back: { windows: [h(-1.4, 0.6), h(1.4, 0.6)], plain: true } }, B.OCHRE, B.BLUE);
  B.wing(b, m, CROWN, UPPER.top, 0.26, 750, { front: { windows: [h(0, 0.5, 1.15, 0.85)], plain: true }, left: { windows: [h(0, 0.5, 0.8, 0.8)], plain: true }, right: { windows: [h(0, 0.5, 0.8, 0.8)], plain: true }, back: { plain: true } });
  B.onSide(b, UPPER, 'front', (w) => { b.within(frame(v3(0, UPPER.top - PAL.top - 0.42, 0.02)), () => B.entablature(b, m, w, 733, false)); }, PAL.top);
  for (const s of [-1, 1]) { B.horns(b, m, v3(s * 0.62, CROWN.top + 0.3, CROWN.z1 - 0.1), 0.72); B.horns(b, m, v3(s * 2.2, UPPER.top + 0.36, UPPER.z1 - 0.1), 0.72); B.horns(b, m, v3(s * 3.6, PAL.top + 0.4, PAL.z1 - 0.1), 0.72); B.flowerPot(b, m, v3(s * 3.45, PAL.top + 0.02, -2.4), 0.24, 760 + s, s > 0 ? 0xd8402c : 0xf0b040); }
  // Säulenvorhalle
  const eave = 3.0, X = 2.75, z = 0.98;
  for (const [i, px] of [-X, -1.05, 1.05, X].entries()) B.column(b, m, px, z, PP, eave, 1, 740 + i);
  b.block(m.wood, 0, eave + 0.09, z, X * 2 + 0.8, 0.19, 0.36, shade(B.WOOD, 3), 'x', 0.06);
  b.within(frame(v3(0, eave + 0.18, z + 0.2)), () => B.entablature(b, m, X * 2 + 0.96, 9));
  const roof: B.Body = { x0: -X - 0.46, x1: X + 0.46, z0: PAL.z1, z1: z + 0.2, top: eave + 1.02 };
  for (const s of ['left', 'right'] as const) B.onSide(b, roof, s, (w) => b.block(m.plaster, 0, 0.5, -0.06, w, 0.96, 0.12, new THREE.Color(B.PLASTER), 'x', 0.03), eave + 0.12);
  b.quad(m.wood, v3(roof.x0, eave + 0.2, roof.z0), v3(roof.x1, eave + 0.2, roof.z0), v3(roof.x1, eave + 0.2, roof.z1), v3(roof.x0, eave + 0.2, roof.z1), new THREE.Color(0xd9b57c), 0.9);
  B.clayRoof(b, m, roof, roof.top + 0.05, 12); B.horns(b, m, v3(0, roof.top + 0.05, z + 0.1), 0.95);
  for (const s of [-1, 1]) { B.brazier(b, m, v3(s * 2.05, PP, zP - 0.28)); B.jar(b, m, v3(s * 3.75, PP, 0.55), 0.95, 770 + s); }
  // Ratskreis mit bemaltem Rundherd und Steinbänken
  roundPave(k, m.stone, B.STONE_TONES, 780);
  fireBowl(k, C, m.plaster, [[0.95, 0], [0.95, 0.18], [0.84, 0.24], [0.84, 0.34], [0.7, 0.36], [0.62, 0.28], [0.001, 0.28]], (i) => new THREE.Color(i > 4 ? 0xb9a48e : i === 2 || i === 3 ? 0xb8482f : B.CREAM), 0.26, 0.58, 781);
  if (!far) b.within(frame(C), () => { for (let i = 0; i < 20; i++) b.within(frame(pol((i / 20) * TAU, 0.952, 0.1), (i / 20) * TAU, Math.PI / 2), () => b.lathe(m.wood, [[0.055, 0], [0.05, 0.012], [0.001, 0.016]], 10, () => new THREE.Color([B.RED, B.BLUE][i % 2]))); });
  rings(k, m.stone, (s) => pick(B.STONE_TONES, s), 785);
  // Ahnenpfahl auf bemaltem Sockel, Gesetzesstele unter goldener Sonne
  b.within(frame(AHNE), () => { b.block(m.stone, 0, 0.12, 0, 1.5, 0.24, 1.5, shade(B.LIMESTONE, 1), 'x', 0.06); b.block(m.plaster, 0, 0.5, 0, 1.12, 0.54, 1.12, new THREE.Color(B.RED), 'x', 0.03); b.block(m.stone, 0, 0.81, 0, 1.26, 0.1, 1.26, shade(B.LIMESTONE, 2), 'x', 0.1); });
  buildTotem(t, AHNE.clone().setY(0.86), -0.35);
  b.within(frame(GESETZ, 0.4), () => {
    b.block(m.stone, 0, 0.12, 0, 1.6, 0.24, 1.1, shade(B.LIMESTONE, 4), 'x', 0.06); b.block(m.stone, 0, 0.36, 0, 1.25, 0.26, 0.78, shade(B.LIMESTONE, 5), 'x', 0.06);
    b.within(frame(v3(0, 0.48, 0)), () => B.tablet(b, m, 0.98, 2.0, 0.34, 790, true));
    b.within(frame(v3(0, 2.72, 0), 0, Math.PI / 2), () => b.lathe(far ? m.wood : m.bronze, [[0.001, -0.06], [0.32, -0.05], [0.34, 0], [0.32, 0.05], [0.001, 0.1]], 24, () => new THREE.Color(B.GOLD)));
  });
}
/** Runder Platz um das Feuer, vorn an den Weg angeschlossen. */
function roundPave({ b, a }: Kits, mat: THREE.Material, tones: number[], seed: number, accent?: number) {
  b.within(frame(C), () => {
    b.grid(mat, range(0, TAU, b.far ? 16 : 40), [0.001, 2.05], (q, r) => ({ p: pol(q, r, 0.022), uv: [Math.sin(q) * r, Math.cos(q) * r], c: shade(tones[3], seed) }), { closed: true, flip: true });
    roundPaving(b, { ...a.m, marble: mat }, 0.9, 2.08, 0.05, 0.46, seed, (r, s) => (accent !== undefined && r > 1.75 ? shade(accent, s, 0.06) : pick(tones, s)));
  });
}

// ── Stufe 4: Buleuterion ────────────────────────────
const BU = { hx: 3.55, z0: -4.95, z1: 1.35, wall: -0.55, p: 0.72, H: 4.35, k: 0.8 };
function bouleuterion(k: Kits) {
  const { a, b, t, far } = k, m = a.m, { hx, z0, z1, p: P, H } = BU, zc = (z0 + z1) / 2, hz = (z1 - z0) / 2;
  ground(k);
  for (let i = 0; i < 2; i++) b.within(frame(v3(0, 0, zc)), () => blockRing(b, m.marble, hx + 0.72 - i * 0.24, hz + 0.6 - i * 0.24, 0.6, i * 0.36, (i + 1) * 0.36, 0.95, 40 + i * 9, A.marble));
  b.quad(m.marble, v3(-hx - 0.1, P - 0.045, z1 + 0.1), v3(hx + 0.1, P - 0.045, z1 + 0.1), v3(hx + 0.1, P - 0.045, BU.wall - 0.4), v3(-hx - 0.1, P - 0.045, BU.wall - 0.4), new THREE.Color(0xd8c8a8), 1.6);
  if (!far) paving(b, m, -hx, hx, BU.wall, z1 + 0.05, 0.7, P, 50);
  for (let i = 0; i < 3; i++) b.slab(m.marble, -2.1, 2.1, 0, P - (i + 1) * 0.18, z1 + 0.55 + i * 0.27, z1 + 0.87 + i * 0.27, A.marble(60 + i), { bev: 0.015 });
  // Ratssaal
  const W = hx * 2, D = BU.wall - z0, win = (px: number, y = 1.5) => ({ x: px, y, w: 0.72, h: 1.15 });
  b.within(frame(v3(0, P, BU.wall)), () => stoneWall(a, W, H, [{ x: 0, y: 0.02, w: 1.6, h: 3.0, door: true }], 61));
  b.within(frame(v3(0, P, z0), Math.PI), () => stoneWall(a, W, H, [win(-2), win(0), win(2)], 63));
  for (const s of [-1, 1]) b.within(frame(v3(s * hx, P, (z0 + BU.wall) / 2), (s * Math.PI) / 2), () => { stoneWall(a, D, H, [win(-1.35), win(0), win(1.35)], 65 + s); for (const q of [-2.03, -0.68, 0.68, 2.03]) b.slab(m.marble, q - 0.16, q + 0.16, 0, H, -0.02, 0.09, A.marble(q * 9), { bev: 0.012 }); });
  for (const s of [-1, 1]) b.slab(m.marble, s * hx - 0.2, s * hx + 0.2, P, P + H, BU.wall - 0.06, BU.wall + 0.24, A.marble(70 + s), { bev: 0.02 });
  // Säulenvorhalle und Dach
  const cx = axes(hx - 0.16, 6); for (const [i, px] of cx.entries()) A.column(b, m, px, z1 - 0.24, P, H, 0.31, 80 + i);
  for (const s of [-1, 1]) A.column(b, m, s * (hx - 0.16), 0.32, P, H, 0.28, 90 + s);
  crown(b, m, { x: 0, z: zc, hx, hz, y: P + H, k: BU.k, axesX: axes(hx - 0.12, 9), axesZ: axes(hz - 0.12, 8), sparse: ['left', 'right'], slope: 0.42, seed: 95, tile: 0.55, relief: (front) => {
    b.within(frame(v3(0, 0.62, 0.02), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.46, 0], [0.46, 0.05], [0.36, 0.1], [0.001, 0.14]], 26, (_q, i) => new THREE.Color(i > 1 ? 0xb8402e : A.GOLD)));
    if (front && !far) { b.within(frame(v3(0, 0.62, 0.16)), () => { b.beam(m.gold, v3(0, -0.24, 0), v3(0, 0.05, 0), 0.06, 0.04, new THREE.Color(A.GOLD)); for (let i = 0; i < 5; i++) { const q = (i - 2) * 0.55; b.beam(m.gold, v3(0, 0.0, 0), v3(Math.sin(q) * 0.24, 0.02 + Math.cos(q) * 0.24, 0), 0.05, 0.03, new THREE.Color(A.GOLD), { w1: 0.1 }); } }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) A.figure(b, frame(v3(s * (0.95 + i * 0.72), 0, 0.1), s * -0.3), 1.02 - i * 0.22, 100 + i, { ...robe(m, [0xf6ecd8, 0x3f72a8, 0xb8482f][i]), pose: i === 1 ? 'staff' : 'bless', flat: 0.7, small: true }); }
  } });
  // Bronzetafeln mit Gesetzen neben der Tür, Girlande
  for (const s of [-1, 1]) b.within(frame(v3(s * 2.05, P + 0.95, BU.wall + 0.02)), () => { b.slab(m.marble, -0.62, 0.62, -0.08, 1.5, 0, 0.05, A.marble(110 + s), { bev: 0.015 }); b.slab(m.bronze, -0.52, 0.52, 0, 1.42, 0.045, 0.08, new THREE.Color(0xd09a58), { bev: 0.015 }); if (!far) for (const [i, w] of ['ΝΟΜΟΣ', 'ΒΟΥΛΗ', 'ΔΗΜΟΣ', 'ΔΙΚΗ', 'ΕΙΡΗΝΗ'].entries()) letters(t, w, 0.13, (px, y) => v3(px, 1.18 - i * 0.24 + y, 0.086), () => v3(0, 0, 1), 0x6b4326); });
  if (!far) for (let i = 0; i < 5; i++) A.garland(b, m, v3(cx[i], P + H - 0.35, z1 + 0.04), v3(cx[i + 1], P + H - 0.35, z1 + 0.04), 0.3, v3(0, 0, 1), 120 + i);
  for (const s of [-1, 1]) A.lampStand(b, m, v3(s * 2.6, 0, z1 + 1.05), 1.15);
  // Ratskreis: Altarfeuer und Marmorbänke
  roundPave(k, m.marble, A.PAVING, 130, 0xc8885e);
  fireBowl(k, C, m.marble, [[1.0, 0], [1.0, 0.14], [0.86, 0.17], [0.74, 0.24], [0.74, 0.5], [0.86, 0.56], [0.86, 0.64], [0.72, 0.64], [0.66, 0.56], [0.001, 0.56]], (i) => (i > 7 ? new THREE.Color(0xb9a894) : A.marble(131)), 0.54, 0.54, 132);
  b.within(frame(C), () => ringBand(b, m, 0.765, 0.28, 0.46, BAND.meander, 16)); rings(k, m.marble, A.marble, 135);
  // Statue des Ahnen, Gesetzesstele
  b.within(frame(AHNE, -0.35), () => { plinth(k, m.marble, A.marble, 1.25, 1.15); A.figure(b, frame(v3(0, 1.15, 0)), 2.45, 7, { ...robe(m, 0xf0c070), skinMat: far ? m.wood : m.bronze, robeMat: far ? m.wood : m.bronze, skin: new THREE.Color(0xd09050), cloak: new THREE.Color(0xe0a860), pose: 'staff' }); if (!far) letters(t, 'ΑΡΧΗΓΟΣ', 0.13, (px, y) => v3(px, 0.62 + y, 0.505), () => v3(0, 0, 1), 0x9c3a26); });
  b.within(frame(GESETZ, 0.4), () => {
    plinth(k, m.marble, (s) => A.marble(s + 5), 1.15, 0.5); b.slab(m.marble, -0.46, 0.46, 0.5, 2.55, -0.13, 0.13, A.marble(141), { bev: 0.02 }); b.slab(m.marble, -0.55, 0.55, 2.55, 2.67, -0.2, 0.2, A.marble(142), { bev: 0.02, under: true });
    for (const s of [0, Math.PI]) A.palmette(b, m.gold, frame(v3(0, 2.66, s ? -0.02 : 0.02), s).multiply(new THREE.Matrix4().makeScale(0.55, 0.55, 0.55)), new THREE.Color(A.GOLD), 7, !far);
    if (!far) for (let i = 0; i < 9; i++) letters(t, ['ΘΕΟΙ', 'ΕΔΟΞΕΝ', 'ΤΗΙΒΟΥΛΗΙ', 'ΚΑΙΤΩΙ', 'ΔΗΜΩΙ', 'ΝΟΜΟΙ', 'ΤΩΝΠΡΟ', 'ΓΟΝΩΝ', 'ΑΕΙ'][i], 0.1, (px, y) => v3(px, 2.28 - i * 0.18 + y, 0.133), () => v3(0, 0, 1), 0x9c3a26);
  });
}
const robe = (m: Kits['a']['m'], c: number) => ({ skin: new THREE.Color(IVORY), robe: new THREE.Color(c), cloak: new THREE.Color(c).multiplyScalar(0.86), hair: new THREE.Color(0x8a5a34), skinMat: m.marble, robeMat: m.marble });
/** Gestufter Sockel der Breite `w`, Oberkante bei `h`. */
function plinth({ b }: Kits, mat: THREE.Material, c: (s: number) => THREE.Color, w: number, h: number) {
  const q = (d: number, y0: number, y1: number, s: number) => b.slab(mat, -d / 2, d / 2, y0, y1, -d / 2, d / 2, c(s), { bev: 0.025, under: y0 > 0 });
  q(w, 0, 0.2, 1); if (h > 0.6) { q(w * 0.8, 0.2, h - 0.14, 2); q(w * 0.92, h - 0.14, h, 3); } else q(w * 0.86, 0.2, h, 2);
}

// ── Stufe 5: Fachwerk-Rathaus ───────────────────────
const FW: Box = { x0: -3.45, x1: 3.45, z0: -4.75, z1: 0.4 }, FU: Box = { x0: -3.6, x1: 3.6, z0: -4.9, z1: 0.85 }, G5 = 2.75, U5 = G5 + 0.26, E5 = U5 + 2.35, RISE5 = 3.9, ERK = 0.74, BELL5 = v3(0, E5 + RISE5 + 1.78, -1.9);
const roofZ5 = (FU.z0 + FU.z1) / 2;
function townhall(k: Kits) {
  const { M, b, t, a, far } = k, { m } = M, W = FU.x1 - FU.x0, wood = (s: number) => shade(BEAM, 500 + s, 0.09), stone = (s: number) => pick(QUOIN, 520 + s);
  ground(k);
  b.slab(m.stone, FU.x0 - 0.15, FU.x1 + 0.15, 0, 0.16, FU.z0, FU.z1 + 0.25, stone(1), { bev: 0.03 }); if (!far) paving(b, a.m, FW.x0 + 0.1, FW.x1 - 0.1, FW.z0 + 2.2, FU.z1 + 0.2, 0.6, 0.195, 530);
  // Erdgeschoss: vorn offene Halle auf Eichenständern, hinten gemauerte Amtsstube
  const back = -2.3, bay = { ...FW, z1: back };
  onFace(b, bay, 'front', 0.16, (w) => wall(M, w, G5 - 0.16, [{ x: 0, y: 0.02, w: 1.25, h: 2.1, arch: 'round', kind: 'door', color: 0x3f7a6a }, { x: -2.1, y: 0.95, w: 0.8, h: 1.0, kind: 'window', arch: 'round' }, { x: 2.1, y: 0.95, w: 0.8, h: 1.0, kind: 'window', arch: 'round' }], 540));
  onFace(b, bay, 'back', 0, (w) => wall(M, w, G5, [{ x: -1.7, y: 1.1, w: 0.7, h: 0.95, kind: 'window', arch: 'round' }, { x: 1.7, y: 1.1, w: 0.7, h: 0.95, kind: 'window', arch: 'round' }], 541));
  for (const s of ['left', 'right'] as const) onFace(b, bay, s, 0, (w) => wall(M, w, G5, [{ x: 0, y: 1.1, w: 0.7, h: 0.95, kind: 'window', arch: 'round' }], 542));
  for (const s of [-1, 1]) for (const e of [-1, 1]) quoins(M, s * FW.x1, e < 0 ? FW.z0 : back, s, e, 0, G5, 545 + s + e * 3);
  const posts: Array<[number, number]> = [...[-3.25, -1.15, 1.15, 3.25].map((x): [number, number] => [x, FU.z1 - 0.3]), [-3.25, -0.9], [3.25, -0.9]];
  for (const [i, [x, z]] of posts.entries()) {
    b.block(m.stone, x, 0.36, z, 0.52, 0.42, 0.52, stone(i + 5), 'y', 0.1); b.block(m.wood, x, (0.55 + G5) / 2, z, 0.32, G5 - 0.55, 0.32, wood(i), 'y', 0.16);
    const arms = i < 4 ? [[1, 0], [-1, 0]].filter(([d]) => Math.abs(x + d * 0.7) < 3.3) : [[0, 1], [0, -1]];
    for (const [dx, dz] of arms) { const n = far ? 1 : 4; for (let j = 0; j < n; j++) { const P = (q: number) => v3(x + dx * 0.85 * (1 - Math.cos((q * Math.PI) / 2)), G5 - 0.95 + 0.9 * Math.sin((q * Math.PI) / 2), z + dz * 0.85 * (1 - Math.cos((q * Math.PI) / 2))); b.beam(m.wood, P(j / n), P((j + 1) / n), 0.17, 0.17, wood(20 + i), { bevel: 0.1 }); } }
  }
  for (const x of [-3.25, 3.25]) b.block(m.wood, x, G5 - 0.1, (back + FU.z1) / 2, 0.26, 0.24, FU.z1 - back, wood(x), 'z', 0.08); b.block(m.wood, 0, G5 - 0.1, FU.z1 - 0.3, W - 0.2, 0.26, 0.28, wood(31), 'x', 0.08);
  b.slab(m.wood, FU.x0, FU.x1, G5, U5, FU.z0, FU.z1, wood(33), { bev: 0.03, under: true });
  onFace(b, FU, 'front', 0, (w) => joists(M, w, G5 + 0.12, 0.02, 550));
  // Marktstand in der Halle: Tisch mit Waage, Fässchen, Säcke
  b.within(frame(v3(-2.15, 0.17, -1.15), 0.1), () => { b.slab(m.wood, -0.7, 0.7, 0.72, 0.79, -0.32, 0.32, shade(OAK_LIGHT, 555), { bev: 0.015, under: true }); for (const s of [-1, 1]) b.block(m.wood, s * 0.55, 0.36, 0, 0.09, 0.72, 0.5, wood(35 + s), 'y', 0.05); for (let i = 0; i < 4; i++) b.block(m.plaster, -0.45 + i * 0.3, 0.83, 0.05 * (i % 2), 0.22, 0.09, 0.3, shade([0x3f72a8, 0xb8482f, 0xe0b050, 0x4f8f5c][i], i), 'x', 0.1); });
  // Obergeschoss: Fachwerk mit Fensterreihe
  const w1 = { y: 0.72, w: 0.78, h: 1.05 };
  onFace(b, FU, 'front', U5, (w) => { timberWall(M, w, E5 - U5, [-1.55, 0, 1.55].map((x) => ({ x, ...w1, flowers: 0xe0503a })), 560); });
  onFace(b, FU, 'back', U5, (w) => timberWall(M, w, E5 - U5, [-2, 0, 2].map((x) => ({ x, ...w1 })), 561)); for (const s of ['left', 'right'] as const) onFace(b, FU, s, U5, (w) => timberWall(M, w, E5 - U5, [-1.6, 0.2].map((x) => ({ x, ...w1, shutters: true })), 562));
  // Steiler Giebel nach vorn, darin das Wappen
  const turn = frame(v3(0, 0, roofZ5), Math.PI / 2);
  for (const s of [1, -1]) b.within(frame(v3(0, E5, s > 0 ? FU.z1 : FU.z0), s > 0 ? 0 : Math.PI), () => timberGable(M, W / 2, RISE5, 570 + s, false));
  b.within(frame(v3(0, E5 + 1.75, FU.z1 + 0.1)), () => treeShield(M, 0.62, 0x2f5f9e, 575));
  for (const s of [-1, 1]) { b.within(frame(v3(s * 1.55, E5 + 0.42, FU.z1 + 0.11)), () => casement(M, 0.5, 0.62, 577 + s, {})); b.within(frame(v3(0, E5 + 1.52, FU.z0 - 0.11), Math.PI), () => s > 0 && casement(M, 0.8, 0.85, 579, {})); }
  b.within(turn, () => gableRoof(M, { L: (FU.z1 - FU.z0) / 2 + 0.3, d: W / 2, y: E5 + 0.05, rise: RISE5, over: 0.34, seed: 580, boards: [-1, 1], w: 0.3, e: 0.34 }));
  // Zwei achteckige Erker mit spitzem Helm
  for (const s of [-1, 1]) b.within(frame(v3(s * (FU.x1 - 0.42), 0, FU.z1 + 0.02)), () => {
    const y0 = U5 - 0.12, y1 = E5 + 0.75;
    b.lathe(m.stone, [[0.12, y0 - 0.95], [0.2, y0 - 0.85], [0.32, y0 - 0.55], [0.58, y0 - 0.25], [ERK + 0.1, y0 - 0.12], [ERK + 0.1, y0]], far ? 8 : 24, (_q, i) => stone(i + 40));
    eachSide(b, ERK, y0, (i, w) => {
      b.quad(m.plaster, v3(-w / 2, 0, 0), v3(w / 2, 0, 0), v3(w / 2, y1 - y0, 0), v3(-w / 2, y1 - y0, 0), new THREE.Color(0xfaeed4), 2.4);
      for (const y of [0.08, 0.74, 2.02, y1 - y0 - 0.08]) b.block(m.wood, 0, y, 0.01, w, 0.14, 0.08, wood(50 + i + y * 9), 'x', 0);
      if ([0, 1, 7, s > 0 ? 2 : 6].includes(i)) b.within(frame(v3(0, 0.86, 0.105)), () => casement(M, w - 0.2, 1.06, 590 + i, {}));
      else if (!far) b.beam(m.wood, v3(-w / 2, 0.8, 0.01), v3(w / 2, 1.96, 0.01), 0.1, 0.06, wood(55 + i), { up: v3(0, 0, 1), bevel: 0 });
      b.beam(m.wood, v3(w / 2, 0, -0.01), v3(w / 2, y1 - y0, -0.01), 0.13, 0.13, wood(60 + i), { bevel: 0.1 });
    });
    polyRoof(M, ERK + 0.2, y1 - 0.04, 0.03, y1 + 2.45, 600 + s * 9, { w: 0.2, e: 0.26 });
    b.blob(far ? m.wood : m.gold, v3(0, y1 + 2.62, 0), 0.1, 0.13, 0.1, new THREE.Color(0xffcf5a), 1, 1, 0, 10, 7);
  });
  // Dachreiter mit Ratsglocke
  b.within(frame(v3(0, E5 + RISE5 - 0.45, -1.9)), () => {
    const q = 0.52; for (let i = 0; i < 4; i++) b.within(frame(v3(0, 0, 0), (i * Math.PI) / 2), () => b.within(frame(v3(0, 0, q)), () => { b.quad(m.wood, v3(-q, 0, 0), v3(q, 0, 0), v3(q, 1.1, 0), v3(-q, 1.1, 0), shade(OAK, 610 + i), 0.9); b.block(m.wood, 0, 1.1, 0.02, q * 2 + 0.12, 0.12, 0.12, wood(70 + i), 'x', 0.05); b.block(m.wood, 0, 2.28, 0.0, q * 2 + 0.08, 0.14, 0.12, wood(75 + i), 'x', 0.05); }));
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.block(m.wood, x * q, 1.7, z * q, 0.13, 1.2, 0.13, wood(80 + x + z), 'y', 0.1);
    b.within(frame(v3(0, 2.34, 0)), () => { pyramidRoof(M, q + 0.2, 2.05, 620, { w: 0.2, e: 0.26 }); b.blob(far ? m.wood : m.gold, v3(0, 2.2, 0), 0.12, 0.15, 0.12, new THREE.Color(0xffcf5a), 1, 1, 0, 10, 7); });
  });
  stack(b, a.m, v3(2.2, E5 + 0.75, -3.6), 0.34, 0.3, 2.6, 625, { tones: [0xc4704e, 0xb8624a, 0xce8260], soot: 0.3 });
  for (const s of [-1, 1]) b.within(frame(v3(s * 1.15, 1.75, FU.z1 - 0.13)), () => cresset(M));
  // Ratskreis: Feuerkorb auf achteckigem Stein, Eichenbänke
  roundPave(k, m.stone, QUOIN, 630);
  b.within(frame(C), () => { polySlab(b, m.stone, 0.95, 0.03, 0.22, (i) => stone(i + 60)); polySlab(b, m.stone, 0.8, 0.22, 0.4, (i) => stone(i + 70)); for (let i = 0; i < 8; i++) { const c = new THREE.Color(0x6f6a68); b.beam(m.iron, corner(0.6, i, 0.4), corner(0.66, i, 0.86), 0.045, 0.045, c, { bevel: 0 }); for (const y of [0.6, 0.84]) b.beam(m.iron, corner(0.63, i, y), corner(0.63, i + 1, y), 0.03, 0.045, c, { bevel: 0 }); } });
  fireplace(t, C.clone().setY(0.38), 0.52, 632, 80);
  for (const s of [-1, 1]) for (const q of [1.02, 1.62, 2.22]) b.within(frame(pol(s * q, 1.64, 0.04).add(C), s * q), () => { b.slab(m.wood, -0.45, 0.45, 0.4, 0.47, -0.17, 0.17, shade(OAK_LIGHT, q * 9 + s, 0.08), { bev: 0.015, under: true }); for (const e of [-1, 1]) b.block(m.wood, e * 0.33, 0.2, 0, 0.09, 0.42, 0.28, wood(q * 9 + e), 'y', 0.05); });
  // Roland, der Hüter des Marktrechts; Urkundenstein
  b.within(frame(AHNE, -0.35), () => {
    plinth(k, m.stone, (s) => stone(s + 80), 1.35, 1.0); b.slab(m.stone, -0.3, 0.3, 1.0, 3.9, -0.5, -0.24, stone(85), { bev: 0.03 }); b.within(frame(v3(0, 3.9, -0.37)), () => pyramidRoof(M, 0.36, 0.7, 636, { w: 0.16, e: 0.2 }));
    A.figure(b, frame(v3(0, 1.0, 0)), 2.75, 9, { skin: new THREE.Color(0xf0dcc0), robe: new THREE.Color(0xb9c0c6), cloak: new THREE.Color(0xb8402e), hair: new THREE.Color(0xe0b050), skinMat: m.stone, robeMat: m.stone, pose: 'staff' }); b.within(frame(v3(-0.1, 2.45, 0.42)), () => treeShield(M, 0.36, 0xb8402e, 637));
  });
  b.within(frame(GESETZ, 0.4), () => {
    plinth(k, m.stone, (s) => stone(s + 90), 1.35, 0.45); onFace(b, { x0: -0.5, x1: 0.5, z0: -0.22, z1: 0.22 }, 'front', 0.45, () => b.slab(m.stone, -0.5, 0.5, 0, 1.75, -0.44, 0, stone(95), { bev: 0.03 }));
    b.within(frame(v3(0, 2.2, 0)), () => gableRoof(M, { L: 0.66, d: 0.36, y: 0, rise: 0.42, over: 0.1, seed: 640, w: 0.16, e: 0.2, tones: SHINGLE, mat: m.wood }));
    for (const [i, y] of [1.52, 0.78].entries()) { b.slab(m.plaster, -0.36, 0.36, y - 0.3, y + 0.32, 0.215, 0.235, new THREE.Color(0xfaf0d6), { bev: 0 }); if (!far) { for (let q = 0; q < 6; q++) b.block(m.wood, -0.04, y + 0.2 - q * 0.08, 0.238, 0.52 - (q % 3) * 0.07, 0.018, 0.006, new THREE.Color(0x6b4a34), 'x', 0); b.blob(m.plaster, v3(0.24, y - 0.24, 0.245), 0.055, 0.055, 0.02, new THREE.Color(0xc8402e), i, 1, 0, 12, 6); } }
  });
}

// ── Stufe 6: Palazzo Pubblico ───────────────────────
const PZ: Box = { x0: -3.95, x1: 3.95, z0: -4.75, z1: 0.75 }, P6 = 0.36, G6 = P6 + 3.0, U6 = G6 + 2.55, E6 = U6 + CORNICE_H, TW = 1.18, TZ = PZ.z1 - TW + 0.16, T6 = 10.1, CLOCK6 = { y: 9.05, k: 0.92 }, BELL6 = v3(0, T6 + 0.42 + 1.62, TZ);
function palazzo(k: Kits) {
  const { S, b, a, far } = k, { m, r } = S, W = PZ.x1 - PZ.x0, D = PZ.z1 - PZ.z0, stone = (s: number) => pick(ASHLAR_TONES, 700 + s), back = -1.35;
  ground(k);
  b.slab(m.stone, PZ.x0 - 0.35, PZ.x1 + 0.35, 0, P6 / 2, PZ.z0 - 0.2, PZ.z1 + 0.85, stone(1), { bev: 0.03 }); b.slab(m.stone, PZ.x0 - 0.12, PZ.x1 + 0.12, P6 / 2, P6 - 0.04, PZ.z0 - 0.08, PZ.z1 + 0.5, stone(2), { bev: 0.03 });
  if (!far) paving(b, a.m, PZ.x0 + 0.25, PZ.x1 - 0.25, back, PZ.z1 + 0.42, 0.65, P6, 710);
  // Laubengang: fünf Bögen, dahinter die Ratsstuben
  const ax = [-3.0, -1.5, 0, 1.5, 3.0];
  b.within(frame(v3(0, P6, PZ.z1)), () => {
    arcade(b, r, -W / 2 + 0.01, W / 2 - 0.01, G6 - P6, 0.42, ax.map((x) => ({ x, r: 0.58 })), 1.85, 720);
    for (const x of [-3.76, -2.25, -0.75, 0.75, 2.25, 3.76]) slimColumn(S, v3(x, 0, 0.09), 2.5, 0.12, 725 + x);
    if (!far) for (const x of [-2.25, -0.75, 0.75, 2.25]) b.within(frame(v3(x, 2.66, 0.03)), () => { b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.stone, [[0.2, 0], [0.19, 0.03], [0.14, 0.03], [0.13, 0.015], [0.001, 0.015]], 18, (_q, i) => tone(i > 2 ? REN_BLUE : 0xfaeac8))); });
  });
  const cross = (x: number, y = 0.75) => ({ x, y, w: 0.82, h: 1.25, kind: 'cross' as const, top: 'tri' as const }), low = (x: number) => ({ x, y: 0.95, w: 0.72, h: 1.1, kind: 'arch' as const });
  b.within(frame(v3(0, P6, back)), () => facade(S, W - 0.5, G6 - P6, [low(-3.0), low(-1.5), { x: 0, y: 0.01, w: 1.15, h: 2.15, kind: 'leaf' }, low(1.5), low(3.0)], 730, { mat: 'plaster', tint: 0xf8dcae }));
  b.quad(m.plaster, v3(PZ.x0 + 0.2, G6 - 0.12, back), v3(PZ.x1 - 0.2, G6 - 0.12, back), v3(PZ.x1 - 0.2, G6 - 0.12, PZ.z1 - 0.3), v3(PZ.x0 + 0.2, G6 - 0.12, PZ.z1 - 0.3), tone(0x7fa4d8), 2.4);
  for (const f of ['left', 'right'] as const) { const sx = f === 'left' ? 1 : -1, open = sx * (D / 2 - 1.05); onFace(b, PZ, f, P6, (w) => { facade(S, w, G6 - P6, [{ x: open, y: 0.01, w: 1.1, h: 2.4, kind: 'open', T: 0.42 }, low(sx * -0.35), low(sx * -1.85)], 740); }); onFace(b, PZ, f, G6, (w) => { facade(S, w, U6 - G6, [cross(-1.7), cross(0), cross(1.7)], 745); stringCourse(S, w, -0.08, 747); starCornice(S, w, U6 - G6, 750); }); }
  onFace(b, PZ, 'back', 0, (w) => { facade(S, w, U6, [low(-2.6), low(0), low(2.6), cross(-2.6, G6 + 0.75), cross(0, G6 + 0.75), cross(2.6, G6 + 0.75)].map((q, i) => (i < 3 ? { ...q, y: P6 + 0.95 } : q)), 755); stringCourse(S, w, G6 - 0.08, 756); starCornice(S, w, U6, 757); });
  // Festsaal mit Kreuzfenstern zwischen Pilastern
  onFace(b, PZ, 'front', G6, (w) => {
    facade(S, w, U6 - G6, [cross(-3.0), cross(-1.75), cross(1.75), cross(3.0)].map((q) => ({ ...q, w: 0.76 })), 760); stringCourse(S, w, -0.08, 761, 0.16);
    for (const x of [-3.78, -2.38, 2.38, 3.78]) pilaster(S, x, 0.1, U6 - G6, 0.26, 765 + x); starCornice(S, w, U6 - G6, 770);
  });
  for (const s of [-1, 1]) for (const e of [-1, 1]) quoins({ b, m }, s * PZ.x1, e < 0 ? PZ.z0 : PZ.z1, s, e, P6, U6, 772 + s + e * 3, 0.8);
  hipRoof(S, PZ, E6 + 0.02, 1.55, 780, 0.26);
  // Uhrturm in der Mitte
  const box: Box = { x0: -TW, x1: TW, z0: TZ - TW, z1: TZ + TW };
  onFace(b, box, 'front', G6, (w) => { facade(S, w, T6 - G6, [{ x: 0, y: 0.62, w: 1.0, h: 1.75, kind: 'arch' }, ], 790); for (const x of [-w / 2 + 0.16, w / 2 - 0.16]) pilaster(S, x, 0.1, T6 - G6, 0.26, 791 + x); b.within(frame(v3(0, 0.3, 0)), () => { b.slab(m.stone, -0.95, 0.95, 0, 0.16, 0, 0.5, stone(9), { bev: 0.03, under: true }); for (const x of [-0.7, 0.7]) b.beam(m.stone, v3(x, -0.36, 0.02), v3(x, 0.0, 0.38), 0.16, 0.18, stone(x * 9), { bevel: 0.1 }); for (let i = 0; i < (far ? 4 : 9); i++) b.block(m.stone, lerp(-0.85, 0.85, i / (far ? 3 : 8)), 0.44, 0.42, 0.08, 0.58, 0.08, stone(i), 'y', 0.2); b.slab(m.stone, -0.97, 0.97, 0.72, 0.82, 0.32, 0.52, stone(12), { bev: 0.02, under: true }); }); stringCourse(S, w, E6 - G6 + 0.35, 793); });
  for (const f of ['back', 'left', 'right'] as const) onFace(b, box, f, G6, (w) => { facade(S, w, T6 - G6, [{ x: 0, y: E6 - G6 + 2.0, w: 0.62, h: 1.15, kind: 'arch' }], 795); });
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, box, f, T6, (w) => starCornice(S, w, -CORNICE_H + 0.42, 800, { corner: 0.24 }));
  b.within(frame(v3(0, CLOCK6.y, box.z1 + 0.05)).multiply(new THREE.Matrix4().makeScale(CLOCK6.k, CLOCK6.k, 1)), () => buildClockFace(b, r));
  // Glockenstube, Kuppel, Laterne
  b.within(frame(v3(0, T6 + 0.42, TZ)), () => {
    const q = 0.98, h = 1.95; b.slab(m.stone, -TW - 0.1, TW + 0.1, -0.05, 0.02, -TW - 0.1, TW + 0.1, stone(15), { bev: 0.02 });
    for (let i = 0; i < 4; i++) b.within(frame(v3(0, 0, 0), (i * Math.PI) / 2), () => b.within(frame(v3(0, 0, q)), () => { arcade(b, r, -q + 0.01, q - 0.01, h, 0.26, [{ x: 0, r: 0.6 }], 1.12, 810 + i); for (const s of [-1, 1]) slimColumn(S, v3(s * (q - 0.16), 0, 0.04), h, 0.08, 815 + i); b.slab(m.stone, -q - 0.16, q + 0.16, h, h + 0.2, -0.3, 0.16, stone(20 + i), { bev: 0.03, under: true }); }));
    b.block(m.wood, 0, 1.66, 0, 1.8, 0.14, 0.14, shade(OAK, 820), 'x', 0.05);
    b.quad(m.plaster, v3(-q, h - 0.02, -q), v3(q, h - 0.02, -q), v3(q, h - 0.02, q), v3(-q, h - 0.02, q), tone(0xf6e6c4), 2.4); b.within(frame(v3(0, h + 0.3, 0)), () => { dome(S, 0.98, 0.95, 8, 830); b.within(frame(v3(0, 0.95, 0)), () => domeLantern(S, 0.26, 0.6, 840)); });
  });
  for (const s of [-1, 1]) b.within(frame(v3(s * 2.25, P6 + 2.0, PZ.z1 + 0.12)), () => cresset(S));
  // Ratskreis: Schale aus Kupfer auf Marmor, Sternenpflaster, Marmorbänke
  roundPave(k, m.stone, PAVE_TONES, 850, 0x5d86b8);
  b.within(frame(C), () => { b.lathe(m.stone, [[0.92, 0.03], [0.92, 0.14], [0.7, 0.18], [0.42, 0.28], [0.36, 0.42]], 32, (_q, i) => stone(i + 30)); }); fireBowl(k, C, r.patina, [[0.36, 0.42], [0.62, 0.48], [0.82, 0.6], [0.9, 0.72], [0.82, 0.72], [0.74, 0.62], [0.001, 0.58]], () => tone(0xb8e0d0), 0.58, 0.52, 852);
  for (const s of [-1, 1]) for (const q of [1.05, 1.6, 2.15]) bench(b, a.m, frame(pol(s * q, 1.66, 0.05).add(C), s * q).multiply(new THREE.Matrix4().makeScale(0.6, 0.95, 0.8)), 860 + q * 3 + s);
  // Ahnensäule und Gesetzesstein mit Büchern
  b.within(frame(AHNE, -0.35), () => {
    plinth(k, m.stone, (s) => stone(s + 40), 1.3, 0.85); b.lathe(m.stone, [[0.36, 0.85], [0.36, 0.95], [0.27, 1.02], [0.28, 1.8], [0.24, 3.2], [0.25, 3.26], [0.38, 3.42], [0.42, 3.44], [0.42, 3.54], [0.001, 3.54]], far ? 10 : 28, () => stone(45));
    if (!far) for (let i = 0; i < 8; i++) A.palmette(b, r.brass, frame(pol((i / 8) * TAU, 0.27, 3.16), (i / 8) * TAU, 0.3).multiply(new THREE.Matrix4().makeScale(0.26, 0.28, 0.26)), tone(0xf2c14e), 5, false);
    A.figure(b, frame(v3(0, 3.54, 0)), 1.7, 11, { skin: tone(0xffd880), robe: tone(0xf2c14e), cloak: tone(0xe0a840), hair: tone(0xd89a30), skinMat: r.brass, robeMat: r.brass, pose: 'bless' });
  });
  b.within(frame(GESETZ, 0.4), () => {
    plinth(k, m.stone, (s) => stone(s + 50), 1.3, 0.45); b.slab(m.stone, -0.46, 0.46, 0.45, 2.05, -0.16, 0.16, stone(55), { bev: 0.03 }); b.slab(m.stone, -0.58, 0.58, 2.05, 2.17, -0.24, 0.24, stone(56), { bev: 0.03, under: true });
    b.tri(m.stone, v3(-0.56, 2.17, 0.2), v3(0.56, 2.17, 0.2), v3(0, 2.55, 0.2), stone(57), 1.4); b.tri(m.stone, v3(0.56, 2.17, -0.2), v3(-0.56, 2.17, -0.2), v3(0, 2.55, -0.2), stone(57), 1.4); for (const s of [-1, 1]) b.beam(m.stone, v3(s * 0.62, 2.19, 0), v3(0, 2.6, 0), 0.46, 0.07, stone(58), { up: v3(0, 0, 1), bevel: 0 });
    b.slab(m.plaster, -0.36, 0.36, 0.62, 1.9, 0.155, 0.175, tone(0x365ca6), { bev: 0 }); b.within(frame(v3(0, 1.62, 0.176)), () => star(b, r.brass, 0.17, 8, tone(0xf2c14e), 0.42, 0.2)); if (!far) for (let q = 0; q < 7; q++) b.block(r.brass, 0, 1.32 - q * 0.09, 0.178, 0.54 - (q % 3) * 0.09, 0.028, 0.008, tone(0xf2c14e), 'x', 0);
  });
}

// ── Abläufe ─────────────────────────────────────────
/** Glocke: schwingt an, läutet und schwingt aus, dann lange Ruhe. */
const swing = (t: number) => { const c = cycle(t, 60); return c > 20 ? 0 : 0.55 * smoothstep(c, 0, 3) * (1 - smoothstep(c, 11, 20)) * Math.sin(c * 4.2); };
const bell = (at: V, size: number) => ({ name: 'glocke', at, build: ({ S, b }: Kits) => b.within(new THREE.Matrix4().makeScale(size, size, size), () => buildBell(S)), move: (o: THREE.Object3D, t: number) => { o.rotation.x = swing(t); } });
const hand = (long: boolean) => ({ name: long ? 'zeigerg' : 'zeigerk', at: v3(0, CLOCK6.y, TZ + TW + 0.05), build: ({ S, b }: Kits) => b.within(new THREE.Matrix4().makeScale(0.82, 0.82, 1), () => buildHand(S, long)), move: (o: THREE.Object3D, t: number) => { o.rotation.z = -(t / 120) * TAU * (long ? 1 : 1 / 12) - (long ? 0 : TAU / 6); } });
const tend = (y: number, r = 1.14) => ({ at: [C.x + r * 0.45, C.z + r] as [number, number], y, face: Math.PI + 0.4, job: 'hütet das Ratsfeuer', path: [[0.4, 6.9], [C.x + r * 0.45, C.z + r]] as Array<[number, number]> });
const clerk = (x: number, z: number, y: number, job: string, via: Array<[number, number]> = []) => ({ at: [x, z] as [number, number], y, face: 0, job, path: [[WAY, 6.6], [WAY, 3.6], ...via, [x, z]] as Array<[number, number]> });
const flag = (x: number, y: number, z: number, top: number, color: number, L = 1.3) => ({ at: v3(x, y, z), top, len: L, h: 0.5, dir: (x < 0 ? -1 : 1) as 1 | -1, color });
export const RATHAUS_STUFEN: Stages = {
  2: { key: 'rathaus-2', distance: 65, build: longhouse, effects: openFire(C.clone().setY(0.18), 0.5, 1.2, { light: 11, seed: 21 }), work: [tend(0), clerk(2.1, 2.35, 0, 'empfängt die Gäste am Tor')] },
  3: { key: 'rathaus-3', distance: 70, build: palace, effects: openFire(C.clone().setY(0.34), 0.48, 1.15, { light: 11, seed: 22 }), flags: [flag(-3.75, PAL.top, -3.6, 3.2, B.RED), flag(3.75, PAL.top, -3.6, 3.2, B.BLUE)], fires: [-1, 1].map((s) => ({ at: v3(s * 2.05, PP + 0.84, 1.07), r: 0.13, h: 0.5, light: 4 })), work: [tend(0), clerk(0, 0.45, PP, 'ruft zum Rat', [[0.6, 2.7]])] },
  4: { key: 'rathaus-4', distance: 72, build: bouleuterion, effects: openFire(C.clone().setY(0.62), 0.44, 1.1, { light: 11, seed: 23 }), fires: [-1, 1].map((s) => ({ at: v3(s * 2.6, 1.13, BU.z1 + 1.05), r: 0.12, h: 0.45, light: 4 })), work: [tend(0), clerk(0, 0.35, BU.p, 'verliest die Gesetze', [[0, 2.5]])] },
  5: { key: 'rathaus-5', distance: 78, build: townhall, effects: openFire(C.clone().setY(0.46), 0.44, 1.1, { light: 11, seed: 24 }), moving: [bell(BELL5.clone().setY(E5 + RISE5 - 0.45 + 2.12), 0.72)], fires: [-1, 1].map((s) => ({ at: v3(s * 1.15, 1.87, FU.z1 + 0.29), r: 0.1, h: 0.4, light: 4 })), work: [tend(0), clerk(-2.0, -0.35, 0.16, 'wiegt und siegelt auf dem Markt', [[1.95, 2.7], [0.3, 2.0], [0, -0.3]])] },
  6: { key: 'rathaus-6', distance: 82, build: palazzo, effects: openFire(C.clone().setY(0.66), 0.42, 1.05, { light: 11, seed: 25 }), moving: [bell(BELL6, 0.62), hand(true), hand(false)], fires: [-1, 1].map((s) => ({ at: v3(s * 2.25, P6 + 2.12, PZ.z1 + 0.54), r: 0.1, h: 0.4, light: 4 })), flags: [flag(-3.6, E6 + 0.3, PZ.z1 - 0.3, 2.2, REN_BLUE, 1.2), flag(3.6, E6 + 0.3, PZ.z1 - 0.3, 2.2, 0xc8452c, 1.2)], work: [tend(0), clerk(0, 0.0, P6, 'nimmt Bittschriften an', [[0.6, 2.2], [0, 1.6]])] },
};
