// Walkmühle (Epoche 5, s_fulling): langes Haus aus Bruchstein und Fachwerk am Mühlwasser. Das Wasserrad dreht die Nockenwelle, die Nocken
// schwingen im Wechsel zwei schwere Hämmer hoch, die in den Eichentrog zurückfallen. Ein Durchgang: Das rohe Tuch rutscht aus der Luke in den
// Trog, Wasser läuft ein, die Hämmer walken es dicht und weiß, die trübe Lauge läuft ab, das Tuch wird über Walze und Spanntisch
// herausgezogen, aufgerollt und in den Kasten gelegt. Alles in Metern, Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import { antikModel, buildAntikYard, drainChannel, drainWater, paving, sink, spout, toRim, type AntikYard } from './antikhof';
import type { WorkSpot } from './arbeit';
import { chute, crate } from './baustoff';
import { spot } from './erz';
import { cord, IRON, IRON_DARK, stretch } from './esse';
import { cycle, foamMaterial, poolMaterial, ribbon, sheet, stream, streamMaterial, track, waterMaterial, wayLength, type Stream } from './fliessen';
import { hash01, type BauKit } from './kit';
import { bucketWheel, cutout } from './kultur';
import { channelBed, kerbs, torchFlame, torchPost, type Hof } from './landgut';
import { chamber, BEAM, cornice, gableRoof, joists, OAK, OAK_DARK, OAK_LIGHT, onFace, QUOIN, quoins, RUBBLE_TILE, SHINGLE, timberGable, timberWall, treeShield, wall, type Box } from './mittelalter';
import { hofOf } from './stahl';
import { barrel, frame, pick, range, shade, soft, TAU, v3, type V } from './teile';
import { clothLump, clothRoll, clothRun, FULLED, RAW_CLOTH, roller, tenterFrame, tenterhooks } from './tuch';
import { dressYard, yard } from './urzeit';
import { drops } from './wasserbau';
import { bolt, clothLine } from './weben';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
const R = 5, rim = (a: number) => 4.72 + 0.12 * Math.sin(a * 3 + 1.4) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 10301) - 0.5) * 0.35;
const HOUSE: Box = { x0: -3.75, x1: 1.75, z0: -3.7, z1: -0.95 }, STONE = 1.75, EAVE = 3.3, RISE = 1.95, HCX = (HOUSE.x0 + HOUSE.x1) / 2;
/** Rad und Welle. */
const AX = { y: 1.3, z: -0.35 }, WX = 2.82, WR = 1.2, WW = 0.62;
/** Hämmer: Drehpunkt, Mitte des Kopfs in Ruhe, Halbmesser der Nocken. */
const X0 = 0.1, XS = [X0 - 0.34, X0 + 0.34], PIVOT = v3(0, 2.75, 1.5), HEAD = v3(0, 0.98, 0.76), CAM = 0.6, TONGUE = 1.47;
const BEAT = 1.5, SPIN = TAU / 3 / BEAT, LET = (75 / 180) * Math.PI;
/** Trog (Querschnitt z, y), Tisch, Rolle, Kasten. */
const TW = 0.72, PROFILE: Array<[number, number]> = [[0.36, 0.7], [0.7, 0.42], [1.05, 0.36], [1.4, 0.45], [1.68, 0.75], [1.82, 1.2]];
const CLOTH = 1.06, TOPZ = 2.2, TOPY = 1.56, ENDZ = 3.62, ENDY = 1.0, ROLL = v3(X0, 0.93, 3.8), BOX = v3(X0, 0, 4.4);
/** Teich, Gerinne, Graben. */
const TANK: Box = { x0: 2.0, x1: 3.64, z0: -3.85, z1: -2.45 }, TH = 2.5, LEVEL = 2.7, FLUME = { y: 2.55, z0: -2.45, y1: 1.86, z1: -1.55 }, SPRING = v3(2.5, 0, -3.55);
const RACE = [v3(WX, 0.12, AX.z - 0.2), v3(WX, 0.115, 1.4), v3(WX - 0.12, 0.1, 3.3)];
const FILL = [v3(2.12, 2.52, -2.35), v3(2.12, 2.2, 0.7), v3(X0 + TW + 0.02, 1.4, 1.05)], WASTE = [v3(X0 + TW - 0.02, 0.43, 1.05), v3(WX - 0.4, 0.27, 1.55)];
const HATCH = v3(-1.75, 2.28, HOUSE.z1 + 0.06), SLIP = [HATCH, v3(X0 - TW + 0.02, 1.3, 1.12)];

/** Winde der Haltetaue: quer zwischen den beiden Seitenbalken des Bocks. */
const WINCH = v3(X0, 2.76, -0.05), WINCH_R = 0.075;

// ── Ablauf ──────────────────────────────────────────
const T = 27 * BEAT, LONG = 6.5, SPEED = 0.8, PULL = 23.4;
/** Hub eines Hammers: Der Nocken schiebt die Zunge hoch, gleitet ab, der Hammer fällt und federt kurz nach. */
function lift(i: number, t: number): number {
  const p = cycle(t + (i * BEAT) / 2, BEAT), f = p * SPIN;
  if (f < LET) { const dz = PIVOT.z - (AX.z + CAM * Math.cos(f)), dy = PIVOT.y - (AX.y + CAM * Math.sin(f)); return Math.max(0, Math.atan2(dz, dy) - Math.acos(TONGUE / Math.hypot(dz, dy))); }
  const s = p - LET / SPIN, fall = 0.34;
  return s < fall ? 0.407 * (1 - (s / fall) ** 2) : 0.035 * Math.max(0, Math.sin(((s - fall) / 0.14) * Math.PI)) * (s < fall + 0.14 ? 1 : 0);
}
/** Zum Beladen und Entladen hängen die Hämmer hoch. */
const hung = (t: number) => track(cycle(t, T), [[2.2, 0.46], [3.0, 0], [21.8, 0], [22.6, 0.46]]);
const swing = (i: number, t: number) => Math.max(lift(i, t), hung(t));
const level = (t: number) => track(cycle(t, T), [[1.8, 0], [7, 1], [22.6, 1], [26.4, 0]]);
/** Schiebetüren der Luke: gehen auf, kurz bevor das nächste Tuch kommt, und danach wieder zu. */
const hatch = (t: number) => track(cycle(t, T, 2), [[0.7, 0], [1.9, 1], [3.4, 1], [4.5, 0]]);
const fulled = (t: number) => track(cycle(t, T), [[4, 0], [21.5, 1]]);

