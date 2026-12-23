// Bleimine (Epoche 4, r_lead): ein flacher, heller Kalkbuckel, aus dem silbrig glänzende Bleiglanzwürfel ragen. Davor ein runder, gemauerter Schacht,
// in dem Grubenwasser steht. Ein Segelwindrad dreht über Zahnräder eine archimedische Schraube, die das Wasser aus der Tiefe hebt. Oben fällt
// es in eine Rinne und läuft auf den runden Waschplatz nach dem Vorbild von Laurion: Aus dem Rüttelkasten rieselt gemahlenes Erz hinein, der leichte
// Sand schwimmt mit, das schwere Blei bleibt in den Näpfen liegen. Am Ende läuft das Wasser ins Klärbecken und durch einen Gully ab.
// Alles in Metern (Platz 9 m Radius), Vorderseite +Z, Schachtsohle bei y = −4,2.
import * as THREE from 'three';
import { landHole } from '../boden';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { amphora, BLUE, BRONZE, GOLD, IVORY, marble, OAK, PAVING, RED } from './antike';
import { antikModel, buildAntikYard, drainChannel, drainWater, pool, type Antik, type AntikYard } from './antikhof';
import { massif, onMassif, peak, stonePortal, terrace, type Massif } from './bergwerk';
import { bar, noise3, oreHeap, spot } from './erz';
import { tool } from './esse';
import { chips } from './fels';
import { poolMaterial, ribbon, slide, waterMaterial } from './fliessen';
import { hash01, type BauKit } from './kit';
import { arcSlab, arcStones, gear } from './kultur';
import { bush } from './natur';
import { frame, pick, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { dressYard, yard, type UrzeitBuilder } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 8.9;
const rim = (a: number) => 8.3 + 0.2 * Math.sin(a * 4 + 2.2) + (soft(Math.cos(a) * 5 + 10, Math.sin(a) * 5 + 10, 3001) - 0.5) * 0.7;
const LEAD = 0x9aa3b2, LEAD_DARK = 0x6c7482, PALE = [0xe6dcc6, 0xd8ccb2, 0xefe6d2, 0xcbbfa6], GALENA = [0x7d8592, 0x959dab, 0x68707e, 0xc8bca4];

/** Schacht: Mitte, Radius, Sohle, Wasserstand. */
const P = v3(-1.5, 0, 1.0), PR = 2.15, DEEP = -4.2, WATER = -2.7;
/** Richtung der Schraube im Grundriss, unteres und oberes Ende der Achse. */
const DIR = v3(0.82, 0, -0.572).normalize(), SIDE = v3(-DIR.z, 0, DIR.x), LOW = P.clone().addScaledVector(DIR, -1.35).setY(-3.15), HIGH = P.clone().addScaledVector(DIR, 3.15).setY(1.72);
const AXIS = HIGH.clone().sub(LOW), LEN = AXIS.length(), PITCH = 0.62, SR = 0.36, SPIN = 1.5;
AXIS.normalize();
const M = P.clone().addScaledVector(DIR, 4.15), YG = HIGH.y + (AXIS.y / Math.hypot(AXIS.x, AXIS.z)) * 0.62;
/** Windrad: Nabe, Halbmesser. */
const HUB = v3(M.x, 6.3, M.z + 1.35), SAIL = 2.95, WIND = 0.75;
/** Waschplatz: Mitte, Rinne, Anfang und Ende des Umlaufs, Höhe am Anfang und am Ende. */
const W = v3(4.55, 0, 3.55), CH = 1.95, CW = 0.44, A0 = -2.55, A1 = A0 + 5.35, Y0 = 0.98, Y1 = 0.46;
const chan = (k: number, r = CH, up = 0) => pol(lerp(A0, A1, k), r, lerp(Y0, Y1, k) + up).add(W);
/** Rinne vom Auslauf der Schraube zum Waschplatz. */
const SPILL = HIGH.clone().addScaledVector(AXIS, -0.12).add(v3(0, -0.34, 0)), FLUME = [SPILL.clone().addScaledVector(SIDE, 0.1), v3(2.35, 1.3, 0.35), chan(0, CH, 0.16)];
const DRAIN = [v3(W.x - 0.1, 0.17, W.z + 0.62), v3(W.x - 0.35, 0.13, W.z + 1.15), v3(W.x - 0.75, 0.1, W.z + 3.05)];

const HILL: Massif = {
  c: v3(-2.2, 0, -5.0), R, seed: 3010, rough: 0.5, sharp: 0.85, mesh: [150, 50],
  height: (x, z) => {
    let h = Math.max(peak(x, z, -4.4, -4.6, 4.3, 4.6, 2.2), peak(x, z, -0.6, -6.3, 3.4, 3.6, 2), peak(x, z, 2.6, -7.4, 2.2, 2.0, 2), peak(x, z, -7.2, -1.4, 2.6, 2.3, 2), -1);
    h = terrace(h + (soft(x * 0.9 + 30, z * 0.9 + 30, 3005) - 0.5) * 0.9, 0.95, 0.75);
    return h * smoothstep(R - 0.15 - Math.hypot(x, z), 0, 0.7) * smoothstep(Math.hypot(x - P.x, z - P.z), PR + 1.0, PR + 1.8);
  },
  skip: (p) => Math.abs(p.x + 4.75) < 0.85 && p.y < 2.2 && p.z > -3.6,
  color: (p, up, mid) => {
    const s = p.y * 1.7 + p.x * 0.25 + noise3(p, 0.6, 3014) * 2, i = Math.floor(s), c = new THREE.Color(PALE[((i % 4) + 4) % 4]);
    c.multiplyScalar(0.84 + 0.24 * hash01(Math.round(mid.x * 29) + Math.round(mid.y * 17) * 7 + Math.round(mid.z * 23) * 3));
    // Bleiadern: blaugraue Schnüre im hellen Kalk
    const v = Math.abs((((p.y * 0.8 + p.x * 0.55 - p.z * 0.2 + noise3(p, 0.5, 3017) * 4) / 1.7) % 1) - 0.5) * 2;
    c.lerp(new THREE.Color(LEAD_DARK), 0.8 * (1 - smoothstep(v, 0.08, 0.24)) * smoothstep(noise3(p, 0.7, 3021), 0.36, 0.48));
    return c.lerp(new THREE.Color(hash01(Math.round(mid.x * 5)) > 0.5 ? 0x8a9c58 : 0xa8ae62), 0.9 * smoothstep(up, 0.72, 0.92) * smoothstep(noise3(p, 0.7, 3024), 0.4, 0.54));
  },
};

/** Bleiglanz wächst in Würfeln: eine Gruppe metallischer Würfel, halb im Fels. */
function galena(a: Antik, at: V, s: number, n: number, seed: number) {
  const { b, m } = a;
  for (let i = 0; i < (b.far ? Math.min(n, 3) : n); i++) {
    const q = i ? 0.35 + hash01(seed + i) * 0.6 : 0, k = s * (i ? 0.34 + hash01(seed + i * 3) * 0.4 : 1), p = pol(hash01(seed + i * 5) * TAU, q * s * 1.1, s * (i ? 0.12 : 0.3)).add(at);
    b.within(frame(p, hash01(seed + i * 7) * TAU, (hash01(seed + i * 9) - 0.5) * 1.1, (hash01(seed + i * 11) - 0.5) * 1.1), () => { b.slab(m.bronze, -k / 2, k / 2, -k / 2, k / 2, -k / 2, k / 2, shade([0x8b929c, 0x747b86, 0xa3a9b2][i % 3], seed + i, 0.1), { bev: 0.02, under: true, tile: 1.2 }); if (!b.far && k > 0.3) b.slab(m.bronze, -k * 0.3, k * 0.3, k / 2, k * 0.58, -k * 0.3, k * 0.3, shade(0xb4bac2, seed + i, 0.08), { bev: 0.015 }); });
  }
}

function buildHill(t: UrzeitBuilder, a: Antik) {
  massif(t, HILL);
  const on = (x: number, z: number, d = -0.1) => onMassif(HILL, x, z).add(v3(0, d, 0));
  for (const [i, [x, z, s, n]] of ([[-3.9, -3.2, 1.05, 9], [-6.5, -3.3, 0.75, 7], [-1.5, -4.7, 0.85, 8], [-7.0, -0.2, 0.6, 7], [-4.6, -5.6, 0.95, 7], [0.6, -5.4, 0.65, 6], [-2.6, -6.6, 0.6, 5], [-5.4, -2.6, 0.5, 5]] as const).entries()) galena(a, on(x, z, 0), s, n, 3100 + i * 40);
  for (const [i, [x, z, s]] of ([[-6.0, -5.4, 0.7], [-2.3, -5.6, 0.6], [1.6, -6.4, 0.65], [-7.7, -2.3, 0.6], [-0.2, -7.6, 0.6]] as const).entries()) bush(t, on(x, z), s, s * 0.95, 30200 + i * 40, { leaves: t.hi ? 260 : 0, tones: i % 2 ? [0x8f9f78, 0xa3b189, 0x7c8d68] : [0x7a8c44, 0xe2bc3e, 0x8c9a4c, 0xf0cc4c] });
  for (let i = 0; i < 120; i += t.hi ? 1 : 8) { const p = onMassif(HILL, -8.4 + hash01(i * 3 + 3041) * 12, -8.4 + hash01(i * 3 + 3042) * 8.6), q = onMassif(HILL, p.x + 0.3, p.z + 0.2); if (p.y < 0.4 || Math.abs(p.y - q.y) > 0.3 || Math.hypot(p.x, p.z) > R - 0.4) continue; a.b.within(frame(v3(0, p.y - 0.04, 0)), () => tuft(t.b, t.m.parts, p.x, p.z, 0.18 + hash01(i) * 0.15, i * 7, i % 5 === 0 ? 0xb58ad0 : undefined)); }
  a.b.within(frame(v3(-4.75, 0, -1.35), 0.18), () => stonePortal(t, a, 0.72, 1.15, 2.6, 3150, [0xe9e0cc, 0xdad0ba, 0xc9c0ac]));
}

// ── Schacht ─────────────────────────────────────────

function buildShaft(t: UrzeitBuilder, a: Antik) {
  const { b, m } = a, fade = (y: number) => lerp(1, 0.2, Math.pow(Math.min(1, Math.max(0, -y) / 4), 0.8));
  b.within(frame(P), () => {
    // Innenwand aus Bruchsteinringen, nach unten dunkler; Brüstung, breiter Deckring, Pflasterring um das Loch
    const seg = b.far ? 14 : 48, rows = b.far ? 3 : 10;
    b.grid(m.ashlar, range(0, TAU, seg), range(DEEP, 0.004, rows), (q, y) => ({ p: pol(q, PR + (b.far ? 0 : 0.03 * Math.sin(q * 9 + y * 5) * smoothstep(-y, 0.02, 0.6)), y), uv: [(q * PR) / 1.72, y / 1.72], c: new THREE.Color(0xe2d6bc).multiplyScalar(fade(y)) }), { closed: true, flip: true });
    b.lathe(t.m.stone, [[PR, DEEP], [0.001, DEEP]], seg, () => new THREE.Color(0x2c3a3c));
    // unter dem Hofring liegt nichts: Er deckt den Rand des Lochs bis in die Erde
    b.lathe(m.marble, [[PR + 1.0, -0.03], [PR + 0.98, 0.05], [PR + 0.4, 0.055]], seg, () => new THREE.Color(0xb9a988));
    arcStones(b, m.marble, { r0: PR + 0.42, r1: PR + 0.92, y0: 0, y1: 0.09, a0: 0, a1: TAU }, 0.62, (s) => pick([0xcdbfa2, 0xbfae8f, 0xd8cbb0], s), 3200, { outer: true, inner: false });
    // Brüstung mit einer Lücke für die Schraube
    const g = Math.atan2(DIR.x, DIR.z);
    for (let j = 0; j < 2; j++) arcStones(b, m.marble, { r0: PR, r1: PR + 0.4, y0: j * 0.27, y1: (j + 1) * 0.27 - (b.far ? 0 : 0.01), a0: g + 0.26 + j * 0.03, a1: g + TAU - 0.26 - j * 0.03 }, 0.5, (s) => pick(PALE, s), 3240 + j * 60, { outer: true, bev: 0.022 });
    arcStones(b, m.marble, { r0: PR - 0.05, r1: PR + 0.46, y0: 0.54, y1: 0.65, a0: g + 0.26, a1: g + TAU - 0.26 }, 0.8, (s) => marble(s), 3360, { outer: true, bev: 0.02 });
    // Steinstufen führen an der Wand hinunter
    for (let i = 0; i < (b.far ? 5 : 13); i++) { const n = b.far ? 5 : 13, y = -0.12 - (i / n) * 2.75, q = g - 0.75 - (i / n) * 3.3; arcSlab(b, m.marble, { r0: PR - 0.62, r1: PR + 0.02, y0: y - 0.16, y1: y, a0: q - 0.26 * (b.far ? 1.3 : 0.62), a1: q + 0.26 * (b.far ? 1.3 : 0.62) }, pick(PALE, i + 3400).multiplyScalar(fade(y) * 1.05), { bev: 0.015 }); }
  });
}

/** Lage im Schraubengehäuse: `s` = Meter entlang der Achse ab unten, `x` quer, `y` senkrecht dazu. */
const TILT = Math.asin(AXIS.y), screw = () => frame(LOW, Math.atan2(DIR.x, DIR.z), -TILT);
function buildLift(a: Antik) {
  const { b, m } = a;
  b.within(screw(), () => {
    // Halbrunder Trog aus Dauben, oben offen, damit man die Schnecke sieht; Eisenreifen und Lager
    const n = b.far ? 4 : 11, r = SR + 0.05;
    for (let i = 0; i < n; i++) { const q0 = Math.PI / 2 + (i / n) * Math.PI, q1 = Math.PI / 2 + ((i + 1) / n) * Math.PI, A = (q: number, rr: number, z: number) => v3(Math.sin(q) * rr, Math.cos(q) * rr, z), c = shade(OAK, 3300 + i, 0.14);
      b.quad(m.wood, A(q1, r, LEN), A(q0, r, LEN), A(q0, r, 0), A(q1, r, 0), c, 0.9); b.quad(m.wood, A(q0, r + 0.06, LEN), A(q1, r + 0.06, LEN), A(q1, r + 0.06, 0), A(q0, r + 0.06, 0), c, 0.9); }
    for (const s of [-1, 1]) b.beam(m.wood, v3(s * (r + 0.03), 0.02, 0), v3(s * (r + 0.03), 0.02, LEN), 0.1, 0.09, shade(OAK, s + 3320), { bevel: 0.15 });
    for (let k = 0; k < (b.far ? 3 : 6); k++) { const z = 0.25 + (k * (LEN - 0.5)) / (b.far ? 2 : 5); b.tube(m.bronze, range(Math.PI * 0.46, Math.PI * 1.54, b.far ? 4 : 12).map((q) => v3(Math.sin(q) * (r + 0.075), Math.cos(q) * (r + 0.075), z)), [0.028], new THREE.Color(BRONZE), 6); }
    for (const z of [0.02, LEN + 0.12]) b.beam(m.wood, v3(-r - 0.12, 0, z), v3(r + 0.12, 0, z), 0.12, 0.14, shade(OAK, z + 3330), { bevel: 0.15 });
  });
  // Böcke: einer auf der Brüstung, einer unter dem Auslauf
  for (const [d, w] of [[2.35, 0.5], [3.05, 0.55]] as const) { const c = P.clone().addScaledVector(DIR, d), y = lerp(LOW.y, HIGH.y, (d + 1.35) / 4.5) - 0.42; for (const s of [-1, 1]) b.beam(m.wood, c.clone().addScaledVector(SIDE, s * w * 1.25).setY(0), c.clone().addScaledVector(SIDE, s * 0.36).setY(y), 0.12, 0.12, shade(OAK, d + s), { bevel: 0.15 }); b.beam(m.wood, c.clone().addScaledVector(SIDE, -0.62).setY(y), c.clone().addScaledVector(SIDE, 0.62).setY(y), 0.12, 0.12, shade(OAK, d + 5), { bevel: 0.15 }); }
}

// ── Windrad ─────────────────────────────────────────

function buildMill(a: Antik) {
  const { b, m } = a, ry = Math.atan2(DIR.x, DIR.z), top = 6.0;
  b.within(frame(M, ry), () => {
    const leg = (sx: number, sz: number, k: number) => v3(sx * lerp(1.3, 0.62, k), top * k, sz * lerp(1.25, 0.62, k));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.slab(m.marble, sx * 1.3 - 0.27, sx * 1.3 + 0.27, 0, 0.3, sz * 1.25 - 0.27, sz * 1.25 + 0.27, marble(sx + sz * 3), { bev: 0.03 });
      b.beam(m.wood, leg(sx, sz, 0.04), leg(sx, sz, 1), 0.22, 0.22, shade(OAK, sx + sz * 2 + 3400), { bevel: 0.14 });
    }
    for (const k of [0.5, 0.74, 0.98]) for (const s of [-1, 1]) { b.beam(m.wood, leg(-1, s, k), leg(1, s, k), 0.15, 0.15, shade(OAK, k * 9 + s), { bevel: 0.15 }); b.beam(m.wood, leg(s, -1, k), leg(s, 1, k), 0.15, 0.15, shade(OAK, k * 7 + s), { bevel: 0.15 }); }
    for (const s of [-1, 1]) { b.beam(m.wood, leg(-1, s, 0.5), leg(1, s, 0.74), 0.1, 0.1, shade(OAK, s + 11), { bevel: 0.15 }); b.beam(m.wood, leg(s, -1, 0.5), leg(s, 1, 0.74), 0.1, 0.1, shade(OAK, s + 14), { bevel: 0.15 }); b.beam(m.wood, leg(s, 1, 0.06), leg(s, -1, 0.5), 0.1, 0.1, shade(OAK, s + 17), { bevel: 0.15 }); }
    b.slab(m.wood, -0.95, 0.95, top * 0.5 - 0.02, top * 0.5 + 0.08, -0.95, 0.95, shade(OAK, 22), { bev: 0.02, under: true });
  });
  // Haube: kleines Pyramidendach aus Ziegeln über dem Getriebe, dreht sich nicht
  b.within(frame(M), () => {
    b.slab(m.wood, -0.85, 0.85, top - 0.06, top + 0.06, -1.0, 1.0, shade(OAK, 23), { bev: 0.02, under: true });
    for (const s of [-1, 1]) { b.slab(m.wood, s * 0.72 - 0.05, s * 0.72 + 0.05, top + 0.06, top + 1.0, -0.9, 0.9, new THREE.Color(IVORY), { bev: 0.01 }); b.beam(m.wood, v3(s * 0.8, top + 0.55, -0.95), v3(s * 0.8, top + 0.55, 0.95), 0.05, 0.12, new THREE.Color(RED), { bevel: 0.1 }); }
    const n = b.far ? 2 : 7;
    for (const s of [-1, 1]) for (let j = 0; j < n; j++) for (let i = 0; i < (b.far ? 1 : 6); i++) { const w = 2.5 / (b.far ? 1 : 6), k0 = j / n, k1 = (j + 1) / n + 0.02, z = -1.25 + i * w, y = (k: number) => top + 1.72 - k * 0.92, X = (k: number) => s * k * 1.05, e = b.far ? 0 : 0.02, c = pick([0xd4744a, 0xc7633b, 0xe08a5c, 0xba5433], i * 9 + j * 5 + s); const q = [v3(X(k0), y(k0) + e, z), v3(X(k1), y(k1) + e * 2, z), v3(X(k1), y(k1) + e * 2, z + w - 0.01), v3(X(k0), y(k0) + e, z + w - 0.01)]; if (s < 0) q.reverse(); b.quad(m.clay, q[3], q[2], q[1], q[0], c, 1); b.quad(m.clay, q[0], q[1], q[2], q[3], c, 1, [0, 0], [0.6, 0.6]); }
    b.beam(m.clay, v3(0, top + 1.76, -1.28), v3(0, top + 1.76, 1.26), 0.16, 0.12, new THREE.Color(0xc7633b), { bevel: 0.2 });
    for (const f of [-1, 1]) { const z = f * 1.0; for (const flip of [0, 1]) { const q = [v3(-0.78, top + 0.95, z), v3(0.78, top + 0.95, z), v3(0, top + 1.66, z)]; b.tri(m.wood, q[0], q[flip ? 2 : 1], q[flip ? 1 : 2], new THREE.Color(BLUE)); } }
    b.within(frame(v3(0, HUB.y, 1.02), 0, Math.PI / 2), () => b.lathe(m.gold, [[0.12, -0.08], [0.2, -0.08], [0.2, 0.08], [0.12, 0.08]], 16, () => new THREE.Color(GOLD)));
  });
}
/** Zehn Bäume mit dreieckigen Segeln, vorn ein Spriet mit Spannseilen; Achse Z. */
function buildSails(a: Antik) {
  const { b, m } = a, n = 10, P2 = (q: number, r: number, z: number) => v3(Math.sin(q) * r, Math.cos(q) * r, z);
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(m.wood, [[0.001, -2.0], [0.1, -2.0], [0.1, -0.25], [0.2, -0.2], [0.2, 0.2], [0.08, 0.3], [0.05, 1.15], [0.001, 1.18]], 14, (q) => shade(OAK, 30 + Math.floor(q * 2), 0.08)); b.within(frame(v3(0, -1.35, 0)), () => gear(b, m.wood, 0.55, 0.1, 22, shade(0xc8935a, 3), true)); });
  for (let i = 0; i < n; i++) {
    const q = (i / n) * TAU, e = ((i + 0.78) / n) * TAU, tip = P2(q, SAIL, 0), color = new THREE.Color(i % 2 ? 0xf4ead2 : i % 4 ? 0x5a8fc0 : 0xc4523a);
    b.beam(m.wood, P2(q, 0.1, 0), P2(q, SAIL + 0.08, 0), 0.075, 0.075, shade(0xc8935a, i, 0.1), { w1: 0.045, h1: 0.045, bevel: 0.2 });
    b.beam(m.wood, P2(q, SAIL, 0), v3(0, 0, 1.1), 0.014, 0.014, new THREE.Color(0xe8c890), { bevel: 0 });
    if (!b.far) b.beam(m.wood, tip, P2(((i + 1) / n) * TAU, SAIL, 0), 0.02, 0.02, new THREE.Color(0xe8c890), { bevel: 0 });
    // Segel: bauchig vom Baum zum Spannseil, beide Seiten
    const S = (u: number, v: number) => { const base = P2(q, lerp(0.42, SAIL * 0.97, u), 0.03), far = P2(e, lerp(0.42, SAIL * 0.93, u), 0.3); const p = base.clone().lerp(far, v * (1 - u * 0.94)); p.z += 0.22 * Math.sin(v * Math.PI) * (1 - u) + 0.05; return p; };
    for (const f of [false, true]) b.grid(m.wood, range(0, 1, b.far ? 2 : 8), range(0, 1, b.far ? 1 : 5), (u, v) => ({ p: S(u, v), uv: [0.2 + v * 0.02, 0.3 + u * 0.02], c: color.clone().multiplyScalar(!b.far && Math.abs(u - 0.62) < 0.08 ? 0.82 : 1) }), { flip: f });
  }
}

