// Stil-Proben für Phase 6.5 (Schritt 1): drei klar verschiedene Stil-Richtungen für die 3D-Karte.
// Aktivierung über URL-Parameter `?stil=diorama` (a), `?stil=atlas` (b) oder `?stil=aquarell` (c).
// Ohne Parameter bleibt der bisherige Standard-Look unverändert.
import * as THREE from 'three';
import { mapLandscape, polar, riverDistance } from '../data/map';
import { buildBridge, live, type Anim, type ColorPalette } from './models';

export type MapStyleId = 'diorama' | 'atlas' | 'aquarell';

export function parseMapStyle(search: string): MapStyleId | null {
  const raw = new URLSearchParams(search).get('stil')?.toLowerCase();
  if (raw === 'diorama' || raw === 'a') return 'diorama';
  if (raw === 'atlas' || raw === 'b') return 'atlas';
  if (raw === 'aquarell' || raw === 'c') return 'aquarell';
  return null;
}

export function isLightMode(daylightUiLight?: boolean): boolean {
  try {
    const saved = JSON.parse(localStorage.getItem('zeitalter-der-baeume/settings') ?? '{}');
    if (saved.theme === 'light') return true;
    if (saved.theme === 'dark') return false;
    if ((saved.theme === 'time' || saved.theme === undefined) && daylightUiLight !== undefined) {
      return daylightUiLight;
    }
  } catch { /* ignore */ }
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches;
}

// ── Farbpaletten je Richtung (hell & dunkel) ──────────────────────────────────

const PALETTES: Record<MapStyleId, { light: ColorPalette; dark: ColorPalette }> = {
  diorama: {
    light: {
      wood: 0x8c5a36, woodDark: 0x593720, woodLight: 0xc2935e,
      plaster: 0xf2e8d5, stone: 0xa69f92, stoneDark: 0x736c61,
      thatch: 0xd6ad58, roofRed: 0xc05a3e, roofSlate: 0x535d6b, roofGreen: 0x4f7448,
      leaf: 0x4b7d48, leafDark: 0x366038, leafLight: 0x789c4f, grass: 0x849e58,
      water: 0x4e8fa3, field: 0xd9bc5b, soil: 0x8c6844, metal: 0x7a7d80, copper: 0xc2783e,
      gold: 0xe6b543, fire: 0xff8b2e, cloth: 0xc94a3d, white: 0xf7f2e6, black: 0x2d2924,
    },
    dark: {
      wood: 0x7c5030, woodDark: 0x4b2e1b, woodLight: 0xb08352,
      plaster: 0xd9cbb4, stone: 0x8c8780, stoneDark: 0x5d5852,
      thatch: 0xc49c4d, roofRed: 0xb3523a, roofSlate: 0x475161, roofGreen: 0x436640,
      leaf: 0x3b6940, leafDark: 0x294d32, leafLight: 0x628547, grass: 0x677f4d,
      water: 0x33697d, field: 0xbf9f4d, soil: 0x705236, metal: 0x6e737a, copper: 0xb86d35,
      gold: 0xf0be4a, fire: 0xffa036, cloth: 0xc74a3c, white: 0xede3cf, black: 0x24201c,
    },
  },
  atlas: {
    light: {
      wood: 0x8f6642, woodDark: 0x4d3726, woodLight: 0xc49f6c,
      plaster: 0xf4ecdc, stone: 0xa89f8e, stoneDark: 0x6e6558,
      thatch: 0xd4a64a, roofRed: 0xb84435, roofSlate: 0x475b6e, roofGreen: 0x526b4b,
      leaf: 0x556f4d, leafDark: 0x3f563c, leafLight: 0x758d5e, grass: 0xbec09a,
      water: 0x567c8d, field: 0xd6ba69, soil: 0x8f7454, metal: 0x6c7075, copper: 0xb8703b,
      gold: 0xd49a35, fire: 0xe66d2e, cloth: 0xb83d32, white: 0xf7f1e3, black: 0x2e2822,
    },
    dark: {
      wood: 0x876240, woodDark: 0x4a3524, woodLight: 0xc49d64,
      plaster: 0xd9cdb6, stone: 0x8f887a, stoneDark: 0x575248,
      thatch: 0xc99c45, roofRed: 0xb84a38, roofSlate: 0x495f75, roofGreen: 0x476146,
      leaf: 0x466146, leafDark: 0x2f4534, leafLight: 0x667f55, grass: 0x4b5241,
      water: 0x2c5466, field: 0xc4a454, soil: 0x6e5942, metal: 0x787d85, copper: 0xc47b3d,
      gold: 0xe3b14b, fire: 0xff9d38, cloth: 0xc74838, white: 0xe8ddc8, black: 0x1c1916,
    },
  },
  aquarell: {
    light: {
      wood: 0xa36c3e, woodDark: 0x694226, woodLight: 0xd4a46a,
      plaster: 0xfaf3e6, stone: 0xb5b3b8, stoneDark: 0x7d808c,
      thatch: 0xe3bc5f, roofRed: 0xd9634c, roofSlate: 0x5a708c, roofGreen: 0x4b8f66,
      leaf: 0x47995e, leafDark: 0x32754e, leafLight: 0x7ab857, grass: 0x86b868,
      water: 0x42b3c9, field: 0xe8cd64, soil: 0x9c7651, metal: 0x8590a0, copper: 0xd1824b,
      gold: 0xf2be42, fire: 0xff9436, cloth: 0xe05348, white: 0xfffcf5, black: 0x333642,
    },
    dark: {
      wood: 0x8f5f39, woodDark: 0x543522, woodLight: 0xc2925d,
      plaster: 0xdfd8e3, stone: 0x8c8fa3, stoneDark: 0x5c6075,
      thatch: 0xd4ab55, roofRed: 0xcc5c4b, roofSlate: 0x4f6482, roofGreen: 0x3c7a5c,
      leaf: 0x3a7d56, leafDark: 0x285c45, leafLight: 0x639952, grass: 0x537a58,
      water: 0x3582a3, field: 0xd4b659, soil: 0x7a5c44, metal: 0x7a8599, copper: 0xc47743,
      gold: 0xffcb57, fire: 0xffa83d, cloth: 0xd95048, white: 0xeee8f2, black: 0x242636,
    },
  },
};

