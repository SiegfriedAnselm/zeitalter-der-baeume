// Lager der Krieger (Epoche 1, k_camp): drei spitze, bemalte Zelte um ein großes Feuer, das hintere gehört dem Häuptling.
// Davor Kriegstrommel, Trophäenpfahl, Banner, zusammengestellte Speere und ein Gestell mit Trockenfleisch, hinten ein niedriger Spitzpfahlzaun.
// Alles in Metern (Platz 6 m Radius), Vorderseite +Z. Feuer, Rauch, Fackeln und Banner bewegen sich, nachts leuchten die Zelte.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { addSoftSmoke } from './effekte';
import { hash01, type BauKit } from './kit';
import { banner, club, crisp, EARTH, feather, flicker, PAINT_WHITE, pelt, shield, spearStack, stakes, SUN, TEAL, torch, torchFlames, trophyPole } from './krieger';
import { frame, PartBin, pol, range, shade, soft, TAU, v3, type V } from './teile';
import {
  bark, dressYard, drum, fireEffects, fireplace, firewood, OCHRE, paint, peeled, pouch, ROPE, seat, skull, stroke, UrzeitBuilder, urzeitMaterials, yard, type MOTIFS,
} from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────
interface Tent { x: number; z: number; ry: number; R: number; H: number; base: number; top: number; seed: number; motifs: Array<[keyof typeof MOTIFS, number, number, number, number]> }
const FIRE = v3(0, 0, 0.95);
const FIRE_R = 0.62;
const TENTS: Tent[] = [
  { x: 0, z: -3.55, ry: 0, R: 1.78, H: 4.15, base: OCHRE, top: OCHRE, seed: 5000, motifs: [['aurochs', 0.95, 0.38, 0.95, OCHRE], ['aurochs', -0.95, 0.38, 0.95, OCHRE], ['hunter', 1.9, 0.4, 0.95, EARTH], ['hunter', -1.9, 0.4, 0.95, EARTH], ['stag', 3.14, 0.4, 1.1, OCHRE]] },
  { x: -3.75, z: -0.5, ry: 1.2, R: 1.5, H: 3.45, base: EARTH, top: EARTH, seed: 5300, motifs: [['hand', 0.75, 0.4, 0.6, OCHRE], ['hand', -0.75, 0.4, 0.6, OCHRE], ['stag', 1.7, 0.4, 0.95, OCHRE], ['spiral', -1.7, 0.4, 0.8, OCHRE], ['aurochs', 3.14, 0.4, 0.95, EARTH]] },
  { x: 3.75, z: -0.5, ry: -1.2, R: 1.5, H: 3.45, base: TEAL, top: OCHRE, seed: 5600, motifs: [['hunter', 0.8, 0.4, 0.85, EARTH], ['hunter', -0.8, 0.4, 0.85, OCHRE], ['spiral', 1.75, 0.4, 0.8, OCHRE], ['stag', -1.75, 0.4, 0.95, OCHRE], ['sun', 3.14, 0.42, 0.9, OCHRE]] },
];
const FLAG = v3(-3.75, 0, 3.55);
const FLAG_H = 3.6;
const TORCHES = [v3(-1.35, 0, 5.15), v3(1.35, 0, 5.15)];
const FENCE_R = 5.72;
const rim = (a: number) => 5.72 + 0.09 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 251) - 0.5) * 0.45;

// ── Zelt ────────────────────────────────────────────
const POLES = 11, DOOR = { half: 0.42, k: 0.46 };

/** Zelthaut: `a` 0 = Eingang, `k` 0 = Boden … 1 = Rauchöffnung; zwischen den Stangen hängt sie leicht durch. */
const skinOf = (c: Tent) => (a: number, k: number, lift = 0): V => {
  const sag = 0.05 * Math.pow(Math.sin((a * POLES) / 2), 2) * Math.sin(Math.min(1, k * 0.9 + 0.12) * Math.PI), r = c.R * (1 - 0.92 * k) - sag + lift;
  return v3(Math.sin(a) * r, k * c.H + lift * 0.4, Math.cos(a) * r);
};
const doorHalf = (k: number) => (k < DOOR.k ? DOOR.half * Math.pow(1 - k / DOOR.k, 0.85) / (1 - 0.92 * k) : 0);
const wrap = (u: number, k: number) => { const d = doorHalf(k); return lerp(d, TAU - d, u); };
const out = (a: number) => v3(Math.sin(a), 0.42, Math.cos(a)).normalize();
const HIDES = [0xf6d9ac, 0xecc592, 0xfdecca, 0xe3b27c];