// ── Waschplatz ──────────────────────────────────────

/** Häufchen aus fein gemahlenem Bleierz. */
function grains(a: Antik, at: V, r: number, h: number, seed: number) {
  const { b, m } = a;
  b.within(frame(at), () => {
    b.lathe(m.bronze, [[r, 0], [r * 0.55, h * 0.6], [0.001, h]], b.far ? 7 : 16, () => shade(LEAD_DARK, seed, 0.05));
    for (let i = 0; i < (b.far ? 0 : 90); i++) { const q = Math.sqrt(hash01(seed + i)), z = 0.022 + hash01(seed + i * 3) * 0.022; b.within(frame(pol(i * 2.4, q * r, h * (1 - Math.pow(q, 1.2)) + 0.01), i, hash01(i) * 2), () => b.block(m.bronze, 0, 0, 0, z * 1.6, z * 1.3, z * 1.5, shade([0x7d8592, 0x9aa3b2, 0xb9c2ce][i % 3], seed + i, 0.12), 'y', 0.15)); }
  });
}

const CUPS = 13, cupAt = (i: number) => 0.13 + (i / (CUPS - 1)) * 0.76;
function buildWashery(a: Antik) {
  const { b, m } = a, n = b.far ? 9 : 34, da = (A1 - A0) / n;
  b.within(frame(W), () => {
    // Unterbau, darauf die Rinne aus Marmorstücken, die Runde für Runde etwas tiefer liegen
    for (let i = 0; i < n; i++) {
      const q0 = A0 + i * da, q1 = q0 + da, y = lerp(Y0, Y1, (i + 0.5) / n), g = b.far ? 0 : 0.004, w = CW / 2;
      arcSlab(b, m.ashlar, { r0: CH - w - 0.14, r1: CH + w + 0.14, y0: -0.05, y1: y - 0.12, a0: q0, a1: q1 }, new THREE.Color(0xe2d6bc), { outer: true, bev: 0, ends: i === 0 || i === n - 1, seg: b.far ? 1 : 2 });
      arcSlab(b, m.marble, { r0: CH - w - 0.02, r1: CH + w + 0.02, y0: y - 0.1, y1: y, a0: q0, a1: q1 }, new THREE.Color(0xc4beb0), { bev: 0, inner: false, ends: false, seg: b.far ? 1 : 2 });
      for (const s of [-1, 1]) arcSlab(b, m.marble, { r0: CH + s * (w + 0.07) - 0.07, r1: CH + s * (w + 0.07) + 0.07, y0: y - 0.14, y1: y + 0.17, a0: q0 + g, a1: q1 - g }, marble(3500 + i * 2 + s), { outer: true, bev: 0.012, seg: b.far ? 1 : 2 });
    }
    // Näpfe in der Rinne: darin liegt das schwere Bleierz
    for (let i = 0; i < (b.far ? 0 : CUPS); i++) { const p = chan(cupAt(i)).sub(W); b.within(frame(p), () => { b.lathe(m.marble, [[0.15, 0.004], [0.13, 0.012], [0.001, 0.006]], 14, () => new THREE.Color(0x6a6f7a)); for (let k = 0; k < 16; k++) b.within(frame(pol(k * 2.4, Math.sqrt(k / 16) * 0.14, 0.105 - k * 0.0035), k, hash01(k) - 0.5), () => b.block(m.bronze, 0, 0, 0, 0.06, 0.05, 0.06, shade(0xc3ccd8, k + i, 0.12), 'y', 0.15)); }); }
    // Pflaster innen und das Klärbecken in der Mitte
    arcStones(b, m.marble, { r0: 0.98, r1: CH - CW / 2 - 0.13, y0: 0, y1: 0.08, a0: 0, a1: TAU }, 0.6, (s) => pick(PAVING, s), 3600, { bev: 0.012, inner: false });
    b.lathe(m.marble, [[0.98, 0], [0.98, 0.34], [0.84, 0.34], [0.84, 0.08], [0.001, 0.08]], b.far ? 12 : 36, (_q, k) => (k > 2 ? new THREE.Color(0x8fa9a8) : marble(k)), 1.5);
    b.lathe(m.marble, [[0.985, 0.2], [1.0, 0.24], [0.985, 0.28]], 30, () => new THREE.Color(BLUE));
    // Trockentenne ringsum: Blei liegt in kleinen Häufchen zum Trocknen
    for (const [i, q] of [1.3, 1.75, 2.2].entries()) grains(a, pol(q, CH + 0.72, 0), 0.3, 0.2, 3640 + i * 40);
  });
  // Auslauf vom Ende der Rinne ins Klärbecken
  const e = chan(1), c = v3(W.x, 0.3, W.z), d = c.clone().sub(e).setY(0).normalize(), f = v3(-d.z, 0, d.x), p = e.clone().addScaledVector(d, 0.2).setY(Y1 - 0.05), q = c.clone().addScaledVector(d, -0.72).setY(0.4);
  b.beam(m.marble, p, q, 0.36, 0.07, marble(3700), { bevel: 0 }); for (const s of [-1, 1]) b.beam(m.marble, p.clone().addScaledVector(f, s * 0.19).add(v3(0, 0.07, 0)), q.clone().addScaledVector(f, s * 0.19).add(v3(0, 0.07, 0)), 0.07, 0.2, marble(3701 + s), { bevel: 0.1 });
  drainChannel(b, m, DRAIN, 0.2, 3710);
  // Holzrinne von der Schraube
  for (let i = 0; i < FLUME.length - 1; i++) { const p0 = FLUME[i], q0 = FLUME[i + 1], u = q0.clone().sub(p0).setY(0).normalize(), s0 = v3(-u.z, 0, u.x), dn = v3(0, -0.07, 0); b.beam(m.wood, p0.clone().add(dn).addScaledVector(u, -0.12), q0.clone().add(dn).addScaledVector(u, 0.05), 0.42, 0.06, shade(OAK, i + 3720), { bevel: 0.05 }); for (const s of [-1, 1]) b.beam(m.wood, p0.clone().addScaledVector(s0, s * 0.21).addScaledVector(u, -0.12).add(v3(0, 0.03, 0)), q0.clone().addScaledVector(s0, s * 0.21).addScaledVector(u, 0.05).add(v3(0, 0.03, 0)), 0.06, 0.24, shade(OAK, i * 3 + s + 3722), { bevel: 0.12 }); }
  for (const k of [0.92]) { const c0 = FLUME[1].clone().multiplyScalar(k + 0.08); for (const s of [-1, 1]) b.beam(m.wood, v3(c0.x + s * 0.42, 0, c0.z - s * 0.12), v3(c0.x + s * 0.17, c0.y - 0.1, c0.z - s * 0.05), 0.11, 0.11, shade(OAK, s + 3730), { bevel: 0.15 }); }
}

