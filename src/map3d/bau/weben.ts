// Gemeinsame Teile für alles, was webt (zuerst Weberei und Webstube der Bronzezeit), gedacht auch für Walkmühle, Färberei und Spinnerei:
// ein Webstuhl, an dem das Tuch Schuss für Schuss wächst und sich aufrollt, wehende Tücher, Ballen, Garnstränge, Knäuel und Wollhaufen.
// Lage am Webstuhl: X quer, das Tuch hängt vom Tuchbaum (Ursprung) nach -Y, +Z zeigt zum Weber. Für einen liegenden Webstuhl das Ganze kippen.
import * as THREE from 'three';
import { live, type Anim } from '../models';
import type { BronzeMaterials } from './bronze';
import { cycle, track } from './fliessen';
import { hash01, type BauKit } from './kit';
import { frame, partMaterials, pol, range, shade, TAU, v3, type V } from './teile';
import type { UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;
const X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);

export const WOOL = { madder: 0xc4472e, ochre: 0xeaa93a, teal: 0x4f9490, cream: 0xf8ebcf, brown: 0x7a4a34 };
export const LINEN = { white: 0xfbf5e6, raw: 0xe6d3a6, blue: 0x3f78a4 };
/** Setzt eine Gruppe an die Stelle eines `frame`. */
export function place(o: THREE.Object3D, m: THREE.Matrix4) { m.decompose(o.position, o.quaternion, o.scale); return o; }

// ── Webstuhl ────────────────────────────────────────

export interface Loom {
  /** Breite des Tuchs, Länge der Kette vom Tuchbaum bis zu ihrem Ende. */
  w: number; warp: number;
  /** Fertiges Stück zu Beginn und Zuwachs je Durchgang (40 Schüsse, ein Musterlauf); danach wickelt der Tuchbaum den Zuwachs auf. */
  start: number; grow: number;
  /** Sekunden je Schuss und für das Aufrollen. */
  pass: number; wind: number;
  /** Radius der Tuchrolle; Abstand des Litzenstabs vom Tuchbaum. */
  roll: number; heddle: number;
  pattern: 'wool' | 'linen' | 'reed'; threads: number; yarn: number;
}
const ROWS = 40;
export interface LoomState { /** Unterkante des Tuchs. */ fell: number; woven: number; shuttle: number; dir: number; /** Fach: −1…1. */ shed: number; turn: number; /** Anschlag nach jedem Schuss. */ beat: number }
/** Stand des Webstuhls zur Zeit `t`: Schiffchen hin und her, nach 40 Schüssen rollt der Tuchbaum das fertige Stück auf. */
export function loomState(o: Loom, time: number): LoomState {
  const T = ROWS * o.pass + o.wind, t = cycle(time, T), round = Math.floor(time / T), row = Math.min(ROWS, Math.floor(t / o.pass)), k = t / o.pass - row, h = o.grow / ROWS, winding = row >= ROWS;
  const dir = row % 2 ? -1 : 1, go = winding ? 0 : smoothstep(k, 0.18, 0.72), rolled = winding ? smoothstep(t, ROWS * o.pass + 0.4, T - 0.3) : 0;
  return {
    fell: o.start + row * h - rolled * o.grow, woven: row * h, dir, shuttle: winding ? -1 : dir * (go * 2 - 1),
    shed: winding ? 0 : dir * track(k, [[0, 0], [0.15, 1], [0.76, 1], [0.95, 0]]), turn: -((round + rolled) * o.grow) / o.roll, beat: winding ? 0 : track(k, [[0.76, 0], [0.86, 1], [0.98, 0]]),
  };
}

