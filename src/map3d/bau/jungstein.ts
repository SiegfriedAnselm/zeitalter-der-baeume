// Gemeinsame Teile der Jungsteinzeit (Epoche 2), zuerst für die Töpferei gebaut: Lehmputz, gestuftes Strohdach, Flechtwerk,
// bemalte Gefäße (bandkeramische und kupferzeitliche Muster), Seilbünde. Farben und Texturen entstehen einmal je Baukasten.
import * as THREE from 'three';
import { hash01, type BauKit } from './kit';
import type { UrzeitBuilder } from './urzeit';
import {
  bakeTextures, frame, lattice, PartBin, partMaterials, pick, pol, range, shade, soft, TAU, tileNoise, v3, withEdges,
  type PartMaterials, type TexSet, type V,
} from './teile';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Farben ──────────────────────────────────────────
export const POLE = 0xc49a6a;
export const POLE_DARK = 0x9a7550;
export const SPLIT = 0xdab583;
export const WITHY = [0xb58a58, 0xa67a4c, 0xc49c68, 0x94704a];
export const DAUB = 0xf4c98e;
export const OCHRE = 0xb5482c;
export const STRAW = [0xf6c878, 0xe8b05e, 0xfcd890, 0xd99e50, 0xecc284];
export const ROPE = 0xcaa870;
export const WET_CLAY = 0xa48e78;
export const STONES = [0xc8ae8c, 0xd4b88c, 0xb8a48c, 0xc09a74];

// ── Texturen ────────────────────────────────────────

/** Lehmputz mit Strohhäcksel, Handspuren und Trockenrissen (hell, Farbe aus den Vertex-Farben). */
function daubTextures() {
  return bakeTextures(512, 3.2, (u, v, o) => {
    const big = tileNoise(u, v, 5, 5, 11), mid = tileNoise(u, v, 18, 22, 12), fine = tileNoise(u, v, 130, 130, 13);
    const smear = tileNoise(u + (big - 0.5) * 0.12, v, 7, 60, 14);
    const net = Math.abs(tileNoise(u + (mid - 0.5) * 0.05, v + (fine - 0.5) * 0.008, 9, 8, 15) - 0.5);
    const crack = (1 - smoothstep(net, 0.004, 0.016)) * smoothstep(tileNoise(u, v, 4, 4, 16), 0.42, 0.6);
    const chaffA = smoothstep(tileNoise(u, v, 26, 150, 17), 0.83, 0.9), chaffB = smoothstep(tileNoise(u, v, 150, 30, 18), 0.86, 0.92);
    const chaff = Math.max(chaffA, chaffB);
    const k = 0.84 + big * 0.1 + mid * 0.06 + smear * 0.06 + fine * 0.05 - crack * 0.42;
    o.r = 246 * k + chaff * 8; o.g = 241 * k + chaff * 2; o.b = 232 * k - chaff * 34;
    o.h = big * 0.35 + mid * 0.3 + smear * 0.32 + fine * 0.14 + chaff * 0.22 - crack * 0.8;
    o.rough = 0.92;
  });
}

/** Stroh: feine Halme entlang V mit wechselnden Gelbtönen. */
function strawTextures() {
  return bakeTextures(512, 3.4, (u, v, o) => {
    const uu = u + (tileNoise(u, v, 5, 3, 21) - 0.5) * 0.05;
    const N = 84, cell = Math.floor((((uu % 1) + 1) % 1) * N), f = (((uu % 1) + 1) % 1) * N - cell;
    const start = lattice(cell, 3, 24), piece = Math.floor((v + start) * 3) % 3;
    const tone = lattice(cell, piece, 22), tone2 = lattice(cell, piece, 23);
    const round = Math.sqrt(Math.max(0, 1 - Math.pow(f * 2 - 1, 2)));
    const fine = tileNoise(uu, v, 200, 12, 25);
    const k = 0.5 + round * 0.3 + tone * 0.2 + fine * 0.08;
    o.r = 252 * k; o.g = 246 * k * (0.96 + tone2 * 0.05); o.b = 232 * k * (0.84 + tone2 * 0.2);
    o.h = round * 0.7 + tone * 0.5;
    o.rough = 0.86;
  });
}

/** Gefäßmuster: jeder Streifen der Textur ist ein Gefäß vom Boden (unten) bis zum Rand (oben). */
const WARE = { plain: 0, cream: 1, red: 2, band: 3, wave: 4, brown: 5, raw: 6, wet: 7 } as const;
export type Ware = keyof typeof WARE;
/** Unbemalte Höhe je Streifen (für Henkel und Innenseiten). */
const BLANK: Record<Ware, number> = { plain: 0.36, cream: 0.055, red: 0.14, band: 0.12, wave: 0.12, brown: 0.2, raw: 0.4, wet: 0.4 };
const STRIPS = 8;
const WARE_BASE = ['#d2794a', '#ecca90', '#bb5232', '#e2a066', '#dd8748', '#8a583c', '#c8a47c', '#a08468'];
/** Farbe des Musters, von weitem als Band um den Bauch. */
const WARE_INK = ['#a8583a', '#a8401f', '#f6e2b8', '#7c4426', '#5e2a1a', '#d8c4a4', '#a88a66', '#a08468'];

