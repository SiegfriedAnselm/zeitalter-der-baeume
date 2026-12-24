// Gemeinsame Teile des Mittelalters (Epoche 5), zuerst für das Hauptgebäude Stufe 5 (`burg.ts`) gebaut, passend zur Windmühle:
// warmer Bruchstein mit Eckquadern, Backstein für Bögen und Treppengiebel, Fachwerk mit hellem Putz, steile Dächer aus einzelnen
// Biberschwänzen, Zinnen, Rundtürme mit Kegeldach, Spitzbogen- und Zwillingsfenster, grün gestrichenes Holz.
// Lage der Wände: Ursprung unten in der Mitte, Blick nach +Z. Texturen entstehen im Code, einmal für alle Gebäude der Epoche.
import * as THREE from 'three';
import type { AntikBin, P2 } from './antike';
import type { Antik } from './antikhof';
import { PLASTER } from './bronze';
import { hash01, type BauKit } from './kit';
import { archTop, bakeTextures, BRICK_TILE, BRICK_TONES, frame, GREEN, hinge, lattice, OAK, OAK_DARK, OAK_LIGHT, partMaterials, pick, plankLeaf, pol, range, SANDSTONE, shade, soft, TAU, tileNoise, v3, WHITE, withEdges, type PartMaterials, type TexSet, type V } from './teile';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Farben ──────────────────────────────────────────
/** Dachziegel, Eichenschindeln, Eckquader. */
export const ROOF = [0xcb6238, 0xbb5230, 0xda774a, 0xab4a2e, 0xc87048];
export const SHINGLE = [0xb08a60, 0xa67c52, 0xc09a70, 0x9a7450, 0xb8a080];
export const QUOIN = [0xf0dfba, 0xe6d3ae, 0xf5e6c6, 0xdcc79e];
export const BEAM = 0x8f6440;
export const IRONWORK = 0x8d8a88;
const FULL = new THREE.Color(0xffffff);

// ── Material ────────────────────────────────────────

/** Kantenlänge der Bruchstein-Kachel in Metern. */
export const RUBBLE_TILE = 2.7;
/** Lagerhaftes Bruchsteinmauerwerk: ungleich hohe Lagen, ungleich lange Steine, runde Kanten, helle Fugen. */
function rubbleTextures() {
  const rows = [0, 0.1, 0.215, 0.3, 0.42, 0.51, 0.63, 0.715, 0.83, 0.915, 1];
  const cuts = rows.slice(0, -1).map((_, r) => { const n = 5 + Math.floor(hash01(r * 7 + 3) * 3); return range(0, 1, n).slice(0, -1).map((u, i) => (u + (hash01(r * 31 + i) - 0.5) * 0.55 / n + r * 0.137) % 1).sort((a, b) => a - b); });
  const tones = [[250, 230, 190], [240, 216, 172], [252, 238, 208], [226, 204, 168], [236, 208, 160], [218, 206, 184], [244, 214, 176]];
  return bakeTextures(1024, 5, (u, v, o) => {
    const uu = u + (tileNoise(u, v, 22, 22, 81) - 0.5) * 0.012, vv = (((v + (tileNoise(u, v, 18, 18, 82) - 0.5) * 0.014) % 1) + 1) % 1;
    let r = 0;
    while (r < rows.length - 2 && vv >= rows[r + 1]) r++;
    const c = cuts[r], q = ((uu % 1) + 1) % 1;
    let i = c.length - 1;
    for (let k = 0; k < c.length; k++) if (q >= c[k]) i = k;
    if (q < c[0]) i = c.length - 1;
    const a = c[i], w = (c[(i + 1) % c.length] - a + 1) % 1 || 1, x = (q - a + 1) % 1;
    const ex = Math.min(x, w - x) * RUBBLE_TILE, ey = Math.min(vv - rows[r], rows[r + 1] - vv) * RUBBLE_TILE;
    const fine = tileNoise(u, v, 210, 210, 83), mid = tileNoise(u, v, 44, 44, 84), big = tileNoise(u, v, 5, 5, 85);
    const e = Math.min(ex, ey, (ex + ey) * 0.52) + (mid - 0.5) * 0.02, face = smoothstep(e, 0.008, 0.026), dome = smoothstep(e, 0.01, 0.09);
    const t = tones[Math.floor(lattice(i, r, 86) * tones.length)], k = (0.86 + lattice(i, r, 87) * 0.15 + (fine - 0.5) * 0.12 + (mid - 0.5) * 0.12 + (big - 0.5) * 0.06) * lerp(0.93, 1, dome), j = 0.8 + fine * 0.08;
    o.r = lerp(226 * j, t[0] * k, face); o.g = lerp(206 * j, t[1] * k, face); o.b = lerp(172 * j, t[2] * k, face);
    o.h = face * 0.55 + dome * 0.45 + mid * 0.3 + fine * 0.12;
    o.rough = 0.92;
  });
}
let rubbleTex: { set: TexSet | null } | null = null;

export interface MittelMaterials {
  rubble: THREE.Material; brick: THREE.Material; stone: THREE.Material; wood: THREE.Material; plaster: THREE.Material; tile: THREE.Material;
  iron: THREE.Material; gold: THREE.Material; plant: THREE.Material; glow: THREE.Material;
  /** Material-Satz für die Teile aus `teile.ts` (Fässer, Säcke, Türblätter). */
  parts: PartMaterials;
}
/** Alles, was ein Bauteil des Mittelalters braucht. */
export interface Mittel { b: AntikBin; m: MittelMaterials }
const rubbleCache = new WeakMap<BauKit, THREE.Material>();

export function mittel(kit: BauKit, a: Antik): Mittel {
  const s = partMaterials(kit), far = a.b.far;
  let rubble = rubbleCache.get(kit);
  if (!rubble) {
    rubbleTex ??= { set: rubbleTextures() };
    rubbleCache.set(kit, (rubble = new THREE.MeshStandardMaterial({ ...(rubbleTex.set ?? {}), normalScale: new THREE.Vector2(0.9, 0.9), vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.75 })));
  }
  const w = s.wood, stone = far ? w : s.stone, iron = far ? w : a.m.bronze, plant = far ? w : s.plant;
  const parts: PartMaterials = { brick: s.brick, wood: w, stone, cloth: far ? w : s.cloth, soil: s.soil, mound: s.mound, plant, iron, glass: s.glass };
  return { b: a.b, m: { rubble, brick: s.brick, stone, wood: w, plaster: far ? w : a.bronze.plaster, tile: stone, iron, gold: a.m.gold, plant, glow: s.glass, parts } };
}

// ── Mauern mit Öffnungen ────────────────────────────

