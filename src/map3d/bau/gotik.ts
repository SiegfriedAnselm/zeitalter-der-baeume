// Gotische Bauteile (zuerst für die Kathedrale der Epoche 5 gebaut, gedacht auch für Kloster und Sanktum): Quaderwände mit Spitzbogenfenstern,
// Maßwerk und Buntglas, Rosetten, Fialen mit Krabben und Kreuzblumen, Strebepfeiler und Strebebögen, Portale mit Figuren und Wimperg,
// durchbrochene Turmhelme, Wasserspeier und Dächer aus glasierten Ziegeln im Rautenmuster (Vorbild: Stephansdom, Beaune).
// Lage der Wände wie in `mittelalter.ts`: Ursprung unten in der Mitte, Blick nach +Z. Texturen entstehen im Code.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { ASHLAR_TILE, type AntikBin, type P2 } from './antike';
import type { Antik } from './antikhof';
import { hash01, type BauKit } from './kit';
import { archLine } from './mittelalter';
import { frame, pick, pol, range, shade, soft, TAU, v3, withEdges, type V } from './teile';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Farben ──────────────────────────────────────────
/** Heller Kalkstein für Gewände, Fialen und Figuren. */
export const LIME = [0xf8ebd0, 0xf2e2c3, 0xfcf2dd, 0xeddab7];
const WALL = new THREE.Color(0xfff0d6);
/** Glasierte Ziegel: Grund, Gold, Creme, Rot. */
export const GLAZE = { base: 0x4f8f8c, deep: 0x3f7a7c, gold: 0xf0bf4e, cream: 0xfaf0d6, red: 0xc9543a };
export const LEAD = 0xa9bcc2;
export const GILT = 0xffcf62;
const FULL = new THREE.Color(0xffffff);

// ── Buntglas ────────────────────────────────────────

/** Felder im Bild: vier hohe Fenster (0–3), Rosette, kleine Rosette. Angaben in Bildanteilen, V von unten. */
const CELL = { rose: [0, 0, 0.44, 0.44], star: [0.45, 0, 0.27, 0.27], lancet: (k: number) => [(k % 4) * 0.25, 0.45, 0.25, 0.55] } as const;
let glassTex: THREE.Texture | null | undefined;
/** Buntglasfenster, gezeichnet: Medaillons, Perlborten und Rauten in Blau, Rubin, Gold und Grün, dazwischen dunkle Bleiruten. */
function glassTexture(): THREE.Texture | null {
  if (glassTex !== undefined || typeof document === 'undefined') return glassTex ?? null;
  const S = 1024, c = document.createElement('canvas'), x = (c.width = c.height = S, c.getContext('2d')!);
  const BLUE = ['#2b5fd0', '#3a78e6', '#2350b4', '#4f93ee'], RUBY = ['#d8323c', '#c0242e', '#ea5048'], GOLDS = ['#ffd050', '#ffb834', '#ffe487'], GREEN = ['#3fae62', '#62c878'], WHITE = ['#fff4d8', '#ffe9c0'], VIOLET = ['#8a4fd0', '#a56be0'];
  let s = 1;
  const any = (l: string[]) => l[Math.floor(hash01(s++) * l.length)];
  x.lineJoin = 'round'; x.strokeStyle = '#1c1820';
  const shape = (pts: P2[], fill: string, lead = 3) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fillStyle = fill; x.fill(); x.lineWidth = lead; x.stroke(); };
  const disc = (cx: number, cy: number, r: number, fill: string, lead = 3) => { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fillStyle = fill; x.fill(); if (lead) { x.lineWidth = lead; x.stroke(); } };
  const wedge = (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, fill: string, lead = 3) => { x.beginPath(); x.arc(cx, cy, r1, a0, a1); x.arc(cx, cy, r0, a1, a0, true); x.closePath(); x.fillStyle = fill; x.fill(); x.lineWidth = lead; x.stroke(); };
  x.fillStyle = '#1c1820'; x.fillRect(0, 0, S, S);
  // Hohe Fenster
  for (let k = 0; k < 4; k++) {
    const X = k * 256, W = 256, H = 0.55 * S, field = [BLUE, RUBY, BLUE, GREEN][k], med = [RUBY, BLUE, GOLDS, VIOLET][k], q = 32;
    for (let j = 0; j * q < H; j++) for (let i = -1; i <= W / q; i++) { const cx = X + i * q + (j % 2 ? q / 2 : 0) + q / 2, cy = j * q; x.save(); x.beginPath(); x.rect(X, 0, W, H); x.clip(); shape([[cx, cy - q], [cx + q / 2, cy], [cx, cy + q], [cx - q / 2, cy]], (i + j) % 5 === 0 ? any(WHITE) : any(field), 2.5); x.restore(); }
    for (let j = 0; j < 4; j++) {
      const cx = X + W / 2, cy = 80 + j * 136, r = 60;
      for (let i = 0; i < 4; i++) disc(cx + Math.cos(i * TAU / 4) * 34, cy + Math.sin(i * TAU / 4) * 34, 40, any(GOLDS), 4);
      disc(cx, cy, r - 6, any(med), 4);
      // Gestalt im Medaillon: Gewand, Mantel, Kopf mit Schein
      const robe = any(j % 2 ? GREEN : WHITE), cloak = any([RUBY, GOLDS, GREEN, WHITE][(k + j) % 4]);
      shape([[cx - 22, cy + 44], [cx - 12, cy - 8], [cx + 12, cy - 8], [cx + 22, cy + 44]], robe, 2.5); shape([[cx - 24, cy + 40], [cx - 14, cy - 8], [cx, cy - 8], [cx - 6, cy + 42]], cloak, 2.5);
      disc(cx, cy - 22, 17, any(GOLDS), 2.5); disc(cx, cy - 20, 9, '#ffdcb0', 2);
    }
    // Perlborte
    for (const e of [0, 1]) for (let j = 0; j * 20 < H; j++) { const bx = X + (e ? W - 16 : 0); shape([[bx, j * 20], [bx + 16, j * 20], [bx + 16, j * 20 + 20], [bx, j * 20 + 20]], j % 2 ? any(RUBY) : any(GOLDS), 2.5); }
  }
  // Rosetten: Kreis um Kreis, außen Blau, innen Gold
  const wheel = (cx: number, cy: number, R: number, n: number) => {
    for (let i = 0; i < n * 2; i++) wedge(cx, cy, R * 0.8, R, (i / n / 2) * TAU, ((i + 1) / n / 2) * TAU, i % 2 ? any(RUBY) : any(BLUE), 4);
    for (let i = 0; i < n * 2; i++) { wedge(cx, cy, R * 0.56, R * 0.8, (i / n / 2) * TAU, ((i + 1) / n / 2) * TAU, i % 2 ? any(BLUE) : any(VIOLET), 3); wedge(cx, cy, R * 0.32, R * 0.56, (i / n / 2) * TAU, ((i + 1) / n / 2) * TAU, i % 2 ? any(RUBY) : any(BLUE), 3); }
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; disc(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9, R * 0.07, any(GOLDS), 3); disc(cx + Math.cos(a) * R * 0.66, cy + Math.sin(a) * R * 0.66, R * 0.085, any(GOLDS), 3); disc(cx + Math.cos(a) * R * 0.44, cy + Math.sin(a) * R * 0.44, R * 0.06, any(WHITE), 3); }
    disc(cx, cy, R * 0.32, any(BLUE), 4); for (let i = 0; i < 6; i++) disc(cx + Math.cos((i / 6) * TAU) * R * 0.2, cy + Math.sin((i / 6) * TAU) * R * 0.2, R * 0.09, any(GOLDS), 3); disc(cx, cy, R * 0.12, any(RUBY), 3);
  };
  wheel(0.22 * S, S - 0.22 * S, 0.22 * S, 12); wheel(0.585 * S, S - 0.135 * S, 0.135 * S, 8);
  glassTex = new THREE.CanvasTexture(c); glassTex.colorSpace = THREE.SRGBColorSpace; glassTex.anisotropy = 8;
  return glassTex;
}
export { glassTexture, CELL as GLASS_CELL };

