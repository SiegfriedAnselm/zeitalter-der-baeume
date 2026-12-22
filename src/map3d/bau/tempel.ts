// Tempel (Epoche 4, k_temple): dorischer Ringhallentempel aus hellem Marmor mit bemaltem Gebälk, Giebelrelief,
// Dach aus einzelnen Tonziegeln und offenem Kultraum. Vorderseite (Freitreppe, Tor) zeigt nach +Z.
// - Säulen mit echten Kanneluren, Trommelfugen und Entasis; Türen, Halle und Kultraum sind begehbar gebaut (First Person)
// - Antike Tempel waren bunt: Triglyphen blau, Metopen rot, Zierbänder und Gold – deshalb wirkt er hell und lebendig
// - Der Tempelhof (`buildTempelHof`) füllt den freien Ring: Pflaster, Altar mit Feuer, Ölbäume, Zypressen, Umfassungsmauer
// - Farben kommen aus Vertex-Farben auf wenigen Materialien, Texturen entstehen im Code (0 KB Download)
// - Zwei Fassungen: volle Fassung aus der Nähe, einfache für die Ferne (`detail.ts`); Hilfen aus `teile.ts`
import * as THREE from 'three';
import { blendIntoLand } from '../boden';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import type { BauPlazaContext } from './buildings';
import { DetailModel } from './detail';
import { addCampfireFlames, addCirclingDoves } from './effekte';
import { BauKit, hash01 } from './kit';
import { bakeTextures, frame, lattice, PartBin, pick, pol, range, shade, soft, TAU, tileNoise, v3, type Texel, type TexSet, type V } from './teile';

type P2 = [number, number];
const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Farben ──────────────────────────────────────────
const MARBLE = [0xf6efe0, 0xf1e8d6, 0xf9f4e8, 0xebe0cb, 0xf4ead8];
const PAVING = [0xe6d8bd, 0xdccbab, 0xeee2ca, 0xd3c0a0, 0xe2d0b4];
const TILES = [0xd4744a, 0xc7633b, 0xe08a5c, 0xba5433, 0xdc9468];
const IVORY = 0xfaf3e3;
const BLUE = 0x2f72b4;
const RED = 0xb8402e;
const GOLD = 0xffcf62;
const BRONZE = 0xc98d4c;
const OAK = 0xa9764a;

// ── Prozedurale Texturen ────────────────────────────

/** Marmor: hell, feine graue und honigfarbene Adern, leicht porig. */
function marbleTextures() {
  return bakeTextures(1024, 1.5, (u, v, o) => {
    const warpA = tileNoise(u, v, 5, 5, 11) + tileNoise(u, v, 13, 13, 12) * 0.5, fine = tileNoise(u, v, 210, 210, 13);
    const cloud = tileNoise(u, v, 4, 6, 14), mid = tileNoise(u, v, 34, 34, 15);
    const line = Math.abs(Math.sin((u * 2 + v * 3 + warpA * 1.1) * Math.PI));
    const vein = (1 - smoothstep(line, 0.0, 0.10)) * smoothstep(tileNoise(u, v, 7, 7, 16), 0.35, 0.8);
    const pit = smoothstep(tileNoise(u, v, 95, 95, 17), 0.84, 0.95);
    const k = 0.90 + cloud * 0.07 + (mid - 0.5) * 0.05 + (fine - 0.5) * 0.05 - vein * 0.12 - pit * 0.05;
    o.r = 252 * k; o.g = 250 * k * (1 - vein * 0.01); o.b = 246 * k * (1 - (1 - cloud) * 0.035);
    o.h = fine * 0.22 + mid * 0.3 - pit * 0.3 - vein * 0.1;
    o.rough = 0.62 + fine * 0.14 + pit * 0.2;
  });
}

/** Quadermauer: 4 Lagen je Kachel, versetzte Stoßfugen, jeder Quader mit eigenem Ton und Randschlag. */
const ASHLAR_TILE = 1.72;
function ashlarTextures() {
  return bakeTextures(1024, 4, (u, v, o) => {
    const rowF = v * 4, row = Math.floor(rowF) % 4, colF = u * 2 + (row & 1) * 0.5 + (row > 1 ? 0.13 : 0), col = Math.floor(colF) % 2;
    const fx = colF - Math.floor(colF), fy = rowF - Math.floor(rowF);
    const e = Math.min(Math.min(fx, 1 - fx) * (ASHLAR_TILE / 2), Math.min(fy, 1 - fy) * (ASHLAR_TILE / 4));
    const face = smoothstep(e, 0.002, 0.009), boss = smoothstep(e, 0.028, 0.04);
    const h1 = lattice(col, row, 61), h2 = lattice(col, row, 62);
    const fine = tileNoise(u, v, 200, 200, 63), mid = tileNoise(u, v, 28, 28, 64), cloud = tileNoise(u, v, 5, 5, 65);
    const k = (0.86 + h1 * 0.10 + (fine - 0.5) * 0.08 + (mid - 0.5) * 0.08 + cloud * 0.05) * lerp(0.56, 1, face);
    o.r = 254 * k; o.g = lerp(241, 247, h2) * k; o.b = lerp(216, 232, h2) * k;
    o.h = face * 0.5 + boss * 0.12 + fine * 0.10 * boss + mid * 0.16;
    o.rough = lerp(0.95, 0.68 + fine * 0.14, face);
  });
}

/** Neutrale, körnige Fläche für Tonziegel, Erde, Rinde und Körbe. */
function clayTextures() {
  return bakeTextures(512, 2.4, (u, v, o) => {
    const a = tileNoise(u, v, 7, 7, 41), b = tileNoise(u, v, 26, 26, 42), c = tileNoise(u, v, 120, 120, 43);
    const pit = smoothstep(tileNoise(u, v, 70, 70, 44), 0.82, 0.93);
    const k = 0.82 + a * 0.12 + b * 0.10 + c * 0.10 - pit * 0.16;
    o.r = 248 * k; o.g = 244 * k; o.b = 238 * k;
    o.h = a * 0.3 + b * 0.35 + c * 0.32 - pit * 0.5;
    o.rough = 0.84 + c * 0.12;
  });
}

function woodTextures() {
  return bakeTextures(512, 2.2, (u, v, o) => {
    const uu = u + (tileNoise(u, v, 4, 3, 31) - 0.5) * 0.09;
    const fibre = tileNoise(uu, v, 96, 5, 32) * 0.55 + tileNoise(uu, v, 190, 9, 33) * 0.45;
    const crack = smoothstep(tileNoise(uu, v, 60, 4, 35), 0.86, 0.95);
    const k = 0.83 + fibre * 0.24 - crack * 0.24;
    o.r = 247 * k; o.g = 242 * k; o.b = 233 * k;
    o.h = fibre * 0.5 - crack * 0.9;
    o.rough = 0.76 + fibre * 0.14;
  });
}

// Zierbänder: 4 Streifen übereinander, je 4 Wiederholungen in U. Reihenfolge von unten nach oben.
const BAND = { meander: 0, leaf: 1, olive: 2, palmette: 3 } as const;
const KEY: Array<[number, number, number, number]> = [[0, 1, 8, 1], [1, 1, 1, 6], [1, 6, 6, 6], [6, 6, 6, 3], [6, 3, 3.4, 3], [3.4, 3, 3.4, 4.4]];

function ornamentTextures() {
  const mix = (o: Texel, c: number[], k: number) => { o.r = lerp(o.r, c[0], k); o.g = lerp(o.g, c[1], k); o.b = lerp(o.b, c[2], k); };
  const ivory = [250, 240, 216], blue = [44, 108, 172], red = [186, 62, 44], gold = [240, 186, 72], green = [92, 138, 66], dark = [40, 60, 92];
  const edge = (d: number, w = 0.02) => 1 - smoothstep(d, -w, w);
  return bakeTextures(1024, 1.2, (u, v, o) => {
    const band = Math.min(3, Math.floor(v * 4)), y = v * 4 - band, xr = u * 4, x = xr - Math.floor(xr), odd = Math.floor(xr) & 1;
    o.r = 0; o.g = 0; o.b = 0;
    if (band === BAND.meander) {
      mix(o, blue, 1);
      let d = 9;
      const px = x * 8, py = y * 7.4;
      for (const [x0, y0, x1, y1] of KEY) for (const s of [-8, 0, 8]) {
        const cx = clamp(px + s, Math.min(x0, x1), Math.max(x0, x1)), cy = clamp(py, Math.min(y0, y1), Math.max(y0, y1));
        d = Math.min(d, Math.max(Math.abs(px + s - cx), Math.abs(py - cy)));
      }
      mix(o, ivory, edge(d - 0.42, 0.07));
      mix(o, gold, edge(0.035 - Math.min(y, 1 - y) < 0 ? 1 : -1));
    } else if (band === BAND.leaf) {
      // Dorischer Blattstab: hängende Zungen, abwechselnd rot und blau
      mix(o, dark, 1);
      const half = (Math.floor(x * 2) + odd * 2) & 1, lx = x * 2 - Math.floor(x * 2) - 0.5;
      const w = 0.44 * Math.sqrt(clamp((y - 0.04) / 0.34, 0, 1)), d = Math.abs(lx) - w;
      mix(o, ivory, edge(d)); mix(o, half ? red : blue, edge(d + 0.10)); mix(o, gold, edge(Math.abs(lx) - 0.035) * smoothstep(y, 0.3, 0.34));
      mix(o, ivory, edge(0.90 - y));
    } else if (band === BAND.olive) {
      mix(o, ivory, 1);
      const stem = 0.5 + 0.06 * Math.sin(x * TAU);
      mix(o, green, edge(Math.abs(y - stem) - 0.03));
      for (let i = -1; i < 5; i++) for (const s of [-1, 1]) {
        const cx = (i + (s > 0 ? 0.3 : 0.75)) / 4, dx = (x - cx) * 4, dy = (y - 0.5) * s * 2.2;
        const a = dx * 0.72 + dy * 0.7 - 0.45, b = -dx * 0.7 + dy * 0.72;
        mix(o, green, edge(Math.hypot(a / 0.42, b / 0.13) - 1, 0.12));
        if ((i & 1) === 0) mix(o, gold, edge(Math.hypot(dx - 0.62, dy - 0.38) - 0.12, 0.03));
      }
      mix(o, red, edge(Math.min(y, 1 - y) - 0.06));
    } else {
      mix(o, red, 1);
      const dx = x - 0.5, dy = y - 0.12, a = Math.atan2(dx, dy), r = Math.hypot(dx, dy);
      const petal = Math.abs(Math.cos(a * 3.5)) ** 0.6 * (0.74 - Math.abs(a) * 0.16);
      if (Math.abs(a) < 1.75) { mix(o, ivory, edge(r - petal, 0.02)); mix(o, blue, edge(r - petal * 0.78, 0.02) * smoothstep(r, 0.2, 0.23)); }
      mix(o, gold, edge(r - 0.16)); mix(o, gold, edge(y - 0.07));
      mix(o, gold, edge(Math.abs(Math.hypot(Math.abs(dx) - 0.5, y - 0.3) - 0.14) - 0.035));
    }
    const wear = tileNoise(u, v, 90, 90, 71), blot = tileNoise(u, v, 12, 12, 72);
    const k = 0.90 + wear * 0.10 + blot * 0.06;
    o.r *= k; o.g *= k; o.b *= k;
    mix(o, [238, 226, 204], smoothstep(wear + blot * 0.3, 1.02, 1.14) * 0.7);
    o.h = wear * 0.3; o.rough = 0.72 + wear * 0.15;
  });
}

let textureCache: { marble: TexSet | null; ashlar: TexSet | null; clay: TexSet | null; wood: TexSet | null; paint: TexSet | null } | null = null;

interface TempleMaterials {
  marble: THREE.Material; ashlar: THREE.Material; clay: THREE.Material; wood: THREE.Material; paint: THREE.Material;
  /** Innenraum: wie Marmor bzw. bemalt, mit warmem Eigenlicht (Öllampen), damit man das Kultbild durch das Tor sieht. */
  inner: THREE.Material; innerPaint: THREE.Material; innerGold: THREE.Material; ivory: THREE.Material;
  gold: THREE.Material; bronze: THREE.Material; soil: THREE.Material; plant: THREE.Material;
}
const materialCache = new WeakMap<BauKit, TempleMaterials>();

function templeMaterials(kit: BauKit, day: DaylightState): TempleMaterials {
  const hit = materialCache.get(kit);
  if (hit) return hit;
  const t = (textureCache ??= { marble: marbleTextures(), ashlar: ashlarTextures(), clay: clayTextures(), wood: woodTextures(), paint: ornamentTextures() });
  const std = (tex: TexSet | null, normal: number, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ ...(tex ?? {}), normalScale: new THREE.Vector2(normal, normal), vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.75, ...o });
  const lamp = (tex: TexSet | null, k: number) => ({ emissive: new THREE.Color(0xffb468), emissiveMap: tex?.map ?? null, emissiveIntensity: (0.14 + day.nightGlow * 0.42) * k });
  const mats: TempleMaterials = {
    marble: std(t.marble, 0.6),
    ashlar: std(t.ashlar, 0.8),
    clay: std(t.clay, 0.9),
    wood: std(t.wood, 0.8),
    paint: std(t.paint, 0.4),
    inner: std(t.marble, 0.5, lamp(t.marble, 1)),
    innerPaint: std(t.paint, 0.3, lamp(t.paint, 0.9)),
    innerGold: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.55, envMapIntensity: 1.1, emissive: new THREE.Color(0xffc070), emissiveIntensity: 0.14 + day.nightGlow * 0.4 }),
    ivory: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, envMapIntensity: 0.8, emissive: new THREE.Color(0xffb468), emissiveIntensity: 0.08 + day.nightGlow * 0.3 }),
    gold: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.62, envMapIntensity: 1.15 }),
    bronze: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.5, envMapIntensity: 0.9 }),
    soil: blendIntoLand(std(t.clay, 1.2, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
    plant: new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.78, metalness: 0, envMapIntensity: 0.55 }),
  };
  // Eigenlicht mit der Vertex-Farbe mischen, sonst verlieren die bemalten Wände nachts ihre Farbe
  for (const k of ['inner', 'innerPaint', 'innerGold', 'ivory'] as const) {
    mats[k].onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb;'); };
    mats[k].customProgramCacheKey = () => 'tempel-eigenlicht';
  }
  materialCache.set(kit, mats);
  return mats;
}