export interface Gap {
  x: number; y: number; w: number; h: number; arch?: 'round' | 'point' | 'flat';
  /** `twin` = zwei schmale Bögen mit Säule in der Mitte, `open` = Durchgang ohne Füllung. */
  kind?: 'window' | 'twin' | 'door' | 'slit' | 'open';
  /** Tiefe der Laibung. */
  T?: number;
  /** Größte Breite des Gewändes, wenn der Pfeiler zum nächsten Bogen schmal ist. */
  jamb?: number;
  /** Bogen aus Backstein statt Sandstein. */
  brick?: boolean; color?: number;
}
const archRise = (o: Gap) => (o.arch === 'flat' || o.kind === 'slit' ? 0 : o.arch === 'point' ? o.w * 0.866 : o.w / 2);
/** Bogenlinie von links nach rechts über einer Öffnung der Breite `w`, Kämpfer bei y = 0. */
export function archLine(w: number, arch: 'round' | 'point', n: number): Array<{ x: number; y: number; nx: number; ny: number }> {
  return range(0, 1, n).map((k) => {
    if (arch === 'round') { const a = Math.PI * (1 - k); return { x: (Math.cos(a) * w) / 2, y: (Math.sin(a) * w) / 2, nx: Math.cos(a), ny: Math.sin(a) }; }
    const s = k < 0.5 ? -1 : 1, a = (Math.PI / 3) * (k < 0.5 ? k * 2 : 2 - k * 2), top = Math.abs(k - 0.5) < 1e-6;
    return { x: top ? 0 : s * (Math.cos(a) * w - w / 2), y: Math.sin(a) * w, nx: top ? 0 : s * Math.cos(a), ny: top ? 1 : Math.sin(a) };
  });
}
/** Fläche einer Öffnung (Glas, Dunkel) bei Tiefe `z`. */
function fillArch(b: AntikBin, mat: THREE.Material, o: Gap, z: number, c: THREE.Color, grow = 0) {
  const w = o.w + grow * 2, rise = archRise(o), spring = o.h - rise, n = v3(0, 0, 1), low = -Math.min(grow, Math.max(0, o.y)); // Türrahmen wachsen nicht in den Boden
  b.quad(mat, v3(-w / 2, low, z), v3(w / 2, low, z), v3(w / 2, spring, z), v3(-w / 2, spring, z), c);
  if (!rise) return;
  const L = archLine(w, o.arch === 'point' ? 'point' : 'round', b.far ? 6 : 12);
  for (let i = 0; i < L.length - 1; i++) for (const q of [v3(0, spring, z), v3(L[i + 1].x, spring + L[i + 1].y, z), v3(L[i].x, spring + L[i].y, z)]) b.vertex(mat, q, n, q.x, q.y, c);
}
/** Keilsteine rund um einen Bogen. */
export function voussoirs({ b, m }: Mittel, w: number, arch: 'round' | 'point', thick: number, depth: number, seed: number, brick = false) {
  const len = (arch === 'point' ? 2.1 : 1.57) * w, n = b.far ? 6 : 2 * Math.max(3, Math.round(len / (brick ? 0.24 : 0.6))), L = archLine(w, arch, n), g = b.far ? 0 : 0.012;
  for (let i = 0; i < n; i++) {
    const p = L[i], q = L[i + 1], c = brick ? pick(BRICK_TONES, seed + i) : pick(QUOIN, seed + i), out = 0.045 + (b.far ? 0 : hash01(seed + i * 3) * 0.014), T = thick + (brick ? 0 : (i % 2) * 0.05);
    const at = (e: typeof p, k: number, z: number, s: number) => { const r = v3(e.x + e.nx * k, e.y + e.ny * k, z), d = v3(q.x - p.x, q.y - p.y, 0).normalize(); return r.addScaledVector(d, s * g); };
    const [A, B, C, D] = [at(p, 0, out, 1), at(q, 0, out, -1), at(q, T, out, -1), at(p, T, out, 1)];
    b.quad(m.stone, A, B, C, D, c, 0.8, [seed + i, 0]);
    b.quad(m.stone, D, C, at(q, T, -0.02, -1), at(p, T, -0.02, 1), c, 0.8, [0, 0], [0.9, 0.9]);
    if (!b.far) b.quad(m.stone, at(p, 0, out, 0), at(p, 0, -depth, 0), at(q, 0, -depth, 0), at(q, 0, out, 0), c, 0.8, [0, 0], [0.6, 0.85]);
  }
}
/** Bleiverglasung: feine Rauten vor dem Glas. */
function leads({ b, m }: Mittel, o: Gap, z: number) {
  const c = new THREE.Color(0x6e6a66), rise = archRise(o), spring = o.h - rise, top = (x: number) => (rise ? spring + (o.arch === 'point' ? Math.sqrt(Math.max(0, o.w * o.w - Math.pow(Math.abs(x) + o.w / 2, 2))) : archTop(x, o.w / 2, 0)) : o.h), s = 0.26, W = o.w / 2 - 0.02;
  for (const d of [-1, 1]) for (let k = -Math.ceil(o.h / s); k < Math.ceil((o.h + o.w) / s); k++) {
    // Gerade x·d + k·s über die Öffnung, an Rand und Bogen gekappt
    const pts = range(-W, W, 8).map((x) => v3(x, d * x * 1.5 + k * s, z)).filter((p) => p.y > 0 && p.y < top(p.x));
    if (pts.length > 1) b.beam(m.iron, pts[0], pts[pts.length - 1], 0.014, 0.014, c, { bevel: 0, ends: false });
  }
}
function gapFrame(M: Mittel, o: Gap, seed: number, inside: THREE.Color) {
  const { b, m } = M, rise = archRise(o), spring = o.h - rise, T = o.T ?? 0.42, W = o.w / 2, arch = o.arch === 'point' ? 'point' : 'round', slit = o.kind === 'slit', big = o.w > 1.6, J = Math.min(o.jamb !== undefined ? o.jamb / 1.26 : 9, slit ? 0.14 : big ? 0.38 : 0.24);
  if (b.far) {
    // Von weitem: Gewände als helle (oder ziegelrote) Fläche, davor Glas oder Türblatt
    if (o.kind === 'open' && o.T) { b.within(frame(v3(0, spring, 0)), () => voussoirs(M, o.w, arch, J, 0, seed, o.brick)); return; }
    const c = o.kind === 'door' ? shade(o.color ?? GREEN, seed, 0.05) : o.kind === 'open' ? new THREE.Color(0x3a2c22) : FULL;
    if (!slit) fillArch(b, m.stone, o, 0.03, pick(o.brick ? BRICK_TONES : QUOIN, seed), J * 0.8);
    fillArch(b, o.kind === 'door' || o.kind === 'open' ? m.wood : m.glow, o, 0.05, c);
    if (o.kind === 'twin') b.quad(m.stone, v3(-0.06, 0, 0.06), v3(0.06, 0, 0.06), v3(0.06, o.h - 0.2, 0.06), v3(-0.06, o.h - 0.2, 0.06), pick(QUOIN, seed));
    return;
  }
  // Laibung und Gewände aus wechselnd breiten Quadern
  const lines = Math.max(1, Math.round(spring / 0.42)), H = spring / lines;
  for (const s of [-1, 1]) {
    const k = [v3(s * W, 0, 0), v3(s * W, 0, -T), v3(s * W, spring, -T), v3(s * W, spring, 0)], [p0, p1, p2, p3] = s < 0 ? k : [k[1], k[0], k[3], k[2]];
    b.quad(m.stone, p0, p1, p2, p3, inside, 1.2, [seed, 0], [0.7, 0.75]);
    for (let i = 0; i < lines; i++) { const j = J + (i % 2 ? Math.min(0.1, o.jamb !== undefined ? J * 0.26 : 1) : 0) * (slit ? 0.4 : 1); b.slab(m.stone, s > 0 ? W : -W - j, s > 0 ? W + j : -W, i * H + 0.006, (i + 1) * H - 0.006, -0.03, 0.04, pick(QUOIN, seed + i * 3 + s), { bev: 0.012 }); }
  }
  b.quad(m.stone, v3(-W, 0, 0), v3(W, 0, 0), v3(W, 0, -T), v3(-W, 0, -T), inside, 1.2);
  if (rise) b.within(frame(v3(0, spring, 0)), () => voussoirs(M, o.w, arch, J, T, seed + 40, o.brick));
  else { b.slab(m.stone, -W - J - 0.06, W + J + 0.06, o.h, o.h + (slit ? 0.14 : 0.24), -0.03, 0.05, pick(QUOIN, seed + 5), { bev: 0.012, under: true }); b.quad(m.stone, v3(-W, o.h, -T), v3(W, o.h, -T), v3(W, o.h, 0), v3(-W, o.h, 0), inside, 1.2, [0, 0], [0.6, 0.6]); }
  if (slit) { fillArch(b, m.glow, o, -T, FULL); return; }
  if (o.kind === 'open') return;
  if (o.kind === 'door') {
    const r = W, n = Math.max(4, Math.round(o.w / 0.24)), z = -T * 0.6;
    plankLeaf(b, m.parts, -r, r, r, spring, n, z, o.color ?? GREEN, seed);
    for (const s of o.w > 1.3 ? [-1, 1] : [-1]) for (const y of [0.4, spring - 0.12]) hinge(b, m.parts, s * r, y, z + 0.06, -s * (o.w > 1.3 ? r * 0.85 : r * 1.6));
    b.blob(m.gold, v3(o.w > 1.3 ? 0.1 : r * 0.65, 1.0, z + 0.09), 0.045, 0.045, 0.03, new THREE.Color(0xe8b545), seed, 1, 0, 7, 4);
    b.slab(m.stone, -W - 0.1, W + 0.1, -0.1, 0.015, -T, 0.16, pick(QUOIN, seed + 9), { bev: 0.02 });
    return;
  }
  b.slab(m.stone, -W - J, W + J, -0.13, 0.006, -0.03, 0.14, pick(QUOIN, seed + 9), { bev: 0.03, under: true });
  const z = -T * 0.62;
  fillArch(b, m.glow, o, z, FULL);
  leads(M, o, z + 0.02);
  if (o.kind !== 'twin') return;
  // Säule mit Kapitell, darüber zwei kleine Bögen und ein Vierpass
  const c = pick(QUOIN, seed + 11), zz = z + 0.13, w2 = o.w / 2, low = spring - w2 * 0.25;
  b.within(frame(v3(0, 0, zz)), () => b.lathe(m.stone, [[0.1, 0], [0.1, 0.06], [0.06, 0.1], [0.055, low - 0.16], [0.075, low - 0.14], [0.11, low - 0.03], [0.11, low]], 12, () => c));
  for (const s of [-1, 1]) b.tube(m.stone, archLine(w2 - 0.03, 'point', 8).map((p) => v3(s * w2 * 0.5 + p.x, low + p.y, zz)), [0.045], c, 6);
  const cy = low + w2 * 0.866 + (o.h - low - w2 * 0.866) * 0.34, r = Math.min(0.17, w2 * 0.33);
  b.tube(m.stone, range(0, TAU, 14).map((q) => v3(Math.cos(q) * r, cy + Math.sin(q) * r, zz)), [0.035], c, 5);
}
export interface WallOptions { mat?: 'rubble' | 'brick' | 'plaster'; tint?: number; /** Mauerfuß ohne dunklen, feuchten Saum. */ dry?: boolean }
/** Mauer in der XY-Ebene mit echten Öffnungen. */
export function wall(M: Mittel, w: number, h: number, gaps: Gap[], seed: number, o: WallOptions = {}) {
  const { b, m } = M, kind = o.mat ?? 'rubble', tile = kind === 'brick' ? BRICK_TILE : RUBBLE_TILE, base = new THREE.Color(o.tint ?? 0xffffff), moss = new THREE.Color(0x9db07a), cut = b.far ? gaps.filter((q) => q.kind === 'open' && q.T) : gaps;
  const step = b.far ? 3 : 1.1, xs = withEdges(range(-w / 2, w / 2, Math.max(1, Math.round(w / step))), cut.flatMap((q) => [q.x - q.w / 2, q.x + q.w / 2])), ys = withEdges(range(0, h, Math.max(b.far ? 1 : 2, Math.round(h / step))), cut.flatMap((q) => [q.y, q.y + q.h]));
  const face = (x: number, y: number) => {
    const n = soft(x * 0.8 + seed * 7 + 20, y * 0.7 + 9, 73), low = o.dry ? 0 : 1 - smoothstep(y, 0, 1.3);
    return { uv: [(x + seed * 0.41) / tile, y / tile] as [number, number], c: base.clone().lerp(moss, low * smoothstep(n, 0.4, 0.8) * 0.55), s: (0.9 + 0.16 * n) * (1 - low * 0.14) * (1 - 0.1 * smoothstep(y, h - 0.5, h)) };
  };
  b.grid(m[kind], xs, ys, (x, y) => ({ p: v3(x, y, 0), ...face(x, y) }), { skip: (x, y) => cut.some((q) => Math.abs(x - q.x) < q.w / 2 && y > q.y && y < q.y + q.h) });
  // Zwickel neben den Bögen schließen
  for (const q of cut) { const rise = archRise(q); if (rise) { const L = archLine(q.w, q.arch === 'point' ? 'point' : 'round', b.far ? 6 : 12), y0 = q.y + q.h - rise, Y = q.y + q.h, n = v3(0, 0, 1); for (let i = 0; i < L.length - 1; i++) { const P = [[q.x + L[i].x, y0 + L[i].y], [q.x + L[i + 1].x, y0 + L[i + 1].y], [q.x + L[i + 1].x, Y], [q.x + L[i].x, Y]]; for (const k of [0, 1, 2, 0, 2, 3]) { const f = face(P[k][0], P[k][1]); b.vertex(m[kind], v3(P[k][0], P[k][1], 0), n, f.uv[0], f.uv[1], f.c, f.s); } } } }
  gaps.forEach((q, i) => b.within(frame(v3(q.x, q.y, 0)), () => gapFrame(M, q, seed * 17 + i * 23, new THREE.Color(kind === 'brick' ? 0xcf8a68 : 0xe6d2a8))));
}