/** Trichter über der Rinne: hält das gemahlene Erz, der Schuh darunter rüttelt. */
const HOP = chan(0.055), HOPDIR = v3(HOP.x - W.x, 0, HOP.z - W.z).normalize();
function buildHopper(a: Antik) {
  const { b, m } = a, ry = Math.atan2(HOPDIR.x, HOPDIR.z);
  b.within(frame(v3(HOP.x, 0, HOP.z).addScaledVector(HOPDIR, 0.62), ry), () => {
    for (const x of [-0.5, 0.5]) for (const z of [-0.28, 0.5]) b.beam(m.wood, v3(x * 1.12, z < 0 ? 0.0 : 0, z * 1.05), v3(x, 2.35, z), 0.1, 0.1, shade(OAK, x * 7 + z), { bevel: 0.15 });
    for (const y of [1.72, 2.3]) { for (const z of [-0.28, 0.5]) b.beam(m.wood, v3(-0.56, y, z), v3(0.56, y, z), 0.09, 0.09, shade(OAK, y + z), { bevel: 0.15 }); for (const x of [-0.5, 0.5]) b.beam(m.wood, v3(x, y, -0.32), v3(x, y, 0.54), 0.09, 0.09, shade(OAK, y + x), { bevel: 0.15 }); }
    // Trichterwände
    const T = [v3(-0.5, 2.55, 0.56), v3(0.5, 2.55, 0.56), v3(0.5, 2.55, -0.34), v3(-0.5, 2.55, -0.34)], B = [v3(-0.16, 1.72, 0.22), v3(0.16, 1.72, 0.22), v3(0.16, 1.72, -0.08), v3(-0.16, 1.72, -0.08)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, c = shade(OAK, i + 3750, 0.1); b.quad(m.wood, B[i], B[j], T[j], T[i], c, 0.9); b.quad(m.wood, T[i], T[j], B[j], B[i], c, 0.9, [0, 0], [0.7, 0.7]); b.beam(m.wood, T[i], T[j], 0.07, 0.07, new THREE.Color(RED), { bevel: 0.15 }); }
    b.within(frame(v3(0, 2.3, 0.11)), () => grains(a, v3(0, 0, 0), 0.4, 0.3, 3760));
  });
}

