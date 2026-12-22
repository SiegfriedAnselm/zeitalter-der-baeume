// Gemeinsame Teile der Antike (Epoche 4), zuerst im Tempel entstanden: Marmor, Quader und Ton als Material, bemalte Zierbänder, dorische
// Säulen, Stufenbau, Gebälk mit Triglyphen, Giebeldach, Gewandfiguren, Schalen, Amphoren, Girlanden, Bänke, Ölbaum und Zypresse.
// Farben kommen aus Vertex-Farben auf wenigen Materialien. Der Rahmen für ganze Gebäude steht in `antikhof.ts`.
import * as THREE from 'three';
import { blendIntoLand } from '../boden';
import type { DaylightState } from '../grund';
import { BauKit, hash01 } from './kit';
import { bakeTextures, frame, lattice, PartBin, partMaterials, pick, pol, range, shade, TAU, tileNoise, v3, type Texel, type TexSet, type V } from './teile';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

export type P2 = [number, number];

export const MARBLE = [0xf6efe0, 0xf1e8d6, 0xf9f4e8, 0xebe0cb, 0xf4ead8];

export const PAVING = [0xe6d8bd, 0xdccbab, 0xeee2ca, 0xd3c0a0, 0xe2d0b4];

export const TILES = [0xd4744a, 0xc7633b, 0xe08a5c, 0xba5433, 0xdc9468];

export const IVORY = 0xfaf3e3;

export const BLUE = 0x2f72b4;

export const RED = 0xb8402e;

export const GOLD = 0xffcf62;

export const BRONZE = 0xc98d4c;

export const OAK = 0xa9764a;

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
export const ASHLAR_TILE = 1.72;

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
export const BAND = { meander: 0, leaf: 1, olive: 2, palmette: 3 } as const;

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

export interface AntikMaterials {
  marble: THREE.Material; ashlar: THREE.Material; clay: THREE.Material; wood: THREE.Material; paint: THREE.Material;
  /** Innenraum: wie Marmor bzw. bemalt, mit warmem Eigenlicht (Öllampen), damit man das Kultbild durch das Tor sieht. */
  inner: THREE.Material; innerPaint: THREE.Material; innerGold: THREE.Material; ivory: THREE.Material;
  gold: THREE.Material; bronze: THREE.Material; soil: THREE.Material; plant: THREE.Material;
}

const materialCache = new WeakMap<BauKit, AntikMaterials>();

/** Material-Satz der Antike; mit `far` trägt das Holz-Material der Karte fast alles (weniger Zeichenaufrufe von weitem). */
export function antikMaterials(kit: BauKit, day?: DaylightState, far = false): AntikMaterials {
  if (far) {
    const near = antikMaterials(kit, day), wood = partMaterials(kit).wood;
    return { ...near, marble: wood, clay: wood, wood, inner: wood, innerGold: wood, ivory: wood, gold: wood, bronze: wood, plant: wood };
  }
  const hit = materialCache.get(kit);
  if (hit) return hit;
  const glow = day?.nightGlow ?? 0, t = (textureCache ??= { marble: marbleTextures(), ashlar: ashlarTextures(), clay: clayTextures(), wood: woodTextures(), paint: ornamentTextures() });
  const std = (tex: TexSet | null, normal: number, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ ...(tex ?? {}), normalScale: new THREE.Vector2(normal, normal), vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.75, ...o });
  const lamp = (tex: TexSet | null, k: number) => ({ emissive: new THREE.Color(0xffb468), emissiveMap: tex?.map ?? null, emissiveIntensity: (0.14 + glow * 0.42) * k });
  const mats: AntikMaterials = {
    marble: std(t.marble, 0.6),
    ashlar: std(t.ashlar, 0.8),
    clay: std(t.clay, 0.9),
    wood: std(t.wood, 0.8),
    paint: std(t.paint, 0.4),
    inner: std(t.marble, 0.5, lamp(t.marble, 1)),
    innerPaint: std(t.paint, 0.3, lamp(t.paint, 0.9)),
    innerGold: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.55, envMapIntensity: 1.1, emissive: new THREE.Color(0xffc070), emissiveIntensity: 0.14 + glow * 0.4 }),
    ivory: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, envMapIntensity: 0.8, emissive: new THREE.Color(0xffb468), emissiveIntensity: 0.08 + glow * 0.3 }),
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