function wareTextures(): TexSet | null {
  if (typeof document === 'undefined') return null;
  const W = 1024, S = 256, H = S * STRIPS;
  const canvas = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const col = canvas(W, H), hei = canvas(W, H), c = col.getContext('2d')!, h = hei.getContext('2d', { willReadFrequently: true })!;
  const base = WARE_BASE;
  h.fillStyle = '#808080'; h.fillRect(0, 0, W, H);
  let rnd = 1;
  const r = () => hash01(rnd++ * 1.37);

  for (let i = 0; i < STRIPS; i++) {
    const y0 = H - (i + 1) * S;
    for (const x of [c, h]) { x.save(); x.beginPath(); x.rect(0, y0, W, S); x.clip(); x.translate(0, y0); x.lineCap = x.lineJoin = 'round'; }
    c.fillStyle = base[i]; c.fillRect(0, 0, W, S);
    // Brandwolken und Fingerspuren vom Aufbauen
    if (i < 6) for (let k = 0; k < 12; k++) {
      const x = r() * W, y = r() * S, R = 40 + r() * 90, dark = r() > 0.55;
      for (const dx of [-W, 0, W]) {
        const g = c.createRadialGradient(x + dx, y, 0, x + dx, y, R);
        g.addColorStop(0, dark ? 'rgba(70,34,20,0.20)' : 'rgba(255,214,160,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(0, 0, W, S);
      }
    }
    for (let k = 0; k < 34; k++) {
      const y = r() * S, w = 1 + r() * 4, up = r() > 0.5, a = 0.05 + r() * 0.09;
      c.fillStyle = up ? `rgba(255,240,215,${a})` : `rgba(60,30,15,${a})`; c.fillRect(0, y, W, w);
      h.fillStyle = up ? `rgba(255,255,255,${a * 1.6})` : `rgba(0,0,0,${a * 1.6})`; h.fillRect(0, y, W, w);
    }

    /** Linie malen; `cut` > 0 ritzt sie zusätzlich ein, < 0 trägt sie auf. */
    const line = (pts: Array<[number, number]>, color: string, w: number, cut = 0, closed = false) => {
      for (const [ctx, style, ww] of [[c, color, w], [h, cut > 0 ? '#202020' : '#a8a8a8', w]] as const) {
        if (ctx === h && !cut) continue;
        ctx.strokeStyle = style; ctx.lineWidth = ww; ctx.beginPath();
        pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        if (closed) ctx.closePath();
        ctx.stroke();
      }
    };
    const hline = (y: number, color: string, w: number, cut = 0) =>
      line(range(-8, W + 8, 40).map((x) => [x, y + Math.sin((x / W) * TAU * 3 + y) * 1.2] as [number, number]), color, w, cut);
    const dots = (y: number, n: number, R: number, color: string, cut = 0, off = 0) => {
      for (let k = 0; k <= n; k++) for (const ctx of cut ? [c, h] : [c]) {
        ctx.fillStyle = ctx === h ? '#181818' : color;
        ctx.beginPath(); ctx.arc(((k + off) / n) * W, y + (hash01(k + y) - 0.5) * 2, R, 0, TAU); ctx.fill();
      }
    };
    /** Laufende Spiralen: jede läuft außen in die nächste über. */
    const spirals = (n: number, yc: number, R: number, color: string, w: number, cut = 0) => {
      for (let k = -1; k <= n; k++) {
        const cx = ((k + 0.5) / n) * W, step = W / n, pts: Array<[number, number]> = [];
        for (let q = 0; q <= 60; q++) {
          const t = q / 60, a = Math.PI / 2 + t * TAU * 2.1, rr = R * (1 - t * 0.93);
          pts.push([cx + Math.cos(a) * rr, yc + Math.sin(a) * rr]);
        }
        const tail: Array<[number, number]> = [];
        for (let q = 0; q <= 16; q++) {
          const t = q / 16;
          tail.push([cx + step * 0.94 - t * step * 0.94, yc - R * 1.0 + smoothstep(t, 0, 1) * R * 2.0]);
        }
        line(tail, color, w, cut); line(pts, color, w, cut);
      }
    };
    const zig = (y0z: number, y1z: number, n: number, color: string, w: number, cut = 0) => {
      const pts: Array<[number, number]> = [];
      for (let k = -1; k <= n * 2 + 1; k++) pts.push([(k / (n * 2)) * W, k % 2 ? y0z : y1z]);
      line(pts, color, w, cut);
    };

    if (i === WARE.plain) {
      hline(52, 'rgba(110,48,26,0.75)', 7); hline(66, 'rgba(110,48,26,0.75)', 3);
      dots(84, 26, 4.5, 'rgba(96,42,24,0.8)', 1);
    } else if (i === WARE.cream) {
      const red = '#a8401f', dark = '#4a261a';
      hline(28, red, 12); hline(44, dark, 4); hline(206, dark, 4); hline(222, red, 12);
      spirals(5, 124, 52, red, 11); spirals(5, 124, 66, dark, 3);
      dots(56, 40, 3.2, dark);
    } else if (i === WARE.red) {
      const cream = '#f6e2b8';
      hline(36, cream, 6); hline(150, cream, 6);
      zig(56, 130, 10, cream, 7); zig(74, 146, 10, cream, 2.5); dots(66, 10, 6, cream, 0, 0); dots(172, 30, 4.5, cream);
    } else if (i === WARE.band) {
      const cut = '#7c4426';
      hline(34, cut, 4, 1); hline(46, cut, 4, 1);
      spirals(4, 126, 58, cut, 20); spirals(4, 126, 58, '#e2a670', 11); spirals(4, 126, 58, 'rgba(0,0,0,0)', 5, 1);
      dots(58, 46, 3.2, cut, 1);
    } else if (i === WARE.wave) {
      const dark = '#5e2a1a', cream = '#fbe6bc';
      for (const [y, color, w] of [[88, dark, 24], [88, cream, 5], [142, dark, 10], [160, cream, 6]] as const)
        line(range(-10, W + 10, 160).map((x) => [x, y + Math.sin((x / W) * TAU * 7) * 18] as [number, number]), color, w);
      hline(38, dark, 10); hline(24, cream, 5); dots(192, 22, 6, dark);
    } else if (i === WARE.brown) {
      const white = '#f3e6cc';
      hline(40, white, 4, 1); hline(148, white, 4, 1);
      for (let k = 0; k < 4; k++) zig(58 + k * 18, 92 + k * 18, 12, white, 3.4, 1);
    } else if (i === WARE.raw) {
      hline(58, 'rgba(120,100,78,0.5)', 3, 1); dots(76, 32, 4, 'rgba(110,92,72,0.7)', 1);
    }
    // Abrieb: Muster und Grund leicht fleckig
    for (let k = 0; k < 420; k++) {
      c.fillStyle = r() > 0.5 ? 'rgba(255,236,206,0.16)' : 'rgba(60,30,18,0.14)';
      c.fillRect(r() * W, r() * S, 1 + r() * 5, 1 + r() * 2.5);
      h.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.25)';
      h.fillRect(r() * W, r() * S, 1 + r() * 3, 1 + r() * 2);
    }
    c.restore(); h.restore();
  }
  // Höhen → Normalen (halbe Auflösung reicht)
  const nw = W / 2, nh = H / 2, small = canvas(nw, nh), sc = small.getContext('2d', { willReadFrequently: true })!;
  sc.drawImage(hei, 0, 0, nw, nh);
  const src = sc.getImageData(0, 0, nw, nh), out = sc.createImageData(nw, nh), d = src.data;
  for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
    const g = (xx: number, yy: number) => d[(((yy + nh) % nh) * nw + ((xx + nw) % nw)) * 4] / 255;
    const dx = (g(x + 1, y) - g(x - 1, y)) * 2.2, dy = (g(x, y + 1) - g(x, y - 1)) * 2.2, inv = 1 / Math.hypot(dx, dy, 1), k = (y * nw + x) * 4;
    out.data[k] = (-dx * inv * 0.5 + 0.5) * 255; out.data[k + 1] = (dy * inv * 0.5 + 0.5) * 255; out.data[k + 2] = (inv * 0.5 + 0.5) * 255; out.data[k + 3] = 255;
  }
  sc.putImageData(out, 0, 0);
  const tex = (cv: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  };
  return { map: tex(col, true), normalMap: tex(small, false), roughnessMap: null as unknown as THREE.Texture };
}

export interface Mats {
  daub: THREE.Material; straw: THREE.Material; wood: THREE.Material; stone: THREE.Material; ware: THREE.Material;
  wet: THREE.Material; soil: THREE.Material; plant: THREE.Material; ember: THREE.MeshBasicMaterial; glow: THREE.MeshBasicMaterial;
}
const materialCache = new WeakMap<PartMaterials, Mats>();

/** Material-Satz der Jungsteinzeit (volle Fassung). */
export const potteryMaterials = (kit: BauKit): Mats => materialsFor(partMaterials(kit));