function buildTent(t: UrzeitBuilder, c: Tent, chief: boolean) {
  const { b, m, hi } = t, skin = skinOf(c), cuts = [0.15, 0.175, 0.76, 0.785], n = hi ? 9 : 5;
  const tone = (u: number, k: number, a: number) => {
    const band = k < 0.15 ? c.base : k < 0.175 ? PAINT_WHITE : k > 0.785 ? c.top : k > 0.76 ? PAINT_WHITE : 0;
    const w = hi ? 0.88 + 0.2 * soft(a * 4 + c.seed, k * 11 + 3, 253) : 1;
    if (band) return new THREE.Color(band).multiplyScalar(w);
    const row = k < 0.46 ? 0 : 1, q = u * n + row * 0.5, i = Math.floor(q), f = q - i, blot = soft(a * 3 + c.seed, k * 8 + 7, 254);
    return new THREE.Color(HIDES[Math.floor(hash01(c.seed + i * 3 + row * 40) * 4)]).lerp(new THREE.Color(0xc08850), hi ? (1 - smoothstep(Math.min(f, 1 - f), 0, 0.07)) * 0.4 + (1 - smoothstep(blot, 0.16, 0.36)) * 0.3 : 0).multiplyScalar(w);
  };
  b.within(frame(v3(c.x, 0, c.z), c.ry), () => {
    b.grid(m.hide, range(0, 1, hi ? 66 : 14), crisp(range(0, 1, hi ? 16 : 3), cuts), (u, k) => { const a = wrap(u, k); return { p: skin(a, k), uv: [u * 7, k * 3.4], c: tone(u, k, a), s: 0.88 + 0.12 * smoothstep(k, 0, 0.1) }; });
    b.grid(m.hide, range(0, 1, hi ? 44 : 10), hi ? range(0, 1, 7) : [0, DOOR.k, 1], (u, k) => ({ p: skin(wrap(u, k), k, -0.025), uv: [u * 7, k * 3.4], c: new THREE.Color(0xc99c6a) }), { flip: true });
    // Stangen: oben gekreuzt und gebunden, die Enden ragen weit heraus
    for (let i = 0; i < POLES; i += hi ? 1 : 2) {
      const a = ((i + 0.5) / POLES) * TAU, s = c.seed + i, foot = pol(a, c.R * 0.97, 0), cross = pol(a + 0.6, -0.05, c.H * 1.045 + (i % 3) * 0.03), d = cross.clone().sub(foot).normalize(), end = cross.clone().addScaledVector(d, 0.72 + hash01(s) * 0.36);
      if (hi) t.log(skin(a, 0, -0.085), skin(a, 0.97, -0.055), 0.042, 0.03, { tint: bark(s), seed: s, seg: 7, rings: 5, bend: 0 });
      t.log(skin(a, 0.95, -0.03), end, 0.034, 0.02, { mat: i % 2 ? m.wood : m.bark, tint: i % 2 ? peeled(s) : bark(s), seed: s + 20, seg: 8, rings: 4, bend: 0.01 });
      if (hi && i % 3 === 0) { const e = end.clone().addScaledVector(d, -0.03); t.tube(m.hide, [e, e.clone().add(v3(0.06, -0.13, 0.02)), e.clone().add(v3(0.1, -0.32, 0.05))], (k) => 0.018 * (1 - k * 0.7), v3(0, 0, 1), new THREE.Color(c.base), { sides: 4 }); }
    }
    t.coil(v3(0, c.H * 1.045, 0), v3(0, 1, 0), 0.115, 5, 0.022, c.seed);
    // Rauchklappen links und rechts der Öffnung, mit eigenen Stangen aufgespannt
    for (const s of [-1, 1]) {
      const at = (q: number, v: number) => { const k = lerp(0.72, 0.985, v), p = skin(s * 0.16, k, 0.02), far = q * lerp(0.12, 0.42, v); return p.add(v3(s * far, far * 0.12, far * 0.75 + 0.02 * Math.sin(v * 9 + q * 3))); };
      for (const f of hi ? [false] : [false, true]) b.grid(m.hide, range(0, 1, hi ? 6 : 1), range(0, 1, hi ? 8 : 1), (q, v) => ({ p: at(q, v), uv: [q, v * 2], c: new THREE.Color(hi && q > 0.8 ? PAINT_WHITE : c.top) }), { flip: s < 0 !== f });
      const tip = at(0.97, 0.97), foot = pol(Math.PI + s * -0.85, c.R + 0.22, 0);
      if (hi) t.log(foot, tip.clone().addScaledVector(tip.clone().sub(foot).normalize(), 0.14), 0.024, 0.016, { mat: m.wood, tint: peeled(c.seed + 40 + s), seed: c.seed + 40 + s, seg: 7, rings: 7, bend: 0.03 });
    }
    // Holznadeln über dem Eingang
    if (hi) for (let i = 0; i < 9; i++) { const p = skin(0, lerp(DOOR.k + 0.015, 0.72, i / 8), 0.028); t.tube(m.wood, [p.clone().add(v3(-0.13, 0.012, -0.012)), p, p.clone().add(v3(0.13, -0.012, -0.012))], 0.011, v3(0, 1, 0), peeled(i), { sides: 5 }); }
    // Eingang: aufgeschlagene Häute, gefüttert mit hellem Fell
    for (const s of [-1, 1]) for (const back of hi ? [false] : [false, true]) b.grid(m.hide, range(0, 1, hi ? 14 : 1), range(0, 1, hi ? 10 : 1), (q, v) => {
      const k = lerp(0.015, DOOR.k * 0.94, v), w = (0.44 * (1 - v) + 0.03) * q, a = s * (doorHalf(k) + w * (0.72 + 0.1 * Math.sin(v * 7)));
      return { p: skin(a, k, 0.03 + 0.11 * Math.sin(q * Math.PI * 0.9) * (1 - v * 0.6)), uv: [q * 0.6, v * 1.6], c: new THREE.Color(0xffeccb).lerp(new THREE.Color(0xdda56a), smoothstep(q, 0.7, 1) * 0.7) };
    }, { flip: s < 0 !== back });
    // Zeltheringe und Steine am Saum
    const S = hi ? 22 : 9;
    for (let i = 0; i < S; i++) {
      const a = 0.62 + (i / (S - 1)) * (TAU - 1.24), r = 0.1 + hash01(c.seed + i) * 0.06;
      if (i % 3 || !hi) b.within(frame(skin(a, 0, 0.1).setY(r * 0.45), a), () => t.pebble(v3(0, 0, 0), r * (hi ? 1.25 : 2), r * 0.8, r, c.seed + i));
      else { const p = skin(a, 0, 0.26), q = skin(a, 0.05, 0.03); t.log(p.clone().setY(-0.03), p.clone().addScaledVector(out(a), 0.05).setY(0.2), 0.024, 0.021, { mat: m.wood, tint: peeled(i), seed: i, seg: 7 }); t.tube(m.rope, [q, p.clone().setY(0.12)], 0.011, v3(0, 1, 0), shade(ROPE, i)); }
    }
    if (!hi) return;
    // Malerei: Punktreihe unten, Zickzack darüber, große Figuren in der Mitte
    const nrm = (p: V) => out(Math.atan2(p.x, p.z)), D = Math.round(c.R * 12);
    for (let i = 0; i < D; i++) { const a = wrap((i + 0.5) / D, 0.08), e = skin(a, 0.08, 0.008), o = out(a), side = v3(Math.cos(a), 0, -Math.sin(a)), up = o.clone().cross(side); for (let q = 0; q < 10; q++) { const g = (w: number) => e.clone().addScaledVector(side, Math.cos((w / 10) * TAU) * 0.075).addScaledVector(up, Math.sin((w / 10) * TAU) * 0.075); for (const p of [e, g(q), g(q + 1)]) b.vertex(m.stone, p, o, p.x, p.y, new THREE.Color(PAINT_WHITE)); } }
    stroke(t, range(0, 72, 72).map((i) => skin(wrap(i / 72, 0.2), 0.205 + (i % 2 ? 0.022 : -0.012), 0.012)), nrm, 0.036, c.base === TEAL ? OCHRE : c.base);
    stroke(t, range(0, 40, 40).map((i) => skin((i / 40) * TAU, 0.73 + (i % 2 ? 0.014 : -0.012), 0.012)), nrm, 0.03, c.top);
    for (const [motif, a0, k0, size, color] of c.motifs) { const r = c.R * (1 - 0.92 * k0); paint(t, motif, size, (x, y) => skin(a0 + x / r, k0 + (y / c.H) * 0.92, 0.014), nrm, color); }
    // Drinnen: Boden und Schlaffelle
    b.grid(m.stone, range(0, TAU, 26), [0.001, 1], (a, k) => ({ p: pol(a, k * (c.R - 0.08), 0.03), uv: [Math.sin(a) * k * 2, Math.cos(a) * k * 2], c: new THREE.Color(0xd9b482) }), { closed: true, flip: true });
    for (const s of [-1, 1]) pelt(t, v3(s * c.R * 0.42, 0.07, -c.R * 0.25), s * 0.3, c.R * 0.36, c.R * 0.5, s > 0 ? [0xb98a5e, 0xf0e0c0, 0x7a5236] : [0xc0713c, 0xf3dcb6, 0x7e4526], c.seed + s, 700);
    if (chief) { b.within(frame(skin(0, DOOR.k + 0.045, 0.14), 0, -0.22), () => skull(t, 1.05)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) feather(t, skin(s * (0.13 + i * 0.09), DOOR.k + 0.03 - i * 0.012, 0.06), v3(s * 0.12, -1, 0.3).normalize(), 0.3, v3(0, 0.25, 1).normalize(), [0xfaf2e2, OCHRE, SUN, 0x4c4a50][i]); }
  });
}