export function getStylePalette(style: MapStyleId, light: boolean): ColorPalette {
  return light ? PALETTES[style].light : PALETTES[style].dark;
}

// ── Material-Fabrik je Stil ──────────────────────────────────────────────────

function makeToonGradient(steps: number[]): THREE.DataTexture {
  const data = new Uint8Array(steps.length * 4);
  steps.forEach((v, i) => {
    const b = Math.round(v * 255);
    data[i * 4] = b; data[i * 4 + 1] = b; data[i * 4 + 2] = b; data[i * 4 + 3] = 255;
  });
  const tex = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function createStyleMaterialFactory(style: MapStyleId, light: boolean) {
  const toonGrad = style === 'atlas'
    ? makeToonGradient(light ? [0.56, 0.78, 0.94, 1.0] : [0.46, 0.70, 0.88, 1.0])
    : null;
  const pal = getStylePalette(style, light);

  return (color: number, opts: { emissive?: number; transparent?: number } = {}): THREE.Material => {
    const transparent = opts.transparent !== undefined && opts.transparent < 1;
    const opacity = opts.transparent ?? 1;
    // Im Dunkelmodus leuchten Feuer, Gold-Akzente und warme Fenster/Zelte sanft mit
    let emissive = opts.emissive ?? 0x000000;
    if (!light && emissive === 0) {
      if (color === pal.fire) emissive = 0xff701a;
      else if (color === pal.gold) emissive = 0x5a3c0c;
      else if (style === 'atlas' && color === pal.plaster) emissive = 0x241d14;
      else if (style === 'diorama' && color === pal.plaster) emissive = 0x1f1910;
      else if (style === 'aquarell' && color === pal.plaster) emissive = 0x1a1c28;
    }

    if (style === 'atlas' && toonGrad) {
      return new THREE.MeshToonMaterial({ color, gradientMap: toonGrad, emissive, transparent, opacity });
    }
    return new THREE.MeshLambertMaterial({
      color,
      flatShading: style !== 'aquarell',
      emissive,
      transparent,
      opacity,
    });
  };
}

// ── Atmosphäre: Himmel, Nebel, Licht, Himmelskuppel ──────────────────────────

function buildSkyDome(topHex: number, midHex: number, horizonHex: number): THREE.Mesh {
  const geo = new THREE.SphereGeometry(520, 24, 14);
  const pos = geo.attributes.position;
  const colors: number[] = [];
  const top = new THREE.Color(topHex);
  const mid = new THREE.Color(midHex);
  const hor = new THREE.Color(horizonHex);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = Math.max(0, Math.min(1, pos.getY(i) / 520));
    if (y < 0.25) c.copy(hor).lerp(mid, y / 0.25);
    else c.copy(mid).lerp(top, Math.min(1, (y - 0.25) / 0.55));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false });
  const dome = new THREE.Mesh(geo, mat);
  dome.renderOrder = -1;
  return dome;
}

