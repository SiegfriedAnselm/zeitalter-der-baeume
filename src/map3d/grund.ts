// Realistische 3D-Karten-Grundlage (Phase 6.5 – Standard der Karte):
// - PBR-Gelände mit 5-fach-Textur-Mischung (Gras, Erde/Waldboden, Sand/Kies, Fels, Pflaster), Dual-Scale Anti-Tiling
//   und dynamischer Welt-Splat-Maske für weiche Straßen (Erdwege mit Fahrspuren → Pflaster), Dorfplatz,
//   Kies-/Lehm-Umfeld um gebaute Gebäude (Versteck gewahrt) und weiches Kontakt-AO.
// - Leichte natürliche Bodenwellen außerhalb der Plätze/Straßen/Mauern; Gebäude stehen immer gerade.
// - Animiertes PBR-Flusswasser mit Dual-Scroll-Wellen, Tiefen-Farbverlauf, Schlick-Fresnel, Ufersteinen & Schilf.
// - Realistischer Mischwald (Fichten/Tannen + Eichen/Buchen) mit Rindentextur und echten CC0-Blatt-/Nadel-Karten,
//   Unterholz/Büschen, Baumstümpfen beim Schrumpfen und passendem Fern-LOD ohne digitale Kegel.
// - Tag, Dämmerung und Nacht nach der Geräteuhr + `sunTimes` aus `src/ui/daylight.ts` (`?zeit=` zum Testen).
// - Sparmodus (`?spar=1` oder schwache Hardware): 256-px-Texturen, weniger Bäume, kein PMREM, kleinere/keine Schatten.

import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import {
  GATE_HALF, mapLandscape, mapRings, mapSlots, mapWalls, polar, riverDistance, roadDistance,
  type WallMaterial, mapPlots,
} from '../data/map';
import { sunTimes } from '../ui/daylight';
import { cutLandHoles, landUniforms } from './boden';
import type { MapLayout } from './layout';
import { live, type Anim, type ColorPalette } from './models';

export interface MapOptions {
  /** Tageszeit in Stunden (0–24). Standard: echte Geräteuhr. */
  hour: number;
  /** Sparmodus für schwache Handys (`?spar=1` oder automatisch bei `weak`). */
  lowPower: boolean;
}

export function parseMapOptions(search: string, defaultWeak: boolean): MapOptions {
  const params = new URLSearchParams(search);
  const rawTime = params.get('zeit');
  let hour: number;
  if (rawTime !== null && rawTime !== '' && !Number.isNaN(Number(rawTime))) {
    hour = ((Number(rawTime) % 24) + 24) % 24;
  } else {
    const now = new Date();
    hour = now.getHours() + now.getMinutes() / 60;
  }
  const rawLow = params.get('spar');
  const lowPower = rawLow === '1' || rawLow === 'true' ? true : rawLow === '0' || rawLow === 'false' ? false : defaultWeak;
  return { hour, lowPower };
}

/** Palette für verbleibende Grundformen (Baustellen, Lagerwaren, Platzhalter) – abgestimmt auf die KI-Gebäude. */
export const GRUND_PALETTE: ColorPalette = {
  wood: 0x765334, woodDark: 0x48311d, woodLight: 0x9c764c,
  plaster: 0xd4c6ae, stone: 0x8a857b, stoneDark: 0x5c5850,
  thatch: 0xb29252, roofRed: 0x8f402e, roofSlate: 0x4b535c, roofGreen: 0x435e3a,
  leaf: 0x426635, leafDark: 0x2e4b28, leafLight: 0x62803e, grass: 0x5a743b,
  water: 0x235266, field: 0xb69848, soil: 0x684f36, metal: 0x686c72, copper: 0xa46636,
  gold: 0xcfa23a, fire: 0xff7e24, cloth: 0x9e382e, white: 0xe6e0d5, black: 0x23201d,
};

// ── Tageszeit-Modell (synchron zu src/ui/daylight.ts) ────────────────────────

export interface DaylightState {
  hour: number;
  rise: number;
  set: number;
  sunElevationDeg: number;
  lightDir: THREE.Vector3;
  sunDir: THREE.Vector3;
  /** 0 = voller Tag, 1 = tiefe Nacht. */
  nightFactor: number;
  /** 0 = kein Abend-/Morgenrot, 1 = stärkste goldene Stunde / Dämmerung. */
  duskFactor: number;
  /** 0 = Lichter aus, 1 = Feuer/Fenster/Laternen hell. */
  nightGlow: number;
  /** UI-Hellmodus (tagsüber hell, ab Dämmerung/Nacht dunkel). */
  uiLight: boolean;
}

export function computeDaylight(hour: number, date = new Date()): DaylightState {
  const { rise, set } = sunTimes(date);
  const dayLen = Math.max(4, set - rise);
  const u = (hour - rise) / dayLen; // 0 = Aufgang, 0.5 = Mittag, 1 = Untergang

  // Sonnenhöhe: +52° mittags, 0° genau bei rise/set, sanft bis -26° nachts
  let sunElevationDeg: number;
  if (hour >= rise - 0.8 && hour <= set + 0.8) {
    sunElevationDeg = Math.sin(THREE.MathUtils.clamp(u, -0.14, 1.14) * Math.PI) * 52;
  } else {
    sunElevationDeg = -26;
  }

  // Azimut: wandert von Ost (+X) über Süd (+Z) nach West-Nordwest (-X, -Z) am Abend
  const tDay = THREE.MathUtils.clamp(u, 0, 1);
  const azRad = THREE.MathUtils.lerp(Math.PI * 0.46, -Math.PI * 0.70, tDay);
  const elevRad = THREE.MathUtils.degToRad(sunElevationDeg);
  const sunDir = new THREE.Vector3(
    Math.cos(elevRad) * Math.sin(azRad),
    Math.sin(elevRad),
    Math.cos(elevRad) * Math.cos(azRad),
  ).normalize();

  // Dämmerung stark zwischen -3° und +13° Sonnenhöhe
  const duskFactor = Math.exp(-Math.pow((sunElevationDeg - 3.5) / 8.2, 2));
  // Nacht glatt zwischen +3.5° (0) und -9.5° (1)
  const nightFactor = THREE.MathUtils.clamp((3.5 - sunElevationDeg) / 13, 0, 1);
  // Warmes Feuer-/Gebäudelicht schaltet ab goldener Stunde zu
  const nightGlow = THREE.MathUtils.clamp((10.5 - sunElevationDeg) / 12.5, 0, 1);

  // Kühles silberblaues Mondlicht aus NW bei Nacht, damit Gebäude & Landschaft lesbar bleiben
  const moonDir = new THREE.Vector3(-0.54, 0.65, -0.53).normalize();
  const lightDir = nightFactor > 0.65 ? moonDir : sunDir.clone();
  if (lightDir.y < 0.14) {
    lightDir.y = 0.14;
    lightDir.normalize();
  }

  return {
    hour,
    rise,
    set,
    sunElevationDeg,
    lightDir,
    sunDir,
    nightFactor,
    duskFactor,
    nightGlow,
    uiLight: nightFactor < 0.25 && duskFactor < 0.52,
  };
}

// ── Gelände-Höhe (leichte Wellen außerhalb der Plätze, Flusstal, Ostberge) ───

const M = mapLandscape.mountains;
// Phase 6.5.5: Maße der Karte aus dem Bebauungsplan (vorher fest: Kern 26 m, Außenrand 112 m, Hauptgebäude 6 m)
const KERN_R = mapRings[0].outer;
const STADT_R = mapRings[1].outer;
const MAP_R = mapRings[mapRings.length - 1].outer;
/** Ringweg im Kern zwischen den Plätzen und der inneren Mauer. */
const KERN_RING_ROAD = KERN_R - 3.5;
const HALL_R = mapSlots.find((x) => x.id === 'k_hall')?.size ?? 6;
/** Maßstab gegenüber der alten Karte (112 m) für Weiten von Hügeln, Licht und Himmel. */
const S = MAP_R / 112;
const angleOf = (x: number, z: number) => ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360;

// Vorberechnete Platz-Positionen für schnelles Abflachen der Bodenwellen unter Gebäuden (inkl. freiem Hof/Platz).
// `flat` reicht eine Zelle des Geländegitters weiter: Sonst zieht der nächste Gitterpunkt das Gras über den Hof.
const TERRAIN_CELL = (720 * S) / 300;
const flatSlots = mapSlots.map((s) => {
  const p = polar(s.angle, s.radius);
  return { x: p.x, z: p.z, r: s.size + (s.free ?? 0) + 1.8, flat: s.size + (s.free ?? 0) + TERRAIN_CELL };
});

// Äcker und Koppeln liegen eben: Abstand zur nächsten Fläche in Metern (0 = darauf), Winkel und Mitten vorberechnet.
const flatPlots = mapPlots.map((p) => { const c = polar(p.angle, p.radius), a = (-p.angle * Math.PI) / 180; return { x: c.x, z: c.z, cos: Math.cos(a), sin: Math.sin(a), hw: p.w / 2, hd: p.d / 2, reach: Math.hypot(p.w, p.d) / 2 }; });
function plotGap(x: number, z: number, far: number): number {
  let gap = far;
  for (const p of flatPlots) {
    const dx = x - p.x, dz = z - p.z, r = p.reach + gap;
    if (dx * dx + dz * dz > r * r) continue;
    gap = Math.min(gap, Math.hypot(Math.max(0, Math.abs(dx * p.cos - dz * p.sin) - p.hw), Math.max(0, Math.abs(dx * p.sin + dz * p.cos) - p.hd)));
  }
  return gap;
}
/** Breite des Hangs, mit dem die Außenhügel an einem Acker auslaufen. */
const PLOT_SLOPE = 34;

/**
 * Gewicht [0..1] für sanfte Bodenwellen innerhalb der Karte: 0 auf Kern, Plätzen, Straßen und Mauern,
 * weich auf 1 in freien Wiesenflächen dazwischen, damit Gebäude immer exakt gerade stehen.
 */
function waveMask(x: number, z: number, d: number, rd: number): number {
  if (d < KERN_R + 1.5) return 0; // Kern bleibt eben
  if (rd < mapLandscape.river.halfWidth + 7.5) return 0;
  // Mauerringe eben halten
  for (const w of mapWalls) {
    const dw = Math.abs(d - w.radius);
    if (dw < 2.6) return 0;
  }
  // Straßen eben halten
  const road = roadDistance(x, z);
  if (road.dist < road.half + 2.4) return 0;
  let mask = Math.min(1, (d - (KERN_R + 1.5)) / 6, (road.dist - (road.half + 2.4)) / 3.5);
  // Bauplätze eben halten
  for (let i = 0; i < flatSlots.length; i++) {
    const s = flatSlots[i];
    const dx = x - s.x;
    const dz = z - s.z;
    const rr = s.flat + 3.2;
    if (dx * dx + dz * dz < rr * rr) {
      const dist = Math.hypot(dx, dz);
      if (dist <= s.flat) return 0;
      mask = Math.min(mask, (dist - s.flat) / 3.2);
    }
  }
  // Äcker und Koppeln liegen eben
  const out = plotGap(x, z, TERRAIN_CELL + 3.2) - TERRAIN_CELL;
  if (out <= 0) return 0;
  mask = Math.min(mask, out / 3.2);
  return mask;
}

