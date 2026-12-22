// Mystische Effekte für Epoche 10: leuchtendes Mana-Wasser, pulsierende Kristalle, Nebel, Lichtteilchen.
// - Alles läuft im Shader (eine gemeinsame Uhr, keine Arbeit je Bild auf der CPU), je Effekt ein Zeichenaufruf
// - Farben und Stärke richten sich nach dem Tageslicht: tagsüber dezent, nachts kräftig
// - Kein `Math.random`: Fotos bleiben gleich
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { hash01 } from './kit';

export const MANA_CYAN = 0x2fe0ff;
export const MANA_VIOLET = 0x9a4bff;

/** Gemeinsame Regler aller mystischen Materialien eines Gebäudes. */
export interface MystikUniforms {
  uTime: { value: number };
  /** 0 = Tag, 1 = Nacht. */
  uNight: { value: number };
  /** Himmelsfarbe für die Spiegelung auf dem Wasser. */
  uSky: { value: THREE.Color };
  uSunDir: { value: THREE.Vector3 };
  uSunCol: { value: THREE.Color };
  /** Helligkeit von Nebel im Umgebungslicht. */
  uFogLight: { value: THREE.Color };
}

export function createMystikUniforms(): MystikUniforms {
  return {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uSky: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunCol: { value: new THREE.Color() },
    uFogLight: { value: new THREE.Color() },
  };
}

export function setMystikDaylight(u: MystikUniforms, day: DaylightState) {
  u.uNight.value = day.nightGlow;
  u.uSky.value.set(0x9cc4e6).lerp(new THREE.Color(0xe89a70), day.duskFactor * 0.8).lerp(new THREE.Color(0x16264a), day.nightFactor);
  u.uSunDir.value.copy(day.lightDir);
  u.uSunCol.value.set(0xfff2d8).lerp(new THREE.Color(0xff9a58), day.duskFactor).lerp(new THREE.Color(0x7f9fd0), day.nightFactor);
  u.uFogLight.value.set(0xf4f7ff).lerp(new THREE.Color(0xf0c4b4), day.duskFactor * 0.7).lerp(new THREE.Color(0x5a6fb8), day.nightFactor);
}

const NOISE = /* glsl */ `
float mhash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float mnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mhash(i), mhash(i + vec2(1.0, 0.0)), f.x), mix(mhash(i + vec2(0.0, 1.0)), mhash(i + vec2(1.0, 1.0)), f.x), f.y); }
float mfbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * mnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= 0.5; } return s / 0.9375; }
`;

/**
 * Mattes oder glänzendes Material mit gebackenem Mana-Licht: Attribut `aGlow` (rgb) wird mit der eigenen Farbe
 * multipliziert und leuchtet nachts stark, tagsüber schwach. Kostet keine zusätzlichen Lichtquellen.
 */
export function manaLit<T extends THREE.MeshStandardMaterial>(mat: T, u: MystikUniforms): T {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: u.uTime, uNight: u.uNight });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aGlow; varying vec3 vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGlow; uniform float uTime, uNight;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vGlow * (diffuseColor.rgb + 0.02) * mix(0.17, 0.62, uNight) * (0.93 + 0.07 * sin(uTime * 0.9));`);
  };
  mat.customProgramCacheKey = () => 'mana-lit';
  return mat;
}

/**
 * Kristall mit Licht im Inneren. Attribut `aX` = (Höhe 0..1, Takt, Farbton 0 Cyan..1 Violett, Abstand zur Kante -1..1).
 */
export function crystalMaterial(u: MystikUniforms): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.13, metalness: 0, envMapIntensity: 2.6 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: u.uTime, uNight: u.uNight });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aX; varying vec4 vX; varying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvX = aX; vObj = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vX; varying vec3 vObj; uniform float uTime, uNight;\n${NOISE}`)
      .replace('#include <color_fragment>', `
        float hueC = clamp(vX.z + (vX.x - 0.5) * 0.45, 0.0, 1.0);
        vec3 tint = mix(vec3(0.03, 0.66, 0.95), vec3(0.40, 0.10, 0.95), hueC);
        diffuseColor.rgb = tint * 0.42;`)
      .replace('#include <emissivemap_fragment>', `
        float nv = clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0);
        // Schlieren im Inneren: zwei Schichten, die sich mit dem Blickwinkel gegeneinander verschieben
        vec3 vd = normalize(vViewPosition);
        float a1 = mfbm(vec2(vObj.x + vObj.z, vObj.y * 0.55) * 3.4 + vd.xy * 0.7);
        float a2 = mfbm(vec2(vObj.x - vObj.z, vObj.y * 0.4) * 6.5 - vd.xy * 1.5 + 9.0);
        float veins = pow(1.0 - abs(2.0 * a1 - 1.0), 7.0) * 0.8 + smoothstep(0.55, 0.85, a2) * 0.5;
        float edge = smoothstep(0.86, 0.985, abs(vX.w));
        float pulse = 0.80 + 0.20 * sin(uTime * 0.85 + vX.y * 6.2832);
        float wave = exp(-pow((vX.x - fract(uTime * 0.13 + vX.y)) * 5.0, 2.0));
        float core = 0.22 + 0.62 * pow(1.0 - vX.x, 1.6) + 0.35 * smoothstep(0.7, 1.0, vX.x);
        vec3 lightC = mix(tint, vec3(0.72, 0.95, 1.0), 0.30 + 0.35 * veins);
        vec3 inner = tint * core * (0.7 + 0.6 * pow(nv, 1.5)) + lightC * (veins * 0.34 + wave * 0.20) + mix(tint, vec3(1.0), 0.62) * edge * 0.42;
        totalEmissiveRadiance += inner * pulse * mix(0.60, 0.58, uNight);`);
  };
  mat.customProgramCacheKey = () => 'mana-crystal';
  return mat;
}

