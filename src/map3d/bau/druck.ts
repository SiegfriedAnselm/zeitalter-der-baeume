// Gemeinsame Teile der Druck-Gebäude der Renaissance (Papiermühle, Druckerei, Tintenküche): biegsame Papierbogen, bedruckte Seiten,
// Papierstapel, Bücher, Luken mit Laden und unterschlächtiges Wasserrad.
import * as THREE from 'three';
import { live } from '../models';
import type { AntikBin } from './antike';
import { IRON_DARK } from './esse';
import { material } from './fliessen';
import { hash01 } from './kit';
import { chamber, OAK, OAK_DARK, OAK_LIGHT, type Mittel } from './mittelalter';
import { stoneArch, tone, type Bay, type Ren } from './renaissance';
import { archTop, frame, range, shade, TAU, v3, type V } from './teile';

const { lerp } = THREE.MathUtils;

/** Trockenes Papier, nasser Bogen, Papierbrei. */
export const PAPER = 0xfff1d0, PAPER_WET = 0xcdbf9c, PULP = 0xe9dfc6;
/** Blau der Läden und Türen, passend zum Hauptgebäude. */
export const SHUTTER = 0x3f72bb;

// ── Papier ──────────────────────────────────────────

const PAGE = /* glsl */ `
  vec2 q = vec2(vFlow.x / uSize.x + 0.5, vFlow.y / uSize.y);
  vec3 c = mix(uDry, uWetC, uWet) * (0.95 + 0.08 * flowNoise(vFlow * 34.0));
  if (uPrint > 0.0) {
    if (!gl_FrontFacing) q.x = 1.0 - q.x;
    float rows = 26.0, row = floor(q.y * rows), f = fract(q.y * rows), col = floor(q.x * 2.0), x = fract(q.x * 2.0);
    float text = step(0.09, x) * step(x, 0.93) * step(0.26, f) * step(f, 0.72) * step(0.24, flowNoise(vec2(q.x * 74.0 + row * 17.0, row * 5.0)));
    text *= step(q.y, 0.94) * step(0.5, q.y) + step(0.5, q.x) * step(0.2, q.y) * step(q.y, 0.5);
    float head = step(0.18, q.x) * step(q.x, 0.82) * step(0.075, q.y) * step(q.y, 0.135) * step(0.3, flowNoise(vec2(q.x * 26.0, 3.0)));
    // Holzschnitt: Ahnenbaum im Rahmen
    vec2 w = (q - vec2(0.27, 0.34)) / vec2(0.19, 0.14);
    float box = step(max(abs(w.x), abs(w.y)), 1.0), rim = box * step(0.88, max(abs(w.x), abs(w.y)));
    float crown = step(length((w + vec2(0.0, 0.25)) * vec2(1.35, 1.7)) + 0.35 * (flowNoise(w * 7.0) - 0.5), 0.92), trunk = step(abs(w.x) - 0.12 * w.y, 0.09) * step(0.0, w.y);
    float cut = max(rim, box * max(crown * step(0.3, flowNoise(w * 11.0 + 4.0)), trunk));
    float red = step(0.045, q.x) * step(q.x, 0.13) * step(0.505, q.y) * step(q.y, 0.6);
    float ink = clamp(max(max(text, head), cut) * (1.0 - red), 0.0, 1.0);
    float show = (gl_FrontFacing ? 0.88 : 0.12) * uPrint;
    c = mix(c, vec3(0.09, 0.08, 0.09), ink * show);
    c = mix(c, vec3(0.72, 0.13, 0.08), red * show);
  }
  float edge = min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y));
  c *= 0.86 + 0.14 * smoothstep(0.0, 0.03, edge);
  diffuseColor.rgb = c;`;