// ── Teile-Sammler ───────────────────────────────────

/** `PartBin` mit Quadern, Zierbändern und runden Strängen für den Tempel. */
class TempleBin extends PartBin {
  tri(mat: THREE.Material, a: V, b: V, c: V, tint: THREE.Color, tile = 1) {
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    for (const p of [a, b, c]) this.vertex(mat, p, n, (p.x + p.z) / tile, p.y / tile, tint);
  }

  /** Bemaltes Zierband auf dem Viereck a→b→c→d; `reps` Wiederholungen, `band` = Streifen im Ornament-Bild. */
  band(mat: THREE.Material, a: V, b: V, c: V, d: V, band: number, reps: number, flip = false) {
    const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(), w = new THREE.Color(1, 1, 1);
    const u1 = Math.max(1, Math.round(reps)) / 4, y0 = (band + 0.012) / 4, y1 = (band + 0.988) / 4, [lo, hi] = flip ? [y1, y0] : [y0, y1];
    const uv: P2[] = [[0, lo], [u1, lo], [u1, hi], [0, hi]], q = [a, b, c, d];
    for (const i of [0, 1, 2, 0, 2, 3]) this.vertex(mat, q[i], n, uv[i][0], uv[i][1], w);
  }

  /** Steinquader mit gebrochenen Oberkanten; Maße als Grenzen, UV mit eigenem Versatz je Stein. */
  slab(mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tint: THREE.Color, o: { bev?: number; tile?: number; low?: number; under?: boolean } = {}) {
    const e = this.far ? 0 : o.bev ?? 0.014, t = o.tile ?? 1.6, s = x0 * 3.7 + z0 * 5.1 + y0 * 9.3, uv: P2 = [hash01(s), hash01(s + 1)], lo = o.low ?? 0.86;
    const ring = (y: number, i: number) => [v3(x0 + i, y, z1 - i), v3(x1 - i, y, z1 - i), v3(x1 - i, y, z0 + i), v3(x0 + i, y, z0 + i)];
    const A = ring(y0, 0), B = ring(y1 - e, 0), C = ring(y1, e);
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      this.quad(mat, A[k], A[n], B[n], B[k], tint, t, [uv[0] + k * 0.31, uv[1]], [lo, 1]);
      if (e > 0) this.quad(mat, B[k], B[n], C[n], C[k], tint, t, [uv[0] + k * 0.31, uv[1]], [1.05, 1.05]);
    }
    this.quad(mat, C[0], C[1], C[2], C[3], tint, t, uv);
    if (o.under) this.quad(mat, A[3], A[2], A[1], A[0], tint, t, uv, [0.86, 0.86]);
  }

  /** Runder Strang entlang der Punkte (Arme, Äste, Girlanden, Voluten). */
  tube(mat: THREE.Material, pts: V[], radii: number[], tint: THREE.Color, seg = 7, squash = 1) {
    if (this.far) {
      if (Math.max(...radii) < 0.03) return;
      seg = 4;
    }
    let side = v3(1, 0, 0);
    const rings = pts.map((p, i) => {
      const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
      const s = side.clone().addScaledVector(t, -side.dot(t));
      if (s.lengthSq() < 0.02) s.set(0, 0, 1).addScaledVector(t, -t.z);
      side = s.normalize();
      return { p, s: side.clone(), q: t.clone().cross(side), r: radii[Math.min(i, radii.length - 1)] };
    });
    this.grid(mat, range(0, TAU, seg), rings.map((_, i) => i), (a, k) => {
      const R = rings[k];
      return { p: R.p.clone().addScaledVector(R.s, Math.cos(a) * R.r).addScaledVector(R.q, Math.sin(a) * R.r * squash), uv: [a * 0.12, k * 0.2], c: tint };
    }, { closed: true });
  }
}

// ── Maße (Meter, Ursprung = Gebäudemitte am Boden) ──
const STEP = 0.3;
const FLOOR = STEP * 3;
/** Halbe Achsmaße der Ringhalle (Säulenmitten). */
const CX = 3.12, CZ = 4.5;
const COL_H = 3.95, COL_R = 0.315;
const FRONT_X = [-CX, -2.04, -0.93, 0.93, 2.04, CX];
const SIDE_Z = Array.from({ length: 8 }, (_, i) => -CZ + (i * CZ * 2) / 7);
/** Außenfläche des Gebälks. */
const AX = CX + 0.27, AZ = CZ + 0.27;
const Y_ARCH = FLOOR + COL_H, Y_FRIEZE = Y_ARCH + 0.42, Y_GEISON = Y_FRIEZE + 0.5, Y_TOP = Y_GEISON + 0.17;
const OVER = 0.34, SLOPE = 0.3;
const TRI_W = 0.25;
/** Bis zu diesem Kameraabstand steht die volle Fassung. */
const VIEW_NEAR = 75;
/** Kultraum (Cella). */
const NX = 2.0, NZ0 = -3.55, NZ1 = 3.15, DOOR_Z = 1.85, WALL = 0.28;
const DOOR = { w: 1.5, h: 2.95 };

const marble = (seed: number) => pick(MARBLE, seed);
const PURE = new THREE.Color(1, 1, 1);

// ── Säule ───────────────────────────────────────────

/** Dorische Säule: 20 scharfkantige Kanneluren, leichte Schwellung, drei Trommelfugen, Kapitell mit Wulst und Platte. */
function column(b: TempleBin, m: TempleMaterials, x: number, z: number, y0: number, H: number, R: number, seed: number, flutes = 20) {
  const capH = R * 1.25, shaft = H - capH, c = marble(seed), joints = [0.27, 0.52, 0.77].map((t) => t + (hash01(seed + t * 9) - 0.5) * 0.05);
  const rad = (t: number) => R * (1 - 0.21 * t + 0.035 * Math.sin(Math.PI * Math.min(1, t * 1.15)));
  const rows: Array<[number, number]> = [[0, 0.8], [0.05, 0.94]];
  let last = 0.05;
  for (const j of [...joints, 1]) {
    rows.push([(last + j) / 2, 1]);
    if (j < 1) rows.push([j - 0.0032, 1], [j, 0.58], [j + 0.0032, 1]);
    last = j;
  }
  rows.push([0.94, 1], [1, 0.9]);
  const drum = (t: number) => { const i = joints.filter((j) => t > j).length; return 1 + (hash01(seed * 3 + i) - 0.5) * 0.09; };
  const S = 3, w = TAU / flutes, tilt = 0.52;
  if (b.far) {
    b.within(frame(v3(x, y0, z)), () => {
      b.lathe(m.marble, [[R, 0], [rad(0.5), shaft * 0.5], [rad(1), shaft], [R * 1.36, shaft + capH * 0.62]], 27, (_, k) => c.clone().multiplyScalar(k === 3 ? 0.98 : 0.92), 1.4);
      b.slab(m.marble, -R * 1.4, R * 1.4, shaft + capH * 0.6, H, -R * 1.4, R * 1.4, c);
    });
    return;
  }
  b.within(frame(v3(x, y0, z), hash01(seed) * 0.02), () => {
    for (let f = 0; f < flutes; f++) for (let s = 0; s < S; s++) for (let k = 0; k < rows.length - 1; k++) {
      const at = (si: number, ki: number) => {
        const u = si / S, a = (f + u) * w, [t, sh] = rows[ki], r = rad(t) * (1 - 0.052 * Math.sin(Math.PI * u)) * (sh < 0.6 ? 0.985 : 1);
        const na = a + tilt * Math.cos(Math.PI * u);
        return () => b.vertex(m.marble, pol(a, r, t * shaft), pol(na, 1, 0.02), (a * R) / 1.1 + seed * 0.37, (t * shaft) / 1.6 + seed * 0.21, c, sh * drum((rows[k][0] + rows[k + 1][0]) / 2) * (1 - 0.13 * Math.sin(Math.PI * u)));
      };
      const A = at(s, k), B = at(s + 1, k), C = at(s + 1, k + 1), D = at(s, k + 1);
      A(); B(); C(); A(); C(); D();
    }
    const r1 = rad(1), e = R * 1.36;
    // Halsringe und Wulst (Echinus)
    b.lathe(m.marble, [[r1 * 0.98, shaft - 0.005], [r1 + 0.018, shaft + 0.01], [r1 + 0.018, shaft + 0.025], [r1 + 0.008, shaft + 0.03], [r1 + 0.03, shaft + 0.045], [r1 + 0.03, shaft + 0.06], [r1 + 0.02, shaft + 0.065],
      [lerp(r1, e, 0.5), shaft + capH * 0.36], [lerp(r1, e, 0.84), shaft + capH * 0.5], [e * 0.985, shaft + capH * 0.6], [e * 0.95, shaft + capH * 0.66]], 28, (_, k) => (k > 0 && k < 6 ? new THREE.Color(k < 3 ? RED : BLUE) : c), 1.4);
    const q = e + 0.015;
    b.slab(m.marble, -q, q, shaft + capH * 0.63, H, -q, q, marble(seed + 1), { bev: 0.012, low: 0.92, under: true });
  });
}

// ── Unterbau ────────────────────────────────────────

/** Ring aus Einzelquadern um ein Rechteck; `cut` lässt Platz (Freitreppe). */
function blockRing(b: TempleBin, mat: THREE.Material, hx: number, hz: number, depth: number, y0: number, y1: number, len: number, seed: number, tone: (s: number) => THREE.Color, bev = 0.016) {
  const gap = b.far ? 0 : 0.004;
  if (b.far) len = 99;
  for (const s of [-1, 1]) {
    const nz = Math.max(1, Math.round((hx * 2) / len)), nx = Math.max(1, Math.round(((hz - depth) * 2) / len));
    for (let i = 0; i < nz; i++) {
      const x0 = lerp(-hx, hx, i / nz) + (i ? gap : 0), x1 = lerp(-hx, hx, (i + 1) / nz) - (i < nz - 1 ? gap : 0), [z0, z1] = s > 0 ? [hz - depth, hz] : [-hz, -hz + depth];
      b.slab(mat, x0, x1, y0, y1 - hash01(seed + i * 3 + s) * 0.004, z0, z1, tone(seed + i * 7 + s * 31), { bev });
    }
    for (let i = 0; i < nx; i++) {
      const z0 = lerp(-hz + depth, hz - depth, i / nx) + gap, z1 = lerp(-hz + depth, hz - depth, (i + 1) / nx) - gap, [x0, x1] = s > 0 ? [hx - depth, hx] : [-hx, -hx + depth];
      b.slab(mat, x0, x1, y0, y1 - hash01(seed + i * 5 + s) * 0.004, z0, z1, tone(seed + i * 11 + s * 57), { bev });
    }
  }
}

function buildBase(b: TempleBin, m: TempleMaterials) {
  const hx = CX + 0.42, hz = CZ + 0.42, dark = new THREE.Color(0x9b8d76);
  for (let k = 0; k < 3; k++) {
    const grow = (2 - k) * 0.29;
    blockRing(b, m.marble, hx + grow, hz + grow, 0.62, k * STEP - (k ? 0.01 : 0.12), (k + 1) * STEP, 0.98, 100 + k * 40, marble);
    b.slab(m.marble, -hx - grow + 0.02, hx + grow - 0.02, -0.1, (k + 1) * STEP - 0.03, -hz - grow + 0.02, hz + grow - 0.02, dark, { bev: 0 });
  }
  // Boden der Halle: Platten in Reihen
  const ix = hx - 0.625, iz = hz - 0.625, nx = b.far ? 1 : 8, nz = b.far ? 1 : 12;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x0 = lerp(-ix, ix, i / nx), x1 = lerp(-ix, ix, (i + 1) / nx), z0 = lerp(-iz, iz, j / nz), z1 = lerp(-iz, iz, (j + 1) / nz);
    if (Math.max(Math.abs(x0), Math.abs(x1)) < NX - 0.3 && z0 > NZ0 + 0.3 && z1 < DOOR_Z - 0.2) continue;
    b.slab(m.marble, x0 + 0.004, x1 - 0.004, FLOOR - 0.08, FLOOR - hash01(i * 13 + j) * 0.004, z0 + 0.004, z1 - 0.004, pick(PAVING, i * 17 + j * 3), { bev: 0.007 });
  }
  // Zwischenstufen in der Mitte: bequeme Freitreppe vor dem Tor
  for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) {
    const z = hz + (2 - k) * 0.29, w = 0.86, x = (i - 1) * w;
    b.slab(m.marble, x - w / 2 + 0.003, x + w / 2 - 0.003, k * STEP - 0.02, (k + 0.5) * STEP, z - 0.02, z + 0.145, marble(300 + k * 9 + i), { bev: 0.012 });
  }
}