/** `PartBin` mit Quadern, Zierbändern und runden Strängen für den Tempel. */
export class AntikBin extends PartBin {
  /** Sparsamere Bauteile für große Anlagen mit vielen Säulen und Dächern (Hauptgebäude): gleiche Form, weniger Flächen. */
  lean = false;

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

/** Ausladung des Kranzgesimses und übliche Dachneigung. */
export const OVER = 0.34, SLOPE = 0.3;

export const TRI_W = 0.25;

export const marble = (seed: number) => pick(MARBLE, seed);

export const PURE = new THREE.Color(1, 1, 1);

/** Dorische Säule: 20 scharfkantige Kanneluren, leichte Schwellung, drei Trommelfugen, Kapitell mit Wulst und Platte. */
export function column(b: AntikBin, m: AntikMaterials, x: number, z: number, y0: number, H: number, R: number, seed: number, flutes = 20) {
  const capH = R * 1.25, shaft = H - capH, c = marble(seed), joints = (b.lean ? [0.35, 0.68] : [0.27, 0.52, 0.77]).map((t) => t + (hash01(seed + t * 9) - 0.5) * 0.05);
  const rad = (t: number) => R * (1 - 0.21 * t + 0.035 * Math.sin(Math.PI * Math.min(1, t * 1.15)));
  const rows: Array<[number, number]> = [[0, 0.8], [0.05, 0.94]];
  let last = 0.05;
  for (const j of [...joints, 1]) {
    if (!b.lean) rows.push([(last + j) / 2, 1]);
    if (j < 1) rows.push([j - 0.0032, 1], [j, 0.58], [j + 0.0032, 1]);
    last = j;
  }
  rows.push([0.94, 1], [1, 0.9]);
  const drum = (t: number) => { const i = joints.filter((j) => t > j).length; return 1 + (hash01(seed * 3 + i) - 0.5) * 0.09; };
  const S = b.lean ? 2 : 3, w = TAU / flutes, tilt = 0.52;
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
    if (b.lean) b.lathe(m.marble, [[r1 + 0.012, shaft], [r1 + 0.018, shaft + 0.03], [r1 + 0.03, shaft + 0.06], [lerp(r1, e, 0.6), shaft + capH * 0.4], [e * 0.985, shaft + capH * 0.6], [e * 0.95, shaft + capH * 0.66]], 18, (_, k) => (k < 2 ? new THREE.Color(k ? BLUE : RED) : c), 1.4);
    else b.lathe(m.marble, [[r1 * 0.98, shaft - 0.005], [r1 + 0.018, shaft + 0.01], [r1 + 0.018, shaft + 0.025], [r1 + 0.008, shaft + 0.03], [r1 + 0.03, shaft + 0.045], [r1 + 0.03, shaft + 0.06], [r1 + 0.02, shaft + 0.065],
      [lerp(r1, e, 0.5), shaft + capH * 0.36], [lerp(r1, e, 0.84), shaft + capH * 0.5], [e * 0.985, shaft + capH * 0.6], [e * 0.95, shaft + capH * 0.66]], 28, (_, k) => (k > 0 && k < 6 ? new THREE.Color(k < 3 ? RED : BLUE) : c), 1.4);
    const q = e + 0.015;
    b.slab(m.marble, -q, q, shaft + capH * 0.63, H, -q, q, marble(seed + 1), { bev: 0.012, low: 0.92, under: true });
  });
}