export function grundHeightAt(x: number, z: number): number {
  const d = Math.hypot(x, z);
  const rd = riverDistance(x, z);
  const hw = mapLandscape.river.halfWidth;

  // Flussbett weich einschneiden; Flusstal bleibt auch in den Außenhügeln frei
  let riverCut = 0;
  if (rd < hw + 6.5) {
    const t = THREE.MathUtils.clamp((rd - (hw - 0.8)) / 7.3, 0, 1);
    const smooth = t * t * (3 - 2 * t);
    riverCut = -1.65 * (1 - smooth);
  }
  const valleyMask = THREE.MathUtils.smoothstep(rd, hw + 4, hw + 24);

  // Leichte natürliche Bodenwellen in unbebauten Wiesen (außerhalb Plätze/Straßen/Mauern)
  let h = 0;
  if (d <= MAP_R + 10) {
    const wm = waveMask(x, z, d, rd);
    if (wm > 0.001) {
      const n1 = Math.sin(x * 0.058 + 0.7) * Math.cos(z * 0.052 - 0.4);
      const n2 = Math.sin((x * 0.8 + z * 1.1) * 0.095) * 0.42;
      const n3 = Math.cos((x - z) * 0.036 + 1.2) * 0.35;
      h += (n1 * 0.55 + n2 * 0.30 + n3 * 0.25 + 0.22) * wm * 1.45;
    }
  }

  // Hügellandschaft außerhalb der Spielscheibe (knapp vor dem Außenrand sanft ansteigend, Flusstal bleibt frei)
  if (d > MAP_R - 2) {
    const outer = Math.min(1, (d - (MAP_R - 2)) / (54 * S));
    const smoothOuter = outer * outer * (3 - 2 * outer);
    const hills =
      (Math.sin(x * 0.036 + 0.4) * Math.cos(z * 0.032 - 0.6) + 1) * 6.8 +
      (Math.sin(x * 0.088 + z * 0.064) * 0.5 + 0.5) * 3.4 +
      (Math.cos(x * 0.022 - z * 0.027) + 1) * 2.8;
    // Äcker vor dem Kartenrand liegen in einer flachen Mulde zwischen den Hügeln
    const reach = TERRAIN_CELL + PLOT_SLOPE, plots = THREE.MathUtils.smoothstep(plotGap(x, z, reach), TERRAIN_CELL, reach);
    h += hills * smoothOuter * valleyMask * plots;
  }

  // Nördliches & nordöstliches Bergland (hinter dem Wald, in der Ring-Ansicht am Horizont deutlich sichtbar)
  const a = angleOf(x, z);
  const northDist = Math.min(Math.abs(a - 350), Math.abs(a - 350 + 360), Math.abs(a - 350 - 360));
  if (d > MAP_R && northDist < 58) {
    const nEdge = Math.max(0, 1 - northDist / 58);
    const nSmooth = nEdge * nEdge * (3 - 2 * nEdge);
    const nRise = Math.pow(Math.min(1, (d - MAP_R) / (50 * S)), 1.05);
    const ridgeN1 = 1 - Math.abs(Math.sin(x * 0.048 - z * 0.034 + 0.5));
    const ridgeN2 = 1 - Math.abs(Math.cos(x * 0.095 + z * 0.072));
    const peak = 0.52 + 0.34 * ridgeN1 + 0.24 * ridgeN2;
    h += nRise * nSmooth * 34.0 * peak * valleyMask;
  }

  // Schroffe Gebirgskette im Osten (hinter den Minen), am Fuß in Wald/Wiese übergehend
  if (d > M.inner && a > M.from - 22 && a < M.to + 22) {
    const edge = Math.min(1, Math.min(a - (M.from - 22), M.to + 22 - a) / 22);
    const rise = Math.pow(Math.min(1, (d - M.inner) / (46 * S)), 1.12);
    const ridge1 = 1 - Math.abs(Math.sin(x * 0.055 + z * 0.038));
    const ridge2 = 1 - Math.abs(Math.cos(x * 0.11 - z * 0.095));
    const crag = 0.52 + 0.34 * ridge1 + 0.22 * ridge2;
    h += rise * edge * M.height * 1.32 * crag * valleyMask;
  }

  return h + riverCut;
}

/** Boden-Y für Gebäude, Mauern und Objekte auf ihren festen Plätzen (immer ≥ 0). */
export function grundGroundY(x: number, z: number): number {
  return Math.max(0, grundHeightAt(x, z));
}

// ── Geladene CC0-Texturen (public/models/grund/) ─────────────────────────────

interface PbrTexSet {
  diff: THREE.Texture;
  nor: THREE.Texture | null;
  rough: THREE.Texture | null;
}

export interface GrundAssets {
  textures: {
    grass: PbrTexSet;
    dirt: PbrTexSet;
    sand: PbrTexSet;
    rock: PbrTexSet;
    cobble: PbrTexSet;
    bark: PbrTexSet;
    stonewall: PbrTexSet;
    wood: PbrTexSet;
    pineBough: THREE.Texture;
    oakCluster: THREE.Texture;
    reeds: THREE.Texture;
    waterNor: THREE.CanvasTexture;
    glowTex: THREE.CanvasTexture;
  };
  splatCanvas: HTMLCanvasElement;
  splatTex: THREE.CanvasTexture;
  terrainUniforms: {
    uPaved: { value: number };
    uSplatMask: { value: THREE.CanvasTexture };
  };
  lowPower: boolean;
}

const SPLAT_HALF = Math.ceil(MAP_R * 1.29); // deckt die ganze Karte ab (inkl. Torstraße & Wald)