export function setupStyleAtmosphere(
  style: MapStyleId,
  light: boolean,
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  weak: boolean,
) {
  const shadowSize = weak ? 1024 : 2048;

  if (style === 'diorama') {
    if (light) {
      // Warmes Pergament-Tageslicht, lange plastische Diorama-Schatten
      scene.background = new THREE.Color(0xe8e0d0);
      scene.fog = new THREE.Fog(0xe8e0d0, 195, 390);
      scene.add(buildSkyDome(0x9fc2d9, 0xd4e2e6, 0xede3d2));
      renderer.toneMappingExposure = 1.08;
      scene.add(new THREE.HemisphereLight(0xfff5e4, 0x7d6d54, 1.55));
      const sun = new THREE.DirectionalLight(0xffe9c4, 2.35);
      sun.position.set(-85, 92, 65);
      sun.castShadow = true;
      sun.shadow.mapSize.set(shadowSize, shadowSize);
      Object.assign(sun.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 10, far: 340 });
      sun.shadow.bias = -0.0005;
      scene.add(sun);
    } else {
      // Gemütliche blaue Abenddämmerung mit warmem Lagerfeuer-Schein (auf dem Handy angenehm lesbar)
      scene.background = new THREE.Color(0x1d2330);
      scene.fog = new THREE.Fog(0x1f2533, 175, 360);
      scene.add(buildSkyDome(0x131929, 0x263147, 0x453b4a));
      renderer.toneMappingExposure = 1.15;
      scene.add(new THREE.HemisphereLight(0x7d99cc, 0x3b3029, 1.25));
      const moon = new THREE.DirectionalLight(0xb8ccf0, 1.55);
      moon.position.set(-75, 88, 60);
      moon.castShadow = true;
      moon.shadow.mapSize.set(shadowSize, shadowSize);
      Object.assign(moon.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 10, far: 340 });
      moon.shadow.bias = -0.0005;
      scene.add(moon);
      // Warmes Kern-Glühen vom Dorfzentrum
      const hearth = new THREE.PointLight(0xff9e3d, 38, 60, 1.4);
      hearth.position.set(-4, 7, 4);
      scene.add(hearth);
    }
    return;
  }

  if (style === 'atlas') {
    if (light) {
      // Helles Atelier-Tageslicht über Bütten-Pergament
      scene.background = new THREE.Color(0xeae2d1);
      scene.fog = new THREE.Fog(0xeae2d1, 210, 410);
      renderer.toneMappingExposure = 1.02;
      scene.add(new THREE.HemisphereLight(0xfff9ee, 0x998b73, 1.35));
      const sun = new THREE.DirectionalLight(0xfff1d6, 2.05);
      sun.position.set(-70, 115, 75);
      sun.castShadow = true;
      sun.shadow.mapSize.set(shadowSize, shadowSize);
      Object.assign(sun.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 10, far: 340 });
      sun.shadow.bias = -0.0006;
      scene.add(sun);
    } else {
      // Mitternachts-Atlas: dunkler Kartentisch, Messing-Ringe, warmes Kerzenlicht
      scene.background = new THREE.Color(0x181715);
      scene.fog = new THREE.Fog(0x1a1816, 185, 370);
      renderer.toneMappingExposure = 1.12;
      scene.add(new THREE.HemisphereLight(0x9ca8c4, 0x3b3224, 1.15));
      const lamp = new THREE.DirectionalLight(0xf7ddb0, 1.85);
      lamp.position.set(-70, 105, 70);
      lamp.castShadow = true;
      lamp.shadow.mapSize.set(shadowSize, shadowSize);
      Object.assign(lamp.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 10, far: 340 });
      lamp.shadow.bias = -0.0006;
      scene.add(lamp);
      const glow = new THREE.PointLight(0xffb854, 40, 80, 1.3);
      glow.position.set(0, 12, 0);
      scene.add(glow);
    }
    return;
  }

  // Aquarell-Märchen: Himmelskuppel mit Farbverlauf + Warm-Kalt-Farbkontrast
  if (light) {
    scene.background = new THREE.Color(0xdbe8ec);
    scene.fog = new THREE.FogExp2(0xe4e7e2, 0.0032);
    scene.add(buildSkyDome(0x5fa4d4, 0xa8d6ea, 0xf5e5cc));
    renderer.toneMappingExposure = 1.1;
    // Kühles himmelblaues Hemisphere-Licht färbt alle Schatten malerisch blau-lavendel!
    scene.add(new THREE.HemisphereLight(0xbde0ff, 0x6a7aa6, 1.75));
    const sun = new THREE.DirectionalLight(0xffe1a8, 2.55);
    sun.position.set(-90, 82, 72);
    sun.castShadow = true;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    Object.assign(sun.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 10, far: 340 });
    sun.shadow.bias = -0.0005;
    scene.add(sun);
  } else {
    // Sternen-Dämmerung: tiefes Indigo zu warmem Rosen-Violett am Horizont
    scene.background = new THREE.Color(0x23243b);
    scene.fog = new THREE.FogExp2(0x2d2942, 0.0036);
    scene.add(buildSkyDome(0x141a36, 0x342f59, 0x784c60));
    renderer.toneMappingExposure = 1.18;
    scene.add(new THREE.HemisphereLight(0x7c96d6, 0x453559, 1.35));
    const moon = new THREE.DirectionalLight(0xc4d4ff, 1.6);
    moon.position.set(-85, 80, 68);
    moon.castShadow = true;
    moon.shadow.mapSize.set(shadowSize, shadowSize);
    Object.assign(moon.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 10, far: 340 });
    moon.shadow.bias = -0.0005;
    scene.add(moon);
    const lantern = new THREE.PointLight(0xffb547, 42, 65, 1.35);
    lantern.position.set(-6, 8, 2);
    scene.add(lantern);
  }
}

// ── Höhenfunktion (Jahresring-Terrassen bei Diorama, flach auf Spielbereich sonst) ──

const M = mapLandscape.mountains;
const angleOf = (x: number, z: number) => ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360;
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** Bodenhöhe für Gebäude, Mauern, Türme und Bäume (innerhalb der Spielringe eben pro Terrasse). */
export function styleGroundY(style: MapStyleId, x: number, z: number): number {
  const d = Math.hypot(x, z);
  if (style === 'diorama') {
    // Kern leicht erhöht (+0,6 m), Stadt 0 m, Ring -0,2 m – wie geschnitzte Jahresringe
    const kern = 0.6 * (1 - smoothstep(25.6, 26.8, d));
    const ring = -0.22 * smoothstep(57.2, 58.6, d);
    return kern + ring;
  }
  return 0;
}

/** Geländehöhe inkl. Umland, Berge und Flussbett (nur für das Boden-Mesh). */
function terrainHeightAt(style: MapStyleId, x: number, z: number): number {
  const d = Math.hypot(x, z);
  let h = styleGroundY(style, x, z);

  // Eingeschnittenes Flussbett bei Diorama und Aquarell
  const rd = riverDistance(x, z);
  const hw = mapLandscape.river.halfWidth;
  if (style !== 'atlas' && rd < hw + 4.5) {
    const dip = 1 - smoothstep(hw - 0.5, hw + 4.5, rd);
    h -= dip * (style === 'diorama' ? 0.65 : 0.45);
  }

  // Hügeliges Umland ab r > 116 – entlang des Flusses bleibt ein freies Tal!
  const riverClear = smoothstep(hw + 3, hw + 18, rd);
  if (d > 116) {
    const factor = Math.min(1, (d - 116) / 55) * riverClear;
    if (style === 'diorama') {
      // Sanfte, stufige Modellbau-Hügel
      const raw = (Math.sin(x * 0.045) * Math.cos(z * 0.042) + 1) * factor * 11;
      h += Math.round(raw * 0.8) / 0.8 * 0.4 + raw * 0.6;
    } else if (style === 'atlas') {
      // Gestufte Relief-Terrassen wie auf einer Höhenlinien-Karte
      const raw = (Math.sin(x * 0.048) * Math.cos(z * 0.04) + 1) * factor * 10;
      h += Math.floor(raw / 2.2) * 2.2 + (raw % 2.2) * 0.25;
    } else {
      // Weiche, malerische Hügelwellen
      h += (Math.sin(x * 0.036 + 0.5) * Math.cos(z * 0.034) + 1.05) * factor * 12;
    }
  }

  // Berge im Osten
  const a = angleOf(x, z);
  if (d > M.inner && a > M.from - 15 && a < M.to + 15) {
    const edge = Math.min(1, Math.min(a - (M.from - 15), M.to + 15 - a) / 15);
    const rise = Math.min(1, (d - M.inner) / 48);
    h += rise * edge * M.height * (0.68 + 0.32 * Math.abs(Math.sin(x * 0.085 + z * 0.055)));
  }
  return h;
}

