// Realistische Stil-Probe (Phase 6.5, Schritt 1b): PBR-Gelände (Textur-Mischung), animiertes PBR-Wasser,
// echte freie CC0-3D-Modelle (Quaternius) & Poly-Haven-Texturen, echter Tag-/Dämmerung-/Nacht-Zyklus nach Uhrzeit (0–24 h)
// sowie Sparmodus (`&spar=1`) für schwache Handys.
// Aktivierung: `karte.html?stil=real` (optional `&zeit=12` | `&zeit=19` | `&zeit=23`, `&spar=1`).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { mapLandscape, polar, riverDistance, type MapModel, type WallMaterial } from '../data/map';
import { live, type Anim, type ColorPalette } from './models';

export interface RealOptions {
  /** Tageszeit in Stunden (0–24, z. B. 12 = Mittag, 19 = Dämmerung, 23 = Nacht). Standard: echte Uhrzeit. */
  hour: number;
  /** Sparmodus für schwache Handys (kleinere Schattenkarte, kein PMREM, weniger Bäume, einfachere Terrain-Shader). */
  lowPower: boolean;
}

export function isRealStyle(search: string): boolean {
  const raw = new URLSearchParams(search).get('stil')?.toLowerCase();
  return raw === 'real' || raw === 'realistisch';
}