// ── Lagerplatz ──────────────────────────────────────

/** Keule am Knochen auf schrägem Stock, zum Feuer geneigt. */
function meatStick(t: UrzeitBuilder, a: number, seed: number) {
  const { b, m, hi } = t, p = pol(a, FIRE_R + 0.36, -0.03).add(FIRE), q = pol(a, FIRE_R - 0.12, 0.8).add(FIRE), d = q.clone().sub(p).normalize(), [x, z] = t.axes(d);
  t.log(p, q, 0.016, 0.011, { mat: m.wood, tint: peeled(seed), seed, seg: 7 });
  b.within(new THREE.Matrix4().makeBasis(x, d, z).setPosition(p.clone().addScaledVector(d, 0.42)), () => {
    const prof: Array<[number, number]> = [[0.001, 0], [0.075, 0.03], [0.1, 0.12], [0.085, 0.21], [0.045, 0.29], [0.022, 0.33]];
    b.lathe(m.stone, prof, hi ? 16 : 6, (w, k) => shade(k > 4 ? 0xd98f58 : 0xb8683a, Math.floor(w * 3) + seed, 0.16));
    if (hi) { t.tube(m.stone, [v3(0, 0.3, 0), v3(0, 0.42, 0)], 0.017, v3(1, 0, 0), new THREE.Color(0xf3e4c4), { sides: 8 }); for (const s of [-1, 1]) b.blob(m.stone, v3(s * 0.015, 0.43, 0), 0.022, 0.02, 0.02, new THREE.Color(0xf3e4c4), 1, 1, 0, 8, 5); }
  });
}