function configureTex(tex: THREE.Texture, isColor: boolean, maxAniso: number, repeat = true): THREE.Texture {
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAniso;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeWaterNormalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const hash = (ix: number, iy: number, p: number) => {
    const x = ((ix % p) + p) % p;
    const y = ((iy % p) + p) % p;
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const vnoise = (u: number, v: number, period: number) => {
    const fx = u * period;
    const fy = v * period;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fx - ix;
    const ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const a = hash(ix, iy, period);
    const b = hash(ix + 1, iy, period);
    const c = hash(ix, iy + 1, period);
    const e = hash(ix + 1, iy + 1, period);
    return (a + (b - a) * sx) * (1 - sy) + (c + (e - c) * sx) * sy;
  };
  const fbm = (u: number, v: number) =>
    vnoise(u, v, 6) * 0.48 +
    vnoise(u, v, 12) * 0.28 +
    vnoise(u, v, 24) * 0.16 +
    vnoise(u, v, 48) * 0.08;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const eps = 1 / size;
      const dx = (fbm(u + eps, v) - fbm(u - eps, v)) * 5.8;
      const dy = (fbm(u, v + eps) - fbm(u, v - eps)) * 5.8;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      d[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 232, 168, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 178, 72, 0.72)');
  grad.addColorStop(0.62, 'rgba(255, 118, 28, 0.22)');
  grad.addColorStop(1, 'rgba(255, 90, 12, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export async function loadGrundAssets(renderer: THREE.WebGLRenderer, lowPower: boolean): Promise<GrundAssets> {
  const loader = new THREE.TextureLoader();
  const maxAniso = lowPower ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const base = lowPower ? './models/grund/low/' : './models/grund/';

  const loadTex = (url: string, isColor: boolean, repeat = true): Promise<THREE.Texture> =>
    loader.loadAsync(url).then((t) => configureTex(t, isColor, maxAniso, repeat));

  const loadPbr = async (name: string, hasRough: boolean): Promise<PbrTexSet> => {
    const diffP = loadTex(`${base}${name}_diff.webp`, true);
    if (lowPower) return { diff: await diffP, nor: null, rough: null };
    const [diff, nor, rough] = await Promise.all([
      diffP,
      loadTex(`./models/grund/${name}_nor.webp`, false),
      hasRough ? loadTex(`./models/grund/${name}_rough.webp`, false) : Promise.resolve(null),
    ]);
    return { diff, nor, rough };
  };

  const [grass, dirt, sand, rock, cobble, bark, stonewall, wood, pineBough, oakCluster, reeds] = await Promise.all([
    loadPbr('grass', true),
    loadPbr('dirt', true),
    loadPbr('sand', true),
    loadPbr('rock', true),
    loadPbr('cobble', true),
    loadPbr('bark', false),
    loadPbr('stonewall', false),
    loadPbr('wood', false),
    loadTex(`${base}pine_bough.webp`, true, false),
    loadTex(`${base}oak_cluster.webp`, true, false),
    loadTex(`${base}reeds.webp`, true, false),
  ]);

  landUniforms.uLandDirt.value = dirt.diff;
  landUniforms.uLandSand.value = sand.diff;

  const splatSize = lowPower ? 512 : 1024;
  const splatCanvas = document.createElement('canvas');
  splatCanvas.width = splatSize;
  splatCanvas.height = splatSize;
  const splatTex = new THREE.CanvasTexture(splatCanvas);
  splatTex.flipY = false; // Canvas y=0 entspricht wz=-SPLAT_HALF (Norden), exakt passend zu maskUv.y im Shader
  splatTex.wrapS = THREE.ClampToEdgeWrapping;
  splatTex.wrapT = THREE.ClampToEdgeWrapping;
  splatTex.minFilter = THREE.LinearFilter;
  splatTex.magFilter = THREE.LinearFilter;

  return {
    textures: {
      grass, dirt, sand, rock, cobble, bark, stonewall, wood,
      pineBough, oakCluster, reeds,
      waterNor: makeWaterNormalTexture(),
      glowTex: makeGlowSpriteTexture(),
    },
    splatCanvas,
    splatTex,
    terrainUniforms: {
      uPaved: { value: 0 },
      uSplatMask: { value: splatTex },
    },
    lowPower,
  };
}

// ── Dynamische Welt-Splat-Maske (Straßen mit Fahrspuren, Dorfplatz, Kies um Gebäude, Ufer, AO) ──

/**
 * Zeichnet die Welt-Splat-Maske (`[-144..+144]` m) für den aktuellen Spielstand neu:
 * - R = Erde / Waldboden / Kies-Lehm-Umfeld um gebaute Gebäude (Versteck strikt gewahrt!)
 * - G = Straßen, Dorfplatz & Kern-Ring (weiche Ränder; bei `!paved` mit doppelten Fahrspuren!)
 * - B = Flussufer-Sand & Kies
 * - A = weiches Kontakt-AO (0 = voll dunkel, 255 = hell)
 */
/** Alles aus dem Layout, was die Boden-Maske verändert (Level, Stufe und Füllstand ändern sie nicht). */
export function splatKey(layout: MapLayout, bauYardSlots?: ReadonlySet<string>): string {
  return [
    layout.land.paved ? 1 : 0,
    bauYardSlots ? [...bauYardSlots].join(',') : '',
    layout.slots.map((s) => s.status[0]).join(''),
    layout.walls.map((w) => w.status[0]).join(''),
  ].join('|');
}
const splatDone = new WeakMap<GrundAssets, string>();

/** Zeichnet die Boden-Maske (Erde, Straßen, Ufer). Teuer, deshalb nur, wenn sich `splatKey` geändert hat. */
export function updateSplatMask(
  assets: GrundAssets,
  layout: MapLayout,
  bauYardSlots?: ReadonlySet<string>,
  earthYards?: ReadonlySet<string>,
  meadows?: ReadonlySet<string>,
): void {
  const key = splatKey(layout, bauYardSlots);
  if (splatDone.get(assets) === key) return;
  splatDone.set(assets, key);
  const canvas = assets.splatCanvas;
  const size = canvas.width;
  const ctx = canvas.getContext('2d')!;
  const toPx = (m: number) => ((m + SPLAT_HALF) / (SPLAT_HALF * 2)) * size;
  const sc = size / (SPLAT_HALF * 2);

  // Drei getrennte kleine Hilfs-Ebenen (R=Erde, G=Straße/Platz, B=Sand/Ufer, A=AO) sauber per ImageData zusammensetzen
  const dirtC = document.createElement('canvas');
  const roadC = document.createElement('canvas');
  const sandC = document.createElement('canvas');
  const aoC = document.createElement('canvas');
  dirtC.width = roadC.width = sandC.width = aoC.width = size;
  dirtC.height = roadC.height = sandC.height = aoC.height = size;
  const dCtx = dirtC.getContext('2d')!;
  const rCtx = roadC.getContext('2d')!;
  const sCtx = sandC.getContext('2d')!;
  const aCtx = aoC.getContext('2d')!;

  const radial = (c: CanvasRenderingContext2D, wx: number, wz: number, rIn: number, rOut: number, alpha: number) => {
    const cx = toPx(wx), cy = toPx(wz);
    const g = c.createRadialGradient(cx, cy, Math.max(0.5, rIn * sc), cx, cy, Math.max(1, rOut * sc));
    g.addColorStop(0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(cx, cy, rOut * sc, 0, Math.PI * 2);
    c.fill();
  };

  // 1. Waldboden im Sektor Holz (315–360°, Wald-Ring aus mapLandscape.forest)
  const F = mapLandscape.forest;
  dCtx.save();
  dCtx.translate(size / 2, size / 2);
  dCtx.beginPath();
  const a0 = ((F.from - 90) * Math.PI) / 180;
  const a1 = ((F.to - 90) * Math.PI) / 180;
  dCtx.arc(0, 0, (F.outer + 5) * sc, a0, a1);
  dCtx.arc(0, 0, (F.inner - 3) * sc, a1, a0, true);
  dCtx.closePath();
  dCtx.filter = `blur(${Math.round(4 * sc)}px)`;
  dCtx.fillStyle = 'rgba(255,255,255,0.62)';
  dCtx.fill();
  dCtx.restore();

  // 2. Leicht abgetretener Dorfboden im Kern
  radial(dCtx, 0, 0, HALL_R + 2, KERN_R - 1, 0.30);

  // 3. Dorfplatz um das Hauptgebäude & Kern-Ringweg (weich auslaufend)
  const ownYard = !layout.land.paved && Boolean(bauYardSlots?.has('k_hall') && earthYards?.has('k_hall'));
  if (!ownYard) {
    radial(rCtx, 0, 0, HALL_R + 0.8, HALL_R + 3.6, 0.96);
    radial(dCtx, 0, 0, HALL_R + 1.6, HALL_R + 5.5, 0.45);
  }

  // Kern-Ringweg
  const ringBlur = Math.max(2, Math.round(0.95 * sc));
  rCtx.save();
  rCtx.filter = `blur(${ringBlur}px)`;
  rCtx.strokeStyle = layout.land.paved ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.78)';
  rCtx.lineWidth = 2.4 * sc;
  rCtx.beginPath();
  rCtx.arc(size / 2, size / 2, KERN_RING_ROAD * sc, 0, Math.PI * 2);
  rCtx.stroke();
  rCtx.restore();

  // 4. Straßenachsen (Erdweg mit doppelten Fahrspuren früh, weiches Pflaster ab Epoche 4)
  const R = mapLandscape.roads;
  const paved = layout.land.paved;
  for (const a of R.axes) {
    const gate = a === R.gate;
    // Phase 6.5.5: durch die 4 Tore der Kernmauer bis zum Platz vor dem Hauptgebäude
    const from = mapLandscape.kernRoads.includes(a) ? HALL_R + 0.8 : mapWalls[0].radius - 0.6;
    const to = gate ? MAP_R * 1.25 : MAP_R + 2;
    const p1 = polar(a, from);
    const p2 = polar(a, to);
    const hw = gate ? R.gateHalfWidth : R.halfWidth;

    // Sanfte Erd-/Kies-Bankette links & rechts der Straße
    dCtx.save();
    dCtx.filter = `blur(${Math.max(2, Math.round(1.1 * sc))}px)`;
    dCtx.strokeStyle = 'rgba(255,255,255,0.52)';
    dCtx.lineCap = 'round';
    dCtx.lineWidth = (hw * 2 + 2.4) * sc;
    dCtx.beginPath();
    dCtx.moveTo(toPx(p1.x), toPx(p1.z));
    dCtx.lineTo(toPx(p2.x), toPx(p2.z));
    dCtx.stroke();
    dCtx.restore();

    if (paved) {
      // Gepflasterte Straße mit weich ins Gras übergehendem Rand
      rCtx.save();
      rCtx.filter = `blur(${Math.max(2, Math.round(0.75 * sc))}px)`;
      rCtx.strokeStyle = 'rgba(255,255,255,0.95)';
      rCtx.lineCap = 'round';
      rCtx.lineWidth = (hw * 2 + 0.4) * sc;
      rCtx.beginPath();
      rCtx.moveTo(toPx(p1.x), toPx(p1.z));
      rCtx.lineTo(toPx(p2.x), toPx(p2.z));
      rCtx.stroke();
      rCtx.restore();
    } else {
      // Erdweg mit sichtbaren Fahrspuren (doppelte Wagengeleise + leicht grasiger Mittelstreifen)
      rCtx.save();
      rCtx.filter = `blur(${Math.max(2, Math.round(0.85 * sc))}px)`;
      rCtx.strokeStyle = 'rgba(255,255,255,0.52)';
      rCtx.lineCap = 'round';
      rCtx.lineWidth = (hw * 2 + 0.5) * sc;
      rCtx.beginPath();
      rCtx.moveTo(toPx(p1.x), toPx(p1.z));
      rCtx.lineTo(toPx(p2.x), toPx(p2.z));
      rCtx.stroke();

      // Zwei eingefahrene Spuren
      const rutOff = hw * 0.52;
      const perp = polar(a + 90, rutOff);
      rCtx.strokeStyle = 'rgba(255,255,255,0.88)';
      rCtx.lineWidth = Math.max(1.5, hw * 0.56 * sc);
      for (const sgn of [-1, 1]) {
        rCtx.beginPath();
        rCtx.moveTo(toPx(p1.x + perp.x * sgn), toPx(p1.z + perp.z * sgn));
        rCtx.lineTo(toPx(p2.x + perp.x * sgn), toPx(p2.z + perp.z * sgn));
        rCtx.stroke();
      }
      rCtx.restore();

      // Leichte Abdunklung in den Fahrspuren (AO)
      aCtx.save();
      aCtx.filter = `blur(${Math.max(1, Math.round(0.45 * sc))}px)`;
      aCtx.strokeStyle = 'rgba(255,255,255,0.22)';
      aCtx.lineWidth = Math.max(1.2, hw * 0.42 * sc);
      for (const sgn of [-1, 1]) {
        aCtx.beginPath();
        aCtx.moveTo(toPx(p1.x + perp.x * sgn), toPx(p1.z + perp.z * sgn));
        aCtx.lineTo(toPx(p2.x + perp.x * sgn), toPx(p2.z + perp.z * sgn));
        aCtx.stroke();
      }
      aCtx.restore();
    }
  }

  // 5. Flussufer (Sand/Kies/Schlamm) entlang der Flusslinie
  const rPts = mapLandscape.river.points.map(([a, r]) => polar(a, r));
  const curve = new THREE.CatmullRomCurve3(rPts.map((p) => new THREE.Vector3(p.x, 0, p.z)));
  const riverSample = curve.getPoints(100);
  const rhw = mapLandscape.river.halfWidth;
  sCtx.save();
  sCtx.filter = `blur(${Math.max(3, Math.round(2.4 * sc))}px)`;
  sCtx.strokeStyle = 'rgba(255,255,255,1.0)';
  sCtx.lineCap = 'round';
  sCtx.lineJoin = 'round';
  sCtx.lineWidth = (rhw * 2 + 8.0) * sc;
  sCtx.beginPath();
  riverSample.forEach((p, i) => (i === 0 ? sCtx.moveTo(toPx(p.x), toPx(p.z)) : sCtx.lineTo(toPx(p.x), toPx(p.z))));
  sCtx.stroke();
  sCtx.restore();

  // Flussbett etwas abdunkeln (feuchter Untergrund)
  aCtx.save();
  aCtx.filter = `blur(${Math.max(2, Math.round(1.6 * sc))}px)`;
  aCtx.strokeStyle = 'rgba(255,255,255,0.55)';
  aCtx.lineWidth = (rhw * 2 + 2.0) * sc;
  aCtx.beginPath();
  riverSample.forEach((p, i) => (i === 0 ? aCtx.moveTo(toPx(p.x), toPx(p.z)) : aCtx.lineTo(toPx(p.x), toPx(p.z))));
  aCtx.stroke();
  aCtx.restore();

  // 6. Gebaute Gebäude & Baustellen: weiches Kies-/Lehm-Umfeld + Kontakt-AO (Versteck: hidden bleibt reines Gras!)
  for (const s of layout.slots) {
    if (s.status === 'hidden') continue;
    const p = polar(s.def.angle, s.def.radius);
    if (s.status === 'built') {
      if (s.def.id === 'k_hall' && ownYard) {
        // Festgetretener Platz in derselben hellen Erde wie die Wege (0.52), am Rand ausgefranst statt kreisrund
        rCtx.save();
        rCtx.filter = `blur(${Math.max(2, Math.round(1.1 * sc))}px)`;
        rCtx.fillStyle = '#fff';
        rCtx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2, r = HALL_R + 0.6 + 0.8 * Math.sin(a * 3 + 1) + 0.6 * Math.sin(a * 5 + 4) + 0.4 * Math.sin(a * 11);
          rCtx.lineTo(toPx(Math.sin(a) * r), toPx(Math.cos(a) * r));
        }
        // Erst freiräumen, dann füllen: Wo die Wege münden, darf sich die Deckkraft nicht addieren (voll = dunkler Waldboden)
        rCtx.globalCompositeOperation = 'destination-out';
        rCtx.fill();
        rCtx.globalCompositeOperation = 'lighter';
        rCtx.globalAlpha = 0.52;
        rCtx.fill();
        rCtx.restore();
        radial(aCtx, p.x, p.z, s.def.size * 0.3, s.def.size * 0.95, 0.16);
      } else if (bauYardSlots?.has(s.def.id) && s.def.id === 'r_dome') {
        // Dom (?bau=1): sanfte Boden-Kontakt-AO direkt um Terrasse & Vorplatz (size + free)
        const outerR = s.def.size + (s.def.free ?? 0);
        radial(dCtx, p.x, p.z, outerR * 0.62, outerR * 1.06, 0.42);
        radial(sCtx, p.x, p.z, outerR * 0.56, outerR * 0.98, 0.22);
        radial(aCtx, p.x, p.z, s.def.size * 0.66, outerR * 1.02, 0.48);
      } else if (bauYardSlots?.has(s.def.id) && meadows?.has(s.def.id)) {
        // Weide: das Gras der Karte läuft durch, Trittspuren bringt das Modell selbst mit
        radial(aCtx, p.x, p.z, s.def.size * 0.5, s.def.size * 1.08, 0.1);
      } else if (bauYardSlots?.has(s.def.id) && earthYards?.has(s.def.id)) {
        // Gebäude mit eigenem Erdhof: ringsum unregelmäßig abgetreten, damit der Hof ohne Kreiskante ins Gras übergeht
        const R = s.def.size + (s.def.free ?? 0) * 0.6;
        radial(dCtx, p.x, p.z, R * 0.7, R * 1.3, 0.72);
        for (let i = 0; i < 9; i++) {
          const h = (k: number) => { const v = Math.sin(s.def.angle * 12.9898 + s.def.radius * 4.1414 + i * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
          const a = ((i + h(1) * 0.9) / 9) * Math.PI * 2, d = R * (0.78 + h(2) * 0.36), r = R * (0.24 + h(3) * 0.26);
          radial(dCtx, p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, r * 0.25, r * 1.25, 0.5 + h(4) * 0.35);
        }
        radial(aCtx, p.x, p.z, R * 0.3, R * 1.05, 0.2);
      } else {
        radial(dCtx, p.x, p.z, s.def.size * 0.65, s.def.size * 1.42, 0.72);
        radial(sCtx, p.x, p.z, s.def.size * 0.45, s.def.size * 1.05, 0.36);
        radial(aCtx, p.x, p.z, s.def.size * 0.25, s.def.size * 0.96, 0.32);
      }
    } else {
      // Baustelle: aufgewühlte Erde
      radial(dCtx, p.x, p.z, s.def.size * 0.5, s.def.size * 1.15, 0.58);
    }
  }
  for (const w of layout.walls) {
    if (w.status !== 'built') continue;
    dCtx.save();
    dCtx.filter = `blur(${Math.max(2, Math.round(0.9 * sc))}px)`;
    dCtx.strokeStyle = 'rgba(255,255,255,0.48)';
    dCtx.lineWidth = 3.2 * sc;
    dCtx.beginPath();
    dCtx.arc(size / 2, size / 2, w.radius * sc, 0, Math.PI * 2);
    dCtx.stroke();
    dCtx.restore();
    aCtx.save();
    aCtx.filter = `blur(${Math.max(1, Math.round(0.6 * sc))}px)`;
    aCtx.strokeStyle = 'rgba(255,255,255,0.28)';
    aCtx.lineWidth = 2.2 * sc;
    aCtx.beginPath();
    aCtx.arc(size / 2, size / 2, w.radius * sc, 0, Math.PI * 2);
    aCtx.stroke();
    aCtx.restore();
  }

  // Kanäle packen: R=dirt, G=road, B=sand, A=255-ao (1.0 = voll hell)
  const dDat = dCtx.getImageData(0, 0, size, size).data;
  const rDat = rCtx.getImageData(0, 0, size, size).data;
  const sDat = sCtx.getImageData(0, 0, size, size).data;
  const aDat = aCtx.getImageData(0, 0, size, size).data;
  const out = ctx.createImageData(size, size);
  const od = out.data;
  for (let i = 0; i < size * size; i++) {
    const k = i * 4;
    od[k] = dDat[k + 3];
    od[k + 1] = rDat[k + 3];
    od[k + 2] = sDat[k + 3];
    od[k + 3] = 255 - Math.min(180, aDat[k + 3]);
  }
  ctx.putImageData(out, 0, 0);
  assets.splatTex.needsUpdate = true;
  assets.terrainUniforms.uPaved.value = paved ? 1.0 : 0.0;
}

// ── Atmosphäre: Physikalischer Himmel, PMREM-IBL, Sonne/Mond, Sterne, Nebel ──

function buildNightSkyDome(nightFactor: number): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(540 * S, 28, 16);
  const pos = geo.attributes.position;
  const colors: number[] = [];
  const top = new THREE.Color(0x050a16);
  const mid = new THREE.Color(0x0e192e);
  const hor = new THREE.Color(0x1b2b44);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = THREE.MathUtils.clamp(pos.getY(i) / (540 * S), 0, 1);
    if (y < 0.26) c.copy(hor).lerp(mid, y / 0.26);
    else c.copy(mid).lerp(top, Math.min(1, (y - 0.26) / 0.55));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const dome = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false }),
  );
  dome.renderOrder = -2;
  g.add(dome);

  if (nightFactor > 0.35) {
    let seed = 4099;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const count = 420;
    const pts = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const sc = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(0.12 + rand() * 0.88);
      const r = 505 * S;
      pts[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pts[i * 3 + 1] = r * Math.cos(ph);
      pts[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      sc.setHSL(0.58 + (rand() - 0.5) * 0.14, 0.28, 0.72 + rand() * 0.28);
      cols[i * 3] = sc.r;
      cols[i * 3 + 1] = sc.g;
      cols[i * 3 + 2] = sc.b;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    sg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const stars = new THREE.Points(
      sg,
      new THREE.PointsMaterial({
        size: 2.2 * S,
        sizeAttenuation: true,
        vertexColors: true,
        transparent: true,
        opacity: Math.min(0.95, (nightFactor - 0.3) * 1.4),
        depthWrite: false,
        fog: false,
      }),
    );
    stars.renderOrder = -1;
    g.add(stars);

    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(14 * S, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xebf2ff, fog: false }),
    );
    moon.position.set(-255 * S, 295 * S, -245 * S);
    g.add(moon);
  }
  return g;
}