// ── Material ────────────────────────────────────────
export interface GotikMaterials {
  ashlar: THREE.Material; stone: THREE.Material; glaze: THREE.Material; glass: THREE.Material; /** Fenster von innen gesehen: Tageslicht scheint herein. */ glassIn: THREE.Material;
  inner: THREE.Material; innerGold: THREE.Material; lead: THREE.Material; gold: THREE.Material; wood: THREE.Material; bronze: THREE.Material;
}
export interface Gotik { b: AntikBin; m: GotikMaterials }
const cache = new WeakMap<BauKit, Pick<GotikMaterials, 'glaze' | 'glass' | 'glassIn' | 'lead'>>(), innerCache = new WeakMap<BauKit, THREE.Material>();
export function gotik(kit: BauKit, a: Antik, day?: DaylightState): Gotik {
  let own = cache.get(kit);
  if (!own) {
    const glow = day?.nightGlow ?? 0, map = glassTexture(), pane = (k: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, color: new THREE.Color(1, 1, 1).multiplyScalar(lerp(1, 0.3, glow)), emissiveMap: map, emissive: 0xffffff, emissiveIntensity: k, vertexColors: true, roughness: 0.28, metalness: 0, envMapIntensity: 0.9, ...o });
    cache.set(kit, (own = {
      glaze: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, envMapIntensity: 0.8 }),
      glass: pane(lerp(0.22, 0.95, glow)), glassIn: pane(lerp(1.1, 0.35, glow)),
      lead: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.25, envMapIntensity: 0.9 }),
    }));
  }
  const far = a.b.far;
  let inner = far ? a.m.marble : innerCache.get(kit);
  if (!inner) {
    // Kerzenlicht im Innenraum: unten warm, zum Gewölbe hin dunkler
    const base = a.m.inner as THREE.MeshStandardMaterial, lit = new THREE.MeshStandardMaterial({ map: base.map, normalMap: base.normalMap, normalScale: new THREE.Vector2(0.4, 0.4), vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.75, emissive: 0xffb468, emissiveMap: base.map, emissiveIntensity: 0.14 + (day?.nightGlow ?? 0) * 0.36 });
    lit.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vUp = position.y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb * mix(1.0, 0.3, smoothstep(1.5, 11.0, vUp));');
    };
    lit.customProgramCacheKey = () => 'kathedrale-innen';
    innerCache.set(kit, (inner = lit));
  }
  return { b: a.b, m: { ...own, ashlar: a.m.ashlar, stone: a.m.marble, inner, innerGold: far ? own.glaze : a.m.innerGold, lead: far ? own.glaze : own.lead, gold: far ? own.glaze : a.m.gold, wood: far ? a.m.marble : a.m.wood, bronze: far ? a.m.marble : a.m.bronze } };
}
export const lime = (seed: number) => pick(LIME, seed);

// ── Flächen ─────────────────────────────────────────

/** Umriss einer Spitzbogenöffnung: links unten, Kämpfer, Bogen, rechts unten. */
export function ogive(w: number, h: number, n = 8): P2[] {
  const y = h - w * 0.866;
  return [[-w / 2, 0], ...archLine(w, 'point', n).map((p): P2 => [p.x, y + p.y]), [w / 2, 0]];
}
/** Scheibe zwischen zwei Linienzügen (gleiche Anzahl Punkte, von links nach rechts), `T` dick nach hinten. */
export function plate({ b, m }: Gotik, lo: P2[], hi: P2[], T: number, c: THREE.Color, o: { mat?: THREE.Material; tile?: number; top?: boolean; bottom?: boolean; back?: boolean } = {}) {
  const mat = o.mat ?? m.stone, t = o.tile ?? 1.6;
  const put = (p: P2, z: number, f: number) => b.vertex(mat, v3(p[0], p[1], z), v3(0, 0, f), p[0] / t, p[1] / t, c, 1);
  for (let i = 0; i < lo.length - 1; i++) {
    const A = lo[i], B = lo[i + 1], C = hi[i + 1], D = hi[i];
    if (B[0] - A[0] > 1e-5) { for (const p of [A, B, C, A, C, D]) put(p, 0, 1); if (o.back !== false) for (const p of [B, A, D, B, D, C]) put(p, -T, -1); }
    const at = (p: P2, z: number) => v3(p[0], p[1], z);
    if (o.top !== false) b.quad(mat, at(D, 0), at(C, 0), at(C, -T), at(D, -T), c, t);
    if (o.bottom !== false) b.quad(mat, at(A, -T), at(B, -T), at(B, 0), at(A, 0), c, t, [0, 0], [0.8, 0.8]);
  }
}
/** Glas in einer Spitzbogenöffnung; `k` = welches der vier Fensterbilder. */
export function pane({ b, m }: Gotik, w: number, h: number, z: number, k: number, mat = m.glass) {
  const [u0, v0, du, dv] = CELL.lancet(k), L = ogive(w, h, b.far ? 4 : 8), n = v3(0, 0, 1);
  const put = (x: number, y: number) => b.vertex(mat, v3(x, y, z), n, u0 + (x / w + 0.5) * du, v0 + (y / h) * dv, FULL);
  for (let i = 1; i < L.length - 2; i++) { const P = L[i], Q = L[i + 1]; put(P[0], 0); put(Q[0], 0); put(Q[0], Q[1]); put(P[0], 0); put(Q[0], Q[1]); put(P[0], P[1]); }
}
/** Glasscheibe einer Rosette. */
export function roseGlass({ b, m }: Gotik, r: number, z: number, cell: readonly number[], n = 28, mat = m.glass) {
  const [u0, v0, du, dv] = cell, nn = v3(0, 0, 1), N = b.far ? 12 : n;
  for (let i = 0; i < N; i++) for (const [q, k] of [[0, 0], [i, 1], [i + 1, 1]]) { const a = (q / N) * TAU, x = Math.cos(a) * k, y = Math.sin(a) * k; b.vertex(mat, v3(x * r, y * r, z), nn, u0 + (x + 1) * 0.5 * du, v0 + (y + 1) * 0.5 * dv, FULL); }
}
/** Runder Stab entlang eines ebenen Linienzugs. */
export const rib = ({ b, m }: Gotik, pts: P2[], z: number, r: number, c: THREE.Color, seg = 5, mat = m.stone) => b.tube(mat, pts.map(([x, y]) => v3(x, y, z)), [r], c, seg);
const ring = (r: number, n: number, cx = 0, cy = 0): P2[] => range(0, TAU, n).map((a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r]);

// ── Wände und Fenster ───────────────────────────────

