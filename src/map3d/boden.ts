// Gemeinsame Bodenlösung der Gebäude: Höfe bekommen dieselbe Erde wie die Wege der Karte und wachsen am Rand ins Gras ein.
// Die Vertex-Farben der Gebäude bleiben als Zeichnung erhalten (heller Weg, Asche, Schatten am Mauerfuß), nur bezogen auf die Kartenerde.
import * as THREE from 'three';

/** Einfarbiger Ersatz, solange die echte Textur nicht geladen ist (Einzelansicht eines Gebäudes, Tests). */
function plain(r: number, g: number, b: number): THREE.Texture {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

/** Von allen Hofböden geteilt; `loadGrundAssets` setzt hier Erde und Kies der Karte ein. */
export const landUniforms = { uLandDirt: { value: plain(103, 87, 54) }, uLandSand: { value: plain(146, 111, 77) } };

/** Üblicher Erdton der Hof-Farben: Eine Fläche in diesem Ton sieht genau aus wie die Erde der Karte. */
export const SOIL_REF = 0xbd9a6a;

/**
 * Lässt ein Hof-Material mit der Landschaft verschmelzen. `ref` = Vertex-Farbe, die als normale Erde gilt
 * (heller = heller getreten, dunkler = Schatten). Das Vertex-Alpha ist die Dichte der Erde: 1 = kahl, dazwischen Grasflecken, 0 = Wiese.
 */
export function blendIntoLand<T extends THREE.MeshStandardMaterial>(mat: T, ref = SOIL_REF): T {
  const base = new THREE.Color(ref);
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, landUniforms);
    shader.uniforms.uSoilRef = { value: base };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vLand;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 landPos = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          landPos = instanceMatrix * landPos;
        #endif
        vLand = (modelMatrix * landPos).xz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vLand;
        uniform sampler2D uLandDirt;
        uniform sampler2D uLandSand;
        uniform vec3 uSoilRef;
        float landHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float landNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
          return mix(mix(landHash(i), landHash(i + vec2(1.0, 0.0)), u.x), mix(landHash(i + vec2(0.0, 1.0)), landHash(i + vec2(1.0, 1.0)), u.x), u.y);
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `// Mischung, Maßstab und Tönung wie bei den Erdwegen im Gelände (grund.ts)
        mat2 turn = mat2(0.8, -0.6, 0.6, 0.8);
        vec3 landD = mix(texture2D(uLandDirt, vLand * 0.095).rgb, texture2D(uLandDirt, turn * (vLand * 0.031)).rgb, 0.42) * vec3(0.98, 0.92, 0.84);
        vec3 landS = mix(texture2D(uLandSand, vLand * 0.11).rgb, texture2D(uLandSand, turn * (vLand * 0.034)).rgb, 0.42) * vec3(1.02, 0.98, 0.89);
        vec3 land = mix(landS * 0.88, landD * 0.8, 0.45) * vec3(1.0, 0.99, 0.88);
        vec3 drawn = clamp(vColor.rgb / uSoilRef, 0.0, 1.9);
        diffuseColor.rgb = land * drawn * (0.55 + 0.6 * diffuseColor.rgb) * 1.25;
        #ifdef USE_COLOR_ALPHA
          float tuftN = landNoise(vLand * 0.9) * 0.45 + landNoise(vLand * 2.7 + 7.3) * 0.33 + landNoise(vLand * 8.5 + 3.1) * 0.22;
          float bare = smoothstep(0.22, 0.78, tuftN) * 0.72;
          diffuseColor.a *= smoothstep(bare, bare + 0.28, vColor.a);
        #endif`,
      );
  };
  mat.customProgramCacheKey = () => 'land-soil';
  return mat;
}

// ── Löcher im Gelände ───────────────────────────────

/** So viele Gruben (Steinbruch, Lehmgrube, Brunnen …) kann die Karte gleichzeitig ins Gelände schneiden. */
export const MAX_HOLES = 12;
/** Je Loch Mitte (x, y = Welt-Z) und Radius (z) in Metern; Radius 0 = kein Loch. */
export const landHoles = { value: Array.from({ length: MAX_HOLES }, () => new THREE.Vector3()) };

/** Schneidet die Löcher aus einem Bodenmaterial; in `onBeforeCompile` aufrufen. */
export function cutLandHoles(shader: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }) {
  shader.uniforms.uLandHoles = landHoles;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vHoleAt;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHoleAt = (modelMatrix * vec4(transformed, 1.0)).xz;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\nvarying vec2 vHoleAt;\nuniform vec3 uLandHoles[${MAX_HOLES}];`)
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      for (int i = 0; i < ${MAX_HOLES}; i++) { vec2 q = vHoleAt - uLandHoles[i].xy; if (dot(q, q) < uLandHoles[i].z * uLandHoles[i].z) discard; }`);
}

/**
 * Loch für eine echte Grube: ein unsichtbarer Punkt im Gebäude, `radius` in Metern des Modells.
 * Das Modell muss das Loch rundum mit eigener, deckender Fläche schließen (Rand mindestens so weit wie der Radius).
 */
export function landHole(at: THREE.Vector3, radius: number): THREE.Object3D {
  const o = new THREE.Object3D();
  o.position.copy(at);
  o.userData.landHole = radius;
  return o;
}

/** Sammelt die Löcher aller Gebäude unter `root` ein; nach jedem Aufbau der Karte aufrufen. */
export function digLandHoles(root: THREE.Object3D) {
  const holes = landHoles.value, at = new THREE.Vector3(), size = new THREE.Vector3();
  let n = 0;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (o.userData.landHole === undefined || n >= MAX_HOLES) return;
    o.getWorldPosition(at);
    holes[n++].set(at.x, at.z, o.userData.landHole * o.getWorldScale(size).x);
  });
  for (; n < MAX_HOLES; n++) holes[n].set(0, 0, 0);
}
