// Gemeinsame PBR-Materialien (1024 px WebP, CC0 + 1 KI-Fassade) für den Gebäude-Baukasten (Phase 6.6).
// Alle Gebäude teilen sich denselben Material-Satz → minimalste Zeichenaufrufe dank mergeStatic().
import * as THREE from 'three';
import type { DaylightState } from '../grund';

export const BAU_TEX_BASE = './models/bau/';

export interface BauPbrSet {
  diff: THREE.Texture;
  nor: THREE.Texture | null;
  rough: THREE.Texture | null;
  emissive?: THREE.Texture | null;
}

export interface BauAssets {
  textures: {
    bark: BauPbrSet;
    timber: BauPbrSet;
    shakes: BauPbrSet;
    thatch: BauPbrSet;
    fieldstone: BauPbrSet;
    plaster: BauPbrSet;
    terracotta: BauPbrSet;
    terracottaLight: BauPbrSet;
    limestone: BauPbrSet;
    ashlar: BauPbrSet;
    plaza: BauPbrSet;
    copper: BauPbrSet;
    concrete: BauPbrSet;
    metal: BauPbrSet;
    solar: BauPbrSet;
    serverGlass: BauPbrSet;
  };
  lowPower: boolean;
}

export type BauMatKey =
  | 'bark'
  | 'woodCut'
  | 'timber'
  | 'timberDark'
  | 'shakes'
  | 'thatch'
  | 'fieldstone'
  | 'fieldstoneDark'
  | 'plaster'
  | 'terracotta'
  | 'terracottaTile'
  | 'limestone'
  | 'ashlar'
  | 'limestoneTrim'
  | 'copper'
  | 'copperRib'
  | 'concrete'
  | 'concreteDark'
  | 'metalLight'
  | 'metalDark'
  | 'solar'
  | 'iron'
  | 'forgedSteel'
  | 'coal'
  | 'gold'
  | 'rope'
  | 'wicker'
  | 'glassWarm'
  | 'glassDom'
  | 'serverGlass'
  | 'cyanLed'
  | 'forgeGlow'
  | 'forgeCore'
  | 'water'
  | 'earthPad'
  | 'cobblePad'
  | 'stonePad'
  | 'bronze'
  | 'fur'
  | 'clay'
  | 'bannerRed'
  | 'clockFace';

export type BauMaterialMap = Record<BauMatKey, THREE.MeshStandardMaterial>;

function configTex(tex: THREE.Texture, isColor: boolean, maxAniso: number): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

async function loadPbr(
  loader: THREE.TextureLoader,
  name: string,
  maxAniso: number,
  opts: { hasNor?: boolean; hasRough?: boolean; hasEmissive?: boolean } = {},
): Promise<BauPbrSet> {
  const { hasNor = true, hasRough = true, hasEmissive = false } = opts;
  const loadOpt = async (file: string, isColor: boolean) => {
    try {
      return configTex(await loader.loadAsync(`${BAU_TEX_BASE}${file}`), isColor, maxAniso);
    } catch {
      return null;
    }
  };
  const [diff, nor, rough, emissive] = await Promise.all([
    loader.loadAsync(`${BAU_TEX_BASE}${name}_diff.webp`).then((t) => configTex(t, true, maxAniso)),
    hasNor ? loadOpt(`${name}_nor.webp`, false) : Promise.resolve(null),
    hasRough ? loadOpt(`${name}_rough.webp`, false) : Promise.resolve(null),
    hasEmissive ? loadOpt(`${name}_emissive.webp`, true) : Promise.resolve(null),
  ]);
  return { diff, nor, rough, emissive };
}

