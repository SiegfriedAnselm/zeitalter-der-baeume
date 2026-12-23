// Wiederverwendbare animierte Effekte für den Gebäude-Baukasten (Phase 6.6):
// - Flackerndes Feuer (Feuerstelle, Feuerschalen, Fackeln) – alle Feuer eines Gebäudes gemeinsam in EINEM InstancedMesh (`live()`)
// - Wehende Fahnen & Wappenbanner (Mastfahne & hängendes Banner) – alle Banner eines Gebäudes gemeinsam in EINEM animierten Mesh (`live()`)
// - Laufendes Turmuhrwerk (4 Zifferblätter + alle 8 3D-Zeiger gemeinsam in EINEM InstancedMesh, synchron zur Karten-Uhrzeit)
// Alle beweglichen Teile werden über `live()` vor `mergeStatic()` geschützt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { hash01, type BauKit } from './kit';

let fireHaloTex: THREE.CanvasTexture | null = null;
function getFireHaloTex(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (fireHaloTex) return fireHaloTex;
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255, 244, 185, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 168, 56, 0.80)');
  grad.addColorStop(0.62, 'rgba(255, 90, 16, 0.28)');
  grad.addColorStop(1, 'rgba(255, 58, 8, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  fireHaloTex = new THREE.CanvasTexture(c);
  fireHaloTex.colorSpace = THREE.SRGBColorSpace;
  return fireHaloTex;
}

/** Baut eine einzelne, aus mehreren Flammenzungen + Glutbasis verschmolzene 3D-Flammen-Geometrie (Einheitsradius 1, Höhe 1). */
function buildFlameClusterGeo(radius: number, height: number, seed: number, withEmberBase = true): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const specs: Array<[number, number, number, number, number, number]> = [
    // [ox, oz, r, h, tiltX, tiltZ]
    [0, 0, radius * 0.78, height * 1.0, 0.05, -0.04],
    [-radius * 0.42, radius * 0.18, radius * 0.52, height * 0.72, -0.14, 0.12],
    [radius * 0.38, -radius * 0.22, radius * 0.48, height * 0.68, 0.12, -0.15],
    [radius * 0.14, radius * 0.34, radius * 0.42, height * 0.56, -0.10, -0.08],
  ];
  const outerCol = new THREE.Color(0xff520d);
  const midCol = new THREE.Color(0xffa424);
  const coreCol = new THREE.Color(0xfff1a8);

  specs.forEach(([ox, oz, r, h, tx, tz], idx) => {
    const g = new THREE.ConeGeometry(r, h, 5, 1).toNonIndexed();
    g.translate(0, h * 0.5, 0);
    g.rotateX(tx);
    g.rotateZ(tz);
    g.rotateY(seed * 1.3 + idx * 1.1);
    g.translate(ox, 0, oz);
    const pos = g.getAttribute('position');
    const col = new Float32Array(pos.count * 3);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const yFrac = THREE.MathUtils.clamp(pos.getY(i) / Math.max(0.01, h), 0, 1);
      if (idx === 0 && yFrac < 0.45) tmp.lerpColors(coreCol, midCol, yFrac / 0.45);
      else tmp.lerpColors(midCol, outerCol, yFrac);
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g);
  });

  if (withEmberBase) {
    // Glühende Kohlenscheibe direkt in der Flammengeometrie (spart ein eigenes statisches forgeGlow-Mesh in Feuerschalen!)
    const ember = new THREE.CylinderGeometry(radius * 1.12, radius * 0.90, height * 0.12, 8).toNonIndexed();
    ember.translate(0, -height * 0.04, 0);
    const pos = ember.getAttribute('position');
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const rr = Math.hypot(pos.getX(i), pos.getZ(i)) / Math.max(0.01, radius * 1.12);
      const c = outerCol.clone().lerp(coreCol, THREE.MathUtils.clamp(1 - rr * 0.75, 0, 1));
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    ember.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(ember);
  }

  const merged = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  return merged;
}

export interface FlickerFireOpts {
  x: number;
  y: number;
  z: number;
  radius?: number;
  height?: number;
  seed?: number;
  /** Optionales lokales Punktlicht (sparsam verwenden, höchstens 1 je Gebäude). */
  light?: boolean;
  lightRange?: number;
  /** Optional abweichende Position für das Punktlicht (z. B. mittig zwischen 2 Feuerschalen für symmetrisches Nachtlicht). */
  lightPos?: [number, number, number];
  /** Halo-Sprite für weichen Nacht-Feuerschein (Standard false bei Bündelung; optional true für Hauptfeuerstelle). */
  halo?: boolean;
}

/**
 * Bündelt 1..n flackernde 3D-Feuer (Lagerfeuer / Feuerschalen) eines Gebäudes in EINEM einzigen `InstancedMesh` (`live()`):
 * - Nur 1 Zeichenaufruf für beliebig viele Feuer am selben Gebäude (mit individueller Phase, Größe & Bewegung).
 * - Optional ein gemeinsames warmes Nacht-Punktlicht + optionaler Glühschein.
 */
export function addFlickeringFires(
  parent: THREE.Object3D,
  daylight: DaylightState,
  anims: Anim[],
  list: FlickerFireOpts[],
): THREE.Group {
  const g = new THREE.Group();
  live(g);
  parent.add(g);
  if (!list.length) return g;

  const glow = daylight.nightGlow;
  const baseEm = 1.85 + glow * 2.4;
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.35,
    metalness: 0.0,
    emissive: new THREE.Color(0xff8c20),
    emissiveIntensity: baseEm,
  });

  const unitGeo = buildFlameClusterGeo(1, 1, 1, true);
  const inst = new THREE.InstancedMesh(unitGeo, flameMat, list.length);
  inst.castShadow = false;
  inst.receiveShadow = false;
  inst.frustumCulled = false;
  g.add(inst);

  const halos: Array<{ sprite: THREE.Sprite; base: number; phase: number }> = [];
  const tex = glow > 0.12 ? getFireHaloTex() : null;
  let pt: THREE.PointLight | null = null;
  let baseLight = 0;

  const items = list.map((opts, idx) => {
    const r = opts.radius ?? 0.34;
    const h = opts.height ?? 0.72;
    const seed = opts.seed ?? idx + 1;
    const phase = seed * 2.37;

    if (tex && opts.halo === true) {
      const baseHalo = r * 3.1 * (0.72 + glow * 0.85);
      const hMat = new THREE.SpriteMaterial({
        map: tex,
        color: 0xff8524,
        transparent: true,
        opacity: 0.18 + glow * 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(hMat);
      sp.position.set(opts.x, opts.y + h * 0.45, opts.z);
      sp.scale.set(baseHalo, baseHalo * 0.92, 1);
      g.add(sp);
      halos.push({ sprite: sp, base: baseHalo, phase });
    }

    if (opts.light && !pt) {
      baseLight = 0.8 + glow * 8.2;
      pt = new THREE.PointLight(0xff8428, baseLight, opts.lightRange ?? 8.2, 1.6);
      if (opts.lightPos) pt.position.set(opts.lightPos[0], opts.lightPos[1], opts.lightPos[2]);
      else pt.position.set(opts.x, opts.y + h * 0.72 + 0.18, opts.z);
      g.add(pt);
    }

    return { x: opts.x, y: opts.y, z: opts.z, r, h, phase };
  });

  const m4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);

  const update = (t: number) => {
    let fSum = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const ph = it.phase;
      const f = 0.86 + Math.sin(t * 7.8 + ph) * 0.11 + Math.sin(t * 14.3 + ph * 1.7) * 0.07;
      fSum += f;
      pos.set(it.x, it.y, it.z);
      quat.setFromAxisAngle(yAxis, ph + Math.sin(t * 3.2 + ph) * 0.14);
      scl.set(
        it.r * (0.94 + Math.sin(t * 9.5 + ph) * 0.08),
        it.h * (0.84 + Math.sin(t * 11.4 + ph) * 0.20 + Math.cos(t * 16.1 + ph) * 0.08),
        it.r * (0.94 + Math.cos(t * 8.7 + ph) * 0.08),
      );
      m4.compose(pos, quat, scl);
      inst.setMatrixAt(i, m4);
    }
    inst.instanceMatrix.needsUpdate = true;
    const fAvg = fSum / items.length;
    flameMat.emissiveIntensity = baseEm * fAvg;
    for (const h of halos) {
      const f = 0.86 + Math.sin(t * 7.8 + h.phase) * 0.11;
      const hs = h.base * (0.93 + f * 0.09);
      h.sprite.scale.set(hs, hs * 0.92, 1);
    }
    if (pt) pt.intensity = baseLight * fAvg;
  };

  update(0);
  anims.push(update);
  return g;
}