// ── Prozedurale Kartografie-Textur für Richtung B („Kartografen-Atlas“) ──────

function buildAtlasGroundTexture(light: boolean): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;
  const radiusM = 118; // exakt passend zur CircleGeometry(118)
  const scale = half / radiusM;

  // Grundton Pergament oder Mitternachts-Schiefer (gut lesbar im Dunkelmodus)
  ctx.fillStyle = light ? '#c2be9c' : '#2e322e';
  ctx.fillRect(0, 0, size, size);

  // Sanfte Ring-Tönungen (Aquarell-Waschungen)
  const rings: Array<[number, string]> = light
    ? [[112, '#b9bd99'], [58, '#c8c4a2'], [26, '#d6ceb2']]
    : [[112, '#333831'], [58, '#3a3e34'], [26, '#454336']];
  for (const [r, col] of rings) {
    ctx.beginPath();
    ctx.arc(half, half, r * scale, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }

  // Dezentes Papier-/Pergament-Korn
  let seed = 42;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size, y = rand() * size, r = 0.8 + rand() * 2.2;
    ctx.fillStyle = rand() > 0.5
      ? (light ? 'rgba(90,74,52,0.048)' : 'rgba(232,190,104,0.045)')
      : (light ? 'rgba(255,248,232,0.065)' : 'rgba(12,12,15,0.08)');
    ctx.fillRect(x, y, r, r);
  }

  // Kartografische Kompass-Ringe (Kern 26m, Stadt 58m, Ring 112m)
  const ink = light ? 'rgba(84,70,52,0.56)' : 'rgba(232,188,92,0.72)';
  const inkSoft = light ? 'rgba(84,70,52,0.28)' : 'rgba(232,188,92,0.34)';
  ctx.strokeStyle = ink;
  for (const r of [26, 58, 112]) {
    ctx.lineWidth = r === 112 ? 3.2 : 2.2;
    ctx.beginPath();
    ctx.arc(half, half, r * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = inkSoft;
    ctx.beginPath();
    ctx.arc(half, half, (r + 1.4) * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = ink;
  }

  // Grad-Striche alle 5° am Stadt- und Außenring
  ctx.strokeStyle = inkSoft;
  for (let deg = 0; deg < 360; deg += 5) {
    const a = (deg * Math.PI) / 180;
    const major = deg % 45 === 0;
    for (const r of [58, 112]) {
      const r0 = (r - (major ? 2.8 : 1.2)) * scale;
      const r1 = (r + (major ? 2.8 : 1.2)) * scale;
      ctx.lineWidth = major ? 2.2 : 1.1;
      ctx.beginPath();
      ctx.moveTo(half + Math.sin(a) * r0, half - Math.cos(a) * r0);
      ctx.lineTo(half + Math.sin(a) * r1, half - Math.cos(a) * r1);
      ctx.stroke();
    }
  }

  // Kompass-Strahlen auf den 8 Sektorgrenzen (gestrichelt)
  ctx.save();
  ctx.strokeStyle = inkSoft;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([7, 7]);
  for (let deg = 0; deg < 360; deg += 45) {
    const a = (deg * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(half + Math.sin(a) * 10 * scale, half - Math.cos(a) * 10 * scale);
    ctx.lineTo(half + Math.sin(a) * 116 * scale, half - Math.cos(a) * 116 * scale);
    ctx.stroke();
  }
  ctx.restore();

  // Zier-Kompassrose um den Hauptplatz
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(half, half, 8.6 * scale, 0, Math.PI * 2);
  ctx.stroke();
  for (let deg = 0; deg < 360; deg += 45) {
    const a = (deg * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(half + Math.sin(a) * 6.5 * scale, half - Math.cos(a) * 6.5 * scale);
    ctx.lineTo(half + Math.sin(a) * 10.4 * scale, half - Math.cos(a) * 10.4 * scale);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ── Boden, Ringe und Fluss je Stil ───────────────────────────────────────────

function buildStyledRiver(
  style: MapStyleId,
  light: boolean,
  points: Array<{ x: number; z: number }>,
  halfWidth: number,
  anims: Anim[],
): THREE.Group {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p.x, 0, p.z)));
  const pts = curve.getSpacedPoints(120);

  const ribbon = (wLeft: number, wRight: number, y: number) => {
    const pos: number[] = [];
    const idx: number[] = [];
    pts.forEach((p, i) => {
      const t = curve.getTangentAt(i / (pts.length - 1));
      const nx = -t.z, nz = t.x;
      pos.push(p.x - nx * wLeft, y, p.z - nz * wLeft, p.x + nx * wRight, y, p.z + nz * wRight);
      if (i > 0) {
        const a = (i - 1) * 2, b = i * 2;
        // Normale nach oben (+Y), damit der Fluss von oben sichtbar ist
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  };

  if (style === 'diorama') {
    const waterCol = light ? 0x458fa6 : 0x2b627a;
    const foamCol = light ? 0xd9ecee : 0x6ea0b8;
    const yW = -0.40;
    const foam = new THREE.Mesh(ribbon(halfWidth + 0.6, halfWidth + 0.6, yW + 0.01), new THREE.MeshBasicMaterial({ color: foamCol, transparent: true, opacity: light ? 0.72 : 0.45 }));
    const water = new THREE.Mesh(ribbon(halfWidth, halfWidth, yW + 0.03), new THREE.MeshLambertMaterial({ color: waterCol, emissive: light ? 0x0b2a36 : 0x0e2d40 }));
    const sheen = new THREE.Mesh(ribbon(halfWidth * 0.30, halfWidth * 0.30, yW + 0.055), new THREE.MeshBasicMaterial({ color: light ? 0xa9dce8 : 0x66a3c2, transparent: true, opacity: light ? 0.42 : 0.32 }));
    g.add(foam, water, sheen);
    live(sheen);
    anims.push((t) => { (sheen.material as THREE.MeshBasicMaterial).opacity = (light ? 0.36 : 0.26) + Math.sin(t * 1.4) * 0.08; });
    return g;
  }

  if (style === 'atlas') {
    // Kartografie-Fluss: Tusche-/Gold-Uferlinie + preußisches Aquarellblau + mittige Strömungslinie
    const outlineCol = light ? 0x5c4f3d : 0xd9aa4c;
    const bankCol = light ? 0xcfdad7 : 0x223b4a;
    const waterCol = light ? 0x527d91 : 0x2b576b;
    const lineCol = light ? 0xc5dae0 : 0x7eb0c7;
    const rim = new THREE.Mesh(ribbon(halfWidth + 1.15, halfWidth + 1.15, 0.05), new THREE.MeshBasicMaterial({ color: outlineCol }));
    const bank = new THREE.Mesh(ribbon(halfWidth + 0.65, halfWidth + 0.65, 0.065), new THREE.MeshBasicMaterial({ color: bankCol }));
    const water = new THREE.Mesh(ribbon(halfWidth, halfWidth, 0.08), new THREE.MeshBasicMaterial({ color: waterCol }));
    const stream = new THREE.Mesh(ribbon(0.45, 0.45, 0.095), new THREE.MeshBasicMaterial({ color: lineCol, transparent: true, opacity: 0.62 }));
    g.add(rim, bank, water, stream);
    live(stream);
    anims.push((t) => { (stream.material as THREE.MeshBasicMaterial).opacity = 0.52 + Math.sin(t * 1.1) * 0.12; });
    return g;
  }

  // Aquarell-Märchen: leuchtendes Türkis im sanft vertieften Flussbett, weißer Schaumsaum, schimmernde Lichtspur
  const foamCol = light ? 0xe0faf7 : 0x7ab8d1;
  const waterCol = light ? 0x3eb3cc : 0x317ca3;
  const coreCol = light ? 0x80e0ed : 0x67b3d9;
  const yW = -0.18;
  const foam = new THREE.Mesh(ribbon(halfWidth + 0.75, halfWidth + 0.75, yW + 0.01), new THREE.MeshBasicMaterial({ color: foamCol, transparent: true, opacity: light ? 0.85 : 0.52 }));
  const water = new THREE.Mesh(ribbon(halfWidth, halfWidth, yW + 0.03), new THREE.MeshLambertMaterial({ color: waterCol, emissive: light ? 0x124c61 : 0x153957 }));
  const core = new THREE.Mesh(ribbon(halfWidth * 0.42, halfWidth * 0.42, yW + 0.055), new THREE.MeshBasicMaterial({ color: coreCol, transparent: true, opacity: light ? 0.55 : 0.38 }));
  g.add(foam, water, core);
  live(core);
  anims.push((t) => { (core.material as THREE.MeshBasicMaterial).opacity = (light ? 0.48 : 0.32) + Math.sin(t * 1.6) * 0.1; });
  return g;
}

export function buildStyledGround(
  style: MapStyleId,
  light: boolean,
  anims: Anim[],
): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(700, 700, 148, 148);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors: number[] = [];
  const col = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const d = Math.hypot(x, z);
    const h = terrainHeightAt(style, x, z);
    pos.setY(i, h);

    const n = Math.sin(x * 0.08) * Math.cos(z * 0.07) + Math.sin((x + z) * 0.035) * 0.5;
    const rd = style !== 'atlas' ? riverDistance(x, z) : 999;
    const isBank = rd < mapLandscape.river.halfWidth + 3.4;
    if (style === 'diorama') {
      const base = isBank
        ? (light ? 0xd8c39b : 0x7a6a52)
        : light
          ? (h > 13 ? 0x9b9284 : h > 6 ? 0x7d8a64 : d < 26.2 ? 0x9cb26b : d < 58 ? 0x849e58 : d < 112 ? 0x6e8b4e : 0x627c48)
          : (h > 13 ? 0x5c5b63 : h > 6 ? 0x485449 : d < 26.2 ? 0x6d8250 : d < 58 ? 0x597045 : d < 112 ? 0x4a613c : 0x3b4d34);
      col.setHex(base).offsetHSL(0, 0, n * 0.018);
    } else if (style === 'atlas') {
      const base = light
        ? (h > 12 ? 0x9e927c : h > 4 ? 0xb3ab8e : 0xc2be9c)
        : (h > 12 ? 0x4f4a40 : h > 4 ? 0x3b3b34 : 0x2e322e);
      col.setHex(base).offsetHSL(0, 0, n * 0.014);
    } else {
      // Aquarell-Märchen: sonnige Wiesenflecken + Sandufer + luftige blau-violette Berge in der Ferne
      const base = isBank
        ? (light ? 0xebdbb5 : 0x736761)
        : light
          ? (h > 12 ? 0x8994ab : h > 5 ? 0x7aa374 : d < 26 ? 0x9ec96b : d < 58 ? 0x86b868 : d < 112 ? 0x6ea65e : 0x5e945a)
          : (h > 12 ? 0x4c5273 : h > 5 ? 0x3f5c5c : d < 26 ? 0x5e8758 : d < 58 ? 0x4d7552 : d < 112 ? 0x3e634c : 0x325045);
      col.setHex(base).offsetHSL(n * 0.015, 0, n * 0.025);
    }
    colors.push(col.r, col.g, col.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  if (style === 'atlas') {
    // Äußere Relief-Landschaft + innere r=118m Kartografie-Scheibe (kein Schneiden mit Außenhügeln!)
    const outer = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    outer.receiveShadow = true;
    g.add(outer);

    const atlasTex = buildAtlasGroundTexture(light);
    const mapDisc = new THREE.CircleGeometry(118, 96);
    mapDisc.rotateX(-Math.PI / 2);
    const atlasMat = new THREE.MeshLambertMaterial({ map: atlasTex });
    const overlay = new THREE.Mesh(mapDisc, atlasMat);
    overlay.position.y = 0.025;
    overlay.receiveShadow = true;
    g.add(overlay);
  } else {
    const groundMat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      flatShading: style === 'diorama',
    });
    const ground = new THREE.Mesh(geo, groundMat);
    ground.receiveShadow = true;
    g.add(ground);
  }

  // Hauptplatz und Kern-Ringweg passend zum Stil
  const yKern = styleGroundY(style, 0, 0);
  if (style === 'diorama') {
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(8.2, 28), new THREE.MeshLambertMaterial({ color: light ? 0xd9c5a0 : 0x8f7d61, flatShading: true }));
    plaza.rotation.x = -Math.PI / 2; plaza.position.y = yKern + 0.03; plaza.receiveShadow = true;
    const plazaRim = new THREE.Mesh(new THREE.RingGeometry(8.0, 8.6, 28), new THREE.MeshLambertMaterial({ color: light ? 0xb0946a : 0x69573f }));
    plazaRim.rotation.x = -Math.PI / 2; plazaRim.position.y = yKern + 0.04; plazaRim.receiveShadow = true;
    const ringRoad = new THREE.Mesh(new THREE.RingGeometry(22.0, 23.8, 96), new THREE.MeshLambertMaterial({ color: light ? 0xc4aa7e : 0x7d6a4e }));
    ringRoad.rotation.x = -Math.PI / 2; ringRoad.position.y = yKern + 0.035; ringRoad.receiveShadow = true;
    // Jahresring-Terrassen-Kante als plastische 3D-Einfassung ohne Clipping
    const rimKern = new THREE.Mesh(new THREE.TorusGeometry(26.2, 0.34, 6, 96), new THREE.MeshLambertMaterial({ color: light ? 0xa3855d : 0x634d36, flatShading: true }));
    rimKern.rotation.x = Math.PI / 2; rimKern.position.y = 0.28; rimKern.receiveShadow = true;
    const rimStadt = new THREE.Mesh(new THREE.TorusGeometry(58.0, 0.26, 6, 112), new THREE.MeshLambertMaterial({ color: light ? 0x997f5c : 0x574632, flatShading: true }));
    rimStadt.rotation.x = Math.PI / 2; rimStadt.position.y = -0.10; rimStadt.receiveShadow = true;
    g.add(plaza, plazaRim, ringRoad, rimKern, rimStadt);
  } else if (style === 'atlas') {
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(7.8, 28), new THREE.MeshLambertMaterial({ color: light ? 0xded3b8 : 0x3b362b }));
    plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.035; plaza.receiveShadow = true;
    const ringRoad = new THREE.Mesh(new THREE.RingGeometry(22.3, 23.7, 96), new THREE.MeshLambertMaterial({ color: light ? 0xc2b290 : 0x4a4232 }));
    ringRoad.rotation.x = -Math.PI / 2; ringRoad.position.y = 0.04; ringRoad.receiveShadow = true;
    g.add(plaza, ringRoad);
  } else {
    // Aquarell: weicher Kiesplatz + zarte Ring-Kante
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(8.4, 32), new THREE.MeshLambertMaterial({ color: light ? 0xebdcb8 : 0x786d64 }));
    plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.03; plaza.receiveShadow = true;
    const ringRoad = new THREE.Mesh(new THREE.RingGeometry(22.1, 23.8, 96), new THREE.MeshLambertMaterial({ color: light ? 0xe0cda6 : 0x6b6058 }));
    ringRoad.rotation.x = -Math.PI / 2; ringRoad.position.y = 0.035; ringRoad.receiveShadow = true;
    g.add(plaza, ringRoad);
  }

  // Fluss im Westen
  const riverPts = mapLandscape.river.points.map(([a, r]) => polar(a, r));
  g.add(buildStyledRiver(style, light, riverPts, mapLandscape.river.halfWidth, anims));

  // Im Dunkelmodus: kleine geerdete Weglaternen am Platz und Tor (2 InstancedMeshes = 2 Zeichenaufrufe)
  if (!light) {
    const glowColor = style === 'atlas' ? 0xf7c763 : style === 'aquarell' ? 0xffd773 : 0xffb14d;
    const postGeo = new THREE.CylinderGeometry(0.08, 0.1, 2.0, 5); postGeo.translate(0, 1.0, 0);
    const orbGeo = new THREE.IcosahedronGeometry(0.32, 0); orbGeo.translate(0, 2.1, 0);
    const spots: Array<[number, number]> = [
      [-8.4, 0], [0, -8.4], [0, 8.4], [-6, -6],
      [-3.5, 24.8], [3.5, 24.8],
      [-23, -15], [-38, -32], [-56, -48],
    ];
    const posts = new THREE.InstancedMesh(postGeo, new THREE.MeshLambertMaterial({ color: 0x3b2f24 }), spots.length);
    const orbs = new THREE.InstancedMesh(orbGeo, new THREE.MeshBasicMaterial({ color: glowColor }), spots.length);
    const m = new THREE.Matrix4();
    spots.forEach(([x, z], i) => {
      m.makeTranslation(x, styleGroundY(style, x, z), z);
      posts.setMatrixAt(i, m);
      orbs.setMatrixAt(i, m);
    });
    g.add(posts, orbs);
  }

  return g;
}

