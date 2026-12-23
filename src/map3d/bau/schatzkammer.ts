// Schatzkammer (Epoche 4, s_treasury): ein Tresor aus Marmorquadern mit rundem Bronzetor. Das Dach ist ein Gewölbe aus Bronzegittern:
// Man sieht von oben, wie viel Gold darin liegt. Das Schloss ist eine Wasseruhr: Wasser füllt den Behälter, der Schwimmer hebt den Zeiger, und
// oben zieht er am Hebel. Dann dreht sich das Rad, die Riegel fahren ein und das Tor schwingt auf; das Wasser läuft durch den Heber in den
// Gully ab, und das Tor schließt sich wieder. Füllstand: Münzberg, Barren, Truhen und Krüge in der Kammer.
// Alles in Metern (Platz 5 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { FillStage } from '../../data/map';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { AntikBin, antikMaterials, BAND, BLUE, BRONZE, GOLD, lampStand, marble, OAK, palmette, RED, type AntikMaterials } from './antike';
import { antikModel, buildAntikYard, drainChannel, drainWater, lionHead, paving, spout, waterMaterial, type Antik, type AntikYard } from './antikhof';
import { bronzeMaterials } from './bronze';
import { DetailModel, keepOnly } from './detail';
import { bar, spot } from './erz';
import { cord, IRON_DARK, piece, stretch } from './esse';
import { cycle, poolMaterial, ribbon, sheet, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { gear } from './kultur';
import { stocked } from './lager';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 4.85;
const rim = (a: number) => 4.5 + 0.12 * Math.sin(a * 3 + 2) + (soft(Math.cos(a) * 4 + 10, Math.sin(a) * 4 + 10, 7001) - 0.5) * 0.4;
const SILVER = 0xdfe6ee, GOLDS = [0xffbf4a, 0xf4aa3a, 0xffc858, 0xeca236];

/** Kammer: Mitte, halbe Außenmaße, Wandstärke, Boden, Mauerkrone. */
const Z0 = -1.15, HX = 2.95, HZ = 2.15, WALL = 0.5, FLOOR = 0.3, STAGE = 1.05, TOP = 2.55, FRONT = Z0 + HZ;
/** Tor: Mitte, Radius, Angel links, Öffnungswinkel. */
const DY = 1.36, DR = 0.94, HINGE = v3(-DR - 0.1, DY, FRONT + 0.16), WIDE = 1.9;
/** Gewölbe: halbe Spannweite, Höhe, Kämpfer, halbe Länge. */
const VZ = HZ - 0.24, VH = 1.15, VY = TOP + 0.24, VX = HX - 0.24;
/** Wasseruhr: Behälter und Messsäule. */
const C = v3(3.0, 0, 2.95), CR = 0.4, CB = 0.32, CTOP = 1.62, POST = v3(3.0, 0, 2.38), PH = 3.35, ROD = 1.5;
const DRAIN = [v3(2.62, 0.1, 3.32), v3(2.1, 0.09, 3.62), v3(1.45, 0.08, 3.8)];

const T = 27;
const level = (t: number) => track(t, [[0, 0.22], [12, 1], [14.4, 1], [21, 0.02], [23.5, 0.02], [T, 0.22]]);
const levelY = (t: number) => lerp(CB + 0.06, CTOP - 0.12, level(t));
const wheelAt = (t: number) => track(t, [[12.2, 0], [14.2, 1], [23.4, 1], [25.2, 0]]);
const boltAt = (t: number) => track(t, [[13.0, 1], [14.2, 0], [23.4, 0], [24.4, 1]]);
const doorAt = (t: number) => -WIDE * track(t, [[14.3, 0], [17, 1], [20.6, 1], [23.2, 0]]);
const pull = (t: number) => smoothstep(levelY(t), CTOP - 0.36, CTOP - 0.12);

/** Drehkörper mit scharfen Kanten; von weitem ohne Muster, damit große Metallflächen glatt bleiben. */
function turned(b: AntikBin, mat: THREE.Material, prof: Array<[number, number]>, seg: number, tint: (k: number) => THREE.Color) {
  const p = prof.flatMap((q, i) => (i && i < prof.length - 1 ? [q, q] : [q])), n = b.far ? Math.max(6, Math.round(seg / 2.6)) : seg;
  b.grid(mat, range(0, TAU, n), p.map((_, i) => i), (a, k) => ({ p: pol(a, p[k][0], p[k][1]), uv: b.far ? [0.1, 0.1] : [a * p[k][0], p[k][0] + p[k][1]], c: tint((k + 1) >> 1) }), { closed: true, skip: (_a, k) => Math.floor(k) % 2 === 1 });
}

// ── Kammer ──────────────────────────────────────────

const vault = (a: number, x: number) => v3(x, VY + Math.sin(a) * VH, Z0 + Math.cos(a) * VZ);

function buildChamber(a: Antik) {
  const { b, m } = a, rows = b.far ? 2 : 5, h = (TOP - 0.1) / rows;
  // Sockel; der Schatz liegt auf einem Podest, damit man ihn schräg von oben sieht, vorn führt eine Treppe vom Tor hinauf
  b.slab(m.marble, -HX - 0.35, HX + 0.35, -0.04, 0.14, Z0 - HZ - 0.35, FRONT + 0.35, marble(1), { bev: 0.03 });
  const x1 = HX - WALL, zb = Z0 - HZ + WALL, zf = FRONT - WALL, E = 1.1, blue = new THREE.Color(0x355f8e);
  b.quad(m.marble, v3(-E, FLOOR, zf), v3(E, FLOOR, zf), v3(E, FLOOR, -0.8), v3(-E, FLOOR, -0.8), blue, 1.6);
  for (const [p, q, f] of [[-x1, x1, -0.75], [-x1, -E, zf], [E, x1, zf]] as const) { b.slab(m.marble, p, q, FLOOR, STAGE - 0.02, f > 0 ? -0.8 : zb, f, marble(p * 5 + f), { bev: 0 }); b.quad(m.marble, v3(p, STAGE, f), v3(q, STAGE, f), v3(q, STAGE, f > 0 ? -0.75 : zb), v3(p, STAGE, f > 0 ? -0.75 : zb), blue, 1.6); }
  for (let k = 0; k < 3; k++) b.slab(m.marble, -E, E, FLOOR, STAGE - (k + 1) * 0.19, -0.8, -0.75 + (k + 1) * 0.22, marble(k + 8), { bev: 0.015 });
  b.slab(m.gold, -E, E, STAGE - 0.05, STAGE + 0.02, -0.8, -0.73, new THREE.Color(GOLD), { bev: 0.01 });
  for (let i = 0; i < 16; i++) { const q = (i / 16) * TAU, r = i % 2 ? 0.55 : 0.95, w = 0.11, c = v3(0, STAGE + 0.012, -1.78), d = pol(q, 1, 0), s = pol(q + Math.PI / 2, 1, 0); for (const f of [1, -1]) { const p = [c, c.clone().addScaledVector(d, r * 0.42).addScaledVector(s, w * f), c.clone().addScaledVector(d, r)]; if (f > 0) p.reverse(); b.tri(m.gold, p[0], p[1], p[2], new THREE.Color(f > 0 ? 0xffc65a : 0xd99a34)); } }
  // Mauern aus großen Quadern, nach oben leicht zurückgesetzt; vorn in der Mitte bleibt das Feld fürs Tor frei
  const P = 1.24;
  for (let j = 0; j < rows; j++) {
    const y0 = 0.1 + j * h, y1 = y0 + h, e = 0.03 * (b.far ? 1 : rows - 1 - j), side = (len: number, from: number, to: number, put: (p: number, q: number, s: number) => void) => { const n = b.far ? 1 : Math.max(1, Math.round((to - from) / len)), cut = (i: number) => (i <= 0 ? from : i >= n + (j % 2) ? to : from + ((i - (j % 2) * 0.5) * (to - from)) / n); for (let i = 0; i < n + (b.far ? 0 : j % 2); i++) put(cut(i), cut(i + 1), j * 40 + i); };
    side(1.05, -HX - e, HX + e, (p, q, s) => b.slab(m.marble, p, q, y0, y1, Z0 - HZ - e, Z0 - HZ + WALL, marble(s), { bev: 0.035 }));
    for (const f of [-1, 1]) {
      side(1.0, Z0 - HZ + WALL, FRONT - WALL, (p, q, s) => b.slab(m.marble, f < 0 ? -HX - e : HX - WALL, f < 0 ? -HX + WALL : HX + e, y0, y1, p, q, marble(s + 7 * f), { bev: 0.035 }));
      side(0.95, P, HX + e, (p, q, s) => b.slab(m.marble, f < 0 ? -q : p, f < 0 ? -p : q, y0, y1, FRONT - WALL, FRONT + e, marble(s + 13 * f), { bev: 0.035 }));
    }
  }
  // Torfeld: Platte mit rundem Loch, Leibung, breiter Bronzering mit Nägeln
  const n = b.far ? 16 : 56, y0 = 0.1, z = FRONT + 0.06;
  const edge = (q: number) => { const s = Math.sin(q), c = Math.cos(q), k = Math.min(P / Math.max(1e-6, Math.abs(s)), (c > 0 ? TOP - DY : DY - y0) / Math.max(1e-6, Math.abs(c))); return v3(s * k, DY + c * k, 0); };
  for (const [zz, flip] of [[z, true], [FRONT - WALL, false]] as const) b.grid(m.marble, range(0, TAU, n), [0, 1], (q, k) => { const c = v3(Math.sin(q) * DR, DY + Math.cos(q) * DR, 0), p = k ? edge(q) : c; return { p: p.setZ(zz), uv: [p.x / 1.6, p.y / 1.6], c: marble(3) }; }, { closed: true, flip: !flip });
  b.grid(m.marble, range(0, TAU, n), [0, 1], (q, k) => ({ p: v3(Math.sin(q) * DR, DY + Math.cos(q) * DR, lerp(FRONT - WALL, z, k)), uv: [q, k * 0.5], c: marble(4), s: 0.75 }), { closed: true, flip: false });
  for (const s of [-1, 1]) b.quad(m.marble, ...(s > 0 ? [v3(P, y0, z), v3(P, y0, FRONT), v3(P, TOP, FRONT), v3(P, TOP, z)] : [v3(-P, y0, FRONT), v3(-P, y0, z), v3(-P, TOP, z), v3(-P, TOP, FRONT)]) as [V, V, V, V], marble(5));
  b.within(frame(v3(0, DY, z), 0, Math.PI / 2), () => {
    turned(b, m.bronze, [[DR + 0.23, -0.02], [DR + 0.23, 0.05], [DR + 0.2, 0.09], [DR + 0.03, 0.09], [DR, 0.05], [DR, -0.05]], 60, () => new THREE.Color(BRONZE));
    for (let i = 0; i < (b.far ? 0 : 24); i++) b.blob(m.gold, pol(((i + 0.5) / 24) * TAU, DR + 0.115, 0.095), 0.045, 0.035, 0.045, new THREE.Color(GOLD), i, 1, 0, 9, 5);
  });
  // Mauerkrone: Gesims, blaues Band mit Mäander, Goldpalmetten
  for (const [q0, q1, s] of [[0.0, 0.1, 21], [0.12, 0.24, 24]] as const) { const o = q0 ? 0.16 : 0.08; for (const f of [-1, 1]) { b.slab(m.marble, -HX - o, HX + o, TOP + q0, TOP + q1, f < 0 ? Z0 - HZ - o : FRONT - WALL + 0.12, f < 0 ? Z0 - HZ + WALL - 0.12 : FRONT + o, marble(s + f), { bev: 0.018, under: true }); b.slab(m.marble, f < 0 ? -HX - o : HX - WALL + 0.12, f < 0 ? -HX + WALL - 0.12 : HX + o, TOP + q0, TOP + q1, Z0 - HZ + WALL - 0.12, FRONT - WALL + 0.12, marble(s + 5 + f), { bev: 0.018, under: true }); } }
  if (!b.far) { const y = TOP - 0.24, k = 0.2, e = 0.012; for (const [ry, w, d] of [[0, HX, HZ], [Math.PI, HX, HZ], [Math.PI / 2, HZ, HX], [-Math.PI / 2, HZ, HX]] as const) b.within(frame(v3(0, y, Z0), ry), () => { const parts = ry === 0 ? [[-w, -P], [P, w]] : [[-w, w]]; for (const [p, q] of parts) b.band(m.paint, v3(p, 0, d + e), v3(q, 0, d + e), v3(q, k, d + e), v3(p, k, d + e), BAND.meander, (q - p) / k); }); }
  else for (const [ry, w, d] of [[0, HX, HZ], [Math.PI / 2, HZ, HX], [-Math.PI / 2, HZ, HX]] as const) b.within(frame(v3(0, TOP - 0.24, Z0), ry), () => b.quad(m.marble, v3(-w, 0, d + 0.08), v3(w, 0, d + 0.08), v3(w, 0.18, d + 0.08), v3(-w, 0.18, d + 0.08), new THREE.Color(BLUE)));
  for (const x of b.far ? [-1.6, 0, 1.6] : [-2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1]) palmette(b, m.gold, frame(v3(x, TOP + 0.24, FRONT + 0.06)).multiply(new THREE.Matrix4().makeScale(0.3, 0.3, 0.3)), new THREE.Color(GOLD), 7, !b.far);
  for (const x of [-1, 1]) for (const f of [-1, 1]) bowlAt(b, m, v3(x * (HX - 0.05), TOP + 0.24, f < 0 ? Z0 - HZ + 0.05 : FRONT - 0.05));
  // Stufen
  b.slab(m.marble, -1.35, 1.35, -0.04, 0.16, FRONT, FRONT + 1.15, marble(30), { bev: 0.025 }); b.slab(m.marble, -1.15, 1.15, 0.16, 0.31, FRONT - 0.05, FRONT + 0.7, marble(31), { bev: 0.025 });
}
const bowlAt = (b: AntikBin, m: AntikMaterials, at: V) => b.within(frame(at), () => turned(b, m.bronze, [[0.15, 0], [0.13, 0.05], [0.05, 0.08], [0.05, 0.18], [0.2, 0.28], [0.25, 0.36], [0.2, 0.34], [0.001, 0.28]], 22, (k) => new THREE.Color(k > 5 ? 0x4a3224 : BRONZE)));

/** Gewölbe aus Bronzegittern über der Kammer; durch die Maschen sieht man den Schatz. */
function buildVault(a: Antik) {
  const { b, m } = a, nx = b.far ? 5 : 9, na = b.far ? 5 : 8, seg = b.far ? 7 : 22, w = b.far ? 0.12 : 0.085, c = new THREE.Color(BRONZE), g = new THREE.Color(GOLD);
  for (let i = 0; i < nx; i++) { const x = lerp(-VX, VX, i / (nx - 1)), p = range(0, Math.PI, seg).map((q) => vault(q, x)), end = i % (nx - 1) === 0; for (let k = 0; k < p.length - 1; k++) b.beam(end ? m.gold : m.bronze, p[k], p[k + 1], end ? 0.14 : w, end ? 0.13 : w * 0.8, end ? g : c, { up: v3(1, 0, 0), bevel: 0.12, ends: false }); }
  for (let k = 0; k <= na; k++) { const q = (k / na) * Math.PI, p = vault(q, -VX), r = vault(q, VX), end = k % na === 0; b.beam(end ? m.gold : m.bronze, p, r, end ? 0.14 : w * 0.8, end ? 0.12 : w * 0.8, end ? g : c, { bevel: 0.12 }); if (!b.far && !end) for (let i = 1; i < nx - 1; i++) { const s = vault(q, lerp(-VX, VX, i / (nx - 1))); b.blob(m.gold, s, 0.075, 0.075, 0.075, g, i, 1, 0, 8, 5); } }
  // Stirnseiten: Strahlen wie eine aufgehende Sonne
  for (const s of [-1, 1]) { const o = v3(s * VX, VY + 0.03, Z0), n = b.far ? 5 : 9; for (let k = 1; k < n; k++) b.beam(m.bronze, o, vault((k / n) * Math.PI, s * VX), w * 0.7, w * 0.7, c, { bevel: 0.15 }); b.within(frame(o, 0, 0, (-s * Math.PI) / 2), () => turned(b, m.gold, [[0.3, -0.03], [0.3, 0.04], [0.22, 0.08], [0.001, 0.1]], 24, () => g)); }
}

/** Sitzender Greif aus Gold: Löwenleib, Adlerkopf, erhobene Flügel; Blick nach +Z, Höhe etwa `h`. */
function griffin(b: AntikBin, m: AntikMaterials, h: number) {
  const g = new THREE.Color(0xffc24e), d = new THREE.Color(0xc98a2e), G = m.gold, S = (x: number, y: number, z: number) => v3(x * h, y * h, z * h), ball = (x: number, y: number, z: number, rx: number, ry: number, rz: number, c = g, nu = 12, nv = 8) => b.blob(G, S(x, y, z), rx * h, ry * h, rz * h, c, 1, 1, 0, nu, nv);
  ball(0, 0.24, -0.2, 0.17, 0.2, 0.22); ball(0, 0.42, -0.02, 0.145, 0.24, 0.17); ball(0, 0.5, 0.05, 0.12, 0.16, 0.12);
  for (const s of [-1, 1]) {
    ball(s * 0.14, 0.17, -0.14, 0.09, 0.17, 0.18); ball(s * 0.15, 0.03, 0.02, 0.06, 0.04, 0.12);
    b.tube(G, [S(s * 0.09, 0.44, 0.1), S(s * 0.095, 0.24, 0.17), S(s * 0.095, 0.05, 0.16)], [0.065 * h, 0.045 * h, 0.04 * h], g, 9); ball(s * 0.095, 0.03, 0.2, 0.055, 0.035, 0.085);
    // Flügel: drei Reihen Federn
    for (let r = 0; r < 3; r++) for (let k = 0; k < (b.far ? 2 : 6); k++) { const n = b.far ? 1 : 5, q = lerp(0.35, 1.5, k / n) + r * 0.05, L = (0.62 - r * 0.15) * (1 - 0.28 * (k / n)) * h, p = S(s * (0.13 + r * 0.012), 0.5, -0.06), dir = v3(s * 0.32, Math.sin(q) * 1.0, -Math.cos(q)).normalize(); b.beam(G, p, p.clone().addScaledVector(dir, L), (b.far ? 0.2 : 0.11) * h, 0.018 * h, r % 2 ? d : g, { up: v3(1, 0, 0), w1: 0.04 * h, bevel: 0.2 }); }
  }
  b.tube(G, [S(0, 0.58, 0.02), S(0, 0.7, 0.05), S(0, 0.8, 0.08)], [0.11 * h, 0.085 * h, 0.09 * h], g, 12);
  ball(0, 0.84, 0.1, 0.09, 0.088, 0.105); b.tube(G, [S(0, 0.85, 0.18), S(0, 0.84, 0.26), S(0, 0.77, 0.285)], [0.055 * h, 0.036 * h, 0.006 * h], d, 9);
  if (b.far) return;
  for (const s of [-1, 1]) { b.tube(G, [S(s * 0.055, 0.9, 0.06), S(s * 0.075, 0.98, 0.03), S(s * 0.07, 1.05, 0.02)], [0.03 * h, 0.022 * h, 0.003 * h], g, 6); b.blob(m.marble, S(s * 0.075, 0.865, 0.155), 0.018 * h, 0.018 * h, 0.014 * h, new THREE.Color(0x2a1c18), 1, 1, 0, 7, 5); }
  for (let k = 0; k < 7; k++) ball(0, 0.94 - k * 0.055, 0.03 - k * 0.02 - (k > 4 ? 0.02 : 0), 0.018, 0.035, 0.035, d, 7, 5);
  b.tube(G, [S(0.05, 0.08, -0.38), S(0.2, 0.05, -0.42), S(0.27, 0.12, -0.3), S(0.24, 0.22, -0.26)], [0.03 * h, 0.025 * h, 0.02 * h, 0.035 * h], g, 7);
}

/** Wasseruhr: runder Behälter mit offener Front, dahinter die Messsäule mit Löwenkopf. */
function buildClock(a: Antik) {
  const { b, m } = a, br = new THREE.Color(BRONZE);
  b.within(frame(C), () => {
    turned(b, m.marble, [[CR + 0.2, -0.04], [CR + 0.2, 0.1], [CR + 0.12, 0.12], [CR + 0.12, 0.24], [CR + 0.17, 0.26], [CR + 0.17, CB], [0.001, CB]], 32, (k) => marble(k));
    const half = 1.05, qs = range(half, TAU - half, b.far ? 8 : 26);
    b.grid(m.bronze, qs, [CB, CTOP], (q, y) => ({ p: pol(q, CR + 0.04, y), uv: b.far ? [0.1, 0.1] : [q, y], c: br }));
    b.grid(m.marble, qs, [CB, CTOP], (q, y) => ({ p: pol(q, CR, y), uv: [q, y], c: new THREE.Color(0x3f7fae), s: 0.8 }), { flip: true });
    for (const [y, t] of [[CB, 0.07], [CTOP, 0.08]] as const) turned(b, m.gold, [[CR, y - t / 2], [CR + 0.08, y - t / 2], [CR + 0.08, y + t / 2], [CR, y + t / 2], [CR, y - t / 2]], 32, () => new THREE.Color(GOLD));
    for (const q of [-half, -half / 3, half / 3, half]) b.beam(m.gold, pol(q, CR + 0.03, CB), pol(q, CR + 0.03, CTOP), 0.045, 0.045, new THREE.Color(GOLD), { bevel: 0.2 });
  });
  b.within(frame(POST), () => {
    b.slab(m.marble, -0.3, 0.3, -0.04, 0.14, -0.24, 0.16, marble(41), { bev: 0.025 }); b.slab(m.marble, -0.2, 0.2, 0.14, PH - 0.14, -0.2, 0.02, marble(42), { bev: 0.02 }); b.slab(m.marble, -0.27, 0.27, PH - 0.14, PH, -0.26, 0.08, marble(43), { bev: 0.02, under: true });
    for (const s of [-1, 1]) b.beam(m.gold, v3(s * 0.12, PH, -0.09), v3(s * 0.08, PH + 0.28, -0.09), 0.05, 0.08, new THREE.Color(GOLD), { bevel: 0.2 });
    // Teilstriche für den Zeiger
    const lo = levelMin + ROD, hi = levelMax + ROD;
    b.slab(m.marble, -0.14, 0.14, lo - 0.08, hi + 0.08, 0, 0.032, new THREE.Color(BLUE), { bev: 0 });
    for (let i = 0; i < (b.far ? 0 : 13); i++) b.slab(m.gold, i % 3 ? -0.05 : -0.12, i % 3 ? 0.05 : 0.12, lerp(lo, hi, i / 12) - 0.011, lerp(lo, hi, i / 12) + 0.011, 0.03, 0.045, new THREE.Color(GOLD), { bev: 0 });
  });
  // Zulauf: Löwenkopf rechts am Pfeiler über dem Behälter
  b.slab(m.marble, POST.x - 0.17, POST.x + 0.17, LION.y - 0.18, LION.y + 0.3, POST.z, LION.z - 0.08, marble(44), { bev: 0.03, under: true });
  lionHead(b, m.gold, LION, 0.17);
  // Heber: Bronzerohr, das den Behälter leert, wenn er voll ist
  b.tube(m.bronze, [v3(C.x - CR + 0.1, 0.5, C.z + 0.1), v3(C.x - CR + 0.06, CTOP + 0.02, C.z + 0.1), v3(C.x - CR - 0.04, CTOP + 0.16, C.z + 0.13), v3(C.x - CR - 0.14, CTOP + 0.02, C.z + 0.17), v3(C.x - CR - 0.12, 0.34, C.z + 0.24), v3(C.x - CR - 0.06, 0.26, C.z + 0.32)], [0.045], br, 9);
  drainChannel(b, m, DRAIN, 0.24, 7100);
}
const levelMin = CB + 0.06, levelMax = CTOP - 0.12;
const LAMP = v3(0.35, STAGE, -2.45);
const LION = v3(C.x, 1.86, C.z - 0.27);

const S: AntikYard = {
  key: 'schatzkammer-1', distance: 60,
  fires: [{ at: v3(-HX + 0.05, TOP + 0.52, FRONT - 0.05), r: 0.15, h: 0.45, light: 5, halo: false }, { at: v3(HX - 0.05, TOP + 0.52, FRONT - 0.05), r: 0.15, h: 0.45, halo: false }, { at: LAMP.clone().add(v3(0, 0.92, 0)), r: 0.12, h: 0.3, light: 7, halo: false }],
  fill: (t, a) => {
    const { b, m } = a;
    b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xa89070), 0.4 * spot(x, z, 0, 2.4, 2.6)); return 0.86 + 0.14 * smoothstep(Math.max(Math.abs(x) - HX, Math.abs(z - Z0) - HZ), 0.2, 0.9); }, 0.95);
    buildChamber(a); buildVault(a); buildClock(a);
    for (const s of [-1, 1]) { b.slab(m.marble, s * 2.2 - 0.42, s * 2.2 + 0.42, -0.04, 0.16, 1.2, 2.26, marble(50 + s), { bev: 0.025 }); b.slab(m.marble, s * 2.2 - 0.33, s * 2.2 + 0.33, 0.16, 0.62, 1.27, 2.16, marble(52 + s), { bev: 0.025 }); b.slab(m.marble, s * 2.2 - 0.345, s * 2.2 + 0.345, 0.44, 0.54, 1.255, 2.175, new THREE.Color(s < 0 ? RED : BLUE), { bev: 0 }); b.within(frame(v3(s * 2.2, 0.62, 1.74), s * 0.12), () => griffin(b, m, 1.35)); }
    lampStand(b, m, LAMP, 0.9);
    paving(b, m, -1.9, 2.3, FRONT + 0.1, 4.2, 0.62, 0.1, 7050, (x, z) => Math.hypot(x, z) < 4.15 && !(Math.abs(x) < 1.35 && z < FRONT + 1.15) && !(Math.abs(Math.abs(x) - 2.2) < 0.5 && z < 2.3) && !(x > 1.1 && z > 3.2));
    dressYard(t, R, rim, 60, 90, (x, z) => Math.abs(x) > HX + 0.7 || z < Z0 - HZ - 0.6 || (x < -2.2 && z > 2.6) || z > 4.2);
  },
  moving: [
    {
      // Tor: dicke Bronzescheibe mit Stufen, hängt links an der Angel
      name: 'tor', at: HINGE,
      build: (_t, a) => {
        const { b, m } = a, x = -HINGE.x, z = -0.1;
        b.within(frame(v3(x, 0, z), 0, Math.PI / 2), () => {
          turned(b, m.bronze, [[0.001, -0.3], [DR - 0.16, -0.3], [DR - 0.16, -0.18], [DR - 0.09, -0.18], [DR - 0.09, -0.04], [DR - 0.015, -0.04], [DR - 0.015, 0.1], [DR - 0.06, 0.13], [DR - 0.18, 0.13], [DR - 0.2, 0.09], [0.001, 0.09]], 60, (k) => new THREE.Color(k > 8 ? 0xb87a42 : k > 5 ? 0xd99c54 : k < 2 ? 0xc98d4c : 0xa9b2ba));
          turned(b, m.gold, [[0.55, 0.09], [0.55, 0.12], [0.5, 0.12], [0.5, 0.09]], 48, () => new THREE.Color(GOLD));
          for (let i = 0; i < (b.far ? 0 : 16); i++) b.blob(m.gold, pol(((i + 0.5) / 16) * TAU, DR - 0.12, 0.13), 0.035, 0.028, 0.035, new THREE.Color(GOLD), i, 1, 0, 8, 5);
        });
        for (const y of [-0.42, 0.42]) { b.beam(m.bronze, v3(0, y, 0.05), v3(x * 0.62, y * 0.9, 0.05), 0.08, 0.15, new THREE.Color(IRON_DARK), { up: v3(0, 0, 1), bevel: 0.15 }); b.within(frame(v3(0, y, 0)), () => turned(b, m.gold, [[0.001, -0.12], [0.08, -0.12], [0.08, 0.12], [0.001, 0.12]], 16, () => new THREE.Color(GOLD))); }
      },
      move: (o, t) => { o.rotation.y = doorAt(cycle(t, T)); },
    },
    {
      name: 'riegel', at: HINGE,
      build: (_t, a) => { const { b, m } = a, n = 8; for (let k = 0; k < n; k++) { const q = ((k + 0.5) / n) * TAU, d = v3(Math.sin(q), Math.cos(q), 0); b.tube(m.bronze, [d.clone().multiplyScalar(0.56).setZ(0.07), d.clone().multiplyScalar(DR + 0.08).setZ(0.07)], [0.05], new THREE.Color(0xdbe3ea), 10); b.blob(m.bronze, d.clone().multiplyScalar(DR + 0.08).setZ(0.07), 0.05, 0.05, 0.05, new THREE.Color(0xdbe3ea), 1, 1, 0, 9, 5); } },
      move: (o, t) => { const c = cycle(t, T), q = doorAt(c), k = lerp(0.84, 1, boltAt(c)); o.position.set(-HINGE.x * Math.cos(q), 0, HINGE.x * Math.sin(q)); o.rotation.y = q; o.scale.set(k, k, 1); },
    },
    {
      name: 'rad', at: HINGE,
      build: (_t, a) => {
        const { b, m } = a, g = new THREE.Color(GOLD);
        b.within(frame(v3(0, 0, 0.09), 0, Math.PI / 2), () => { gear(b, m.gold, 0.4, 0.06, 22, g); turned(b, m.bronze, [[0.12, 0], [0.12, 0.1], [0.07, 0.14], [0.07, 0.24], [0.001, 0.26]], 18, () => new THREE.Color(BRONZE)); });
        for (let k = 0; k < 5; k++) { const q = (k / 5) * TAU, e = v3(Math.sin(q) * 0.34, Math.cos(q) * 0.34, 0.27); b.beam(m.bronze, v3(0, 0, 0.27), e, 0.045, 0.045, new THREE.Color(IRON_DARK), { bevel: 0.25 }); b.blob(m.gold, e, 0.06, 0.06, 0.06, g, k, 1, 0, 10, 6); }
      },
      move: (o, t) => { const c = cycle(t, T), q = doorAt(c); o.position.set(-HINGE.x * Math.cos(q), 0, HINGE.x * Math.sin(q)); o.rotation.set(0, q, -wheelAt(c) * TAU * 1.5, 'YXZ'); },
    },
    {
      // Schwimmer mit Stange und Zeiger
      name: 'schwimmer', at: v3(C.x, 0, C.z - 0.08),
      build: (_t, a) => {
        const { b, m } = a, g = new THREE.Color(GOLD), z = POST.z + 0.1 - (C.z - 0.08);
        turned(b, m.gold, [[0.001, -0.05], [0.13, -0.04], [0.17, 0.01], [0.12, 0.06], [0.001, 0.08]], 20, () => g);
        b.beam(m.bronze, v3(0, 0.05, 0), v3(0, ROD, 0), 0.04, 0.04, new THREE.Color(BRONZE), { bevel: 0.25 }); b.beam(m.gold, v3(0, ROD, 0.02), v3(0, ROD, z), 0.13, 0.05, g, { w1: 0.03, bevel: 0.1 });
        b.blob(m.gold, v3(0, ROD + 0.09, 0), 0.09, 0.09, 0.09, g, 1, 1, 0, 12, 8);
      },
      move: (o, t) => { o.position.y = levelY(cycle(t, T)); },
    },
    {
      // Hebel auf der Messsäule: rechts drückt der Zeiger, links hängt die Kette zum Schloss
      name: 'hebel', at: v3(POST.x, PH + 0.24, POST.z - 0.09),
      build: (_t, a) => { const { b, m } = a; b.beam(m.bronze, v3(-LEVER, 0, 0), v3(0.36, 0, 0), 0.07, 0.09, new THREE.Color(BRONZE), { bevel: 0.2 }); b.blob(m.gold, v3(0.36, 0, 0), 0.1, 0.1, 0.1, new THREE.Color(GOLD), 1, 1, 0, 12, 8); },
      move: (o, t) => { o.rotation.z = lerp(0.14, -0.16, pull(cycle(t, T))); },
    },
  ],
};
const LEVER = 0.75;