export function parseRealOptions(search: string, defaultWeak: boolean): RealOptions {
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

/** Palette für die prozeduralen Rest-Elemente (Felder, Zäune, Zonen), abgestimmt auf realistische PBR-Töne. */
export const REAL_PALETTE: ColorPalette = {
  wood: 0x6f4a2d, woodDark: 0x452c1a, woodLight: 0x9c7248,
  plaster: 0xd9cdb8, stone: 0x87837b, stoneDark: 0x5c5852,
  thatch: 0xb5914a, roofRed: 0x99422e, roofSlate: 0x48515c, roofGreen: 0x3e5c39,
  leaf: 0x3f6934, leafDark: 0x2b4d27, leafLight: 0x5e823d, grass: 0x5d7a3c,
  water: 0x24566e, field: 0xbda04a, soil: 0x694e34, metal: 0x6a6e75, copper: 0xa66534,
  gold: 0xd4a63a, fire: 0xff7e24, cloth: 0xa8382e, white: 0xebe6dc, black: 0x22201d,
};

// ── Tageszeit-Modell (0–24 h → Sonnenstand, Licht, Himmel, Nachtlicht) ───────

export interface DaylightState {
  hour: number;
  /** Sonnenhöhe in Grad (-50 bis +54). */
  sunElevationDeg: number;
  /** Normierter Richtungsvektor zur Hauptlichtquelle (Sonne am Tag/Dämmerung, Mond nachts). */
  lightDir: THREE.Vector3;
  /** Normierter Sonnenvektor für den Sky-Shader. */
  sunDir: THREE.Vector3;
  /** 0 = voller Tag, 1 = tiefe Nacht. */
  nightFactor: number;
  /** 0 = kein Abend-/Morgenrot, 1 = stärkste goldene Stunde / Dämmerung. */
  duskFactor: number;
  /** 0 = Fenster aus, 1 = Fenster/Feuer/Laternen hell. */
  nightGlow: number;
  /** UI-Hellmodus (tagsüber hell, ab Dämmerung/Nacht dunkel). */
  uiLight: boolean;
}

export function computeDaylight(hour: number): DaylightState {
  // Sonnenbahn: Aufgang ~5:45, Höchststand ~12:30 (+54°), Untergang ~19:20
  // Bei 19:00 steht die Sonne flach (~4.5°) im West-Nordwesten – perfekt sichtbar im Blickfeld (SO → NW) mit langen Schatten!
  const phase = ((hour - 6.0) / 13.4) * Math.PI; // 0 bei 6:00, PI/2 bei 12:42, PI bei 19:24
  let sunElevationDeg: number;
  if (hour >= 5.5 && hour <= 19.7) {
    sunElevationDeg = Math.sin(Math.max(-0.15, Math.min(Math.PI + 0.15, phase))) * 54;
  } else {
    sunElevationDeg = -28;
  }
  // Azimut: wandert von Ost (+X) über Süd (+Z) nach West-Nordwest (-X, -Z) am Abend
  const tDay = Math.max(0, Math.min(1, (hour - 6) / 13.5));
  const azRad = THREE.MathUtils.lerp(Math.PI * 0.45, -Math.PI * 0.72, tDay);
  const elevRad = THREE.MathUtils.degToRad(sunElevationDeg);
  const sunDir = new THREE.Vector3(
    Math.cos(elevRad) * Math.sin(azRad),
    Math.sin(elevRad),
    Math.cos(elevRad) * Math.cos(azRad),
  ).normalize();

  // Dämmerung stark zwischen -4° und +14° Sonnenhöhe
  const duskFactor = Math.exp(-Math.pow((sunElevationDeg - 4.5) / 8.5, 2));
  // Nachtfaktor glatt zwischen +4° (0) und -10° (1)
  const nightFactor = THREE.MathUtils.clamp((4 - sunElevationDeg) / 14, 0, 1);
  // Warmes Fenster-/Laternenlicht schaltet schon in der goldenen Stunde zu
  const nightGlow = THREE.MathUtils.clamp((11 - sunElevationDeg) / 13, 0, 1);

  // Nachts übernimmt kühles Mondlicht aus nordwestlicher Höhe (~38°), damit Gebäude & Schatten plastisch lesbar bleiben
  const moonDir = new THREE.Vector3(-0.55, 0.64, -0.53).normalize();
  const lightDir = nightFactor > 0.65 ? moonDir : sunDir.clone();
  if (lightDir.y < 0.14) {
    lightDir.y = 0.14;
    lightDir.normalize();
  }

  return {
    hour,
    sunElevationDeg,
    lightDir,
    sunDir,
    nightFactor,
    duskFactor,
    nightGlow,
    uiLight: nightFactor < 0.25 && duskFactor < 0.55,
  };
}

// ── Gelände-Höhe (flache Bau-Ringe, eingeschnittenes Flusstal, Hügel & Berge) ─

const M = mapLandscape.mountains;
const angleOf = (x: number, z: number) => ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360;

export function realTerrainHeightAt(x: number, z: number): number {
  const d = Math.hypot(x, z);
  // Flussbett sauber ins Gelände schneiden und Flusstal auch in den Außenhügeln frei halten (Fluss-Fix!)
  const rd = riverDistance(x, z);
  const hw = mapLandscape.river.halfWidth;
  let riverCut = 0;
  if (rd < hw + 6.5) {
    const t = Math.max(0, Math.min(1, (rd - (hw - 0.8)) / 7.3));
    const smooth = t * t * (3 - 2 * t);
    riverCut = -1.55 * (1 - smooth);
  }
  const valleyMask = THREE.MathUtils.smoothstep(rd, hw + 4, hw + 22);
  // Außerhalb der Spielscheibe sanfte natürliche Hügellandschaft (ausgespart im Flusstal)
  let h = 0;
  if (d > 116) {
    const outer = Math.min(1, (d - 116) / 62);
    const smoothOuter = outer * outer * (3 - 2 * outer);
    const hills =
      (Math.sin(x * 0.045) * Math.cos(z * 0.038) + 1) * 5.2 +
      (Math.sin(x * 0.11 + z * 0.08) * 0.5 + 0.5) * 2.2;
    h += hills * smoothOuter * valleyMask;
  }
  // Berge im Osten
  const a = angleOf(x, z);
  if (d > M.inner && a > M.from - 15 && a < M.to + 15) {
    const edge = Math.min(1, Math.min(a - (M.from - 15), M.to + 15 - a) / 15);
    const rise = Math.min(1, (d - M.inner) / 48);
    h += rise * edge * M.height * (0.65 + 0.35 * Math.abs(Math.sin(x * 0.09 + z * 0.05))) * valleyMask;
  }
  return h + riverCut;
}

export function realGroundY(x: number, z: number): number {
  return Math.max(0, realTerrainHeightAt(x, z));
}

// ── Geladene Assets (Poly Haven PBR-Texturen + Quaternius CC0-GLBs) ──────────

interface PbrTexSet {
  diff: THREE.Texture;
  nor: THREE.Texture;
  rough: THREE.Texture;
}

export interface RealAssetBundle {
  textures: {
    grass: PbrTexSet;
    dirt: PbrTexSet;
    cobble: PbrTexSet;
    rock: PbrTexSet;
  };
  models: Record<string, THREE.Group>;
  materials: {
    windowMats: THREE.MeshStandardMaterial[];
    fireMats: THREE.MeshStandardMaterial[];
    sharedPbr: Map<string, THREE.MeshStandardMaterial>;
  };
  /** Gemessene gesamte Ladegröße aller geladenen Dateien (Bytes). */
  loadedBytes: number;
}

const MODEL_FILES: Record<string, string> = {
  hall: './models/real/hall.glb',
  house: './models/real/house.glb',
  house2: './models/real/house2.glb',
  workshop: './models/real/workshop.glb',
  sawmill: './models/real/sawmill.glb',
  store: './models/real/store.glb',
  stable: './models/real/stable.glb',
  mill: './models/real/mill.glb',
  campfire: './models/real/campfire.glb',
  pine: './models/real/pine.glb',
  oak: './models/real/oak.glb',
  stump: './models/real/stump.glb',
};

const TEX_FILES = ['grass', 'dirt', 'cobble', 'rock'] as const;

function configureTexture(tex: THREE.Texture, isColor: boolean, maxAniso: number): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Erzeugt/teilt kalibrierte PBR-Materialien je Quaternius-Materialname (korrigiert das FBX-Metalness=0.4-Problem). */
function upgradeGlbMaterials(
  root: THREE.Object3D,
  shared: Map<string, THREE.MeshStandardMaterial>,
  windowMats: THREE.MeshStandardMaterial[],
  fireMats: THREE.MeshStandardMaterial[],
  nightGlow: number,
  rockNor?: THREE.Texture,
) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const orig = m.material as THREE.MeshStandardMaterial;
    const name = orig?.name || 'Default';
    const baseCol = orig?.color ? orig.color.clone() : new THREE.Color(0x9a9082);
    // Farb-Key mit Materialname kombinieren, damit identische Materialien geteilt & zusammengefasst werden
    const key = `${name}:${baseCol.getHexString()}`;
    let pbr = shared.get(key);
    if (!pbr) {
      const lower = name.toLowerCase();
      let roughness = 0.86;
      let metalness = 0.0;
      let emissive = 0x000000;
      let emissiveIntensity = 0;
      let normalMap: THREE.Texture | null = null;
      let normalScale = new THREE.Vector2(0.35, 0.35);

      if (lower.includes('window')) {
        // Fenster: tagsüber leicht spiegelndes dunkles Glas, in Dämmerung/Nacht warmes Kerzenlicht!
        baseCol.setHex(0x1f2a38);
        roughness = 0.16;
        metalness = 0.28;
        emissive = 0xffa940;
        emissiveIntensity = nightGlow * 2.5;
      } else if (lower.includes('fire')) {
        baseCol.setHex(0xff8424);
        roughness = 0.4;
        metalness = 0.0;
        emissive = 0xff6b14;
        emissiveIntensity = 1.4 + nightGlow * 2.2;
      } else if (lower.includes('metal')) {
        roughness = 0.36;
        metalness = 0.82;
      } else if (lower.includes('roof')) {
        roughness = 0.78;
        metalness = 0.03;
        // Natürliche Dachfarben: Ziegelrot warm-erdig, Schiefer/Blaugrau statt grellem Türkis
        if (lower.includes('red')) {
          baseCol.setHex(0x8c3c2b);
        } else {
          baseCol.setHex(0x4d5a66);
        }
      } else if (lower.includes('plaster') || lower.includes('beige')) {
        roughness = 0.92;
        metalness = 0.0;
        baseCol.setHex(0xd8cbb4);
      } else if (lower.includes('stone')) {
        roughness = 0.9;
        metalness = 0.02;
        if (rockNor) {
          normalMap = rockNor;
          normalScale = new THREE.Vector2(0.28, 0.28);
        }
      } else if (lower.includes('wood')) {
        roughness = 0.86;
        metalness = 0.0;
        baseCol.offsetHSL(0, -0.04, -0.02);
      } else if (lower.includes('green')) {
        roughness = 0.82;
        metalness = 0.0;
        baseCol.setHex(0x3a5f2d);
      }

      pbr = new THREE.MeshStandardMaterial({
        name,
        color: baseCol,
        roughness,
        metalness,
        emissive,
        emissiveIntensity,
        normalMap,
        normalScale,
      });
      shared.set(key, pbr);
      if (lower.includes('window')) windowMats.push(pbr);
      if (lower.includes('fire')) fireMats.push(pbr);
    }
    m.material = pbr;
    m.castShadow = true;
    m.receiveShadow = true;
  });
}

