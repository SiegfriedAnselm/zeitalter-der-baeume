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
    oakCluster: THREE.Texture | null;
    pineBough: THREE.Texture | null;
    reedsTex: THREE.Texture | null;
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
  | 'hide'
  | 'birchBark'
  | 'clay'
  | 'bannerRed'
  | 'clockFace'
  | 'slate'
  | 'slateLead'
  | 'gothicStone'
  | 'gothicTrim'
  | 'gothicPlaza'
  | 'stainedGlass'
  | 'stainedRose'
  | 'foliage'
  | 'pineBough'
  | 'reedsCard'
  | 'flint'
  | 'bone'
  | 'berry'
  | 'meat';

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

/**
 * Textur-Satz einer späteren Epoche: kommt nach, ohne dass die Karte darauf wartet.
 * Die Texturen gibt es sofort (leer), das Bild wird eingesetzt, sobald es geladen ist.
 * `queue` sammelt die Aufträge, damit sie erst nach den sofort nötigen Texturen starten.
 */
function loadPbrLater(
  queue: (() => void)[],
  loader: THREE.TextureLoader,
  name: string,
  maxAniso: number,
  opts: { hasNor?: boolean; hasRough?: boolean; hasEmissive?: boolean } = {},
): BauPbrSet {
  const { hasNor = true, hasRough = true, hasEmissive = false } = opts;
  const later = (kind: string, isColor: boolean): THREE.Texture => {
    const tex = new THREE.Texture();
    queue.push(() => loader.load(`${BAU_TEX_BASE}${name}_${kind}.webp`, (t) => {
      tex.image = t.image;
      configTex(tex, isColor, maxAniso);
    }, undefined, () => { /* fehlt: Fläche bleibt ohne diese Textur */ }));
    return tex;
  };
  return {
    diff: later('diff', true),
    nor: hasNor ? later('nor', false) : null,
    rough: hasRough ? later('rough', false) : null,
    emissive: hasEmissive ? later('emissive', true) : null,
  };
}

/**
 * Lädt die 1024-px-PBR-Texturen für den Gebäude-Baukasten (nur bei ?bau=1 aufgerufen).
 * Gewartet wird nur auf Sätze, die bis zur Epoche `age` vorkommen; der Rest lädt danach im Hintergrund.
 */