const FOG_V = '#include <fog_pars_vertex>';

/**
 * Leuchtendes Mana-Wasser. Attribut `aX`:
 * - Becken: (x, z relativ zur Mitte, Beckenradius, 0) mit wirbelnden Schlieren und aufquellender Mitte
 * - Lauf/Fall: (Laufzeit in Sekunden, quer -1..1, 0 = Bach .. 1 = Fall, Deckkraft + 1)
 */
export function manaWaterMaterial(u: MystikUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...u },
    vertexShader: /* glsl */ `
      attribute vec4 aX; varying vec4 vX; varying vec3 vN; varying vec3 vW;
      ${FOG_V}
      void main(){
        vX = aX; vN = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uNight; uniform vec3 uSky, uSunDir, uSunCol;
      varying vec4 vX; varying vec3 vN; varying vec3 vW;
      #include <common>
      #include <fog_pars_fragment>
      ${NOISE}
      void main(){
        float t = uTime; vec3 col; float alpha = 1.0; float relief; vec2 rp;
        const vec3 deep = vec3(0.012, 0.085, 0.36), cyan = vec3(0.03, 0.62, 0.92), violet = vec3(0.36, 0.09, 0.88), pale = vec3(0.62, 0.97, 1.0);
        if (vX.w < 0.5) {
          vec2 p = vX.xy; float R = vX.z, r = length(p) / R;
          float a = t * 0.10 + 2.6 * exp(-r * 1.7);
          vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * p;
          vec2 w = vec2(mfbm(q * 1.25 + t * 0.05), mfbm(q * 1.25 + 7.3 - t * 0.04));
          float f = mfbm(q * 1.9 + w * 2.4 + t * 0.03);
          float fil = pow(1.0 - abs(2.0 * f - 1.0), 7.0), fine = pow(1.0 - abs(2.0 * mfbm(q * 4.6 + w * 3.0 - t * 0.09) - 1.0), 9.0);
          col = mix(deep, cyan, smoothstep(0.34, 0.80, f) * 0.62);
          col = mix(col, violet, smoothstep(0.46, 0.66, w.x) * 0.8) * 0.72;
          col += pale * (fil * 0.24 + fine * 0.15) * (0.55 + 0.45 * r);
          col += vec3(0.30, 0.95, 1.0) * exp(-r * r * 11.0) * (0.34 + 0.12 * sin(t * 1.7));
          col += pale * max(0.0, sin(r * 34.0 - t * 2.6)) * exp(-r * 3.6) * 0.12;
          col += cyan * smoothstep(0.86, 1.0, r + (w.y - 0.5) * 0.14) * 0.34;
          relief = 0.045; rp = q * 5.0 + w * 2.0;
        } else {
          float T = vX.x - t, ac = vX.y, fall = vX.z;
          float wob = mnoise(vec2(ac * 2.0, T * 1.3)) - 0.5;
          float s1 = mfbm(vec2(ac * mix(2.0, 5.5, fall) + wob * 1.2, T * mix(2.2, 1.5, fall)));
          float s2 = mnoise(vec2(ac * mix(5.0, 17.0, fall) + wob, T * mix(5.0, 3.2, fall)));
          col = mix(deep, cyan, smoothstep(0.2, 0.62, s1) * 0.7 + fall * 0.1);
          col = mix(col, violet, smoothstep(0.5, 0.78, mfbm(vec2(ac * 1.5 + 4.0, T * 0.8))) * 0.8) * 0.72;
          col += pale * (pow(1.0 - abs(2.0 * s1 - 1.0), 6.0) * 0.20 + smoothstep(0.62, 0.95, s2) * mix(0.09, 0.34, fall));
          float edge = abs(ac) + (s1 - 0.5) * mix(0.16, 0.42, fall);
          col += pale * smoothstep(0.72, 0.95, edge) * 0.18;
          alpha = (vX.w - 1.0) * (1.0 - smoothstep(0.88, 1.0, edge)) * mix(0.96, 0.80 + 0.2 * s2, fall);
          relief = 0.05; rp = vec2(ac * 3.0, T * 4.0);
        }
        // Kleine Wellen für Himmelsspiegelung und Sonnenglitzern
        float h0 = mnoise(rp), hx = mnoise(rp + vec2(0.12, 0.0)), hy = mnoise(rp + vec2(0.0, 0.12));
        vec3 n = normalize(normalize(gl_FrontFacing ? vN : -vN) + vec3(h0 - hx, 0.0, h0 - hy) * relief * 22.0);
        vec3 V = normalize(cameraPosition - vW);
        float fr = 0.03 + 0.62 * pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0);
        col = col * mix(1.0, 0.74, uNight) + uSky * fr * 0.8;
        col += uSunCol * pow(max(0.0, dot(reflect(-uSunDir, n), V)), 160.0) * 1.4 * (1.0 - uNight * 0.6);
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

// ── Nebel und Leuchten als Schilder zur Kamera ──────

export interface MistPuff {
  x: number; y: number; z: number;
  /** Breite in Metern und Höhe im Verhältnis dazu. */
  size: number; flat?: number;
  /** Aufstieg über das ganze Leben, seitliches Driften nach außen. */
  rise?: number; drift?: number;
  /** Leben je Sekunde. */
  speed?: number;
  alpha?: number;
  /** 0 Cyan .. 1 Violett. */
  hue?: number;
}

function billboards(n: number, fill: (i: number, a: Float32Array, b: Float32Array, c: Float32Array) => void, bounds: number): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
  g.index = q.index;
  g.setAttribute('position', q.getAttribute('position'));
  g.setAttribute('uv', q.getAttribute('uv'));
  const a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) fill(i, a, b, c);
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4));
  g.setAttribute('iB', new THREE.InstancedBufferAttribute(b, 4));
  g.setAttribute('iC', new THREE.InstancedBufferAttribute(c, 4));
  g.instanceCount = n;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, bounds * 0.3, 0), bounds);
  return g;
}

function effectMesh(geo: THREE.BufferGeometry, mat: THREE.Material, order: number): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = false;
  m.renderOrder = order;
  m.raycast = () => {};
  return m;
}

/** Weiche Nebelschwaden: steigen, treiben auseinander, laufen am Boden und an den Rändern weich aus. */
export function mistMesh(u: MystikUniforms, puffs: MistPuff[], bounds: number): THREE.Mesh {
  const geo = billboards(puffs.length, (i, a, b, c) => {
    const p = puffs[i];
    a.set([p.x, p.y, p.z, p.size], i * 4);
    b.set([hash01(i * 3.7 + 1), p.speed ?? 0.09, p.rise ?? 0.6, p.drift ?? 0.3], i * 4);
    c.set([p.flat ?? 0.6, p.alpha ?? 0.3, p.hue ?? 0.3, hash01(i * 5.1 + 2) * 40], i * 4);
  }, bounds);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...u },
    vertexShader: /* glsl */ `
      attribute vec4 iA, iB, iC; uniform float uTime; varying vec2 vU; varying vec4 vC; varying float vH, vLife;
      ${FOG_V}
      void main(){
        float f = fract(uTime * iB.y + iB.x);
        vec3 p = iA.xyz; vec2 out2 = normalize(p.xz + vec2(0.001));
        float ang = iC.w; out2 = normalize(out2 + 0.8 * vec2(cos(ang), sin(ang)));
        p.xz += out2 * iB.w * f + 0.10 * vec2(sin(uTime * 0.4 + ang), cos(uTime * 0.33 + ang));
        p.y += iB.z * f;
        float sc = length(modelMatrix[0].xyz), s = iA.w * (0.65 + 0.6 * f) * sc;
        vec4 w = modelMatrix * vec4(p, 1.0);
        vec4 mvPosition = viewMatrix * w;
        vec2 k = position.xy * vec2(s, s * iC.x);
        mvPosition.xy += k;
        vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vH = (w.y - modelMatrix[3].y + right.y * k.x + up.y * k.y) / sc;
        vU = uv; vC = iC; vLife = smoothstep(0.0, 0.25, f) * (1.0 - smoothstep(0.55, 1.0, f));
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uNight; uniform vec3 uFogLight; varying vec2 vU; varying vec4 vC; varying float vH, vLife;
      #include <common>
      #include <fog_pars_fragment>
      ${NOISE}
      void main(){
        vec2 p = vU * 2.0 - 1.0; float d = length(p);
        float n = mfbm(vU * vec2(2.6, 2.0) + vC.w + vec2(uTime * 0.05, -uTime * 0.03));
        float a = smoothstep(1.0, 0.1, d + (n - 0.5) * 0.9) * (0.45 + 0.75 * n);
        a *= smoothstep(1.0, 0.8, d) * vLife * vC.y * mix(1.7, 1.25, uNight) * smoothstep(0.02, 0.42, vH);
        vec3 mana = mix(vec3(0.10, 0.62, 0.88), vec3(0.42, 0.20, 0.90), clamp(vC.z + (n - 0.5) * 0.7, 0.0, 1.0));
        vec3 col = mix(uFogLight * 0.86, mana, mix(0.30, 0.72, uNight)) * mix(1.0, 0.75, uNight);
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  return effectMesh(geo, mat, 6);
}

export interface GlowMote {
  x: number; y: number; z: number; size: number;
  /** 0 = stehender Lichthof, sonst Aufstieg in Metern. */
  rise?: number; speed?: number; alpha?: number; color?: number;
}

/** Lichthöfe und aufsteigende Lichtteilchen, additiv. */
export function glowMesh(u: MystikUniforms, motes: GlowMote[], bounds: number): THREE.Mesh {
  const col = new THREE.Color();
  const geo = billboards(motes.length, (i, a, b, c) => {
    const m = motes[i];
    a.set([m.x, m.y, m.z, m.size], i * 4);
    b.set([hash01(i * 2.9 + 3), m.speed ?? 0.12, m.rise ?? 0, m.alpha ?? 0.5], i * 4);
    col.set(m.color ?? MANA_CYAN);
    c.set([col.r, col.g, col.b, hash01(i * 7.7 + 4) * 6.28], i * 4);
  }, bounds);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...u },
    vertexShader: /* glsl */ `
      attribute vec4 iA, iB, iC; uniform float uTime, uNight; varying vec2 vU; varying vec4 vC; varying float vMote;
      void main(){
        float mote = step(0.001, iB.z), f = fract(uTime * iB.y + iB.x);
        vec3 p = iA.xyz;
        p.y += iB.z * f;
        p.xz += mote * (0.10 + 0.30 * f) * vec2(sin(f * 7.0 + iC.w), cos(f * 5.6 + iC.w * 1.7));
        float life = mix(0.86 + 0.14 * sin(uTime * 0.85 + iC.w), smoothstep(0.0, 0.12, f) * (1.0 - smoothstep(0.6, 1.0, f)) * (0.65 + 0.35 * sin(uTime * 3.0 + iC.w * 9.0)), mote);
        vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0);
        float s = iA.w * length(modelMatrix[0].xyz);
        // Lichthof etwas vor den Kristall ziehen, damit er nicht hart angeschnitten wird
        mv.xyz *= 1.0 - (1.0 - mote) * min(0.5, s * 0.35 / max(0.001, -mv.z));
        mv.xy += position.xy * s;
        vU = uv * 2.0 - 1.0; vMote = mote;
        vC = vec4(iC.rgb, iB.w * life * mix(mix(0.16, 0.62, uNight), mix(0.8, 1.0, uNight), mote));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vU; varying vec4 vC; varying float vMote;
      #include <common>
      void main(){
        float d = length(vU);
        float halo = pow(max(0.0, 1.0 - d), 2.4), dot1 = exp(-d * d * 28.0) * 1.6 + pow(max(0.0, 1.0 - d), 3.0) * 0.55;
        vec3 c = mix(vC.rgb, vec3(1.0), vMote * exp(-d * d * 40.0) * 0.8) * mix(halo, dot1, vMote) * vC.a;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  return effectMesh(geo, mat, 7);
}