const PATTERN = {
  // Rot, Ocker, Blaugrün und Creme: Rauten, Zickzack und Streifen
  wool: `
    vec3 red = vec3(0.56, 0.066, 0.03), dark = vec3(0.19, 0.045, 0.028), och = vec3(0.83, 0.40, 0.045), cream = vec3(0.93, 0.82, 0.60), teal = vec3(0.08, 0.30, 0.28);
    vec3 c = red;
    if (r > 3.5 && r < 6.5) c = r > 4.5 && r < 5.5 ? dark : cream;
    else if (r > 6.5 && r < 18.5) { float q = abs(mod(col, 12.0) - 6.0) + abs(r - 12.5); c = q < 1.6 ? red : q < 3.2 ? och : q < 5.2 ? teal : cream; }
    else if (r > 18.5 && r < 21.5) c = r > 19.5 && r < 20.5 ? dark : cream;
    else if (r > 23.5 && r < 32.5) c = mod(r + abs(mod(col, 8.0) - 4.0), 6.0) < 3.0 ? och : dark;
    else if (r > 34.5 && r < 36.5) c = teal;
    if (edge < 2.5) c = edge < 1.5 ? dark : och;`,
  // Fast weiß, mit schmalen blauen Streifen und ein paar Lotosspitzen
  linen: `
    vec3 blue = vec3(0.045, 0.16, 0.34), raw = vec3(0.75, 0.59, 0.33);
    vec3 c = vec3(0.95, 0.90, 0.77);
    if ((r > 1.5 && r < 4.5) || (r > 14.5 && r < 17.5)) c = blue;
    else if ((r > 5.5 && r < 6.5) || (r > 12.5 && r < 13.5)) c = raw;
    else if (r > 7.5 && r < 11.5) c = abs(mod(col, 6.0) - 3.0) < (r - 7.5) * 0.7 ? blue : c;
    if (edge > 1.5 && edge < 3.5) c = blue;`,
  // Schilfmatte: strohgelb im Körper, mit rotem Band und grünen Winkeln
  reed: `
    vec3 pale = vec3(0.86, 0.66, 0.30), warm = vec3(0.70, 0.46, 0.15), red = vec3(0.55, 0.13, 0.05), green = vec3(0.30, 0.36, 0.10);
    vec3 c = mod(col + r, 4.0) < 2.0 ? pale : warm;
    if (r > 5.5 && r < 8.5) c = red;
    else if (r > 18.5 && r < 27.5 && mod(r + abs(mod(col, 10.0) - 5.0), 5.0) < 2.0) c = green;
    if (edge < 1.5) c = red;`,
};