// ── Schatz ──────────────────────────────────────────

const flat = (b: AntikBin, mat: THREE.Material, r: number, h: number, tone: number, s: number) => turned(b, mat, [[0.001, -h], [r, -h], [r, h], [0.001, h]], b.far ? 13 : 11, () => shade(tone, s, 0.12));
/** Münzberg, der mit `fill` in alle Richtungen wächst. */
function coinHeap(b: AntikBin, mat: THREE.Material, at: V, R1: number, H1: number, n: number, fill: number, tones: number[], seed: number) {
  if (fill <= 0) return;
  const k = Math.cbrt(fill), Rk = R1 * lerp(0.45, 1, (k - 0.6) / 0.4), Hk = H1 * lerp(0.42, 1, (k - 0.6) / 0.4), top = (r: number) => Hk * Math.pow(Math.max(0, 1 - r), 1.15);
  b.within(frame(at), () => {
    b.grid(mat, range(0, TAU, b.far ? 10 : 26), range(1, 0.001, b.far ? 3 : 7), (a, r) => ({ p: pol(a, r * Rk * (0.94 + 0.1 * hash01(Math.round(a * 4) % 25 + seed)), top(r) - 0.01), uv: b.far ? [0.1, 0.1] : [a, r], c: shade(tones[1], Math.round(a * 5 + r * 30), 0.16) }), { closed: true });
    const c = stocked(b.far ? Math.ceil(n / 14) : n, fill), size = b.far ? 0.2 : 0.095;
    for (let i = 0; i < c; i++) { const s = seed + i * 5, r = Math.sqrt(hash01(s)) * 1.02, a = hash01(s + 1) * TAU, lean = Math.atan2(Hk, Rk) * (r > 0.98 ? 0.2 : 0.85); b.within(frame(pol(a, r * Rk, top(r) + 0.012), a, lean + (hash01(s + 2) - 0.5) * 0.4, (hash01(s + 3) - 0.5) * 0.4), () => flat(b, mat, size, b.far ? 0.03 : 0.013, tones[i % tones.length], i)); }
  });
}
function chest(b: AntikBin, m: AntikMaterials, at: V, ry: number, seed: number, silver: boolean) {
  const hx = 0.36, hz = 0.24, h = 0.32, g = new THREE.Color(GOLD);
  b.within(frame(at, ry), () => {
    b.slab(m.wood, -hx, hx, 0, h, -hz, hz, shade(OAK, seed), { bev: 0.015 });
    for (const q of b.far ? [] : [-0.24, 0.24]) b.slab(m.gold, q - 0.03, q + 0.03, 0, h + 0.004, -hz - 0.01, hz + 0.01, g, { bev: 0 });
    if (!b.far) b.slab(m.gold, -0.05, 0.05, h - 0.13, h - 0.02, hz, hz + 0.02, g, { bev: 0.005 });
    b.within(frame(v3(0, h, -hz), 0, -1.85), () => b.slab(m.wood, -hx, hx, -0.02, 0.05, 0, hz * 2, shade(OAK, seed + 3), { bev: 0.02, under: true }));
    coinHeap(b, silver ? m.bronze : m.gold, v3(0, h - 0.02, 0), 0.3, 0.17, 34, 1, silver ? [SILVER, 0xc4ced8, 0xeef3f7] : GOLDS, seed);
  });
}
function buildStock(t: UrzeitBuilder, a: Antik, fill: number) {
  const { b, m, bronze } = a, y = STAGE, hi = !b.far;
  coinHeap(b, m.gold, v3(1.3, y, -1.5), 1.14, 1.8, 420, fill, GOLDS, 7200);
  coinHeap(b, m.bronze, v3(-1.8, y, -0.08), 0.6, 0.75, 130, fill, [SILVER, 0xc4ced8, 0xeef3f7], 7900);
  // Goldbarren, gekreuzt gestapelt
  const L = 0.6, w = hi ? 0.15 : 0.3, h = hi ? 0.1 : 0.2;
  for (const [i, [x, z, l]] of ([[-2.08, -2.42, 13], [-1.38, -2.45, 11], [-2.08, -1.72, 9], [-1.32, -1.75, 7]] as const).entries()) {
    const rows = hi ? l : Math.ceil(l / 2), n = hi ? 4 : 2, all = rows * n;
    for (let k = 0; k < stocked(all, fill); k++) { const j = Math.floor(k / n), q = ((k % n) - (n - 1) / 2) * w, turn = j % 2; bar(t, bronze, frame(v3(x + (turn ? 0 : q), y + j * h, z + (turn ? q : 0)), turn ? 0 : Math.PI / 2), L, h * 0.96, w * 0.96, GOLDS[(i + j) % 4], 8300 + i * 40 + k); }
  }
  const spots: Array<[number, number, number]> = [[1.8, 0.12, -0.2], [-0.42, -2.45, 0.1], [-0.35, -1.25, 0.25], [-1.9, -1.05, 0.2], [2.05, -2.52, -0.1]];
  for (let i = 0; i < stocked(spots.length, fill); i++) chest(b, m, v3(spots[i][0], y, spots[i][1]), spots[i][2], 8500 + i * 60, i === 2);
}