/** Einzelnes flackerndes 3D-Feuer (Komfort-Wrapper für `addFlickeringFires`). */
export function addFlickeringFire(
  parent: THREE.Object3D,
  daylight: DaylightState,
  anims: Anim[],
  opts: FlickerFireOpts,
): THREE.Group {
  return addFlickeringFires(parent, daylight, anims, [opts]);
}

export interface WavingBannerOpts {
  x: number;
  y: number;
  z: number;
  ry?: number;
  /** Breite der Stoffbahn (bei 'flag' = Länge in Windrichtung, bei 'hanging' = Breite). */
  w: number;
  /** Höhe der Stoffbahn. */
  h: number;
  /** 'flag' = horizontale Mastfahne ab x=0; 'hanging' = senkrechtes Wappenbanner ab y=0 nach unten. */
  mode?: 'flag' | 'hanging';
  /** Hauptfarbe (Standard warmes Wappenrot). */
  color?: number;
  /** Goldener Saum / Wappen-Streifen per Vertex-Farbe (Standard true). */
  goldTrim?: boolean;
  /** Schwalbenschwanz- oder Wimpel-Spitze (Standard true). */
  swallowtail?: boolean;
  seed?: number;
}

/** Hilfsfunktion: erzeugt eine segmentierte, im Raum platzierte Banner-Geometrie mit Animations-Gewichten & Phase. */
function createBannerPart(opts: WavingBannerOpts): {
  geo: THREE.BufferGeometry;
  weight: Float32Array;
  amp: Float32Array;
  freq: Float32Array;
  phase: Float32Array;
  nx: Float32Array;
  nz: Float32Array;
} {
  const mode = opts.mode ?? 'flag';
  const segX = mode === 'flag' ? 6 : 4;
  const segY = mode === 'flag' ? 4 : 6;
  const geo = new THREE.PlaneGeometry(opts.w, opts.h, segX, segY).toNonIndexed();

  if (mode === 'flag') {
    geo.translate(opts.w * 0.5, 0, 0);
  } else {
    geo.translate(0, -opts.h * 0.5, 0);
  }

  const pos = geo.getAttribute('position');
  const weight = new Float32Array(pos.count);
  const ampArr = new Float32Array(pos.count);
  const freqArr = new Float32Array(pos.count);
  const phaseArr = new Float32Array(pos.count);
  const nxArr = new Float32Array(pos.count);
  const nzArr = new Float32Array(pos.count);
  const col = new Float32Array(pos.count * 3);
  const mainCol = new THREE.Color(opts.color ?? 0xb22c24);
  const goldCol = new THREE.Color(0xf4cb58);
  const shadeCol = new THREE.Color();

  const ry = opts.ry ?? 0;
  const waveNx = Math.sin(ry);
  const waveNz = Math.cos(ry);
  const amp = mode === 'flag' ? Math.min(0.24, opts.w * 0.16) : Math.min(0.11, opts.h * 0.065);
  const freq = mode === 'flag' ? 3.1 : 2.1;
  const seed = opts.seed ?? 1;

  for (let i = 0; i < pos.count; i++) {
    let vx = pos.getX(i);
    let vy = pos.getY(i);
    if (mode === 'flag') {
      const u = THREE.MathUtils.clamp(vx / Math.max(0.01, opts.w), 0, 1);
      const v = vy / Math.max(0.01, opts.h * 0.5);
      if (opts.swallowtail !== false && u > 0.72) {
        const cut = (1 - Math.abs(v)) * (u - 0.72) * opts.w * 0.55;
        vx -= cut;
        pos.setX(i, vx);
      }
      weight[i] = Math.pow(u, 1.25);
      const isTrim = opts.goldTrim !== false && (Math.abs(v) > 0.72 || (u > 0.24 && u < 0.54 && Math.abs(v) < 0.36));
      shadeCol.copy(isTrim ? goldCol : mainCol).multiplyScalar(0.88 + (1 - u) * 0.12);
    } else {
      const u = THREE.MathUtils.clamp(-vy / Math.max(0.01, opts.h), 0, 1);
      const xFrac = vx / Math.max(0.01, opts.w * 0.5);
      if (opts.swallowtail !== false && u > 0.76) {
        vy += Math.abs(xFrac) * (u - 0.76) * opts.h * 0.85;
        pos.setY(i, vy);
      }
      weight[i] = Math.pow(u, 1.35);
      const isTrim = opts.goldTrim !== false && (Math.abs(xFrac) > 0.72 || (u > 0.28 && u < 0.56 && Math.abs(xFrac) < 0.36));
      shadeCol.copy(isTrim ? goldCol : mainCol).multiplyScalar(0.86 + (1 - u) * 0.14);
    }
    ampArr[i] = amp;
    freqArr[i] = freq;
    phaseArr[i] = seed * 1.9;
    nxArr[i] = waveNx;
    nzArr[i] = waveNz;
    col[i * 3] = shadeCol.r;
    col[i * 3 + 1] = shadeCol.g;
    col[i * 3 + 2] = shadeCol.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (ry) geo.rotateY(ry);
  geo.translate(opts.x, opts.y, opts.z);
  geo.computeVertexNormals();
  return { geo, weight, amp: ampArr, freq: freqArr, phase: phaseArr, nx: nxArr, nz: nzArr };
}

/**
 * Mehrere wehende Fahnen & Wappenbanner eines Gebäudes gemeinsam in EINEM einzigen animierten Mesh (`live()`):
 * Minimiert Zeichenaufrufe bei vollelastischem Windwellengang je Fahne (eigene Phase, Amplitude & Richtung).
 */
export function addWavingBanners(
  parent: THREE.Object3D,
  kit: BauKit,
  anims: Anim[],
  list: WavingBannerOpts[],
): THREE.Mesh | null {
  if (!list.length) return null;
  const parts = list.map(createBannerPart);
  const merged = mergeGeometries(parts.map((p) => p.geo), false);
  for (const p of parts) p.geo.dispose();
  if (!merged) return null;

  const pos = merged.getAttribute('position');
  const count = pos.count;
  const baseX = new Float32Array(count);
  const baseZ = new Float32Array(count);
  const weight = new Float32Array(count);
  const amp = new Float32Array(count);
  const freq = new Float32Array(count);
  const phase = new Float32Array(count);
  const nx = new Float32Array(count);
  const nz = new Float32Array(count);

  let off = 0;
  for (const p of parts) {
    weight.set(p.weight, off);
    amp.set(p.amp, off);
    freq.set(p.freq, off);
    phase.set(p.phase, off);
    nx.set(p.nx, off);
    nz.set(p.nz, off);
    off += p.weight.length;
  }
  for (let i = 0; i < count; i++) {
    baseX[i] = pos.getX(i);
    baseZ[i] = pos.getZ(i);
  }

  const mesh = new THREE.Mesh(merged, kit.mats.bannerRed);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  live(mesh);
  parent.add(mesh);

  anims.push((t) => {
    const p = merged.getAttribute('position');
    for (let i = 0; i < count; i++) {
      const w = weight[i];
      if (w <= 0.001) continue;
      const a = amp[i];
      const f = freq[i];
      const ph = phase[i];
      const wave =
        Math.sin(t * f - w * 4.4 + ph) * a * w +
        Math.sin(t * (f * 1.7) - w * 7.2 + ph * 0.53) * (a * 0.28) * w;
      p.setX(i, baseX[i] + nx[i] * wave);
      p.setZ(i, baseZ[i] + nz[i] * wave);
    }
    p.needsUpdate = true;
  });

  return mesh;
}

/**
 * Wehende Fahne oder hängendes Wappenbanner als einzelnes animiertes Mesh (`live()`):
 * Verformt die segmentierte Stoffbahn sanft im Wind (Vertex-Welle ohne Speicher-Allokation).
 */
export function addWavingBanner(
  parent: THREE.Object3D,
  kit: BauKit,
  anims: Anim[],
  opts: WavingBannerOpts,
): THREE.Mesh {
  return addWavingBanners(parent, kit, anims, [opts])!;
}

export interface ClockFaceSpec {
  x: number;
  y: number;
  z: number;
  /** Blickrichtung des Zifferblatts (0 = +Z, PI/2 = +X, PI = -Z, -PI/2 = -X). */
  ry: number;
  radius: number;
}

/**
 * Montiert 1–4 Renaissance-Turmuhr-Zifferblätter samt laufenden 3D-Stunden- & Minutenzeigern:
 * - Zifferblätter & Goldrahmen sind statisch (werden mit `mergeStatic` verschmolzen)
 * - Alle Stunden- UND Minutenzeiger aller Seiten liegen gemeinsam in EINEM `InstancedMesh`
 *   → nur 1 Zeichenaufruf für das gesamte laufende Uhrwerk!
 * - Synchronisiert mit der Karten-Uhrzeit (`daylight.hour`) + sanftem Echtzeit-Lauf.
 */
export function addClockTowerHands(
  parent: THREE.Object3D,
  kit: BauKit,
  daylight: DaylightState,
  anims: Anim[],
  faces: ClockFaceSpec[],
): void {
  if (!faces.length) return;

  // 1. Statische Zifferblätter, Goldringe & Mittelknöpfe (verschmelzen über mergeStatic!)
  for (const f of faces) {
    const fg = new THREE.Group();
    fg.position.set(f.x, f.y, f.z);
    fg.rotation.y = f.ry;
    parent.add(fg);

    // Profilierter steinerner Außenrahmen + goldener Innenring
    const stoneRing = new THREE.TorusGeometry(f.radius * 1.07, f.radius * 0.11, 7, 20);
    kit.place(fg, stoneRing, 'limestoneTrim', { z: 0.03, baseDark: 0.88 });
    const goldRing = new THREE.TorusGeometry(f.radius * 0.98, f.radius * 0.045, 6, 20);
    kit.place(fg, goldRing, 'gold', { z: 0.055, baseDark: 0.94 });

    // Zifferblatt-Scheibe mit römischen Ziffern (leuchtet nachts sanft!)
    const dial = new THREE.CircleGeometry(f.radius * 0.97, 20);
    kit.place(fg, dial, 'clockFace', { z: 0.04, shadow: false, baseDark: 0.96, topDark: 1.0 });

    // Goldene Zeiger-Nabe (castShadow=true wie die übrigen Goldteile → kein Merge-Split)
    const cap = new THREE.CylinderGeometry(f.radius * 0.09, f.radius * 0.11, 0.08, 10);
    cap.rotateX(Math.PI / 2);
    kit.place(fg, cap, 'gold', { z: 0.085 });
  }

  // 2. Alle Stunden- & Minutenzeiger gemeinsam in EINEM `InstancedMesh` (count = faces.length * 2 → nur 1 Draw Call!)
  const handGeo = new THREE.BoxGeometry(1, 1, 1);
  // Drehpunkt nahe Zeigerfuß (11 % Gegengewicht nach hinten, 89 % Spitze nach vorn)
  handGeo.translate(0, 0.39, 0);

  const handMat = kit.mats.iron.clone();
  handMat.vertexColors = false;
  handMat.color.setHex(0x1f1a14);
  handMat.metalness = 0.75;
  handMat.roughness = 0.28;

  const handsInst = new THREE.InstancedMesh(handGeo, handMat, faces.length * 2);
  handsInst.castShadow = false;
  handsInst.frustumCulled = false;
  live(handsInst);
  parent.add(handsInst);

  const m4 = new THREE.Matrix4();
  const qFace = new THREE.Quaternion();
  const qHand = new THREE.Quaternion();
  const qFinal = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const yAxis = new THREE.Vector3(0, 1, 0);

  const updateHands = (elapsedSec: number) => {
    // Echte Karten-Uhrzeit + sichtbare sanfte Bewegung (1/2 Minute pro Sekunde → live klar ablesbar,
    // bei 12:00 / 23:00 zum Start leichter Versatz von +8 min damit beide Zeiger getrennt erkennbar sind)
    const hoursNow = daylight.hour + (8 + elapsedSec * 0.5) / 60;
    const hAngle = -((hoursNow % 12) / 12) * Math.PI * 2;
    const mAngle = -((hoursNow % 1) * Math.PI * 2);

    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      const nx = Math.sin(f.ry);
      const nz = Math.cos(f.ry);
      qFace.setFromAxisAngle(yAxis, f.ry);

      // Stundenzeiger (Instanz i)
      pos.set(f.x + nx * 0.075, f.y, f.z + nz * 0.075);
      qHand.setFromAxisAngle(zAxis, hAngle);
      qFinal.copy(qFace).multiply(qHand);
      scl.set(f.radius * 0.115, f.radius * 0.58, 0.028);
      m4.compose(pos, qFinal, scl);
      handsInst.setMatrixAt(i, m4);

      // Minutenzeiger (Instanz faces.length + i, etwas weiter vorn gegen Z-Fighting)
      pos.set(f.x + nx * 0.098, f.y, f.z + nz * 0.098);
      qHand.setFromAxisAngle(zAxis, mAngle);
      qFinal.copy(qFace).multiply(qHand);
      scl.set(f.radius * 0.078, f.radius * 0.80, 0.024);
      m4.compose(pos, qFinal, scl);
      handsInst.setMatrixAt(faces.length + i, m4);
    }
    handsInst.instanceMatrix.needsUpdate = true;
  };

  updateHands(0);
  anims.push((t) => updateHands(t));
}