export async function loadRealAssets(
  renderer: THREE.WebGLRenderer,
  daylight: DaylightState,
  lowPower: boolean,
): Promise<RealAssetBundle> {
  const texLoader = new THREE.TextureLoader();
  const gltfLoader = new GLTFLoader();
  const maxAniso = lowPower ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy());
  let loadedBytes = 0;

  const measureAndLoadTex = async (url: string, isColor: boolean): Promise<THREE.Texture> => {
    const res = await fetch(url);
    const blob = await res.blob();
    loadedBytes += blob.size;
    const objUrl = URL.createObjectURL(blob);
    return new Promise((resolve, reject) => {
      texLoader.load(
        objUrl,
        (t) => {
          URL.revokeObjectURL(objUrl);
          resolve(configureTexture(t, isColor, maxAniso));
        },
        undefined,
        (err) => {
          URL.revokeObjectURL(objUrl);
          reject(err);
        },
      );
    });
  };

  const texSets: Record<string, PbrTexSet> = {};
  await Promise.all(
    TEX_FILES.map(async (name) => {
      const [diff, nor, rough] = await Promise.all([
        measureAndLoadTex(`./models/real/tex/${name}_diff.jpg`, true),
        measureAndLoadTex(`./models/real/tex/${name}_nor.jpg`, false),
        measureAndLoadTex(`./models/real/tex/${name}_rough.jpg`, false),
      ]);
      texSets[name] = { diff, nor, rough };
    }),
  );

  const sharedPbr = new Map<string, THREE.MeshStandardMaterial>();
  const windowMats: THREE.MeshStandardMaterial[] = [];
  const fireMats: THREE.MeshStandardMaterial[] = [];
  const models: Record<string, THREE.Group> = {};

  await Promise.all(
    Object.entries(MODEL_FILES).map(async ([id, url]) => {
      const res = await fetch(url);
      const buf = await res.arrayBuffer();
      loadedBytes += buf.byteLength;
      const gltf = await new Promise<any>((resolve, reject) => {
        gltfLoader.parse(buf, '', resolve, reject);
      });
      const root: THREE.Group = gltf.scene;
      upgradeGlbMaterials(root, sharedPbr, windowMats, fireMats, daylight.nightGlow, lowPower ? undefined : texSets.rock.nor);
      models[id] = root;
    }),
  );

  return {
    textures: texSets as RealAssetBundle['textures'],
    models,
    materials: { windowMats, fireMats, sharedPbr },
    loadedBytes,
  };
}

// ── PBR-Materialfabrik für die restlichen prozeduralen Elemente ──────────────

export function createRealMaterialFactory(daylight: DaylightState) {
  return (color: number, opts: { emissive?: number; transparent?: number } = {}): THREE.Material => {
    const transparent = opts.transparent !== undefined && opts.transparent < 1;
    const opacity = opts.transparent ?? 1;
    let emissive = opts.emissive ?? 0x000000;
    let emissiveIntensity = emissive ? 1.2 : 0;
    let roughness = 0.85;
    let metalness = 0.02;

    if (color === REAL_PALETTE.fire) {
      emissive = 0xff701a;
      emissiveIntensity = 1.6 + daylight.nightGlow * 2.0;
      roughness = 0.4;
    } else if (color === REAL_PALETTE.metal || color === REAL_PALETTE.copper || color === REAL_PALETTE.gold) {
      roughness = 0.35;
      metalness = 0.78;
    } else if (color === REAL_PALETTE.water) {
      roughness = 0.12;
      metalness = 0.15;
    }
    return new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      emissive,
      emissiveIntensity,
      transparent,
      opacity,
    });
  };
}

// ── Atmosphäre: Physikalischer Himmel, PMREM-IBL, Sonne/Mond, Sterne, Nebel ──

function buildNightSkyDome(nightFactor: number): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(520, 28, 16);
  const pos = geo.attributes.position;
  const colors: number[] = [];
  const top = new THREE.Color(0x050a16);
  const mid = new THREE.Color(0x0e192e);
  const hor = new THREE.Color(0x1b2942);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = Math.max(0, Math.min(1, pos.getY(i) / 520));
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

  // Sternenhimmel (Points)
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
      const r = 490;
      pts[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pts[i * 3 + 1] = r * Math.cos(ph);
      pts[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      sc.setHSL(0.58 + (rand() - 0.5) * 0.14, 0.3, 0.72 + rand() * 0.28);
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
        size: 2.2,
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

    // Mondscheibe im Nordwesten
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(14, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xe8f0ff, fog: false }),
    );
    moon.position.set(-250, 290, -240);
    g.add(moon);
  }
  return g;
}