export interface Light { x: number; y: number; w: number; h: number; /** Zahl der Bahnen (1–3). */ lights?: 1 | 2 | 3; /** Welches Fensterbild. */ k?: number; /** Ohne Glas: Schallöffnung, Durchgang. */ open?: boolean; /** Rechteckig, ohne Rahmen (Portale bringen ihren mit). */ square?: boolean; T?: number }
/** Quaderwand mit echten Spitzbogenöffnungen; `back` = Rückseite in dieser Tiefe (offene Glockenstube). */
export function gothicWall(G: Gotik, w: number, h: number, gaps: Light[], seed: number, o: { back?: number; foot?: boolean; tint?: THREE.Color; base?: number } = {}) {
  const { b, m } = G, y0 = o.base ?? 0, cut = b.far ? gaps.filter((q) => q.square || o.back !== undefined) : gaps, step = b.far ? 4 : 1.3, tint = o.tint ?? WALL, moss = new THREE.Color(0xa9b487);
  const xs = withEdges(range(-w / 2, w / 2, Math.max(1, Math.round(w / step))), cut.flatMap((q) => [q.x - q.w / 2, q.x + q.w / 2])), ys = withEdges(range(0, h, Math.max(1, Math.round(h / step))), cut.flatMap((q) => [q.y, q.y + q.h]));
  // Leichte Verwitterung: Regenspuren unter dem Gesims, Moos am Fuß
  const look = (x: number, y: number) => { const n = soft(x * 1.1 + seed * 5 + 20, y * 0.25 + 9, 77), f = o.foot ? 1 - smoothstep(y, 0, 1.4) : 0; return { uv: [(x + Math.round(seed * 7.3) * 0.43) / ASHLAR_TILE, (y + y0) / ASHLAR_TILE] as P2, c: tint.clone().lerp(moss, f * n * 0.6), s: 0.97 + 0.08 * n - 0.12 * smoothstep(y, h - 1.4, h) * smoothstep(n, 0.35, 0.8) - f * 0.06 }; };
  const skip = (x: number, y: number) => cut.some((q) => Math.abs(x - q.x) < q.w / 2 && y > q.y && y < q.y + q.h);
  b.grid(m.ashlar, xs, ys, (x, y) => ({ p: v3(x, y, 0), ...look(x, y) }), { skip });
  if (o.back !== undefined) b.grid(m.ashlar, xs, ys, (x, y) => ({ p: v3(x, y, -o.back!), ...look(x, y), s: 0.72 }), { skip, flip: true });
  for (const [i, q] of gaps.entries()) {
    if (cut.includes(q) && !q.square) {
      // Zwickel neben dem Bogen schließen
      const L = ogive(q.w, q.h, b.far ? 4 : 8).slice(1, -1), Y = q.y + q.h;
      for (const [z, f] of o.back !== undefined ? [[0, 1], [-o.back, -1]] : [[0, 1]]) for (let j = 0; j < L.length - 1; j++) { const P: P2[] = [[q.x + L[j][0], q.y + L[j][1]], [q.x + L[j + 1][0], q.y + L[j + 1][1]], [q.x + L[j + 1][0], Y], [q.x + L[j][0], Y]]; for (const e of f > 0 ? [0, 1, 2, 0, 2, 3] : [1, 0, 3, 1, 3, 2]) { const l = look(...P[e]); b.vertex(m.ashlar, v3(P[e][0], P[e][1], z), v3(0, 0, f), l.uv[0], l.uv[1], l.c, l.s); } }
    }
    if (!q.square) b.within(frame(v3(q.x, q.y, 0)), () => lancet(G, { ...q, T: q.T ?? o.back }, seed * 13 + i * 7));
  }
}
/** Spitzbogenfenster in einer Öffnung: Laibung, Rundstab, Überfangbogen, Sohlbank, Maßwerk und Buntglas. */
export function lancet(G: Gotik, q: Light, seed: number) {
  const { b, m } = G, { w, h } = q, T = q.T ?? 0.34, k = q.k ?? seed % 4, c = lime(seed), L = ogive(w, h, b.far ? 4 : 8), n = q.lights ?? (w > 0.95 ? 2 : 1), S = h - w * 0.866;
  if (b.far) {
    if (q.open) { for (let i = 1; i < L.length - 2; i++) b.quad(m.stone, v3(L[i][0], L[i][1], 0.05), v3(L[i + 1][0], L[i + 1][1], 0.05), v3(L[i + 1][0] * 1.2, L[i + 1][1] + w * 0.12, 0.05), v3(L[i][0] * 1.2, L[i][1] + w * 0.12, 0.05), c); if (n > 1) b.block(m.stone, 0, S / 2 + w * 0.3, -0.12, 0.12, S + w * 0.6, 0.12, c); return; }
    const O = ogive(w + 0.26, h + 0.2, 4); for (let i = 1; i < O.length - 2; i++) b.quad(m.stone, v3(O[i][0], -0.1, 0.03), v3(O[i + 1][0], -0.1, 0.03), v3(O[i + 1][0], O[i + 1][1], 0.03), v3(O[i][0], O[i][1], 0.03), c);
    pane(G, w, h, 0.05, k); if (n > 1) b.quad(m.stone, v3(-0.05, 0, 0.07), v3(0.05, 0, 0.07), v3(0.05, S + w * 0.45, 0.07), v3(-0.05, S + w * 0.45, 0.07), c);
    return;
  }
  // Laibung, außen leicht abgeschrägt
  for (let i = 0; i < L.length - 1; i++) { const P = L[i], Q = L[i + 1], e = 0.9; b.quad(m.stone, v3(P[0], P[1], 0), v3(P[0] * e, P[1], -T), v3(Q[0] * e, Q[1], -T), v3(Q[0], Q[1], 0), c, 1.4, [i * 0.3, 0], [0.84, 0.78]); }
  b.quad(m.stone, v3(-w / 2, 0, 0), v3(w / 2, 0, 0), v3(w / 2, 0.07, -T), v3(-w / 2, 0.07, -T), c, 1.4);
  rib(G, L, 0.0, w * 0.045 + 0.012, lime(seed + 1), 4);
  // Überfangbogen auf kleinen Konsolen
  const hood = ogive(w + 0.24, h + 0.17, 8).slice(1, -1); rib(G, hood, 0.05, 0.045, lime(seed + 2), 4);
  for (const s of [-1, 1]) b.block(m.stone, s * (w / 2 + 0.12), hood[0][1] - 0.04, 0.05, 0.13, 0.12, 0.13, lime(seed + 3), 'y', 0);
  b.slab(m.stone, -w / 2 - 0.14, w / 2 + 0.14, -0.15, 0, -0.03, 0.12, lime(seed + 4), { bev: 0.04, under: true });
  const z = -T * 0.62;
  if (!q.open) pane(G, w, h, z - 0.03, k);
  if (n === 1) { if (!q.open) for (const y of [0.35, 0.66]) b.block(m.lead, 0, y * h, z - 0.01, w * 0.92, 0.025, 0.02, new THREE.Color(0x77777c), 'x', 0); return; }
  // Maßwerk: Bahnen mit eigenen Spitzbögen, darüber Kreise mit Vierpass
  const lw = w / n, low = S - lw * 0.15, r = 0.026 + w * 0.014;
  for (let i = 1; i < n; i++) b.beam(m.stone, v3(-w / 2 + i * lw, 0, z), v3(-w / 2 + i * lw, low, z), r * 2, r * 2.4, c, { bevel: 0, ends: false });
  for (let i = 0; i < n; i++) rib(G, archLine(lw, 'point', 4).map((p): P2 => [-w / 2 + (i + 0.5) * lw + p.x, low + p.y]), z, r, c, 4);
  const cy = low + lw * 0.866 + (h - low - lw * 0.866) * 0.36, R = n === 3 ? w * 0.24 : w * 0.21;
  const O = n === 3 ? cy - w * 0.05 : cy; rib(G, ring(R, 9, 0, O), z, r, c, 4);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + TAU / 8; b.beam(m.stone, v3(Math.cos(a) * R, O + Math.sin(a) * R, z), v3(Math.cos(a) * R * 0.45, O + Math.sin(a) * R * 0.45, z), r * 1.5, r * 1.5, c, { w1: r * 0.8, h1: r * 0.8, bevel: 0 }); }
  if (!q.open) for (const y of [0.24, 0.48, 0.72]) if (y * h < low) b.block(m.lead, 0, y * h, z - 0.015, w * 0.92, 0.024, 0.02, new THREE.Color(0x77777c), 'x', 0);
}

