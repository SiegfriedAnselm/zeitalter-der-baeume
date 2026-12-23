// Gemeinsame Teile für Glas (zuerst Glashütte und Linsenschleiferei der Renaissance): zähe, glühende Schmelze, durchsichtiges Glas, das vom
// Orange bis klar erkaltet, die Glasblase am Ende der Pfeife mit veränderlicher Form, die Klappform dazu und ein beweglicher Schlauch.
import * as THREE from 'three';
import { live, type Anim } from '../models';
import type { AntikBin } from './antike';
import { material } from './fliessen';
import { PartBin, range, shade, TAU, v3, type V } from './teile';

const { clamp, lerp } = THREE.MathUtils;

/** Helles, leicht grünliches Glas. */
export const GLASS = 0xa9dccb;

/** Glut von 0 (kalt) über Rot und Orange bis 1 (gelbweiß). */
const HEAT = /* glsl */ `
vec3 glasGlut(float h) {
  vec3 c = mix(vec3(0.0), vec3(0.42, 0.04, 0.0), smoothstep(0.0, 0.25, h));
  c = mix(c, vec3(1.1, 0.24, 0.01), smoothstep(0.25, 0.6, h));
  return mix(c, vec3(1.5, 0.68, 0.12), smoothstep(0.6, 1.0, h));
}`;

// ── Schmelze ────────────────────────────────────────

/** Glasschmelze in Rinne, Becken und Hafen: zäh, glatt, mit langsam ziehenden hellen Schlieren (`uv` = quer, Meter ab der Quelle). */
export function meltMaterial(anims: Anim[], speed: number, heat = 0.92): THREE.Material {
  const u = { uTime: { value: 0 }, uHeat: { value: heat } };
  anims.push((t) => { u.uTime.value = (t * speed) % 4096; });
  return material(0x3a1606, u, 'glas-schmelze', `uniform float uHeat;${HEAT}`, `
    vec2 q = vec2(vFlow.x * 7.0, (vFlow.y - uTime) * 3.0);
    float n = 0.62 * flowNoise(q + 0.7 * flowNoise(q * 0.6 + 4.0)) + 0.38 * flowNoise(q * 2.1 + 9.0);
    totalEmissiveRadiance += glasGlut(clamp(uHeat + 0.42 * (n - 0.5), 0.0, 1.0));`, { roughness: 0.18, envMapIntensity: 0.8 });
}

/** Gemenge im Hafen: heller Sand, der von unten her zu Schmelze wird (`set` 0 = frisch, 1 = geschmolzen). */
export function batchMaterial(): { mat: THREE.Material; set: (k: number) => void } {
  const u = { uTime: { value: 0 }, uMelt: { value: 0 } };
  return {
    mat: material(0xf0dcb0, u, 'glas-gemenge', `uniform float uMelt;${HEAT}`, `
      float k = smoothstep(0.0, 0.35, uMelt * 1.35 - flowNoise(vFlow * 17.0) * 0.35);
      diffuseColor.rgb = mix(diffuseColor.rgb * (0.85 + 0.3 * flowNoise(vFlow * 60.0)), vec3(0.2, 0.08, 0.02), k);
      totalEmissiveRadiance += k * glasGlut(0.5 + 0.4 * uMelt);`, { roughness: 0.8 }),
    set: (k) => { u.uMelt.value = k; },
  };
}

// ── Glas ────────────────────────────────────────────

