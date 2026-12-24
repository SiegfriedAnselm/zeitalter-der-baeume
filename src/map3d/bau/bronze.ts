// Gemeinsame Teile der Bronzezeit (Epoche 3), zuerst für die Bibliothek gebaut, nach minoisch-vorderasiatischem Vorbild:
// verputzte Wände mit echten Öffnungen, Quadersockel, Balkenköpfe, Lehmdächer, Gitterfenster, rote Säulen, Gebälk mit Spiralfries,
// Hörneraufsätze, Ziegeldächer, Tontafeln, Regale, Gefäße und Feuerbecken. Texturen entstehen im Code, einmal je Baukasten.
import * as THREE from 'three';
import { BauKit, hash01 } from './kit';
import { bakeTextures, frame, lattice, PartBin, partMaterials, pick, pol, range, shade, soft, TAU, tileNoise, tuft as grassTuft, v3, withEdges, type PartMaterials, type TexSet, type V } from './teile';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Farben ──────────────────────────────────────────
export const WOOD = 0xb98d5e;
export const WOOD_LIGHT = 0xd4ae7e;
export const WOOD_DARK = 0x8c6542;
export const RED = 0xb8482f;
export const BLUE = 0x4a869e;
export const OCHRE = 0xe0a53c;
export const CREAM = 0xf6e9cf;
export const BLACK = 0x3a3230;
export const LIMESTONE = 0xe6d2a8;
export const PLASTER = 0xf9e7c8;
export const CLAY_ROOF = 0xd9b98a;
export const BRONZE = 0xe0a860;
export const GOLD = 0xe8b545;
export const STONE_TONES = [0xe2cda2, 0xd6bd90, 0xebdab6, 0xcdb48a, 0xdcc39c];
export const TILE_TONES = [0xcf6a3c, 0xc25a33, 0xdb7e4a, 0xb8542f, 0xdc9060];
export const TABLET_TONES = [0xdba376, 0xc98a5e, 0xe6bf94, 0xd0ac86, 0xba7e58, 0xecd2ac];

// ── Prozedurale Texturen (ergänzen die aus teile.ts) ─

/** Fein geschliffener Kalkstein und gebrannter Ton: ruhiger als der körnige Stein aus `teile.ts`. */
function limestoneTextures() {
  return bakeTextures(512, 2.6, (u, v, o) => {
    const a = tileNoise(u, v, 7, 7, 41), b = tileNoise(u, v, 26, 26, 42), c = tileNoise(u, v, 120, 120, 43);
    const pit = smoothstep(tileNoise(u, v, 70, 70, 44), 0.88, 0.98);
    const k = 0.80 + a * 0.13 + b * 0.11 + c * 0.09 - pit * 0.10;
    o.r = 246 * k; o.g = 243 * k; o.b = 238 * k;
    o.h = a * 0.3 + b * 0.35 + c * 0.32 - pit * 0.6;
    o.rough = 0.84 + c * 0.12;
  });
}

/** Textur aus einer Leinwand-Zeichnung; das Relief folgt der Helligkeit (dunkel = tief). */
function paintTextures(w: number, h: number, relief: number, draw: (c: CanvasRenderingContext2D) => void): Partial<TexSet> | null {
  if (typeof document === 'undefined') return null;
  const canvases = [0, 1].map(() => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  });
  const [ctx, nctx] = canvases.map((c) => c.getContext('2d', { willReadFrequently: true })!);
  draw(ctx);
  const img = ctx.getImageData(0, 0, w, h), nor = nctx.createImageData(w, h), d = img.data;
  const lum = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, i = k * 4, u = x / w, v = y / h;
    lum[k] = (d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1) / 255;
    // Alterung: matte Flecken und feines Korn
    const n = 0.86 + tileNoise(u, v, 9, 5, 61) * 0.12 + tileNoise(u, v, 160, 80, 62) * 0.12;
    const chip = smoothstep(tileNoise(u, v, Math.round(w / 24), Math.round(h / 24), 63) * 0.7 + tileNoise(u, v, Math.round(w / 7), Math.round(h / 7), 64) * 0.3, 0.78, 0.82) * 0.75;
    d[i] = lerp(d[i] * n, 236, chip); d[i + 1] = lerp(d[i + 1] * n, 218, chip); d[i + 2] = lerp(d[i + 2] * n, 186, chip);
    lum[k] += n * 0.25 - chip * 0.15;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (lum[y * w + ((x + 1) % w)] - lum[y * w + ((x + w - 1) % w)]) * relief;
    const dy = (lum[((y + 1) % h) * w + x] - lum[((y + h - 1) % h) * w + x]) * relief;
    const inv = 1 / Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    nor.data[i] = (-dx * inv * 0.5 + 0.5) * 255;
    nor.data[i + 1] = (dy * inv * 0.5 + 0.5) * 255;
    nor.data[i + 2] = (inv * 0.5 + 0.5) * 255;
    nor.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  nctx.putImageData(nor, 0, 0);
  const [map, normalMap] = canvases.map((c, i) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.colorSpace = i === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  });
  return { map, normalMap };
}

/** Handgeglätteter Kalkputz: weiche Kellenzüge, feine Haarrisse, etwas Stroh. */
function plasterTextures() {
  return bakeTextures(1024, 3.4, (u, v, o) => {
    const wx = u + (tileNoise(u, v, 5, 5, 11) - 0.5) * 0.12, wy = v + (tileNoise(u, v, 5, 5, 12) - 0.5) * 0.12;
    const trowel = tileNoise(wx, wy, 9, 22, 13), big = tileNoise(u, v, 4, 4, 14), fine = tileNoise(u, v, 180, 180, 15);
    const cr = Math.abs(tileNoise(wx, wy, 7, 7, 16) - 0.5) + (tileNoise(u, v, 60, 60, 17) - 0.5) * 0.012;
    const crack = (1 - smoothstep(cr, 0.0015, 0.006)) * smoothstep(tileNoise(u, v, 6, 6, 18), 0.55, 0.7);
    const straw = smoothstep(tileNoise(wx * 1 + wy, wy, 200, 26, 19), 0.93, 0.98) * 0.5;
    const k = 0.86 + trowel * 0.09 + big * 0.05 + fine * 0.045 - crack * 0.07 - straw * 0.05;
    o.r = 250 * k; o.g = 246 * k * (1 - big * 0.012); o.b = 238 * k * (1 - big * 0.035);
    o.h = trowel * 0.75 + fine * 0.13 - crack * 0.25 - straw * 0.1;
    o.rough = 0.9 + fine * 0.08;
  });
}

/** Lehmziegel im Läuferverband, für Stellen mit abgefallenem Putz. */
function mudbrickTextures() {
  return bakeTextures(512, 5, (u, v, o) => {
    const wob = (tileNoise(u, v, 24, 24, 3) - 0.5) * 0.22;
    const rf = v * 8 + wob, row = ((Math.floor(rf) % 8) + 8) % 8, cf = u * 4 + (row & 1) * 0.5 + wob * 0.4, col = ((Math.floor(cf) % 4) + 4) % 4;
    const fx = cf - Math.floor(cf), fy = rf - Math.floor(rf);
    const edge = Math.min(Math.min(fx, 1 - fx) * 2.2, Math.min(fy, 1 - fy)) + (tileNoise(u, v, 60, 60, 9) - 0.5) * 0.08;
    const face = smoothstep(edge, 0.05, 0.16), t = lattice(col, row, 21), g = tileNoise(u, v, 120, 120, 5) - 0.5;
    const straw = smoothstep(tileNoise(u + v * 0.3, v, 90, 14, 7), 0.88, 0.96);
    const k = (0.86 + t * 0.22 + g * 0.24 + straw * 0.12) * lerp(0.74, 1, face);
    o.r = 206 * k; o.g = 156 * k; o.b = 108 * k;
    o.h = face * 0.8 + g * 0.2 + straw * 0.12;
    o.rough = 0.96;
  });
}

const css = (hex: number) => `#${hex.toString(16).padStart(6, '0')}`;

/** Laufendes Spiralband (4 Spiralen je Kachel, 2:0,5 m). */
function spiralTextures() {
  return paintTextures(1024, 256, 1.2, (c) => {
    c.fillStyle = css(BLUE); c.fillRect(0, 0, 1024, 256);
    for (const y of [0, 236]) {
      c.fillStyle = css(RED); c.fillRect(0, y, 1024, 20);
      c.fillStyle = css(CREAM); c.fillRect(0, y ? 226 : 20, 1024, 10);
    }
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [color, width] of [[css(CREAM), 21], [css(BLACK), 4]] as const) {
      c.strokeStyle = color; c.lineWidth = width;
      for (let i = -1; i < 5; i++) {
        const cx = i * 256 + 128;
        c.beginPath();
        for (let k = 0; k <= 90; k++) {
          const t = k / 90, a = Math.PI * 0.5 - t * TAU * 1.9, r = 80 - 66 * t;
          const x = cx + Math.cos(a) * r, y = 128 + Math.sin(a) * r;
          if (k) c.lineTo(x, y); else { c.moveTo(cx - 256 + 80, 128); c.bezierCurveTo(cx - 180, 40 + 150, cx - 90, 214, x, y); }
        }
        c.stroke();
      }
    }
    for (let i = 0; i < 4; i++) {
      c.fillStyle = css(OCHRE); c.beginPath(); c.arc(i * 256 + 128, 128, 15, 0, TAU); c.fill();
      c.fillStyle = css(OCHRE); c.beginPath(); c.arc(i * 256, 62, 11, 0, TAU); c.fill();
      if (i === 0) { c.beginPath(); c.arc(1024, 62, 11, 0, TAU); c.fill(); }
    }
  });
}