export function setupRealAtmosphere(
  daylight: DaylightState,
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  lowPower: boolean,
): void {
  const { nightFactor, duskFactor, sunDir, lightDir } = daylight;
  const shadowSize = lowPower ? 512 : 2048;

  // Physikalischer Himmel am Tag & in der Dämmerung, Sternenhimmel bei Nacht
  let envScene: THREE.Scene | null = null;
  if (nightFactor < 0.75) {
    const sky = new Sky();
    sky.scale.setScalar(900);
    const u = sky.material.uniforms;
    u.turbidity.value = THREE.MathUtils.lerp(2.6, 8.2, duskFactor);
    u.rayleigh.value = THREE.MathUtils.lerp(1.5, 3.1, duskFactor);
    u.mieCoefficient.value = THREE.MathUtils.lerp(0.004, 0.011, duskFactor);
    u.mieDirectionalG.value = THREE.MathUtils.lerp(0.78, 0.88, duskFactor);
    u.sunPosition.value.copy(sunDir).multiplyScalar(400);
    scene.add(sky);

    if (!lowPower) {
      envScene = new THREE.Scene();
      const envSky = new Sky();
      envSky.scale.setScalar(100);
      envSky.material.uniforms.turbidity.value = u.turbidity.value;
      envSky.material.uniforms.rayleigh.value = u.rayleigh.value;
      envSky.material.uniforms.mieCoefficient.value = u.mieCoefficient.value;
      envSky.material.uniforms.mieDirectionalG.value = u.mieDirectionalG.value;
      envSky.material.uniforms.sunPosition.value.copy(sunDir).multiplyScalar(100);
      envScene.add(envSky);
    }
  } else {
    scene.add(buildNightSkyDome(nightFactor));
    if (!lowPower) {
      envScene = new THREE.Scene();
      envScene.add(buildNightSkyDome(nightFactor));
    }
  }

  // Dynamisches PMREM-Umgebungslicht (IBL) für echte PBR-Reflexionen (fein dosiert, damit Schatten tief bleiben)
  if (envScene) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = nightFactor > 0.75 ? 0.45 : duskFactor > 0.45 ? 0.52 : 0.42;
    pmrem.dispose();
  }

  // Sanfte Luftperspektive erst hinter der spielbaren Karte (Vorder- und Mittelgrund bleiben gestochen scharf!)
  const fogDay = new THREE.Color(0xbcd1e0);
  const fogDusk = new THREE.Color(0xb87654);
  const fogNight = new THREE.Color(0x0f1a2e);
  const fogColor = fogDay.clone().lerp(fogDusk, duskFactor).lerp(fogNight, nightFactor);
  scene.background = fogColor;
  scene.fog = new THREE.Fog(fogColor, 165, 430);

  // Belichtung (ACES Filmic): ausgewogen satt am Tag, warm in der Dämmerung, gut lesbar bei Nacht
  renderer.toneMappingExposure = nightFactor > 0.75 ? 1.18 : duskFactor > 0.45 ? 1.08 : 0.94;

  // Himmels- und Boden-Umgebungslicht
  const hemiSky = new THREE.Color(0x9bc4ec).lerp(new THREE.Color(0xe39666), duskFactor).lerp(new THREE.Color(0x4a6aa3), nightFactor);
  const hemiGnd = new THREE.Color(0x495936).lerp(new THREE.Color(0x423026), duskFactor).lerp(new THREE.Color(0x1c2536), nightFactor);
  const hemiIntensity = lowPower
    ? THREE.MathUtils.lerp(0.95, 0.92, nightFactor)
    : THREE.MathUtils.lerp(0.55, 0.72, nightFactor);
  scene.add(new THREE.HemisphereLight(hemiSky, hemiGnd, hemiIntensity));

  // Hauptlicht: Sonne am Tag / tiefstehende Gold-Sonne in der Dämmerung / kühler Mond bei Nacht
  const sunCol = new THREE.Color(0xfff1d6).lerp(new THREE.Color(0xff8e42), duskFactor).lerp(new THREE.Color(0x9ec0f2), nightFactor);
  const sunIntensity = THREE.MathUtils.lerp(2.65, 2.55, duskFactor) * (1 - nightFactor * 0.56);
  const mainLight = new THREE.DirectionalLight(sunCol, sunIntensity);
  mainLight.position.copy(lightDir).multiplyScalar(155);
  mainLight.castShadow = true;
  mainLight.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(mainLight.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 10, far: 380 });
  mainLight.shadow.bias = -0.00045;
  mainLight.shadow.normalBias = 0.035;
  scene.add(mainLight);

  // Ab Dämmerung & Nacht: warmes Dorf-Feuer- und Laternenlicht im Kern & in der Stadt
  if (daylight.nightGlow > 0.25) {
    const g = daylight.nightGlow;
    // Auch im Sparmodus 1 warmes Kern-Licht, damit das Dorf nachts auf dem Handy lebendig und lesbar bleibt
    const coreWarm = new THREE.PointLight(0xffa244, (lowPower ? 62 : 52) * g, 72, 1.4);
    coreWarm.position.set(0, 8.5, 0);
    scene.add(coreWarm);
    if (!lowPower) {
      const fp = polar(209.2, 11);
      const fireLight = new THREE.PointLight(0xff7d26, 38 * g, 36, 1.5);
      fireLight.position.set(fp.x, 3.2, fp.z);
      scene.add(fireLight);
      for (const [a, r] of [[315, 42], [270, 42], [295, 76]] as const) {
        const p = polar(a, r);
        const townLamp = new THREE.PointLight(0xffa84c, 32 * g, 44, 1.5);
        townLamp.position.set(p.x, 6.0, p.z);
        scene.add(townLamp);
      }
    }
  }
}

// ── PBR-Gelände mit 3-fach Textur-Mischung (Gras, Erde/Ufer, Fels) ───────────