export interface StainedGlassLightSpec {
  x: number;
  y: number;
  z: number;
  color?: number;
  intensity?: number;
  range?: number;
}

/**
 * Buntglas-Nachtlicht für gotische Sakralbauten (Kathedrale, Kloster, Sanktum):
 * - Bei Tag inaktiv (0 Kosten).
 * - Bei Nacht (`daylight.nightGlow > 0.12`): warme, ruhige Innenlicht-Quellen werfen farbigen/goldenen
 *   Lichtschein auf Strebewerk, Maßwerk & Fassaden, und das Buntglas atmet sanft wie Kerzenschein.
 * - Verursacht 0 zusätzliche Mesh-Drawcalls (nur Punktlichter + Material-Pulse, geschützt über `live()`).
 */
export function addStainedGlassNightLight(
  parent: THREE.Object3D,
  kit: BauKit,
  daylight: DaylightState,
  anims: Anim[],
  opts: {
    lights: StainedGlassLightSpec[];
    pulseMats?: Array<'stainedGlass' | 'stainedRose'>;
    seed?: number;
  },
): THREE.Group | null {
  const glow = daylight.nightGlow;
  if (glow <= 0.12) return null;

  const g = new THREE.Group();
  live(g);
  parent.add(g);

  const pts: Array<{ light: THREE.PointLight; base: number; phase: number }> = [];
  const seed = opts.seed ?? 1;
  opts.lights.forEach((spec, idx) => {
    const base = (spec.intensity ?? 4.2) * glow;
    const pt = new THREE.PointLight(spec.color ?? 0xffb866, base, spec.range ?? 14, 1.5);
    pt.position.set(spec.x, spec.y, spec.z);
    g.add(pt);
    pts.push({ light: pt, base, phase: seed * 1.7 + idx * 2.1 });
  });

  const pulseTargets = (opts.pulseMats ?? ['stainedGlass', 'stainedRose']).map((k) => ({
    mat: kit.mats[k],
    base: kit.mats[k].emissiveIntensity,
  }));

  anims.push((t) => {
    // Ruhiges, feierliches Kirchenkerzen-Atmen (sehr sanfte Amplitude ±6 %)
    const breath = 0.94 + Math.sin(t * 1.35 + seed) * 0.04 + Math.sin(t * 2.85 + seed * 1.9) * 0.02;
    for (const p of pts) {
      const local = 0.93 + Math.sin(t * 1.55 + p.phase) * 0.05 + Math.cos(t * 3.1 + p.phase) * 0.02;
      p.light.intensity = p.base * local;
    }
    for (const pm of pulseTargets) {
      pm.mat.emissiveIntensity = pm.base * breath;
    }
  });

  return g;
}

