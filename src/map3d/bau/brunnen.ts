// Brunnen (Epoche 2, s_well): Feldsteinring mit echtem Schacht, unten glänzt das Wasser. Zwei Gabelpfosten tragen die Seilwinde und ein
// kleines Strohdach; der Eimer sinkt langsam hinab und kommt wieder hoch. Rundum Trittplatten, Tränke, Krüge am Tragjoch, Blumen und Moos.
// Alles in Metern (Fußabdruck 2,8 m), Vorderseite +Z, Wasserspiegel bei y = −1,35.
import * as THREE from 'three';
import { landHole } from '../boden';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { rope } from './fels';
import { jung, lashing, log, OCHRE as RED, POLE, pot, ridgeRoll, SPLIT, thatch, type Ctx } from './jungstein';
import { hash01, type BauKit } from './kit';
import { banner, flicker, torch, torchFlames } from './krieger';
import { forkPost, torchGlow } from './lager';
import { still, trough, WATER, waterYoke } from './landbau';
import { bush, fern } from './natur';
import { frame, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { dressYard, flatStone, peeled, STONE, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 2.75;
const rim = (a: number) => 2.55 + 0.08 * Math.sin(a * 5 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 781) - 0.5) * 0.25;
/** Schacht: innen, außen, Höhe des Rings, Wasserspiegel. */
const IN = 0.74, OUT = 1.12, TOP = 0.78, DEEP = -1.35, HOLE = 0.93, AXLE = 1.72;
const C = v3(0, 0, -0.35), SIGN = v3(-1.3, 0, 1.95), TORCHES = [v3(1.75, 0, 1.55)];

function buildShaft(t: UrzeitBuilder) {
  const { b, m, hi } = t, tones = [0xdcc498, 0xcdb488, 0xe8d0a0, 0xc4ae88, 0xd6b480];
  b.within(frame(C), () => {
    // dunkler Kern, Steine innen und außen davor
    b.lathe(m.stone, [[OUT - 0.1, -0.05], [OUT - 0.12, TOP - 0.1], [IN + 0.1, TOP - 0.1], [IN + 0.06, DEEP - 0.1]], hi ? 28 : 18, (_, k) => new THREE.Color(k > 0.8 ? 0x4c463a : 0x8a7a60));
    b.grid(still(t), range(0, TAU, hi ? 28 : 10), [0.001, IN + 0.1], (a, r) => ({ p: pol(a, r, DEEP), uv: [Math.sin(a) * r, Math.cos(a) * r], c: new THREE.Color(0x4f7f86) }), { closed: true, flip: true });
    const ring = (y: number, r: number, face: number, n: number, h: number, seed: number, dim: number, moss = 0) => {
      for (let i = 0; i < n; i++) {
        const s = seed + i * 4, a = ((i + ((seed / 100) % 2) * 0.5 + (hash01(s) - 0.5) * 0.3) / n) * TAU, w = ((TAU * r) / n) * 0.56 * (0.9 + hash01(s + 1) * 0.25), c = shade(tones[Math.floor(hash01(s + 2) * 5)], s, 0.1).multiplyScalar(dim);
        if (hash01(s + 3) < moss) c.lerp(new THREE.Color(0xa3a35c), 0.38);
        b.within(frame(pol(a, r, y), a + (face < 0 ? Math.PI : 0), 0, (hash01(s + 3) - 0.5) * 0.12), () => b.blob(m.stone, v3(0, 0, 0), w, h * 0.6, 0.15, c, s, 0.72, hi ? 0.05 : 0, hi ? 11 : 6, hi ? 7 : 4));
      }
    };
    for (let j = 0; j < 4; j++) ring(0.09 + j * 0.185, OUT - 0.1 - j * 0.012, 1, hi ? 19 : 11, 0.2, 78000 + j * 100, 1, j < 2 ? 0.35 : 0.1);
    for (let j = 0; j < (hi ? 11 : 4); j++) ring(TOP - 0.2 - j * (hi ? 0.19 : 0.5), IN + 0.08, -1, hi ? 13 : 8, hi ? 0.2 : 0.5, 78500 + j * 100, 0.95 - 0.52 * smoothstep(j * (hi ? 0.19 : 0.5), 0.2, 1.9), 0.3);
    // Kranz aus flachen Decksteinen, von Seilen und Händen blank
    const n = hi ? 13 : 9;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.1; b.within(frame(pol(a, (IN + OUT) / 2, TOP - 0.03), a, (hash01(i) - 0.5) * 0.06), () => b.blob(m.stone, v3(0, 0, 0), ((TAU * 0.96) / n) * 0.54, 0.085, 0.235, shade([0xecdab4, 0xdfcba4, 0xf0e2c2][i % 3], i, 0.07), 78900 + i, 0.6, hi ? 0.04 : 0, hi ? 13 : 7, hi ? 7 : 4)); }
  });
}