/** Ring aus Einzelquadern um ein Rechteck; `cut` lässt Platz (Freitreppe). */
export function blockRing(b: AntikBin, mat: THREE.Material, hx: number, hz: number, depth: number, y0: number, y1: number, len: number, seed: number, tone: (s: number) => THREE.Color, bev = 0.016) {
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

/** Kleines Reliefbild in einer Metope: Rosette, Ölzweig oder goldener Schild. */
export function metope(b: AntikBin, m: AntikMaterials, x: number, y: number, z: number, w: number, kind: number, seed: number) {
  const iv = shade(IVORY, seed, 0.04), gold = shade(GOLD, seed, 0.08), r = Math.min(w, 0.36) * 0.42;
  if (b.far) {
    const q = r * 0.7;
    if (b.lean) { b.quad(m.marble, v3(x - q, y - q, z + 0.02), v3(x + q, y - q, z + 0.02), v3(x + q, y + q, z + 0.02), v3(x - q, y + q, z + 0.02), kind === 2 ? gold : iv); return; }
    b.block(kind === 2 ? m.gold : m.marble, x, y, z + 0.01, r * 1.4, r * 1.4, 0.02, kind === 2 ? gold : iv);
    return;
  }
  b.within(frame(v3(x, y, z)), () => {
    if (kind === 0) {
      const n = b.lean ? 6 : 8;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU;
        b.within(new THREE.Matrix4().makeRotationZ(a), () => b.blob(m.marble, v3(0, r * 0.62, 0.004), r * 0.23, r * 0.4, 0.022, iv, seed + k, 1, 0, b.lean ? 4 : 6, b.lean ? 3 : 4));
      }
      b.blob(m.gold, v3(0, 0, 0.012), r * 0.26, r * 0.26, 0.028, gold, seed, 1, 0, 8, 4);
    } else if (kind === 1) {
      b.tube(m.gold, [v3(-r * 0.75, -r * 0.8, 0.012), v3(-r * 0.1, -r * 0.05, 0.018), v3(r * 0.7, r * 0.95, 0.012)], [0.013, 0.011, 0.006], gold, 5);
      for (let k = 0; k < 7; k++) {
        const t = k / 6, s = k % 2 ? 1 : -1, p = v3(lerp(-r * 0.55, r * 0.7, t), lerp(-r * 0.6, r * 0.95, t), 0.012), a = k === 6 ? -0.65 : -0.68 + s * 0.85;
        b.within(frame(p, 0, 0, a), () => b.blob(m.marble, v3(0, r * 0.3, 0), r * 0.13, r * 0.33, 0.016, iv, seed + k, 1, 0, b.lean ? 4 : 6, b.lean ? 2 : 3));
      }
    } else {
      b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => b.lathe(m.gold, [[r, 0], [r, 0.02], [r * 0.86, 0.028], [r * 0.8, 0.014], [r * 0.4, 0.034], [r * 0.34, 0.026], [r * 0.16, 0.05], [0.002, 0.056]], b.lean ? 10 : 18, () => gold));
    }
  });
}