function stockModel(kit: BauKit, far: boolean, fill: FillStage, day?: DaylightState): THREE.Group {
  const b = new AntikBin(far), t = new UrzeitBuilder(urzeitMaterials(kit, far), !far, far, b), bronze = bronzeMaterials(kit, far);
  buildStock(t, { b, m: antikMaterials(kit, day, far), bronze, x: undefined as never }, fill / 100);
  return b.build();
}

export const schatzkammerModel = (kit: BauKit, far = false, fill: FillStage = 100): THREE.Group => new THREE.Group().add(antikModel(kit, far, S), stockModel(kit, far, fill));

// ── Abläufe ─────────────────────────────────────────

function clockwork(g: THREE.Group, m: AntikMaterials, anims: Anim[]) {
  const mat = waterMaterial(anims, 1.6), still = poolMaterial(anims), clear = new THREE.MeshStandardMaterial({ color: 0x4f9fc4, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.82, envMapIntensity: 1.2 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(CR - 0.015, CR - 0.015, 1, 30, 1, true), clear), top = sheet(range(0, TAU, 28).slice(0, -1).map((q): [number, number] => [Math.sin(q) * (CR - 0.015), Math.cos(q) * (CR - 0.015)]), still);
  for (const o of [body, top]) { live(o); g.add(o); }
  const jet = ribbon(spout(v3(0, 0, 0), v3(0, 0, 1), 0.16, 1), 0.075, mat); live(jet); jet.position.copy(LION).add(v3(0, -0.02, 0.06)); g.add(jet);
  const out = v3(C.x - CR - 0.06, 0.25, C.z + 0.32), run = [ribbon([out, out.clone().add(v3(0.0, -0.05, 0.06)), DRAIN[0].clone().add(v3(0.02, 0.01, 0))], 0.09, mat), drainWater(DRAIN, 0.24, mat)];
  for (const o of run) { live(o); g.add(o); }
  // Kette vom Hebel in die Mauer über dem Tor, dort sitzt das Schloss
  const chain = cord(g, m.bronze, 0.018, BRONZE), hook = v3(1.42, 2.1, FRONT + 0.05), slack = piece(g, (b) => { b.within(frame(hook, 0, Math.PI / 2), () => turned(b, m.gold, [[0.1, -0.05], [0.1, 0.03], [0.05, 0.06], [0.001, 0.06]], 16, () => new THREE.Color(GOLD))); });
  slack.name = 'oese';
  const step = (time: number) => {
    const t = cycle(time, T), y = levelY(t), q = lerp(0.14, -0.16, pull(t));
    body.position.set(C.x, (CB + y) / 2, C.z); body.scale.y = Math.max(0.01, y - CB); top.position.set(C.x, y, C.z);
    jet.scale.y = jet.position.y - y;
    for (const o of run) o.visible = t > 14.6 && t < 21.6;
    stretch(chain, v3(POST.x - LEVER * Math.cos(q), PH + 0.24 - LEVER * Math.sin(q), POST.z - 0.09), hook);
  };
  step(0); anims.push(step);
}

/** Schatzkammer fürs Spiel; `fill` = Füllstand des Lagers (leer, 25, 50, 75, 100 %). */
export function buildSchatzkammer(kit: BauKit, daylight: DaylightState, anims: Anim[], _tier?: number, _age?: number, fill: FillStage = 100): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), m = antikMaterials(kit, daylight), key = 'schatzkammer-ware-', stock = new DetailModel(kit, key + fill, (far) => stockModel(kit, far, fill, daylight), 60);
  keepOnly(kit, key, key + fill);
  live(stock); g.add(stock);
  clockwork(g, m, anims);
  return g;
}