export interface PaperSheet {
  mesh: THREE.Mesh;
  /** Legt den Bogen: `at(s)` = Mitte der Zeile `s` Meter unter der Oberkante, `side` = Richtung quer (Länge 1). */
  lay: (at: (s: number) => V, side: V) => void;
  /** Nässe 0…1 und Druck 0…1. */
  look: (wet: number, print?: number) => void;
}
/** Biegsamer Papierbogen, Breite `w`, Länge `L`; Vorderseite liegt links der Laufrichtung von `side` × abwärts. */
export function paperSheet(g: THREE.Object3D, w: number, L: number): PaperSheet {
  const n = 10, pos = new Float32Array((n + 1) * 6), uv: number[] = [], index: number[] = [];
  for (let i = 0; i <= n; i++) { for (const e of [-1, 1]) uv.push((e * w) / 2, (i / n) * L); if (i) { const k = i * 2; index.push(k - 2, k, k - 1, k - 1, k, k + 1); } }
  const u = { uTime: { value: 0 }, uWet: { value: 0 }, uPrint: { value: 0 }, uSize: { value: new THREE.Vector2(w, L) }, uDry: { value: new THREE.Color(PAPER) }, uWetC: { value: new THREE.Color(PAPER_WET) } };
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(index);
  const mesh = new THREE.Mesh(geo, material(0xffffff, u, 'druck-bogen', 'uniform float uWet, uPrint;\nuniform vec2 uSize;\nuniform vec3 uDry, uWetC;', PAGE, { roughness: 0.92, emissive: 0x2a2114, envMapIntensity: 0.9 }));
  mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; live(mesh); g.add(mesh);
  return {
    mesh,
    lay: (at, side) => {
      for (let i = 0; i <= n; i++) { const p = at((i / n) * L); for (const [k, e] of [-1, 1].entries()) { const o = i * 6 + k * 3; pos[o] = p.x + (side.x * e * w) / 2; pos[o + 1] = p.y + (side.y * e * w) / 2; pos[o + 2] = p.z + (side.z * e * w) / 2; } }
      geo.getAttribute('position').needsUpdate = true; geo.computeVertexNormals();
    },
    look: (wet, print = 0) => { u.uWet.value = wet; u.uPrint.value = print; },
  };
}
/** Hängender Bogen: oben fest bei `top`, unten vom Wind leicht bewegt; `out` = Richtung, in die er schwingt. */
export const hanging = (top: V, out: V, t: number, seed: number, amount = 1) => (s: number): V => {
  const k = Math.sin(t * 1.3 + seed * 2.1) * 0.6 + Math.sin(t * 2.3 + seed) * 0.4;
  return top.clone().add(v3(0, -s, 0)).addScaledVector(out, (0.05 * k * (s / 0.4) ** 1.5 + 0.012 * Math.sin(s * 14 - t * 2.4 + seed)) * amount);
};

/** Stapel Papier: Ursprung = Mitte unten, Kanten leicht versetzt; `band` = mit Schnur gebunden. */
export function ream({ b, m }: Mittel, w: number, d: number, h: number, seed: number, band = false, color = PAPER) {
  const n = b.far ? 1 : Math.max(2, Math.round(h / 0.035));
  for (let i = 0; i < n; i++) { const j = b.far ? 0 : 0.012, x = (hash01(seed + i) - 0.5) * j * 2, z = (hash01(seed + i + 40) - 0.5) * j * 2; b.slab(m.wood, x - w / 2, x + w / 2, (i / n) * h, ((i + 1) / n) * h - (b.far ? 0 : 0.003), z - d / 2, z + d / 2, shade(color, seed + i, 0.05), { bev: 0, tile: 9, low: 0.9 }); }
  if (band && !b.far) { const c = shade(0xa8794a, seed); b.block(m.wood, 0, h + 0.003, 0, w + 0.03, 0.012, 0.016, c, 'x', 0); b.block(m.wood, 0, h + 0.004, 0, 0.016, 0.012, d + 0.03, c, 'z', 0); for (const s of [-1, 1]) { b.block(m.wood, (s * (w + 0.026)) / 2, h / 2, 0, 0.012, h, 0.016, c, 'y', 0); b.block(m.wood, 0, h / 2, (s * (d + 0.026)) / 2, 0.016, h, 0.012, c, 'y', 0); } }
}
const COVERS = [0x9a3a2c, 0x2f5f9a, 0x3f7a4a, 0xb98438, 0x6a3f6a, 0x7a4a30];
/** Buch, liegt flach: Ursprung = Mitte unten, Rücken nach −X. */
export function book({ b, m }: Ren, w: number, d: number, h: number, seed: number, color = COVERS[Math.floor(hash01(seed) * COVERS.length)]) {
  const c = shade(color, seed, 0.08);
  if (b.far) { b.slab(m.wood, -w / 2, w / 2, 0, h, -d / 2, d / 2, c); return; }
  b.slab(m.wood, -w / 2, w / 2, 0, 0.014, -d / 2, d / 2, c, { bev: 0, under: true }); b.slab(m.wood, -w / 2, w / 2, h - 0.014, h, -d / 2, d / 2, c, { bev: 0.004, under: true });
  b.slab(m.wood, -w / 2, -w / 2 + 0.016, 0.014, h - 0.014, -d / 2, d / 2, c, { bev: 0 }); b.slab(m.wood, -w / 2 + 0.016, w / 2 - 0.014, 0.014, h - 0.014, -d / 2 + 0.012, d / 2 - 0.012, shade(0xf0e2c0, seed, 0.04), { bev: 0, tile: 9 });
  for (const z of [-0.3, 0.3]) b.block(m.gold, -w / 2 - 0.004, h / 2, z * d, 0.012, h * 0.9, 0.018, tone(0xf2c14e), 'y', 0);
}
/** Reihe stehender Bücher auf einem Brett, Rücken nach +Z; von x0 bis x1, Unterkante y, Rücken bei z. */
export function bookRow(M: Ren, x0: number, x1: number, y: number, z: number, seed: number, H = 0.24) {
  const { b } = M;
  if (b.far) { b.slab(M.m.wood, x0, x1, y, y + H * 0.9, z - 0.16, z, tone(COVERS[seed % COVERS.length])); return; }
  for (let x = x0, i = 0; x < x1 - 0.03; i++) { const w = 0.035 + hash01(seed + i) * 0.035, h = H * (0.78 + 0.22 * hash01(seed + i + 9)); if (x + w > x1) break; b.within(frame(v3(x + w / 2, y + h / 2, z - 0.08)).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)).multiply(frame(v3(0, 0, 0), Math.PI / 2)), () => b.within(frame(v3(0, -w / 2, 0)), () => book(M, 0.16, h, w - 0.004, seed + i * 3))); x += w; }
}