export type Face = 'front' | 'back' | 'left' | 'right';
export interface Box { x0: number; x1: number; z0: number; z1: number }
/** Führt `fn` für eine Hausseite aus; Ursprung unten Mitte, +Z nach außen, `w` = Wandbreite. */
export function onFace(b: AntikBin, q: Box, f: Face, y: number, fn: (w: number) => void, out = 0) {
  const cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, W = q.x1 - q.x0, D = q.z1 - q.z0;
  const [p, ry, w] = f === 'front' ? [v3(cx, y, q.z1 + out), 0, W] as const : f === 'back' ? [v3(cx, y, q.z0 - out), Math.PI, W] as const : f === 'left' ? [v3(q.x0 - out, y, cz), -Math.PI / 2, D] as const : [v3(q.x1 + out, y, cz), Math.PI / 2, D] as const;
  b.within(frame(p, ry), () => fn(w));
}
/** Eckquader, abwechselnd lang und kurz; `sx`/`sz` = Seite, auf der die Ecke liegt, `k` = Maßstab der Steine. */
export function quoins({ b, m }: Mittel, x: number, z: number, sx: number, sz: number, y0: number, y1: number, seed: number, k = 1) {
  const n = b.far ? 1 : Math.round((y1 - y0) / 0.44 / k), H = (y1 - y0) / n, e = 0.035;
  for (let i = 0; i < n; i++) {
    const a = k * (b.far ? 0.4 : i % 2 ? 0.62 : 0.34), c = k * (b.far ? 0.4 : i % 2 ? 0.34 : 0.62), xs = [x + sx * e, x - sx * a].sort((p, q) => p - q), zs = [z + sz * e, z - sz * c].sort((p, q) => p - q);
    b.slab(m.stone, xs[0], xs[1], y0 + i * H + 0.005, y0 + (i + 1) * H - 0.005, zs[0], zs[1], pick(QUOIN, seed + i * 3), { bev: 0.018, low: 0.92 });
  }
}
/** Gesims: Band aus Sandstein, darunter auf Wunsch ein Zahnfries aus Backstein. */
export function cornice({ b, m }: Mittel, w: number, y: number, seed: number, teeth = false, out = 0.12) {
  const n = b.far ? 1 : Math.max(1, Math.round(w / 1.3));
  for (let i = 0; i < n; i++) b.slab(m.stone, lerp(-w / 2, w / 2, i / n) + 0.004, lerp(-w / 2, w / 2, (i + 1) / n) - 0.004, y, y + 0.16, -0.02, out, pick(QUOIN, seed + i), { bev: 0.03, under: true });
  if (!teeth) return;
  if (b.far) { b.slab(m.stone, -w / 2, w / 2, y - 0.2, y, -0.02, 0.05, new THREE.Color(BRICK_TONES[0])); return; }
  const k = Math.round(w / 0.3);
  for (let i = 0; i < k; i++) b.block(m.stone, lerp(-w / 2, w / 2, (i + 0.5) / k), y - 0.11, 0.03, 0.15, 0.22, 0.12, pick(BRICK_TONES, seed + i), 'y', 0);
}