// ── Teile ───────────────────────────────────────────
/** Tuchboden hinter der Luke: Regal mit rohem Tuch, die Rutsche fängt drinnen an. Ursprung = Mitte der Lukenschwelle. */
function buildLoft(h: Hof) {
  const { M } = h, { b, m } = M, d = 1.3, back = -0.09 - d;
  chamber(M, -0.8, 0.8, -0.04, 1.0, -0.09, d, 10600);
  for (const y of [0.42, 0.74]) { b.block(m.wood, 0, y, back + 0.17, 1.56, 0.035, 0.32, shade(OAK, 10602 + y), 'x', 0); for (let k = 0; k < 4; k++) bolt(h.t, h.a.bronze, frame(v3(-0.57 + k * 0.38, y + 0.02, back + 0.17), Math.PI / 2), 0.28, 0.1, k % 2 ? FULLED : RAW_CLOTH, 10604 + k + y * 9); }
  for (const x of [-0.62, 0.62]) b.block(m.wood, x, 0.36, back + 0.3, 0.06, 0.76, 0.05, shade(OAK_DARK, 10612 + x), 'y', 0);
}
function buildHouse(h: Hof) {
  const { M } = h, { b, m } = M, q = HOUSE, up = EAVE - STONE - 0.06;
  onFace(b, q, 'front', 0, (w) => {
    wall(M, w, STONE, [{ x: -1.76, y: 0, w: 0.82, h: 1.62, kind: 'door', arch: 'round', color: 0x35706a }, { x: -0.45, y: 0.72, w: 0.5, h: 0.68, kind: 'window', arch: 'round' }], 10310);
    joists(M, w, STONE + 0.02, 0.1, 10311);
    b.within(frame(v3(0, STONE + 0.06, 0.1)), () => {
      timberWall(M, w, up, [{ x: -2.0, y: 0.55, w: 0.55, h: 0.62, shutters: true, flowers: 0xd8483a }, { x: HATCH.x - HCX, y: 0.36, w: 0.74, h: 0.84, open: true }, { x: 0.62, y: 0.55, w: 0.55, h: 0.62, shutters: true }, { x: 1.95, y: 0.55, w: 0.55, h: 0.62, shutters: true, flowers: 0xf0b23a }], 10312);
      // Luke, aus der das rohe Tuch kommt
      b.within(frame(v3(HATCH.x - HCX, 0.36, 0)), () => { 
        if (b.far) b.quad(m.wood, v3(-0.35, 0, 0.1), v3(0.35, 0, 0.1), v3(0.35, 0.82, 0.1), v3(-0.35, 0.82, 0.1), new THREE.Color(0x35706a)); else buildLoft(h);
        // davor laufen zwei Schiebetüren (bewegte Teile `tor…`) auf einer Schiene
        for (const y of [-0.02, 0.86]) b.block(m.wood, 0, y, y > 0 ? 0.13 : 0.12, 1.42, 0.05, 0.1, shade(OAK_DARK, 10314), 'x', 0.1); });
    });
  });
  for (const f of ['back', 'left', 'right'] as const) onFace(b, q, f, 0, (w) => {
    wall(M, w, STONE, f === 'back' ? [-1.7, 0, 1.7].map((x) => ({ x, y: 0.7, w: 0.5, h: 0.68, kind: 'window' as const, arch: 'round' as const })) : [{ x: 0.2, y: 0.7, w: 0.5, h: 0.68, kind: 'window', arch: 'round' }], 10320 + w);
    cornice(M, w, STONE - 0.1, 10321);
    b.within(frame(v3(0, STONE + 0.06, 0.06)), () => { timberWall(M, w, up, f === 'back' ? [-1.7, 1.7].map((x) => ({ x, y: 0.55, w: 0.55, h: 0.62, shutters: true })) : [], 10323 + w); if (f !== 'back') b.within(frame(v3(0, up, 0)), () => timberGable(M, w / 2, RISE, 10324, true)); });
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, STONE - 0.1, 10330 + sx * 3 + sz);
  b.within(frame(v3(HCX, 0, (q.z0 + q.z1) / 2)), () => gableRoof(M, { L: (q.x1 - q.x0) / 2 + 0.32, d: (q.z1 - q.z0) / 2 + 0.08, y: EAVE, rise: RISE, over: 0.3, seed: 10340, boards: [-1, 1], tones: SHINGLE, mat: m.wood, w: 0.2, e: 0.26 }));
  // Bank mit fertigen Ballen unter der Luke
  b.within(frame(v3(-1.79, 0, -0.62)), () => { b.slab(m.wood, -0.34, 0.34, 0.36, 0.43, -0.22, 0.22, shade(OAK_LIGHT, 10345), { bev: 0.012, under: true }); for (const x of [-0.25, 0.25]) b.block(m.wood, x, 0.18, 0, 0.09, 0.36, 0.36, shade(OAK, 10346 + x), 'y', 0.1); for (let k = 0; k < 3; k++) bolt(h.t, h.a.bronze, frame(v3(0, k < 2 ? 0.43 : 0.6, k < 2 ? -0.11 + k * 0.21 : 0)), 0.58, 0.1, k === 1 ? 0xf0dcb0 : FULLED, 10347 + k, 0xc4472e); });
}
/** Gemauerter Wasserkasten mit Quellstein, Gerinne aufs Rad, Kropf hinter dem Rad, Graben. */
function buildWater(h: Hof) {
  const { M, a } = h, { b, m } = M, q = TANK, E = 0.2, F = FLUME, wd = (s: number) => shade(OAK, 10360 + s, 0.09), white = new THREE.Color(0xffffff), rubble = { bev: 0, tile: RUBBLE_TILE };
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, q, f, 0, (w) => { wall(M, w, TH, [], 10350 + w); cornice(M, w, TH - 0.12, 10351); });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quoins(M, sx < 0 ? q.x0 : q.x1, sz < 0 ? q.z0 : q.z1, sx, sz, 0, TH - 0.12, 10352 + sx * 3 + sz);
  b.quad(m.stone, v3(q.x0, TH, q.z1), v3(q.x1, TH, q.z1), v3(q.x1, TH, q.z0), v3(q.x0, TH, q.z0), new THREE.Color(0x7d9088));
  const side = 0.34;
  for (const [i, [x0, x1, z0, z1]] of [[q.x0 + 0.26, WX - side, q.z1 - E, q.z1], [WX + side, q.x1, q.z1 - E, q.z1], [q.x0, q.x1, q.z0, q.z0 + E], [q.x0, q.x0 + E, q.z0 + E, q.z1], [q.x1 - E, q.x1, q.z0 + E, q.z1 - E]].entries()) { b.slab(m.rubble, x0, x1, TH, TH + 0.3, z0, z1, white, rubble); b.slab(m.stone, x0 - 0.03, x1 + 0.03, TH + 0.3, TH + 0.38, z0 - 0.03, z1 + 0.03, pick(QUOIN, 10356 + i), { bev: 0.02, under: true }); }
  // Quellstein mit Rohr
  b.slab(m.stone, SPRING.x - 0.24, SPRING.x + 0.24, TH + 0.3, TH + 1.0, SPRING.z - 0.3, SPRING.z - 0.02, pick(QUOIN, 10358), { bev: 0.04 }); b.slab(m.stone, SPRING.x - 0.31, SPRING.x + 0.31, TH + 1.0, TH + 1.1, SPRING.z - 0.36, SPRING.z + 0.05, pick(QUOIN, 10359), { bev: 0.03, under: true });
  b.beam(m.iron, v3(SPRING.x, TH + 0.72, SPRING.z - 0.06), v3(SPRING.x, TH + 0.7, SPRING.z + 0.16), 0.11, 0.09, new THREE.Color(IRON_DARK), { bevel: 0.28 });
  // Gerinne
  const Y = (z: number) => lerp(F.y, F.y1, (z - F.z0) / (F.z1 - F.z0)), leg = -1.95;
  b.beam(m.wood, v3(WX, F.y - 0.07, F.z0), v3(WX, F.y1 - 0.07, F.z1), 0.7, 0.06, wd(1), { up: v3(0, 1, 0), bevel: 0 });
  for (const s of [-1, 1]) { b.beam(m.wood, v3(WX + s * 0.35, F.y + 0.05, F.z0), v3(WX + s * 0.35, F.y1 + 0.05, F.z1), 0.06, 0.34, wd(3 + s), { up: v3(0, 1, 0), bevel: 0.05 }); b.beam(m.wood, v3(WX + s * 0.56, 0, leg), v3(WX + s * 0.42, Y(leg) - 0.14, leg), 0.14, 0.14, shade(OAK_DARK, 10364 + s), { bevel: 0.12 }); }
  for (const z of [leg, F.z1 - 0.06]) b.block(m.wood, WX, Y(z) - 0.17, z, 1.0, 0.11, 0.12, wd(z), 'x', 0.1);
  // Kropf: gebogener Bretterboden hält das Wasser am Rad
  const arc = range(-1.32, -2.95, b.far ? 4 : 12), P = (k: number, r: number, x: number) => v3(x, AX.y + Math.cos(k) * r, AX.z + Math.sin(k) * r);
  for (let i = 0; i + 1 < arc.length; i++) b.beam(m.wood, P((arc[i] + arc[i + 1]) / 2, WR + 0.09, WX - WW / 2 - 0.1), P((arc[i] + arc[i + 1]) / 2, WR + 0.09, WX + WW / 2 + 0.1), WR * 0.165 * (b.far ? 3 : 1), 0.05, wd(20 + i), { up: P(arc[i], 1, 0).sub(v3(0, AX.y, AX.z)), bevel: 0.06 });
  for (const s of [-1, 1]) { b.slab(m.rubble, WX + s * 0.5 - 0.09, WX + s * 0.5 + 0.09, 0, 0.62, AX.z - WR - 0.22, 0.95, white, rubble); b.slab(m.stone, WX + s * 0.5 - 0.12, WX + s * 0.5 + 0.12, 0.62, 0.7, AX.z - WR - 0.26, 0.99, pick(QUOIN, 10370 + s), { bev: 0.02 }); for (const z of [-1.5, -1.1]) b.beam(m.wood, v3(WX + s * 0.44, 0.66, z), v3(WX + s * 0.44, z < -1.3 ? 1.75 : 1.15, z), 0.1, 0.1, wd(30 + s + z), { bevel: 0.12 }); }
  paving(b, a.m, WX - 0.42, WX + 0.42, AX.z - WR - 0.2, 0.98, 0.42, 0.06, 10375);
  channelBed(h, RACE.map((p) => p.clone().setY(p.y - 0.05)), 0.48, 10376); drainChannel(b, a.m, RACE.map((p, i) => (i ? p : p.clone().setZ(1.0))), 0.46, 10377, true);
  // Lager
  for (const [x, w] of [[WX - 0.5, 0.2], [WX + 0.5, 0.2]] as const) { b.slab(m.stone, x - w / 2, x + w / 2, 0.68, AX.y - 0.1, AX.z - 0.2, AX.z + 0.2, pick(QUOIN, x * 3), { bev: 0.03 }); b.block(m.iron, x, AX.y - 0.02, AX.z, 0.16, 0.28, 0.32, new THREE.Color(IRON_DARK), 'y', 0.15); }
}
/** Bock der Hämmer mit Trog. */
function buildStocks(h: Hof) {
  const { M } = h, { b, m } = M, X = 0.98, dark = new THREE.Color(IRON_DARK);
  for (const s of [-1, 1]) {
    const x = X0 + s * X;
    b.block(m.stone, x, 0.08, PIVOT.z, 0.38, 0.26, 0.42, pick(QUOIN, 10400 + s), 'y', 0.1); b.block(m.wood, x, 1.6, PIVOT.z, 0.2, 2.9, 0.24, shade(BEAM, 10402 + s), 'y', 0.12);
    b.beam(m.wood, v3(x, 2.96, PIVOT.z + 0.24), v3(x, 2.96, HOUSE.z1 + 0.05), 0.18, 0.2, shade(BEAM, 10404 + s), { bevel: 0.1 }); b.beam(m.wood, v3(x, 2.15, PIVOT.z), v3(x, 2.88, PIVOT.z - 0.72), 0.12, 0.12, shade(OAK, 10406 + s), { bevel: 0.1 }); b.beam(m.wood, v3(x, 1.0, PIVOT.z), v3(x + s * 0.02, 0.1, PIVOT.z + 0.62), 0.12, 0.12, shade(OAK, 10408 + s), { bevel: 0.1 });
    b.block(m.iron, x, PIVOT.y, PIVOT.z, 0.24, 0.22, 0.28, dark, 'y', 0.15);
    // Lager der Seilwinde, hängt unter dem Seitenbalken
    b.block(m.wood, x, WINCH.y + 0.02, WINCH.z, 0.13, 0.32, 0.2, shade(OAK_DARK, 10410 + s), 'y', 0.12);
  }
  b.block(m.wood, X0, 3.14, PIVOT.z, X * 2 + 0.5, 0.22, 0.26, shade(BEAM, 10412), 'x', 0.1); b.block(m.wood, X0, PIVOT.y, PIVOT.z, X * 2, 0.13, 0.13, shade(OAK_DARK, 10413), 'x', 0.25);
  b.within(frame(v3(X0, 3.12, PIVOT.z + 0.14)), () => treeShield(M, 0.44, 0x35588c, 10414));
  // Lager der Nockenwelle
  for (const x of [-1.32, 1.36]) { b.slab(m.stone, x - 0.15, x + 0.15, 0, AX.y - 0.1, AX.z - 0.22, AX.z + 0.22, pick(QUOIN, 10415 + x), { bev: 0.03 }); b.block(m.iron, x, AX.y - 0.02, AX.z, 0.17, 0.28, 0.32, dark, 'y', 0.15); }
  // Trog: gewölbter Boden aus Bohlen, Seiten aus einem Stück, Steinfüße
  const shape = [...PROFILE, [1.98, 1.2], [1.86, 0.62], [1.62, 0.16], [0.5, 0.16], [0.18, 0.6], [0.2, 0.74]] as Array<[number, number]>;
  for (const s of [-1, 1]) b.within(frame(v3(X0 + s * (TW + 0.05), 0, 0), -Math.PI / 2), () => cutout(b, m.wood, [[0.18, 0.62], [0.2, 0.95], [0.7, 0.98], [1.5, 1.24], [1.98, 1.28], [1.86, 0.6], [1.62, 0.16], [0.5, 0.16]], 0.1, (x, y) => shade(OAK_LIGHT, 10420 + s).multiplyScalar(0.9 + 0.1 * y + x * 0.02)));
  const pts = b.far ? [PROFILE[0], PROFILE[2], PROFILE[5]] : new THREE.CatmullRomCurve3(PROFILE.map(([z, y]) => v3(0, y, z))).getPoints(12).map((p): [number, number] => [p.z, p.y]);
  for (let i = 0; i + 1 < pts.length; i++) b.quad(m.wood, v3(X0 - TW, pts[i][1], pts[i][0]), v3(X0 - TW, pts[i + 1][1], pts[i + 1][0]), v3(X0 + TW, pts[i + 1][1], pts[i + 1][0]), v3(X0 + TW, pts[i][1], pts[i][0]), shade(0x9c7a54, 10425 + i, 0.08), 0.9);
  const out = shape.slice(6); for (let i = 0; i + 1 < out.length; i++) b.quad(m.wood, v3(X0 - TW, out[i + 1][1], out[i + 1][0]), v3(X0 - TW, out[i][1], out[i][0]), v3(X0 + TW, out[i][1], out[i][0]), v3(X0 + TW, out[i + 1][1], out[i + 1][0]), shade(OAK, 10440 + i), 0.9);
  b.block(m.wood, X0, 1.22, 1.9, TW * 2, 0.08, 0.2, shade(OAK, 10450), 'x', 0.15);
  for (const z of [0.62, 1.5]) b.slab(m.stone, X0 - TW - 0.14, X0 + TW + 0.14, 0, 0.18, z - 0.15, z + 0.15, pick(QUOIN, 10452 + z), { bev: 0.03 });
  if (!b.far) for (const s of [-1, 1]) for (const z of [0.62, 1.55]) b.block(m.iron, X0 + s * (TW + 0.11), 0.58, z, 0.025, 0.8, 0.07, dark, 'y', 0);
}
/** Walze, schräger Spanntisch mit Haken, Magazin mit leeren Walzen, Kasten. */
function buildTable(h: Hof) {
  const { M } = h, { b, m } = M, w = 0.68;
  for (const s of [-1, 1]) {
    const x = X0 + s * w;
    b.beam(m.wood, v3(x, TOPY - 0.03, TOPZ - 0.02), v3(x, ENDY - 0.03, ENDZ), 0.1, 0.13, shade(OAK, 10460 + s), { bevel: 0.1 }); tenterhooks(M, v3(x - s * 0.02, TOPY + 0.04, TOPZ + 0.15), v3(x - s * 0.02, ENDY + 0.04, ENDZ - 0.12), v3(-s * 0.35, 1, 0), 14);
    for (const [z, y] of [[TOPZ + 0.05, TOPY - 0.05], [ENDZ - 0.1, ENDY - 0.05]]) { b.block(m.wood, x, y / 2, z, 0.12, y, 0.12, shade(OAK_DARK, 10462 + s + z), 'y', 0.12); b.block(m.stone, x, 0.04, z, 0.28, 0.16, 0.28, pick(QUOIN, 10465 + s + z), 'y', 0.1); }
    b.beam(m.wood, v3(x, 0.4, TOPZ + 0.05), v3(x, 0.4, ENDZ - 0.1), 0.07, 0.09, shade(OAK, 10466 + s), { bevel: 0.1 });
    // Böckchen der Walze und Lagergabel der Rolle, von dort zwei Gleitschienen in den Kasten
    b.block(m.wood, x, TOPY + 0.03, TOPZ - 0.02, 0.1, 0.26, 0.14, shade(OAK_DARK, 10468 + s), 'y', 0.12); b.beam(m.wood, v3(x, ENDY - 0.1, ENDZ - 0.05), v3(x, ROLL.y - 0.1, ROLL.z + 0.08), 0.09, 0.1, shade(OAK_DARK, 10470 + s), { bevel: 0.1 }); b.beam(m.wood, v3(x, ROLL.y - 0.13, ROLL.z + 0.08), v3(x, 0.5, BOX.z - 0.24), 0.07, 0.08, shade(OAK, 10472 + s), { bevel: 0.1 });
  }
  b.within(frame(v3(X0, TOPY - 0.03, TOPZ - 0.02)), () => roller(M, w * 2 - 0.1, 0.075, 10475));
  const n = b.far ? 2 : 9; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; b.block(m.wood, X0, lerp(TOPY, ENDY, k) - 0.09, lerp(TOPZ + 0.12, ENDZ, k), w * 2, 0.035, 0.12 * (b.far ? 4 : 1), shade(OAK_LIGHT, 10480 + i), 'x', 0.1); }
  b.within(frame(BOX), () => crate(M, 1.34, 0.72, 0.03, 0.42, 10490));
  // Stapel leerer Walzen zwischen Trog und Tisch
  for (const [i, [z, y]] of ([[1.94, 0.21], [2.06, 0.21], [2.0, 0.34]] as const).entries()) b.within(frame(v3(X0, y, z), 0, 0, -Math.PI / 2), () => b.lathe(m.wood, [[0.001, -CLOTH / 2 - 0.12], [0.055, -CLOTH / 2 - 0.12], [0.055, CLOTH / 2 + 0.12], [0.001, CLOTH / 2 + 0.12]], b.far ? 5 : 10, (q) => shade(OAK, 10492 + i + Math.floor(q * 2))));
  // darin liegen schon fertige Rollen
  for (const [i, dz] of [-0.17, 0.17].entries()) bolt(h.t, h.a.bronze, frame(v3(X0, 0.08, BOX.z + dz)), CLOTH, 0.16, i ? 0xf0dcb0 : FULLED, 10495 + i);
}
const shaft = (h: Hof) => {
  const { b, m } = h.M, x0 = -1.5, x1 = WX + 0.62;
  b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => {
    b.lathe(m.wood, [[0.001, x0], [0.13, x0], [0.13, x1], [0.001, x1]], b.far ? 8 : 12, (q) => shade(OAK, 10500 + Math.floor(q * 2), 0.09));
    if (!b.far) for (const y of [-1.0, 0.1, 0.95, 2.05]) b.lathe(m.iron, [[0.13, y - 0.04], [0.143, y - 0.03], [0.143, y + 0.03], [0.13, y + 0.04]], 14, () => new THREE.Color(IRON_DARK));
    for (const X of XS) b.lathe(m.wood, [[0.12, X - 0.17], [0.22, X - 0.15], [0.22, X + 0.15], [0.12, X + 0.17]], b.far ? 8 : 18, (q) => shade(OAK_DARK, 10510 + Math.floor(q * 3), 0.09));
  });
  // Nocken: bei t = 0 steht der erste des linken Hammers waagerecht vorn
  for (const [i, X] of XS.entries()) for (let k = 0; k < 3; k++) { const f = (k / 3) * TAU + (i * TAU) / 6, p = (r: number, d = 0) => v3(X, Math.sin(f + d) * r, Math.cos(f + d) * r); b.beam(m.wood, p(0.16), p(CAM - 0.01), 0.17, 0.12, shade(OAK_LIGHT, 10520 + k + i * 3), { up: v3(1, 0, 0), h1: 0.08, bevel: 0.12 }); b.beam(m.iron, p(CAM - 0.1), p(CAM), 0.18, 0.1, new THREE.Color(IRON), { up: v3(1, 0, 0), h1: 0.07, bevel: 0.1 }); }
  b.within(frame(v3(WX, 0, 0), Math.PI), () => bucketWheel(b, h.a.m, WR, WW, 18, 10530));
};
/** Seilwinde mit Wicklungen und Handspeichen, Ursprung = Achse. */
const winch = (h: Hof) => {
  const { b, m } = h.M, L = 1.24;
  b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => {
    b.lathe(m.wood, [[0.001, -L], [WINCH_R - 0.012, -L], [WINCH_R - 0.012, L], [0.001, L]], b.far ? 6 : 14, (q) => shade(OAK, 10660 + Math.floor(q * 2), 0.08));
    if (!b.far) for (const X of XS) for (let k = -3; k <= 3; k++) { const y = X - X0 + k * 0.032; b.lathe(m.wood, [[WINCH_R - 0.012, y - 0.016], [WINCH_R + 0.012, y - 0.008], [WINCH_R + 0.012, y + 0.008], [WINCH_R - 0.012, y + 0.016]], 12, () => shade(0xc8a870, 10665 + k)); }
  });
  for (let k = 0; k < 2; k++) { const q = (k / 2) * Math.PI + 0.4, d = v3(0, Math.cos(q) * 0.3, Math.sin(q) * 0.3).setX(0); b.beam(m.wood, d.clone().negate().setX(L - 0.06 - k * 0.05), d.clone().setX(L - 0.06 - k * 0.05), 0.045, 0.045, shade(OAK_LIGHT, 10675 + k), { bevel: 0.25 }); }
};
/** Walkhammer in Ruhelage, Ursprung = Drehpunkt. */
const hammer = (h: Hof, i: number) => {
  const { b, m } = h.M, at = HEAD.clone().sub(PIVOT), d = at.clone().normalize(), n = v3(0, d.z, -d.y), dark = new THREE.Color(IRON_DARK), P = (along: number, out: number) => at.clone().addScaledVector(d, along).addScaledVector(n, out);
  b.beam(m.wood, d.clone().multiplyScalar(-0.2), P(0, 0), 0.14, 0.17, shade(OAK, 10540 + i), { up: n, bevel: 0.14 });
  // Kopf: schwerer Eichenklotz, vorn in Stufen gesägt, damit das Tuch sich dreht
  b.beam(m.wood, P(-0.3, 0), P(0.24, 0), 0.5, 0.36, shade(0xb98a58, 10542 + i), { up: n, bevel: 0.08 });
  for (let k = 0; k < 3; k++) b.beam(m.wood, P(-0.02 + k * 0.09, 0.16 + (2 - k) * -0.012), P(0.07 + k * 0.09, 0.16), 0.49, 0.12 - k * 0.028, shade(0xc89a66, 10545 + k + i * 3), { up: n, bevel: 0.05 });
  for (const e of b.far ? [] : [-0.26, 0.0]) b.beam(m.iron, P(e - 0.03, 0), P(e + 0.03, 0), 0.512, 0.372, dark, { up: n, bevel: 0.08 });
  // Zunge, unter die der Nocken greift
  const y = -TONGUE + 0.055; b.beam(m.wood, v3(0, y, -0.55), v3(0, y, -(PIVOT.z - 0.29)), 0.2, 0.11, shade(OAK_LIGHT, 10550 + i), { bevel: 0.1 }); b.beam(m.iron, v3(0, y - 0.045, -0.98), v3(0, y - 0.045, -(PIVOT.z - 0.29) - 0.004), 0.21, 0.022, new THREE.Color(IRON), { bevel: 0 });
  b.block(m.iron, 0, 0, 0, 0.3, 0.24, 0.24, dark, 'x', 0.2);
};