// ── Gebälk ──────────────────────────────────────────

/** Kleines Reliefbild in einer Metope: Rosette, Ölzweig oder goldener Schild. */
function metope(b: TempleBin, m: TempleMaterials, x: number, y: number, z: number, w: number, kind: number, seed: number) {
  const iv = shade(IVORY, seed, 0.04), gold = shade(GOLD, seed, 0.08), r = Math.min(w, 0.36) * 0.42;
  if (b.far) {
    b.block(kind === 2 ? m.gold : m.marble, x, y, z + 0.01, r * 1.4, r * 1.4, 0.02, kind === 2 ? gold : iv);
    return;
  }
  b.within(frame(v3(x, y, z)), () => {
    if (kind === 0) {
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU;
        b.within(new THREE.Matrix4().makeRotationZ(a), () => b.blob(m.marble, v3(0, r * 0.62, 0.004), r * 0.23, r * 0.4, 0.022, iv, seed + k, 1, 0, 6, 4));
      }
      b.blob(m.gold, v3(0, 0, 0.012), r * 0.26, r * 0.26, 0.028, gold, seed, 1, 0, 8, 4);
    } else if (kind === 1) {
      b.tube(m.gold, [v3(-r * 0.75, -r * 0.8, 0.012), v3(-r * 0.1, -r * 0.05, 0.018), v3(r * 0.7, r * 0.95, 0.012)], [0.013, 0.011, 0.006], gold, 5);
      for (let k = 0; k < 7; k++) {
        const t = k / 6, s = k % 2 ? 1 : -1, p = v3(lerp(-r * 0.55, r * 0.7, t), lerp(-r * 0.6, r * 0.95, t), 0.012), a = k === 6 ? -0.65 : -0.68 + s * 0.85;
        b.within(frame(p, 0, 0, a), () => b.blob(m.marble, v3(0, r * 0.3, 0), r * 0.13, r * 0.33, 0.016, iv, seed + k, 1, 0, 6, 3));
      }
    } else {
      b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.gold, [[r, 0], [r, 0.02], [r * 0.86, 0.028], [r * 0.8, 0.014], [r * 0.4, 0.034], [r * 0.34, 0.026], [r * 0.16, 0.05], [0.002, 0.056]], 18, () => gold));
    }
  });
}

/** Eine Seite des Gebälks im lokalen Rahmen: x entlang der Wand, z = 0 ist die Außenfläche. */
function entablatureSide(b: TempleBin, m: TempleMaterials, axes: number[], half: number, corner: boolean, seed: number) {
  const D = 0.54, blue = new THREE.Color(BLUE), red = new THREE.Color(RED), end = corner ? half : half - D;
  const lim = (x: number) => clamp(x, -end, end), a0 = Y_ARCH, a1 = Y_FRIEZE;
  // Architrav: Balken von Säule zu Säule, darauf Leiste mit Zierband
  for (let i = 0; i < axes.length - 1; i++) {
    const x0 = i ? axes[i] + 0.003 : -end, x1 = i < axes.length - 2 ? axes[i + 1] - 0.003 : end;
    b.slab(m.marble, x0, x1, a0, a1 - 0.075, -D, 0, marble(seed + i * 3), { bev: 0, low: 0.94, under: true });
  }
  b.slab(m.marble, -lim(half), lim(half), a1 - 0.075, a1, -D, 0.03, shade(RED, seed, 0.04), { bev: 0.006, under: true });
  const yb = a0 + 0.17;
  b.band(m.paint, v3(-half, yb, 0.003), v3(half, yb, 0.003), v3(half, a1 - 0.095, 0.003), v3(-half, a1 - 0.095, 0.003), BAND.meander, (half * 2) / 0.17);
  // Fries: roter Metopengrund, Triglyphen über jeder Säule und jedem Feld
  const f1 = Y_GEISON;
  b.slab(m.marble, -lim(half) + (corner ? 0.05 : 0), lim(half) - (corner ? 0.05 : 0), a1, f1, -D, -0.05, red, { bev: 0, low: 1 });
  const tri: number[] = [];
  axes.forEach((x, i) => {
    tri.push(i === 0 ? -half + TRI_W / 2 : i === axes.length - 1 ? half - TRI_W / 2 : x);
    if (i < axes.length - 1) tri.push((x + axes[i + 1]) / 2);
  });
  tri.forEach((x, i) => {
    const y0 = a1, y1 = f1 - 0.075, w = TRI_W / 3;
    b.slab(m.marble, x - TRI_W / 2, x + TRI_W / 2, y0, f1, -0.06, -0.024, shade(BLUE, seed + i, 0.05).multiplyScalar(0.6), { bev: 0, low: 1 });
    if (b.far) {
      b.quad(m.marble, v3(x - TRI_W / 2, y0, 0), v3(x + TRI_W / 2, y0, 0), v3(x + TRI_W / 2, f1, 0), v3(x - TRI_W / 2, f1, 0), blue);
    } else for (let k = -1; k <= 1; k++) b.beam(m.marble, v3(x + k * w, y0, -0.012), v3(x + k * w, y1, -0.012), w * 0.82, 0.04, shade(BLUE, seed + i * 5 + k, 0.06), { up: v3(0, 0, 1), bevel: 0.26, ends: false });
    if (!b.far) b.slab(m.marble, x - TRI_W / 2, x + TRI_W / 2, y1, f1, -0.05, 0.012, blue, { bev: 0, low: 1, under: true });
    // Tropfenleiste unter dem Triglyphen, Dielenkopf mit Tropfen unter dem Kranzgesims
    if (!b.far) b.slab(m.marble, x - TRI_W / 2, x + TRI_W / 2, a1 - 0.108, a1 - 0.075, 0, 0.026, blue, { bev: 0, low: 1, under: true });
    const drops = (y: number, z: number, h: number) => {
      for (let k = 0; k < 6; k++) b.beam(m.marble, v3(x + (k - 2.5) * (TRI_W / 6), y, z), v3(x + (k - 2.5) * (TRI_W / 6), y - h, z), 0.018, 0.018, new THREE.Color(IVORY), { up: v3(0, 0, 1), w1: 0.027, h1: 0.027, bevel: 0 });
    };
    drops(a1 - 0.106, 0.014, 0.03);
    if (!b.far) b.slab(m.marble, x - TRI_W / 2, x + TRI_W / 2, f1 - 0.03, f1 + 0.01, 0.03, OVER - 0.05, blue, { bev: 0, low: 1, under: true });
    drops(f1 - 0.028, OVER - 0.1, 0.018); drops(f1 - 0.028, OVER - 0.2, 0.018);
    if (i < tri.length - 1) {
      const xm = (x + tri[i + 1]) / 2, w2 = tri[i + 1] - x - TRI_W;
      if (w2 > 0.12) metope(b, m, xm, (a1 + f1) / 2 - 0.02, -0.05, w2, (i + Math.floor(seed)) % 3, seed + i);
    }
  });
  // Kranzgesims
  const gx = corner ? half + OVER : half - D;
  const n = b.far ? 1 : Math.round((gx * 2) / 1.15);
  for (let i = 0; i < n; i++) b.slab(m.marble, lerp(-gx, gx, i / n) + 0.002, lerp(-gx, gx, (i + 1) / n) - 0.002, Y_GEISON, Y_TOP, -D, OVER, marble(seed + 60 + i), { bev: 0.012, under: true });
  const bx = half + OVER;
  b.band(m.paint, v3(-bx, Y_GEISON + 0.035, OVER + 0.003), v3(bx, Y_GEISON + 0.035, OVER + 0.003), v3(bx, Y_TOP - 0.02, OVER + 0.003), v3(-bx, Y_TOP - 0.02, OVER + 0.003), BAND.leaf, (bx * 2) / 0.19);
}

function buildEntablature(b: TempleBin, m: TempleMaterials) {
  for (const [ry, seed] of [[0, 11], [Math.PI, 12]]) b.within(frame(v3(0, 0, ry ? -AZ : AZ), ry), () => entablatureSide(b, m, FRONT_X, AX, true, seed));
  for (const [s, seed] of [[1, 13], [-1, 14]]) b.within(frame(v3(s * AX, 0, 0), (s * Math.PI) / 2), () => entablatureSide(b, m, SIDE_Z, AZ, false, seed));
  // Decke der Ringhalle: Balkenraster auf blauem Grund mit goldenen Sternen
  const X = AX - 0.5, Z = AZ - 0.5, y = Y_FRIEZE - 0.02, sky = new THREE.Color(0x3b7fc0);
  b.quad(m.marble, v3(-X, y, -Z), v3(X, y, -Z), v3(X, y, Z), v3(-X, y, Z), sky, 1.6);
  if (b.far) return;
  const nx = 10, nz = 16;
  const inside = (x: number, z: number) => Math.abs(x) < NX - 0.2 && z > NZ0 + 0.2 && z < DOOR_Z - 0.2;
  for (let i = 0; i <= nx; i++) {
    const x = lerp(-X, X, i / nx);
    if (Math.abs(x) > NX - 0.2) b.slab(m.marble, x - 0.045, x + 0.045, y - 0.09, y, -Z, Z, marble(i + 700), { bev: 0, under: true });
    else for (const [z0, z1] of [[-Z, NZ0], [DOOR_Z, Z]]) b.slab(m.marble, x - 0.045, x + 0.045, y - 0.09, y, z0, z1, marble(i + 700), { bev: 0, under: true });
  }
  for (let j = 0; j <= nz; j++) {
    const z = lerp(-Z, Z, j / nz), spans = inside(0, z) ? [[-X, -NX], [NX, X]] : [[-X, X]];
    for (const [x0, x1] of spans) b.slab(m.marble, x0, x1, y - 0.085, y, z - 0.045, z + 0.045, marble(j + 730), { bev: 0, under: true });
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = lerp(-X, X, (i + 0.5) / nx), z = lerp(-Z, Z, (j + 0.5) / nz);
    if (inside(x, z)) continue;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI, d = v3(Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09), s = v3(-Math.sin(a) * 0.018, 0, Math.cos(a) * 0.018), c = v3(x, y - 0.006, z);
      b.quad(m.gold, c.clone().sub(d), c.clone().sub(s), c.clone().add(d), c.clone().add(s), new THREE.Color(GOLD));
    }
  }
}

// ── Figuren ─────────────────────────────────────────

interface FigureOpts { skin: THREE.Color; robe: THREE.Color; cloak: THREE.Color; hair: THREE.Color; skinMat: THREE.Material; robeMat: THREE.Material; pose: 'bowl' | 'staff' | 'bless'; flat?: number }