export function setupGrundAtmosphere(
  daylight: DaylightState,
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  lowPower: boolean,
  skipFireLight = false,
): void {
  const { nightFactor, duskFactor, sunDir, lightDir } = daylight;

  let envScene: THREE.Scene | null = null;
  if (nightFactor < 0.75) {
    const sky = new Sky();
    sky.scale.setScalar(920 * S);
    const u = sky.material.uniforms;
    u.turbidity.value = THREE.MathUtils.lerp(2.8, 8.6, duskFactor);
    u.rayleigh.value = THREE.MathUtils.lerp(1.45, 3.2, duskFactor);
    u.mieCoefficient.value = THREE.MathUtils.lerp(0.004, 0.012, duskFactor);
    u.mieDirectionalG.value = THREE.MathUtils.lerp(0.78, 0.88, duskFactor);
    u.sunPosition.value.copy(sunDir).multiplyScalar(400);
    scene.add(sky);

    envScene = new THREE.Scene();
    const envSky = new Sky();
    envSky.scale.setScalar(100);
    envSky.material.uniforms.turbidity.value = u.turbidity.value;
    envSky.material.uniforms.rayleigh.value = u.rayleigh.value;
    envSky.material.uniforms.mieCoefficient.value = u.mieCoefficient.value;
    envSky.material.uniforms.mieDirectionalG.value = u.mieDirectionalG.value;
    envSky.material.uniforms.sunPosition.value.copy(sunDir).multiplyScalar(100);
    envScene.add(envSky);
  } else {
    scene.add(buildNightSkyDome(nightFactor));
    envScene = new THREE.Scene();
    envScene.add(buildNightSkyDome(nightFactor));
  }

  // Dynamisches PMREM-Umgebungslicht (einmalig beim Start, 0 KB Download) – fein dosiert, damit KI-Texturen bei Tag nicht überstrahlen
  if (envScene) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = nightFactor > 0.75 ? 0.42 : duskFactor > 0.45 ? 0.36 : lowPower ? 0.20 : 0.22;
    pmrem.dispose();
  }

  // Sanfter Horizont-Dunst erst hinter der spielbaren Karte
  const fogDay = new THREE.Color(0xc2d5e3);
  const fogDusk = new THREE.Color(0xc07e58);
  const fogNight = new THREE.Color(0x101c32);
  const fogColor = fogDay.clone().lerp(fogDusk, duskFactor).lerp(fogNight, nightFactor);
  scene.background = fogColor;
  scene.fog = new THREE.Fog(fogColor, 235 * S, 540 * S);

  renderer.toneMappingExposure = nightFactor > 0.75 ? 1.18 : duskFactor > 0.45 ? 1.02 : 0.90;

  const hemiSky = new THREE.Color(0xa6ccf0).lerp(new THREE.Color(0xea9a68), duskFactor).lerp(new THREE.Color(0x5274b0), nightFactor);
  const hemiGnd = new THREE.Color(0x4d5d3b).lerp(new THREE.Color(0x463228), duskFactor).lerp(new THREE.Color(0x1d283a), nightFactor);
  const hemiIntensity = THREE.MathUtils.lerp(0.38, 0.60, nightFactor) + duskFactor * 0.08;
  scene.add(new THREE.HemisphereLight(hemiSky, hemiGnd, hemiIntensity));

  // Hauptlicht: ausgewogene Mittagssonne (ohne weiße Überbelichtung), goldene Dämmerung, silberblauer Mond
  const sunCol = new THREE.Color(0xfff4e0).lerp(new THREE.Color(0xff944c), duskFactor).lerp(new THREE.Color(0xa8c8f5), nightFactor);
  const sunIntensity = THREE.MathUtils.lerp(1.78, 2.08, duskFactor) * (1 - nightFactor * 0.38);
  const mainLight = new THREE.DirectionalLight(sunCol, sunIntensity);
  mainLight.position.copy(lightDir).multiplyScalar(160 * S);
  if (!lowPower) {
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.set(2048, 2048);
    const sh = MAP_R + 16;
    Object.assign(mainLight.shadow.camera, { left: -sh, right: sh, top: sh, bottom: -sh, near: 10, far: 380 * S });
    mainLight.shadow.bias = -0.00045;
    mainLight.shadow.normalBias = 0.035;
  } else {
    // Im Sparmodus ohne teure Schattenkarte (GPU-Entlastung auf schwachen Handys)
    mainLight.castShadow = false;
  }
  scene.add(mainLight);

  // Ab Dämmerung & Nacht: höchstens 2 warme Punktlichter (Kern + Lagerfeuer), Rest über günstige Glow-Sprites
  if (daylight.nightGlow > 0.25) {
    const g = daylight.nightGlow;
    const coreWarm = new THREE.PointLight(0xffa448, (lowPower ? 58 : 48) * g, 68 * (KERN_R / 26), 1.45);
    coreWarm.name = 'kernlicht';
    coreWarm.position.set(0, 8.5, 0);
    scene.add(coreWarm);
    if (!lowPower && !skipFireLight) {
      const fire = mapSlots.find((x) => x.id === 'k_fire');
      const fp = polar(fire?.angle ?? 209.2, fire?.radius ?? 11);
      const fireLight = new THREE.PointLight(0xff7d26, 36 * g, 34, 1.5);
      fireLight.position.set(fp.x, 3.0, fp.z);
      scene.add(fireLight);
    }
  }
}

// ── 5-fach PBR-Gelände-Material mit Welt-Splat-Maske & Dual-Scale Anti-Tiling ─