/** Trockengestell mit Fleischstreifen. */
function buildMeatRack(t: UrzeitBuilder, at: V, ry: number) {
  const { b, m, hi } = t, W = 0.8, H = 1.5;
  b.within(frame(at, ry), () => {
    for (const s of [-1, 1]) {
      for (const z of [-1, 1]) t.log(v3(s * W, -0.05, z * 0.4), v3(s * W, H + 0.18, -z * 0.05), 0.04, 0.032, { mat: z > 0 ? m.wood : m.bark, tint: z > 0 ? peeled(5900 + s) : bark(5900 + s), seed: 5900 + s + z * 3, seg: 8, rings: 5 });
      if (hi) t.lash(v3(s * W, H + 0.02, 0), v3(0, 1, -0.27), 0.034, v3(0, 1, 0.27), 0.034, v3(1, 0, 0), 5910 + s, 4, 0.013, true);
    }
    for (const [j, y, z] of [[0, H + 0.03, 0], [1, 0.86, 0.17]] as const) {
      t.log(v3(-W - 0.16, y, z), v3(W + 0.16, y, z), 0.032, 0.03, { mat: m.wood, tint: peeled(5920 + j), seed: 5920 + j, seg: 9, rings: 6 });
      const n = hi ? 8 : 4;
      for (let i = 0; i < n; i++) {
        const x = lerp(-W + 0.14, W - 0.14, i / (n - 1)), s = 5930 + i + j * 20, L = 0.36 + hash01(s) * 0.18, w = 0.075;
        for (const f of hi ? [false] : [false, true]) b.grid(m.hide, [-1, 0, 1], range(1, 0, hi ? 6 : 1), (q, k) => ({ p: v3(x + q * w * (1 - 0.35 * k * k) + 0.02 * Math.sin(k * 5 + s), y + 0.03 - k * L, z + 0.045 + 0.02 * Math.sin(k * 7 + s) + (q ? 0 : 0.012)), uv: [q * 0.1, k * 0.4], c: shade(q ? 0xc4573c : 0xa83e2c, s + Math.floor(k * 3), 0.12) }), { flip: f });
      }
    }
  });
}