// ── Luken ───────────────────────────────────────────

/** Rundbogige Luke für `facade`; dahinter baut `lukeRoom` den Raum. */
export const luke = (x: number, y: number, w: number, h: number, T = 0.2): Bay => ({ x, y, w, h, T, kind: 'open' });
/** Raum hinter der Luke `q` (im System der Wand): etwas breiter und höher als die Luke, mit Schwelle; `fill` stellt den Inhalt hinein (Ursprung = Mitte der Schwelle innen, Tiefe nach −Z). */
export function lukeRoom(M: Mittel, q: Bay, d: number, seed: number, fill: () => void, o: { side?: number; up?: number; tint?: number } = {}) {
  const { b, m } = M, T = q.T ?? 0.2, s = o.side ?? 0.2, x0 = q.x - q.w / 2 - s, x1 = q.x + q.w / 2 + s;
  b.slab(m.stone, q.x - q.w / 2 - 0.06, q.x + q.w / 2 + 0.06, q.y - 0.07, q.y, -T - 0.01, 0.09, tone(0xf0d8a8), { bev: b.far ? 0 : 0.012, under: true });
  chamber(M, x0, x1, q.y - 0.01, q.y + q.h + (o.up ?? 0.15), -T, d, seed, { tint: o.tint });
  if (!b.far) b.within(frame(v3(q.x, q.y, -T)), fill);
}
/** Laden einer Luke mit rundem Kopf, Angel im Ursprung, läuft nach `dir` · X, Unterkante y = 0; `half` = nur eine Hälfte des Bogens. */
export function lukeLeaf({ b, m }: Mittel, dir: 1 | -1, w: number, h: number, half: boolean, seed: number, color = SHUTTER) {
  const n = b.far ? 1 : Math.max(3, Math.round(w / 0.12)), r = half ? w : w / 2, spring = h - r, top = (x: number) => (half ? archTop(w - x, r, spring) : archTop(x - w / 2, r, spring));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * w + 0.002, e = ((i + 1) / n) * w - 0.002, c = shade(color, seed + i, 0.08), P = (x: number, y: number, z: number) => v3(dir * x, y, z), ya = b.far ? h * 0.93 : top(a), ye = b.far ? h * 0.93 : top(e);
    for (const z of [-0.016, 0.016]) { const f = [P(a, 0, z), P(e, 0, z), P(e, ye, z), P(a, ya, z)]; b.quad(m.wood, ...((z > 0) === (dir > 0) ? f : [f[1], f[0], f[3], f[2]]) as [V, V, V, V], c, 0.9); }
    for (const [x, y] of [[a, ya], [e, ye]] as const) { const s = x === a ? -1 : 1, f = [P(x, 0, -0.016), P(x, 0, 0.016), P(x, y, 0.016), P(x, y, -0.016)]; b.quad(m.wood, ...(s * dir < 0 ? f : [f[1], f[0], f[3], f[2]]) as [V, V, V, V], c, 0.9, [0, 0], [0.7, 0.7]); }
  }
  if (!b.far) for (const y of [0.18, 0.74]) for (const z of [-1, 1]) b.block(m.iron, dir * w * 0.45, y * spring + 0.04, z * 0.023, w * 0.8, 0.045, 0.014, new THREE.Color(IRON_DARK), 'x', 0);
}
/** Bogen einer Luke außen, falls die Wand ihn nicht selbst baut. */
export const lukeArch = (R: Ren, r: number, seed: number) => stoneArch(R.b, R.r, r, r * 0.4, 0.1, seed, true);