/** Bewegte Teile des Webstuhls: wachsendes Tuch samt Rolle, Kettfäden im Fach, Schiffchen mit Garn. `g` = Gruppe an der Stelle des Tuchbaums. */
export function loomWork(g: THREE.Object3D, anims: Anim[], o: Loom) {
  live(g);
  const h = o.grow / ROWS, u = { uFell: { value: o.start }, uShift: { value: 0 }, uShuttle: { value: 0 }, uDir: { value: 1 }, uHalf: { value: o.w / 2 }, uRow: { value: h }, uCol: { value: o.w / 60 } };
  const cloth = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.95 });
  cloth.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWeave;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWeave = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWeave;\nuniform float uFell, uShift, uShuttle, uDir, uHalf, uRow, uCol;').replace('#include <color_fragment>', `#include <color_fragment>
      // Der laufende Schuss liegt erst dort, wo das Schiffchen schon war
      float done = uFell + (vWeave.x * uDir < uShuttle * uDir ? uRow : 0.0);
      if (vWeave.y > done) discard;
      float s = (vWeave.y + uShift) / uRow, x = vWeave.x / uCol, r = mod(floor(s), ${ROWS}.0) + 0.5, col = floor(abs(x)), edge = floor((uHalf - abs(vWeave.x)) / uCol) + 0.5;
      ${PATTERN[o.pattern]}
      // Bindung: Schuss liegt abwechselnd über und unter der Kette; aus der Ferne ruhig
      float fine = clamp(1.4 - (fwidth(s) + fwidth(x)) * 1.6, 0.0, 1.0), over = mod(floor(s) + floor(x), 2.0);
      float bump = mix(0.72, 1.06, pow(sin(fract(s) * 3.14159), 0.5)) * mix(0.86, 1.05, over * sin(fract(x) * 3.14159));
      diffuseColor.rgb = c * mix(0.92, bump, fine) * (0.94 + 0.12 * fract(sin(floor(s) * 12.9898) * 43758.5453));`);
  };
  cloth.customProgramCacheKey = () => `weben-${o.pattern}`;
  const surface = (us: number[], vs: number[], fn: (x: number, d: number) => V) => {
    const pos: number[] = [], uv: number[] = [], index: number[] = [], n = us.length;
    vs.forEach((d, j) => us.forEach((x, i) => { const p = fn(x, d); pos.push(p.x, p.y, p.z); uv.push(x, d); if (i && j) { const k = j * n + i; index.push(k - n - 1, k - n, k - 1, k - 1, k - n, k); } }));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(index); geo.computeVertexNormals();
    const q = new THREE.Mesh(geo, cloth); q.receiveShadow = true; live(q); g.add(q);
  };
  const half = o.w / 2, bow = (x: number) => 0.012 * Math.sin(x * 7);
  surface(range(-half, half, 12), range(0, o.start + o.grow + h, 6), (x, d) => v3(x, -d, bow(x) * smoothstep(d, 0, 0.3)));
  // Rolle: vorn läuft das Tuch hinauf und nach hinten um den Baum
  surface([-half, half], range(0, -TAU * o.roll, 18), (x, d) => v3(x, Math.sin(-d / o.roll) * o.roll, -o.roll + Math.cos(d / o.roll) * o.roll));

  // Kette: jeder zweite Faden folgt dem Litzenstab
  const n = o.threads, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 5 * 2 * 3), index: number[] = [], tw = o.w / n * 0.26;
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const k = (i * 5 + j) * 2; index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(index);
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(range(1, n * 10, n * 10 - 1).flatMap(() => [0, 0, 1]), 3));
  const warp = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: o.yarn, side: THREE.DoubleSide, roughness: 0.9 }));
  warp.frustumCulled = false; live(warp); g.add(warp);

  // Schiffchen: Holz mit Garnspule
  const boat = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0xd9a566, roughness: 0.7 }), wool = new THREE.MeshStandardMaterial({ color: o.pattern === 'wool' ? WOOL.madder : o.pattern === 'reed' ? 0xe4c578 : LINEN.white, roughness: 0.95 });
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), wood), bobbin = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), wool);
  hull.scale.set(0.2, 0.04, 0.035); bobbin.scale.set(0.095, 0.042, 0.042); bobbin.position.z = 0.014;
  for (const q of [hull, bobbin]) { q.castShadow = true; live(q); boat.add(q); }
  live(boat); g.add(boat);

  anims.push((time) => {
    const s = loomState(o, time);
    u.uFell.value = s.fell; u.uShift.value = s.woven - s.fell; u.uShuttle.value = s.shuttle * half * 1.02; u.uDir.value = s.dir;
    boat.position.set(s.shuttle * (half + 0.1), -s.fell - h - 0.05, 0.035);
    const top = Math.min(s.fell - 0.02, o.heddle - 0.12), shed = Math.max(o.heddle, s.fell + 0.1), ds = [top, lerp(top, shed, 0.55), shed, lerp(shed, o.warp, 0.4), o.warp];
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * o.w, z = (i % 2 ? 1 : -1) * s.shed * 0.055;
      for (let j = 0; j < 5; j++) for (const e of [0, 1]) { const k = ((i * 5 + j) * 2 + e) * 3; pos[k] = x + (e - 0.5) * tw * 2; pos[k + 1] = -ds[j]; pos[k + 2] = -0.012 + z * [0, 0.6, 1, 0.55, 0.3][j]; }
    }
    geo.getAttribute('position').needsUpdate = true;
  });
}

// ── Wehende Tücher ──────────────────────────────────

export interface Sheet { /** Mitte der Oberkante. */ at: V; ry: number; w: number; h: number; color: number; trim?: number; seed: number; /** Stärke des Winds, 1 = üblich. */ wind?: number; /** Farbe des Ahnenbaums als Wappen auf der Vorderseite. */ tree?: number }
/** Tücher an der Leine: oben fest, unten wehen sie in Wellen. Alle in einem Netz, die Bewegung rechnet die Grafikkarte. */
export function clothLine(g: THREE.Object3D, kit: BauKit, anims: Anim[], sheets: Sheet[]) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], hang: number[] = [], index: number[] = [], NX = 12, NY = 10;
  for (const s of sheets) {
    const M = frame(s.at, s.ry), dir = v3(Math.sin(s.ry), 0, Math.cos(s.ry)), c = shade(s.color, s.seed, 0.04), c2 = new THREE.Color(s.trim ?? s.color), base = pos.length / 3;
    const vs = [0, 0.2, 0.4, 0.6, 0.76, 0.838, 0.84, 0.92, 0.922, 1];
    for (let j = 0; j < NY; j++) for (let i = 0; i <= NX; i++) {
      const x = (i / NX - 0.5) * s.w, p = v3(x, -vs[j] * s.h, 0).applyMatrix4(M), q = j === 6 || j === 7 ? c2 : c;
      pos.push(p.x, p.y, p.z); nor.push(dir.x, dir.y, dir.z); uv.push(x, vs[j] * s.h); col.push(q.r, q.g, q.b); hang.push(vs[j], x, s.seed % 40, (s.wind ?? 1) * s.h);
      if (i && j) { const k = base + j * (NX + 1) + i, a = k - NX - 2; index.push(a, k - 1, a + 1, a + 1, k - 1, k); }
    }
    if (s.tree === undefined) continue;
    // Wappen: Stamm, Wurzeln und Laubkugeln, knapp vor dem Tuch und mit demselben Schwung
    const e = new THREE.Color(s.tree), at = (x: number, k: number) => { const p = v3(x, -k * s.h, 0.022).applyMatrix4(M); pos.push(p.x, p.y, p.z); nor.push(dir.x, dir.y, dir.z); uv.push(x, k * s.h); col.push(e.r, e.g, e.b); hang.push(k, x, s.seed % 40, (s.wind ?? 1) * s.h); return pos.length / 3 - 1; };
    const W = s.w, H = W / s.h, strip = (p: number[][]) => { const id = p.map(([x, y]) => at(x * W, 0.4 + y * H)); for (let i = 0; i + 3 < id.length; i += 2) index.push(id[i], id[i + 2], id[i + 1], id[i + 1], id[i + 2], id[i + 3]); };
    strip([[-0.04, -0.1], [0.04, -0.1], [-0.045, 0.15], [0.045, 0.15], [-0.06, 0.3], [0.06, 0.3]]);
    for (const d of [-1, 1]) strip(d < 0 ? [[-0.06, 0.24], [0.02, 0.27], [-0.21, 0.38], [-0.17, 0.42]] : [[-0.02, 0.27], [0.06, 0.24], [0.17, 0.42], [0.21, 0.38]]);
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.27 * Math.sqrt((i + 0.4) / 13), x = Math.cos(a) * r * 1.15, y = -0.22 + Math.sin(a) * r * 0.85, o = at(x * W, 0.4 + y * H), ring = Array.from({ length: 8 }, (_, j) => at((x + Math.cos((j / 8) * Math.PI * 2) * 0.062) * W, 0.4 + (y - Math.sin((j / 8) * Math.PI * 2) * 0.062) * H)); ring.forEach((v, j) => index.push(o, v, ring[(j + 1) % 8])); }
  }
  const geo = new THREE.BufferGeometry();
  for (const [n, a, k] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3], ['hang', hang, 4]] as const) geo.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  geo.setIndex(index);
  const u = { uTime: { value: 0 } }, cloth = partMaterials(kit).cloth as THREE.MeshStandardMaterial;
  const bend = (sh: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 hang; uniform float uTime;
      float blow(float k, float x) { float a = hang.z * 1.7; return hang.w * k * (0.055 * sin(uTime * 0.9 + a) + 0.03 + 0.05 * k * sin(x * 4.2 - uTime * 2.6 + a) + 0.028 * sin(x * 9.0 + k * 5.0 - uTime * 4.1 + a * 2.0)); }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      { vec3 side = cross(vec3(0.0, 1.0, 0.0), normal); float b0 = blow(hang.x, hang.y); objectNormal = normalize(normal - side * (blow(hang.x, hang.y + 0.04) - b0) / 0.04 + vec3(0.0, 1.0, 0.0) * (blow(hang.x + 0.04, hang.y) - b0) / 0.05); }`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * blow(hang.x, hang.y);');
  };
  const mat = new THREE.MeshStandardMaterial({ map: cloth.map, normalMap: cloth.normalMap, normalScale: new THREE.Vector2(0.4, 0.4), vertexColors: true, side: THREE.DoubleSide, roughness: 0.95, envMapIntensity: 0.7 });
  mat.onBeforeCompile = bend; mat.customProgramCacheKey = () => 'wehendes-tuch';
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  depth.onBeforeCompile = bend;
  depth.customProgramCacheKey = () => 'wehendes-tuch-schatten';
  const o = new THREE.Mesh(geo, mat);
  o.customDepthMaterial = depth; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
  live(o); g.add(o);
  anims.push((t) => { u.uTime.value = t % 6283; });
}