// ── Dächer ──────────────────────────────────────────

export interface TileOptions { mat?: THREE.Material; tones?: number[]; /** Breite und sichtbare Länge eines Ziegels. */ w?: number; e?: number; /** Linker und rechter Rand in Höhe y (Walm, Pyramide). */ edge?: (y: number) => [number, number] }
/** Dachfläche aus einzelnen Biberschwänzen: X entlang der Traufe, Y den Hang hinauf, +Z nach außen. */
export function tiles({ b, m }: Mittel, W: number, L: number, seed: number, o: TileOptions = {}) {
  const mat = o.mat ?? m.tile, tones = o.tones ?? ROOF, edge = o.edge ?? (() => [-W / 2, W / 2] as [number, number]), e0 = (o.e ?? 0.27) * (b.far ? 3.4 : 1), rows = Math.max(2, Math.round(L / e0)), E = L / rows, tw = (o.w ?? 0.3) * (b.far ? 3 : 1), n = v3(0, 0, 1);
  const [l0, r0] = edge(0), [l1, r1] = edge(L);
  if (!b.far) b.quad(m.wood, v3(l0, 0, -0.012), v3(r0, 0, -0.012), v3(r1, L, -0.012), v3(l1, L, -0.012), new THREE.Color(0x5e4430));
  for (let j = 0; j < rows; j++) {
    const y0 = j * E, y1 = Math.min(L, y0 + E * (b.far ? 1 : 1.25)), [a0, c0] = edge(y0), [a1, c1] = edge(y1);
    if (c0 - a0 < 0.03) continue;
    const N = Math.max(1, Math.round((c0 - a0) / tw)) + (b.far ? 0 : 1), cut = (k: number) => clamp((k - (b.far ? 0 : (j % 2) * 0.5)) / (N - (b.far ? 0 : 1)), 0, 1);
    for (let i = 0; i < N; i++) {
      const u = cut(i), v = cut(i + 1), id = seed + j * 61 + i * 7;
      if (v - u < 1e-3) continue;
      const c = pick(tones, id).multiplyScalar(0.93 + 0.14 * soft(u * 9 + seed, j * 0.6 + 5, 91)), xa = lerp(a0, c0, u), xb = lerp(a0, c0, v), xc = lerp(a1, c1, u), xd = lerp(a1, c1, v);
      if (b.far) { b.quad(mat, v3(xa, y0, 0.03), v3(xb, y0, 0.03), v3(xd, y1, 0.02), v3(xc, y1, 0.02), c, 0.8, [hash01(id), 0]); continue; }
      const g = 0.006, z = 0.042 + hash01(id + 1) * 0.012, d = Math.min(0.09, (xb - xa) * 0.3), w = xb - xa, y = y0 - 0.02 + hash01(id + 2) * 0.014, P = [v3(xa + g, y + d, z), v3(xa + w * 0.26, y, z), v3(xb - w * 0.26, y, z), v3(xb - g, y + d, z), v3(xd - g, y1, 0.012), v3(xc + g, y1, 0.012)];
      for (const [p, q, r] of [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]]) for (const k of [p, q, r]) b.vertex(mat, P[k], n, P[k].x * 1.2 + hash01(id), P[k].y * 1.2, c, k > 3 ? 0.66 : 1.02);
      b.quad(mat, P[1].clone().setZ(0), P[2].clone().setZ(0), P[2], P[1], c, 0.8, [0, 0], [0.5, 0.6]);
    }
  }
}
export interface GableRoof { /** Halbe Länge entlang des Firsts (X) und halbe Tiefe (Z). */ L: number; d: number; y: number; rise: number; over?: number; seed: number; tones?: number[]; mat?: THREE.Material; ridge?: boolean; /** Windbretter an diesen Enden (-1, 1). */ boards?: number[]; w?: number; e?: number }
/** Steiles Satteldach, First entlang X. */
export function gableRoof(M: Mittel, o: GableRoof) {
  const { b, m } = M, over = o.over ?? 0.3, slope = Math.atan2(o.rise, o.d), run = Math.hypot(o.d, o.rise) + over;
  for (const s of [-1, 1]) {
    const f = new THREE.Matrix4().makeBasis(v3(s, 0, 0), v3(0, Math.sin(slope), -s * Math.cos(slope)), v3(0, Math.cos(slope), s * Math.sin(slope)));
    f.setPosition(v3(0, o.y - over * Math.sin(slope) + 0.06, s * (o.d + over * Math.cos(slope))));
    b.within(f, () => {
      tiles(M, o.L * 2, run, o.seed + (s > 0 ? 0 : 500), { tones: o.tones, mat: o.mat, w: o.w, e: o.e });
      b.quad(m.wood, v3(o.L, 0, -0.07), v3(-o.L, 0, -0.07), v3(-o.L, run, -0.07), v3(o.L, run, -0.07), shade(OAK, o.seed), 0.9, [0, 0], [0.75, 0.6]);
      b.beam(m.wood, v3(-o.L, 0.02, -0.03), v3(o.L, 0.02, -0.03), 0.08, 0.08, shade(OAK_DARK, o.seed), { bevel: 0 });
      for (const e of o.boards ?? []) b.beam(m.wood, v3(s * e * (o.L + 0.01), -0.04, -0.05), v3(s * e * (o.L + 0.01), run + 0.03, -0.05), 0.07, 0.24, shade(WHITE, o.seed + e, 0.04), { up: v3(0, 0, 1), bevel: 0 });
    });
  }
  if (o.ridge !== false) ridge(M, v3(-o.L, o.y + o.rise + 0.08, 0), v3(o.L, o.y + o.rise + 0.08, 0), o.seed, o.tones, o.mat);
}
/** Halbrunde Firstziegel von p nach q. */
export function ridge({ b, m }: Mittel, p: V, q: V, seed: number, tones = ROOF, mat = m.tile, r = 0.12) {
  const n = Math.max(1, Math.round(p.distanceTo(q) / (b.far ? 1.6 : 0.36))), d = q.clone().sub(p).normalize(), side = v3(0, 1, 0).cross(d).normalize(), up = d.clone().cross(side);
  for (let i = 0; i < n; i++) {
    const c = pick(tones, seed + i * 3);
    b.grid(mat, range(-0.25, Math.PI + 0.25, b.far ? 2 : 6), [0, 1], (a, k) => ({ p: p.clone().lerp(q, (i + k) / n).addScaledVector(side, Math.cos(a) * r * (k ? 0.9 : 1.08)).addScaledVector(up, Math.sin(a) * r * (k ? 0.9 : 1.08) - 0.02), uv: [a * 0.2, k * 0.4 + i], c, s: 0.8 + 0.22 * Math.max(0, Math.sin(a)) }));
  }
}
/** Kegeldach mit ausgestelltem Fuß; Ursprung = Mitte in Traufhöhe. */
export function coneRoof({ b, m }: Mittel, R: number, rise: number, seed: number, tones = ROOF, mat = m.tile) {
  const rows = b.far ? 4 : Math.round(rise / 0.27), prof = (k: number): P2 => [R * (1 - k) + 0.16 * R * Math.pow(1 - Math.min(1, k / 0.3), 2), rise * k];
  b.lathe(m.wood, [[R * 0.6, -0.02], [prof(0)[0] - 0.02, -0.02]], 24, () => shade(OAK_DARK, seed));
  if (!b.far) b.lathe(m.wood, range(0, 1, 6).map((k): P2 => [Math.max(0.001, prof(k)[0] - 0.03), prof(k)[1]]), 24, () => new THREE.Color(0x5e4430));
  for (let j = 0; j < rows; j++) {
    const [r0, y0] = prof(j / rows), [r1, y1] = prof(Math.min(1, (j + (b.far ? 1 : 1.2)) / rows)), n = b.far ? 10 : Math.max(5, Math.round((TAU * r0) / 0.31));
    for (let i = 0; i < n; i++) {
      const a0 = ((i + (j % 2) * 0.5) / n) * TAU, a1 = a0 + TAU / n, am = (a0 + a1) / 2, c = pick(tones, seed + j * 41 + i), l = b.far ? 0 : 0.045, g = b.far ? 0 : 0.012, y = y0 - (b.far ? 0 : 0.02 + hash01(seed + i + j * 9) * 0.02);
      const A = pol(a0 + g, r0 + l, y + l), B = pol(a1 - g, r0 + l, y + l), C = pol(a1 - g, r1 + 0.004, y1), D = pol(a0 + g, r1 + 0.004, y1);
      if (b.far) { b.quad(mat, A, B, C, D, c); continue; }
      const T = pol(am, r0 + l + 0.012, y - 0.03);
      const nn = B.clone().sub(A).cross(D.clone().sub(A)).normalize();
      for (const [q, s] of [[A, 1], [T, 1.03], [B, 1], [A, 1], [B, 1], [C, 0.68], [A, 1], [C, 0.68], [D, 0.68]] as const) b.vertex(mat, q, nn, q.x + i, q.y, c, s);
    }
  }
}
/** Pyramidendach über einem Quadrat der halben Breite `h`; Ursprung = Mitte in Traufhöhe. */
export function pyramidRoof(M: Mittel, h: number, rise: number, seed: number, o: TileOptions = {}) {
  const { b, m } = M, run = Math.hypot(h, rise), slope = Math.atan2(rise, h);
  for (let k = 0; k < 4; k++) b.within(frame(v3(0, 0, 0), (k * Math.PI) / 2), () => {
    b.quad(m.wood, v3(h, -0.02, h), v3(-h, -0.02, h), v3(0, -0.02, 0), v3(0, -0.02, 0), shade(OAK, k), 0.9, [0, 0], [0.7, 0.7]);
    b.within(frame(v3(0, 0, h), 0, slope - Math.PI / 2), () => tiles(M, h * 2, run, seed + k * 300, { ...o, edge: (y) => { const w = h * (1 - y / run); return [-w, w]; } }));
    const c = v3(h, 0.02, h), top = v3(0, rise + 0.04, 0), n = b.far ? 1 : Math.round(run / 0.4);
    for (let i = 0; i < n; i++) b.beam(o.mat ?? m.tile, c.clone().lerp(top, i / n), c.clone().lerp(top, (i + 1) / n + 0.01), 0.17, 0.1, pick(o.tones ?? ROOF, seed + i + k * 9), { bevel: 0.25, ends: i === 0, w1: 0.14 });
  });
}