export interface SwingingBellSpec {
  x: number;
  y: number;
  z: number;
  /** Blickrichtung der Schallarkade (0 = +Z, PI/2 = +X, PI = -Z, -PI/2 = -X); Glocke schwingt quer zur Öffnung. */
  ry?: number;
  scale?: number;
  phase?: number;
  /** Schwingfrequenz in rad/s (Standard ~3.6). */
  freq?: number;
  /** Maximaler Ausschlag in Radiant (Standard ~0.50 ≈ 29°). */
  maxSwing?: number;
}

/**
 * Schwingende Kirchenglocken in den Schallarkaden (Kathedrale, Kloster, Sanktum):
 * - Alle Glocken eines Gebäudes teilen sich EIN `InstancedMesh` (`live()` → nur 1 Zeichenaufruf).
 * - Periodisches Läuten „ab und zu“ (ca. 7,5 s aktives Geläut mit weichem An- und Ausschwingen,
 *   danach ca. 10,5 s Ruhepause; startet beim Öffnen der Karte mitten in einer Läutphase).
 */
export function addSwingingBells(
  parent: THREE.Object3D,
  kit: BauKit,
  anims: Anim[],
  bells: SwingingBellSpec[],
): THREE.InstancedMesh | null {
  if (!bells.length) return null;

  const geo = kit.churchBellGeo(0.28, 0.56, 7);
  const mat = kit.mats.bronze.clone();
  mat.vertexColors = true;
  mat.color.setHex(0xffffff);
  mat.metalness = 0.68;
  mat.roughness = 0.36;

  const inst = new THREE.InstancedMesh(geo, mat, bells.length);
  inst.castShadow = false;
  inst.receiveShadow = true;
  inst.frustumCulled = false;
  live(inst);
  parent.add(inst);

  const m4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const qYaw = new THREE.Quaternion();
  const qSwing = new THREE.Quaternion();
  const qFinal = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const xAxis = new THREE.Vector3(1, 0, 0);

  const CYCLE = 18.0;
  const RING_DUR = 7.6;

  const update = (t: number) => {
    // Versatz +2,4 s, damit beim Öffnen/Foto ein kurzes natürliches Geläut läuft und danach ab und zu wiederkehrt
    const cyc = (t + 2.4) % CYCLE;
    const env = cyc < RING_DUR ? Math.pow(Math.sin((cyc / RING_DUR) * Math.PI), 0.72) : 0;

    for (let i = 0; i < bells.length; i++) {
      const b = bells[i];
      const ry = b.ry ?? 0;
      const sc = b.scale ?? 1.0;
      const ph = b.phase ?? i * 1.15;
      const freq = b.freq ?? (3.55 + (i % 3) * 0.22);
      const maxA = b.maxSwing ?? 0.48;
      // Sanftes Ausschwingen nach dem Geläut + feines Pendeln im Wind
      const swing = Math.sin(t * freq + ph) * maxA * env;

      pos.set(b.x, b.y, b.z);
      qYaw.setFromAxisAngle(yAxis, ry);
      qSwing.setFromAxisAngle(xAxis, swing);
      qFinal.copy(qYaw).multiply(qSwing);
      scl.setScalar(sc);
      m4.compose(pos, qFinal, scl);
      inst.setMatrixAt(i, m4);
    }
    inst.instanceMatrix.needsUpdate = true;
  };

  update(0);
  anims.push(update);
  return inst;
}
/** Kompakte stilisierte Tauben-Geometrie (16 Dreiecke, weiß-graue Vertex-Farben, Flugrichtung +Z). */
function buildDoveGeo(): THREE.BufferGeometry {
  // Schlanker Körper + Schwanz + zwei leicht angehobene Gleitflügel (als sauberes Dreiecks-Mesh)
  const verts = new Float32Array([
    // Körper-Rücken (links & rechts)
    0, 0.05, 0.22,   -0.06, 0.01, -0.05,  0, 0.04, -0.22,
    0, 0.05, 0.22,    0, 0.04, -0.22,     0.06, 0.01, -0.05,
    // Körper-Unterseite
    0, 0.05, 0.22,    0.06, 0.01, -0.05,  0, -0.03, -0.04,
    0, 0.05, 0.22,    0, -0.03, -0.04,   -0.06, 0.01, -0.05,
    // Schwanzfächer (oben & unten)
    -0.06, 0.01, -0.05, -0.10, 0.02, -0.26, 0.10, 0.02, -0.26,
    -0.06, 0.01, -0.05,  0.10, 0.02, -0.26, 0.06, 0.01, -0.05,
    // Linker Flügel (Oberseite & Unterseite)
    -0.04, 0.03, 0.10,  -0.38, 0.11, -0.04, -0.05, 0.02, -0.08,
    -0.04, 0.03, 0.10,  -0.05, 0.02, -0.08, -0.38, 0.11, -0.04,
    // Rechter Flügel (Oberseite & Unterseite)
    0.04, 0.03, 0.10,   0.05, 0.02, -0.08,  0.38, 0.11, -0.04,
    0.04, 0.03, 0.10,   0.38, 0.11, -0.04,  0.05, 0.02, -0.08,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  const count = verts.length / 3;
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const absX = Math.abs(verts[i * 3]);
    const v = absX > 0.24 ? 0.78 : 0.96; // helles Taubenweiß mit etwas dunkleren Flügelspitzen
    col[i * 3] = v;
    col[i * 3 + 1] = v * 0.98;
    col[i * 3 + 2] = v * 0.95;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

export interface CirclingDovesOpts {
  centerX?: number;
  centerY: number;
  centerZ?: number;
  radiusX?: number;
  radiusZ?: number;
  count?: number;
  seed?: number;
}

/**
 * Kreisende Tauben über gotischen Türmen & Plätzen (Kathedrale, Kloster, Rathaus):
 * - Bei Nacht automatisch inaktiv (Tauben schlafen nachts → 0 Kosten bei Nacht).
 * - Alle Tauben in EINEM `InstancedMesh` (`live()` → nur 1 Zeichenaufruf, ~10 Dreiecke je Taube).
 */
export function addCirclingDoves(
  parent: THREE.Object3D,
  daylight: DaylightState,
  anims: Anim[],
  opts: CirclingDovesOpts,
): THREE.InstancedMesh | null {
  if (daylight.nightGlow > 0.35) return null;

  const count = Math.max(1, Math.min(12, opts.count ?? 7));
  const cx = opts.centerX ?? 0;
  const cy = opts.centerY;
  const cz = opts.centerZ ?? 0;
  const rx = opts.radiusX ?? 7.5;
  const rz = opts.radiusZ ?? 9.5;
  const seed = opts.seed ?? 1;

  const geo = buildDoveGeo();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.0,
  });

  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.castShadow = false;
  inst.receiveShadow = false;
  inst.frustumCulled = false;
  live(inst);
  parent.add(inst);

  const birds = Array.from({ length: count }, (_, i) => {
    const f = i / count;
    return {
      phase: f * Math.PI * 2 + seed * 0.73,
      speed: 0.34 + (i % 3) * 0.05,
      rx: rx * (0.74 + ((i * 37) % 10) * 0.036),
      rz: rz * (0.76 + ((i * 53) % 10) * 0.034),
      yOff: ((i % 4) - 1.5) * 1.35,
      yAmp: 0.45 + (i % 3) * 0.22,
      flapFreq: 6.8 + (i % 4) * 0.9,
      scale: 0.85 + (i % 3) * 0.14,
    };
  });

  const m4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const qYaw = new THREE.Quaternion();
  const qBank = new THREE.Quaternion();
  const qFinal = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const zAxis = new THREE.Vector3(0, 0, 1);

  const update = (t: number) => {
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const ang = t * b.speed + b.phase;
      const x = cx + Math.cos(ang) * b.rx;
      const z = cz + Math.sin(ang) * b.rz;
      const y = cy + b.yOff + Math.sin(ang * 2.0 + b.phase) * b.yAmp;

      // Tangente der Ellipse → echte Flugrichtung
      const dx = -Math.sin(ang) * b.rx;
      const dz = Math.cos(ang) * b.rz;
      const yaw = Math.atan2(dx, dz);

      // Kurvenneigung + Wechsel zwischen kurzen Flügelschlägen und ruhigem Gleiten
      const glide = Math.sin(t * 0.85 + b.phase) > 0.15 ? 0.18 : 1.0;
      const flapY = 0.55 + Math.sin(t * b.flapFreq + b.phase) * 0.65 * glide;

      pos.set(x, y, z);
      qYaw.setFromAxisAngle(yAxis, yaw);
      qBank.setFromAxisAngle(zAxis, -0.26);
      qFinal.copy(qYaw).multiply(qBank);
      scl.set(b.scale, b.scale * Math.max(0.25, flapY), b.scale);
      m4.compose(pos, qFinal, scl);
      inst.setMatrixAt(i, m4);
    }
    inst.instanceMatrix.needsUpdate = true;
  };

  update(0);
  anims.push(update);
  return inst;
}
export interface RisingSmokeOpts {
  x: number;
  y: number;
  z: number;
  /** Aufstiegshöhe in Modell-Metern (Standard 2.2). */
  height?: number;
  /** Basis-Radius der Rauchwölkchen (Standard 0.22). */
  radius?: number;
  /** Anzahl der Rauchwölkchen im InstancedMesh (Standard 8). */
  count?: number;
  /** Deckkraft am Tag (Standard 0.24; für dünnen Hüttenrauch z. B. 0.16). */
  opacity?: number;
  /** Leichte Winddrift in X/Z (Standard 0.38). */
  drift?: number;
  /** Aufstiegsgeschwindigkeit (Standard 0.42). */
  speed?: number;
  seed?: number;
}