// ── Garn, Wolle, Ballen ─────────────────────────────

/** Garnknäuel. */
export function yarnBall(t: UrzeitBuilder, at: V, r: number, color: number, seed: number) {
  const { b, m, hi } = t;
  if (!hi) { b.blob(m.wood, at, r, r, r, shade(color, seed), seed, 1, 0); return; }
  b.blob(m.rope, at, r * 0.93, r * 0.93, r * 0.93, shade(color, seed, 0.05).multiplyScalar(0.7), seed, 1, 0, 10, 7);
  for (let j = 0; j < 6; j++) { const n = v3(hash01(seed + j) - 0.5, hash01(seed + j + 9) - 0.5, hash01(seed + j + 19) - 0.5).normalize(), [x, z] = t.axes(n); for (let k = -1; k <= 1; k++) { const q = Math.sqrt(1 - k * k * 0.05) * r, c = at.clone().addScaledVector(n, k * r * 0.2); t.tube(m.rope, range(0, TAU, 14).slice(0, 14).map((a) => c.clone().addScaledVector(x, Math.sin(a) * q).addScaledVector(z, Math.cos(a) * q)), r * 0.1, n, shade(color, seed + j * 3 + k, 0.12), { sides: 4, closed: true, vScale: 0.5 / r }); } }
}

