// Wiederverwendbare animierte Effekte für den Gebäude-Baukasten (Phase 6.6):
// - Flackerndes Feuer (Feuerstelle, Feuerschalen, Fackeln) – alle Feuer eines Gebäudes gemeinsam in EINEM InstancedMesh (`live()`)
// - Wehende Fahnen & Wappenbanner (Mastfahne & hängendes Banner) – alle Banner eines Gebäudes gemeinsam in EINEM animierten Mesh (`live()`)
// - Laufendes Turmuhrwerk (4 Zifferblätter + alle 8 3D-Zeiger gemeinsam in EINEM InstancedMesh, synchron zur Karten-Uhrzeit)
// Alle beweglichen Teile werden über `live()` vor `mergeStatic()` geschützt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import type { BauKit } from './kit';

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