function createTerrainSplatMaterial(assets: GrundAssets): THREE.MeshStandardMaterial {
  const low = assets.lowPower;
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGrassDiff = { value: assets.textures.grass.diff };
    shader.uniforms.uDirtDiff = { value: assets.textures.dirt.diff };
    shader.uniforms.uSandDiff = { value: assets.textures.sand.diff };
    shader.uniforms.uRockDiff = { value: assets.textures.rock.diff };
    shader.uniforms.uCobbleDiff = { value: assets.textures.cobble.diff };
    shader.uniforms.uSplatMask = assets.terrainUniforms.uSplatMask;
    shader.uniforms.uPaved = assets.terrainUniforms.uPaved;

    if (!low) {
      shader.uniforms.uGrassRough = { value: assets.textures.grass.rough };
      shader.uniforms.uDirtRough = { value: assets.textures.dirt.rough };
      shader.uniforms.uRockRough = { value: assets.textures.rock.rough };
      shader.uniforms.uCobbleRough = { value: assets.textures.cobble.rough };
      shader.uniforms.uGrassNor = { value: assets.textures.grass.nor };
      shader.uniforms.uDirtNor = { value: assets.textures.dirt.nor };
      shader.uniforms.uRockNor = { value: assets.textures.rock.nor };
      shader.uniforms.uCobbleNor = { value: assets.textures.cobble.nor };
    }

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 aSplat;
        varying vec4 vSplat;
        varying vec3 vWorldPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vSplat = aSplat;
        vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uGrassDiff;
        uniform sampler2D uDirtDiff;
        uniform sampler2D uSandDiff;
        uniform sampler2D uRockDiff;
        uniform sampler2D uCobbleDiff;
        uniform sampler2D uSplatMask;
        uniform float uPaved;
        ${!low ? `
        uniform sampler2D uGrassRough;
        uniform sampler2D uDirtRough;
        uniform sampler2D uRockRough;
        uniform sampler2D uCobbleRough;
        uniform sampler2D uGrassNor;
        uniform sampler2D uDirtNor;
        uniform sampler2D uRockNor;
        uniform sampler2D uCobbleNor;` : ''}
        varying vec4 vSplat;
        varying vec3 vWorldPos;

        vec3 sampleDual(sampler2D tex, vec2 p, float s1, float s2) {
          vec2 uv1 = p * s1;
          vec2 uv2 = mat2(0.8, -0.6, 0.6, 0.8) * (p * s2);
          return mix(texture2D(tex, uv1).rgb, texture2D(tex, uv2).rgb, 0.42);
        }

        float hash2(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float vnoise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
            mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float fbm2(vec2 p) {
          float v = 0.0;
          float a = 0.55;
          mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
          for (int i = 0; i < 3; i++) {
            v += a * vnoise2(p);
            p = rot * p * 2.08 + vec2(17.3, 9.2);
            a *= 0.48;
          }
          return v;
        }`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec2 maskUv = (vWorldPos.xz + ${SPLAT_HALF.toFixed(1)}) / ${(SPLAT_HALF * 2).toFixed(1)};
        float inMask = step(0.002, maskUv.x) * step(maskUv.x, 0.998) * step(0.002, maskUv.y) * step(maskUv.y, 0.998);
        vec4 mSplat = mix(vec4(0.0, 0.0, 0.0, 1.0), texture2D(uSplatMask, clamp(maskUv, 0.0, 1.0)), inMask);

        // Organisches Rauschen zum Aufbrechen der Übergänge (Straßenränder, Dorfplatz, Kieshöfe, Wiesenfarben)
        float meadowFbm = fbm2(vWorldPos.xz * 0.022);
        float fineFbm = fbm2(vWorldPos.xz * 0.075 + vec2(3.7, -5.1));
        float edgeNoise = (fineFbm - 0.5) * 0.34;

        float wRoad = smoothstep(0.14, 0.72, mSplat.g + edgeNoise * 0.65);
        float wSand = smoothstep(0.12, 0.78, mSplat.b + edgeNoise * 0.55);
        float wDirt = clamp(max(vSplat.g, mSplat.r) + edgeNoise * 0.45, 0.0, 1.0);
        float wRock = clamp(vSplat.b + edgeNoise * 0.42 * step(0.04, vSplat.b), 0.0, 1.0);

        vec3 gCol = sampleDual(uGrassDiff, vWorldPos.xz, 0.095, 0.026);
        vec3 dCol = sampleDual(uDirtDiff, vWorldPos.xz, 0.095, 0.031);
        vec3 sCol = sampleDual(uSandDiff, vWorldPos.xz, 0.11, 0.034);
        vec3 rCol = sampleDual(uRockDiff, vWorldPos.xz, 0.052, 0.017);
        vec3 cCol = sampleDual(uCobbleDiff, vWorldPos.xz, 0.24, 0.095);

        // Organische europäische Wiesen-Variation (frisches Grün ↔ sonnige warme Wiese, keine runden Flecken)
        vec3 meadowTint = mix(vec3(0.88, 1.02, 0.82), vec3(1.06, 1.04, 0.84), smoothstep(0.28, 0.74, meadowFbm));
        meadowTint *= 0.94 + 0.12 * fineFbm;
        gCol *= meadowTint;
        dCol *= vec3(0.98, 0.92, 0.84);
        sCol *= vec3(1.02, 0.98, 0.89);
        rCol *= vec3(0.96, 0.95, 0.92);
        cCol *= vec3(1.02, 1.00, 0.95);

        // Straßen-Oberfläche: früh eingefahrener Lehm/Kies, ab Epoche 4 verwittertes Pflaster
        vec3 dirtRoadCol = mix(sCol * 0.88, dCol * 0.80, smoothstep(0.45, 0.85, mSplat.g));
        vec3 roadCol = mix(dirtRoadCol, cCol, uPaved);

        // Schicht-Mischung: Gras -> Erde/Waldboden -> Sand/Ufer -> Fels -> Straße/Platz
        vec3 terrainCol = mix(gCol, dCol, wDirt * 0.76);
        terrainCol = mix(terrainCol, sCol, wSand * 0.84);
        terrainCol = mix(terrainCol, rCol, clamp(wRock, 0.0, 0.96));
        terrainCol = mix(terrainCol, roadCol, wRoad * 0.94);

        // Kontakt-AO unter Gebäuden, Mauern & im Flussbett + leichte Höhen-Aufhellung auf Hügelkuppen
        float heightLift = 1.0 + clamp(vWorldPos.y * 0.008, -0.04, 0.08);
        float ao = min(vSplat.a, mSplat.a);
        diffuseColor.rgb *= terrainCol * heightLift * ao;`,
      );

    if (!low) {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          float gR = texture2D(uGrassRough, vWorldPos.xz * 0.095).r;
          float dR = texture2D(uDirtRough, vWorldPos.xz * 0.095).r;
          float rR = texture2D(uRockRough, vWorldPos.xz * 0.052).r;
          float cR = texture2D(uCobbleRough, vWorldPos.xz * 0.24).r;
          float roadR = mix(dR, cR, uPaved);
          float mixR = mix(mix(mix(gR, dR, wDirt * 0.75), rR, wRock), roadR, wRoad);
          roughnessFactor = clamp(0.68 + 0.30 * mixR, 0.62, 0.98);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          vec3 gN = texture2D(uGrassNor, vWorldPos.xz * 0.095).rgb * 2.0 - 1.0;
          vec3 dN = texture2D(uDirtNor, vWorldPos.xz * 0.095).rgb * 2.0 - 1.0;
          vec3 rN = texture2D(uRockNor, vWorldPos.xz * 0.052).rgb * 2.0 - 1.0;
          vec3 cN = texture2D(uCobbleNor, vWorldPos.xz * 0.24).rgb * 2.0 - 1.0;
          vec3 roadN = mix(dN, cN, uPaved);
          vec3 bN = normalize(mix(mix(mix(gN, dN, wDirt * 0.75), rN, wRock), roadN, wRoad));
          normal = normalize(normal + vec3(bN.x, 0.0, bN.y) * 0.36);`,
        );
    }
    cutLandHoles(shader);
  };
  mat.customProgramCacheKey = () => `grund-terrain-splat-${low ? 'low' : 'high'}`;
  return mat;
}

// ── Animiertes PBR-Flusswasser (Fresnel, Tiefenverlauf, Dual-Scroll, Ufersteine & Schilf) ──

/** Höhe des Wassers und wie weit es über `river.halfWidth` hinausreicht; Gebäude am Ufer richten sich danach (`bau/ufer.ts`). */
export const WATER_Y = -0.34;
export const RIVER_MARGIN = 1.0;

function buildGrundRiver(assets: GrundAssets, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();
  const points = mapLandscape.river.points.map(([a, r]) => polar(a, r));
  const halfWidth = mapLandscape.river.halfWidth;
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p.x, 0, p.z)));
  const segs = assets.lowPower ? 120 : 220;
  const hw = halfWidth + RIVER_MARGIN;
  const verts: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const nx = -tan.z;
    const nz = tan.x;
    verts.push(p.x - nx * hw, WATER_Y, p.z - nz * hw);
    verts.push(p.x + nx * hw, WATER_Y, p.z + nz * hw);
    uvs.push(0, t, 1, t);
    if (i < segs) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const deepCol = new THREE.Color(0x184b61)
    .lerp(new THREE.Color(0x4b424c), daylight.duskFactor * 0.62)
    .lerp(new THREE.Color(0x11243c), daylight.nightFactor);
  const shallowCol = new THREE.Color(0x4a7a74)
    .lerp(new THREE.Color(0x7d6556), daylight.duskFactor * 0.55)
    .lerp(new THREE.Color(0x1e3449), daylight.nightFactor);
  const skyTint = new THREE.Color(0xbcd8ee)
    .lerp(new THREE.Color(0xf2a062), daylight.duskFactor)
    .lerp(new THREE.Color(0x3a5882), daylight.nightFactor);

  const uTime = { value: 0 };
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.11,
    metalness: 0.22,
    envMapIntensity: assets.lowPower ? 0.9 : 1.75,
    transparent: true,
    opacity: 0.96,
  });

  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterNor = { value: assets.textures.waterNor };
    shader.uniforms.uTime = uTime;
    shader.uniforms.uDeepCol = { value: deepCol };
    shader.uniforms.uShallowCol = { value: shallowCol };
    shader.uniforms.uSkyTint = { value: skyTint };

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vRiverUv;\nvarying vec3 vWPos;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vRiverUv = uv;
        vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uWaterNor;
        uniform float uTime;
        uniform vec3 uDeepCol;
        uniform vec3 uShallowCol;
        uniform vec3 uSkyTint;
        varying vec2 vRiverUv;
        varying vec3 vWPos;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float bankDist = min(vRiverUv.x, 1.0 - vRiverUv.x) * 2.0; // 0 am Ufer, 1 in der Mitte
        float depth = smoothstep(0.06, 0.56, bankDist);
        vec3 baseWater = mix(uShallowCol, uDeepCol, depth);

        // Schlick-Fresnel für natürliche Himmels-/Lichtspiegelung im flachen Winkel
        vec3 viewDirW = normalize(cameraPosition - vWPos);
        float fresnel = pow(1.0 - max(0.0, viewDirW.y), 3.8);
        vec3 col = mix(baseWater, uSkyTint, fresnel * 0.36);

        // Sanfter Uferschaum / Lichtsaum
        float ripple = sin(vRiverUv.y * 165.0 - uTime * 2.1 + sin(vRiverUv.x * 24.0)) * 0.5 + 0.5;
        float foam = (1.0 - smoothstep(0.04, 0.19, bankDist)) * (0.28 + 0.35 * ripple);
        col = mix(col, uSkyTint * 1.12, foam * 0.40);

        diffuseColor.rgb = col;
        diffuseColor.a = smoothstep(0.0, 0.14, bankDist) * 0.94;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        vec2 uvA = vec2(vRiverUv.x * 1.8, vRiverUv.y * 22.0) + vec2(sin(uTime * 0.2) * 0.04, -uTime * 0.16);
        vec2 uvB = vec2(vRiverUv.x * 2.6 + 0.37, vRiverUv.y * 31.0) + vec2(-0.03 * uTime, -uTime * 0.11);
        vec3 nA = texture2D(uWaterNor, uvA).rgb * 2.0 - 1.0;
        vec3 nB = texture2D(uWaterNor, uvB).rgb * 2.0 - 1.0;
        vec3 wn = normalize(nA + nB);
        normal = normalize(normal + vec3(wn.x, 0.0, wn.y) * 0.46);`,
      );
  };
  waterMat.customProgramCacheKey = () => 'grund-river-pbr-v1';

  const waterMesh = new THREE.Mesh(geo, waterMat);
  waterMesh.receiveShadow = true;
  g.add(waterMesh);
  live(waterMesh);
  anims.push((t) => { uTime.value = t; });

  // Ufersteine & Schilfbüschel (InstancedMesh, im Sparmodus weggelassen für weniger Zeichenaufrufe)
  if (!assets.lowPower) {
    const stonePts: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number }> = [];
    const reedPts: Array<{ x: number; y: number; z: number; s: number; ry: number }> = [];
    let seed = 8821;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const sampleCount = 200;
    for (let i = 0; i < sampleCount; i++) {
      const t = 0.04 + (i / sampleCount) * 0.92;
      const p = curve.getPoint(t);
      const tan = curve.getTangent(t);
      const nx = -tan.z, nz = tan.x;
      for (const side of [-1, 1]) {
        const off = halfWidth + 0.4 + rand() * 2.2;
        const x = p.x + nx * side * off;
        const z = p.z + nz * side * off;
        const road = roadDistance(x, z);
        if (road.dist < road.half + 3.2) continue;
        if (flatSlots.some((s) => Math.hypot(x - s.x, z - s.z) < s.r)) continue;
        const y = grundHeightAt(x, z);
        if (rand() < 0.58) {
          const s = 0.24 + rand() * 0.46;
          stonePts.push({ x, y: y + s * 0.22, z, sx: s * (0.9 + rand() * 0.6), sy: s * (0.45 + rand() * 0.35), sz: s * (0.8 + rand() * 0.5), ry: rand() * Math.PI * 2 });
        }
        if (rand() < 0.65 && Math.hypot(x, z) < MAP_R + 43) {
          reedPts.push({ x: p.x + nx * side * (halfWidth + 0.1 + rand() * 1.4), y: y - 0.05, z: p.z + nz * side * (halfWidth + 0.1 + rand() * 1.4), s: 0.75 + rand() * 0.65, ry: rand() * Math.PI * 2 });
        }
      }
    }

    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const eu = new THREE.Euler();
    const vp = new THREE.Vector3();
    const vs = new THREE.Vector3();

    if (stonePts.length) {
      const rockGeo = new THREE.DodecahedronGeometry(1, 0);
      const rockMat = new THREE.MeshStandardMaterial({
        map: assets.textures.rock.diff,
        normalMap: assets.textures.rock.nor,
        roughness: 0.9,
        color: 0xa8a39a,
      });
      const im = new THREE.InstancedMesh(rockGeo, rockMat, stonePts.length);
      stonePts.forEach((s, i) => {
        q.setFromEuler(eu.set(i * 0.4, s.ry, i * 0.25));
        m4.compose(vp.set(s.x, s.y, s.z), q, vs.set(s.sx, s.sy, s.sz));
        im.setMatrixAt(i, m4);
      });
      im.receiveShadow = true;
      g.add(im);
    }

    if (reedPts.length) {
      const reedGeo = buildCrossedCardGeometry(1.15, 1.35, 3, true);
      const reedMat = new THREE.MeshStandardMaterial({
        map: assets.textures.reeds,
        alphaTest: 0.38,
        side: THREE.DoubleSide,
        roughness: 0.86,
        color: 0xd6d9be,
      });
      const im = new THREE.InstancedMesh(reedGeo, reedMat, reedPts.length);
      reedPts.forEach((r, i) => {
        q.setFromEuler(eu.set(0, r.ry, 0));
        m4.compose(vp.set(r.x, r.y, r.z), q, vs.set(r.s, r.s, r.s));
        im.setMatrixAt(i, m4);
      });
      im.receiveShadow = true;
      g.add(im);
    }
  }

  return g;
}

export function buildGrundTerrain(assets: GrundAssets, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();
  const segs = assets.lowPower ? 180 : 300;
  const geo = new THREE.PlaneGeometry(720 * S, 720 * S, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const splats = new Float32Array(pos.count * 4);
  const F = mapLandscape.forest;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const d = Math.hypot(x, z);
    const a = angleOf(x, z);
    const h = grundHeightAt(x, z);
    pos.setY(i, h);

    // Äußere Gewichte (außerhalb der Splat-Maske & Berge): R=Gras, G=Waldboden, B=Fels/Geröll, A=AO
    let wDirt = 0;
    let wRock = 0;
    let ao = 1.0;

    if (d > F.inner - 3 && d < F.outer + 8 && a > F.from - 3 && a < F.to + 3) {
      wDirt = 0.55;
      ao = 0.92;
    }
    // Berge & steile Hänge: Fels/Geröll ab Höhe > 6.5 m (Hügel bleiben grün/bewaldet, Gipfel werden felsig)
    if (h > 6.2) {
      const rock = THREE.MathUtils.clamp((h - 6.2) / 10.5, 0, 1);
      wRock = Math.pow(rock, 0.95);
      wDirt = Math.max(wDirt, (1 - rock) * rock * 1.45);
    }
    if (h < -0.2) ao = 0.72;

    splats[i * 4] = 1 - Math.max(wDirt, wRock);
    splats[i * 4 + 1] = wDirt;
    splats[i * 4 + 2] = wRock;
    splats[i * 4 + 3] = ao;
  }
  geo.setAttribute('aSplat', new THREE.BufferAttribute(splats, 4));
  geo.computeVertexNormals();

  const ground = new THREE.Mesh(geo, createTerrainSplatMaterial(assets));
  ground.receiveShadow = true;
  g.add(ground);

  g.add(buildGrundRiver(assets, daylight, anims));
  return g;
}

// ── Realistische Bäume, Büsche & Baumstümpfe (CC0-Blatt-/Nadel-Karten, InstancedMesh) ──

/** Baut gekreuzte, leicht gewölbte Laub-/Schilfkarten (UV 0..1, Normale nach außen/oben für weiches Licht). */
function buildCrossedCardGeometry(width: number, height: number, planes: number, bottomOrigin: boolean): THREE.BufferGeometry {
  const pos: number[] = [];
  const norm: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let base = 0;
  for (let p = 0; p < planes; p++) {
    const a = (p / planes) * Math.PI;
    const ca = Math.cos(a), sa = Math.sin(a);
    const y0 = bottomOrigin ? 0 : -height / 2;
    const y1 = y0 + height;
    const hw = width / 2;
    pos.push(
      -hw * ca, y0, -hw * sa,
      hw * ca, y0, hw * sa,
      hw * ca, y1, hw * sa,
      -hw * ca, y1, -hw * sa,
    );
    // Sanfte Aufwärts-Normale statt harter Flächennormale → gleichmäßige, realistische Krone ohne Schatten-Nähte
    norm.push(-sa * 0.35, 0.93, ca * 0.35, sa * 0.35, 0.93, -ca * 0.35, sa * 0.25, 0.96, -ca * 0.25, -sa * 0.25, 0.96, ca * 0.25);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    base += 4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

/** Hilfsfunktion: fügt eine orientierte, leicht gewölbte Laub-Karte mit gebackenem Vertex-AO zu einem Buffer hinzu. */
function appendFoliageCard(
  pos: number[], norm: number[], uv: number[], col: number[], idx: number[],
  cx: number, cy: number, cz: number,
  radius: number,
  rotX: number, rotY: number, rotZ: number,
  aoCenter: number, aoEdge: number,
) {
  const base = pos.length / 3;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, rotZ));
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  // 5 Vertices (Mitte leicht aufgewölbt + 4 Ecken) → 4 Dreiecke, natürliche Wölbung statt flacher Pappe!
  const pts: Array<[number, number, number, number, number, number]> = [
    [0, radius * 0.22, 0, 0.5, 0.5, aoCenter],
    [-radius, 0, -radius, 0, 0, aoEdge],
    [radius, 0, -radius, 1, 0, aoEdge],
    [radius, 0, radius, 1, 1, aoEdge],
    [-radius, 0, radius, 0, 1, aoEdge],
  ];
  for (const [lx, ly, lz, u, vv, ao] of pts) {
    v.set(lx, ly, lz).applyQuaternion(q);
    pos.push(cx + v.x, cy + v.y, cz + v.z);
    // Kugelförmige Krone-Normale nach außen/oben → weiches PBR-Volumen
    n.set(cx + v.x, Math.max(0.3, cy + v.y - 1.2), cz + v.z).normalize();
    norm.push(n.x, n.y, n.z);
    uv.push(u, vv);
    col.push(ao, ao, ao);
  }
  idx.push(base, base + 1, base + 2, base, base + 2, base + 3, base, base + 3, base + 4, base, base + 4, base + 1);
}