/** Garnstrang: hängt als lange Schlaufe vom Ursprung (Stange entlang X) herab, oben über die Stange, unten rund. */
export function hank(t: UrzeitBuilder, len: number, r: number, color: number, seed: number) {
  const { m, hi } = t, n = hi ? 7 : 1, loop = (i: number) => range(0, TAU, hi ? 16 : 7).slice(0, hi ? 16 : 7).map((a) => { const y = Math.cos(a), w = (0.055 + r * 0.6 * smoothstep(-y, -0.9, 0.7)); return v3((i - (n - 1) / 2) * r * 0.3 * (0.6 + 0.4 * -y) + 0.01 * Math.sin(a * 3 + i), 0.03 - (1 - y) * 0.5 * len * (0.97 + hash01(seed + i) * 0.06), Math.sin(a) * w); });
  for (let i = 0; i < n; i++) t.tube(m.rope, loop(i), hi ? r * 0.27 : r * 0.62, X, shade(color, seed + i, 0.1), { sides: hi ? 5 : 4, closed: true, vScale: 3 });
  if (hi) t.coil(v3(0, -len * 0.3, 0), Y, r * 0.95, 3, 0.012, seed);
}

/** Stoffballen: gerolltes Tuch entlang X, liegt auf dem Boden des Systems; an den Enden sieht man die Lagen. */
export function bolt(t: UrzeitBuilder, m: BronzeMaterials, local: THREE.Matrix4, len: number, r: number, color: number, seed: number, stripe?: number) {
  const { b, hi } = t, c = shade(color, seed, 0.05), c2 = new THREE.Color(stripe ?? color), xs = hi ? [-0.5, -0.4, -0.399, -0.34, -0.339, 0, 0.339, 0.34, 0.399, 0.4, 0.5] : [-0.5, -0.4, -0.399, 0.399, 0.4, 0.5];
  b.within(local, () => {
    b.grid(m.cloth, range(0, TAU, hi ? 18 : 6), xs, (a, k) => { const rr = r * (hi ? 1 + 0.02 * Math.sin(a * 2 + k * 9 + seed) : 1), e = Math.abs(k); return { p: v3(k * len, r + Math.cos(a) * rr, -Math.sin(a) * rr), uv: [a * r, k * len], c: hi ? (e > 0.3395 && e < 0.3995 ? c2 : c) : e < 0.4 && e > 0.399 ? c : e >= 0.4 && e < 0.5 ? c2 : c, s: 0.88 + 0.12 * Math.cos(a) }; }, { closed: true, flip: true });
    for (const s of [-1, 1]) {
      b.grid(m.cloth, range(0, TAU, hi ? 18 : 6), [0.001, 1], (a, k) => ({ p: v3((s * len) / 2, r + Math.cos(a) * r * k, -Math.sin(a) * r * k), uv: [a, k * r], c: c.clone().multiplyScalar(0.7) }), { closed: true, flip: s > 0 });
      if (hi) t.tube(m.cloth, range(0, 1, 30).map((k) => v3(s * (len / 2 + 0.003), r + Math.cos(k * 19) * r * (0.1 + k * 0.86), Math.sin(k * 19) * r * (0.1 + k * 0.86))), 0.008, X, c.clone().multiplyScalar(1.06), { sides: 4 });
    }
  });
}