let smokePuffTex: THREE.CanvasTexture | null = null;
function getSmokePuffTex(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (smokePuffTex) return smokePuffTex;
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);
  // Mehrere leicht versetzte weiche Radial-Wölkchen für organischen, nicht-kugeligen Rauch
  const puffs = [
    [0.50, 0.50, 0.44, 0.55],
    [0.38, 0.46, 0.32, 0.36],
    [0.62, 0.54, 0.30, 0.34],
    [0.48, 0.38, 0.28, 0.28],
  ];
  for (const [ux, uy, ur, a] of puffs) {
    const g = ctx.createRadialGradient(ux * s, uy * s, 1, ux * s, uy * s, ur * s);
    g.addColorStop(0, `rgba(235, 234, 230, ${a})`);
    g.addColorStop(0.55, `rgba(215, 214, 210, ${a * 0.42})`);
    g.addColorStop(1, 'rgba(200, 200, 198, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }
  smokePuffTex = new THREE.CanvasTexture(c);
  smokePuffTex.colorSpace = THREE.SRGBColorSpace;
  return smokePuffTex;
}

/** Kreuz-Quad für weiche 3D-Rauchwölkchen aus jedem Blickwinkel (nur 4 Dreiecke je Instanz!). */
function buildCrossPuffGeo(): THREE.BufferGeometry {
  const p1 = new THREE.PlaneGeometry(2, 2);
  const p2 = new THREE.PlaneGeometry(2, 2);
  p2.rotateY(Math.PI / 2);
  const p3 = new THREE.PlaneGeometry(2, 2);
  p3.rotateX(Math.PI / 2);
  const merged = mergeGeometries([p1, p2, p3], false)!;
  p1.dispose();
  p2.dispose();
  p3.dispose();
  return merged;
}

/**
 * Aufsteigender, sanft verwehender Rauch (Lagerfeuer, Rauchloch, Öfen):
 * - Alle Rauchwölkchen eines Gebäudes in EINEM `InstancedMesh` (`live()` → 1 Zeichenaufruf, ~48 Dreiecke).
 * - Weiche prozedurale Rauch-Alpha-Textur ohne eckige Polygon-Kanten; rein beweglicher Effekt.
 */
export function addRisingSmoke(
  parent: THREE.Object3D,
  daylight: DaylightState,
  anims: Anim[],
  opts: RisingSmokeOpts,
): THREE.InstancedMesh {
  const count = Math.max(4, Math.min(14, opts.count ?? 8));
  const h = opts.height ?? 2.2;
  const r = opts.radius ?? 0.22;
  const drift = opts.drift ?? 0.38;
  const speed = opts.speed ?? 0.42;
  const seed = opts.seed ?? 1;
  const baseOp = opts.opacity ?? 0.32;

  const geo = buildCrossPuffGeo();
  const mat = new THREE.MeshBasicMaterial({
    map: getSmokePuffTex(),
    color: daylight.nightGlow > 0.25 ? 0x8a909e : 0xe4e2dc,
    transparent: true,
    opacity: baseOp * (1 - daylight.nightGlow * 0.45),
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.castShadow = false;
  inst.receiveShadow = false;
  inst.frustumCulled = false;
  live(inst);
  parent.add(inst);

  const m4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const eul = new THREE.Euler();

  const update = (t: number) => {
    for (let i = 0; i < count; i++) {
      const f = ((t * speed + i / count + seed * 0.17) % 1 + 1) % 1;
      // Weiches Ein- und Ausblenden der Größe: unten schmal, Mitte fein bauschig, oben verweht
      const env = Math.sin(f * Math.PI);
      const sc = r * (0.48 + f * 1.65) * Math.pow(env, 0.62);
      const swayX = Math.sin(f * 5.2 + seed * 2.1 + i * 1.3) * r * 0.65 + f * f * drift;
      const swayZ = Math.cos(f * 4.4 + seed * 1.7 + i * 1.9) * r * 0.55 - f * f * drift * 0.45;
      pos.set(opts.x + swayX, opts.y + f * h, opts.z + swayZ);
      eul.set(0, f * 1.8 + seed + i * 0.9, 0);
      quat.setFromEuler(eul);
      scl.set(sc, sc * 1.12, sc);
      m4.compose(pos, quat, scl);
      inst.setMatrixAt(i, m4);
    }
    inst.instanceMatrix.needsUpdate = true;
  };

  update(0);
  anims.push(update);
  return inst;
}
export interface FireSparksOpts {
  x: number;
  y: number;
  z: number;
  radius?: number;
  height?: number;
  count?: number;
  seed?: number;
  /** Größe der Funken (Standard 1 = 3 cm). */
  size?: number;
}

/**
 * Aufsteigende glühende Funken über Lagerfeuern & Schmieden:
 * - Alle Funken in EINEM `InstancedMesh` (`live()` → 1 Zeichenaufruf, ~80 Dreiecke).
 */
export function addFireSparks(
  parent: THREE.Object3D,
  daylight: DaylightState,
  anims: Anim[],
  opts: FireSparksOpts,
): THREE.InstancedMesh {
  const count = Math.max(4, Math.min(16, opts.count ?? 10));
  const r = opts.radius ?? 0.36;
  const h = opts.height ?? 1.85;
  const seed = opts.seed ?? 1;

  const geo = new THREE.OctahedronGeometry(0.032 * (opts.size ?? 1), 0);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffe49a,
    emissive: new THREE.Color(0xff9820),
    emissiveIntensity: 2.2 + daylight.nightGlow * 3.2,
    roughness: 0.2,
    metalness: 0.0,
  });

  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.castShadow = false;
  inst.receiveShadow = false;
  inst.frustumCulled = false;
  live(inst);
  parent.add(inst);

  const m4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();

  const update = (t: number) => {
    for (let i = 0; i < count; i++) {
      const spd = 0.48 + (i % 4) * 0.12;
      const f = ((t * spd + i / count + seed * 0.23) % 1 + 1) % 1;
      const ang = i * 2.399 + t * (1.2 + (i % 3) * 0.4) + seed;
      const rad = r * (0.25 + f * 0.95);
      const sc = Math.sin(f * Math.PI) * (0.65 + (i % 3) * 0.28);
      pos.set(
        opts.x + Math.cos(ang) * rad,
        opts.y + f * h,
        opts.z + Math.sin(ang) * rad,
      );
      scl.setScalar(Math.max(0.001, sc));
      m4.compose(pos, quat, scl);
      inst.setMatrixAt(i, m4);
    }
    inst.instanceMatrix.needsUpdate = true;
  };

  update(0);
  anims.push(update);
  return inst;
}

export interface CampfireFlamesOpts {
  x: number;
  y: number;
  z: number;
  /** Grundradius der Flammenverteilung zwischen den Scheiten (Standard 0.34). */
  radius?: number;
  /** Höhe der höchsten Flammenzunge in Modell-Metern (Standard 0.60). */
  height?: number;
  /** Deckkraft am Tag (Standard 0.72 – bewusst nicht deckend, Scheite schimmern durch). */
  dayOpacity?: number;
  /** Deckkraft bei Nacht (Standard 0.90). */
  nightOpacity?: number;
  seed?: number;
  /** Optionales lokales Nacht-Punktlicht (bei Tag aus, nachts sanft auf die Feuergröße abgestimmt). */
  light?: boolean;
  /** Stärke des Nacht-Punktlichts bei nightGlow=1 (Standard 3.8). */
  lightIntensity?: number;
  /** Reichweite des Nacht-Punktlichts in Modell-Metern (Standard 6.0). */
  lightRange?: number;
  /** Lichtabfall (Standard 1.85 für klaren, nicht überstrahlten Lichtkreis). */
  lightDecay?: number;
  /** Dezenter Nacht-Halo direkt über der Glut (Standard false). */
  halo?: boolean;
  /** Skalierungsfaktor für den Nacht-Halo (Standard 0.65). */
  haloScale?: number;
  /** Maximale Nacht-Deckkraft des Halos (Standard 0.30). */
  haloOpacity?: number;
}

let campfireTongueTex: THREE.CanvasTexture | null = null;
function getCampfireTongueTex(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (campfireTongueTex) return campfireTongueTex;

  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(s, s);
  const d = img.data;

  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;

  for (let py = 0; py < s; py++) {
    // uy = 0 am Boden (Canvas unten), uy = 1 an der Spitze (Canvas oben)
    const uy = 1 - py / (s - 1);
    // Geschwungene Mittellinie der Hauptzunge + zarte seitliche Nebenzunge
    const cx = 0.5 + 0.068 * Math.sin(uy * 6.8 + 0.35) * Math.pow(uy, 0.85);
    const bodyProfile = Math.sin(Math.pow(THREE.MathUtils.clamp(uy, 0, 0.98) / 0.98, 0.62) * Math.PI);
    const hw = Math.max(0.014, (0.27 * bodyProfile * (1 - 0.32 * uy)) + 0.018 * Math.sin(uy * 16.0) * bodyProfile);

    // Zarte Neben-Zunge rechts/links für lebendig gezackte Kontur
    const sideCx = 0.5 - 0.13 * Math.sin(uy * 4.5 + 0.6);
    const sideEnv = smoothstep(0.14, 0.30, uy) * (1 - smoothstep(0.46, 0.74, uy));
    const sideHw = 0.12 * sideEnv;

    const botFade = smoothstep(0.0, 0.12, uy);
    const tipFade = Math.pow(1 - smoothstep(0.44, 0.98, uy), 1.12);

    for (let px = 0; px < s; px++) {
      const ux = px / (s - 1);
      const distMain = Math.abs(ux - cx) / hw;
      const maskMain = 1 - smoothstep(0.16, 1.0, distMain);

      let maskSide = 0;
      if (sideHw > 0.01) {
        const distSide = Math.abs(ux - sideCx) / sideHw;
        maskSide = (1 - smoothstep(0.18, 1.0, distSide)) * 0.78;
      }

      const shape = Math.min(1, Math.max(maskMain, maskSide * 0.9));
      const alpha = THREE.MathUtils.clamp(shape * botFade * tipFade * 0.88, 0, 1);

      // Farbverlauf: unten sattes Orange-Rot → Mitte warmes Orange → oben leuchtendes Gelb, Rand rötlicher
      let r: number;
      let g: number;
      let b: number;
      if (uy < 0.34) {
        const k = uy / 0.34;
        r = mix(226, 252, k);
        g = mix(42, 108, k);
        b = mix(8, 16, k);
      } else if (uy < 0.70) {
        const k = (uy - 0.34) / 0.36;
        r = mix(252, 255, k);
        g = mix(108, 204, k);
        b = mix(16, 42, k);
      } else {
        const k = (uy - 0.70) / 0.30;
        r = 255;
        g = mix(204, 240, k);
        b = mix(42, 122, k);
      }

      // Innerer Kern wärmer-gelb, äußere Flammenkanten etwas satter orange-rot
      const core = Math.max(0, 1 - distMain * 1.45) * smoothstep(0.10, 0.36, uy) * (1 - smoothstep(0.62, 0.92, uy));
      r = mix(r, 255, core * 0.45);
      g = mix(g, 232, core * 0.45);
      b = mix(b, 104, core * 0.40);

      const outerCool = smoothstep(0.42, 0.96, distMain);
      g = mix(g, g * 0.64, outerCool * 0.55);
      b = mix(b, b * 0.45, outerCool * 0.55);

      const idx = (py * s + px) * 4;
      d[idx] = Math.round(THREE.MathUtils.clamp(r, 0, 255));
      d[idx + 1] = Math.round(THREE.MathUtils.clamp(g, 0, 255));
      d[idx + 2] = Math.round(THREE.MathUtils.clamp(b, 0, 255));
      d[idx + 3] = Math.round(alpha * 255);
    }
  }

  ctx.putImageData(img, 0, 0);
  campfireTongueTex = new THREE.CanvasTexture(c);
  campfireTongueTex.colorSpace = THREE.SRGBColorSpace;
  campfireTongueTex.needsUpdate = true;
  return campfireTongueTex;
}

/** Gekreuzte, leicht geschwungene schmale Flammenzunge (16 Dreiecke je Instanz, aus jedem Winkel voll sichtbar). */
function buildFlameTongueGeo(): THREE.BufferGeometry {
  const makeBlade = (rotY: number, bend: number) => {
    const g = new THREE.PlaneGeometry(1, 1, 1, 4);
    g.translate(0, 0.5, 0);
    const pos = g.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const wave = Math.sin(y * Math.PI) * bend;
      pos.setZ(i, pos.getZ(i) + wave);
    }
    pos.needsUpdate = true;
    if (rotY !== 0) g.rotateY(rotY);
    return g;
  };
  const a = makeBlade(0, 0.08);
  const b = makeBlade(Math.PI * 0.46, -0.07);
  const merged = mergeGeometries([a, b], false)!;
  a.dispose();
  b.dispose();
  return merged;
}