/** Radfenster mit Speichen, Bogenkranz und Kreisen; Ursprung = Mitte, Blick nach +Z. */
export function rose(G: Gotik, R: number, n: number, seed: number, big = true) {
  const { b, m } = G, c = lime(seed);
  roseGlass(G, R, 0.03, big ? CELL.rose : CELL.star, n * 2);
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.stone, b.far ? [[R, 0], [R, 0.14], [R * 1.16, 0.14], [R * 1.18, 0]] : [[R * 0.98, 0.02], [R, 0.1], [R * 1.04, 0.1], [R * 1.05, 0.2], [R * 1.1, 0.22], [R * 1.14, 0.18], [R * 1.17, 0.12], [R * 1.2, 0]], b.far ? 48 : n * 3, () => c));
  const z = 0.08, t = R * 0.024 + 0.008, at = (a: number, r: number) => v3(Math.cos(a) * r, Math.sin(a) * r, z);
  if (b.far) { for (let i = 0; i < n; i += 2) { const a = ((i + 0.5) / n) * TAU; b.beam(m.stone, at(a, R * 0.3), at(a, R), t * 3, 0.03, c, { up: v3(0, 0, 1), ends: false }); } return; }
  rib(G, ring(R * 0.3, n), z, t * 1.3, c, 5); rib(G, ring(R * 0.1, 8), z, t, c, 4);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.beam(m.stone, at(a, R * 0.1), at(a, R * 0.3), t * 1.4, t * 1.4, c, { bevel: 0, ends: false, up: v3(0, 0, 1) }); }
  const w = 2 * R * 0.72 * Math.tan(Math.PI / n);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, h = a + Math.PI / n;
    b.beam(m.stone, at(a, R * 0.3), at(a, R * 0.72), t * 2, t * 2, c, { bevel: 0, ends: false, up: v3(0, 0, 1) });
    // Spitzbogen zwischen zwei Speichen, im Zwickel ein Kreis
    b.within(frame(at(h, R * 0.7).setZ(0), 0, 0, h - Math.PI / 2), () => { rib(G, archLine(w, 'point', 6).map((p): P2 => [p.x, p.y * 0.62]), z, t, c, 4); });
    b.within(frame(at(a, R * 0.875).setZ(0)), () => rib(G, ring(R * 0.1, 8), z, t * 0.9, c, 4));
  }
  rib(G, ring(R * 0.985, n * 2), z, t * 1.4, c, 4);
}

// ── Schmuck ─────────────────────────────────────────