interface TreeTemplates {
  pineTrunk: THREE.BufferGeometry;
  pineCrown: THREE.BufferGeometry;
  oakTrunk: THREE.BufferGeometry;
  oakCrown: THREE.BufferGeometry;
  bushCrown: THREE.BufferGeometry;
  stumpBark: THREE.BufferGeometry;
  stumpTop: THREE.BufferGeometry;
  farPine: THREE.BufferGeometry;
  farOak: THREE.BufferGeometry;
}

let cachedTreeTemplates: TreeTemplates | null = null;

function getTreeTemplates(): TreeTemplates {
  if (cachedTreeTemplates) return cachedTreeTemplates;

  // 1. Nadelbaum (Fichte/Tanne): verjüngter Rindenstamm + 6 gestufte Ast-Etagen mit echten Tannenzweig-Karten
  const pineTrunk = new THREE.CylinderGeometry(0.08, 0.26, 4.6, 6, 1);
  pineTrunk.translate(0, 2.3, 0);

  const pPos: number[] = [], pNor: number[] = [], pUv: number[] = [], pCol: number[] = [], pIdx: number[] = [];
  const tiers = [
    { y: 1.55, r: 1.85, tilt: 0.36, count: 4, ao: 0.62 },
    { y: 2.35, r: 1.62, tilt: 0.34, count: 4, ao: 0.72 },
    { y: 3.15, r: 1.36, tilt: 0.30, count: 4, ao: 0.82 },
    { y: 3.90, r: 1.05, tilt: 0.28, count: 3, ao: 0.90 },
    { y: 4.55, r: 0.76, tilt: 0.24, count: 3, ao: 0.97 },
    { y: 5.10, r: 0.52, tilt: 0.15, count: 2, ao: 1.04 },
  ];
  tiers.forEach((tier, ti) => {
    for (let k = 0; k < tier.count; k++) {
      const a = (k / tier.count) * Math.PI * 2 + ti * 0.75;
      const off = tier.r * 0.24;
      appendFoliageCard(
        pPos, pNor, pUv, pCol, pIdx,
        Math.cos(a) * off, tier.y, Math.sin(a) * off,
        tier.r,
        tier.tilt * Math.sin(a), a, -tier.tilt * Math.cos(a),
        tier.ao * 0.92, tier.ao,
      );
    }
  });
  const pineCrown = new THREE.BufferGeometry();
  pineCrown.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3));
  pineCrown.setAttribute('normal', new THREE.Float32BufferAttribute(pNor, 3));
  pineCrown.setAttribute('uv', new THREE.Float32BufferAttribute(pUv, 2));
  pineCrown.setAttribute('color', new THREE.Float32BufferAttribute(pCol, 3));
  pineCrown.setIndex(pIdx);

  // 2. Laubbaum (Eiche/Buche): kräftiger Stamm mit Gabel-Ästen + 14 räumlich angeordnete Laub-Büschel-Karten
  const oakTrunk = new THREE.CylinderGeometry(0.18, 0.34, 2.7, 6, 1);
  oakTrunk.translate(0, 1.35, 0);

  const oPos: number[] = [], oNor: number[] = [], oUv: number[] = [], oCol: number[] = [], oIdx: number[] = [];
  const lobes: Array<[number, number, number, number, number]> = [
    // [x, y, z, radius, ao]
    [0, 4.15, 0, 1.45, 1.02],
    [0.95, 3.55, 0.45, 1.32, 0.92],
    [-0.90, 3.65, 0.55, 1.28, 0.94],
    [0.35, 3.50, -0.95, 1.30, 0.90],
    [-0.65, 3.35, -0.78, 1.24, 0.86],
    [1.18, 2.85, -0.35, 1.15, 0.78],
    [-1.12, 2.90, -0.15, 1.16, 0.80],
    [0.15, 2.80, 1.12, 1.18, 0.82],
    [-0.25, 2.75, -1.08, 1.12, 0.76],
    [0.65, 3.85, -0.45, 1.18, 0.98],
    [-0.55, 3.90, 0.35, 1.15, 1.0],
  ];
  lobes.forEach(([lx, ly, lz, lr, ao], li) => {
    // Je Krone-Lappen 2 gekreuzte, schräg geneigte Blatt-Karten für volles 3D-Volumen aus jedem Winkel
    appendFoliageCard(oPos, oNor, oUv, oCol, oIdx, lx, ly, lz, lr, 0.32 + (li % 3) * 0.14, li * 1.1, -0.28, ao * 0.88, ao);
    appendFoliageCard(oPos, oNor, oUv, oCol, oIdx, lx, ly + 0.08, lz, lr * 0.94, 0.95, li * 1.1 + 1.57, 0.25, ao * 0.84, ao);
  });
  const oakCrown = new THREE.BufferGeometry();
  oakCrown.setAttribute('position', new THREE.Float32BufferAttribute(oPos, 3));
  oakCrown.setAttribute('normal', new THREE.Float32BufferAttribute(oNor, 3));
  oakCrown.setAttribute('uv', new THREE.Float32BufferAttribute(oUv, 2));
  oakCrown.setAttribute('color', new THREE.Float32BufferAttribute(oCol, 3));
  oakCrown.setIndex(oIdx);

  // 3. Busch / Unterholz: 5 niedrige gekreuzte Blatt-Karten
  const bPos: number[] = [], bNor: number[] = [], bUv: number[] = [], bCol: number[] = [], bIdx: number[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    appendFoliageCard(bPos, bNor, bUv, bCol, bIdx, Math.cos(a) * 0.35, 0.55, Math.sin(a) * 0.35, 0.78, 0.55, a, 0.25, 0.78, 0.95);
  }
  appendFoliageCard(bPos, bNor, bUv, bCol, bIdx, 0, 0.78, 0, 0.82, 0.15, 0.5, -0.12, 0.92, 1.02);
  const bushCrown = new THREE.BufferGeometry();
  bushCrown.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
  bushCrown.setAttribute('normal', new THREE.Float32BufferAttribute(bNor, 3));
  bushCrown.setAttribute('uv', new THREE.Float32BufferAttribute(bUv, 2));
  bushCrown.setAttribute('color', new THREE.Float32BufferAttribute(bCol, 3));
  bushCrown.setIndex(bIdx);

  // 4. Realistischer Baumstumpf: Rinden-Zylinder + helle Schnittfläche oben
  const stumpBark = new THREE.CylinderGeometry(0.32, 0.44, 0.52, 7, 1, true);
  stumpBark.translate(0, 0.24, 0);
  const stumpTop = new THREE.CircleGeometry(0.32, 7);
  stumpTop.rotateX(-Math.PI / 2);
  stumpTop.translate(0, 0.50, 0);

  // 5. Fern-LOD-Bäume (nur 12 Dreiecke pro Baum, aber mit denselben echten Blatt-/Nadel-Karten!)
  const farPine = buildCrossedCardGeometry(3.4, 5.2, 3, true);
  const farOak = buildCrossedCardGeometry(3.8, 4.4, 3, true);

  cachedTreeTemplates = { pineTrunk, pineCrown, oakTrunk, oakCrown, bushCrown, stumpBark, stumpTop, farPine, farOak };
  return cachedTreeTemplates;
}

function buildRealisticTreeInstances(
  assets: GrundAssets,
  points: Array<{ x: number; y: number; z: number; s: number }>,
  castShadow: boolean,
): THREE.Group {
  const g = new THREE.Group();
  if (!points.length) return g;

  const tpl = getTreeTemplates();
  const pinePts: typeof points = [];
  const oakPts: typeof points = [];
  points.forEach((p, i) => (i % 3 === 0 ? oakPts : pinePts).push(p));

  const barkMat = new THREE.MeshStandardMaterial({
    map: assets.textures.bark.diff,
    normalMap: assets.textures.bark.nor,
    roughness: 0.92,
    color: 0xb8a898,
  });
  const pineMat = new THREE.MeshStandardMaterial({
    map: assets.textures.pineBough,
    alphaTest: 0.40,
    side: THREE.DoubleSide,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.0,
  });
  const oakMat = new THREE.MeshStandardMaterial({
    map: assets.textures.oakCluster,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.0,
  });

  const pineTints = [0xcad8c2, 0xb8cca8, 0xd4dec8, 0xa8be9c, 0xc2d2b4];
  const oakTints = [0xd6e2c0, 0xc4d4a8, 0xe4dda4, 0xb8cc9e, 0xd0dcaf];

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const vp = new THREE.Vector3();
  const vs = new THREE.Vector3();
  const col = new THREE.Color();

  const emit = (pts: typeof points, trunkGeo: THREE.BufferGeometry, crownGeo: THREE.BufferGeometry, crownMat: THREE.Material, tints: number[]) => {
    if (!pts.length) return;
    const trunks = new THREE.InstancedMesh(trunkGeo, barkMat, pts.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, pts.length);
    pts.forEach((p, i) => {
      q.setFromEuler(e.set(0, (i * 2.39996) % (Math.PI * 2), 0));
      vp.set(p.x, p.y, p.z);
      const sy = p.s * (0.90 + (i % 5) * 0.06);
      vs.set(p.s, sy, p.s);
      m4.compose(vp, q, vs);
      trunks.setMatrixAt(i, m4);
      crowns.setMatrixAt(i, m4);
      crowns.setColorAt(i, col.setHex(tints[i % tints.length]));
    });
    trunks.userData.sharedGeo = true;
    crowns.userData.sharedGeo = true;
    trunks.castShadow = castShadow;
    trunks.receiveShadow = true;
    crowns.castShadow = castShadow;
    crowns.receiveShadow = true;
    g.add(trunks, crowns);
  };

  emit(pinePts, tpl.pineTrunk, tpl.pineCrown, pineMat, pineTints);
  emit(oakPts, tpl.oakTrunk, tpl.oakCrown, oakMat, oakTints);
  return g;
}

function buildBushInstances(
  assets: GrundAssets,
  points: Array<{ x: number; y: number; z: number; s: number }>,
): THREE.Group {
  const g = new THREE.Group();
  if (!points.length) return g;
  const tpl = getTreeTemplates();
  const bushMat = new THREE.MeshStandardMaterial({
    map: assets.textures.oakCluster,
    alphaTest: 0.44,
    side: THREE.DoubleSide,
    vertexColors: true,
    roughness: 0.88,
  });
  const im = new THREE.InstancedMesh(tpl.bushCrown, bushMat, points.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const vp = new THREE.Vector3();
  const vs = new THREE.Vector3();
  const col = new THREE.Color();
  const tints = [0xbccca0, 0xaec292, 0xcad4a4, 0x9eb486];
  points.forEach((p, i) => {
    q.setFromEuler(e.set(0, i * 1.9, 0));
    m4.compose(vp.set(p.x, p.y, p.z), q, vs.set(p.s, p.s * 0.85, p.s));
    im.setMatrixAt(i, m4);
    im.setColorAt(i, col.setHex(tints[i % tints.length]));
  });
  im.userData.sharedGeo = true;
  im.receiveShadow = true;
  g.add(im);
  return g;
}

export function buildGrundForest(
  assets: GrundAssets,
  spots: Array<{ x: number; z: number; s: number }>,
  share: number,
): THREE.Group {
  const n = Math.round(spots.length * THREE.MathUtils.clamp(share, 0, 1));
  const standing = spots.slice(0, n).map((p) => ({ ...p, y: grundGroundY(p.x, p.z) - 0.08 }));
  const g = buildRealisticTreeInstances(assets, standing, !assets.lowPower);

  // Unterholz/Büsche unter den stehenden Bäumen (im Sparmodus weggelassen für weniger Zeichenaufrufe)
  if (!assets.lowPower) {
    const bushes: Array<{ x: number; y: number; z: number; s: number }> = [];
    for (let i = 0; i < standing.length; i += 3) {
      const p = standing[i];
      const ang = i * 2.1;
      const bx = p.x + Math.cos(ang) * 1.35;
      const bz = p.z + Math.sin(ang) * 1.35;
      bushes.push({ x: bx, y: grundGroundY(bx, bz) - 0.06, z: bz, s: 0.72 + (i % 3) * 0.18 });
    }
    g.add(buildBushInstances(assets, bushes));
  }

  // Baumstümpfe, wo der Wald geschrumpft ist
  const stumps = spots.length - n;
  if (stumps > 0) {
    const tpl = getTreeTemplates();
    const count = Math.min(stumps, assets.lowPower ? 45 : 90);
    const barkMat = new THREE.MeshStandardMaterial({ map: assets.textures.bark.diff, roughness: 0.92, color: 0xb09f8e });
    const topMat = new THREE.MeshStandardMaterial({ map: assets.textures.wood.diff, roughness: 0.86, color: 0xd9bf94 });
    const imBark = new THREE.InstancedMesh(tpl.stumpBark, barkMat, count);
    const imTop = new THREE.InstancedMesh(tpl.stumpTop, topMat, count);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const vp = new THREE.Vector3();
    const vs = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const p = spots[spots.length - 1 - i];
      q.setFromEuler(e.set(0, i * 1.7, 0));
      vp.set(p.x, grundGroundY(p.x, p.z) - 0.04, p.z);
      vs.setScalar(0.85 + (i % 3) * 0.16);
      m4.compose(vp, q, vs);
      imBark.setMatrixAt(i, m4);
      imTop.setMatrixAt(i, m4);
    }
    imBark.userData.sharedGeo = true;
    imTop.userData.sharedGeo = true;
    imBark.castShadow = !assets.lowPower;
    imBark.receiveShadow = true;
    imTop.receiveShadow = true;
    g.add(imBark, imTop);
  }
  return g;
}