function materialsFor(parts: PartMaterials): Mats {
  const hit = materialCache.get(parts);
  if (hit) return hit;
  const std = (tex: TexSet | null, normal: number, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({
      ...(tex ?? {}), normalScale: new THREE.Vector2(normal, normal),
      vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.75, ...o,
    });
  const daub = daubTextures(), ware = wareTextures(), { wood, stone, soil, plant } = parts;
  const mats: Mats = {
    daub: std(daub, 1.0),
    straw: std(strawTextures(), 0.9, { side: THREE.DoubleSide }),
    wood, stone, soil, plant,
    ware: std(ware, 0.9, { roughness: 0.62, side: THREE.DoubleSide }),
    wet: std(daub, 0.6, { roughness: 0.34 }),
    ember: new THREE.MeshBasicMaterial({ vertexColors: true }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  };
  materialCache.set(parts, mats);
  return mats;
}

// ── Werkzeuge ───────────────────────────────────────

/** `mono` = Fernfassung mit einem einzigen Material: Gefäße nehmen ihre Grundfarbe dann aus den Vertex-Farben. */
export interface Ctx { b: PartBin; m: Mats; fern: boolean; mono?: boolean }
/** Werkzeug der Jungsteinzeit über einem `UrzeitBuilder`: beide schreiben in dieselben Puffer. Von weitem trägt das Holz-Material alles. */
export function jung(t: UrzeitBuilder): Ctx {
  if (t.hi) return { b: t.b, m: materialsFor(t.m.parts), fern: false };
  const { wood, soil } = t.m;
  return { b: t.b, m: { daub: wood, straw: wood, wood, stone: wood, ware: wood, wet: wood, soil, plant: wood, ember: wood as THREE.MeshBasicMaterial, glow: wood as THREE.MeshBasicMaterial }, fern: true, mono: true };
}
export const WHITE = new THREE.Color(0xffffff);

/** Runder Stab entlang einer Punktfolge (Äste, Ruten, Seile, Henkel). */
export function tube({ b }: Ctx, mat: THREE.Material, pts: V[], rad: number | ((k: number) => number), seg: number, tint: THREE.Color, o: { tile?: number; up?: V; seed?: number; dark?: number; loop?: boolean; row?: number } = {}) {
  const n = pts.length, tile = o.tile ?? 0.7, len = [0];
  for (let k = 1; k < n; k++) len.push(len[k - 1] + pts[k].distanceTo(pts[k - 1]));
  const dirs = pts.map((_, k) => (o.loop && (k === 0 || k === n - 1) ? pts[1].clone().sub(pts[n - 2]) : pts[Math.min(n - 1, k + 1)].clone().sub(pts[Math.max(0, k - 1)])).normalize());
  let up = o.up ?? (Math.abs(dirs[0].y) > 0.9 ? v3(0, 0, 1) : v3(0, 1, 0));
  const fr = dirs.map((d) => {
    const side = v3(0, 0, 0).crossVectors(up, d).normalize(), top = v3(0, 0, 0).crossVectors(d, side).normalize();
    if (!o.loop) up = top;
    return { side, top };
  });
  const R = (k: number) => (typeof rad === 'number' ? rad : rad(k)), off = hash01((o.seed ?? pts[0].x * 7.1) + pts[0].z * 3.3 + pts[0].y);
  b.grid(mat, range(0, TAU, seg), range(0, n - 1, n - 1), (a, k) => ({
    p: pts[k].clone().addScaledVector(fr[k].side, Math.cos(a) * R(k)).addScaledVector(fr[k].top, Math.sin(a) * R(k)),
    uv: o.row !== undefined ? [off + len[k], o.row + Math.cos(a) * 0.002] : [off + (a / TAU) * Math.max(0.12, (TAU * R(k)) / tile), off * 3 + len[k] / tile], c: tint, s: 1 - (o.dark ?? 0) * (0.5 - 0.5 * Math.sin(a)),
  }), { closed: true });
}

/** Runde Scheibe mit Jahresringen als Stirnholz. */
export function endGrain({ b, m, fern }: Ctx, c: V, dir: V, r: number, seed: number) {
  let up = v3(0, 1, 0);
  if (Math.abs(dir.y) > 0.9) up = v3(0, 0, 1);
  const side = v3(0, 0, 0).crossVectors(up, dir).normalize(), top = v3(0, 0, 0).crossVectors(dir, side).normalize();
  const tones = [0xc89a62, 0xeed2a4, 0xc09462].map((t) => shade(t, seed, 0.06));
  const rings = fern ? 1 : 2, seg = fern ? 5 : 8;
  for (let k = 0; k < rings; k++) {
    const r0 = (k / rings) * r, r1 = ((k + 1) / rings) * r;
    for (let i = 0; i < seg; i++) {
      const at = (q: number, rr: number) => c.clone().addScaledVector(side, Math.cos((q / seg) * TAU) * rr).addScaledVector(top, Math.sin((q / seg) * TAU) * rr);
      const put = (p: V, t: THREE.Color) => b.vertex(m.stone, p, dir, side.dot(p) * 2, top.dot(p) * 2, t);
      put(at(i, r0), tones[k]); put(at(i, r1), tones[k + 1]); put(at(i + 1, r1), tones[k + 1]);
      if (k) { put(at(i, r0), tones[k]); put(at(i + 1, r1), tones[k + 1]); put(at(i + 1, r0), tones[k]); }
    }
  }
}

/** Naturbelassener Stamm mit leichter Krümmung und Stirnholz. */
export function log(x: Ctx, p: V, q: V, r0: number, r1: number, tint: number, seed: number, bend = 0.03, caps: 'both' | 'end' | 'none' = 'end') {
  const n = x.fern ? 2 : 4, L = p.distanceTo(q), d = q.clone().sub(p).normalize();
  const pts = range(0, 1, n).map((t) => p.clone().lerp(q, t).add(v3(
    (hash01(seed + 1) - 0.5) * Math.sin(t * Math.PI) + (hash01(seed + t * 9) - 0.5) * 0.3, 0, (hash01(seed + 2) - 0.5) * Math.sin(t * Math.PI),
  ).multiplyScalar(t > 0.01 && t < 0.99 ? bend * L : 0)));
  tube(x, x.m.wood, pts, (k) => lerp(r0, r1, k / n) * (1 + (hash01(seed + k * 3.1) - 0.5) * 0.14), x.fern ? 5 : 8, shade(tint, seed, 0.1), { seed });
  if (caps !== 'none') endGrain(x, q, d, r1 * 0.99, seed);
  if (caps === 'both') endGrain(x, p, d.clone().negate(), r0 * 0.99, seed + 1);
}

/** Seilwicklung um einen Knotenpunkt. */
export function lashing(x: Ctx, c: V, axis: V, r: number, seed: number, turns = 3) {
  if (x.fern) return;
  const up = Math.abs(axis.y) > 0.9 ? v3(0, 0, 1) : v3(0, 1, 0), s = v3(0, 0, 0).crossVectors(up, axis).normalize(), t = v3(0, 0, 0).crossVectors(axis, s);
  const pts = range(0, turns * TAU, turns * 7).map((a) => c.clone().addScaledVector(s, Math.cos(a) * r).addScaledVector(t, Math.sin(a) * r).addScaledVector(axis, (a / TAU - turns / 2) * 0.024));
  tube(x, x.m.wood, pts, 0.013, 4, shade(ROPE, seed, 0.1), { tile: 0.2, seed });
}

/** Einzelner Strohhalm als schmales, spitz zulaufendes Band. */
export function stalk({ b, m }: Ctx, p: V, q: V, side: V, n: V, w: number, c: THREE.Color, k0 = 1, k1 = 1) {
  const s = side.clone().multiplyScalar(w / 2), t = side.clone().multiplyScalar(w * 0.22), u = hash01(p.x * 31 + p.z * 17);
  const put = (a: V, k: number, v: number, uu: number) => b.vertex(m.straw, a, n, u + uu, v, c, k);
  const a = p.clone().sub(s), d = p.clone().add(s), e = q.clone().add(t), f = q.clone().sub(t);
  put(a, k0, 0, 0); put(d, k0, 0, 0.01); put(e, k1, 0.3, 0.01);
  put(a, k0, 0, 0); put(e, k1, 0.3, 0.01); put(f, k1, 0.3, 0);
}

// ── Gefäße ──────────────────────────────────────────
export type Profile = Array<[number, number]>; // [Radius, Höhe] bezogen auf Höhe 1
export const SHAPES: Record<string, Profile> = {
  amphora: [[0.16, 0], [0.21, 0.04], [0.33, 0.24], [0.39, 0.45], [0.36, 0.63], [0.24, 0.77], [0.165, 0.85], [0.17, 0.93], [0.22, 1]],
  jar: [[0.22, 0], [0.28, 0.04], [0.43, 0.28], [0.48, 0.52], [0.43, 0.74], [0.32, 0.86], [0.3, 0.92], [0.35, 1]],
  kumpf: [[0.2, 0], [0.34, 0.06], [0.56, 0.3], [0.62, 0.55], [0.56, 0.82], [0.5, 1]],
  bowl: [[0.35, 0], [0.42, 0.05], [0.8, 0.35], [1.08, 0.72], [1.2, 1]],
  beaker: [[0.2, 0], [0.24, 0.05], [0.31, 0.25], [0.3, 0.42], [0.25, 0.58], [0.27, 0.78], [0.35, 1]],
  jug: [[0.22, 0], [0.27, 0.04], [0.4, 0.26], [0.42, 0.44], [0.33, 0.62], [0.21, 0.76], [0.19, 0.86], [0.23, 1]],
};

function smoothProfile(p: Profile, n: number): Profile {
  const curve = new THREE.CatmullRomCurve3(p.map(([r, y]) => v3(r, y, 0)), false, 'centripetal');
  return range(0, 1, n).map((t) => { const q = curve.getPoint(t); return [q.x, q.y] as [number, number]; });
}

export interface PotOpts { handles?: number; tint?: number; tilt?: number; ry?: number; lying?: boolean; squash?: number }
/** Gefäß mit Wandstärke, gerundetem Rand, dunklem Inneren und Ösenhenkeln. */
export function pot(x: Ctx, shape: keyof typeof SHAPES, ware: Ware, at: V, h: number, seed: number, o: PotOpts = {}) {
  const { b, m, fern } = x, rows = fern ? (h > 0.4 ? 5 : 4) : h > 0.4 ? 13 : 9, seg = fern ? (h > 0.4 ? 9 : 7) : h > 0.6 ? 26 : h > 0.4 ? 22 : 16;
  const prof = smoothProfile(SHAPES[shape], rows), wall = clamp(0.03 / h, 0.03, 0.09), tint = shade(o.tint ?? 0xffffff, seed, 0.07);
  const band = tint.clone();
  if (x.mono) { tint.multiply(new THREE.Color(WARE_BASE[WARE[ware]])); band.multiply(new THREE.Color(WARE_INK[WARE[ware]])); } 
  const rim = prof[prof.length - 1], len = [0];
  for (let i = 1; i < prof.length; i++) len.push(len[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const strip = WARE[ware], V0 = (t: number) => (strip + 0.03 + t * 0.94) / STRIPS, uo = hash01(seed);
  const wob = (a: number, y: number) => 1 + (Math.sin(a * 2 + seed) * 0.012 + Math.sin(a * 3 + seed * 2 + y * 3) * 0.008);
  const local = o.lying ? frame(at, o.ry ?? 0, 0, Math.PI / 2 - 0.12) : frame(at, o.ry ?? hash01(seed + 3) * TAU, o.tilt ?? 0);
  b.within(local, () => {
    b.grid(m.ware, range(0, TAU, seg), range(0, rows, rows), (a, k) => ({
      p: pol(a, prof[k][0] * h * wob(a, prof[k][1]), prof[k][1] * h), uv: [uo + a / TAU, V0(len[k] / len[rows])], c: x.mono && k === rows - 2 ? band : tint, s: 0.78 + 0.22 * smoothstep(prof[k][1], 0, 0.3),
    }), { closed: true });
    // Rand und Innenseite
    const inner: Profile = [[rim[0], rim[1]], [rim[0] - wall * 0.35, rim[1] + wall * 0.35], [rim[0] - wall, rim[1]]];
    for (let i = rows - 1; i >= 1; i -= 2) inner.push([Math.max(0.02, prof[i][0] - wall), prof[i][1] + (i < 3 ? wall : 0)]);
    inner.push([0.002, prof[1][1] + wall]);
    b.grid(m.ware, range(0, TAU, seg), range(0, inner.length - 1, inner.length - 1), (a, k) => ({
      p: pol(a, inner[k][0] * h * wob(a, 1), inner[k][1] * h), uv: [uo + a / TAU, V0(k < 3 ? 0.98 : BLANK[ware]) + k * 0.0004], c: tint, s: k < 3 ? 1.04 : lerp(0.8, 0.3, clamp((rim[1] - inner[k][1]) * 1.6, 0, 1)),
    }), { closed: true });
    if (fern) return;
    const nH = o.handles ?? 0;
    const rAt = (y: number) => { for (let i = 1; i <= rows; i++) if (prof[i][1] >= y) return lerp(prof[i - 1][0], prof[i][0], (y - prof[i - 1][1]) / Math.max(1e-5, prof[i][1] - prof[i - 1][1])); return rim[0]; };
    for (let i = 0; i < nH; i++) {
      const a = (i / nH) * TAU + 0.4, [ya, yb, out] = shape === 'jug' ? [0.9, 0.5, 0.17] : shape === 'amphora' ? [0.84, 0.6, 0.12] : [0.7, 0.54, 0.09];
      const pts = range(0, 1, 7).map((t) => pol(a, (lerp(rAt(ya), rAt(yb), t) - 0.015 + Math.sin(t * Math.PI) * out) * h, lerp(ya, yb, t) * h));
      tube(x, m.ware, pts, (k) => h * 0.032 * (1 + 0.5 * Math.pow(Math.abs(k / 3.5 - 1), 3)), 7, tint, { row: V0(BLANK[ware]) });
    }
  });
}

/** Gebogene Scherbe eines Gefäßes. */
export function shard({ b, m }: Ctx, at: V, h: number, ware: Ware, seed: number) {
  const a0 = hash01(seed) * 5, da = 0.5 + hash01(seed + 1) * 0.7, k0 = 0.3 + hash01(seed + 2) * 0.3, dk = 0.25 + hash01(seed + 3) * 0.15, R = h * 0.42;
  b.within(frame(at, hash01(seed + 4) * TAU, Math.PI / 2 + (hash01(seed + 5) - 0.5) * 0.7).multiply(frame(v3(0, -h * (k0 + dk / 2), -R * 0.94), -(a0 + da / 2) * 0)), () => {
    for (const side of [0, 1]) b.grid(m.ware, range(-da / 2, da / 2, 4), range(k0, k0 + dk, 2), (a, t) => {
      const j = (hash01(seed + a * 7 + t * 13) - 0.5) * 0.12;
      return { p: pol(a + (t - k0) * 0.3, R - side * 0.018, (t + (Math.abs(a) > da * 0.4 || t < k0 + 0.02 ? j : 0)) * h), uv: [(a0 + a) / TAU, (WARE[ware] + (side ? BLANK[ware] : t)) / STRIPS], c: shade(0xffffff, seed, 0.1), s: side ? 0.8 : 1 };
    }, { flip: side === 1 });
  });
}

/** Umriss mit runden Ecken; s = Bogenlänge ab der Mitte der Vorderseite (nach rechts laufend). */
export class Outline {
  readonly L: number;
  constructor(readonly a: number, readonly b: number, readonly r: number) {
    this.L = 4 * (a - r) + 4 * (b - r) + TAU * r;
  }
  at(s: number): { x: number; z: number; nx: number; nz: number } {
    const { a, b, r, L } = this, w = a - r, d = b - r, q = (Math.PI / 2) * r;
    let t = ((s % L) + L) % L;
    const arc = (cx: number, cz: number, a0: number, l: number) => { const g = a0 + l / r; return { x: cx + Math.sin(g) * r, z: cz + Math.cos(g) * r, nx: Math.sin(g), nz: Math.cos(g) }; };
    if (t < w) return { x: t, z: b, nx: 0, nz: 1 }; t -= w;
    if (t < q) return arc(w, d, 0, t); t -= q;
    if (t < 2 * d) return { x: a, z: d - t, nx: 1, nz: 0 }; t -= 2 * d;
    if (t < q) return arc(w, -d, Math.PI / 2, t); t -= q;
    if (t < 2 * w) return { x: w - t, z: -b, nx: 0, nz: -1 }; t -= 2 * w;
    if (t < q) return arc(-w, -d, Math.PI, t); t -= q;
    if (t < 2 * d) return { x: -a, z: -d + t, nx: -1, nz: 0 }; t -= 2 * d;
    if (t < q) return arc(-w, d, Math.PI * 1.5, t); t -= q;
    return { x: -w + t, z: b, nx: 0, nz: 1 };
  }
}
/** Flechtwerk zwischen Stecken; `at(s, y, off)` liefert den Punkt auf der Fläche. */
export function wattle(x: Ctx, at: (s: number, y: number, off: number) => V, s0: number, s1: number, y0: number, y1: number, gap: number, r: number, seed: number, step = 2.05) {
  if (x.fern) return;
  const n = Math.max(2, Math.round((s1 - s0) / gap)), dy = r * step, rows = Math.round((y1 - y0) / dy);
  for (let i = 0; i <= n; i++) {
    const s = lerp(s0, s1, i / n);
    tube(x, x.m.wood, range(y0 - 0.02, y1 + 0.03 + hash01(seed + i) * 0.05, 3).map((y) => at(s, y, 0)), r * 1.35, 6, shade(POLE_DARK, seed + i, 0.12));
  }
  for (let j = 0; j < rows; j++) {
    const y = y0 + (j + 0.5) * dy, k = n * 2, c = shade(WITHY[Math.floor(hash01(seed + j * 3) * 4)], seed + j, 0.16), sag = (hash01(seed + j) - 0.5) * r;
    const pts = range(0, k, k).map((q) => at(lerp(s0, s1, q / k) + (q === 0 ? -0.03 - hash01(j + seed) * 0.05 : q === k ? 0.03 + hash01(j + seed + 9) * 0.05 : 0), y + sag + Math.sin(q * 0.7 + j) * r * 0.3, Math.cos((q / 2) * Math.PI + (j % 2) * Math.PI) * r * 1.7));
    tube(x, x.m.wood, pts, r * (0.85 + hash01(seed + j * 7) * 0.3), 4, c, { tile: 0.35, seed: seed + j });
  }
}

// ── Strohdach ───────────────────────────────────────

export interface ThatchOpts { S: number; closed: boolean; courses: number; run: number; thick: number; seed: number; weight?: (t: number) => number; /** Anteil der einzelnen Halme (1 = volle Dichte). */ density?: number; /** Rasterweite der Flächen in Metern (große Dächer: gröber). */ cell?: number }
/**
 * Strohdach auf einer Grundfläche `base(s, t)` (t = 0 Traufe, 1 First): gestufte Lagen mit ausgefranster Unterkante,
 * dazu einzelne Halme an jeder Kante und lose auf der Fläche.
 */
export function thatch(x: Ctx, base: (s: number, t: number) => V, o: ThatchOpts) {
  const { b, m, fern } = x, { S, closed, courses, run, thick, seed } = o, e = 0.004, fat = Math.pow(1 / (o.density ?? 1), 0.8);
  const normal = (s: number, t: number) => {
    const tt = clamp(t, e, 1 - e), ss = closed ? s : clamp(s, e * S, S - e * S);
    return base(ss + e * S, tt).sub(base(ss - e * S, tt)).cross(base(ss, tt + e).sub(base(ss, tt - e))).normalize();
  };
  /** Rauschen aus der Lage an der Traufe: nahtlos rundum. */
  const field = (s: number, t: number, f: number, n: number) => { const p = base(s, 0); return soft((p.x + 9) * f + t * run * f * 0.6, (p.z + 9) * f + t * run * f, n); };
  const top = (s: number, t: number, lift: number) => {
    const nudge = (field(s, t, 2.1, 101) - 0.5) * 0.07;
    return base(s, t).addScaledVector(normal(s, t), thick * smoothstep(t, -0.1, 0.06) + lift + nudge);
  };
  const tone = (s: number, t: number, k: number) => {
    const c = pick(STRAW, k + seed);
    if (fern) c.lerp(new THREE.Color(STRAW[2]), 0.35).multiplyScalar(1.06); // ersetzt die hellen Halme der Nahfassung
    const old = smoothstep(field(s, t, 1.0, 102), 0.5, 0.85);
    c.lerp(new THREE.Color(0xbe9c70), old * 0.5);
    c.lerp(new THREE.Color(0xa8a860), smoothstep(field(s, t, 1.8, 103), 0.76, 0.98) * 0.3 * (1 - t));
    return c;
  };
  const cols = Math.round(S / (fern ? (o.cell ? 1.15 : 0.7) : o.cell ?? 0.16)), coarse = !!o.cell, us = range(0, S, cols), dt = 1 / courses;
  const jag = (s: number, j: number) => (field(s, j, 7, 104) - 0.5) * 0.13 / run + (field(s, j, 1.6, 105) - 0.5) * 0.12 / run;
  for (let j = 0; j < courses; j++) {
    const t0 = j * dt, t1 = Math.min(1, t0 + dt * 1.25), lift = j ? 0.085 : 0.03;
    const edge = (s: number) => (j ? t0 + jag(closed && s >= S ? 0 : s, j) : t0);
    b.grid(m.straw, us, fern ? [0, 1] : [0, 0.12, 0.45, 1], (s, q) => {
      const t = lerp(edge(s), t1, q);
      return { p: top(s, t, lerp(lift, 0.0, Math.pow(q, 0.8)) - (q === 0 ? 0.018 : 0)), uv: [s / 0.62 + j * 0.37, (t * run) / 0.9 + j * 0.21], c: tone(s, t, 0), s: lerp(1.05, 0.72, q) };
    }, { closed });
    // Stirnseite der Lage
    if (j) b.grid(m.straw, us, [0, 1], (s, q) => ({ p: top(s, edge(s) + (q ? 0 : 0.012), q ? lift - 0.018 : -0.02), uv: [s / 0.62, q * 0.1], c: tone(s, t0, 0), s: q ? 0.88 : 0.55 }), { closed });
    if (fern) continue;
    // Halme an der Kante
    const w = (o.weight?.(t0) ?? 1) * (o.density ?? 1), n = Math.round((S * w) / (j ? 0.0215 : 0.017));
    for (let i = 0; i < n; i++) {
      const k = seed + j * 997 + i, s = ((i + hash01(k)) / n) * S, up = 0.05 + hash01(k + 1) * 0.16, dn = 0.025 + hash01(k + 2) * (j ? 0.085 : 0.12);
      const t = edge(s), nn = normal(s, Math.max(t, 0.01)), skew = (hash01(k + 3) - 0.5) * 0.09;
      const p = top(s, t + up / run, lift * (1 - up * 2.2) + 0.008 + hash01(k + 4) * 0.014), a = top(s + skew / (o.weight?.(t0) ?? 1), t, lift + 0.004 + hash01(k + 4) * 0.018);
      const dir = a.clone().sub(p).normalize(), q = a.addScaledVector(dir, dn).add(v3(0, -dn * 0.22, 0)), side = v3(0, 0, 0).crossVectors(dir, nn).normalize();
      stalk(x, p, q, side, nn, (0.013 + hash01(k + 5) * 0.011) * fat, tone(s, t, k), 0.86, 1.12);
    }
    // lose Halme auf der Fläche
    const loose = Math.round(n * 0.34);
    for (let i = 0; i < loose; i++) {
      const k = seed + j * 1409 + i * 3, s = hash01(k + 6) * S, t = lerp(t0 + 0.02, Math.min(0.99, t0 + dt), hash01(k + 7)), l = 0.1 + hash01(k + 8) * 0.18;
      const q = (t - t0) / (t1 - t0), h = lerp(lift, 0, Math.pow(clamp(q, 0, 1), 0.8)) + 0.012, nn = normal(s, t);
      const p = top(s, Math.min(1, t + (l * 0.5) / run), h), a = top(s + (hash01(k + 9) - 0.5) * 0.12, t - (l * 0.5) / run, h + 0.012 + hash01(k) * 0.02);
      stalk(x, p, a, v3(0, 0, 0).crossVectors(a.clone().sub(p), nn).normalize(), nn, 0.012 + hash01(k + 5) * 0.01, tone(s, t, k), 0.95, 1.12);
    }
  }
  // Untersicht und dicke, runde Traufkante
  b.grid(m.straw, us, range(0, 1, fern ? (coarse ? 1 : 2) : coarse ? 3 : 6), (s, t) => ({ p: base(s, t), uv: [s / 0.62, (t * run) / 0.9], c: pick(STRAW, seed), s: 0.62 }), { closed, flip: true });
  b.grid(m.straw, us, range(0, 1, fern ? 1 : coarse ? 3 : 4), (s, q) => {
    const a = q * Math.PI * 0.5, p = base(s, 0), z = top(s, 0, 0.012), out = base(s, 0).sub(base(s, 0.03)).normalize();
    return { p: p.lerp(z, 1 - Math.cos(a)).addScaledVector(out, Math.sin(q * Math.PI) * 0.045), uv: [s / 0.62, q * 0.2], c: tone(s, 0, 0), s: lerp(0.55, 0.95, q) };
  }, { closed });
  if (!closed) for (const [s, flip] of [[0, true], [S, false]] as const) {
    // Ortgang: Stirnseite plus überstehende Halme
    b.grid(m.straw, [0, 1], range(0, 1, courses * 2), (q, t) => ({ p: q ? base(s, t) : top(s, t, 0.03), uv: [q * 0.3, (t * run) / 0.9], c: tone(s, t, 0), s: q ? 0.6 : 0.9 }), { flip });
    if (fern) continue;
    for (let i = 0; i < run * 60; i++) {
      const k = seed + i * 7 + s, t = hash01(k), h = hash01(k + 1), p = base(s, t).lerp(top(s, t, 0.05), h), dir = base(s, Math.max(0, t - 0.05)).sub(base(s, t)).normalize();
      const out = v3(0, 0, 0).crossVectors(normal(s, t), dir).normalize().multiplyScalar(flip ? 1 : -1);
      if (out.dot(base(S / 2, t).sub(base(s, t))) > 0) out.negate();
      stalk(x, p, p.clone().addScaledVector(dir, 0.12 + h * 0.1).addScaledVector(out, 0.02 + hash01(k + 3) * 0.05), normal(s, t), out, 0.014, tone(s, t, k), 0.8, 1.05);
    }
  }
}

// ── Lehmwände ───────────────────────────────────────

/** Punkt auf einer Wand: `s` = Meter entlang (von außen gesehen nach rechts), `y` = Höhe, `off` nach außen. */
export type WallSurface = (s: number, y: number, off?: number) => V;
export interface Hole { s: number; y: number; w: number; h: number; door?: boolean }
export interface DaubWallOpts {
  s0: number; s1: number;
  /** Oberkante, darf entlang der Wand wechseln (Giebel). */
  top: number | ((s: number) => number);
  seed: number; tint?: number; holes?: Hole[]; closed?: boolean;
  /** Stellen mit abgeplatztem Putz, darunter liegt Flechtwerk. */
  bare?: Array<{ s: number; y: number; rs: number; ry: number }>;
  /** Abstand der halb eingeputzten Pfosten, 0 = keine. */
  posts?: number;
  /** Bunter Sockelstreifen bis zu dieser Höhe. */
  dado?: [height: number, color: number];
  /** Rasterweite in Metern (große Häuser: gröber). */
  cell?: number;
  /** true = keine Feldsteine am Fuß (Speicher auf Pfählen). */
  footless?: boolean;
}

/** Gerade Wand von `a` nach `b` (von außen gesehen nach rechts). */
export function flatWall(a: V, b: V): WallSurface {
  const d = b.clone().sub(a).normalize(), n = v3(-d.z, 0, d.x);
  return (s, y, off = 0) => a.clone().addScaledVector(d, s).addScaledVector(n, off).setY(a.y + y);
}
/** Runde Wand um die Mitte `c`; `s` = 0 liegt vorn (+Z). */
export const roundWall = (c: V, r: number): WallSurface => (s, y, off = 0) => v3(c.x + Math.sin(s / r) * (r + off), c.y + y, c.z + Math.cos(s / r) * (r + off));

/** Verputzte Wand mit echten Öffnungen, Laibungen, warmem Innenraum, Pfosten, Feldsteinen am Fuß und freiliegendem Flechtwerk. */
export function daubWall(x: Ctx, at: WallSurface, o: DaubWallOpts) {
  const { b, m, fern } = x, { s0, s1, seed } = o, holes = o.holes ?? [], bare = o.bare ?? [], T = 0.26, topAt = typeof o.top === 'number' ? () => o.top as number : o.top;
  const H = typeof o.top === 'number' ? o.top : Math.max(...range(s0, s1, 40).map(topAt)), warm = new THREE.Color(o.tint ?? DAUB), pale = warm.clone().lerp(new THREE.Color(0xfff6e0), 0.45), deep = new THREE.Color(0xd6a872), dado = o.dado && new THREE.Color(o.dado[1]);
  const inHole = (s: number, y: number) => holes.some((q) => Math.abs(s - q.s) < q.w / 2 && y > q.y && y < q.y + q.h);
  const open = (s: number, y: number) => {
    let k = 0;
    for (const q of bare) {
      const ds = (s - q.s) / q.rs, dy = (y - q.y) / q.ry;
      if (Math.abs(ds) < 1.6 && Math.abs(dy) < 1.6) k = Math.max(k, 1 - smoothstep(Math.hypot(ds, dy) + (soft(s * 9 + 40, y * 9 + 40 + seed, 91) - 0.5) * 0.55 + (soft(s * 24 + 80, y * 24 + 80, 92) - 0.5) * 0.25, 0.86, 1.02));
    }
    return k;
  };
  const ss: number[] = [];
  for (let s = s0; s < s1 - 0.02;) { ss.push(s); s += fern ? 1.1 : bare.some((q) => Math.abs(s - q.s) < q.rs * 1.35) ? 0.06 : o.cell ?? 0.24; }
  ss.push(s1);
  const us = withEdges(ss, holes.flatMap((q) => [q.s - q.w / 2, q.s + q.w / 2])), low = fern ? [] : bare.flatMap((q) => range(q.y - q.ry * 1.3, q.y + q.ry * 1.3, Math.ceil((q.ry * 2.6) / 0.06)));
  const vs = [...new Set([...withEdges(range(0, H, fern ? (o.cell ? 1 : 3) : Math.ceil(H / (o.cell ?? 0.24))), [...holes.flatMap((q) => [q.y, q.y + q.h]), ...(o.dado ? [o.dado[0] - 0.012, o.dado[0] + 0.012] : [])]), ...low.filter((y) => y > 0 && y < H)])].sort((p, q) => p - q).filter((y, i, all) => i === 0 || y - all[i - 1] > 1e-3);
  b.grid(m.daub, us, vs, (s, yy) => {
    const y = Math.min(yy, topAt(s)), k = fern ? 0 : open(s, y), n1 = soft(s * 1.1 + 30 + seed, y * 1.5 + 30, 95), bump = fern ? 0 : (soft(s * 1.7 + 20 + seed, y * 1.7 + 20, 93) - 0.5) * 0.09 + (soft(s * 5 + 50, y * 5 + 50 + seed, 94) - 0.5) * 0.03;
    const c = warm.clone().lerp(pale, smoothstep(n1, 0.35, 0.8) * 0.8).lerp(deep, (1 - smoothstep(y, 0.02, 0.5)) * 0.5);
    if (dado && y < o.dado![0]) c.copy(dado).multiplyScalar(0.9 + 0.2 * n1);
    return { p: at(s, y, lerp(bump, -0.14, k) + 0.08 * Math.pow(1 - clamp(y / 0.35, 0, 1), 2)), uv: [s / 1.3, y / 1.3], c: c.lerp(deep, k * 0.8), s: (0.84 + 0.16 * smoothstep(y, 0, 0.35)) * (1 - 0.3 * smoothstep(y, topAt(s) - 0.4, topAt(s))) * (1 - 0.35 * k) };
  }, { skip: inHole });
  for (const q of bare) wattle(x, (s, y, off) => at(s, y, off - 0.075), q.s - q.rs * 1.12, q.s + q.rs * 1.12, Math.max(0.02, q.y - q.ry * 1.12), q.y + q.ry * 1.12, 0.21, 0.024, seed + q.s * 10);
  holes.forEach((q, i) => {
    const l = q.s - q.w / 2, r = q.s + q.w / 2, y1 = q.y + q.h, D = q.door ? 0.55 : T;
    // Dahinter glimmt der Herd: dunkel am Rand, warm in der Mitte
    const glow = [new THREE.Color(0x1c120d), new THREE.Color(0x5a3018)];
    b.grid(m.ember, range(l, r, fern ? 1 : 4), range(q.y, y1, fern ? 1 : 4), (s, y) => ({ p: at(s, y, -D), uv: [s, y], c: glow[0].clone().lerp(glow[1], (1 - Math.abs(s - q.s) / (q.w * 0.5)) * (0.35 + 0.65 * (1 - Math.abs(y - q.y - q.h * 0.4) / (q.h * 0.6))) + (fern ? 0.4 : 0)) }));
    if (fern) return;
    b.quad(m.daub, at(l, q.y, 0.03), at(l, q.y, -D), at(l, y1, -D), at(l, y1, 0.03), warm, 1.3, [0, 0], [0.78, 0.78]);
    b.quad(m.daub, at(r, q.y, -D), at(r, q.y, 0.03), at(r, y1, 0.03), at(r, y1, -D), warm, 1.3, [0, 0], [0.78, 0.78]);
    b.quad(m.daub, at(l, y1, 0.03), at(l, y1, -D), at(r, y1, -D), at(r, y1, 0.03), warm, 1.3, [0, 0], [0.6, 0.6]);
    if (q.door) return;
    b.quad(m.daub, at(l, q.y, -D), at(l, q.y, 0.03), at(r, q.y, 0.03), at(r, q.y, -D), warm, 1.3);
    // Fenster: runder Lehmwulst und Rutengitter
    const pw = (k: number) => Math.sign(k) * Math.pow(Math.abs(k), 0.6), n = at(q.s, q.y, 1).sub(at(q.s, q.y, 0));
    tube(x, m.daub, range(0, TAU, o.cell ? 14 : 20).map((a) => at(q.s + pw(Math.cos(a)) * (q.w / 2 + 0.03), q.y + q.h / 2 + pw(Math.sin(a)) * (q.h / 2 + 0.03), 0.02)), (k) => 0.062 + hash01((k % (o.cell ? 14 : 20)) + seed) * 0.012, o.cell ? 6 : 8, pale, { tile: 1.3, loop: true, up: n });
    for (let k = 1; k < 4; k++) tube(x, m.wood, [at(l + (k / 4) * q.w, q.y - 0.02, -0.06), at(l + (k / 4) * q.w, y1 + 0.02, -0.06)], 0.017, 6, shade(WITHY[0], seed + k + i, 0.1));
    for (let k = 1; k < 3; k++) tube(x, m.wood, [at(l - 0.02, q.y + (k / 3) * q.h, -0.035), at(r + 0.02, q.y + (k / 3) * q.h, -0.035)], 0.016, 6, shade(WITHY[2], seed + k + i, 0.1));
  });
  const doors = holes.filter((q) => q.door);
  if (o.posts) {
    const n = Math.max(1, Math.round((s1 - s0) / o.posts));
    for (let i = 0; i <= n - (o.closed ? 1 : 0); i++) { const s = lerp(s0, s1, i / n); if (!holes.some((q) => Math.abs(s - q.s) < q.w / 2 + 0.16)) log(x, at(s, -0.05, 0.03), at(s, topAt(s) - 0.02, 0.0), 0.115, 0.1, POLE, seed + i * 3, 0.01, 'none'); }
  }
  const N = o.footless ? 0 : Math.round((s1 - s0) / (fern ? (o.cell ? 1.6 : 0.85) : o.cell ? 0.42 : 0.33));
  for (let i = 0; i < N; i++) {
    const s = lerp(s0, s1, (i + 0.3 + hash01(seed + i) * 0.4) / N), r = (fern ? 0.3 : o.cell ? 0.19 : 0.155) + hash01(seed + i + 4) * 0.06, p = at(s, 0.04, 0.12), n = at(s, 0, 1).sub(at(s, 0, 0));
    if (!doors.some((q) => Math.abs(s - q.s) < q.w / 2 + 0.2)) b.within(frame(p, Math.atan2(n.x, n.z)), () => b.blob(m.stone, v3(0, 0, 0), r * 1.2, fern ? 0.14 : r * 0.78, fern ? 0.16 : r * 0.8, pick(STONES, seed + i * 3), seed + i, 0.8, 0.06, fern && o.cell ? 6 : o.cell ? 8 : 9, o.cell ? 4 : 5));
  }
}

/** Türrahmen aus zwei Pfosten und Sturz, mit Seil gebunden, davor ein Trittstein. */
export function doorFrame(x: Ctx, at: WallSurface, q: Hole, seed: number, r = 0.1) {
  const l = q.s - q.w / 2 - 0.03, e = q.s + q.w / 2 + 0.03, H = q.y + q.h, n = at(q.s, 0, 1).sub(at(q.s, 0, 0)), d = at(q.s + 0.5, 0).sub(at(q.s - 0.5, 0)).normalize();
  for (const s of [l, e]) log(x, at(s, q.y - 0.06, 0.05), at(s, H + 0.2, 0.05), r, r * 0.88, POLE, seed + s, 0.012);
  log(x, at(l - 0.28, H + 0.06, 0.13), at(e + 0.28, H + 0.09, 0.13), r * 0.95, r * 0.86, POLE, seed + 4, 0.012, 'both');
  for (const s of [l, e]) lashing(x, at(s, H + 0.07, 0.1), d, r * 1.25, seed + s + 5, 5);
  x.b.within(frame(at(q.s, q.y + 0.01, 0.34), Math.atan2(n.x, n.z)), () => x.b.blob(x.m.stone, v3(0, 0, 0), q.w * 0.62, 0.07, 0.3, shade(STONES[1], seed), seed, 0.6, 0.04, 16, 5));
}

// ── Malerei auf Lehm ────────────────────────────────

/** Gemaltes Band entlang der Punkte (s, y). */
export function daubLine({ b, m, fern }: Ctx, at: WallSurface, pts: Array<[number, number]>, w: number, color: number, seed = 0) {
  if (fern) return;
  const c = shade(color, seed, 0.05), side = pts.map(([s, y], i) => {
    const a = pts[Math.max(0, i - 1)], z = pts[Math.min(pts.length - 1, i + 1)], dx = z[0] - a[0], dy = z[1] - a[1], l = Math.hypot(dx, dy) || 1, ww = (w / 2) * (0.82 + hash01(seed + i) * 0.36);
    return [at(s - (dy / l) * ww, y + (dx / l) * ww, 0.062), at(s + (dy / l) * ww, y - (dx / l) * ww, 0.062)];
  });
  for (let i = 0; i < pts.length - 1; i++) b.quad(m.daub, side[i][1], side[i + 1][1], side[i + 1][0], side[i][0], c, 1.2, [i * 0.03, 0]);
}
export function daubSpiral(x: Ctx, at: WallSurface, s: number, y: number, R: number, color: number, o: { turns?: number; dir?: 1 | -1; w?: number } = {}) {
  const n = o.turns ?? 2.2, dir = o.dir ?? 1;
  daubLine(x, at, range(0, 1, Math.round(n * 20)).map((t) => { const a = Math.PI / 2 + dir * t * TAU * n, r = R * (1 - t * 0.92); return [s + Math.cos(a) * r, y + Math.sin(a) * r]; }), o.w ?? R * 0.2, color, s * 7);
}
/** Waagerechter Streifen von `s0` bis `s1`; `off` lässt Stellen aus (Türen, Fenster). */
export function daubStripe(x: Ctx, at: WallSurface, s0: number, s1: number, y: number, w: number, color: number, off: (s: number) => boolean = () => false, zig = 0, pitch = 0.3) {
  const n = Math.max(2, Math.round((s1 - s0) / (zig ? pitch / 2 : 0.24))), p = (i: number): [number, number] => [lerp(s0, s1, i / n), y + (zig ? (i % 2 ? zig : -zig) : 0.008 * Math.sin(i))];
  for (let i = 0; i < n; i++) if (!off(p(i)[0]) && !off(p(i + 1)[0])) daubLine(x, at, [p(i), p(i + 1)], w, color, i);
}
export function daubDots(x: Ctx, at: WallSurface, s0: number, s1: number, y: number, r: number, gap: number, color: number, off: (s: number) => boolean = () => false) {
  if (x.fern) return;
  const n = Math.round((s1 - s0) / gap), c = new THREE.Color(color);
  for (let i = 0; i <= n; i++) {
    const s = lerp(s0, s1, i / n), nn = at(s, y, 1).sub(at(s, y, 0));
    if (!off(s)) for (let k = 0; k < 7; k++) for (const q of [at(s, y, 0.064), at(s + Math.cos((k / 7) * TAU) * r, y + Math.sin((k / 7) * TAU) * r, 0.064), at(s + Math.cos(((k + 1) / 7) * TAU) * r, y + Math.sin(((k + 1) / 7) * TAU) * r, 0.064)]) x.b.vertex(x.m.daub, q, nn, s, y, c);
  }
}

// ── Zäune, Öfen, Firste ─────────────────────────────

/** Niedriger Flechtzaun entlang `path(0…1)`, sparsam gebaut für lange Strecken; ab und zu ein Gefäß auf einem Pfosten. */
export function hurdle(x: Ctx, path: (k: number) => V, len: number, h: number, seed: number, pots = false) {
  const { b, m, fern } = x, n = Math.max(2, Math.round(len / 0.72)), rows = Math.round(h / 0.14), side = (k: number) => { const d = path(Math.min(1, k + 0.01)).sub(path(Math.max(0, k - 0.01))).normalize(); return v3(-d.z, 0, d.x); };
  for (const f of [-1, 1]) b.grid(m.wood, range(0, 1, fern ? Math.ceil(n / 4) : n * 2), fern ? [0, rows] : range(0, rows, rows * 2), (k, y) => {
    const wave = fern ? 0 : Math.sin(k * n * Math.PI + Math.PI / 2 + Math.floor(y) * Math.PI) * Math.sin((y % 1) * Math.PI);
    return { p: path(k).addScaledVector(side(k), f * 0.024 + wave * 0.045).add(v3(0, 0.03 + (y / rows) * h * (1 + 0.05 * Math.sin(k * n * 0.8 + seed)), 0)), uv: [y * 0.05, k * len], c: shade(WITHY[(Math.floor(y) * 3 + seed) % 4], seed + Math.floor(y), 0.12), s: fern ? 0.95 : 1.0 + f * wave * 0.15 - (y % 1 === 0 ? 0.42 : 0) };
  }, { flip: f < 0 });
  for (let i = 0; i <= n; i += fern ? 6 : 1) { const p = path(i / n), H = h + 0.1 + hash01(seed + i) * 0.14; tube(x, m.wood, [p.clone().add(v3(0, -0.05, 0)), p.clone().add(v3(0, H, 0)), p.clone().add(v3(0, H + 0.02, 0))], (k) => (k > 1 ? 0.004 : 0.045), fern ? 4 : 7, shade(POLE, seed + i, 0.1), { seed: seed + i }); if (pots && !fern && i % 9 === 4) b.within(frame(p.clone().add(v3(0, H + 0.12, 0)), 0, Math.PI), () => pot(x, 'kumpf', (['red', 'band', 'wave'] as const)[i % 3], v3(0, -0.07, 0), 0.24, seed + i)); }
}

/** Strohwulst auf dem First entlang `spine`, darüber gekreuzte Reiter; `across` = Querrichtung. */
export function ridgeRoll(x: Ctx, spine: (k: number) => V, across: V, r: number, pairs: number, seed: number) {
  const { m, fern } = x, pts = range(0, 1, fern ? 3 : 14).map(spine);
  tube(x, m.straw, pts, (k) => r * (1 + (hash01(k + seed) - 0.5) * 0.12), fern ? 5 : 12, shade(STRAW[1], seed), { tile: 0.7, dark: 0.3 });
  tube(x, m.straw, pts.map((p) => p.clone().add(v3(0, r * 0.66, 0))), (k) => r * 0.58 * (1 + (hash01(k + seed + 9) - 0.5) * 0.12), fern ? 5 : 10, shade(STRAW[2], seed), { tile: 0.7, dark: 0.3 });
  for (const e of [0, 1]) {
    const c = spine(e), out = c.clone().sub(spine(e ? 0.97 : 0.03)).normalize();
    if (fern) continue;
    for (let i = 0; i < 120; i++) {
      const k = seed + 50 + i * 4 + e * 900, a = hash01(k) * TAU, q = Math.sqrt(hash01(k + 1)) * r * 0.95, d = out.clone().add(v3((hash01(k + 2) - 0.5) * 0.5, (hash01(k + 3) - 0.45) * 0.5, (hash01(k + 2.5) - 0.5) * 0.5)).normalize();
      const p = c.clone().addScaledVector(out, -0.1).addScaledVector(across, Math.cos(a) * q).add(v3(0, r * 0.2 + Math.sin(a) * q * 1.2, 0));
      stalk(x, p, p.clone().addScaledVector(d, r * (0.9 + hash01(k + 4) * 0.8)), v3(0, 1, 0).multiplyScalar(Math.cos(a)).addScaledVector(across, -Math.sin(a)), out.clone().multiplyScalar(0.5).addScaledVector(across, Math.cos(a)).add(v3(0, Math.sin(a), 0)).normalize(), 0.02, pick(STRAW, k), 0.75, 1.1);
    }
  }
  for (let i = 0; i < pairs; i += fern ? Math.max(1, pairs - 1) : 1) {
    const c = spine((i + 0.5) / pairs), d = spine((i + 0.55) / pairs).sub(c).normalize();
    for (const s of [-1, 1]) log(x, c.clone().addScaledVector(across, s * r * 3).add(v3(0, -r * 2.1, 0)).addScaledVector(d, s * 0.035), c.clone().addScaledVector(across, -s * r * 1.2).add(v3(0, r * 2.7, 0)).addScaledVector(d, s * 0.035), 0.042, 0.03, POLE, seed + i * 2 + s, 0.012, fern ? 'none' : 'both');
    lashing(x, c.clone().add(v3(0, r * 1.45, 0)), d, 0.075, seed + i, 4);
  }
}

/** Kuppelofen aus Lehm mit glühendem Mund nach +Z; Ursprung = Mitte am Boden, `R` = Radius. */
export function clayOven(x: Ctx, R: number, seed: number) {
  const { b, m, fern } = x, H = R * 1.15, body = new THREE.Color(0xeab888), hot = new THREE.Color(0xd4774a), soot = new THREE.Color(0x54443a), mouth = (a: number, y: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.36 && y < H * 0.42;
  const rad = (t: number) => R * Math.pow(Math.max(0, Math.cos(t * Math.PI * 0.5)), 0.7), hy = (t: number) => H * Math.sin(t * Math.PI * 0.5);
  b.grid(m.daub, range(-Math.PI, Math.PI, fern ? 9 : 36), range(0, 1, fern ? 4 : 14), (a, t) => {
    const y = hy(t), n = soft(Math.sin(a) * 2 + 10 + seed, y * 2.4 + Math.cos(a) * 2 + 10, 111), above = Math.exp(-Math.pow(Math.atan2(Math.sin(a), Math.cos(a)) / 0.36, 2)) * smoothstep(y, H * 0.3, H * 0.5) * (1 - smoothstep(y, H * 0.6, H));
    return { p: pol(a, Math.max(0.001, rad(t) + (fern ? 0 : (n - 0.5) * 0.08 * (1 - t))), y), uv: [(a * R) / 1.3, y], c: body.clone().lerp(hot, 0.4 * n * (1 - t)).lerp(soot, above * 0.8), s: 0.8 + 0.2 * smoothstep(y, 0, 0.3) };
  }, { closed: true, skip: (a, t) => mouth(a, hy(t)) });
  b.grid(m.ember, range(-0.4, 0.4, 3), range(0, 1, 2), (a, t) => ({ p: pol(a, R * 0.62, t * H * 0.5), uv: [a, t], c: new THREE.Color(t > 0.7 ? 0x4a2010 : t > 0.2 ? 0xc2501a : 0xffa040) }));
  const arch = range(0, Math.PI, fern ? 5 : 14).map((q) => v3(-Math.cos(q) * R * 0.4, Math.pow(Math.sin(q), 0.8) * H * 0.46, R * 0.95));
  tube(x, m.daub, arch, () => R * 0.105, fern ? 5 : 10, body.clone().lerp(hot, 0.4), { tile: 1.3, up: v3(0, 0, 1) });
  for (let i = 0; i < (fern ? 7 : 16); i++) { const a = 0.5 + (i / (fern ? 7 : 16)) * (TAU - 0.7), r = 0.16 + hash01(seed + i) * 0.05; b.within(frame(pol(a, R + 0.05, 0.05), a), () => b.blob(m.stone, v3(0, 0, 0), r * 1.1, r * 0.8, r * 0.8, pick(STONES, seed + i), i, 0.8, 0.06, 9, 5)); }
}
