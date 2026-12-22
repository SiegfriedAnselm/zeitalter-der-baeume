// Bibliothek (Epoche 3, k_library): bronzezeitliches Tontafel-Archiv nach minoisch-vorderasiatischem Vorbild.
// Flache Lehmdächer auf verschiedenen Höhen, rote Säulen (oben dicker als unten), bemalte Friese und offene Tafelregale
// in der Vorhalle – bewusst kein Giebel und kein Marmor, damit sie sich vom Tempel der Epoche 4 abhebt. Vorderseite: +Z.
// - Türen, Fenster und Nischen sind echte Öffnungen, dahinter liegen Regale (First-Person-tauglich)
// - Tontafeln, Quader, Dachziegel und Balken sind einzelne Teile mit eigener Farbe
// - Farben kommen aus Vertex-Farben auf wenigen Materialien → wenige Zeichenaufrufe
// - Alle Texturen (Putz, Lehmziegel, Fresko, Keilschrift …) entstehen beim Laden im Code (0 KB Download)
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { BauKit, hash01 } from './kit';
import { bakeTextures, frame, lattice, PartBin, partMaterials, pick, pol, range, shade, soft, TAU, tileNoise, tuft as grassTuft, v3, withEdges, type PartMaterials, type TexSet, type V } from './teile';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Farben ──────────────────────────────────────────
const WOOD = 0xb98d5e;
const WOOD_LIGHT = 0xd4ae7e;
const WOOD_DARK = 0x8c6542;
const RED = 0xb8482f;
const BLUE = 0x4a869e;
const OCHRE = 0xe0a53c;
const CREAM = 0xf6e9cf;
const BLACK = 0x3a3230;
const LIMESTONE = 0xe6d2a8;
const PLASTER = 0xf9e7c8;
const CLAY_ROOF = 0xd9b98a;
const BRONZE = 0xe0a860;
const GOLD = 0xe8b545;
const STONE_TONES = [0xe2cda2, 0xd6bd90, 0xebdab6, 0xcdb48a, 0xdcc39c];
const TILE_TONES = [0xcf6a3c, 0xc25a33, 0xdb7e4a, 0xb8542f, 0xdc9060];
const TABLET_TONES = [0xdba376, 0xc98a5e, 0xe6bf94, 0xd0ac86, 0xba7e58, 0xecd2ac];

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
type M = Record<OwnMaterial | 'wood' | 'cloth' | 'soil' | 'plant' | 'glow', THREE.Material> & { shared: PartMaterials };
const materialCache = new WeakMap<BauKit, M>();