function buildYard(t: UrzeitBuilder) {
  const { b, m, hi } = t;
  yard(t, 5.92, rim, (x, z, c) => {
    const r = Math.hypot(x - FIRE.x, z - FIRE.z);
    c.lerp(new THREE.Color(0xecd6a8), 0.5 * smoothstep(2.4, 1.3, r) + 0.5 * Math.exp(-Math.pow(x / 0.85, 2)) * smoothstep(z, 1.8, 2.8));
    c.lerp(new THREE.Color(0xb9aa98), 0.75 * Math.exp(-Math.pow((r - 0.62) / 0.42, 2)));
    return Math.min(...TENTS.map((q) => 0.8 + 0.2 * smoothstep(Math.hypot(x - q.x, z - q.z) - q.R, 0, 0.6)));
  });
  TENTS.forEach((c, i) => buildTent(t, c, i === 0));
  // Niedriger Zaun im Rücken des Lagers
  const ang = (k: number) => lerp(1.95, TAU - 1.95, k);
  stakes(t, (k) => pol(ang(k), FENCE_R, 0), (k) => pol(ang(k), -1, 0), 62, (k) => 1.0 + 0.3 * Math.sin(k * Math.PI), 0.1, 6000);

  fireplace(t, FIRE, FIRE_R, 6100, 110);
  for (const [i, a] of [2.5, 3.05, 3.6, -1.35].entries()) meatStick(t, a, 6130 + i * 3);
  const around = (a: number, r: number) => pol(a, r, 0).add(FIRE);
  ([[0.95, [0xc78552, 0xf5e3c4, 0x8f5732]], [-0.85, undefined], [2.05, undefined], [-2.05, [0xb7a590, 0xe9dcc4, 0x84705e]]] as Array<[number, [number, number, number] | undefined]>).forEach(([a, p], i) => seat(t, around(a, 1.66), a, 1.15, 0.18, 6150 + i * 9, p));

  // Vorn: Kriegstrommel, Trophäen, Banner; zwischen den Zelten Speere und Schilde
  drum(t, v3(-2.35, 0.01, 3.5), 0.46, 0.86, 6200);
  drum(t, v3(-3.1, 0.01, 3.05), 0.27, 0.56, 6205);
  for (const s of [-1, 1]) club(t, v3(-2.35 + s * 0.12, 0.905, 3.28), v3(-2.3 + s * 0.2, 0.915, 3.72), 0, 6210 + s);
  b.within(frame(v3(2.55, 0, 3.85), -0.18), () => trophyPole(t, 3.5, 6220, [2, 1]));
  b.within(frame(v3(-2.15, 0, -2.35), 0.5), () => spearStack(t, 6250, 0));
  b.within(frame(v3(2.15, 0, -2.35), -0.5), () => spearStack(t, 6270, 3));
  b.within(frame(v3(-2.55, 0.4, 1.75), 1.25, -0.28), () => shield(t, 0.42, 5, 6290));
  t.log(v3(-2.72, -0.02, 1.62), v3(-2.62, 0.72, 1.74), 0.045, 0.04, { mat: m.wood, tint: peeled(6295), seed: 6295, seg: 9 });
  buildMeatRack(t, v3(4.2, 0, 2.45), -1.05);
  firewood(t, v3(-4.75, 0.01, 1.95), Math.PI / 2 - 0.45, 6, 4, 0.6, 6300);
  pouch(t, v3(1.5, 0.01, 3.15), 0.38, 6350);
  t.log(FLAG.clone().setY(-0.05), FLAG.clone().setY(FLAG_H), 0.11, 0.08, { mat: m.wood, tint: peeled(6360), seed: 6360, seg: 15, rings: 13, ground: true, point: 0.3, knots: 2, bend: 0.015, stops: hi ? [0.6, 0.61, 0.8, 0.81] : [], paint: (y) => (y > 0.605 && y < 0.805 ? new THREE.Color(OCHRE) : null) });
  t.coil(FLAG.clone().setY(FLAG_H - 0.55), v3(0, 1, 0), 0.09, 6, 0.018, 6361);
  if (hi) for (let j = 0; j < 9; j++) t.pebble(pol(j * 0.7, 0.21, 0.06).add(FLAG), 0.12, 0.09, 0.1, 6365 + j);
  for (const [i, p] of TORCHES.entries()) torch(t, p, 6380 + i * 5);
  if (!hi) return;
  // Kriegsbemalung: Reibstein und Schalen mit Farbe
  b.within(frame(v3(1.62, 0.07, 3.75), 0.4), () => t.pebble(v3(0, 0, 0), 0.24, 0.075, 0.17, 6400));
  for (const [i, col] of [OCHRE, PAINT_WHITE, SUN].entries()) b.within(frame(v3(1.36 + i * 0.24, 0.02, 4.15 + (i % 2) * 0.12)), () => {
    b.lathe(m.wood, [[0.001, 0.004], [0.05, 0], [0.085, 0.035], [0.095, 0.075], [0.085, 0.075], [0.072, 0.036], [0.001, 0.022]], 18, (q) => shade(0xd29a5c, Math.floor(q * 3), 0.08));
    b.lathe(m.wood, [[0.08, 0.06], [0.001, 0.061]], 14, () => new THREE.Color(col));
  });
}