/** Treppengiebel aus Backstein mit Sandsteinplatten; Ursprung = Mitte in Traufhöhe, Blick nach +Z, `d` = halbe Breite. */
export function steppedGable(M: Mittel, d: number, rise: number, steps: number, seed: number, T = 0.45, niches = true) {
  const { b, m } = M, W = d + 0.22, sw = W / (steps + 0.5), H = (rise + 0.75) / (steps + 1), uv = (x: number, y: number): [number, number] => [x / BRICK_TILE, y / BRICK_TILE], n = v3(0, 0, 1);
  for (let i = 0; i <= steps; i++) {
    // Stufe i: Streifen von der Traufe bis zu ihrer Platte, die mittlere trägt die Spitze
    const x1 = W - i * sw, x0 = i === steps ? -x1 : x1 - sw, top = (i + 1) * H;
    for (const s of i === steps ? [1] : [-1, 1]) {
      const a = s > 0 ? x0 : -x1, c = s > 0 ? x1 : -x0;
      for (const [z, f] of [[0, 1], [-T, -1]] as const) for (const [x, y] of (f > 0 ? [[a, 0], [c, 0], [c, top], [a, 0], [c, top], [a, top]] : [[c, 0], [a, 0], [a, top], [c, 0], [a, top], [c, top]]) as P2[]) b.vertex(m.brick, v3(x, y, z), n.clone().multiplyScalar(f), ...uv(x, y), FULL, 0.96);
      const X = s > 0 ? x1 : -x1, lo = i ? top - H : 0, q = [v3(X, lo, 0), v3(X, lo, -T), v3(X, top, -T), v3(X, top, 0)];
      b.quad(m.brick, ...(s > 0 ? q : [q[1], q[0], q[3], q[2]]) as [V, V, V, V], FULL, BRICK_TILE);
      if (i === steps) { const e = [v3(-X, lo, -T), v3(-X, lo, 0), v3(-X, top, 0), v3(-X, top, -T)]; b.quad(m.brick, e[0], e[1], e[2], e[3], FULL, BRICK_TILE); }
      b.slab(m.stone, a - 0.05, c + 0.05, top, top + 0.11, -T - 0.07, 0.07, pick(QUOIN, seed + i * 3 + s), { bev: 0.03, under: true });
    }
  }
  if (b.far) return;
  // Blendnischen und Rundfenster
  if (niches) for (const x of [-1, 1]) b.within(frame(v3(x * sw * 1.25, H * 0.45, 0.005)), () => { fillArch(b, m.plaster, { x: 0, y: 0, w: 0.5, h: H * 1.1, arch: 'round' }, 0.004, new THREE.Color(PLASTER)); b.within(frame(v3(0, H * 1.1 - 0.25, 0)), () => voussoirs(M, 0.5, 'round', 0.12, 0, seed + x, true)); });
  if (niches) b.within(frame(v3(0, H * 2.7, 0.01)), () => { b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(m.stone, [[0.3, 0], [0.31, 0.06], [0.44, 0.06], [0.45, 0]], 18, (a) => pick(QUOIN, seed + Math.floor(a * 2))); b.lathe(m.glow, [[0.3, 0.012], [0.001, 0.012]], 14, () => FULL); }); });
}

// ── Zinnen und Türme ────────────────────────────────