function libraryMaterials(kit: BauKit): M {
  const hit = materialCache.get(kit);
  if (hit) return hit;
  const std = (tex: Partial<TexSet> | null, normal: number, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({
      ...(tex ?? {}), normalScale: new THREE.Vector2(normal, normal),
      vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.7, ...o,
    });
  const shared = partMaterials(kit);
  const mats: M = {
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
function tuft(b: PartBin, m: M, x: number, z: number, size: number, seed: number, flower?: number) {
  if (!b.far || hash01(seed + 0.3) > 0.5) grassTuft(b, m.shared, x, z, size, seed, b.far ? undefined : flower);
}

const FULL = new THREE.Color(0xffffff);

// ── Maße (Meter) ────────────────────────────────────
const BASE = 0.5; // Oberkante Sockel
const HALL = { x0: -2.6, x1: 2.6, z0: -3.3, z1: 0.75, top: 5.75 };
const LEFT = { x0: -4.6, x1: -2.6, z0: -3.3, z1: 2.95, top: 3.55 };
const RIGHT = { x0: 2.6, x1: 4.6, z0: -3.3, z1: 2.95, top: 4.85 };
const TERRACE = 3.98; // Dachterrasse über der Vorhalle
const EAVE = 3.3; // Unterkante Gebälk

// ── Wände ───────────────────────────────────────────

interface Hole { x: number; y: number; w: number; h: number; depth?: number }

/** Verputzte Wand in der XY-Ebene (Außenseite +Z, Ursprung unten Mitte) mit echten Öffnungen samt Laibung. */
function plasterWall(b: PartBin, m: M, w: number, h: number, holes: Hole[], seed: number, color = PLASTER) {
  const R = 0.1, flat = w / 2 - R;
  if (b.far) holes = holes.filter((o) => o.depth);
  const mid = withEdges(range(-flat, flat, Math.max(2, Math.round(w / (b.far ? 1.2 : 0.4)))), holes.flatMap((o) => [o.x - o.w / 2, o.x + o.w / 2]));
  const xs = [-w / 2, -w / 2 + R / 2, ...mid, w / 2 - R / 2, w / 2];
  // Hausecken sind mit der Hand gerundet: jede Wand übernimmt die halbe Rundung
  const bend = (x: number, y: number) => {
    const over = Math.abs(x) - flat, a = (Math.max(0, over) / R) * (Math.PI / 4);
    return over <= 0 ? v3(x, y, 0) : v3(Math.sign(x) * (flat + R * Math.sin(a)), y, R * (Math.cos(a) - 1));
  };
  const ys = withEdges(range(0, h, Math.max(3, Math.round(h / (b.far ? 1.0 : 0.4)))), holes.flatMap((o) => [o.y, o.y + o.h]));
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
function barePatch(b: PartBin, m: M, x: number, y: number, rx: number, ry: number, seed: number) {
  b.grid(m.mudbrick, range(0, TAU, b.far ? 12 : 28), b.far ? [0.02, 0.93, 1] : [0.02, 0.5, 0.8, 0.93, 1], (a, t) => {
    const r = t * (1 + (soft(Math.cos(a) * 1.6 + seed * 3 + 9, Math.sin(a) * 1.6 + 9, 91) - 0.5) * 0.9);
    const px = x + Math.cos(a) * r * rx, py = y + Math.sin(a) * r * ry;
    return { p: v3(px, py, 0.006), uv: [px / 1.5, py / 1.25], c: FULL, s: t > 0.9 ? 0.72 : 1, a: t > 0.99 ? 0 : 1 };
  }, { closed: true, flip: true });
}

type Side = 'front' | 'back' | 'left' | 'right';
interface Body { x0: number; x1: number; z0: number; z1: number; top: number }

/** Führt `fn` für eine Hausseite aus; Ursprung unten Mitte der Wand, +Z nach außen, `w` = Wandbreite. */
function onSide(b: PartBin, o: Body, side: Side, fn: (w: number) => void, y = BASE) {
  const cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2;
  const [pos, ry, w] = side === 'front' ? [v3(cx, y, o.z1), 0, o.x1 - o.x0] as const
    : side === 'back' ? [v3(cx, y, o.z0), Math.PI, o.x1 - o.x0] as const
      : side === 'left' ? [v3(o.x0, y, cz), -Math.PI / 2, o.z1 - o.z0] as const
        : [v3(o.x1, y, cz), Math.PI / 2, o.z1 - o.z0] as const;
  b.within(frame(pos, ry), () => fn(w));
}

/** Reihe großer Kalksteinquader am Mauerfuß (unregelmäßige Breiten, gefaste Kanten). */
function orthostats(b: PartBin, m: M, w: number, h: number, seed: number, gaps: Array<[number, number]> = []) {
  let x = -w / 2 - 0.05, i = 0;
  const end = w / 2 + 0.05;
  while (x < end - 0.02) {
    let bw = (b.far ? 1.0 : 0.52) + hash01(seed + i) * 0.5;
    if (end - (x + bw) < 0.35) bw = end - x;
    const gap = gaps.find(([a, c]) => x + bw > a && x < c);
    if (gap && x < gap[0] - 0.12) bw = gap[0] - x;
    else if (gap) { x = gap[1]; i++; continue; }
    b.block(m.stone, x + bw / 2, h / 2, -0.03 + hash01(seed + i + 3) * 0.014, bw - 0.014, h - 0.01, 0.2, pick(STONE_TONES, seed + i * 3), 'x', 0.09);
    x += bw; i++;
  }
}

/** Runde Balkenköpfe der Dachdecke, die aus der Wand ragen. */
function beamEnds(b: PartBin, m: M, w: number, y: number, seed: number, len = 0.24, step = 0.44) {
  const n = Math.max(2, Math.round((w - 0.3) / (b.far ? step * 1.5 : step)));
  for (let i = 0; i < n; i++) {
    const x = lerp(-w / 2 + 0.2, w / 2 - 0.2, i / (n - 1)) + (hash01(seed + i) - 0.5) * 0.03, d = 0.15 + hash01(seed + i + 9) * 0.02;
    b.beam(m.wood, v3(x, y, -0.05), v3(x, y - 0.01, len + (hash01(seed + i + 5) - 0.5) * 0.06), d, d, shade(WOOD, seed + i, 0.14), { bevel: 0.29 });
  }
}

/** Brüstung mit rundlicher Lehmkappe; Innenseite sichtbar vom Dach aus. */
function parapet(b: PartBin, m: M, o: Body, h: number, seed: number, sides: Side[] = ['front', 'back', 'left', 'right']) {
  const T = 0.24, col = shade(PLASTER, seed, 0.03);
  for (const s of sides) onSide(b, o, s, (w) => {
    b.quad(m.plaster, v3(w / 2, 0, -T), v3(-w / 2, 0, -T), v3(-w / 2, h, -T), v3(w / 2, h, -T), col, 2.4, [seed, 0], [0.72, 1]);
    const n = Math.max(3, Math.round(w / (b.far ? 1.0 : 0.42)));
    for (let i = 0; i < n; i++) {
      const bw = w / n;
      b.block(m.stone, -w / 2 + (i + 0.5) * bw, h + 0.035, -T / 2, bw - 0.008, 0.1, T + 0.1, pick([0xe2b98a, 0xd9a878, 0xe9c79c, 0xd2996a], seed + i * 5 + s.length), 'x', 0.24);
    }
  }, o.top);
}

/** Gestampftes Lehmdach mit Strohtönen, dunkler am Rand. */
function clayRoof(b: PartBin, m: M, o: Body, y: number, seed: number) {
  const c0 = new THREE.Color(CLAY_ROOF), c1 = new THREE.Color(0xf0dcb4);
  b.grid(m.plaster, range(o.x0, o.x1, Math.round((o.x1 - o.x0) / (b.far ? 1 : 0.35))), range(-o.z1, -o.z0, Math.round((o.z1 - o.z0) / (b.far ? 1 : 0.35))), (x, nz) => {
    const n = soft(x * 1.2 + 20 + seed, nz * 1.2 + 20, 95), e = Math.min(x - o.x0, o.x1 - x, nz + o.z1, -o.z0 - nz);
    return { p: v3(x, y + (n - 0.5) * 0.03, -nz), uv: [x / 1.8, nz / 1.8], c: c0.clone().lerp(c1, n), s: 0.74 + 0.26 * smoothstep(e, 0.2, 0.7) };
  });
}

/** Rechteckiges Fenster: Holzrahmen, breiter Sturz, Sohlbank und Gitter vor dem dunklen Innenraum. */
function latticeWindow(b: PartBin, m: M, o: Hole, seed: number, color = RED, shutter = 0) {
  b.within(frame(v3(o.x, o.y, 0)), () => {
    const D = b.far ? -0.01 : o.depth ?? 0.34, { w, h } = o, wood = shade(color, seed, 0.05), z = b.far ? 0.01 : -0.12;
    b.quad(m.glow, v3(-w / 2, 0, -D), v3(w / 2, 0, -D), v3(w / 2, h, -D), v3(-w / 2, h, -D), FULL);
    b.block(m.wood, 0, h + 0.075, -0.02, w + 0.44, 0.17, 0.2, shade(WOOD_DARK, seed), 'x', 0.1);
    if (!b.far) b.block(m.stone, 0, -0.05, 0.0, w + 0.26, 0.1, 0.3, pick(STONE_TONES, seed), 'x', 0.12);
    for (const s of [-1, 1]) b.block(m.wood, s * (w / 2 - 0.035), h / 2, z, 0.07, h, 0.1, wood);
    b.block(m.wood, 0, h - 0.035, z, w, 0.07, 0.1, wood, 'x');
    b.block(m.wood, 0, 0.035, z, w, 0.07, 0.1, wood, 'x');
    if (b.far) { b.block(m.wood, 0, h / 2, 0.03, 0.05, h, 0.05, shade(WOOD_LIGHT, seed)); b.block(m.wood, 0, h / 2, 0.03, w, 0.05, 0.05, shade(WOOD_LIGHT, seed), 'x'); return; }
    const nx = Math.max(2, Math.round(w / 0.15)), ny = Math.max(2, Math.round(h / 0.17));
    for (let i = 1; i < nx; i++) b.block(m.wood, -w / 2 + (i / nx) * w, h / 2, z - 0.012, 0.03, h - 0.1, 0.03, shade(WOOD_LIGHT, seed + i), 'y', 0.2);
    for (let i = 1; i < ny; i++) b.block(m.wood, 0, (i / ny) * h, z + 0.012, w - 0.1, 0.03, 0.03, shade(WOOD_LIGHT, seed + i + 20), 'x', 0.2);
    if (shutter) b.within(frame(v3(shutter * (w / 2 + 0.02), 0, 0.03), -shutter * 0.22), () => {
      const n = 4, sw = w * 0.92;
      for (let i = 0; i < n; i++) b.block(m.wood, shutter * ((i + 0.5) / n) * sw, h / 2, 0.02, sw / n - 0.008, h - 0.02, 0.035, shade(BLUE, seed + i, 0.12), 'y', 0.1);
      for (const y of [0.2, h - 0.2]) b.block(m.wood, shutter * sw / 2, y, 0.05, sw - 0.04, 0.09, 0.03, shade(BLUE, seed + y, 0.1), 'x', 0.1);
    });
  });
}

// ── Tafeln, Rollen, Gefäße ──────────────────────────

/** Tontafel mit leicht gewölbter Schriftseite; Ursprung Mitte unten, Schrift nach +Z. */
function tablet(b: PartBin, m: M, w: number, h: number, t: number, seed: number, back = false) {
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
function scroll(b: PartBin, m: M, x: number, y: number, z: number, r: number, len: number, seed: number) {
  const c = pick([0xf0dfb8, 0xe6cf9f, 0xf6ead0, 0xd9bd8a], seed);
  b.within(frame(v3(x, y, z), 0, Math.PI / 2), () => {
    b.lathe(m.cloth, [[0.001, len], [r * 0.45, len], [r * 0.5, len - 0.015], [r * 0.95, len], [r, len - 0.01], [r, 0]], 9, (_a, k) => (k === 2 ? c.clone().multiplyScalar(0.5) : c), 0.5);
    b.lathe(m.cloth, [[r + 0.004, len * 0.72], [r + 0.004, len * 0.6]], 9, () => new THREE.Color(hash01(seed + 3) > 0.5 ? RED : BLUE), 0.5);
  });
}

/** Offenes Holzregal, Rückseite an z = 0, mit Tontafeln, Rollen und Körben gefüllt. */
function shelf(b: PartBin, m: M, w: number, h: number, d: number, rows: number, seed: number) {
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
function jar(b: PartBin, m: M, at: V, h: number, seed: number, o: { band?: number; belly?: number; handles?: boolean; tone?: number } = {}) {
  const B = (o.belly ?? 0.36) * h, clay = shade(o.tone ?? 0xd08a58, seed, 0.08), band = new THREE.Color(o.band ?? BLACK), cream = new THREE.Color(0xeed6ac);
  const curve: Array<[number, number]> = [[0, 0], [0.42, 0], [0.5, 0.05], [0.72, 0.22], [0.8, 0.28], [0.95, 0.44], [1, 0.55], [0.99, 0.63], [0.93, 0.72], [0.74, 0.84], [0.5, 0.91], [0.44, 0.94], [0.56, 0.98], [0.56, 1], [0.42, 1], [0.36, 0.9]];
  const rAt = (y: number) => { const i = clamp(curve.findIndex(([, q]) => q >= y), 1, 13); return lerp(curve[i - 1][0], curve[i][0], (y - curve[i - 1][1]) / Math.max(1e-6, curve[i][1] - curve[i - 1][1])); };
  b.within(frame(at, seed), () => {
    b.lathe(m.stone, curve.map(([r, y]) => [r * B + 0.001, y * h] as [number, number]), 20, (_a, k) => (k >= 14 ? clay.clone().multiplyScalar(0.35) : clay), 0.8);
    const ring = (y0: number, y1: number, c: THREE.Color, mat = m.stone, rep = 0) => b.grid(mat, range(0, TAU, b.far ? 7 : 20), range(0, 1, b.far ? 1 : 3), (a, t) => {
      const y = lerp(y0, y1, t);
      return { p: pol(a, rAt(y) * B + 0.004, y * h), uv: rep ? [(a / TAU) * rep, t] : [a * B, y * h], c };
    }, { closed: true });
    if (!b.far) { ring(0.2, 0.25, band); ring(0.3, 0.33, cream); ring(0.8, 0.84, band); ring(0.74, 0.76, cream); }
    ring(0.42, 0.68, FULL, m.spiral, 2);
    if (o.handles !== false) for (const s of [-1, 1]) {
      const pts = [v3(s * 0.5 * B, h * 0.93, 0), v3(s * 0.95 * B, h * 0.95, 0), v3(s * 1.08 * B, h * 0.86, 0), v3(s * 0.94 * B, h * 0.72, 0)];
      for (let i = 0; i < 3; i++) b.beam(m.stone, pts[i], pts[i + 1], 0.055 * h, 0.04 * h, clay, { bevel: 0.25, up: v3(0, 0, 1) });
    }
  });
}

/** Geflochtener Korb, gefüllt mit Tafeln. */
function basket(b: PartBin, m: M, at: V, r: number, h: number, seed: number) {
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
function column(b: PartBin, m: M, x: number, z: number, y0: number, y1: number, k = 1, seed = 1) {
  b.within(frame(v3(x, y0, z)), () => {
    const H = y1 - y0, r0 = 0.17 * k, r1 = 0.235 * k, red = new THREE.Color(RED).multiplyScalar(1.08), black = new THREE.Color(BLACK), och = new THREE.Color(OCHRE), blue = new THREE.Color(BLUE);
    b.lathe(m.stone, [[0.36 * k, 0], [0.38 * k, 0.03], [0.38 * k, 0.1], [0.35 * k, 0.13], [0.1, 0.135]], 24, (a) => shade(LIMESTONE, Math.floor(a * 3) + seed, 0.04));
    const s0 = 0.13, s1 = H - 0.4 * k, prof: Array<[number, number]> = [], tint: THREE.Color[] = [];
    const add = (r: number, y: number, c: THREE.Color) => { prof.push([r, y]); tint.push(c); };
    add(r0, s0, black); add(r0 + 0.002, s0 + 0.14, black); add(r0 + 0.003, s0 + 0.141, red);
    for (let i = 1; i < 6; i++) add(lerp(r0, r1, i / 6), lerp(s0 + 0.14, s1 - 0.12, i / 6), red);
    add(r1, s1 - 0.12, red); add(r1 + 0.002, s1 - 0.119, blue); add(r1 + 0.002, s1 - 0.03, blue);
    add(r1 + 0.03, s1 - 0.028, och); add(r1 + 0.03, s1, och);
    for (let i = 0; i <= 8; i++) { const a = -Math.PI * 0.42 + (i / 8) * Math.PI * 0.86; add((0.245 + 0.125 * Math.cos(a)) * k, s1 + (0.125 + 0.13 * Math.sin(a)) * k, black); }
    b.lathe(m.plaster, prof, 28, (_a, i) => tint[i], 1.6);
    b.block(m.wood, 0, H - 0.075 * k, 0, 0.72 * k, 0.15 * k, 0.72 * k, new THREE.Color(BLUE), 'y', 0.05);
    b.block(m.wood, 0, H - 0.012, 0, 0.76 * k, 0.03, 0.76 * k, och, 'y', 0.03);
  });
}

/** Bemaltes Band aus Architrav, runden Balkenscheiben, Spiralfries und Deckplatte; Ursprung Mitte unten, +Z nach außen. */
function entablature(b: PartBin, m: M, w: number, seed: number, discs = true) {
  let y = 0;
  if (discs) {
    b.block(m.wood, 0, 0.09, 0, w, 0.18, 0.1, shade(OCHRE, seed, 0.04), 'x', 0.05);
    b.block(m.plaster, 0, 0.29, -0.02, w, 0.22, 0.08, new THREE.Color(CREAM), 'x', 0);
    const n = Math.round(w / (b.far ? 0.54 : 0.27));
    for (let i = 0; i < n; i++) b.within(frame(v3(-w / 2 + ((i + 0.5) / n) * w, 0.29, 0.02), 0, Math.PI / 2), () => {
      const c = [RED, BLUE][i % 2];
      b.lathe(m.wood, [[0.092, 0], [0.092, 0.05], [0.078, 0.065], [0.045, 0.066], [0.044, 0.068], [0.001, 0.072]], 16, (_a, k) => new THREE.Color(k < 3 ? c : k === 3 ? c : k === 4 ? CREAM : OCHRE), 0.5);
    });
    y = 0.4;
  }
  b.block(m.wood, 0, y + 0.025, 0.03, w, 0.05, 0.14, shade(WOOD_DARK, seed), 'x', 0.1);
  y += 0.05;
  const rep = Math.max(1, Math.round(w / 1.3)) / w / 1.0;
  b.grid(m.spiral, range(-w / 2, w / 2, Math.max(2, Math.round(w / 0.6))), [0, 1], (x, t) => ({ p: v3(x, y + t * 0.33, 0.055), uv: [x * rep + 0.5, t], c: new THREE.Color(0xfffaf0) }));
  y += 0.33;
  const n = Math.max(1, Math.round(w / 0.75));
  for (let i = 0; i < n; i++) b.block(m.stone, -w / 2 + ((i + 0.5) * w) / n, y + 0.055, 0.04, w / n - 0.008, 0.11, 0.3, pick(STONE_TONES, seed + i), 'x', 0.12);
  return y + 0.11;
}

/** Hörner-Aufsatz aus Kalkstein (bronzezeitlicher Dachschmuck). */
function horns(b: PartBin, m: M, at: V, s: number, ry = 0) {
  b.within(frame(at, ry), () => {
    const c = shade(0xf2e4c4, at.x * 3 + 5, 0.03), D = 0.11, xs = range(-1, 1, b.far ? 6 : 18);
    const px = (q: number, t: number) => q * (0.36 + 0.07 * t) * s;
    const top = (q: number) => (0.17 + 0.5 * Math.pow(Math.abs(q), 2.6)) * s;
    for (const k of [1, -1]) b.grid(m.stone, xs, [0, 0.5, 0.9, 1], (q, t) => ({ p: v3(px(q, t), t * top(q), k * (t > 0.95 ? D - 0.03 : D) * s), uv: [q * 0.5, t * top(q)], c, s: 0.85 + 0.15 * t }), { flip: k < 0 });
    b.grid(m.stone, xs, [-1, 1], (q, z) => ({ p: v3(px(q, 1), top(q), -z * (D - 0.03) * s), uv: [q * 0.5, z * 0.1], c }));
    for (const k of [-1, 1]) b.quad(m.stone, v3(px(k, 0), 0, k * D * s), v3(px(k, 0), 0, -k * D * s), v3(px(k, 1), top(k), -k * (D - 0.03) * s), v3(px(k, 1), top(k), k * (D - 0.03) * s), c);
    b.block(m.stone, 0, 0.04 * s, 0, 0.84 * s, 0.09 * s, 0.32 * s, c, 'x', 0.15);
  });
}

/** Satteldach aus einzelnen Tonziegeln, First entlang X. */
function tileRoof(b: PartBin, m: M, x0: number, x1: number, zc: number, d: number, eave: number, ridge: number, over: number, rows: number, seed: number) {
  const rise = ridge - eave, slope = Math.atan2(rise, d), run = Math.hypot(d, rise) + over, cols = Math.round((x1 - x0) / (b.far ? 0.4 : 0.2)), W = (x1 - x0) / cols, E = run / rows;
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

// ── Gebäude ─────────────────────────────────────────

function buildPodium(b: PartBin, m: M) {
  const o: Body = { x0: LEFT.x0 - 0.16, x1: RIGHT.x1 + 0.16, z0: LEFT.z0 - 0.16, z1: LEFT.z1 + 0.22, top: BASE };
  for (const s of ['front', 'back', 'left', 'right'] as Side[]) onSide(b, o, s, (w) => {
    for (let row = 0; row < 2; row++) {
      const n = Math.round(w / (b.far ? 1.6 : 0.78)), sh = row * 0.5;
      for (let i = -1; i < n + 1; i++) {
        const a = Math.max(-w / 2, -w / 2 + ((i + sh) * w) / n), c = Math.min(w / 2, -w / 2 + ((i + 1 + sh) * w) / n);
        if (c - a < 0.1) continue;
        b.block(m.stone, (a + c) / 2, 0.125 + row * 0.25, -0.1 + (row ? 0 : 0.035), c - a - 0.012, 0.243, 0.24, pick(STONE_TONES, i * 5 + row * 40 + w), 'x', 0.1);
      }
    }
  }, 0);
  // Bodenplatten der Vorhalle
  const nx = b.far ? 5 : 9, nz = b.far ? 2 : 4, X = 2.62, z0 = HALL.z1 - 0.05, z1 = o.z1 - 0.12;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    b.block(m.stone, lerp(-X, X, (i + 0.5) / nx), BASE - 0.05, lerp(z0, z1, (j + 0.5) / nz), (2 * X) / nx - 0.012, 0.11 + hash01(i * 9 + j) * 0.006, (z1 - z0) / nz - 0.012, (i + j) % 2 ? shade(0xe8d9ba, i * 7 + j, 0.05) : shade(0xd29a72, i * 7 + j, 0.07), 'x', 0.06);
  }
  // Freitreppe mit Wangen
  const steps = 3, W = 3.1;
  for (let k = 0; k < steps; k++) {
    const h = BASE * (1 - (k + 1) / (steps + 1)), z = o.z1 + k * 0.3;
    for (let i = 0; i < 4; i++) b.block(m.stone, (i - 1.5) * (W / 4), h / 2, z + 0.16, W / 4 - 0.01, h, 0.34, pick(STONE_TONES, k * 9 + i + 70), 'x', 0.06);
  }
  for (const s of [-1, 1]) {
    b.block(m.stone, s * (W / 2 + 0.2), 0.29, o.z1 + 0.5, 0.36, 0.58, 1.0, shade(LIMESTONE, s + 9, 0.04), 'z', 0.06);
    b.block(m.stone, s * (W / 2 + 0.2), 0.6, o.z1 + 0.5, 0.44, 0.08, 1.08, shade(0xf0e4cc, s + 4, 0.04), 'z', 0.1);
  }
}

function buildHall(b: PartBin, m: M) {
  const H = HALL.top + 0.4 - BASE, door: Hole = { x: 0, y: 0, w: 1.2, h: 2.15, depth: 0.42 };
  const clere: Hole[] = [-1.55, 0, 1.55].map((x) => ({ x, y: 4.62 - BASE, w: 0.95, h: 0.62 }));
  onSide(b, HALL, 'front', (w) => {
    plasterWall(b, m, w, H, [door, ...clere], 1);
    clere.forEach((o, i) => latticeWindow(b, m, o, 20 + i, RED));
    orthostats(b, m, w - 0.1, 0.3, 11, [[-0.78, 0.78]]);
    beamEnds(b, m, w, HALL.top - BASE - 0.02, 31);
    // Türrahmen: rot-blau bemalte Pfosten, mächtiger Sturz mit goldener Scheibe
    for (const s of [-1, 1]) {
      b.block(m.wood, s * 0.69, 1.09, 0.03, 0.2, 2.18, 0.14, shade(RED, s, 0.03), 'y', 0.06);
      b.block(m.wood, s * 0.69, 1.09, 0.105, 0.07, 2.05, 0.02, new THREE.Color(OCHRE), 'y', 0.1);
    }
    b.block(m.wood, 0, 2.3, 0.04, 1.86, 0.26, 0.2, shade(RED, 7, 0.03), 'x', 0.06);
    b.block(m.wood, 0, 2.46, 0.05, 1.98, 0.07, 0.26, new THREE.Color(BLUE), 'x', 0.06);
    b.within(frame(v3(0, 2.3, 0.14), 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.12, 0], [0.12, 0.02], [0.1, 0.03], [0.05, 0.025], [0.045, 0.05], [0.001, 0.055]], 20, () => new THREE.Color(GOLD)));
    for (const s of [-1, 1]) for (const x of [0.36, 0.6]) b.within(frame(v3(s * x, 2.3, 0.14)), () => b.blob(m.wood, v3(0, 0, 0), 0.045, 0.06, 0.02, new THREE.Color(CREAM), 3, 1, 0, 8, 4));
    // Offene Türflügel mit Bronzebändern
    for (const s of [-1, 1]) b.within(frame(v3(s * 0.58, 0.02, -0.36), s * 1.28 + (s < 0 ? 0.0 : 0)), () => {
      for (let i = 0; i < 4; i++) b.block(m.wood, -s * (0.075 + i * 0.14), 1.05, 0, 0.135, 2.08, 0.055, shade(0x9c5a34, i + s * 9, 0.1), 'y', 0.08);
      for (const y of [0.3, 1.05, 1.8]) {
        for (const z of [-1, 1]) b.block(m.bronze, -s * 0.28, y, z * 0.032, 0.54, 0.075, 0.012, new THREE.Color(BRONZE), 'x', 0);
      }
    });
    // Regale beiderseits der Tür
    for (const s of [-1, 1]) b.within(frame(v3(s * 1.72, 0.02, 0.12)), () => shelf(b, m, 1.55, 2.28, 0.4, 6, 40 + s * 17));
  });
  // Lesesaal hinter der Tür: Boden, Wände, Decke, Regalwand und Öllampe
  const c = new THREE.Color(0xf4deb8), X = 1.7, zf = HALL.z1 - 0.42, zb = HALL.z1 - 3.0, y0 = BASE + 0.01, y1 = BASE + 2.7;
  b.quad(m.stone, v3(-X, y0, zf), v3(X, y0, zf), v3(X, y0, zb), v3(-X, y0, zb), shade(0xd8b088, 3), 0.9, [0, 0], [0.9, 0.7]);
  b.quad(m.plaster, v3(-X, y0, zb), v3(X, y0, zb), v3(X, y1, zb), v3(-X, y1, zb), c, 2.4, [0, 0], [0.8, 0.6]);
  b.quad(m.plaster, v3(-X, y0, zf), v3(-X, y0, zb), v3(-X, y1, zb), v3(-X, y1, zf), c, 2.4, [0, 0], [0.8, 0.6]);
  b.quad(m.plaster, v3(X, y0, zb), v3(X, y0, zf), v3(X, y1, zf), v3(X, y1, zb), c, 2.4, [0, 0], [0.8, 0.6]);
  b.quad(m.wood, v3(-X, y1, zb), v3(X, y1, zb), v3(X, y1, zf), v3(-X, y1, zf), shade(WOOD_DARK, 4), 0.9, [0, 0], [0.6, 0.6]);
  if (!b.far) b.within(frame(v3(0, BASE, zb + 0.02)), () => shelf(b, m, 2.7, 2.35, 0.36, 6, 77));
  b.block(m.wood, 0, BASE + 0.74, zb + 1.35, 1.1, 0.07, 0.6, shade(WOOD_LIGHT, 8), 'x', 0.1);
  for (const s of [-1, 1]) b.block(m.wood, s * 0.42, BASE + 0.36, zb + 1.35, 0.09, 0.72, 0.46, shade(WOOD, s), 'y', 0.1);
  b.within(frame(v3(-0.2, BASE + 0.79, zb + 1.38), 0.2, -Math.PI / 2 + 0.05), () => tablet(b, m, 0.26, 0.32, 0.05, 5));
  b.lathe(m.bronze, [[0.001, 0], [0.09, 0], [0.03, 0.03], [0.03, 0.16], [0.1, 0.2], [0.08, 0.21], [0.001, 0.19]].map(([r, y]) => [r, y] as [number, number]), 12, () => new THREE.Color(BRONZE));

  onSide(b, HALL, 'back', (w) => {
    const win: Hole[] = [-1.5, 0, 1.5].map((x) => ({ x, y: 3.5 - BASE, w: 0.7, h: 1.0 }));
    plasterWall(b, m, w, H, win, 2);
    win.forEach((o, i) => latticeWindow(b, m, o, 60 + i, BLUE));
    orthostats(b, m, w, 0.8, 21);
    beamEnds(b, m, w, HALL.top - BASE - 0.02, 32);
    barePatch(b, m, -0.7, 1.75, 0.62, 0.36, 1);
    b.block(m.wood, 0, 2.6, 0.0, w, 0.16, 0.12, shade(WOOD_DARK, 5), 'x', 0.1);
  });
  for (const s of ['left', 'right'] as Side[]) onSide(b, HALL, s, (w) => {
    const o: Hole = { x: s === 'left' ? 0.9 : -0.9, y: 4.62 - BASE, w: 0.7, h: 0.6 };
    plasterWall(b, m, w, H, s === 'left' ? [o] : [], s === 'left' ? 3 : 4);
    if (s === 'left') latticeWindow(b, m, o, 65, BLUE);
    beamEnds(b, m, w, HALL.top - BASE - 0.02, 33);
  });
  clayRoof(b, m, HALL, HALL.top, 1);
  parapet(b, m, HALL, 0.4, 3);
  for (const s of [-1, 1]) horns(b, m, v3(s * 2.2, HALL.top + 0.47, HALL.z1 - 0.12), 0.72);

  // Lichthaube über dem Lesesaal: Holzpfosten, Gitter und kleines Ziegeldach
  const lz = -1.35, lx = 1.15, ld = 0.85, y = HALL.top, lh = 0.95;
  const lan: Body = { x0: -lx, x1: lx, z0: lz - ld, z1: lz + ld, top: y + lh };
  for (const s of ['front', 'back', 'left', 'right'] as Side[]) onSide(b, lan, s, (w) => {
    const n = s === 'front' || s === 'back' ? 3 : 2, iw = (w - 0.16) / n;
    plasterWall(b, m, w, 0.24, [], 9);
    for (let i = 0; i < n; i++) latticeWindow(b, m, { x: -w / 2 + 0.08 + (i + 0.5) * iw, y: 0.27, w: iw - 0.1, h: 0.55, depth: 0.2 }, 80 + i, BLUE);
    for (let i = 0; i <= n; i++) b.block(m.wood, -w / 2 + 0.08 + i * iw, lh / 2, -0.06, 0.13, lh, 0.16, shade(RED, i + 3, 0.05), 'y', 0.08);
    b.block(m.wood, 0, lh, -0.04, w + 0.12, 0.12, 0.2, shade(OCHRE, 3, 0.04), 'x', 0.1);
  }, y);
  tileRoof(b, m, -lx - 0.28, lx + 0.28, lz, ld, y + lh + 0.05, y + lh + 0.62, 0.28, 5, 11);
  for (const s of [-1, 1]) { // Giebelfelder
    const n = v3(s, 0, 0), px = s * lx, col = new THREE.Color(PLASTER);
    const tri = [v3(px, y + lh, lz + s * ld), v3(px, y + lh, lz - s * ld), v3(px, y + lh + 0.62, lz)];
    for (const p of tri) b.vertex(m.plaster, p, n, p.z / 2.4, p.y / 2.4, col, 0.95);
    b.within(frame(v3(px + s * 0.01, y + lh + 0.24, lz), s * Math.PI / 2, Math.PI / 2), () => b.lathe(m.wood, [[0.13, 0], [0.13, 0.03], [0.08, 0.04], [0.079, 0.045], [0.001, 0.05]], 16, (_a, k) => new THREE.Color(k < 3 ? RED : CREAM)));
  }
}

function buildPortico(b: PartBin, m: M) {
  const zf = LEFT.z1 - 0.28, w = HALL.x1 - HALL.x0;
  [-2.02, -0.86, 0.86, 2.02].forEach((x, i) => column(b, m, x, zf, BASE, EAVE, 1, i * 7));
  // Tragbalken und Deckenbalken
  b.block(m.wood, 0, EAVE + 0.1, zf, w, 0.2, 0.5, shade(WOOD, 3), 'x', 0.05);
  if (!b.far) for (let i = 0; i < 11; i++) b.beam(m.wood, v3(lerp(-2.4, 2.4, i / 10), EAVE + 0.27, HALL.z1 - 0.05), v3(lerp(-2.4, 2.4, i / 10), EAVE + 0.27, zf + 0.1), 0.16, 0.16, shade(WOOD, 90 + i, 0.14), { bevel: 0.29 });
  b.quad(m.wood, v3(-2.6, EAVE + 0.36, HALL.z1), v3(2.6, EAVE + 0.36, HALL.z1), v3(2.6, EAVE + 0.36, zf + 0.2), v3(-2.6, EAVE + 0.36, zf + 0.2), new THREE.Color(0xd9b57c), 0.9);
  let top = 0;
  b.within(frame(v3(0, EAVE, zf + 0.26)), () => { top = EAVE + entablature(b, m, w, 5); });
  const o: Body = { x0: -2.6, x1: 2.6, z0: HALL.z1, z1: zf + 0.2, top: TERRACE };
  clayRoof(b, m, o, TERRACE, 5);
  b.quad(m.plaster, v3(2.6, TERRACE, zf + 0.16), v3(-2.6, TERRACE, zf + 0.16), v3(-2.6, top, zf + 0.16), v3(2.6, top, zf + 0.16), new THREE.Color(PLASTER), 2.4);
  for (const x of [-1.44, 0, 1.44]) horns(b, m, v3(x, top - 0.01, zf + 0.3), x ? 0.72 : 0.95);
  // Auf der Terrasse: Tafeln trocknen auf einer Matte
  dryingMat(b, m, v3(-1.3, TERRACE + 0.02, 1.65), 1.5, 0.75, 0.06, 7);
  dryingMat(b, m, v3(0.75, TERRACE + 0.02, 1.6), 1.6, 0.8, -0.05, 9);
  jar(b, m, v3(2.15, TERRACE, 1.15), 0.62, 12);
}

/** Schilfmatte mit frisch geschriebenen Tafeln. */
function dryingMat(b: PartBin, m: M, at: V, w: number, d: number, ry: number, seed: number) {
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

function buildLeftWing(b: PartBin, m: M) {
  const P = 0.42, H = LEFT.top + P - BASE, niche: Hole = { x: 0, y: 1.05, w: 1.16, h: 1.25, depth: 0.5 };
  onSide(b, LEFT, 'front', (w) => {
    plasterWall(b, m, w, H, [niche], 5);
    orthostats(b, m, w, 0.78, 51);
    b.block(m.plaster, 0, 0.85, 0.004, w, 0.12, 0.02, new THREE.Color(RED), 'x', 0);
    beamEnds(b, m, w, LEFT.top - BASE - 0.02, 41);
    // Rollen-Nische: Rahmen, Sturz und drei gefüllte Böden
    b.block(m.wood, 0, niche.y + niche.h + 0.09, 0.0, 1.7, 0.19, 0.2, shade(WOOD_DARK, 3), 'x', 0.1);
    b.block(m.stone, 0, niche.y - 0.05, 0.02, 1.46, 0.1, 0.3, shade(LIMESTONE, 3), 'x', 0.12);
    for (const s of [-1, 1]) b.block(m.wood, s * 0.56, niche.y + niche.h / 2, -0.02, 0.09, niche.h, 0.12, new THREE.Color(BLUE), 'y', 0.08);
    b.within(frame(v3(0, niche.y, -0.49)), () => shelf(b, m, 1.04, 1.18, 0.4, 3, 133));
  });
  onSide(b, LEFT, 'left', (w) => {
    const win: Hole[] = [-1.9, 0.1, 2.05].map((x) => ({ x, y: 1.35, w: 0.72, h: 0.95 }));
    plasterWall(b, m, w, H, win, 6);
    orthostats(b, m, w, 0.78, 61);
    b.block(m.plaster, 0, 0.85, 0.004, w, 0.12, 0.02, new THREE.Color(RED), 'x', 0);
    win.forEach((o, i) => latticeWindow(b, m, o, 100 + i * 3, RED, i === 1 ? 1 : 0));
    beamEnds(b, m, w, LEFT.top - BASE - 0.02, 42);
    barePatch(b, m, -0.95, 1.3, 0.4, 0.3, 4);
    barePatch(b, m, 2.75, 2.55, 0.3, 0.2, 6);
  });
  onSide(b, LEFT, 'right', (w) => plasterWall(b, m, w, H, [], 7));
  onSide(b, LEFT, 'back', (w) => { plasterWall(b, m, w, H, [], 8); orthostats(b, m, w, 0.78, 71); beamEnds(b, m, w, LEFT.top - BASE - 0.02, 43); barePatch(b, m, 0.2, 1.9, 0.5, 0.32, 8); });
  clayRoof(b, m, LEFT, LEFT.top, 2);
  parapet(b, m, LEFT, P, 5);

  // Sonnensegel für die Schreiber auf dem Dach
  const y = LEFT.top, zs = [-2.75, -0.35], xo = LEFT.x0 + 0.42, hy = y + 2.15, ly = y + 1.62;
  for (const z of zs) {
    b.beam(m.wood, v3(xo, y, z), v3(xo, ly + 0.08, z), 0.085, 0.085, shade(WOOD, z * 3), { bevel: 0.25 });
    b.beam(m.wood, v3(xo, ly - 0.02, z), v3(LEFT.x1, hy - 0.02, z), 0.07, 0.07, shade(WOOD, z * 5), { bevel: 0.25 });
  }
  const sag = (q: number, t: number) => 0.13 * Math.sin(q * Math.PI) * (0.5 + 0.5 * Math.sin(t * Math.PI));
  const strip = (flip: boolean) => {
    const N = 9;
    for (let i = 0; i < N; i++) {
      const c = new THREE.Color(i % 2 ? CREAM : 0xc8452c).multiplyScalar(1.05);
      b.grid(m.cloth, range(0, 1, 6), [i / N, (i + 1) / N], (q, t) => ({ p: v3(lerp(xo - 0.14, LEFT.x1 - 0.02, q), lerp(ly - 0.03, hy, q) - sag(q, t) + 0.05, lerp(zs[1] + 0.16, zs[0] - 0.16, t)), uv: [q * 2, t * 2.4], c, s: flip ? 0.8 : 1 }), { flip });
      // Volant an der Außenkante
      b.grid(m.cloth, range(0, 1, 6), [0, 1], (q, t) => ({ p: v3(xo - 0.145, ly + 0.02 - t * (0.1 + 0.11 * Math.sin(q * Math.PI)), lerp(zs[1] + 0.16, zs[0] - 0.16, (i + 1 - q) / N)), uv: [q * 0.3, t * 0.2], c, s: 0.92 }), { flip: true });
    }
  };
  strip(false);
  // Schreibplatz unter dem Segel
  b.block(m.wood, -3.5, y + 0.42, -1.5, 0.62, 0.06, 1.15, shade(WOOD_LIGHT, 3), 'z', 0.12);
  for (const z of [-1.9, -1.1]) b.block(m.wood, -3.5, y + 0.2, z, 0.5, 0.4, 0.07, shade(WOOD, z), 'y', 0.1);
  for (let i = 0; i < 3; i++) b.within(frame(v3(-3.42, y + 0.475, -1.8 + i * 0.36), 0.2 * i, -Math.PI / 2), () => tablet(b, m, 0.2, 0.25, 0.045, 300 + i));
  b.blob(m.cloth, v3(-4.02, y + 0.13, -1.5), 0.25, 0.12, 0.27, new THREE.Color(BLUE), 3, 0.6, 0.03, 12, 6);
  basket(b, m, v3(-3.1, y, -2.6), 0.25, 0.34, 1.2);
  dryingMat(b, m, v3(-3.6, y + 0.02, 1.05), 1.25, 1.3, 0.05, 15);
  jar(b, m, v3(-3.05, y, 2.35), 0.58, 5, { band: BLUE });
  jar(b, m, v3(-4.1, y, 2.4), 0.45, 8, { band: RED });
}

function buildRightWing(b: PartBin, m: M) {
  const P = 0.42, H = RIGHT.top + P - BASE, floor2 = 3.0 - BASE;
  const upper: Hole[] = [{ x: 0, y: floor2 + 0.5, w: 1.15, h: 0.85 }];
  onSide(b, RIGHT, 'front', (w) => {
    plasterWall(b, m, w, H, upper, 11);
    orthostats(b, m, w, 0.78, 81);
    latticeWindow(b, m, upper[0], 140, RED);
    beamEnds(b, m, w, RIGHT.top - BASE - 0.02, 44);
    // Fresko im Holzrahmen
    const fw = 1.12, fh = 1.4, fy = 0.94;
    b.grid(m.fresco, [-fw / 2, fw / 2], [0, 1], (x, t) => ({ p: v3(x, fy + t * fh, 0.012), uv: [x / fw + 0.5, t], c: FULL }));
    for (const s of [-1, 1]) b.block(m.wood, s * (fw / 2 + 0.04), fy + fh / 2, 0.02, 0.09, fh + 0.16, 0.08, shade(WOOD_DARK, s), 'y', 0.12);
    for (const y of [fy - 0.04, fy + fh + 0.04]) b.block(m.wood, 0, y, 0.022, fw + 0.17, 0.09, 0.09, shade(WOOD_DARK, y), 'x', 0.12);
  });
  onSide(b, RIGHT, 'right', (w) => {
    // Obere Tür am Ende der Außentreppe
    const door: Hole = { x: 1.72, y: floor2 - 0.02, w: 0.82, h: 1.55 }, win: Hole = { x: -1.3, y: floor2 + 0.5, w: 0.8, h: 0.85 }, win2: Hole = { x: 0.35, y: floor2 + 0.5, w: 0.5, h: 0.85 };
    plasterWall(b, m, w, H, [door, win, win2], 12);
    latticeWindow(b, m, win, 150, RED, -1);
    latticeWindow(b, m, win2, 151, RED);
    b.within(frame(v3(door.x, door.y, 0)), () => {
      for (let i = 0; i < 5; i++) b.block(m.wood, -0.33 + i * 0.165, 0.77, -0.16, 0.158, 1.52, 0.05, shade(BLUE, i + 5, 0.1), 'y', 0.08);
      for (const y of [0.3, 1.2]) b.block(m.bronze, 0, y, -0.128, 0.74, 0.06, 0.012, new THREE.Color(BRONZE), 'x', 0);
      b.block(m.wood, 0, 1.63, 0.0, 1.2, 0.17, 0.2, shade(WOOD_DARK, 5), 'x', 0.1);
      for (const s of [-1, 1]) b.block(m.wood, s * 0.4, 0.77, -0.06, 0.08, 1.54, 0.14, shade(RED, s), 'y', 0.1);
    });
    beamEnds(b, m, w, RIGHT.top - BASE - 0.02, 45);
    barePatch(b, m, -2.4, 1.6, 0.42, 0.3, 11);
    orthostats(b, m, w, 0.78, 91);
  });
  onSide(b, RIGHT, 'left', (w) => plasterWall(b, m, w, H, [], 13));
  onSide(b, RIGHT, 'back', (w) => {
    const win: Hole = { x: 0, y: floor2 + 0.5, w: 0.8, h: 0.85 };
    plasterWall(b, m, w, H, [win], 14); latticeWindow(b, m, win, 160, RED); orthostats(b, m, w, 0.78, 95); beamEnds(b, m, w, RIGHT.top - BASE - 0.02, 46);
  });
  // Geschossband mit Spiralfries vorn und rechts
  onSide(b, RIGHT, 'front', (w) => b.within(frame(v3(0, floor2 - 0.02, -0.02)), () => { entablature(b, m, w + 0.1, 15, false); }));
  onSide(b, RIGHT, 'right', (w) => b.within(frame(v3(-1.05, floor2 - 0.02, -0.02)), () => { entablature(b, m, w - 2.1 + 0.1, 16, false); }));
  clayRoof(b, m, RIGHT, RIGHT.top, 3);
  parapet(b, m, RIGHT, P, 8);
  horns(b, m, v3(3.6, RIGHT.top + P + 0.07, RIGHT.z1 - 0.12), 0.8);
  // Dachluke, Körbe und Krüge
  b.block(m.wood, 3.55, RIGHT.top + 0.12, -1.9, 0.9, 0.24, 0.9, shade(WOOD_DARK, 2), 'x', 0.05);
  for (let i = 0; i < 5; i++) b.block(m.wood, 3.55 - 0.36 + i * 0.18, RIGHT.top + 0.27, -1.9, 0.17, 0.05, 0.98, shade(WOOD_LIGHT, i + 30, 0.12), 'z', 0.1);
  basket(b, m, v3(3.05, RIGHT.top, 0.3), 0.27, 0.36, 2.2);
  basket(b, m, v3(3.62, RIGHT.top, 0.05), 0.24, 0.3, 3.4);
  dryingMat(b, m, v3(3.6, RIGHT.top + 0.02, 1.55), 1.2, 1.1, -0.06, 21);

  // Außentreppe an der rechten Seite
  const n = 14, X0 = RIGHT.x1 + 0.03, X1 = X0 + 0.86, z0 = 2.7, run = 0.27, top = 3.0;
  const face = shade(PLASTER, 5, 0.02), zAt = (k: number) => z0 - k * run;
  for (let k = 0; k < n; k++) {
    const h = ((k + 1) / n) * top, a = zAt(k), c = zAt(k + 1);
    b.quad(m.plaster, v3(X1 - 0.03, 0, a), v3(X1 - 0.03, 0, c), v3(X1 - 0.03, h - 0.05, c), v3(X1 - 0.03, h - 0.05, a), face, 2.4, [-a / 2.4, 0], [0.78, 1]);
    b.quad(m.plaster, v3(X0, h - top / n, a), v3(X1 - 0.03, h - top / n, a), v3(X1 - 0.03, h - 0.05, a), v3(X0, h - 0.05, a), face, 2.4, [0, 0], [0.75, 0.9]);
    b.block(m.stone, (X0 + X1) / 2, h - 0.035, (a + c) / 2 + 0.015, X1 - X0, 0.075, run + 0.05, pick(STONE_TONES, 400 + k), 'x', 0.14);
  }
  const zl = zAt(n), zb = zl - 1.15;
  b.quad(m.plaster, v3(X1 - 0.03, 0, zl), v3(X1 - 0.03, 0, zb), v3(X1 - 0.03, top - 0.04, zb), v3(X1 - 0.03, top - 0.04, zl), face, 2.4, [-zl / 2.4, 0], [0.78, 1]);
  b.quad(m.plaster, v3(X1 - 0.03, 0, zb), v3(X0 - 0.03, 0, zb), v3(X0 - 0.03, top - 0.04, zb), v3(X1 - 0.03, top - 0.04, zb), face, 2.4, [0, 0], [0.78, 1]);
  for (let i = 0; i < 2; i++) b.block(m.stone, (X0 + X1) / 2, top - 0.035, zl - 0.29 - i * 0.57, X1 - X0 + 0.04, 0.08, 0.565, pick(STONE_TONES, 440 + i), 'x', 0.1);
  b.within(frame(v3(X1 - 0.03, 0, (z0 + zb) / 2), Math.PI / 2), () => {
    orthostats(b, m, z0 - zb - 0.1, 0.2, 201);
    barePatch(b, m, 0.55, 1.05, 0.55, 0.34, 14);
    barePatch(b, m, 1.95, 2.35, 0.32, 0.18, 15);
    // Kellertür unter dem Podest
    for (let i = 0; i < 4; i++) b.block(m.wood, 1.62 + i * 0.17, 0.75, 0.02, 0.165, 1.5, 0.06, shade(0x9c6a40, i + 60, 0.12), 'y', 0.1);
    for (const s of [-1, 1]) b.block(m.wood, 1.875 + s * 0.4, 0.78, 0.03, 0.1, 1.56, 0.12, shade(RED, s), 'y', 0.1);
    b.block(m.wood, 1.875, 1.64, 0.03, 1.2, 0.17, 0.16, shade(WOOD_DARK, 6), 'x', 0.1);
    for (const y of [0.35, 1.15]) b.block(m.bronze, 1.86, y, 0.056, 0.6, 0.06, 0.012, new THREE.Color(BRONZE), 'x', 0);
  });
  // Blumentöpfe auf den Stufen
  for (const k of [2, 5, 8, 11]) {
    const h = ((k + 1) / n) * top, z = (zAt(k) + zAt(k + 1)) / 2;
    pot(b, m, v3(X1 - 0.17, h, z), 0.12, k, [0xd8402c, 0xf2e6f0, 0xe0587a, 0xf0b040][k % 4]);
  }
}

function pot(b: PartBin, m: M, at: V, r: number, seed: number, flower: number) {
  b.within(frame(at), () => b.lathe(m.stone, [[r * 0.6, 0], [r * 0.95, r * 1.5], [r * 1.12, r * 1.5], [r * 1.12, r * 1.8], [r * 0.9, r * 1.8], [r * 0.85, r * 1.55], [0.001, r * 1.55]], 12, (_a, k) => (k > 4 ? new THREE.Color(0x5c4030) : pick(TILE_TONES, seed)), 0.6));
  b.within(frame(v3(at.x, at.y + r * 1.5, at.z)), () => { for (let i = 0; i < 2; i++) tuft(b, m, (i - 0.5) * r * 0.6, 0, r * 2.3, seed * 13 + i, flower); });
}

// ── Umgebung ────────────────────────────────────────

/** Olivenbaum: knorriger Stamm und lockere Krone aus einzelnen Blättern. */
function oliveTree(b: PartBin, m: M, at: V) {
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
    for (const [ci, c] of clumps.entries()) for (let i = 0; i < (b.far ? 42 : 125); i++, k++) {
      const a = hash01(k * 3.1) * TAU, z = hash01(k * 5.7) * 2 - 1, q = Math.sqrt(1 - z * z), R = 0.42 * Math.cbrt(0.25 + 0.75 * hash01(k * 7.3));
      const d = v3(q * Math.sin(a), z * 0.8, q * Math.cos(a)), p = c.clone().addScaledVector(d, R);
      const dir = v3(hash01(k + 0.2) - 0.5, hash01(k + 0.4) - 0.35, hash01(k + 0.6) - 0.5).add(d.clone().multiplyScalar(0.5)).normalize(), side = dir.clone().cross(v3(hash01(k + 1.1) - 0.5, 1, 0.3)).normalize();
      const len = (0.17 + hash01(k + 2) * 0.08) * (b.far ? 1.7 : 1), wd = b.far ? 0.075 : 0.03, n = d.clone().add(v3(0, 0.6, 0)).normalize();
      const col = shade(hash01(k + 3) > 0.7 ? 0xb4c08c : ci % 2 ? 0x7f9a56 : 0x8fa662, k, 0.14), s = 0.62 + 0.45 * smoothstep(d.y * 0.6 + R, 0, 0.75);
      const mid = p.clone().addScaledVector(dir, len / 2), tip = p.clone().addScaledVector(dir, len);
      for (const v of [p, mid.clone().addScaledVector(side, wd), tip, p, tip, mid.clone().addScaledVector(side, -wd)]) b.vertex(m.plant, v, n, 0, 0, col, s);
      if (i % 14 === 0) b.blob(m.plant, p, 0.024, 0.032, 0.024, shade(0x4a3a50, k, 0.2), k, 1, 0, 6, 3);
    }
  });
}

/** Bronzenes Feuerbecken auf drei Beinen; nachts glimmt die Glut. */
function brazier(b: PartBin, m: M, at: V) {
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

/** Hofrand: abgerundetes Rechteck um das Haus, unregelmäßig ausgefranst. */
const rim = (a: number) => Math.min(6.6, 5.7 / Math.pow(Math.pow(Math.abs(Math.sin(a)), 4) + Math.pow(Math.abs(Math.cos(a)), 4), 0.25)) + 0.3 * Math.sin(a * 3 + 0.8) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 81) - 0.5) * 0.9;

function buildYard(b: PartBin, m: M) {
  // Festgetretener Hof: Rand franst über Alpha aus, Weg zur Treppe heller
  const soilA = new THREE.Color(0xd8b684), soilB = new THREE.Color(0xb8925f), soilC = new THREE.Color(0xead2a2);
  b.grid(m.soil, range(0, TAU, b.far ? 48 : 96), range(0.35, 1, b.far ? 10 : 26), (a, t) => {
    const far = Math.min(7.1, 6.3 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)))), r = t * far, x = Math.sin(a) * r, z = Math.cos(a) * r;
    const n1 = soft(x * 1.1 + 20, z * 1.1 + 20, 82), n2 = soft(x * 3.2 + 30, z * 3.2 + 30, 83);
    const path = Math.exp(-(x * x) / 1.4) * smoothstep(z, 3, 4), c = soilA.clone().lerp(soilB, n1 * 0.7).lerp(soilC, clamp(smoothstep(n2, 0.55, 0.95) * 0.5 + path * 0.5, 0, 1));
    const dx = Math.max(0, Math.abs(x) - 4.76), dz = Math.max(0, z > 0 ? z - 3.17 : -z - 3.46), foot = smoothstep(Math.hypot(dx, dz), 0, 0.6);
    const edge = lerp(rim(a), 6.3, path) - r + (n2 - 0.5) * 0.9;
    return { p: v3(x, 0.02 + 0.02 * (1 - t), z), uv: [x / 1.5, z / 1.5], c, s: 0.72 + 0.28 * foot, a: smoothstep(edge, -0.05, 0.6) * smoothstep(far - r, 0, 0.25) };
  }, { closed: true, flip: true });
  const free = (x: number, z: number) => !(Math.abs(x) < 4.85 && z < 3.25 && z > -3.55) && !(Math.abs(x) < 2.05 && z > 3 && z < 4.3) && !(x > 4.5 && x < 5.6 && z < 2.85 && z > -2.4);
  // Trittplatten vor der Treppe
  for (let i = 0; i < 26; i++) {
    if (b.far && i % 2) continue;
    const row = Math.floor(i / 4), x = ((i % 4) - 1.5) * 0.66 + (row % 2) * 0.24 + (hash01(i) - 0.5) * 0.12, z = 4.45 + row * 0.36 + (hash01(i + 4) - 0.5) * 0.08;
    if (z > 6.0 || Math.hypot(x, z) > 6.0) continue;
    b.blob(m.stone, v3(x, 0.025, z), 0.31 + hash01(i + 8) * 0.03, 0.035, 0.175, pick(STONE_TONES, i + 600), i, 0.45, 0.05, 12, 4);
  }
  for (let i = 0; i < (b.far ? 0 : 90); i++) {
    const a = hash01(i * 3 + 1) * TAU, r = 3.4 + Math.sqrt(hash01(i * 3 + 2)) * 2.6, x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (!free(x, z)) continue;
    const s = 0.025 + Math.pow(hash01(i * 3 + 3), 3) * 0.08;
    b.blob(m.stone, v3(x, s * 0.3 + 0.02, z), s * 1.2, s * 0.7, s, pick(STONE_TONES, i), i, 0.9, 0.12, 6, 3);
  }
  for (let i = 0; i < 230; i++) {
    const a = hash01(i * 5 + 700) * TAU, r = rim(a) - 0.4 + hash01(i * 5 + 701) * 0.7, x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (!free(x, z) || Math.max(Math.abs(x), Math.abs(z)) > 6.1 || (Math.abs(x) < 1.3 && z > 0)) continue;
    const f = hash01(i * 5 + 702);
    tuft(b, m, x, z, 0.18 + hash01(i * 5 + 703) * 0.18, i * 11, f > 0.92 ? 0xd8402c : f > 0.84 ? 0xf6f0e0 : f > 0.78 ? 0x6a78d8 : undefined);
  }
  for (let i = 0; i < 40; i++) { // Kräuter am Mauerfuß
    const s = i % 2 ? -1 : 1, back = i % 3 === 0, x = back ? lerp(-4.6, 4.6, hash01(i)) : s * 4.86, z = back ? -3.56 : lerp(-3.4, 3.0, hash01(i + 40));
    if (!back && s > 0 && z > -2.5) continue;
    tuft(b, m, x, z, 0.24 + hash01(i + 3) * 0.14, i * 17 + 5, hash01(i + 9) > 0.6 ? 0xf0b040 : undefined);
  }

  brazier(b, m, v3(-1.75, 0.64, 3.67));
  brazier(b, m, v3(1.75, 0.64, 3.67));
  oliveTree(b, m, v3(-5.15, 0.02, 1.7));
  for (let i = 0; i < 11; i++) b.blob(m.stone, pol((i / 11) * TAU, 0.5, 0.08).add(v3(-5.15, 0, 1.7)), 0.16, 0.1, 0.1 + hash01(i) * 0.03, pick(STONE_TONES, i + 80), i + 3, 0.65, 0.08, 9, 5);

  // Schreiberplatz links: Tisch, Hocker, Lehmbottich, Tafeln an der Leiste
  b.within(frame(v3(-3.45, 0.02, 4.35), 0.42), () => {
    b.block(m.wood, 0, 0.7, 0, 1.4, 0.07, 0.66, shade(WOOD_LIGHT, 1), 'x', 0.12);
    for (let i = 0; i < 3; i++) b.block(m.wood, 0, 0.742, -0.22 + i * 0.22, 1.42, 0.02, 0.21, shade(WOOD_LIGHT, i + 5, 0.1), 'x', 0.1);
    for (const x of [-0.58, 0.58]) for (const z of [-0.24, 0.24]) b.beam(m.wood, v3(x * 1.08, 0, z * 1.1), v3(x, 0.68, z), 0.08, 0.08, shade(WOOD, x + z), { bevel: 0.2 });
    b.block(m.wood, 0, 0.3, 0, 1.2, 0.06, 0.06, shade(WOOD, 8), 'x', 0.2);
    for (let i = 0; i < 4; i++) b.within(frame(v3(-0.5 + i * 0.26, 0.775, 0.14 - (i % 2) * 0.05), (hash01(i) - 0.5) * 0.4, -Math.PI / 2), () => tablet(b, m, 0.2, 0.26, 0.045, 500 + i));
    for (let i = 0; i < 4; i++) b.within(frame(v3(0.48, 0.755 + i * 0.048 + 0.02, -0.02), 0.3 + i * 0.13, -Math.PI / 2), () => tablet(b, m, 0.23, 0.28, 0.045, 520 + i));
    jar(b, m, v3(-0.52, 0.75, -0.2), 0.2, 3, { handles: false, band: BLUE });
    for (let i = 0; i < 4; i++) b.beam(m.wood, v3(-0.52, 0.86, -0.2), v3(-0.52 + (hash01(i) - 0.5) * 0.13, 1.08, -0.2 + (hash01(i + 3) - 0.5) * 0.1), 0.012, 0.012, shade(0xe0c070, i), { bevel: 0 });
    b.beam(m.wood, v3(-0.05, 0.79, -0.13), v3(0.14, 0.79, -0.2), 0.014, 0.014, new THREE.Color(0xe0c070), { bevel: 0 });
    b.block(m.wood, 0.05, 0.4, 0.68, 0.46, 0.06, 0.34, shade(WOOD, 21), 'x', 0.15);
    for (const x of [-0.17, 0.17]) for (const z of [-0.11, 0.11]) b.beam(m.wood, v3(0.05 + x * 1.15, 0, 0.68 + z * 1.15), v3(0.05 + x, 0.38, 0.68 + z), 0.05, 0.05, shade(WOOD_DARK, x), { bevel: 0.2 });
  });
  basket(b, m, v3(-2.35, 0.02, 3.72), 0.27, 0.36, 4.1);
  b.within(frame(v3(-4.65, 0.02, 3.5)), () => { // Bottich mit feuchtem Ton
    b.lathe(m.stone, [[0.3, 0], [0.42, 0.06], [0.46, 0.3], [0.48, 0.34], [0.44, 0.36], [0.4, 0.33], [0.38, 0.27]], 18, (a) => shade(0xd8c4a0, Math.floor(a * 3), 0.05));
    b.grid(m.stone, range(0, TAU, 16), [0, 0.5, 1], (a, t) => ({ p: pol(a, t * 0.4, 0.36 - t * 0.08 + 0.03 * Math.sin(a * 3) * t), uv: [a * 0.3, t], c: shade(0xa87850, a, 0.05) }), { flip: true });
  });
  // Rechts: große Vorratskrüge, Steinbank und Körbe
  jar(b, m, v3(3.05, 0.02, 3.85), 1.28, 2, { belly: 0.34, band: BLACK });
  jar(b, m, v3(3.9, 0.02, 3.7), 1.05, 4, { belly: 0.35, band: RED, tone: 0xdca06c });
  jar(b, m, v3(3.62, 0.02, 4.42), 0.6, 6, { band: BLUE });
  basket(b, m, v3(2.75, 0.02, 4.65), 0.26, 0.34, 5.3);
  b.within(frame(v3(4.75, 0.02, 3.62), 0.62), () => {
    b.block(m.stone, 0, 0.42, 0, 1.1, 0.12, 0.42, shade(LIMESTONE, 5), 'x', 0.12);
    for (const s of [-1, 1]) b.block(m.stone, s * 0.36, 0.18, 0, 0.18, 0.37, 0.34, shade(LIMESTONE, s + 7, 0.06), 'y', 0.08);
    b.within(frame(v3(0.2, 0.505, 0.02), 0.5, -Math.PI / 2), () => tablet(b, m, 0.22, 0.28, 0.05, 700));
  });
}