export interface Glass { mat: THREE.MeshStandardMaterial; /** Hitze 0…1 und Mattheit 0 (blank) … 1 (rau geschliffen). */ set: (heat: number, matt?: number) => void }
/** Durchsichtiges Glas: am Rand dichter als in der Mitte, heiß fast undurchsichtig und glühend. Jedes Stück mit eigener Hitze braucht sein eigenes. */
export function glassMaterial(tint = GLASS): Glass {
  const u = { uHeat: { value: 0 }, uMatt: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.1, envMapIntensity: 1.2, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uHeat, uMatt;${HEAT}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.9, uMatt);').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float glasRand = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 1.7), glasHeiss = smoothstep(0.02, 0.45, uHeat);
      diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.92), 0.55 * uMatt), vec3(0.3, 0.1, 0.03), glasHeiss);
      diffuseColor.a = mix(mix(0.2 + 0.68 * glasRand, 0.94, uMatt), 0.96, glasHeiss);
      totalEmissiveRadiance += glasGlut(uHeat) * (1.0 - 0.3 * glasRand);`);
  };
  mat.customProgramCacheKey = () => 'glas-klar';
  return { mat, set: (h, m = 0) => { u.uHeat.value = h; u.uMatt.value = m; } };
}

/** Umriss eines geblasenen Stücks: `u` 0 = an der Pfeife, 1 = Boden → [Radius, Tiefe unter der Pfeife]. */
type Outline = (u: number) => [number, number];
const round = (u: number, L: number, R: number, neck: number): [number, number] => { const a = u * Math.PI; return [Math.max(neck * (1 - u) ** 3, R * Math.sin(a) ** 0.8 * (0.82 + 0.18 * u)), (L * (1 - Math.cos(a))) / 2]; };
/** Glasposten, wie er aus dem Becken kommt; langt ab `L` durch. */
export const GATHER: Outline = (u) => round(u, 0.15, 0.056, 0.022);
/** Erste Blase. */
export const BUBBLE: Outline = (u) => round(u, 0.25, 0.102, 0.026);
/** Fertige Flasche: Mündungsring, Hals, Schulter, Bauch, eingestochener Boden. */
const FLASK_PTS: Array<[number, number]> = [[0.03, 0], [0.042, 0.004], [0.042, 0.02], [0.029, 0.026], [0.027, 0.07], [0.03, 0.115], [0.055, 0.145], [0.098, 0.172], [0.12, 0.205], [0.124, 0.25], [0.12, 0.3], [0.112, 0.332], [0.09, 0.34], [0.05, 0.325], [0.001, 0.31]];
export const FLASK_H = 0.34, FLASK_R = 0.124;
export const FLASK: Outline = (u) => { const q = clamp(u, 0, 1) * (FLASK_PTS.length - 1), i = Math.min(FLASK_PTS.length - 2, Math.floor(q)), f = q - i, [a, b] = [FLASK_PTS[i], FLASK_PTS[i + 1]]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; };

const ROWS = FLASK_PTS.length - 1, SEG = 24;
/** Glasstück unter der Pfeife (Ursprung = Pfeifenende, hängt nach unten), dessen Form sich ändert. */
export function blown(g: THREE.Object3D, mat: THREE.Material): { mesh: THREE.Mesh; shape: (a: Outline, b: Outline, k: number, size?: number, sag?: number) => void } {
  const pos = new Float32Array((ROWS + 1) * (SEG + 1) * 3), index: number[] = [];
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < SEG; i++) { const o = j * (SEG + 1) + i; index.push(o, o + SEG + 1, o + 1, o + 1, o + SEG + 1, o + SEG + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(index);
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.castShadow = true; mesh.renderOrder = 3; live(mesh); g.add(mesh);
  return {
    mesh,
    shape: (a, b, k, size = 1, sag = 0) => {
      for (let j = 0; j <= ROWS; j++) {
        const p = a(j / ROWS), q = b(j / ROWS), r = lerp(p[0], q[0], k) * size, d = lerp(p[1], q[1], k) * size * (1 + sag);
        for (let i = 0; i <= SEG; i++) { const e = (i / SEG) * TAU, o = (j * (SEG + 1) + i) * 3; pos[o] = Math.sin(e) * r; pos[o + 1] = -d; pos[o + 2] = Math.cos(e) * r; }
      }
      geo.getAttribute('position').needsUpdate = true; geo.computeVertexNormals();
    },
  };
}
/** Fertige Flasche als festes Netz, steht auf dem Ursprung. */
export const flaskGeometry = () => new THREE.LatheGeometry(FLASK_PTS.map(([r, d]) => new THREE.Vector2(r, FLASK_H - d)).reverse(), SEG);

// ── Klappform ───────────────────────────────────────

/** Halbe Holzform mit dem Abdruck der Flasche; Mitte der Form im Ursprung (Boden innen y = 0), die Hälfte liegt auf der Seite `side` · X. */
export function mouldHalf(b: AntikBin, wood: THREE.Material, iron: THREE.Material, side: 1 | -1, seed: number) {
  const R = 0.2, y0 = -0.05, y1 = FLASK_H - 0.035, n = b.far ? 4 : 14, as = range(0, Math.PI, n), P = (a: number, r: number, y: number) => v3(side * Math.sin(a) * r, y, Math.cos(a) * r);
  const inner = range(0, 1, b.far ? 5 : 20).map((k) => lerp(0.004, y1, k)), at = (y: number) => { let best = 0.03; for (let k = 0; k <= 1; k += 0.01) { const [r, d] = FLASK(k); if (Math.abs(FLASK_H - d - y) < 0.006) best = Math.max(best, r + 0.004); } return best; }, prof = inner.map((y): [number, number] => [at(y), y]);
  const outer = shade(0xa8744a, seed), char = shade(0x6a4630, seed + 1), flip = side < 0;
  b.grid(wood, as, [y0, y1], (a, y) => ({ p: P(a, R, y), uv: [a * R, y], c: outer }), { flip });
  b.grid(wood, as, prof.map((_, i) => i), (a, i) => ({ p: P(a, prof[i][0], prof[i][1]), uv: [a * 0.1, prof[i][1]], c: char }), { flip: !flip });
  b.grid(wood, as, [0, 1], (a, k) => ({ p: P(a, k ? prof[prof.length - 1][0] : R, y1), uv: [a * 0.2, k * 0.1], c: outer }), { flip });
  b.grid(wood, as, [0, 1], (a, k) => ({ p: P(a, k ? 0 : prof[0][0], 0.004), uv: [a * 0.2, k * 0.1], c: char }), { flip });
  b.grid(wood, as, [0, 1], (a, k) => ({ p: P(a, k ? R : 0, y0), uv: [a * 0.2, k * 0.1], c: outer }), { flip });
  // Trennflächen vorn und hinten
  const cut: Array<[number, number]> = [[0, y0], [0, 0.004], ...prof];
  for (const z of [0, Math.PI]) b.grid(wood, [0, 1], cut.map((_, i) => i), (k, i) => { const r = k ? R : cut[i][0]; return { p: P(z, r, cut[i][1]), uv: [r, cut[i][1]], c: outer }; }, { flip: (z === 0) !== (side > 0) });
  if (!b.far) for (const y of [0.04, 0.24]) b.grid(iron, as, [0, 1, 2, 3], (a, k) => ({ p: P(a, R + (k === 1 || k === 2 ? 0.012 : 0), y + (k < 2 ? -0.018 : 0.018)), uv: [a, k], c: new THREE.Color(0x6d757d) }), { flip });
}

// ── Schlauch ────────────────────────────────────────

/** Lederschlauch, der jedem Weg folgt; alle Wege brauchen gleich viele Punkte (`n` + 1). */
export function hose(g: THREE.Object3D, mat: THREE.Material, r: number, n: number, sides = 8): (path: (k: number) => V) => void {
  const pos = new Float32Array((n + 1) * (sides + 1) * 3), index: number[] = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < sides; i++) { const o = j * (sides + 1) + i; index.push(o, o + 1, o + sides + 1, o + 1, o + sides + 2, o + sides + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(index);
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; live(mesh); g.add(mesh);
  return (path) => {
    const pts = range(0, 1, n).map(path); let side = v3(0, 0, 1);
    pts.forEach((p, j) => {
      const d = pts[Math.min(n, j + 1)].clone().sub(pts[Math.max(0, j - 1)]).normalize(); side = side.clone().addScaledVector(d, -side.dot(d)).normalize(); const up = d.clone().cross(side), q = r * (1 + 0.1 * (j % 2));
      for (let i = 0; i <= sides; i++) { const e = (i / sides) * TAU, o = (j * (sides + 1) + i) * 3; pos[o] = p.x + (side.x * Math.cos(e) + up.x * Math.sin(e)) * q; pos[o + 1] = p.y + (side.y * Math.cos(e) + up.y * Math.sin(e)) * q; pos[o + 2] = p.z + (side.z * Math.cos(e) + up.z * Math.sin(e)) * q; }
    });
    geo.getAttribute('position').needsUpdate = true; geo.computeVertexNormals();
  };
}

// ── Auslagen ────────────────────────────────────────

const WARES: Array<Array<[number, number]>> = [
  FLASK_PTS.map(([r, d]): [number, number] => [r, FLASK_H - d]).reverse(),
  [[0.001, 0.012], [0.06, 0], [0.062, 0.02], [0.014, 0.04], [0.012, 0.1], [0.03, 0.125], [0.064, 0.17], [0.07, 0.26], [0.066, 0.26], [0.06, 0.175], [0.001, 0.135]],
  [[0.001, 0.006], [0.055, 0], [0.062, 0.1], [0.072, 0.17], [0.067, 0.17], [0.056, 0.1], [0.05, 0.016], [0.001, 0.02]],
  [[0.001, 0.02], [0.07, 0], [0.13, 0.07], [0.14, 0.14], [0.11, 0.22], [0.045, 0.27], [0.035, 0.36], [0.055, 0.4], [0.048, 0.4], [0.03, 0.36], [0.001, 0.27]],
];
const TINTS = [GLASS, 0x7fc4d8, 0x8fc27a, 0xd8a85a, 0xb888c8];
const cache = new Map<number, THREE.Material>();
/** Buntes, stehendes Glas (Auslage, Regal) als eigene Netze: `at` = Standpunkte, `kind` 0 Flasche, 1 Kelch, 2 Becher, 3 Karaffe. */
export function wares(g: THREE.Object3D, list: Array<{ at: V; kind: number; tint?: number; size?: number }>) {
  const bins = new Map<number, PartBin>();
  for (const q of list) {
    const tint = (q.tint ?? 0) % TINTS.length, b = bins.get(tint) ?? new PartBin(), s = q.size ?? 1, mat = cache.get(tint) ?? glassMaterial(TINTS[tint]).mat;
    bins.set(tint, b); cache.set(tint, mat);
    b.within(new THREE.Matrix4().makeTranslation(q.at.x, q.at.y, q.at.z).scale(v3(s, s, s)), () => b.lathe(mat, WARES[q.kind], 20, () => new THREE.Color(0xffffff)));
  }
  for (const b of bins.values()) { const o = b.build(); o.traverse((m) => { m.renderOrder = 3; live(m); }); g.add(o); }
}