/**
 * Lebendiges Lagerfeuer aus mehreren schmalen, unterschiedlich hohen, halbtransparenten Flammenzungen:
 * - Farbverlauf unten orange-rot → Mitte orange → oben gelb mit weich ausblendender Spitze (bei Tag nicht deckend!).
 * - Alle 9 Flammenzungen gemeinsam in EINEM `InstancedMesh` (`live()` → 1 Zeichenaufruf, 144 Dreiecke).
 * - Separater neuer Effekt – lässt `addFlickeringFire`/`addFlickeringFires` (Hauptgebäude, Schmiede, Kathedrale) unverändert.
 */
export function addCampfireFlames(
  parent: THREE.Object3D,
  daylight: DaylightState,
  anims: Anim[],
  opts: CampfireFlamesOpts,
): THREE.Group {
  const g = new THREE.Group();
  live(g);
  parent.add(g);

  const glow = daylight.nightGlow;
  const r = opts.radius ?? 0.34;
  const h = opts.height ?? 0.60;
  const seed = opts.seed ?? 1;
  const dayOp = opts.dayOpacity ?? 0.72;
  const nightOp = opts.nightOpacity ?? 0.90;

  // 9 eigenständige, schmale, unterschiedlich hohe Flammenzungen rund um die gekreuzten Scheite
  const tongueSpecs: Array<{
    ox: number;
    oz: number;
    w: number;
    h: number;
    tx: number;
    tz: number;
    rot: number;
    col: number;
  }> = [
    { ox: 0.00, oz: 0.00, w: 0.56, h: 1.00, tx: 0.03, tz: -0.04, rot: 0.2, col: 0xfff4d4 },
    { ox: -0.26, oz: 0.16, w: 0.46, h: 0.84, tx: -0.08, tz: 0.11, rot: 1.1, col: 0xffe6b2 },
    { ox: 0.28, oz: -0.14, w: 0.44, h: 0.78, tx: 0.10, tz: -0.09, rot: 2.3, col: 0xffdca0 },
    { ox: -0.36, oz: -0.24, w: 0.40, h: 0.66, tx: 0.12, tz: 0.12, rot: 0.8, col: 0xffcc84 },
    { ox: 0.18, oz: 0.36, w: 0.38, h: 0.62, tx: -0.13, tz: -0.06, rot: 2.0, col: 0xffd08c },
    { ox: -0.52, oz: 0.18, w: 0.34, h: 0.50, tx: -0.08, tz: 0.18, rot: 1.6, col: 0xffb464 },
    { ox: 0.50, oz: 0.18, w: 0.34, h: 0.48, tx: -0.10, tz: -0.18, rot: 0.5, col: 0xffae5c },
    { ox: 0.06, oz: -0.48, w: 0.32, h: 0.44, tx: 0.18, tz: 0.05, rot: 2.8, col: 0xffa652 },
    { ox: -0.18, oz: 0.48, w: 0.30, h: 0.40, tx: -0.18, tz: 0.08, rot: 1.9, col: 0xffa04c },
  ];

  const geo = buildFlameTongueGeo();
  const mat = new THREE.MeshBasicMaterial({
    map: getCampfireTongueTex(),
    color: glow > 0.25 ? 0xfff8ea : 0xffffff,
    transparent: true,
    opacity: dayOp + glow * (nightOp - dayOp),
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const inst = new THREE.InstancedMesh(geo, mat, tongueSpecs.length);
  inst.castShadow = false;
  inst.receiveShadow = false;
  inst.frustumCulled = false;
  inst.renderOrder = 2;
  const colTmp = new THREE.Color();
  tongueSpecs.forEach((sp, i) => {
    colTmp.setHex(sp.col);
    inst.setColorAt(i, colTmp);
  });
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  g.add(inst);

  // Dezenter warmer Halo nur bei Nacht direkt über den Flammen
  let haloSprite: THREE.Sprite | null = null;
  let baseHalo = 0;
  const haloTex = glow > 0.12 && opts.halo ? getFireHaloTex() : null;
  if (haloTex) {
    baseHalo = r * 2.2 * (opts.haloScale ?? 0.65) * (0.72 + glow * 0.58);
    const hMat = new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xff7c22,
      transparent: true,
      opacity: (opts.haloOpacity ?? 0.30) * glow,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    haloSprite = new THREE.Sprite(hMat);
    haloSprite.position.set(opts.x, opts.y + h * 0.42, opts.z);
    haloSprite.scale.set(baseHalo, baseHalo * 0.88, 1);
    g.add(haloSprite);
  }

  // Sanftes, auf die Feuergröße abgestimmtes Nacht-Punktlicht (am Tag aus!)
  let pt: THREE.PointLight | null = null;
  const baseLight = opts.light && glow > 0.05 ? glow * (opts.lightIntensity ?? 3.8) : 0;
  if (baseLight > 0) {
    pt = new THREE.PointLight(0xff842a, baseLight, opts.lightRange ?? 6.0, opts.lightDecay ?? 1.85);
    pt.position.set(opts.x, opts.y + h * 0.72 + 0.16, opts.z);
    g.add(pt);
  }

  const m4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const eul = new THREE.Euler();

  const update = (t: number) => {
    let fSum = 0;
    for (let i = 0; i < tongueSpecs.length; i++) {
      const sp = tongueSpecs[i];
      const ph = seed * 2.13 + i * 1.47;
      const sway = Math.sin(t * (7.2 + (i % 3) * 1.6) + ph);
      const lick = Math.sin(t * (12.4 + (i % 4) * 1.9) + ph * 1.3);
      const hMod = 0.84 + sway * 0.14 + lick * 0.09;
      const wMod = 0.92 + Math.cos(t * (8.8 + (i % 3) * 1.4) + ph) * 0.10;
      fSum += 0.88 + sway * 0.08 + lick * 0.04;

      pos.set(
        opts.x + sp.ox * r + sway * r * 0.04,
        opts.y,
        opts.z + sp.oz * r + lick * r * 0.03,
      );
      eul.set(
        sp.tx + sway * 0.08,
        sp.rot + seed * 0.7 + sway * 0.12,
        sp.tz + lick * 0.08,
      );
      quat.setFromEuler(eul);
      scl.set(sp.w * r * 2.0 * wMod, sp.h * h * hMod, sp.w * r * 2.0 * wMod);
      m4.compose(pos, quat, scl);
      inst.setMatrixAt(i, m4);
    }
    inst.instanceMatrix.needsUpdate = true;

    const fAvg = fSum / tongueSpecs.length;
    if (haloSprite) {
      const hs = baseHalo * (0.94 + fAvg * 0.08);
      haloSprite.scale.set(hs, hs * 0.88, 1);
    }
    if (pt) pt.intensity = baseLight * fAvg;
  };

  update(0);
  anims.push(update);
  return g;
}

let softPuffTex: THREE.CanvasTexture | null = null;
function getSoftPuffTex(): THREE.CanvasTexture {
  if (softPuffTex) return softPuffTex;
  const cv = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), c = cv.getContext('2d')!;
  const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [k, a] of [[0, 0.8], [0.35, 0.5], [0.7, 0.14], [1, 0]] as const) grad.addColorStop(k, `rgba(255,255,255,${a})`);
  c.fillStyle = grad; c.fillRect(0, 0, 64, 64);
  return (softPuffTex = new THREE.CanvasTexture(cv));
}

