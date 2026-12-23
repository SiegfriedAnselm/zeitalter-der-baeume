// Gemeinsame Teile für die Stahlgebäude des Mittelalters (zuerst Stahlschmiede, Hammerwerk, Plattnerei, Stahllager, Glockengießerei):
// sich verjüngende Türme aus Bruchstein, gemauerte Gussrinnen für flüssiges Metall, Stahlbarren und Wagen auf Bohlenwegen.
import * as THREE from 'three';
import type { Antik } from './antikhof';
import { IRON_DARK } from './esse';
import type { AntikBin } from './antike';
import type { BauKit } from './kit';
import type { Hof } from './landgut';
import { archLine, IRONWORK, mittel, OAK, OAK_DARK, OAK_LIGHT, QUOIN, RUBBLE_TILE, voussoirs, type Mittel } from './mittelalter';
import { frame, pick, range, shade, soft, TAU, v3, wheel, type V } from './teile';
import type { UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

/** Frisch geschmiedeter Stahl, heller und kühler als Eisen. */
export const STEEL_BAR = 0xb9c6d2;
export const hofOf = (kit: BauKit, t: UrzeitBuilder, a: Antik): Hof => ({ t, a, M: mittel(kit, a), x: a.x });

export interface Tapered {
  /** Halbe Breite in Höhe y. */
  w: (y: number) => number; y0: number; y1: number; seed: number;
  /** Bogen in der Vorderseite: Breite, Scheitelhöhe ab y0, Tiefe der Nische; dahinter ist es dunkel. */
  arch?: { w: number; h: number; T: number }; tint?: number;
}
/** Quadratischer Turm aus Bruchstein, der nach oben schmaler wird, mit Eckquadern; Ursprung = Mitte am Boden, Vorderseite +Z. */
export function tapered(M: Mittel, o: Tapered) {
  const { b, m } = M, { w, y0, y1, seed, arch } = o, base = new THREE.Color(o.tint ?? 0xffffff), moss = new THREE.Color(0x9db07a), H = y1 - y0, slant = Math.atan2(w(y0) - w(y1), H);
  const ys = [...new Set([...range(y0, y1, b.far ? 2 : Math.round(H / 0.5)), ...(arch ? [y0 + arch.h] : [])])].sort((p, q) => p - q);
  for (let k = 0; k < 4; k++) b.within(frame(v3(0, 0, 0), (k * Math.PI) / 2), () => {
    const gap = k === 0 && arch && !b.far ? arch : undefined, xs = gap ? [...range(-1, -gap.w / 2 / w(y0), 2), ...range(gap.w / 2 / w(y0), 1, 2)] : range(-1, 1, b.far ? 1 : 4);
    const put = (x: number, y: number) => { const n = soft(x * 2 + seed + k * 5 + 20, y * 0.7 + 9, 73), low = 1 - smoothstep(y, y0, y0 + 1.2); return { p: v3(x, y, w(y)), uv: [(x + seed * 0.4 + k) / RUBBLE_TILE, y / RUBBLE_TILE] as [number, number], c: base.clone().lerp(moss, low * n * 0.4), s: (0.9 + 0.15 * n) * (1 - low * 0.12) }; };
    b.grid(m.rubble, xs, ys, (u, y) => put(gap && Math.abs(u) <= gap.w / 2 / w(y0) + 1e-6 && y <= y0 + gap.h + 1e-6 ? Math.sign(u) * gap.w / 2 : u * w(y), y), { skip: (u, y) => !!gap && Math.abs(u) < gap.w / 2 / w(y0) && y < y0 + gap.h });
    if (k === 0 && arch) {
      const { w: aw, h, T } = arch, sp = h - aw / 2, z = (y: number) => w(y0 + y);
      if (b.far) { b.quad(m.stone, v3(-aw / 2, y0, z(0) + 0.03), v3(aw / 2, y0, z(0) + 0.03), v3(aw / 2, y0 + h, z(h) + 0.03), v3(-aw / 2, y0 + h, z(h) + 0.03), new THREE.Color(0x33261e)); return; }
      const L = [{ x: -aw / 2, y: -sp }, ...archLine(aw, 'round', 14), { x: aw / 2, y: -sp }].map((p) => ({ x: p.x, y: y0 + sp + p.y }));
      for (let i = 0; i < L.length - 1; i++) {
        const p = L[i], q = L[i + 1], zp = w(p.y), zq = w(q.y), zb = w(y0) - T;
        b.quad(m.stone, v3(p.x, p.y, zp), v3(q.x, q.y, zq), v3(q.x, q.y, zb), v3(p.x, p.y, zb), pick(QUOIN, seed + i).multiplyScalar(0.85), 1.2, [0, 0], [0.95, 0.5]);
        if (p.y > y0 + sp - 1e-3 && q.y > y0 + sp - 1e-3) for (const v of [v3(p.x, p.y, zp), v3(q.x, q.y, zq), v3(q.x, y0 + h, z(h)), v3(p.x, p.y, zp), v3(q.x, y0 + h, z(h)), v3(p.x, y0 + h, z(h))]) { const e = put(v.x, v.y); b.vertex(m.rubble, v, v3(0, 0.2, 1).normalize(), e.uv[0], e.uv[1], e.c, e.s); }
      }
      b.quad(m.stone, v3(-aw / 2, y0, w(y0) - T), v3(aw / 2, y0, w(y0) - T), v3(aw / 2, y0 + h, w(y0) - T), v3(-aw / 2, y0 + h, w(y0) - T), new THREE.Color(0x3a2c24));
      b.within(frame(v3(0, y0 + sp, w(y0 + sp) + 0.02), 0, -slant), () => voussoirs(M, aw, 'round', 0.28, 0.12, seed + 7));
    }
  });
  // Eckquader, der Neigung nach gekippt
  const n = b.far ? 1 : Math.round(H / 0.42);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = lerp(y0, y1, i / n), c = lerp(y0, y1, (i + 1) / n), q = i % 2 ? 0.3 : 0.17, r = i % 2 ? 0.17 : 0.3, at = (y: number, dx: number, dz: number) => v3(sx * (w(y) + 0.03 - dx), y, sz * (w(y) + 0.03 - dz));
    const tone = pick(QUOIN, seed + i * 3 + sx + sz * 5), e = b.far ? 0 : 0.006;
    b.beam(m.stone, at(a + e, q, r), at(c - e, q, r), q * 2, r * 2, tone, { up: v3(0, 0, 1), bevel: b.far ? 0 : 0.06 });
  }
}