export function buildGrundWilds(
  assets: GrundAssets,
  seed: number,
  inner: number,
  outer: number,
  count: number,
  avoid: (x: number, z: number) => boolean,
): THREE.Group {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const target = assets.lowPower ? Math.round(count * 0.38) : Math.round(count * 0.72);
  const nearPts: Array<{ x: number; y: number; z: number; s: number }> = [];
  const farPinePts: Array<{ x: number; y: number; z: number; s: number }> = [];
  const farOakPts: Array<{ x: number; y: number; z: number; s: number }> = [];
  const bushPts: Array<{ x: number; y: number; z: number; s: number }> = [];
  const lodDist = (assets.lowPower ? 132 : 165) * S;

  for (let i = 0; i < count * 3 && nearPts.length + farPinePts.length + farOakPts.length < target; i++) {
    const a = rand() * Math.PI * 2;
    const d = inner + Math.sqrt(rand()) * (outer - inner);
    const x = Math.sin(a) * d;
    const z = -Math.cos(a) * d;
    if (avoid(x, z)) continue;
    const y = grundHeightAt(x, z) - 0.12;
    const pt = { x, y, z, s: 0.92 + rand() * 0.85 };
    if (d < lodDist) {
      nearPts.push(pt);
      if (!assets.lowPower && rand() < 0.32) {
        bushPts.push({ x: x + (rand() - 0.5) * 3.2, y: y + 0.04, z: z + (rand() - 0.5) * 3.2, s: 0.75 + rand() * 0.55 });
      }
    } else if (i % 3 === 0) {
      farOakPts.push(pt);
    } else {
      farPinePts.push(pt);
    }
  }

  const g = new THREE.Group();
  g.add(buildRealisticTreeInstances(assets, nearPts, !assets.lowPower));
  g.add(buildBushInstances(assets, bushPts));

  // Fern-LOD mit denselben echten Laub-/Nadel-Karten (keine digitalen Kegel!)
  const tpl = getTreeTemplates();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const vp = new THREE.Vector3();
  const vs = new THREE.Vector3();
  const col = new THREE.Color();

  const emitFar = (pts: typeof farPinePts, geo: THREE.BufferGeometry, tex: THREE.Texture, tints: number[]) => {
    if (!pts.length) return;
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.90,
    });
    const im = new THREE.InstancedMesh(geo, mat, pts.length);
    pts.forEach((p, i) => {
      q.setFromEuler(e.set(0, i * 1.9, 0));
      m4.compose(vp.set(p.x, p.y, p.z), q, vs.set(p.s, p.s * (0.9 + (i % 3) * 0.08), p.s));
      im.setMatrixAt(i, m4);
      im.setColorAt(i, col.setHex(tints[i % tints.length]));
    });
    im.userData.sharedGeo = true;
    im.receiveShadow = true;
    g.add(im);
  };
  emitFar(farPinePts, tpl.farPine, assets.textures.pineBough, [0x9bb392, 0x8ea684, 0xa8be9a]);
  emitFar(farOakPts, tpl.farOak, assets.textures.oakCluster, [0xaec296, 0x9eb288, 0xbec68e]);

  return g;
}

// ── Brücken, Gleise, Weglaternen, Lagerfeuer-Flammen & warme Nacht-Glow-Sprites ─

function buildGrundBridge(x: number, z: number, angleDeg: number, length: number, paved: boolean, assets: GrundAssets): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: assets.textures.wood.diff, normalMap: assets.textures.wood.nor, roughness: 0.88, color: 0xb89f82 });
  const barkMat = new THREE.MeshStandardMaterial({ map: assets.textures.bark.diff, roughness: 0.92, color: 0x9a846e });

  if (!paved) {
    // Frühe Epochen: rustikale Holzbrücke aus Bohlen und Baumstämmen
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, length + 2.2), woodMat);
    deck.position.y = 0.38;
    deck.castShadow = !assets.lowPower;
    deck.receiveShadow = true;
    g.add(deck);
    for (const sx of [-1.55, 1.55]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, length + 2.0, 5), barkMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(sx, 0.98, 0);
      g.add(rail);
      for (const sz of [-length * 0.42, -length * 0.14, length * 0.14, length * 0.42]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.65, 5), barkMat);
        post.position.set(sx, 0.35, sz);
        g.add(post);
      }
    }
  } else {
    // Ab Epoche 4: verwitterte Steinbrücke mit Brüstung und Pfeilern
    const deckMat = new THREE.MeshStandardMaterial({ map: assets.textures.cobble.diff, normalMap: assets.textures.cobble.nor, roughness: 0.88, color: 0xd4cec4 });
    const stoneMat = new THREE.MeshStandardMaterial({ map: assets.textures.stonewall.diff, normalMap: assets.textures.stonewall.nor, roughness: 0.90, color: 0xc4beb4 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.36, length + 2.4), deckMat);
    deck.position.y = 0.48;
    deck.castShadow = !assets.lowPower;
    deck.receiveShadow = true;
    g.add(deck);
    for (const sx of [-1.75, 1.75]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.74, length + 2.4), stoneMat);
      rail.position.set(sx, 0.95, 0);
      rail.castShadow = !assets.lowPower;
      rail.receiveShadow = true;
      g.add(rail);
    }
    for (const sz of [-length * 0.32, 0, length * 0.32]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.2, 0.95), stoneMat);
      pier.position.set(0, -0.5, sz);
      g.add(pier);
    }
  }
  g.position.set(x, 0, z);
  g.rotation.y = -(angleDeg * Math.PI) / 180;
  return g;
}