function buildFrame(t: UrzeitBuilder, x: Ctx) {
  const { b, m, hi } = t, X = v3(1, 0, 0);
  b.within(frame(C), () => {
    for (const s of [-1, 1]) {
      forkPost(t, v3(s * 1.27, 0, 0), AXLE - 0.02, 0.095, v3(0, 0, 1), 79000 + s);
      log(x, v3(s * 1.27, 0, -0.2), v3(s * 1.27, 2.62, -0.16), 0.07, 0.055, POLE, 79004 + s, 0.012);
      for (const f of [-1, 1]) log(x, v3(s * 1.27, 1.98, f * 0.62 - 0.05), v3(s * 1.27, 2.78, -0.1 - f * 0.06), 0.045, 0.04, POLE, 79008 + s * 3 + f, 0.008, 'both');
      log(x, v3(s * 1.27, 2.2, -0.62), v3(s * 1.27, 2.2, 0.52), 0.045, 0.042, POLE, 79016 + s, 0.008, 'both'); lashing(x, v3(s * 1.27, 2.2, -0.17), v3(0, 0, 1), 0.08, 79018 + s, 5); lashing(x, v3(s * 1.27, 2.62, -0.14), X, 0.075, 79020 + s, 5);
    }
    log(x, v3(-1.55, 2.66, -0.12), v3(1.55, 2.68, -0.12), 0.055, 0.05, POLE, 79030, 0.008, 'both');
    for (const f of [-1, 1]) log(x, v3(-1.5, 2.12, -0.05 + f * 0.6), v3(1.5, 2.13, -0.05 + f * 0.6), 0.045, 0.04, POLE, 79031 + f, 0.008, 'both');
    const S = 3.3, o = { S, closed: false, courses: 4, run: 1.15, thick: 0.13, density: 0.6, cell: 0.2 }, sag = (s: number) => -0.05 * Math.sin((s / S) * Math.PI);
    thatch(x, (s, k) => v3(-S / 2 + s, lerp(1.98, 2.76, k) + sag(s), lerp(0.84, -0.1, k)), { ...o, seed: 79100 });
    thatch(x, (s, k) => v3(S / 2 - s, lerp(1.98, 2.76, k) + sag(s), lerp(-0.98, -0.1, k)), { ...o, seed: 79200 });
    ridgeRoll(x, (k) => v3(lerp(-S / 2 - 0.08, S / 2 + 0.08, k), 2.88 - 0.05 * Math.sin(k * Math.PI), -0.1), v3(0, 0, 1), 0.105, 3, 79300);
  });
  // Trittplatten rund um den Brunnen und nach vorn
  for (let i = 0; i < 11; i++) { const a = -2.3 + i * 0.46, r = 1.52 + hash01(i + 791) * 0.12; b.within(frame(pol(a, r, 0.0).add(C), hash01(i) * 6), () => flatStone(t, 0.32 + hash01(i + 792) * 0.07, 0.055, 0.27, shade(STONE[i % 4], i, 0.08), 79400 + i)); }
  for (const [i, [px, z]] of ([[-0.05, 1.75], [0.3, 2.2], [-0.45, 2.25]] as const).entries()) b.within(frame(v3(px, 0, z), i), () => flatStone(t, 0.31, 0.05, 0.26, shade(STONE[i], i, 0.08), 79420 + i));
  // Tränke, Krüge, Schöpfbank
  b.within(frame(v3(-1.75, 0, 0.75), 1.25), () => trough(t, 1.35, 0.23, 79500, WATER));
  waterYoke(t, x, v3(1.15, 0, 2.05), 0.25, 79510);
  b.within(frame(v3(1.85, 0, -0.2), 1.45), () => { b.block(m.wood, 0, 0.38, 0, 1.0, 0.06, 0.32, shade(SPLIT, 79, 0.1), 'x', 0.12); for (const s of [-1, 1]) for (const f of [-1, 1]) log(x, v3(s * 0.42, 0, f * 0.13), v3(s * 0.36, 0.36, f * 0.08), 0.04, 0.036, POLE, 79520 + s * 3 + f, 0, 'none'); });
  pot(x, 'amphora', 'band', v3(1.82, 0.41, -0.5), 0.55, 79530, { handles: 2 }); pot(x, 'jug', 'red', v3(1.88, 0.41, -0.08), 0.32, 79531, { handles: 1 }); pot(x, 'beaker', 'cream', v3(1.9, 0.41, 0.18), 0.2, 79532);
  pot(x, 'bowl', 'red', pol(0.35, 0.94, TOP + 0.05).add(C), 0.1, 79533);
  // Feuchtigkeit: Farn, Blumen, Moos
  for (const [i, [a, r]] of ([[2.4, 1.4], [3.2, 1.38], [-2.5, 1.42]] as const).entries()) fern(t, pol(a, r, 0).add(C), 0.32, 79600 + i * 5);
  bush(t, v3(1.25, -0.03, -1.95), 0.45, 0.55, 79620, { leaves: hi ? 200 : 0, fruit: [0xf2c33c, 0xfaf4e4], fruits: 12 });
  for (let i = 0; i < 46; i += hi ? 1 : 5) { const a = 1.6 + hash01(i + 795) * 3.1, r = 1.3 + hash01(i + 796) * 0.9, p = pol(a, r, 0).add(C), f = hash01(i + 797); if (Math.hypot(p.x, p.z) < R - 0.2) tuft(b, m.parts, p.x, p.z, 0.14 + hash01(i) * 0.14, i * 7, f > 0.7 ? 0x8a8ce8 : f > 0.5 ? 0xfaf4e4 : f > 0.35 ? 0xf2c33c : undefined); }
  log(x, SIGN.clone().setY(-0.05), SIGN.clone().setY(2.5), 0.06, 0.045, POLE, 79700, 0.01);
  for (let i = 0; i < 5; i++) t.pebble(pol(i * 1.26, 0.15, 0.05).add(SIGN), 0.11, 0.08, 0.1, 79701 + i);
  TORCHES.forEach((p, i) => torch(t, p, 79710 + i * 5));
}