/** Gemauerte Gussrinne: Weg = Oberfläche des Metalls; darunter Mauerwerk bis `floor`; `low` senkt den Rand eines Abschnitts (-1 rechts, 1 links in Fließrichtung), damit das Metall dort abzweigt. */
export function runner(M: Mittel, path: V[], w: number, seed: number, floor = 0, low: (i: number, side: number) => boolean = () => false) {
  const { b, m } = M;
  for (let i = 0; i + 1 < path.length; i++) {
    const p = path[i], q = path[i + 1], d = q.clone().sub(p), L = Math.hypot(d.x, d.z), ry = Math.atan2(d.x, d.z), drop = Math.atan2(-d.y, L);
    b.within(frame(p, ry), () => {
      const y = Math.min(p.y, q.y) - p.y;
      b.slab(m.rubble, -w / 2 - 0.13, w / 2 + 0.13, floor - p.y, y - 0.12, -0.13, L + 0.13, new THREE.Color(0xf4e6cc), { bev: 0, tile: RUBBLE_TILE });
      b.within(frame(v3(0, 0, 0), 0, drop), () => {
        const D = Math.hypot(L, d.y);
        b.slab(m.stone, -w / 2 - 0.02, w / 2 + 0.02, -0.14, -0.03, -0.05, D + 0.05, new THREE.Color(0x5a463a), { bev: 0 });
        for (const s of [-1, 1]) { const n = b.far ? 1 : Math.max(1, Math.round(D / 0.42)); for (let k = 0; k < n; k++) b.slab(m.stone, s * (w / 2 + 0.07) - 0.07, s * (w / 2 + 0.07) + 0.07, -0.14, low(i, s) ? -0.012 : 0.05, (k / n) * D + 0.004, ((k + 1) / n) * D - 0.004, pick(QUOIN, seed + i * 20 + k + s * 7).multiplyScalar(0.9), { bev: 0.02 }); }
      });
    });
  }
}
/** Stahlbarren entlang X mit gebrochenen Kanten, Mitte im Ursprung. */
export function steelBar(b: AntikBin, mat: THREE.Material, L: number, h: number, d: number, seed: number, tone = STEEL_BAR) {
  const c = shade(tone, seed, 0.09);
  if (b.far) { b.block(mat, 0, 0, 0, L, h, d, c, 'x', 0); return; }
  b.block(mat, 0, 0, 0, L, h, d, c, 'x', 0.2);
}

