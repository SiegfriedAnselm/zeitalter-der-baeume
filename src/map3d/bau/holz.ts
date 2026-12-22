// Gemeinsame Teile für alles, was Holz verarbeitet (zuerst Sägewerk), gedacht auch für Plattenwerk, Zimmerei, Böttcherei:
// Bretter, Trockenstapel, angelehnte Bretter, aufgespaltene Stämme, Keile, Späne und Sägemehl.
import * as THREE from 'three';
import { lashing, log, POLE, type Ctx } from './jungstein';
import { hash01 } from './kit';
import { frame, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { bark, FRESH, peeled, type UrzeitBuilder } from './urzeit';

const { lerp } = THREE.MathUtils;

export const BOARD = [0xf4d09a, 0xe9bd82, 0xfbdcaa, 0xdfb47c];
const tone = (s: number, amount = 0.09) => shade(BOARD[Math.floor(hash01(s) * 4)], s + 1, amount);

/** Gespaltenes Brett entlang X, Mitte = Ursprung: Kanten leicht krumm, ein Ende schräg gebrochen. */
export function board(t: UrzeitBuilder, local: THREE.Matrix4, len: number, w: number, th: number, seed: number) {
  const { b, m, hi } = t, c = tone(seed), n = hi ? 4 : 1;
  b.within(local, () => {
    if (!hi) { b.block(m.wood, 0, 0, 0, len, th, w, c, 'x', 0); return; }
    const edge = (s: number, k: number) => s * (w / 2) * (1 + (hash01(seed + k * 3 + s) - 0.5) * 0.13), X = (k: number, s: number) => (k / n - 0.5) * len + (k === n ? s * 0.03 * (hash01(seed) - 0.5) * 2 : 0), warp = (k: number) => Math.sin((k / n) * Math.PI) * (hash01(seed + 7) - 0.5) * th * 0.5;
    const u = hash01(seed + 2) * 3, at = (k: number, s: number, y: number) => v3(X(k, s), warp(k) + (y * th) / 2, edge(s, k));
    for (let k = 0; k < n; k++) {
      const o: [number, number] = [u, (k / n) * len];
      b.quad(m.wood, at(k, -1, 1), at(k, 1, 1), at(k + 1, 1, 1), at(k + 1, -1, 1), c, 0.9, o); // oben
      b.quad(m.wood, at(k, 1, -1), at(k, -1, -1), at(k + 1, -1, -1), at(k + 1, 1, -1), c, 0.9, o, [0.8, 0.8]);
      b.quad(m.wood, at(k, 1, 1), at(k, 1, -1), at(k + 1, 1, -1), at(k + 1, 1, 1), c, 0.9, o, [0.93, 0.93]);
      b.quad(m.wood, at(k, -1, -1), at(k, -1, 1), at(k + 1, -1, 1), at(k + 1, -1, -1), c, 0.9, o, [0.93, 0.93]);
    }
    const end = shade(FRESH, seed + 9, 0.08);
    b.quad(m.end, at(n, 1, -1), at(n, -1, -1), at(n, -1, 1), at(n, 1, 1), end, 0.5, [0.2, 0.55]);
    b.quad(m.end, at(0, -1, -1), at(0, 1, -1), at(0, 1, 1), at(0, -1, 1), end, 0.5, [0.2, 0.55]);
  });
}

/** Trockenstapel: Bretter in Lagen mit Leisten dazwischen, damit Luft hindurchzieht; Bretter liegen entlang X, `missing` = fehlende in der obersten Lage. */
export function boardStack(t: UrzeitBuilder, x: Ctx, at: V, ry: number, len: number, cols: number, rows: number, seed: number, missing = 1) {
  const { b, m, hi } = t, w = 0.27, th = 0.055, step = 0.1, W = cols * (w + 0.025);
  b.within(frame(at, ry), () => {
    for (const s of [-1, 1]) log(x, v3(s * len * 0.34, 0.075, -W / 2 - 0.12), v3(s * len * 0.34, 0.075, W / 2 + 0.12), 0.08, 0.075, POLE, seed + s, 0.006, 'both');
    if (!hi) { for (let j = 0; j < rows; j += 2) b.block(m.wood, 0, 0.2 + j * step, 0, len, step * 1.1, W, tone(seed + j, 0.12), 'x', 0); return; }
    for (let j = 0; j < rows; j++) {
      const y = 0.18 + j * step;
      for (let i = 0; i < cols - (j === rows - 1 ? missing : 0); i++) { const s = seed + 10 + j * 31 + i * 7; board(t, frame(v3((hash01(s) - 0.5) * 0.14, y, (i - (cols - 1) / 2) * (w + 0.025)), (hash01(s + 1) - 0.5) * 0.02), len * (0.95 + hash01(s + 2) * 0.08), w * (0.9 + hash01(s + 3) * 0.12), th, s); }
      if (j < rows - 1) for (const k of [-0.36, 0, 0.36]) b.block(m.wood, k * len, y + step / 2, 0, 0.05, step - th + 0.004, W + 0.05, shade(POLE, seed + j * 3 + k, 0.12), 'z', 0.1);
    }
  });
}

/** Trockenreihe: Bretter lehnen abwechselnd von beiden Seiten an einer Stange (entlang X). */
export function boardRow(t: UrzeitBuilder, x: Ctx, at: V, ry: number, W: number, n: number, h: number, seed: number) {
  t.b.within(frame(at, ry), () => {
    const H = h * 0.86;
    for (const s of [-1, 1]) { for (const f of [-1, 1]) log(x, v3((s * W) / 2 + s * 0.08, -0.05, f * 0.42), v3((s * W) / 2 + s * 0.08, H + 0.16, -f * 0.06), 0.05, 0.042, POLE, seed + s * 3 + f, 0.01); lashing(x, v3((s * W) / 2 + s * 0.08, H, 0), v3(1, 0, 0), 0.075, seed + s, 5); }
    log(x, v3(-W / 2 - 0.25, H, 0), v3(W / 2 + 0.25, H, 0), 0.05, 0.045, POLE, seed + 9, 0.006, 'both');
    for (let i = 0; i < n; i++) {
      const s = seed + 20 + i * 5, f = i % 2 ? 1 : -1, px = lerp(-W / 2 + 0.16, W / 2 - 0.16, i / (n - 1)), l = h * (0.95 + hash01(s) * 0.12), lean = Math.atan2(0.52, H);
      // Brett steht hochkant auf: seine Länge läuft nach oben, die breite Seite zeigt nach außen
      const M = frame(v3(px + (hash01(s + 1) - 0.5) * 0.06, 0, f * 0.6), 0, -f * lean, (hash01(s + 2) - 0.5) * 0.04).multiply(new THREE.Matrix4().makeBasis(v3(0, 1, 0), v3(0, 0, 1), v3(1, 0, 0)).setPosition(v3(0, l / 2, 0)));
      board(t, M, l, 0.26 + hash01(s + 3) * 0.05, 0.055, s);
    }
  });
}

/** Aufgespaltener Stamm entlang X um die Mitte (0, `y`, 0): zwei Hälften mit Spalt `gap(x)` in Z-Richtung, innen helles Holz; `flat` = vorn ist schon eine Schwarte abgesägt, so weit steht die Fläche vor. */
export function cleftLog(t: UrzeitBuilder, x0: number, x1: number, y: number, r: number, gap: (x: number) => number, seed: number, smooth = false, flat = r) {
  const { b, m, hi } = t, arc = range(0, Math.PI, hi ? 14 : 4), xs = range(x0, x1, hi ? 9 : 1), rag = (px: number, k: number) => (hi && !smooth ? 0.014 * Math.sin(px * 11 + k * 2) + (hash01(Math.round(px * 9) + k) - 0.5) * 0.018 : 0);
  for (const s of [-1, 1]) {
    const rr = (a: number, px: number) => r * (hi ? 1 + 0.05 * Math.sin(a * 3 + seed) + 0.03 * Math.sin(px * 5 + a) : 1);
    const cut = s > 0 && flat < r ? Math.asin(flat / r) : Math.PI / 2, skin = (as: number[]) => b.grid(m.bark, as, xs, (a, px) => ({ p: v3(px, y - Math.cos(a) * rr(a, px), s * (gap(px) + Math.sin(a) * rr(a, px))), uv: [a * 0.6, px], c: bark(seed + s) }), { flip: s > 0 });
    if (cut < Math.PI / 2) {
      for (const q of [0, Math.PI - cut]) skin(range(q, q + cut, hi ? 5 : 2));
      const hh = Math.cos(cut) * r;
      b.grid(m.wood, hi ? [-1, 0, 1] : [-1, 1], xs, (k, px) => ({ p: v3(px, y + k * (k < 0 ? rr(cut, px) * Math.cos(cut) : -rr(Math.PI - cut, px) * Math.cos(Math.PI - cut)), gap(px) + Math.sin(cut) * (k ? rr(k < 0 ? cut : Math.PI - cut, px) : r)), uv: [k * hh, px], c: shade(FRESH, Math.round(px * 5) + 7, 0.07) }), { flip: true });
    } else skin(arc);
    b.grid(m.wood, hi ? [-1, -0.4, 0.2, 1] : [-1, 1], xs, (k, px) => ({ p: v3(px, y + k * r, s * (gap(px) + rag(px, k))), uv: [k * 0.3, px], c: shade(FRESH, Math.round(px * 5) + s, 0.07) }), { flip: s < 0 });
    for (const e of [-1, 1]) { const px = e > 0 ? x1 : x0; b.grid(m.end, arc, [0.001, 1], (a, k) => ({ p: v3(px, y - Math.cos(a) * r * k, s * (gap(px) + Math.min(Math.sin(a) * r, s > 0 ? flat : r) * k)), uv: [0.5 + s * Math.sin(a) * k * 0.48, 0.5 - Math.cos(a) * k * 0.48], c: shade(FRESH, s + e + seed) }), { flip: s * e < 0 }); }
  }
}

/** Holzkeil, Spitze nach -Y im Punkt `at`; `across` = Drehung um Y (Schneide entlang X bei 0). */
export function wedge(t: UrzeitBuilder, at: V, h: number, seed: number, ry = 0) {
  t.b.within(frame(at, ry), () => t.b.beam(t.m.wood, v3(0, h, 0), v3(0, 0, 0), h * 0.3, h * 0.34, peeled(seed), { up: v3(0, 0, 1), h1: 0.015, bevel: 0.12, seed }));
}

/** Späne rund um eine Stelle: flache Splitter und eingerollte Hobelspäne (`curls` = Anteil). */
export function shavings(t: UrzeitBuilder, at: V, r: number, n: number, seed: number, curls = 0.35) {
  const { b, m, hi } = t;
  for (let i = 0; i < n; i += hi ? 1 : 10) {
    const s = seed + i * 5, a = hash01(s) * TAU, q = r * Math.pow(hash01(s + 1), 0.7), c = tone(s + 2, 0.12);
    b.within(frame(pol(a, q, 0.025 + 0.05 * (1 - q / r) * hash01(s + 5)).add(at), hash01(s + 3) * TAU, (hash01(s + 4) - 0.5) * 0.7), () => {
      if (hi && hash01(s + 6) < curls) {
        const R = 0.022 + hash01(s + 7) * 0.022, w = 0.03 + hash01(s + 8) * 0.03;
        for (const flip of [false, true]) b.grid(m.wood, [-w, w], range(0, 4.6, 6), (px, k) => ({ p: v3(px, R + Math.sin(k) * R * (1 - k * 0.09), Math.cos(k) * R * (1 - k * 0.09)), uv: [px, k * R], c, s: flip ? 0.85 : 1.03 }), { flip });
      } else { const L = (0.06 + hash01(s + 2) * 0.13) * (hi ? 1 : 2.2); b.block(m.wood, 0, 0, 0, L * 0.45, hi ? 0.013 : 0.03, L, c, 'z', 0); }
    });
  }
}

/** Haufen aus feinem Sägemehl. */
export function sawdust(t: UrzeitBuilder, at: V, R: number, H: number, seed: number) {
  const { b, m, hi } = t;
  b.within(frame(at), () => b.grid(m.stone, range(0, TAU, hi ? 28 : 9), hi ? range(0.001, 1, 9) : [0.001, 0.5, 1], (a, k) => {
    const px = Math.sin(a) * k * R, z = Math.cos(a) * k * R, e = R * k * (1 + 0.16 * Math.sin(a * 3 + seed)), n = soft(px * 5 + 20, z * 5 + 20 + seed, 851);
    return { p: v3(Math.sin(a) * e, 0.015 + H * Math.pow(1 - k, 1.25) * (0.85 + n * 0.3), Math.cos(a) * e), uv: [px * 2, z * 2], c: new THREE.Color(0xffcf8a).lerp(new THREE.Color(0xe2a862), n * 0.8) };
  }, { closed: true, flip: true }));
}