const FRAMES = [{ x: -3.02, z: 3.05, ry: 0.22 }, { x: -3.2, z: 1.75, ry: 0.22 }], FL = 2.0, FH = [0.42, 1.62];
const spec = (kit: BauKit): AntikYard => ({
  key: 'walkmuehle', distance: 58,
  fires: [torchFlame(v3(1.75, 0, 1.75))],
  moving: [
    { name: 'welle', at: v3(0, AX.y, AX.z), build: (t, a) => shaft(hofOf(kit, t, a)), move: (o, t) => { o.rotation.x = -t * SPIN; } },
    { name: 'winde', at: WINCH, build: (t, a) => winch(hofOf(kit, t, a)), move: (o, t) => { o.rotation.x = hung(t) * 9; } },
    ...[-1, 1].map((s) => ({ name: `tor${s}`, at: v3(HATCH.x + s * 0.185, 2.19, HOUSE.z1 + 0.22), build: (t: Hof['t'], a: Hof['a']) => { const { b, m } = hofOf(kit, t, a).M; for (const [i, x] of [-0.123, 0, 0.123].entries()) b.slab(m.wood, x - 0.06, x + 0.06, 0, 0.82, -0.015, 0.015, shade(0x35706a, 10316 + i + s * 3), { bev: 0.006 }); for (const y of [0.16, 0.66]) b.block(m.iron, 0, y, 0.02, 0.36, 0.05, 0.014, new THREE.Color(IRON_DARK), 'x', 0); }, move: (o: THREE.Object3D, t: number) => { o.position.x = s * 0.34 * hatch(t); } })),
    ...XS.map((X, i) => ({ name: `hammer${i}`, at: PIVOT.clone().setX(X), build: (t: Hof['t'], a: Hof['a']) => hammer(hofOf(kit, t, a), i), move: (o: THREE.Object3D, t: number) => { o.rotation.x = swing(i, t); } })),
  ],
  fill: (t, a) => {
    a.b.lean = true;
    const h = hofOf(kit, t, a), { b } = a, { M } = h, { m } = M;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0x7a6248), 0.4 * Math.max(spot(x, z, X0, 1.4, 1.5), spot(x, z, WX, 0.6, 1.4))); return 0.93; }, 0.95);
    buildHouse(h); buildWater(h);
    paving(b, a.m, -1.55, 1.6, HOUSE.z1 + 0.05, 2.02, 0.55, 0.08, 10560); kerbs(h, -1.6, 1.65, HOUSE.z1 + 0.05, 2.06, 0.12, 10561, 'lrf');
    paving(b, a.m, -3.25, -2.27, HOUSE.z1 + 0.05, -0.1, 0.5, 0.08, 10562); kerbs(h, -3.3, -2.22, HOUSE.z1 + 0.05, -0.06, 0.12, 10563, 'lrf');
    buildStocks(h); buildTable(h);
    // Rutsche aus der Luke, Rinne für frisches Wasser, Ablauf
    chute(M, SLIP[0].clone().lerp(SLIP[1], 0.11), SLIP[1], 0.5, 10570, 0.16); if (!b.far) chute(M, SLIP[0].clone().lerp(SLIP[1], -0.42), SLIP[0].clone().lerp(SLIP[1], 0.05), 0.5, 10571, 0.1); chute(M, FILL[0], FILL[1], 0.17, 10572, 0.12); chute(M, FILL[1].clone().add(v3(0.06, -0.02, 0.02)), FILL[2], 0.17, 10574, 0.12); chute(M, WASTE[0].clone().add(v3(0.06, 0, 0)), WASTE[1], 0.2, 10576, 0.12);
    b.block(m.wood, FILL[1].x + 0.06, 1.04, FILL[1].z + 0.02, 0.11, 2.1, 0.11, shade(OAK_DARK, 10578), 'y', 0.12); b.block(m.stone, FILL[1].x + 0.06, 0.05, FILL[1].z + 0.02, 0.3, 0.18, 0.3, pick(QUOIN, 10579), 'y', 0.1);
    b.block(m.wood, FILL[0].x, 1.18, -1.3, 0.1, 2.36, 0.1, shade(OAK_DARK, 10580), 'y', 0.12);
    // Spannrahmen: hier trocknet das gewalkte Tuch
    for (const [i, f] of FRAMES.entries()) b.within(frame(v3(f.x, 0, f.z), f.ry), () => tenterFrame(M, FL, FH[0], FH[1], 10590 + i * 30));
    torchPost(h, v3(1.75, 0, 1.75), 10600);
    barrel(b, m.parts, v3(1.75, 0, 2.55), 0.72, 10601);
    dressYard(t, R, rim, 46, 66, (x, z) => Math.hypot(x, z) < R - 0.25 && !(Math.abs(x - X0) < 1.0 && z > -1) && !(x > HOUSE.x0 - 0.2 && x < HOUSE.x1 + 0.3 && z < 0.1) && Math.abs(x - WX) > 0.72 && !(x > 1.8 && z < -2.2) && !(Math.abs(x) < 1.75 && z < 2.2) && FRAMES.every((f) => Math.hypot(x - f.x, z - f.z) > 0.8));
  },
});