function buildYard(t: UrzeitBuilder, a: Antik) {
  const { b, m, bronze } = a;
  oreHeap(t, bronze, v3(-4.95, 0, 3.6), 1.45, 1.1, 120, 3800, GALENA, 0xc9d2de);
  oreHeap(t, bronze, v3(-6.4, 0, 2.3), 0.9, 0.65, 50, 4100, [0xe6dcc6, 0xd8ccb2, 0x959dab], 0xc9d2de);
  // Bleibarren, gestapelt; daneben Rohre und Werkzeug
  b.within(frame(v3(-2.2, 0, 6.0), 0.25), () => { for (const s of [-1, 1]) b.beam(m.wood, v3(-0.75, 0.06, s * 0.34), v3(0.75, 0.06, s * 0.34), 0.11, 0.11, shade(OAK, s), { bevel: 0.15 }); for (let j = 0; j < 4; j++) for (let k = 0; k < 4 - (j > 2 ? 1 : 0); k++) b.within(j % 2 ? frame(v3((k - 1.5) * 0.33, 0.12 + j * 0.15, 0), Math.PI / 2) : frame(v3(0, 0.12 + j * 0.15, (k - 1.5) * 0.28)), () => bar(t, bronze, frame(v3(0, 0, 0)), 1.25, 0.14, 0.25, LEAD, 3850 + j * 7 + k)); });
  b.within(frame(v3(0.35, 0, 6.3), 1.35), () => { for (let j = 0; j < 3; j++) for (let k = 0; k < 4 - j; k++) b.within(frame(v3(0, 0.11 + j * 0.18, (k - (3 - j) / 2) * 0.21), 0, 0, Math.PI / 2), () => b.lathe(m.bronze, [[0.06, -0.8], [0.1, -0.8], [0.1, 0.8], [0.06, 0.8], [0.05, 0.4]], b.far ? 6 : 16, (_q, i) => shade(i > 2 ? 0x4c5058 : LEAD, k + j * 5, 0.07))); });
  b.within(frame(v3(-3.6, 0, 5.35), -0.5), () => { for (const s of [-1, 1]) b.beam(m.wood, v3(s * 0.8, 0, 0), v3(s * 0.8, 1.35, 0), 0.11, 0.11, shade(OAK, s + 60), { bevel: 0.15 }); b.beam(m.wood, v3(-0.95, 1.25, 0), v3(0.95, 1.25, 0), 0.09, 0.09, shade(OAK, 62), { bevel: 0.15 }); for (let k = 0; k < 5; k++) tool(b, m, frame(v3(-0.62 + k * 0.31, 1.22, 0.07)), (['pick', 'hammer'] as const)[k % 2], 0.95, 70 + k); });
  amphora(b, m, v3(-6.0, 0, 5.0), 0.85, 3870); amphora(b, m, v3(-6.45, 0, 4.55), 0.75, 3873);
  chips(t, 130, (i) => { const q = hash01(i + 3051) * TAU, r = Math.sqrt(hash01(i + 3052)) * 2.4; return v3(-4.9 + Math.sin(q) * r, 0.01, 3.7 + Math.cos(q) * r); }, 3880, 0.05, GALENA);
}

