// Feld, Ausbaustufen 2–5 (r_field). Immer dasselbe Bild: links hinten wogt das reife Korn mit der Vogelscheuche darin, davor Stoppeln mit Garbenhocken, vorn die junge Saat,
// rechts vorn halbhohes grünes Getreide, rechts der Dreschplatz mit Scheune und Kornspeicher.
// Geschlossener Ablauf auf dem Dreschplatz: Der Korb steigt voll Korn auf, kippt in den Trichter, das Korn rieselt über zwei Siebe zurück in den Korb und wird dabei sauber.
// Mit jeder Stufe wachsen Äcker, Scheune und Reinigung: 2 bemalter Putz der Bronzezeit, 3 Marmor, 4 Bruchstein, 5 Sandstein und Kupfer der Renaissance. Meter, Vorderseite +Z.
import * as THREE from 'three';
import { EAR, GOLD, GREEN } from './acker';
import * as A from './antike';
import { pool, spout } from './antikhof';
import * as B from './bronze';
import { buildCloak, buildScarecrow, grain, sickle } from './feld';
import { cycle, poolMaterial, pour, stream, track, waterMaterial } from './fliessen';
import { FLOOR, house, light, lightFire, pier, roundPlaza, tower, way, type House } from './haus-stufen';
import { hash01 } from './kit';
import { stoneOf } from './krieger-stufen';
import { arcStones } from './kultur';
import { sheaf } from './lager';
import { wheelOf } from './lager-stufen';
import { blowWind, crop, furrows, ridges, stook } from './landbau';
import { hayWagon, WAGON, wagonWheel, wheelPlough, WHEELS } from './landgut';
import { paintOf, ringWall, style } from './land-stufen';
import { leaf } from './natur';
import { BLUE as REN_BLUE, hipRoof } from './renaissance';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, pick, pol, range, sack, shade, soft, TAU, v3 } from './teile';
import { basket, dressYard, peeled, ROPE, yard } from './urzeit';
import { ard } from './weide';

const { lerp, smoothstep } = THREE.MathUtils;

/** Halbmesser je Stufe; der Platz auf der Karte wächst mit (`grow` in `src/data/map.ts`). */
const RADIUS = [0, 0, 10.4, 10.95, 11.5, 12.05];
const LANE = 0.7, FLOORS = (T: number) => v3(0.37 * RADIUS[T] + 0.25, 0, 0.9);
interface Place { x: number; z: number; ry: number; o: House }
const BARN: Place[] = [
  { x: 4.5, z: -5.6, ry: -0.5, o: { w: 6.0, d: 3.5, H: 3.4, up: 1.9, bays: 4, porch: 2.1, seed: 9100, blind: true } },
  { x: 4.7, z: -5.9, ry: -0.5, o: { w: 7.0, d: 3.8, H: 4.4, rise: 1.1, bays: 5, porch: 2.2, seed: 9200, blind: true } },
  { x: 4.9, z: -6.1, ry: -0.5, o: { w: 7.8, d: 4.1, H: 3.4, up: 2.4, bays: 5, porch: 2.4, seed: 9300, blind: true } },
  { x: 5.1, z: -6.3, ry: -0.5, o: { w: 8.6, d: 4.4, H: 3.4, up: 2.8, bays: 5, porch: 2.6, seed: 9400, blind: true } },
];
const TOWER = (T: number) => ({ at: pol(1.72, RADIUS[T] - 2.0, 0), r: [1.15, 1.2, 1.25, 1.25][T - 2], H: [5.2, 6.2, 7.2, 7.8][T - 2] });
const CROW = (T: number) => v3(-0.4 * RADIUS[T], 0, -0.36 * RADIUS[T]), WAGON_AT = (T: number) => frame(v3(LANE + 0.1, 0, -1.35 - (T - 2) * 0.1), 0.12);
const PIERS = (T: number) => [-1, 1].map((s) => v3(LANE + s * 1.85, 0, RADIUS[T] - 1.15)), LAMPS = (T: number) => [v3(LANE + 1.35, 0, 3.5), v3(LANE - 1.3, 0, RADIUS[T] - 2.8)];

// ── Aufteilung ──────────────────────────────────────