/** Fahnenmast an der Fassade mit wehendem Wimpel; der Wimpel ist ein eigenes, bewegtes Teil. */
function mast(b: PartBin, m: M, x: number, color: number, name: string): THREE.Mesh {
  const z = LEFT.z1 + 0.2, top = 6.9, bronze = new THREE.Color(BRONZE);
  b.within(frame(v3(x, 0, z)), () => {
    b.lathe(m.wood, [[0.065, BASE], [0.06, 3], [0.035, top]], 10, (_a, k) => new THREE.Color(k ? 0xd8b080 : WOOD));
    b.block(m.stone, 0, BASE + 0.06, 0, 0.26, 0.14, 0.24, shade(LIMESTONE, x), 'y', 0.1);
    for (const y of [1.9, 3.05]) { b.lathe(m.bronze, [[0.066, y], [0.085, y + 0.01], [0.085, y + 0.07], [0.066, y + 0.08]], 12, () => bronze); b.block(m.bronze, 0, y + 0.04, -0.12, 0.04, 0.05, 0.16, bronze, 'z', 0); }
    b.blob(m.bronze, v3(0, top + 0.05, 0), 0.06, 0.08, 0.06, new THREE.Color(GOLD), 1, 1, 0, 10, 6);
  });
  const p = new PartBin(), L = 1.5, c = new THREE.Color(color), c2 = new THREE.Color(CREAM), dir = x < 0 ? 1 : -1;
  p.grid(m.cloth, range(0, 1, 14), range(0, 1, 4), (q, t) => {
    const h = lerp(0.42, 0.24, q), y = (t - 0.5) * h - q * 0.1, notch = q > 0.99 ? (1 - Math.abs(t - 0.5) * 2) * 0.2 : 0;
    return { p: v3(dir * (q * L - notch), y, 0), uv: [q * 1.5, t * 0.4], c: t < 0.1 || t > 0.9 ? c2 : c };
  });
  const flag = p.build().children[0] as THREE.Mesh;
  flag.name = name;
  flag.position.set(x, top - 0.3, z);
  flag.geometry.userData.rest = Float32Array.from(flag.geometry.getAttribute('position').array);
  waveFlag(flag, 0, x);
  return flag;
}