/** Fresko: Lilien und Schwalben auf rotem Grund über Felsen (minoischer „Frühling“). */
function frescoTextures() {
  return paintTextures(512, 640, 1.0, (c) => {
    c.fillStyle = '#e9c98e'; c.fillRect(0, 0, 512, 640);
    c.fillStyle = css(RED); c.fillRect(34, 34, 444, 572);
    c.strokeStyle = css(BLUE); c.lineWidth = 12; c.strokeRect(18, 18, 476, 604);
    // Felsen
    const rock = (color: string, y: number, amp: number, ph: number) => {
      c.fillStyle = color; c.beginPath(); c.moveTo(34, 606);
      for (let x = 34; x <= 478; x += 6) c.lineTo(x, y - amp * Math.abs(Math.sin(x * 0.014 + ph)) - amp * 0.35 * Math.sin(x * 0.05 + ph));
      c.lineTo(478, 606); c.closePath(); c.fill();
      c.strokeStyle = css(BLACK); c.lineWidth = 4; c.stroke();
    };
    rock(css(BLUE), 540, 80, 0.4); rock(css(OCHRE), 572, 60, 2.0); rock('#6f9c86', 598, 40, 3.4);
    // Lilien
    const lily = (x: number, y: number, h: number, lean: number) => {
      c.strokeStyle = '#d9c26a'; c.lineWidth = 7; c.lineCap = 'round';
      const tx = x + lean, ty = y - h;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * 0.6, tx, ty); c.stroke();
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
        const by = y - h * (0.12 + k * 0.16);
        c.lineWidth = 8; c.beginPath(); c.moveTo(x + lean * 0.1, by); c.quadraticCurveTo(x + s * 26, by - 34, x + s * 46, by - 22 + k * 6); c.stroke();
      }
      c.fillStyle = css(CREAM); c.strokeStyle = css(CREAM);
      for (const s of [-1, 1]) {
        c.lineWidth = 15; c.beginPath(); c.moveTo(tx, ty); c.bezierCurveTo(tx + s * 8, ty - 44, tx + s * 46, ty - 52, tx + s * 46, ty - 20); c.stroke();
      }
      c.beginPath(); c.moveTo(tx - 13, ty); c.quadraticCurveTo(tx - 16, ty - 44, tx, ty - 74); c.quadraticCurveTo(tx + 16, ty - 44, tx + 13, ty); c.fill();
      c.fillStyle = css(OCHRE);
      for (const s of [-1, 0, 1]) { c.beginPath(); c.arc(tx + s * 15, ty - 80 + Math.abs(s) * 12, 5, 0, TAU); c.fill(); }
    };
    lily(128, 500, 200, -14); lily(256, 520, 290, 6); lily(384, 505, 210, 16);
    // Schwalben
    const swallow = (x: number, y: number, s: number, dir: number) => {
      c.save(); c.translate(x, y); c.scale(dir * s, s); c.rotate(-0.25);
      c.fillStyle = css(BLACK); c.beginPath(); c.moveTo(34, 0); c.quadraticCurveTo(10, -14, -16, -2); c.lineTo(-62, -20); c.lineTo(-26, 3); c.lineTo(-60, 20); c.lineTo(-10, 12); c.quadraticCurveTo(18, 14, 34, 0); c.fill();
      c.beginPath(); c.moveTo(12, -4); c.quadraticCurveTo(-6, -46, -34, -58); c.quadraticCurveTo(-14, -28, -8, 0); c.fill();
      c.beginPath(); c.moveTo(8, 6); c.quadraticCurveTo(2, 38, -18, 56); c.quadraticCurveTo(-10, 26, -8, 6); c.fill();
      c.fillStyle = css(CREAM); c.beginPath(); c.ellipse(8, 6, 14, 4, 0, 0, TAU); c.fill();
      c.restore();
    };
    swallow(140, 130, 1.15, 1); swallow(380, 180, 1.0, -1);
  });
}

/** Keilschrift: waagerechte Zeilen mit eingedrückten Keilen (heller Grund, Farbe aus den Vertex-Farben). */
function cuneiformTextures() {
  return paintTextures(512, 512, 3.2, (c) => {
    c.fillStyle = '#f2ece2'; c.fillRect(0, 0, 512, 512);
    const rows = 16, rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      c.fillStyle = 'rgba(120,96,74,0.55)'; c.fillRect(0, r * rh, 512, 2);
      let x = 4;
      for (let i = 0; x < 500; i++) {
        const s = r * 41 + i, kind = Math.floor(hash01(s) * 4), y = r * rh + 6, h = rh - 11;
        c.fillStyle = '#8a6d55';
        const wedge = (px: number, py: number, len: number, a: number) => {
          c.save(); c.translate(px, py); c.rotate(a);
          c.beginPath(); c.moveTo(-4.6, 0); c.lineTo(4.6, 0); c.lineTo(1.1, 7); c.lineTo(0.7, len); c.lineTo(-0.7, len); c.lineTo(-1.1, 7); c.closePath(); c.fill();
          c.restore();
        };
        if (kind === 0) { wedge(x + 5, y, h, 0); wedge(x + 14, y, h, 0); x += 23; }
        else if (kind === 1) { for (let k = 0; k < 3; k++) wedge(x + 2, y + 3 + k * 7, 17, -Math.PI / 2); x += 25; }
        else if (kind === 2) { wedge(x + 5, y + 2, h * 0.7, -0.7); wedge(x + 16, y, h, 0); x += 24; }
        else { wedge(x + 2, y + h / 2, 20, -Math.PI / 2); wedge(x + 13, y, h, 0); x += 26; }
        if (hash01(s + 7) > 0.8) x += 9;
      }
    }
  });
}

type OwnMaterial = 'plaster' | 'mudbrick' | 'stone' | 'spiral' | 'fresco' | 'tablet' | 'bronze';
export type BronzeMaterials = Record<OwnMaterial | 'wood' | 'cloth' | 'soil' | 'plant' | 'glow', THREE.Material> & { shared: PartMaterials };
const materialCache = new WeakMap<BauKit, BronzeMaterials>();

/** Material-Satz der Bronzezeit; mit `far` trägt ein Material fast alles (weniger Zeichenaufrufe von weitem). */
export function bronzeMaterials(kit: BauKit, far = false): BronzeMaterials {
  if (far) {
    const near = bronzeMaterials(kit), { wood } = near;
    return { ...near, plaster: wood, stone: wood, tablet: wood, cloth: wood, bronze: wood, plant: wood };
  }
  const hit = materialCache.get(kit);
  if (hit) return hit;
  const std = (tex: Partial<TexSet> | null, normal: number, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({
      ...(tex ?? {}), normalScale: new THREE.Vector2(normal, normal),
      vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.7, ...o,
    });
  const shared = partMaterials(kit);
  const mats: BronzeMaterials = {
    shared, wood: shared.wood, cloth: shared.cloth, soil: shared.soil, plant: shared.plant, glow: shared.glass,
    plaster: std(plasterTextures(), 0.7),
    mudbrick: std(mudbrickTextures(), 1.2, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    stone: std(limestoneTextures(), 0.8),
    spiral: std(spiralTextures(), 0.5, { roughness: 0.85 }),
    fresco: std(frescoTextures(), 0.5, { roughness: 0.85 }),
    tablet: std(cuneiformTextures(), 0.9, { roughness: 0.9 }),
    bronze: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.55, envMapIntensity: 0.9 }),
  };
  materialCache.set(kit, mats);
  return mats;
}

/** Grasbüschel; in der Fern-Fassung nur jedes zweite. */
export function tuft(b: PartBin, m: BronzeMaterials, x: number, z: number, size: number, seed: number, flower?: number) {
  if (!b.far || hash01(seed + 0.3) > 0.5) grassTuft(b, m.shared, x, z, size, seed, b.far ? undefined : flower);
}

export const FULL = new THREE.Color(0xffffff);

// ── Wände ───────────────────────────────────────────

export interface Hole { x: number; y: number; w: number; h: number; depth?: number }

/** Verputzte Wand in der XY-Ebene (Außenseite +Z, Ursprung unten Mitte) mit echten Öffnungen samt Laibung. */
export function plasterWall(b: PartBin, m: BronzeMaterials, w: number, h: number, holes: Hole[], seed: number, color = PLASTER) {
  const R = 0.1, flat = w / 2 - R;
  if (b.far) holes = holes.filter((o) => o.depth);
  const mid = withEdges(range(-flat, flat, Math.max(2, Math.round(w / (b.far ? 2 : 0.45)))), holes.flatMap((o) => [o.x - o.w / 2, o.x + o.w / 2]));
  const xs = [-w / 2, -w / 2 + R / 2, ...mid, w / 2 - R / 2, w / 2];
  // Hausecken sind mit der Hand gerundet: jede Wand übernimmt die halbe Rundung
  const bend = (x: number, y: number) => {
    const over = Math.abs(x) - flat, a = (Math.max(0, over) / R) * (Math.PI / 4);
    return over <= 0 ? v3(x, y, 0) : v3(Math.sign(x) * (flat + R * Math.sin(a)), y, R * (Math.cos(a) - 1));
  };
  const ys = withEdges(range(0, h, Math.max(3, Math.round(h / (b.far ? 1.7 : 0.45)))), holes.flatMap((o) => [o.y, o.y + o.h]));
  const base = new THREE.Color(color), warm = new THREE.Color(0xe8c795);
  b.grid(m.plaster, xs, ys, (x, y) => {
    const stain = soft(x * 0.9 + seed * 7 + 20, y * 1.1 + 5, 71), run = soft(x * 3.2 + seed * 5 + 30, y * 0.35, 72);
    const low = 1 - smoothstep(y, 0.1, 1.5), high = smoothstep(y, h - 1.3, h - 0.2);
    const c = base.clone().lerp(warm, clamp(low * (0.35 + stain * 0.5) + high * run * 0.55 + (stain - 0.6) * 0.4, 0, 0.8));
    return { p: bend(x, y), uv: [(x + seed * 0.37) / 2.4, y / 2.4], c, s: 0.93 + stain * 0.12 - high * 0.10 };
  }, { skip: (x, y) => holes.some((o) => Math.abs(x - o.x) < o.w / 2 && y > o.y && y < o.y + o.h) });
  for (const o of holes) {
    const D = o.depth ?? 0.34, a = o.x - o.w / 2, c = o.x + o.w / 2, y0 = o.y, y1 = o.y + o.h, col = base.clone().multiplyScalar(0.94);
    b.quad(m.plaster, v3(a, y0, 0), v3(a, y0, -D), v3(a, y1, -D), v3(a, y1, 0), col, 2.4, [0, 0], [0.85, 0.75]);
    b.quad(m.plaster, v3(c, y0, -D), v3(c, y0, 0), v3(c, y1, 0), v3(c, y1, -D), col, 2.4, [0, 0], [0.85, 0.75]);
    b.quad(m.plaster, v3(a, y1, 0), v3(a, y1, -D), v3(c, y1, -D), v3(c, y1, 0), col, 2.4, [0, 0], [0.6, 0.6]);
    b.quad(m.plaster, v3(a, y0, -D), v3(a, y0, 0), v3(c, y0, 0), v3(c, y0, -D), col, 2.4);
  }
}