// ── Straßenachsen & Brücken ──────────────────────────────────────────────────

export function buildStyledRoads(style: MapStyleId, light: boolean, paved: boolean, rail: boolean): THREE.Group {
  const g = new THREE.Group();
  const R = mapLandscape.roads;
  const roadHex = style === 'diorama'
    ? (paved ? (light ? 0xb8afa0 : 0x7d7468) : (light ? 0xcbb184 : 0x877052))
    : style === 'atlas'
      ? (paved ? (light ? 0xb5aa94 : 0x6b604b) : (light ? 0xb39a72 : 0x5e503b))
      : (paved ? (light ? 0xd9d2c5 : 0x8a8382) : (light ? 0xe3d1ae : 0x8f7c66));
  const surface = new THREE.MeshLambertMaterial({ color: roadHex });

  for (const a of R.axes) {
    const gate = a === R.gate;
    const segments: Array<[number, number, number]> = style === 'diorama'
      ? (gate
        ? [[8, 25.8, 0.6], [26.8, 57.5, 0], [58.5, 136, -0.22]]
        : [[26.8, 57.5, 0], [58.5, 112, -0.22]])
      : [[gate ? 8 : 26, gate ? 136 : 112, 0]];

    const width = (gate ? R.gateHalfWidth : R.halfWidth) * 2;
    for (const [from, to, yOff] of segments) {
      const len = to - from;
      const road = new THREE.Mesh(new THREE.PlaneGeometry(width, len), surface);
      road.rotation.x = -Math.PI / 2;
      road.rotation.z = -(a * Math.PI) / 180;
      const p = polar(a, from + len / 2);
      road.position.set(p.x, yOff + 0.045, p.z);
      road.receiveShadow = true;
      g.add(road);
    }

    if (rail && R.railAxes.includes(a)) {
      const from = gate ? 8 : 26, to = gate ? 136 : 112, len = to - from;
      const railMat = new THREE.MeshLambertMaterial({ color: light ? 0x5a5650 : 0x857f74 });
      for (const off of [-0.45, 0.45]) {
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, len), railMat);
        const q = polar(a, from + len / 2);
        const n = polar(a + 90, off);
        t.position.set(q.x + n.x, 0.12, q.z + n.z);
        t.rotation.y = -(a * Math.PI) / 180;
        g.add(t);
      }
    }

    // Brücke über den Fluss
    const from = gate ? 8 : 26, to = gate ? 136 : 112;
    let best = { r: 0, d: Infinity };
    for (let r = from; r < to; r += 0.5) {
      const p2 = polar(a, r);
      const d = riverDistance(p2.x, p2.z);
      if (d < best.d) best = { r, d };
    }
    if (best.d < mapLandscape.river.halfWidth) {
      const b = polar(a, best.r);
      const br = buildBridge(b.x, b.z, a, mapLandscape.river.halfWidth * 2 + 4);
      br.position.y = styleGroundY(style, b.x, b.z);
      g.add(br);
    }
  }
  return g;
}

