// Kraftwerk (Epoche 8, r_powerplant): Wärmekraftwerk der Moderne. Vorderseite (Halle, Tor, Schriftzug) zeigt nach +Z.
// - verglaste Turbinenhalle mit echtem Innenraum (Turbosatz, Hallenkran, Schaltschränke), Schaltwarte, Kesselhaus,
//   Förderband vom Kohlelager, Filter, rot-weißer Schornstein, zwei Kühltürme mit Dampf, Freiluft-Schaltanlage
// - das ganze Gelände ist gestaltet: Betonplatten, Fahrweg, Rasen, Bäume, Radlader
// - Farben kommen aus Vertex-Farben auf wenigen Materialien; Texturen sind prozedural (0 KB Download)
// - Dampf und Rauch laufen komplett im Vertex-Shader (ein Zeichenaufruf)
import * as THREE from 'three';
import { blendIntoLand } from '../boden';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { BauKit, hash01 } from './kit';
import { bakeTextures, frame, lattice, PartBin, pol, range, shade, soft, TAU, tileNoise, v3, withEdges, type TexSet, type V } from './teile';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Farben ──────────────────────────────────────────
const CONC = 0xeae2d0;
const CONC_DARK = 0xb9b2a4;
const WHITE = 0xf4f2ea;
const FRAME = 0x3c6f80;
const CLAD = [0x2f7c93, 0x4f9db3, 0x86c1cf, 0xc3e0e4];
const YELLOW = 0xf6bd2c;
const RED = 0xd13f2e;
const STEEL = 0xb4bfc4;
const STEEL_DARK = 0x76838a;
const PIPE_GREEN = 0x4fa574;
const PIPE_BLUE = 0x3f86c4;
const MACHINE = 0x3f9e8c;
const CERAMIC = 0x9a4a34;
const ASPHALT = 0x7d8186;
const COAL = 0x34363b;

// ── Materialien ─────────────────────────────────────

/** Sichtbeton: Schaltafeln 1,2 × 0,6 m mit Fugen, Ankerlöchern und leichten Läufern. */
const CONC_TILE = 2.4;
function concreteTextures(holes: number, joints: number) {
  return bakeTextures(1024, 3.2, (u, v, o) => {
    const x = u * CONC_TILE, y = v * CONC_TILE;
    const fx = Math.abs((((x % 1.2) + 1.2) % 1.2) - 0.6), fy = Math.abs((((y % 0.6) + 0.6) % 0.6) - 0.3);
    const joint = joints * (1 - smoothstep(Math.min(0.6 - fx, 0.3 - fy), 0.004, 0.012));
    const hole = holes * (1 - smoothstep(Math.hypot(fx - 0.38, fy - 0.12), 0.012, 0.019));
    const col = Math.floor(x / 1.2), row = Math.floor(y / 0.6);
    const panel = lattice(col, row, 61) - 0.5;
    const a = tileNoise(u, v, 6, 6, 62) - 0.5, bb = tileNoise(u, v, 28, 28, 63) - 0.5, c = tileNoise(u, v, 220, 220, 64) - 0.5;
    const run = tileNoise(u, v, 60, 3, 65) - 0.5;
    const pore = smoothstep(tileNoise(u, v, 150, 150, 66), 0.88, 0.95);
    const k = 0.97 + panel * 0.05 + a * 0.05 + bb * 0.03 + c * 0.05 + run * 0.04 - joint * 0.26 - hole * 0.3 - pore * 0.07;
    o.r = 252 * k; o.g = 249 * k; o.b = 243 * k;
    o.h = bb * 0.2 + c * 0.16 - joint * 1.2 - hole * 1.6 - pore * 0.4;
    o.rough = 0.86 + c * 0.1;
  });
}

/** Trapezblech: 6 Sicken je 1,2 m, Querstoß mit Schraubenreihe. */
const CLAD_TILE = 1.2;
function claddingTextures() {
  return bakeTextures(512, 5, (u, v, o) => {
    const f = (u * 6) % 1, rib = smoothstep(f, 0.06, 0.2) * (1 - smoothstep(f, 0.52, 0.66));
    const lap = 1 - smoothstep(Math.min(v, 1 - v), 0.003, 0.009);
    const sy = Math.abs(v - 0.035), screw = 1 - smoothstep(Math.hypot((f - 0.36) / 6, sy), 0.0045, 0.0075);
    const a = tileNoise(u, v, 5, 4, 71) - 0.5, c = tileNoise(u, v, 140, 140, 72) - 0.5;
    const k = 0.90 + rib * 0.08 + a * 0.05 + c * 0.03 - lap * 0.22 - screw * 0.2;
    o.r = 250 * k; o.g = 250 * k; o.b = 250 * k;
    o.h = rib * 2.6 + screw * 0.9 - lap * 0.6 + c * 0.05;
    o.rough = 0.52 + a * 0.12;
  });
}

/** Lackiertes Metall: fast glatt, feine Gebrauchsspuren. */
function paintTextures() {
  return bakeTextures(256, 1.0, (u, v, o) => {
    const a = tileNoise(u, v, 6, 6, 81) - 0.5, c = tileNoise(u, v, 90, 90, 82) - 0.5;
    const scratch = smoothstep(tileNoise(u, v, 120, 8, 83), 0.9, 0.97);
    const k = 0.95 + a * 0.07 + c * 0.04 - scratch * 0.08;
    o.r = o.g = o.b = 250 * k;
    o.h = c * 0.25 + a * 0.2;
    o.rough = 0.5 + a * 0.2 + scratch * 0.15;
  });
}

/** Körniger Belag für Asphalt, Kies, Rasen, Kohle und Erde (neutral hell). */
function grainTextures() {
  return bakeTextures(512, 3.4, (u, v, o) => {
    const a = tileNoise(u, v, 6, 6, 91) - 0.5, bb = tileNoise(u, v, 40, 40, 92) - 0.5, c = tileNoise(u, v, 130, 130, 93), d = tileNoise(u, v, 250, 250, 94) - 0.5;
    const speck = smoothstep(c, 0.72, 0.9);
    const k = 0.86 + a * 0.10 + bb * 0.10 + (c - 0.5) * 0.18 + d * 0.12 + speck * 0.1;
    o.r = 246 * k; o.g = 245 * k; o.b = 242 * k;
    o.h = c * 0.8 + d * 0.4 + bb * 0.3;
    o.rough = 0.92;
  });
}

/** Maschendraht mit Alphakanal. */
function meshTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  x.strokeStyle = '#ffffff';
  x.lineWidth = 11;
  for (const s of [-1, 1]) for (let i = -1; i <= 2; i++) {
    x.beginPath();
    x.moveTo(i * 128 - 128 * s, -64 - 64);
    x.lineTo(i * 128 + 192 * s, 192);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Weiche Dampfwolke (Alpha) für die Schwaden. */
function puffTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const n = 128, c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d')!, img = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, v = (j + 0.5) / n, d = Math.hypot(u - 0.5, v - 0.5) * 2;
    const f = tileNoise(u, v, 4, 4, 101) * 0.5 + tileNoise(u, v, 9, 9, 102) * 0.3 + tileNoise(u, v, 20, 20, 103) * 0.2;
    const a = smoothstep(1 - d + (f - 0.5) * 0.75, 0.08, 0.75) * (1 - smoothstep(d, 0.8, 1));
    const k = (j * n + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = 200 + f * 55;
    img.data[k + 3] = a * 255;
  }
  x.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c);
}

interface PlantMaterials {
  conc: THREE.MeshStandardMaterial;
  /** Beton ohne Ankerlöcher mit zarten Fugen: Kühltürme, Schornstein, Bodenplatten, Putz. */
  shell: THREE.MeshStandardMaterial;
  clad: THREE.MeshStandardMaterial;
  paint: THREE.MeshStandardMaterial;
  grain: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  leaf: THREE.MeshStandardMaterial;
  /** Innenraum: leuchtet leicht aus eigener Farbe (Hallenlicht), damit er hinter Glas nie schwarz wirkt. */
  inner: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  /** Undurchsichtige Fenster (Schaltwarte, Kesselhaus), nachts warm erleuchtet. */
  pane: THREE.MeshStandardMaterial;
  lamp: THREE.MeshStandardMaterial;
  beacon: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  wire: THREE.MeshStandardMaterial;
  steam: THREE.ShaderMaterial;
  glow: { value: number };
}
const materialCache = new WeakMap<BauKit, PlantMaterials>();

function plantMaterials(kit: BauKit): PlantMaterials {
  const hit = materialCache.get(kit);
  if (hit) return hit;
  const std = (tex: TexSet | null, normal: number, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({
      ...(tex ?? {}), normalScale: new THREE.Vector2(normal, normal),
      vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.8, ...o,
    });
  const paint = paintTextures(), grain = grainTextures(), glow = { value: 0.2 };
  const inner = std(paint, 0.3);
  inner.onBeforeCompile = (s) => {
    s.uniforms.uGlow = glow;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.95, 0.85) * uGlow;');
  };
  const mats: PlantMaterials = {
    conc: std(concreteTextures(1, 1), 0.9),
    shell: std(concreteTextures(0, 0.55), 0.6),
    clad: std(claddingTextures(), 0.9, { metalness: 0.15 }),
    paint: std(paint, 0.4, { metalness: 0.12 }),
    grain: std(grain, 0.8),
    soil: blendIntoLand(std(grain, 1.0, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
    leaf: new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, envMapIntensity: 0.6 }),
    inner,
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xbfe0e6, transparent: true, opacity: 0.2, roughness: 0.06, metalness: 0.1, envMapIntensity: 1.6, depthWrite: false }),
    pane: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.35, envMapIntensity: 1.5, emissive: 0xffc46a }),
    lamp: new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xfff6e0, roughness: 0.4, emissive: 0xffd890 }),
    beacon: new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xc01808, roughness: 0.3, emissive: 0xff1004, emissiveIntensity: 0.3 }),
    water: new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x4fa3b4, roughness: 0.08, metalness: 0.2, envMapIntensity: 1.6 }),
    wire: new THREE.MeshStandardMaterial({ map: meshTexture(), vertexColors: true, transparent: true, side: THREE.DoubleSide, roughness: 0.6, depthWrite: false }),
    steam: new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
        uTime: { value: 20 }, uMap: { value: null }, uLight: { value: new THREE.Color(1, 1, 1) }, uShade: { value: new THREE.Color(0.7, 0.75, 0.8) },
      }]),
      vertexShader: STEAM_VERT, fragmentShader: STEAM_FRAG,
    }),
    glow,
  };
  mats.steam.uniforms.uMap.value = puffTexture();
  materialCache.set(kit, mats);
  return mats;
}