/** Ausgefranste Stelle, an der der Putz abgefallen ist und Lehmziegel zu sehen sind. */
export function barePatch(b: PartBin, m: BronzeMaterials, x: number, y: number, rx: number, ry: number, seed: number) {
  b.grid(m.mudbrick, range(0, TAU, b.far ? 12 : 28), b.far ? [0.02, 0.93, 1] : [0.02, 0.5, 0.8, 0.93, 1], (a, t) => {
    const r = t * (1 + (soft(Math.cos(a) * 1.6 + seed * 3 + 9, Math.sin(a) * 1.6 + 9, 91) - 0.5) * 0.9);
    const px = x + Math.cos(a) * r * rx, py = y + Math.sin(a) * r * ry;
    return { p: v3(px, py, 0.006), uv: [px / 1.5, py / 1.25], c: FULL, s: t > 0.9 ? 0.72 : 1, a: t > 0.99 ? 0 : 1 };
  }, { closed: true, flip: true });
}

/** Übliche Höhe des Quadersockels unter einem Haus. */
export const PLINTH = 0.5;
export type Side = 'front' | 'back' | 'left' | 'right';
export interface Body { x0: number; x1: number; z0: number; z1: number; top: number }

/** Führt `fn` für eine Hausseite aus; Ursprung unten Mitte der Wand, +Z nach außen, `w` = Wandbreite. */
export function onSide(b: PartBin, o: Body, side: Side, fn: (w: number) => void, y = PLINTH) {
  const cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2;
  const [pos, ry, w] = side === 'front' ? [v3(cx, y, o.z1), 0, o.x1 - o.x0] as const
    : side === 'back' ? [v3(cx, y, o.z0), Math.PI, o.x1 - o.x0] as const
      : side === 'left' ? [v3(o.x0, y, cz), -Math.PI / 2, o.z1 - o.z0] as const
        : [v3(o.x1, y, cz), Math.PI / 2, o.z1 - o.z0] as const;
  b.within(frame(pos, ry), () => fn(w));
}

/** Reihe großer Kalksteinquader am Mauerfuß (unregelmäßige Breiten, gefaste Kanten). */
export function orthostats(b: PartBin, m: BronzeMaterials, w: number, h: number, seed: number, gaps: Array<[number, number]> = []) {
  let x = -w / 2 - 0.05, i = 0;
  const end = w / 2 + 0.05;
  while (x < end - 0.02) {
    let bw = (b.far ? 1.7 : 0.52) + hash01(seed + i) * 0.5;
    if (end - (x + bw) < 0.35) bw = end - x;
    const gap = gaps.find(([a, c]) => x + bw > a && x < c);
    if (gap && x < gap[0] - 0.12) bw = gap[0] - x;
    else if (gap) { x = gap[1]; i++; continue; }
    b.block(m.stone, x + bw / 2, h / 2, -0.03 + hash01(seed + i + 3) * 0.014, bw - 0.014, h - 0.01, 0.2, pick(STONE_TONES, seed + i * 3), 'x', 0.09);
    x += bw; i++;
  }
}

/** Runde Balkenköpfe der Dachdecke, die aus der Wand ragen. */
export function beamEnds(b: PartBin, m: BronzeMaterials, w: number, y: number, seed: number, len = 0.24, step = 0.44) {
  const n = Math.max(2, Math.round((w - 0.3) / (b.far ? step * 2.5 : step)));
  for (let i = 0; i < n; i++) {
    const x = lerp(-w / 2 + 0.2, w / 2 - 0.2, i / (n - 1)) + (hash01(seed + i) - 0.5) * 0.03, d = 0.15 + hash01(seed + i + 9) * 0.02;
    b.beam(m.wood, v3(x, y, -0.05), v3(x, y - 0.01, len + (hash01(seed + i + 5) - 0.5) * 0.06), d, d, shade(WOOD, seed + i, 0.14), { bevel: 0.29 });
  }
}

/** Brüstung mit rundlicher Lehmkappe; Innenseite sichtbar vom Dach aus. */
export function parapet(b: PartBin, m: BronzeMaterials, o: Body, h: number, seed: number, sides: Side[] = ['front', 'back', 'left', 'right']) {
  const T = 0.24, col = shade(PLASTER, seed, 0.03);
  for (const s of sides) onSide(b, o, s, (w) => {
    b.quad(m.plaster, v3(w / 2, 0, -T), v3(-w / 2, 0, -T), v3(-w / 2, h, -T), v3(w / 2, h, -T), col, 2.4, [seed, 0], [0.72, 1]);
    const n = Math.max(b.far ? 1 : 3, Math.round(w / (b.far ? 2.2 : 0.42)));
    for (let i = 0; i < n; i++) {
      const bw = w / n;
      b.block(m.stone, -w / 2 + (i + 0.5) * bw, h + 0.035, -T / 2, bw - 0.008, 0.1, T + 0.1, pick([0xe2b98a, 0xd9a878, 0xe9c79c, 0xd2996a], seed + i * 5 + s.length), 'x', 0.24);
    }
  }, o.top);
}

/** Gestampftes Lehmdach mit Strohtönen, dunkler am Rand. */
export function clayRoof(b: PartBin, m: BronzeMaterials, o: Body, y: number, seed: number) {
  const c0 = new THREE.Color(CLAY_ROOF), c1 = new THREE.Color(0xf0dcb4);
  b.grid(m.plaster, range(o.x0, o.x1, Math.round((o.x1 - o.x0) / (b.far ? 1 : 0.35))), range(-o.z1, -o.z0, Math.round((o.z1 - o.z0) / (b.far ? 1 : 0.35))), (x, nz) => {
    const n = soft(x * 1.2 + 20 + seed, nz * 1.2 + 20, 95), e = Math.min(x - o.x0, o.x1 - x, nz + o.z1, -o.z0 - nz);
    return { p: v3(x, y + (n - 0.5) * 0.03, -nz), uv: [x / 1.8, nz / 1.8], c: c0.clone().lerp(c1, n), s: 0.74 + 0.26 * smoothstep(e, 0.2, 0.7) };
  });
}

/** Rechteckiges Fenster: Holzrahmen, breiter Sturz, Sohlbank und Gitter vor dem dunklen Innenraum. */
export function latticeWindow(b: PartBin, m: BronzeMaterials, o: Hole, seed: number, color = RED, shutter = 0) {
  if (b.far) { // flache Felder: Rahmen, dunkle Öffnung, Gitterkreuz
    b.within(frame(v3(o.x, o.y, 0)), () => {
      const { w, h } = o, q = (mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z: number, c: THREE.Color) => b.quad(mat, v3(x0, y0, z), v3(x1, y0, z), v3(x1, y1, z), v3(x0, y1, z), c), light = shade(WOOD_LIGHT, seed);
      q(m.wood, -w / 2, w / 2, 0, h, 0.012, shade(color, seed, 0.05));
      q(m.glow, -w / 2 + 0.08, w / 2 - 0.08, 0.08, h - 0.08, 0.02, FULL);
      q(m.wood, -0.03, 0.03, 0.08, h - 0.08, 0.03, light); q(m.wood, -w / 2 + 0.08, w / 2 - 0.08, h / 2 - 0.03, h / 2 + 0.03, 0.03, light);
      b.block(m.wood, 0, h + 0.075, -0.02, w + 0.44, 0.17, 0.2, shade(WOOD_DARK, seed), 'x');
    });
    return;
  }
  b.within(frame(v3(o.x, o.y, 0)), () => {
    const D = o.depth ?? 0.34, { w, h } = o, wood = shade(color, seed, 0.05), z = -0.12;
    b.quad(m.glow, v3(-w / 2, 0, -D), v3(w / 2, 0, -D), v3(w / 2, h, -D), v3(-w / 2, h, -D), FULL);
    b.block(m.wood, 0, h + 0.075, -0.02, w + 0.44, 0.17, 0.2, shade(WOOD_DARK, seed), 'x', 0.1);
    b.block(m.stone, 0, -0.044, 0.0, w + 0.26, 0.1, 0.3, pick(STONE_TONES, seed), 'x', 0.12);
    for (const s of [-1, 1]) b.block(m.wood, s * (w / 2 - 0.035), h / 2, z, 0.07, h, 0.1, wood);
    b.block(m.wood, 0, h - 0.035, z, w, 0.07, 0.1, wood, 'x');
    b.block(m.wood, 0, 0.035, z, w, 0.07, 0.1, wood, 'x');
    const nx = Math.max(2, Math.round(w / 0.15)), ny = Math.max(2, Math.round(h / 0.17));
    for (let i = 1; i < nx; i++) b.block(m.wood, -w / 2 + (i / nx) * w, h / 2, z - 0.012, 0.03, h - 0.1, 0.03, shade(WOOD_LIGHT, seed + i), 'y', 0);
    for (let i = 1; i < ny; i++) b.block(m.wood, 0, (i / ny) * h, z + 0.012, w - 0.1, 0.03, 0.03, shade(WOOD_LIGHT, seed + i + 20), 'x', 0);
    if (shutter) b.within(frame(v3(shutter * (w / 2 + 0.02), 0, 0.03), -shutter * 0.22), () => {
      const n = 4, sw = w * 0.92;
      for (let i = 0; i < n; i++) b.block(m.wood, shutter * ((i + 0.5) / n) * sw, h / 2, 0.02, sw / n - 0.008, h - 0.02, 0.035, shade(BLUE, seed + i, 0.12), 'y', 0.1);
      for (const y of [0.2, h - 0.2]) b.block(m.wood, shutter * sw / 2, y, 0.05, sw - 0.04, 0.09, 0.03, shade(BLUE, seed + y, 0.1), 'x', 0.1);
    });
  });
}