/** Stehende Gewandfigur (Höhe `h`), Blick nach +Z. */
function figure(b: TempleBin, local: THREE.Matrix4, h: number, seed: number, o: FigureOpts) {
  b.within(local.clone().multiply(new THREE.Matrix4().makeScale(h, h, h * (o.flat ?? 1))), () => {
    // Gewand mit fallenden Falten; Gürtel bei 0.6, Überschlag darüber
    const prof: Array<[number, number, number, number]> = [
      [0.134, 0.0, 0.13, 1], [0.126, 0.03, 0.13, 1], [0.108, 0.16, 0.11, 1], [0.100, 0.32, 0.08, 1], [0.102, 0.44, 0.045, 1], [0.097, 0.50, 0.035, 1.0],
      [0.108, 0.505, 0.06, 0.94], [0.100, 0.56, 0.05, 1], [0.078, 0.605, 0.02, 0.8], [0.080, 0.615, 0.02, 1.05], [0.090, 0.67, 0.02, 1], [0.098, 0.73, 0.010, 1], [0.092, 0.782, 0.004, 1], [0.068, 0.812, 0.0, 1], [0.030, 0.836, 0, 0.9]];
    b.grid(o.robeMat, range(0, TAU, b.far ? 6 : 44), prof.map((_, i) => i).filter((i) => !b.far || i % 5 === 0 || i === 14), (a, k) => {
      const [r, y, fold, sh] = prof[k], front = Math.max(0, Math.cos(a));
      const f = Math.sin(a * 11 + Math.sin(a * 3 + seed) * 1.2), knee = k > 1 && k < 5 ? Math.exp(-(((a - 0.45) / 0.35) ** 2)) * 0.02 : 0;
      const bust = k === 10 || k === 11 ? (Math.exp(-(((a - 0.42) / 0.25) ** 2)) + Math.exp(-(((a - TAU + 0.42) / 0.25) ** 2))) * 0.016 : 0;
      const rr = r * (1 + f * fold) + knee + bust, wide = k > 9 ? 1.18 : 1;
      return { p: v3(Math.sin(a) * rr * wide, y, Math.cos(a) * rr * (k > 7 ? 0.70 : 0.84)), uv: [a * 0.3, y * 1.4], c: o.robe, s: sh * (0.84 + f * 0.2) * (0.94 + front * 0.06) };
    }, { closed: true });
    if (b.far) {
      b.block(o.skinMat, 0, 0.93, 0, 0.08, 0.13, 0.09, o.hair);
      return;
    }
    // Mantel schräg über Hüfte und Schulter
    for (let k = 0; k < 5; k++) {
      const pts = range(0, 1, 9).map((t) => { const a = lerp(-1.9, 1.75, t); return v3(Math.sin(a) * 0.112, 0.47 + k * 0.022 + t * 0.13 - Math.sin(t * Math.PI) * 0.05, Math.cos(a) * 0.092); });
      b.tube(o.robeMat, pts, [0.004, 0.014, 0.016, 0.017, 0.017, 0.017, 0.017, 0.016, 0.014, 0.006], o.cloak.clone().multiplyScalar(k % 2 ? 0.86 : 1), 6);
    }
    for (let k = 0; k < 4; k++) b.tube(o.robeMat, range(0, 1, 6).map((t) => v3(0.112 - t * 0.012 + k * 0.004, 0.62 - t * (0.34 + k * 0.03), 0.045 - k * 0.028)), [0.012, 0.016, 0.017, 0.017, 0.018, 0.019, 0.004], o.cloak.clone().multiplyScalar(0.82 + (k % 2) * 0.16), 6);
    // Hals, Kopf, Haar, Reif
    b.tube(o.skinMat, [v3(0, 0.815, 0), v3(0, 0.885, 0.006)], [0.031, 0.027], o.skin, 10);
    b.within(frame(v3(0, 0.866, 0)).multiply(new THREE.Matrix4().makeScale(1.18, 1.16, 1.18)).multiply(frame(v3(0, -0.88, 0))), () => {
      b.blob(o.skinMat, v3(0, 0.922, 0.010), 0.041, 0.055, 0.047, o.skin, seed, 0.95, 0, 14, 10);
      b.blob(o.skinMat, v3(0, 0.916, 0.056), 0.007, 0.015, 0.011, o.skin, seed, 1, 0, 6, 4);
      b.blob(o.skinMat, v3(0, 0.895, 0.049), 0.013, 0.005, 0.007, o.skin.clone().multiplyScalar(0.86), seed, 1, 0, 6, 3);
      for (const s of [-1, 1]) b.blob(o.skinMat, v3(s * 0.017, 0.926, 0.049), 0.009, 0.005, 0.005, o.skin.clone().multiplyScalar(0.62), seed, 1, 0, 6, 3);
      for (let k = 0; k < 9; k++) { const a = lerp(-1.5, 1.5, k / 8); b.blob(o.skinMat, v3(Math.sin(a) * 0.043, 0.948 + Math.cos(a) * 0.012, 0.012 + Math.cos(a) * 0.036), 0.014, 0.013, 0.014, o.hair, k, 1, 0, 6, 4); }
      b.blob(o.skinMat, v3(0, 0.935, -0.008), 0.047, 0.05, 0.05, o.hair, seed, 1, 0.03, 12, 7);
      b.blob(o.skinMat, v3(0, 0.915, -0.062), 0.026, 0.024, 0.024, o.hair, seed, 1, 0.05, 8, 5);
    });
    // Arme
    const arm = (s: number, elbow: V, hand: V) => {
      b.tube(o.skinMat, [v3(s * 0.1, 0.78, 0), v3(s * 0.116, 0.755, 0.002), elbow, elbow.clone().lerp(hand, 0.5), hand], [0.031, 0.029, 0.022, 0.021, 0.014], o.skin, 9);
      b.blob(o.robeMat, v3(s * 0.1, 0.775, 0), 0.029, 0.036, 0.034, o.robe, seed, 1, 0, 10, 7);
      b.blob(o.skinMat, hand, 0.018, 0.018, 0.02, o.skin, seed + s, 1, 0.05, 7, 5);
    };
    if (o.pose === 'bowl') {
      arm(1, v3(0.135, 0.63, 0.03), v3(0.055, 0.645, 0.13)); arm(-1, v3(-0.135, 0.63, 0.03), v3(-0.055, 0.645, 0.13));
    } else if (o.pose === 'staff') {
      arm(-1, v3(-0.17, 0.68, 0.035), v3(-0.19, 0.80, 0.10)); arm(1, v3(0.14, 0.63, 0.03), v3(0.13, 0.62, 0.15));
    } else {
      arm(1, v3(0.15, 0.66, 0.05), v3(0.17, 0.78, 0.13)); arm(-1, v3(-0.135, 0.63, 0.02), v3(-0.115, 0.51, 0.06));
    }
  });
}

/** Flache Schale (Phiale) mit Rand. */
function bowl(b: TempleBin, mat: THREE.Material, at: V, r: number, tint: THREE.Color) {
  b.within(frame(at), () => b.lathe(mat, [[0.01, 0], [r * 0.35, 0.0], [r * 0.45, r * 0.07], [r * 0.85, r * 0.3], [r, r * 0.5], [r * 0.95, r * 0.52], [r * 0.8, r * 0.36], [r * 0.3, r * 0.16], [0.005, r * 0.14]], 20, () => tint));
}

// ── Giebel und Dach ─────────────────────────────────

/** Palmette (Stirnziegel, Giebelschmuck): Fächer aus Blättern über zwei Voluten; Höhe 1, Blick nach +Z. */
function palmette(b: TempleBin, mat: THREE.Material, local: THREE.Matrix4, tint: THREE.Color, petals: number, fine: boolean) {
  if (b.far) petals = 3;
  b.within(local, () => {
    for (let k = 0; k < petals; k++) {
      const a = lerp(-1.35, 1.35, k / (petals - 1)), L = 0.72 - Math.abs(a) * 0.2;
      b.within(frame(v3(0, 0.26, 0), 0, 0, -a), () => b.blob(mat, v3(0, L * 0.56, 0), 0.075, L * 0.46, 0.05, tint, k, 1, 0, fine ? 8 : 5, fine ? 6 : 3));
    }
    b.blob(mat, v3(0, 0.27, 0.03), 0.11, 0.1, 0.09, tint, 1, 1, 0, fine ? 10 : 6, fine ? 6 : 3);
    if (!fine) { b.block(mat, 0, 0.1, 0, 0.5, 0.2, 0.1, tint, 'y', 0.05); return; }
    for (const s of [-1, 1]) b.tube(mat, range(0, 1, 16).map((t) => { const a = t * 7.6, r = 0.17 * (1 - t * 0.8); return v3(s * (0.24 + Math.cos(a) * -r), 0.13 + Math.sin(a) * r, 0); }), [0.045, 0.04, 0.035, 0.03], tint, 6);
    b.block(mat, 0, 0.0, 0, 0.62, 0.1, 0.2, tint, 'y', 0.05);
  });
}

/** Giebelfeld mit Relief: heiliger Baum in der Mitte, Priesterinnen, Hirsche, Krüge in den Ecken. */
function pedimentRelief(b: TempleBin, m: TempleMaterials) {
  const iv = new THREE.Color(IVORY), gold = new THREE.Color(GOLD);
  b.tube(m.gold, [v3(0, 0, 0.05), v3(0.02, 0.2, 0.06), v3(-0.015, 0.4, 0.06), v3(0, 0.6, 0.05)], [0.075, 0.045, 0.036, 0.02], gold, 8);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const y = 0.32 + k * 0.11, L = 0.34 - k * 0.07, end = v3(s * L, y + 0.13, 0.05);
    b.tube(m.gold, [v3(0, y, 0.06), v3(s * L * 0.5, y + 0.03, 0.07), end], [0.022, 0.016, 0.008], gold, 5);
  }
  if (b.far) b.blob(m.marble, v3(0, 0.6, 0.05), 0.36, 0.28, 0.06, new THREE.Color(0xa5b85a), 1);
  for (let k = 0; k < (b.far ? 0 : 34); k++) {
    const a = hash01(k + 5) * Math.PI, r = Math.sqrt(hash01(k + 50)), p = v3(Math.cos(a) * r * 0.42, 0.46 + Math.sin(a) * r * 0.36, 0.05 + hash01(k + 90) * 0.05);
    b.within(frame(p, 0, 0, hash01(k) * TAU), () => b.blob(m.gold, v3(0, 0, 0), 0.028, 0.062, 0.018, shade(k % 3 ? 0x7fae58 : GOLD, k, 0.12), k, 1, 0, 6, 3));
  }
  for (const s of [-1, 1]) {
    figure(b, frame(v3(s * 0.66, 0, 0.03), -s * 0.55), 0.72, 40 + s, { skin: iv, robe: s > 0 ? new THREE.Color(0xd06a4c) : new THREE.Color(0x5d96c8), cloak: gold, hair: new THREE.Color(0xc98a48), skinMat: m.marble, robeMat: m.marble, pose: 'bowl', flat: 0.8 });
    bowl(b, m.gold, v3(s * 0.60, 0.46, 0.125), 0.055, gold);
    // Ruhender Hirsch, Kopf zum Baum
    b.within(frame(v3(s * 1.32, 0, 0.05)), () => {
      const flip = (p: V[]) => p.map((q) => v3(-s * q.x, q.y, q.z));
      const c = new THREE.Color(0xe6b984), t = (p: V[], r: number[]) => b.tube(m.marble, flip(p), r, c, 8);
      t([v3(-0.36, 0.14, 0), v3(-0.32, 0.17, 0), v3(-0.18, 0.18, 0.01), v3(0.02, 0.17, 0.01), v3(0.13, 0.2, 0.01), v3(0.17, 0.24, 0.01)], [0.02, 0.09, 0.1, 0.092, 0.085, 0.03]);
      t([v3(0.12, 0.2, 0.01), v3(0.19, 0.32, 0.02), v3(0.21, 0.42, 0.02)], [0.07, 0.042, 0.034]);
      t([v3(0.18, 0.43, 0.02), v3(0.24, 0.43, 0.02), v3(0.33, 0.395, 0.02)], [0.03, 0.038, 0.016]);
      t([v3(0.08, 0.13, 0.04), v3(0.26, 0.09, 0.05), v3(0.12, 0.03, 0.06)], [0.04, 0.024, 0.016]);
      t([v3(-0.26, 0.12, 0.05), v3(-0.08, 0.07, 0.07), v3(-0.24, 0.025, 0.07)], [0.065, 0.028, 0.015]);
      for (const q of [0, 0.03]) {
        b.tube(m.gold, flip([v3(0.2, 0.46, q), v3(0.15, 0.53, q), v3(0.17, 0.6, q)]), [0.012, 0.01, 0.005], gold, 5);
        b.tube(m.gold, flip([v3(0.155, 0.52, q), v3(0.22, 0.57, q)]), [0.008, 0.004], gold, 5);
      }
    });
    // Zwickel: liegender Krug, Früchte
    b.within(frame(v3(s * 2.02, 0.09, 0.07), 0, 0, s * 1.35), () => b.lathe(m.marble, [[0.01, -0.13], [0.05, -0.13], [0.09, -0.03], [0.085, 0.05], [0.04, 0.11], [0.035, 0.15], [0.055, 0.17], [0.03, 0.17]], 12, () => new THREE.Color(0xd4744a)));
    for (let k = 0; k < 7; k++) b.blob(m.marble, v3(s * (2.24 + k * 0.075), 0.04 + (k % 2) * 0.035 * (k < 5 ? 1 : 0), 0.06), 0.04, 0.04, 0.04, shade([0x8f3a5e, 0xd8a63c, 0xb8402e][k % 3], k, 0.1), k, 1, 0, 7, 5);
  }
}