const round = (T: number, x: number, z: number) => RADIUS[T] - 0.75 - Math.hypot(x, z);
const wobble = (x: number, z: number, n: number) => (soft(x * 0.9 + 30, z * 0.9 + 30, n) - 0.5) * 0.3;
const Z1 = -0.6, Z2 = 3.2;
/** Abstand zum Rand jedes Schlags, in Metern (negativ = außerhalb). */
const ripe = (T: number) => (x: number, z: number) => { const { x: bx, z: bz, ry, o } = BARN[T - 2], c = Math.cos(ry), s = Math.sin(ry), dx = x - bx, dz = z - bz, lx = c * dx - s * dz, lz = s * dx + c * dz; return Math.min(round(T, x, z), Z1 - z + wobble(x, z, 531), Math.max(-0.75 - x, Math.min(-3.4 - z - Math.max(0, x) * 0.6, Math.max(Math.abs(lx) - o.w / 2 - 0.7, Math.abs(lz) - o.d / 2 - 0.7), 2.4 - x))); };
const stubble = (T: number) => (x: number, z: number) => Math.min(round(T, x, z), z - Z1 - 0.1, Z2 - z, LANE - 1.2 - x);
const sprout = (T: number) => (x: number, z: number) => Math.min(round(T, x, z), z - Z2 - 0.75, LANE - 1.75 - x);
const young = (T: number) => (x: number, z: number) => Math.min(round(T, x, z), x - LANE - 1.85, z - 4.35);

function crops(k: Kits, T: number) {
  const { t, x, far, b } = k, R = RADIUS[T], n = style(T), dense = [62, 60, 56, 47][T - 2];
  crop(t, [-R, -R, 2.4, Z1 + 0.3], ripe(T), { h: 1.14 + T * 0.05, density: dense, stem: GOLD, ear: EAR, seed: 60000, row: 0.23, striped: true });
  crop(t, [LANE + 1.8, 4.3, R - 1, R - 1], young(T), { h: 0.66 + T * 0.05, density: 54, stem: GREEN, ear: GREEN, seed: 61000, ears: false, row: 0.26, striped: true });
  // Mohn, Kornblumen und Kamille am Rand der Äcker
  const bloom = (inside: (x: number, z: number) => number, count: number, h: number, seed: number) => { for (let i = 0; i < (far ? count / 5 : count); i++) { const s = seed + i * 4, px = lerp(-R, R, hash01(s)), pz = lerp(-R, R, hash01(s + 1)), d = inside(px, pz); if (d < 0.05 || (d > 0.9 && i % 4)) continue; const c = [0xe23a26, 0xe8432c, 0x4a62d4, 0xfaf3e2][i % 4], p = v3(px, h + hash01(s + 2) * 0.2, pz); if (far) { b.blob(x.m.plant, p, 0.1, 0.06, 0.1, new THREE.Color(c), i, 1, 0, 5, 3); continue; } for (let e = 0; e < 5; e++) { const a = (e / 5) * TAU + i; t.blade(x.m.plant, p, v3(Math.sin(a), 0.4, Math.cos(a)).normalize(), 0.08, 0.08, v3(0, 1, 0), shade(c, s + e, 0.12), 0.95, 1.1); } b.blob(x.m.plant, p.clone().setY(p.y + 0.012), 0.016, 0.014, 0.016, new THREE.Color(c === 0xfaf3e2 ? 0xf3c23c : 0x2c2026), i, 1, 0, 5, 3); } };
  bloom(ripe(T), 420, 1.18 + T * 0.05, 61500); bloom(young(T), 260, 0.72 + T * 0.05, 63500);
  furrows(t, [-R, Z1, LANE - 1.1, Z2 + 0.1], stubble(T), 0.42, 0.05, 541, 0xc09a64); furrows(t, [-R + 1, Z2 + 0.65, LANE - 1.6, R - 0.5], sprout(T), 0.56, 0.16, 542, 0xb58c5e);
  // Stoppeln in Reihen
  for (const [j, z] of ridges(Z1, Z2 + 0.1, 0.42).entries()) for (let i = 0; i < 90; i += far ? 5 : 1) { const s = 62000 + j * 499 + i * 4, px = lerp(-R, LANE - 1.2, (i + hash01(s)) / 90), pz = z + (hash01(s + 1) - 0.5) * 0.14; if (stubble(T)(px, pz) < 0.1) continue; for (let e = 0; e < (far ? 1 : 4); e++) { const a = hash01(s + e * 9) * TAU, d = v3(Math.sin(a) * 0.2, 1, Math.cos(a) * 0.2).normalize(); t.blade(x.m.straw, v3(px + (far ? 0 : Math.sin(a) * 0.03), 0.05, pz + (far ? 0 : Math.cos(a) * 0.03)), d, 0.12 + hash01(s + e) * 0.07, far ? 0.16 : 0.026, pol(a, 1, 0.5), pick(GOLD, s + e), 0.7, 1.1); } }
  // Junge Saat, nach links schon höher
  for (const [j, z] of ridges(Z2 + 0.65, R - 0.5, 0.56).entries()) for (let i = 0; i < 64; i += far ? 2 : 1) { const s = 64000 + j * 499 + i * 4, px = lerp(-R + 1, LANE - 1.7, (i + 0.5) / 64), pz = z + (hash01(s + 1) - 0.5) * 0.06, q = 1 - 0.75 * smoothstep(px, -R * 0.7, LANE - 2); if (sprout(T)(px, pz) < 0.18) continue; const h = lerp(0.12, 0.48, q), p = v3(px, 0.17, pz); for (let e = 0; e < (far ? 2 : 4); e++) { const a = s + e * 1.6, d = v3(Math.sin(a) * 0.45, 1, Math.cos(a) * 0.45).normalize(); if (far) t.blade(x.m.plant, p, d, h * 1.15, 0.13, v3(0, 1, 0.4), shade(GREEN[1], s, 0.1), 0.8, 1.1); else leaf(t, p, d, h * (0.75 + hash01(s + e) * 0.5), 0.055, pol(a, 0.6, 0.8).normalize(), shade(GREEN[e % 3], s + e, 0.14)); } }
  // Garbenhocken; Sicheln und frische Garben an der Schnittkante
  const m = Math.min(6, T + 2); for (let i = 0; i < m; i++) { const px = lerp(-R * 0.78, LANE - 2.2, i / (m - 1)), pz = i % 2 ? 2.35 : 1.2; stook(t, v3(px, 0.03, pz), i * 0.7, far ? 3 : 4, 65000 + i * 300); }
  for (let i = 0; i < 3; i++) b.within(frame(v3(-R * 0.62 + i * 2.5, 0.2, -0.05), 1.3 + i * 0.2, Math.PI / 2 - 0.05), () => sheaf(t, 1.1, 0.17, 66200 + i * 40, { gold: true, plume: true, blades: 34, ties: [0.45] }));
  sickle(t, frame(v3(-1.9, 0.12, 0.35), 0.6), 66500);
  // Pflug am Ende der Saat
  const P = v3(-1.55, 0.06, Z2 + 2.6); if (n < 5) ard(t, k.a.bronze, P.add(v3(0, 0, -0.4)), -0.25, 66540); else wheelPlough(k.H, P, -0.25, 66540);
  buildScarecrow(t, x, CROW(T), 0.3);
}