/** Kreuzblume: vier Blätter unter einer Knospe. */
export function finial({ b, m }: Gotik, at: V, s: number, seed: number, mat = m.stone, c = lime(seed)) {
  b.within(frame(at), () => {
    if (b.far) { b.block(mat, 0, s * 0.4, 0, s * 0.5, s * 0.8, s * 0.5, c); return; }
    b.beam(mat, v3(0, -s * 0.2, 0), v3(0, s * 0.8, 0), s * 0.16, s * 0.16, c, { bevel: 0, ends: false });
    for (let i = 0; i < 4; i++) { const d = pol((i / 4) * TAU, 1, 0); b.beam(mat, d.clone().multiplyScalar(s * 0.05).setY(s * 0.26), d.clone().multiplyScalar(s * 0.42).setY(s * 0.42), s * 0.2, s * 0.14, c, { bevel: 0, w1: s * 0.3, h1: s * 0.2 }); }
    b.blob(mat, v3(0, s * 0.82, 0), s * 0.17, s * 0.2, s * 0.17, c, seed, 1, 0, 6, 3);
  });
}
/** Krabben: kleine Blattknospen an einer schrägen Kante von p nach q; `out` = Richtung nach außen. */
export function crockets({ b, m }: Gotik, p: V, q: V, out: V, n: number, s: number, seed: number, mat = m.stone) {
  if (b.far) return;
  for (let i = 0; i < n; i++) { const e = p.clone().lerp(q, (i + 0.55) / n), k = s * lerp(1, 0.6, i / n); b.beam(mat, e.clone().addScaledVector(out, -k * 0.2), e.clone().addScaledVector(out, k).add(v3(0, k * 0.75, 0)), k * 0.5, k * 0.5, lime(seed + i), { bevel: 0, w1: k * 0.85, h1: k * 0.6 }); }
}
/** Fiale: vierkantiger Schaft mit kleinen Giebeln, darauf eine steile Spitze mit Krabben und Kreuzblume. Ursprung = Mitte unten, `w` = Breite, `h` = Gesamthöhe. */
export function pinnacle(G: Gotik, at: V, w: number, h: number, seed: number, ry = 0) {
  const { b, m } = G, body = h * 0.38, top = h * 0.93, r = w / 2, c = lime(seed);
  b.within(frame(at, ry), () => {
    b.slab(m.stone, -r, r, 0, body, -r, r, c, { bev: 0 });
    for (let k = 0; k < 4; k++) b.within(frame(v3(0, 0, 0), (k * Math.PI) / 2), () => {
      if (!b.far) {
        // Blendnische und Giebelchen
        b.quad(m.stone, v3(-r * 0.55, body * 0.12, r + 0.004), v3(r * 0.55, body * 0.12, r + 0.004), v3(r * 0.55, body * 0.72, r + 0.004), v3(-r * 0.55, body * 0.72, r + 0.004), c, 1.6, [0, 0], [0.72, 0.72]);
        plate(G, [[-r * 1.12, 0], [0, 0], [r * 1.12, 0]].map(([x, y]): P2 => [x, y + body * 0.8]), [[-r * 1.12, body * 0.8 + 0.01], [0, body * 0.8 + w * 0.95], [r * 1.12, body * 0.8 + 0.01]], w * 0.3, lime(seed + k), { bottom: false, back: false });
      } 
      b.tri(m.stone, v3(-r * 0.86, body, r * 0.86), v3(r * 0.86, body, r * 0.86), v3(0, top, 0), c, 1.6);
      crockets(G, v3(r * 0.86, body, r * 0.86), v3(0, top, 0), v3(0.7071, 0, 0.7071), Math.max(2, Math.round((top - body) / 0.55)), Math.min(0.14, w * 0.24), seed + k * 9);
    });
    finial(G, v3(0, top - w * 0.12, 0), Math.max(0.16, w * 0.55), seed);
  });
}
/** Gesims: durchlaufendes Profil auf einer Wand. */
export function band({ b, m }: Gotik, w: number, y: number, seed: number, out = 0.13, h = 0.17) {
  const n = b.far ? 1 : Math.max(1, Math.round(w / 1.5));
  for (let i = 0; i < n; i++) b.slab(m.stone, lerp(-w / 2, w / 2, i / n), lerp(-w / 2, w / 2, (i + 1) / n), y, y + h, -0.02, out, lime(seed + i), { bev: 0.05, under: true, low: 0.8 });
}
/** Durchbrochene Brüstung von p nach q: Pfosten mit kleinen Spitzbögen und Deckplatte. */
export function parapet({ b, m }: Gotik, p: V, q: V, h: number, seed: number) {
  const len = p.distanceTo(q), n = Math.max(1, Math.round(len / 0.42)), d = q.clone().sub(p).normalize(), side = d.clone().cross(v3(0, 1, 0));
  b.within(new THREE.Matrix4().makeBasis(d, v3(0, 1, 0), side).setPosition(p.clone().lerp(q, 0.5)), () => {
    b.slab(m.stone, -len / 2, len / 2, h - 0.11, h, -0.1, 0.1, lime(seed), { bev: 0.03, under: true }); b.slab(m.stone, -len / 2, len / 2, 0, 0.09, -0.08, 0.08, lime(seed + 1), { bev: 0 });
    if (b.far) { b.quad(m.stone, v3(-len / 2, 0, 0), v3(len / 2, 0, 0), v3(len / 2, h, 0), v3(-len / 2, h, 0), lime(seed + 2), 1.6, [0, 0], [0.8, 0.8]); return; }
    for (let i = 0; i <= n; i++) { const x = lerp(-len / 2, len / 2, i / n); b.beam(m.stone, v3(x, 0.08, 0), v3(x, h - 0.1, 0), 0.06, 0.08, lime(seed + i), { bevel: 0, ends: false }); if (i < n) { const w = len / n; for (const s of [-1, 1]) b.tri(m.stone, ...(s < 0 ? [v3(x, h - 0.1 - w * 0.6, 0.02), v3(x + w * 0.45, h - 0.1, 0.02), v3(x, h - 0.1, 0.02)] : [v3(x + w, h - 0.1 - w * 0.6, 0.02), v3(x + w, h - 0.1, 0.02), v3(x + w * 0.55, h - 0.1, 0.02)]) as [V, V, V], lime(seed + i)); } }
  });

}
/** Wasserspeier: Hals und Kopf eines Fabeltiers, streckt sich aus der Wand nach +Z. */
export function gargoyle({ b, m }: Gotik, local: THREE.Matrix4, s: number, seed: number) {
  const c = lime(seed).multiplyScalar(0.93);
  b.within(local, () => {
    if (b.far) { b.beam(m.stone, v3(0, 0, 0), v3(0, s * 0.18, s), s * 0.22, s * 0.22, c); return; }
    b.tube(m.stone, [v3(0, -s * 0.12, -0.05), v3(0, 0, s * 0.3), v3(0, s * 0.08, s * 0.62), v3(0, s * 0.18, s * 0.86)], [s * 0.17, s * 0.15, s * 0.1, s * 0.09], c, 6);
    b.blob(m.stone, v3(0, s * 0.22, s * 0.92), s * 0.13, s * 0.12, s * 0.16, c, seed, 1, 0, 7, 4); b.blob(m.stone, v3(0, s * 0.15, s * 1.08), s * 0.07, s * 0.05, s * 0.1, c, seed, 1, 0, 6, 3);
    for (const e of [-1, 1]) { b.beam(m.stone, v3(e * s * 0.07, s * 0.3, s * 0.86), v3(e * s * 0.14, s * 0.48, s * 0.74), s * 0.07, s * 0.05, c, { bevel: 0, w1: 0.01, h1: 0.01 }); b.beam(m.stone, v3(e * s * 0.12, s * 0.02, s * 0.35), v3(e * s * 0.34, s * 0.3, s * 0.02), s * 0.2, s * 0.03, c, { bevel: 0, w1: 0.03 }); }
  });
}
/** Schlanke Gewandfigur (König, Heilige), Höhe `h`, Blick nach +Z; `robe` = bemaltes Gewand. */
export function statue({ b, m }: Gotik, local: THREE.Matrix4, h: number, seed: number, crown = false, robe?: THREE.Color) {
  const c = lime(seed), cloth = robe ?? c, dark = cloth.clone().multiplyScalar(0.9);
  b.within(local.clone().multiply(new THREE.Matrix4().makeScale(h, h, h)), () => {
    if (b.far) { b.block(m.stone, 0, 0.42, 0, 0.24, 0.84, 0.18, dark); b.block(m.stone, 0, 0.92, 0, 0.12, 0.16, 0.12, c); return; }
    const prof: P2[] = [[0.15, 0], [0.135, 0.12], [0.12, 0.4], [0.115, 0.56], [0.13, 0.7], [0.11, 0.79], [0.04, 0.835], [0.036, 0.87]], N = 10;
    b.grid(m.stone, range(0, TAU, N), prof.map((_, i) => i), (a, k) => { const f = 1 + (k < 5 ? 0.1 : 0.02) * Math.sin(a * 7 + seed) * (1 - k * 0.12); return { p: v3(Math.sin(a) * prof[k][0] * f, prof[k][1], Math.cos(a) * prof[k][0] * f * 0.78), uv: [a * 0.3, k * 0.2], c: cloth, s: 0.86 + 0.16 * (f - 0.95) * 5 }; }, { closed: true });
    b.blob(m.stone, v3(0, 0.915, 0.005), 0.048, 0.062, 0.052, c, seed, 1, 0, 7, 4); b.blob(m.stone, v3(0, 0.925, -0.016), 0.058, 0.066, 0.052, dark, seed, 1, 0, 6, 3);
    // Mantelfalten und Hände mit Buch, Zepter oder zum Gebet
    b.tube(m.stone, [v3(-0.12, 0.72, 0.03), v3(-0.02, 0.5, 0.125), v3(0.11, 0.38, 0.08)], [0.016, 0.026, 0.02], dark, 4); b.tube(m.stone, [v3(-0.1, 0.56, 0.06), v3(0, 0.36, 0.125), v3(0.11, 0.26, 0.08)], [0.014, 0.024, 0.018], dark, 4);
    const kind = seed % 3; for (const s of [-1, 1]) b.tube(m.stone, [v3(s * 0.12, 0.75, 0), v3(s * 0.15, 0.6, 0.05), v3(s * (kind ? 0.06 : 0.02), 0.63, 0.13)], [0.034, 0.03, 0.02], cloth, 4);
    if (kind === 1) b.block(m.gold, 0, 0.65, 0.14, 0.11, 0.13, 0.035, new THREE.Color(GILT), 'y', 0); else if (kind === 2) b.beam(m.gold, v3(0.07, 0.48, 0.15), v3(0.08, 0.86, 0.13), 0.02, 0.02, new THREE.Color(GILT), { bevel: 0 });
    if (crown) for (let i = 0; i < 6; i++) { const p = pol((i / 6) * TAU, 0.058, 0.955).add(v3(0, 0, -0.005)); b.beam(m.gold, p, p.clone().add(v3(0, 0.05, 0)), 0.045, 0.012, new THREE.Color(GILT), { bevel: 0, w1: 0.012, up: v3(p.x, 0, p.z).normalize() }); }
    else if (seed % 2) b.within(frame(v3(0, 0.93, -0.055), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.001, 0], [0.1, 0.004], [0.1, -0.012]], 12, () => new THREE.Color(GILT)));
  });
}

// ── Strebewerk ──────────────────────────────────────