// ── Wasserrad ───────────────────────────────────────

/** Unterschlächtiges Wasserrad, Achse X, Mitte im Ursprung: glatte Kränze, Speichen, gerade Schaufelbretter. */
export function paddleWheel({ b, m }: Mittel, R: number, w: number, n: number, seed: number) {
  const c = (s: number) => shade(OAK, seed + s, 0.1), P = (a: number, r: number, x: number) => v3(x, Math.cos(a) * r, Math.sin(a) * r), in0 = R * 0.72, in1 = R * 0.88;
  b.within(frame(v3(0, 0, 0), 0, 0, -Math.PI / 2), () => { for (const s of [-1, 1]) { const y = s * (w / 2 - 0.03); b.lathe(m.wood, [[in0, y - 0.035], [in1, y - 0.035], [in1, y + 0.035], [in0, y + 0.035], [in0, y - 0.035]], b.far ? 54 : 48, (a) => shade(OAK, seed + Math.floor((a / TAU) * 12 + 0.01), 0.09)); } });
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, up = P(a + Math.PI / 2, 1, 0); b.beam(m.wood, P(a, R * 0.7, 0), P(a, R, 0), w + 0.04, 0.032, c(i + 50), { up, bevel: 0 }); if (!b.far) for (const s of [-1, 1]) b.beam(m.iron, P(a, in0 + 0.03, s * (w / 2 + 0.006)), P(a, in1 - 0.03, s * (w / 2 + 0.006)), 0.012, 0.07, new THREE.Color(IRON_DARK), { up, bevel: 0 }); }
  for (const s of [-1, 1]) for (let k = 0; k < (b.far ? 4 : 8); k++) { const a = ((k + 0.5) / (b.far ? 4 : 8)) * TAU; b.beam(m.wood, P(a, 0.08, s * (w / 2 - 0.03)), P(a, in0 + 0.02, s * (w / 2 - 0.03)), 0.055, 0.085, shade(OAK_DARK, seed + k + 20, 0.09), { up: P(a + Math.PI / 2, 1, 0), bevel: 0.12 }); }
}

/** Einfacher Tisch: Platte aus Bohlen, vier Beine, Querhölzer; Ursprung = Mitte am Boden, `h` = Oberkante. */
export function table({ b, m }: Mittel, w: number, d: number, h: number, seed: number) {
  const n = b.far ? 1 : Math.max(2, Math.round(d / 0.2));
  for (let i = 0; i < n; i++) b.slab(m.wood, -w / 2, w / 2, h - 0.055, h, lerp(-d / 2, d / 2, i / n) + 0.003, lerp(-d / 2, d / 2, (i + 1) / n) - 0.003, shade(OAK_LIGHT, seed + i, 0.1), { bev: 0.008, under: true });
  for (const x of [-1, 1]) { for (const z of [-1, 1]) b.block(m.wood, x * (w / 2 - 0.08), (h - 0.055) / 2, z * (d / 2 - 0.07), 0.08, h - 0.055, 0.08, shade(OAK_DARK, seed + x + z * 3), 'y', 0.12); if (!b.far) b.block(m.wood, x * (w / 2 - 0.08), 0.2, 0, 0.05, 0.07, d - 0.16, shade(OAK, seed + 9 + x), 'z', 0.1); }
  if (!b.far) b.block(m.wood, 0, h - 0.1, 0, w - 0.2, 0.08, 0.05, shade(OAK, seed + 12), 'x', 0.1);
}
/** Regalbretter quer durch einen Raum: Vorderkante bei `z`, Tiefe `d`. */
export function shelf({ b, m }: { b: AntikBin; m: Mittel['m'] }, x0: number, x1: number, y: number, z: number, d: number, seed: number) { b.slab(m.wood, x0, x1, y - 0.03, y, z - d, z, shade(OAK, seed, 0.08), { bev: 0, under: true }); }
export const spin = (n: number) => range(0, TAU, n).slice(0, -1);