/** Brüstung mit Zinnen von p nach q (Außenseite rechts der Laufrichtung bei Blick von oben gegen den Uhrzeigersinn); Höhe ab p.y. */
export function battlement({ b, m }: Mittel, p: V, q: V, seed: number, T = 0.34, low = 0.45, high = 1.15) {
  const len = p.distanceTo(q), n = Math.max(1, Math.round((len + 0.4) / 1.08)), pitch = (len + 0.42) / n, d = q.clone().sub(p).normalize(), M = new THREE.Matrix4().makeBasis(d, v3(0, 1, 0), d.clone().cross(v3(0, 1, 0))).setPosition(p.clone().lerp(q, 0.5));
  b.within(M, () => {
    b.slab(m.rubble, -len / 2, len / 2, 0, low, -T / 2, T / 2, FULL, { bev: 0, tile: RUBBLE_TILE });
    for (let i = 0; i < n; i++) {
      const x0 = -len / 2 + i * pitch, x1 = x0 + pitch - 0.42;
      b.slab(m.rubble, x0, x1, low, high, -T / 2, T / 2, shade(0xffffff, seed + i, 0.05), { bev: 0, tile: RUBBLE_TILE });
      b.slab(m.stone, x0 - 0.05, x1 + 0.05, high, high + 0.1, -T / 2 - 0.06, T / 2 + 0.06, pick(QUOIN, seed + i), { bev: 0.04, under: !b.far });
      if (!b.far && i < n - 1) b.slab(m.stone, x1, x1 + 0.42, low, low + 0.06, -T / 2 - 0.03, T / 2 + 0.03, pick(QUOIN, seed + i + 40), { bev: 0.015 });
    }
  });
}
export interface Slit { a: number; y: number; w: number; h: number }
/** Runder Turmschaft aus Bruchstein mit Schießscharten und kleinen Fenstern; Ursprung = Mitte am Boden, `r(y)` = Radius. */
export function drum(M: Mittel, r: (y: number) => number, y0: number, y1: number, slits: Slit[], seed: number) {
  const { b, m } = M, turns = Math.max(1, Math.round((TAU * r((y0 + y1) / 2)) / RUBBLE_TILE)), half = (s: Slit) => s.w / 2 / r(s.y + s.h / 2), moss = new THREE.Color(0x9db07a), cut = b.far ? [] : slits;
  const as = withEdges(range(-Math.PI, Math.PI, b.far ? 12 : 32), cut.flatMap((s) => [s.a - half(s), s.a + half(s)])), ys = withEdges(range(y0, y1, b.far ? 2 : Math.round((y1 - y0) / 0.8)), cut.flatMap((s) => [s.y, s.y + s.h]));
  b.grid(m.rubble, as, ys, (a, y) => { const q = Math.abs(a) > 3.13 ? 0.5 : soft(a * 2.4 + 30 + seed, y * 0.8 + 9, 74), low = 1 - smoothstep(y, y0, y0 + 1.4); return { p: pol(a, r(y), y), uv: [((a + Math.PI) / TAU) * turns, y / RUBBLE_TILE], c: FULL.clone().lerp(moss, y0 < 1 ? low * q * 0.45 : 0), s: (0.9 + 0.14 * q) * (1 - (y0 < 1 ? low * 0.12 : 0)) }; }, { closed: true, skip: (a, y) => cut.some((s) => Math.abs(a - s.a) < half(s) && y > s.y && y < s.y + s.h) });
  for (const [i, s] of slits.entries()) { const R = r(s.y + s.h / 2) * Math.cos(half(s)); b.within(frame(pol(s.a, R, s.y), s.a), () => {
    // Zwickel neben dem Bogen schließen
    const L = archLine(s.w, 'round', 8), y0 = s.h - s.w / 2;
    if (!b.far && s.w >= 0.3) for (let k = 0; k < L.length - 1; k++) b.quad(m.rubble, v3(L[k].x, y0 + L[k].y, 0), v3(L[k + 1].x, y0 + L[k + 1].y, 0), v3(L[k + 1].x, s.h, 0), v3(L[k].x, s.h, 0), FULL, RUBBLE_TILE);
    gapFrame(M, { x: 0, y: 0, w: s.w, h: s.h, kind: s.w < 0.3 ? 'slit' : 'window', arch: 'round', T: 0.3 }, seed + i * 31, new THREE.Color(0xe6d2a8)); }); }
}
/** Kranz aus Kragsteinen unter einem vorspringenden Geschoss; `y` = Unterkante, `r` = Radius der Wand, `out` = Ausladung. */
export function corbelRing({ b, m }: Mittel, r: number, out: number, y: number, h: number, seed: number) {
  const n = b.far ? 0 : Math.round((TAU * r) / 0.52);
  for (let i = 0; i < n; i++) b.within(frame(pol((i / n) * TAU, r, y), (i / n) * TAU), () => { b.slab(m.stone, -0.1, 0.1, h * 0.5, h, -0.05, out, pick(QUOIN, seed + i), { bev: 0, under: true }); b.slab(m.stone, -0.1, 0.1, 0, h * 0.5, -0.05, out * 0.55, pick(QUOIN, seed + i + 50), { bev: 0, under: true }); });
  b.lathe(m.stone, [[r - 0.05, y + (b.far ? 0 : h * 0.86)], [r + out + 0.05, y + h], [r + out + 0.05, y + h + 0.14], [r + out - 0.04, y + h + 0.16]], 30, (a) => pick(QUOIN, seed + Math.floor(a * 2)));
}

// ── Fachwerk ────────────────────────────────────────