/** Weiche Wölkchen aus Punkten, die immer zur Kamera zeigen (ein Zeichenaufruf); `set` legt eines fest, `done` überträgt alle. Ohne Bild (Tests) `null`. */
export interface SoftPuffs { set: (i: number, x: number, y: number, z: number, tone: number, alpha: number, size: number) => void; done: () => void }
export function softPuffs(g: THREE.Group, at: THREE.Vector3, n: number): SoftPuffs | null {
  if (typeof document === 'undefined') return null;
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 4), size = new Float32Array(n);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  geo.setAttribute('puff', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.PointsMaterial({ map: getSoftPuffTex(), size: 1, transparent: true, depthWrite: false, vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('uniform float size;', 'uniform float size;\nattribute float puff;').replace('gl_PointSize = size;', 'gl_PointSize = size * puff * length(modelMatrix[0].xyz);');
  };
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.position.copy(at);
  live(points);
  g.add(points);
  return {
    set: (i, x, y, z, tone, alpha, s) => { pos.set([x, y, z], i * 3); col.set([tone, tone * 0.985, tone * 0.96, alpha], i * 4); size[i] = s; },
    done: () => { for (const k of ['position', 'color', 'puff']) geo.getAttribute(k).needsUpdate = true; },
  };
}

/** Weicher Rauch, der stetig aufsteigt. */
export function addSoftSmoke(g: THREE.Group, daylight: DaylightState, anims: Anim[], at: THREE.Vector3, o: { opacity?: number; size?: number; height?: number; /** Helligkeit am Tag: Dampf 0,9, Kohlenrauch 0,4. */ tone?: number } = {}) {
  const N = 16, puffs = softPuffs(g, at, N), tone = THREE.MathUtils.lerp(o.tone ?? 0.86, Math.min(0.3, o.tone ?? 0.3), daylight.nightGlow);
  if (!puffs) return;
  const update = (t: number) => {
    for (let i = 0; i < N; i++) {
      const f = (t * 0.13 + i / N) % 1, h = hash01(i + 3);
      puffs.set(i, f * f * 1.1 + Math.sin(f * 5 + i * 2) * 0.12 * f, f * (o.height ?? 2.5), -f * f * 0.5 + Math.cos(f * 4 + i) * 0.1 * f,
        tone, (o.opacity ?? 0.34) * THREE.MathUtils.smoothstep(f, 0, 0.08) * Math.pow(1 - f, 1.3), (0.55 + f * (1.9 + h * 0.8)) * (o.size ?? 1));
    }
    puffs.done();
  };
  update(0);
  anims.push(update);
}