/** Lässt den Wimpel vom Mast aus in Wellen laufen. */
function waveFlag(flag: THREE.Mesh, t: number, phase: number) {
  const pos = flag.geometry.getAttribute('position') as THREE.BufferAttribute, rest = flag.geometry.userData.rest as Float32Array;
  for (let i = 0; i < pos.count; i++) {
    const q = Math.abs(rest[i * 3]) / 1.5;
    pos.setY(i, rest[i * 3 + 1] + q * 0.05 * Math.sin(q * 5 - t * 3.1 + phase));
    pos.setZ(i, q * 0.17 * Math.sin(q * 7 - t * 4.2 + phase));
  }
  pos.needsUpdate = true;
}

const FLAGS = [{ name: 'wimpel-links', x: -2.6, color: BLUE }, { name: 'wimpel-rechts', x: 2.6, color: 0xc8452c }];

export function bibliothekModel(kit: BauKit, far = false): THREE.Group {
  const m = libraryMaterials(kit), b = new PartBin(far);
  buildYard(b, m);
  buildPodium(b, m);
  buildHall(b, m);
  buildPortico(b, m);
  buildLeftWing(b, m);
  buildRightWing(b, m);
  const g = new THREE.Group();
  for (const f of FLAGS) g.add(mast(b, m, f.x, f.color, f.name));
  g.add(b.build([m.soil, m.mudbrick]));
  return g;
}

/** Bibliothek: fern die einfache, nah die volle Fassung, dazu zwei wehende Wimpel. */
export function buildBibliothek(kit: BauKit, _daylight: DaylightState, anims: Anim[]): THREE.Group {
  const model = new DetailModel(kit, 'bibliothek', (far) => bibliothekModel(kit, far), 60);
  live(model);
  const g = new THREE.Group();
  g.add(model);
  anims.push((t) => {
    for (const f of FLAGS) for (const flag of model.parts(f.name)) waveFlag(flag as THREE.Mesh, t, f.x);
  });
  return g;
}