/** Strebepfeiler: tritt von der Wand (z = 0) nach +Z vor, oben schmaler werdend; `steps` = [Höhe, Tiefe] von unten nach oben. */
export function buttress({ b, m }: Gotik, w: number, steps: P2[], seed: number) {
  let y = 0;
  steps.forEach(([top, d], i) => {
    const nx = steps[i + 1]?.[1], g = nx === undefined ? 0 : (d - nx) * 1.1, r = w / 2, c = WALL, t = ASHLAR_TILE, u = [hash01(seed + i), y / t];
    const A = [v3(-r, y, 0), v3(-r, y, d), v3(r, y, d), v3(r, y, 0)], B = A.map((p) => p.clone().setY(top - g));
    for (let k = 0; k < 3; k++) b.quad(m.ashlar, A[k], A[k + 1], B[k + 1], B[k], c, t, u, i ? [1, 1] : [0.88, 1]);
    if (nx !== undefined) {
      // Schräge Abdeckung mit Tropfkante
      const s = r + 0.05, e = d + 0.06, y0 = top - g - 0.03;
      b.quad(m.stone, v3(-s, y0 + 0.06, e), v3(s, y0 + 0.06, e), v3(s, top, nx), v3(-s, top, nx), lime(seed + i), 1.6); b.quad(m.stone, v3(-s, y0 - 0.04, e), v3(s, y0 - 0.04, e), v3(s, y0 + 0.06, e), v3(-s, y0 + 0.06, e), lime(seed + i));
      for (const q of [-1, 1]) { const P = [v3(q * s, y0, 0), v3(q * s, y0, e), v3(q * s, top, nx), v3(q * s, top, 0)]; b.quad(m.stone, ...(q > 0 ? [P[1], P[0], P[3], P[2]] : P) as [V, V, V, V], lime(seed + i)); }
      if (!b.far) b.quad(m.stone, v3(-s, y0 - 0.04, 0), v3(s, y0 - 0.04, 0), v3(s, y0 - 0.04, e), v3(-s, y0 - 0.04, e), lime(seed), 1.6, [0, 0], [0.6, 0.6]);
    } else b.quad(m.stone, B[1], B[2], B[3], B[0], lime(seed + i));
    y = top - (nx === undefined ? 0 : 0);
  });
}
/** Strebebogen in der Ebene XY: vom Pfeiler bei x = 0 (Höhe `y0`) zur Wand bei x = -`span` (Höhe `y1`), Dicke `T` entlang Z. */
export function flyer(G: Gotik, span: number, y0: number, y1: number, T: number, seed: number) {
  const n = G.b.far ? 3 : 8, xs = range(-span, 0, n), up = (x: number) => lerp(y0, y1, -x / span), lo = (x: number) => { const k = -x / span; return lerp(y0 - 1.15, y1 - 0.34, Math.sin((k * Math.PI) / 2)); };
  G.b.within(frame(v3(0, 0, T / 2)), () => plate(G, xs.map((x): P2 => [x, lo(x)]), xs.map((x): P2 => [x, up(x)]), T, lime(seed), { tile: 1.4 }));
  // Rinne mit Deckplatten obenauf
  G.b.beam(G.m.stone, v3(-span, y1 + 0.03, 0), v3(0, y0 + 0.03, 0), T + 0.1, 0.1, lime(seed + 1), { bevel: 0, ends: false, up: v3(0, 1, 0) });
}

// ── Dach aus glasierten Ziegeln ─────────────────────

/** Rautenmuster: Farbe an der Stelle `x` (Meter entlang der Traufe) und `y` (Meter den Hang hinauf). */
const PX = 3.52, PY = 2.45;
function glazeAt(x: number, y: number, plain: boolean): number {
  if (plain) return y < 0.42 ? GLAZE.gold : GLAZE.base;
  const f = (v: number) => Math.abs(v - Math.floor(v) - 0.5) * 2, d = f(x / PX + 0.5) + f(y / PY + 0.5);
  return d < 0.3 ? GLAZE.gold : d < 0.58 ? GLAZE.red : d < 0.82 ? GLAZE.cream : d > 1.72 ? GLAZE.gold : d > 1.4 ? GLAZE.deep : GLAZE.base;
}
export interface GlazeOptions { edge?: (y: number) => P2; plain?: boolean; seed: number }
/** Dachfläche aus Biberschwänzen: X entlang der Traufe, Y den Hang hinauf, +Z nach außen. */
export function glazedTiles({ b, m }: Gotik, W: number, L: number, o: GlazeOptions) {
  const edge = o.edge ?? ((): P2 => [-W / 2, W / 2]), n = v3(0, 0, 1), [l0, r0] = edge(0), [l1, r1] = edge(L);
  if (b.far) {
    b.quad(m.glaze, v3(l0, 0, 0.02), v3(r0, 0, 0.02), v3(r1, L, 0.02), v3(l1, L, 0.02), new THREE.Color(GLAZE.base));
    if (o.plain) { b.quad(m.glaze, v3(l0, 0, 0.04), v3(r0, 0, 0.04), v3(edge(0.42)[1], 0.42, 0.04), v3(edge(0.42)[0], 0.42, 0.04), new THREE.Color(GLAZE.gold)); return; }
    for (let j = 0; (j + 0.5) * PY < L; j++) for (let i = Math.floor(l0 / PX); i <= Math.ceil(r0 / PX); i++) for (const [k, c] of [[0.82, GLAZE.cream], [0.58, GLAZE.red], [0.3, GLAZE.gold]] as const) {
      const cx = i * PX, cy = j * PY, rx = (k * PX) / 2, ry = (k * PY) / 2, z = 0.05 + (0.82 - k) * 0.06, clip = (x: number, y: number) => { const Y = clamp(y, 0, L), [p, q] = edge(Y); return v3(clamp(x, p, q), Y, z); };
      if (cx + rx < l0 || cx - rx > r0) continue;
      b.quad(m.glaze, clip(cx, cy - ry), clip(cx + rx, cy), clip(cx, cy + ry), clip(cx - rx, cy), new THREE.Color(c));
    }
    return;
  }
  b.quad(m.stone, v3(l0, 0, -0.012), v3(r0, 0, -0.012), v3(r1, L, -0.012), v3(l1, L, -0.012), new THREE.Color(0x52625f));
  const rows = Math.max(2, Math.round(L / 0.42)), E = L / rows;
  for (let j = 0; j < rows; j++) {
    const y0 = j * E, y1 = Math.min(L, y0 + E * 1.2), [a0, c0] = edge(y0), [a1, c1] = edge(y1);
    if (c0 - a0 < 0.03) continue;
    const N = Math.max(1, Math.round((c0 - a0) / 0.42)) + 1, cut = (k: number) => clamp((k - (j % 2) * 0.5) / (N - 1), 0, 1);
    for (let i = 0; i < N; i++) {
      const u = cut(i), v = cut(i + 1), id = o.seed + j * 61 + i * 7;
      if (v - u < 1e-3) continue;
      const xa = lerp(a0, c0, u), xb = lerp(a0, c0, v), xc = lerp(a1, c1, u), xd = lerp(a1, c1, v), c = shade(glazeAt((xa + xb) / 2, y0 + E / 2, !!o.plain), id, 0.13), g = 0.008, z = 0.05 + hash01(id + 1) * 0.012, d = Math.min(0.09, (xb - xa) * 0.3), xm = (xa + xb) / 2;
      const P = [v3(xa + g, y0 + d, z), v3(xm, y0 - 0.02, z + 0.006), v3(xb - g, y0 + d, z), v3(xd - g, y1, 0.012), v3(xc + g, y1, 0.012)];
      for (const t of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) for (const k of t) b.vertex(m.glaze, P[k], n, P[k].x, P[k].y, c, k > 2 ? 0.7 : 1.04);
    }
  }
}
/** Steiles Satteldach, First entlang X, mit steinernem Kamm; `ends` = Ortgang aus Stein an diesen Enden. */
export function glazedRoof(G: Gotik, L: number, d: number, y: number, rise: number, seed: number, over = 0.22) {
  const slope = Math.atan2(rise, d), run = Math.hypot(d, rise) + over;
  for (const s of [-1, 1]) {
    const f = new THREE.Matrix4().makeBasis(v3(s, 0, 0), v3(0, Math.sin(slope), -s * Math.cos(slope)), v3(0, Math.cos(slope), s * Math.sin(slope))).setPosition(v3(0, y - over * Math.sin(slope) + 0.05, s * (d + over * Math.cos(slope))));
    G.b.within(f, () => glazedTiles(G, L * 2, run, { seed: seed + s * 400 }));
  }
  ridgeComb(G, v3(-L, y + rise + 0.05, 0), v3(L, y + rise + 0.05, 0), seed);
}
/** Firstkamm: Bleiwulst mit goldenen Lilien. */
export function ridgeComb({ b, m }: Gotik, p: V, q: V, seed: number) {
  b.beam(m.lead, p, q, 0.2, 0.2, new THREE.Color(LEAD), { bevel: b.far ? 0 : 0.29, up: v3(0, 1, 0) });
  const n = b.far ? 0 : Math.round(p.distanceTo(q) / 0.44);
  for (let i = 0; i < n; i++) { const e = p.clone().lerp(q, (i + 0.5) / n); b.beam(m.gold, e.clone().add(v3(0, 0.08, 0)), e.clone().add(v3(0, 0.34, 0)), 0.11, 0.03, shade(GILT, seed + i, 0.05), { bevel: 0, w1: 0.02 }); }
}