// ── Tafeln, Rollen, Gefäße ──────────────────────────

/** Tontafel mit leicht gewölbter Schriftseite; Ursprung Mitte unten, Schrift nach +Z. */
export function tablet(b: PartBin, m: BronzeMaterials, w: number, h: number, t: number, seed: number, back = false) {
  const c = pick(TABLET_TONES, seed), us = b.far ? [0, 1] : [0, 0.12, 0.88, 1], u0 = hash01(seed + 1), v0 = Math.floor(hash01(seed + 2) * 16) / 16, k = 1 / 0.62;
  const at = (q: number, r: number, s: number) => {
    const ex = Math.min(q, 1 - q) < 0.05, ey = Math.min(r, 1 - r) < 0.05;
    return v3((q - 0.5) * w * (ey ? 0.93 : 1), r * h, s * (t / 2) * (ex || ey ? 0.55 : 1));
  };
  b.grid(m.tablet, us, us, (q, r) => ({ p: at(q, r, 1), uv: [u0 + q * w * k, v0 + r * h * k], c }));
  if (back) b.grid(m.tablet, us, us, (q, r) => ({ p: at(q, r, -1), uv: [u0 + q * w * k, v0 + r * h * k], c }), { flip: true });
  if (b.far) return;
  const loop: Array<[number, number]> = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (let i = 0; i < 4; i++) {
    const [p, q] = [loop[i], loop[(i + 1) % 4]];
    b.quad(m.stone, at(p[0], p[1], -1), at(q[0], q[1], -1), at(q[0], q[1], 1), at(p[0], p[1], 1), c, 0.6, [seed, 0], [0.75, 0.95]);
  }
}

/** Schriftrolle (Leder/Papyrus) entlang +Z mit Bändchen. */
export function scroll(b: PartBin, m: BronzeMaterials, x: number, y: number, z: number, r: number, len: number, seed: number) {
  const c = pick([0xf0dfb8, 0xe6cf9f, 0xf6ead0, 0xd9bd8a], seed);
  b.within(frame(v3(x, y, z), 0, Math.PI / 2), () => {
    b.lathe(m.cloth, [[0.001, len], [r * 0.45, len], [r * 0.5, len - 0.015], [r * 0.95, len], [r, len - 0.01], [r, 0]], 9, (_a, k) => (k === 2 ? c.clone().multiplyScalar(0.5) : c), 0.5);
    b.lathe(m.cloth, [[r + 0.004, len * 0.72], [r + 0.004, len * 0.6]], 9, () => new THREE.Color(hash01(seed + 3) > 0.5 ? RED : BLUE), 0.5);
  });
}

/** Offenes Holzregal, Rückseite an z = 0, mit Tontafeln, Rollen und Körben gefüllt. */
export function shelf(b: PartBin, m: BronzeMaterials, w: number, h: number, d: number, rows: number, seed: number) {
  const T = 0.05;
  b.quad(m.wood, v3(-w / 2, 0, 0.01), v3(w / 2, 0, 0.01), v3(w / 2, h, 0.01), v3(-w / 2, h, 0.01), shade(WOOD_DARK, seed).multiplyScalar(0.8), 0.9);
  for (const s of [-1, 1]) b.block(m.wood, s * (w / 2 - 0.035), h / 2, d / 2, 0.07, h, d, shade(WOOD, seed + s, 0.08), 'y', 0.06);
  b.block(m.wood, 0, h + 0.03, d / 2, w + 0.1, 0.08, d + 0.06, shade(WOOD_DARK, seed + 4), 'x', 0.1);
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh + T / 2 + 0.02;
    b.block(m.wood, 0, y, d / 2, w - 0.12, T, d - 0.02, shade(WOOD_LIGHT, seed + r * 3, 0.1), 'x', 0.08);
    const floor = y + T / 2, room = rh - T - 0.03, kind = Math.floor(hash01(seed + r * 7.7) * 10);
    if (b.far) { // je Fach nur ein paar Blöcke in den Tafelfarben
      for (let k = 0; k < 3; k++) b.block(m.stone, lerp(-w / 2, w / 2, (k + 0.5) / 3), floor + room * 0.36, d / 2, (w - 0.2) / 3 - 0.03, room * (0.6 + hash01(seed + r * 5 + k) * 0.25), d * 0.7, pick(TABLET_TONES, seed + r * 5 + k));
      continue;
    }
    let x = -w / 2 + 0.11, i = 0;
    const end = w / 2 - 0.1;
    while (x < end - 0.05) {
      const s = seed + r * 61 + i * 7, q = hash01(s);
      if ((kind >= 9 && q > 0.3) || q > 0.94) { // Rollen gestapelt
        const rr = Math.min(0.05, room / 5);
        const n = Math.max(1, Math.min(4, Math.floor((end - x) / (rr * 2.05))));
        for (let row = 0; row < Math.min(3, n); row++) for (let k = 0; k < n - row; k++) scroll(b, m, x + rr + (k + row * 0.5) * rr * 2.04, floor + rr + row * rr * 1.76, 0.05, rr, d - 0.1 + hash01(s + k + row * 5) * 0.05, s + k * 3 + row);
        x += n * rr * 2.05 + 0.03;
      } else if (q > 0.72 && end - x > 0.24) { // Tafel zeigt die Schriftseite
        const tw = Math.min(end - x, 0.2 + hash01(s + 1) * 0.07), th = Math.min(room, tw * 1.25);
        b.within(frame(v3(x + tw / 2, floor, d - 0.13), 0, -0.16), () => tablet(b, m, tw, th, 0.045, s));
        x += tw + 0.02;
      } else { // Tafeln hochkant nebeneinander
        const tw = 0.034 + hash01(s + 2) * 0.022, th = room * (0.62 + hash01(s + 3) * 0.32), lean = (hash01(s + 4) - 0.35) * 0.16;
        b.within(frame(v3(x + tw / 2, floor, d / 2 - 0.02 + hash01(s + 5) * 0.04), 0, 0, lean), () => b.block(m.stone, 0, th / 2, 0, tw, th, d * 0.72, pick(TABLET_TONES, s), 'y', 0.2));
        x += tw + 0.007 + Math.abs(lean) * 0.05;
      }
      i++;
    }
  }
}

/** Bemaltes Tongefäß; Profil in Anteilen der Höhe. */
export function jar(b: PartBin, m: BronzeMaterials, at: V, h: number, seed: number, o: { band?: number; belly?: number; handles?: boolean; tone?: number } = {}) {
  const B = (o.belly ?? 0.36) * h, clay = shade(o.tone ?? 0xd08a58, seed, 0.08), band = new THREE.Color(o.band ?? BLACK), cream = new THREE.Color(0xeed6ac);
  const curve: Array<[number, number]> = [[0, 0], [0.42, 0], [0.5, 0.05], [0.72, 0.22], [0.8, 0.28], [0.95, 0.44], [1, 0.55], [0.99, 0.63], [0.93, 0.72], [0.74, 0.84], [0.5, 0.91], [0.44, 0.94], [0.56, 0.98], [0.56, 1], [0.42, 1], [0.36, 0.9]];
  const rAt = (y: number) => { const i = clamp(curve.findIndex(([, q]) => q >= y), 1, 13); return lerp(curve[i - 1][0], curve[i][0], (y - curve[i - 1][1]) / Math.max(1e-6, curve[i][1] - curve[i - 1][1])); };
  b.within(frame(at, seed), () => {
    const prof = b.far ? [0, 3, 6, 9, 11, 13, 15].map((i) => curve[i]) : curve;
    b.lathe(m.stone, prof.map(([r, y]) => [r * B + 0.001, y * h] as [number, number]), b.far ? 15 : 18, (_a, k) => (k >= prof.length - 2 ? clay.clone().multiplyScalar(0.35) : clay), 0.8);
    const ring = (y0: number, y1: number, c: THREE.Color, mat = m.stone, rep = 0) => b.grid(mat, range(0, TAU, b.far ? 7 : 20), range(0, 1, b.far ? 1 : 3), (a, t) => {
      const y = lerp(y0, y1, t);
      return { p: pol(a, rAt(y) * B + 0.004, y * h), uv: rep ? [(a / TAU) * rep, t] : [a * B, y * h], c };
    }, { closed: true });
    if (!b.far) { ring(0.2, 0.25, band); ring(0.3, 0.33, cream); ring(0.8, 0.84, band); ring(0.74, 0.76, cream); }
    ring(0.42, 0.68, FULL, m.spiral, 2);
    if (o.handles !== false && !b.far) for (const s of [-1, 1]) {
      const pts = [v3(s * 0.5 * B, h * 0.93, 0), v3(s * 0.95 * B, h * 0.95, 0), v3(s * 1.08 * B, h * 0.86, 0), v3(s * 0.94 * B, h * 0.72, 0)];
      for (let i = 0; i < 3; i++) b.beam(m.stone, pts[i], pts[i + 1], 0.055 * h, 0.04 * h, clay, { bevel: 0.25, up: v3(0, 0, 1) });
    }
  });
}