// Jede Wolke ist ein Viereck: Alter, Drift, Größe und Drehung rechnet die Grafikkarte aus Startwert und Zeit
const STEAM_VERT = /* glsl */ `
attribute vec4 aSrc;   // Austrittsmitte, Radius
attribute vec4 aPuff;  // Startwert, Steighöhe, Größe, Deckkraft
attribute vec2 aCorner;
uniform float uTime;
varying vec2 vUv2; varying float vAlpha; varying float vUp;
#include <fog_pars_vertex>
void main() {
  float s = aPuff.x, life = fract(uTime * 0.075 + s), a = s * 91.7;
  vec3 p = aSrc.xyz + vec3(sin(a), 0.0, cos(a)) * aSrc.w * (0.25 + 0.55 * fract(s * 17.3)) * (1.0 - 0.3 * life);
  p.y += life * aPuff.y - 0.35 * aPuff.z;
  p.xz += vec2(0.55, -0.16) * pow(life, 1.6) * aPuff.y;
  p.x += sin(uTime * 0.4 + a) * 0.25 * life * aPuff.z;
  float size = aPuff.z * (0.62 + 1.25 * life), r = a + uTime * 0.08 * (fract(s * 7.7) - 0.5);
  vec2 q = mat2(cos(r), sin(r), -sin(r), cos(r)) * aCorner;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  mvPosition.xy += q * size * length(modelMatrix[1].xyz);
  gl_Position = projectionMatrix * mvPosition;
  vUv2 = aCorner * 0.5 + 0.5;
  vUp = q.y * 0.5 + 0.5;
  vAlpha = smoothstep(0.0, 0.10, life) * (1.0 - smoothstep(0.35, 1.0, life)) * aPuff.w;
  #include <fog_vertex>
}`;
const STEAM_FRAG = /* glsl */ `
uniform sampler2D uMap; uniform vec3 uLight; uniform vec3 uShade;
varying vec2 vUv2; varying float vAlpha; varying float vUp;
#include <common>
#include <fog_pars_fragment>
void main() {
  vec4 t = texture2D(uMap, vUv2);
  gl_FragColor = vec4(mix(uShade, uLight, smoothstep(0.1, 0.8, vUp * 0.75 + t.r * 0.25)) * (0.8 + 0.2 * t.r), t.a * vAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** Stellt Fensterlicht, Lampen und Dampffarbe auf die Tageszeit ein. */
export function lightKraftwerk(kit: BauKit, day: DaylightState) {
  const m = plantMaterials(kit), n = day.nightGlow;
  m.glow.value = 0.2 + n * 0.36;
  m.pane.color.set(n > 0.12 ? 0x8a6a3c : 0x5f8b9c);
  m.pane.emissiveIntensity = n * 0.95;
  m.lamp.emissiveIntensity = 0.15 + n * 2.4;
  const lit = new THREE.Color(1.25, 1.24, 1.22).lerp(new THREE.Color(1.25, 0.86, 0.66), day.duskFactor).lerp(new THREE.Color(0.2, 0.25, 0.36), day.nightFactor);
  m.steam.uniforms.uLight.value.copy(lit);
  m.steam.uniforms.uShade.value.copy(lit).multiply(new THREE.Color(0.62, 0.68, 0.76));
}

// ── Bausteine ───────────────────────────────────────
const UP = v3(0, 1, 0);
const tint = (hex: number, k = 1) => new THREE.Color(hex).multiplyScalar(k);

/** Quader aus zwei Ecken, UV an Weltkoordinaten ausgerichtet (Fugen laufen durch). `faces` ohne Angabe = alle außer unten. */
function box(b: PartBin, mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: THREE.Color, o: { faces?: string; sh?: [number, number]; tile?: number } = {}) {
  const f = o.faces ?? 'fblrt', t = o.tile ?? 1, sh = o.sh ?? [1, 1], v = y0 / t, top: [number, number] = [sh[1], sh[1]];
  if (f.includes('f')) b.quad(mat, v3(x0, y0, z1), v3(x1, y0, z1), v3(x1, y1, z1), v3(x0, y1, z1), c, t, [x0 / t, v], sh);
  if (f.includes('b')) b.quad(mat, v3(x1, y0, z0), v3(x0, y0, z0), v3(x0, y1, z0), v3(x1, y1, z0), c, t, [-x1 / t, v], sh);
  if (f.includes('r')) b.quad(mat, v3(x1, y0, z1), v3(x1, y0, z0), v3(x1, y1, z0), v3(x1, y1, z1), c, t, [-z1 / t, v], sh);
  if (f.includes('l')) b.quad(mat, v3(x0, y0, z0), v3(x0, y0, z1), v3(x0, y1, z1), v3(x0, y1, z0), c, t, [z0 / t, v], sh);
  if (f.includes('t')) b.quad(mat, v3(x0, y1, z1), v3(x1, y1, z1), v3(x1, y1, z0), v3(x0, y1, z0), c, t, [x0 / t, -z1 / t], top);
  if (f.includes('d')) b.quad(mat, v3(x0, y0, z0), v3(x1, y0, z0), v3(x1, y0, z1), v3(x0, y0, z1), c, t, [x0 / t, z0 / t], [0.7, 0.7]);
}

/** Zylinder zwischen zwei Punkten mit Deckeln. */
function cyl(b: PartBin, mat: THREE.Material, p: V, q: V, r0: number, c: THREE.Color, o: { r1?: number; seg?: number; caps?: boolean } = {}) {
  const dir = q.clone().sub(p), len = dir.length(), r1 = o.r1 ?? r0;
  const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize())).setPosition(p);
  const seg = o.seg ?? 14;
  b.within(m, () => {
    b.lathe(mat, [[r0, 0], [r1, len]], seg, () => c);
    if (o.caps === false) return;
    disc(b, mat, r1, len, seg, c);
    disc(b, mat, r0, 0, seg, c, true);
  });
}
function disc(b: PartBin, mat: THREE.Material, r: number, y: number, seg: number, c: THREE.Color, down = false, s = 1) {
  const n = v3(0, down ? -1 : 1, 0);
  if (b.far) { if (down) return; seg = Math.max(4, Math.ceil(seg / 3)); } // gleiche Teilung wie `lathe`
  for (let i = 0; i < seg; i++) {
    const p = pol((i / seg) * TAU, r, y), q = pol(((i + 1) / seg) * TAU, r, y);
    for (const k of down ? [v3(0, y, 0), q, p] : [v3(0, y, 0), p, q]) b.vertex(mat, k, n, k.x, k.z, c, s);
  }
}

/** Rohr entlang eines Linienzugs mit gerundeten Bögen und Flanschen an den Enden. */
function pipe(b: PartBin, mat: THREE.Material, pts: V[], r: number, c: THREE.Color, o: { bend?: number; seg?: number; flange?: boolean } = {}) {
  const bend = o.bend ?? r * 3, path: V[] = [pts[0].clone()];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], l = pts[i - 1].clone().sub(p), n = pts[i + 1].clone().sub(p), k = Math.min(bend, l.length() * 0.48, n.length() * 0.48);
    const a = p.clone().addScaledVector(l.normalize(), k), d = p.clone().addScaledVector(n.normalize(), k);
    const J = b.far ? 2 : 6;
    for (let j = 0; j <= J; j++) {
      const t = j / J;
      path.push(a.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(p, 2 * t * (1 - t)).addScaledVector(d, t * t));
    }
  }
  path.push(pts[pts.length - 1].clone());
  const seg = b.far ? 5 : o.seg ?? 12, tan = path.map((_, i) => path[Math.min(path.length - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize());
  let side = Math.abs(tan[0].y) > 0.9 ? v3(1, 0, 0) : UP.clone();
  let run = 0;
  const rings = path.map((p, i) => {
    side = side.clone().addScaledVector(tan[i], -side.dot(tan[i])).normalize();
    if (i) run += p.distanceTo(path[i - 1]);
    return { p, s: side, t: v3(0, 0, 0).crossVectors(tan[i], side), run };
  });
  b.grid(mat, range(0, TAU, seg), rings.map((_, i) => i), (a, i) => {
    const q = rings[i];
    return { p: q.p.clone().addScaledVector(q.s, Math.cos(a) * r).addScaledVector(q.t, Math.sin(a) * r), uv: [a * r, q.run], c };
  }, { closed: true });
  if (o.flange === false || b.far) return;
  for (const [i, s] of [[0, 1], [path.length - 1, -1]] as const) {
    const e = path[i], q = e.clone().addScaledVector(tan[i], s * r * 0.35);
    cyl(b, mat, s > 0 ? e : q, s > 0 ? q : e, r * 1.35, c.clone().multiplyScalar(0.85), { seg });
  }
}

/** Geländer: Pfosten, Handlauf, Knieleiste, Fußleiste. */
function railing(b: PartBin, m: PlantMaterials, pts: V[], h = 0.62, color = YELLOW, step = 0.8) {
  if (b.far) {
    for (let i = 0; i < pts.length - 1; i++) for (const y of [h, h * 0.4]) b.beam(m.paint, pts[i].clone().add(v3(0, y, 0)), pts[i + 1].clone().add(v3(0, y, 0)), 0.06, 0.06, tint(color), { ends: false });
    return;
  }
  const c = tint(color);
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1], n = Math.max(1, Math.round(p.distanceTo(q) / step));
    for (const [y, w] of [[h, 0.05], [h * 0.52, 0.035]]) b.beam(m.paint, p.clone().add(v3(0, y, 0)), q.clone().add(v3(0, y, 0)), w, w, c, { bevel: 0.2 });
    b.beam(m.paint, p.clone().add(v3(0, 0.05, 0)), q.clone().add(v3(0, 0.05, 0)), 0.018, 0.1, c, { bevel: 0 });
    for (let k = i ? 1 : 0; k <= n; k++) {
      const x = p.clone().lerp(q, k / n);
      b.beam(m.paint, x, x.clone().add(v3(0, h, 0)), 0.04, 0.04, c, { bevel: 0, ends: false });
    }
  }
}

/** Leiter mit Rückenschutz; steht in der Ebene z = 0, Sprossen entlang x, Schutz nach +z. */
function ladder(b: PartBin, m: PlantMaterials, y0: number, y1: number, cage = true, color = STEEL) {
  if (b.far) return;
  const c = tint(color);
  for (const s of [-1, 1]) b.beam(m.paint, v3(s * 0.17, y0, 0), v3(s * 0.17, y1, 0), 0.035, 0.05, c, { bevel: 0 });
  for (let y = y0 + 0.15; y < y1; y += 0.24) b.beam(m.paint, v3(-0.17, y, 0), v3(0.17, y, 0), 0.026, 0.026, c, { bevel: 0, ends: false });
  if (!cage) return;
  const hoop = (k: number, y: number) => { const a = lerp(-0.62, 0.62, k / 6) * Math.PI; return v3(Math.sin(a) * 0.27, y, 0.2 + Math.cos(a) * 0.25); };
  for (let y = y0 + 1.7; y <= y1 + 0.01; y += 0.62) for (let k = 0; k < 6; k++) b.beam(m.paint, hoop(k, y), hoop(k + 1, y), 0.012, 0.045, c, { bevel: 0, ends: false });
  for (const k of [1, 3, 5]) b.beam(m.paint, hoop(k, y0 + 1.7), hoop(k, y1), 0.03, 0.012, c, { bevel: 0, ends: false });
}

interface Hole { x: number; y: number; w: number; h: number }
/** Wand in der Ebene z = 0 (Außenseite +z), 0..w × 0..h, mit echten Öffnungen und Laibungen; unten und unter der Kante leicht verwittert. */
function wall(b: PartBin, mat: THREE.Material, w: number, h: number, holes: Hole[], c: THREE.Color | ((y: number) => THREE.Color), o: { depth?: number; tile?: number; u0?: number; dirt?: number; step?: number; seams?: number[] } = {}) {
  const t = o.tile ?? 1, st = b.far ? 5 : o.step ?? 0.75, dirt = o.dirt ?? 1, seams = o.seams ?? [];
  const xs = withEdges(range(0, w, Math.ceil(w / st)), holes.flatMap((q) => [q.x, q.x + q.w]));
  const ys = withEdges(range(0, h, Math.ceil(h / st)), [...holes.flatMap((q) => [q.y, q.y + q.h]), ...seams.flatMap((s) => [s - 0.002, s + 0.002])]);
  const col = typeof c === 'function' ? c : () => c;
  b.grid(mat, xs, ys, (x, y) => ({
    p: v3(x, y, 0), uv: [(x + (o.u0 ?? 0)) / t, y / t], c: col(y),
    s: 1 - dirt * (0.2 * (1 - smoothstep(y, 0, 0.8)) + 0.1 * smoothstep(y, h - 0.8, h) * soft(x * 2.3 + 9, y * 0.3, 44) + 0.09 * (soft(x * 0.8 + 3, y * 0.6 + 5, 45) - 0.3)),
  }), { skip: (x, y) => holes.some((q) => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h) });
  const d = o.depth ?? 0.2;
  if (d > 0) for (const q of holes) {
    const x0 = q.x, x1 = q.x + q.w, y0 = q.y, y1 = q.y + q.h, k = col(q.y + q.h / 2);
    b.quad(mat, v3(x0, y0, 0), v3(x0, y0, -d), v3(x0, y1, -d), v3(x0, y1, 0), k, t, [0, y0 / t], [0.86, 0.86]);
    b.quad(mat, v3(x1, y0, -d), v3(x1, y0, 0), v3(x1, y1, 0), v3(x1, y1, -d), k, t, [0, y0 / t], [0.86, 0.86]);
    b.quad(mat, v3(x0, y0, 0), v3(x1, y0, 0), v3(x1, y0, -d), v3(x0, y0, -d), k, t);
    b.quad(mat, v3(x0, y1, -d), v3(x1, y1, -d), v3(x1, y1, 0), v3(x0, y1, 0), k, t, [0, 0], [0.7, 0.7]);
  }
}

/** Fenster in der Ebene z = 0 mit Rahmen und Sprossen. */
function windowGrid(b: PartBin, m: PlantMaterials, q: Hole, cols: number, rows: number, color: number, glass: THREE.Material, z = -0.12, bar = 0.05) {
  const c = tint(color), { x, y, w, h } = q;
  if (b.far) { cols = Math.ceil(cols / 2); rows = Math.ceil(rows / 2); }
  // Scheiben einzeln leicht getönt
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = x + (w * i) / cols, d = x + (w * (i + 1)) / cols, e = y + (h * j) / rows, f = y + (h * (j + 1)) / rows, k = 0.86 + hash01(i * 7.1 + j * 3.3 + x * 5 + y) * 0.28;
    b.quad(glass, v3(a, e, z), v3(d, e, z), v3(d, f, z), v3(a, f, z), new THREE.Color(k, k, k));
  }
  for (let i = 0; i <= cols; i++) { const cx = clamp(x + (w * i) / cols, x + bar / 2, x + w - bar / 2); box(b, m.paint, cx - bar / 2, y, z - 0.04, cx + bar / 2, y + h, z + 0.05, c, { faces: b.far ? 'f' : 'fblr' }); }
  for (let j = 0; j <= rows; j++) { const cy = clamp(y + (h * j) / rows, y + bar / 2, y + h - bar / 2); box(b, m.paint, x, cy - bar / 2, z - 0.035, x + w, cy + bar / 2, z + 0.04, c, { faces: b.far ? 'f' : 'fbtd' }); }
}

/** Stahltür mit Rahmen, Drücker und Bänder. */
function door(b: PartBin, m: PlantMaterials, x: number, y: number, w: number, h: number, color: number, z = 0) {
  box(b, m.paint, x - 0.05, y, z - 0.02, x + w + 0.05, y + h + 0.05, z + 0.04, tint(WHITE), { faces: b.far ? 'f' : 'fblrt' });
  box(b, m.paint, x, y + 0.02, z, x + w, y + h, z + 0.065, tint(color), { faces: b.far ? 'f' : 'fblrt', sh: [0.85, 1] });
  if (b.far) return;
  box(b, m.paint, x + w - 0.14, y + h * 0.47, z + 0.06, x + w - 0.05, y + h * 0.5, z + 0.11, tint(STEEL));
  box(b, m.pane, x + w * 0.3, y + h * 0.62, z + 0.06, x + w * 0.7, y + h * 0.86, z + 0.07, tint(0xffffff));
}

/** Lüftungsgitter mit schrägen Lamellen. */
function louvre(b: PartBin, m: PlantMaterials, x: number, y: number, w: number, h: number, color: number) {
  box(b, m.paint, x, y, 0, x + w, y + h, 0.02, tint(0x3a4a50));
  const n = b.far ? 0 : Math.round(h / 0.11), c = tint(color);
  for (let i = 0; i < n; i++) { const e = y + (h * (i + 0.2)) / n; b.quad(m.paint, v3(x, e, 0.09), v3(x + w, e, 0.09), v3(x + w, e + 0.075, 0.02), v3(x, e + 0.075, 0.02), c); }
  for (const [x0, x1, y0, y1] of [[x - 0.05, x, y - 0.05, y + h + 0.05], [x + w, x + w + 0.05, y - 0.05, y + h + 0.05], [x, x + w, y - 0.05, y], [x, x + w, y + h, y + h + 0.05]]) box(b, m.paint, x0, y0, 0, x1, y1, 0.11, c, { faces: b.far ? 'f' : 'fblrtd' });
}

/** Blitz-Zeichen (flacher Körper) in der Ebene z = 0. */
function bolt(b: PartBin, mat: THREE.Material, cx: number, cy: number, s: number, t: number, c: THREE.Color) {
  const P = [[0.12, 1], [-0.42, -0.08], [-0.06, -0.08], [-0.2, -1], [0.44, 0.2], [0.06, 0.2], [0.4, 1]].map(([x, y]) => new THREE.Vector2(cx + x * s, cy + y * s));
  slab(b, mat, P, t, c, true);
}

/** Platte aus einem Umriss. Liegend: (x, z)-Punkte zwischen y0 und y1; stehend (`upright`): (x, y)-Punkte mit Dicke y1 nach +z. */
function slab(b: PartBin, mat: THREE.Material, pts: THREE.Vector2[], y1: number, c: THREE.Color | ((x: number, z: number) => THREE.Color), upright = false, y0 = 0, tile = 1) {
  const P = THREE.ShapeUtils.isClockWise(pts) ? [...pts].reverse() : pts;
  const col = typeof c === 'function' ? c : () => c;
  const at = (p: THREE.Vector2, h: number) => (upright ? v3(p.x, p.y, h) : v3(p.x, h, p.y));
  const n = upright ? v3(0, 0, 1) : UP;
  for (const t of THREE.ShapeUtils.triangulateShape(P, [])) for (const i of upright ? t : [t[0], t[2], t[1]]) b.vertex(mat, at(P[i], y1), n, P[i].x / tile, P[i].y / tile, col(P[i].x, P[i].y));
  for (let i = 0; i < P.length; i++) {
    const p = P[i], q = P[(i + 1) % P.length], k = col(p.x, p.y);
    if (upright) b.quad(mat, at(p, y0), at(q, y0), at(q, y1), at(p, y1), k, tile, [0, 0], [0.8, 0.8]);
    else b.quad(mat, at(q, y0), at(p, y0), at(p, y1), at(q, y1), k, tile, [0, 0], [0.8, 0.9]);
  }
}

/** Gittermast mit vier Stielen und Kreuzverband. */
function lattice3(b: PartBin, m: PlantMaterials, at: V, h: number, w0: number, w1: number, n: number, color = STEEL, t = 0.06) {
  if (b.far) n = Math.ceil(n / 2);
  const c = tint(color), P = (k: number, s: number) => { const w = lerp(w0, w1, k) / 2, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]][s % 4]; return v3(at.x + q[0] * w, at.y + k * h, at.z + q[1] * w); };
  for (let s = 0; s < 4; s++) {
    b.beam(m.paint, P(0, s), P(1, s), t, t, c, { bevel: 0 });
    for (let k = 0; k < n; k++) {
      b.beam(m.paint, P(k / n, s), P((k + 1) / n, s + 1), t * 0.6, t * 0.6, c, { bevel: 0, ends: false });
      b.beam(m.paint, P(k / n, s + 1), P((k + 1) / n, s), t * 0.6, t * 0.6, c, { bevel: 0, ends: false });
      b.beam(m.paint, P((k + 1) / n, s), P((k + 1) / n, s + 1), t * 0.6, t * 0.6, c, { bevel: 0, ends: false });
    }
  }
}

/** Isolator aus Keramikschirmen von p nach q. */
function insulator(b: PartBin, m: PlantMaterials, p: V, q: V, r = 0.09, n = 7, color = CERAMIC) {
  const d = q.clone().sub(p), len = d.length(), c = tint(color);
  const mm = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).setPosition(p);
  if (b.far) { cyl(b, m.paint, p, q, r * 0.75, c, { r1: r * 0.5, caps: false }); return; }
  const prof: Array<[number, number]> = [[0.02, 0]];
  for (let i = 0; i < n; i++) { const y = ((i + 0.15) / n) * len, e = len / n, rr = r * (1 - 0.25 * (i / n)); prof.push([rr * 0.45, y], [rr, y + e * 0.22], [rr * 0.95, y + e * 0.34], [rr * 0.45, y + e * 0.62]); }
  prof.push([0.02, len]);
  b.within(mm, () => { b.lathe(m.paint, prof, 8, () => c); b.block(m.paint, 0, len, 0, 0.07, 0.06, 0.07, tint(STEEL)); });
}

/** Durchhängendes Leiterseil. */
function cable(b: PartBin, m: PlantMaterials, p: V, q: V, sag: number, r = 0.022) {
  const n = b.far ? 3 : 8, at = (k: number) => { const t = k / n; return p.clone().lerp(q, t).add(v3(0, -sag * 4 * t * (1 - t), 0)); };
  if (b.far) r = 0.04;
  for (let k = 0; k < n; k++) b.beam(m.paint, at(k), at(k + 1), r, r, tint(0x4a5054), { bevel: 0, ends: false });
}

const LUMP = (() => { const g = new THREE.IcosahedronGeometry(1, 0).getAttribute('position'); return Array.from({ length: g.count }, (_, i) => v3(g.getX(i), g.getY(i), g.getZ(i))); })();
/** Kantiger Kohlebrocken mit glatten Bruchflächen. */
function lump(b: PartBin, m: PlantMaterials, c: V, s: number, seed: number) {
  if (b.far) return;
  const k = tint(0x3b3d44, 0.65 + hash01(seed) * 0.8), P = LUMP.map((p) => {
    const q = 0.72 + 0.5 * hash01(seed * 3.1 + Math.round(p.x * 9) * 1.7 + Math.round(p.y * 9) * 4.3 + Math.round(p.z * 9) * 7.9);
    return c.clone().add(v3(p.x * s * q * 1.15, p.y * s * q * 0.85, p.z * s * q));
  });
  for (let i = 0; i < P.length; i += 3) {
    const n = P[i + 1].clone().sub(P[i]).cross(P[i + 2].clone().sub(P[i])).normalize();
    for (let j = 0; j < 3; j++) b.vertex(m.paint, P[i + j], n, P[i + j].x, P[i + j].y, k);
  }
}

/** Mastleuchte. */
function lampPost(b: PartBin, m: PlantMaterials, x: number, z: number, ry: number, h = 3.1) {
  b.within(frame(v3(x, G, z), ry), () => {
    cyl(b, m.conc, v3(0, 0, 0), v3(0, 0.14, 0), 0.14, tint(CONC_DARK), { seg: 10 });
    cyl(b, m.paint, v3(0, 0.1, 0), v3(0, h, 0), 0.055, tint(FRAME), { r1: 0.035, seg: 8 });
    b.beam(m.paint, v3(0, h - 0.02, -0.03), v3(0, h + 0.1, 0.62), 0.05, 0.05, tint(FRAME));
    box(b, m.paint, -0.1, h + 0.06, 0.36, 0.1, h + 0.13, 0.86, tint(FRAME), { faces: 'fblrt' });
    box(b, m.lamp, -0.08, h + 0.045, 0.4, 0.08, h + 0.06, 0.82, tint(0xffffff), { faces: 'fblrd' });
  });
}

function tuft(b: PartBin, m: PlantMaterials, x: number, z: number, size: number, seed: number, flower?: number) {
  if (b.far) return;
  for (let i = 0; i < 6; i++) {
    const a = hash01(seed + i) * TAU, h = size * (0.6 + hash01(seed + i + 20) * 0.6), d = v3(Math.sin(a), 0, Math.cos(a)), s = v3(d.z, 0, -d.x).multiplyScalar(size * 0.09);
    const p = v3(x, G, z).addScaledVector(d, size * 0.15), top = p.clone().addScaledVector(d, h * 0.45).add(v3(0, h, 0)), n = UP.clone().addScaledVector(d, 0.35).normalize();
    const c = shade(hash01(seed + i + 60) > 0.6 ? 0xa4bc52 : 0x74a744, seed + i, 0.15);
    b.vertex(m.leaf, p.clone().sub(s), n, 0, 0, c, 0.6); b.vertex(m.leaf, p.clone().add(s), n, 0, 0, c, 0.6); b.vertex(m.leaf, top, n, 0, 0, c, 1.1);
    if (flower !== undefined && i < 3) b.blob(m.leaf, top, size * 0.15, size * 0.09, size * 0.15, shade(flower, seed + i, 0.1), seed + i, 1, 0.1, 6, 2);
  }
}

/** Laubmasse aus einzelnen Blättern um einen dunkleren Kern. */
function foliage(b: PartBin, m: PlantMaterials, c: V, sx: number, sy: number, sz: number, n: number, leaf: number, seed: number, tones: number[], sq = 1) {
  if (b.far) { n = Math.round(n / 16); leaf *= 2.4; }
  const core = b.far ? 1.04 : 0.86; // fern trägt der runde Kern das Bild, nicht die Blätter
  b.blob(m.leaf, c, sx * core, sy * core, sz * core, b.far ? tint(tones[1], 0.88) : tint(tones[0], 0.55), seed, sq, 0.1, 10, 6);
  const pw = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), sq);
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + hash01(seed + i) * 0.5, r = Math.sqrt(1 - y * y), k = 0.88 + hash01(seed + i * 3) * 0.2;
    const d = v3(Math.cos(a) * r, y, Math.sin(a) * r), p = c.clone().add(v3(pw(d.x) * sx * k, pw(d.y) * sy * k, pw(d.z) * sz * k));
    const e1 = v3(hash01(seed + i * 5) - 0.5, hash01(seed + i * 5 + 1) - 0.5, hash01(seed + i * 5 + 2) - 0.5).normalize(), e2 = v3(0, 0, 0).crossVectors(d, e1).normalize();
    e1.addScaledVector(d, 0.4).normalize().multiplyScalar(leaf); e2.multiplyScalar(leaf * 0.55);
    const col = shade(tones[Math.floor(hash01(seed + i * 7) * tones.length)], seed + i, 0.14), nn = d.clone().add(v3(0, 0.25, 0)).normalize(), s = 0.72 + 0.38 * smoothstep(d.y, -0.8, 0.7);
    const A = p.clone().sub(e1), B = p.clone().add(e2), C = p.clone().add(e1), D = p.clone().sub(e2);
    if (b.far) for (const q of [A, B, C, D]) q.y = Math.max(q.y, c.y - sy); // große Blätter nicht in den Boden
    for (const q of [A, B, C, A, C, D]) b.vertex(m.leaf, q, nn, 0, 0, col, s);
  }
}
function tree(b: PartBin, m: PlantMaterials, x: number, z: number, h: number, seed: number) {
  const p = v3(x, G, z), top = v3(x + (hash01(seed) - 0.5) * 0.2, h * 0.55, z);
  b.beam(m.grain, p, top, 0.17, 0.17, tint(0x8a6c50), { bevel: 0.28, w1: 0.09, h1: 0.09 });
  const T = [0x5f9a3c, 0x78b04a, 0x8fc25a, 0x6aa645];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + seed, r = i ? h * 0.15 : 0, s = h * (i ? 0.19 : 0.25), q = v3(x + Math.sin(a) * r, h * (i ? 0.58 + 0.1 * (i % 3) : 0.74), z + Math.cos(a) * r);
    if (i && !b.far) b.beam(m.grain, top.clone().add(v3(0, -h * 0.12, 0)), q, 0.06, 0.06, tint(0x8a6c50), { bevel: 0, ends: false });
    foliage(b, m, q, s, s * 0.86, s, 105, h * 0.04, seed * 31 + i * 200, T);
  }
}

// ── Maße ────────────────────────────────────────────
/** Oberkante der Betonplatten; Außenradius des ganzen Geländes (Mitte bei z = CZ). */
const G = 0.08;
const R_OUT = 20.9;
const CZ = -2.5;
const HALL = { x0: -11, x1: 11, z0: 0.2, z1: 5.2, h: 5.2, bay: 2.2, n: 10, gate: 6 };
const BOILER = { x0: 0.6, x1: 6.4, z0: -4.9, z1: -0.1, h: 9.6 };
/** Versatz des zweiten Kesselhauses mit Filter. */
const BLOCK2 = -8.4;
const OFFICE = { x0: -10.9, x1: -6.35, z0: 5.35, z1: 8.3, h: 3.3 };
const CHIMNEY = { x: 9.35, z: -6.3, h: 19 };
/** Kühltürme: `s` weitet den Grundriss, die Höhe bleibt. */
const TOWERS = [{ x: -12.2, z: -8.4, s: 1.24 }, { x: -6.2, z: -15.6, s: 1.24 }, { x: 3.0, z: -16.2, s: 1.24 }];
const YARD = { x0: 7.95, x1: 12.3, z0: -3.6, z1: 6.6 };
/** Die Schaltanlage steht rechts neben der Halle. */
const YARD_DX = 4.4;
const HEAP = { x: -14.9, z: 0.9, rx: 2.35, rz: 3.1 };
const TOWER_H = 11.5;
const LIP = 1.25;
const towerR = (y: number) => 1.85 * Math.sqrt(1 + Math.pow((y - 8.8) / 5.95, 2));
/** Umriss der befestigten Fläche (abgerundetes Quadrat). */
const rimR = (a: number) => 18.8 / Math.pow(Math.pow(Math.abs(Math.sin(a)), 2.6) + Math.pow(Math.abs(Math.cos(a)), 2.6), 1 / 2.6);

// ── Gelände ─────────────────────────────────────────

/** Umriss verfeinern und an den Rand der befestigten Fläche anlegen. */
function fit(pts: Array<[number, number]>, inset = 0.25): THREE.Vector2[] {
  const out: THREE.Vector2[] = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.5));
    for (let k = 0; k < n; k++) {
      const x = lerp(p[0], q[0], k / n), z = lerp(p[1], q[1], k / n), r = Math.hypot(x, z - CZ), R = rimR(Math.atan2(x, z - CZ)) - inset, f = r > R ? R / r : 1;
      const v = new THREE.Vector2(x * f, CZ + (z - CZ) * f), l = out[out.length - 1];
      if (!l || l.distanceTo(v) > 0.02) out.push(v);
    }
  });
  return out;
}
const inPoly = (p: THREE.Vector2[], x: number, z: number) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i].y > z !== p[j].y > z && x < ((p[j].x - p[i].x) * (z - p[i].y)) / (p[j].y - p[i].y) + p[i].x) c = !c;
  return c;
};

const LAWNS: Array<Array<[number, number]>> = [
  [[12.35, 7.1], [20, 7.1], [20, 11.8], [15.3, 11.8], [15.3, 8.6], [12.35, 8.6]],
  [[8.1, 13.75], [17, 13.75], [17, 21], [8.1, 21]],
  [[-17, 13.75], [1.0, 13.75], [1.0, 21], [-17, 21]],
  [[-20, -12.6], [-12.4, -13.3], [-11.1, -15], [-11.1, -23], [-21, -23]],
  [[7.9, -16.6], [21, -16.6], [21, -24], [7.9, -24]],
  [[-2.7, -18.6], [-0.5, -18.6], [-0.5, -24], [-2.7, -24]],
  [[-21, -3.0], [-17.0, -3.0], [-17.0, -6.6], [-21, -6.6]],
];

function buildGround(b: PartBin, m: PlantMaterials) {
  // Ausfransender Erd- und Kiesrand rund um das Gelände
  const A = tint(0xbca67e), B = tint(0x94815c), C = tint(0xd6c8a6);
  b.grid(m.soil, range(0, TAU, b.far ? 48 : 120), range(0, 1, b.far ? 3 : 8), (a, t) => {
    const R0 = rimR(a) - 0.4, r = lerp(R0, R_OUT, t), x = Math.sin(a) * r, z = CZ + Math.cos(a) * r;
    const n1 = soft(x * 0.8 + 20, z * 0.8 + 20, 82), n2 = soft(x * 2.6 + 30, z * 2.6 + 30, 83);
    return { p: v3(x, 0.025, z), uv: [x / 1.5, z / 1.5], c: A.clone().lerp(B, n1 * 0.8).lerp(C, n2 * 0.4), s: 0.95, a: smoothstep(R_OUT - 0.1 - r + (n2 - 0.6) * 0.7, 0, 0.55) };
  }, { closed: true, flip: true });

  // Betonplatten: ein Umriss, Fugen aus der Textur, Flecken aus Vertex-Farben
  const N = b.far ? 48 : 72, stain = (x: number, z: number) => {
    const coal = Math.exp(-(Math.pow(x - HEAP.x, 2) + Math.pow(z - HEAP.z - 0.8, 2)) / 12), n = soft(x * 0.7 + 40, z * 0.7 + 40, 84);
    const near = Math.max(0, 1 - Math.max(Math.abs(x) - 11, Math.abs(z - 2.7) - 2.5, 0) / 0.8);
    return (0.92 + n * 0.12) * (1 - coal * 0.42) * (1 - near * 0.12);
  };
  const slabC = tint(0xd9d2c2);
  b.grid(m.shell, range(0, TAU, N), range(0, 1, b.far ? 4 : 26), (a, t) => {
    const r = t * (rimR(a) - 0.12), x = Math.sin(a) * r, z = CZ + Math.cos(a) * r;
    return { p: v3(x, G, z), uv: [x / 3.6, z / 3.6], c: slabC, s: stain(x, z) };
  }, { closed: true, flip: true });
  // Randsteine
  const kerbs = b.far ? 48 : 130;
  for (let i = 0; i < kerbs; i++) {
    const a = (i / kerbs) * TAU, e = ((i + 0.96) / kerbs) * TAU, p = pol(a, rimR(a) - 0.06, 0.06).add(v3(0, 0, CZ)), q = pol(e, rimR(e) - 0.06, 0.06).add(v3(0, 0, CZ));
    b.beam(m.conc, p, q, 0.17, 0.16, shade(CONC, i, 0.07), { bevel: 0.12, up: UP, ends: !b.far });
  }

  // Asphalt: Zufahrt zum Tor und Weg zum Kohlelager
  const road = fit([[1.45, 5.3], [5.25, 5.3], [5.25, 8.75], [6.3, 8.75], [6.3, 6.8], [12.0, 6.8], [12.0, 8.75], [15.0, 8.75], [15.0, 11.0], [5.25, 11.0], [5.25, 21], [1.45, 21], [1.45, 11.0], [-13.4, 11.0], [-17.5, 8.4], [-17.5, 4.9], [-11.6, 4.9], [-11.6, 8.75], [1.45, 8.75]], 0.0);
  slab(b, m.grain, road, G + 0.014, (x, z) => tint(ASPHALT, 0.92 + soft(x * 0.9 + 50, z * 0.9 + 50, 85) * 0.16), false, 0, 1.6);
  const mark = (x0: number, z0: number, x1: number, z1: number, c = WHITE) => box(b, m.paint, x0, G, z0, x1, G + 0.026, z1, tint(c, 0.95), { faces: 't' });
  for (let z = 6.9; z < 15.8; z += 1.0) if (z < 11 || z > 13.5) mark(3.31, z, 3.39, z + 0.55);
  for (let x = -12.8; x < 14.4; x += 1.0) if (x < 0.8 || x > 5.4) mark(x, 9.86, x + 0.55, 9.93);
  for (const x of [1.58, 5.05]) { mark(x, 5.5, x + 0.07, 8.7); mark(x, 11.05, x + 0.07, 11.8); mark(x, 13.6, x + 0.07, 16.1); }
  // Parkplatz
  for (let i = 0; i < 6; i++) mark(6.36 + i * 1.11, 6.85, 6.42 + i * 1.11, 8.65);
  // Sperrfläche vor dem Tor, Zebrastreifen zur Schaltwarte
  for (let i = 0; i < 9 && !b.far; i++) {
    const x = 1.8 + i * 0.36;
    b.quad(m.paint, v3(x, G + 0.028, 6.3), v3(x + 0.14, G + 0.028, 6.3), v3(x + 0.44, G + 0.028, 5.65), v3(x + 0.3, G + 0.028, 5.65), tint(YELLOW));
  }
  for (const [z0, z1] of [[5.58, 5.65], [6.3, 6.37]]) mark(1.75, z0, 5.0, z1, YELLOW);
  for (let i = 0; i < 6; i++) mark(-8.35 + i * 0.3, 8.85, -8.2 + i * 0.3, 10.9);

  // Rasenflächen mit Einfassung
  const edge = tint(0xcfc8b8);
  LAWNS.forEach((L, li) => {
    const P = fit(L, 0.16);
    slab(b, m.grain, P, G + 0.05, (x, z) => tint(0x7fae49).lerp(tint(0x9cc05a), soft(x * 1.3 + 7, z * 1.3 + 7, 86)).multiplyScalar(0.95), false, 0, 0.8);
    if (!b.far) P.forEach((p, i) => {
      const q = P[(i + 1) % P.length];
      b.beam(m.conc, v3(p.x, G + 0.03, p.y), v3(q.x, G + 0.03, q.y), 0.09, 0.09, edge, { bevel: 0, ends: false });
    });
    const xs = P.map((p) => p.x), zs = P.map((p) => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), n = Math.round((x1 - x0) * (z1 - z0) * 4);
    for (let i = 0; i < n; i++) {
      const x = lerp(x0, x1, hash01(i * 3 + li * 997)), z = lerp(z0, z1, hash01(i * 3 + 1 + li * 997)), f = hash01(i * 3 + 2 + li * 997);
      if (inPoly(P, x, z)) tuft(b, m, x, z, 0.17 + f * 0.13, i * 11 + li * 77, f > 0.93 ? 0xf6f0e0 : f > 0.87 ? 0xf2c53a : f > 0.83 ? 0xe06a8a : undefined);
    }
  });
}

/** Kleinteile und Grün auf dem Gelände. */
function buildSite(b: PartBin, m: PlantMaterials) {
  for (const [x, z, h, s] of [[16.4, 8.2, 3.0, 1], [16.2, 10.4, 2.6, 2], [13.6, 7.9, 2.4, 3], [10.2, 14.6, 2.6, 4], [-14.2, -14.4, 3.1, 5], [-12.4, -16.2, 2.6, 7], [-17.6, -4.8, 2.4, 8], [12.4, -17.4, 2.9, 9], [9.2, -18.0, 2.4, 10], [-1.6, -19.8, 2.5, 11], [-10.8, 14.5, 2.5, 12]]) tree(b, m, x, z, h, s);
  // Hecke am Gleis
  for (let i = 0; i < 9; i++) foliage(b, m, v3(-7.6 + i * 0.86, G + 0.28, 14.25), 0.46, 0.3, 0.25, 80, 0.085, 400 + i * 131, [0x5c9440, 0x74aa4c, 0x86ba58], 0.6);
  for (const [x, z, ry] of [[0.9, 8.3, 0], [5.75, 11.5, Math.PI], [-11.9, 11.5, Math.PI], [-4.4, 11.5, Math.PI], [12.6, 11.5, Math.PI], [7.9, -8.6, 0.4], [-17.9, -1.0, Math.PI / 2], [-0.4, -10.8, 0]]) lampPost(b, m, x, z, ry);
  buildRailway(b, m);
  [[0xd13f2e, 0], [0xf4f2ea, 1], [0x3f86c4, 3], [0xf6bd2c, 4]].forEach(([c, i]) => car(b, m, v3(6.94 + i * 1.11, G + 0.014, 7.75), i % 2 ? 0 : Math.PI, c));
  car(b, m, v3(-3.7, G, 7.3), Math.PI / 2 + 0.06, WHITE, true);
  car(b, m, v3(10.4, G + 0.014, 9.35), -Math.PI / 2, 0x4fa574);
  gatehouse(b, m);
  if (b.far) return;
  // Bank am Rasen
  b.within(frame(v3(13.2, G, 8.15), Math.PI), () => {
    for (const s of [-1, 1]) { box(b, m.conc, s * 0.5 - 0.05, 0, -0.17, s * 0.5 + 0.05, 0.3, 0.17, tint(CONC)); b.beam(m.paint, v3(s * 0.5, 0.3, -0.16), v3(s * 0.5, 0.66, -0.25), 0.05, 0.04, tint(STEEL)); }
    for (let i = 0; i < 4; i++) b.block(m.grain, 0, 0.33, -0.13 + i * 0.09, 1.3, 0.035, 0.075, shade(0xc89a64, i, 0.1), 'x');
    for (let i = 0; i < 2; i++) b.block(m.grain, 0, 0.48 + i * 0.13, -0.2 - i * 0.03, 1.3, 0.09, 0.03, shade(0xc89a64, i + 9, 0.1), 'x');
  });
  // Poller am Tor
  for (const x of [1.72, 4.88]) {
    cyl(b, m.paint, v3(x, G, 5.75), v3(x, 0.72, 5.75), 0.09, tint(YELLOW), { seg: 12 });
    for (const y of [0.26, 0.5]) b.within(frame(v3(x, y, 5.75)), () => b.lathe(m.paint, [[0.093, 0], [0.093, 0.1]], 12, () => tint(0x2c2c2e)));
  }
  // Kabeltrommeln, Paletten mit Rohren, Fässer rechts am Tor
  const reel = (x: number, z: number, r: number, ry: number, c: number) => b.within(frame(v3(x, G + r, z), ry, 0, -Math.PI / 2), () => {
    for (const y of [-0.24, 0.2]) { b.lathe(m.grain, [[0.05, y], [r, y], [r, y + 0.05], [0.05, y + 0.05]], 20, () => tint(0xd0a468)); disc(b, m.grain, r, y + 0.05, 20, tint(0xd0a468)); disc(b, m.grain, r, y, 20, tint(0xc09458), true); }
    for (let i = 0; i < 6; i++) b.within(frame(v3(0, -0.185 + i * 0.066, 0)), () => b.lathe(m.paint, [[r * 0.7, 0], [r * 0.74, 0.02], [r * 0.74, 0.046], [r * 0.7, 0.066]], 20, () => tint(c)));
    for (const y of [-0.255, 0.255]) for (let i = 0; i < 3; i++) b.within(frame(v3(0, y, 0), (i * Math.PI) / 3), () => box(b, m.grain, -r * 0.9, -0.01, -0.05, r * 0.9, 0.01, 0.05, tint(0xb98a50), { faces: 'fblrtd' }));
  });
  reel(6.05, 5.85, 0.52, 0.2, 0x2f3a40);
  reel(6.95, 5.95, 0.42, -0.35, 0xd8662c);
  const drum = (x: number, z: number, c: number) => b.within(frame(v3(x, G, z)), () => {
    b.lathe(m.paint, [[0.19, 0], [0.2, 0.01], [0.19, 0.03], [0.19, 0.19], [0.205, 0.2], [0.19, 0.21], [0.19, 0.37], [0.205, 0.38], [0.19, 0.39], [0.19, 0.55], [0.2, 0.57], [0.18, 0.58], [0.18, 0.56], [0.01, 0.56]], 16, () => tint(c));
    cyl(b, m.paint, v3(0.09, 0.56, 0), v3(0.09, 0.585, 0), 0.03, tint(STEEL), { seg: 8 });
  });
  drum(0.9, 5.65, PIPE_BLUE); drum(0.45, 5.6, PIPE_BLUE); drum(0.7, 6.0, YELLOW);
  b.within(frame(v3(-0.75, G, 5.95), 0.05), () => {
    for (const x of [-0.45, 0, 0.45]) box(b, m.grain, x - 0.05, 0, -0.35, x + 0.05, 0.1, 0.35, tint(0xb98a50));
    for (let i = 0; i < 6; i++) box(b, m.grain, -0.55, 0.1, -0.35 + i * 0.12, 0.55, 0.13, -0.26 + i * 0.12, shade(0xd0a468, i, 0.12));
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) {
      const y = 0.21 + r * 0.14, z = -0.24 + (i + r * 0.5) * 0.16, c = shade(0xc88458, r * 9 + i, 0.12);
      cyl(b, m.paint, v3(-0.68, y, z), v3(0.68, y, z), 0.078, c, { seg: 12, caps: false });
      for (const s of [-1, 1]) b.within(frame(v3(s * 0.67, y, z), 0, 0, -s * Math.PI / 2), () => { disc(b, m.paint, 0.078, 0, 12, c); disc(b, m.paint, 0.056, 0.004, 12, tint(0x33261f)); });
    }
  });
  // Hydrant
  b.within(frame(v3(-5.75, G, 6.0)), () => { b.lathe(m.paint, [[0.1, 0], [0.1, 0.04], [0.065, 0.06], [0.065, 0.42], [0.09, 0.44], [0.08, 0.52], [0.03, 0.58], [0.001, 0.59]], 12, () => tint(RED)); cyl(b, m.paint, v3(-0.13, 0.34, 0), v3(0.13, 0.34, 0), 0.04, tint(WHITE), { seg: 8 }); });
}

/** Gleis mit Bahnübergang, Kohlezug und Rangierlok. */
function buildRailway(b: PartBin, m: PlantMaterials) {
  const z = 12.7, L = 12.9;
  slab(b, m.grain, fit([[-16, z - 0.72], [16, z - 0.72], [16, z + 0.72], [-16, z + 0.72]], 0.1), G + 0.03, tint(0xa9a294), false, 0, 0.6);
  if (!b.far) for (let x = -L; x <= L; x += 0.48) if (x < 1.2 || x > 5.5) b.block(m.grain, x, G + 0.045, z, 0.2, 0.07, 1.24, shade(0x9a7a58, x * 9, 0.14), 'z', 0.06);
  for (const s of [-0.45, 0.45]) { box(b, m.paint, -L, G, z + s - 0.035, L, G + 0.14, z + s + 0.035, tint(0x9a7258)); box(b, m.paint, -L, G + 0.14, z + s - 0.03, L, G + 0.15, z + s + 0.03, tint(0xd6dce0), { faces: 't' }); }
  for (const [a, e] of [[-0.72, -0.5], [-0.4, 0.4], [0.5, 0.72]]) box(b, m.conc, 1.3, G, z + a, 5.4, G + 0.125, z + e, tint(CONC_DARK), { tile: CONC_TILE });
  // Andreaskreuze mit Blinklicht
  for (const [x, zz, ry] of [[5.75, 13.75, 0], [0.95, 11.6, Math.PI]]) b.within(frame(v3(x, G, zz), ry), () => {
    cyl(b, m.paint, v3(0, 0, 0), v3(0, 1.75, 0), 0.04, tint(STEEL), { seg: 8 });
    for (const s of [-1, 1]) { b.beam(m.paint, v3(-0.32 * s, 1.35, 0.06), v3(0.32 * s, 1.7, 0.06 + s * 0.006), 0.11, 0.02, tint(WHITE), { up: v3(0, 0, 1), bevel: 0 }); for (const e of [-1, 1]) b.beam(m.paint, v3(0.21 * s * e, 1.525 + 0.115 * e, 0.075 + s * 0.006), v3(0.32 * s * e, 1.525 + 0.175 * e, 0.075 + s * 0.006), 0.11, 0.012, tint(RED), { up: v3(0, 0, 1), bevel: 0 }); }
    cyl(b, m.beacon, v3(0, 1.1, 0.03), v3(0, 1.1, 0.1), 0.085, tint(0xffffff), { seg: 12 });
  });
  const wheels = (x: number) => { if (b.far) box(b, m.paint, x - 0.17, G + 0.15, z - 0.5, x + 0.17, G + 0.5, z + 0.5, tint(0x4a4e52), { faces: 'fblr' }); else for (const s of [-1, 1]) cyl(b, m.paint, v3(x, G + 0.34, z + s * 0.4), v3(x, G + 0.34, z + s * 0.5), 0.19, tint(0x4a4e52), { seg: 16 }); };
  const chassis = (x0: number, x1: number, c: number) => {
    box(b, m.paint, x0, G + 0.42, z - 0.42, x1, G + 0.56, z + 0.42, tint(c), { faces: 'fblrtd' });
    for (const x of [x0 + 0.42, x0 + 0.86, x1 - 0.86, x1 - 0.42]) wheels(x);
    if (!b.far) for (const [x, d] of [[x0, -1], [x1, 1]]) for (const s of [-0.28, 0.28]) { cyl(b, m.paint, v3(x, G + 0.49, z + s), v3(x + d * 0.14, G + 0.49, z + s), 0.035, tint(STEEL), { seg: 8 }); cyl(b, m.paint, v3(x + d * 0.14, G + 0.49, z + s), v3(x + d * 0.17, G + 0.49, z + s), 0.085, tint(STEEL_DARK), { seg: 10 }); }
  };
  // Vier Schüttgutwagen mit Kohle
  [0xb5523a, 0x4f7f8c, 0xb5523a, 0x5c8a5a].forEach((c, k) => {
    const x0 = -13.0 + k * 2.36, x1 = x0 + 2.0, y0 = G + 0.56, y1 = G + 1.36;
    chassis(x0, x1, 0x3c4246);
    const lo = [v3(x0 + 0.3, y0, z + 0.36), v3(x1 - 0.3, y0, z + 0.36), v3(x1 - 0.3, y0, z - 0.36), v3(x0 + 0.3, y0, z - 0.36)], hi = [v3(x0 + 0.04, y1, z + 0.52), v3(x1 - 0.04, y1, z + 0.52), v3(x1 - 0.04, y1, z - 0.52), v3(x0 + 0.04, y1, z - 0.52)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad(m.paint, lo[i], lo[j], hi[j], hi[i], tint(c), 1, [k, 0], [0.8, 1]); b.beam(m.paint, hi[i], hi[j], 0.06, 0.07, tint(c, 0.85), { bevel: 0 }); }
    for (let i = 0; i < 6 && !b.far; i++) for (const s of [0, 1]) { const t = (i + 0.5) / 6, p = lo[s ? 3 : 0].clone().lerp(lo[s ? 2 : 1], t), q = hi[s ? 3 : 0].clone().lerp(hi[s ? 2 : 1], t); b.beam(m.paint, p, q, 0.05, 0.05, tint(c, 0.88), { bevel: 0, ends: false }); }
    b.grid(m.grain, range(x0 + 0.06, x1 - 0.06, b.far ? 4 : 8), range(z + 0.5, z - 0.5, b.far ? 2 : 4), (x, zz) => ({ p: v3(x, y1 - 0.06 + 0.2 * (1 - Math.pow((zz - z) / 0.5, 2)) * (1 - Math.pow((x - (x0 + x1) / 2) / 0.95, 4)), zz), uv: [x, zz], c: tint(COAL) }));
    for (let i = 0; i < 55; i++) { const u = hash01(i * 3.3 + k) * 1.8 - 0.9, w = (hash01(i * 5.1 + k) - 0.5) * 0.86; lump(b, m, v3((x0 + x1) / 2 + u, y1 - 0.02 + 0.18 * (1 - Math.pow(w / 0.5, 2)), z + w), 0.085, i + k * 60 + 900); }
  });
  // Rangierlok
  const a = -3.5, e = -0.55, Y = G + 0.56;
  chassis(a, e, 0x34383a);
  box(b, m.paint, a + 0.05, Y, z - 0.5, e - 0.05, Y + 0.07, z + 0.5, tint(YELLOW), { faces: 'fblrtd' });
  b.block(m.paint, a + 1.98, Y + 0.38, z, 1.75, 0.66, 0.7, tint(RED), 'x', 0.1);
  b.block(m.paint, a + 1.98, Y + 0.4, z, 1.77, 0.12, 0.72, tint(WHITE), 'x', 0);
  b.within(frame(v3(a + 1.25, Y + 0.12, z + 0.355)), () => louvre(b, m, 0, 0.28, 1.1, 0.26, 0xa03426));
  cyl(b, m.paint, v3(a + 2.2, Y + 0.7, z), v3(a + 2.2, Y + 0.95, z), 0.07, tint(0x34383a), { seg: 10 });
  box(b, m.paint, a + 0.2, Y + 0.05, z - 0.48, a + 1.12, Y + 0.68, z + 0.48, tint(RED));
  box(b, m.paint, a + 0.24, Y + 0.68, z - 0.44, a + 1.08, Y + 1.1, z + 0.44, tint(0x3d6277), { faces: 'fblr' });
  for (const x of [a + 0.23, a + 0.66, a + 1.09]) for (const s of [-0.455, 0.455]) box(b, m.paint, x - 0.035, Y + 0.66, z + s - 0.03, x + 0.035, Y + 1.12, z + s + 0.03, tint(RED), { faces: 'fblr' });
  b.block(m.paint, a + 0.66, Y + 1.15, z, 1.04, 0.1, 1.06, tint(0xe8e6de), 'x', 0.2);
  for (const s of [-0.22, 0.22]) { cyl(b, m.lamp, v3(e - 0.21, Y + 0.45, z + s), v3(e - 0.1, Y + 0.45, z + s), 0.07, tint(0xffffff), { seg: 10 }); }
  for (const s of [-0.47, 0.47]) railing(b, m, [v3(a + 1.2, Y + 0.05, z + s), v3(e - 0.1, Y + 0.05, z + s)], 0.42, WHITE, 0.6);
}

/** Pkw bzw. Lieferwagen (`van`), Front nach +z lokal. */
function car(b: PartBin, m: PlantMaterials, at: V, ry: number, color: number, van = false) {
  const L = van ? 1.25 : 1.0, W = van ? 0.46 : 0.4, c = tint(color), glass = tint(0x3d6277); // Autoscheiben leuchten nachts nicht
  // Seitenansicht als (z, y)-Umriss: Karosserie und Fensterband
  const body = van
    ? [[-L, 0.2], [-L, 1.12], [-L + 0.06, 1.18], [0.62, 1.18], [1.0, 0.72], [L, 0.62], [L, 0.2]]
    : [[-L, 0.2], [-L, 0.58], [-0.62, 0.64], [0.42, 0.62], [L - 0.08, 0.52], [L, 0.42], [L, 0.2]];
  const cabin = van ? [[0.1, 0.72], [0.1, 1.08], [0.6, 1.08], [0.92, 0.72]] : [[-0.82, 0.62], [-0.5, 0.93], [0.08, 0.93], [0.46, 0.62]];
  const extrude = (P: number[][], w0: number, w1: number, mat: THREE.Material, col: THREE.Color, y0: number, y1: number) => {
    const w = (y: number) => lerp(w0, w1, clamp((y - y0) / (y1 - y0), 0, 1)), n = P.length;
    for (let i = 0; i < n; i++) { const [za, ya] = P[i], [zb, yb] = P[(i + 1) % n]; b.quad(mat, v3(w(ya), ya, za), v3(-w(ya), ya, za), v3(-w(yb), yb, zb), v3(w(yb), yb, zb), col); }
    for (const s of [1, -1]) for (const t of THREE.ShapeUtils.triangulateShape(P.map(([z, y]) => new THREE.Vector2(z, y)), [])) {
      const q = t.map((i) => v3(s * w(P[i][1]), P[i][1], P[i][0])), nn = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0]));
      if (nn.x * s < 0) q.reverse();
      for (const p of q) b.vertex(mat, p, v3(s, 0, 0), p.z, p.y, col);
    }
  };
  b.within(frame(at, ry), () => {
    extrude(body, W, W * (van ? 0.94 : 1), m.paint, c, 0.2, 1.18);
    if (van) {
      extrude(cabin.map(([z, y]) => [z + 0.01, y]), W + 0.006, W * 0.95 + 0.006, m.paint, glass, 0.2, 1.18);
      b.quad(m.paint, v3(-W * 0.86, 0.75, 0.985), v3(W * 0.86, 0.75, 0.985), v3(W * 0.84, 1.13, 0.672), v3(-W * 0.84, 1.13, 0.672), glass);
      for (const s of [-1, 1]) box(b, m.paint, s * W - 0.008, 0.5, -1.15, s * W + 0.008, 0.62, 0.05, tint(FRAME));
    } else {
      extrude(cabin, W * 0.94, W * 0.76, m.paint, glass, 0.62, 0.93);
      box(b, m.paint, -W * 0.77, 0.92, -0.52, W * 0.77, 0.955, 0.1, c, { faces: 'fblrt' });
      for (const s of [-1, 1]) for (const [z0, y0, z1, y1] of [[-0.82, 0.62, -0.5, 0.94], [-0.2, 0.62, -0.2, 0.94], [0.46, 0.62, 0.08, 0.94]]) b.beam(m.paint, v3(s * W * 0.95, y0, z0), v3(s * W * 0.77, y1, z1), 0.05, 0.05, c, { bevel: 0, ends: false });
    }
    box(b, m.paint, -W - 0.01, 0.17, -L - 0.02, W + 0.01, 0.3, L + 0.02, tint(0x3a3e42), { faces: 'fblrd' });
    for (const s of [-1, 1]) {
      box(b, m.lamp, s * W * 0.72 - 0.07, 0.36, L - 0.03, s * W * 0.72 + 0.07, 0.44, L + 0.012, tint(0xffffff), { faces: 'flrt' });
      box(b, m.paint, s * W * 0.76 - 0.06, 0.4, -L - 0.012, s * W * 0.76 + 0.06, 0.5, -L + 0.02, tint(RED), { faces: 'blrt' });
      box(b, m.paint, s * (W + 0.06) - 0.04, 0.64, 0.36, s * (W + 0.06) + 0.04, 0.72, 0.44, c);
      for (const z of [-L * 0.62, L * 0.62]) { cyl(b, m.paint, v3(s * (W - 0.12), 0.17, z), v3(s * (W + 0.025), 0.17, z), 0.17, tint(0x26282a), { seg: 18 }); if (!b.far) cyl(b, m.paint, v3(s * (W + 0.02), 0.17, z), v3(s * (W + 0.035), 0.17, z), 0.1, tint(0xd2d8da), { seg: 10 }); }
    }
  });
}

/** Pförtnerhaus mit Schranke an der Einfahrt. */
function gatehouse(b: PartBin, m: PlantMaterials) {
  b.within(frame(v3(5.75, 0, 13.95)), () => {
    const c = tint(WHITE), w = 1.7, d = 1.5, h = 1.9;
    const face = (at: THREE.Matrix4, len: number, extra?: () => void) => b.within(at, () => {
      const q = { x: 0.15, y: 0.85, w: len - 0.3, h: 0.8 };
      wall(b, m.shell, len, h, [q], c, { depth: 0.1, tile: CONC_TILE });
      windowGrid(b, m, q, 2, 1, FRAME, m.pane, -0.06);
      extra?.();
    });
    face(frame(v3(0.3, 0, d)), w);
    face(frame(v3(0.3, 0, 0), -Math.PI / 2), d);
    face(frame(v3(0.3 + w, 0, d), Math.PI / 2), d);
    b.within(frame(v3(0.3 + w, 0, 0), Math.PI), () => { wall(b, m.shell, w, h, [], c, { tile: CONC_TILE }); door(b, m, 0.5, G, 0.7, 1.6, RED); });
    box(b, m.paint, 0, h, -0.3, 0.6 + w, h + 0.13, d + 0.3, tint(RED), { faces: 'fblrtd' });
  });
  // Schranke, halb geöffnet
  b.within(frame(v3(5.6, G, 15.2)), () => {
    box(b, m.paint, -0.13, 0, -0.13, 0.13, 0.75, 0.13, tint(YELLOW));
    b.within(frame(v3(0, 0.66, 0.17), 0, 0, Math.PI - 0.95), () => { for (let i = 0; i < 9; i++) box(b, m.paint, -0.5 + i * 0.45, -0.045, -0.02, -0.05 + i * 0.45, 0.045, 0.02, tint(i % 2 ? RED : WHITE), { faces: 'fblrtd' }); });
  });
}

// ── Turbinenhalle ───────────────────────────────────
const LETTERS: Record<string, number[][]> = {
  K: [[0, 0, 0, 1], [0, 0.4, 0.58, 1], [0.2, 0.55, 0.62, 0]],
  R: [[0, 0, 0, 1], [0, 1, 0.52, 1], [0.52, 1, 0.52, 0.5], [0, 0.5, 0.52, 0.5], [0.24, 0.5, 0.58, 0]],
  A: [[0, 0, 0.3, 1], [0.3, 1, 0.6, 0], [0.13, 0.33, 0.47, 0.33]],
  F: [[0, 0, 0, 1], [0, 1, 0.55, 1], [0, 0.52, 0.45, 0.52]],
  T: [[0.29, 0, 0.29, 1], [0, 1, 0.58, 1]],
  W: [[0, 1, 0.18, 0], [0.18, 0, 0.38, 0.75], [0.38, 0.75, 0.58, 0], [0.58, 0, 0.76, 1]],
  E: [[0, 0, 0, 1], [0, 1, 0.55, 1], [0, 0.5, 0.46, 0.5], [0, 0, 0.55, 0]],
};
function lettering(b: PartBin, mat: THREE.Material, text: string, h: number, c: THREE.Color) {
  let x = 0;
  for (const ch of text) {
    const L = LETTERS[ch], w = Math.max(...L.flatMap((s) => [s[0], s[2]]));
    L.forEach(([x0, y0, x1, y1], i) => {
      const p = v3((x + x0) * h, y0 * h, 0), q = v3((x + x1) * h, y1 * h, 0), d = q.clone().sub(p).normalize().multiplyScalar(h * 0.07);
      b.beam(mat, p.sub(d).setZ(i * 0.002), q.add(d).setZ(i * 0.002), 0.13 * h / 0.9, 0.12, c, { up: v3(0, 0, 1), bevel: 0 });
    });
    x += w + 0.3;
  }
}
const textWidth = (t: string) => [...t].reduce((s, ch) => s + Math.max(...LETTERS[ch].flatMap((k) => [k[0], k[2]])) + 0.3, -0.3);

const SIDE_WINDOWS: Hole[] = [{ x: 0.5, y: 2.3, w: 1.7, h: 2.1 }, { x: 2.8, y: 2.3, w: 1.7, h: 2.1 }];

function buildHall(b: PartBin, m: PlantMaterials) {
  const { x0, x1, z0, z1, h, bay } = HALL, W = x1 - x0, D = z1 - z0, conc = tint(CONC);
  const holes: Hole[] = [];
  for (let i = 0; i < HALL.n; i++) {
    const x = i * bay + 0.27, w = bay - 0.54;
    if (i === HALL.gate) holes.push({ x, y: G, w, h: 3.0 }, { x, y: 3.42, w, h: 0.98 });
    else if (i > 1) holes.push({ x, y: 0.75, w, h: 3.65 });
    else holes.push({ x, y: 3.5, w, h: 0.9 });
  }
  b.within(frame(v3(x0, 0, z1)), () => {
    wall(b, m.conc, W, h, holes, conc, { depth: 0.26, tile: CONC_TILE });
    holes.forEach((q) => { if (q.y > 0.5) windowGrid(b, m, q, q.h > 2 ? 4 : 4, q.h > 2 ? 7 : 2, FRAME, m.glass, -0.14); });
    // Pfeiler, Sockel, Fensterbänke
    for (let i = 0; i <= HALL.n; i++) {
      const x = clamp(i * bay, 0.17, W - 0.17);
      box(b, m.conc, x - 0.17, 0, 0, x + 0.17, h - 0.35, 0.2, tint(0xeee7d8), { sh: [0.84, 1], tile: CONC_TILE });
    }
    holes.forEach((q) => { if (q.y > 0.5 && q.y < 1) box(b, m.conc, q.x - 0.02, q.y - 0.1, 0, q.x + q.w + 0.02, q.y, 0.13, tint(0xf0eadc), { faces: 'flrtd', tile: CONC_TILE }); });
    // Tor: halb hochgefahrenes Rolltor mit Kasten, Führungsschienen und Warnkante
    const g = holes.find((q) => q.h === 3.0)!;
    for (const s of [g.x, g.x + g.w - 0.09]) box(b, m.paint, s, G, -0.16, s + 0.09, 3.08, 0.02, tint(YELLOW));
    box(b, m.paint, g.x - 0.05, 3.02, -0.05, g.x + g.w + 0.05, 3.36, 0.24, tint(FRAME), { faces: 'fblrtd' });
    if (b.far) box(b, m.paint, g.x + 0.08, 2.03, -0.1, g.x + g.w - 0.08, 3.08, -0.05, tint(0x5fa9bd), { faces: 'fbd' });
    else for (let i = 0; i < 8; i++) {
      const y = 2.12 + i * 0.12;
      b.quad(m.paint, v3(g.x + 0.08, y, -0.08), v3(g.x + g.w - 0.08, y, -0.08), v3(g.x + g.w - 0.08, y + 0.11, -0.055), v3(g.x + 0.08, y + 0.11, -0.055), tint(0x5fa9bd));
      b.quad(m.paint, v3(g.x + g.w - 0.08, y, -0.1), v3(g.x + 0.08, y, -0.1), v3(g.x + 0.08, y + 0.12, -0.1), v3(g.x + g.w - 0.08, y + 0.12, -0.1), tint(0x5fa9bd));
    }
    for (let i = 0; i < 10; i++) box(b, m.paint, g.x + 0.08 + (i * (g.w - 0.16)) / 10, 2.03, -0.1, g.x + 0.08 + ((i + 1) * (g.w - 0.16)) / 10, 2.13, -0.04, tint(i % 2 ? 0x2c2c2e : YELLOW), { faces: 'fbd' });
    // Wandleuchten an den Pfeilern
    for (const i of [2, 4, 6, 7, 9]) {
      const x = i * bay;
      box(b, m.paint, x - 0.1, 3.0, 0.2, x + 0.1, 3.06, 0.42, tint(FRAME), { faces: 'fblrtd' });
      box(b, m.lamp, x - 0.08, 2.97, 0.24, x + 0.08, 3.0, 0.4, tint(0xffffff), { faces: 'fblrd' });
    }
  });
  // Innenseiten der Wände (mit denselben Öffnungen)
  const inside = (at: THREE.Matrix4, w: number, q: Hole[]) => { if (!b.far) b.within(at, () => wall(b, m.inner, w, h, q.map((k) => ({ ...k, x: w - k.x - k.w })), (y) => tint(y < 1.4 ? 0x6fa3a8 : 0xe8e6da), { depth: 0, seams: [1.4], dirt: 0.5 })); };
  inside(frame(v3(x1, 0, z1 - 0.26), Math.PI), W, holes);
  inside(frame(v3(x0 + 0.22, 0, z1), Math.PI / 2), D, SIDE_WINDOWS);
  inside(frame(v3(x1 - 0.22, 0, z0), -Math.PI / 2), D, SIDE_WINDOWS);
  // Seiten- und Rückwand
  for (const [px, ry, len] of [[x0, -Math.PI / 2, D], [x1, Math.PI / 2, D]] as const) b.within(frame(v3(px, 0, ry < 0 ? z0 : z1), ry), () => {
    const q = SIDE_WINDOWS;
    wall(b, m.conc, len, h, q, conc, { depth: 0.22, tile: CONC_TILE, u0: 3 });
    q.forEach((k) => windowGrid(b, m, k, 4, 4, FRAME, m.glass, -0.12));
    for (const x of [0.17, len / 2, len - 0.17]) box(b, m.conc, x - 0.17, 0, 0, x + 0.17, h - 0.35, 0.14, tint(0xeee7d8), { sh: [0.84, 1], tile: CONC_TILE });
    door(b, m, 1.15, G, 0.8, 1.75, px < 0 ? RED : PIPE_BLUE);
    box(b, m.conc, 0.95, 1.98, 0, 2.15, 2.06, 0.55, tint(CONC), { faces: 'flrtd', tile: CONC_TILE });
  });
  b.within(frame(v3(x1, 0, z0), Math.PI), () => wall(b, m.conc, W, h, [], conc, { tile: CONC_TILE }));

  // Attika mit farbigem Blechband, Dachhaut
  for (const [ax, az, bx, bz] of [[x0 - 0.12, z1 - 0.1, x1 + 0.12, z1 + 0.24], [x0 - 0.12, z0 - 0.1, x1 + 0.12, z0 + 0.08], [x0 - 0.2, z0, x0 + 0.12, z1], [x1 - 0.12, z0, x1 + 0.2, z1]]) {
    box(b, m.clad, ax, h - 0.35, az, bx, h + 0.32, bz, tint(CLAD[0], 1.1), { tile: CLAD_TILE, faces: 'fblrd' });
    box(b, m.paint, ax - 0.03, h + 0.32, az - 0.03, bx + 0.03, h + 0.38, bz + 0.03, tint(WHITE), { faces: 'fblrtd' });
  }
  box(b, m.grain, x0, h, z0, x1, h + 0.06, z1, tint(0xc2c4c0), { faces: 't', tile: 1.4 });
  // Oberlicht-Laterne über die ganze Länge
  const zc = (z0 + z1) / 2, LX0 = x0 + 0.9, LX1 = x1 - 0.9, ly = h + 0.06, n = 18;
  for (const s of [-1, 1]) b.within(s > 0 ? frame(v3(LX0, ly, zc + 0.85)) : frame(v3(LX1, ly, zc - 0.85), Math.PI), () => {
    const L = LX1 - LX0;
    box(b, m.clad, 0, 0, -0.05, L, 0.24, 0, tint(CLAD[2]), { faces: 'ft', tile: CLAD_TILE });
    windowGrid(b, m, { x: 0, y: 0.24, w: L, h: 0.5 }, n * 2, 1, WHITE, m.pane, -0.05);
  });
  for (const s of [-1, 1]) {
    b.quad(m.clad, v3(s > 0 ? LX0 - 0.15 : LX1 + 0.15, ly + 0.72, zc + s * 1.02), v3(s > 0 ? LX1 + 0.15 : LX0 - 0.15, ly + 0.72, zc + s * 1.02), v3(s > 0 ? LX1 + 0.15 : LX0 - 0.15, ly + 1.12, zc), v3(s > 0 ? LX0 - 0.15 : LX1 + 0.15, ly + 1.12, zc), tint(CLAD[1]), CLAD_TILE);
    b.beam(m.paint, v3(LX0 - 0.16, ly + 0.7, zc + s * 1.02), v3(LX1 + 0.16, ly + 0.7, zc + s * 1.02), 0.05, 0.09, tint(WHITE), { bevel: 0 });
    const xe = s > 0 ? LX1 : LX0, A = v3(xe, ly, zc + s * 0.85), B = v3(xe, ly, zc - s * 0.85), hh = v3(0, 0.76, 0);
    b.quad(m.clad, A, B, B.clone().add(hh), A.clone().add(hh), tint(CLAD[2]), CLAD_TILE);
    const nn = v3(s, 0, 0); for (const q of [A.clone().add(hh), B.clone().add(hh), v3(xe, ly + 1.1, zc)]) b.vertex(m.clad, q, nn, q.z / CLAD_TILE, q.y / CLAD_TILE, tint(CLAD[2]));
  }
  b.beam(m.paint, v3(LX0 - 0.16, ly + 1.13, zc), v3(LX1 + 0.16, ly + 1.13, zc), 0.2, 0.05, tint(WHITE), { bevel: 0.2 });
  // Dachlüfter-Sockel und Kabelkanal
  for (const x of ROOF_FANS) b.within(frame(v3(x, ly, z1 - 0.75)), () => {
    box(b, m.paint, -0.36, 0, -0.36, 0.36, 0.2, 0.36, tint(STEEL));
    b.lathe(m.paint, [[0.34, 0.2], [0.31, 0.24], [0.31, 0.42], [0.36, 0.5], [0.33, 0.5], [0.28, 0.42], [0.28, 0.24], [0.02, 0.22]], 20, () => tint(STEEL));
    for (let i = 0; i < 3 && !b.far; i++) b.within(frame(v3(0, 0.49, 0), (i * Math.PI) / 3), () => b.beam(m.paint, v3(-0.34, 0, 0), v3(0.34, 0, 0), 0.02, 0.02, tint(STEEL_DARK), { bevel: 0 }));
  });
  pipe(b, m.paint, [v3(x0 + 0.5, ly + 0.16, z0 + 0.5), v3(BOILER.x0 - 0.6, ly + 0.16, z0 + 0.5), v3(BOILER.x0 - 0.6, ly + 0.16, -0.1)], 0.09, tint(PIPE_BLUE));

  // Schriftzug auf der Attika
  const text = 'KRAFTWERK', lh = 1.12, tw = textWidth(text) * lh, tx = 4.4 - tw / 2;
  b.within(frame(v3(tx, h + 0.55, z1 + 0.06)), () => lettering(b, m.inner, text, lh, tint(RED)));
  for (const y of [h + 0.7, h + 1.45]) b.beam(m.paint, v3(tx - 0.1, y, z1 - 0.04), v3(tx + tw + 0.1, y, z1 - 0.04), 0.045, 0.045, tint(STEEL_DARK), { bevel: 0 });
  for (let i = 0; i <= 8; i++) {
    const x = lerp(tx, tx + tw, i / 8);
    b.beam(m.paint, v3(x, h + 0.3, z1 - 0.06), v3(x, h + 1.6, z1 - 0.06), 0.045, 0.045, tint(STEEL_DARK), { bevel: 0 });
    b.beam(m.paint, v3(x, h + 1.2, z1 - 0.06), v3(x, h + 0.06, z1 - 0.6), 0.035, 0.035, tint(STEEL_DARK), { bevel: 0 });
  }
  hallInterior(b, m);
}
const ROOF_FANS = [-9.2, -7.2, -5.2, -3.2];

/** Versatz der drei Turbosätze. */
const TURBINES = [0, -6.6, 8.75];

function hallInterior(b: PartBin, m: PlantMaterials) {
  const { x0, x1, z0, z1, h } = HALL, X0 = x0 + 0.24, X1 = x1 - 0.24, Z0 = z0 + 0.12, Z1 = z1 - 0.26, I = m.inner;
  if (b.far) {
    // Aus der Ferne reichen Boden, Rückwand und der farbige Turbosatz
    box(b, I, X0, 0, Z0, X1, G + 0.03, Z1, tint(0xb8c2bc), { faces: 't' });
    box(b, I, X0, 0, Z0 - 0.05, X1, h, Z0, tint(0xe8e6da), { faces: 'f' });
    for (const dx of TURBINES) { box(b, I, dx - 3.7, G, 1.7, dx - 0.2, 2.4, 3.0, tint(MACHINE), { faces: 'ft' }); box(b, I, dx, G, 1.75, dx + 1.4, 2.3, 2.95, tint(PIPE_BLUE), { faces: 'ftr' }); }
    return;
  }
  // Boden mit Wegmarkierung, Wände, Decke mit Lichtbändern und Bindern
  box(b, I, X0, 0, Z0, X1, G + 0.03, Z1, tint(0xb8c2bc), { faces: 't' });
  for (const z of [Z1 - 0.75, Z1 - 0.12]) box(b, I, X0, 0, z, X1, G + 0.036, z + 0.05, tint(YELLOW), { faces: 't' });
  box(b, I, X0, 0, Z0 - 0.05, X1, 1.4, Z0, tint(0x6fa3a8), { faces: 'f' });
  box(b, I, X0, 1.4, Z0 - 0.05, X1, h, Z0, tint(0xe8e6da), { faces: 'f' });
  box(b, I, X0, h - 0.1, Z0, X1, h - 0.05, Z1, tint(0xd8dcd8), { faces: 'd' });
  for (let i = 1; i < HALL.n; i++) {
    const x = x0 + i * 2.2;
    box(b, I, x - 0.09, h - 0.5, Z0, x + 0.09, h - 0.1, Z1, tint(WHITE), { faces: 'lrd' });
    box(b, I, x - 0.14, G, Z0, x + 0.14, h - 0.5, Z0 + 0.22, tint(WHITE), { faces: 'flr' });
  }
  for (const z of [1.7, 3.6]) for (let i = 0; i < HALL.n; i++) box(b, m.lamp, x0 + i * 2.2 + 0.4, h - 0.36, z, x0 + i * 2.2 + 1.8, h - 0.3, z + 0.14, tint(0xffffff), { faces: 'fblrd' });
  // Hallenkran auf Kranbahn
  for (const z of [Z0 + 0.3, Z1 - 0.12]) box(b, I, X0, 3.92, z - 0.08, X1, 4.1, z + 0.08, tint(0x5b7d8a), { faces: 'fbtd' });
  for (const x of [-0.7, -0.2]) box(b, I, x - 0.08, 4.1, Z0 + 0.2, x + 0.08, 4.42, Z1, tint(YELLOW), { faces: 'fblrtd' });
  box(b, I, -0.75, 4.42, 2.2, -0.15, 4.62, 2.9, tint(RED), { faces: 'fblrtd' });
  for (const x of [-0.5, -0.4]) b.beam(I, v3(x, 4.1, 2.55), v3(x, 3.1, 2.55), 0.02, 0.02, tint(0x4a4a4a), { bevel: 0 });
  box(b, I, -0.56, 2.9, 2.47, -0.34, 3.1, 2.63, tint(YELLOW), { faces: 'fblrtd' });
  pipe(b, I, [v3(-0.45, 2.92, 2.55), v3(-0.45, 2.72, 2.55), v3(-0.33, 2.6, 2.55), v3(-0.33, 2.74, 2.55)], 0.03, tint(0x5a5a5a), { bend: 0.1, seg: 8, flange: false });

  // Turbosatz auf Fundament: Hochdruck, Mitteldruck, Niederdruck, Generator, Erreger
  const cz = 2.35, cy = 1.72;
  const turbine = () => {
  box(b, I, -3.9, G, cz - 0.85, 2.0, 0.95, cz + 0.85, tint(0xc9c4b6), { sh: [0.8, 1] });
  for (let i = 0; i < 5; i++) box(b, I, -3.5 + i * 1.2, G + 0.12, cz + 0.85, -2.8 + i * 1.2, 0.8, cz + 0.86, tint(0x8a9a9a), { faces: 'f' });
  railing(b, { ...m, paint: I } as PlantMaterials, [v3(-3.85, 0.95, cz + 0.8), v3(1.95, 0.95, cz + 0.8)], 0.5, YELLOW, 0.75);
  const lying = (x: number, prof: Array<[number, number]>, c: number, seg = 32) => b.within(frame(v3(x, cy, cz), 0, 0, -Math.PI / 2), () => b.lathe(I, [[0.001, prof[0][1]], ...prof, [0.001, prof[prof.length - 1][1]]], seg, () => tint(c)));
  const drum = (x: number, len: number, r: number, c: number, ends = 0.25) => lying(x, [[0.12, 0], [r * 0.7, 0], [r, ends], [r, len - ends], [r * 0.7, len], [0.12, len]], c);
  drum(-3.7, 0.85, 0.42, MACHINE, 0.16);
  drum(-2.75, 1.0, 0.52, MACHINE, 0.2);
  drum(-1.6, 1.35, 0.72, MACHINE, 0.3);
  // Teilfugen mit Schraubenreihen
  for (const [x, len, r] of [[-3.6, 0.65, 0.42], [-2.6, 0.7, 0.52], [-1.35, 0.85, 0.72]]) for (const s of [-1, 1]) {
    box(b, I, x, cy - 0.05, cz + s * r - 0.07, x + len, cy + 0.05, cz + s * r + 0.07, tint(0x358474), { faces: 'fblrtd' });
    for (let i = 0; i < 5; i++) cyl(b, I, v3(x + 0.07 + (i * (len - 0.14)) / 4, cy + 0.05, cz + s * (r + 0.02)), v3(x + 0.07 + (i * (len - 0.14)) / 4, cy + 0.1, cz + s * (r + 0.02)), 0.03, tint(STEEL), { seg: 5 });
  }
  lying(-3.95, [[0.1, 0], [0.1, 5.6]], 0xd0d4d4, 12);
  for (const x of [-2.82, -1.7, -0.2, 1.42]) box(b, I, x, 0.95, cz - 0.24, x + 0.16, cy + 0.2, cz + 0.24, tint(0x5b7d8a), { faces: 'fblrt' });
  // Generator mit Kühlrippen
  drum(0.02, 1.35, 0.6, PIPE_BLUE, 0.08);
  for (let i = 0; i < 9; i++) lying(0.14 + i * 0.13, [[0.6, 0], [0.68, 0.01], [0.68, 0.05], [0.6, 0.06]], 0x5a9ad4);
  box(b, I, 0.1, 0.95, cz - 0.55, 1.3, 1.35, cz + 0.55, tint(0x32709e), { faces: 'fblr' });
  drum(1.6, 0.35, 0.28, YELLOW, 0.05);
  // Dampfleitungen
  pipe(b, I, [v3(-3.3, 2.05, cz), v3(-3.3, 3.2, cz), v3(-3.3, 3.2, Z0)], 0.12, tint(0xd8dcdc));
  pipe(b, I, [v3(-2.3, 2.1, cz), v3(-2.3, 2.85, cz), v3(-1.1, 2.85, cz), v3(-1.1, 2.4, cz)], 0.17, tint(0xd8dcdc));
  };
  for (const dx of TURBINES) b.within(frame(v3(dx, 0, 0)), turbine);
  // Schaltschränke mit Anzeigen an der Rückwand, Werkbank neben dem Tor
  for (let i = 0; i < 5; i++) {
    const x = 2.9 + i * 0.62;
    box(b, I, x, G, Z0, x + 0.58, 1.75, Z0 + 0.4, tint(0xd2dadb), { sh: [0.85, 1] });
    box(b, I, x + 0.08, 1.2, Z0 + 0.4, x + 0.5, 1.6, Z0 + 0.41, tint(0x33454c), { faces: 'f' });
    for (let k = 0; k < 4; k++) box(b, m.lamp, x + 0.12 + k * 0.1, 1.05, Z0 + 0.4, x + 0.16 + k * 0.1, 1.09, Z0 + 0.415, tint([0xff5040, 0x60ff70, 0xffd040, 0x60ff70][(k + i) % 4]), { faces: 'f' });
  }
  for (const x of [4.7, 6.7]) {
    box(b, I, x, 0.85, 3.75, x + 1.3, 0.92, 4.45, tint(0xc89a64), { faces: 'fblrtd' });
    for (const k of [0.05, 1.2]) box(b, I, x + k, G, 3.8, x + k + 0.07, 0.85, 4.4, tint(FRAME));
    box(b, I, x + 0.1, 0.92, 3.9, x + 0.6, 1.16, 4.2, tint(x < 6 ? RED : PIPE_BLUE)); box(b, I, x + 0.8, 0.92, 3.95, x + 1.05, 1.05, 4.25, tint(STEEL));
  }
}

// ── Schaltwarte mit Eingang ─────────────────────────
function buildOffice(b: PartBin, m: PlantMaterials) {
  const { x0, x1, z0, z1, h } = OFFICE, W = x1 - x0, D = z1 - z0, c = tint(WHITE);
  const front: Hole[] = [{ x: 0.35, y: 0.55, w: 1.7, h: 0.95 }, { x: 2.75, y: G, w: 1.35, h: 1.6 }, { x: 0.3, y: 1.95, w: W - 0.6, h: 0.95 }];
  b.within(frame(v3(x0, 0, z1)), () => {
    wall(b, m.shell, W, h, front, c, { depth: 0.2, tile: CONC_TILE, u0: 1 });
    windowGrid(b, m, front[0], 3, 1, FRAME, m.pane, -0.13);
    windowGrid(b, m, front[2], 7, 1, FRAME, m.pane, -0.13);
    // Glastüren mit Griffen, Vordach auf Stützen
    windowGrid(b, m, front[1], 2, 1, FRAME, m.pane, -0.13, 0.07);
    for (const s of [-0.09, 0.09]) b.beam(m.paint, v3(3.425 + s, 0.6, -0.05), v3(3.425 + s, 1.2, -0.05), 0.03, 0.03, tint(STEEL), { bevel: 0.2 });
    box(b, m.shell, 2.45, 0, 0, 4.4, G + 0.05, 0.85, tint(CONC), { tile: CONC_TILE });
    box(b, m.paint, 2.5, G + 0.05, 0.12, 4.35, G + 0.066, 0.7, tint(0x4a5a5c), { faces: 'flrt' });
    box(b, m.paint, 2.35, 1.72, 0, 4.5, 1.84, 1.05, tint(RED), { faces: 'flrtd' });
    for (const x of [2.5, 4.35]) cyl(b, m.paint, v3(x, G, 0.92), v3(x, 1.72, 0.92), 0.045, tint(WHITE), { seg: 10 });
    for (const x of [2.9, 3.9]) box(b, m.lamp, x, 1.70, 0.4, x + 0.12, 1.72, 0.52, tint(0xffffff), { faces: 'd' });
    // Sonnenschutz über dem Fensterband
    for (let i = 0; i < 3; i++) box(b, m.paint, 0.2, 2.98 - i * 0.05, 0.05 + i * 0.13, W - 0.2, 3.0 - i * 0.05, 0.15 + i * 0.13, tint(STEEL), { faces: 'fbtdlr' });
    for (const x of [0.3, W / 2, W - 0.3]) b.beam(m.paint, v3(x, 3.02, 0), v3(x, 2.9, 0.42), 0.03, 0.04, tint(STEEL_DARK), { bevel: 0 });
    // Farbiges Band, Hinweisschild mit Blitz
    box(b, m.paint, 0, 1.68, 0, 2.3, 1.8, 0.03, tint(CLAD[1]), { faces: 'flrtd' });
    box(b, m.paint, 2.15, 0.85, 0, 2.6, 1.3, 0.03, tint(YELLOW), { faces: 'flrtd' });
    b.within(frame(v3(0, 0, 0.03)), () => bolt(b, m.paint, 2.375, 1.075, 0.17, 0.01, tint(0x26282a)));
  });
  for (const [px, ry] of [[x0, -Math.PI / 2], [x1, Math.PI / 2]] as const) b.within(frame(v3(px, 0, ry < 0 ? z0 : z1), ry), () => {
    const q: Hole[] = [{ x: 0.4, y: 1.95, w: D - 0.75, h: 0.95 }, { x: 0.6, y: 0.55, w: 1.5, h: 0.95 }];
    wall(b, m.shell, D, h, q, c, { depth: 0.2, tile: CONC_TILE, u0: 2 });
    windowGrid(b, m, q[0], 4, 1, FRAME, m.pane, -0.13); windowGrid(b, m, q[1], 3, 1, FRAME, m.pane, -0.13);
  });
  box(b, m.shell, x0 - 0.1, h, z0 - 0.15, x1 + 0.1, h + 0.16, z1 + 0.12, tint(0xf0eadc), { faces: 'fblrtd', tile: CONC_TILE });
  // Gründach mit Klimagerät und Antenne
  box(b, m.grain, x0 + 0.12, h + 0.1, z0 + 0.05, x1 - 0.12, h + 0.2, z1 - 0.1, tint(0x90b058), { tile: 0.8 });
  b.within(frame(v3(x0 + 1.1, h + 0.2, z0 + 1.2)), () => {
    box(b, m.paint, -0.5, 0.06, -0.35, 0.5, 0.6, 0.35, tint(0xdfe4e2));
    b.within(frame(v3(0, 0, 0.35)), () => louvre(b, m, -0.42, 0.14, 0.84, 0.38, STEEL));
    b.lathe(m.paint, [[0.24, 0.6], [0.24, 0.66], [0.21, 0.66], [0.02, 0.62]], 16, () => tint(STEEL_DARK));
  });
  b.within(frame(v3(x1 - 0.8, h + 0.2, z0 + 0.9)), () => {
    cyl(b, m.paint, v3(0, 0, 0), v3(0, 1.5, 0), 0.03, tint(WHITE), { seg: 8 });
    b.within(frame(v3(0, 0.95, 0.1), 0.4, 1.05), () => b.lathe(m.paint, [[0.34, 0.1], [0.24, 0.045], [0.12, 0.012], [0.001, 0], [0.12, 0.02], [0.24, 0.055], [0.34, 0.11]], 18, () => tint(WHITE)));
  });
  // Pflanzkübel am Eingang
  for (const x of [x0 + 2.35, x1 + 0.05]) {
    b.within(frame(v3(x, G, z1 + 0.42)), () => b.lathe(m.conc, [[0.17, 0], [0.22, 0.34], [0.18, 0.34], [0.17, 0.3], [0.01, 0.3]], 12, () => tint(CONC)));
    foliage(b, m, v3(x, G + 0.52, z1 + 0.42), 0.23, 0.24, 0.23, 70, 0.07, x * 100, [0x5c9440, 0x7cb04c]);
  }
}

// ── Kesselhaus mit Treppenturm ──────────────────────
function buildBoilerHouse(b: PartBin, m: PlantMaterials, emblem: boolean) {
  const { x0, x1, z0, z1, h } = BOILER, W = x1 - x0, D = z1 - z0, S = [2.4, 4.9, 7.3];
  const band = (y: number) => tint(CLAD[y < S[0] ? 0 : y < S[1] ? 1 : y < S[2] ? 2 : 3]);
  const side = (w: number, holes: Hole[], extra: () => void) => {
    wall(b, m.clad, w, h, holes, band, { tile: CLAD_TILE, seams: S, dirt: 0.8, depth: 0.12 });
    holes.forEach((q) => windowGrid(b, m, q, Math.max(1, Math.round(q.w / 0.42)), Math.max(1, Math.round(q.h / 0.5)), WHITE, m.pane, -0.08, 0.045));
    for (const y of S) box(b, m.paint, 0, y - 0.03, 0, w, y + 0.03, 0.03, tint(WHITE), { faces: 'ftd' });
    box(b, m.conc, 0, 0, 0, w, 0.7, 0.08, tint(CONC), { faces: 'flrt', tile: CONC_TILE });
    for (const x of [-0.03, w - 0.05]) box(b, m.paint, x, 0.7, -0.03, x + 0.08, h, 0.04, tint(WHITE), { faces: 'fblr' });
    extra();
  };
  // Vorn über dem Hallendach: Blitz-Emblem und senkrechte Lichtbänder
  b.within(frame(v3(x0, 0, z1)), () => side(W, (emblem ? [0.5, W - 1.05] : [0.5, 1.92, 3.34, W - 1.05]).map((x) => ({ x, y: 5.9, w: 0.55, h: 3.1 })), () => {
    if (!emblem) return;
    b.within(frame(v3(W / 2, 7.65, 0.02), 0, Math.PI / 2), () => { b.lathe(m.paint, [[1.12, 0], [1.12, 0.09], [1.0, 0.11], [1.0, 0.07], [0.01, 0.07]], 40, (_, k) => tint(k < 3 ? WHITE : 0x24566a)); });
    b.within(frame(v3(0, 0, 0.09)), () => bolt(b, m.inner, W / 2, 7.65, 0.82, 0.1, tint(YELLOW)));
  }));
  b.within(frame(v3(x1, 0, z0), Math.PI), () => side(W, [{ x: 0.5, y: 3.4, w: 0.55, h: 5.4 }], () => louvre(b, m, 2.6, 7.9, 2.4, 0.9, WHITE)));
  b.within(frame(v3(x0, 0, z0), -Math.PI / 2), () => side(D, [{ x: 0.6, y: 1.4, w: 0.55, h: 7.4 }], () => { louvre(b, m, 1.6, 1.2, 1.3, 1.2, WHITE); door(b, m, 3.4, G, 0.8, 1.75, YELLOW, 0.08); }));
  b.within(frame(v3(x1, 0, z1), Math.PI / 2), () => side(D, [{ x: 0.35, y: 3.2, w: 0.5, h: 5.6 }, { x: D - 0.85, y: 3.2, w: 0.5, h: 5.6 }], () => { door(b, m, 2.0, G, 0.8, 1.75, YELLOW, 0.08); }));

  // Treppenturm an der rechten Seite: fünf Läufe mit Gitterrosten
  const F = 5, rise = (h - 0.05) / F, zA = -3.95, zB = -1.05, lane = (i: number) => (i % 2 ? 7.12 : 6.66), wd = 0.42;
  const plat = (y: number, z: number, d: number) => {
    box(b, m.paint, x1 + 0.03, y - 0.07, z - d / 2, x1 + 0.97, y, z + d / 2, tint(STEEL), { faces: 'fblrtd' });
    b.quad(m.wire, v3(x1 + 0.05, y + 0.006, z + d / 2 - 0.02), v3(x1 + 0.95, y + 0.006, z + d / 2 - 0.02), v3(x1 + 0.95, y + 0.006, z - d / 2 + 0.02), v3(x1 + 0.05, y + 0.006, z - d / 2 + 0.02), tint(0x55626a), 0.12);
  };
  for (let i = 0; i < F; i++) {
    const y0 = i * rise + (i ? 0 : G), y1 = (i + 1) * rise, up = i % 2 === 0, a = up ? zB : zA, e = up ? zA : zB, x = lane(i), n = 9;
    for (const s of [-1, 1]) {
      b.beam(m.paint, v3(x + s * wd / 2, y0, a), v3(x + s * wd / 2, y1, e), 0.04, 0.15, tint(STEEL_DARK), { bevel: 0 });
      if (s > 0 || i % 2) { // Handlauf außen bzw. zwischen den Läufen
        const p = v3(x + s * wd / 2, y0 + 0.62, a), q = v3(x + s * wd / 2, y1 + 0.62, e);
        b.beam(m.paint, p, q, 0.045, 0.045, tint(YELLOW), { bevel: 0.2 });
        b.beam(m.paint, p.clone().add(v3(0, -0.3, 0)), q.clone().add(v3(0, -0.3, 0)), 0.03, 0.03, tint(YELLOW), { bevel: 0 });
        for (let k = 0; k <= 4 && !b.far; k++) { const t = p.clone().lerp(q, k / 4); b.beam(m.paint, t.clone().add(v3(0, -0.62, 0)), t, 0.035, 0.035, tint(YELLOW), { bevel: 0, ends: false }); }
      }
    }
    for (let k = 1; k <= n && !b.far; k++) { const t = k / (n + 1), y = lerp(y0, y1, t), z = lerp(a, e, t); box(b, m.paint, x - wd / 2, y - 0.03, z - 0.11, x + wd / 2, y, z + 0.11, tint(STEEL), { faces: 'fbtd' }); }
    const pz = up ? zA - 0.32 : zB + 0.32;
    plat(y1, pz, 0.64);
    const o = up ? -1 : 1;
    railing(b, m, [v3(x1 + 0.08, y1, pz + o * 0.3), v3(x1 + 0.94, y1, pz + o * 0.3), v3(x1 + 0.94, y1, pz - o * 0.3)], 0.62);
  }
  for (const z of [zA - 0.6, zB + 0.6, zA, zB]) b.beam(m.paint, v3(x1 + 0.95, 0, z), v3(x1 + 0.95, h + 0.6, z), 0.09, 0.09, tint(FRAME), { bevel: 0.1 });
  for (let i = 0; i < F; i++) for (const s of [1, -1]) {
    const y0 = i * rise + 0.2, y1 = (i + 1) * rise - 0.1;
    if (b.far && s < 0) continue;
    b.beam(m.paint, v3(x1 + 0.97, s > 0 ? y0 : y1, zA), v3(x1 + 0.97, s > 0 ? y1 : y0, zB), 0.03, 0.05, tint(FRAME), { bevel: 0 });
  }

  // Dach: Blechrand, Geländer, Bandhaus, Schalldämpfer, Rohre
  for (const [a, c, d, e] of [[x0 - 0.06, z1 - 0.08, x1 + 0.06, z1 + 0.08], [x0 - 0.06, z0 - 0.08, x1 + 0.06, z0 + 0.08], [x0 - 0.08, z0, x0 + 0.08, z1], [x1 - 0.08, z0, x1 + 0.08, z1]]) box(b, m.paint, a, h - 0.08, c, d, h + 0.16, e, tint(WHITE), { faces: 'fblrtd' });
  box(b, m.grain, x0, h, z0, x1, h + 0.05, z1, tint(0xc6c9c6), { faces: 't', tile: 1.4 });
  railing(b, m, [v3(x1 - 0.12, h + 0.12, zA - 0.75), v3(x1 - 0.12, h + 0.12, z0 + 0.12), v3(x0 + 0.12, h + 0.12, z0 + 0.12), v3(x0 + 0.12, h + 0.12, z1 - 0.12), v3(x1 - 0.12, h + 0.12, z1 - 0.12), v3(x1 - 0.12, h + 0.12, zA + 0.05)], 0.62);
  const px0 = x0 + 0.5, px1 = x0 + 2.7, pz0 = -3.0, pz1 = -0.75, py = h + 1.35;
  box(b, m.clad, px0, h, pz0, px1, py, pz1, tint(CLAD[1]), { tile: CLAD_TILE, sh: [0.85, 1] });
  box(b, m.paint, px0 - 0.08, py, pz0 - 0.08, px1 + 0.08, py + 0.1, pz1 + 0.08, tint(WHITE), { faces: 'fblrtd' });
  b.within(frame(v3(px0, h, pz1)), () => { windowGrid(b, m, { x: 0.25, y: 0.55, w: 1.7, h: 0.5 }, 4, 1, WHITE, m.pane, 0.03, 0.045); });
  b.within(frame(v3(px1, h, pz1), Math.PI / 2), () => door(b, m, 0.7, 0.05, 0.65, 1.15, YELLOW));
  for (const [x, z] of [[4.3, -3.7], [5.3, -3.7]]) {
    cyl(b, m.paint, v3(x, h, z), v3(x, h + 0.5, z), 0.13, tint(STEEL));
    b.within(frame(v3(x, h + 0.5, z)), () => b.lathe(m.paint, [[0.13, 0], [0.27, 0.1], [0.27, 0.95], [0.15, 1.08], [0.15, 1.35], [0.11, 1.35], [0.11, 1.1]], 18, () => tint(0xdfe5e6)));
  }
  pipe(b, m.paint, [v3(3.4, h + 0.35, -1.2), v3(5.5, h + 0.35, -1.2), v3(5.5, h + 0.35, -2.6), v3(4.3, h + 0.35, -2.6), v3(4.3, h + 0.35, -3.6)], 0.11, tint(PIPE_GREEN));
  for (const [x, z] of [[4.4, -1.2], [5.5, -1.9]]) box(b, m.paint, x - 0.05, h, z - 0.08, x + 0.05, h + 0.25, z + 0.08, tint(STEEL_DARK));
}

// ── Filter, Rauchgaskanal, Schornstein ──────────────
function buildFilter(b: PartBin, m: PlantMaterials) {
  const X0 = 4.1, X1 = 6.9, Z0 = -8.0, Z1 = -5.75, Y0 = 2.1, Y1 = 4.5, c = tint(0xd9dedb);
  for (const x of [X0 + 0.1, (X0 + X1) / 2, X1 - 0.1]) for (const z of [Z0 + 0.1, Z1 - 0.1]) { b.beam(m.paint, v3(x, 0, z), v3(x, Y0, z), 0.13, 0.13, tint(FRAME), { bevel: 0.1 }); box(b, m.conc, x - 0.17, 0, z - 0.17, x + 0.17, 0.2, z + 0.17, tint(CONC)); }
  for (const z of [Z0 + 0.1, Z1 - 0.1]) for (let i = 0; i < 2; i++) for (const s of [0, 1]) { const a = X0 + 0.1 + i * 1.3, e = a + 1.3; b.beam(m.paint, v3(s ? a : e, 0.25, z), v3(s ? e : a, Y0 - 0.1, z), 0.05, 0.05, tint(FRAME), { bevel: 0 }); }
  box(b, m.clad, X0, Y0, Z0, X1, Y1, Z1, c, { tile: CLAD_TILE, faces: 'fblrtd' });
  for (let i = 0; i <= 4; i++) { const x = lerp(X0, X1, i / 4); box(b, m.paint, x - 0.05, Y0, Z1, x + 0.05, Y1, Z1 + 0.08, tint(CLAD[1])); box(b, m.paint, x - 0.05, Y0, Z0 - 0.08, x + 0.05, Y1, Z0, tint(CLAD[1])); }
  for (const y of [Y0, (Y0 + Y1) / 2, Y1 - 0.08]) box(b, m.paint, X0 - 0.09, y, Z0 - 0.09, X1 + 0.09, y + 0.08, Z1 + 0.09, tint(CLAD[1]), { faces: 'fblrtd' });
  // Aschetrichter
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const w = (X1 - X0) / 3, d = (Z1 - Z0) / 2, x = X0 + w * (i + 0.5), z = Z0 + d * (j + 0.5), T = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
    for (let k = 0; k < 4; k++) { const p = T[k], q = T[(k + 1) % 4], lo = (e: number[]) => v3(x + e[0] * 0.12, Y0 - 1.05, z + e[1] * 0.12), hi = (e: number[]) => v3(x + (e[0] * w) / 2.1, Y0, z + (e[1] * d) / 2.1); b.quad(m.paint, lo(p), lo(q), hi(q), hi(p), tint(STEEL), 1, [0, 0], [0.8, 0.9]); }
    cyl(b, m.paint, v3(x, Y0 - 1.3, z), v3(x, Y0 - 1.03, z), 0.09, tint(RED), { seg: 10 });
  }
  for (const z of [Z0 + 0.56, Z0 + 1.69]) pipe(b, m.paint, [v3(X0 - 0.2, 0.78, z), v3(X1 + 0.3, 0.78, z)], 0.09, tint(YELLOW));
  // Dachaufbauten: Hochspannungs-Isolatoren
  railing(b, m, [v3(X0 + 0.06, Y1, Z0 + 0.06), v3(X0 + 0.06, Y1, Z1 - 0.06), v3(X1 - 0.06, Y1, Z1 - 0.06), v3(X1 - 0.06, Y1, Z0 + 0.06), v3(X0 + 0.06, Y1, Z0 + 0.06)], 0.55);
  for (let i = 0; i < 3; i++) { const x = X0 + 0.6 + i * 0.8; box(b, m.paint, x - 0.2, Y1, -7.35, x + 0.2, Y1 + 0.3, -6.95, tint(MACHINE)); insulator(b, m, v3(x, Y1 + 0.3, -7.15), v3(x, Y1 + 0.75, -7.15), 0.1, 5); }
  // Kanal vom Kesselhaus
  duct(b, m, v3(5.5, 6.6, -4.85), v3(5.5, 6.6, -5.5), 1.2, 1.0);
  duct(b, m, v3(5.5, 6.75, -5.35), v3(5.5, 4.4, -6.5), 1.2, 0.95);
}

/** Rechteckiger Rauchgaskanal mit Versteifungen. */
function duct(b: PartBin, m: PlantMaterials, p: V, q: V, w: number, h: number) {
    const d = q.clone().sub(p), L = d.length(); d.normalize();
    b.beam(m.paint, p, q, w, h, tint(0xcfd6d6), { bevel: 0, ends: false });
    for (let k = 0; k * 0.5 <= L && !b.far; k++) b.beam(m.paint, p.clone().addScaledVector(d, k * 0.5 - 0.03), p.clone().addScaledVector(d, k * 0.5 + 0.03), w + 0.1, h + 0.1, tint(STEEL), { bevel: 0 });
}

function buildChimney(b: PartBin, m: PlantMaterials) {
  // Sammelkanal beider Filter zum Schornstein
  duct(b, m, v3(6.85, 3.3, -6.7), v3(CHIMNEY.x - 0.7, 3.3, -6.35), 0.9, 1.1);
  duct(b, m, v3(6.95 + BLOCK2, 3.3, -6.7), v3(4.1, 3.3, -6.7), 0.9, 1.1);
  lattice3(b, m, v3(1.3, G, -6.7), 2.65, 0.6, 0.6, 3, FRAME, 0.07);
  lattice3(b, m, v3(7.75, G, -6.5), 2.65, 0.6, 0.6, 3, FRAME, 0.07);

  // Schornstein: Sockel, Schaft mit Betonierringen, rot-weiße Warnbänder
  const { x, z, h } = CHIMNEY, r = (y: number) => 0.62 + 0.46 * Math.pow(1 - y / h, 1.25);
  b.within(frame(v3(x, 0, z)), () => {
    b.lathe(m.shell, [[1.3, 0], [1.3, 0.42], [1.2, 0.5], [r(0.5), 0.5]], 32, () => tint(CONC), CONC_TILE);
    const ys = range(0.5, h, b.far ? 8 : 37), bands = h - 6, stripe = (y: number) => (y > bands ? (Math.floor((y - bands) / 1.2) % 2 ? tint(WHITE) : tint(RED)) : tint(CONC));
    const cuts = withEdges(ys, range(bands, h, 5).flatMap((y) => [y - 0.004, y + 0.004]));
    b.grid(m.shell, range(0, TAU, b.far ? 12 : 36), cuts, (a, y) => ({ p: pol(a, r(y), y), uv: [(a / TAU) * 2, y / CONC_TILE], c: stripe(y), s: (0.86 + 0.14 * smoothstep(y, 0.5, 2)) * (1 - 0.22 * smoothstep(y, h - 0.9, h)) }), { closed: true });
    b.lathe(m.paint, [[r(h), h - 0.12], [r(h) + 0.08, h - 0.1], [r(h) + 0.08, h + 0.06], [r(h) - 0.12, h + 0.06], [r(h) - 0.14, h - 1.4], [0.01, h - 1.4]], 32, (_, k) => tint(k < 4 ? STEEL_DARK : 0x2a2826));
    door(b, m, -0.4, 0.5, 0.75, 1.4, FRAME, r(1) - 0.02);
    // Bühnen mit Geländer und Leuchten
    for (const y of [bands - 0.35, h - 1.35]) {
      const R = r(y) + 0.55, n = 20;
      b.lathe(m.paint, [[r(y) - 0.02, y - 0.05], [R, y - 0.05], [R, y], [r(y) - 0.02, y]], 28, () => tint(STEEL));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU, e = ((i + 1) / n) * TAU;
        for (const k of [0.32, 0.6]) b.beam(m.paint, pol(a, R - 0.03, y + k), pol(e, R - 0.03, y + k), 0.035, 0.035, tint(YELLOW), { bevel: 0, ends: false });
        if (i % 2 === 0) b.beam(m.paint, pol(a, R - 0.03, y), pol(a, R - 0.03, y + 0.6), 0.035, 0.035, tint(YELLOW), { bevel: 0, ends: false });
        if (i % 4 === 0) b.beam(m.paint, pol(a, r(y - 0.5), y - 0.5), pol(a, R - 0.06, y - 0.05), 0.05, 0.05, tint(STEEL_DARK), { bevel: 0 });
      }
      for (let i = 0; i < 4; i++) { const p = pol((i / 4) * TAU + 0.4, R, y + 0.68); cyl(b, m.beacon, p, p.clone().add(v3(0, 0.17, 0)), 0.075, tint(0xffffff), { seg: 10 }); }
    }
    // Leiter mit Rückenschutz, folgt der Neigung
    const tilt = Math.atan((r(2) - r(h - 1.4)) / (h - 3.4));
    b.within(frame(v3(0, 0, 0), 0.75).multiply(frame(v3(0, 0, r(0.5) + 0.02), 0, -tilt)), () => ladder(b, m, 2.0, h - 1.3));
  });
}

// ── Kühltürme ───────────────────────────────────────
function buildCoolingTower(b: PartBin, m: PlantMaterials, t: { x: number; z: number; s: number }, seed: number) {
  b.within(frame(v3(t.x, 0, t.z), seed * 0.2).multiply(new THREE.Matrix4().makeScale(t.s, 1, t.s)), () => {
    const base = towerR(LIP), H = TOWER_H, ribs = 36, nu = b.far ? 20 : ribs * 3;
    // Becken mit Wasser
    const R = base + 0.42;
    b.lathe(m.shell, [[R, 0], [R, 0.42], [R - 0.05, 0.46], [R - 0.16, 0.46], [R - 0.2, 0.42], [R - 0.2, 0.1]], 56, () => tint(CONC), CONC_TILE);
    disc(b, m.water, R - 0.19, 0.32, 48, tint(0xffffff));
    // Schrägstützen
    const legs = b.far ? 10 : 22;
    for (let i = 0; i < legs; i++) {
      const a = (i / legs) * TAU, w = TAU / legs / 2;
      for (const s of [-1, 1]) b.beam(m.shell, pol(a, base + 0.2, 0.36), pol(a + s * w, base - 0.03, LIP + 0.06), 0.13, 0.13, tint(0xeee8da), { bevel: 0.18, ends: false });
      if (!b.far) b.within(frame(pol(a, base + 0.2, 0.42), a), () => b.block(m.shell, 0, 0, 0, 0.3, 0.2, 0.26, tint(CONC)));
    }
    // Einbauten: Rieselkörper und Verteilrohre hinter den Stützen
    b.lathe(m.paint, [[base - 0.5, 0.32], [base - 0.5, LIP + 0.4]], 44, (a) => shade(0x6e9aa4, Math.round(a * 14), 0.22), 0.4);
    // Außenschale: feine Rippen, Regenläufer vom Rand, blauer Wellenanstrich oben
    const ys = b.far ? range(LIP, H, 11) : [...range(LIP, 7.8, 8), ...range(7.9, 10.4, 20), ...range(10.7, H, 2)], c0 = tint(0xece6d8), sky = [tint(0x9fd0dc), tint(0x6fb4c8)];
    b.grid(m.shell, range(0, TAU, nu), ys, (a, y) => {
      const k = Math.round((a / TAU) * nu) % nu, rib = !b.far && k % 3 === 0 ? 0.035 : 0, aw = k === 0 ? 0 : a;
      const w1 = 8.6 + 0.55 * Math.sin(aw * 3 + seed), w2 = 9.75 + 0.45 * Math.sin(aw * 4 + 1.3 + seed);
      const c = c0.clone().lerp(sky[0], smoothstep(y, w1 - 0.05, w1 + 0.05)).lerp(sky[1], smoothstep(y, w2 - 0.05, w2 + 0.05));
      const drip = soft((k / nu) * 64, y * 0.12, 200 + seed) * smoothstep(y, 4, H), n = soft((k / nu) * 16, y * 0.5, 210 + seed);
      return { p: pol(a, towerR(y) + rib, y), uv: [(a / TAU) * 6, y / CONC_TILE], c, s: (0.95 + (n - 0.5) * 0.09 - drip * 0.13) * (0.86 + 0.14 * smoothstep(y, LIP, 3)) * (rib ? 1.03 : 0.97) };
    }, { closed: true });
    // Innenschale, nach unten dunkler
    b.grid(m.shell, range(0, TAU, b.far ? 16 : 36), range(LIP, H, b.far ? 3 : 9), (a, y) => ({ p: pol(a, towerR(y) - 0.13, y), uv: [(a / TAU) * 6, y / CONC_TILE], c: tint(0xd8d4c8), s: lerp(0.25, 0.85, smoothstep(y, 5, H)) }), { closed: true, flip: true });
    disc(b, m.paint, towerR(LIP + 0.4) - 0.1, LIP + 0.4, 40, tint(0x7f959a), false, 0.8);
    // Untere Ringkante und Kranz mit Laufsteg, Geländer, Warnleuchten
    b.lathe(m.shell, [[base - 0.13, LIP - 0.02], [base + 0.09, LIP - 0.02], [base + 0.09, LIP + 0.2], [towerR(LIP + 0.26), LIP + 0.26]], nu / 2, () => tint(0xf0eadc), CONC_TILE);
    const rt = towerR(H);
    b.lathe(m.shell, [[rt - 0.02, H - 0.26], [rt + 0.26, H - 0.08], [rt + 0.26, H + 0.04], [rt - 0.15, H + 0.04], [rt - 0.15, H - 0.2]], 60, () => tint(0xf4efe2), CONC_TILE);
    const n = b.far ? 16 : 32;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, e = ((i + 1) / n) * TAU, q = rt + 0.21;
      for (const k of b.far ? [0.46] : [0.24, 0.46]) b.beam(m.paint, pol(a, q, H + k), pol(e, q, H + k), 0.032, 0.032, tint(WHITE), { bevel: 0, ends: false });
      b.beam(m.paint, pol(a, q, H + 0.02), pol(a, q, H + 0.46), 0.032, 0.032, tint(WHITE), { bevel: 0, ends: false });
      if (i % (n / 4) === n / 8 - 1) { const p = pol(a, q, H + 0.48); cyl(b, m.beacon, p, p.clone().add(v3(0, 0.18, 0)), 0.08, tint(0xffffff), { seg: 10 }); }
    }
    if (b.far) return;
    // Steigleiter entlang der Krümmung
    const la = 0.95 - seed * 0.2, P = (y: number, o: number, s: number) => pol(la + s / towerR(y), towerR(y) + o, y), st = range(LIP + 0.1, H, 26);
    for (let i = 0; i < 26; i++) {
      for (const s of [-0.16, 0.16]) b.beam(m.paint, P(st[i], 0.16, s), P(st[i + 1], 0.16, s), 0.035, 0.045, tint(STEEL_DARK), { bevel: 0, ends: false });
      for (const k of [0.25, 0.75]) { const y = lerp(st[i], st[i + 1], k); b.beam(m.paint, P(y, 0.16, -0.16), P(y, 0.16, 0.16), 0.025, 0.025, tint(STEEL_DARK), { bevel: 0, ends: false }); }
      const y = st[i], hoop = [[0.18, -0.2], [0.4, -0.26], [0.56, 0], [0.4, 0.26], [0.18, 0.2]].map(([o, s]) => P(y, o, s));
      if (i > 3) for (let k = 0; k < 4; k++) b.beam(m.paint, hoop[k], hoop[k + 1], 0.012, 0.04, tint(STEEL_DARK), { bevel: 0, ends: false });
      if (i > 3 && i < 25) b.beam(m.paint, P(y, 0.56, 0), P(st[i + 1], 0.56, 0), 0.03, 0.012, tint(STEEL_DARK), { bevel: 0, ends: false });
    }
  });
}

/** Kühlwasserleitungen mit Schiebern zwischen Halle, Kesselhaus und Kühltürmen. */
function buildPipes(b: PartBin, m: PlantMaterials) {
  const valve = (p: V, c: number) => {
    b.within(frame(p), () => {
      b.block(m.paint, 0, 0, 0, 0.5, 0.62, 0.34, tint(STEEL_DARK), 'y', 0.15);
      cyl(b, m.paint, v3(0, 0.3, 0), v3(0, 0.72, 0), 0.04, tint(STEEL), { seg: 8 });
      const n = 14, q = (k: number) => pol((k / n) * TAU, 0.2, 0.7);
      for (let k = 0; k < n; k++) b.beam(m.paint, q(k), q(k + 1), 0.035, 0.035, tint(c), { bevel: 0, ends: false });
      for (let k = 0; k < 4; k++) b.beam(m.paint, v3(0, 0.7, 0), pol((k / 4) * TAU, 0.2, 0.7), 0.025, 0.025, tint(c), { bevel: 0, ends: false });
    });
  };
  const sup = (x: number, z: number, y: number) => box(b, m.conc, x - 0.18, 0, z - 0.12, x + 0.18, y, z + 0.12, tint(CONC));
  for (const [x, z0, z1, c] of [[-9.6, 0.3, -5.2, PIPE_GREEN], [-8.75, 0.3, -6.0, PIPE_BLUE], [-5.7, -4.8, -11.5, PIPE_GREEN], [-4.95, -4.8, -11.6, PIPE_BLUE], [2.0, -4.8, -12.1, PIPE_GREEN], [2.75, -4.8, -12.0, PIPE_BLUE]]) {
    pipe(b, m.paint, [v3(x, 0.62, z0), v3(x, 0.62, z1)], 0.27, tint(c), { seg: 16 });
    for (let z = z0 - 0.8; z > z1 + 0.4; z -= 2.2) sup(x, z, 0.4);
    valve(v3(x, 0.62, z0 - 1.7 - (c === PIPE_BLUE ? 0.7 : 0)), c === PIPE_GREEN ? RED : YELLOW);
  }
  // Rohrbrücke quer über das Gelände bis zum Tanklager
  const zr = -9.75;
  for (let x = -7.2; x < 10; x += 2.35) {
    for (const s of [-0.4, 0.4]) b.beam(m.paint, v3(x, 0, zr + s), v3(x, 2.75, zr + s), 0.11, 0.11, tint(FRAME), { bevel: 0.1 });
    for (const y of [2.05, 2.7]) b.beam(m.paint, v3(x, y, zr - 0.5), v3(x, y, zr + 0.5), 0.1, 0.1, tint(FRAME), { bevel: 0.1 });
    b.beam(m.paint, v3(x, 1.0, zr - 0.4), v3(x, 2.0, zr + 0.4), 0.05, 0.05, tint(FRAME), { bevel: 0 });
  }
  for (const [d, y, r, c] of [[-0.3, 2.23, 0.12, 0xdfe5e6], [0, 2.21, 0.1, YELLOW], [0.26, 2.19, 0.08, RED], [-0.2, 2.88, 0.13, PIPE_GREEN], [0.18, 2.85, 0.1, 0xdfe5e6]]) pipe(b, m.paint, [v3(-7.6, 0.1, zr + d), v3(-7.6, y, zr + d), v3(10.1 + d, y, zr + d), v3(10.1 + d, 0.45, zr + d), v3(10.1 + d, 0.45, -11.6)], r, tint(c), { bend: 0.3 });
}

/** Tanklager mit Auffangwanne und das kleine Nebengebäude hinter der Halle. */
function buildTanks(b: PartBin, m: PlantMaterials) {
  const tank = (x: number, z: number, h: number, stripe: number, a0: number) => b.within(frame(v3(x, G, z), a0), () => {
    const R = 2.15, seg = 40;
    b.lathe(m.conc, [[R + 0.2, 0], [R + 0.2, 0.14], [R, 0.16]], seg, () => tint(CONC), CONC_TILE);
    b.lathe(m.paint, [[R, 0.14], [R, h * 0.62], [R + 0.012, h * 0.62], [R + 0.012, h * 0.74], [R, h * 0.74], [R, h], [R + 0.05, h], [R + 0.05, h + 0.08], [R - 0.05, h + 0.08], [0.25, h + 0.42], [0.001, h + 0.42]], seg, (_, k) => tint(k === 2 || k === 3 ? stripe : 0xeef0ea));
    for (let k = 1; k < 4; k++) b.within(frame(v3(0, (h * k) / 4, 0)), () => b.lathe(m.paint, [[R + 0.005, -0.015], [R + 0.018, 0], [R + 0.005, 0.015]], seg, () => tint(0xcdd4d2)));
    cyl(b, m.paint, v3(0, h + 0.4, 0), v3(0, h + 0.62, 0), 0.16, tint(STEEL), { seg: 12 });
    // Wendeltreppe mit Geländer
    const n = b.far ? 8 : 20, at = (i: number, r: number, dy = 0) => pol((i / n) * 1.9, r, (h * i) / n + dy);
    for (let i = 1; i <= n; i++) {
      if (!b.far) b.within(frame(at(i, R + 0.3), (i / n) * 1.9), () => box(b, m.paint, -0.13, -0.03, -0.26, 0.13, 0, 0.26, tint(STEEL), { faces: 'fblrtd' }));
      b.beam(m.paint, at(i - 1, R + 0.56), at(i, R + 0.56), 0.04, 0.1, tint(YELLOW), { bevel: 0, ends: false });
      b.beam(m.paint, at(i - 1, R + 0.56, 0.6), at(i, R + 0.56, 0.6), 0.045, 0.045, tint(YELLOW), { bevel: 0, ends: false });
      if (!b.far && i % 2 === 0) b.beam(m.paint, at(i, R + 0.56), at(i, R + 0.56, 0.6), 0.035, 0.035, tint(YELLOW), { bevel: 0, ends: false });
    }
    const e = b.far ? 12 : 24;
    for (let i = 0; i < e; i++) { const p = pol((i / e) * TAU, R - 0.04, h + 0.06), q = pol(((i + 1) / e) * TAU, R - 0.04, h + 0.06); for (const y of b.far ? [0.58] : [0.3, 0.58]) b.beam(m.paint, p.clone().add(v3(0, y, 0)), q.clone().add(v3(0, y, 0)), 0.04, 0.04, tint(YELLOW), { bevel: 0, ends: false }); if (!b.far) b.beam(m.paint, p, p.clone().add(v3(0, 0.58, 0)), 0.035, 0.035, tint(YELLOW), { bevel: 0, ends: false }); }
  });
  tank(10.6, -13.6, 3.7, CLAD[1], 2.2);
  tank(14.6, -9.9, 3.7, RED, -1.9);
  // Auffangwanne
  const P: Array<[number, number]> = [[7.7, -11.3], [11.9, -11.3], [11.9, -7.1], [17.3, -7.1], [17.3, -11.4], [13.5, -16.3], [7.7, -16.3]];
  P.forEach((p, i) => { const q = P[(i + 1) % P.length]; b.beam(m.conc, v3(p[0], 0.27, p[1]), v3(q[0], 0.27, q[1]), 0.16, 0.54, tint(CONC), { bevel: 0.04 }); });

  // Nebengebäude (Wasseraufbereitung)
  const x0 = 8.25, x1 = 11.2, z0 = -3.7, z1 = -0.4, h = 2.7;
  const side = (at: THREE.Matrix4, w: number, extra: () => void) => b.within(at, () => { wall(b, m.shell, w, h, [], tint(CONC), { tile: CONC_TILE }); box(b, m.paint, 0, h - 0.5, 0, w, h - 0.3, 0.03, tint(PIPE_GREEN), { faces: 'f' }); extra(); });
  side(frame(v3(x1, 0, z0), Math.PI), x1 - x0, () => { door(b, m, 0.4, G, 0.75, 1.65, PIPE_GREEN); louvre(b, m, 1.5, 0.9, 1.1, 0.9, WHITE); });
  side(frame(v3(x1, 0, z1), Math.PI / 2), z1 - z0, () => { louvre(b, m, 0.4, 0.9, 1.0, 0.8, WHITE); door(b, m, 1.9, G, 0.8, 1.65, PIPE_GREEN); });
  side(frame(v3(x0, 0, z0), -Math.PI / 2), z1 - z0, () => door(b, m, 1.2, G, 1.0, 1.75, PIPE_GREEN));
  side(frame(v3(x0, 0, z1)), x1 - x0, () => {});
  box(b, m.paint, x0 - 0.1, h, z0 - 0.1, x1 + 0.1, h + 0.14, z1 + 0.1, tint(WHITE), { faces: 'fblrtd' });
  for (const x of [9.1, 10.3]) { cyl(b, m.paint, v3(x, h + 0.14, -2.1), v3(x, h + 1.0, -2.1), 0.42, tint(0xdfe5e6), { seg: 20 }); b.within(frame(v3(x, h + 1.0, -2.1)), () => b.lathe(m.paint, [[0.42, 0], [0.3, 0.13], [0.001, 0.18]], 20, () => tint(0xdfe5e6))); }
  pipe(b, m.paint, [v3(9.1, h + 1.1, -2.1), v3(9.1, h + 1.45, -2.1), v3(10.3, h + 1.45, -2.1), v3(10.3, h + 1.1, -2.1)], 0.07, tint(PIPE_BLUE), { bend: 0.2 });
}

// ── Kohlelager und Förderband ───────────────────────
function buildCoal(b: PartBin, m: PlantMaterials) {
  const { x: cx, z: cz, rx, rz } = HEAP, coal = tint(COAL);
  // Stützwände
  for (const [x, z, w, ry] of [[-17.75, -2.55, 6.1, Math.PI / 2], [-17.7, -2.65, 5.6, 0]] as const) b.within(frame(v3(x, 0, z), ry ? -ry : 0), () => {
    const n = Math.max(1, Math.round(w / 1.2));
    for (let i = 0; i < n; i++) box(b, m.conc, (i * w) / n + 0.01, 0, -0.16, ((i + 1) * w) / n - 0.01, 1.25, 0.06, shade(CONC, i + x, 0.06), { tile: CONC_TILE, faces: 'fblrt', sh: [0.8, 1] });
  });
  // Halde: Rücken mit Rauschen, darauf lose Brocken
  const hill = (x: number, z: number) => {
    const d = Math.hypot((x - cx) / rx, (z - cz) / rz), n = soft(x * 2.1 + 60, z * 2.1 + 60, 121) - 0.5;
    return Math.max(0, 2.05 * (1 - d) + n * 0.34 * Math.min(1, (1.03 - d) * 4)) + 0.4 * Math.exp(-(Math.pow(x - cx - 0.8, 2) + Math.pow(z - cz - 1.9, 2)) * 1.6);
  };
  b.grid(m.grain, range(cx - rx, cx + rx, b.far ? 12 : 28), range(cz + rz + 0.2, cz - rz - 0.1, b.far ? 14 : 34), (x, z) => ({ p: v3(x, G - 0.02 + hill(x, z), z), uv: [x / 0.9, z / 0.9], c: coal, s: 0.85 + soft(x * 4 + 9, z * 4 + 9, 122) * 0.4 }), { skip: (x, z) => hill(x, z) < 0.01 });
  for (let i = 0; i < (b.far ? 0 : 800); i++) {
    const a = hash01(i * 3) * TAU, d = Math.sqrt(hash01(i * 3 + 1)) * 1.1, x = cx + Math.sin(a) * d * rx, z = cz + Math.cos(a) * d * rz, s = 0.045 + Math.pow(hash01(i * 3 + 2), 2.5) * 0.12;
    if (x < -17.5 || z < -2.4) continue;
    lump(b, m, v3(x, G + hill(x, z) + s * 0.25, z), s * 1.2, i);
  }

  // Bandbrücke: lokales System mit x entlang der Steigung
  const p = v3(-15.8, 0.8, 6.3), q = v3(BOILER.x0 + BLOCK2 + 0.65, BOILER.h + 0.62, -1.75), d = q.clone().sub(p), L = d.length();
  d.normalize();
  const side = v3(0, 0, 0).crossVectors(d, UP).normalize(), up = v3(0, 0, 0).crossVectors(side, d);
  const M = new THREE.Matrix4().makeBasis(d, up, side).setPosition(p), start = 1.7;
  b.within(M, () => {
    const c = tint(CLAD[2]), w = 0.5, hh = 0.86, hole: Hole[] = [];
    for (let i = 0; i < 9 && !b.far; i++) hole.push({ x: 0.6 + i * 1.32, y: 0.38, w: 0.8, h: 0.34 });
    const len = L - start;
    b.within(frame(v3(start, 0, w)), () => { wall(b, m.clad, len, hh, hole, c, { tile: CLAD_TILE, depth: 0.08, dirt: 0.6 }); hole.forEach((k) => windowGrid(b, m, k, 2, 1, WHITE, m.pane, -0.05, 0.04)); });
    b.within(frame(v3(L, 0, -w), Math.PI), () => { wall(b, m.clad, len, hh, hole, c, { tile: CLAD_TILE, depth: 0.08, dirt: 0.6 }); hole.forEach((k) => windowGrid(b, m, k, 2, 1, WHITE, m.pane, -0.05, 0.04)); });
    for (const s of [-1, 1]) {
      const A = v3(start - 0.12, hh - 0.02, s * (w + 0.09)), B = v3(L, hh - 0.02, s * (w + 0.09)), C = v3(L, hh + 0.24, 0), E = v3(start - 0.12, hh + 0.24, 0);
      if (s > 0) b.quad(m.clad, A, B, C, E, tint(CLAD[0]), CLAD_TILE); else b.quad(m.clad, B, A, E, C, tint(CLAD[0]), CLAD_TILE);
      b.beam(m.paint, v3(start, -0.02, s * w), v3(L, -0.02, s * w), 0.09, 0.13, tint(WHITE), { bevel: 0 });
    }
    b.quad(m.paint, v3(start, 0, -w), v3(L, 0, -w), v3(L, 0, w), v3(start, 0, w), tint(STEEL_DARK), 1, [0, 0], [0.7, 0.7]);
    // Einlauf: dunkles Portal, offenes Band mit Rollen und Kohle
    b.quad(m.paint, v3(start, 0, -w), v3(start, 0, w), v3(start, hh, w), v3(start, hh, -w), tint(0x2a3236));
    for (const s of [-1, 1]) b.beam(m.paint, v3(-0.25, 0.1, s * 0.4), v3(start, 0.1, s * 0.4), 0.07, 0.14, tint(YELLOW), { bevel: 0 });
    b.beam(m.paint, v3(-0.2, 0.2, 0), v3(start + 0.05, 0.2, 0), 0.64, 0.03, tint(0x3a3c3e), { bevel: 0 });
    cyl(b, m.paint, v3(-0.2, 0.12, -0.36), v3(-0.2, 0.12, 0.36), 0.1, tint(STEEL));
    for (let i = 0; i < 5; i++) cyl(b, m.paint, v3(0.1 + i * 0.35, 0.02, -0.36), v3(0.1 + i * 0.35, 0.02, 0.36), 0.045, tint(STEEL), { seg: 8 });
    for (let i = 0; i < 60; i++) lump(b, m, v3(-0.1 + hash01(i * 2.7) * 1.8, 0.25 + hash01(i * 1.7) * 0.06, (hash01(i * 3.9) - 0.5) * 0.42), 0.09, i + 600);
  });
  // Aufgabetrichter
  b.within(frame(v3(p.x, 0, p.z), Math.atan2(-d.z, d.x)), () => {
    const T = [[-1, 1], [1, 1], [1, -1], [-1, -1]], lo = (e: number[]) => v3(e[0] * 0.25, 1.05, e[1] * 0.25), hi = (e: number[], o = 0) => v3(e[0] * (0.62 - o), 1.75, e[1] * (0.5 - o));
    for (let k = 0; k < 4; k++) { const a = T[k], e = T[(k + 1) % 4]; b.quad(m.paint, lo(a), lo(e), hi(e), hi(a), tint(YELLOW)); b.quad(m.paint, lo(e), lo(a), hi(a, 0.03), hi(e, 0.03), tint(0x6a5a3a)); b.beam(m.paint, hi(a), hi(e), 0.07, 0.07, tint(0xd8a020), { bevel: 0 }); b.beam(m.paint, v3(a[0] * 0.55, 0, a[1] * 0.45), v3(a[0] * 0.55, 1.7, a[1] * 0.45), 0.08, 0.08, tint(FRAME), { bevel: 0 }); }
    for (let i = 0; i < 40; i++) lump(b, m, v3((hash01(i * 2.3) - 0.5) * 0.9, 1.6 + hash01(i * 3.1) * 0.14, (hash01(i * 5.3) - 0.5) * 0.7), 0.09, i + 90);
  });
  // Stützböcke der Bandbrücke (der letzte steht auf dem Hallendach)
  const across = side.clone().setY(0).normalize();
  for (const [t, y0] of [[0.24, 0], [0.42, 0], [0.7, HALL.h + 0.06]]) {
    const k = p.clone().lerp(q, t), y = k.y - 0.12, at = (o: number, h: number) => k.clone().addScaledVector(across, o).setY(h);
    for (const s of [-1, 1]) { b.beam(m.paint, at(s * 0.62, y0), at(s * 0.42, y), 0.12, 0.12, tint(FRAME), { bevel: 0.1 }); const f = at(s * 0.62, 0); box(b, m.conc, f.x - 0.2, y0, f.z - 0.2, f.x + 0.2, y0 + 0.2, f.z + 0.2, tint(CONC)); }
    const n = Math.max(1, Math.round((y - y0) / 1.4));
    for (let i = 0; i < n; i++) { const a = y0 + 0.2 + ((y - y0 - 0.2) * i) / n, e = y0 + 0.2 + ((y - y0 - 0.2) * (i + 1)) / n; for (const s of [-1, 1]) b.beam(m.paint, at(s * 0.55, a), at(-s * 0.5, e), 0.055, 0.055, tint(FRAME), { bevel: 0, ends: false }); b.beam(m.paint, at(-0.5, e), at(0.5, e), 0.06, 0.06, tint(FRAME), { bevel: 0, ends: false }); }
  }
  // Übergabebrücke zwischen den beiden Kesselhäusern
  const h = BOILER.h, xa = BOILER.x0 + BLOCK2 + 2.7, xb = BOILER.x0 + 0.5;
  box(b, m.clad, xa, h + 0.5, -2.25, xb, h + 1.12, -1.5, tint(CLAD[2]), { tile: CLAD_TILE, faces: 'fbtd' });
  box(b, m.paint, xa, h + 1.12, -2.32, xb, h + 1.18, -1.43, tint(CLAD[0]), { faces: 'fbtd' });
  b.within(frame(v3(xa, h + 0.5, -1.5)), () => { for (let i = 0; i < 4; i++) windowGrid(b, m, { x: 0.4 + i * 1.5, y: 0.2, w: 0.8, h: 0.28 }, 2, 1, WHITE, m.pane, 0.02, 0.035); });
}

/** Gelber Radlader am Kohlelager (Schaufel nach +z lokal). */
function buildLoader(b: PartBin, m: PlantMaterials, at: V, ry: number) {
  const Y = tint(YELLOW), K = tint(0x34383a);
  b.within(frame(at, ry), () => {
    for (const x of [-0.5, 0.5]) for (const z of [-0.62, 0.62]) b.within(frame(v3(x, 0.36, z), 0, 0, -Math.PI / 2), () => {
      const w = 0.13, prof: Array<[number, number]> = [[0.17, -w], [0.33, -w], [0.36, -w * 0.6], [0.36, w * 0.6], [0.33, w], [0.17, w]];
      b.grid(m.paint, range(0, TAU, b.far ? 8 : 32), prof.map((_, i) => i), (a, k) => { const r = prof[k][0] - (k > 1 && k < 4 && Math.round((a / TAU) * 32) % 2 ? 0.025 : 0); return { p: v3(Math.sin(a) * r, prof[k][1], Math.cos(a) * r), uv: [a, k], c: tint(0x2f3133) }; }, { closed: true });
      for (const s of [-1, 1]) { disc(b, m.paint, 0.18, s * w * 0.75, 16, Y, s < 0); if (!b.far) cyl(b, m.paint, v3(0, s * w * 0.7, 0), v3(0, s * w * 1.15, 0), 0.07, tint(0xd09a1c), { seg: 8 }); }
    });
    b.block(m.paint, 0, 0.5, -0.65, 0.72, 0.28, 1.0, K, 'z', 0.1);
    b.block(m.paint, 0, 0.82, -0.78, 0.8, 0.46, 0.85, Y, 'z', 0.14);
    b.within(frame(v3(0, 0, -1.2), Math.PI), () => louvre(b, m, -0.28, 0.66, 0.56, 0.32, 0x55595c));
    cyl(b, m.paint, v3(0.24, 1.04, -0.75), v3(0.24, 1.42, -0.75), 0.04, K, { seg: 8 });
    b.block(m.paint, 0, 0.52, 0.45, 0.42, 0.34, 0.8, Y, 'z', 0.12);
    // Kabine
    box(b, m.pane, -0.33, 1.02, -0.32, 0.33, 1.58, 0.26, tint(0xffffff), { faces: 'fblr' });
    box(b, m.paint, -0.36, 0.72, -0.35, 0.36, 1.04, 0.29, Y);
    for (const x of [-0.34, 0.34]) for (const z of [-0.33, 0.27]) b.beam(m.paint, v3(x, 1.0, z), v3(x, 1.6, z), 0.055, 0.055, K, { bevel: 0 });
    b.block(m.paint, 0, 1.63, -0.03, 0.8, 0.08, 0.74, Y, 'x', 0.1);
    cyl(b, m.lamp, v3(-0.2, 1.67, -0.1), v3(-0.2, 1.79, -0.1), 0.055, tint(0xffa030), { seg: 10 });
    for (const x of [-0.27, 0.27]) box(b, m.lamp, x - 0.06, 1.48, 0.3, x + 0.06, 1.58, 0.34, tint(0xffffff));
    // Hubarme und Schaufel mit Zähnen
    for (const x of [-0.25, 0.25]) { b.beam(m.paint, v3(x, 0.72, 0.35), v3(x, 0.82, 0.95), 0.08, 0.15, Y); b.beam(m.paint, v3(x, 0.82, 0.92), v3(x, 0.36, 1.35), 0.08, 0.15, Y); b.beam(m.paint, v3(x * 0.5, 0.62, 0.6), v3(x * 0.5, 0.56, 1.25), 0.05, 0.05, tint(STEEL)); }
    const S = [[0.62, 1.32], [0.3, 1.3], [0.1, 1.42], [0.07, 1.86]];
    for (let i = 0; i < 3; i++) { const [ya, za] = S[i], [yb, zb] = S[i + 1]; b.quad(m.paint, v3(0.62, ya, za), v3(-0.62, ya, za), v3(-0.62, yb, zb), v3(0.62, yb, zb), tint(0xd8a020)); b.quad(m.paint, v3(-0.62, ya, za + 0.02), v3(0.62, ya, za + 0.02), v3(0.62, yb + 0.02, zb), v3(-0.62, yb + 0.02, zb), tint(0x8a8d8c)); }
    for (const s of [-1, 1]) slab2(b, m.paint, S, s * 0.62, tint(0xd8a020));
    for (let i = 0; i < 6; i++) b.beam(m.paint, v3(-0.52 + i * 0.208, 0.085, 1.8), v3(-0.52 + i * 0.208, 0.07, 1.98), 0.07, 0.04, tint(STEEL_DARK), { w1: 0.03, bevel: 0 });
    for (let i = 0; i < 30; i++) lump(b, m, v3((hash01(i * 2.1) - 0.5) * 1.05, 0.2 + hash01(i * 3.7) * 0.18, 1.45 + hash01(i * 4.3) * 0.3), 0.09, i + 300);
  });
}
/** Seitenwange aus (y, z)-Punkten, beidseitig sichtbar. */
function slab2(b: PartBin, mat: THREE.Material, S: number[][], x: number, c: THREE.Color) {
  for (let i = 1; i < S.length - 1; i++) for (const s of [1, -1]) {
    const T = s > 0 ? [S[0], S[i], S[i + 1]] : [S[0], S[i + 1], S[i]];
    for (const [y, z] of T) b.vertex(mat, v3(x, y, z), v3(-s, 0, 0), z, y, c);
  }
}

// ── Freiluft-Schaltanlage ───────────────────────────
function buildSwitchyard(b: PartBin, m: PlantMaterials) {
  const { x0, x1, z0, z1 } = YARD, cx = (x0 + x1) / 2;
  box(b, m.grain, x0, 0, z0, x1, G + 0.03, z1, tint(0xd6d2c6), { faces: 't', tile: 0.7 });
  // Zaun mit Maschendraht, Tor und Warnschildern
  const post = (x: number, z: number) => b.far ? b.beam(m.paint, v3(x, 0, z), v3(x, 1.42, z), 0.07, 0.07, tint(PIPE_GREEN), { ends: false }) : cyl(b, m.paint, v3(x, 0, z), v3(x, 1.42, z), 0.035, tint(PIPE_GREEN), { seg: 8 });
  const run = (p: V, q: V) => {
    const n = Math.round(p.distanceTo(q) / (b.far ? 2.3 : 1.15));
    for (let i = 0; i <= n; i++) { const k = p.clone().lerp(q, i / n); post(k.x, k.z); }
    for (const y of [0.16, 1.36]) b.beam(m.paint, p.clone().setY(y), q.clone().setY(y), 0.03, 0.03, tint(PIPE_GREEN), { bevel: 0 });
    b.quad(m.wire, p.clone().setY(0.14), q.clone().setY(0.14), q.clone().setY(1.36), p.clone().setY(1.36), tint(0xc4d2ca), 0.22);
    box(b, m.conc, Math.min(p.x, q.x) - 0.06, 0, Math.min(p.z, q.z) - 0.06, Math.max(p.x, q.x) + 0.06, 0.14, Math.max(p.z, q.z) + 0.06, tint(CONC));
  };
  run(v3(x0, 0, z1), v3(x1, 0, z1)); run(v3(x1, 0, z1), v3(x1, 0, z0)); run(v3(x1, 0, z0), v3(x0, 0, z0)); run(v3(x0, 0, z0), v3(x0, 0, z1));
  const sign = (at: V, ry: number) => b.within(frame(at, ry), () => {
    const T = [[-0.24, -0.18], [0.24, -0.18], [0, 0.26]].map(([x, y]) => new THREE.Vector2(x, y));
    slab(b, m.paint, T.map((p) => p.clone().multiplyScalar(1.22)), 0.012, tint(0x26282a), true);
    slab(b, m.paint, T, 0.02, tint(YELLOW), true);
    b.within(frame(v3(0, 0, 0.02)), () => bolt(b, m.paint, 0, -0.02, 0.13, 0.008, tint(0x26282a)));
  });
  sign(v3(cx - 0.6, 0.85, z1 + 0.03), 0); sign(v3(x1 + 0.03, 0.85, 1.5), Math.PI / 2); sign(v3(x0 - 0.03, 0.85, 3.4), -Math.PI / 2);

  // Drei Transformatoren mit Radiatoren, Ausdehnungsgefäß und Durchführungen
  const tops: V[][] = [];
  for (const z of [4.75, 2.55, 0.35]) {
    b.within(frame(v3(cx - 0.35, 0, z)), () => {
      box(b, m.conc, -1.15, 0, -0.85, 1.15, 0.26, 0.85, tint(CONC), { tile: CONC_TILE });
      b.block(m.paint, 0, 0.94, 0, 1.3, 1.3, 0.86, tint(0x9fb8b0), 'y', 0.05);
      box(b, m.paint, -0.7, 1.55, -0.48, 0.7, 1.63, 0.48, tint(0x86a39a), { faces: 'fblrtd' });
      for (let k = 0; k < 5 && !b.far; k++) for (const s of [-1, 1]) box(b, m.paint, -0.5 + k * 0.25 - 0.02, 0.35, s > 0 ? 0.43 : -0.47, -0.5 + k * 0.25 + 0.02, 1.52, s > 0 ? 0.47 : -0.43, tint(0x86a39a));
      for (const s of [-1, 1]) {
        if (b.far) { box(b, m.paint, s > 0 ? 0.72 : -1.06, 0.5, -0.42, s > 0 ? 1.06 : -0.72, 1.36, 0.42, tint(0xb2c8c0, 0.92)); continue; }
        for (let k = 0; k < 9; k++) box(b, m.paint, s > 0 ? 0.72 : -1.06, 0.5, -0.42 + k * 0.1, s > 0 ? 1.06 : -0.72, 1.36, -0.385 + k * 0.1, tint(0xb2c8c0), { faces: 'fblrtd' });
        for (const y of [0.56, 1.3]) cyl(b, m.paint, v3(s * 0.88, y, -0.46), v3(s * 0.88, y, 0.46), 0.045, tint(0x86a39a), { seg: 8 });
      }
      cyl(b, m.paint, v3(-0.55, 2.02, -0.3), v3(0.45, 2.02, -0.3), 0.17, tint(0x9fb8b0), { seg: 18 });
      for (const x of [-0.4, 0.3]) box(b, m.paint, x - 0.03, 1.63, -0.38, x + 0.03, 1.88, -0.22, tint(STEEL_DARK));
      b.within(frame(v3(0.65, 0.95, 0.43)), () => { box(b, m.paint, -0.36, -0.2, 0, -0.05, 0.3, 0.14, tint(0xe2e6e2)); });
      for (let k = 0; k < 3; k++) insulator(b, m, v3(-0.42 + k * 0.42, 1.63, 0.18), v3(-0.55 + k * 0.55, 2.4, 0.36), 0.12, 8);
    });
    tops.push([0, 1, 2].map((k) => v3(cx - 0.35 - 0.55 + k * 0.55, 2.44, z + 0.36)));
    }
  // Brandschutzwände dazwischen
  box(b, m.conc, cx - 1.5, 0, 3.58, cx + 0.8, 2.1, 3.72, tint(CONC), { tile: CONC_TILE });
  box(b, m.conc, cx - 1.5, 0, 1.38, cx + 0.8, 2.1, 1.52, tint(CONC), { tile: CONC_TILE });

  // Portale mit Hängeisolatoren und Leiterseilen
  const gate = (z: number, h: number) => {
    for (const x of [x0 + 0.3, x1 - 0.3]) lattice3(b, m, v3(x, G, z), h, 0.34, 0.2, 8, STEEL, 0.05);
    const c = tint(STEEL), a = x0 + 0.2, e = x1 - 0.2, n = 9;
    for (const [y, dz] of [[h, -0.1], [h, 0.1], [h + 0.24, 0]]) b.beam(m.paint, v3(a, y, z + dz), v3(e, y, z + dz), 0.05, 0.05, c, { bevel: 0 });
    for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const u = lerp(a, e, k / n), w = lerp(a, e, (k + 0.5) / n), t = lerp(a, e, (k + 1) / n); b.beam(m.paint, v3(u, h, z + s * 0.1), v3(w, h + 0.24, z), 0.028, 0.028, c, { bevel: 0, ends: false }); b.beam(m.paint, v3(w, h + 0.24, z), v3(t, h, z + s * 0.1), 0.028, 0.028, c, { bevel: 0, ends: false }); }
    return [0, 1, 2].map((k) => { const x = cx - 0.9 + k * 0.9; insulator(b, m, v3(x, h - 0.03, z), v3(x, h - 0.62, z), 0.085, 7, 0x6fa3a8); return v3(x, h - 0.66, z); });
  };
  const g1 = gate(5.95, 4.5), g2 = gate(-0.95, 4.5);
  // Leistungsschalter und Trenner
  const sw: V[] = [];
  for (let k = 0; k < 3; k++) {
    const x = cx - 0.9 + k * 0.9;
    for (const z of [-1.75, -2.6]) { b.beam(m.paint, v3(x, 0, z), v3(x, 1.0, z), 0.1, 0.1, tint(STEEL), { bevel: 0.1 }); box(b, m.conc, x - 0.15, 0, z - 0.15, x + 0.15, 0.2, z + 0.15, tint(CONC)); insulator(b, m, v3(x, 1.0, z), v3(x, 1.85, z), 0.11, 9); }
    b.beam(m.paint, v3(x, 1.0, -1.65), v3(x, 1.0, -2.7), 0.09, 0.07, tint(STEEL_DARK), { bevel: 0 });
    cyl(b, m.paint, v3(x, 1.93, -1.7), v3(x, 1.93, -2.65), 0.035, tint(0xd8885a), { seg: 8 });
    sw.push(v3(x, 1.93, -1.75));
  }
  for (let k = 0; k < 3; k++) {
    cable(b, m, g1[k], g2[k], 0.22);
    cable(b, m, tops[0][k], g1[k], 0.06); cable(b, m, tops[2][k], g2[k], 0.05);
    cable(b, m, tops[1][k], g1[k].clone().lerp(g2[k], 0.5).add(v3(0, -0.22, 0)), 0.04);
    cable(b, m, g2[k], sw[k], 0.08);
    // Durchführungen in die Halle
    const w = v3(HALL.x1 - YARD_DX + 0.02, 3.95, 2.75 - k * 0.32), o = w.clone().add(v3(0.62, 0.12, 0));
    insulator(b, m, w, o, 0.09, 6);
    cable(b, m, o, v3(cx - 0.35 - 0.55 + k * 0.55, 2.44, 2.91), 0.12);
  }
  // Abspannmast hinten: die Leitung verlässt das Werk
  const P = v3(10.35, G, -4.75), H = 7.6;
  lattice3(b, m, P, H, 0.95, 0.26, 9, STEEL, 0.065);
  for (const [k, y] of [[0, 5.2], [1, 6.2], [2, 7.2]] as const) {
    const w = 1.15 - k * 0.16;
    for (const s of [-1, 1]) {
      const tip = v3(P.x + s * w, y, P.z);
      for (const dz of [-0.14, 0.14]) { b.beam(m.paint, v3(P.x, y, P.z + dz), tip, 0.045, 0.045, tint(STEEL), { bevel: 0 }); b.beam(m.paint, v3(P.x, y + 0.36, P.z + dz * 0.6), tip, 0.035, 0.035, tint(STEEL), { bevel: 0 }); }
      insulator(b, m, tip, tip.clone().add(v3(0, -0.55, 0)), 0.08, 7, 0x6fa3a8);
    }
    cable(b, m, v3(P.x - w, y - 0.6, P.z), g2[k], 0.25);
  }
  b.beam(m.paint, v3(P.x, H, P.z), v3(P.x, H + 0.5, P.z), 0.04, 0.04, tint(STEEL), { bevel: 0 });
}

// ── Dampf ───────────────────────────────────────────
function buildSteam(m: PlantMaterials): THREE.Mesh {
  const src: number[] = [], puff: number[] = [], corner: number[] = [], pos: number[] = [], idx: number[] = [];
  const add = (x: number, y: number, z: number, r: number, n: number, rise: number, size: number, alpha: number, seed: number) => {
    for (let i = 0; i < n; i++) {
      const s = (i + hash01(seed + i) * 0.6) / n, k = src.length / 4;
      for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { src.push(x, y, z, r); puff.push(s, rise, size, alpha); corner.push(cx, cy); pos.push(x, y, z); }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  };
  TOWERS.forEach((t, i) => add(t.x, TOWER_H - 0.5, t.z, 1.5 * t.s, 34, 8.5, 2.0, 0.5, i * 50));
  add(CHIMNEY.x, CHIMNEY.h, CHIMNEY.z, 0.2, 18, 4.6, 0.62, 0.26, 200);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aSrc', new THREE.Float32BufferAttribute(src, 4));
  g.setAttribute('aPuff', new THREE.Float32BufferAttribute(puff, 4));
  g.setAttribute('aCorner', new THREE.Float32BufferAttribute(corner, 2));
  g.setIndex(idx);
  const s = new THREE.Mesh(g, m.steam);
  s.position.z = -CZ;
  s.castShadow = false;
  s.frustumCulled = false;
  s.renderOrder = 5;
  return s;
}

/** Alle festen und bewegten Teile (außer Dampf); `far` = einfache Fassung mit gleichem Grundriss. */
export function kraftwerkModel(kit: BauKit, far: boolean): THREE.Group {
  const m = plantMaterials(kit), b = new PartBin(far);
  buildGround(b, m);
  buildSite(b, m);
  buildHall(b, m);
  buildOffice(b, m);
  buildBoilerHouse(b, m, true);
  buildFilter(b, m);
  b.within(frame(v3(BLOCK2, 0, 0)), () => { buildBoilerHouse(b, m, false); buildFilter(b, m); });
  buildChimney(b, m);
  TOWERS.forEach((t, i) => buildCoolingTower(b, m, t, i));
  buildPipes(b, m);
  buildTanks(b, m);
  buildCoal(b, m);
  buildLoader(b, m, v3(-12.9, G + 0.014, 5.9), Math.PI + 0.35);
  b.within(frame(v3(YARD_DX, 0, 0)), () => buildSwitchyard(b, m));
  // Grundstück mittig um den Ursprung
  const g = new THREE.Group(), parts = b.build([m.soil, m.glass, m.wire, m.lamp, m.beacon]);
  parts.position.z = -CZ;
  g.add(parts);
  if (far) return g;
  ROOF_FANS.forEach((x, k) => {
    const f = new PartBin();
    for (let i = 0; i < 5; i++) f.within(frame(v3(0, 0, 0), (i / 5) * TAU), () => {
      const P = [v3(-0.05, 0.02, 0.05), v3(0.06, -0.03, 0.05), v3(0.09, -0.03, 0.26), v3(-0.07, 0.03, 0.26)];
      f.quad(m.paint, P[3], P[2], P[1], P[0], tint(0x6a7a80));
      f.quad(m.paint, P[0], P[1], P[2], P[3], tint(0x4a5a60));
    });
    cyl(f, m.paint, v3(0, -0.06, 0), v3(0, 0.06, 0), 0.06, tint(RED), { seg: 10 });
    const o = f.build();
    o.name = `luefter${k}`;
    o.position.set(x, HALL.h + 0.46, HALL.z1 - 0.75);
    parts.add(o);
  });
  return g;
}

/** Kraftwerk: Nah- und Fernfassung, dazu Dampf, Dachlüfter und blinkende Flugwarnleuchten. */
export function buildKraftwerk(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const m = plantMaterials(kit), g = new THREE.Group();
  lightKraftwerk(kit, daylight);
  const model = new DetailModel(kit, 'kraftwerk', (far) => kraftwerkModel(kit, far), 95), steam = buildSteam(m);
  live(model, steam);
  g.add(model, steam);
  anims.push((t) => {
    m.steam.uniforms.uTime.value = 20 + t;
    ROOF_FANS.forEach((_, i) => { for (const f of model.parts(`luefter${i}`)) f.rotation.y = (t * (5 + i)) % TAU; });
    m.beacon.emissiveIntensity = 0.25 + 1.6 * Math.pow(Math.max(0, Math.sin(t * 2.2)), 3);
  });
  return g;
}