// ── Portal ──────────────────────────────────────────

export interface Portal { /** Breite außen und an der Tür. */ out: number; door: number; /** Türhöhe, Kämpferhöhe außen, Tiefe, Spitze des Wimpergs. */ h: number; spring: number; depth: number; top: number; orders: number; /** Figuren je Seite. */ saints: number; open?: boolean; seed: number; side: number; color: number }
/** Gestuftes Portal: Säulchen laufen als Bogenläufe weiter, dazwischen Figuren unter dem Bogenfeld, davor ein Wimperg. Ursprung = Türschwelle an der Wand. */
export function portal(G: Gotik, o: Portal) {
  const { b, m } = G, n = b.far ? 4 : 8, K = b.far ? 1 : o.orders, w = (k: number) => lerp(o.out, o.door + 0.24, k), z = (k: number) => lerp(o.depth, 0.1, k), spring = (k: number) => lerp(o.spring, o.h + 0.05, k), line = (k: number) => ogive(w(k), spring(k) + w(k) * 0.866, n), S = (i: number) => lime(o.seed + i);
  // Schräges Gewände
  for (let i = 0; i < K; i++) { const p = line(i / K), q = line((i + 1) / K), z0 = z(i / K), z1 = z((i + 1) / K); for (let j = 0; j < p.length - 1; j++) b.quad(m.stone, v3(p[j][0], p[j][1], z0), v3(q[j][0], q[j][1], z1), v3(q[j + 1][0], q[j + 1][1], z1), v3(p[j + 1][0], p[j + 1][1], z0), S(i), 1.4, [j * 0.3, 0], [0.92, 0.78]); }
  if (!b.far) for (let i = 0; i <= K; i++) {
    const L = line(i / K), r = 0.052 + 0.015 * (1 - i / K); rib(G, L, z(i / K), r, S(i + 9), 5);
    for (const s of [-1, 1]) { const x = s * w(i / K) / 2; b.block(m.stone, x, spring(i / K), z(i / K), r * 3.4, 0.14, r * 3.4, S(i + 3), 'y', 0.2); b.block(m.stone, x, 0.12, z(i / K), r * 3.2, 0.24, r * 3.2, S(i + 5), 'y', 0.15); }
  }
  // Figuren auf Konsolen vor dem Gewände, unter kleinen Baldachinen
  for (const s of [-1, 1]) for (let i = 0; i < (b.far ? 0 : o.saints); i++) {
    const k = (i + 0.5) / o.saints, x = (s * w(k)) / 2 - s * 0.07, zz = z(k) + 0.02, ry = -s * 0.95, H = o.spring * 0.52, y = o.spring * 0.28;
    statue(G, frame(v3(x, y, zz), ry), H, o.seed + i * 5 + (s > 0 ? 31 : 0));
    b.within(frame(v3(x, 0, zz), ry), () => { b.beam(m.stone, v3(0, y - 0.3, 0), v3(0, y, 0), 0.1, 0.1, S(i), { w1: 0.26, h1: 0.24 }); b.beam(m.stone, v3(0, y + H + 0.03, 0), v3(0, y + H + 0.14, 0), 0.27, 0.24, S(i + 2), { bevel: 0.2 }); b.beam(m.stone, v3(0, y + H + 0.14, 0), v3(0, y + H + 0.42, 0), 0.2, 0.18, S(i + 2), { bevel: 0, w1: 0.02, h1: 0.02 }); });
  }
  // Bogenfeld über dem Türsturz: Thronende Gestalt zwischen zwei Knienden, blauer Grund mit goldenem Rand
  const tw = w(1), T = ogive(tw, spring(1) + tw * 0.866 - o.h, n), zt = 0.09;
  b.within(frame(v3(0, o.h, 0)), () => {
    for (let i = 1; i < T.length - 2; i++) b.quad(m.stone, v3(T[i][0], 0, zt), v3(T[i + 1][0], 0, zt), v3(T[i + 1][0], T[i + 1][1], zt), v3(T[i][0], T[i][1], zt), new THREE.Color(0x6d9cd2), 1.6);
    if (b.far) { b.block(m.gold, 0, tw * 0.36, zt + 0.02, tw * 0.22, tw * 0.6, 0.04, new THREE.Color(GILT)); return; }
    b.within(frame(v3(0, tw * 0.36, zt + 0.01), 0, Math.PI / 2), () => b.lathe(m.gold, [[tw * 0.24, 0], [tw * 0.25, 0.02], [tw * 0.275, 0.02], [tw * 0.285, 0]], 20, () => new THREE.Color(GILT)));
    statue(G, frame(v3(0, 0.06, zt + 0.05)), tw * 0.68, o.seed + 1, true);
    for (const s of [-1, 1]) statue(G, frame(v3(s * tw * 0.33, 0.04, zt + 0.04), -s * 0.6), tw * 0.4, o.seed + 3 + s);
  });
  b.slab(m.stone, -tw / 2, tw / 2, o.h - 0.04, o.h + 0.12, -0.05, 0.2, S(7), { bev: 0.03, under: true });
  // Vorhalle mit Wimperg; die Pfeiler links und rechts tragen Fialen
  const L = line(0).slice(1, -1), W = o.side / 2, gy = o.spring + 0.35, gable = (x: number) => lerp(o.top, gy, Math.abs(x) / W), D = o.depth;
  b.within(frame(v3(0, 0, D)), () => {
    plate(G, L, L.map(([x]): P2 => [x, gable(x)]), D, new THREE.Color(0xfff0d6), { mat: m.ashlar, tile: ASHLAR_TILE, bottom: false, back: false });
    for (const s of [-1, 1]) {
      const x0 = s > 0 ? o.out / 2 : -W, x1 = s > 0 ? W : -o.out / 2;
      b.slab(m.ashlar, x0, x1, 0, o.spring, -D, 0, new THREE.Color(0xfff0d6), { bev: 0, tile: ASHLAR_TILE });
      const lo: P2[] = [[x0, o.spring], [x1, o.spring]]; plate(G, lo, lo.map(([x]): P2 => [x, gable(x)]), D, new THREE.Color(0xfff0d6), { mat: m.ashlar, tile: ASHLAR_TILE, bottom: false, back: false });
      const e = v3(s * W, gy, 0.02), t = v3(0, o.top, 0.02), dir = t.clone().sub(e).normalize(), out = v3(-dir.y * -s, dir.x * -s, 0).normalize(); if (out.y < 0) out.negate();
      b.beam(m.stone, e.clone().add(v3(0, 0.03, -0.06)), t.clone().add(v3(0, 0.03, -0.06)), 0.24, 0.13, S(20 + s), { bevel: b.far ? 0 : 0.2, up: v3(0, 0, 1) });
      crockets(G, e, t, out, Math.round(e.distanceTo(t) / 0.36), 0.15, o.seed + 40 + s);
      pinnacle(G, v3(s * (W - 0.06), o.spring + 0.1, -0.16), 0.34, o.top - o.spring + 0.15, o.seed + 60 + s);
    }
    finial(G, v3(0, o.top + 0.02, -0.04), 0.42, o.seed + 70, m.gold, new THREE.Color(GILT));
    // Dreipass im Giebel
    const cy = lerp(o.spring + o.out * 0.866, o.top, 0.36), R = (o.top - o.spring - o.out * 0.866) * 0.24;
    if (!b.far && R > 0.05) for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + (i / 3) * TAU; rib(G, ring(R * 0.62, 9, Math.cos(a) * R * 0.6, cy + Math.sin(a) * R * 0.6), 0.02, 0.028, S(i), 4); }
  });
  // Türflügel
  const H = o.h - 0.04, leaf = (s: number, ry: number) => b.within(frame(v3(s * o.door * 0.5, 0, 0.0), ry), () => {
    const x = (p: number, q: number): P2 => (s > 0 ? [-q, -p] : [p, q]), lw = o.door / 2, N = b.far ? 1 : 4;
    for (let i = 0; i < N; i++) { const [p, q] = x((i * lw) / N, ((i + 1) * lw) / N); b.slab(m.wood, p + 0.003, q - 0.003, 0.02, H, -0.06, 0, shade(o.color, o.seed + i, 0.08), { bev: 0, tile: 0.9 }); }
    if (b.far) return;
    // Zierbänder aus Eisen mit Ranken
    for (const y of [0.16, 0.5, 0.82]) { const [p, q] = x(0.02, lw * 0.92); b.block(m.bronze, (p + q) / 2, y * H, 0.012, q - p, 0.09, 0.02, new THREE.Color(0xd8b070), 'x', 0); for (const d of [-1, 1]) for (const f of [0.35, 0.7]) { const xx = x(lw * f, lw * f)[0]; b.tube(m.bronze, range(0, 1, 3).map((k) => { const a = k * 4.2; return v3(xx - s * 0.13 * Math.sin(a) * (1 - k * 0.4), y * H + d * (0.03 + 0.17 * (1 - Math.cos(a)) * 0.5), 0.012); }), [0.017], new THREE.Color(0xd8b070), 4); } }
  });
  if (o.open) { leaf(-1, 1.45); leaf(1, -1.45); } else { for (const s of [-1, 1]) leaf(s, 0); const W = o.door / 2 + 0.3; b.quad(m.ashlar, v3(-W, -0.3, -0.07), v3(W, -0.3, -0.07), v3(W, o.h + 0.3, -0.07), v3(-W, o.h + 0.3, -0.07), new THREE.Color(0xe6d6ba), ASHLAR_TILE); }
}