export const CART = { r: 0.24, w: 1.16, L: 1.86, bed: 0.46, axle: 0.6 };
/** Niedriger Plattenwagen (ohne Räder): Rahmen, Bohlen, Eisenecken; fährt entlang Z. */
export function flatCart(M: Mittel, seed: number) {
  const { b, m } = M, { w, L, bed, axle, r } = CART, iron = new THREE.Color(IRONWORK), n = b.far ? 1 : 7;
  for (const s of [-1, 1]) b.block(m.wood, s * (w / 2 - 0.12), bed - 0.12, 0, 0.12, 0.13, L, shade(OAK_DARK, seed + s), 'z', 0.1);
  for (let i = 0; i < n; i++) b.slab(m.wood, -w / 2, w / 2, bed - 0.055, bed, lerp(-L / 2, L / 2, i / n) + 0.005, lerp(-L / 2, L / 2, (i + 1) / n) - 0.005, shade(OAK_LIGHT, seed + i, 0.09), { bev: 0.01, under: true });
  for (const z of [-axle, axle]) b.block(m.iron, 0, r, z, w + 0.1, 0.06, 0.06, iron, 'x', 0.1);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.block(m.iron, x * (w / 2 - 0.03), bed + 0.04, z * (L / 2 - 0.03), 0.07, 0.16, 0.07, new THREE.Color(IRON_DARK), 'y', 0.1);
  // Zugbügel
  b.tube(m.iron, [v3(-0.22, bed - 0.1, L / 2), v3(-0.2, bed + 0.02, L / 2 + 0.26), v3(0.2, bed + 0.02, L / 2 + 0.26), v3(0.22, bed - 0.1, L / 2)], [0.024], iron, 6);
}
export const CART_WHEELS = [-1, 1].flatMap((s) => [-1, 1].map((f) => v3(s * (CART.w / 2 + 0.06), CART.r, f * CART.axle)));
export const cartWheel = (M: Mittel, seed: number) => wheel(M.b, M.m.parts, v3(0, 0, 0), CART.r, 6, Math.PI / 2, shade(OAK, seed).getHex());
/** Eisenband um einen Turm der halben Breite `w`. */
export function ironHoop({ b, m }: Mittel, w: number, y: number, k = 0.05) {
  for (let i = 0; i < 4; i++) b.within(frame(v3(0, y, 0), (i * Math.PI) / 2), () => { b.block(m.iron, 0, 0, w + 0.035, w * 2 + 0.12, 0.13, k, new THREE.Color(IRON_DARK), 'x', 0); if (!b.far) for (const x of range(-w * 0.8, w * 0.8, 4)) b.blob(m.iron, v3(x, 0, w + 0.07), 0.03, 0.03, 0.02, new THREE.Color(IRONWORK), 1, 1, 0, 6, 4); });
}
/** Seilscheibe, Achse X (Mitte im Ursprung). */
export function sheave({ b, m }: Mittel, R: number, w: number, seed: number) {
  b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => { b.lathe(m.wood, [[0.001, -w / 2], [R, -w / 2], [R * 0.84, 0], [R, w / 2], [0.001, w / 2]], b.far ? 9 : 22, (a) => shade(OAK, seed + Math.floor(a * 2), 0.1)); b.lathe(m.iron, [[0.001, -w / 2 - 0.05], [R * 0.24, -w / 2 - 0.05], [R * 0.24, w / 2 + 0.05], [0.001, w / 2 + 0.05]], 10, () => new THREE.Color(IRON_DARK)); });
  if (!b.far) for (let k = 0; k < 6; k++) { const q = (k / 6) * TAU; for (const s of [-1, 1]) b.beam(m.iron, v3((s * w) / 2, Math.cos(q) * R * 0.2, Math.sin(q) * R * 0.2), v3((s * w) / 2, Math.cos(q) * R * 0.8, Math.sin(q) * R * 0.8), 0.03, 0.03, new THREE.Color(IRON_DARK), { bevel: 0 }); }
}
/** Dunkler Raum hinter einem Tor: Bohlenwände, Plattenboden; Ursprung = Mitte der Schwelle, `d` = Tiefe. */
export function room({ b, m }: Mittel, w: number, h: number, d: number, seed: number) {
  const c = shade(OAK_DARK, seed, 0.06), W = w / 2 + 0.2, q = (p: V, r: V, s: V, t: V, tone: THREE.Color, mat = m.wood) => b.quad(mat, p, r, s, t, tone, 0.9, [0, 0], [0.55, 0.38]);
  if (b.far) { q(v3(-w / 2, 0, -0.1), v3(w / 2, 0, -0.1), v3(w / 2, h, -0.1), v3(-w / 2, h, -0.1), shade(0x4a3526, seed)); return; }
  q(v3(-W, 0, -d), v3(W, 0, -d), v3(W, h + 0.2, -d), v3(-W, h + 0.2, -d), c); q(v3(-W, 0, -0.3), v3(-W, 0, -d), v3(-W, h + 0.2, -d), v3(-W, h + 0.2, -0.3), c); q(v3(W, 0, -d), v3(W, 0, -0.3), v3(W, h + 0.2, -0.3), v3(W, h + 0.2, -d), c);
  q(v3(-W, h + 0.2, -d), v3(W, h + 0.2, -d), v3(W, h + 0.2, -0.3), v3(-W, h + 0.2, -0.3), c); q(v3(-W, 0.05, 0), v3(W, 0.05, 0), v3(W, 0.05, -d), v3(-W, 0.05, -d), new THREE.Color(0xb09a7c), m.stone);
}
/** Schwanzhammer an der Nockenwelle (4 Nocken): Winkel des Hammers; die Nocke hebt, lässt los, Schlag bei `HAMMER_HIT` des Takts, kurzes Nachfedern. */
export const HAMMER_HIT = 0.7;
export function hammerLift(t: number, beat: number, high = 0.5) {
  const p = ((((t / beat) % 1) + 1) % 1);
  if (p < 0.58) return high * Math.sin((p / 0.58) * Math.PI * 0.5);
  if (p < HAMMER_HIT) return high * (1 - Math.pow((p - 0.58) / (HAMMER_HIT - 0.58), 2));
  return p < HAMMER_HIT + 0.11 ? 0.035 * Math.sin(((p - HAMMER_HIT) / 0.11) * Math.PI) : 0;
}
/** Schieferdach, blaugrau. */
export const SLATE = [0x76879b, 0x6a7b90, 0x8493a5, 0x60718a, 0x7a8896];
/** Gebinde aus sechs Stahlstangen mit Bandeisen, liegt entlang X, Unterseite bei y = 0; etwa 0,36 breit und 0,23 hoch. */
export function bundle(b: AntikBin, mat: THREE.Material, L: number, seed: number, nx = 3, ny = 2) {
  const p = 0.115, W = nx * p, H = ny * p;
  if (b.far) { b.block(mat, 0, H / 2, 0, L, H, W, shade(STEEL_BAR, seed, 0.08), 'x', 0); return; }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) b.within(frame(v3(((seed * 7 + i * 3 + j * 5) % 9) * 0.008 - 0.03, (j + 0.5) * p, (i - (nx - 1) / 2) * p)), () => steelBar(b, mat, L, 0.107, 0.107, seed * 9 + i + j * 4));
  for (const x of [-L * 0.32, L * 0.32]) { for (const y of [-0.004, H + 0.004]) b.block(mat, x, y, 0, 0.05, 0.012, W + 0.03, new THREE.Color(IRON_DARK), 'z', 0); for (const s of [-1, 1]) b.block(mat, x, H / 2, s * (W / 2 + 0.008), 0.05, H + 0.02, 0.012, new THREE.Color(IRON_DARK), 'y', 0); }
}