/** Eine Fassung des Lagers, Ursprung = Platzmitte am Boden. Bewegte Teile: `banner`, `flamme0/1`. */
export function kriegerlagerModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far);
  buildYard(t);
  dressYard(t, 5.9, rim, 100, 110, (x, z) => TENTS.every((c) => Math.hypot(x - c.x, z - c.z) > c.R + 0.35) && Math.hypot(x - FIRE.x, z - FIRE.z) > 2.05 && !(Math.abs(x) < 0.9 && z > 2));
  const g = t.b.build([m.soil, m.ember]), f = new UrzeitBuilder(m, !far, far);
  banner(f, 0.84, 1.4, { ground: OCHRE, motif: 'stag', ink: PAINT_WHITE, trim: EARTH }, 6450);
  const cloth = f.b.build();
  cloth.name = 'banner';
  cloth.position.set(FLAG.x, FLAG_H - 0.55, FLAG.z + 0.15);
  g.add(cloth);
  if (!far) torchFlames(g, m, TORCHES);
  return g;
}

/** Lager der Krieger fürs Spiel: von weitem die einfache Fassung, beim Heranzoomen die volle; dazu Feuer, Rauch, Fackeln und nachts leuchtende Zelte. */
export function buildKriegerlager(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'kriegerlager-1', (far) => kriegerlagerModel(kit, far), 65);
  live(model);
  g.add(model);
  anims.push((t) => {
    for (const f of model.parts('banner')) f.rotation.set(0.07 * Math.sin(t * 1.5) + 0.03 * Math.sin(t * 3.7), 0.05 * Math.sin(t * 1.1), 0);
    for (const i of [0, 1]) for (const f of model.parts(`flamme${i}`)) flicker(f, t, i);
  });
  fireEffects(g, daylight, anims, FIRE, FIRE_R, 61, { intensity: 15, range: 13 });
  addSoftSmoke(g, daylight, anims, v3(TENTS[0].x, TENTS[0].H + 0.25, TENTS[0].z), { opacity: 0.22, size: 0.7, height: 2 });
  const glow = daylight.nightGlow;
  if (glow > 0.12) {
    // Licht in den Zelten scheint durch die Häute und den offenen Eingang
    const m = urzeitMaterials(kit, false), b = new PartBin(), warm = new THREE.Color(0xff8a30);
    for (const c of TENTS) b.within(frame(v3(c.x, 0, c.z), c.ry), () => {
      const skin = skinOf(c);
      b.grid(m.flame, range(0, 1, 44), range(0.02, 0.98, 10), (u, k) => ({ p: skin(wrap(u, k), k, 0.03), uv: [0, 0], c: warm, a: 0.26 * glow * (0.3 + 0.7 * Math.exp(-Math.pow((k - 0.3) / 0.28, 2))) }));
      b.grid(m.flame, [-1, 0, 1], range(0, 1, 6), (q, k) => ({ p: v3(q * 0.62 * (1 - k), 0.04 + k * DOOR.k * c.H * 0.95, c.R * (0.62 - 0.45 * k * 0.9)), uv: [0, 0], c: new THREE.Color(0xffa040), a: glow * (q ? 0.18 : 0.55) * (1 - k * 0.7) }));
    });
    const halo = b.build([m.flame]);
    halo.traverse((o) => { o.receiveShadow = false; });
    live(halo);
    g.add(halo);
  }
  return g;
}