/** Stapel gefalteter Tücher; vorn (+Z) sieht man die runden Falze. */
export function foldedStack(t: UrzeitBuilder, m: BronzeMaterials, local: THREE.Matrix4, w: number, d: number, colors: number[], seed: number, th = 0.085) {
  const { b, hi } = t;
  b.within(local, () => colors.forEach((q, i) => {
    const c = shade(q, seed + i, 0.05), y = i * th, W = w * (0.94 + hash01(seed + i) * 0.1), off = (hash01(seed + i * 3) - 0.5) * 0.05;
    if (!hi) { b.block(m.cloth, off, y + th / 2, 0, W, th, d, c, 'x'); return; }
    b.within(frame(v3(off, y, 0), (hash01(seed + i * 5) - 0.5) * 0.07), () => {
      // drei Lagen je Tuch, vorn gerundet
      for (let k = 0; k < 3; k++) { const h = th / 3, yy = k * h; b.grid(m.cloth, range(-W / 2, W / 2, 6), range(0, 6, 6), (x, e) => { const f = [[-d / 2, 0], [d / 2 - h, 0], [d / 2 - h * 0.3, h * 0.2], [d / 2, h * 0.5], [d / 2 - h * 0.3, h * 0.85], [d / 2 - h, h], [-d / 2, h]][e]; return { p: v3(x, yy + f[1] + (k === 2 && e > 4 ? 0.008 * Math.sin(x * 11 + seed) : 0), f[0]), uv: [x, f[0] + e * 0.05], c, s: e < 3 ? 0.62 : 1 }; }); }
      for (const s of [-1, 1]) b.quad(m.cloth, ...((a: V[]) => (s > 0 ? a : [a[1], a[0], a[3], a[2]]))([v3((s * W) / 2, 0, d / 2 - 0.01), v3((s * W) / 2, 0, -d / 2), v3((s * W) / 2, th, -d / 2), v3((s * W) / 2, th, d / 2 - 0.01)]) as [V, V, V, V], c.clone().multiplyScalar(0.8), 1);
    });
  }));
}