/** Geflochtener Korb, gefüllt mit Tafeln. */
export function basket(b: PartBin, m: BronzeMaterials, at: V, r: number, h: number, seed: number) {
  b.within(frame(at, seed), () => {
    const n = b.far ? 2 : 9;
    b.lathe(m.cloth, Array.from({ length: n + 1 }, (_, i) => [r * (0.78 + 0.22 * (i / n)) + (i % 2) * 0.012, (i / n) * h] as [number, number]), 20, (a, k) => shade((Math.round((a / TAU) * 20) + k) % 2 ? 0xd8b070 : 0xb98a4c, k, 0.06), 0.35);
    b.lathe(m.cloth, [[r * 1.04, h], [r * 1.07, h + 0.02], [r * 0.98, h + 0.035], [r * 0.9, h], [r * 0.82, h * 0.3]], 20, (_a, k) => shade(0xa87840, k, 0.05).multiplyScalar(k > 3 ? 0.4 : 1), 0.35);
    b.grid(m.cloth, range(0, TAU, 10), [0, 1], (a, t) => ({ p: pol(a, t * r * 0.9, h * 0.55), uv: [a, t], c: new THREE.Color(0x6a4c2c) }), { flip: true });
    for (let i = 0; i < 7; i++) b.within(frame(v3((i - 3) * r * 0.22, h * 0.5, (hash01(seed + i) - 0.5) * 0.08), Math.PI / 2 + (hash01(seed + i + 4) - 0.5) * 0.3, (hash01(seed + i + 2) - 0.5) * 0.35), () => tablet(b, m, r * (1.0 + hash01(seed + i) * 0.25), h * 0.5 + 0.1 + hash01(seed + i + 1) * 0.09, 0.045, seed * 10 + i, true));
  });
}

// ── Säulen, Gebälk, Dachschmuck ─────────────────────

/** Minoische Säule: roter Holzschaft, nach oben dicker, schwarzes Wulstkapitell mit blauer Platte. */
export function column(b: PartBin, m: BronzeMaterials, x: number, z: number, y0: number, y1: number, k = 1, seed = 1) {
  b.within(frame(v3(x, y0, z)), () => {
    const H = y1 - y0, r0 = 0.17 * k, r1 = 0.235 * k, red = new THREE.Color(RED).multiplyScalar(1.08), black = new THREE.Color(BLACK), och = new THREE.Color(OCHRE), blue = new THREE.Color(BLUE);
    if (b.far) b.block(m.stone, 0, 0.065, 0, 0.72 * k, 0.13, 0.72 * k, shade(LIMESTONE, seed, 0.04));
    else b.lathe(m.stone, [[0.36 * k, 0], [0.38 * k, 0.03], [0.38 * k, 0.1], [0.35 * k, 0.13], [0.1, 0.135]], 20, (a) => shade(LIMESTONE, Math.floor(a * 3) + seed, 0.04));
    const s0 = 0.13, s1 = H - 0.4 * k, prof: Array<[number, number]> = [], tint: THREE.Color[] = [];
    const add = (r: number, y: number, c: THREE.Color) => { prof.push([r, y]); tint.push(c); };
    if (b.far) add(r0, s0, red);
    else { add(r0, s0, black); add(r0 + 0.002, s0 + 0.14, black); add(r0 + 0.003, s0 + 0.141, red); }
    if (!b.far) for (let i = 1; i < 4; i++) add(lerp(r0, r1, i / 4), lerp(s0 + 0.14, s1 - 0.12, i / 4), red);
    add(r1, b.far ? s1 : s1 - 0.12, red);
    if (!b.far) { add(r1 + 0.002, s1 - 0.119, blue); add(r1 + 0.002, s1 - 0.03, blue); add(r1 + 0.03, s1 - 0.028, och); add(r1 + 0.03, s1, och); }
    const cap = b.far ? 2 : 6;
    for (let i = 0; i <= cap; i++) { const a = -Math.PI * 0.42 + (i / cap) * Math.PI * 0.86; add((0.245 + 0.125 * Math.cos(a)) * k, s1 + (0.125 + 0.13 * Math.sin(a)) * k, black); }
    b.lathe(m.plaster, prof, b.far ? 18 : 22, (_a, i) => tint[i], 1.6);
    b.block(m.wood, 0, H - 0.075 * k, 0, 0.72 * k, 0.15 * k, 0.72 * k, new THREE.Color(BLUE), 'y', 0.05);
    if (!b.far) b.block(m.wood, 0, H - 0.012, 0, 0.76 * k, 0.03, 0.76 * k, och, 'y', 0.03);
  });
}

/** Bemaltes Band aus Architrav, runden Balkenscheiben, Spiralfries und Deckplatte; Ursprung Mitte unten, +Z nach außen. */
export function entablature(b: PartBin, m: BronzeMaterials, w: number, seed: number, discs = true) {
  let y = 0;
  if (discs) {
    b.block(m.wood, 0, 0.09, 0, w, 0.18, 0.1, shade(OCHRE, seed, 0.04), 'x', 0.05);
    b.block(m.plaster, 0, 0.29, -0.02, w, 0.22, 0.08, new THREE.Color(CREAM), 'x', 0);
    const n = Math.round(w / (b.far ? 0.8 : 0.27));
    for (let i = 0; i < n; i++) b.within(frame(v3(-w / 2 + ((i + 0.5) / n) * w, 0.29, 0.02), 0, Math.PI / 2), () => {
      const c = [RED, BLUE][i % 2];
      if (b.far) b.lathe(m.wood, [[0.092, 0], [0.09, 0.05], [0.001, 0.055]], 16, () => new THREE.Color(c));
      else b.lathe(m.wood, [[0.092, 0], [0.092, 0.05], [0.078, 0.065], [0.045, 0.066], [0.044, 0.068], [0.001, 0.072]], 12, (_a, k) => new THREE.Color(k < 3 ? c : k === 3 ? c : k === 4 ? CREAM : OCHRE), 0.5);
    });
    y = 0.4;
  }
  b.block(m.wood, 0, y + 0.025, 0.03, w, 0.05, 0.14, shade(WOOD_DARK, seed), 'x', 0.1);
  y += 0.05;
  const rep = Math.max(1, Math.round(w / 1.3)) / w / 1.0;
  b.grid(m.spiral, range(-w / 2, w / 2, Math.max(2, Math.round(w / 0.6))), [0, 1], (x, t) => ({ p: v3(x, y + t * 0.33, 0.055), uv: [x * rep + 0.5, t], c: new THREE.Color(0xfffaf0) }));
  y += 0.33;
  const n = Math.max(1, Math.round(w / (b.far ? 1.5 : 0.75)));
  for (let i = 0; i < n; i++) b.block(m.stone, -w / 2 + ((i + 0.5) * w) / n, y + 0.055, 0.04, w / n - 0.008, 0.11, 0.3, pick(STONE_TONES, seed + i), 'x', 0.12);
  return y + 0.11;
}

/** Hörner-Aufsatz aus Kalkstein (bronzezeitlicher Dachschmuck). */
export function horns(b: PartBin, m: BronzeMaterials, at: V, s: number, ry = 0) {
  b.within(frame(at, ry), () => {
    const c = shade(0xf2e4c4, at.x * 3 + 5, 0.03), D = 0.11, xs = range(-1, 1, b.far ? 6 : 14);
    const px = (q: number, t: number) => q * (0.36 + 0.07 * t) * s;
    const top = (q: number) => (0.17 + 0.5 * Math.pow(Math.abs(q), 2.6)) * s;
    for (const k of [1, -1]) b.grid(m.stone, xs, b.far ? [0, 1] : [0, 0.5, 0.9, 1], (q, t) => ({ p: v3(px(q, t), t * top(q), k * (t > 0.95 ? D - 0.03 : D) * s), uv: [q * 0.5, t * top(q)], c, s: 0.85 + 0.15 * t }), { flip: k < 0 });
    b.grid(m.stone, xs, [-1, 1], (q, z) => ({ p: v3(px(q, 1), top(q), -z * (D - 0.03) * s), uv: [q * 0.5, z * 0.1], c }));
    for (const k of [-1, 1]) b.quad(m.stone, v3(px(k, 0), 0, k * D * s), v3(px(k, 0), 0, -k * D * s), v3(px(k, 1), top(k), -k * (D - 0.03) * s), v3(px(k, 1), top(k), k * (D - 0.03) * s), c);
    b.block(m.stone, 0, 0.04 * s, 0, 0.84 * s, 0.09 * s, 0.32 * s, c, 'x', 0.15);
  });
}