/** Lädt alle 1024-px-PBR-Texturen für den Gebäude-Baukasten (nur bei ?bau=1 aufgerufen). */
export async function loadBauAssets(renderer: THREE.WebGLRenderer, lowPower: boolean): Promise<BauAssets> {
  const loader = new THREE.TextureLoader();
  const maxAniso = lowPower ? 2 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const [
    bark, timber, shakes, thatch, fieldstone, plaster,
    terracotta, terracottaLight, limestone, ashlar, plaza, copper, concrete, metal, solar, serverGlass,
  ] = await Promise.all([
    loadPbr(loader, 'bark', maxAniso),
    loadPbr(loader, 'timber', maxAniso),
    loadPbr(loader, 'shakes', maxAniso, { hasRough: false }),
    loadPbr(loader, 'thatch', maxAniso),
    loadPbr(loader, 'fieldstone', maxAniso),
    loadPbr(loader, 'plaster', maxAniso),
    loadPbr(loader, 'terracotta', maxAniso),
    loadPbr(loader, 'terracotta_light', maxAniso),
    loadPbr(loader, 'limestone', maxAniso),
    loadPbr(loader, 'ashlar', maxAniso),
    loadPbr(loader, 'plaza', maxAniso),
    loadPbr(loader, 'copper', maxAniso),
    loadPbr(loader, 'concrete', maxAniso),
    loadPbr(loader, 'metal', maxAniso),
    loadPbr(loader, 'solar', maxAniso),
    loadPbr(loader, 'server_glass', maxAniso, { hasNor: false, hasRough: true, hasEmissive: true }),
  ]);
  return {
    textures: {
      bark, timber, shakes, thatch, fieldstone, plaster,
      terracotta, terracottaLight, limestone, ashlar, plaza, copper, concrete, metal, solar, serverGlass,
    },
    lowPower,
  };
}

function createClockFaceTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  const cx = s / 2;
  const cy = s / 2;
  const r = s * 0.46;

  // Warmes Elfenbein-Zifferblatt mit zartem Radialverlauf
  const bg = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
  bg.addColorStop(0, '#fcf6e8');
  bg.addColorStop(0.82, '#efe2c6');
  bg.addColorStop(1, '#d2be96');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Äußerer & innerer Gold-/Dunkelring
  ctx.strokeStyle = '#3b2e1e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.94, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#9e7a34';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.64, 0, Math.PI * 2);
  ctx.stroke();

  // 60 Minuten-Striche
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const major = i % 5 === 0;
    const r0 = r * (major ? 0.85 : 0.89);
    const r1 = r * 0.93;
    ctx.strokeStyle = major ? '#2b2218' : '#6c5a42';
    ctx.lineWidth = major ? 3 : 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Römische Ziffern I..XII
  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#251d14';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const rr = r * 0.74;
    ctx.fillText(romans[i], cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }

  // Dekorative goldene Rosette in der Mitte
  ctx.fillStyle = '#b98f3a';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.10, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Erstellt den gemeinsamen PBR-Material-Satz abgestimmt auf Tageszeit, Tonemapping und Vertex-AO. */