/** Eine Fassung des Brunnens; Welle, Seil, Eimer, Banner und Flamme sind eigene, bewegte Gruppen. */
export function brunnenModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far), x = jung(t);
  t.stones = [8, 5];
  yard(t, R, rim, (px, z, c) => { c.lerp(new THREE.Color(0x9c7a52), 0.4 * (1 - smoothstep(Math.hypot(px - C.x, z - C.z), 1.2, 1.9))); return 1.5; }, 1.3, (px, z) => smoothstep(Math.hypot(px - C.x, z - C.z), HOLE - 0.03, HOLE + 0.08));
  buildShaft(t);
  buildFrame(t, x);
  dressYard(t, R, rim, 40, 50, (px, z) => Math.hypot(px, z) < R - 0.1 && Math.hypot(px - C.x, z - C.z) > 1.3);
  const g = t.b.build([m.soil, m.ember]);
  const part = (name: string, p: V, fn: (q: UrzeitBuilder, y: Ctx) => void) => { const q = new UrzeitBuilder(m, !far, far); fn(q, jung(q)); const o = q.b.build(); o.name = name; o.position.copy(p); g.add(o); };
  part('banner', SIGN.clone().add(v3(0, 2.32, 0.09)), (q) => banner(q, 0.6, 0.85, { ground: 0xe9d3a4, motif: 'drops', ink: 0x3f6f7c, trim: RED }, 79800));
  // Welle mit Kurbelkreuz
  part('welle', C.clone().setY(AXLE), (q, y) => {
    log(y, v3(-1.42, 0, 0), v3(1.5, 0, 0), 0.075, 0.07, SPLIT, 79810, 0.004, 'both');
    q.coil(v3(0, 0, 0), v3(1, 0, 0), 0.085, 11, 0.018, 79811);
    for (const a of [0, Math.PI / 2]) log(y, v3(1.44, -Math.cos(a) * 0.4, -Math.sin(a) * 0.4), v3(1.44, Math.cos(a) * 0.4, Math.sin(a) * 0.4), 0.026, 0.024, POLE, 79812 + a, 0.005, 'both');
  });
  // Seil: ein Meter lang, wird auf die Länge gezogen
  part('seil', C.clone().setY(AXLE), (q) => rope(q, v3(0, 0, 0.08), v3(0, -1, 0.08), 0, 0.016, 79820));
  part('eimer', C.clone().add(v3(0, bucketY(0), 0.08)), (q) => {
    const { b, m: mm } = q, n = q.hi ? 12 : 7;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, w = ((TAU * 0.17) / n) * 1.04; b.within(frame(pol(a, 0.158, -0.4), a, 0.06), () => b.block(mm.wood, 0, 0.16, 0, w, 0.32, 0.026, shade(SPLIT, i + 80, 0.16), 'y', 0.1)); }
    b.lathe(mm.wood, [[0.001, -0.37], [0.15, -0.37]], 14, () => new THREE.Color(0x8a6844)); b.lathe(still(q), [[0.16, -0.16], [0.001, -0.155]], 14, () => new THREE.Color(WATER));
    if (q.hi) for (const y of [-0.33, -0.15]) b.within(frame(v3(0, y, 0)), () => q.tube(mm.rope, range(0, TAU, 18).map((a) => pol(a, 0.178 + (y + 0.4) * 0.05, 0)), 0.012, v3(0, 1, 0), new THREE.Color(0xd8b47c), { sides: 5, closed: true }));
    q.tube(mm.wood, range(0, Math.PI, q.hi ? 10 : 4).map((a) => v3(Math.cos(a) * 0.17, -0.1 + Math.sin(a) * 0.12, 0)), 0.013, v3(0, 0, 1), peeled(79830), { sides: 6 });
  });
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}
/** Höhe der Eimeraufhängung zur Zeit `t`: unten und oben kurz warten. */
const bucketY = (t: number) => lerp(-0.92, 1.36, smoothstep(0.5 + 0.62 * Math.sin(t * 0.38 + 0.9), 0, 1));

/** Brunnen fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle; das Gelände bekommt ein echtes Loch. */
export function buildBrunnen(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'brunnen-1', (far) => brunnenModel(kit, far), 34), hole = landHole(C, HOLE);
  live(model, hole);
  g.add(model, hole);
  anims.push((t) => {
    const y = bucketY(t);
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    for (const f of model.parts('welle')) f.rotation.x = (y - AXLE) / 0.09;
    for (const f of model.parts('seil')) f.scale.y = AXLE - y;
    for (const f of model.parts('eimer')) { f.position.y = y; f.rotation.y = 0.3 * Math.sin(t * 0.5); }
    TORCHES.forEach((_, i) => { for (const f of model.parts(`flamme${i}`)) flicker(f, t, i); });
  });
  torchGlow(g, kit, daylight, TORCHES);
  return g;
}
