// Gemeinsame Teile für Bergbau und Metall (zuerst Kupfermine, Zinnmine, Metalllager, Schmelze, Gießerei der Bronzezeit), gedacht auch für
// Eisen- und Bleimine, Rennofen, Schmiede und Goldschmelze: Fels in Bruchflächen, Stollen mit Türstöcken, Erzhaufen, Barren, Schlacke,
// Bronzehacken, Tiegel, Blasebälge und die Glut flüssigen Metalls. Das Glühen steckt nie im Modell: `melt` legt es als Effekt darüber.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { BRONZE, WOOD, WOOD_DARK, WOOD_LIGHT, type BronzeMaterials } from './bronze';
import { rubble } from './fels';
import { log, type Ctx } from './jungstein';
import { hash01 } from './kit';
import { frame, PartBin, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { peeled, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Farben ──────────────────────────────────────────
export const COPPER = 0xe08a58;
export const TIN = 0xd3dbe2;
export const MALACHITE = [0x5aa57c, 0x46916c, 0x86bf96, 0x68a886, 0x4c8c8a];
export const RUST_ROCK = [0xc0714a, 0xa95c3e, 0xcf8a5c, 0x945440];
export const TIN_ORE = [0x4a4048, 0x5c4e50, 0x3b363e, 0x6d5a54];
export const GRANITE = [0xc6c4c0, 0xb4b3b2, 0xd6d2ca, 0xa5a6a8];
export const SLAG = [0x625c5a, 0x504a4a, 0x7a706c, 0x6c5a50];

// ── Fels ────────────────────────────────────────────

/** Rauschen im Raum, 0…1. */
export const noise3 = (p: V, f: number, seed: number) => (soft(p.x * f + 40, p.y * f + 40, seed) + soft(p.y * f + 50, p.z * f + 40, seed + 1) + soft(p.z * f + 45, p.x * f + 55, seed + 2)) / 3;

export interface CragOptions {
  /** Farbe am Punkt `p`; `up` = wie flach das Dreieck liegt (1 = waagerecht), `mid` = seine Mitte (für Unterschiede von Fläche zu Fläche). */
  color: (p: V, up: number, mid: V) => THREE.Color;
  closed?: boolean;
  skip?: (p: V) => boolean;
  /** 1 = scharfe Bruchflächen, 0 = rund geschliffen. */
  sharp?: number;
  mat?: THREE.Material;
}
/** Felsfläche aus Bruchflächen: `at(u, v)` liefert die Punkte, `u` läuft rundum, `v` nach oben. */
export function crag(t: UrzeitBuilder, us: number[], vs: number[], at: (u: number, v: number) => V, o: CragOptions) {
  const { b, m } = t, mat = o.mat ?? m.stone, nu = us.length, nv = vs.length, sharp = o.sharp ?? 0.7;
  const P = vs.map((v) => us.map((u) => at(u, v)));
  const N = P.map((row, j) => row.map((_, i) => {
    const l = o.closed && i === 0 ? nu - 2 : Math.max(0, i - 1), r = o.closed && i === nu - 1 ? 1 : Math.min(nu - 1, i + 1);
    const n = row[r].clone().sub(row[l]).cross(P[Math.min(nv - 1, j + 1)][i].clone().sub(P[Math.max(0, j - 1)][i]));
    return n.lengthSq() < 1e-12 ? v3(0, 1, 0) : n.normalize();
  }));
  const tri = (q: Array<[number, number]>) => {
    const p = q.map(([j, i]) => P[j][i]), f = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
    if (f.lengthSq() < 1e-12) return;
    f.normalize();
    const mid = p[0].clone().add(p[1]).add(p[2]).divideScalar(3);
    if (o.skip?.(mid)) return;
    const side = Math.abs(f.x) > Math.abs(f.z);
    q.forEach(([j, i], k) => b.vertex(mat, p[k], N[j][i].clone().lerp(f, sharp).normalize(), (f.y > 0.75 ? p[k].x : side ? p[k].z : p[k].x) * 0.5, (f.y > 0.75 ? p[k].z : p[k].y) * 0.5, o.color(p[k], f.y, mid)));
  };
  for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) {
    if ((i + j) % 2) { tri([[j, i], [j, i + 1], [j + 1, i + 1]]); tri([[j, i], [j + 1, i + 1], [j + 1, i]]); } else { tri([[j, i], [j, i + 1], [j + 1, i]]); tri([[j, i + 1], [j + 1, i + 1], [j + 1, i]]); }
  }
}

// ── Stollen ─────────────────────────────────────────

/** Türstock: zwei Stempel, Kappe und Keile; Ursprung = Mitte der Sohle, `w` = halbe lichte Weite. */
export function mineFrame(t: UrzeitBuilder, x: Ctx, at: V, w: number, h: number, seed: number, r = 0.13) {
  t.b.within(frame(at), () => {
    for (const s of [-1, 1]) {
      log(x, v3(s * (w + r + 0.1), -0.05, 0), v3(s * (w + r * 0.8), h, 0), r * 1.1, r * 0.95, WOOD, seed + s, 0.01);
      if (t.hi) t.b.beam(t.m.wood, v3(s * (w + r * 0.9), h - 0.08, r * 0.6), v3(s * (w + r * 0.9), h + 0.08, r * 0.9), 0.1, 0.06, shade(WOOD_LIGHT, seed + s));
    }
    log(x, v3(-w - r * 2.6, h + r * 0.75, 0), v3(w + r * 2.6, h + r * 0.75, 0), r * 1.15, r * 1.05, WOOD_LIGHT, seed + 3, 0.01, 'both');
  });
}
/** Dunkle Röhre des Stollens von z = `z0` (vorn) nach `z1` (hinten), nach hinten schwarz. */
export function tunnel(t: UrzeitBuilder, w: number, h: number, z0: number, z1: number, tone: number, x: Ctx, seed: number) {
  const { b, m, hi } = t, prof = [v3(-w, 0, 0), v3(-w * 1.05, h * 0.5, 0), v3(-w * 0.95, h, 0), v3(w * 0.95, h, 0), v3(w * 1.05, h * 0.5, 0), v3(w, 0, 0)], zs = hi ? 6 : 2;
  b.grid(m.stone, range(0, 5, 5), range(0, 1, zs), (i, k) => ({ p: prof[i].clone().setZ(lerp(z0, z1, k)), uv: [i * 0.5, k * 2], c: new THREE.Color(tone).multiplyScalar(lerp(0.75, 0.04, Math.min(1, k * 1.25))) }));
  b.quad(m.stone, v3(-w, 0.03, z0), v3(w, 0.03, z0), v3(w, 0.03, z1), v3(-w, 0.03, z1), new THREE.Color(tone).multiplyScalar(0.3));
  b.quad(m.stone, v3(-w * 1.1, 0, z1), v3(w * 1.1, 0, z1), v3(w * 1.1, h, z1), v3(-w * 1.1, h, z1), new THREE.Color(0x0c0807));
  if (hi) for (let z = z0 - 0.15; z > z1 + 1; z -= 0.95) mineFrame(t, x, v3(0, 0, z), w - 0.22, h - 0.3, seed + Math.round(z * 10), 0.1);
}

// ── Erz ─────────────────────────────────────────────

/** Erzhaufen: Bruchstücke in den Tönen `tones`, einige glänzen (`glint`). */
export function oreHeap(t: UrzeitBuilder, m: BronzeMaterials, at: V, R: number, H: number, n: number, seed: number, tones: number[], glint?: number) {
  const { b, hi } = t;
  b.within(frame(at), () => b.lathe(t.m.stone, [[R * 0.99, 0.01], [R * 0.68, H * 0.5], [R * 0.3, H * 0.86], [0.001, H * 0.96]], 21, () => shade(tones[1], seed, 0.05)));
  rubble(t, at, R, H, n, seed, tones);
  if (glint === undefined) return;
  for (let i = 0; i < (hi ? Math.round(n * 0.3) : 3); i++) {
    const s = seed + 5000 + i * 7, q = Math.sqrt(hash01(s)) * 0.9, z = (hi ? 0.05 : 0.12) + hash01(s + 1) * 0.05;
    b.within(frame(pol(hash01(s + 2) * TAU, q * R, H * (1 - Math.pow(q, 1.25)) * 0.95 + 0.1).add(at), hash01(s + 3) * TAU, hash01(s + 4), hash01(s + 5)), () => b.blob(m.bronze, v3(0, 0, 0), z * 1.3, z * 0.7, z, shade(glint, s, 0.14), s, 0.5, 0.12, 6, 4));
  }
}
/** Erz oben in einem Korb (Radius `R`, Höhe `h`), im System des Korbs aufrufen. */
export function oreFill(t: UrzeitBuilder, R: number, h: number, seed: number, tones: number[]) {
  if (t.hi) for (let i = 0; i < 13; i++) t.b.blob(t.m.stone, pol(i * 2.4, Math.sqrt(i / 13) * R * 0.8, h * 0.96 + (i < 4 ? 0.07 : 0)), 0.085, 0.062, 0.075, shade(tones[i % tones.length], seed + i, 0.12), seed + i, 0.55, 0.12, 7, 4);
}
/** Hacke mit Bronzespitze: Stiel von `p` (Griff) nach `q` (Kopf), Spitze zeigt nach `side`. */
export function bronzePick(t: UrzeitBuilder, m: BronzeMaterials, p: V, q: V, side: V, seed: number) {
  const { hi } = t, d = q.clone().sub(p).normalize(), s = side.clone().addScaledVector(d, -side.dot(d)).normalize();
  t.log(p, q.clone().addScaledVector(d, 0.07), 0.021, 0.024, { mat: t.m.wood, tint: peeled(seed), seed, seg: 7, rings: 3, bend: 0.008 });
  t.tube(m.bronze, range(-0.55, 1, hi ? 9 : 3).map((k) => q.clone().addScaledVector(s, k * 0.33).addScaledVector(d, -k * k * 0.09)), (k) => 0.038 * (1 - Math.abs(k - 0.36) * 1.35) + 0.004, d, shade(BRONZE, seed, 0.06), { sides: hi ? 6 : 4 });
}

// ── Barren ──────────────────────────────────────────

/** Ochsenhautbarren: Platte mit vier Zipfeln, liegt in der Ebene XZ, Unterseite bei y = 0; `w` × `d` = Mitte der Platte. */
export function oxhide(t: UrzeitBuilder, m: BronzeMaterials, local: THREE.Matrix4, w: number, d: number, h: number, tone: number, seed: number) {
  const { b, hi } = t, c = shade(tone, seed, 0.09), n = hi ? 8 : 2;
  const at = (u: number, v: number): [number, number] => [u * w * 0.5 * (0.84 + 0.3 * Math.pow(Math.abs(v), 3)), v * d * 0.5 * (0.88 + 0.26 * Math.pow(Math.abs(u), 3))];
  b.within(local, () => {
    b.grid(m.bronze, range(-1, 1, n), range(1, -1, n), (u, v) => { const [px, pz] = at(u, v), e = Math.max(Math.abs(u), Math.abs(v)); return { p: v3(px, h * (e > 0.99 ? 0.82 : 1) - (hi ? 0.006 * hash01(seed + u * 7 + v * 3) : 0), pz), uv: [px * 2, pz * 2], c: c.clone().multiplyScalar(0.86 + 0.24 * hash01(seed + Math.round(u * 4) * 3 + Math.round(v * 4) * 11)) }; });
    const rim = [...range(-1, 1, n).map((k): [number, number] => at(k, 1)), ...range(1, -1, n).slice(1).map((k): [number, number] => at(1, k)), ...range(1, -1, n).slice(1).map((k): [number, number] => at(k, -1)), ...range(-1, 1, n).slice(1).map((k): [number, number] => at(-1, k))];
    for (let i = 0; i < rim.length - 1; i++) { const [p, q] = [rim[i], rim[i + 1]]; b.quad(m.bronze, v3(p[0], 0, p[1]), v3(q[0], 0, q[1]), v3(q[0], h * 0.82, q[1]), v3(p[0], h * 0.82, p[1]), c, 1, [0, 0], [0.62, 0.86]); }
  });
}
/** Gegossener Barren entlang X, oben schmaler; Unterseite bei y = 0. */
export function bar(t: UrzeitBuilder, m: BronzeMaterials, local: THREE.Matrix4, w: number, h: number, d: number, tone: number, seed: number) {
  const { b } = t, c = shade(tone, seed, 0.1), k = 0.72, e = h * 0.35;
  b.within(local, () => {
    const lo = [v3(-w / 2, 0, d / 2), v3(w / 2, 0, d / 2), v3(w / 2, 0, -d / 2), v3(-w / 2, 0, -d / 2)], hi = [v3(-w / 2 + e, h, (d / 2) * k), v3(w / 2 - e, h, (d / 2) * k), v3(w / 2 - e, h, (-d / 2) * k), v3(-w / 2 + e, h, (-d / 2) * k)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad(m.bronze, lo[i], lo[j], hi[j], hi[i], c, 1, [0, 0], [0.7, 0.96]); }
    b.quad(m.bronze, hi[0], hi[1], hi[2], hi[3], c.clone().multiplyScalar(1.08));
    if (t.hi && w > 0.3) b.quad(m.bronze, v3(-w * 0.2, h + 0.002, d * 0.16), v3(w * 0.2, h + 0.002, d * 0.16), v3(w * 0.2, h + 0.002, -d * 0.16), v3(-w * 0.2, h + 0.002, -d * 0.16), c.clone().multiplyScalar(0.8));
  });
}

// ── Tiegel, Zange, Blasebalg ────────────────────────

/** Schmelztiegel aus Ton mit Ausguss, leer; Ursprung = Boden. */
export function crucible(t: UrzeitBuilder, at: V, r: number, seed: number, tone = 0xc98a62) {
  const { b, m, hi } = t, c = shade(tone, seed, 0.08), soot = new THREE.Color(0x5c4840);
  b.within(frame(at, hash01(seed) * TAU), () => b.grid(m.stone, range(0, TAU, hi ? 18 : 6), [0, 1, 2, 3, 4, 5], (a, k) => {
    const [q, y] = ([[0.45, 0], [0.86, 0.35], [1, 0.95], [0.86, 1], [0.7, 0.42], [0.001, 0.3]] as const)[k], beak = k > 1 && k < 4 ? 1 + 0.32 * Math.exp(-Math.pow(Math.atan2(Math.sin(a), Math.cos(a)) / 0.3, 2)) : 1;
    return { p: pol(a, q * r * beak, y * r * 1.05), uv: [a * 0.3, k * 0.2], c: k > 3 ? soot : c.clone().lerp(soot, 0.4 * hash01(seed + Math.floor(a * 3))) };
  }, { closed: true }));
}
/** Lange Holzzange von `p` (Griffe) nach `q` (Maul). */
export function tongs(t: UrzeitBuilder, m: BronzeMaterials, p: V, q: V, side: V, seed: number) {
  for (const s of [-1, 1]) {
    t.tube(t.m.wood, [0, 0.35, 0.7].map((k) => p.clone().lerp(q, k).addScaledVector(side, s * lerp(0.1, 0.0, k / 0.7))), 0.017, v3(0, 1, 0), shade(WOOD_LIGHT, seed + s), { sides: t.hi ? 6 : 3 });
    t.tube(m.bronze, [0.68, 0.82, 0.93, 1].map((k, i) => p.clone().lerp(q, k).addScaledVector(side, -s * [0, 0.06, 0.07, 0.02][i])), 0.015, v3(0, 1, 0), shade(BRONZE, seed), { sides: t.hi ? 6 : 3 });
  }
}
/** Topfgebläse ohne Haut: Tonwanne und Düse nach +Z (Länge `pipe`); die Lederhaut bewegt sich eigens (`bellowsSkin`). */
export function bellowsPot(t: UrzeitBuilder, r: number, h: number, pipe: number, seed: number) {
  const { b, m, hi } = t, clay = shade(0xe0a878, seed, 0.06);
  b.lathe(m.stone, [[r * 0.9, 0], [r * 1.05, h * 0.5], [r, h], [r * 1.09, h + 0.03], [r * 0.9, h + 0.04]], 20, (_a, k) => (k === 3 ? shade(0xb5482c, seed, 0.05) : clay));
  t.coil(v3(0, h - 0.04, 0), v3(0, 1, 0), r * 1.02, 3, 0.017, seed);
  t.tube(m.stone, [v3(0, h * 0.35, r * 0.85), v3(0, h * 0.36, r + pipe * 0.55), v3(0, h * 0.3, r + pipe)], (k) => lerp(0.1, 0.06, k), v3(0, 1, 0), clay, { sides: hi ? 9 : 4, vScale: 1 });
}
/** Lederhaut des Topfgebläses, Drehpunkt = Rand des Topfs; der Griff ragt oben heraus. Bewegt wird die Höhe (`scale.y`). */
export function bellowsSkin(t: UrzeitBuilder, r: number, seed: number) {
  const { b, m, hi } = t, c = shade(0xb9774a, seed, 0.07);
  b.grid(m.hide, range(0, TAU, hi ? 24 : 6), hi ? range(0, 1, 7) : [0, 0.5, 1], (a, k) => { const q = Math.pow(1 - k, 0.75); return { p: pol(a, Math.max(0.03, r * q * (1 + (hi ? 0.07 * Math.sin(a * 9) * Math.sin(k * Math.PI) : 0))), 0.02 + 0.42 * Math.pow(k, 0.8)), uv: [a * 0.4, k * 0.6], c, s: hi ? 0.85 + 0.2 * Math.sin(a * 9 + 1.6) * Math.sin(k * Math.PI) : 1 }; }, { closed: true });
  t.log(v3(-0.16, 0.45, 0), v3(0.16, 0.45, 0), 0.026, 0.024, { mat: m.wood, tint: shade(WOOD_DARK, seed), seed, seg: 7, rings: 1 });
}

// ── Glut ────────────────────────────────────────────

const molten = new THREE.MeshBasicMaterial({ vertexColors: true });
/** Flüssiges Metall als Fläche: Vieleck gegen den Uhrzeigersinn von oben, leuchtet am Rand dunkler. */
export interface Melt { at: V; ry?: number; shape: Array<[number, number]> }
export const disc = (r: number, n = 14): Array<[number, number]> => range(0, TAU, n).slice(1).map((a) => [Math.sin(a) * r, Math.cos(a) * r]);
export const strip = (w: number, d: number): Array<[number, number]> => [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];
/** Netz aus glühenden Flächen, für einen festen Ort oder an einem bewegten Teil. */
export function meltMesh(pools: Melt[]): THREE.Group {
  const b = new PartBin(), core = new THREE.Color(0xffd27a), rim = new THREE.Color(0xf07018), up = v3(0, 1, 0);
  for (const q of pools) b.within(frame(q.at, q.ry ?? 0), () => {
    const n = q.shape.length, mid = q.shape.reduce((s, [x, z]) => s.add(v3(x / n, 0, z / n)), v3(0, 0, 0)), put = (p: V, c: THREE.Color) => b.vertex(molten, p, up, 0, 0, c);
    for (let i = 0; i < n; i++) {
      const [p, r] = [q.shape[i], q.shape[(i + 1) % n]].map(([x, z]) => v3(x, 0, z)), pi = p.clone().lerp(mid, 0.35), ri = r.clone().lerp(mid, 0.35);
      put(p, rim); put(r, rim); put(ri, core); put(p, rim); put(ri, core); put(pi, core); put(pi, core); put(ri, core); put(mid, core);
    }
  });
  const g = b.build([molten]);
  g.traverse((o) => { o.receiveShadow = false; });
  live(g);
  return g;
}
export function melt(g: THREE.Group, _daylight: DaylightState, anims: Anim[], pools: Melt[]) {
  g.add(meltMesh(pools));
  anims.push((t) => molten.color.setScalar(0.95 + 0.08 * Math.sin(t * 2.3) + 0.04 * Math.sin(t * 7.1 + 1)));
}
/** Schlacke: dunkle, blasige Brocken mit glasigem Schimmer. */
export const slagHeap = (t: UrzeitBuilder, m: BronzeMaterials, at: V, R: number, H: number, n: number, seed: number) => oreHeap(t, m, at, R, H, n, seed, SLAG, 0x8a8290);
/** Weiche Kante für Bodenfarben: 1 im Kreis, 0 außerhalb. */
export const spot = (x: number, z: number, cx: number, cz: number, r: number) => 1 - smoothstep(Math.hypot(x - cx, z - cz), r * 0.5, r);