/** Wasserrinne zwischen Stoppeln und Saat: vom Quellbecken am Weg nach links bis zum Rand des Ackers, dort versickert es. */
const RILL = (T: number) => { const z = Z2 + 0.42, r = RADIUS[T] - 1.15; return { from: v3(LANE - 1.75, 0, z), to: v3(-Math.sqrt(r * r - z * z), 0, z), r: 0.52 }; };
function rill(k: Kits, T: number) {
  const n = style(T), { b, a, far } = k, { mat, c } = stoneOf(k, n), { from, to, r } = RILL(T), L = from.x - to.x, m = far ? 3 : Math.round(L / 0.7), wet = new THREE.Color(0x86a6a6);
  b.within(frame(from), () => {
    arcStones(b, mat, { r0: r, r1: r + 0.17, y0: -0.02, y1: 0.42, a0: 0, a1: TAU }, 0.36, (i) => (n === 3 ? shade(i % 2 ? B.RED : B.CREAM, i, 0.04) : c(i)), 9650, { outer: true, inner: true, bev: 0.03 }); b.lathe(mat, [[r + 0.01, 0.1], [0.001, 0.1]], far ? 7 : 20, () => wet);
    b.lathe(mat, [[0.17, 0.1], [0.12, 0.2], [0.1, 0.62], [0.17, 0.72], [0.15, 0.78], [0.001, 0.78]], far ? 6 : 14, (_q, i) => c(i)); if (n > 3) b.blob(n === 6 && !far ? a.m.gold : mat, v3(0, 0.86, 0), 0.1, 0.12, 0.1, n === 6 ? new THREE.Color(A.GOLD) : c(4), 1, 1, 0, far ? 5 : 12, far ? 4 : 8);
  });
  b.quad(mat, v3(to.x, 0.06, to.z + 0.14), v3(from.x - r, 0.06, to.z + 0.14), v3(from.x - r, 0.06, to.z - 0.14), v3(to.x, 0.06, to.z - 0.14), wet, 1.2);
  for (let i = 0; i < m; i++) for (const s of [-1, 1]) b.slab(mat, to.x + (i * (L - r - 0.1)) / m + 0.004, to.x + ((i + 1) * (L - r - 0.1)) / m - 0.004, -0.03, 0.2, to.z + (s > 0 ? 0.13 : -0.27), to.z + (s > 0 ? 0.27 : -0.13), c(i * 3 + s), { bev: 0.025 });
}