function buildRoof(b: TempleBin, m: TempleMaterials) {
  const XE = AX + OVER + 0.04, rise = XE * SLOPE, len = Math.hypot(XE, rise), th = Math.atan(SLOPE), ZE = AZ + OVER + 0.02;
  const gold = new THREE.Color(GOLD);
  for (const f of [1, -1]) b.within(frame(v3(0, 0, 0), f > 0 ? 0 : Math.PI), () => {
    // Giebelfeld
    const zt = AZ - 0.1, yb = Y_TOP - 0.01, top = Y_TOP + rise + 0.07;
    b.tri(m.marble, v3(-XE, yb, zt), v3(XE, yb, zt), v3(0, top, zt), new THREE.Color(0x3a7dbd), 1.6);
    b.within(frame(v3(0, Y_TOP, zt)), () => pedimentRelief(b, m));
    for (const s of [-1, 1]) {
      // Schräggesims: Steinbalken, Blattstab, Traufleiste mit Palmetten
      const e = v3(s * XE, Y_TOP, 0), a = v3(0, Y_TOP + rise, 0), dir = a.clone().sub(e).normalize(), up = v3(-dir.y * s * -1, Math.abs(dir.x), 0).normalize();
      const nrm = v3(s * Math.sin(th), Math.cos(th), 0);
      const P = (t: number, n: number, z: number) => e.clone().lerp(a, t).addScaledVector(nrm, n).setZ(z);
      const strip = (n0: number, n1: number, z: number, band: number, reps: number) => {
        const [t0, t1] = s < 0 ? [0, 1] : [1, 0];
        b.band(m.paint, P(t0, n0, z), P(t1, n0, z), P(t1, n1, z), P(t0, n1, z), band, reps);
      };
      const n = 4;
      for (let i = 0; i < n; i++) {
        const p = P(i / n + (i ? 0.0006 : 0), 0.09, (AZ - 0.14 + ZE) / 2), q = P((i + 1) / n - 0.0006, 0.09, (AZ - 0.14 + ZE) / 2);
        b.beam(m.marble, p, q, ZE - AZ + 0.14, 0.17, marble(800 + i + s * 9), { up, bevel: 0 });
      }
      b.beam(m.marble, P(0, 0.235, ZE - 0.02), P(1, 0.235, ZE - 0.02), 0.12, 0.15, new THREE.Color(IVORY), { up, bevel: 0.1 });
      strip(0.03, 0.155, ZE + 0.003, BAND.leaf, len / 0.19);
      strip(0.168, 0.304, ZE + 0.043, BAND.palmette, len / 0.15);
    }
    // Firstschmuck und Eckpalmetten in Gold
    b.slab(m.marble, -0.24, 0.24, Y_TOP + rise + 0.05, Y_TOP + rise + 0.36, ZE - 0.36, ZE + 0.02, marble(5), { bev: 0.015 });
    palmette(b, m.gold, frame(v3(0, Y_TOP + rise + 0.4, ZE - 0.17)).multiply(new THREE.Matrix4().makeScale(0.86, 0.86, 0.86)), gold, 9, true);
    for (const s of [-1, 1]) {
      b.slab(m.marble, s * XE - 0.17 - s * 0.1, s * XE + 0.17 - s * 0.1, Y_TOP + 0.08, Y_TOP + 0.36, ZE - 0.34, ZE + 0.02, marble(6 + s), { bev: 0.012 });
      palmette(b, m.gold, frame(v3(s * (XE - 0.1), Y_TOP + 0.39, ZE - 0.16)).multiply(new THREE.Matrix4().makeScale(0.55, 0.55, 0.55)), gold, 7, true);
    }
  });
  // Dachfläche: flache Tonziegel, Fugen mit Deckziegeln, jeder Ziegel mit eigenem Ton
  const rows = b.far ? 2 : 9, cols = b.far ? 15 : 22, Z = ZE - 0.09, cw = (Z * 2) / cols, rh = (len + 0.05) / rows, seg = b.far ? 2 : 5, arc = range(0, Math.PI, seg);
  for (const s of [-1, 1]) {
    const up = v3(-s * Math.cos(th), Math.sin(th), 0), n = v3(s * Math.sin(th), Math.cos(th), 0);
    const basis = new THREE.Matrix4().makeBasis(up.clone().cross(n), up, n).setPosition(v3(s * XE, Y_TOP, 0).addScaledVector(n, 0.205).addScaledVector(up, -0.05));
    b.within(basis, () => {
      b.quad(m.clay, v3(-Z, 0, -0.02), v3(Z, 0, -0.02), v3(Z, len, -0.02), v3(-Z, len, -0.02), new THREE.Color(0x7a3c26));
      b.quad(m.clay, v3(Z, 0, -0.03), v3(-Z, 0, -0.03), v3(-Z, len, -0.03), v3(Z, len, -0.03), new THREE.Color(0x7a5a40));
      for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) {
        const id = r * 41 + c * 7 + s * 500, y0 = r * rh, y1 = y0 + rh, x0 = -Z + c * cw, j = (hash01(id) - 0.5) * 0.012;
        if (c < cols) {
          const col = pick(TILES, id), z0 = 0.045 + j, z1 = 0.008, x1 = x0 + cw;
          b.quad(m.clay, v3(x0, y0 - 0.02, z0), v3(x1, y0 - 0.02, z0 + j), v3(x1, y1, z1), v3(x0, y1, z1), col, 0.8, [hash01(id), hash01(id + 1)], [1.04, 0.8]);
          b.quad(m.clay, v3(x0, y0 - 0.02, z0 - 0.04), v3(x1, y0 - 0.02, z0 - 0.04), v3(x1, y0 - 0.02, z0 + j), v3(x0, y0 - 0.02, z0), col, 0.8, [0, 0], [0.6, 0.9]);
        }
        const col = pick(TILES, id + 3).multiplyScalar(1.05), R = (k: number) => (k ? 0.066 : 0.08);
        b.grid(m.clay, arc, [0, 1], (a, k) => ({ p: v3(x0 - Math.cos(a) * R(k), k ? y1 + 0.03 : y0 - 0.03, 0.02 + Math.sin(a) * R(k) * 1.05 + (k ? 0 : 0.016)), uv: [a * 0.1 + id * 0.17, k * rh], c: col, s: 0.72 + 0.32 * Math.sin(a) }));
        if (!b.far) for (let k = 0; k < 5; k++) b.tri(m.clay, v3(x0, y0 - 0.03, 0.02), v3(x0 - Math.cos(arc[k + 1]) * 0.08, y0 - 0.03, 0.036 + Math.sin(arc[k + 1]) * 0.084), v3(x0 - Math.cos(arc[k]) * 0.08, y0 - 0.03, 0.036 + Math.sin(arc[k]) * 0.084), col.clone().multiplyScalar(0.7));
      }
    });
    // Stirnziegel an der Traufe
    for (let c = 1; c < cols; c++) {
      if (b.far) {
        b.block(m.marble, s * (XE + 0.115), Y_TOP + 0.3, s * (Z - c * cw), 0.05, 0.2, 0.17, new THREE.Color(c % 2 ? IVORY : 0xe9a13e));
        continue;
      }
      const p = v3(s * (XE + 0.115), Y_TOP + 0.185, s * (Z - c * cw));
      palmette(b, m.marble, frame(p, (s * Math.PI) / 2).multiply(new THREE.Matrix4().makeScale(0.27, 0.27, 0.27)), shade(c % 2 ? IVORY : 0xe9a13e, c, 0.05), 5, false);
    }
  }
  // Firstziegel
  const yR = Y_TOP + rise + 0.205, nR = b.far ? 2 : 20;
  for (let i = 0; i < nR; i++) {
    const z0 = lerp(-Z + 0.2, Z - 0.2, i / nR), z1 = lerp(-Z + 0.2, Z - 0.2, (i + 1) / nR), col = pick(TILES, 900 + i);
    b.grid(m.clay, range(-0.25, Math.PI + 0.25, b.far ? 3 : 7), [0, 0.12, 0.13, 1], (a, k) => { const R = k < 0.125 ? 0.175 : 0.15; return { p: v3(Math.cos(a) * R, yR - 0.02 + Math.sin(a) * R, lerp(z0, z1 + 0.01, k)), uv: [a * 0.15, k * 0.5 + i * 0.3], c: col, s: 0.8 + 0.22 * Math.max(0, Math.sin(a)) }; }, { flip: false });
  }
}

// ── Kultraum ────────────────────────────────────────