/** Eine Seite des Gebälks im lokalen Rahmen: x entlang der Wand, z = 0 ist die Außenfläche. */
export function entablatureSide(b: AntikBin, m: AntikMaterials, axes: number[], half: number, corner: boolean, seed: number, y0 = 0) {
  const D = 0.54, Y_ARCH = y0, Y_FRIEZE = Y_ARCH + 0.42, Y_GEISON = Y_FRIEZE + 0.5, Y_TOP = Y_GEISON + 0.17, blue = new THREE.Color(BLUE), red = new THREE.Color(RED), end = corner ? half : half - D;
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
    if (!b.far || !b.lean) b.slab(m.marble, x - TRI_W / 2, x + TRI_W / 2, y0, f1, -0.06, -0.024, shade(BLUE, seed + i, 0.05).multiplyScalar(0.6), { bev: 0, low: 1 });
    if (b.far) {
      b.quad(m.marble, v3(x - TRI_W / 2, y0, 0), v3(x + TRI_W / 2, y0, 0), v3(x + TRI_W / 2, f1, 0), v3(x - TRI_W / 2, f1, 0), blue);
    } else for (let k = -1; k <= 1; k++) b.beam(m.marble, v3(x + k * w, y0, -0.012), v3(x + k * w, y1, -0.012), w * 0.82, 0.04, shade(BLUE, seed + i * 5 + k, 0.06), { up: v3(0, 0, 1), bevel: b.lean ? 0 : 0.26, ends: false });
    if (!b.far) b.slab(m.marble, x - TRI_W / 2, x + TRI_W / 2, y1, f1, -0.05, 0.012, blue, { bev: 0, low: 1, under: true });
    // Tropfenleiste unter dem Triglyphen, Dielenkopf mit Tropfen unter dem Kranzgesims
    if (!b.far) b.slab(m.marble, x - TRI_W / 2, x + TRI_W / 2, a1 - 0.108, a1 - 0.075, 0, 0.026, blue, { bev: 0, low: 1, under: true });
    const drops = (y: number, z: number, h: number) => {
      if (b.lean) return;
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

export interface FigureOpts { skin: THREE.Color; robe: THREE.Color; cloak: THREE.Color; hair: THREE.Color; skinMat: THREE.Material; robeMat: THREE.Material; pose: 'bowl' | 'staff' | 'bless'; flat?: number; /** Kleine Figur im Giebel: ohne Gesicht und Locken. */ small?: boolean }

/** Stehende Gewandfigur (Höhe `h`), Blick nach +Z. */
export function figure(b: AntikBin, local: THREE.Matrix4, h: number, seed: number, o: FigureOpts) {
  b.within(local.clone().multiply(new THREE.Matrix4().makeScale(h, h, h * (o.flat ?? 1))), () => {
    // Gewand mit fallenden Falten; Gürtel bei 0.6, Überschlag darüber
    const prof: Array<[number, number, number, number]> = [
      [0.134, 0.0, 0.13, 1], [0.126, 0.03, 0.13, 1], [0.108, 0.16, 0.11, 1], [0.100, 0.32, 0.08, 1], [0.102, 0.44, 0.045, 1], [0.097, 0.50, 0.035, 1.0],
      [0.108, 0.505, 0.06, 0.94], [0.100, 0.56, 0.05, 1], [0.078, 0.605, 0.02, 0.8], [0.080, 0.615, 0.02, 1.05], [0.090, 0.67, 0.02, 1], [0.098, 0.73, 0.010, 1], [0.092, 0.782, 0.004, 1], [0.068, 0.812, 0.0, 1], [0.030, 0.836, 0, 0.9]];
    b.grid(o.robeMat, range(0, TAU, b.far ? 6 : o.small ? 14 : b.lean ? 22 : 44), prof.map((_, i) => i).filter((i) => !b.far || i % 5 === 0 || i === 14), (a, k) => {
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
    for (let k = 0; k < 5; k += o.small ? 4 : b.lean ? 2 : 1) {
      const pts = range(0, 1, o.small ? 5 : 9).map((t) => { const a = lerp(-1.9, 1.75, t); return v3(Math.sin(a) * 0.112, 0.47 + k * 0.022 + t * 0.13 - Math.sin(t * Math.PI) * 0.05, Math.cos(a) * 0.092); });
      b.tube(o.robeMat, pts, [0.004, 0.014, 0.016, 0.017, 0.017, 0.017, 0.017, 0.016, 0.014, 0.006], o.cloak.clone().multiplyScalar(k % 2 ? 0.86 : 1), 6);
    }
    if (!o.small) for (let k = 0; k < 4; k++) b.tube(o.robeMat, range(0, 1, 6).map((t) => v3(0.112 - t * 0.012 + k * 0.004, 0.62 - t * (0.34 + k * 0.03), 0.045 - k * 0.028)), [0.012, 0.016, 0.017, 0.017, 0.018, 0.019, 0.004], o.cloak.clone().multiplyScalar(0.82 + (k % 2) * 0.16), 6);
    // Hals, Kopf, Haar, Reif
    b.tube(o.skinMat, [v3(0, 0.815, 0), v3(0, 0.885, 0.006)], [0.031, 0.027], o.skin, 10);
    b.within(frame(v3(0, 0.866, 0)).multiply(new THREE.Matrix4().makeScale(1.18, 1.16, 1.18)).multiply(frame(v3(0, -0.88, 0))), () => {
      if (o.small) { b.blob(o.skinMat, v3(0, 0.922, 0.012), 0.041, 0.055, 0.047, o.skin, seed, 1, 0, 9, 6); b.blob(o.skinMat, v3(0, 0.938, -0.012), 0.05, 0.053, 0.051, o.hair, seed, 1, 0, 8, 5); return; }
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
      b.tube(o.skinMat, [v3(s * 0.1, 0.78, 0), v3(s * 0.116, 0.755, 0.002), elbow, elbow.clone().lerp(hand, 0.5), hand], [0.031, 0.029, 0.022, 0.021, 0.014], o.skin, o.small ? 5 : 9);
      b.blob(o.robeMat, v3(s * 0.1, 0.775, 0), 0.029, 0.036, 0.034, o.robe, seed, 1, 0, o.small ? 6 : 10, o.small ? 4 : 7);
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
export function bowl(b: AntikBin, mat: THREE.Material, at: V, r: number, tint: THREE.Color) {
  b.within(frame(at), () => b.lathe(mat, [[0.01, 0], [r * 0.35, 0.0], [r * 0.45, r * 0.07], [r * 0.85, r * 0.3], [r, r * 0.5], [r * 0.95, r * 0.52], [r * 0.8, r * 0.36], [r * 0.3, r * 0.16], [0.005, r * 0.14]], 20, () => tint));
}

/** Palmette (Stirnziegel, Giebelschmuck): Fächer aus Blättern über zwei Voluten; Höhe 1, Blick nach +Z. */
export function palmette(b: AntikBin, mat: THREE.Material, local: THREE.Matrix4, tint: THREE.Color, petals: number, fine: boolean) {
  if (b.far && b.lean) { b.within(local, () => { b.blob(mat, v3(0, 0.55, 0), 0.4, 0.42, 0.08, tint, 1, 1, 0, 6, 3); b.block(mat, 0, 0.1, 0, 0.3, 0.2, 0.1, tint); }); return; }
  if (b.far) petals = 3;
  if (b.lean) fine = false;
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

/** Dreibein aus Bronze mit Feuerschale; Schalenrand auf Höhe `h`. */
export function lampStand(b: AntikBin, m: AntikMaterials, at: V, h: number) {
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

export function tuft(b: AntikBin, m: AntikMaterials, x: number, z: number, size: number, seed: number, flower?: number) {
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
export function leaf(b: AntikBin, mat: THREE.Material, p: V, dir: V, len: number, w: number, n: V, c: THREE.Color, k: number) {
  if (b.far) { len *= 2.4; w *= 3.2; }
  const s = dir.clone().cross(n).normalize().multiplyScalar(w), mid = p.clone().addScaledVector(dir, len * 0.45), tip = p.clone().addScaledVector(dir, len);
  const l = mid.clone().sub(s), r = mid.clone().add(s);
  for (const [q, f] of [[p, 0.8], [r, 1], [tip, 1.1], [p, 0.8], [tip, 1.1], [l, 1]] as const) b.vertex(mat, q, n, 0, 0, c, k * f);
}

/** Alter Ölbaum: gedrehter, knorriger Stamm, silbrig-grüne Krone aus einzelnen Blättern, Oliven. */
export function oliveTree(b: AntikBin, m: AntikMaterials, at: V, H: number, seed: number) {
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

export function cypress(b: AntikBin, m: AntikMaterials, at: V, H: number, seed: number) {
  b.within(frame(at, seed), () => {
    b.tube(m.clay, [v3(0, 0, 0), v3(0, H * 0.14, 0)], [H * 0.028, H * 0.022], new THREE.Color(0x94785a), 8);
    const R = (t: number) => H * 0.105 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t, 0, 1), 0.62)), 0.75) * (1 - t * 0.25);
    b.grid(m.plant, range(0, TAU, b.far ? 7 : 14), range(0, 1, b.far ? 5 : 12), (a, t) => {
      const q = R(t) * 0.86 * (1 + 0.13 * Math.sin(a * 5 + t * 14 + seed));
      return { p: v3(Math.sin(a) * q, H * (0.07 + t * 0.92), Math.cos(a) * q), uv: [0, 0], c: new THREE.Color(0x3e6638), s: 0.75 + t * 0.2 };
    }, { closed: true });
    for (let i = 0; i < (b.far ? (b.lean ? 60 : 110) : b.lean ? 620 : 1000); i++) {
      const id = seed * 77 + i, t = Math.pow(hash01(id), 0.85), a = hash01(id + 0.3) * TAU, lump = 1 + 0.16 * Math.sin(a * 5 + t * 14 + seed), q = R(t) * lump * (0.84 + hash01(id + 0.6) * 0.2);
      const n = v3(Math.sin(a), 0.25, Math.cos(a)).normalize(), d = v3(Math.sin(a) * 0.3, 1, Math.cos(a) * 0.3).normalize();
      leaf(b, m.plant, v3(Math.sin(a) * q, H * (0.06 + t * 0.9), Math.cos(a) * q), d, H * 0.058, H * 0.0085, n, shade(hash01(id + 0.8) > 0.6 ? 0x74a058 : 0x558345, id, 0.14), 0.78 + 0.3 * smoothstep(lump, 0.85, 1.15));
    }
  });
}

/** Amphore mit zwei Henkeln und gemalten Ringen. */
export function amphora(b: AntikBin, m: AntikMaterials, at: V, h: number, seed: number) {
  const c = pick(TILES, seed), dark = new THREE.Color(0x4a3a34), cream = new THREE.Color(0xf0deba);
  const prof: P2[] = [[0.03, 0], [0.15, 0], [0.13, 0.04], [0.2, 0.18], [0.28, 0.36], [0.3, 0.44], [0.305, 0.5], [0.3, 0.56], [0.25, 0.68], [0.12, 0.78], [0.1, 0.84], [0.1, 0.94], [0.15, 0.97], [0.15, 1], [0.1, 1], [0.08, 0.9]];
  if (b.far && b.lean) { b.within(frame(at), () => b.lathe(m.clay, ([[0.14, 0], [0.3, 0.5], [0.1, 0.8], [0.14, 1]] as P2[]).map(([r, y]) => [r * h, y * h]), 8, () => c)); return; }
  b.within(frame(at, seed), () => {
    b.lathe(m.clay, prof.map(([r, y]) => [r * h, y * h]), b.lean ? 14 : 20, (_, k) => (k === 5 || k === 7 ? dark : k === 6 ? cream : k > 12 ? dark : c));
    for (const s of [-1, 1]) b.tube(m.clay, [v3(s * 0.1, 0.9, 0), v3(s * 0.2, 0.91, 0), v3(s * 0.235, 0.82, 0), v3(s * 0.2, 0.71, 0)].map((p) => p.multiplyScalar(h)), [0.022 * h], c, 6);
  });
}

/** Korb mit Früchten als Opfergabe. */
export function offering(b: AntikBin, m: AntikMaterials, at: V, r: number, seed: number) {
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
export function garland(b: AntikBin, m: AntikMaterials, p: V, q: V, sag: number, out: V, seed: number) {
  const at = (t: number) => p.clone().lerp(q, t).add(v3(0, -Math.sin(t * Math.PI) * sag, 0)), L = p.distanceTo(q);
  b.tube(m.plant, range(0, 1, 10).map(at), [0.02, 0.034, 0.042, 0.046, 0.048, 0.05, 0.048, 0.046, 0.042, 0.034, 0.02], new THREE.Color(0x54763a), 7);
  if (b.far) return;
  const n = Math.round(L * (b.lean ? 45 : 110));
  for (let i = 0; i < n; i++) {
    const t = hash01(seed + i), d = v3(hash01(seed + i + 0.2) - 0.5, hash01(seed + i + 0.4) - 0.5, hash01(seed + i + 0.6) - 0.5).addScaledVector(out, 0.7).normalize();
    leaf(b, m.plant, at(t).addScaledVector(d, 0.028), d, 0.075, 0.017, d.clone().add(v3(0, 0.4, 0)).normalize(), shade(i % 3 ? 0x82aa4e : 0xa9c268, seed + i, 0.12), 1);
    if (i % 6 === 0) b.blob(m.marble, at(t).addScaledVector(d, 0.045), 0.022, 0.022, 0.022, shade([0xc8402e, 0xe8b23e, 0xf4ece0][i % 3], i, 0.1), i, 1, 0, 6, 4);
  }
}

/** Marmorbank mit geschwungenen Füßen, Sitzfläche entlang X. */
export function bench(b: AntikBin, m: AntikMaterials, local: THREE.Matrix4, seed: number) {
  b.within(local, () => {
    b.slab(m.marble, -0.85, 0.85, 0.4, 0.5, -0.24, 0.24, marble(seed), { bev: 0.025, under: true });
    for (const s of [-1, 1]) {
      b.slab(m.marble, s * 0.58 - 0.09, s * 0.58 + 0.09, 0, 0.1, -0.2, 0.2, marble(seed + 1), { bev: 0.02 });
      b.slab(m.marble, s * 0.58 - 0.06, s * 0.58 + 0.06, 0.1, 0.4, -0.14, 0.14, marble(seed + 2), { bev: 0 });
    }
  });
}

export interface RoofPlan {
  /** Außenfläche des Gebälks (halbe Breite, halbe Länge) und Oberkante des Kranzgesimses. */
  ax: number; az: number; y: number; slope: number;
  /** Relief im Giebelfeld; Ursprung = Mitte der Unterkante, Blick nach +Z. */
  relief?: (front: boolean) => void;
  rows?: number; cols?: number; farCols?: number;
  /** Nur diese Giebel ausarbeiten (1 = vorn, -1 = hinten). */
  gables?: number[];
}
/** Satteldach mit First entlang Z: zwei bemalte Giebel, flache Tonziegel mit Deckziegeln, Stirnziegel und goldene Palmetten. */
export function gabledRoof(b: AntikBin, m: AntikMaterials, o: RoofPlan) {
  const { ax: AX, az: AZ, y: Y_TOP, slope: SLOPE } = o, XE = AX + OVER + 0.04, rise = XE * SLOPE, len = Math.hypot(XE, rise), th = Math.atan(SLOPE), ZE = AZ + OVER + 0.02;
  const gold = new THREE.Color(GOLD);
  for (const f of o.gables ?? [1, -1]) b.within(frame(v3(0, 0, 0), f > 0 ? 0 : Math.PI), () => {
    // Giebelfeld
    const zt = AZ - 0.1, yb = Y_TOP - 0.01, top = Y_TOP + rise + 0.07;
    b.tri(m.marble, v3(-XE, yb, zt), v3(XE, yb, zt), v3(0, top, zt), new THREE.Color(0x3a7dbd), 1.6);
    b.within(frame(v3(0, Y_TOP, zt)), () => o.relief?.(f > 0));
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
  const rows = b.far ? 2 : o.rows ?? 9, cols = b.far ? o.farCols ?? 15 : o.cols ?? 22, Z = ZE - 0.09, cw = (Z * 2) / cols, rh = (len + 0.05) / rows, seg = b.far ? 2 : b.lean ? 3 : 5, arc = range(0, Math.PI, seg);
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
        if (!b.far && (!b.lean || !r)) for (let k = 0; k < seg; k++) b.tri(m.clay, v3(x0, y0 - 0.03, 0.02), v3(x0 - Math.cos(arc[k + 1]) * 0.08, y0 - 0.03, 0.036 + Math.sin(arc[k + 1]) * 0.084), v3(x0 - Math.cos(arc[k]) * 0.08, y0 - 0.03, 0.036 + Math.sin(arc[k]) * 0.084), col.clone().multiplyScalar(0.7));
      }
    });
    // Stirnziegel an der Traufe
    for (let c = 1; c < cols; c++) {
      if (b.far && b.lean) {
        const x = s * (XE + 0.14), z = s * (Z - c * cw), q = s * 0.085, y = Y_TOP + 0.2;
        b.quad(m.marble, v3(x, y, z + q), v3(x, y, z - q), v3(x, y + 0.2, z - q), v3(x, y + 0.2, z + q), new THREE.Color(c % 2 ? IVORY : 0xe9a13e));
        continue;
      }
      if (b.far) {
        b.block(m.marble, s * (XE + 0.115), Y_TOP + 0.3, s * (Z - c * cw), 0.05, 0.2, 0.17, new THREE.Color(c % 2 ? IVORY : 0xe9a13e));
        continue;
      }
      const p = v3(s * (XE + 0.115), Y_TOP + 0.185, s * (Z - c * cw));
      if (b.lean) { b.within(frame(p, (s * Math.PI) / 2), () => { const q = shade(c % 2 ? IVORY : 0xe9a13e, c, 0.05); for (const f of [-1, 0, 1]) b.within(frame(v3(0, 0.03, 0), 0, 0, -f * 0.75), () => b.blob(m.marble, v3(0, 0.1, 0), 0.036, 0.1, 0.022, q, c + f, 1, 0, 4, 2)); }); continue; }
      palmette(b, m.marble, frame(p, (s * Math.PI) / 2).multiply(new THREE.Matrix4().makeScale(0.27, 0.27, 0.27)), shade(c % 2 ? IVORY : 0xe9a13e, c, 0.05), 5, false);
    }
  }
  // Firstziegel
  const yR = Y_TOP + rise + 0.205, nR = b.far ? 2 : b.lean ? Math.round(Z * 1.6) : 20;
  for (let i = 0; i < nR; i++) {
    const z0 = lerp(-Z + 0.2, Z - 0.2, i / nR), z1 = lerp(-Z + 0.2, Z - 0.2, (i + 1) / nR), col = pick(TILES, 900 + i);
    b.grid(m.clay, range(-0.25, Math.PI + 0.25, b.far ? 3 : 7), [0, 0.12, 0.13, 1], (a, k) => { const R = k < 0.125 ? 0.175 : 0.15; return { p: v3(Math.cos(a) * R, yR - 0.02 + Math.sin(a) * R, lerp(z0, z1 + 0.01, k)), uv: [a * 0.15, k * 0.5 + i * 0.3], c: col, s: 0.8 + 0.22 * Math.max(0, Math.sin(a)) }; }, { flip: false });
  }
}