// ── Dreschplatz ─────────────────────────────────────

/** Kornreinigung: Ursprung = Standplatz des Korbs, Siebe nach rechts (+X). Höhe von Trichter und Rolle, Knick des ersten Siebs. */
const TOP = (T: number) => 3.0 + (T - 2) * 0.18, AXLE = (T: number) => TOP(T) + 1.55, KNEE = 2.35, LOW = 0.36;
const MILL = (T: number) => frame(FLOORS(T).add(v3(-0.6, 0, -0.25)), 0.35);
const TIME = 22, REST = 0.1;
const liftAt = (T: number, t: number) => track(cycle(t, TIME), [[2, REST], [7.5, TOP(T) + 0.3], [10.6, TOP(T) + 0.3], [14, REST]]);
const tipAt = (t: number) => track(cycle(t, TIME), [[7.7, 0], [8.8, 1], [9.8, 1], [10.6, 0]]);
/** Füllung des Korbs: leer nach dem Kippen, voll, wenn alles durch die Siebe ist. */
const fillAt = (t: number) => track(cycle(t, TIME), [[0.6, 1], [8.1, 1], [9.4, 0.05], [15.2, 0.05], [19.6, 1]]);
const GRAIN = [0xf4cc6c, 0xe6b450, 0xffdf92];
const sieveA = (T: number) => [v3(0.52, TOP(T) - 0.35, 0), v3(KNEE, lerp(TOP(T), LOW, 0.5) + 0.12, 0)], sieveB = (T: number) => [v3(KNEE + 0.28, lerp(TOP(T), LOW, 0.5) - 0.16, 0), v3(0.36, LOW + 0.4, 0)];
function cleaner(k: Kits, T: number) {
  const n = style(T), { b, t, x, a, far } = k, { mat, c } = stoneOf(k, n), Y = AXLE(T) + 0.45, X0 = -1.3, X1 = KNEE + 0.7, Z = 1.15, wood = shade(0xdab583, 3);
  b.within(MILL(T), () => {
    // Vier Pfeiler und Dach
    for (const px of [X0, X1]) for (const pz of [-Z, Z]) {
      if (n === 3) B.column(b, a.bronze, px, pz, 0.06, Y, 0.62, 9500 + px + pz); else if (n === 4) A.column(b, a.m, px, pz, 0.06, Y, 0.17, 9500 + px + pz, 12);
      else { b.slab(mat, px - 0.26, px + 0.26, 0, 0.4, pz - 0.26, pz + 0.26, c(px + pz), { bev: 0.03 }); b.slab(mat, px - 0.18, px + 0.18, 0.4, Y - 0.2, pz - 0.18, pz + 0.18, c(px * 3 + pz), { bev: 0.03 }); b.slab(mat, px - 0.27, px + 0.27, Y - 0.2, Y, pz - 0.27, pz + 0.27, c(px + pz * 5), { bev: 0.04, under: true }); }
    }
    const cx = (X0 + X1) / 2, W = X1 - X0;
    for (const s of [-1, 1]) { b.slab(n === 3 ? x.m.wood : mat, X0 - 0.25, X1 + 0.25, Y, Y + 0.26, s * Z - 0.16, s * Z + 0.16, n === 3 ? shade(B.WOOD, s) : c(s + 7), { bev: 0.02, under: true }); b.slab(n === 3 ? x.m.wood : mat, (s > 0 ? X1 : X0) - 0.15, (s > 0 ? X1 : X0) + 0.15, Y + 0.004, Y + 0.256, -Z + 0.16, Z - 0.16, n === 3 ? shade(B.WOOD, s + 4) : c(s + 9), { bev: 0.02, under: true }); }
    if (n === 3) { b.within(frame(v3(cx, 0, 0)), () => { b.block(a.bronze.plaster, 0, Y + 0.88, 0, W + 0.3, 0.04, 2 * Z + 0.2, new THREE.Color(B.CLAY_ROOF), 'x', 0); b.block(a.bronze.wood, 0, Y + 0.32, 0, W + 0.7, 0.12, 2 * Z + 0.6, shade(B.WOOD, 4), 'x', 0.03); b.block(a.bronze.plaster, 0, Y + 0.62, 0, W + 0.6, 0.48, 2 * Z + 0.5, new THREE.Color(B.PLASTER), 'x', 0); for (let f = 0; f < 4; f++) b.within(frame(v3(0, 0, 0), (f * Math.PI) / 2), () => { const [w, d] = f % 2 ? [2 * Z + 0.55, W + 0.65] : [W + 0.65, 2 * Z + 0.55]; b.within(frame(v3(0, Y + 0.38, d / 2)), () => B.entablature(b, a.bronze, w, 9510 + f, false)); }); for (const s of [-1, 1]) B.horns(b, a.bronze, v3(s * W * 0.36, Y + 0.95, Z + 0.12), 0.6); }); }
    else hipRoof(k.S, { x0: X0 - 0.1, x1: X1 + 0.1, z0: -Z - 0.1, z1: Z + 0.1 }, Y + 0.26, 0.9 + T * 0.06, 9520, 0.3, 1.2);
    // Tragbalken der Rolle
    b.block(x.m.wood, 0, AXLE(T) + 0.36, 0, 0.18, 0.18, 2 * Z + 0.1, wood, 'z', 0.06); for (const s of [-1, 1]) b.block(x.m.wood, 0, AXLE(T) + 0.1, s * 0.12, 0.08, 0.5, 0.05, wood, 'y', 0.1);
    // Trichter aus Bohlen, zwei Siebe mit Rand auf Böcken
    const y = TOP(T); for (const s of [-1, 1]) b.beam(x.m.wood, v3(0.36, y + 0.1, s * 0.42), v3(1.0, y - 0.16, s * 0.3), 0.06, 0.5, paintOf(n, s), { up: v3(0, 1, 0), bevel: 0.05 }); b.beam(x.m.wood, v3(1.02, y + 0.02, -0.44), v3(1.02, y + 0.02, 0.44), 0.06, 0.52, paintOf(n, 5), { bevel: 0.05 });
    for (const [p, q] of [sieveA(T), sieveB(T)]) {
      const d = q.clone().sub(p).normalize(), up = v3(-d.y, d.x, 0).multiplyScalar(d.x > 0 ? 1 : -1); b.beam(x.m.wood, p.clone().addScaledVector(up, -0.05), q.clone().addScaledVector(up, -0.05), 0.72, 0.05, shade(0xcfa06c, 2), { up, bevel: 0 });
      for (const s of [-1, 1]) b.beam(x.m.wood, p.clone().addScaledVector(up, 0.05).setZ(s * 0.38), q.clone().addScaledVector(up, 0.05).setZ(s * 0.38), 0.06, 0.26, paintOf(n, s + 2), { up, bevel: 0.05 });
      if (!far) for (let i = 1; i < 22; i++) { const e = p.clone().lerp(q, i / 22).addScaledVector(up, -0.018); b.beam(x.m.wood, e.clone().setZ(-0.34), e.clone().setZ(0.34), 0.02, 0.014, shade(0x9a7248, i), { bevel: 0 }); }
      for (const f of [0.12, 0.88]) { const e = p.clone().lerp(q, f).addScaledVector(up, -0.09); for (const s of [-1, 1]) t.log(v3(e.x, 0, s * 0.62), v3(e.x, e.y, s * 0.4), 0.05, 0.045, { mat: t.m.wood, tint: peeled(9530 + f * 9 + s), seed: 9530 + s, seg: 8, rings: 3 }); b.block(x.m.wood, e.x, e.y - 0.05, 0, 0.09, 0.09, 1.0, wood, 'z', 0.1); }
    }
    // Spreu unter den Sieben
    b.lathe(x.m.straw, [[0.75, 0.065], [0.45, 0.17], [0.001, 0.24]], far ? 8 : 20, (q) => shade(0xe8d08e, Math.floor(q * 5), 0.12)); 
  });
  // Korn und Säcke am Rand des Platzes
  const C = FLOORS(T), m = T + 1; for (let i = 0; i < m; i++) sack(b, k.M.m.parts, v3(C.x + 1.15 + (i % 3) * 0.5, 0.065, C.z + 1.75 - Math.floor(i / 3) * 0.5), 0.72, 9560 + i * 7); grain(t, v3(C.x + 0.15, 0.065, C.z + 2.0), 0.42 + T * 0.05, 0.3 + T * 0.04, 9580);
}
const pail = (k: Kits) => { const { far, t } = k; basket(t, 0.36, 0.42, 9590, false, 0xc79a62, false); if (!far) for (const s of [-1, 1]) t.tube(t.m.rope, [v3(s * 0.34, 0.42, 0), v3(0, 0.95, 0)], 0.016, v3(0, 0, 1), shade(ROPE, 2), { sides: 4 }); };
const moving = (T: number): NonNullable<StageSpec['moving']> => {
  const n = style(T), M = MILL(T), at = v3(0, 0, 0).applyMatrix4(M), ry = 0.35, hook = 0.95, roll = 0.2, held = (o: THREE.Object3D, t: number) => { o.position.y = liftAt(T, t); };
  // Beim Kippen dreht der Korb um den Rand des Trichters
  const lean = (o: THREE.Object3D, t: number) => { const q = tipAt(t); held(o, t); o.position.x = 0.16 * q; o.position.y += 0.12 * q; o.rotation.z = -1.75 * q; };
  return [
    { name: 'korb', at, ry, build: pail, move: lean },
    { name: 'korn', at, ry, build: (k) => grain(k.t, v3(0, 0.0, 0), 0.33, 0.12, 9600), move: (o, t) => { lean(o, t); const f = fillAt(t), q = tipAt(t), y = lerp(0.06, 0.4, f); o.position.x += Math.sin(1.75 * q) * y; o.position.y += Math.cos(1.75 * q) * y; o.scale.set(lerp(0.7, 1, f), 1, lerp(0.7, 1, f)); o.visible = f > 0.06; } },
    { name: 'aufzug', at: v3(0, AXLE(T) - 0.05, 0).applyMatrix4(M), ry, build: ({ t, far }) => t.tube(t.m.rope, [v3(0, 0, 0), v3(0, -1, 0)], far ? 0.03 : 0.018, v3(0, 0, 1), shade(ROPE, 1), { sides: far ? 3 : 5 }), move: (o, t) => { o.scale.y = AXLE(T) - 0.05 - liftAt(T, t) - hook - 0.1 * tipAt(t); } },
    { name: 'rolle', at: v3(0, AXLE(T) + 0.02, 0).applyMatrix4(M), ry: ry + Math.PI / 2, build: (k) => wheelOf(k, n, roll), move: (o, t) => { o.rotation.x = -liftAt(T, t) / roll; } },
    { name: 'umhang', at: CROW(T).setY(2.05), ry: 0.3, build: (k) => buildCloak(k.t), move: (o, t) => { o.rotation.x = 0.16 + 0.12 * Math.sin(t * 1.7) + 0.05 * Math.sin(t * 4.3); } },
  ];
};
const effects = (T: number): StageSpec['effects'] => (g, _d, anims) => {
  blowWind(anims);
  const w = RILL(T), jet = waterMaterial(anims, 1.3), run = waterMaterial(anims, 0.8); g.add(pool(w.r - 0.005, 0.33, w.from, poolMaterial(anims, 0x7fb3b8, 0.14), 0.22));
  for (let i = 0; i < 4; i++) { const d = pol(((i + 0.5) / 4) * TAU, 1, 0); g.add(stream(spout(w.from.clone().addScaledVector(d, 0.12).setY(0.68), d, 0.22, 0.36, 7), 0.05, jet, 0.035)); }
  g.add(stream([v3(w.from.x - w.r + 0.06, 0.3, w.from.z), v3(w.from.x - w.r - 0.2, 0.3, w.from.z), v3(w.from.x - w.r - 0.32, 0.12, w.from.z), v3(lerp(w.from.x, w.to.x, 0.5), 0.11, w.from.z), v3(w.to.x + 0.25, 0.1, w.from.z), v3(w.to.x + 0.02, 0.02, w.from.z)], 0.23, run, 0.07));
  const q = new THREE.Group(); q.applyMatrix4(MILL(T)); g.add(q);
  const [a, c] = sieveA(T), [d, e] = sieveB(T), path = [v3(0.5, TOP(T) + 0.3, 0), a, c, d, e, v3(0.05, 0.5, 0)];
  pour(q, anims, path, { n: 170, size: 0.032, tones: GRAIN, time: 6.6, during: 3.6, width: 0.5, seed: 9620, ease: 1.1, age: (t) => cycle(t, TIME) - 8.4 });
};