function buildCella(b: TempleBin, m: TempleMaterials) {
  const y0 = FLOOR, y1 = Y_FRIEZE - 0.02, H = y1 - y0, full = PURE;
  const wall = (mat: THREE.Material, p: V, q: V, lo = 0, hi = H, tint = full, sh: P2 = [0.9, 0.96]) => b.quad(mat, p.clone().setY(y0 + lo), q.clone().setY(y0 + lo), q.clone().setY(y0 + hi), p.clone().setY(y0 + hi), tint, mat === m.ashlar ? ASHLAR_TILE : 1.6, [p.x + p.z, lo / (mat === m.ashlar ? ASHLAR_TILE : 1.6)], sh);
  // Außenmauern aus Quadern, vorn als Anten bis vor die Torwand gezogen
  const outer = [v3(-NX, 0, NZ1), v3(-NX, 0, NZ0), v3(NX, 0, NZ0), v3(NX, 0, NZ1)];
  wall(m.ashlar, outer[1], outer[0]); wall(m.ashlar, outer[3], outer[2]); wall(m.ashlar, outer[2], outer[1]);
  for (const s of [-1, 1]) {
    const xo = s * NX, xi = s * (NX - WALL);
    const [l, r] = s < 0 ? [xo, xi] : [xi, xo];
    wall(m.marble, v3(l, 0, NZ1), v3(r, 0, NZ1));
    s < 0 ? wall(m.ashlar, v3(xi, 0, NZ1), v3(xi, 0, DOOR_Z)) : wall(m.ashlar, v3(xi, 0, DOOR_Z), v3(xi, 0, NZ1));
    // Antenkapitell und -basis
    b.slab(m.marble, l - 0.05, r + 0.05, y0, y0 + 0.2, NZ1 - 0.3, NZ1 + 0.05, marble(41 + s), { bev: 0.02 });
    b.slab(m.marble, l - 0.05, r + 0.05, y1 - 0.5, y1 - 0.36, NZ1 - 0.3, NZ1 + 0.05, shade(RED, s, 0.03), { bev: 0.01, under: true });
    b.slab(m.marble, l - 0.09, r + 0.09, y1 - 0.36, y1 - 0.2, NZ1 - 0.34, NZ1 + 0.09, marble(43 + s), { bev: 0.015, under: true });
  }
  // Sockel und umlaufender Mäanderfries
  for (const s of [-1, 1]) {
    b.slab(m.marble, s * NX - 0.05, s * NX + 0.05, y0, y0 + 0.24, NZ0 - 0.05, NZ1 - 0.3, marble(47 + s), { bev: 0.03 });
    const x = s * (NX + 0.006), [za, zb] = s > 0 ? [NZ1 - 0.35, NZ0] : [NZ0, NZ1 - 0.35];
    b.band(m.paint, v3(x, y1 - 0.44, za), v3(x, y1 - 0.44, zb), v3(x, y1 - 0.12, zb), v3(x, y1 - 0.12, za), BAND.olive, 11);
  }
  b.slab(m.marble, -NX - 0.05, NX + 0.05, y0, y0 + 0.24, NZ0 - 0.05, NZ0 + 0.05, marble(50), { bev: 0.03 });
  b.band(m.paint, v3(NX, y1 - 0.44, NZ0 - 0.006), v3(-NX, y1 - 0.44, NZ0 - 0.006), v3(-NX, y1 - 0.12, NZ0 - 0.006), v3(NX, y1 - 0.12, NZ0 - 0.006), BAND.olive, 7);

  // Torwand mit echter Öffnung
  const xi = NX - WALL, dw = DOOR.w / 2, zf = DOOR_Z, zb = DOOR_Z - 0.34;
  for (const s of [-1, 1]) {
    const [l, r] = s < 0 ? [-xi, -dw] : [dw, xi];
    wall(m.ashlar, v3(l, 0, zf), v3(r, 0, zf));
    wall(m.inner, v3(r, 0, zb), v3(l, 0, zb));
    s < 0 ? wall(m.marble, v3(-dw, 0, zf), v3(-dw, 0, zb), 0, DOOR.h) : wall(m.marble, v3(dw, 0, zb), v3(dw, 0, zf), 0, DOOR.h);
  }
  wall(m.ashlar, v3(-dw, 0, zf), v3(dw, 0, zf), DOOR.h, H);
  b.quad(m.marble, v3(-dw, y0 + DOOR.h, zb), v3(dw, y0 + DOOR.h, zb), v3(dw, y0 + DOOR.h, zf), v3(-dw, y0 + DOOR.h, zf), marble(3), 1.6);
  if (b.far) {
    // Ferne: hell umrahmtes, warm dunkles Tor statt Innenraum
    b.slab(m.marble, -dw - 0.22, dw + 0.22, y0, y0 + DOOR.h + 0.35, zf, zf + 0.05, marble(52));
    b.quad(m.inner, v3(-dw, y0, zf + 0.06), v3(dw, y0, zf + 0.06), v3(dw, y0 + DOOR.h, zf + 0.06), v3(-dw, y0 + DOOR.h, zf + 0.06), new THREE.Color(0x6a4226));
    return;
  }
  // Türrahmen: zwei Stufen, Goldleiste, verkröpfte Verdachung auf Konsolen
  for (const s of [-1, 1]) {
    b.slab(m.marble, s * (dw + 0.11) - 0.11, s * (dw + 0.11) + 0.11, y0, y0 + DOOR.h + 0.22, zf, zf + 0.06, marble(52 + s), { bev: 0.01 });
    b.slab(m.marble, s * (dw + 0.18) - 0.045, s * (dw + 0.18) + 0.045, y0, y0 + DOOR.h + 0.22, zf + 0.055, zf + 0.09, shade(BLUE, s, 0.02), { bev: 0.008 });
    for (let k = 0; k < 14; k++) b.blob(m.gold, v3(s * (dw + 0.075), y0 + 0.16 + k * 0.2, zf + 0.062), 0.028, 0.028, 0.018, new THREE.Color(GOLD), k, 1, 0, 8, 4);
    b.within(frame(v3(s * (dw + 0.31), y0 + DOOR.h + 0.2, zf + 0.05), Math.PI / 2), () => b.tube(m.marble, range(0, 1, 14).map((t) => { const a = t * 6 + 1.2, r = 0.10 * (1 - t * 0.75); return v3(-0.09 + Math.cos(a) * r, 0.05 - Math.sin(a) * r, 0); }), [0.035, 0.032, 0.03, 0.025], marble(9), 6, 1.6));
  }
  b.slab(m.marble, -dw - 0.22, dw + 0.22, y0 + DOOR.h, y0 + DOOR.h + 0.22, zf, zf + 0.07, marble(55), { bev: 0.01, under: true });
  b.band(m.paint, v3(-dw - 0.2, y0 + DOOR.h + 0.03, zf + 0.074), v3(dw + 0.2, y0 + DOOR.h + 0.03, zf + 0.074), v3(dw + 0.2, y0 + DOOR.h + 0.2, zf + 0.074), v3(-dw - 0.2, y0 + DOOR.h + 0.2, zf + 0.074), BAND.palmette, 9);
  b.slab(m.marble, -dw - 0.42, dw + 0.42, y0 + DOOR.h + 0.3, y0 + DOOR.h + 0.4, zf, zf + 0.26, marble(56), { bev: 0.015, under: true });
  b.slab(m.marble, -dw - 0.3, dw + 0.3, y0 + DOOR.h + 0.22, y0 + DOOR.h + 0.3, zf, zf + 0.14, new THREE.Color(RED), { bev: 0.01, under: true });
  b.slab(m.marble, -dw, dw, y0 - 0.02, y0 + 0.035, zb - 0.02, zf + 0.12, marble(57), { bev: 0.012 });
  // Torflügel aus Eiche mit Bronzebeschlag, nach innen geöffnet
  for (const s of [-1, 1]) b.within(frame(v3(s * dw * 0.98, y0 + 0.045, zb + 0.02), s * 1.32), () => {
    const L = dw - 0.03, h = DOOR.h - 0.07, x = (t: number) => -s * t * L;
    for (let k = 0; k < 4; k++) { const [p, q] = [x(k / 4), x((k + 1) / 4)].sort((i, j) => i - j); b.slab(m.wood, p + 0.003, q - 0.003, 0, h, -0.035, 0.03, shade(OAK, k + s * 5, 0.1), { bev: 0.004, tile: 0.9 }); }
    for (const side of [0.036, -0.041]) for (const y of [0.12, 0.98, 1.84, h - 0.14]) {
      b.block(m.bronze, x(0.5), y, side, L * 0.98, 0.13, 0.016, new THREE.Color(BRONZE), 'x', 0.12);
      for (let k = 0; k < 5; k++) b.blob(m.gold, v3(x(0.12 + k * 0.19), y, side * 1.35), 0.027, 0.027, 0.02, new THREE.Color(GOLD), k, 1, 0, 8, 4);
    }
    b.within(frame(v3(x(0.8), 1.32, -0.05), 0, 0), () => b.tube(m.gold, range(0, 1, 14).map((t) => v3(Math.sin(t * TAU) * 0.075, Math.cos(t * TAU) * 0.075, -0.012)), [0.012], new THREE.Color(GOLD), 6));
  });

  // Innen: rote Sockelzone, Mäander, heller Putz, Kassettendecke, Mosaikboden
  const zr = NZ0 + WALL, red = new THREE.Color(0xc2503a), cream = new THREE.Color(0xf6e3bd), corners = [v3(-xi, 0, zb), v3(-xi, 0, zr), v3(xi, 0, zr), v3(xi, 0, zb)];
  for (let k = 0; k < 3; k++) {
    const p = corners[k], q = corners[k + 1], n = v3(0, 0, 0).crossVectors(q.clone().sub(p), v3(0, 1, 0)).normalize().multiplyScalar(0.004), L = p.distanceTo(q);
    wall(m.inner, p, q, 0, 1.35, red, [0.62, 0.9]); wall(m.inner, p, q, 1.35, H, cream, [0.95, 0.7]);
    for (const [y, h, band] of [[1.3, 0.22, BAND.meander], [H - 0.5, 0.3, BAND.palmette]]) {
      const P = p.clone().add(n), Q = q.clone().add(n);
      b.band(m.innerPaint, P.clone().setY(y0 + y), Q.clone().setY(y0 + y), Q.clone().setY(y0 + y + h), P.clone().setY(y0 + y + h), band, L / (h * 1.05));
    }
  }
  const nz = 14, nx = 10;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const rim = i === 0 || i === nx - 1 || j === 0 || j === nz - 1, c = rim ? shade(RED, i + j, 0.06) : (i + j) % 2 ? shade(0xa85a44, i * 9 + j, 0.08) : shade(IVORY, i * 9 + j, 0.05);
    const x0 = lerp(-xi, xi, i / nx), x1 = lerp(-xi, xi, (i + 1) / nx), z0 = lerp(zr, zb, j / nz), z1 = lerp(zr, zb, (j + 1) / nz);
    b.quad(m.inner, v3(x0 + 0.004, y0 + 0.004, z1 - 0.004), v3(x1 - 0.004, y0 + 0.004, z1 - 0.004), v3(x1 - 0.004, y0 + 0.004, z0 + 0.004), v3(x0 + 0.004, y0 + 0.004, z0 + 0.004), c, 1.6, [hash01(i + j * 11), 0]);
  }
  b.quad(m.inner, v3(-xi, y0, zb), v3(xi, y0, zb), v3(xi, y0, zr), v3(-xi, y0, zr), new THREE.Color(0x8a7458));
  b.quad(m.inner, v3(-xi, y1 - 0.01, zr), v3(xi, y1 - 0.01, zr), v3(xi, y1 - 0.01, zb), v3(-xi, y1 - 0.01, zb), new THREE.Color(0x2c66a4));
  for (let j = 0; j <= 7; j++) b.block(m.wood, 0, y1 - 0.09, lerp(zr + 0.06, zb - 0.06, j / 7), xi * 2, 0.16, 0.12, shade(OAK, j, 0.08), 'x', 0.08);

  // Göttin des Waldes auf Stufensockel: Elfenbein und Gold, Stab mit goldenem Baum, Schale in der Hand
  const zs = -2.35;
  b.slab(m.inner, -0.86, 0.86, y0, y0 + 0.2, zs - 0.72, zs + 0.72, marble(61), { bev: 0.02 });
  b.slab(m.inner, -0.62, 0.62, y0 + 0.2, y0 + 0.78, zs - 0.5, zs + 0.5, new THREE.Color(RED), { bev: 0.02 });
  b.slab(m.inner, -0.7, 0.7, y0 + 0.78, y0 + 0.88, zs - 0.58, zs + 0.58, marble(62), { bev: 0.02, under: true });
  b.band(m.innerPaint, v3(-0.6, y0 + 0.36, zs + 0.505), v3(0.6, y0 + 0.36, zs + 0.505), v3(0.6, y0 + 0.64, zs + 0.505), v3(-0.6, y0 + 0.64, zs + 0.505), BAND.olive, 4);
  const h = 2.45, base = v3(0, y0 + 0.88, zs), gold = new THREE.Color(GOLD), at = (x: number, y: number, z: number) => base.clone().add(v3(x * h, y * h, z * h));
  figure(b, frame(base), h, 7, { skin: new THREE.Color(0xf7e6cc), robe: gold, cloak: new THREE.Color(0xf0a848), hair: new THREE.Color(0xd99a3c), skinMat: m.ivory, robeMat: m.innerGold, pose: 'staff' });
  bowl(b, m.innerGold, at(0.13, 0.64, 0.16), 0.17, gold);
  for (let k = 0; k < 6; k++) b.blob(m.inner, at(0.13 + Math.sin(k) * 0.03, 0.675, 0.16 + Math.cos(k) * 0.03), 0.05, 0.05, 0.05, shade([0xc8402e, 0x93b04a, 0xe0a83c][k % 3], k, 0.1), k, 1, 0, 7, 5);
  b.tube(m.innerGold, [at(-0.19, 0, 0.1), at(-0.19, 0.6, 0.1), at(-0.19, 1.0, 0.1)], [0.028, 0.026, 0.022], gold, 8);
  for (let k = 0; k < 26; k++) { const a = hash01(k) * TAU, r = Math.sqrt(hash01(k + 30)) * 0.2; b.blob(m.innerGold, at(-0.19, 1.03, 0.1).add(v3(Math.sin(a) * r, hash01(k + 60) * 0.3 - 0.08, Math.cos(a) * r * 0.7)), 0.05, 0.075, 0.03, shade(k % 3 ? GOLD : 0x9ac060, k, 0.1), k, 1, 0, 6, 4); }
  // Strahlenkranz
  for (let k = 0; k < 13; k++) { const a = lerp(-1.75, 1.75, k / 12), p = at(0, 0.945, -0.01); b.beam(m.innerGold, p.clone().add(v3(Math.sin(a) * 0.13, Math.cos(a) * 0.13, 0)), p.clone().add(v3(Math.sin(a) * 0.29, Math.cos(a) * 0.29, 0)), 0.03, 0.014, gold, { up: v3(0, 0, 1), w1: 0.006, bevel: 0 }); }
  for (const s of [-1, 1]) lampStand(b, m, v3(s * 1.2, y0, -1.35), 1.15);
}

/** Dreibein aus Bronze mit Feuerschale; Schalenrand auf Höhe `h`. */
function lampStand(b: TempleBin, m: TempleMaterials, at: V, h: number) {
  const c = new THREE.Color(BRONZE), r = h * 0.2;
  b.within(frame(at), () => {
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU + 0.5;
      b.tube(m.bronze, [pol(a, r * 1.35, 0.03), pol(a, r * 1.1, h * 0.1), pol(a, r * 0.78, h * 0.5), pol(a, r * 0.95, h * 0.9)], [h * 0.02, h * 0.017, h * 0.015, h * 0.017], c, 6);
      b.blob(m.bronze, pol(a, r * 1.4, h * 0.02), h * 0.035, h * 0.025, h * 0.05, c, k, 1, 0, 7, 4);
    }
    b.tube(m.gold, range(0, 1, 18).map((t) => pol(t * TAU, r * 0.8, h * 0.5)), [h * 0.012], new THREE.Color(GOLD), 5);
  });
  bowl(b, m.bronze, at.clone().add(v3(0, h * 0.84, 0)), r * 1.3, c);
}

export function templeModel(kit: BauKit, daylight: DaylightState, far: boolean): THREE.Group {
  const m = templeMaterials(kit, daylight), b = new TempleBin(far);
  buildBase(b, m);
  let seed = 1;
  for (const x of FRONT_X) for (const z of [-CZ, CZ]) column(b, m, x, z, FLOOR, COL_H, COL_R, (seed += 3));
  for (const z of SIDE_Z.slice(1, -1)) for (const x of [-CX, CX]) column(b, m, x, z, FLOOR, COL_H, COL_R, (seed += 3));
  buildEntablature(b, m);
  buildRoof(b, m);
  buildCella(b, m);
  return b.build();
}

/** Baut den Tempel in Weltmetern (Fußabdruck-Radius < 7 m). */
export function buildTempel(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'tempel', (far) => templeModel(kit, daylight, far), VIEW_NEAR);
  live(model);
  g.add(model);
  for (const s of [-1, 1]) addCampfireFlames(g, daylight, anims, { x: s * 1.2, y: FLOOR + 1.02, z: -1.35, radius: 0.17, height: 0.42, dayOpacity: 0.9, seed: 5 + s });
  return g;
}

// ── Tempelhof (freier Ring) ─────────────────────────

const ALTAR_Z = 8.75;

function tuft(b: TempleBin, m: TempleMaterials, x: number, z: number, size: number, seed: number, flower?: number) {
  if (b.far) {
    // Ferne: jedes dritte Büschel als ein Farbtupfer
    if (hash01(seed) < 0.33) b.blob(m.plant, v3(x, size * 0.3, z), size * 0.45, size * 0.45, size * 0.45, new THREE.Color(flower ?? 0x86aa4a), seed, 1);
    return;
  }
  const up = v3(0, 1, 0);
  for (let i = 0; i < 7; i++) {
    const a = hash01(seed + i) * TAU, h = size * (0.6 + hash01(seed + i + 20) * 0.6), lean = h * (0.25 + hash01(seed + i + 40) * 0.4);
    const d = v3(Math.sin(a), 0, Math.cos(a)), s = v3(d.z, 0, -d.x).multiplyScalar(size * 0.075);
    const p = v3(x, 0, z).addScaledVector(d, size * 0.12), mid = p.clone().addScaledVector(d, lean * 0.35).setY(h * 0.6), top = p.clone().addScaledVector(d, lean).setY(h);
    const c = shade(hash01(seed + i + 60) > 0.6 ? 0xa9ba52 : 0x7aa842, seed + i, 0.15), n = up.clone().addScaledVector(d, 0.35).normalize();
    const put = (q: V, k: number) => b.vertex(m.plant, q, n, 0, 0, c, k);
    const l = p.clone().sub(s), r = p.clone().add(s), ml = mid.clone().addScaledVector(s, -0.7), mr = mid.clone().addScaledVector(s, 0.7);
    put(l, 0.55); put(r, 0.55); put(mr, 0.9); put(l, 0.55); put(mr, 0.9); put(ml, 0.9); put(ml, 0.9); put(mr, 0.9); put(top, 1.1);
    if (flower === undefined || i > 3) continue;
    const fc = shade(flower, seed + i, 0.1), rr = size * 0.15;
    for (let k = 0; k < 5; k++) {
      const e = (t: number) => top.clone().add(v3(Math.sin((t / 5) * TAU) * rr, 0.012, Math.cos((t / 5) * TAU) * rr));
      b.vertex(m.plant, top, up, 0, 0, new THREE.Color(GOLD)); b.vertex(m.plant, e(k + 0.1), up, 0, 0, fc); b.vertex(m.plant, e(k + 0.9), up, 0, 0, fc);
    }
  }
}

/** Einzelnes Blatt als Raute; `n` = weiche Lichtrichtung der Krone. */
function leaf(b: TempleBin, mat: THREE.Material, p: V, dir: V, len: number, w: number, n: V, c: THREE.Color, k: number) {
  if (b.far) { len *= 2.4; w *= 3.2; }
  const s = dir.clone().cross(n).normalize().multiplyScalar(w), mid = p.clone().addScaledVector(dir, len * 0.45), tip = p.clone().addScaledVector(dir, len);
  const l = mid.clone().sub(s), r = mid.clone().add(s);
  for (const [q, f] of [[p, 0.8], [r, 1], [tip, 1.1], [p, 0.8], [tip, 1.1], [l, 1]] as const) b.vertex(mat, q, n, 0, 0, c, k * f);
}