export async function loadBauAssets(renderer: THREE.WebGLRenderer, lowPower: boolean, age = 10): Promise<BauAssets> {
  const loader = new THREE.TextureLoader();
  const maxAniso = lowPower ? 2 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const grundBase = lowPower ? './models/grund/low/' : './models/grund/';
  const loadGrundCard = async (file: string): Promise<THREE.Texture | null> => {
    try {
      const tex = await loader.loadAsync(`${grundBase}${file}`);
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = maxAniso;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      return tex;
    } catch {
      return null;
    }
  };
  const queue: (() => void)[] = [];
  /** `from` = erste Epoche, in der ein Gebäude den Satz benutzt. */
  const pbrFrom = (from: number, name: string, opts?: Parameters<typeof loadPbr>[3]) =>
    (age >= from ? loadPbr(loader, name, maxAniso, opts) : loadPbrLater(queue, loader, name, maxAniso, opts));
  const [
    bark, timber, shakes, thatch, fieldstone, plaster,
    terracotta, terracottaLight, limestone, ashlar, plaza, copper, concrete, metal, solar, serverGlass,
    oakCluster, pineBough, reedsTex,
  ] = await Promise.all([
    loadPbr(loader, 'bark', maxAniso),
    loadPbr(loader, 'timber', maxAniso),
    loadPbr(loader, 'shakes', maxAniso, { hasRough: false }),
    loadPbr(loader, 'thatch', maxAniso),
    loadPbr(loader, 'fieldstone', maxAniso),
    loadPbr(loader, 'plaster', maxAniso),
    loadPbr(loader, 'terracotta', maxAniso),
    pbrFrom(4, 'terracotta_light'),
    loadPbr(loader, 'limestone', maxAniso),
    pbrFrom(3, 'ashlar'),
    pbrFrom(4, 'plaza'),
    pbrFrom(6, 'copper'),
    pbrFrom(9, 'concrete'),
    loadPbr(loader, 'metal', maxAniso),
    pbrFrom(9, 'solar'),
    pbrFrom(9, 'server_glass', { hasNor: false, hasRough: true, hasEmissive: true }),
    loadGrundCard('oak_cluster.webp'),
    loadGrundCard('pine_bough.webp'),
    loadGrundCard('reeds.webp'),
  ]);
  for (const start of queue) start();
  return {
    textures: {
      bark, timber, shakes, thatch, fieldstone, plaster,
      terracotta, terracottaLight, limestone, ashlar, plaza, copper, concrete, metal, solar, serverGlass,
      oakCluster, pineBough, reedsTex,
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

function slateHash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/** Prozedurale verwitterte Schieferziegel-Textur (Diff + Normal + Rough, 0 KB Download, im Sparmodus 256 px). */
function createSlateTextures(lowPower: boolean): {
  diff: THREE.CanvasTexture;
  nor: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
} | null {
  if (typeof document === 'undefined') return null;
  const s = lowPower ? 256 : 512;
  const rows = 12;
  const cols = 14;
  const tileW = s / cols;
  const tileH = s / rows;

  const diffC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  const norC = document.createElement('canvas');
  diffC.width = diffC.height = s;
  roughC.width = roughC.height = s;
  norC.width = norC.height = s;

  const dCtx = diffC.getContext('2d')!;
  const rCtx = roughC.getContext('2d')!;
  const nCtx = norC.getContext('2d')!;

  const dImg = dCtx.createImageData(s, s);
  const rImg = rCtx.createImageData(s, s);
  const nImg = nCtx.createImageData(s, s);
  const height = new Float32Array(s * s);

  for (let py = 0; py < s; py++) {
    // V läuft in slopedPrism/hipEnd nach oben; Canvas y=0 ist oben → obere Reihen überlappen untere
    const rowF = py / tileH;
    const row = Math.floor(rowF) % rows;
    const localY = rowF - Math.floor(rowF); // 0 = oben am Ziegel, 1 = Überlappungskante unten
    const stagger = (row & 1) ? 0.5 : 0;

    for (let px = 0; px < s; px++) {
      const colF = (px / tileW) + stagger;
      const col = Math.floor(colF) % cols;
      const localX = colF - Math.floor(colF);

      const h1 = slateHash(col + 13, row + 29);
      const h2 = slateHash(col * 3 + 7, row * 5 + 11);
      const grain = slateHash((px >> 1) + col * 19, (py >> 2) + row * 7) - 0.5;
      const fine = slateHash(px * 0.7, py * 0.7) - 0.5;

      // Vertikale Fuge zwischen Nachbarziegeln + kräftige horizontale Überlappungskante (sichtbare Schiefer-Reihen!)
      const edgeX = Math.min(localX, 1 - localX);
      const seamX = edgeX < 0.055 ? (edgeX / 0.055) : 1;
      const bottomLap = localY > 0.84 ? Math.max(0, 1 - (localY - 0.84) / 0.16) : 1;
      const topShadow = localY < 0.12 ? (0.58 + 0.42 * (localY / 0.12)) : 1;

      // Leichte Schiefer-Schräglage + klares Reihen-Relief für realistisches Sonnenlicht
      const tileHVal = (0.30 + 0.54 * localY + 0.13 * h1 + 0.03 * grain) * (0.52 + 0.48 * seamX) * (0.28 + 0.72 * bottomLap);
      height[py * s + px] = tileHVal;

      // Gedecktes Schiefergrau / dezentes Blaugrau (wie in vorlage-kathedrale.png, nicht kräftig blau!)
      const rowTone = ((row % 3) - 1) * 5;
      const base = 120 + rowTone + (h1 - 0.5) * 26 + (h2 - 0.5) * 10 + grain * 8 + fine * 4;
      const weatherEdge = localY > 0.74 && localY <= 0.85 ? 11 : 0;
      const shade = topShadow * (0.76 + 0.24 * seamX) * (0.56 + 0.44 * bottomLap);
      const rr = Math.max(40, Math.min(220, Math.round((base * 0.99 + weatherEdge) * shade)));
      const gg = Math.max(42, Math.min(222, Math.round((base * 1.00 + weatherEdge) * shade)));
      const bb = Math.max(44, Math.min(226, Math.round((base * 1.015 + weatherEdge * 1.01) * shade)));

      const idx = (py * s + px) * 4;
      dImg.data[idx] = rr;
      dImg.data[idx + 1] = gg;
      dImg.data[idx + 2] = bb;
      dImg.data[idx + 3] = 255;

      // Rauheit: matter, leicht seidiger Naturschiefer (0.64..0.88)
      const roughVal = Math.max(138, Math.min(234, Math.round(182 + (h2 - 0.5) * 34 - weatherEdge * 0.9 + (1 - seamX) * 30)));
      rImg.data[idx] = roughVal;
      rImg.data[idx + 1] = roughVal;
      rImg.data[idx + 2] = roughVal;
      rImg.data[idx + 3] = 255;
    }
  }

  // Sobel-Normalmap aus dem Höhenfeld (kräftiger in Y, damit horizontale Ziegelreihen im Licht klar abzeichnen)
  const strengthX = 3.8;
  const strengthY = 5.4;
  for (let py = 0; py < s; py++) {
    const ym = (py - 1 + s) % s;
    const yp = (py + 1) % s;
    for (let px = 0; px < s; px++) {
      const xm = (px - 1 + s) % s;
      const xp = (px + 1) % s;
      const dx = (height[py * s + xp] - height[py * s + xm]) * strengthX;
      const dy = (height[yp * s + px] - height[ym * s + px]) * strengthY;
      const invLen = 1 / Math.hypot(dx, dy, 1);
      const nx = -dx * invLen;
      const ny = dy * invLen;
      const nz = invLen;
      const idx = (py * s + px) * 4;
      nImg.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }

  dCtx.putImageData(dImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);

  const makeTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = lowPower ? 2 : 4;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    diff: makeTex(diffC, true),
    nor: makeTex(norC, false),
    rough: makeTex(roughC, false),
  };
}

/**
 * Prozedurale gotische Kalkstein-Textur (0 KB Download, 512 px / 256 px im Sparmodus):
 * - `diff`: heller, grau-beiger Werkstein im Halbverband mit feiner Porung, klaren Fugen und
 *   subtilen dunklen vertikalen Regenspuren / Verwitterungsschlieren.
 * - `trimDiff`: hellere, feiner behauene Kalkstein-Variante für Gesimse, Maßwerk, Fialen & Strebebögen.
 * - `nor` & `rough`: Sobel-Normalmap und Rauheitsmap aus demselben Quader-Höhenfeld.
 */
function createGothicLimestoneTextures(lowPower: boolean): {
  diff: THREE.CanvasTexture;
  trimDiff: THREE.CanvasTexture;
  nor: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
} | null {
  if (typeof document === 'undefined') return null;
  const s = lowPower ? 256 : 512;
  const rows = 14;
  const cols = 7;
  const blockW = s / cols;
  const blockH = s / rows;

  const diffC = document.createElement('canvas');
  const trimC = document.createElement('canvas');
  const norC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  diffC.width = diffC.height = s;
  trimC.width = trimC.height = s;
  norC.width = norC.height = s;
  roughC.width = roughC.height = s;

  const dCtx = diffC.getContext('2d')!;
  const tCtx = trimC.getContext('2d')!;
  const nCtx = norC.getContext('2d')!;
  const rCtx = roughC.getContext('2d')!;

  const dImg = dCtx.createImageData(s, s);
  const tImg = tCtx.createImageData(s, s);
  const nImg = nCtx.createImageData(s, s);
  const rImg = rCtx.createImageData(s, s);
  const height = new Float32Array(s * s);

  // Deterministische vertikale Regenspuren (Schlieren-Bänder über die Kachelbreite)
  const streakMap = new Float32Array(s);
  const streakLen = new Float32Array(s);
  for (let px = 0; px < s; px++) {
    const u = px / s;
    const coarse = Math.sin(u * Math.PI * 6 + 0.7) * 0.5 + 0.5;
    const med = Math.sin(u * Math.PI * 16 + 2.3) * 0.5 + 0.5;
    const fine = Math.sin(u * Math.PI * 38 + 4.1) * 0.5 + 0.5;
    const h = slateHash(Math.floor(px / 4), 19);
    const val = Math.pow(coarse * 0.45 + med * 0.35 + fine * 0.20, 2.2) * (0.55 + 0.45 * h);
    streakMap[px] = val;
    streakLen[px] = 0.32 + 0.58 * slateHash(Math.floor(px / 5), 71);
  }

  for (let py = 0; py < s; py++) {
    const vNorm = py / s;
    const rowF = py / blockH;
    const row = Math.floor(rowF) % rows;
    const localY = rowF - Math.floor(rowF);
    const stagger = (row & 1) ? 0.5 : 0;

    for (let px = 0; px < s; px++) {
      const colF = px / blockW + stagger;
      const col = Math.floor(colF) % cols;
      const localX = colF - Math.floor(colF);

      const hBlock = slateHash(col + 17, row + 31);
      const hTone = slateHash(col * 3 + 5, row * 7 + 13);
      const pore = slateHash((px >> 1) + col * 11, (py >> 1) + row * 23) - 0.5;
      const micro = slateHash(px * 0.83, py * 0.91) - 0.5;

      // Sanfte Quader-Fugen + leicht abgeschrägte Kanten
      const edgeX = Math.min(localX, 1 - localX);
      const edgeY = Math.min(localY, 1 - localY);
      const mortarX = edgeX < 0.042 ? edgeX / 0.042 : 1;
      const mortarY = edgeY < 0.068 ? edgeY / 0.068 : 1;
      const mortar = Math.min(mortarX, mortarY);
      const bevel = Math.min(1, Math.min(edgeX / 0.12, edgeY / 0.16));

      // Regenspuren: laufen von horizontalen Lagerfugen (localY nahe 0) + über die Wand abwärts
      const rowDrip = Math.max(0, 1 - localY / Math.max(0.24, streakLen[px]));
      const topRainBand = Math.exp(-vNorm * 2.1) * 0.78 + 0.22;
      const rainStreak = streakMap[px] * (0.55 * topRainBand + 0.45 * rowDrip);

      // Höhenfeld für kräftige Stein-Normalmap
      const hVal = (0.34 + 0.42 * bevel + 0.14 * hBlock + 0.06 * pore + 0.04 * micro) * (0.26 + 0.74 * mortar);
      height[py * s + px] = hVal;

      // Authentischer, dezent warmer grau-beiger Kathedral-Kalkstein (Vorlagen-Farbton: Reims/Notre-Dame, kein Kreideweiß!)
      const baseLum = 164 + (hBlock - 0.5) * 30 + (hTone - 0.5) * 14 + pore * 14 + micro * 7;
      const mortarShade = 0.50 + 0.50 * mortar;
      const rainDark = 1 - Math.min(0.46, rainStreak * 0.58);
      const warmShift = (hTone - 0.5) * 7;

      // Wandstein (gothicStone) mit sichtbarer Verwitterung & dunklen Regenspuren
      const sr = Math.max(46, Math.min(226, Math.round((baseLum * 1.078 + warmShift) * mortarShade * rainDark)));
      const sg = Math.max(44, Math.min(220, Math.round((baseLum * 1.006 + warmShift * 0.4) * mortarShade * (rainDark * 0.990))));
      const sb = Math.max(38, Math.min(204, Math.round((baseLum * 0.848 - warmShift * 0.5) * mortarShade * (rainDark * 0.978))));

      // Gliederungsstein (gothicTrim): dezent hellerer, fein behauener Kalkstein für Gesimse, Maßwerk, Fialen & Strebebögen
      const trimLum = 178 + (hBlock - 0.5) * 18 + pore * 9 + micro * 5;
      const trimMortar = 0.66 + 0.34 * mortar;
      const trimRain = 1 - Math.min(0.24, rainStreak * 0.28);
      const tr = Math.max(62, Math.min(234, Math.round(trimLum * 1.072 * trimMortar * trimRain)));
      const tg = Math.max(60, Math.min(228, Math.round(trimLum * 1.004 * trimMortar * trimRain)));
      const tb = Math.max(52, Math.min(212, Math.round(trimLum * 0.858 * trimMortar * trimRain)));

      const idx = (py * s + px) * 4;
      dImg.data[idx] = sr;
      dImg.data[idx + 1] = sg;
      dImg.data[idx + 2] = sb;
      dImg.data[idx + 3] = 255;

      tImg.data[idx] = tr;
      tImg.data[idx + 1] = tg;
      tImg.data[idx + 2] = tb;
      tImg.data[idx + 3] = 255;

      // Rauheit: feinporiger Kalkstein (0.76..0.95), in Fugen & Regenspuren matter
      const roughVal = Math.max(182, Math.min(248, Math.round(206 + (1 - mortar) * 32 + rainStreak * 26 - pore * 12)));
      rImg.data[idx] = roughVal;
      rImg.data[idx + 1] = roughVal;
      rImg.data[idx + 2] = roughVal;
      rImg.data[idx + 3] = 255;
    }
  }

  // Sobel-Normalmap aus Quader-Höhenfeld
  const strength = 3.2;
  for (let py = 0; py < s; py++) {
    const ym = (py - 1 + s) % s;
    const yp = (py + 1) % s;
    for (let px = 0; px < s; px++) {
      const xm = (px - 1 + s) % s;
      const xp = (px + 1) % s;
      const dx = (height[py * s + xp] - height[py * s + xm]) * strength;
      const dy = (height[yp * s + px] - height[ym * s + px]) * strength;
      const invLen = 1 / Math.hypot(dx, dy, 1);
      const nx = -dx * invLen;
      const ny = dy * invLen;
      const nz = invLen;
      const idx = (py * s + px) * 4;
      nImg.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }

  dCtx.putImageData(dImg, 0, 0);
  tCtx.putImageData(tImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const makeTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = lowPower ? 2 : 4;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    diff: makeTex(diffC, true),
    trimDiff: makeTex(trimC, true),
    nor: makeTex(norC, false),
    rough: makeTex(roughC, false),
  };
}

/**
 * Prozedurale gotische Buntglas-Texturen (0 KB Download, 512 px / 256 px im Sparmodus):
 * - `lancet`: hochformatiges Bleiglas-Fenstermuster (Kobaltblau, Rubinrot, Bernstein-Gold, Smaragd, Purpur)
 *   mit dunklen Bleiruten, Bordüre und leuchtenden Medaillons.
 * - `rose`: 12-strahlige radiale Rosetten-Buntglas-Textur passend zu `gothicRoseWindow`.
 */
function createStainedGlassTextures(lowPower: boolean): {
  lancet: THREE.CanvasTexture;
  rose: THREE.CanvasTexture;
} | null {
  if (typeof document === 'undefined') return null;
  const s = lowPower ? 256 : 512;

  // 1. Lanzettfenster-Buntglas (0..1 UV füllt je ein Spitzbogenfenster)
  const lc = document.createElement('canvas');
  lc.width = lc.height = s;
  const ctx = lc.getContext('2d')!;

  // Tiefes Chartres-Kobalt als leuchtender Grundton
  const bg = ctx.createLinearGradient(0, 0, 0, s);
  bg.addColorStop(0, '#2a56c8');
  bg.addColorStop(0.45, '#1d44a8');
  bg.addColorStop(1, '#1a3a8c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  const jewelPalette = ['#d82632', '#2658d8', '#f2b82a', '#249456', '#8a34b0', '#e66c24'];

  // Rauten-Bleiglas-Raster im Hintergrund
  const step = s / 10;
  for (let row = -1; row <= 11; row++) {
    for (let col = -1; col <= 11; col++) {
      const cx = (col + (row & 1) * 0.5) * step;
      const cy = row * step;
      const h = slateHash(col + 31, row + 17);
      const colIdx = Math.floor(h * jewelPalette.length);
      ctx.fillStyle = h > 0.42 ? '#2352c4' : jewelPalette[colIdx];
      ctx.globalAlpha = h > 0.42 ? 0.55 : 0.72;
      ctx.beginPath();
      ctx.moveTo(cx, cy - step * 0.52);
      ctx.lineTo(cx + step * 0.52, cy);
      ctx.lineTo(cx, cy + step * 0.52);
      ctx.lineTo(cx - step * 0.52, cy);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#12151a';
      ctx.lineWidth = Math.max(1.5, s * 0.006);
      ctx.stroke();
    }
  }

  // Farbige gotische Randbordüre (Rubin + Gold + Smaragd)
  const bw = s * 0.11;
  ctx.fillStyle = '#c8202c';
  ctx.fillRect(0, 0, bw, s);
  ctx.fillRect(s - bw, 0, bw, s);
  for (let i = 0; i < 12; i++) {
    const y0 = (i / 12) * s;
    const bh = s / 12;
    ctx.fillStyle = i % 2 === 0 ? '#f0b628' : '#248c52';
    ctx.fillRect(bw * 0.22, y0 + bh * 0.18, bw * 0.56, bh * 0.64);
    ctx.fillRect(s - bw * 0.78, y0 + bh * 0.18, bw * 0.56, bh * 0.64);
  }
  ctx.strokeStyle = '#12151a';
  ctx.lineWidth = Math.max(2, s * 0.01);
  ctx.strokeRect(bw * 0.5, 0, s - bw, s);

  // 3 große leuchtende gotische Mittel-Medaillons (Heiligen- und Maßwerkfelder)
  for (let m = 0; m < 3; m++) {
    const my = s * (0.20 + m * 0.30);
    const mr = s * 0.22;
    const outerCol = m === 0 ? '#f4be32' : m === 1 ? '#dc2634' : '#2aa05a';
    const midCol = m === 0 ? '#dc2834' : m === 1 ? '#f4c038' : '#e89624';
    const coreCol = m === 1 ? '#fff2b0' : '#ffdf78';

    // Vierpass-Außenkranz
    ctx.fillStyle = outerCol;
    ctx.beginPath();
    ctx.arc(s * 0.5, my, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#12151a';
    ctx.lineWidth = Math.max(2.5, s * 0.012);
    ctx.stroke();

    // Mittlerer Juwelenring
    ctx.fillStyle = midCol;
    ctx.beginPath();
    ctx.arc(s * 0.5, my, mr * 0.66, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Warm leuchtender Gold-Kern
    const cg = ctx.createRadialGradient(s * 0.5, my, 1, s * 0.5, my, mr * 0.38);
    cg.addColorStop(0, '#fff7cf');
    cg.addColorStop(0.65, coreCol);
    cg.addColorStop(1, midCol);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(s * 0.5, my, mr * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bleiruten-Kreuz im Medaillon
    ctx.beginPath();
    ctx.moveTo(s * 0.5 - mr, my);
    ctx.lineTo(s * 0.5 + mr, my);
    ctx.moveTo(s * 0.5, my - mr);
    ctx.lineTo(s * 0.5, my + mr);
    ctx.stroke();
  }

  // Horizontale Windeisen (dunkle Eisenstangen typisch für hohe gotische Fenster)
  ctx.fillStyle = '#111419';
  for (let i = 1; i <= 5; i++) {
    ctx.fillRect(0, (i / 6) * s - s * 0.006, s, s * 0.012);
  }

  // 2. Radiale Buntglas-Rosette (12-strahlig, 0..1 UV passend zu CircleGeometry)
  const rc = document.createElement('canvas');
  rc.width = rc.height = s;
  const rctx = rc.getContext('2d')!;
  const cx = s * 0.5;
  const cy = s * 0.5;
  const R = s * 0.49;

  rctx.fillStyle = '#14171d';
  rctx.fillRect(0, 0, s, s);

  const spokes = 12;
  const ringSpecs: Array<{ r0: number; r1: number; colors: string[] }> = [
    { r0: 0.72, r1: 0.98, colors: ['#d82230', '#2458d8', '#f0b626', '#249454'] },
    { r0: 0.44, r1: 0.72, colors: ['#2456d6', '#e2323c', '#8c32b4', '#f4be32'] },
    { r0: 0.22, r1: 0.44, colors: ['#f2bc2e', '#d82634', '#2c68e0'] },
  ];
  for (const ring of ringSpecs) {
    for (let i = 0; i < spokes; i++) {
      const a0 = (i / spokes) * Math.PI * 2;
      const a1 = ((i + 1) / spokes) * Math.PI * 2;
      rctx.fillStyle = ring.colors[i % ring.colors.length];
      rctx.beginPath();
      rctx.arc(cx, cy, R * ring.r1, a0, a1);
      rctx.arc(cx, cy, R * ring.r0, a1, a0, true);
      rctx.closePath();
      rctx.fill();
      rctx.strokeStyle = '#12151a';
      rctx.lineWidth = Math.max(2, s * 0.01);
      rctx.stroke();
    }
  }

  // 12 leuchtende Medaillons im äußeren Blütenkranz
  for (let i = 0; i < spokes; i++) {
    const a = ((i + 0.5) / spokes) * Math.PI * 2;
    const mx = cx + Math.cos(a) * R * 0.76;
    const my = cy + Math.sin(a) * R * 0.76;
    rctx.fillStyle = i % 2 === 0 ? '#ffd85c' : '#ff4d4d';
    rctx.beginPath();
    rctx.arc(mx, my, R * 0.095, 0, Math.PI * 2);
    rctx.fill();
    rctx.strokeStyle = '#12151a';
    rctx.lineWidth = Math.max(2, s * 0.009);
    rctx.stroke();
  }

  // Warm strahlendes goldenes Rosetten-Zentrum
  const centerG = rctx.createRadialGradient(cx, cy, 2, cx, cy, R * 0.24);
  centerG.addColorStop(0, '#fff7cc');
  centerG.addColorStop(0.55, '#f8be34');
  centerG.addColorStop(1, '#d43628');
  rctx.fillStyle = centerG;
  rctx.beginPath();
  rctx.arc(cx, cy, R * 0.23, 0, Math.PI * 2);
  rctx.fill();
  rctx.strokeStyle = '#12151a';
  rctx.lineWidth = Math.max(2.5, s * 0.012);
  rctx.stroke();

  const makeTex = (canvas: HTMLCanvasElement) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = lowPower ? 2 : 4;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    lancet: makeTex(lc),
    rose: makeTex(rc),
  };
}

/**
 * Prozedurale gegerbte Hirschhaut-/Fell-Textur (Epoche 1: Hütten, Tipis, Langhütten, Trockengestelle, Beutel).
 * Warme natürliche Lederflecken, feine Falten und zarte Stichnähte (0 KB Download, per `tint` fein abtönbar).
 */
function createHideTextures(lowPower: boolean): {
  diff: THREE.CanvasTexture;
  nor: THREE.CanvasTexture;
} | null {
  if (typeof document === 'undefined') return null;
  const s = lowPower ? 256 : 512;

  const dc = document.createElement('canvas');
  dc.width = dc.height = s;
  const dctx = dc.getContext('2d')!;

  const nc = document.createElement('canvas');
  nc.width = nc.height = s;
  const nctx = nc.getContext('2d')!;

  // Grundton: warmes helles gegerbtes Hirschleder (ideal für warme Sand- bis Rehbraun-Tints)
  dctx.fillStyle = '#e2ccb0';
  dctx.fillRect(0, 0, s, s);
  nctx.fillStyle = 'rgb(128,128,255)';
  nctx.fillRect(0, 0, s, s);

  // Weiche organische Fell-Fleckung (mehrere Überlagerungen)
  for (let i = 0; i < 75; i++) {
    const x = slateHash(i * 1.37, 2.1) * s;
    const y = slateHash(3.7, i * 1.91) * s;
    const r = s * (0.09 + slateHash(i, i * 0.73) * 0.22);
    const warm = slateHash(i * 2.3, 5.4);
    const col = warm < 0.34
      ? 'rgba(154, 102, 62, 0.22)'
      : warm < 0.70
        ? 'rgba(246, 226, 194, 0.28)'
        : 'rgba(190, 138, 92, 0.20)';
    for (const ox of [-s, 0, s]) {
      for (const oy of [-s, 0, s]) {
        const g = dctx.createRadialGradient(x + ox, y + oy, r * 0.1, x + ox, y + oy, r);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        dctx.fillStyle = g;
        dctx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
  }

  // Feine Leder-Poren & Haarstrich-Textur + dezente Normal-Struktur
  for (let i = 0; i < 950; i++) {
    const x = slateHash(i * 4.13, 1.7) * s;
    const y = slateHash(9.2, i * 3.17) * s;
    const len = 3 + slateHash(i, 7.1) * 7;
    const ang = (slateHash(i * 1.9, 2.8) - 0.5) * 0.55 + Math.PI * 0.5;
    const dark = slateHash(i, 11.3) > 0.45;
    dctx.strokeStyle = dark ? 'rgba(84, 52, 28, 0.14)' : 'rgba(244, 224, 192, 0.11)';
    dctx.lineWidth = Math.max(1, s * 0.0025);
    dctx.beginPath();
    dctx.moveTo(x, y);
    dctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    dctx.stroke();

    nctx.strokeStyle = dark ? 'rgb(112,120,250)' : 'rgb(144,136,250)';
    nctx.lineWidth = Math.max(1, s * 0.003);
    nctx.beginPath();
    nctx.moveTo(x, y);
    nctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    nctx.stroke();
  }

  // Subtile zusammengenähte Haut-Bahnen (dunklere Nahtlinien + kleine Quer-Stiche)
  const seams = [s * 0.34, s * 0.72];
  for (const sy of seams) {
    dctx.strokeStyle = 'rgba(66, 39, 20, 0.42)';
    dctx.lineWidth = Math.max(1.5, s * 0.004);
    dctx.beginPath();
    dctx.moveTo(0, sy);
    for (let x = 0; x <= s; x += s / 16) {
      dctx.lineTo(x, sy + Math.sin((x / s) * Math.PI * 4 + sy) * (s * 0.012));
    }
    dctx.stroke();

    // Kleine Kreuzstiche entlang der Naht
    const step = s / 26;
    dctx.strokeStyle = 'rgba(204, 174, 128, 0.52)';
    dctx.lineWidth = Math.max(1.2, s * 0.003);
    for (let x = step * 0.5; x < s; x += step) {
      const yy = sy + Math.sin((x / s) * Math.PI * 4 + sy) * (s * 0.012);
      dctx.beginPath();
      dctx.moveTo(x - step * 0.16, yy - s * 0.012);
      dctx.lineTo(x + step * 0.16, yy + s * 0.012);
      dctx.stroke();
    }
  }

  const wrap = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = lowPower ? 2 : 4;
    tex.needsUpdate = true;
    return tex;
  };
  return { diff: wrap(dc, true), nor: wrap(nc, false) };
}

/**
 * Prozedurale Birkenrinden-Textur (helles Silbergrau-Creme mit waagerechten dunklen Lentizellen-Bändern).
 * Ideal für gebogene Birkenstangen der Urzeit-Kuppelhütten (`k_house1`), 0 KB Download.
 */
function createBirchBarkTexture(lowPower: boolean): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const s = lowPower ? 256 : 512;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#cfc5b4';
  ctx.fillRect(0, 0, s, s);

  // Sanfte helle/graue Rindenschattierung
  for (let i = 0; i < 48; i++) {
    const y = slateHash(i * 2.1, 4.3) * s;
    const h = s * (0.015 + slateHash(i, 9.1) * 0.048);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(150, 138, 120, 0.36)' : 'rgba(232, 224, 210, 0.34)';
    ctx.fillRect(0, y, s, h);
  }

  // Charakteristische dunkle waagerechte Birken-Lentizellen und Rindenrisse
  for (let i = 0; i < 240; i++) {
    const x = slateHash(i * 3.7, 1.9) * s;
    const y = slateHash(5.1, i * 2.8) * s;
    const w = s * (0.06 + slateHash(i * 1.4, 7.2) * 0.28);
    const h = Math.max(1.5, s * (0.005 + slateHash(i, 3.3) * 0.013));
    ctx.fillStyle = i % 4 === 0 ? 'rgba(48, 38, 28, 0.80)' : 'rgba(84, 70, 54, 0.56)';
    ctx.fillRect(x, y, w, h);
    if (x + w > s) ctx.fillRect(x - s, y, w, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = lowPower ? 2 : 4;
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
    ...(() => {
      const ht = createHideTextures(assets.lowPower);
      const bt = createBirchBarkTexture(assets.lowPower);
      return {
        hide: new THREE.MeshStandardMaterial({
          map: ht?.diff ?? t.plaster.diff,
          normalMap: ht?.nor ?? t.plaster.nor,
          color: 0xffffff,
          roughness: 0.91,
          metalness: 0.0,
          vertexColors: true,
          side: THREE.DoubleSide,
          envMapIntensity: 0.34,
          normalScale: new THREE.Vector2(1.1, 1.1),
        }),
        birchBark: new THREE.MeshStandardMaterial({
          map: bt ?? t.bark.diff,
          normalMap: t.bark.nor,
          color: 0xd8cfc0,
          roughness: 0.90,
          metalness: 0.0,
          vertexColors: true,
          envMapIntensity: 0.30,
          normalScale: new THREE.Vector2(0.95, 0.95),
        }),
      };
    })(),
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
    slate: (() => {
      const st = createSlateTextures(assets.lowPower);
      return new THREE.MeshStandardMaterial({
        map: st?.diff ?? t.shakes.diff,
        normalMap: st?.nor ?? t.shakes.nor,
        roughnessMap: st?.rough ?? null,
        normalScale: new THREE.Vector2(1.48, 1.48),
        color: 0xe6e6e6,
        roughness: 0.84,
        metalness: 0.04,
        vertexColors: true,
        envMapIntensity: 0.28,
      });
    })(),
    slateLead: pbr(t.metal, {
      color: 0x767c84,
      roughness: 0.54,
      metalness: 0.26,
      envMapIntensity: 0.44,
      normalScale: new THREE.Vector2(0.85, 0.85),
    }),
    // Heller, fein verwitterter grau-beiger Kalkstein (mit Normal-Map & vertikalen Regenspuren) für gotische Sakralbauten
    // (Kathedrale, Kloster, Sanktum), prozedural erzeugt (0 KB Download) ohne Dom/Halle zu verändern.
    ...(() => {
      const gl = createGothicLimestoneTextures(assets.lowPower);
      const sg = createStainedGlassTextures(assets.lowPower);
      const isNight = glow > 0.12;
      return {
        gothicStone: new THREE.MeshStandardMaterial({
          map: gl?.diff ?? t.ashlar.diff,
          normalMap: gl?.nor ?? t.ashlar.nor,
          roughnessMap: gl?.rough ?? t.ashlar.rough,
          color: gl ? 0xffffff : 0xcbd8e8,
          roughness: 0.90,
          metalness: 0.01,
          vertexColors: true,
          envMapIntensity: 0.28,
          normalScale: new THREE.Vector2(1.90, 1.90),
        }),
        gothicTrim: new THREE.MeshStandardMaterial({
          map: gl?.trimDiff ?? t.limestone.diff,
          normalMap: gl?.nor ?? t.limestone.nor,
          roughnessMap: gl?.rough ?? t.limestone.rough,
          color: gl ? 0xffffff : 0xdfe9f4,
          roughness: 0.85,
          metalness: 0.01,
          vertexColors: true,
          envMapIntensity: 0.30,
          normalScale: new THREE.Vector2(1.45, 1.45),
        }),
        // Gotische Kalkstein-Platzplatten (wiederverwendet CC0-Textur `plaza` mit warm-graubeigem Kalkstein-Ton, 0 KB Download)
        gothicPlaza: pbr(t.plaza, {
          color: 0xd6cdc0,
          roughness: 0.89,
          metalness: 0.0,
          envMapIntensity: 0.18,
          normalScale: new THREE.Vector2(1.52, 1.52),
        }),
        // Gotisches Buntglas (Lanzettfenster): tagsüber dunkles, leicht schimmerndes Bleiglas, nachts farbig leuchtend von innen
        stainedGlass: new THREE.MeshStandardMaterial({
          map: sg?.lancet ?? null,
          color: isNight ? 0x726c66 : 0x26303c,
          roughness: 0.16,
          metalness: 0.24,
          vertexColors: true,
          envMapIntensity: 0.96,
          emissive: new THREE.Color(isNight ? 0xfff0d6 : 0x485870),
          emissiveMap: sg?.lancet ?? null,
          emissiveIntensity: isNight ? glow * 2.15 : 0.03,
        }),
        // Radiales Buntglas für gotische Maßwerk-Rosetten
        stainedRose: new THREE.MeshStandardMaterial({
          map: sg?.rose ?? null,
          color: isNight ? 0x7a726a : 0x242c38,
          roughness: 0.15,
          metalness: 0.24,
          vertexColors: true,
          envMapIntensity: 0.98,
          emissive: new THREE.Color(isNight ? 0xfff2dc : 0x485870),
          emissiveMap: sg?.rose ?? null,
          emissiveIntensity: isNight ? glow * 2.40 : 0.03,
        }),
      };
    })(),
    // Wiederverwendete Vegetations-Karten aus public/models/grund/ (CC0, bereits im Cache, 0 KB Zusatz-Assets)
    foliage: new THREE.MeshStandardMaterial({
      map: t.oakCluster,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.0,
      color: 0xc2dc9c,
      envMapIntensity: 0.42,
    }),
    pineBough: new THREE.MeshStandardMaterial({
      map: t.pineBough,
      alphaTest: 0.40,
      side: THREE.DoubleSide,
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.0,
      color: 0xaac498,
      envMapIntensity: 0.40,
    }),
    reedsCard: new THREE.MeshStandardMaterial({
      map: t.reedsTex,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.0,
      color: 0xd0d4b0,
      envMapIntensity: 0.34,
    }),
    // Urzeit-Naturmaterialien: dunkler angeschlagener Feuerstein, Knochen/Geweih, Waldbeeren, getrocknetes Fleisch
    flint: pbr(t.fieldstone, {
      color: 0x8e95a0,
      roughness: 0.56,
      metalness: 0.04,
      envMapIntensity: 0.55,
      normalScale: new THREE.Vector2(1.35, 1.35),
    }),
    bone: pbr(t.plaster, {
      color: 0xeee2c8,
      roughness: 0.64,
      metalness: 0.02,
      normalScale: new THREE.Vector2(0.45, 0.45),
    }),
    berry: pbr(null, {
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.02,
      envMapIntensity: 0.42,
    }),
    meat: pbr(t.plaster, {
      color: 0x8c3528,
      roughness: 0.74,
      metalness: 0.02,
      normalScale: new THREE.Vector2(0.8, 0.8),
    }),
  };
}