// ── Hof ─────────────────────────────────────────────

function ground(k: Kits, T: number) {
  const n = style(T), { t } = k, R = RADIUS[T], rim = (a: number) => R - 0.3 + 0.12 * Math.sin(a * 4 + 2) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 521) - 0.5) * 0.4, C = FLOORS(T), r = 2.75;
  yard(t, R, rim, (px, z, c) => { c.lerp(new THREE.Color(0xa08a50), 0.55 * smoothstep(ripe(T)(px, z), -0.1, 0.4)); }, 0.7);
  dressYard(t, R, rim, 60, 90, (px, z) => px > 2 && z < 4 && Math.hypot(px - C.x, z - C.z) > r + 0.3 && Math.hypot(px, z) > R * 0.6);
  roundPlaza(k, n, C, 0.5, r, 9010 + n); way(k, n, LANE - 0.95, LANE + 0.95, C.z + 0.95, R - 0.7, 9020); way(k, n, LANE - 0.95, C.x - r * 0.95, C.z - 0.95, C.z + 0.94, 9040);
  const g = Math.asin((LANE + 1.4) / R), h = Math.asin((LANE - 1.4) / R); ringWall(k, n, R - 0.34, g + 0.06, 1.5, 3, 9080, 0.55); ringWall(k, n, R - 0.34, TAU - 2.3, TAU + h - 0.06, 5, 9120, 0.55);
}
/** Scheune: Garben bis unter die Decke, Säcke und Kornkästen; in der Mitte die Tür. */
function barn(k: Kits, T: number) {
  const n = style(T), { x: px, z, ry, o } = BARN[T - 2], { b, t, x, far } = k, y = FLOOR[n], bw = o.w / o.bays, zb = o.d / 2 - o.porch!, door = Math.floor(o.bays / 2);
  b.within(frame(v3(px, 0, z), ry), () => {
    house(k, n, o);
    for (let i = 0; i < o.bays; i++) {
      const cx = -o.w / 2 + (i + 0.5) * bw, s = 9700 + i * 37; if (i === door) continue;
      if (i % 2 === 0) { const m = Math.max(3, Math.round(bw / 0.36)), rows = 4; for (let j = 0; j < rows; j++) for (let e = 0; e < m - (j % 2); e++) b.within(frame(v3(cx + (e - (m - 1 - (j % 2)) / 2) * 0.34, y + 0.17 + j * 0.27, zb + 0.12), 0, Math.PI / 2), () => sheaf(t, 1.0, 0.17, s + e * 5 + j * 31, { gold: true, plume: true, ends: 6, blades: 4, lean: true })); }
      else {
        // Kornkasten aus Bohlen, randvoll; davor Säcke
        const W = bw * 0.78; for (const e of [-1, 1]) b.block(x.m.wood, cx + e * W / 2, y + 0.42, zb + 0.55, 0.07, 0.84, 0.9, paintOf(n, e), 'z', 0.05); b.block(x.m.wood, cx, y + 0.36, zb + 1.0, W, 0.72, 0.07, shade(0xcfa06c, s), 'x', 0.05);
        b.grid(x.m.stone, range(cx - W / 2 + 0.03, cx + W / 2 - 0.03, far ? 1 : 10), range(-zb - 0.97, -zb - 0.1, far ? 1 : 7), (u, w) => ({ p: v3(u, y + 0.64 + 0.12 * soft(u * 3 + 30, w * 3 + 30, s), -w), uv: [u, w], c: shade(GRAIN[Math.abs(Math.floor(u * 9 + w * 7)) % 3], Math.floor(u * 20) + Math.floor(w * 20) * 7, 0.1) }));
        for (const e of [-0.24, 0.26]) sack(b, k.M.m.parts, v3(cx + e * bw, y, zb + 1.42), 0.66, s + e * 9);
      }
    }
  });
  // Leiterwagen voller Garben, ab dem Mittelalter; davor eine Trage aus Garben
  b.within(WAGON_AT(T), () => {
    if (n < 5) { for (let i = 0; i < 6; i++) b.within(frame(v3((i % 3 - 1) * 0.36 + (i > 2 ? 0.18 : 0), 0.2 + (i > 2 ? 0.28 : 0), -0.5), 0, Math.PI / 2), () => { if (i < 5) sheaf(t, 1.1, 0.18, 9800 + i * 9, { gold: true, plume: true, ends: 20, blades: 24 }); }); return; }
    b.within(frame(v3(0, 0, -0.6), 0.1), () => { hayWagon(k.H, 9820, 0.9); for (const [i, p] of WHEELS.entries()) b.within(frame(p), () => wagonWheel(k.H, 9830 + i)); for (let j = 0; j < 3; j++) for (let e = 0; e < 4 - j; e++) for (const f of [-1, 0.06]) b.within(frame(v3((e - (3 - j) / 2) * 0.34, WAGON.bed + 0.18 + j * 0.28, f * 1.05), 0, Math.PI / 2), () => sheaf(t, 1.0, 0.17, 9840 + j * 31 + e * 7, { gold: true, plume: true, ends: 7, blades: 5 })); });
  });
}
function entrance(k: Kits, T: number) {
  const n = style(T), h = [0, 0, 0, 2.3, 2.5, 2.7, 2.9][n]; for (const [i, p] of LAMPS(T).entries()) light(k, n, p, 9950 + i * 5);
  // Auf jedem Pfeiler eine Garbe als Wahrzeichen
  for (const [i, p] of PIERS(T).entries()) { pier(k, n, p, h, 0.56 + n * 0.04, 9960 + i * 9, true); k.b.within(frame(p.clone().setY(h - 0.01), i), () => { sheaf(k.t, 1.15 + T * 0.05, 0.22, 9970 + i * 40, { gold: true, plume: true, blades: 40, ties: [0.45] }); }); }
}