export function buildGrundRoadsAndGlows(
  assets: GrundAssets,
  daylight: DaylightState,
  layout: MapLayout,
  anims: Anim[],
  skipGlowSlots?: ReadonlySet<string>,
): THREE.Group {
  const g = new THREE.Group();
  const R = mapLandscape.roads;
  const { paved, rail } = layout.land;

  // Brücken & Eisenbahn-Schienen (Straßenbelag selbst liegt weich im Gelände-Shader!)
  const sleeperMatrices: THREE.Matrix4[] = [];
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const eu = new THREE.Euler();
  const vp = new THREE.Vector3();
  const vOne = new THREE.Vector3(1, 1, 1);

  for (const a of R.axes) {
    const gate = a === R.gate;
    const from = mapLandscape.kernRoads.includes(a) ? HALL_R + 1.2 : mapWalls[0].radius + 0.4;
    const to = gate ? MAP_R * 1.21 : MAP_R;
    const len = to - from;

    if (rail && R.railAxes.includes(a)) {
      const railMat = new THREE.MeshStandardMaterial({ color: 0x52565c, metalness: 0.82, roughness: 0.38 });
      for (const off of [-0.46, 0.46]) {
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, len), railMat);
        const mid = polar(a, from + len / 2);
        const n = polar(a + 90, off);
        t.position.set(mid.x + n.x, 0.11, mid.z + n.z);
        t.rotation.y = -(a * Math.PI) / 180;
        g.add(t);
      }
      q.setFromEuler(eu.set(0, -(a * Math.PI) / 180, 0));
      for (let r = from + 1; r < to; r += 1.4) {
        const sp = polar(a, r);
        m4.compose(vp.set(sp.x, 0.04, sp.z), q, vOne);
        sleeperMatrices.push(m4.clone());
      }
    }

    let best = { r: 0, d: Infinity };
    for (let r = from; r < to; r += 0.5) {
      const p2 = polar(a, r);
      const d = riverDistance(p2.x, p2.z);
      if (d < best.d) best = { r, d };
    }
    if (best.d < mapLandscape.river.halfWidth) {
      const b = polar(a, best.r);
      g.add(buildGrundBridge(b.x, b.z, a, mapLandscape.river.halfWidth * 2 + 4, paved, assets));
    }
  }

  if (sleeperMatrices.length) {
    const sleeperGeo = new THREE.BoxGeometry(1.35, 0.06, 0.22);
    const sleeperMat = new THREE.MeshStandardMaterial({ map: assets.textures.wood.diff, roughness: 0.92, color: 0x5c4430 });
    const im = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperMatrices.length);
    sleeperMatrices.forEach((mat, i) => im.setMatrixAt(i, mat));
    g.add(im);
  }

  // Weglaternen (ab Epoche 3 oder im Kern-Ring) + warme Nacht-Glow-Sprites (1 Zeichenaufruf für alle!)
  const glowPositions: Array<{ x: number; y: number; z: number; size: number }> = [];
  const lanternPositions: Array<{ x: number; z: number }> = [];
  if (layout.age >= 2) {
    for (let i = 0; i < 8; i++) lanternPositions.push(polar(i * 45 + 14, KERN_RING_ROAD - 0.9));
  }
  if (paved) {
    for (const a of R.axes) {
      for (const r of [KERN_R + 12, (KERN_R + STADT_R) / 2, STADT_R + 15, (STADT_R + MAP_R) / 2]) {
        const p = polar(a, r);
        if (riverDistance(p.x, p.z) < mapLandscape.river.halfWidth + 3.2) continue;
        const side = polar(a + 90, 1.9);
        lanternPositions.push({ x: p.x + side.x, z: p.z + side.z });
      }
    }
  }

  const glow = daylight.nightGlow;
  if (lanternPositions.length && (!assets.lowPower || glow > 0.18)) {
    const postGeo = new THREE.CylinderGeometry(0.07, 0.10, 2.6, 5);
    postGeo.translate(0, 1.3, 0);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x3b342d, roughness: 0.72, metalness: 0.35 });
    const posts = new THREE.InstancedMesh(postGeo, postMat, lanternPositions.length);
    const bulbGeo = new THREE.SphereGeometry(0.22, 6, 5);
    bulbGeo.translate(0, 2.68, 0);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: glow > 0.18 ? 0xffd88a : 0xd6d2c4,
      emissive: 0xff9f38,
      emissiveIntensity: glow * 3.6,
      roughness: 0.25,
    });
    const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lanternPositions.length);
    lanternPositions.forEach((p, i) => {
      const gy = grundGroundY(p.x, p.z);
      m4.makeTranslation(p.x, gy, p.z);
      posts.setMatrixAt(i, m4);
      bulbs.setMatrixAt(i, m4);
      if (glow > 0.18) glowPositions.push({ x: p.x, y: gy + 2.75, z: p.z, size: 2.8 });
    });
    posts.castShadow = !assets.lowPower;
    g.add(posts, bulbs);
  }

  // Lagerfeuer / Ahnenfeuer: sanfte flackernde Flamme + warmer Feuerschein auch auf den KI-Modellen
  for (const s of layout.slots) {
    if (s.status !== 'built') continue;
    if (skipGlowSlots?.has(s.def.id)) continue;
    const p = polar(s.def.angle, s.def.radius);
    const gy = grundGroundY(p.x, p.z);
    if (s.def.model === 'campfire' || s.def.model === 'ancestorfire') {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.36, 0.95, 7),
        new THREE.MeshStandardMaterial({
          color: 0xffb242,
          emissive: 0xff6b14,
          emissiveIntensity: 2.2 + glow * 2.5,
          roughness: 0.3,
          transparent: true,
          opacity: 0.92,
        }),
      );
      flame.position.set(p.x, gy + 0.85, p.z);
      g.add(flame);
      live(flame);
      anims.push((t) => {
        flame.scale.set(1 + Math.sin(t * 11) * 0.13, 1 + Math.sin(t * 15 + 1.1) * 0.2, 1 + Math.cos(t * 10) * 0.13);
      });
      glowPositions.push({ x: p.x, y: gy + 1.15, z: p.z, size: 3.4 + glow * 2.4 });
    } else if (glow > 0.18) {
      // Warmer Fenster-/Eingangs-Schein an gebauten Gebäuden (günstiger Glow-Sprite statt vieler Punktlichter!)
      const toCenter = s.def.radius > 0 ? polar(s.def.angle + 180, s.def.size * 0.42) : { x: 0, z: 2.2 };
      glowPositions.push({
        x: p.x + toCenter.x,
        y: gy + Math.min(2.6, s.def.size * 0.55),
        z: p.z + toCenter.z,
        size: Math.min(4.6, 2.1 + s.def.size * 0.45),
      });
    }
  }

  // Alle warmen Lichtscheine als EIN einziges Points-Objekt mit weicher Radial-Textur (1 Zeichenaufruf!)
  if (glowPositions.length) {
    const pts = new Float32Array(glowPositions.length * 3);
    const sizes = new Float32Array(glowPositions.length);
    glowPositions.forEach((gp, i) => {
      pts[i * 3] = gp.x;
      pts[i * 3 + 1] = gp.y;
      pts[i * 3 + 2] = gp.z;
      sizes[i] = gp.size;
    });
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const avgSize = sizes.reduce((a, b) => a + b, 0) / sizes.length;
    const glowMat = new THREE.PointsMaterial({
      map: assets.textures.glowTex,
      color: 0xffb858,
      size: avgSize * 2.2,
      sizeAttenuation: true,
      transparent: true,
      opacity: Math.max(0.42, glow * 0.86),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halos = new THREE.Points(pGeo, glowMat);
    live(halos);
    g.add(halos);
  }

  return g;
}

// ── Realistische Mauern (Holzpalisade mit Rinde, verwitterte Steinmauer, Energiefeld) ──

export function buildGrundWall(
  assets: GrundAssets,
  radius: number,
  material: WallMaterial,
  level: number,
  details: Array<'crenels' | 'bell' | 'repair'>,
  anims: Anim[],
  gateDegs: number[] = [180],
): THREE.Group {
  const g = new THREE.Group();
  const hScale = 0.88 + Math.min(level, 10) * 0.04;
  // Phase 6.5.5: mehrere Tore; Öffnung in Metern, damit sie auf jeder Mauergröße gleich breit ist
  const gateHalf = GATE_HALF / radius;
  const gates = [...gateDegs].sort((a, b) => a - b).map((d) => (d * Math.PI) / 180);
  const TAU = Math.PI * 2;
  const angDist = (a: number, b: number) => { const d = Math.abs(((a - b) % TAU + TAU) % TAU); return Math.min(d, TAU - d); };
  const inGate = (a: number) => gates.some((x) => angDist(a, x) < gateHalf);
  // Mauerstücke zwischen den Toren als [a0, a1] (Bogenmaß, Winkel wie `polar`: 0 = Norden, im Uhrzeigersinn)
  const segments = gates.map((x, i) => {
    const next = i + 1 < gates.length ? gates[i + 1] : gates[0] + TAU;
    return [x + gateHalf, next - gateHalf] as const;
  });
  const mtx = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const eu = new THREE.Euler();
  const vp = new THREE.Vector3();
  const vs = new THREE.Vector3();

  const isField = material === 'forcefield' || material === 'ward';
  const isStakes = material === 'palisade' || material === 'earth';
  const height = (isStakes ? 2.6 : isField ? 4.4 : 3.4) * hScale;

  const barkMat = new THREE.MeshStandardMaterial({ map: assets.textures.bark.diff, normalMap: assets.textures.bark.nor, roughness: 0.92, color: 0xa4886c });
  const woodMat = new THREE.MeshStandardMaterial({ map: assets.textures.wood.diff, normalMap: assets.textures.wood.nor, roughness: 0.88, color: 0xb89668 });
  const stoneColor = material === 'bunker' ? 0x8e9296 : material === 'castle' ? 0xb5afa4 : 0xc8c0b2;
  const stoneMat = new THREE.MeshStandardMaterial({ map: assets.textures.stonewall.diff, normalMap: assets.textures.stonewall.nor, roughness: 0.90, color: stoneColor });

  if (isField) {
    const fc = material === 'ward' ? 0x8f6bff : 0x45c8ff;
    const fMat = new THREE.MeshStandardMaterial({
      color: fc, emissive: fc, emissiveIntensity: 1.1, transparent: true, opacity: 0.28, side: THREE.DoubleSide, roughness: 0.2,
    });
    const field = new THREE.Group();
    for (const [a0, a1] of segments) {
      // Zylinder: x = r·sin θ, z = r·cos θ; `polar`: x = r·sin a, z = −r·cos a → θ = π − a
      const seg = Math.max(4, Math.round((96 * (a1 - a0)) / TAU));
      const geo = new THREE.CylinderGeometry(radius, radius, height, seg, 1, true, Math.PI - a1, a1 - a0);
      geo.translate(0, height / 2, 0);
      field.add(new THREE.Mesh(geo, fMat));
    }
    g.add(field);
    live(field);
    anims.push((t) => { field.scale.y = 1 + Math.sin(t * 1.5) * 0.03; });
    const base = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.36, 5, 96), new THREE.MeshStandardMaterial({ color: 0x5c626c, metalness: 0.72, roughness: 0.35 }));
    base.rotation.x = Math.PI / 2;
    g.add(base);
  } else if (isStakes) {
    const n = Math.round((radius * 2 * Math.PI) / 0.58);
    const geo = new THREE.CylinderGeometry(0.21, 0.26, height, 6);
    geo.translate(0, height / 2, 0);
    const tip = new THREE.ConeGeometry(0.21, 0.58, 6);
    tip.translate(0, height + 0.28, 0);
    const im = new THREE.InstancedMesh(geo, barkMat, n);
    const it = new THREE.InstancedMesh(tip, woodMat, n);
    let k = 0;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      if (inGate(a)) continue;
      const sy = 0.88 + ((i * 7) % 5) * 0.045;
      q.setFromEuler(eu.set(0, i * 0.9, 0));
      mtx.compose(vp.set(Math.sin(a) * radius, 0, -Math.cos(a) * radius), q, vs.set(1, sy, 1));
      im.setMatrixAt(k, mtx);
      it.setMatrixAt(k, mtx);
      k++;
    }
    im.count = it.count = k;
    im.castShadow = it.castShadow = !assets.lowPower;
    im.receiveShadow = it.receiveShadow = true;
    g.add(im, it);

    // Querbalken / Bindung entlang der Palisade
    // Torus-Bogen je Mauerstück: nach rotateX(π/2) liegt der Bogenwinkel t bei a = t + π/2, rotateY schiebt ihn auf a0
    const arc = (tube: number, radial: number, a0: number, a1: number) => {
      const geo = new THREE.TorusGeometry(radius, tube, radial, Math.max(4, Math.round((84 * (a1 - a0)) / TAU)), a1 - a0);
      geo.rotateX(Math.PI / 2);
      geo.rotateY(-(a0 - Math.PI / 2));
      return geo;
    };
    const moundMat = new THREE.MeshStandardMaterial({ map: assets.textures.dirt.diff, roughness: 0.94, color: 0x9b866d });
    for (const [a0, a1] of segments) {
      const brace = new THREE.Mesh(arc(0.13, 5, a0, a1), woodMat);
      brace.position.y = height * 0.66;
      g.add(brace);
      if (material === 'earth') {
        const mound = new THREE.Mesh(arc(1.25, 6, a0, a1), moundMat);
        mound.scale.y = 0.55;
        mound.receiveShadow = true;
        g.add(mound);
      }
    }
  } else {
    const n = Math.round((radius * 2 * Math.PI) / 2.6);
    const body = new THREE.BoxGeometry(2.75, height, 1.25);
    body.translate(0, height / 2, 0);
    const im = new THREE.InstancedMesh(body, stoneMat, n);
    const crenels = details.includes('crenels') || material !== 'stone';
    const cg = new THREE.BoxGeometry(0.86, 0.62, 1.32);
    cg.translate(0, height + 0.31, 0);
    const capMat = new THREE.MeshStandardMaterial({ map: assets.textures.stonewall.diff, normalMap: assets.textures.stonewall.nor, roughness: 0.90, color: 0xd6d0c4 });
    const ic = new THREE.InstancedMesh(cg, capMat, n * 2);
    let k = 0, kc = 0;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      if (inGate(a)) continue;
      q.setFromEuler(eu.set(0, -a, 0));
      mtx.compose(vp.set(Math.sin(a) * radius, 0, -Math.cos(a) * radius), q, vs.set(1, 1, 1));
      im.setMatrixAt(k++, mtx);
      if (!crenels) continue;
      for (const off of [-0.72, 0.72]) {
        const p = new THREE.Vector3(off, 0, 0).applyQuaternion(q).add(new THREE.Vector3(Math.sin(a) * radius, 0, -Math.cos(a) * radius));
        mtx.compose(p, q, vs.set(1, 1, 1));
        ic.setMatrixAt(kc++, mtx);
      }
    }
    im.count = k;
    ic.count = kc;
    im.castShadow = ic.castShadow = !assets.lowPower;
    im.receiveShadow = ic.receiveShadow = true;
    g.add(im, ic);
  }

  // Torhaus an jedem Tor mit passenden PBR-Materialien; Glocke und Ausbesserung nur am Südtor (Wellenseite)
  const gMat = isStakes ? barkMat : isField ? new THREE.MeshStandardMaterial({ color: 0x545b66, metalness: 0.72, roughness: 0.35 }) : stoneMat;
  for (const ga of gates) {
    const gate = new THREE.Group();
    const south = angDist(ga, Math.PI) < 1e-6;
    for (const sx of [-2.6, 2.6]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.25, height + 1.25, 1.55), gMat);
      p.position.set(sx, (height + 1.25) / 2, 0);
      p.castShadow = !assets.lowPower;
      p.receiveShadow = true;
      gate.add(p);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.85, 1.55), isStakes ? woodMat : gMat);
    lintel.position.set(0, height + 1.4, 0);
    lintel.castShadow = !assets.lowPower;
    gate.add(lintel);

    if (south && details.includes('bell')) {
      const darkWood = new THREE.MeshStandardMaterial({ color: 0x4b3320, roughness: 0.88 });
      for (const sx of [-0.8, 0.8]) {
        const bp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.6, 0.14), darkWood);
        bp.position.set(sx, height + 2.6, 0);
        gate.add(bp);
      }
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 0.28), darkWood);
      bar.position.set(0, height + 3.45, 0);
      gate.add(bar);
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.7, 8), new THREE.MeshStandardMaterial({ color: 0xc28a38, metalness: 0.82, roughness: 0.32 }));
      bell.position.set(0, height + 2.85, 0);
      gate.add(bell);
      live(bell);
      anims.push((t) => { bell.rotation.z = Math.sin(t * 1.8) * 0.12; });
    }
    if (south && details.includes('repair')) {
      for (const sx of [4, 5.4]) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.14, height, 0.14), woodMat);
        sp.position.set(sx, height / 2, -1.25);
        gate.add(sp);
      }
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.12, 0.6), woodMat);
      plank.position.set(4.7, height * 0.6, -1.25);
      gate.add(plank);
    }
    // lokal: x entlang der Mauer, +z nach außen
    gate.position.set(Math.sin(ga) * radius, 0, -Math.cos(ga) * radius);
    gate.rotation.y = Math.PI - ga;
    g.add(gate);
  }
  return g;
}

// ── PBR-Materialfabrik für Grundformen-Modelle (Baustellen, Lagerwaren, Platzhalter) ──

export function createGrundMaterialFactory(assets: GrundAssets, daylight: DaylightState) {
  return (color: number, opts: { emissive?: number; transparent?: number } = {}): THREE.Material => {
    const transparent = opts.transparent !== undefined && opts.transparent < 1;
    const opacity = opts.transparent ?? 1;
    let emissive = opts.emissive ?? 0x000000;
    let emissiveIntensity = emissive ? 1.2 : 0;
    let roughness = 0.88;
    let metalness = 0.02;
    let map: THREE.Texture | null = null;
    let normalMap: THREE.Texture | null = null;
    let tint = color;

    if (color === GRUND_PALETTE.fire) {
      emissive = 0xff701a;
      emissiveIntensity = 1.6 + daylight.nightGlow * 2.2;
      roughness = 0.38;
    } else if (color === GRUND_PALETTE.metal || color === GRUND_PALETTE.copper || color === GRUND_PALETTE.gold) {
      roughness = 0.34;
      metalness = 0.78;
    } else if (color === GRUND_PALETTE.wood || color === GRUND_PALETTE.woodDark || color === GRUND_PALETTE.woodLight) {
      map = assets.textures.wood.diff;
      normalMap = assets.textures.wood.nor;
      roughness = 0.88;
      // Heller multiplizieren, damit die Holztextur nicht zu dunkel wird
      tint = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.38).getHex();
    } else if (color === GRUND_PALETTE.stone || color === GRUND_PALETTE.stoneDark) {
      map = assets.textures.stonewall.diff;
      normalMap = assets.textures.stonewall.nor;
      roughness = 0.90;
      tint = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35).getHex();
    } else if (color === GRUND_PALETTE.soil || color === GRUND_PALETTE.field) {
      map = assets.textures.dirt.diff;
      roughness = 0.92;
      tint = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35).getHex();
    } else if (color === GRUND_PALETTE.water) {
      roughness = 0.14;
      metalness = 0.18;
    }

    return new THREE.MeshStandardMaterial({
      color: tint,
      map,
      normalMap,
      roughness,
      metalness,
      emissive,
      emissiveIntensity,
      transparent,
      opacity,
    });
  };
}