// ── Turmhelm ────────────────────────────────────────

/** Achteckiger, durchbrochener Helm: Rippen mit Krabben, waagerechte Reifen, dazwischen Kreise aus Maßwerk. Ursprung = Mitte unten, `R` = Umkreis. */
export function openSpire(G: Gotik, R: number, H: number, tiers: number, seed: number) {
  const { b, m } = G, at = (i: number, k: number) => pol(((i + 0.5) / 8) * TAU, lerp(R, 0.07, k), H * k), lev = (j: number) => 1 - Math.pow(1 - j / tiers, 1.25);
  for (let i = 0; i < 8; i++) {
    const c = lime(seed + i), out = pol(((i + 0.5) / 8) * TAU, 1, 0);
    b.beam(m.stone, at(i, 0), at(i, 0.985), b.far ? 0.24 : 0.2, b.far ? 0.2 : 0.2, c, { w1: 0.08, h1: 0.08, up: out, bevel: 0, ends: false });
    crockets(G, at(i, 0.02), at(i, 0.95), out, Math.round(H / 0.95), 0.2, seed + i * 5);
    if (b.far) {
      b.tri(m.stone, at(i, 0).multiplyScalar(0.96).setY(0), at(i + 1, 0).multiplyScalar(0.96).setY(0), v3(0, H * 0.97, 0), lime(seed).multiplyScalar(0.86));
      for (let j = 0; j < tiers - 1; j++) { const p = lerp(lev(j), lev(j + 1), 0.18), q = lerp(lev(j), lev(j + 1), 0.82), f = (e: V, d: V, k: number) => e.clone().lerp(d, k); const A = at(i, p), B = at(i + 1, p), C = at(i + 1, q), D = at(i, q); b.quad(m.stone, f(A, B, 0.28), f(A, B, 0.72), f(D, C, 0.72), f(D, C, 0.28), new THREE.Color(0x9fb0ba)); }
      continue;
    }
    for (let j = 0; j < tiers; j++) {
      const p = at(i, lev(j)), q = at(i + 1, lev(j)), r = at(i, lev(j + 1)), s = at(i + 1, lev(j + 1)), t = lerp(0.13, 0.06, j / tiers);
      b.beam(m.stone, p, q, t * 1.1, t * 1.3, c, { bevel: 0, ends: false });
      if (j === tiers - 1) continue;
      // Kreis, der die Seiten des Felds berührt
      const mid = p.clone().add(q).add(r).add(s).multiplyScalar(0.25), X = q.clone().sub(p).normalize(), Y = r.clone().add(s).sub(p).sub(q).normalize(), hh = p.clone().add(q).distanceTo(r.clone().add(s)) / 2, ww = (p.distanceTo(q) + r.distanceTo(s)) / 2;
      b.within(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y)).setPosition(mid), () => {
        const rx = ww * 0.42, cnt = Math.max(1, Math.round(hh / (ww * 0.95)));
        for (let e = 0; e < cnt; e++) { const cy = ((e + 0.5) / cnt - 0.5) * hh; rib(G, ring(rx, 7, 0, cy), 0, t * 0.36, c, 4); for (let k = 0; k < (j < 3 ? 4 : 0); k++) { const a = (k / 4) * TAU; b.beam(m.stone, v3(Math.cos(a) * rx, cy + Math.sin(a) * rx, 0), v3(Math.cos(a) * rx * 0.45, cy + Math.sin(a) * rx * 0.45, 0), t * 0.5, t * 0.5, c, { bevel: 0, w1: 0.02, h1: 0.02, ends: false }); } }
      });
    }
  }
  finial(G, v3(0, H * 0.965, 0), 0.62, seed, m.gold, new THREE.Color(GILT));
}