const build = (T: number) => (k: Kits) => { ground(k, T); crops(k, T); rill(k, T); barn(k, T); cleaner(k, T); entrance(k, T); const W = TOWER(T); k.b.within(frame(W.at, -0.9), () => tower(k, style(T), { r: W.r, H: W.H, seed: 9900 })); };
const spots = (T: number) => { const R = RADIUS[T] - 0.4, zs = Math.min(6, T + 2) % 2 ? 2.4 : 1.05, p = v3(-0.85, 0, 0.1).applyMatrix4(MILL(T)), q = v3(-2.0, 0, 0.1).applyMatrix4(MILL(T)); return [
  { at: [p.x, p.z] as [number, number], face: Math.PI / 2 + 0.35, job: 'reinigt das Korn', path: [[LANE, R], [LANE, 2.2], [q.x, q.z], [p.x, p.z]] as Array<[number, number]> },
  { at: [LANE - 1.9, zs] as [number, number], face: -Math.PI / 2, job: 'bindet Garben', path: [[LANE, R], [LANE, zs], [LANE - 1.9, zs]] as Array<[number, number]> },
]; };
const stage = (T: number, colors: [number, number]): StageSpec => {
  const { x, z, ry, o } = BARN[T - 2], at = (s: number) => v3(s * (o.w / 2 + 0.55), 0, o.d / 2 + 0.3).applyMatrix4(frame(v3(x, 0, z), ry));
  return { key: `feld-${T}`, distance: 72 + T * 4, build: build(T), work: spots(T), moving: moving(T), effects: effects(T), fires: LAMPS(T).map((p) => lightFire(style(T), p)), flags: [-1].map((s, i) => ({ at: at(s), top: 4.4 + T * 0.35, len: 1.3, h: 0.6, dir: -1 as const, color: colors[i] })) };
};
export const FELD_STUFEN: Stages = { 2: stage(2, [0xe0a030, B.RED]), 3: stage(3, [0xe0a030, A.BLUE]), 4: stage(4, [0xe0a030, 0xb5392f]), 5: stage(5, [0xe0a030, REN_BLUE]) };