/** Satteldach aus einzelnen Tonziegeln, First entlang X. */
export function tileRoof(b: PartBin, m: BronzeMaterials, x0: number, x1: number, zc: number, d: number, eave: number, ridge: number, over: number, rows: number, seed: number, tile = 0.2) {
  if (b.far) rows = Math.ceil(rows * 0.6);
  const rise = ridge - eave, slope = Math.atan2(rise, d), run = Math.hypot(d, rise) + over, cols = Math.round((x1 - x0) / (b.far ? 0.72 : tile)), W = (x1 - x0) / cols, E = run / rows;
  for (const s of [-1, 1]) {
    const f = new THREE.Matrix4().makeBasis(v3(s, 0, 0), v3(0, Math.sin(slope), -s * Math.cos(slope)), v3(0, Math.cos(slope), s * Math.sin(slope)));
    f.setPosition(v3((x0 + x1) / 2, eave - over * Math.sin(slope) + 0.05, zc + s * (d + over * Math.cos(slope))));
    b.within(f, () => {
      const hw = (x1 - x0) / 2;
      b.quad(m.wood, v3(-hw, 0, -0.02), v3(hw, 0, -0.02), v3(hw, run, -0.02), v3(-hw, run, -0.02), shade(WOOD_DARK, 2).multiplyScalar(0.6));
      b.quad(m.wood, v3(hw, 0, -0.05), v3(-hw, 0, -0.05), v3(-hw, run, -0.05), v3(hw, run, -0.05), shade(WOOD, 2), 0.9, [0, 0], [0.8, 0.6]);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const sd = seed + j * 57 + i + (s > 0 ? 0 : 900), c = pick(TILE_TONES, sd), off = (hash01(sd + 2) - 0.5) * 0.012;
        const X = -hw + i * W, y0 = j * E + off, y1 = Math.min(run, (j + 1) * E + 0.05);
        const wave = (q: number) => 0.01 + (q < 0.62 ? 0.055 * Math.sin((q / 0.62) * Math.PI) : -0.004);
        const qs = b.far ? [0, 0.31, 0.62, 1] : [0, 0.12, 0.31, 0.5, 0.62, 1];
        b.grid(m.stone, qs, [0, 1], (q, t) => ({ p: v3(X + q * W, t ? y1 : y0, wave(q) + (t ? 0.002 : 0.03)), uv: [q * W * 2 + sd, t * E * 2], c, s: (t ? 0.6 : 1.0) * (q > 0.6 ? 0.72 : 1) }));
        if (!b.far) b.grid(m.stone, qs, [0, 1], (q, t) => ({ p: v3(X + q * W, y0, wave(q) * (t ? 1 : 0.4) + (t ? 0.03 : 0)), uv: [q * W * 2, t * 0.05], c, s: 0.6 }));
      }
    });
  }
  const rn = Math.max(4, Math.round((x1 - x0) / 0.3));
  for (let i = 0; i < rn; i++) {
    const a = lerp(x0, x1, i / rn), c = lerp(x0, x1, (i + 1) / rn) + 0.03, col = pick(TILE_TONES, i + seed);
    b.grid(m.stone, range(-0.3, Math.PI + 0.3, b.far ? 3 : 7), [0, 1], (q, t) => ({ p: v3(t ? c : a, ridge + 0.05 + Math.sin(q) * (t ? 0.095 : 0.115), zc - Math.cos(q) * (t ? 0.095 : 0.115)), uv: [q * 0.2, t * 0.3], c: col }), { flip: true });
  }
}

// ── Kleinteile und Hof ──────────────────────────────

/** Schilfmatte mit frisch geschriebenen Tafeln. */
export function dryingMat(b: PartBin, m: BronzeMaterials, at: V, w: number, d: number, ry: number, seed: number) {
  b.within(frame(at, ry), () => {
    b.grid(m.cloth, range(-w / 2, w / 2, b.far ? 1 : 14), range(-d / 2, d / 2, b.far ? 1 : 2), (x, nz) => ({ p: v3(x, 0.012 + 0.006 * Math.sin(x * 40), -nz), uv: [x * 0.8, nz * 0.8], c: shade(Math.round((x + w) * 9) % 3 ? 0xd9bd78 : 0xc09a58, x * 7, 0.05) }));
    const nx = Math.floor(w / 0.27), nz = Math.floor(d / 0.32);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const s = seed * 31 + i * 7 + j;
      if (hash01(s) > 0.88) continue;
      b.within(frame(v3(lerp(-w / 2, w / 2, (i + 0.5) / nx), 0.045, lerp(-d / 2, d / 2, (j + 0.5) / nz) + 0.11), (hash01(s + 1) - 0.5) * 0.25, -Math.PI / 2), () => tablet(b, m, 0.17 + hash01(s + 2) * 0.05, 0.22 + hash01(s + 3) * 0.05, 0.045, s));
    }
  });
}

export function flowerPot(b: PartBin, m: BronzeMaterials, at: V, r: number, seed: number, flower: number) {
  if (b.far) b.block(m.stone, at.x, at.y + r * 0.9, at.z, r * 1.9, r * 1.8, r * 1.9, pick(TILE_TONES, seed));
  else b.within(frame(at), () => b.lathe(m.stone, [[r * 0.6, 0], [r * 0.95, r * 1.5], [r * 1.12, r * 1.5], [r * 1.12, r * 1.8], [r * 0.9, r * 1.8], [r * 0.85, r * 1.55], [0.001, r * 1.55]], 12, (_a, k) => (k > 4 ? new THREE.Color(0x5c4030) : pick(TILE_TONES, seed)), 0.6));
  b.within(frame(v3(at.x, at.y + r * 1.5, at.z)), () => { for (let i = 0; i < (b.far ? 1 : 2); i++) tuft(b, m, (i - 0.5) * r * 0.6, 0, r * 2.3, seed * 13 + i, flower); });
}

/** Olivenbaum: knorriger Stamm und lockere Krone aus einzelnen Blättern. */
export function oliveTree(b: PartBin, m: BronzeMaterials, at: V) {
  b.within(frame(at), () => {
    const bark = (s: number) => shade(0xa08a70, s, 0.12);
    const limb = (pts: V[], r: number[], seed: number) => {
      for (let i = 0; i < pts.length - 1; i++) b.beam(m.wood, pts[i], pts[i + 1].clone().lerp(pts[i], -0.06), r[i] * 2, r[i] * 1.8, bark(seed + i), { w1: r[i + 1] * 2, h1: r[i + 1] * 1.8, bevel: 0.29 });
    };
    limb([v3(0, -0.05, 0), v3(0.05, 0.5, 0.04), v3(-0.06, 1.0, 0.0), v3(0.02, 1.5, -0.04)], [0.24, 0.17, 0.15, 0.13], 1);
    limb([v3(0.12, -0.05, 0.1), v3(0.04, 0.4, 0.08), v3(-0.04, 0.95, 0.04)], [0.15, 0.12, 0.06], 7);
    const tips = [v3(-0.45, 2.35, 0.2), v3(0.4, 2.5, 0.25), v3(0.1, 2.75, -0.35), v3(-0.3, 2.65, -0.35), v3(0.05, 2.3, 0.55)];
    tips.forEach((t, i) => limb([v3(0.02, 1.45, -0.04), v3(t.x * 0.55, 1.95, t.z * 0.55), t], [0.09, 0.06, 0.02], 20 + i * 3));
    const clumps = [...tips, v3(0, 2.95, 0), v3(-0.6, 2.7, -0.05), v3(0.6, 2.75, -0.1)];
    let k = 0;
    for (const [ci, c] of clumps.entries()) for (let i = 0; i < (b.far ? 30 : 110); i++, k++) {
      const a = hash01(k * 3.1) * TAU, z = hash01(k * 5.7) * 2 - 1, q = Math.sqrt(1 - z * z), R = 0.42 * Math.cbrt(0.25 + 0.75 * hash01(k * 7.3));
      const d = v3(q * Math.sin(a), z * 0.8, q * Math.cos(a)), p = c.clone().addScaledVector(d, R);
      const dir = v3(hash01(k + 0.2) - 0.5, hash01(k + 0.4) - 0.35, hash01(k + 0.6) - 0.5).add(d.clone().multiplyScalar(0.5)).normalize(), side = dir.clone().cross(v3(hash01(k + 1.1) - 0.5, 1, 0.3)).normalize();
      const len = (0.17 + hash01(k + 2) * 0.08) * (b.far ? 1.45 : 1), wd = b.far ? 0.08 : 0.03, n = d.clone().add(v3(0, 0.6, 0)).normalize();
      const col = shade(hash01(k + 3) > 0.7 ? 0xb4c08c : ci % 2 ? 0x7f9a56 : 0x8fa662, k, 0.14), s = 0.62 + 0.45 * smoothstep(d.y * 0.6 + R, 0, 0.75);
      const mid = p.clone().addScaledVector(dir, len / 2), tip = p.clone().addScaledVector(dir, len);
      for (const v of [p, mid.clone().addScaledVector(side, wd), tip, p, tip, mid.clone().addScaledVector(side, -wd)]) b.vertex(m.plant, v, n, 0, 0, col, s);
      if (i % 14 === 0) b.blob(m.plant, p, 0.024, 0.032, 0.024, shade(0x4a3a50, k, 0.2), k, 1, 0, 6, 3);
    }
  });
}

/** Bronzenes Feuerbecken auf drei Beinen; nachts glimmt die Glut. */
export function brazier(b: PartBin, m: BronzeMaterials, at: V) {
  const coals = b.far ? 0 : 14;
  b.within(frame(at), () => {
    const c = new THREE.Color(BRONZE);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5;
      b.beam(m.bronze, pol(a, 0.2, 0), pol(a, 0.1, 0.42), 0.035, 0.035, c, { bevel: 0.25 });
      b.beam(m.bronze, pol(a, 0.1, 0.42), pol(a, 0.21, 0.72), 0.035, 0.035, c, { bevel: 0.25 });
    }
    b.lathe(m.bronze, [[0.09, 0.4], [0.115, 0.41], [0.115, 0.44], [0.09, 0.45]], 14, () => c);
    b.lathe(m.bronze, [[0.001, 0.66], [0.13, 0.68], [0.22, 0.75], [0.25, 0.84], [0.275, 0.85], [0.275, 0.87], [0.235, 0.87], [0.2, 0.8]], 20, () => c);
    for (let i = 0; i < coals; i++) b.blob(i % 4 === 0 ? m.glow : m.stone, v3((hash01(i) - 0.5) * 0.24, 0.82 + hash01(i + 9) * 0.05, (hash01(i + 5) - 0.5) * 0.24), 0.055, 0.04, 0.05, i % 4 === 0 ? FULL : new THREE.Color(0x5a4a44), i, 0.7, 0.2, 6, 3);
  });
}

/** Lässt den Wimpel vom Mast aus in Wellen laufen. */
export function waveFlag(flag: THREE.Mesh, t: number, phase: number, L = 1.5) {
  const pos = flag.geometry.getAttribute('position') as THREE.BufferAttribute, rest = flag.geometry.userData.rest as Float32Array;
  for (let i = 0; i < pos.count; i++) {
    const q = Math.abs(rest[i * 3]) / L;
    pos.setY(i, rest[i * 3 + 1] + q * 0.05 * Math.sin(q * 5 - t * 3.1 + phase));
    pos.setZ(i, q * 0.17 * Math.sin(q * 7 - t * 4.2 + phase));
  }
  pos.needsUpdate = true;
}

