// Töpferei (Epoche 2, s_pottery): Lehmhütte mit Flechtwerk und Strohdach, offene Werkstatt mit drehender Töpferscheibe,
// Kuppelofen mit Glut und bemalte Gefäße. Vorderseite (Tür, Ofenmund) zeigt nach +Z.
// - Lehmwand ist ein Höhenfeld: Wo der Putz abgeplatzt ist, liegt echtes Flechtwerk frei; die Tür ist eine echte Öffnung
// - Strohdach aus gestuften Lagen mit einzelnen Halmen an jeder Kante
// - Gefäße nach bandkeramischen und kupferzeitlichen Mustern, die Bemalung wird beim Start gezeichnet (0 KB Download)
// - Zwei Fassungen (`detail.ts`): Die Fernfassung lässt Halme, Flechtwerk und Kleinteile weg
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { addCampfireFlames } from './effekte';
import { hash01, type BauKit } from './kit';
import {
  bakeTextures, frame, lattice, PartBin, partMaterials, pick, pol, range, shade, soft, TAU, tileNoise, v3, withEdges,
  type TexSet, type V,
} from './teile';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Farben ──────────────────────────────────────────
const POLE = 0xc49a6a;
const POLE_DARK = 0x9a7550;
const SPLIT = 0xdab583;
const WITHY = [0xb58a58, 0xa67a4c, 0xc49c68, 0x94704a];
const DAUB = 0xf4c98e;
const OCHRE = 0xb5482c;
const STRAW = [0xf6c878, 0xe8b05e, 0xfcd890, 0xd99e50, 0xecc284];
const ROPE = 0xcaa870;
const WET_CLAY = 0xa48e78;
const STONES = [0xc8ae8c, 0xd4b88c, 0xb8a48c, 0xc09a74];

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
export const WARE = { plain: 0, cream: 1, red: 2, band: 3, wave: 4, brown: 5, raw: 6, wet: 7 } as const;
type Ware = keyof typeof WARE;
/** Unbemalte Höhe je Streifen (für Henkel und Innenseiten). */
const BLANK: Record<Ware, number> = { plain: 0.36, cream: 0.055, red: 0.14, band: 0.12, wave: 0.12, brown: 0.2, raw: 0.4, wet: 0.4 };
const STRIPS = 8;