/** Alter Ölbaum: gedrehter, knorriger Stamm, silbrig-grüne Krone aus einzelnen Blättern, Oliven. */
function oliveTree(b: TempleBin, m: TempleMaterials, at: V, H: number, seed: number) {
  const bark = shade(0xb09a7c, seed, 0.06), r = H * 0.075;
  b.within(frame(at, seed), () => {
    const spine = (t: number) => v3(Math.sin(t * 3 + seed) * H * 0.045, t * H * 0.46, Math.cos(t * 2.4 + seed) * H * 0.03);
    b.grid(m.clay, range(0, TAU, b.far ? 6 : 18), range(0, 1, b.far ? 3 : 9), (a, t) => {
      const knot = 1 + 0.2 * Math.sin(a * 4 + t * 5) + 0.12 * Math.sin(a * 7 - t * 8 + seed), R = r * (1.0 + 1.1 * Math.pow(1 - t, 5) - 0.32 * t) * knot;
      return { p: spine(t).add(v3(Math.sin(a) * R, 0, Math.cos(a) * R)), uv: [a * 0.5, t * 2], c: bark, s: 0.62 + 0.36 * clamp(knot - 0.55, 0, 1) };
    }, { closed: true });
    const crowns: Array<[V, number]> = [];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU + hash01(seed + k) * 0.6, out = k === 6 ? 0.05 : H * (0.2 + hash01(seed + k + 9) * 0.09), y = H * (k === 6 ? 0.86 : 0.64 + hash01(seed + k + 19) * 0.16);
      const p = spine(0.93), q = v3(Math.sin(a) * out, y, Math.cos(a) * out);
      b.tube(m.clay, [p, p.clone().lerp(q, 0.45).add(v3(0, -H * 0.02, 0)), q], [r * 0.5, r * 0.32, r * 0.1], bark, 7);
      crowns.push([q, H * (0.16 + hash01(seed + k + 29) * 0.045)]);
    }
    crowns.forEach(([c, R], k) => {
      b.blob(m.plant, c, R * 0.48, R * 0.36, R * 0.48, new THREE.Color(0x5f7a4a), seed + k, 1, 0.14, 9, 6);
      for (let i = 0; i < (b.far ? 26 : 520); i++) {
        const id = seed * 31 + k * 500 + i, a = hash01(id) * TAU, y = hash01(id + 0.3) * 2 - 1, h = Math.sqrt(1 - y * y), n = v3(Math.sin(a) * h, y, Math.cos(a) * h);
        const p = c.clone().add(v3(n.x * R, n.y * R * 0.78, n.z * R).multiplyScalar(0.56 + hash01(id + 0.6) * 0.5));
        const d = n.clone().add(v3(hash01(id + 0.1) - 0.5, hash01(id + 0.2) - 0.62, hash01(id + 0.4) - 0.5).multiplyScalar(1.8)).normalize();
        leaf(b, m.plant, p, d, H * 0.043, H * 0.0078, n.clone().add(v3(0, 0.45, 0)).normalize(), shade(hash01(id + 0.8) > 0.68 ? 0xc3cfa4 : 0x8aa864, id, 0.14), 0.80 + 0.26 * smoothstep(y, -0.8, 0.7));
        if (i % 40 === 0) b.blob(m.plant, p.clone().addScaledVector(n, 0.03), 0.026, 0.036, 0.026, new THREE.Color(0x5a4668), i, 1, 0, 5, 3);
      }
    });
  });
}

function cypress(b: TempleBin, m: TempleMaterials, at: V, H: number, seed: number) {
  b.within(frame(at, seed), () => {
    b.tube(m.clay, [v3(0, 0, 0), v3(0, H * 0.14, 0)], [H * 0.028, H * 0.022], new THREE.Color(0x94785a), 8);
    const R = (t: number) => H * 0.105 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t, 0, 1), 0.62)), 0.75) * (1 - t * 0.25);
    b.grid(m.plant, range(0, TAU, b.far ? 7 : 14), range(0, 1, b.far ? 5 : 12), (a, t) => {
      const q = R(t) * 0.86 * (1 + 0.13 * Math.sin(a * 5 + t * 14 + seed));
      return { p: v3(Math.sin(a) * q, H * (0.07 + t * 0.92), Math.cos(a) * q), uv: [0, 0], c: new THREE.Color(0x3e6638), s: 0.75 + t * 0.2 };
    }, { closed: true });
    for (let i = 0; i < (b.far ? 110 : 1000); i++) {
      const id = seed * 77 + i, t = Math.pow(hash01(id), 0.85), a = hash01(id + 0.3) * TAU, lump = 1 + 0.16 * Math.sin(a * 5 + t * 14 + seed), q = R(t) * lump * (0.84 + hash01(id + 0.6) * 0.2);
      const n = v3(Math.sin(a), 0.25, Math.cos(a)).normalize(), d = v3(Math.sin(a) * 0.3, 1, Math.cos(a) * 0.3).normalize();
      leaf(b, m.plant, v3(Math.sin(a) * q, H * (0.06 + t * 0.9), Math.cos(a) * q), d, H * 0.058, H * 0.0085, n, shade(hash01(id + 0.8) > 0.6 ? 0x74a058 : 0x558345, id, 0.14), 0.78 + 0.3 * smoothstep(lump, 0.85, 1.15));
    }
  });
}

/** Amphore mit zwei Henkeln und gemalten Ringen. */
function amphora(b: TempleBin, m: TempleMaterials, at: V, h: number, seed: number) {
  const c = pick(TILES, seed), dark = new THREE.Color(0x4a3a34), cream = new THREE.Color(0xf0deba);
  const prof: P2[] = [[0.03, 0], [0.15, 0], [0.13, 0.04], [0.2, 0.18], [0.28, 0.36], [0.3, 0.44], [0.305, 0.5], [0.3, 0.56], [0.25, 0.68], [0.12, 0.78], [0.1, 0.84], [0.1, 0.94], [0.15, 0.97], [0.15, 1], [0.1, 1], [0.08, 0.9]];
  b.within(frame(at, seed), () => {
    b.lathe(m.clay, prof.map(([r, y]) => [r * h, y * h]), 20, (_, k) => (k === 5 || k === 7 ? dark : k === 6 ? cream : k > 12 ? dark : c));
    for (const s of [-1, 1]) b.tube(m.clay, [v3(s * 0.1, 0.9, 0), v3(s * 0.2, 0.91, 0), v3(s * 0.235, 0.82, 0), v3(s * 0.2, 0.71, 0)].map((p) => p.multiplyScalar(h)), [0.022 * h], c, 6);
  });
}

/** Korb mit Früchten als Opfergabe. */
function offering(b: TempleBin, m: TempleMaterials, at: V, r: number, seed: number) {
  b.within(frame(at, seed), () => {
    if (b.far) {
      b.lathe(m.wood, [[r * 0.7, 0], [r, r * 0.7], [0.01, r]], 15, (_, k) => new THREE.Color(k === 2 ? 0xc8603e : 0xd3a765));
      return;
    }
    b.grid(m.wood, range(0, TAU, 24), range(0, 1, 7), (a, t) => ({ p: pol(a, r * (0.72 + t * 0.3) * (1 + 0.035 * Math.sin(a * 12 + Math.round(t * 7) * Math.PI)), t * r * 0.72), uv: [a, t], c: new THREE.Color(0xd3a765), s: 0.78 + 0.2 * Math.sin(a * 12 + Math.round(t * 7) * Math.PI) }), { closed: true });
    b.tube(m.wood, range(0, 1, 20).map((t) => pol(t * TAU, r * 1.02, r * 0.72)), [r * 0.07], new THREE.Color(0xc08e4e), 6);
    for (let k = 0; k < 15; k++) { const a = k * 2.4, q = r * 0.78 * Math.sqrt(k / 15), s = r * (0.2 + hash01(seed + k) * 0.07); b.blob(m.marble, pol(a, q, r * (0.86 - 0.22 * (q / r))), s, s, s, shade([0xc8402e, 0xe0a83c, 0x93b04a, 0x7d3f66][k % 4], seed + k, 0.12), k, 1, 0.02, 9, 6); }
  });
}

/** Girlande aus Laub und Früchten zwischen zwei Punkten, durchhängend. */
function garland(b: TempleBin, m: TempleMaterials, p: V, q: V, sag: number, out: V, seed: number) {
  const at = (t: number) => p.clone().lerp(q, t).add(v3(0, -Math.sin(t * Math.PI) * sag, 0)), L = p.distanceTo(q);
  b.tube(m.plant, range(0, 1, 10).map(at), [0.02, 0.034, 0.042, 0.046, 0.048, 0.05, 0.048, 0.046, 0.042, 0.034, 0.02], new THREE.Color(0x54763a), 7);
  if (b.far) return;
  const n = Math.round(L * 110);
  for (let i = 0; i < n; i++) {
    const t = hash01(seed + i), d = v3(hash01(seed + i + 0.2) - 0.5, hash01(seed + i + 0.4) - 0.5, hash01(seed + i + 0.6) - 0.5).addScaledVector(out, 0.7).normalize();
    leaf(b, m.plant, at(t).addScaledVector(d, 0.028), d, 0.075, 0.017, d.clone().add(v3(0, 0.4, 0)).normalize(), shade(i % 3 ? 0x82aa4e : 0xa9c268, seed + i, 0.12), 1);
    if (i % 6 === 0) b.blob(m.marble, at(t).addScaledVector(d, 0.045), 0.022, 0.022, 0.022, shade([0xc8402e, 0xe8b23e, 0xf4ece0][i % 3], i, 0.1), i, 1, 0, 6, 4);
  }
}

function altar(b: TempleBin, m: TempleMaterials) {
  const w = 0.95, d = 0.6, gold = new THREE.Color(GOLD);
  b.slab(m.marble, -w - 0.42, w + 0.42, 0, 0.17, -d - 0.42, d + 0.42, marble(201), { bev: 0.025 });
  b.slab(m.marble, -w - 0.2, w + 0.2, 0.17, 0.34, -d - 0.2, d + 0.2, marble(202), { bev: 0.025 });
  b.slab(m.marble, -w - 0.07, w + 0.07, 0.34, 0.45, -d - 0.07, d + 0.07, marble(203), { bev: 0.04 });
  b.slab(m.marble, -w, w, 0.45, 1.1, -d, d, marble(204), { bev: 0 });
  b.slab(m.marble, -w - 0.05, w + 0.05, 1.1, 1.17, -d - 0.05, d + 0.05, new THREE.Color(RED), { bev: 0.01, under: true });
  b.slab(m.marble, -w - 0.12, w + 0.12, 1.17, 1.29, -d - 0.12, d + 0.12, marble(205), { bev: 0.02, under: true });
  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const long = Math.abs(Math.cos(ry)) > 0.5, hw = long ? w : d, hd = long ? d : w;
    b.within(frame(v3(0, 0, 0), ry), () => {
      const z = hd + 0.003, e = hd + 0.123;
      b.band(m.paint, v3(-hw - 0.1, 1.18, e), v3(hw + 0.1, 1.18, e), v3(hw + 0.1, 1.275, e), v3(-hw - 0.1, 1.275, e), BAND.leaf, hw * 2 / 0.14);
      b.band(m.paint, v3(-hw, 0.47, z), v3(hw, 0.47, z), v3(hw, 0.59, z), v3(-hw, 0.59, z), BAND.meander, hw * 2 / 0.125);
      const n = long ? 3 : 2;
      for (let k = 0; k <= n; k++) {
        const x = lerp(-hw + 0.08, hw - 0.08, k / n);
        b.within(frame(v3(x, 1.0, hd), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.06, 0], [0.06, 0.02], [0.045, 0.03], [0.02, 0.03], [0.001, 0.05]], 14, () => gold));
        if (k < n) garland(b, m, v3(x, 0.98, hd + 0.04), v3(lerp(-hw + 0.08, hw - 0.08, (k + 1) / n), 0.98, hd + 0.04), 0.16, v3(0, 0, 1), 60 + k * 90 + ry * 10);
      }
    });
  }
  // Wangen mit eingerollten Enden, Glutbett und Holzscheite
  for (const s of [-1, 1]) {
    b.tube(m.marble, [v3(s * (w - 0.02), 1.38, -d - 0.1), v3(s * (w - 0.02), 1.38, d + 0.1)], [0.105], marble(207 + s), 16);
    for (const z of [-1, 1]) b.within(frame(v3(s * (w - 0.02), 1.38, z * (d + 0.1)), z > 0 ? 0 : Math.PI, Math.PI / 2), () => b.lathe(m.gold, [[0.105, 0], [0.1, 0.012], [0.075, 0.005], [0.03, 0.012], [0.001, 0.03]], 16, () => gold));
  }
  b.slab(m.bronze, -0.62, 0.62, 1.29, 1.35, -0.42, 0.42, new THREE.Color(BRONZE), { bev: 0.02 });
  b.blob(m.clay, v3(0, 1.35, 0), 0.54, 0.06, 0.35, new THREE.Color(0x6c625a), 3, 0.9, 0.08, 16, 6);
  for (let k = 0; k < 7; k++) { const a = k * 0.9, x = Math.cos(a) * 0.36, z = Math.sin(a) * 0.24; b.beam(m.wood, v3(x, 1.40, z), v3(-x * 0.35, 1.5 + (k % 3) * 0.03, -z * 0.35), 0.075, 0.075, shade(0x7a543a, k, 0.15), { bevel: 0.26 }); }
}