export const walkmuehleModel = (kit: BauKit, far = false): THREE.Group => antikModel(kit, far, spec(kit));

/** Vorgemerkte Arbeitsplätze (Phase 6.9). */
export const WALKMUEHLE_WORK: WorkSpot[] = [
  { at: [-1.4, 1.75], face: Math.PI / 2, job: 'wendet das Tuch im Trog', path: [[-1.5, 4.55], [-1.45, 3.2], [-1.4, 1.75]] },
  { at: [1.35, 3.1], face: -Math.PI / 2, job: 'spannt das Tuch auf den Tisch und führt die Rolle', path: [[1.5, 4.5], [1.35, 3.1]] },
];

const onWheel = (q: number, r: number, x = 0): V => v3(WX + x, AX.y + Math.cos(q) * r, AX.z + Math.sin(q) * r);
/** Wasser: Quelle, Kasten, Gerinne, Rad, Graben. */
function water(g: THREE.Group, anims: Anim[]) {
  const run = waterMaterial(anims, 1.2), fall = waterMaterial(anims, 2.2), F = FLUME, q = TANK, i = 0.19;
  g.add(ribbon(spout(v3(SPRING.x, TH + 0.72, SPRING.z + 0.17), v3(0, 0, 1), 0.3, 0.52, 8), 0.1, fall));
  const S = v3(SPRING.x, LEVEL, SPRING.z + 0.47), top = sheet([[q.x0 + i - S.x, q.z0 + i - S.z], [q.x1 - i - S.x, q.z0 + i - S.z], [q.x1 - i - S.x, q.z1 - i - S.z], [q.x0 + i - S.x, q.z1 - i - S.z]], poolMaterial(anims)); top.position.copy(S); g.add(top);
  const wheel = range(-1.3, -2.75, 14).map((k) => onWheel(k, WR + 0.012));
  g.add(ribbon([v3(WX, LEVEL + 0.004, F.z0 - 0.22), v3(WX, LEVEL - 0.03, F.z0 - 0.04), v3(WX, F.y + 0.01, F.z0 + 0.1), v3(WX, F.y1 + 0.02, F.z1), v3(WX, F.y1 - 0.06, F.z1 + 0.08), onWheel(-1.3, WR - 0.03)], 0.62, fall));
  g.add(ribbon(wheel, WW * 0.9, fall));
  g.add(drainWater(toRim(RACE, 0.46).map((p) => p.clone().setY(p.y + 0.02)), 0.48, run));
  g.add(sink(RACE[2], 0.46, run));
  const foam = ribbon([v3(WX, 0.155, -0.2), v3(WX, 0.15, 1.0), v3(WX - 0.06, 0.135, 2.2)], 0.44, foamMaterial(anims, 1.4, 2.4, 0.44, 0.9)); foam.renderOrder = 2; foam.castShadow = false; g.add(foam);
  drops(g, anims, 34, 0.02, 0.8, (k, _s, s) => { const e = -lerp(2.2, 3.4, hash01(k * 3 + 1)), p = onWheel(e, WR + 0.02, (hash01(k + 7) - 0.5) * WW).add(v3(0, Math.sin(e) * SPIN * 1.2 * s, -Math.cos(e) * SPIN * 1.2 * s)); p.y -= 4.9 * s * s; return p.y > 0.14 ? p : null; });
}
/** Trog, Tuch, Rolle. */
function work(g: THREE.Group, kit: BauKit, anims: Anim[]) {
  const LYE = new THREE.Color(0x8fb0b0), MURK = new THREE.Color(0xb7a888), bath = poolMaterial(anims, 0xffffff, 0.3) as THREE.MeshStandardMaterial, pan = sheet([[-TW, 0], [TW, 0], [TW, 1], [-TW, 1]], bath); g.add(pan);
  const fresh = streamMaterial(anims, 0x7a9ea4, 1.7), waste = streamMaterial(anims, 0xb7a888, 1.4, { streak: 0xf2ead6, amount: 0.8 });
  const up = (p: V, y = 0.02) => p.clone().add(v3(0, y, 0)), pf = [up(FILL[0]), up(FILL[1]), up(FILL[1], 0.01).add(v3(-0.1, -0.04, 0.03)), up(FILL[2]), up(FILL[2]).add(v3(-0.1, -0.1, 0)), up(FILL[2]).add(v3(-0.16, -0.85, 0))], pw = [up(WASTE[0]), up(WASTE[1]), up(WASTE[1]).add(v3(0.09, -0.06, 0.02)), up(WASTE[1]).add(v3(0.13, -0.16, 0.03))];
  g.add(stream(pf, 0.12, fresh.mat, 0.07), stream(pw, 0.14, waste.mat, 0.09));
  const flow = (s: Stream, c: number, from: number, to: number, v: number, L: number) => (c < from || c > to + L / v ? s.set(-1) : s.set((c - from) * v, (c - to) * v));
  const parcel = clothLump(g, 0.5, 0.17, RAW_CLOTH, RAW_CLOTH), lump = clothLump(g, TW * 2 - 0.12, 0.37, RAW_CLOTH, FULLED), L0 = v3(X0, 0.74, 1.24);
  const path = [v3(X0, 0.86, 1.3), v3(X0, 1.12, 1.68), v3(X0, 1.3, 1.9), v3(X0, TOPY + 0.03, TOPZ - 0.09), v3(X0, TOPY + 0.055, TOPZ - 0.02), v3(X0, TOPY + 0.04, TOPZ + 0.07), v3(X0, ENDY + 0.035, ENDZ), v3(X0, ROLL.y + 0.06, ROLL.z - 0.02)];
  const run = clothRun(g, path, CLOTH, { from: FULLED, to: FULLED }), roll = clothRoll(g, CLOTH, FULLED), core = clothRoll(g, CLOTH, FULLED);
  const ropes = XS.map(() => cord(g, new THREE.MeshStandardMaterial({ color: 0xc8a870, roughness: 1 }), 0.016));
  const end = PULL + LONG / SPEED, wound = (c: number) => clamp((c - PULL) * SPEED - run.length, 0, LONG), radius = (l: number) => Math.sqrt(0.055 ** 2 + (l * 0.03) / Math.PI);
  const flat = () => 0; parcel.tint(0);
  const step = (t: number) => {
    const c = cycle(t, T), l = level(t), k = fulled(t);
    pan.visible = l > 0.02; pan.position.set(X0, 0.4 + 0.19 * l, lerp(0.74, 0.49, l)); pan.scale.z = lerp(1.26, 1.52, l) - pan.position.z; bath.color.copy(LYE).lerp(MURK, smoothstep(c, 5, 16));
    flow(fresh, c, 1.2, 6.6, 1.7, wayLength(pf)); flow(waste, c, 22.6, 26.2, 1.1, wayLength(pw));
    // Paket liegt schon drinnen auf der Rutsche, wenn die Türen aufgehen, und rutscht in den Trog
    const s = c > T - 2.5 ? 0 : clamp((c - 0.15) / 1.6, 0, 1) ** 1.6; parcel.set(s < 1 || c > T - 2.5 ? 1 : 0, 0.4, flat); parcel.mesh.position.copy(SLIP[0]).lerp(SLIP[1], lerp(-0.3, 1, s)).add(v3(0, 0.17, 0)); parcel.mesh.rotation.y = -0.95;
    const size = smoothstep(c, 1.5, 2.1) * (1 - clamp((c - PULL) / (end - PULL), 0, 1)), strike = (x: number) => XS.reduce((q, X, i) => Math.max(q, (1 - smoothstep(swing(i, t), 0, 0.16)) * (1 - smoothstep(Math.abs(x + X0 - X), 0.2, 0.42))), 0);
    // Jeder Schlag dreht den Wulst ein Stück weiter
    const turns = XS.reduce((q, _x, i) => { const u = t / BEAT + i / 2, n = Math.floor(u); return q + n + smoothstep(u - n, 0.8, 0.98); }, 0) * 0.32;
    lump.set(size, c < 3 || c > 22 ? 0.32 * Math.floor(turns / 0.32) : turns, strike); lump.mesh.position.copy(L0).setY(L0.y - 0.12 * (1 - size)); lump.tint(k);
    run.set((c - PULL) * SPEED, (c - end) * SPEED);
    // Rolle wächst, wird abgelegt, sinkt zu den anderen in den Kasten
    const w = wound(c), r = radius(w), away = clamp((c - 35) / 1.3, 0, 1) ** 1.5, sink = track(c, [[36.6, 0], [T - 0.2, 0.36]]), z = lerp(ROLL.z, BOX.z, away), y = lerp(ROLL.y, 0.42, smoothstep(away, 0.1, 1));
    roll.group.visible = c < T - 0.25 && c > 0.4 || c < 36; roll.set(v3(X0, y - sink, z), c < PULL ? 0.055 : r, -w / 0.16 - away * 3);
    // die nächste leere Walze steigt vom Stapel hinter dem Tisch auf und rollt in die Gabel
    const q = clamp((c - 37.2) / 2.2, 0, 1) ** 1.5, e = clamp(q, 0, 1), on = v3(X0, lerp(TOPY + 0.12, ENDY + 0.1, Math.min(1, e / 0.9)), lerp(TOPZ, ENDZ, Math.min(1, e / 0.9))); if (e > 0.9) on.lerp(ROLL, (e - 0.9) / 0.1); const rise = track(c, [[35.2, 0], [37.0, 1]]); if (!q) on.set(X0, lerp(0.34, TOPY + 0.12, rise), lerp(2.0, TOPZ, smoothstep(rise, 0.86, 1))); core.group.visible = c > 35; core.set(on, 0.055, -e * 20);
    ropes.forEach((o, i) => { const f = swing(i, t), d = HEAD.clone().sub(PIVOT).multiplyScalar(0.52).applyAxisAngle(v3(1, 0, 0), f); stretch(o, d.add(PIVOT).setX(XS[i]), v3(XS[i], WINCH.y + 0.02, WINCH.z + WINCH_R)); });
  };
  step(0); anims.push(step);
  clothLine(g, kit, anims, FRAMES.map((f, i) => ({ at: v3(f.x, FH[1], f.z).add(v3(Math.sin(f.ry) * 0.09, 0, Math.cos(f.ry) * 0.09)), ry: f.ry, w: FL - 0.12, h: FH[1] - FH[0], color: i ? 0xf0dfba : FULLED, trim: i ? 0x3f78a4 : 0xc4472e, seed: 10620 + i, wind: 0.16 })));
}

/** Walkmühle fürs Spiel. */
export function buildWalkmuehle(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, spec(kit));
  water(g, anims); work(g, kit, anims);
  return g;
}