/** Rohe Wolle: weicher Haufen aus Flocken. */
export function woolHeap(t: UrzeitBuilder, at: V, R: number, H: number, seed: number, tones = [0xffe8c2, 0xf3d5a4, 0xfff0d2]) {
  const { b, m, hi } = t, n = hi ? Math.round(R * 52) : 5;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed, k = Math.sqrt((i + 0.4) / n), r = hi ? 0.1 + hash01(seed + i) * 0.055 : R * 0.5, y = H * (1 - k * k) + r * 0.4;
    b.blob(m.stone, pol(a, k * (R - r * 0.6), y).add(at), r * 1.15, r * 0.85, r, shade(tones[i % 3], seed + i, 0.05), seed + i, 0.95, 0.04, 11, 8);
    // Löckchen stehen ab
    if (hi) for (let j = 0; j < 7; j++) { const e = hash01(seed + i * 9 + j) * TAU, f = hash01(seed + i * 5 + j), o = v3(Math.sin(e) * 0.8, 0.3 + f * 0.7, Math.cos(e) * 0.8).normalize(), p = pol(a, k * (R - r * 0.6), y).add(at).addScaledVector(o, r * 0.85); t.tube(m.rope, range(0, 1, 5).map((q) => p.clone().addScaledVector(o, 0.018 + 0.02 * Math.sin(q * 5)).add(v3(Math.cos(q * 6 + e) * 0.024, 0.01 * q, Math.sin(q * 6 + e) * 0.024))), 0.009, Y, shade(tones[j % 3], i + j, 0.05), { sides: 3 }); }
  }
}

/** Webgewicht aus Ton: gelochte Scheibe an ihrer Schnur, Ursprung = Knoten. */
export function loomWeight(t: UrzeitBuilder, at: V, r: number, seed: number) {
  const { b, m, hi } = t, c = shade([0xc98a5e, 0xb8734c, 0xdba376][seed % 3], seed, 0.08);
  b.within(frame(at, (hash01(seed) - 0.5) * 0.5), () => {
    if (hi) t.tube(m.rope, [v3(0, 0.03, 0), v3(0, -0.06, 0)], 0.009, Z, new THREE.Color(WOOL.cream), { sides: 4 });
    b.within(frame(v3(0, -0.05 - r, -0.03), 0, Math.PI / 2), () => b.lathe(m.stone, hi ? [[0.02, 0], [r * 0.85, 0], [r, 0.018], [r, 0.045], [r * 0.85, 0.062], [0.02, 0.062]] : [[r, 0], [r, 0.06], [0.001, 0.06]], hi ? 14 : 15, () => c));
    if (hi) b.blob(m.stone, v3(0, -0.05 - r * 0.55, 0.034), 0.016, 0.016, 0.006, new THREE.Color(0x4a2e20), 1, 1, 0, 6, 3);
  });
}

/** Handspindel mit Wirtel und Garnkegel; Ursprung = Haken oben, hängt nach unten. */
export function spindle(t: UrzeitBuilder, color: number, seed: number) {
  const { b, m, hi } = t;
  b.lathe(m.wood, [[0.012, 0], [0.018, -0.2], [0.014, -0.42], [0.001, -0.45]].reverse() as Array<[number, number]>, hi ? 8 : 12, () => shade(0xe0b478, seed));
  b.lathe(m.rope, [[0.02, -0.34], [0.075, -0.31], [0.066, -0.24], [0.02, -0.1]], hi ? 14 : 15, (_a, k) => shade(color, seed + k, 0.12), 0.12);
  b.lathe(m.stone, [[0.001, -0.39], [0.085, -0.385], [0.095, -0.365], [0.085, -0.345], [0.001, -0.34]], hi ? 16 : 15, (a) => (Math.floor((a / TAU) * 8) % 2 ? shade(0xc4512c, seed) : shade(0xf6ead0, seed)));
}
const spinTime = 7.5;
/** Fadenlänge der Handspindel zur Zeit `t`: sinkt drehend herab, dann wickelt sie den Faden auf und steigt wieder. */
export const spinLength = (t: number, lo: number, hi: number, offset = 0) => track(cycle(t, spinTime, offset), [[0, lo], [5.4, hi], [5.9, hi], [spinTime - 0.1, lo]]);