/** Marmorbank mit geschwungenen Füßen, Sitzfläche entlang X. */
function bench(b: TempleBin, m: TempleMaterials, local: THREE.Matrix4, seed: number) {
  b.within(local, () => {
    b.slab(m.marble, -0.85, 0.85, 0.4, 0.5, -0.24, 0.24, marble(seed), { bev: 0.025, under: true });
    for (const s of [-1, 1]) {
      b.slab(m.marble, s * 0.58 - 0.09, s * 0.58 + 0.09, 0, 0.1, -0.2, 0.2, marble(seed + 1), { bev: 0.02 });
      b.slab(m.marble, s * 0.58 - 0.06, s * 0.58 + 0.06, 0.1, 0.4, -0.14, 0.14, marble(seed + 2), { bev: 0 });
    }
  });
}

/** Ziersockel mit Statue einer Priesterin. */
function votive(b: TempleBin, m: TempleMaterials, at: V, ry: number, seed: number) {
  b.within(frame(at, ry), () => {
    b.slab(m.marble, -0.5, 0.5, 0, 0.16, -0.5, 0.5, marble(seed), { bev: 0.02 });
    b.slab(m.marble, -0.37, 0.37, 0.16, 0.98, -0.37, 0.37, marble(seed + 1), { bev: 0 });
    b.slab(m.marble, -0.45, 0.45, 0.98, 1.1, -0.45, 0.45, marble(seed + 2), { bev: 0.025, under: true });
    for (const r of [0, 1, 2, 3]) b.within(frame(v3(0, 0, 0), (r * Math.PI) / 2), () => {
      b.band(m.paint, v3(-0.37, 0.84, 0.373), v3(0.37, 0.84, 0.373), v3(0.37, 0.97, 0.373), v3(-0.37, 0.97, 0.373), BAND.meander, 6);
      b.within(frame(v3(0, 0.5, 0.37), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.17, 0], [0.17, 0.012], [0.14, 0.022], [0.12, 0.01], [0.05, 0.03], [0.001, 0.045]], 22, () => new THREE.Color(GOLD)));
    });
    const iv = new THREE.Color(IVORY);
    figure(b, frame(v3(0, 1.1, 0)), 1.75, seed, { skin: iv, robe: iv, cloak: new THREE.Color(0xf2e2c2), hair: new THREE.Color(0xeeddbb), skinMat: m.marble, robeMat: m.marble, pose: 'bowl' });
    bowl(b, m.gold, v3(0, 1.1 + 0.655 * 1.75, 0.14 * 1.75), 0.15, new THREE.Color(GOLD));
  });
}

export function hofModel(kit: BauKit, daylight: DaylightState, maxRadius: number, far: boolean): THREE.Group {
  const m = templeMaterials(kit, daylight), b = new TempleBin(far), RM = maxRadius - 0.12;
  const rim = (a: number) => RM - 0.45 + 0.28 * Math.sin(a * 3 + 1) + 0.18 * Math.sin(a * 7);
  // Heller Kiesboden, am Rand ins Gras auslaufend
  const sA = new THREE.Color(0xdcc597), sB = new THREE.Color(0xc4a878), sC = new THREE.Color(0xeddcb8), moss = new THREE.Color(0x9da565);
  b.grid(m.soil, range(0, TAU, b.far ? 48 : 120), range(0.28, 1, b.far ? 12 : 32), (a, t) => {
    const r = t * RM, x = Math.sin(a) * r, z = Math.cos(a) * r, n1 = soft(x * 0.9 + 20, z * 0.9 + 20, 82), n2 = soft(x * 3.1 + 40, z * 3.1 + 40, 83);
    const c = sA.clone().lerp(sB, n1 * 0.8).lerp(sC, smoothstep(n2, 0.5, 0.95) * 0.6).lerp(moss, smoothstep(r + n1 * 3, RM - 1.6, RM + 1) * 0.65);
    const wall = Math.max(Math.abs(x) - 4.1, Math.abs(z) - 5.5);
    return { p: v3(x, 0.03, z), uv: [x / 1.4, z / 1.4], c, s: 0.78 + 0.22 * smoothstep(wall, 0, 0.7), a: smoothstep(rim(a) - r + (n2 - 0.5) * 1.1, -0.1, 0.7) };
  }, { closed: true, flip: true });

  // Plattenkranz um den Stufenbau, Prozessionsweg und runder Altarplatz
  const stone = (x0: number, x1: number, z0: number, z1: number, id: number) => b.slab(m.marble, x0 + 0.012, x1 - 0.012, -0.05, 0.065 + hash01(id) * 0.018, z0 + 0.012, z1 - 0.012, pick(PAVING, id), { bev: 0.018 });
  const hx = 4.15, hz = 5.52, pw = 0.72;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) { const w = (hx + pw) / 6, x = -hx - pw + i * w; if (s < 0 || Math.abs(x + w / 2) > 1.5) stone(x, x + w, s > 0 ? hz : -hz - pw, s > 0 ? hz + pw : -hz, i * 7 + s * 3 + 10); }
    for (let i = 0; i < 13; i++) { const w = (hz * 2) / 13; stone(s > 0 ? hx : -hx - pw, s > 0 ? hx + pw : -hx, -hz + i * w, -hz + (i + 1) * w, i * 7 + s * 5 + 200); }
  }
  for (let r = 0, z = hz; z < RM - 0.55; r++) {
    const d = 0.55 + hash01(r + 5) * 0.2, z1 = Math.min(z + d, RM - 0.35), cuts = [-1.55, -0.62 + hash01(r) * 0.4, 0.45 + hash01(r + 9) * 0.4, 1.55];
    for (let k = 0; k < 3; k++) stone(cuts[k], cuts[k + 1], z, z1, r * 13 + k + 400);
    z = z1;
  }
  for (const [r0, r1, n] of [[1.75, 2.45, 22]]) for (let k = 0; k < n; k++) {
    const a0 = (k / n) * TAU + 0.008, a1 = ((k + 1) / n) * TAU - 0.008, y = 0.09 + hash01(k) * 0.012, c = pick(PAVING, k + 600), P = (a: number, r: number, h: number) => pol(a, r, h).add(v3(0, 0, ALTAR_Z));
    if (P((a0 + a1) / 2, r1, 0).length() > RM - 0.1) continue;
    b.quad(m.marble, P(a0, r1, y), P(a1, r1, y), P(a1, r0, y), P(a0, r0, y), c, 1.6, [k * 0.3, 0]);
    b.quad(m.marble, P(a0, r1, -0.02), P(a1, r1, -0.02), P(a1, r1, y), P(a0, r1, y), c, 1.6, [k * 0.3, 0], [0.7, 0.95]);
    b.quad(m.marble, P(a1, r0, -0.02), P(a0, r0, -0.02), P(a0, r0, y), P(a1, r0, y), c, 1.6, [k * 0.3, 0], [0.7, 0.95]);
  }
  b.within(frame(v3(0, 0.07, ALTAR_Z)), () => altar(b, m));

  // Umfassungsmauer hinten und seitlich mit Deckplatten und Torpfeilern
  const RW = RM - 0.5, A0 = 1.02, wallH = 0.86, n = b.far ? 16 : 40;
  const wr = range(A0, TAU - A0, n);
  for (const [r, flip] of [[RW + 0.17, false], [RW - 0.17, true]] as const) b.grid(m.ashlar, wr, [0, 1], (a, t) => ({ p: pol(a, r, t * wallH), uv: [(a * r) / ASHLAR_TILE, (t * wallH) / ASHLAR_TILE], c: PURE, s: 0.8 + t * 0.2 }), { flip });
  for (let i = 0; i < n; i++) {
    const a = (wr[i] + wr[i + 1]) / 2, L = (wr[1] - wr[0]) * (RW + 0.24);
    b.within(frame(pol(a, RW, 0), a), () => b.slab(m.marble, -L / 2 + 0.004, L / 2 - 0.004, wallH, wallH + 0.13, -0.25, 0.25, marble(900 + i), { bev: 0.03, under: true }));
  }
  for (const s of [-1, 1]) b.within(frame(pol(s * A0, RW, 0), s * A0), () => {
    b.slab(m.marble, -0.36, 0.36, 0, 0.18, -0.36, 0.36, marble(950), { bev: 0.02 });
    b.slab(m.marble, -0.28, 0.28, 0.18, 1.25, -0.28, 0.28, marble(951), { bev: 0 });
    b.slab(m.marble, -0.36, 0.36, 1.25, 1.38, -0.36, 0.36, marble(952), { bev: 0.03, under: true });
    amphora(b, m, v3(0, 1.38, 0), 0.72, 21 + s);
  });

  // Weihgaben, Feuerbecken, Bänke
  for (const s of [-1, 1]) {
    lampStand(b, m, v3(s * 2.2, 0.05, 6.55), 1.35);
    votive(b, m, v3(s * 3.75, 0.04, 7.35), -s * 0.35, 31 + s);
    amphora(b, m, v3(s * 4.72, 0.03, 6.75), 0.8, 61 + s);
    amphora(b, m, v3(s * 5.12, 0.03, 7.22), 0.6, 65 + s);
    bench(b, m, frame(v3(s * 7.0, 0.03, 0.9), s * -Math.PI / 2), 80 + s);
  }
  offering(b, m, v3(-1.72, 0.1, 8.25), 0.24, 3);
  offering(b, m, v3(1.78, 0.1, 9.1), 0.27, 4);
  offering(b, m, v3(-1.75, 0.1, 9.05), 0.19, 5);
  amphora(b, m, v3(1.78, 0.1, 8.45), 0.52, 71);

  // Bäume: zwei heilige Ölbäume im Steinkranz, Zypressen hinter dem Tempel
  for (const [x, z, H, seed] of [[-7.35, 4.3, 4.1, 2], [7.5, -3.4, 3.8, 9]]) {
    oliveTree(b, m, v3(x, 0.02, z), H, seed);
    for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; b.blob(m.marble, v3(x + Math.sin(a) * 1.0, 0.07, z + Math.cos(a) * 1.0), 0.2, 0.12, 0.17, pick(PAVING, k + seed * 9), k + seed, 0.8, 0.07, 10, 6); }
    for (let k = 0; k < 16; k++) { const a = hash01(k + seed) * TAU, r = 0.45 + hash01(k + seed + 40) * 0.4; tuft(b, m, x + Math.sin(a) * r, z + Math.cos(a) * r, 0.24, seed * 50 + k * 9, k % 3 === 0 ? 0xf4ecff : undefined); }
  }
  for (const [x, z, H, seed] of [[-6.2, -7.4, 6.0, 1], [6.3, -7.3, 5.6, 2], [-8.3, -4.6, 5.0, 3], [2.4, -9.3, 5.3, 4], [-2.5, -9.4, 5.6, 5], [8.6, 3.2, 4.6, 6]]) cypress(b, m, v3(x, 0, z), H, seed);

  // Blumenbeete vor der Mauer, Gras und Kiesel über den ganzen Hof
  const tones = [0xe0587a, 0xf6eee0, 0x8a7be0, 0xf0b840, 0xd8402c];
  for (let i = 0; i < 230; i++) {
    const a = lerp(A0 + 0.12, TAU - A0 - 0.12, hash01(i * 5 + 700)), r = RW - 0.35 - hash01(i * 5 + 701) * 0.65;
    tuft(b, m, Math.sin(a) * r, Math.cos(a) * r, 0.22 + hash01(i * 5 + 703) * 0.2, i * 11, hash01(i * 5 + 702) > 0.45 ? tones[Math.floor(a * 4) % 5] : undefined);
  }
  for (let i = 0; i < 210; i++) {
    const a = hash01(i * 3 + 1) * TAU, r = 6 + Math.sqrt(hash01(i * 3 + 2)) * (RM - 6.4), x = Math.sin(a) * r, z = Math.cos(a) * r;
    if ((Math.abs(x) < 1.8 && z > 0) || (Math.abs(x) < 5 && Math.abs(z) < 6.35) || Math.hypot(x, z - ALTAR_Z) < 2.6) continue;
    if (i % 3 === 0 || r > RM - 1.2) { tuft(b, m, x, z, 0.16 + hash01(i) * 0.16, 4000 + i * 9, i % 7 === 0 ? 0xf6eee0 : undefined); continue; }
    const s = 0.03 + Math.pow(hash01(i * 3 + 3), 3) * 0.09;
    b.blob(m.clay, v3(x, s * 0.3 + 0.03, z), s * 1.2, s * 0.7, s, shade([0xe2d4b8, 0xcabda4, 0xeadcc0][i % 3], i, 0.12), i, 0.9, 0.12, 6, 3);
  }

  return b.build([m.soil]);
}

/** Tempelhof im freien Ring um den Tempel (Radius bis `maxRadius`), Eingang bei +Z. */
export function buildTempelHof(kit: BauKit, ctx: BauPlazaContext, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, `tempelhof-${ctx.maxRadius}`, (far) => hofModel(kit, daylight, ctx.maxRadius, far), VIEW_NEAR);
  live(model);
  g.add(model);
  addCampfireFlames(g, daylight, anims, { x: 0, y: 1.44, z: ALTAR_Z, radius: 0.36, height: 0.85, dayOpacity: 0.85, seed: 3, light: true, lightIntensity: 10, lightRange: 15, halo: true });
  for (const s of [-1, 1]) addCampfireFlames(g, daylight, anims, { x: s * 2.2, y: 1.27, z: 6.55, radius: 0.22, height: 0.55, dayOpacity: 0.9, seed: 8 + s, halo: true });
  addCirclingDoves(g, daylight, anims, { centerY: 9.5, radiusX: 7, radiusZ: 8, count: 6, seed: 4 });
  return g;
}