// ── Bauteile für ganze Häuser (Palast, Schreiber, Stall, Scheune) ─

/** Rot gestrichener Türrahmen mit blauem Sturz und Bohlentür in einer Öffnung aus `plasterWall`; `open` = Winkel der Flügel. */
export function doorway(b: PartBin, m: BronzeMaterials, o: Hole, seed: number, color = BLUE, open = 0) {
  b.within(frame(v3(o.x, o.y, 0)), () => {
    const { w, h } = o, z = b.far ? 0.03 : -0.2, bronze = new THREE.Color(BRONZE);
    for (const s of [-1, 1]) b.block(m.wood, s * (w / 2 + 0.06), h / 2, 0.03, 0.17, h, 0.15, shade(RED, seed + s, 0.04), 'y', 0.07);
    b.block(m.wood, 0, h + 0.1, 0.04, w + 0.5, 0.2, 0.2, shade(RED, seed + 5, 0.04), 'x', 0.07);
    b.block(m.wood, 0, h + 0.235, 0.05, w + 0.62, 0.07, 0.26, new THREE.Color(BLUE), 'x', 0.07);
    if (!b.far) b.within(frame(v3(0, h + 0.1, 0.14), 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.08, 0], [0.08, 0.015], [0.04, 0.03], [0.001, 0.04]], 14, () => new THREE.Color(GOLD)));
    if (open && !b.far) b.quad(m.wood, v3(-w / 2, 0, -0.5), v3(w / 2, 0, -0.5), v3(w / 2, h, -0.5), v3(-w / 2, h, -0.5), new THREE.Color(0x4a3426));
    if (b.far) { b.block(m.wood, 0, h / 2, 0, w, h, 0.05, open ? new THREE.Color(0x5a4030) : shade(color, seed), 'y'); return; }
    for (const s of [-1, 1]) b.within(frame(v3(s * (w / 2 - 0.01), 0.02, z), s * open), () => {
      const n = Math.max(2, Math.round(w / 2 / 0.19)), lw = w / 2 - 0.02;
      for (let i = 0; i < n; i++) b.block(m.wood, -s * ((i + 0.5) / n) * lw, h / 2 - 0.02, 0, lw / n - 0.006, h - 0.05, 0.05, shade(color, seed + i + s * 9, 0.12), 'y', 0.09);
      for (const y of [0.16, 0.5, 0.84]) for (const f of [-1, 1]) b.block(m.bronze, -s * lw * 0.5, y * h, f * 0.03, lw - 0.03, 0.07, 0.012, bronze, 'x', 0);
      b.blob(m.bronze, v3(-s * lw * 0.86, h * 0.44, 0.05), 0.04, 0.04, 0.03, bronze, 2, 1, 0, 8, 5);
    });
  });
}

/** Aufgemaltes waagerechtes Band auf einer Wand der Breite `w`, unterbrochen an den Öffnungen. */
export function stripe(b: PartBin, m: BronzeMaterials, w: number, y: number, h: number, color: number, gaps: Array<[number, number]> = []) {
  let x = -w / 2;
  for (const [a, c] of [...gaps].sort((p, q) => p[0] - q[0]).concat([[w / 2, w / 2]])) {
    if (a - x > 0.05) b.quad(m.plaster, v3(x, y - h / 2, 0.008), v3(a, y - h / 2, 0.008), v3(a, y + h / 2, 0.008), v3(x, y + h / 2, 0.008), new THREE.Color(color), 2.4);
    x = Math.max(x, c);
  }
}

export interface WallPlan { windows?: Hole[]; doors?: Array<Hole & { open?: number; leaf?: number }>; shutters?: boolean; /** Sockel und Malerei weglassen (Wand steht auf einem Dach). */ plain?: boolean }
/** Hauskörper mit flachem Lehmdach, Brüstung und Wänden nach Plan; Seiten ohne Plan bleiben offen (dort stößt ein anderer Bau an). */
export function wing(b: PartBin, m: BronzeMaterials, o: Body, y: number, rail: number, seed: number, walls: Partial<Record<Side, WallPlan>>, color = PLASTER, trim = RED) {
  const H = o.top + rail - y;
  let k = seed;
  for (const side of Object.keys(walls) as Side[]) onSide(b, o, side, (w) => {
    const p = walls[side]!, win = p.windows ?? [], doors = p.doors ?? [], gaps = doors.map((d): [number, number] => [d.x - d.w / 2 - 0.15, d.x + d.w / 2 + 0.15]);
    k += 7;
    plasterWall(b, m, w, H, [...win, ...doors], k, color);
    if (!p.plain) { orthostats(b, m, w, 0.6, k * 3, gaps); stripe(b, m, w, 0.72, 0.16, trim, gaps); }
    beamEnds(b, m, w, o.top - y - 0.04, k * 5, 0.26, 0.5);
    win.forEach((q, i) => latticeWindow(b, m, q, k * 7 + i, i % 2 ? BLUE : RED, p.shutters && i % 2 === 0 ? 1 : 0));
    doors.forEach((d, i) => doorway(b, m, d, k * 11 + i, d.leaf, d.open));
  }, y);
  clayRoof(b, m, o, o.top, seed);
  parapet(b, m, o, rail, seed, Object.keys(walls) as Side[]);
}

/** Dreieckiges Giebelfeld unter einem Ziegeldach (`tileRoof`), Außenseite `s` = ±1 entlang X. */
export function gableField(b: PartBin, m: BronzeMaterials, x: number, zc: number, d: number, y: number, rise: number, s: number, color = PLASTER) {
  for (const p of [v3(x, y, zc + s * d), v3(x, y, zc - s * d), v3(x, y + rise, zc)]) b.vertex(m.plaster, p, v3(s, 0, 0), p.z / 2.4, p.y / 2.4, new THREE.Color(color), 0.95);
  b.within(frame(v3(x + s * 0.01, y + rise * 0.38, zc), (s * Math.PI) / 2, Math.PI / 2), () => b.lathe(m.wood, [[rise * 0.2, 0], [rise * 0.2, 0.03], [rise * 0.13, 0.04], [rise * 0.12, 0.045], [0.001, 0.05]], 18, (_a, k) => new THREE.Color(k < 3 ? RED : CREAM)));
}

/** Freitreppe nach +Z: `n` Stufen von Höhe `h` bis zum Boden, Hinterkante bei z = 0. */
export function steps(b: PartBin, m: BronzeMaterials, w: number, h: number, n: number, seed: number, run = 0.32) {
  const cols = Math.max(2, Math.round(w / (b.far ? 1.6 : 0.8)));
  for (let k = 0; k < n; k++) { const y = h * (1 - (k + 1) / (n + 1)); for (let i = 0; i < cols; i++) b.block(m.stone, (i + 0.5 - cols / 2) * (w / cols), y / 2, k * run + run / 2, w / cols - 0.01, y, run + 0.03, pick(STONE_TONES, seed + k * 9 + i), 'x', 0.06); }
}

/** Vierkantpfosten aus Holz, rot gestrichen, mit blauem Kopf und Steinfuß. */
export function post(b: PartBin, m: BronzeMaterials, x: number, z: number, y0: number, y1: number, w: number, seed: number) {
  b.block(m.stone, x, y0 + 0.12, z, w * 1.7, 0.26, w * 1.7, shade(LIMESTONE, seed, 0.05), 'y', 0.1);
  b.block(m.wood, x, (y0 + y1) / 2 + 0.1, z, w, y1 - y0 - 0.22, w, shade(RED, seed, 0.06), 'y', 0.12);
  b.block(m.wood, x, y1 - 0.34, z, w * 1.12, 0.1, w * 1.12, new THREE.Color(OCHRE), 'y', 0.05);
  b.block(m.wood, x, y1 - 0.09, z, w * 1.9, 0.18, w * 1.5, new THREE.Color(BLUE), 'x', 0.1);
}

/** Doppelaxt aus Bronze auf einem Stab, Zeichen der Bronzezeit; Ursprung = Fuß. */
export function doubleAxe(b: PartBin, m: BronzeMaterials, at: V, h: number, size: number, ry = 0) {
  b.within(frame(at, ry), () => {
    b.lathe(m.wood, [[0.055 * size, 0], [0.045 * size, h + size * 0.3]], 10, () => shade(WOOD_DARK, 4));
    b.blob(m.bronze, v3(0, h + size * 0.34, 0), 0.08 * size, 0.1 * size, 0.08 * size, new THREE.Color(GOLD), 1, 1, 0, 10, 6);
    for (const s of [-1, 1]) for (const f of [-1, 1]) b.grid(m.bronze, range(0, 1, b.far ? 3 : 10), range(-1, 1, b.far ? 2 : 8), (u, q) => ({ p: v3(s * (u * 0.62 + 0.08 * (1 - q * q) * u) * size, h + q * lerp(0.1, 0.5, Math.pow(u, 1.7)) * size, f * lerp(0.05, 0.004, u) * size), uv: [u, q], c: new THREE.Color(u > 0.82 ? 0xf6cf8c : BRONZE) }), { flip: s * f < 0 });
  });
}