export function createBauMaterials(assets: BauAssets, daylight: DaylightState): BauMaterialMap {
  const t = assets.textures;
  const glow = daylight.nightGlow;
  const env = 0.52;

  const pbr = (
    set: BauPbrSet | null,
    opts: THREE.MeshStandardMaterialParameters,
  ): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({
      map: set?.diff ?? null,
      normalMap: set?.nor ?? null,
      roughnessMap: set?.rough ?? null,
      normalScale: set?.nor ? new THREE.Vector2(1.0, 1.0) : undefined,
      vertexColors: true,
      envMapIntensity: env,
      roughness: 0.86,
      metalness: 0.02,
      ...opts,
    });

  return {
    bark: pbr(t.bark, { color: 0xdac7b0, roughness: 0.93, normalScale: new THREE.Vector2(1.25, 1.25) }),
    woodCut: pbr(t.timber, { color: 0xfbeed2, roughness: 0.84 }),
    timber: pbr(t.timber, { color: 0xe8d2b0, roughness: 0.85, normalScale: new THREE.Vector2(1.1, 1.1) }),
    timberDark: pbr(t.timber, { color: 0xa28666, roughness: 0.87, normalScale: new THREE.Vector2(1.1, 1.1) }),
    shakes: pbr(t.shakes, { color: 0xe6d8c2, roughness: 0.90, normalScale: new THREE.Vector2(1.3, 1.3) }),
    thatch: pbr(t.thatch, { color: 0xd8c69c, roughness: 0.96, normalScale: new THREE.Vector2(1.2, 1.2) }),
    fieldstone: pbr(t.fieldstone, { color: 0xd8d0c4, roughness: 0.91, normalScale: new THREE.Vector2(1.35, 1.35) }),
    fieldstoneDark: pbr(t.fieldstone, { color: 0x6e6860, roughness: 0.95, normalScale: new THREE.Vector2(1.2, 1.2) }),
    plaster: pbr(t.plaster, { color: 0xede5d6, roughness: 0.90, normalScale: new THREE.Vector2(0.85, 0.85) }),
    terracotta: pbr(t.terracotta, { color: 0xc89a82, roughness: 0.86, normalScale: new THREE.Vector2(1.35, 1.35) }),
    terracottaTile: pbr(t.terracottaLight, { color: 0xf7be92, roughness: 0.84, normalScale: new THREE.Vector2(1.55, 1.55) }),
    limestone: pbr(t.limestone, { color: 0xefe5d0, roughness: 0.87, normalScale: new THREE.Vector2(1.85, 1.85) }),
    ashlar: pbr(t.ashlar, { color: 0xfff8eb, roughness: 0.86, normalScale: new THREE.Vector2(1.38, 1.38) }),
    limestoneTrim: pbr(t.limestone, { color: 0xfffcf4, roughness: 0.80, normalScale: new THREE.Vector2(0.75, 0.75) }),
    copper: pbr(t.copper, {
      color: 0xf4f8ee,
      roughness: 0.68,
      metalness: 0.14,
      envMapIntensity: 0.62,
      normalScale: new THREE.Vector2(1.15, 1.15),
    }),
    copperRib: pbr(t.copper, {
      color: 0xd0dad0,
      roughness: 0.72,
      metalness: 0.14,
      envMapIntensity: 0.56,
      normalScale: new THREE.Vector2(0.88, 0.88),
    }),
    concrete: pbr(t.concrete, { color: 0xdcded9, roughness: 0.84, normalScale: new THREE.Vector2(0.95, 0.95) }),
    concreteDark: pbr(t.concrete, { color: 0x7b8086, roughness: 0.88, normalScale: new THREE.Vector2(0.9, 0.9) }),
    metalLight: pbr(t.metal, { color: 0xc8d2da, roughness: 0.38, metalness: 0.72, envMapIntensity: 0.88 }),
    metalDark: pbr(t.metal, { color: 0x6c7580, roughness: 0.44, metalness: 0.60, envMapIntensity: 0.82 }),
    solar: pbr(t.solar, { color: 0xd8e8f8, roughness: 0.22, metalness: 0.46, envMapIntensity: 1.05 }),
    iron: pbr(t.metal, {
      color: 0x5c5750,
      roughness: 0.56,
      metalness: 0.36,
      envMapIntensity: 0.32,
      normalScale: new THREE.Vector2(1.2, 1.2),
    }),
    forgedSteel: pbr(t.metal, {
      color: 0xa69f94,
      roughness: 0.44,
      metalness: 0.44,
      envMapIntensity: 0.34,
      normalScale: new THREE.Vector2(1.2, 1.2),
    }),
    coal: pbr(t.fieldstone, {
      color: 0x3f3e44,
      roughness: 0.54,
      metalness: 0.14,
      envMapIntensity: 0.68,
      normalScale: new THREE.Vector2(1.65, 1.65),
    }),
    gold: pbr(t.metal, { color: 0xe6bc56, roughness: 0.28, metalness: 0.88, envMapIntensity: 1.05 }),
    rope: pbr(t.thatch, { color: 0xbba172, roughness: 0.95 }),
    wicker: pbr(t.thatch, { color: 0x9b7447, roughness: 0.93 }),
    glassWarm: pbr(null, {
      color: glow > 0.12 ? 0x5c4628 : 0x22262c,
      roughness: 0.18,
      metalness: 0.22,
      envMapIntensity: 0.95,
      emissive: new THREE.Color(0xff9c36),
      emissiveIntensity: glow * 1.45,
    }),
    glassDom: pbr(null, {
      color: glow > 0.12 ? 0x624d30 : 0x1d242d,
      roughness: 0.18,
      metalness: 0.22,
      envMapIntensity: 0.90,
      emissive: new THREE.Color(0xffb24a),
      emissiveIntensity: glow * 1.55,
    }),
    serverGlass: pbr(t.serverGlass, {
      color: 0xd4e6f2,
      roughness: 0.38,
      metalness: 0.30,
      envMapIntensity: 0.92,
      emissive: new THREE.Color(0x52e8ff),
      emissiveMap: t.serverGlass.emissive ?? null,
      emissiveIntensity: 0.45 + glow * 2.1,
    }),
    cyanLed: pbr(null, {
      color: 0x62e5f5,
      roughness: 0.25,
      metalness: 0.1,
      emissive: new THREE.Color(0x3ad8f5),
      emissiveIntensity: 0.55 + glow * 1.9,
    }),
    forgeGlow: pbr(null, {
      color: 0xf24e10,
      roughness: 0.42,
      metalness: 0.0,
      emissive: new THREE.Color(0xff5a12),
      emissiveIntensity: 2.1 + glow * 2.6,
    }),
    forgeCore: pbr(null, {
      color: 0xffe896,
      roughness: 0.30,
      metalness: 0.0,
      emissive: new THREE.Color(0xffb830),
      emissiveIntensity: 2.8 + glow * 3.4,
    }),
    water: pbr(null, {
      color: 0x294c5c,
      roughness: 0.12,
      metalness: 0.18,
      envMapIntensity: 1.1,
    }),
    earthPad: pbr(t.plaster, { color: 0x937e62, roughness: 0.96, normalScale: new THREE.Vector2(0.45, 0.45) }),
    cobblePad: pbr(t.fieldstone, { color: 0xa49c8e, roughness: 0.90, normalScale: new THREE.Vector2(0.85, 0.85) }),
    stonePad: pbr(t.plaza, {
      color: 0xf7e5c6,
      roughness: 0.91,
      metalness: 0.0,
      envMapIntensity: 0.16,
      normalScale: new THREE.Vector2(1.22, 1.22),
    }),
    bronze: pbr(t.metal, {
      color: 0xb98b44,
      roughness: 0.42,
      metalness: 0.72,
      envMapIntensity: 0.88,
      normalScale: new THREE.Vector2(1.0, 1.0),
    }),
    fur: pbr(t.bark, {
      color: 0x8f6642,
      roughness: 0.94,
      metalness: 0.0,
      normalScale: new THREE.Vector2(1.05, 1.05),
    }),
    clay: pbr(t.plaster, {
      color: 0xdbb47c,
      roughness: 0.92,
      metalness: 0.0,
      normalScale: new THREE.Vector2(1.05, 1.05),
    }),
    bannerRed: pbr(t.plaster, {
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
      normalScale: new THREE.Vector2(0.55, 0.55),
    }),
    clockFace: (() => {
      const dialTex = createClockFaceTexture();
      return new THREE.MeshStandardMaterial({
        map: dialTex,
        color: 0xffffff,
        roughness: 0.45,
        metalness: 0.05,
        vertexColors: true,
        envMapIntensity: 0.35,
        emissive: new THREE.Color(0xffcf82),
        emissiveMap: dialTex,
        emissiveIntensity: glow * 0.95,
      });
    })(),
  };
}