const FIRES = [v3(-6.2, 0, 0.55), v3(1.1, 0, 4.4)];
const S: AntikYard = {
  key: 'bleimine-1', distance: 66,
  fires: FIRES.map((p) => ({ at: p.clone().setY(1.28), r: 0.2, h: 0.6, light: 4 })),
  fill: (t, a) => {
    a.b.lean = true;
    yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xb3a58c), 0.35 * spot(x, z, P.x, P.z, 5)).lerp(new THREE.Color(0x7c7c80), 0.45 * spot(x, z, -5, 3.6, 2.8)).lerp(new THREE.Color(0x8c7a62), 0.4 * spot(x, z, W.x, W.z, 3.6)); }, 0.75, (x, z) => smoothstep(Math.hypot(x - P.x, z - P.z), PR + 0.55, PR + 0.95) * (1 + 0.8 * spot(x, z, W.x, W.z, 4)));
    buildHill(t, a); buildShaft(t, a); buildLift(a); buildMill(a); buildWashery(a); buildHopper(a); buildYard(t, a);
    for (const f of FIRES) a.b.within(frame(f), () => { const { b, m } = a; b.slab(m.marble, -0.2, 0.2, 0, 0.12, -0.2, 0.2, marble(7), { bev: 0.015 }); b.tube(m.bronze, [v3(0, 0.1, 0), v3(0, 1.1, 0)], [0.05, 0.035], new THREE.Color(BRONZE), 9); b.lathe(m.bronze, [[0.04, 1.08], [0.18, 1.16], [0.25, 1.27], [0.23, 1.28], [0.001, 1.2]], 18, () => new THREE.Color(BRONZE)); });
    dressYard(t, R, rim, 120, 130, (x, z) => z > -0.5 && Math.hypot(x, z) < R - 0.1 && Math.hypot(x - P.x, z - P.z) > PR + 1.1 && Math.hypot(x - W.x, z - W.z) > CH + 0.5 && Math.hypot(x + 4.95, z - 3.6) > 1.6 && Math.hypot(x + 2.2, z - 6) > 1);
  },
  moving: [
    { name: 'windrad', at: HUB, build: (_t, a) => buildSails(a), move: (o, t) => { o.rotation.z = -t * WIND; } },
    {
      // Königswelle: oben Laternenrad, unten Kronrad
      name: 'koenigswelle', at: v3(M.x, 0, M.z),
      build: (_t, a) => { const { b, m } = a; b.lathe(m.wood, [[0.001, YG - 0.1], [0.12, YG - 0.1], [0.12, HUB.y - 0.35], [0.001, HUB.y - 0.35]], b.far ? 6 : 14, (q) => shade(OAK, 40 + Math.floor(q * 2), 0.08)); for (const y of [HUB.y - 0.62, HUB.y - 0.36]) b.lathe(m.wood, [[0.001, y - 0.03], [0.34, y - 0.03], [0.34, y + 0.03], [0.001, y + 0.03]], b.far ? 9 : 22, () => shade(0xc8935a, 5)); for (let k = 0; k < (b.far ? 5 : 10); k++) b.beam(m.wood, pol((k / (b.far ? 5 : 10)) * TAU, 0.28, HUB.y - 0.6), pol((k / (b.far ? 5 : 10)) * TAU, 0.28, HUB.y - 0.38), 0.05, 0.05, shade(OAK, k), { bevel: 0.2 }); b.within(frame(v3(0, YG + 0.28, 0), 0, Math.PI), () => gear(b, m.wood, 0.62, 0.11, 24, shade(0xc8935a, 7), true)); },
      move: (o, t) => { o.rotation.y = -t * WIND * 1.6; },
    },
    {
      // Schnecke: Welle mit gewendeltem Blatt, dazu das Zahnrad am oberen Ende; Achse Z im System der Schraube
      name: 'schnecke', at: v3(0, 0, 0),
      build: (_t, a) => {
        const { b, m } = a, turns = LEN / PITCH, n = Math.round(turns * (b.far ? 7 : 22));
        b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(m.wood, [[0.001, -0.1], [0.085, -0.1], [0.085, LEN + 0.72], [0.001, LEN + 0.72]], 12, (q) => shade(0xc8935a, 50 + Math.floor(q * 2), 0.08)); b.within(frame(v3(0, LEN + 0.62, 0)), () => gear(b, m.wood, 0.4, 0.1, 16, shade(0xb8402e, 3, 0.05))); });
        for (const f of [false, true]) b.grid(m.wood, range(0, 1, n), b.far ? [0.08, SR] : [0.08, 0.2, SR - 0.035, SR], (k, r) => { const q = k * turns * TAU; return { p: v3(Math.sin(q) * r, Math.cos(q) * r, k * LEN + (f ? 0.018 : -0.018)), uv: [k * turns * 1.5, r * 1.2], c: r > SR - 0.04 ? new THREE.Color(0xd8402c) : shade(0xe0b070, Math.floor(k * turns * 6), 0.1) }; }, { flip: !f });
      },
      move: (o, t) => { screwAt(o, t); },
    },
    { name: 'schuh', at: HOP.clone().addScaledVector(HOPDIR, 0.42).setY(1.56), ry: Math.atan2(HOPDIR.x, HOPDIR.z), build: (_t, a) => { const { b, m } = a; b.within(frame(v3(0, 0, 0), 0, -0.3), () => { b.slab(m.wood, -0.19, 0.19, -0.03, 0, -0.45, 0.4, shade(OAK, 5), { bev: 0.008, under: true }); for (const s of [-1, 1]) b.slab(m.wood, s * 0.19 - 0.02, s * 0.19 + 0.02, -0.03, 0.13, -0.45, 0.4, shade(OAK, s + 7), { bev: 0.008 }); }); }, move: (o, t) => { o.position.z = 0.03 * Math.sin(t * 17); } },
  ],
};
const TURN = new THREE.Quaternion(), BASE = new THREE.Quaternion().setFromRotationMatrix(screw());
function screwAt(o: THREE.Object3D, t: number) { o.position.copy(LOW); o.quaternion.copy(BASE).multiply(TURN.setFromAxisAngle(v3(0, 0, 1), -t * SPIN)); }