/** Feld aus Bleiglas im grünen Rahmen, dazu offene Läden und auf Wunsch ein Blumenkasten; Ursprung = Mitte der Unterkante. */
export function casement({ b, m }: Mittel, w: number, h: number, seed: number, o: { shutters?: boolean; flowers?: number; color?: number; open?: boolean } = {}) {
  const c = shade(o.color ?? GREEN, seed, 0.05), white = shade(WHITE, seed, 0.03), z = -0.09;
  if (b.far) {
    const flat = (x0: number, x1: number, y0: number, y1: number, d: number, t: THREE.Color, mat = m.wood) => b.quad(mat, v3(x0, y0, d), v3(x1, y0, d), v3(x1, y1, d), v3(x0, y1, d), t, 0.9);
    flat(-w / 2 - 0.04, w / 2 + 0.04, -0.04, h + 0.04, 0.05, white); flat(-w / 2 + 0.05, w / 2 - 0.05, 0.05, h - 0.05, 0.065, FULL, m.glow);
    if (o.shutters) for (const s of [-1, 1]) flat(s > 0 ? w / 2 + 0.05 : -w - 0.03, s > 0 ? w + 0.03 : -w / 2 - 0.05, 0, h, 0.07, c);
    if (o.flowers !== undefined) flat(-w / 2 - 0.05, w / 2 + 0.05, -0.24, 0.02, 0.2, shade(o.flowers, seed, 0.1).lerp(new THREE.Color(0x8a6a40), 0.35));
    return;
  }
  if (!o.open) b.quad(m.glow, v3(-w / 2, 0, z), v3(w / 2, 0, z), v3(w / 2, h, z), v3(-w / 2, h, z), FULL);
  if (!b.far) for (const s of [-1, 1]) { const q = [v3(s * w / 2, 0, 0.03), v3(s * w / 2, 0, z), v3(s * w / 2, h, z), v3(s * w / 2, h, 0.03)]; b.quad(m.wood, ...(s < 0 ? q : [q[1], q[0], q[3], q[2]]) as [V, V, V, V], white, 0.9, [0, 0], [0.8, 0.8]); }
  for (const s of [-1, 1]) b.block(m.wood, s * (w / 2), h / 2, 0.03, 0.07, h + 0.07, 0.09, white, 'y', 0);
  for (const y of [0, h]) b.block(m.wood, 0, y, 0.03, w + 0.07, 0.07, 0.09, white, 'x', 0);
  if (o.open) return;
  b.block(m.wood, 0, h / 2, z + 0.03, 0.045, h, 0.04, white, 'y', 0);
  if (!b.far) for (const d of [-1, 1]) for (let k = -3; k < 9; k++) { const s = 0.2, p = range(-w / 2 + 0.03, w / 2 - 0.03, 8).map((x) => v3(x, d * x * 1.4 + k * s, z + 0.015)).filter((q) => q.y > 0.02 && q.y < h - 0.02); if (p.length > 1) b.beam(m.iron, p[0], p[p.length - 1], 0.012, 0.012, new THREE.Color(0x6e6a66), { bevel: 0, ends: false }); }
  if (o.shutters) for (const s of [-1, 1]) b.within(frame(v3(s * (w / 2 + 0.04), 0, 0.075), s * -0.22), () => {
    b.slab(m.wood, s > 0 ? 0 : -w / 2, s > 0 ? w / 2 : 0, 0, h, -0.02, 0.02, c, { bev: 0, tile: 0.9 });
    if (!b.far) for (const y of [0.16, 0.84]) b.block(m.wood, (s * w) / 4, y * h, 0.03, w / 2 - 0.04, 0.07, 0.025, c.clone().multiplyScalar(1.12), 'x', 0);
  });
  if (o.flowers === undefined) return;
  b.block(m.wood, 0, -0.17, 0.17, w + 0.1, 0.18, 0.2, shade(OAK, seed), 'x', 0);
  for (let i = 0; i < (b.far ? 3 : 16); i++) { const x = (hash01(seed + i) - 0.5) * w, r = b.far ? 0.14 : 0.055; b.blob(m.plant, v3(x, -0.04 + hash01(seed + i + 20) * 0.08, 0.17 + (hash01(seed + i + 40) - 0.5) * 0.16), r, r, r, i % 3 ? shade(o.flowers, i, 0.12) : shade(0x6d9a3a, i), i, 1, 0.1, 5, 3); }
}
/** Raum hinter einer Öffnung: Dielenboden, Seiten, Rückwand, Decke, nach hinten dunkler. `z` = Vorderkante, `d` = Tiefe. */
export function chamber({ b, m }: Mittel, x0: number, x1: number, y0: number, y1: number, z: number, d: number, seed: number, o: { mat?: THREE.Material; tint?: number } = {}) {
  const mat = o.mat ?? m.plaster, c = new THREE.Color(o.tint ?? 0xf0dcb4), e = z - d, tile = mat === m.wood ? 0.9 : 2.4, A = v3(x0, y0, z), B = v3(x1, y0, z), C = v3(x1, y0, e), D = v3(x0, y0, e), up = (p: V) => p.clone().setY(y1);
  b.quad(m.wood, A, B, C, D, shade(OAK_LIGHT, seed), 0.9, [0, 0], [1, 0.7]);
  b.quad(m.wood, up(D), up(C), up(B), up(A), shade(OAK, seed + 1), 0.9, [0, 0], [0.55, 0.7]);
  b.quad(mat, D, C, up(C), up(D), c, tile, [0, 0], [0.8, 0.62]);
  b.quad(mat, A, D, up(D), up(A), c, tile, [0, 0], [0.86, 0.72]); b.quad(mat, C, B, up(B), up(C), c, tile, [0, 0], [0.86, 0.72]);
}
export interface TimberWindow { x: number; y: number; w: number; h: number; shutters?: boolean; flowers?: number; /** Nur Loch und Rahmen, dahinter baut der Aufrufer einen Raum (`chamber`). */ open?: boolean }
/** Fachwerkwand: heller Putz, Schwelle, Rähm, Ständer, Riegel und Streben; in jedem Feld ohne Fenster eine Strebe oder ein Andreaskreuz. */
export function timberWall(M: Mittel, w: number, h: number, windows: TimberWindow[], seed: number, o: { field?: number; mid?: number } = {}) {
  const { b, m } = M, wood = (i: number) => shade(BEAM, seed + i, 0.12), mid = o.mid ?? h * 0.42, T = 0.15, z = 0.02, holes = b.far ? [] : windows;
  const xs = withEdges(range(-w / 2, w / 2, Math.max(1, Math.round(w / (b.far ? 4 : 1)))), holes.flatMap((q) => [q.x - q.w / 2, q.x + q.w / 2])), ys = withEdges(range(0, h, b.far ? 1 : 3), holes.flatMap((q) => [q.y, q.y + q.h]));
  b.grid(m.plaster, xs, ys, (x, y) => ({ p: v3(x, y, 0), uv: [(x + seed) / 2.4, y / 2.4], c: new THREE.Color(PLASTER), s: 0.93 + 0.1 * soft(x + seed + 20, y + 9, 75) }), { skip: (x, y) => holes.some((q) => Math.abs(x - q.x) < q.w / 2 && y > q.y && y < q.y + q.h) });
  const bar = (x0: number, y0: number, x1: number, y1: number, i: number, t = T) => wallBar(M, x0, y0, x1, y1, z, t, wood(i));
  bar(-w / 2, 0.09, w / 2, 0.09, 1, 0.2); bar(-w / 2, h - 0.09, w / 2, h - 0.09, 2, 0.2);
  // Ständer an den Ecken, neben den Fenstern und gleichmäßig dazwischen
  const fixed = [-w / 2 + 0.08, ...windows.flatMap((q) => [q.x - q.w / 2 - 0.1, q.x + q.w / 2 + 0.1]), w / 2 - 0.08].sort((p, q) => p - q), posts: number[] = [];
  fixed.forEach((x, i) => { posts.push(x); const nx = fixed[i + 1]; if (nx === undefined || windows.some((q) => q.x > x && q.x < nx)) return; const k = Math.max(1, Math.round((nx - x) / (o.field ?? 1.1))); for (let j = 1; j < k; j++) posts.push(lerp(x, nx, j / k)); });
  posts.sort((p, q) => p - q).forEach((x, i) => {
    bar(x, 0.18, x, h - 0.18, 10 + i);
    const nx = posts[i + 1];
    if (nx === undefined || nx - x < 0.3) return;
    const q = windows.find((e) => e.x > x && e.x < nx), a = x + 0.07, c = nx - 0.07, y = q ? q.y - 0.06 : mid;
    bar(a, y, c, y, 30 + i, 0.13);
    if (q) { if (!b.far && y > 0.6) { bar(a, 0.2, c, y - 0.07, 50 + i, 0.11); bar(a, y - 0.07, c, 0.2, 51 + i, 0.11); } if (h - q.y - q.h > 0.45) bar(a, q.y + q.h + 0.1, c, q.y + q.h + 0.1, 60 + i, 0.12); return; }
    const left = i < posts.length / 2;
    bar(left ? c : a, 0.2, left ? a : c, y - 0.07, 70 + i, 0.12);
    if (!b.far) bar(left ? a : c, y + 0.07, left ? c : a, h - 0.2, 90 + i, 0.12);
  });
  windows.forEach((q, i) => b.within(frame(v3(q.x, q.y, 0)), () => casement(M, q.w, q.h, seed + i * 9, q)));
}
/** Balken in der Wandfläche; von weitem genügt die Vorderseite. */
function wallBar({ b, m }: Mittel, x0: number, y0: number, x1: number, y1: number, z: number, t: number, c: THREE.Color) {
  if (!b.far) { b.beam(m.wood, v3(x0, y0, z), v3(x1, y1, z), t, 0.1, c, { up: v3(0, 0, 1), bevel: 0.08 }); return; }
  const l = Math.hypot(x1 - x0, y1 - y0), nx = (-(y1 - y0) / l) * (t / 2), ny = ((x1 - x0) / l) * (t / 2), q = z + 0.05;
  b.quad(m.wood, v3(x0 - nx, y0 - ny, q), v3(x1 - nx, y1 - ny, q), v3(x1 + nx, y1 + ny, q), v3(x0 + nx, y0 + ny, q), c, 0.9);
}
/** Fachwerkgiebel über einer Wand der halben Breite `d`; Ursprung = Mitte in Traufhöhe. */
export function timberGable(M: Mittel, d: number, rise: number, seed: number, window = true) {
  const { b, m } = M, z = 0.02, c = (i: number) => shade(BEAM, seed + i, 0.12), at = (y: number) => d * (1 - y / rise), bar = (x0: number, y0: number, x1: number, y1: number, i: number, t = 0.14) => wallBar(M, x0, y0, x1, y1, z, t, c(i));
  b.tri(m.plaster, v3(-d, 0, 0), v3(d, 0, 0), v3(0, rise, 0), new THREE.Color(PLASTER), 2.4);
  for (const s of [-1, 1]) bar(s * (d - 0.05), 0, 0, rise - 0.05, 1 + s, 0.18);
  bar(-at(0.1), 0.1, at(0.1), 0.1, 3, 0.18);
  const y1 = rise * 0.36, y2 = rise * 0.68;
  bar(-at(y1), y1, at(y1), y1, 4); bar(-at(y2), y2, at(y2), y2, 5);
  bar(0, y2, 0, rise - 0.1, 6);
  for (const s of [-1, 1]) { bar(s * d * 0.3, 0.15, s * d * 0.3, y2, 8 + s); if (!b.far) { bar(s * d * 0.33, y1 - 0.05, s * at(0.25) * 0.86, 0.16, 11 + s, 0.11); bar(s * d * 0.33, y2 - 0.05, s * at(y1 + 0.1) * 0.9, y1 + 0.06, 14 + s, 0.11); } }
  if (window) b.within(frame(v3(0, y1 + 0.12, 0.05)), () => casement(M, d * 0.4, y2 - y1 - 0.26, seed + 20, {}));
}
/** Balkenköpfe unter einem vorkragenden Geschoss. */
export function joists({ b, m }: Mittel, w: number, y: number, out: number, seed: number) {
  const n = b.far ? 0 : Math.round(w / 0.55);
  for (let i = 0; i <= n && n; i++) b.beam(m.wood, v3(lerp(-w / 2 + 0.1, w / 2 - 0.1, i / n), y, -0.1), v3(lerp(-w / 2 + 0.1, w / 2 - 0.1, i / n), y, out + 0.06), 0.16, 0.18, shade(BEAM, seed + i, 0.14), { bevel: 0.1 });
}

