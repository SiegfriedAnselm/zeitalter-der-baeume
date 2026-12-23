// Was fließt und rutscht (zuerst Minen, Schmelze und Gießerei der Bronzezeit), alles als Effekt über dem festen Modell: Wasser in Rinnen,
// flüssiges Metall, das vorläuft, eine Form füllt und erkaltet, und Brocken, die einen Weg hinunterrutschen. Gedacht auch für Mühlbach,
// Rennofen, Stahlwerk und Goldwäsche. Bahnen tragen in `uv` (quer, Meter ab der Quelle), Formen ihre Lage in der Ebene XZ.
import * as THREE from 'three';
import { live, type Anim } from '../models';
import { hash01 } from './kit';
import { shade, v3, type V } from './teile';

const { clamp, lerp } = THREE.MathUtils;

const NOISE = /* glsl */ `
varying vec2 vFlow;
uniform float uTime;
float flowHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float flowNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(flowHash(i), flowHash(i + vec2(1, 0)), f.x), mix(flowHash(i + vec2(0, 1)), flowHash(i + vec2(1, 1)), f.x), f.y);
}`;

/** Grundstoff für alles, was auf der Grafikkarte läuft: `body` ändert `diffuseColor`, `vFlow` = uv in Metern, `flowNoise` = Rauschen. */
export function material(color: number, uniforms: Record<string, THREE.IUniform>, key: string, declare: string, body: string, o: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, ...o });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>${NOISE}\n${declare}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${body}`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}

// ── Wasser ──────────────────────────────────────────

/** Fließendes Wasser mit hellen Schlieren, die mit `speed` Metern je Sekunde talwärts ziehen. */
export function waterMaterial(anims: Anim[], speed = 1.1, color = 0x7a9ea4): THREE.Material {
  const u = { uTime: { value: 0 } };
  anims.push((t) => { u.uTime.value = (t * speed) % 4096; });
  return material(color, u, 'fliessen-wasser', '', `
    float run = vFlow.y - uTime;
    float foam = smoothstep(0.52, 0.78, 0.65 * flowNoise(vec2(vFlow.x * 15.0, run * 3.2)) + 0.35 * flowNoise(vec2(vFlow.x * 31.0 + 7.0, run * 8.0)));
    diffuseColor.rgb = mix(diffuseColor.rgb * (0.8 + 0.3 * flowNoise(vec2(vFlow.x * 6.0, run * 1.6 + 20.0))), vec3(0.9, 0.97, 1.0), foam * 0.8);`, { roughness: 0.35, envMapIntensity: 0.6 });
}

/** Schaumstreifen über vorhandenem Wasser (Fluss, Teich): dazwischen durchsichtig, zu den Rändern und Enden hin ausgeblendet. `len` und `w` = Maße der Bahn. */
export function foamMaterial(anims: Anim[], speed: number, len: number, w: number, strength = 0.8): THREE.Material {
  const u = { uTime: { value: 0 }, uSize: { value: new THREE.Vector3(len, w, strength) } };
  anims.push((t) => { u.uTime.value = (t * speed) % 4096; });
  const m = material(0xffffff, u, 'fliessen-schaum', 'uniform vec3 uSize;', `
    float run = vFlow.y - uTime;
    float f = 0.6 * flowNoise(vec2(vFlow.x * 7.0 + 0.4 * sin(run * 2.0), run * 1.5)) + 0.4 * flowNoise(vec2(vFlow.x * 17.0 + 5.0, run * 4.5));
    float edge = smoothstep(0.5, 0.3, abs(vFlow.x) / uSize.y) * smoothstep(0.0, 0.18, vFlow.y / uSize.x) * smoothstep(1.0, 0.45, vFlow.y / uSize.x);
    diffuseColor = vec4(0.88, 0.96, 1.0, smoothstep(0.62 - 0.22 * edge, 0.82 - 0.2 * edge, f) * edge * uSize.z);`, { roughness: 0.5, transparent: true, depthWrite: false, envMapIntensity: 0.6 });
  return m;
}

/** Wasserspiegel eines Beckens: Ringwellen laufen vom Einlauf (`uv` = Meter ab dort) nach außen, das Licht spielt darauf. */
export function poolMaterial(anims: Anim[], color = 0x6f9ca6, glint = 0.35): THREE.Material {
  const u = { uTime: { value: 0 }, uGlint: { value: glint } };
  anims.push((t) => { u.uTime.value = t % 4096; });
  return material(color, u, 'fliessen-becken', 'uniform float uGlint;', `
    float d = length(vFlow) + 0.03 * flowNoise(vFlow * 7.0 + uTime * 0.4);
    float ring = smoothstep(0.55, 1.0, sin(d * 48.0 - uTime * 6.0)) * exp(-d * 4.5);
    float glint = smoothstep(0.62, 0.8, 0.6 * flowNoise(vFlow * 13.0 + vec2(uTime * 0.5, -uTime * 0.35)) + 0.4 * flowNoise(vFlow * 21.0 - uTime * 0.6));
    diffuseColor.rgb = mix(diffuseColor.rgb * (0.82 + 0.3 * flowNoise(vFlow * 5.0 - uTime * 0.2)), vec3(0.88, 0.96, 1.0), clamp(ring * 0.6 + glint * uGlint + 0.7 * smoothstep(0.09, 0.02, d), 0.0, 0.85));`, { roughness: 0.3, envMapIntensity: 0.7 });
}

/** Absetzbecken: Um den Einlauf `inlet` wölkt trübes Wasser, bis `reach` Meter weiter hat es sich zu `clear` geklärt (Maße ab der Beckenmitte). */
export function settleMaterial(anims: Anim[], muddy: number, clear: number, inlet: [number, number], reach: number): THREE.Material {
  const u = { uTime: { value: 0 }, uMuddy: { value: new THREE.Color(muddy) }, uInlet: { value: new THREE.Vector3(inlet[0], inlet[1], reach) } };
  anims.push((t) => { u.uTime.value = t % 4096; });
  return material(clear, u, 'fliessen-absetzen', 'uniform vec3 uMuddy, uInlet;', `
    vec2 q = vFlow - uInlet.xy; float d = length(q);
    float cloud = 0.6 * flowNoise(q * 5.0 - normalize(q + 1e-4) * uTime * 0.22) + 0.4 * flowNoise(q * 12.0 - normalize(q + 1e-4) * uTime * 0.3);
    float mud = 1.0 - smoothstep(0.25, 1.0, d / uInlet.z + (cloud - 0.5) * 0.7);
    float ring = smoothstep(0.55, 1.0, sin(d * 48.0 - uTime * 6.0)) * exp(-d * 4.5);
    float glint = smoothstep(0.64, 0.82, 0.6 * flowNoise(vFlow * 13.0 + vec2(uTime * 0.5, -uTime * 0.35)) + 0.4 * flowNoise(vFlow * 21.0 - uTime * 0.6));
    diffuseColor.rgb = mix(mix(diffuseColor.rgb, uMuddy, mud) * (0.86 + 0.24 * cloud), vec3(0.88, 0.96, 1.0), clamp(ring * 0.5 + glint * 0.3 + 0.7 * smoothstep(0.09, 0.02, d), 0.0, 0.85));`, { roughness: 0.3, envMapIntensity: 0.7 });
}

/** Fluss, der nur zeitweise läuft (Leim, Sole, rieselndes Salz): Zu sehen ist, was zwischen `tail` und `head` liegt (Meter ab der Quelle). */
export interface Stream { mat: THREE.Material; set: (head: number, tail?: number) => void }
export function streamMaterial(anims: Anim[], color: number, speed: number, o: { streak?: number; amount?: number; fine?: number; rough?: number } = {}): Stream {
  const u = { uTime: { value: 0 }, uHead: { value: 0 }, uTail: { value: 0 }, uStreak: { value: new THREE.Color(o.streak ?? 0xe8f6ff) }, uAmount: { value: o.amount ?? 0.7 }, uFine: { value: o.fine ?? 1 } };
  anims.push((t) => { u.uTime.value = (t * speed) % 4096; });
  return {
    mat: material(color, u, 'fliessen-strom', 'uniform float uHead, uTail, uAmount, uFine;\nuniform vec3 uStreak;', `
      float way = vFlow.y + (flowNoise(vec2(vFlow.x * 40.0, vFlow.y * 9.0)) - 0.5) * 0.08;
      if (way > uHead || way < uTail) discard;
      float run = vFlow.y - uTime;
      float streak = smoothstep(0.5, 0.78, 0.6 * flowNoise(vec2(vFlow.x * 15.0, run * 3.2) * uFine) + 0.4 * flowNoise(vec2(vFlow.x * 34.0 + 7.0, run * 8.0) * uFine));
      diffuseColor.rgb = mix(diffuseColor.rgb * (0.85 + 0.25 * flowNoise(vec2(vFlow.x * 6.0, run * 1.6 + 20.0))), uStreak, streak * uAmount);`, { roughness: o.rough ?? 0.3, envMapIntensity: 0.7 }),
    set: (head, tail = -1) => { u.uHead.value = head; u.uTail.value = tail; },
  };
}

/** Salzkruste auf siedender Sole: wächst in Flecken von 0 bis 1 zu; was links von `from` liegt (X), ist schon abgezogen. */
export function crustMaterial(): { mat: THREE.Material; set: (grow: number, from?: number) => void } {
  const u = { uTime: { value: 0 }, uGrow: { value: 0 }, uFrom: { value: -99 } };
  return {
    mat: material(0xffffff, u, 'fliessen-kruste', 'uniform float uGrow, uFrom;', `
      float n = 0.62 * flowNoise(vFlow * 4.5 + 9.0) + 0.38 * flowNoise(vFlow * 15.0);
      float cover = uGrow * 1.05 - n;
      if (cover < 0.0 || vFlow.x < uFrom + 0.05 * flowNoise(vec2(vFlow.y * 14.0, 3.0))) discard;
      diffuseColor.rgb = mix(vec3(0.5, 0.6, 0.62), vec3(0.97, 0.96, 0.93), smoothstep(-0.02, 0.16, cover) * (0.35 + 0.4 * flowNoise(vFlow * 22.0) + 0.3 * flowNoise(vFlow * 70.0)));`, { roughness: 0.9 }),
    set: (grow, from = -99) => { u.uGrow.value = grow; u.uFrom.value = from; },
  };
}

/** Rührmasse in Pfanne oder Becken (Mörtel, gelöschter Kalk; `uv` = Meter ab der Mitte): erst liegen beide Zutaten in Schlieren nebeneinander,
 *  mit `mix` 0 → 1 werden sie zu einer Farbe. `turn` = Winkel des Rührarms, der Furchen zieht (`furrow` = wie deutlich). */
export function mixMaterial(first: number, second: number, mixed: number, furrow = 1): { mat: THREE.Material; set: (mix: number, turn: number) => void; /** Farbe der zweiten Zutat, solange sie erst dazukommt. */ second: THREE.Color } {
  const u = { uTime: { value: 0 }, uMix: { value: 0 }, uTurn: { value: 0 }, uFurrow: { value: furrow }, uTwist: { value: furrow > 0.5 ? 1.6 : 0.2 }, uFirst: { value: new THREE.Color(first) }, uSecond: { value: new THREE.Color(second) }, uMixed: { value: new THREE.Color(mixed) } };
  return {
    mat: material(0xffffff, u, 'fliessen-ruehren', 'uniform float uMix, uTurn, uFurrow, uTwist;\nuniform vec3 uFirst, uSecond, uMixed;', `
      float r = length(vFlow), a = atan(vFlow.x, vFlow.y);
      float w = uTurn * 0.55 - r * uTwist;
      vec2 q = mat2(cos(w), -sin(w), sin(w), cos(w)) * vFlow;
      float n = 0.65 * flowNoise(q * 3.4 + 20.0) + 0.35 * flowNoise(q * 9.0 + 5.0);
      vec3 raw = mix(uFirst, uSecond, smoothstep(0.44, 0.56, n));
      diffuseColor.rgb = mix(raw, uMixed, smoothstep(0.0, 1.0, uMix)) * (0.9 + 0.2 * flowNoise(q * 26.0));
      float behind = fract((uTurn - a) / 3.14159265);
      float ridge = 0.5 + 0.5 * sin(r * 40.0 + 1.4 * flowNoise(q * 5.0));
      diffuseColor.rgb *= 1.0 - uFurrow * (0.34 * ridge - 0.08) * (1.0 - 0.65 * behind);`, { roughness: 0.9, envMapIntensity: 0.35 }),
    set: (mix, turn) => { u.uMix.value = mix; u.uTurn.value = turn; }, second: u.uSecond.value,
  };
}

// ── Flüssiges Metall ────────────────────────────────

export interface Molten {
  mat: THREE.Material;
  /** Leert die Form: 0 = Guss liegt darin, 1 = herausgenommen, nur dunkler Sand. */
  empty: (k: number) => void;
  /** Glühend ist, was zwischen `tail` und `head` liegt (Meter ab der Quelle bzw. ab dem Einguss); `heat` 1 = weißgelb, 0 = erkaltet. */
  set: (head: number, tail?: number, heat?: number) => void;
}
/** Metall einer Bahn oder Form. Bahnen sind außerhalb des glühenden Stücks unsichtbar; Formen (`from` = Einguss) zeigen dort den erkalteten Guss. */
export function moltenMaterial(anims: Anim[], color: number, from?: [number, number]): Molten {
  const u = { uTime: { value: 0 }, uHead: { value: 0 }, uTail: { value: 0 }, uHeat: { value: 1 }, uFrom: { value: new THREE.Vector2(...(from ?? [0, 0])) }, uPool: { value: from ? 1 : 0 }, uEmpty: { value: 0 } };
  anims.push((t) => { u.uTime.value = t % 4096; });
  return {
    mat: material(color, u, 'fliessen-metall', 'uniform float uHead, uTail, uHeat, uPool, uEmpty;\nuniform vec2 uFrom;', `
      float way = mix(vFlow.y, distance(vFlow, uFrom), uPool);
      way += (flowNoise(vFlow * 17.0) - 0.5) * 0.07;
      float hot = step(way, uHead) * step(uTail, way);
      if (uPool < 0.5 && hot < 0.5) discard;
      vec2 q = mix(vec2(vFlow.x * 13.0, vFlow.y * 3.5 - uTime * 2.6), vFlow * 9.0 + vec2(uTime * 0.35, -uTime * 0.25), uPool);
      float crust = 0.6 * flowNoise(q) + 0.4 * flowNoise(q * 2.3 + 11.0);
      float front = smoothstep(uHead - 0.16, uHead, way);
      float h = uHeat * (1.0 - 0.42 * smoothstep(0.45, 0.8, crust)) * (1.0 - 0.3 * front);
      vec3 glow = mix(vec3(0.0), vec3(0.5, 0.025, 0.0), smoothstep(0.0, 0.28, h));
      glow = mix(glow, vec3(1.1, 0.2, 0.01), smoothstep(0.25, 0.6, h));
      glow = mix(glow, vec3(1.5, 0.66, 0.1), smoothstep(0.58, 1.0, h));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.07, 0.045), uEmpty);
      diffuseColor.rgb *= 1.0 - 0.85 * hot * smoothstep(0.0, 0.4, uHeat);
      totalEmissiveRadiance += hot * glow;`, { roughness: 0.5, metalness: 0.15, envMapIntensity: 0.9 }),
    empty: (k) => { u.uEmpty.value = k; },
    set: (head, tail = -1, heat = 1) => { u.uHead.value = head; u.uTail.value = tail; u.uHeat.value = heat; },
  };
}

/** Flüssiges Blei oder Silber: glüht nicht, sondern spiegelt; zu sehen ist, was zwischen `tail` und `head` liegt (Meter ab der Quelle).
 *  `wet` 1 = blanker, wandernder Spiegel, 0 = erstarrt und matt; die ersten `warm` Meter leuchten noch vom Ofen. */
export function quicksilver(anims: Anim[], color: number, warm = 0): { mat: THREE.Material; set: (head: number, tail?: number, wet?: number) => void } {
  const u = { uTime: { value: 0 }, uHead: { value: 0 }, uTail: { value: 0 }, uWet: { value: 1 }, uWarm: { value: warm } };
  anims.push((t) => { u.uTime.value = t % 4096; });
  return {
    mat: material(color, u, 'fliessen-blei', 'uniform float uHead, uTail, uWet, uWarm;', `
      float way = vFlow.y + (flowNoise(vec2(vFlow.x * 30.0, vFlow.y * 9.0)) - 0.5) * 0.06;
      if (way > uHead || way < uTail) discard;
      vec2 q = vec2(vFlow.x * 11.0, vFlow.y * 3.0 - uTime * 1.5);
      float sheen = smoothstep(0.42, 0.72, 0.6 * flowNoise(q) + 0.4 * flowNoise(q * 2.4 + 9.0));
      vec3 mirror = mix(vec3(0.5, 0.58, 0.68), vec3(1.0, 1.0, 1.0), sheen);
      float skin = 0.86 + 0.2 * flowNoise(vFlow * 26.0);
      diffuseColor.rgb = mix(diffuseColor.rgb * skin, mirror, uWet);
      totalEmissiveRadiance += uWet * (0.16 * mirror + vec3(1.1, 0.36, 0.06) * (1.0 - smoothstep(0.0, uWarm + 0.001, vFlow.y)) * step(0.01, uWarm));`, { roughness: 0.32, metalness: 0.35, envMapIntensity: 1.1 }),
    set: (head, tail = -1, wet = 1) => { u.uHead.value = head; u.uTail.value = tail; u.uWet.value = wet; },
  };
}

// ── Formen der Flächen ──────────────────────────────

function mesh(pos: number[], uv: number[], index: number[], mat: THREE.Material): THREE.Mesh {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const o = new THREE.Mesh(geo, mat);
  o.receiveShadow = true;
  live(o);
  return o;
}
/** Länge eines Wegs in Metern. */
export const wayLength = (path: V[]) => path.reduce((s, p, i) => (i ? s + p.distanceTo(path[i - 1]) : 0), 0);
/** Band der Breite `w` entlang des Wegs, von der Quelle talwärts. */
export function ribbon(path: V[], w: number | ((k: number) => number), mat: THREE.Material): THREE.Mesh {
  const pos: number[] = [], uv: number[] = [], index: number[] = [], up = v3(0, 1, 0);
  let way = 0, side = v3(1, 0, 0);
  path.forEach((p, i) => {
    if (i) way += p.distanceTo(path[i - 1]);
    const d = path[Math.min(path.length - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]), s = up.clone().cross(d.setY(0));
    // senkrecht fallende Stücke behalten die Richtung davor
    if (s.lengthSq() > 1e-6) side = s.normalize();
    const half = (typeof w === 'number' ? w : w(i / (path.length - 1))) / 2;
    for (const e of [-1, 1]) { const q = p.clone().addScaledVector(side, e * half); pos.push(q.x, q.y, q.z); uv.push(e * half, way); }
    if (i) { const k = i * 2; index.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  });
  return mesh(pos, uv, index, mat);
}
/**
 * Strahl mit Körper: wie `ribbon`, aber als geschlossener, runder Strang der Dicke `thick`. Für alles Flüssige, das frei fällt
 * oder von der Seite zu sehen ist; in Rinnen verschwindet die untere Hälfte im Boden.
 */
export function stream(path: V[], w: number, mat: THREE.Material, thick = w * 0.6, sides = 8): THREE.Mesh {
  const pos: number[] = [], uv: number[] = [], index: number[] = [], up = v3(0, 1, 0), n = sides + 1;
  let way = 0, side = v3(1, 0, 0), known = false;
  path.forEach((p, i) => {
    if (i) way += p.distanceTo(path[i - 1]);
    const d = path[Math.min(path.length - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize(), s = up.clone().cross(v3(d.x, 0, d.z));
    // kippt der Weg im Fallen nach hinten (unten am Rad), bleibt die Seite dieselbe, sonst verdreht sich der Strahl
    if (s.lengthSq() > 1e-6) { s.normalize(); side = known && s.dot(side) < 0 ? s.negate() : s; known = true; }
    const top = d.clone().cross(side).normalize();
    for (let k = 0; k < n; k++) { const a = (k / sides) * Math.PI * 2, q = p.clone().addScaledVector(side, (-Math.cos(a) * w) / 2).addScaledVector(top, (Math.sin(a) * thick) / 2); pos.push(q.x, q.y, q.z); uv.push((-Math.cos(a) * w) / 2, way); }
    if (i) for (let k = 0; k < sides; k++) { const o = (i - 1) * n + k; index.push(o, o + n, o + 1, o + 1, o + n, o + n + 1); }
  });
  return mesh(pos, uv, index, mat);
}
/** Ebene Fläche in der Form `shape` (Vieleck in XZ). */
export function sheet(shape: Array<[number, number]>, mat: THREE.Material): THREE.Mesh {
  const tris = THREE.ShapeUtils.triangulateShape(shape.map(([x, z]) => new THREE.Vector2(x, z)), []);
  const up = ([a, b, c]: number[]) => (shape[b][0] - shape[a][0]) * (shape[c][1] - shape[a][1]) - (shape[b][1] - shape[a][1]) * (shape[c][0] - shape[a][0]) < 0;
  return mesh(shape.flatMap(([x, z]) => [x, 0, z]), shape.flat(), tris.flatMap((q) => (up(q) ? q : [q[0], q[2], q[1]])), mat);
}
/** Gießstrahl, 1 m lang nach unten ab dem Ursprung; wird auf Länge gestreckt. */
export function jet(r: number, mat: THREE.Material): THREE.Mesh {
  const n = 8, rows = 5, pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, q = r * lerp(1.3, 0.75, j / rows);
    pos.push(Math.sin(a) * q, -j / rows, Math.cos(a) * q); uv.push(a * 0.03, j / rows);
    if (i < n && j < rows) { const k = j * (n + 1) + i; index.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); }
  }
  return mesh(pos, uv, index, mat);
}

// ── Rutschende Brocken ──────────────────────────────

export interface SlideOptions { n: number; size: number; tones: number[]; /** Sekunden von oben bis unten. */ time: number; /** Brocken kommen in so vielen Schüben. */ loads: number; /** Breite der Bahn. */ width: number; seed: number }
/** Brocken, die immer wieder den Weg hinunterrutschen und am Ende im Haufen verschwinden. */
export function slide(g: THREE.Object3D, anims: Anim[], path: V[], o: SlideOptions) {
  const geo = new THREE.DodecahedronGeometry(1, 0), m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.05, flatShading: true }), o.n);
  for (let i = 0; i < o.n; i++) m.setColorAt(i, shade(o.tones[i % o.tones.length], o.seed + i, 0.14));
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  live(m);
  g.add(m);
  const len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
  const L = len[len.length - 1], q = new THREE.Object3D(), at = v3(0, 0, 0), side = v3(0, 0, 0), up = v3(0, 1, 0);
  const step = (t: number) => {
    for (let i = 0; i < o.n; i++) {
      const s = o.seed + i * 7, load = i % o.loads, k = (((t / o.time + load / o.loads - hash01(s) * (0.55 / o.loads)) % 1) + 1) % 1;
      // erst langsam, dann immer schneller
      const d = Math.pow(k, 1.45) * L, j = clamp(len.findIndex((e) => e >= d), 1, len.length - 1), f = (d - len[j - 1]) / Math.max(1e-6, len[j] - len[j - 1]);
      at.copy(path[j - 1]).lerp(path[j], f);
      side.copy(up).cross(path[j].clone().sub(path[j - 1]).setY(0)).normalize();
      const r = o.size * (0.65 + hash01(s + 1) * 0.6), grow = clamp(k * 14, 0, 1) * clamp((1 - k) * 12, 0, 1);
      q.position.copy(at).addScaledVector(side, (hash01(s + 2) - 0.5) * (o.width - r * 2)).setY(at.y + r * 0.6 + r * 0.35 * Math.abs(Math.sin(d * 7 + s)));
      q.rotation.set(d * (2.2 + hash01(s + 3) * 2.5), s, d * 1.3);
      q.scale.set(r * 1.2, r * 0.85, r).multiplyScalar(Math.max(0.001, grow));
      q.updateMatrix();
      m.setMatrixAt(i, q.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  step(0);
  anims.push(step);
}

/** Bewegung nach Zeitplan: `keys` = [Sekunde, Wert], dazwischen weich. */
export function track(t: number, keys: Array<[number, number]>): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [a, x] = keys[i - 1], [b, y] = keys[i]; return lerp(x, y, THREE.MathUtils.smoothstep(t, a, b)); }
  return keys[keys.length - 1][1];
}
/** Zeit innerhalb eines Durchgangs von `T` Sekunden. */
export const cycle = (t: number, T: number, offset = 0) => (((t + offset) % T) + T) % T;

// ── Schüttung auf Zeit ──────────────────────────────

export interface PourOptions { n: number; size: number; tones: number[]; /** Sekunden je Brocken vom Anfang bis zum Ende des Wegs. */ time: number; /** So lange kommen Brocken nach. */ during: number; width: number; seed: number; /** Sekunden seit Beginn der Schüttung, negativ = Ruhe. */ age: (t: number) => number; /** Wie stark die Brocken schneller werden (1 = gleichmäßig). */ ease?: number; /** Eigenes Material (glühende Brocken). */ mat?: THREE.Material }
/** Brocken, die nur in einem Abschnitt des Ablaufs fallen (Wagen beladen, Wagen kippt, Flutwelle); wie `slide`, aber mit Anfang und Ende. */
export function pour(g: THREE.Object3D, anims: Anim[], path: V[], o: PourOptions) {
  const m = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), o.mat ?? new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0.1, flatShading: true }), o.n);
  for (let i = 0; i < o.n; i++) m.setColorAt(i, shade(o.tones[i % o.tones.length], o.seed + i, 0.14));
  m.castShadow = true; m.frustumCulled = false;
  live(m); g.add(m);
  const len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
  const L = len[len.length - 1], q = new THREE.Object3D(), side = v3(0, 0, 0), up = v3(0, 1, 0);
  const step = (t: number) => {
    const age = o.age(t);
    m.visible = age >= 0 && age < o.during + o.time;
    if (!m.visible) return;
    for (let i = 0; i < o.n; i++) {
      const s = o.seed + i * 7, k = (age - ((i + hash01(s) * 0.8) / o.n) * o.during) / o.time;
      if (k <= 0 || k >= 1) { q.scale.setScalar(0.0001); q.updateMatrix(); m.setMatrixAt(i, q.matrix); continue; }
      const d = Math.pow(k, o.ease ?? 1.5) * L, j = clamp(len.findIndex((e) => e >= d), 1, len.length - 1), f = (d - len[j - 1]) / Math.max(1e-6, len[j] - len[j - 1]), r = o.size * (0.65 + hash01(s + 1) * 0.6);
      side.copy(up).cross(path[j].clone().sub(path[j - 1]).setY(0));
      if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
      side.normalize();
      q.position.copy(path[j - 1]).lerp(path[j], f).addScaledVector(side, (hash01(s + 2) - 0.5) * (o.width - r * 2));
      q.position.y += r * 0.6 + r * 0.4 * Math.abs(Math.sin(d * 7 + s));
      q.rotation.set(d * (2.2 + hash01(s + 3) * 2.5), s, d * 1.3);
      q.scale.set(r * 1.2, r * 0.85, r).multiplyScalar(clamp(k * 14, 0, 1) * clamp((1 - k) * 12, 0.001, 1));
      q.updateMatrix(); m.setMatrixAt(i, q.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  step(0); anims.push(step);
}