/** Niedrige verputzte Hofmauer entlang `path(0…1)` mit Decksteinen. */
export function courtWall(b: PartBin, m: BronzeMaterials, path: (k: number) => V, len: number, h: number, seed: number, T = 0.3) {
  const n = Math.max(2, Math.round(len / (b.far ? 1.6 : 0.5))), side = (k: number) => { const d = path(Math.min(1, k + 0.01)).sub(path(Math.max(0, k - 0.01))).normalize(); return v3(-d.z, 0, d.x); };
  for (const f of [-1, 1]) b.grid(m.plaster, range(0, 1, n), b.far ? [0, 0.3, 1] : [0, 0.18, 0.181, 0.4, 1], (k, y) => ({ p: path(k).addScaledVector(side(k), (f * T) / 2).add(v3(0, y * h, 0)), uv: [(k * len) / 2.4, (y * h) / 2.4], c: new THREE.Color(y < 0.181 ? RED : PLASTER), s: 0.9 + 0.1 * y }), { flip: f < 0 });
  for (const e of [0, 1]) { const p = path(e), s = side(e).multiplyScalar(((e ? 1 : -1) * T) / 2); b.quad(m.plaster, p.clone().sub(s), p.clone().add(s), p.clone().add(s).setY(p.y + h), p.clone().sub(s).setY(p.y + h), new THREE.Color(PLASTER)); }
  for (let i = 0; i < n; i++) { const p = path(i / n).setY(path(i / n).y + h + 0.05), q = path((i + 1) / n).setY(path((i + 1) / n).y + h + 0.05), d = q.clone().sub(p).multiplyScalar(0.01); b.beam(m.stone, p.add(d), q.sub(d), T + 0.14, 0.12, pick(STONE_TONES, seed + i), { bevel: 0.2 }); }
}

/** Mast mit Bronzespitze; Fuß `at`, Spitze auf Höhe `top`. */
export function mast(b: PartBin, m: BronzeMaterials, at: V, top: number, seed: number) {
  b.within(frame(at), () => {
    b.lathe(m.wood, [[0.075, 0], [0.065, top * 0.5], [0.04, top]], 10, (_a, k) => shade(k ? 0xd8b080 : WOOD, seed, 0.04));
    b.block(m.stone, 0, 0.12, 0, 0.42, 0.26, 0.42, shade(LIMESTONE, seed), 'y', 0.12);
    for (const y of [0.32, 0.6]) b.lathe(m.bronze, [[0.07, top * y], [0.095, top * y + 0.01], [0.095, top * y + 0.09], [0.07, top * y + 0.1]], 12, () => new THREE.Color(BRONZE));
    b.blob(m.bronze, v3(0, top + 0.07, 0), 0.08, 0.11, 0.08, new THREE.Color(GOLD), 1, 1, 0, 10, 6);
  });
}
/** Wimpel als eigenes, bewegtes Teil (`waveFlag`); Ursprung = Mast, weht nach `dir` (±1 entlang X). */
export function pennant(b: PartBin, m: BronzeMaterials, L: number, h: number, dir: number, color: number): THREE.Mesh {
  const p = new PartBin(), c = new THREE.Color(color), c2 = new THREE.Color(CREAM);
  for (const flip of b.far ? [false, true] : [false]) p.grid(m.cloth, range(0, 1, b.far ? 8 : 14), b.far ? [0, 0.5, 1] : [0, 0.1, 0.101, 0.5, 0.899, 0.9, 1], (q, t) => {
    const notch = q > 0.99 ? (1 - Math.abs(t - 0.5) * 2) * 0.22 : 0;
    return { p: v3(dir * (q * L - notch), (t - 0.5) * lerp(h, h * 0.6, q) - q * 0.12, 0), uv: [q * L, t * h], c: t <= 0.1 || t >= 0.9 ? c2 : c };
  }, { flip });
  const flag = p.build().children[0] as THREE.Mesh;
  flag.geometry.userData.rest = Float32Array.from(flag.geometry.getAttribute('position').array);
  waveFlag(flag, 0, dir, L);
  return flag;
}

/** Innenseite einer Wand für offene Häuser (Blick von innen), etwas dunkler als außen; `gap` = Breite und Höhe eines Tors in der Mitte. */
export function innerWall(b: PartBin, m: BronzeMaterials, o: Body, side: Side, y0: number, y1: number, color = PLASTER, T = 0.36, gap?: [number, number]) {
  onSide(b, o, side, (w) => {
    const q = (x0: number, x1: number, a: number, c: number) => b.quad(m.plaster, v3(x1, a, -T), v3(x0, a, -T), v3(x0, c, -T), v3(x1, c, -T), new THREE.Color(color), 2.4, [w - x1, a], [0.72, 0.85]), h = y1 - y0;
    if (!gap) { q(-w / 2, w / 2, 0, h); return; }
    const [g, H] = [gap[0] / 2, gap[1]];
    q(-w / 2, -g, 0, h); q(g, w / 2, 0, h); q(-g, g, H, h);
    for (const s of [-1, 1]) b.quad(m.plaster, ...((k: V[]) => (s < 0 ? k : [k[1], k[0], k[3], k[2]]))([v3(s * g, 0, 0), v3(s * g, 0, -T), v3(s * g, H, -T), v3(s * g, H, 0)]) as [V, V, V, V], new THREE.Color(color), 2.4);
    b.quad(m.plaster, v3(-g, H, 0), v3(-g, H, -T), v3(g, H, -T), v3(g, H, 0), new THREE.Color(color), 2.4, [0, 0], [0.6, 0.6]);
  }, y0);
}

/** Bohlentür mit Querriegeln und Bronzebändern; Angel bei `at`, der Flügel läuft im gedrehten System nach +X, gleich von beiden Seiten. */
export function plankDoor(b: PartBin, m: BronzeMaterials, at: V, ry: number, w: number, h: number, color: number, seed: number) {
  b.within(frame(at, ry), () => {
    const n = b.far ? 1 : Math.max(3, Math.round(w / 0.2)), dark = shade(color, seed + 3, 0.05).multiplyScalar(0.8);
    for (let i = 0; i < n; i++) b.block(m.wood, ((i + 0.5) / n) * w, h / 2 + 0.03, 0, w / n - (b.far ? 0 : 0.008), h, 0.055, shade(color, seed + i, 0.12), 'y', 0.1);
    for (const f of [-1, 1]) {
      for (const y of [0.16, 0.86]) { b.block(m.wood, w / 2, y * h, f * 0.045, w - 0.04, 0.13, 0.04, dark, 'x', 0.1); if (!b.far) b.block(m.bronze, w * 0.3, y * h, f * 0.07, w * 0.58, 0.045, 0.012, new THREE.Color(BRONZE), 'x', 0); }
      if (!b.far) b.beam(m.wood, v3(0.08, 0.16 * h, f * 0.045), v3(w - 0.08, 0.86 * h, f * 0.045), 0.04, 0.11, dark, { up: v3(1, 0, 0), bevel: 0.1 });
    }
  });
}

/** Stoffbahn, die von einer Stange entlang X hängt; Ursprung = Mitte der Oberkante. */
export function hungCloth(b: PartBin, m: BronzeMaterials, at: V, w: number, len: number, color: number, seed: number, stripes = CREAM) {
  const c = shade(color, seed, 0.05), c2 = new THREE.Color(stripes);
  b.within(frame(at), () => {
    for (const flip of b.far ? [false, true] : [false]) b.grid(m.cloth, range(-w / 2, w / 2, b.far ? 3 : 16), b.far ? [-1, 0] : [-1, -0.93, -0.92, -0.86, -0.85, -0.6, -0.3, 0], (x, k) => ({
      p: v3(x * (1 + 0.04 * k), k * len, 0.05 * Math.sin(x * 9 + seed) * -k + 0.02 * Math.sin(k * 5 + seed)), uv: [x, k * len], c: !b.far && k < -0.855 && k > -0.925 ? c2 : c, s: 0.9 + 0.12 * Math.sin(x * 9 + seed + 0.8),
    }), { flip });
    for (let i = 0; i < (b.far ? 0 : 16); i++) b.beam(m.cloth, v3((i / 15 - 0.5) * w * 0.95, -len, 0), v3((i / 15 - 0.5) * w * 0.95, -len - 0.09, 0.01), 0.022, 0.022, i % 2 ? c2 : c, { bevel: 0, ends: false });
  });
}

/** Streitwagen-Rad mit vier Speichen und Bronzereifen; Achse entlang X, Mitte bei `at`. */
export function spokedWheel(b: PartBin, m: BronzeMaterials, at: V, r: number, turn: number) {
  b.within(frame(at, 0, 0, Math.PI / 2), () => {
    const ring = (mat: THREE.Material, r0: number, r1: number, d: number, c: THREE.Color) => b.lathe(mat, [[r0, -d], [r1, -d], [r1, d], [r0, d], [r0, -d]], 30, () => c);
    ring(m.wood, r - 0.09, r - 0.02, 0.035, shade(WOOD_LIGHT, 3)); ring(m.bronze, r - 0.022, r, 0.042, new THREE.Color(BRONZE));
    b.lathe(m.wood, [[0.001, -0.14], [0.06, -0.14], [0.085, 0], [0.06, 0.14], [0.001, 0.14]], 14, () => shade(RED, 2));
    for (let i = 0; i < 2; i++) { const d = pol(turn + (i * Math.PI) / 2, r - 0.05, 0); b.beam(m.wood, d.clone().negate(), d, 0.055, 0.045, shade(RED, i, 0.05), { bevel: 0.25 }); }
  });
}

/** Leiter von `p` (unten) nach `q` (oben), Sprossen quer nach `side`. */
export function ladder(b: PartBin, m: BronzeMaterials, p: V, q: V, side: V, w: number, seed: number) {
  const o = side.clone().multiplyScalar(w / 2), n = Math.round(p.distanceTo(q) / (b.far ? 0.6 : 0.3));
  for (const s of [-1, 1]) b.beam(m.wood, p.clone().addScaledVector(o, s), q.clone().addScaledVector(o, s), 0.075, 0.075, shade(WOOD, seed + s), { bevel: 0.25 });
  for (let i = 1; i < n; i++) { const c = p.clone().lerp(q, i / n); b.beam(m.wood, c.clone().addScaledVector(o, -1.15), c.clone().addScaledVector(o, 1.15), 0.05, 0.05, shade(WOOD_LIGHT, seed + i), { bevel: 0.25 }); }
}