function createTerrainSplatMaterial(assets: RealAssetBundle, lowPower: boolean): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGrassDiff = { value: assets.textures.grass.diff };
    shader.uniforms.uDirtDiff = { value: assets.textures.dirt.diff };
    shader.uniforms.uRockDiff = { value: assets.textures.rock.diff };
    shader.uniforms.uGrassRough = { value: assets.textures.grass.rough };
    shader.uniforms.uDirtRough = { value: assets.textures.dirt.rough };
    shader.uniforms.uRockRough = { value: assets.textures.rock.rough };
    shader.uniforms.uGrassNor = { value: assets.textures.grass.nor };
    shader.uniforms.uDirtNor = { value: assets.textures.dirt.nor };
    shader.uniforms.uRockNor = { value: assets.textures.rock.nor };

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
        uniform sampler2D uRockDiff;
        uniform sampler2D uGrassRough;
        uniform sampler2D uDirtRough;
        uniform sampler2D uRockRough;
        uniform sampler2D uGrassNor;
        uniform sampler2D uDirtNor;
        uniform sampler2D uRockNor;
        varying vec4 vSplat;
        varying vec3 vWorldPos;

        // Dual-Scale-Abtastung verhindert sichtbare Kachel-Wiederholung auf großer Fläche
        vec3 sampleDual(sampler2D tex, vec2 p, float s1, float s2) {
          vec2 uv1 = p * s1;
          vec2 uv2 = mat2(0.8, -0.6, 0.6, 0.8) * (p * s2);
          return mix(texture2D(tex, uv1).rgb, texture2D(tex, uv2).rgb, 0.42);
        }`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec3 wSplat = vSplat.rgb / max(0.001, vSplat.r + vSplat.g + vSplat.b);
        vec3 gCol = sampleDual(uGrassDiff, vWorldPos.xz, 0.085, 0.023);
        vec3 dCol = sampleDual(uDirtDiff, vWorldPos.xz, 0.095, 0.029);
        vec3 rCol = sampleDual(uRockDiff, vWorldPos.xz, 0.055, 0.017);
        // Natürliche, satt-organische Wiesen-, Erd- und Felstöne
        gCol *= vec3(0.76, 0.90, 0.68);
        dCol *= vec3(0.84, 0.78, 0.70);
        rCol *= vec3(0.85, 0.84, 0.82);
        vec3 terrainCol = gCol * wSplat.r + dCol * wSplat.g + rCol * wSplat.b;
        // Feine Makro-Variation (Wolken-/Boden-Flecken) + Vertex-AO im Flussbett & Wald
        float macro = 0.91 + 0.16 * sin(vWorldPos.x * 0.031) * cos(vWorldPos.z * 0.027);
        diffuseColor.rgb *= terrainCol * macro * vSplat.a;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float gR = texture2D(uGrassRough, vWorldPos.xz * 0.085).r;
        float dR = texture2D(uDirtRough, vWorldPos.xz * 0.095).r;
        float rR = texture2D(uRockRough, vWorldPos.xz * 0.055).r;
        roughnessFactor = clamp(0.68 + 0.30 * (gR * wSplat.r + dR * wSplat.g + rR * wSplat.b), 0.62, 0.98);`,
      );

    if (!lowPower) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        vec3 gN = texture2D(uGrassNor, vWorldPos.xz * 0.085).rgb * 2.0 - 1.0;
        vec3 dN = texture2D(uDirtNor, vWorldPos.xz * 0.095).rgb * 2.0 - 1.0;
        vec3 rN = texture2D(uRockNor, vWorldPos.xz * 0.055).rgb * 2.0 - 1.0;
        vec3 bN = normalize(gN * wSplat.r + dN * wSplat.g + rN * wSplat.b);
        normal = normalize(normal + vec3(bN.x, 0.0, bN.y) * 0.32);`,
      );
    }
  };
  mat.customProgramCacheKey = () => `real-terrain-splat-${lowPower ? 'low' : 'high'}`;
  return mat;
}

// ── Animiertes PBR-Flusswasser (1 Zeichenaufruf, PMREM-Spiegelung + Wellen) ──

function makeWaterNormalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  // Kachelbares Multi-Oktaven-Value-Noise (organische Flusswellen ohne Schachbrettmuster)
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
    vnoise(u, v, 6) * 0.50 +
    vnoise(u, v, 12) * 0.28 +
    vnoise(u, v, 24) * 0.14 +
    vnoise(u, v, 48) * 0.08;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const eps = 1 / size;
      const dx = (fbm(u + eps, v) - fbm(u - eps, v)) * 5.2;
      const dy = (fbm(u, v + eps) - fbm(u, v - eps)) * 5.2;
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
  tex.repeat.set(1.6, 18);
  return tex;
}

function buildRealRiver(
  points: Array<{ x: number; z: number }>,
  halfWidth: number,
  daylight: DaylightState,
  anims: Anim[],
  lowPower: boolean,
): THREE.Group {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p.x, 0, p.z)));
  const segs = lowPower ? 70 : 120;
  const hw = halfWidth + 0.9; // reicht leicht unter das abgeschrägte Erdufer
  const verts: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const nx = -tan.z;
    const nz = tan.x;
    verts.push(p.x - nx * hw, -0.35, p.z - nz * hw);
    verts.push(p.x + nx * hw, -0.35, p.z + nz * hw);
    uvs.push(0, t, 1, t);
    if (i < segs) {
      const a = i * 2;
      // Korrekte Ausrichtung nach oben (+Y Normale – Fluss-Fix!)
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const waterNor = makeWaterNormalTexture();
  const waterCol = new THREE.Color(0x1e5870)
    .lerp(new THREE.Color(0x52454c), daylight.duskFactor * 0.65)
    .lerp(new THREE.Color(0x162b45), daylight.nightFactor);

  const waterMat = new THREE.MeshStandardMaterial({
    color: waterCol,
    roughness: 0.14,
    metalness: 0.18,
    normalMap: waterNor,
    normalScale: new THREE.Vector2(0.32, 0.32),
    envMapIntensity: lowPower ? 0.9 : 1.5,
    transparent: true,
    opacity: 0.92,
  });
  const waterMesh = new THREE.Mesh(geo, waterMat);
  waterMesh.receiveShadow = true;
  g.add(waterMesh);
  live(waterMesh);
  anims.push((t) => {
    waterNor.offset.y = -t * 0.14;
    waterNor.offset.x = Math.sin(t * 0.25) * 0.04;
  });
  return g;
}

export function buildRealGround(
  assets: RealAssetBundle,
  daylight: DaylightState,
  anims: Anim[],
  lowPower: boolean,
): THREE.Group {
  const g = new THREE.Group();
  const segs = lowPower ? 96 : 150;
  const geo = new THREE.PlaneGeometry(700, 700, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const splats = new Float32Array(pos.count * 4);
  const F = mapLandscape.forest;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const d = Math.hypot(x, z);
    const a = angleOf(x, z);
    const h = realTerrainHeightAt(x, z);
    pos.setY(i, h);

    const rd = riverDistance(x, z);
    const hw = mapLandscape.river.halfWidth;
    // Gewichte: R=Gras, G=Erde/Ufer/Waldboden, B=Fels, A=AO
    let wGrass = 1.0;
    let wDirt = 0.0;
    let wRock = 0.0;
    let ao = 1.0;

    // Flussufer & Flussbett: feuchte Erde/Kies
    if (rd < hw + 8.0) {
      const bank = THREE.MathUtils.clamp(1 - (rd - (hw - 0.5)) / 8.5, 0, 1);
      wDirt = Math.max(wDirt, bank * 1.35);
      wGrass = Math.max(0.05, 1 - bank);
      if (rd < hw) ao = 0.65;
    }
    // Waldsektor: erdiger Waldboden gemischt mit Gras
    if (d > F.inner - 3 && d < F.outer + 6 && a > F.from - 3 && a < F.to + 3) {
      wDirt = Math.max(wDirt, 0.52);
      ao *= 0.92;
    }
    // Hügel & Berge: Felsen ab Höhe > 4.5 m
    if (h > 3.5) {
      const rock = THREE.MathUtils.clamp((h - 3.5) / 7.5, 0, 1);
      wRock = rock * 1.4;
      wGrass *= 1 - rock * 0.85;
      wDirt += rock * 0.25;
    }
    // Subtile Boden-Unebenheiten nahe dem Kern (getrampelte Erde rund um den Platz)
    if (d < 25) {
      wDirt = Math.max(wDirt, 0.22);
    }

    splats[i * 4] = wGrass;
    splats[i * 4 + 1] = wDirt;
    splats[i * 4 + 2] = wRock;
    splats[i * 4 + 3] = ao;
  }
  geo.setAttribute('aSplat', new THREE.BufferAttribute(splats, 4));
  geo.computeVertexNormals();

  const ground = new THREE.Mesh(geo, createTerrainSplatMaterial(assets, lowPower));
  ground.receiveShadow = true;
  g.add(ground);

  // Gepflasterter Dorfplatz & Ringweg im Kern mit Poly-Haven-Kopfsteinpflaster (PBR)
  const plazaMat = new THREE.MeshStandardMaterial({
    map: assets.textures.cobble.diff.clone(),
    normalMap: lowPower ? null : assets.textures.cobble.nor.clone(),
    roughnessMap: assets.textures.cobble.rough.clone(),
    roughness: 0.9,
    metalness: 0.0,
    normalScale: new THREE.Vector2(0.7, 0.7),
  });
  plazaMat.map!.repeat.set(3.5, 3.5);
  plazaMat.map!.needsUpdate = true;
  if (plazaMat.normalMap) { plazaMat.normalMap.repeat.set(3.5, 3.5); plazaMat.normalMap.needsUpdate = true; }
  if (plazaMat.roughnessMap) { plazaMat.roughnessMap.repeat.set(3.5, 3.5); plazaMat.roughnessMap.needsUpdate = true; }

  const plaza = new THREE.Mesh(new THREE.CircleGeometry(8.6, 36), plazaMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.035;
  plaza.receiveShadow = true;
  g.add(plaza);

  const ringMat = plazaMat.clone();
  ringMat.map = assets.textures.cobble.diff.clone();
  ringMat.map.repeat.set(16, 1.2);
  ringMat.map.needsUpdate = true;
  if (!lowPower) {
    ringMat.normalMap = assets.textures.cobble.nor.clone();
    ringMat.normalMap.repeat.set(16, 1.2);
    ringMat.normalMap.needsUpdate = true;
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(22.0, 23.9, 96), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  ring.receiveShadow = true;
  g.add(ring);

  // Fluss im Westen
  g.add(buildRealRiver(mapLandscape.river.points.map(([a, r]) => polar(a, r)), mapLandscape.river.halfWidth, daylight, anims, lowPower));
  return g;
}

// ── Straßen, Steinbrücken und warme Nacht-Laternen ───────────────────────────

function buildStoneBridge(x: number, z: number, angleDeg: number, length: number, assets: RealAssetBundle, lowPower: boolean): THREE.Group {
  const g = new THREE.Group();
  const deckMat = new THREE.MeshStandardMaterial({
    map: assets.textures.cobble.diff,
    normalMap: lowPower ? null : assets.textures.cobble.nor,
    roughness: 0.88,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: assets.textures.rock.diff,
    roughness: 0.9,
    color: 0xc2bcb2,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3c22, roughness: 0.85 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.36, length + 2), deckMat);
  deck.position.y = 0.52;
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // Steinbrüstung links/rechts + Pfeiler ins Flussbett
  for (const sx of [-1.75, 1.75]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, length + 2), stoneMat);
    rail.position.set(sx, 0.98, 0);
    rail.castShadow = true;
    rail.receiveShadow = true;
    g.add(rail);
  }
  for (const sz of [-length * 0.32, 0, length * 0.32]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.2, 0.9), stoneMat);
    pier.position.set(0, -0.5, sz);
    pier.castShadow = true;
    g.add(pier);
  }
  // Holzpfosten als Geländer-Akzent
  for (const sx of [-1.75, 1.75]) {
    for (const sz of [-length * 0.48, length * 0.48]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.25, 6), woodMat);
      post.position.set(sx, 1.1, sz);
      post.castShadow = true;
      g.add(post);
    }
  }
  g.position.set(x, 0, z);
  g.rotation.y = -(angleDeg * Math.PI) / 180;
  return g;
}

export function buildRealRoads(
  assets: RealAssetBundle,
  daylight: DaylightState,
  paved: boolean,
  rail: boolean,
  lowPower: boolean,
): THREE.Group {
  const g = new THREE.Group();
  const R = mapLandscape.roads;
  const texSet = paved ? assets.textures.cobble : assets.textures.dirt;

  for (const a of R.axes) {
    const gate = a === R.gate;
    const from = gate ? 8.2 : 25.4;
    const to = gate ? 136 : 112;
    const len = to - from;
    const width = (gate ? R.gateHalfWidth : R.halfWidth) * 2;
    const diff = texSet.diff.clone();
    diff.repeat.set(Math.max(1, width / 2.8), len / 3.4);
    diff.needsUpdate = true;
    const nor = lowPower ? null : texSet.nor.clone();
    if (nor) { nor.repeat.set(Math.max(1, width / 2.8), len / 3.4); nor.needsUpdate = true; }
    const surface = new THREE.MeshStandardMaterial({
      map: diff,
      normalMap: nor,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.9,
      metalness: 0.0,
      color: paved ? 0xded9cf : 0xc7b395,
    });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(width, len), surface);
    road.rotation.x = -Math.PI / 2;
    road.rotation.z = -(a * Math.PI) / 180;
    const p = polar(a, from + len / 2);
    road.position.set(p.x, 0.045, p.z);
    road.receiveShadow = true;
    g.add(road);

    if (rail && R.railAxes.includes(a)) {
      const railMat = new THREE.MeshStandardMaterial({ color: 0x54575c, metalness: 0.85, roughness: 0.35 });
      for (const off of [-0.45, 0.45]) {
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, len), railMat);
        const q = polar(a, from + len / 2);
        const n = polar(a + 90, off);
        t.position.set(q.x + n.x, 0.1, q.z + n.z);
        t.rotation.y = -(a * Math.PI) / 180;
        g.add(t);
      }
    }

    // Brücke über den Fluss
    let best = { r: 0, d: Infinity };
    for (let r = from; r < to; r += 0.5) {
      const p2 = polar(a, r);
      const d = riverDistance(p2.x, p2.z);
      if (d < best.d) best = { r, d };
    }
    if (best.d < mapLandscape.river.halfWidth) {
      const b = polar(a, best.r);
      g.add(buildStoneBridge(b.x, b.z, a, mapLandscape.river.halfWidth * 2 + 4, assets, lowPower));
    }
  }

  // Straßenlaternen entlang des Kern-Rings und der Hauptachsen (leuchten ab Dämmerung/Nacht warm!)
  const lanternPositions: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < 8; i++) {
    const a = i * 45 + 14;
    lanternPositions.push(polar(a, 22.1));
  }
  for (const a of R.axes) {
    for (const r of [35, 50, 74]) {
      const p = polar(a, r);
      if (riverDistance(p.x, p.z) < mapLandscape.river.halfWidth + 3) continue;
      const side = polar(a + 90, 1.85);
      lanternPositions.push({ x: p.x + side.x, z: p.z + side.z });
    }
  }
  const postGeo = new THREE.CylinderGeometry(0.08, 0.11, 2.7, 5);
  postGeo.translate(0, 1.35, 0);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.7, metalness: 0.35 });
  const posts = new THREE.InstancedMesh(postGeo, postMat, lanternPositions.length);
  const bulbGeo = new THREE.SphereGeometry(0.24, 7, 5);
  bulbGeo.translate(0, 2.75, 0);
  const glow = daylight.nightGlow;
  const bulbMat = new THREE.MeshStandardMaterial({
    color: glow > 0.2 ? 0xffd584 : 0xd6d2c4,
    emissive: 0xff9f38,
    emissiveIntensity: glow * 3.8,
    roughness: 0.25,
  });
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lanternPositions.length);
  const mat4 = new THREE.Matrix4();
  lanternPositions.forEach((p, i) => {
    mat4.makeTranslation(p.x, realGroundY(p.x, p.z), p.z);
    posts.setMatrixAt(i, mat4);
    bulbs.setMatrixAt(i, mat4);
  });
  posts.castShadow = !lowPower;
  g.add(posts, bulbs);
  return g;
}

// ── Echte CC0-Bäume & Baumstümpfe als InstancedMesh (wenige Zeichenaufrufe!) ──

interface ExtractedPart {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  isFoliage: boolean;
}

function extractGlbParts(template: THREE.Group, targetHeight: number): ExtractedPart[] {
  template.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(template);
  const size = box.getSize(new THREE.Vector3());
  const scale = size.y > 0.001 ? targetHeight / size.y : 1;
  const offset = new THREE.Vector3(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);

  const parts: ExtractedPart[] = [];
  template.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const g = m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    g.translate(offset.x, offset.y, offset.z);
    g.scale(scale, scale, scale);
    const mat = m.material as THREE.MeshStandardMaterial;
    const isFoliage = (mat.name || '').toLowerCase().includes('green');
    parts.push({ geo: g, mat, isFoliage });
  });
  return parts;
}

function buildInstancedTrees(
  assets: RealAssetBundle,
  points: Array<{ x: number; y: number; z: number; s: number }>,
  castShadow: boolean,
): THREE.Group {
  const g = new THREE.Group();
  if (!points.length) return g;

  const pinePts: typeof points = [];
  const oakPts: typeof points = [];
  points.forEach((p, i) => (i % 3 === 0 ? oakPts : pinePts).push(p));

  const pineParts = extractGlbParts(assets.models.pine, 5.4);
  const oakParts = extractGlbParts(assets.models.oak, 4.9);

  const pineTints = [0x3c5c34, 0x314e2c, 0x47683c, 0x2b4528];
  const oakTints = [0x4c6e34, 0x5d7a38, 0x3f5e2c, 0x857438, 0x486631];

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const vPos = new THREE.Vector3();
  const vScale = new THREE.Vector3();
  const col = new THREE.Color();

  const emitGroup = (pts: typeof points, parts: ExtractedPart[], tints: number[]) => {
    if (!pts.length) return;
    for (const part of parts) {
      // Eigene Material-Instanz für Instanz-Farbvariation auf dem Laub
      const mat = part.isFoliage
        ? new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.0 })
        : part.mat;
      const im = new THREE.InstancedMesh(part.geo, mat, pts.length);
      pts.forEach((p, i) => {
        q.setFromEuler(e.set(0, (i * 2.39996) % (Math.PI * 2), 0));
        vPos.set(p.x, p.y, p.z);
        vScale.set(p.s, p.s * (0.9 + (i % 4) * 0.07), p.s);
        m4.compose(vPos, q, vScale);
        im.setMatrixAt(i, m4);
        if (part.isFoliage) {
          col.setHex(tints[i % tints.length]);
          im.setColorAt(i, col);
        }
      });
      im.castShadow = castShadow;
      im.receiveShadow = true;
      g.add(im);
    }
  };

  emitGroup(pinePts, pineParts, pineTints);
  emitGroup(oakPts, oakParts, oakTints);
  return g;
}

export function buildRealForest(
  assets: RealAssetBundle,
  spots: Array<{ x: number; z: number; s: number }>,
  share: number,
  lowPower: boolean,
): THREE.Group {
  const n = Math.round(spots.length * Math.max(0, Math.min(1, share)));
  const standing = spots.slice(0, n).map((p) => ({ ...p, y: realGroundY(p.x, p.z) - 0.06 }));
  const g = buildInstancedTrees(assets, standing, true);

  const stumps = spots.length - n;
  if (stumps > 0) {
    const stumpParts = extractGlbParts(assets.models.stump, 0.75);
    const count = Math.min(stumps, lowPower ? 40 : 80);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const vPos = new THREE.Vector3();
    const vScale = new THREE.Vector3();
    for (const part of stumpParts) {
      const im = new THREE.InstancedMesh(part.geo, part.mat, count);
      for (let i = 0; i < count; i++) {
        const p = spots[spots.length - 1 - i];
        q.setFromEuler(e.set(0, i * 1.7, 0));
        vPos.set(p.x, realGroundY(p.x, p.z), p.z);
        vScale.setScalar(0.85 + (i % 3) * 0.14);
        m4.compose(vPos, q, vScale);
        im.setMatrixAt(i, m4);
      }
      im.castShadow = !lowPower;
      im.receiveShadow = true;
      g.add(im);
    }
  }
  return g;
}

function buildLodTrees(
  points: Array<{ x: number; y: number; z: number; s: number }>,
  castShadow: boolean,
): THREE.Group {
  const g = new THREE.Group();
  if (!points.length) return g;
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.3, 1.9, 5);
  trunkGeo.translate(0, 0.95, 0);
  const crownGeo = new THREE.ConeGeometry(1.5, 4.1, 6);
  crownGeo.translate(0, 3.6, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x523925, roughness: 0.9 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, points.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, points.length);
  const tints = [0x375430, 0x436137, 0x2f4a2a, 0x586b36];
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const vPos = new THREE.Vector3();
  const vScale = new THREE.Vector3();
  const col = new THREE.Color();
  points.forEach((p, i) => {
    q.setFromEuler(e.set(0, i * 1.9, 0));
    vPos.set(p.x, p.y, p.z);
    vScale.set(p.s, p.s * (0.9 + (i % 3) * 0.08), p.s);
    m4.compose(vPos, q, vScale);
    trunks.setMatrixAt(i, m4);
    crowns.setMatrixAt(i, m4);
    crowns.setColorAt(i, col.setHex(tints[i % tints.length]));
  });
  crowns.castShadow = castShadow;
  crowns.receiveShadow = true;
  g.add(trunks, crowns);
  return g;
}

export function buildRealWilds(
  assets: RealAssetBundle,
  seed: number,
  inner: number,
  outer: number,
  count: number,
  avoid: (x: number, z: number) => boolean,
  lowPower: boolean,
): THREE.Group {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const target = lowPower ? Math.round(count * 0.42) : Math.round(count * 0.68);
  const nearPts: Array<{ x: number; y: number; z: number; s: number }> = [];
  const farPts: Array<{ x: number; y: number; z: number; s: number }> = [];
  const lodDist = lowPower ? 132 : 162;
  for (let i = 0; i < count * 3 && nearPts.length + farPts.length < target; i++) {
    const a = rand() * Math.PI * 2;
    const d = inner + Math.sqrt(rand()) * (outer - inner);
    const x = Math.sin(a) * d;
    const z = -Math.cos(a) * d;
    if (avoid(x, z)) continue;
    const pt = { x, z, y: realTerrainHeightAt(x, z) - 0.12, s: 0.9 + rand() * 0.85 };
    if (d < lodDist) nearPts.push(pt);
    else farPts.push(pt);
  }
  const g = new THREE.Group();
  // Zweistufiges LOD: nahe Umland-Bäume als echte CC0-3D-Modelle, ferne Hügelbäume als leichte LOD-Instanzen
  g.add(buildInstancedTrees(assets, nearPts, !lowPower));
  g.add(buildLodTrees(farPts, false));
  return g;
}

// ── Echte CC0-Gebäude-Modelle sauber auf ihre Bebauungsplan-Plätze einpassen ──

function mapSlotToRealModelKey(model: MapModel | undefined, slotId: string): string | null {
  switch (model) {
    case 'hall': return 'hall';
    case 'house': return slotId === 'k_townhall' ? 'hall' : 'house';
    case 'sawmill': return 'sawmill';
    case 'store':
    case 'granary': return 'store';
    case 'stable':
    case 'pen': return 'stable';
    case 'windmill':
    case 'library':
    case 'temple': return 'mill';
    case 'campfire':
    case 'ancestorfire': return 'campfire';
    case 'workshop':
    case 'weaver':
    case 'hospital':
    case 'barracks':
    case 'range':
    case 'tannery':
    case 'oven':
    case 'charcoal':
    case 'mason':
    case 'pottery':
    case 'brickkiln':
    case 'smithy':
    case 'smelter':
    case 'mint':
    case 'armorer':
    case 'workbench': {
      // Abwechslung zwischen Fachwerkhaus 1, Fachwerkhaus 2 und Schmiede/Werkstatt
      let h = 0;
      for (let i = 0; i < slotId.length; i++) h = (h * 31 + slotId.charCodeAt(i)) | 0;
      const pick = Math.abs(h) % 3;
      return pick === 0 ? 'workshop' : pick === 1 ? 'house2' : 'house';
    }
    default: return null;
  }
}

export function buildRealSlotModel(
  assets: RealAssetBundle,
  slotId: string,
  model: MapModel | undefined,
  size: number,
  level: number,
  daylight: DaylightState,
  anims: Anim[],
): THREE.Group | null {
  const key = mapSlotToRealModelKey(model, slotId);
  if (!key || !assets.models[key]) return null;

  const clone = assets.models[key].clone(true);
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const dim = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  // Modell genau in den Bebauungsplan-Fußabdruck einpassen (Phase 1.5: Level 1 = 82 %, ab Level 5 = 100 %)
  const levelScale = 0.82 + 0.18 * Math.min(1, (Math.max(1, level) - 1) / 4);
  const maxFoot = Math.hypot(dim.x / 2, dim.z / 2) || 1;
  const desiredR = size * (key === 'campfire' ? 0.56 : 0.94) * levelScale;
  const s = desiredR / maxFoot;

  const wrap = new THREE.Group();
  clone.position.set(-center.x * s, -box.min.y * s, -center.z * s);
  clone.scale.setScalar(s);
  wrap.add(clone);

  // Flackernde Flamme auf Lagerfeuer / Ahnenfeuer
  if (key === 'campfire') {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 1.15, 7),
      new THREE.MeshStandardMaterial({
        color: 0xffa638,
        emissive: 0xff6b14,
        emissiveIntensity: 2.0 + daylight.nightGlow * 2.4,
        roughness: 0.3,
        transparent: true,
        opacity: 0.9,
      }),
    );
    flame.position.y = 0.72;
    wrap.add(flame);
    live(flame);
    anims.push((t) => {
      flame.scale.set(1 + Math.sin(t * 11) * 0.12, 1 + Math.sin(t * 15 + 1.1) * 0.18, 1 + Math.cos(t * 10) * 0.12);
    });
  }

  return wrap;
}

/** Realistisch texturierte Stadtmauer (Poly Haven Fels/Pflaster) für den Probe-Blick. */
export function buildRealWall(
  assets: RealAssetBundle,
  radius: number,
  material: WallMaterial,
  level: number,
  lowPower: boolean,
): THREE.Group {
  const g = new THREE.Group();
  const isWood = material === 'palisade' || material === 'earth';
  const height = isWood ? 2.4 : 3.2 + Math.min(level, 6) * 0.14;
  const thick = isWood ? 0.75 : 1.35;

  const wallDiff = (isWood ? assets.textures.dirt : assets.textures.cobble).diff.clone();
  wallDiff.repeat.set(Math.round(radius * 1.1), 1.4);
  wallDiff.needsUpdate = true;
  const wallNor = lowPower ? null : (isWood ? assets.textures.dirt : assets.textures.cobble).nor.clone();
  if (wallNor) { wallNor.repeat.set(Math.round(radius * 1.1), 1.4); wallNor.needsUpdate = true; }

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallDiff,
    normalMap: wallNor,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.9,
    color: isWood ? 0x876240 : 0xcfc9be,
  });

  // Ringmauer mit Torlücke im Süden (180°)
  const segs = 48;
  const gap = 0.16;
  const arcLen = Math.PI * 2 - gap;
  const startA = Math.PI / 2 + gap / 2;
  for (let i = 0; i < segs; i++) {
    const a1 = startA + (i / segs) * arcLen;
    const a2 = startA + ((i + 1) / segs) * arcLen;
    const am = (a1 + a2) / 2;
    const segLen = radius * (a2 - a1) + 0.15;
    const block = new THREE.Mesh(new THREE.BoxGeometry(segLen, height, thick), wallMat);
    block.position.set(Math.cos(am) * radius, height / 2, Math.sin(am) * radius);
    block.rotation.y = -am + Math.PI / 2;
    block.castShadow = true;
    block.receiveShadow = true;
    g.add(block);
  }

  // Zinnen auf der Steinmauer (verwitterter Naturstein statt hellem Weiß)
  if (!isWood) {
    const capMat = new THREE.MeshStandardMaterial({ color: 0x8d877c, roughness: 0.92 });
    const crenelGeo = new THREE.BoxGeometry(1.15, 0.65, thick + 0.15);
    const count = 44;
    const im = new THREE.InstancedMesh(crenelGeo, capMat, count);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const vPos = new THREE.Vector3();
    const vOne = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < count; i++) {
      const a = startA + ((i + 0.5) / count) * arcLen;
      vPos.set(Math.cos(a) * radius, height + 0.32, Math.sin(a) * radius);
      q.setFromEuler(e.set(0, -a + Math.PI / 2, 0));
      m4.compose(vPos, q, vOne);
      im.setMatrixAt(i, m4);
    }
    im.castShadow = !lowPower;
    im.receiveShadow = true;
    g.add(im);
  }
  return g;
}