export const bleimineModel = (kit: BauKit, far = false): THREE.Group => { const g = antikModel(kit, far, S); g.getObjectByName('schnecke') && screwAt(g.getObjectByName('schnecke')!, 0); return g; };

/** Bleimine fürs Spiel: Wasser vom Schacht bis zum Gully, treibender Sand, sinkendes Blei; das Gelände bekommt über dem Schacht ein Loch. */
export function buildBleimine(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = buildAntikYard(kit, daylight, anims, S), hole = landHole(P, PR + 0.5), run = waterMaterial(anims, 1.1), calm = poolMaterial(anims), lift = waterMaterial(anims, (SPIN / TAU) * PITCH, 0x5f97a4);
  live(hole);
  g.add(hole, pool(PR - 0.02, WATER, P, calm));
  // Wasser in den Kammern der Schraube: wandert mit der Drehung nach oben und schwappt über den Rand
  const up = v3(0, 1, 0).addScaledVector(AXIS, -AXIS.y).normalize(), at = (s: number, y: number) => LOW.clone().addScaledVector(AXIS, s).addScaledVector(up, y);
  g.add(ribbon(range(0.35, LEN - 0.05, 40).map((s) => at(s, -0.17 + 0.02 * Math.sin((s / PITCH) * TAU))), 0.6, lift));
  g.add(ribbon([at(LEN - 0.35, -0.16), at(LEN - 0.12, -0.15).addScaledVector(SIDE, 0.12), SPILL.clone().addScaledVector(SIDE, 0.18).add(v3(0, 0.14, 0)), SPILL.clone().addScaledVector(SIDE, 0.3).add(v3(0, 0.02, 0))], 0.34, run));
  g.add(ribbon([...FLUME.slice(0, 2).map((p) => p.clone().add(v3(0, 0.02, 0))), FLUME[2].clone().add(v3(0, 0.03, 0)), chan(0.012, CH, 0.1)], 0.35, run));
  const way = range(0, 1, 46).map((k) => chan(k, CH, 0.075));
  g.add(ribbon(way, CW * 0.96, run));
  const e = chan(1), d = v3(W.x - e.x, 0, W.z - e.z).normalize();
  g.add(ribbon([chan(0.985, CH, 0.07), e.clone().addScaledVector(d, 0.25).setY(Y1 + 0.03), v3(W.x, 0.47, W.z).addScaledVector(d, -0.72), v3(W.x, 0.27, W.z).addScaledVector(d, -0.6)], 0.28, run));
  g.add(pool(0.83, 0.26, v3(W.x, 0, W.z), calm), ribbon([v3(W.x - 0.03, 0.345, W.z + 0.76), v3(W.x - 0.08, 0.35, W.z + 0.95), v3(W.x - 0.14, 0.2, W.z + 1.06), DRAIN[1].clone().add(v3(0.1, 0.02, -0.02))], 0.19, run), drainWater(DRAIN.slice(1), 0.2, run));
  // Gemahlenes Erz rieselt vom Schuh in die Rinne; heller Sand treibt bis ans Ende, das Blei sinkt unterwegs in die Näpfe
  const shoe = HOP.clone().addScaledVector(HOPDIR, 0.04).setY(1.44), fall = [HOP.clone().addScaledVector(HOPDIR, 0.5).setY(1.62), shoe, chan(0.06, CH, 0.1)];
  slide(g, anims, [...fall, ...way.slice(4)], { n: 70, size: 0.026, tones: [0xefe6d2, 0xd8ccb2, 0xe6dcc6], time: 8, loads: 12, width: 0.3, seed: 301 });
  for (const [i, k] of [0.2, 0.33, 0.45, 0.58, 0.7].entries()) slide(g, anims, [...fall, ...range(0.08, k, 8).map((q) => chan(q, CH, 0.06)), chan(cupAt(Math.round((k - 0.13) / 0.0633)), CH, 0.02)], { n: 8, size: 0.036, tones: [0xc3ccd8, 0x8d96a4], time: 4 + i, loads: 4, width: 0.26, seed: 320 + i * 9 });
  return g;
}