// ── Wald & Wildnis mit stil-typischen Baumformen (InstancedMesh) ─────────────

function rnd(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function buildTreeInstances(
  style: MapStyleId,
  light: boolean,
  points: Array<{ x: number; z: number; s: number; y: number }>,
  matFn: (color: number) => THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const n = points.length;
  if (n === 0) return g;
  const pal = getStylePalette(style, light);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const vPos = new THREE.Vector3();
  const vScale = new THREE.Vector3();
  const col = new THREE.Color();

  if (style === 'diorama') {
    // 2-stufige Tannen + runde Laubbäume gemischt (4 InstancedMeshes = 4 Draw Calls!)
    const pines = points.filter((_, i) => i % 3 !== 0);
    const oaks = points.filter((_, i) => i % 3 === 0);

    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.4, 5); trunkGeo.translate(0, 0.7, 0);
    const trunk = new THREE.InstancedMesh(trunkGeo, matFn(pal.woodDark), n);
    points.forEach((p, i) => {
      vPos.set(p.x, p.y, p.z); vScale.set(p.s, p.s, p.s);
      m.compose(vPos, q.identity(), vScale);
      trunk.setMatrixAt(i, m);
    });
    g.add(trunk);

    if (pines.length) {
      const low = new THREE.ConeGeometry(1.55, 2.5, 6); low.translate(0, 2.2, 0);
      const top = new THREE.ConeGeometry(1.12, 2.2, 6); top.translate(0, 3.6, 0);
      const mLow = new THREE.InstancedMesh(low, matFn(0xffffff), pines.length);
      const mTop = new THREE.InstancedMesh(top, matFn(0xffffff), pines.length);
      const cols = light ? [0x3b6e42, 0x4e8249, 0x355e3c, 0x628c4a] : [0x294d33, 0x36613c, 0x24422f, 0x48693c];
      pines.forEach((p, i) => {
        q.setFromEuler(e.set(0, (i * 1.7) % 6.28, 0));
        vPos.set(p.x, p.y, p.z); vScale.set(p.s, p.s, p.s);
        m.compose(vPos, q, vScale);
        mLow.setMatrixAt(i, m); mTop.setMatrixAt(i, m);
        const c = col.setHex(cols[i % cols.length]);
        mLow.setColorAt(i, c);
        mTop.setColorAt(i, c.clone().offsetHSL(0, 0, 0.04));
      });
      mLow.castShadow = mTop.castShadow = true;
      g.add(mLow, mTop);
    }

    if (oaks.length) {
      const crown = new THREE.DodecahedronGeometry(1.45, 0); crown.translate(0, 2.7, 0);
      const mOak = new THREE.InstancedMesh(crown, matFn(0xffffff), oaks.length);
      const cols = light ? [0x6e964b, 0x84a34f, 0x588246, 0xb88f46] : [0x4c6e3b, 0x5c753d, 0x3e5e38, 0x8c6d36];
      oaks.forEach((p, i) => {
        q.setFromEuler(e.set((i % 3) * 0.12, (i * 2.1) % 6.28, 0));
        vPos.set(p.x, p.y, p.z); vScale.set(p.s, p.s * 0.92, p.s);
        m.compose(vPos, q, vScale);
        mOak.setMatrixAt(i, m);
        mOak.setColorAt(i, col.setHex(cols[i % cols.length]));
      });
      mOak.castShadow = true;
      g.add(mOak);
    }
    return g;
  }

  if (style === 'atlas') {
    // Kupferstich-Zypressen & gestufte Toon-Kronen (3 Draw Calls)
    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 1.3, 5); trunkGeo.translate(0, 0.65, 0);
    const trunk = new THREE.InstancedMesh(trunkGeo, matFn(pal.black), n);
    const crownGeo = new THREE.ConeGeometry(1.35, 3.6, 5); crownGeo.translate(0, 2.75, 0);
    const crown = new THREE.InstancedMesh(crownGeo, matFn(0xffffff), n);
    const cols = light ? [0x546e4c, 0x6a8259, 0x455e43, 0x7a8a5c] : [0x3d5942, 0x4d6b4c, 0x2f4739, 0x66784c];
    points.forEach((p, i) => {
      q.setFromEuler(e.set(0, (i * 1.3) % 6.28, 0));
      vPos.set(p.x, p.y, p.z);
      const tall = i % 3 === 0 ? 1.25 : 0.92;
      vScale.set(p.s * (tall > 1 ? 0.78 : 1.08), p.s * tall, p.s * (tall > 1 ? 0.78 : 1.08));
      m.compose(vPos, q, vScale);
      trunk.setMatrixAt(i, m); crown.setMatrixAt(i, m);
      crown.setColorAt(i, col.setHex(cols[i % cols.length]));
    });
    crown.castShadow = true;
    g.add(trunk, crown);
    return g;
  }

  // Aquarell-Märchen: weiche runde Wolken-Kronen (SphereGeometry mit gemeinsamen Eckpunkten für samtweiches Shading!)
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.26, 1.7, 5); trunkGeo.translate(0, 0.85, 0);
  const trunk = new THREE.InstancedMesh(trunkGeo, matFn(pal.wood), n);
  const puffA = new THREE.SphereGeometry(1.48, 7, 5); puffA.scale(1.05, 0.92, 1.05); puffA.translate(0, 2.8, 0);
  const puffB = new THREE.SphereGeometry(1.06, 6, 4); puffB.scale(1.05, 0.9, 1.05); puffB.translate(0.72, 2.35, 0.45);
  const mA = new THREE.InstancedMesh(puffA, matFn(0xffffff), n);
  const mB = new THREE.InstancedMesh(puffB, matFn(0xffffff), n);
  const cols = light
    ? [0x47995e, 0x5eab61, 0x7ab857, 0x3b8558, 0x6db35d, 0xe8a47c]
    : [0x367350, 0x488557, 0x5c8f52, 0x2d6148, 0x4f8252, 0xc7806b];
  points.forEach((p, i) => {
    q.setFromEuler(e.set(0, (i * 2.3) % 6.28, 0));
    vPos.set(p.x, p.y, p.z);
    vScale.set(p.s, p.s * (0.9 + (i % 3) * 0.08), p.s);
    m.compose(vPos, q, vScale);
    trunk.setMatrixAt(i, m); mA.setMatrixAt(i, m); mB.setMatrixAt(i, m);
    const c = col.setHex(cols[i % cols.length]);
    mA.setColorAt(i, c);
    mB.setColorAt(i, c.clone().offsetHSL(0.01, 0, 0.05));
  });
  mA.castShadow = mB.castShadow = true;
  g.add(trunk, mA, mB);
  return g;
}