// ── Holzarbeiten und Zeichen ────────────────────────

/** Geländer wie an der Windmühle: grüne Pfosten, weißer Handlauf, zwei Knieleisten; `pts` = Fußpunkte der Pfosten. */
export function railing({ b, m }: Mittel, pts: V[], seed: number, h = 0.98) {
  for (const [i, p] of pts.entries()) {
    if (!b.far || i % 2 === 0) b.beam(m.wood, p, p.clone().add(v3(0, h + 0.02, 0)), 0.085, 0.085, shade(GREEN, seed + i, 0.08), { up: v3(0, 0, 1), bevel: 0 });
    const q = pts[i + 1];
    if (!q) return;
    const up = (y: number) => [p.clone().setY(p.y + y), q.clone().setY(q.y + y)] as const;
    b.beam(m.wood, ...up(h), 0.12, 0.07, shade(WHITE, seed + i, 0.03), { bevel: 0 });
    for (const y of b.far ? [] : [0.36, 0.67]) b.beam(m.wood, ...up(y), 0.035, 0.065, shade(WHITE, seed + i + y * 90, 0.04), { bevel: 0, ends: false });
  }
}
/** Wappenschild mit goldenem Ahnenbaum; Ursprung = Mitte, Blick nach +Z. */
export function treeShield({ b, m }: Mittel, s: number, field: number, seed: number) {
  const n = v3(0, 0, 1), rim: P2[] = [[-0.5, 0.5], [-0.5, 0], [-0.43, -0.28], [-0.25, -0.5], [0, -0.66], [0.25, -0.5], [0.43, -0.28], [0.5, 0], [0.5, 0.5]];
  const face = (k: number, z: number, c: THREE.Color, mat: THREE.Material) => { for (let i = 0; i < rim.length; i++) for (const [x, y] of [[0, 0.05] as P2, rim[i], rim[(i + 1) % rim.length]]) b.vertex(mat, v3(x * s * k, y * s * k, z), n, x, y, c); };
  face(1.12, 0.03, new THREE.Color(0xf0c060), b.far ? m.wood : m.gold); face(1, 0.045, new THREE.Color(field), m.stone);
  const gold = new THREE.Color(0xffd56a), mat = b.far ? m.wood : m.gold;
  b.beam(mat, v3(0, -0.36 * s, 0.06), v3(0, 0.12 * s, 0.06), 0.1 * s, 0.04, gold, { up: n, bevel: 0 });
  for (let i = 0; i < (b.far ? 3 : 15); i++) { const a = i * 2.4, r = 0.23 * Math.sqrt((i + 0.5) / 15) * s * (b.far ? 1.4 : 1); b.blob(mat, v3(Math.cos(a) * r * 1.3, 0.2 * s + Math.sin(a) * r * 0.8, 0.065), 0.075 * s * (b.far ? 1.8 : 1), 0.07 * s * (b.far ? 1.8 : 1), 0.03, shade(0xffd56a, seed + i, 0.1), i, 1, 0, 7, 4); }
  if (!b.far) for (const q of [-1, 1]) b.beam(mat, v3(0, -0.33 * s, 0.06), v3(q * 0.17 * s, -0.42 * s, 0.06), 0.05 * s, 0.03, gold, { up: n, bevel: 0 });
}
/** Eiserner Feuerkorb an der Wand; Ursprung = Wandpunkt, Flamme brennt bei [0, 0.12, 0.42]. */
export function cresset({ b, m }: Mittel) {
  const c = new THREE.Color(IRONWORK).multiplyScalar(0.7);
  b.beam(m.iron, v3(0, -0.4, 0), v3(0, -0.12, 0.42), 0.045, 0.045, c, { bevel: 0 }); b.beam(m.iron, v3(0, -0.12, 0), v3(0, -0.12, 0.42), 0.045, 0.045, c, { bevel: 0 });
  if (b.far) return;
  for (let i = 0; i < 8; i++) { const q = pol((i / 8) * TAU, 1, 0); b.beam(m.iron, v3(q.x * 0.07, -0.12, 0.42 + q.z * 0.07), v3(q.x * 0.17, 0.16, 0.42 + q.z * 0.17), 0.022, 0.022, c, { bevel: 0 }); }
  b.within(frame(v3(0, 0.06, 0.42)), () => b.lathe(m.iron, [[0.14, 0], [0.155, 0.01], [0.15, 0.035], [0.135, 0.03]], 10, () => c));
}
export { SANDSTONE, OAK, OAK_LIGHT, OAK_DARK };