function wareTextures(): TexSet | null {
  if (typeof document === 'undefined') return null;
  const W = 1024, S = 256, H = S * STRIPS;
  const canvas = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const col = canvas(W, H), hei = canvas(W, H), c = col.getContext('2d')!, h = hei.getContext('2d', { willReadFrequently: true })!;
  const base = ['#d2794a', '#ecca90', '#bb5232', '#e2a066', '#dd8748', '#8a583c', '#c8a47c', '#a08468'];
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

interface Mats {
  daub: THREE.Material; straw: THREE.Material; wood: THREE.Material; stone: THREE.Material; ware: THREE.Material;
  wet: THREE.Material; soil: THREE.Material; plant: THREE.Material; ember: THREE.MeshBasicMaterial; glow: THREE.MeshBasicMaterial;
}
const materialCache = new WeakMap<BauKit, Mats>();

function potteryMaterials(kit: BauKit): Mats {
  const hit = materialCache.get(kit);
  if (hit) return hit;
  const std = (tex: TexSet | null, normal: number, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({
      ...(tex ?? {}), normalScale: new THREE.Vector2(normal, normal),
      vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.75, ...o,
    });
  const daub = daubTextures(), ware = wareTextures(), { wood, stone, soil, plant } = partMaterials(kit);
  const mats: Mats = {
    daub: std(daub, 1.0),
    straw: std(strawTextures(), 0.9, { side: THREE.DoubleSide }),
    wood, stone, soil, plant,
    ware: std(ware, 0.9, { roughness: 0.62, side: THREE.DoubleSide }),
    wet: std(daub, 0.6, { roughness: 0.34 }),
    ember: new THREE.MeshBasicMaterial({ vertexColors: true }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  };
  materialCache.set(kit, mats);
  return mats;
}

// ── Werkzeuge ───────────────────────────────────────

interface Ctx { b: PartBin; m: Mats; fern: boolean }
const WHITE = new THREE.Color(0xffffff);

/** Runder Stab entlang einer Punktfolge (Äste, Ruten, Seile, Henkel). */
function tube({ b }: Ctx, mat: THREE.Material, pts: V[], rad: number | ((k: number) => number), seg: number, tint: THREE.Color, o: { tile?: number; up?: V; seed?: number; dark?: number; loop?: boolean; row?: number } = {}) {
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
function endGrain({ b, m, fern }: Ctx, c: V, dir: V, r: number, seed: number) {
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
function log(x: Ctx, p: V, q: V, r0: number, r1: number, tint: number, seed: number, bend = 0.03, caps: 'both' | 'end' | 'none' = 'end') {
  const n = x.fern ? 2 : 4, L = p.distanceTo(q), d = q.clone().sub(p).normalize();
  const pts = range(0, 1, n).map((t) => p.clone().lerp(q, t).add(v3(
    (hash01(seed + 1) - 0.5) * Math.sin(t * Math.PI) + (hash01(seed + t * 9) - 0.5) * 0.3, 0, (hash01(seed + 2) - 0.5) * Math.sin(t * Math.PI),
  ).multiplyScalar(t > 0.01 && t < 0.99 ? bend * L : 0)));
  tube(x, x.m.wood, pts, (k) => lerp(r0, r1, k / n) * (1 + (hash01(seed + k * 3.1) - 0.5) * 0.14), x.fern ? 5 : 8, shade(tint, seed, 0.1), { seed });
  if (caps !== 'none') endGrain(x, q, d, r1 * 0.99, seed);
  if (caps === 'both') endGrain(x, p, d.clone().negate(), r0 * 0.99, seed + 1);
}

/** Seilwicklung um einen Knotenpunkt. */
function lashing(x: Ctx, c: V, axis: V, r: number, seed: number, turns = 3) {
  if (x.fern) return;
  const up = Math.abs(axis.y) > 0.9 ? v3(0, 0, 1) : v3(0, 1, 0), s = v3(0, 0, 0).crossVectors(up, axis).normalize(), t = v3(0, 0, 0).crossVectors(axis, s);
  const pts = range(0, turns * TAU, turns * 7).map((a) => c.clone().addScaledVector(s, Math.cos(a) * r).addScaledVector(t, Math.sin(a) * r).addScaledVector(axis, (a / TAU - turns / 2) * 0.024));
  tube(x, x.m.wood, pts, 0.013, 4, shade(ROPE, seed, 0.1), { tile: 0.2, seed });
}

/** Einzelner Strohhalm als schmales, spitz zulaufendes Band. */
function stalk({ b, m }: Ctx, p: V, q: V, side: V, n: V, w: number, c: THREE.Color, k0 = 1, k1 = 1) {
  const s = side.clone().multiplyScalar(w / 2), t = side.clone().multiplyScalar(w * 0.22), u = hash01(p.x * 31 + p.z * 17);
  const put = (a: V, k: number, v: number, uu: number) => b.vertex(m.straw, a, n, u + uu, v, c, k);
  const a = p.clone().sub(s), d = p.clone().add(s), e = q.clone().add(t), f = q.clone().sub(t);
  put(a, k0, 0, 0); put(d, k0, 0, 0.01); put(e, k1, 0.3, 0.01);
  put(a, k0, 0, 0); put(e, k1, 0.3, 0.01); put(f, k1, 0.3, 0);
}

// ── Gefäße ──────────────────────────────────────────
type Profile = Array<[number, number]>; // [Radius, Höhe] bezogen auf Höhe 1
const SHAPES: Record<string, Profile> = {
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

interface PotOpts { handles?: number; tint?: number; tilt?: number; ry?: number; lying?: boolean; squash?: number }
/** Gefäß mit Wandstärke, gerundetem Rand, dunklem Inneren und Ösenhenkeln. */
function pot(x: Ctx, shape: keyof typeof SHAPES, ware: Ware, at: V, h: number, seed: number, o: PotOpts = {}) {
  const { b, m, fern } = x, rows = fern ? (h > 0.4 ? 5 : 4) : h > 0.4 ? 13 : 9, seg = fern ? (h > 0.4 ? 9 : 7) : h > 0.6 ? 26 : h > 0.4 ? 22 : 16;
  const prof = smoothProfile(SHAPES[shape], rows), wall = clamp(0.03 / h, 0.03, 0.09), tint = shade(o.tint ?? 0xffffff, seed, 0.07);
  const rim = prof[prof.length - 1], len = [0];
  for (let i = 1; i < prof.length; i++) len.push(len[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const strip = WARE[ware], V0 = (t: number) => (strip + 0.03 + t * 0.94) / STRIPS, uo = hash01(seed);
  const wob = (a: number, y: number) => 1 + (Math.sin(a * 2 + seed) * 0.012 + Math.sin(a * 3 + seed * 2 + y * 3) * 0.008);
  const local = o.lying ? frame(at, o.ry ?? 0, 0, Math.PI / 2 - 0.12) : frame(at, o.ry ?? hash01(seed + 3) * TAU, o.tilt ?? 0);
  b.within(local, () => {
    b.grid(m.ware, range(0, TAU, seg), range(0, rows, rows), (a, k) => ({
      p: pol(a, prof[k][0] * h * wob(a, prof[k][1]), prof[k][1] * h), uv: [uo + a / TAU, V0(len[k] / len[rows])], c: tint, s: 0.78 + 0.22 * smoothstep(prof[k][1], 0, 0.3),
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
function shard({ b, m }: Ctx, at: V, h: number, ware: Ware, seed: number) {
  const a0 = hash01(seed) * 5, da = 0.5 + hash01(seed + 1) * 0.7, k0 = 0.3 + hash01(seed + 2) * 0.3, dk = 0.25 + hash01(seed + 3) * 0.15, R = h * 0.42;
  b.within(frame(at, hash01(seed + 4) * TAU, Math.PI / 2 + (hash01(seed + 5) - 0.5) * 0.7).multiply(frame(v3(0, -h * (k0 + dk / 2), -R * 0.94), -(a0 + da / 2) * 0)), () => {
    for (const side of [0, 1]) b.grid(m.ware, range(-da / 2, da / 2, 4), range(k0, k0 + dk, 2), (a, t) => {
      const j = (hash01(seed + a * 7 + t * 13) - 0.5) * 0.12;
      return { p: pol(a + (t - k0) * 0.3, R - side * 0.018, (t + (Math.abs(a) > da * 0.4 || t < k0 + 0.02 ? j : 0)) * h), uv: [(a0 + a) / TAU, (WARE[ware] + (side ? BLANK[ware] : t)) / STRIPS], c: shade(0xffffff, seed, 0.1), s: side ? 0.8 : 1 };
    }, { flip: side === 1 });
  });
}

// ── Hütte ───────────────────────────────────────────

/** Umriss mit runden Ecken; s = Bogenlänge ab der Mitte der Vorderseite (nach rechts laufend). */
class Outline {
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
const HUT = { x: -0.95, z: -1.75 };
const PLAN = new Outline(2.05, 1.5, 0.75);
const WALL_H = 1.92;
const DOOR = { s: 0.12, w: 0.92, h: 1.5 };
const WINDOW = { s: 1.18, y: 0.78, w: 0.36, h: 0.36 };
/** Stellen, an denen der Lehm abgeplatzt ist: Mitte (s, y), halbe Breite und Höhe. */
const BARE = [
  { s: -1.18, y: 0.62, rs: 0.36, ry: 0.42 },
  { s: PLAN.L / 2 + 0.7, y: 0.95, rs: 0.6, ry: 0.42 },
  { s: PLAN.L - 3.4, y: 0.55, rs: 0.5, ry: 0.36 },
];
const wrapS = (d: number) => { const L = PLAN.L; return ((((d + L / 2) % L) + L) % L) - L / 2; };

function wallRelief(s: number, y: number): { d: number; bare: number } {
  const p = PLAN.at(s);
  let bare = 0, near = 0;
  for (const q of BARE) {
    const ds = wrapS(s - q.s) / q.rs, dy = (y - q.y) / q.ry;
    if (Math.abs(ds) > 1.6 || Math.abs(dy) > 1.6) continue;
    const jag = (soft(p.x * 9 + 40, y * 9 + p.z * 9 + 40, 91) - 0.5) * 0.55 + (soft(p.x * 24 + 80, y * 24 + p.z * 24 + 80, 92) - 0.5) * 0.25;
    bare = Math.max(bare, 1 - smoothstep(Math.hypot(ds, dy) + jag, 0.86, 1.02));
    near = Math.max(near, 1 - smoothstep(Math.hypot(ds, dy), 1.25, 1.6)); // dicker Putz am Rand, damit keine Rute durchsticht
  }
  const bump = (soft(p.x * 1.7 + 20, y * 1.7 + p.z * 1.7 + 20, 93) - 0.5) * 0.09 + (soft(p.x * 5 + 50, y * 5 + p.z * 5 + 50, 94) - 0.5) * 0.03;
  const skirt = 0.09 * Math.pow(1 - clamp(y / 0.35, 0, 1), 2);
  return { d: lerp(lerp(bump, 0.015, near), -0.14, bare) + skirt * (1 - bare * 0.7), bare };
}
function wallPoint(s: number, y: number, off = 0, relief = true): V {
  const o = PLAN.at(s), d = (relief ? wallRelief(s, y).d : 0) + off - 0.05 * y;
  return v3(HUT.x + o.x + o.nx * d, y, HUT.z + o.z + o.nz * d);
}

/** Flechtwerk zwischen Stecken; `at(s, y, off)` liefert den Punkt auf der Fläche. */
function wattle(x: Ctx, at: (s: number, y: number, off: number) => V, s0: number, s1: number, y0: number, y1: number, gap: number, r: number, seed: number, step = 2.05) {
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

/** Aufgemaltes Band aus rotem Ocker, folgt der Lehmwand. */
function paint({ b, m }: Ctx, pts: Array<[number, number]>, w: number, seed: number) {
  const L: V[] = [], R: V[] = [], c = shade(OCHRE, seed, 0.05);
  pts.forEach(([s, y], i) => {
    const a = pts[Math.max(0, i - 1)], z = pts[Math.min(pts.length - 1, i + 1)], dx = z[0] - a[0], dy = z[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const ww = (w / 2) * (0.8 + hash01(seed + i) * 0.4);
    L.push(wallPoint(s - (dy / l) * ww, y + (dx / l) * ww, 0.009)); R.push(wallPoint(s + (dy / l) * ww, y - (dx / l) * ww, 0.009));
  });
  for (let i = 0; i < pts.length - 1; i++) b.quad(m.daub, R[i], R[i + 1], L[i + 1], L[i], c, 1.2, [i * 0.03, 0]);
}

function buildHut(x: Ctx) {
  const { b, m, fern } = x, L = PLAN.L, warm = new THREE.Color(DAUB), deep = new THREE.Color(0xd6a872), pale = new THREE.Color(0xfbdcae);
  const inDoor = (s: number, y: number) => Math.abs(wrapS(s - DOOR.s)) < DOOR.w / 2 && y < DOOR.h;
  const inWin = (s: number, y: number) => Math.abs(wrapS(s - WINDOW.s)) < WINDOW.w / 2 && y > WINDOW.y && y < WINDOW.y + WINDOW.h;
  const holes = [DOOR.s - DOOR.w / 2, DOOR.s + DOOR.w / 2, WINDOW.s - WINDOW.w / 2, WINDOW.s + WINDOW.w / 2], hy = [DOOR.h, WINDOW.y, WINDOW.y + WINDOW.h];
  // Lehmwand: feine Stützstellen nur rund um die abgeplatzten Stellen
  const s0 = -L / 2, ss: number[] = [];
  for (let s = s0; s < s0 + L - 0.01;) { ss.push(s); const near = !fern && BARE.some((q) => Math.abs(wrapS(s - q.s)) < q.rs * 1.35); s += fern ? 0.5 : near ? 0.042 : 0.15; }
  ss.push(s0 + L);
  const wide = [...ss, ...holes].sort((p, q) => p - q).filter((s, i, all) => holes.includes(s) || !holes.some((e) => Math.abs(e - s) < 0.02) && (i === 0 || s - all[i - 1] > 1e-4));
  b.grid(m.daub, wide, withEdges(range(0, WALL_H, fern ? 4 : 42), hy), (s, y) => {
    const { bare } = wallRelief(s, y), o = PLAN.at(s), n1 = soft(o.x * 1.3 + 30, y * 1.6 + o.z * 1.3 + 30, 95);
    const c = warm.clone().lerp(pale, smoothstep(n1, 0.45, 0.85) * 0.7).lerp(deep, (1 - smoothstep(y, 0.05, 0.5)) * 0.65);
    c.lerp(deep, bare * 0.8);
    return { p: wallPoint(s, y), uv: [s / 1.3, y / 1.3], c, s: (0.84 + 0.16 * smoothstep(y, 0, 0.35)) * (1 - 0.35 * smoothstep(y, 1.45, 1.9)) * (1 - 0.35 * bare) };
  }, { skip: (s, y) => inDoor(s, y) || inWin(s, y) });
  for (const q of BARE) wattle(x, (s, y, off) => wallPoint(s, y, off - 0.075, false), q.s - q.rs * 1.12, q.s + q.rs * 1.12, Math.max(0.02, q.y - q.ry * 1.12), q.y + q.ry * 1.12, 0.19, 0.02, 300 + q.s * 10);

  // Innenraum: Lehmwände, Stampfboden, Bord mit fertigen Gefäßen
  const T = 0.24;
  b.grid(m.daub, withEdges(range(s0, s0 + L, fern ? 12 : 44), holes), withEdges([0, 0.6, 1.2, WALL_H], hy), (s, y) => ({
    p: wallPoint(s, y, -T, false), uv: [s / 1.3, y / 1.3], c: warm, s: 0.8,
  }), { flip: true, skip: (s, y) => inDoor(s, y) || inWin(s, y) });
  b.quad(m.stone, v3(HUT.x - 1.8, 0.05, HUT.z + 1.5), v3(HUT.x + 1.8, 0.05, HUT.z + 1.5), v3(HUT.x + 1.8, 0.05, HUT.z - 1.3), v3(HUT.x - 1.8, 0.05, HUT.z - 1.3), new THREE.Color(0xc7a478), 1.3);
  const reveal = (sA: number, y0: number, sB: number, y1: number, flip: boolean) => {
    const p = [wallPoint(sA, y0, 0.02), wallPoint(sA, y0, -T, false), wallPoint(sB, y1, -T, false), wallPoint(sB, y1, 0.02)];
    if (flip) b.quad(m.daub, p[1], p[0], p[3], p[2], warm, 1.3, [0, 0], [0.8, 0.8]); else b.quad(m.daub, p[0], p[1], p[2], p[3], warm, 1.3, [0, 0], [0.8, 0.8]);
  };
  for (const [o, y0, y1] of [[DOOR, 0, DOOR.h], [WINDOW, WINDOW.y, WINDOW.y + WINDOW.h]] as const) {
    reveal(o.s - o.w / 2, y0, o.s - o.w / 2, y1, false); reveal(o.s + o.w / 2, y0, o.s + o.w / 2, y1, true);
    reveal(o.s - o.w / 2, y1, o.s + o.w / 2, y1, false); if (y0) reveal(o.s - o.w / 2, y0, o.s + o.w / 2, y0, true);
  }
  if (!fern) {
    for (const [y, z] of [[0.62, -0.95], [1.12, -1.02]] as const) {
      log(x, v3(HUT.x - 1.1, y, HUT.z + z), v3(HUT.x + 1.3, y, HUT.z + z), 0.035, 0.035, POLE, y * 9, 0.004);
      b.block(m.wood, HUT.x + 0.1, y + 0.05, HUT.z + z, 2.3, 0.04, 0.34, shade(SPLIT, y), 'x', 0.1);
    }
    ([['jar', 'cream', -0.55, 0.42], ['beaker', 'red', -0.12, 0.3], ['kumpf', 'wave', 0.3, 0.27], ['jug', 'band', 0.75, 0.36]] as const).forEach(([sh, w, dx, h], i) => pot(x, sh, w, v3(HUT.x + 0.05 + dx, 0.69, HUT.z - 0.95), h, 800 + i, { handles: i % 2 }));
    ([['bowl', 'plain', -0.5, 0.14], ['amphora', 'wave', 0.0, 0.46], ['kumpf', 'cream', 0.45, 0.26]] as const).forEach(([sh, w, dx, h], i) => pot(x, sh, w, v3(HUT.x + 0.05 + dx, 1.19, HUT.z - 1.02), h, 820 + i));
    pot(x, 'jar', 'plain', v3(HUT.x + 0.5, 0.05, HUT.z - 0.5), 0.62, 830, { handles: 2 });
  }

  // Türrahmen aus rohen Stämmen mit Astgabeln, Sturz und Schwelle
  const dz = HUT.z + PLAN.b + 0.07, dx = HUT.x + DOOR.s;
  for (const s of [-1, 1]) log(x, v3(dx + s * (DOOR.w / 2 + 0.03), -0.05, dz), v3(dx + s * (DOOR.w / 2 - 0.02), DOOR.h + 0.12, dz - 0.07), 0.085, 0.07, POLE, 40 + s, 0.02);
  log(x, v3(dx - DOOR.w / 2 - 0.26, DOOR.h + 0.03, dz + 0.02), v3(dx + DOOR.w / 2 + 0.26, DOOR.h + 0.07, dz + 0.02), 0.08, 0.07, POLE, 44, 0.015, 'both');
  for (const s of [-1, 1]) lashing(x, v3(dx + s * DOOR.w / 2, DOOR.h + 0.05, dz + 0.0), v3(1, 0, 0), 0.1, 46 + s, 4);
  b.blob(m.stone, v3(dx, 0.02, dz + 0.14), 0.62, 0.06, 0.26, shade(STONES[1], 3), 4, 0.55, 0.05, fern ? 7 : 16, 5);
  // Fenster: Lehmwulst und Rutengitter
  const wc = wallPoint(WINDOW.s, WINDOW.y + WINDOW.h / 2, 0.02);
  const ringAt = (a: number, r: number) => { const pw = (q: number) => Math.sign(q) * Math.pow(Math.abs(q), 0.62); return wc.clone().add(v3(pw(Math.cos(a)) * r, pw(Math.sin(a)) * r, 0)); };
  if (!fern) {
    tube(x, m.daub, range(0, TAU, 22).map((a) => ringAt(a, WINDOW.w / 2 + 0.025)), (k) => 0.055 + hash01(k % 22) * 0.012, 9, shade(DAUB, 8, 0.04), { tile: 1.3, loop: true, up: v3(0, 0, 1) });
    for (const k of [-0.09, 0.03, 0.12]) tube(x, m.wood, [wc.clone().add(v3(k, -0.2, -0.05)), wc.clone().add(v3(k + 0.01, 0.2, -0.05))], 0.014, 6, shade(WITHY[0], k * 90, 0.1));
    for (const k of [-0.07, 0.08]) tube(x, m.wood, [wc.clone().add(v3(-0.2, k, -0.03)), wc.clone().add(v3(0.2, k + 0.01, -0.03))], 0.013, 6, shade(WITHY[2], k * 90, 0.1));
  }
  // Offene Flechttür, links am Rahmen angelehnt
  b.within(frame(v3(dx - DOOR.w / 2 - 0.03, 0.04, dz + 0.06), -2.25), () => {
    const W = 0.84, H = 1.36, at = (s: number, y: number, off: number) => v3(s, y, off);
    if (fern) { b.block(m.wood, W / 2, H / 2, 0, W, H, 0.05, shade(WITHY[0], 1), 'y', 0); return; }
    wattle(x, at, 0.03, W - 0.03, 0.04, H, 0.15, 0.02, 500, 2.0);
    for (const y of [0.3, 1.05]) tube(x, m.wood, [v3(-0.02, y, 0.05), v3(W + 0.02, y, 0.05)], 0.022, 7, shade(POLE, y * 7));
    for (const y of [0.3, 1.05]) for (const sx of [0.03, W - 0.03]) lashing(x, v3(sx, y, 0.02), v3(1, 0, 0), 0.05, y + sx);
  });

  // Ocker-Bemalung: laufende Spiralen als Fries und Sonnenzeichen über den Wandflächen
  if (!fern) {
    const spiral = (sc: number, yc: number, R: number, turns: number, dir: number, seed: number) =>
      paint(x, range(0, 1, 44).map((t) => { const a = Math.PI / 2 + dir * t * TAU * turns, r = R * (1 - t * 0.92); return [sc + Math.cos(a) * r, yc + Math.sin(a) * r] as [number, number]; }), 0.034, seed);
    const free = (s: number, y: number) => !BARE.some((q) => Math.hypot(wrapS(s - q.s) / (q.rs * 1.25), (y - q.y) / (q.ry * 1.25)) < 1.1) && Math.abs(wrapS(s - DOOR.s)) > DOOR.w / 2 + 0.34 && Math.abs(wrapS(s - WINDOW.s)) > 0.42;
    for (let k = 0; k < 24; k++) {
      const s = s0 + ((k + 0.5) / 24) * L, y = 0.98;
      if (free(s, y) && free(s + 0.15, y) && free(s - 0.15, y)) spiral(s, y, 0.17, 2.2, 1, 700 + k);
    }
    for (const y of [0.66, 1.3]) for (let k = 0; k < 70; k++) {
      const a = s0 + (k / 70) * L, z = a + L / 70 + 0.004;
      if (free(a, y) && free(z, y)) paint(x, [[a, y + Math.sin((k / 7) * TAU) * 0.008], [z, y + Math.sin(((k + 1) / 7) * TAU) * 0.008]], 0.03, 750);
    }
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; paint(x, [[WINDOW.s + Math.cos(a) * 0.29, WINDOW.y + 0.18 + Math.sin(a) * 0.29], [WINDOW.s + Math.cos(a) * 0.37, WINDOW.y + 0.18 + Math.sin(a) * 0.37]], 0.028, 780 + k); }
  }

  // Sockelsteine
  const N = fern ? 14 : 36;
  for (let i = 0; i < N; i++) {
    const s = s0 + ((i + hash01(i) * 0.4) / N) * L;
    if (Math.abs(wrapS(s - DOOR.s)) < DOOR.w / 2 + 0.16) continue;
    const p = wallPoint(s, 0, 0.13), o = PLAN.at(s), r = 0.15 + hash01(i + 4) * 0.06;
    b.within(frame(v3(p.x, 0.03, p.z), Math.atan2(o.nx, o.nz)), () => b.blob(m.stone, v3(0, 0, 0), r * 1.15, r * 0.72, r * 0.72, pick(STONES, i * 3 + 1), i, 0.78, 0.07, fern ? 6 : 10, fern ? 3 : 6));
  }
}

// ── Strohdach ───────────────────────────────────────

interface ThatchOpts { S: number; closed: boolean; courses: number; run: number; thick: number; seed: number; weight?: (t: number) => number; rimBack?: boolean }
/**
 * Strohdach auf einer Grundfläche `base(s, t)` (t = 0 Traufe, 1 First): gestufte Lagen mit ausgefranster Unterkante,
 * dazu einzelne Halme an jeder Kante und lose auf der Fläche.
 */
function thatch(x: Ctx, base: (s: number, t: number) => V, o: ThatchOpts) {
  const { b, m, fern } = x, { S, closed, courses, run, thick, seed } = o, e = 0.004;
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
  const cols = Math.round(S / (fern ? 0.7 : 0.16)), us = range(0, S, cols), dt = 1 / courses;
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
    const w = o.weight?.(t0) ?? 1, n = Math.round((S * w) / (j ? 0.0215 : 0.017));
    for (let i = 0; i < n; i++) {
      const k = seed + j * 997 + i, s = ((i + hash01(k)) / n) * S, up = 0.05 + hash01(k + 1) * 0.16, dn = 0.025 + hash01(k + 2) * (j ? 0.085 : 0.12);
      const t = edge(s), nn = normal(s, Math.max(t, 0.01)), skew = (hash01(k + 3) - 0.5) * 0.09;
      const p = top(s, t + up / run, lift * (1 - up * 2.2) + 0.008 + hash01(k + 4) * 0.014), a = top(s + skew / w, t, lift + 0.004 + hash01(k + 4) * 0.018);
      const dir = a.clone().sub(p).normalize(), q = a.addScaledVector(dir, dn).add(v3(0, -dn * 0.22, 0)), side = v3(0, 0, 0).crossVectors(dir, nn).normalize();
      stalk(x, p, q, side, nn, 0.013 + hash01(k + 5) * 0.011, tone(s, t, k), 0.86, 1.12);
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
  b.grid(m.straw, us, range(0, 1, fern ? 2 : 6), (s, t) => ({ p: base(s, t), uv: [s / 0.62, (t * run) / 0.9], c: pick(STRAW, seed), s: 0.62 }), { closed, flip: true });
  b.grid(m.straw, us, range(0, 1, fern ? 1 : 4), (s, q) => {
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

const EAVE = 1.5;
const RIDGE = 3.3;
const RIDGE_X = 1.2;
function hutRoof(sBack: number, t: number): V {
  const s = sBack + PLAN.L / 2, o = PLAN.at(s), over = 0.42, ex = o.x + o.nx * over, ez = o.z + o.nz * over;
  const brow = 0.30 * Math.exp(-Math.pow(wrapS(s - DOOR.s) / 0.62, 2)), y0 = EAVE + brow + (hash01(3) - 0.5) * 0.02;
  const rx = clamp(ex * 0.62, -RIDGE_X, RIDGE_X), q = clamp(t, -0.1, 1);
  const ry = RIDGE + 0.09 * Math.pow(rx / RIDGE_X, 2);
  return v3(HUT.x + lerp(ex, rx, q), lerp(y0, ry, q) + 0.13 * Math.sin(clamp(q, 0, 1) * Math.PI), HUT.z + lerp(ez, 0, q * 0.985));
}

function buildHutRoof(x: Ctx) {
  const { m, fern } = x, L = PLAN.L;
  thatch(x, hutRoof, { S: L, closed: true, courses: 8, run: 2.55, thick: 0.17, seed: 11, weight: (t) => 1 - t * 0.6 });
  // Sparren schauen unter der Traufe hervor
  for (let i = 0; i < (fern ? 0 : 34); i++) {
    const s = ((i + 0.5) / 34) * L, p = hutRoof(s, 0.0), q = hutRoof(s, 0.6);
    log(x, q.add(v3(0, -0.06, 0)), p.lerp(hutRoof(s, 0.1), 0.15).add(v3(0, -0.05, 0)), 0.03, 0.034, POLE, 60 + i, 0.01);
  }
  // Firstwulst mit Halmbüscheln an den Enden, darüber gekreuzte Reiter
  const ridgeY = (dx: number) => RIDGE + 0.2 + 0.1 * Math.pow(dx / RIDGE_X, 2), X1 = RIDGE_X + 0.22;
  const spine = range(-X1, X1, fern ? 4 : 16).map((dx) => v3(HUT.x + dx, ridgeY(dx), HUT.z));
  for (const [dy, r, c] of [[0, 0.2, STRAW[1]], [0.13, 0.115, STRAW[2]]] as const)
    tube(x, m.straw, spine.map((p) => p.clone().add(v3(0, dy, 0))), (k) => r * (1 + (hash01(k + r * 90) - 0.5) * 0.12), fern ? 6 : 14, shade(c, 4), { tile: 0.7, dark: 0.35 });
  if (fern) return;
  for (const e of [-1, 1]) for (let i = 0; i < 260; i++) {
    const k = 5000 + i + e * 300, a = hash01(k) * TAU, r = Math.sqrt(hash01(k + 1)) * 0.2, dir = v3(e, (hash01(k + 2) - 0.45) * 0.5, (hash01(k + 3) - 0.5) * 0.6).normalize();
    const p = v3(HUT.x + e * (X1 - 0.1), ridgeY(X1) + 0.05 + Math.sin(a) * r, HUT.z + Math.cos(a) * r);
    stalk(x, p, p.clone().addScaledVector(dir, 0.18 + hash01(k + 4) * 0.14), v3(0, Math.cos(a), -Math.sin(a)), v3(e * 0.5, Math.sin(a), Math.cos(a)).normalize(), 0.016, pick(STRAW, k), 0.75, 1.1);
  }
  for (let i = 0; i < 7; i++) {
    const dx = lerp(-X1 + 0.16, X1 - 0.16, i / 6), y = ridgeY(dx);
    for (const s of [-1, 1]) log(x, v3(HUT.x + dx + s * 0.03, y - 0.5, HUT.z + s * 0.62), v3(HUT.x + dx + s * 0.03 + (hash01(i + s) - 0.5) * 0.08, y + 0.48, HUT.z - s * 0.2), 0.036, 0.026, POLE, 90 + i * 2 + s, 0.012, 'both');
    lashing(x, v3(HUT.x + dx, y + 0.26, HUT.z), v3(1, 0, 0), 0.075, 95 + i, 4);
  }
  for (const s of [-1, 1]) log(x, v3(HUT.x - X1 + 0.02, ridgeY(X1) - 0.3, HUT.z + s * 0.47), v3(HUT.x + X1 - 0.02, ridgeY(X1) - 0.3, HUT.z + s * 0.47), 0.03, 0.026, POLE, 120 + s, 0.008, 'both');
}

// ── Offene Werkstatt ────────────────────────────────
const SHED = { x0: 1.72, x1: 4.02, z0: -2.95, z1: -0.45 };
const shedRoof = (s: number, t: number): V => {
  const w = SHED.x1 - SHED.x0 + 0.5, x = SHED.x1 + 0.25 - s, q = s / w - 0.5;
  return v3(x, lerp(1.4, 2.2, t) - 0.05 * (1 - 4 * q * q) + 0.05 * Math.sin(clamp(t, 0, 1) * Math.PI), lerp(SHED.z0 - 0.35, SHED.z1 + 0.35, t));
};

function buildShed(x: Ctx, live_: PartBin) {
  const { b, m, fern } = x, { x0, x1, z0, z1 } = SHED, W = x1 - x0 + 0.5;
  // Pfosten mit Astgabel, Pfetten, Sparren
  for (const [px, pz, h, s] of [[x0 + 0.08, z1, 2.02, 1], [x1 - 0.05, z1, 2.02, 2], [x0 + 0.08, z0, 1.4, 3], [x1 - 0.05, z0, 1.4, 4]] as const) {
    log(x, v3(px, -0.1, pz), v3(px + 0.02, h - 0.12, pz), 0.095, 0.075, POLE, 140 + s, 0.018, 'none');
    for (const e of [-1, 1]) log(x, v3(px + 0.02, h - 0.2, pz), v3(px + 0.02, h + 0.1, pz + e * 0.13), 0.062, 0.045, POLE, 150 + s + e, 0.01);
    if (!fern) for (let i = 0; i < 5; i++) b.blob(m.stone, v3(px + Math.sin(i * 1.26) * 0.15, 0.03, pz + Math.cos(i * 1.26) * 0.15), 0.09, 0.07, 0.08, pick(STONES, i + s * 7), i + s * 5, 0.8, 0.08, 9, 5);
    lashing(x, v3(px, h + 0.0, pz), v3(1, 0, 0), 0.115, 160 + s, 4);
  }
  for (const [y, z] of [[2.03, z1], [1.41, z0]] as const) log(x, v3(x0 - 0.2, y, z), v3(x1 + 0.22, y + 0.01, z), 0.07, 0.06, POLE, 170 + y, 0.012, 'both');
  for (let i = 0; i < (fern ? 0 : 8); i++) {
    const s = lerp(0.14, W - 0.14, i / 7), p = shedRoof(s, 0.01), q = shedRoof(s, 1.03);
    log(x, p.add(v3(0, -0.04, 0)), q.add(v3(0, -0.04, 0)), 0.034, 0.03, POLE, 180 + i, 0.008, 'both');
  }
  thatch(x, shedRoof, { S: W, closed: false, courses: 6, run: 3.3, thick: 0.13, seed: 777 });
  // Obere Kante: gebundenes Strohbündel
  const front = range(0, W, fern ? 2 : 12).map((s) => shedRoof(s, 0.995).add(v3(0, 0.09, 0.02)));
  tube(x, m.straw, front, (k) => 0.12 * (1 + (hash01(k + 5) - 0.5) * 0.14), fern ? 6 : 12, shade(STRAW[2], 6), { tile: 0.7, dark: 0.3 });
  for (let i = 0; i < 6; i++) lashing(x, shedRoof(lerp(0.2, W - 0.2, i / 5), 0.995).add(v3(0, 0.09, 0.02)), v3(1, 0, 0), 0.128, 190 + i, 3);
  if (!fern) for (let i = 0; i < 460; i++) {
    const k = 6000 + i, s = hash01(k) * W, p = shedRoof(s, 0.99).add(v3(0, 0.03 + hash01(k + 1) * 0.17, 0.09)), d = v3((hash01(k + 2) - 0.5) * 0.4, (hash01(k + 3) - 0.6) * 0.7, 1).normalize();
    stalk(x, p, p.clone().addScaledVector(d, 0.08 + hash01(k + 4) * 0.1), v3(1, 0, 0), v3(0, 0.75, 0.66), 0.015, pick(STRAW, k), 0.8, 1.12);
  }
  // Rückwand aus blankem Flechtwerk
  if (fern) b.block(m.wood, (x0 + x1) / 2, 0.55, z0, x1 - x0, 1.1, 0.05, shade(WITHY[0], 2), 'x', 0);
  else wattle(x, (s, y, off) => v3(s, y, z0 + off), x0 + 0.14, x1 - 0.12, 0.03, 1.18, 0.25, 0.026, 900, 2.0);

  // Trockenregal mit lederharten, ungebrannten Gefäßen
  const rz = z0 + 0.42;
  for (const sx of [x0 + 0.26, x1 - 0.3]) for (const e of [-1, 1]) log(x, v3(sx, 0, rz + e * 0.19), v3(sx, 1.36 + (e < 0 ? 0 : 0.1), rz + e * 0.17), 0.036, 0.03, POLE, 200 + sx + e, 0.01);
  [0.32, 0.76, 1.16].forEach((y, j) => {
    for (const sx of [x0 + 0.26, x1 - 0.3]) log(x, v3(sx, y, rz - 0.26), v3(sx, y, rz + 0.27), 0.028, 0.028, POLE, 210 + y + sx, 0.005, 'both');
    for (let i = 0; i < 3; i++) b.block(m.wood, (x0 + x1) / 2, y + 0.045 + hash01(i + j * 3) * 0.008, rz - 0.15 + i * 0.15, x1 - x0 - 0.28 + hash01(i + j) * 0.1, 0.034, 0.138, shade(SPLIT, 220 + i + j * 5, 0.12), 'x', 0.12);
    const sets: Array<Array<[keyof typeof SHAPES, number]>> = [
      [['jar', 0.36], ['kumpf', 0.26], ['jar', 0.33], ['amphora', 0.37], ['kumpf', 0.24]],
      [['beaker', 0.25], ['jug', 0.3], ['beaker', 0.27], ['bowl', 0.11], ['kumpf', 0.22], ['jug', 0.28]],
      [['bowl', 0.1], ['kumpf', 0.19], ['beaker', 0.21], ['bowl', 0.12], ['beaker', 0.2]],
    ];
    sets[j].forEach(([sh, h], i) => {
      const n = sets[j].length, px = lerp(x0 + 0.5, x1 - 0.52, i / (n - 1));
      pot(x, sh, 'raw', v3(px, y + 0.066, rz + (hash01(i + j * 7) - 0.5) * 0.08), h, 240 + i + j * 10, { handles: i % 3 === 1 ? 2 : 0, tint: i % 4 === 2 ? 0xdcc4a8 : 0xffffff });
    });
  });

  // Töpferscheibe: Lagerstein, Achse, Holzscheibe (Scheibe und Werkstück drehen sich)
  const w = WHEEL;
  b.blob(m.stone, v3(w.x, 0.06, w.z), 0.3, 0.13, 0.27, shade(STONES[0], 1), 71, 0.75, 0.06, fern ? 7 : 14, 7);
  log(x, v3(w.x, 0.1, w.z), v3(w.x, w.y - 0.02, w.z), 0.075, 0.06, POLE_DARK, 250, 0, 'none');
  const l: Ctx = { ...x, b: live_ }, R = 0.4;
  live_.lathe(m.wood, [[0.02, -0.075], [R - 0.03, -0.07], [R, -0.05], [R, -0.015], [R - 0.015, 0]], fern ? 10 : 30, (a) => shade(POLE, Math.floor(a * 2), 0.06), 0.7);
  endGrain(l, v3(0, 0, 0), v3(0, 1, 0), R - 0.014, 8);
  if (!fern) for (let i = 0; i < 5; i++) live_.blob(m.wet, pol(i * 1.3, 0.24 + hash01(i) * 0.1, 0.004), 0.03 + hash01(i + 2) * 0.03, 0.008, 0.03, shade(WET_CLAY, i), i, 1, 0.2, 7, 3);
  pot(l, 'jar', 'wet', v3(0, 0.0, 0), 0.36, 262, { tint: 0xfff2e4 });
  // Sitzklotz mit Fell, Wasserschale, Tonballen, Werkzeug auf einem Brett
  log(x, v3(w.x + 0.05, 0, w.z - 0.72), v3(w.x + 0.05, 0.34, w.z - 0.72), 0.19, 0.18, POLE_DARK, 270, 0);
  b.blob(m.straw, v3(w.x + 0.05, 0.36, w.z - 0.72), 0.23, 0.04, 0.21, new THREE.Color(0xe8d4b0), 9, 0.8, 0.09, 14, 5);
  if (fern) return;
  const bx = w.x - 0.86;
  for (const e of [-1, 1]) log(x, v3(bx, 0, w.z - 0.1 + e * 0.32), v3(bx, 0.36, w.z - 0.1 + e * 0.32), 0.1, 0.095, POLE_DARK, 280 + e, 0);
  b.block(m.wood, bx, 0.385, w.z - 0.1, 0.36, 0.055, 0.98, shade(SPLIT, 5), 'z', 0.12);
  pot(x, 'bowl', 'plain', v3(bx + 0.02, 0.412, w.z - 0.38), 0.13, 290);
  b.within(frame(v3(bx + 0.02, 0, w.z - 0.38)), () => b.lathe(m.wet, [[0.128, 0.505], [0.001, 0.506]], 16, () => new THREE.Color(0xa6bcc0)));
  b.blob(m.wet, v3(bx - 0.02, 0.47, w.z + 0.02), 0.13, 0.085, 0.11, shade(WET_CLAY, 3), 31, 0.85, 0.08, 14, 8);
  b.blob(m.wet, v3(bx + 0.07, 0.445, w.z + 0.2), 0.065, 0.045, 0.06, shade(WET_CLAY, 4), 32, 0.9, 0.08, 10, 6);
  tube(x, m.stone, [v3(bx - 0.1, 0.425, w.z + 0.2), v3(bx - 0.03, 0.43, w.z + 0.34)], (k) => 0.014 - k * 0.009, 6, new THREE.Color(0xf4ead4));
  tube(x, m.wood, [v3(bx + 0.02, 0.425, w.z + 0.33), v3(bx + 0.13, 0.425, w.z + 0.3)], 0.011, 6, shade(POLE, 2));
}
const WHEEL = { x: 2.92, y: 0.5, z: -0.98 };

// ── Brennofen ───────────────────────────────────────
const KILN = { x: -2.62, z: 1.72, ry: 0.42, R: 1.02, H: 1.42 };
const kilnR = (t: number) => KILN.R * Math.pow(Math.cos(t * Math.PI * 0.455), 0.72);
const kilnY = (t: number) => KILN.H * Math.pow(Math.sin(t * Math.PI * 0.455), 0.92) * 1.01;

function buildKiln(x: Ctx) {
  const { b, m, fern } = x, body = new THREE.Color(0xeab888), hot = new THREE.Color(0xd4774a), soot = new THREE.Color(0x54443a), pale = new THREE.Color(0xf6d8ac);
  b.within(frame(v3(KILN.x, 0, KILN.z), KILN.ry), () => {
    const seg = fern ? 14 : 56, front = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
    const mouthHole = (a: number, t: number) => Math.abs(front(a)) < 0.34 && kilnY(t) < 0.5;
    b.grid(m.daub, range(-Math.PI, Math.PI, seg), range(0, 1, fern ? 6 : 26), (a, t) => {
      const cx = Math.sin(a), cz = Math.cos(a), y = kilnY(t), n1 = soft(cx * 2 + 10, y * 2.2 + cz * 2 + 10, 111), n2 = soft(cx * 6 + 30, y * 6 + cz * 6 + 30, 112);
      const coil = Math.sin(y * 34 + n1 * 3) * 0.007, r = kilnR(t) + (n1 - 0.5) * 0.09 + (n2 - 0.5) * 0.035 + coil;
      const above = Math.exp(-Math.pow(front(a) / 0.34, 2)) * smoothstep(y, 0.4, 0.62) * (1 - smoothstep(y, 0.75, 1.2 + n2 * 0.3));
      const vent = smoothstep(t, 0.84, 1.0);
      const c = body.clone().lerp(pale, smoothstep(n1, 0.5, 0.85) * 0.6).lerp(hot, clamp((1 - smoothstep(y, 0.1, 0.9)) * 0.55 + (n2 - 0.5) * 0.5, 0, 0.8));
      c.lerp(soot, clamp(above * 1.05 * (0.7 + n1 * 0.5) + vent * 0.65, 0, 0.82));
      return { p: pol(a, r, y), uv: [(a * 0.9) / 1.3, (y * 1.25) / 1.3], c, s: 0.8 + 0.2 * smoothstep(y, 0, 0.35) };
    }, { closed: true, skip: mouthHole });
    // Innenraum: rußig, unten vom Feuer erhellt
    b.grid(m.daub, range(-Math.PI, Math.PI, fern ? 10 : 28), range(0, 1, 6), (a, t) => ({ p: pol(a, kilnR(t) - 0.15, kilnY(t) - 0.04), uv: [a / 1.3, kilnY(t) / 1.3], c: hot.clone().lerp(soot, t), s: 0.7 }), { closed: true, flip: true, skip: mouthHole });
    // Schürkanal: gemauerter Lehmbogen mit dicker Lippe
    const Z0 = KILN.R - 0.34, Z1 = KILN.R + 0.3, arch = (q: number, w: number, h: number, z: number) => v3(-Math.cos(q) * w, Math.pow(Math.sin(q), 0.8) * h, z), qs = range(0, Math.PI, fern ? 6 : 18);
    b.grid(m.daub, qs, range(0, 1, fern ? 1 : 6), (q, t) => ({
      p: arch(q, 0.44 + (soft(q * 3, t * 4, 113) - 0.5) * 0.05 + (1 - t) * 0.06, 0.62 + (1 - t) * 0.06, lerp(Z0, Z1, t)), uv: [q * 0.5, t * 0.5], c: body.clone().lerp(hot, 0.35 + 0.3 * t), s: 0.92,
    }), { flip: true });
    b.grid(m.daub, qs, range(0, 1, 3), (q, t) => ({ p: arch(q, 0.27, 0.43, lerp(Z0 - 0.1, Z1, t)), uv: [q * 0.4, t * 0.5], c: hot.clone().lerp(soot, 0.55), s: lerp(1.1, 0.75, t) }));
    tube(x, m.daub, qs.map((q) => arch(q, 0.355, 0.525, Z1)), (k) => 0.1 + hash01(k + 3) * 0.012, fern ? 6 : 12, body.clone().lerp(hot, 0.45).lerp(soot, 0.12), { tile: 1.3, up: v3(0, 0, 1) });
    // Abzug oben mit Wulst
    const vy = kilnY(1), vr = kilnR(1);
    tube(x, m.daub, range(0, TAU, 20).map((a) => pol(a, vr + 0.0, vy + 0.01)), (k) => 0.065 + hash01((k % 20) + 7) * 0.012, 10, body.clone().lerp(soot, 0.4), { tile: 1.3, loop: true, up: v3(0, 1, 0) });
    b.grid(m.daub, range(0, TAU, 12), [0, 1], (a, t) => ({ p: pol(a, t ? 0.01 : vr, vy - 0.12), uv: [a, t], c: new THREE.Color(0x2c2420) }), { closed: true });
    // Beschickungsluke, mit Lehmplatte und Wulst verschlossen
    b.within(frame(pol(1.25, kilnR(0.42) - 0.04, kilnY(0.42)), 1.25, -0.5), () => {
      b.blob(m.daub, v3(0, 0, 0.01), 0.27, 0.27, 0.05, shade(0xe8b080, 9, 0.02), 12, 0.95, 0.03, fern ? 8 : 22, 7);
      if (fern) return;
      tube(x, m.daub, range(0, TAU, 20).map((a) => v3(Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0.02)), (k) => 0.045 + hash01((k % 20) + 2) * 0.012, 9, body.clone().lerp(hot, 0.3), { tile: 1.3, loop: true, up: v3(0, 0, 1) });
      for (const e of [-1, 1]) tube(x, m.daub, range(0, 1, 7).map((t) => v3(lerp(-0.1, 0.1, t), e * 0.0 + 0.02, 0.05 + Math.sin(t * Math.PI) * 0.07)), 0.024, 8, shade(0xe8b080, 10));
    });
    // Glut und brennende Äste
    const ember = [0xff8a26, 0xffc050, 0xc8380c, 0x5a1c0c, 0xf0560c];
    for (let i = 0; i < (fern ? 8 : 70); i++) {
      const z = 0.25 + hash01(i * 3) * 0.95, px = (hash01(i * 3 + 1) - 0.5) * 0.44, s = fern ? 0.08 : 0.02 + hash01(i * 3 + 2) * 0.026;
      b.blob(m.ember, v3(px, 0.025 + hash01(i + 9) * 0.06, z), s * 1.3, s * 0.8, s, new THREE.Color(ember[i % 5]), i, 0.7, 0.2, 6, 3);
    }
    for (let i = 0; i < 5; i++) {
      const px = -0.16 + i * 0.08;
      log(x, v3(px * 0.5, 0.17 + (i % 2) * 0.05, 0.5), v3(px * 1.5, 0.08 + (i % 2) * 0.07, Z1 + 0.22 + hash01(i) * 0.2), 0.034, 0.04, POLE_DARK, 610 + i, 0.012);
    }
    // Steinkranz und Aschehaufen
    for (let i = 0; i < (fern ? 10 : 26); i++) {
      const a = 0.5 + ((i + hash01(i) * 0.3) / 26) * (TAU - 1.0) * (fern ? 2.6 : 1), r = 0.14 + hash01(i + 60) * 0.06;
      b.within(frame(pol(a, KILN.R + 0.08, 0.04), a), () => b.blob(m.stone, v3(0, 0, 0), r * 1.1, r * 0.85, r * 0.8, pick(STONES, i * 3 + 40), i + 60, 0.78, 0.08, fern ? 6 : 10, fern ? 3 : 6));
    }
    b.blob(m.daub, v3(0.6, 0.02, 1.5), 0.3, 0.075, 0.24, new THREE.Color(0xa89684), 5, 1, 0.07, 18, 7);
  });
}

// ── Hof ─────────────────────────────────────────────

function firewood(x: Ctx, at: V, ry: number, cols: number, rows: number, len: number, seed: number) {
  const { b, m, fern } = x, d = 0.15;
  b.within(frame(at, ry), () => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols - (j % 2); i++) {
      const k = seed + j * 31 + i * 7, px = (i - (cols - 1) / 2 + (j % 2) * 0.5) * d, y = 0.075 + j * d * 0.86, l = len * (0.88 + hash01(k) * 0.2), r = 0.066 + hash01(k + 1) * 0.013;
      log(x, v3(px, y, -l / 2), v3(px + (hash01(k + 2) - 0.5) * 0.02, y, l / 2), r, r * 0.95, hash01(k + 3) > 0.5 ? 0xa88058 : 0x94704e, k, 0.006, fern ? 'end' : 'both');
    }
    for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) log(x, v3(s * ((cols / 2) * d + 0.05), 0, z * len * 1.4), v3(s * ((cols / 2) * d + 0.06), rows * d + 0.14, z * len * 1.4), 0.028, 0.022, POLE, seed + s + z, 0.01);
    if (!fern) b.blob(m.straw, v3(0, 0.02, 0), 0.01, 0.01, 0.01, WHITE, 1, 1, 0, 4, 2);
  });
}

function basket(x: Ctx, at: V, R: number, H: number, seed: number) {
  const { b, m, fern } = x;
  b.within(frame(at, seed), () => {
    const rad = (y: number) => R * (0.78 + 0.26 * Math.sin((y / H) * 1.9));
    b.lathe(m.wood, [[0.01, 0.02], [rad(0) - 0.015, 0.02], [rad(H * 0.5) - 0.02, H * 0.5], [rad(H) - 0.02, H]], fern ? 9 : 20, () => new THREE.Color(0x8a6840), 0.3);
    if (!fern) {
      const n = 13, r = 0.0165, rows = Math.round(H / (r * 2));
      for (let i = 0; i < n; i++) tube(x, m.wood, range(0, H + 0.01, 4).map((y) => pol((i / n) * TAU, rad(y), y)), 0.013, 5, shade(WITHY[3], seed + i, 0.1));
      for (let j = 0; j < rows; j++) tube(x, m.wood, range(0, n * 2, n * 2).map((q) => pol((q / (n * 2)) * TAU, rad(j * r * 2) + Math.cos((q / 2) * Math.PI + (j % 2) * Math.PI) * 0.016, (j + 0.5) * r * 2)), r, 4, shade(WITHY[j % 5 === 0 ? 3 : 2], seed + j, 0.12), { tile: 0.3 });
      tube(x, m.wood, range(0, TAU, 24).map((a) => pol(a, rad(H), H + 0.012 + Math.sin(a * 12) * 0.004)), 0.024, 7, shade(WITHY[2], seed), { tile: 0.25, loop: true });
      for (const s of [0, Math.PI]) tube(x, m.wood, range(0, Math.PI, 8).map((q) => pol(s + Math.cos(q) * 0.3, rad(H), H + Math.sin(q) * 0.12)), 0.016, 6, shade(WITHY[1], seed + s));
    }
    for (let i = 0; i < 9; i++) b.blob(m.wet, pol(i * 2.4, R * 0.62 * Math.sqrt(i / 9), H * 0.9 + (1 - i / 9) * 0.1), 0.12, 0.085, 0.11, shade(i % 3 ? WET_CLAY : 0xb8a48e, seed + i, 0.08), i + seed, 0.8, 0.12, fern ? 5 : 11, fern ? 3 : 6);
  });
}

function tuft({ b, m }: Ctx, x: number, z: number, size: number, seed: number, flower?: number) {
  const up = v3(0, 1, 0);
  for (let i = 0; i < 8; i++) {
    const a = hash01(seed + i) * TAU, h = size * (0.6 + hash01(seed + i + 20) * 0.6), lean = h * (0.25 + hash01(seed + i + 40) * 0.4);
    const d = v3(Math.sin(a), 0, Math.cos(a)), s = v3(d.z, 0, -d.x).multiplyScalar(size * 0.065);
    const p = v3(x, 0, z).addScaledVector(d, size * 0.12), mid = p.clone().addScaledVector(d, lean * 0.35).setY(h * 0.6), top = p.clone().addScaledVector(d, lean).setY(h);
    const c = shade(hash01(seed + i + 60) > 0.6 ? 0xa8bc50 : 0x76a440, seed + i, 0.15), n = up.clone().addScaledVector(d, 0.35).normalize();
    const put = (q: V, k: number) => b.vertex(m.plant, q, n, 0, 0, c, k);
    const l = p.clone().sub(s), r = p.clone().add(s), ml = mid.clone().addScaledVector(s, -0.7), mr = mid.clone().addScaledVector(s, 0.7);
    put(l, 0.55); put(r, 0.55); put(mr, 0.9); put(l, 0.55); put(mr, 0.9); put(ml, 0.9); put(ml, 0.9); put(mr, 0.9); put(top, 1.1);
    if (flower !== undefined && i < 4) for (let k = 0; k < 5; k++) {
      const e = (t: number) => top.clone().add(v3(Math.sin((t / 5) * TAU) * size * 0.1, 0.012, Math.cos((t / 5) * TAU) * size * 0.1)), fc = shade(flower, seed + i, 0.1);
      b.vertex(m.plant, top, up, 0, 0, new THREE.Color(0xf0c040)); b.vertex(m.plant, e(k + 0.1), up, 0, 0, fc); b.vertex(m.plant, e(k + 0.9), up, 0, 0, fc);
    }
  }
}

const PIT = { x: 0.98, z: 2.5 };
const yardRim = (a: number) => 4.05 + 0.2 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 121) - 0.5) * 0.7;

function buildYard(x: Ctx) {
  const { b, m, fern } = x, A = new THREE.Color(0xcfa876), B = new THREE.Color(0xac8658), C = new THREE.Color(0xe4c899), grey = new THREE.Color(0x9a8d80);
  const mouth = v3(KILN.x + Math.sin(KILN.ry) * 1.75, 0, KILN.z + Math.cos(KILN.ry) * 1.75);
  b.grid(m.soil, range(0, TAU, fern ? 40 : 72), range(0.001, 1, fern ? 8 : 26), (a, t) => {
    const r = t * 4.5, px = Math.sin(a) * r, pz = Math.cos(a) * r, n1 = soft(px * 1.1 + 20, pz * 1.1 + 20, 122), n2 = soft(px * 3.2 + 30, pz * 3.2 + 30, 123);
    const c = A.clone().lerp(B, n1 * 0.7).lerp(C, smoothstep(n2, 0.55, 0.95) * 0.55);
    const path = Math.exp(-Math.pow((px + 0.75 - pz * 0.12) / 0.5, 2)) * smoothstep(pz, -0.2, 0.4);
    c.lerp(C, path * 0.6);
    c.lerp(grey, Math.exp(-Math.pow(Math.hypot(px - mouth.x, pz - mouth.z) / 0.55, 2)) * 0.75);
    c.lerp(new THREE.Color(0xb39a80), Math.exp(-Math.pow(Math.hypot(px - PIT.x, pz - PIT.z) / 0.95, 4)) * 0.7);
    const edge = yardRim(a) + path * 0.4 + 0.7 * Math.exp(-Math.pow(Math.hypot(px - mouth.x, pz - mouth.z) / 1.0, 2)) + 0.5 * Math.exp(-Math.pow(Math.hypot(px - KILN.x, pz - KILN.z) / 1.6, 4)) - r + (n2 - 0.5) * 0.9 + (n1 - 0.5) * 0.4;
    return { p: v3(px, 0.02 + 0.025 * (1 - t), pz), uv: [px / 1.5, pz / 1.5], c, s: 0.96, a: smoothstep(edge, -0.05, 0.55) * smoothstep(4.5 - r, 0, 0.25) };
  }, { closed: true, flip: true });

  // Tongrube: Lehmkranz mit nassem, zertretenem Ton
  b.within(frame(v3(PIT.x, 0, PIT.z), 0.2), () => {
    b.grid(m.wet, range(0, TAU, fern ? 12 : 40), range(0.01, 1, fern ? 2 : 12), (a, t) => {
      const r = t * 0.6, px = Math.sin(a) * r * 1.2, pz = Math.cos(a) * r, n = soft(px * 6 + 20, pz * 6 + 20, 131);
      return { p: v3(px, 0.06 + n * 0.07 * (1 - t * 0.5), pz), uv: [px, pz], c: new THREE.Color(WET_CLAY).lerp(new THREE.Color(0x8c7a68), n), s: 1.0 };
    }, { closed: true, flip: true });
    tube(x, m.daub, range(0, TAU, 30).map((a) => v3(Math.sin(a) * 0.74, 0.04, Math.cos(a) * 0.62)), (k) => 0.105 + hash01(k % 30) * 0.035, fern ? 6 : 12, new THREE.Color(0xcdb595), { tile: 1.3, loop: true, up: v3(0, 1, 0) });
    if (fern) return;
    // Stampfer und Grabstock
    log(x, v3(0.2, 0.06, -0.1), v3(0.78, 0.98, -0.42), 0.045, 0.024, POLE, 650, 0.008);
    for (const [px, pz, r] of [[-0.3, 0.12, 0.3], [-0.05, 0.26, 0.5], [0.24, 0.2, -0.2]] as const) b.within(frame(v3(px, 0.115, pz), r), () => b.blob(m.wet, v3(0, 0, 0), 0.055, 0.012, 0.12, new THREE.Color(0x7c6a58), 3, 0.9, 0.04, 10, 4));
  });
  basket(x, v3(PIT.x + 1.02, 0.02, PIT.z + 0.18), 0.27, 0.34, 3);
  basket(x, v3(1.42, 0.02, 0.42), 0.24, 0.3, 5);

  // Brennholz: großer Stapel an der Hüttenwand, kleiner Haufen am Ofen
  firewood(x, v3(-3.52, 0.02, -1.5), Math.PI / 2, 9, 5, 0.62, 660);
  firewood(x, v3(-3.75, 0.02, 0.35), 0.55, 4, 3, 0.55, 760);

  // Auslage: Bohle auf Hölzern mit bemalter Ware
  const tx = 2.72, tz = 1.2;
  b.within(frame(v3(tx, 0, tz), -0.12), () => {
    for (const s of [-1, 1]) log(x, v3(s * 0.62, 0.13, -0.32), v3(s * 0.62, 0.13, 0.32), 0.12, 0.115, POLE_DARK, 680 + s, 0.01, 'both');
    for (const [i, z] of [-0.17, 0.17].entries()) b.block(m.wood, 0.02 * i, 0.285, z, 1.86 + i * 0.08, 0.07, 0.325, shade(SPLIT, 690 + i, 0.1), 'x', 0.12);
    ([['jar', 'cream', -0.7, -0.08, 0.42, 2], ['bowl', 'red', -0.3, 0.12, 0.13, 0], ['jug', 'wave', 0.03, -0.12, 0.38, 1], ['kumpf', 'band', 0.4, 0.05, 0.27, 2], ['beaker', 'red', 0.78, -0.12, 0.3, 0], ['beaker', 'cream', 0.72, 0.17, 0.24, 0], ['bowl', 'cream', 0.08, 0.19, 0.09, 0]] as const)
      .forEach(([sh, w, px, pz, h, n], i) => pot(x, sh, w, v3(px, 0.322, pz), h, 700 + i, { handles: n }));
    if (!fern) { pot(x, 'bowl', 'wave', v3(-0.3, 0.36, 0.12), 0.125, 711); pot(x, 'bowl', 'plain', v3(-0.3, 0.4, 0.12), 0.12, 712); }
  });
  // Große Vorratsgefäße davor und daneben
  ([['amphora', 'cream', 2.35, 2.1, 0.9, 2], ['jar', 'wave', 2.95, 2.22, 0.66, 2], ['amphora', 'plain', 3.52, 1.72, 0.84, 2], ['kumpf', 'red', 3.42, 2.3, 0.4, 0], ['jar', 'band', 1.78, 1.72, 0.52, 2], ['amphora', 'wave', 0.86, 0.08, 0.72, 2], ['jar', 'plain', 1.22, -0.02, 0.5, 0]] as const)
    .forEach(([sh, w, px, pz, h, n], i) => pot(x, sh, w, v3(px, 0.02, pz), h, 720 + i, { handles: n, tilt: (hash01(i) - 0.5) * 0.05 }));
  pot(x, 'jug', 'plain', v3(-1.0, 0.16, 3.05), 0.42, 740, { lying: true, ry: 0.7, handles: 1 });
  pot(x, 'bowl', 'brown', v3(-1.62, 0.02, 0.55), 0.16, 741);
  pot(x, 'jar', 'plain', v3(-1.3, 0.02, 0.32), 0.48, 742, { handles: 2 });

  // Flechtzaun rechts, darauf Töpfe zum Trocknen gestülpt
  const F: Array<[number, number]> = [[4.12, 0.0], [4.16, 0.55], [4.08, 1.1], [3.98, 1.65], [3.82, 2.2]], len = F.length - 1;
  const onFence = (s: number, y: number, off: number) => {
    const k = clamp(Math.floor(s), 0, len - 1), t = s - k, [ax, az] = F[k], [cx, cz] = F[k + 1], l = Math.hypot(cx - ax, cz - az);
    return v3(lerp(ax, cx, t) + ((cz - az) / l) * off, y, lerp(az, cz, t) - ((cx - ax) / l) * off);
  };
  if (!fern) wattle(x, onFence, 0.02, len - 0.02, 0.04, 0.52, 0.36, 0.021, 950, 2.05);
  F.forEach(([px, pz], i) => {
    const h = 0.8 + hash01(i + 3) * 0.12;
    log(x, v3(px, -0.05, pz), v3(px + (hash01(i) - 0.5) * 0.05, h, pz), 0.045, 0.032, POLE, 960 + i, 0.012);
    if (i % 2 === 1 || i === 4) b.within(frame(v3(px, h + 0.19, pz), i, Math.PI + 0.14), () => pot(x, i === 1 ? 'jar' : 'beaker', i === 1 ? 'red' : 'plain', v3(0, 0, 0), 0.32, 970 + i));
  });
  if (fern) return;

  // Scherbenhaufen beim Ofen, verstreute Scherben
  for (let i = 0; i < 34; i++) {
    const heap = i < 24, a = hash01(i * 3 + 5) * TAU, r = Math.sqrt(hash01(i * 3 + 6)) * (heap ? 0.34 : 1.5), px = (heap ? -1.1 : -0.4) + Math.sin(a) * r, pz = (heap ? 2.1 : 2.2) + Math.cos(a) * r;
    if (Math.hypot(px - PIT.x, pz - PIT.z) < 0.95) continue;
    shard(x, v3(px, heap ? 0.05 + (0.34 - r) * 0.32 : 0.045, pz), 0.34 + hash01(i) * 0.25, (['plain', 'band', 'plain', 'cream', 'band', 'plain', 'wave'] as const)[i % 7], 980 + i * 6);
  }
  const free = (px: number, pz: number) => {
    const hx = px - HUT.x, hz = pz - HUT.z;
    return !(Math.abs(hx) < 2.2 && Math.abs(hz) < 1.65) && Math.hypot(px - KILN.x, pz - KILN.z) > 1.3 && Math.hypot(px - PIT.x, pz - PIT.z) > 0.95 && !(px > 1.6 && px < 4 && pz < 0 && pz > -3) && !(Math.abs(px + 0.75) < 0.5 && pz > -0.3);
  };
  for (let i = 0; i < 90; i++) {
    const a = hash01(i * 3 + 1) * TAU, r = Math.sqrt(hash01(i * 3 + 2)) * 4.1, px = Math.sin(a) * r, pz = Math.cos(a) * r, s = 0.02 + Math.pow(hash01(i * 3 + 3), 3) * 0.07;
    if (free(px, pz)) b.blob(m.stone, v3(px, s * 0.3 + 0.02, pz), s * 1.2, s * 0.7, s, pick(STONES, i), i, 0.9, 0.12, 7, 4);
  }
  for (let i = 0; i < 190; i++) {
    const a = hash01(i * 5 + 700) * TAU, wall = i % 4 === 0;
    let px: number, pz: number;
    if (wall) { const s = 1.6 + hash01(i * 5 + 701) * (PLAN.L - 3.4), p = wallPoint(s, 0, 0.28, false); px = p.x; pz = p.z; }
    else { const r = yardRim(a) - 0.35 + hash01(i * 5 + 701) * 0.6; px = Math.sin(a) * r; pz = Math.cos(a) * r; }
    if (Math.hypot(px, pz) > 4.4 || Math.hypot(px - mouth.x, pz - mouth.z) < 0.75 || (!wall && !free(px, pz)) || (px > -1.4 && px < 0 && pz > 0)) continue;
    const f = hash01(i * 5 + 702);
    tuft(x, px, pz, 0.15 + hash01(i * 5 + 703) * 0.17, i * 11, f > 0.9 ? 0xe0503a : f > 0.8 ? 0xfaf4e4 : f > 0.73 ? 0x7c8ae8 : undefined);
  }
}

/** Eine Fassung der Töpferei: statischer Teil plus Töpferscheibe (Gruppe `scheibe`). */
export function toepfereiModel(kit: BauKit, far = false): THREE.Group {
  const m = potteryMaterials(kit), x: Ctx = { b: new PartBin(far), m, fern: far }, wheelBin = new PartBin(far);
  buildYard(x);
  buildHut(x);
  buildHutRoof(x);
  buildShed(x, wheelBin);
  buildKiln(x);
  const g = x.b.build([m.soil, m.ember]), wheel = wheelBin.build();
  wheel.name = 'scheibe';
  wheel.position.set(WHEEL.x, WHEEL.y, WHEEL.z);
  g.add(wheel);
  return g;
}

/** Weicher Ofenrauch aus Punkten, die immer zur Kamera zeigen (ein Zeichenaufruf). */
function addSmoke(g: THREE.Group, daylight: DaylightState, anims: Anim[], at: V) {
  if (typeof document === 'undefined') return;
  const cv = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), c = cv.getContext('2d')!;
  const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [k, a] of [[0, 0.8], [0.35, 0.5], [0.7, 0.14], [1, 0]] as const) grad.addColorStop(k, `rgba(255,255,255,${a})`);
  c.fillStyle = grad; c.fillRect(0, 0, 64, 64);
  const N = 16, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 4), size = new Float32Array(N);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  geo.setAttribute('puff', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), size: 1, transparent: true, depthWrite: false, vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('uniform float size;', 'uniform float size;\nattribute float puff;').replace('gl_PointSize = size;', 'gl_PointSize = size * puff * length(modelMatrix[0].xyz);');
  };
  const points = new THREE.Points(geo, mat), tone = lerp(0.86, 0.3, daylight.nightGlow);
  points.frustumCulled = false;
  points.position.copy(at);
  live(points);
  g.add(points);
  const update = (t: number) => {
    for (let i = 0; i < N; i++) {
      const f = (t * 0.13 + i / N) % 1, h = hash01(i + 3);
      pos.set([f * f * 1.1 + Math.sin(f * 5 + i * 2) * 0.12 * f, f * 2.5, -f * f * 0.5 + Math.cos(f * 4 + i) * 0.1 * f], i * 3);
      col.set([tone, tone * 0.985, tone * 0.96, 0.34 * smoothstep(f, 0, 0.08) * Math.pow(1 - f, 1.3)], i * 4);
      size[i] = 0.55 + f * (1.9 + h * 0.8);
    }
    for (const k of ['position', 'color', 'puff']) geo.getAttribute(k).needsUpdate = true;
  };
  update(0);
  anims.push(update);
}

/** Töpferei fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle; dazu Feuer, Rauch und Feuerschein. */
export function buildToepferei(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const m = potteryMaterials(kit), g = new THREE.Group();
  const model = new DetailModel(kit, 'toepferei', (far) => toepfereiModel(kit, far), 60);
  live(model);
  g.add(model);
  // Von Hand angestoßen: Schwung, langsames Auslaufen, neuer Stoß
  let turn = 0;
  anims.push((t, dt) => {
    turn = (turn + dt * (1.1 + 2.6 * Math.exp(-(t % 7) * 0.45))) % TAU;
    for (const w of model.parts('scheibe')) w.rotation.y = turn;
  });

  const at = (z: number, y: number) => v3(KILN.x + Math.sin(KILN.ry) * z, y, KILN.z + Math.cos(KILN.ry) * z);
  const fire = at(KILN.R + 0.02, 0.08), smoke = at(0, KILN.H + 0.12);
  addCampfireFlames(g, daylight, anims, { x: fire.x, y: fire.y, z: fire.z, radius: 0.13, height: 0.34, dayOpacity: 0.85, seed: 5, light: true, lightIntensity: 5, lightRange: 7 });
  addSmoke(g, daylight, anims, smoke);

  // Feuerschein auf dem Boden vor dem Ofenmund
  const gb = new PartBin(), c = at(1.75, 0.055), strength = 0.07 + daylight.nightGlow * 0.6;
  gb.grid(m.glow, range(0, TAU, 24), range(0.02, 1, 5), (a, t) => ({ p: v3(c.x + Math.sin(a) * t * 1.15, c.y, c.z + Math.cos(a) * t * 1.15), uv: [0, 0], c: new THREE.Color(0xff7a26), s: Math.pow(1 - t, 1.8) * strength, a: 1 }), { closed: true, flip: true });
  const halo = gb.build([m.glow]);
  live(halo);
  g.add(halo);
  anims.push((t) => {
    const k = 0.86 + 0.1 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 17.1 + 1);
    m.glow.color.setScalar(k);
    m.ember.color.setScalar(k * 1.1);
  });
  return g;
}