export function buildStyledForest(
  style: MapStyleId,
  light: boolean,
  spots: Array<{ x: number; z: number; s: number }>,
  share: number,
  matFn: (color: number) => THREE.Material,
): THREE.Group {
  const n = Math.round(spots.length * Math.max(0, Math.min(1, share)));
  const standing = spots.slice(0, n).map((p) => ({ ...p, y: styleGroundY(style, p.x, p.z) }));
  const g = buildTreeInstances(style, light, standing, matFn);
  const stumps = spots.length - n;
  if (stumps > 0) {
    const pal = getStylePalette(style, light);
    const sg = new THREE.CylinderGeometry(0.3, 0.38, 0.35, 6); sg.translate(0, 0.17, 0);
    const st = new THREE.InstancedMesh(sg, matFn(pal.wood), Math.min(stumps, 70));
    const m = new THREE.Matrix4();
    for (let i = 0; i < st.count; i++) {
      const p = spots[spots.length - 1 - i];
      m.makeTranslation(p.x, styleGroundY(style, p.x, p.z), p.z);
      st.setMatrixAt(i, m);
    }
    g.add(st);
  }
  return g;
}

export function buildStyledWilds(
  style: MapStyleId,
  light: boolean,
  seed: number,
  inner: number,
  outer: number,
  count: number,
  avoid: (x: number, z: number) => boolean,
  matFn: (color: number) => THREE.Material,
): THREE.Group {
  const r = rnd(seed);
  const pts: Array<{ x: number; z: number; s: number; y: number }> = [];
  for (let i = 0; i < count * 3 && pts.length < count; i++) {
    const a = r() * Math.PI * 2, d = inner + Math.sqrt(r()) * (outer - inner);
    const x = Math.sin(a) * d, z = -Math.cos(a) * d;
    if (avoid(x, z)) continue;
    pts.push({ x, z, s: 0.8 + r() * 0.85, y: terrainHeightAt(style, x, z) - 0.15 });
  }
  return buildTreeInstances(style, light, pts, matFn);
}
