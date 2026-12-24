// Schießhaus, Ausbaustufen 2–6 (k_range). Immer dasselbe Bild: rechts die offene Halle der Schützen mit dem großen Bogen am Giebel, dahinter der Turm,
// links drei Zielscheiben vor dem Kugelfang, vorn das Mammut, hinten der Hirsch, daneben das schwingende Ziel, vorn die Bank mit Kürbissen und das Feuer.
// 2 Lehmhalle mit Strohdach und Rundturm, 3 bemalte Säulenhalle (Knossos), 4 Marmorhalle mit Ziegeldach, 5 Schützenhalle aus Stein mit Zinnen und Rundturm,
// 6 Schützenhaus mit Bogengang, Kuppelturm und Vogelstange (Schützengilden, Flandern). Meter (Platz 5,5 m Radius), Vorderseite +Z, geschossen wird nach -X.
import * as THREE from 'three';
import * as A from './antike';
import { BAND, blockRing } from './antike';
import { axes, crown, paving, stoneWall } from './antikhof';
import { crossbow, longbow } from './bogner';
import * as B from './bronze';
import { daubDots, daubStripe, daubWall, flatWall, log, OCHRE as EARTH_RED, POLE, ridgeRoll, roundWall, thatch } from './jungstein';
import { musket } from './kanone';
import { hash01 } from './kit';
import { arrow, bow, quiver, standingTarget, strawBeast, target, torch, TORCH_H } from './krieger';
import { epochShield, face, hearth, HEARTH_Y, plinth, sackFrame, SACK_Y, stoneOf } from './krieger-stufen';
import { arcStones } from './kultur';
import { battlement, chamber, coneRoof, corbelRing, cornice, cresset, drum as roundTower, gableRoof, OAK, OAK_DARK, OAK_LIGHT, onFace, pyramidRoof, QUOIN, quoins, wall, type Box } from './mittelalter';
import { arcade, balustrade, BLUE as REN_BLUE, CORNICE_H, dome, domeLantern, facade, GOLD as REN_GOLD, hipRoof, PAVE_TONES, pilaster, rustica, slimColumn, starCornice, stringCourse, tone, type Bay } from './renaissance';
import { buildGourds } from './schiesshaus';
import { SLATE } from './stahl';
import { eachSide, openFire, polySlab, type Kits, type Stages } from './stufen';
import { frame, pick, pol, range, shade, soft, TAU, v3 } from './teile';
import { dressYard, OCHRE, ROPE, skull, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 5.44, WEST = Math.PI * 1.5, AIMS = [-0.64, 0, 0.64], AIM_R = 3.05, FIRE = v3(3.35, 0, 3.05), SWING = v3(0.3, 0, -3.85), MAST = v3(-1.15, 0, -4.7), TOWER = v3(3.0, 0, -3.92);
/** Halle: im eigenen Maß läuft X zur Stadt (Giebel bei +hx) und Z zur Bahn (offene Seite bei +hz). */
const HALL = frame(v3(2.85, 0, -0.55), -Math.PI / 2), HX = 2.4, HZ = 1.75;
const rim = (a: number) => 5.25 + 0.08 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 231) - 0.5) * 0.4;
const west = (x: number, z: number) => { const a = Math.atan2(x, z); return Math.abs(Math.atan2(Math.sin(a - WEST), Math.cos(a - WEST))); };

const ground = (k: Kits, n: number) => {
  const { t } = k;
  yard(t, R, rim, (x, z, c) => { for (const d of AIMS) { const p = pol(WEST + d, AIM_R, 0); if (x < 1 && x > p.x) c.lerp(new THREE.Color(0xf0dbae), 0.6 * Math.exp(-Math.pow((z - p.z) / 0.42, 2))); } });
  dressYard(t, R, rim, 60, 70, (x, z) => Math.hypot(x, z) > 4.8 && west(x, z) > 1.15 && (x < 0.9 || Math.abs(z) > 3.4) && !(n > 3 && z > 0));
  // Drei helle Bahnen zu den Scheiben, ab Stufe 4 vom Pflaster eingefasst
  if (n < 4) return;
  for (const d of AIMS) { const p = pol(WEST + d, AIM_R, 0); k.b.grid(t.m.soil, range(p.x - 0.5, 0.35, k.far ? 2 : 14), [-0.46, 0, 0.46], (x, z) => ({ p: v3(x, 0.05, p.z + z), uv: [x * 1.4, z * 1.4], c: new THREE.Color(0xf3dfb4).lerp(new THREE.Color(0xd9b985), soft(x * 4 + 9, z * 4 + 9, 217) * 0.7) }), { flip: true }); }
};
/** Gepflasterter Platz ab Stufe 4 mit runder Einfassung nach vorn, die Bahnen bleiben aus Sand. */
function court(k: Kits, n: number) {
  const { mat } = stoneOf(k, n), tones = [A.PAVING, QUOIN, PAVE_TONES][n - 4];
  k.b.grid(mat, range(0, TAU, k.far ? 14 : 40), [0.001, 3, 4.75], (q, e) => ({ p: pol(q, e, 0.036), uv: [(Math.sin(q) * e) / 1.6, (Math.cos(q) * e) / 1.6], c: shade(tones[1], 3, 0.02), s: 0.86 }), { closed: true, flip: true });
  if (!k.far) paving(k.b, { ...k.a.m, marble: mat }, -4.4, 1.2, -4.4, 4.5, 0.72, 0.058, 900 + n, (x, z) => Math.hypot(x, z) < 4.25 && !(x < 0.4 && AIMS.some((d) => Math.abs(z - pol(WEST + d, AIM_R, 0).z) < 0.66)));
  arcStones(k.b, mat, { r0: 4.62, r1: 5.0, y0: -0.05, y1: 0.09, a0: -0.62, a1: 1.2 }, 0.62, (i) => pick(tones, i), 930 + n, { outer: true, inner: true, bev: 0.02 });
}
/** Kugelfang: fünf Mauerstücke im Bogen hinter den Scheiben; Ursprung = Fuß der Innenseite, +Z zur Bahn. `fn(len, i)`. */
const BR = 4.72, STEP = 1.96 / 5, BL = 2 * BR * Math.tan(STEP / 2);
const butt = (k: Kits, fn: (len: number, i: number) => void) => { for (let i = 0; i < 5; i++) { const a = WEST + (i - 2) * STEP; k.b.within(frame(pol(a, BR - 0.2, 0), a + Math.PI), () => fn(BL, i)); } };
/** Pfeiler an Ecken und Enden des Kugelfangs, `i` = 0…5. */
const posts = (k: Kits, fn: (i: number, end: boolean) => void) => { for (let i = 0; i <= 5; i++) { const a = WEST + (i - 2.5) * STEP; k.b.within(frame(pol(a, BR / Math.cos(STEP / 2), 0), a + Math.PI), () => fn(i, i % 5 === 0)); } };

/** Zielscheibe der Stufe `n` ≥ 3 auf ihrem Gestell: 3 rote Pfosten mit Hörnern, 4 Marmorsockel mit Bronzepfosten, 5 Bock mit Schindeldach, 6 kleines Säulenhaus. */
function stand(k: Kits, n: number, r: number, seed: number) {
  const { b, x, a, far, t } = k, { mat, c } = stoneOf(k, n), y = [0, 0, 0, 1.15, 1.3, 1.32, 1.4][n], W = r + 0.16;
  b.slab(mat, -W - 0.22, W + 0.22, 0, 0.2, -0.36, 0.36, c(seed), { bev: 0.03 });
  const wood = shade(n === 3 ? B.RED : OAK_DARK, seed, 0.05), H = y + r + 0.12;
  if (n === 4) for (const s of [-1, 1]) { b.slab(mat, s * W - 0.13, s * W + 0.13, 0.2, H, -0.13, 0.13, c(seed + s), { bev: 0.02 }); b.blob(far ? x.m.wood : a.m.gold, v3(s * W, H + 0.1, 0), 0.12, 0.12, 0.12, new THREE.Color(A.GOLD), 1, 1, 0, far ? 6 : 12, far ? 4 : 7); }
  else if (n === 6) for (const s of [-1, 1]) slimColumn(k.S, v3(s * W, 0.2, 0), H - 0.2, 0.09, seed + s); else for (const s of [-1, 1]) b.block(x.m.wood, s * W, 0.2 + (H - 0.2) / 2, 0, 0.13, H - 0.2, 0.13, wood, 'y', 0.14);
  if (n === 3) { b.block(x.m.wood, 0, H, 0, W * 2 + 0.4, 0.13, 0.17, new THREE.Color(B.BLUE), 'x', 0.1); B.horns(b, a.bronze, v3(0, H + 0.06, 0), 0.5); }
  if (n === 4) b.slab(mat, -W + 0.1, W - 0.1, 0.42, 0.58, -0.1, 0.1, c(seed + 5), { bev: 0.02, under: true });
  if (n === 5) { b.block(x.m.wood, 0, H, 0, W * 2 + 0.3, 0.12, 0.14, wood, 'x', 0.1); for (const s of [-1, 1]) { b.beam(k.M.m.stone, v3(-W - 0.28, H + 0.06, s * 0.36), v3(W + 0.28, H + 0.06, s * 0.36), 0.05, 0.02, new THREE.Color(SLATE[1]), { bevel: 0 }); const p = [v3(-W - 0.28, H + 0.05, s * 0.4), v3(W + 0.28, H + 0.05, s * 0.4), v3(W + 0.28, H + 0.46, 0), v3(-W - 0.28, H + 0.46, 0)] as const; if (s > 0) b.quad(k.M.m.stone, p[0], p[1], p[2], p[3], new THREE.Color(SLATE[0]), 0.8); else b.quad(k.M.m.stone, p[1], p[0], p[3], p[2], new THREE.Color(SLATE[2]), 0.8); b.tri(x.m.wood, v3(s * (W + 0.26), H + 0.05, s * 0.38), v3(s * (W + 0.26), H + 0.05, -s * 0.38), v3(s * (W + 0.26), H + 0.44, 0), wood); } }
  if (n === 6) { b.slab(mat, -W - 0.24, W + 0.24, H, H + 0.17, -0.26, 0.26, c(seed + 6), { bev: 0.02, under: true }); for (const s of [-1, 1]) { const P = [v3(-W - 0.24, H + 0.17, 0.22), v3(W + 0.24, H + 0.17, 0.22), v3(0, H + 0.56, 0.22)].map((p) => (s > 0 ? p : v3(-p.x, p.y, -p.z))); b.tri(mat, P[0], P[1], P[2], tone(REN_BLUE), 1.2); b.beam(mat, v3(s * (W + 0.3), H + 0.18, 0), v3(0, H + 0.62, 0), 0.56, 0.09, c(seed + 8 + s), { up: v3(0, 0, 1), bevel: 0.05 }); } if (!far) b.blob(k.S.r.brass, v3(0, H + 0.36, 0.23), 0.1, 0.1, 0.03, tone(REN_GOLD), 1, 1, 0, 12, 6); b.blob(far ? x.m.wood : k.S.r.brass, v3(0, H + 0.72, 0), 0.1, 0.12, 0.1, tone(REN_GOLD), 1, 1, 0, far ? 6 : 12, far ? 4 : 7); }
  b.within(frame(v3(0, y, 0.05)), () => { face(k, n, r, seed); if (n < 6) for (let i = 0; i < 3; i++) { const q = hash01(seed + i) * TAU, e = Math.sqrt(hash01(seed + i + 9)) * r * 0.7; arrow(t, v3(Math.sin(q) * e, Math.cos(q) * e, 0.08), v3((hash01(i + seed) - 0.5) * 0.3, -0.12, -1).normalize(), 0.62, seed + i); } });
}
/** Tierziel: auf jeder Stufe aus Stroh, damit die Pfeile stecken bleiben (Spieler, 24.12.). Ab 3 steht es auf einem Sockel mit dicker Strohschicht. */
function beast(k: Kits, n: number, kind: 'mammoth' | 'deer', seed: number) {
  if (n === 2) { strawBeast(k.t, kind, seed, 3); return; }
  const { b, a, t, far } = k, h = [0.3, 0.4, 0.45, 0.5][n - 3], { mat: base, c } = stoneOf(k, n), straw = t.m.straw;
  b.slab(base, -1.0, 1.0, 0, 0.12, -0.62, 0.62, c(seed), { bev: 0.03 }); b.slab(base, -0.9, 0.9, 0.12, h - 0.1, -0.52, 0.52, c(seed + 1), { bev: 0.02 });
  if (n === 4) for (const s of [0, Math.PI]) b.within(frame(v3(0, 0, 0), s), () => b.band(a.m.paint, v3(-0.8, 0.14, 0.526), v3(0.8, 0.14, 0.526), v3(0.8, 0.28, 0.526), v3(-0.8, 0.28, 0.526), BAND.meander, 6));
  b.slab(straw, -0.94, 0.94, h - 0.1, h, -0.56, 0.56, shade(0xffd9a4, seed, 0.05), { bev: 0.045 });
  if (!far) for (let i = 0; i < 260; i++) {
    // Halme hängen rundum über den Rand und liegen lose obenauf
    const q = hash01(seed + i) * 2 - 1, e = hash01(seed + i + 400) * 2 - 1, edge = i % 3 > 0, side = i % 6 > 2, s = i % 2 ? 1 : -1;
    const at = edge ? (side ? v3(s * 0.92, h - 0.02, q * 0.52) : v3(q * 0.9, h - 0.02, s * 0.54)) : v3(q * 0.85, h + 0.005, e * 0.48);
    const d = edge ? (side ? v3(s * 0.7, -0.7, e * 0.6) : v3(e * 0.6, -0.7, s * 0.7)) : v3(q - e, 0.12, q + e + 0.1);
    t.blade(straw, at, d.normalize(), 0.13 + hash01(i + 7) * 0.09, 0.016, edge ? v3(0, 1, 0.1) : v3(0.1, 1, 0), shade(0xf2d388, seed + i, 0.12), 0);
  }
  b.within(frame(v3(kind === 'deer' ? -0.12 : -0.1, h - 0.03, 0)), () => strawBeast(t, kind, seed, 3));
}
/** Bogen und Pfeil, das Zeichen der Schützen: liegender Bogen der Breite `L`, Pfeil nach oben. Ursprung = Griff, Blick nach +Z. */
function emblem(k: Kits, n: number, L: number) {
  const { b, x, a, far } = k, gold = n > 3, mat = far || !gold ? x.m.wood : n === 6 ? k.S.r.brass : a.m.gold, c = new THREE.Color(gold ? 0xf2be4a : n === 3 ? B.RED : 0xa8663a), h = L / 2;
  const at = (q: number) => v3(q * h, -0.2 * L * q * q + (Math.abs(q) > 0.84 ? (Math.abs(q) - 0.84) * L * 0.5 : 0), 0.06);
  b.tube(mat, range(-1, 1, far ? 6 : 24).map(at), range(0, 1, far ? 6 : 24).map((q) => L * (0.012 + 0.016 * Math.sin(q * Math.PI))), c, far ? 4 : 9);
  b.tube(x.m.wood, [at(-0.93), at(0.93)], [L * 0.007], new THREE.Color(0xfff2d8), far ? 3 : 5);
  const y0 = -0.36 * L, y1 = 0.24 * L; b.tube(mat, [v3(0, y0, 0.09), v3(0, y1, 0.09)], [L * 0.013], c, far ? 4 : 8);
  b.within(frame(v3(0, y1, 0.09)), () => b.tri(mat, v3(-L * 0.055, 0, 0.012), v3(L * 0.055, 0, 0.012), v3(0, L * 0.14, 0.012), c)); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) b.quad(x.m.wood, ...(s > 0 ? [v3(0, y0 + i * 0.05 * L, 0.095), v3(L * 0.05, y0 - 0.04 * L + i * 0.05 * L, 0.095), v3(L * 0.05, y0 + i * 0.05 * L, 0.095), v3(0, y0 + 0.04 * L + i * 0.05 * L, 0.095)] : [v3(-L * 0.05, y0 - 0.04 * L + i * 0.05 * L, 0.095), v3(0, y0 + i * 0.05 * L, 0.095), v3(0, y0 + 0.04 * L + i * 0.05 * L, 0.095), v3(-L * 0.05, y0 + i * 0.05 * L, 0.095)]) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3], new THREE.Color(i ? 0xf6ead0 : EARTH_RED));
}
/** Bogengestell an der Rückwand der Halle, halbe Breite `W`: Bögen, ab 5 auch Armbrüste, 6 Musketen. Ursprung = Boden an der Wand, Blick nach +Z. */
function rack(k: Kits, n: number, W: number, seed: number) {
  const { b, t, x, far, M } = k, wood = (s: number) => shade([0, 0, POLE, B.RED, 0x9c6a42, 0x4a7a5c, 0x6d4a34][n], seed + s, 0.06), N = far ? 3 : Math.round(W * 3.2);
  for (const y of [0.72, 1.62]) b.block(x.m.wood, 0, y, 0.07, W * 2 + 0.2, 0.09, 0.1, wood(y * 9), 'x', 0.14);
  for (let i = 0; i < N; i++) { const X = lerp(-W + 0.15, W - 0.15, i / (N - 1)), q = seed + i;
    if (n === 2) b.within(frame(v3(X, 1.12, 0.2), Math.PI / 2 - 0.4), () => bow(t, 1.35, q)); else if (n === 6 && i % 2) b.within(frame(v3(X, 0.35, 0.2), Math.PI / 2, 0, 0), () => musket(k.S, 1.4, q)); else if (n > 4 && i % 3 === 1) b.within(frame(v3(X, 1.5, 0.17), 0, Math.PI / 2), () => crossbow(b, { wood: M.m.wood, iron: M.m.iron, rope: t.m.rope }, 0.78, q)); else b.within(frame(v3(X, 1.12, 0.2), Math.PI / 2 - 0.5), () => longbow(b, { wood: x.m.wood, rope: t.m.rope }, 1.55, q)); }
}
/** Köcher und Pfeilkasten in der Halle. */
function quivers(k: Kits, n: number, seed: number) { const { b, t, x, far } = k; for (const s of [-1, 1]) quiver(t, v3(s * 1.55, 0.01, 0.25), 0.5 * s, 0.8, seed + s * 9); b.slab(x.m.wood, -0.75, 0.75, 0.5, 0.58, 0.55, 1.0, shade(n === 3 ? B.OCHRE : OAK_LIGHT, seed), { bev: 0.015, under: true }); for (const s of [-1, 1]) b.block(x.m.wood, s * 0.6, 0.25, 0.77, 0.1, 0.5, 0.36, shade(OAK, seed + s), 'y', 0.08); for (let i = 0; i < (far ? 0 : 7); i++) arrow(t, v3(0.42 + hash01(i) * 0.12, 0.6 + (i % 2) * 0.02, 0.62 + i * 0.05), v3(1, 0, (hash01(i + 2) - 0.5) * 0.12).normalize(), 0.7, seed + i, true); }
/** Bank mit Kürbissen (vorn), Gerüst des schwingenden Ziels, Scheiben, Tiere, Feuer: auf jeder Stufe an derselben Stelle. */
function gear(k: Kits, n: number) {
  const { b, t } = k, { mat, c } = stoneOf(k, n);
  AIMS.forEach((d, i) => { const a = WEST + d, r = [0, 0, 0.6, 0.6, 0.62, 0.6, 0.62][n] * (i === 1 ? 1.12 : 1); b.within(frame(pol(a, AIM_R + (i === 1 ? 0.38 : 0), 0), Math.PI / 2 - d * 0.3), () => (n === 2 ? standingTarget(t, r, 1.12, 3500 + i * 40, [[0.1, 0.2], [-0.35, -0.1], [0.3, -0.5]]) : stand(k, n, r, 3500 + i * 40))); });
  b.within(frame(v3(-2.05, 0, 3.6), 0.12), () => beast(k, n, 'mammoth', 3800)); b.within(frame(v3(-2.35, 0, -3.45), 0.25), () => beast(k, n, 'deer', 3850));
  b.within(frame(SWING), () => sackFrame(k, n, 3700));
  buildGourds(t, n === 2); if (n > 2) b.within(frame(v3(0.45, 0, 4.45), 0.1), () => { for (const s of [-1, 1]) b.slab(mat, s * 0.62 - 0.17, s * 0.62 + 0.17, 0, 0.56, -0.2, 0.2, c(3750 + s), { bev: 0.03 }); b.slab(mat, -0.98, 0.98, 0.56, 0.69, -0.25, 0.25, c(3753), { bev: 0.025, under: true }); });
  hearth(k, n, FIRE, 0.36, 3950 + n);
}

// ── Stufe 2: Lehmhalle ──────────────────────────────
function lodge(k: Kits) {
  const { t, x, b, far } = k, m = x.m, eave = 2.25, top = 4.35, P = 0.16, hz = HZ + 0.5, under = (z: number) => lerp(top, eave, Math.abs(z) / hz) - 0.14;
  ground(k, 2); const win = (s: number, y = 1.0, w = 0.5) => ({ s, y, w, h: 0.5 });
  b.within(HALL, () => {
    b.quad(m.daub, v3(-HX - 0.15, P, HZ + 0.2), v3(HX + 0.15, P, HZ + 0.2), v3(HX + 0.15, P, -HZ), v3(-HX - 0.15, P, -HZ), new THREE.Color(0xe6c294), 1);
    for (const [p, q] of [[v3(-HX - 0.15, 0, HZ + 0.22), v3(HX + 0.15, 0, HZ + 0.22)], [v3(HX + 0.2, 0, HZ), v3(HX + 0.2, 0, -HZ)]]) { const L = p.distanceTo(q), n = Math.round(L / (far ? 0.8 : 0.42)); for (let i = 0; i < n; i++) t.pebble(p.clone().lerp(q, (i + 0.5) / n).setY(0.07), (L / n) * 0.62, 0.14, 0.17, 300 + i + L); }
    const back = flatWall(v3(HX, P, -HZ), v3(-HX, P, -HZ)); daubWall(x, back, { s0: 0, s1: HX * 2, top: under(HZ) - P, seed: 320, tint: 0xf6d6a2, posts: 1.5, dado: [0.4, EARTH_RED], cell: 0.4, holes: [win(1.2), win(HX * 2 - 1.2)] });
    for (const s of [-1, 1]) { const at = s > 0 ? flatWall(v3(HX, P, HZ), v3(HX, P, -HZ)) : flatWall(v3(-HX, P, -HZ), v3(-HX, P, HZ)), z = (q: number) => (s > 0 ? HZ - q : -HZ + q); daubWall(x, at, { s0: 0, s1: HZ * 2, top: (q) => under(z(q)) - P, seed: 340 + s, tint: 0xfbe2b4, posts: 1.15, dado: [0.45, EARTH_RED], cell: 0.36, holes: s > 0 ? [win(HZ - 0.95, 0.85), win(HZ + 0.95, 0.85)] : [] }); daubStripe(x, at, 0.1, HZ * 2 - 0.1, 1.72, 0.08, 0x9c4a2c, () => false, 0.1, 0.36); if (!far && s > 0) daubDots(x, at, 0.2, HZ * 2 - 0.2, 1.95, 0.045, 0.3, 0x9c4a2c); }
    b.within(frame(v3(HX + 0.22, 2.75, 0), Math.PI / 2), () => emblem(k, 2, 1.75)); b.within(frame(v3(HX + 0.24, 1.95, 0), Math.PI / 2, 0.1), () => skull(t, 0.9));
    for (let i = 0; i < 4; i++) { const px = lerp(-HX + 0.12, HX - 0.12, i / 3); t.log(v3(px, 0, HZ), v3(px, under(HZ) - 0.04, HZ), 0.135, 0.115, { mat: t.m.wood, tint: shade(0xe6b67c, 390 + i), seed: 390 + i, seg: 13, rings: 9, ground: true, stops: far ? [] : [0.8, 0.81, 1.0, 1.01, 1.5, 1.51, 1.7, 1.71], paint: (y) => ((y > 0.805 && y < 1.005) || (y > 1.505 && y < 1.705) ? new THREE.Color(OCHRE) : y > 1.0 && y < 1.51 ? new THREE.Color(0xf6ead0) : null) }); }
    log(x, v3(-HX - 0.2, under(HZ) - 0.02, HZ), v3(HX + 0.2, under(HZ) - 0.02, HZ), 0.1, 0.09, POLE, 398, 0.01, 'both');
    const X = HX + 0.42; for (const s of [1, -1]) thatch(x, (u, q) => v3(s > 0 ? -X + u : X - u, lerp(eave, top, q) - 0.12 * Math.sin(q * Math.PI), s * hz * (1 - q)), { S: X * 2, closed: false, courses: 6, run: 3.1, thick: 0.22, seed: 360 + s, density: 0.25, cell: 0.36 });
    ridgeRoll(x, (q) => v3(lerp(-X - 0.05, X + 0.05, q), top + 0.12, 0), v3(0, 0, 1), 0.21, far ? 3 : 6, 370); for (const px of [-1.5, 0, 1.5]) for (const s of [-1, 1]) t.log(v3(px + s * 0.05, top - 0.2, s * 0.5), v3(px + s * 0.05, top + 0.8, -s * 0.5), 0.05, 0.04, { mat: t.m.wood, tint: shade(POLE, 380 + px + s), seed: 380 + px * 3 + s, seg: 8, rings: 3, point: 0.2 });
    b.within(frame(v3(0, P, -HZ + 0.15)), () => { rack(k, 2, 1.9, 3210); quivers(k, 2, 3230); });
  });
  // Rundturm
  const r = 0.95, S = TAU * r, H = 3.5, at = roundWall(TOWER, r); daubWall(x, at, { s0: 0, s1: S, closed: true, top: H, seed: 400, tint: 0xf9deae, posts: 0, dado: [0.8, 0xc9a77c], cell: 0.32, holes: [win(0.4, 2.2, 0.4), win(S * 0.75, 2.2, 0.4)] }); daubStripe(x, at, 0, S, 1.6, 0.09, EARTH_RED, () => false, 0.12, 0.42); daubStripe(x, at, 0, S, 3.05, 0.1, 0x9c4a2c);
  b.within(frame(TOWER.clone().setY(H)), () => {
    b.lathe(m.wood, [[0.4, -0.16], [r + 0.2, -0.12], [r + 0.22, 0.02], [0.001, 0.04]], far ? 10 : 24, (a) => shade(0xcfa06c, Math.floor(a * 4), 0.1)); for (let i = 0; i < 7; i++) t.log(pol((i / 7) * TAU, r + 0.07, 0), pol((i / 7) * TAU, r + 0.04, 1.4), 0.055, 0.05, { mat: t.m.wood, tint: shade(POLE, 430 + i), seed: 430 + i, seg: 8, rings: 3 });
    b.lathe(m.daub, [[r + 0.13, 0.02], [r + 0.15, 0.6], [r + 0.07, 0.64], [r + 0.03, 0.02]], far ? 10 : 24, (a, i) => (i === 1 || i === 2 ? new THREE.Color(EARTH_RED) : shade(0xf3d09a, Math.floor(a * 3), 0.05)));
    thatch(x, (u, q) => pol(u / (r + 0.42), (r + 0.42) * (1 - q) + 0.02, lerp(1.22, 2.75, Math.pow(Math.max(0, q), 0.92))), { S: TAU * (r + 0.42), closed: true, courses: 5, run: 2.1, thick: 0.17, seed: 440, density: 0.25, cell: 0.3 }); b.blob(m.straw, v3(0, 2.84, 0), 0.19, 0.2, 0.19, shade(0xf0c878, 1), 1, 1, 0.05, 10, 7);
  });
  // Kugelfang: Lehmwand mit Strohhaube, davor Reste des alten Erdwalls
  butt(k, (L, i) => { const w = flatWall(v3(-L / 2, 0, 0.02), v3(L / 2, 0, 0.02)), o = flatWall(v3(L / 2, 0, -0.42), v3(-L / 2, 0, -0.42)); daubWall(x, w, { s0: 0, s1: L, top: 1.95, seed: 450 + i, tint: 0xf3d09a, posts: 0.9, dado: [0.5, EARTH_RED], cell: 0.42 }); daubWall(x, o, { s0: 0, s1: L, top: 1.95, seed: 460 + i, tint: 0xeccb98, posts: 1.8, dado: [0.4, 0xc9a77c], cell: 0.6 }); if (!far) daubStripe(x, w, 0.05, L - 0.05, 1.35, 0.07, 0x9c4a2c, () => false, 0.09, 0.32);
    for (const s of [1, -1]) thatch(x, (u, q) => v3(s > 0 ? -L / 2 - 0.05 + u : L / 2 + 0.05 - u, lerp(1.85, 2.42, q), -0.2 + s * 0.5 * (1 - q)), { S: L + 0.1, closed: false, courses: 2, run: 0.75, thick: 0.13, seed: 470 + i + s, density: 0.25, cell: 0.36 }); ridgeRoll(x, (q) => v3(lerp(-L / 2 - 0.05, L / 2 + 0.05, q), 2.44, -0.2), v3(0, 0, 1), 0.12, 2, 480 + i); });
  posts(k, (i, end) => { if (end) t.log(v3(0, -0.05, 0), v3(0, 2.9, 0), 0.17, 0.14, { mat: t.m.wood, tint: shade(0xe6b67c, 490 + i), seed: 490 + i, seg: 14, rings: 8, ground: true, point: 0.25, stops: far ? [] : [1.6, 1.61, 1.9, 1.91], paint: (y) => (y > 1.605 && y < 1.905 ? new THREE.Color(OCHRE) : null) }); });
  gear(k, 2); torch(t, v3(0.75, 0, -2.75), 3900); torch(t, v3(2.05, 0, 2.55), 3905);
}

// ── Stufe 3: bemalte Säulenhalle ────────────────────
const TOW3 = 6.9, P3 = 0.36;
function painted(k: Kits) {
  const { a, b, far } = k, m = a.bronze, h = (x: number, y = 1.0, w = 0.7, hh = 0.9): B.Hole => ({ x, y, w, h: hh }), Z1 = 0.2, low: B.Body = { x0: -HX, x1: HX, z0: -HZ, z1: Z1, top: 3.35 }, up: B.Body = { x0: -1.9, x1: 2.0, z0: -HZ + 0.1, z1: -0.1, top: 5.3 };
  ground(k, 3);
  b.within(HALL, () => {
    for (const s of ['front', 'back', 'left', 'right'] as const) B.onSide(b, { x0: -HX - 0.1, x1: HX + 0.1, z0: -HZ - 0.1, z1: HZ + 0.12, top: P3 }, s, (w) => { const n = Math.round(w / (far ? 1.9 : 0.85)); for (let i = 0; i < n; i++) b.block(m.stone, -w / 2 + ((i + 0.5) * w) / n, P3 / 2, -0.15, w / n - 0.012, P3, 0.32, pick(B.STONE_TONES, i * 5 + w * 9), 'x', 0.1); }, 0);
    b.quad(m.stone, v3(-HX, P3 - 0.004, HZ), v3(HX, P3 - 0.004, HZ), v3(HX, P3 - 0.004, Z1 - 0.3), v3(-HX, P3 - 0.004, Z1 - 0.3), shade(0xe0c396, 3), 1.2);
    B.wing(b, m, low, P3, 0.32, 710, { front: { doors: [{ x: 0, y: 0.02, w: 1.0, h: 1.9, open: 0 }] }, back: { windows: [h(-1.5), h(0), h(1.5)] }, right: { windows: [] }, left: {} });
    B.wing(b, m, up, low.top, 0.3, 730, { front: { windows: [h(-0.95, 0.45), h(0, 0.45), h(0.95, 0.45)], plain: true }, right: { windows: [h(0, 0.45)], plain: true }, left: { plain: true }, back: { windows: [h(0, 0.45)], plain: true } }, B.OCHRE, B.BLUE);
    B.onSide(b, up, 'front', (w) => b.within(frame(v3(0, up.top - low.top - 0.4, 0.02)), () => B.entablature(b, m, w, 733, false)), low.top); for (const s of [-1, 0, 1]) B.horns(b, m, v3(s * 1.2, up.top + 0.34, up.z1 - 0.1), s ? 0.55 : 0.8);
    // Säulengang zur Bahn, Stirnseite zur Stadt mit dem Bogen
    const e = 2.75, z = HZ - 0.22; for (let i = 0; i < 4; i++) B.column(b, m, lerp(-HX + 0.3, HX - 0.3, i / 3), z, P3, e, 0.85, 740 + i); b.block(m.wood, 0, e + 0.08, z, HX * 2, 0.17, 0.32, shade(B.WOOD, 3), 'x', 0.06); b.within(frame(v3(0, e + 0.16, z + 0.17)), () => B.entablature(b, m, HX * 2 + 0.1, 9));
    const roof: B.Body = { x0: -HX - 0.05, x1: HX + 0.05, z0: Z1, z1: z + 0.17, top: e + 0.95 }; for (const s of ['left', 'right'] as const) B.onSide(b, roof, s, (w) => b.block(m.plaster, 0, 0.43, -0.06, w, 0.84, 0.12, new THREE.Color(B.PLASTER), 'x', 0.03), e + 0.1); b.quad(m.wood, v3(-HX, e + 0.18, Z1), v3(HX, e + 0.18, Z1), v3(HX, e + 0.18, z), v3(-HX, e + 0.18, z), new THREE.Color(0xd9b57c), 0.9); B.clayRoof(b, m, roof, roof.top + 0.05, 12); for (const s of [-1, 1]) B.horns(b, m, v3(s * 1.6, roof.top + 0.05, z + 0.08), 0.6);
    b.within(frame(v3(HX + 0.06, 2.45, -0.75), Math.PI / 2), () => emblem(k, 3, 1.65));
    for (const s of [-1, 1]) b.within(frame(v3(s * 1.5, P3, Z1 + 0.02)), () => rack(k, 3, 0.72, 3210 + s * 9)); B.jar(b, m, v3(HX - 0.35, P3, Z1 + 0.45), 0.75, 805); B.jar(b, m, v3(-HX + 0.35, P3, Z1 + 0.45), 0.75, 806);
  });
  const q: B.Body = { x0: TOWER.x - 0.95, x1: TOWER.x + 0.95, z0: TOWER.z - 0.95, z1: TOWER.z + 0.95, top: TOW3 }; for (const f of ['front', 'back', 'left', 'right'] as const) B.onSide(b, q, f, (W) => { for (let j = 0; j < (far ? 1 : 3); j++) { const H = far ? 1.2 : 0.4, n = far ? 1 : 3 + (j % 2); for (let i = 0; i < n; i++) b.block(m.stone, -W / 2 + ((i + 0.5) * W) / n, j * 0.4 + H / 2, 0.02, W / n - 0.012, H - 0.012, 0.22, pick(B.STONE_TONES, 760 + i * 7 + j * 3), 'x', 0.12); } }, 0);
  B.wing(b, m, q, 1.2, 0.34, 770, { front: { windows: [h(0, 4.0)], plain: true }, left: { windows: [h(0, 1.5), h(0, 4.0)], plain: true }, right: { windows: [h(0, 4.0)], plain: true }, back: { plain: true } }); for (const f of ['front', 'left', 'right'] as const) B.onSide(b, q, f, (W) => { B.stripe(b, m, W, 0.12, 0.2, B.RED); B.stripe(b, m, W, 5.05, 0.16, B.BLUE); }, 1.2);
  for (const [px, pz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) B.horns(b, m, v3(TOWER.x + px * 0.65, TOW3 + 0.38, TOWER.z + pz * 0.8), 0.52);
  butt(k, (L, i) => { B.courtWall(b, m, (e) => v3(lerp(-L / 2, L / 2, e), 0, -0.2), L, 2.5, 790 + i, 0.42); b.quad(m.plaster, v3(-L / 2, 1.72, 0.016), v3(L / 2, 1.72, 0.016), v3(L / 2, 1.98, 0.016), v3(-L / 2, 1.98, 0.016), new THREE.Color(B.BLUE)); });
  posts(k, (i, end) => { b.block(m.stone, 0, 0.16, 0, 0.85, 0.32, 0.85, shade(B.LIMESTONE, i), 'x', 0.08); b.block(m.plaster, 0, 1.55, 0, 0.6, 2.5, 0.6, new THREE.Color(end ? B.RED : B.CREAM), 'y', 0.03); b.block(m.stone, 0, 2.86, 0, 0.8, 0.16, 0.8, shade(B.LIMESTONE, 4 + i), 'x', 0.12); B.horns(b, m, v3(0, 2.94, 0), end ? 0.62 : 0.44); });
  gear(k, 3); B.brazier(b, m, v3(0.75, 0, -2.75)); B.brazier(b, m, v3(2.05, 0, 2.55));
}

// ── Stufe 4: Marmorhalle ────────────────────────────
const TOW4 = 7.3, P4 = 0.45, H4 = 3.15;
function stoa(k: Kits) {
  const { a, b, far } = k, m = a.m, hz = HZ + 0.1;
  ground(k, 4); court(k, 4);
  b.within(HALL, () => {
    for (let i = 0; i < 2; i++) blockRing(b, m.marble, HX + 0.36 - i * 0.2, hz + 0.36 - i * 0.2, 0.6, (i * P4) / 2, ((i + 1) * P4) / 2, 0.9, 40 + i * 9, A.marble);
    b.quad(m.marble, v3(-HX, P4 - 0.045, hz), v3(HX, P4 - 0.045, hz), v3(HX, P4 - 0.045, -0.3), v3(-HX, P4 - 0.045, -0.3), new THREE.Color(0xd8c8a8), 1.6); if (!far) paving(b, m, -HX, HX, 0.05, hz, 0.62, P4 + 0.016, 50);
    const win = (x: number) => ({ x, y: 1.35, w: 0.6, h: 0.95 });
    b.within(frame(v3(0, P4, 0.1)), () => stoneWall(a, HX * 2, H4, [{ x: 0, y: 0.02, w: 1.05, h: 2.2, door: true }], 61)); b.within(frame(v3(0, P4, -hz), Math.PI), () => stoneWall(a, HX * 2, H4, [win(-1.5), win(0), win(1.5)], 63)); for (const s of [-1, 1]) b.within(frame(v3(s * HX, P4, (0.1 - hz) / 2), (s * Math.PI) / 2), () => stoneWall(a, hz + 0.1, H4, [], 65 + s));
    for (const [i, px] of axes(HX - 0.2, 5).entries()) A.column(b, m, px, hz - 0.24, P4, H4, 0.26, 80 + i);
    b.within(frame(v3(0, 0, 0), Math.PI / 2), () => crown(b, m, { x: 0, z: 0, hx: hz, hz: HX, y: P4 + H4, k: 0.72, axesX: axes(hz - 0.12, 5), axesZ: axes(HX - 0.12, 7), sparse: ['right'], slope: 0.48, seed: 95, tile: 0.55 }));
    b.within(frame(v3(HX + 0.1, 2.5, -0.85), Math.PI / 2), () => emblem(k, 4, 1.55)); for (const s of [-1, 1]) b.within(frame(v3(s * 1.45, P4, 0.16)), () => rack(k, 4, 0.66, 3210 + s * 9));
    if (!far) { const cx = axes(HX - 0.2, 5); for (let i = 0; i < 4; i++) A.garland(b, m, v3(cx[i], P4 + H4 - 0.26, hz - 0.02), v3(cx[i + 1], P4 + H4 - 0.26, hz - 0.02), 0.2, v3(0, 0, 1), 120 + i); }
  });
  b.within(frame(TOWER), () => {
    const h = 0.96; blockRing(b, m.marble, h + 0.12, h + 0.12, 0.5, 0, 0.45, 0.8, 140, A.marble);
    for (let f = 0; f < 4; f++) b.within(frame(v3(0, 0, 0), (f * Math.PI) / 2), () => b.within(frame(v3(0, 0.45, h)), () => { stoneWall(a, h * 2, TOW4 - 0.45, [...(f === 3 ? [{ x: 0, y: 2.6, w: 0.42, h: 0.95 }] : []), { x: 0, y: 5.0, w: 0.85, h: 1.1 }], 150 + f); for (const y of [2.1, 4.4]) b.slab(m.marble, -h - 0.07, h + 0.07, y, y + 0.16, -0.05, 0.08, A.marble(160 + f + y), { bev: 0.02, under: true }); for (const e of [-1, 1]) b.slab(m.marble, e * (h - 0.13) - 0.13, e * (h - 0.13) + 0.13, 0, TOW4 - 0.45, -0.02, 0.055, A.marble(165 + f + e), { bev: 0.012 }); b.band(m.paint, v3(-h, TOW4 - 0.79, 0.062), v3(h, TOW4 - 0.79, 0.062), v3(h, TOW4 - 0.51, 0.062), v3(-h, TOW4 - 0.51, 0.062), BAND.meander, 7); if (f === 0) b.within(frame(v3(0, 3.35, 0.06)), () => epochShield(k, 4, 0.55, 1, 168)); }));
    blockRing(b, m.marble, h + 0.2, h + 0.2, 0.6, TOW4, TOW4 + 0.2, 0.9, 170, A.marble); b.within(frame(v3(0, TOW4 + 0.2, 0)), () => { pyramidRoof(k.M, h + 0.32, 1.1, 180, { w: 0.3, e: 0.34 }); b.lathe(far ? m.wood : m.gold, [[0.12, 1.05], [0.14, 1.15], [0.06, 1.23], [0.14, 1.37], [0.1, 1.51], [0.001, 1.63]], far ? 7 : 16, () => new THREE.Color(A.GOLD)); });
  });
  butt(k, (L, i) => { b.within(frame(v3(0, 0, 0)), () => stoneWall(a, L, 2.75, [], 190 + i)); b.within(frame(v3(0, 0, -0.42), Math.PI), () => stoneWall(a, L, 2.75, [], 195 + i)); b.slab(m.marble, -L / 2 - 0.08, L / 2 + 0.08, 2.75, 2.92, -0.56, 0.14, A.marble(200 + i), { bev: 0.03, under: true }); b.band(m.paint, v3(-L / 2, 2.32, 0.012), v3(L / 2, 2.32, 0.012), v3(L / 2, 2.62, 0.012), v3(-L / 2, 2.62, 0.012), BAND.meander, 6); });
  posts(k, (i, end) => { plinth(k, 4, end ? 1.05 : 0.8, 0.45, 210 + i); b.slab(m.marble, -0.32, 0.32, 0.45, 3.0, -0.32, 0.32, A.marble(212 + i), { bev: 0.03 }); b.slab(m.marble, -0.43, 0.43, 3.0, 3.18, -0.43, 0.43, A.marble(214 + i), { bev: 0.03, under: true }); if (end) b.blob(far ? m.wood : m.gold, v3(0, 3.42, 0), 0.24, 0.24, 0.24, new THREE.Color(A.GOLD), 1, 1, 0, far ? 7 : 16, far ? 5 : 10); });
  gear(k, 4); A.lampStand(b, m, v3(0.75, 0, -2.75), 1.2); A.lampStand(b, m, v3(2.05, 0, 2.55), 1.2);
  // Marmorne Schwelle der Schützen
  for (let i = 0; i < 6; i++) b.slab(m.marble, 0.42, 0.72, 0, 0.13, -2.4 + i * 0.8 + 0.01, -1.6 + i * 0.8 - 0.01, A.marble(230 + i), { bev: 0.02 });
}

// ── Stufe 5: Schützenhalle aus Stein ────────────────
const H5 = 4.7, TOW5 = 8.0;
/** Ziel der Vogelschützen: bunter Holzvogel auf hoher Stange. */
function popinjay(k: Kits, H: number, seed: number) {
  const { b, t, x, far } = k, m = far ? x.m.wood : k.a.bronze.plaster, c = (h: number) => new THREE.Color(h);
  plinth(k, 5, 0.8, 0.4, seed); t.log(v3(0, 0.3, 0), v3(0, H, 0), 0.095, 0.055, { mat: t.m.wood, tint: shade(0xe0b27a, seed), seed, seg: 10, rings: 10, stops: far ? [] : range(1, H - 0.6, 6).flatMap((y) => [y - 0.01, y]), paint: (y) => (Math.floor(((y - 1) / (H - 1.6)) * 6 + 0.001) % 2 ? c(0xb5392f) : c(0xf0e2c0)) });
  b.within(frame(v3(0, H + 0.14, 0), -0.5), () => { b.blob(m, v3(0, 0.05, 0), 0.17, 0.2, 0.3, c(0x4f9a5a), seed, 1, 0, far ? 7 : 14, far ? 4 : 8); b.blob(m, v3(0, 0.3, 0.2), 0.12, 0.12, 0.13, c(0xc4442e), seed, 1, 0, far ? 6 : 12, far ? 4 : 7); b.beam(x.m.wood, v3(0, 0.3, 0.3), v3(0, 0.24, 0.45), 0.06, 0.06, c(0xf0b040), { w1: 0.01, h1: 0.01, bevel: 0 }); b.beam(x.m.wood, v3(0, 0.05, -0.22), v3(0, -0.12, -0.72), 0.12, 0.03, c(0x2f62b0), { w1: 0.24, bevel: 0 }); for (const s of [-1, 1]) b.beam(x.m.wood, v3(s * 0.13, 0.12, 0.02), v3(s * 0.52, 0.3, -0.12), 0.26, 0.03, c(s > 0 ? 0xe8b040 : 0xe8b040), { up: v3(0, 0, 1), w1: 0.12, bevel: 0 }); });
}
function guild(k: Kits) {
  const { M, b, far } = k, { m } = M, stone = (s: number) => pick(QUOIN, 520 + s), Q: Box = { x0: -HX, x1: HX, z0: -HZ - 0.05, z1: HZ };
  ground(k, 5); court(k, 5);
  b.within(HALL, () => {
    const gate = (x: number) => ({ x, y: 0.05, w: 0.95, h: 2.35, arch: 'point' as const, kind: 'open' as const, T: 0.45 }), twin = (x: number, y: number) => ({ x, y, w: 0.75, h: 1.2, arch: 'point' as const, kind: 'twin' as const });
    onFace(b, Q, 'front', 0, (w) => wall(M, w, H5, [gate(-1.55), gate(0), gate(1.55), twin(-1.5, 3.05), twin(1.5, 3.05)], 540)); b.within(frame(v3(0, 3.65, Q.z1 + 0.09)), () => epochShield(k, 5, 0.46, 0, 541));
    onFace(b, Q, 'back', 0, (w) => wall(M, w, H5, [twin(-1.4, 2.2), twin(1.4, 2.2)], 542)); onFace(b, Q, 'right', 0, (w) => { wall(M, w, H5, [{ x: -1.0, y: 1.0, w: 0.7, h: 1.2, arch: 'point', kind: 'twin' }, { x: 1.0, y: 1.0, w: 0.7, h: 1.2, arch: 'point', kind: 'twin' }], 543); b.within(frame(v3(0, 3.55, 0.08)), () => emblem(k, 5, 1.95)); }); onFace(b, Q, 'left', 0, (w) => wall(M, w, H5, [], 544));
    for (const s of [-1, 1]) for (const e of [-1, 1]) quoins(M, s * HX, e > 0 ? Q.z1 : Q.z0, s, e, 0, H5, 545 + s + e * 3);
    if (!far) chamber(M, -HX + 0.15, HX - 0.15, 0.06, 2.72, Q.z1 - 0.45, 2.3, 550, { mat: m.stone, tint: 0xe6d2ae }); else for (const x of [-1.5, 0, 1.5]) b.quad(m.wood, v3(x - 0.47, 0.05, Q.z1 - 0.3), v3(x + 0.47, 0.05, Q.z1 - 0.3), v3(x + 0.47, 2.2, Q.z1 - 0.3), v3(x - 0.47, 2.2, Q.z1 - 0.3), new THREE.Color(0x6e5038));
    if (!far) b.within(frame(v3(0, 0.07, Q.z1 - 2.72)), () => { rack(k, 5, 1.95, 3210); quivers(k, 5, 3230); });
    for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, Q, f, H5, (w) => { cornice(M, w + 0.2, -0.1, 560, true, 0.16); battlement(M, v3(-w / 2 - 0.02, 0.1, 0), v3(w / 2 + 0.02, 0.1, 0), 563, 0.3, 0.32, 0.86); });
    // Schieferdach hinter den Zinnen
    b.quad(m.stone, v3(-HX, H5 + 0.02, Q.z1), v3(HX, H5 + 0.02, Q.z1), v3(HX, H5 + 0.02, Q.z0), v3(-HX, H5 + 0.02, Q.z0), stone(3), 1.4); gableRoof(M, { L: HX - 0.42, d: HZ - 0.5, y: H5 + 0.25, rise: 1.9, over: 0.05, seed: 565, tones: SLATE, mat: m.stone, w: 0.22, e: 0.26 }); for (const s of [-1, 1]) b.tri(m.plaster, v3(s * (HX - 0.44), H5 + 0.02, s * (HZ - 0.5)), v3(s * (HX - 0.44), H5 + 0.02, -s * (HZ - 0.5)), v3(s * (HX - 0.44), H5 + 2.1, 0), new THREE.Color(0xf2e2c0), 2.4);
    for (const x of [-0.78, 0.78]) b.within(frame(v3(x, 1.95, Q.z1 + 0.02)), () => cresset(M));
  });
  b.within(frame(TOWER), () => {
    const r = (y: number) => 1.12 - 0.08 * smoothstep(y, 0, 1.6), R1 = 1.27; roundTower(M, r, 0, TOW5, [{ a: 0.2, y: 5.0, w: 0.5, h: 1.05 }, { a: -1.4, y: 2.4, w: 0.16, h: 0.95 }, { a: -1.4, y: 5.6, w: 0.5, h: 1.05 }, { a: 1.5, y: 3.6, w: 0.16, h: 0.95 }], 600); corbelRing(M, 1.04, 0.24, TOW5 - 0.42, 0.42, 605);
    b.lathe(m.rubble, [[R1, TOW5 + 0.1], [R1, TOW5 + 0.55], [R1 - 0.26, TOW5 + 0.55], [R1 - 0.26, TOW5 + 0.02], [0.001, TOW5 + 0.02]], far ? 12 : 30, () => new THREE.Color(0xffffff), 2.7); const N = far ? 7 : 9; for (let i = 0; i < N; i++) b.within(frame(pol(((i + 0.5) / N) * TAU, R1 - 0.13, TOW5 + 0.55), ((i + 0.5) / N) * TAU), () => { b.slab(m.stone, -0.24, 0.24, 0, 0.5, -0.13, 0.13, stone(i), { bev: 0.02 }); b.slab(m.stone, -0.29, 0.29, 0.5, 0.6, -0.18, 0.18, stone(i + 20), { bev: 0.03, under: true }); });
    b.lathe(m.plaster, [[0.82, TOW5 + 0.02], [0.82, TOW5 + 1.25]], far ? 10 : 24, () => new THREE.Color(0xf2e2c0), 2.4); b.within(frame(v3(0, TOW5 + 1.2, 0)), () => coneRoof(M, 1.05, 2.1, 610, SLATE, m.stone));
  });
  butt(k, (L, i) => { wall(M, L + 0.06, 2.7, [], 620 + i); b.within(frame(v3(0, 0, -0.42), Math.PI), () => wall(M, L + 0.06, 2.7, [], 625 + i)); cornice(M, L, 2.58, 630 + i, false, 0.12); battlement(M, v3(-L / 2, 2.7, -0.21), v3(L / 2, 2.7, -0.21), 635 + i, 0.42, 0.25, 0.75); });
  posts(k, (i, end) => { b.slab(m.stone, -0.36, 0.36, 0, 3.6, -0.36, 0.36, stone(640 + i), { bev: 0.04 }); if (end) { b.slab(m.stone, -0.48, 0.48, 3.6, 3.76, -0.48, 0.48, stone(646 + i), { bev: 0.03, under: true }); b.within(frame(v3(0, 3.76, 0)), () => pyramidRoof(M, 0.5, 0.8, 648 + i, { tones: SLATE, w: 0.16, e: 0.2, mat: m.stone })); } else b.slab(m.stone, -0.42, 0.42, 3.6, 3.72, -0.42, 0.42, stone(650 + i), { bev: 0.05, under: true }); });
  gear(k, 5); b.within(frame(MAST), () => popinjay(k, 7.0, 655));
  // Schießschranke
  for (let i = 0; i < 5; i++) { const z = -2.3 + i * 1.1; b.slab(m.stone, 0.4, 0.72, 0, 0.24, z - 0.16, z + 0.16, stone(660 + i), { bev: 0.03 }); b.block(m.wood, 0.56, 0.52, z, 0.13, 0.62, 0.13, shade(OAK_DARK, 662 + i), 'y', 0.12); if (i < 4 && i !== 1) b.beam(m.wood, v3(0.56, 0.74, z), v3(0.56, 0.74, z + 1.1), 0.08, 0.17, shade([0xb5392f, 0, 0xf0e2c0, 0xb5392f][i], 664 + i, 0.05), { bevel: 0.08 }); }
}

// ── Stufe 6: Schützenhaus der Gilde ─────────────────
const G6 = 3.2, U6 = 5.9, TOW6 = 8.6;
function clubhouse(k: Kits) {
  const { S, b, far } = k, { m, r } = S, stone = (s: number) => pick([0xf0d8a8, 0xe6c896, 0xf6e4bc, 0xdcbc88], 700 + s), Q: Box = { x0: -HX, x1: HX, z0: -HZ - 0.05, z1: HZ };
  ground(k, 6); court(k, 6);
  b.within(HALL, () => {
    const cross = (x: number): Bay => ({ x, y: 0.62, w: 0.8, h: 1.3, kind: 'cross', top: 'tri' }), low = (x: number): Bay => ({ x, y: 1.0, w: 0.7, h: 1.1, kind: 'cross', top: 'seg' }), upper = (w: number, xs: number[], s: number) => b.within(frame(v3(0, G6, 0)), () => { facade(S, w, U6 - G6, xs.map(cross), s); stringCourse(S, w, -0.1, s + 1, 0.16); starCornice(S, w, U6 - G6, s + 2, { corner: 0.28 }); for (const e of [-1, 1]) pilaster(S, e * (w / 2 - 0.17), 0, U6 - G6, 0.26, s + 3 + e); });
    // Bogengang zur Bahn mit echter Tiefe
    onFace(b, Q, 'front', 0, (w) => { const X = [-1.8, -0.6, 0.6, 1.8]; arcade(b, r, -w / 2 + 0.01, w / 2 - 0.01, G6, 0.34, X.map((x) => ({ x, r: 0.46 })), 1.95, 710); for (const x of [-1.2, 0, 1.2]) slimColumn(S, v3(x, 0.02, 0.14), 1.95, 0.1, 715 + x * 3); if (!far) for (const x of [-1.2, 0, 1.2]) b.blob(r.brass, v3(x, 2.68, 0.02), 0.13, 0.13, 0.05, tone(REN_GOLD), 1, 1, 0, 14, 6); upper(w, [-1.5, 0, 1.5], 720); });
    if (!far) { chamber(S, -HX + 0.05, HX - 0.05, 0.04, G6 - 0.1, Q.z1 - 0.34, 1.7, 730, { mat: m.stone, tint: 0xf0dcb0 }); b.within(frame(v3(0, 0.05, Q.z1 - 2.02)), () => { rack(k, 6, 1.9, 3210); quivers(k, 6, 3230); }); } else b.quad(m.wood, v3(-HX + 0.1, 0.03, Q.z1 - 0.7), v3(HX - 0.1, 0.03, Q.z1 - 0.7), v3(HX - 0.1, G6 - 0.1, Q.z1 - 0.7), v3(-HX + 0.1, G6 - 0.1, Q.z1 - 0.7), tone(0x8a6a4c));
    for (const f of ['back', 'right', 'left'] as const) onFace(b, Q, f, 0, (w) => { const xs = f === 'back' ? [-1.5, 0, 1.5] : f === 'right' ? [-0.95, 0.95] : [], B0 = f === 'right' ? [low(0)] : f === 'back' ? xs.map(low) : []; facade(S, w, G6, B0, 740, { mat: 'stone', tint: 0xecd09a }); rustica(S, w, 0, G6 - 0.1, B0, 742); upper(w, xs, 745); });
    for (const s of [-1, 1]) b.within(frame(v3(HX + 0.06, 2.0, s * 1.25), Math.PI / 2), () => cresset(S));
    hipRoof(S, Q, U6 + CORNICE_H + 0.02, 1.7, 750, 0.24);
    // Giebelfeld mit dem goldenen Bogen über der Traufe zur Stadt
    b.within(frame(v3(HX, U6 + CORNICE_H + 0.02, 0), Math.PI / 2), () => { facade(S, 2.1, 1.35, [], 755); for (const e of [-1, 1]) pilaster(S, e * 0.93, 0, 1.35, 0.24, 757 + e); b.within(frame(v3(0, 0, -0.5), Math.PI), () => facade(S, 2.1, 1.35, [], 758)); for (const e of [-1, 1]) b.within(frame(v3(e * 1.05, 0, -0.25), (e * Math.PI) / 2), () => facade(S, 0.5, 1.35, [], 759)); b.slab(m.stone, -1.2, 1.2, 1.35, 1.5, -0.6, 0.14, stone(1), { bev: 0.02, under: true }); for (const s of [-1, 1]) { const P = [v3(-1.15, 1.5, s > 0 ? 0.06 : 0.52), v3(1.15, 1.5, s > 0 ? 0.06 : 0.52), v3(0, 2.2, s > 0 ? 0.06 : 0.52)]; b.within(s > 0 ? new THREE.Matrix4() : frame(v3(0, 0, 0), Math.PI), () => b.tri(m.stone, P[0], P[1], P[2], tone(REN_BLUE), 1.2)); b.beam(m.stone, v3(s * 1.26, 1.52, -0.23), v3(0, 2.28, -0.23), 0.72, 0.11, stone(2 + s), { up: v3(0, 0, 1), bevel: 0.05 }); } b.blob(far ? m.wood : r.brass, v3(0, 2.46, -0.23), 0.17, 0.2, 0.17, tone(REN_GOLD), 1, 1, 0, far ? 6 : 14, far ? 4 : 8); b.within(frame(v3(0, 0.82, 0.04)), () => emblem(k, 6, 1.5)); });
  });
  // Turm: Rustika, Backstein, achteckige Laube mit Kuppel
  const T: Box = { x0: TOWER.x - 1.02, x1: TOWER.x + 1.02, z0: TOWER.z - 1.02, z1: TOWER.z + 0.93 }; for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, T, f, 0, (w) => { facade(S, w, G6, [], 760, { mat: 'stone', tint: 0xecd09a }); rustica(S, w, 0, G6 - 0.1, [], 762); b.within(frame(v3(0, G6, 0)), () => { const H = TOW6 - G6; facade(S, w, H, f === 'back' ? [] : [{ x: 0, y: f === 'front' ? 3.55 : 1.0, w: 0.7, h: 1.25, kind: 'cross', top: 'tri' }], 764); stringCourse(S, w, -0.1, 765, 0.14); stringCourse(S, w, 3.0, 766, 0.12); for (const e of [-1, 1]) pilaster(S, e * (w / 2 - 0.15), 0, H, 0.24, 767 + e); starCornice(S, w, H, 769, { corner: 0.28 }); }); });
  b.within(frame(v3(TOWER.x, TOW6 + CORNICE_H + 0.03, TOWER.z)), () => {
    b.slab(m.stone, -1.3, 1.3, -0.05, 0.04, -1.3, 1.3, stone(9), { bev: 0.02 }); const e = 1.12, C = [v3(-e, 0, e), v3(e, 0, e), v3(e, 0, -e), v3(-e, 0, -e)]; for (let i = 0; i < 4; i++) balustrade(S, C[i], C[(i + 1) % 4], 770 + i, { h: 0.55, ends: [true, false] });
    const q = 0.78; polySlab(b, m.stone, q + 0.1, 0.04, 0.2, (i) => stone(i)); eachSide(b, q, 0.2, (i, w) => { facade(S, w, 1.45, i % 2 ? [] : [{ x: 0, y: 0.2, w: 0.34, h: 0.95, kind: 'arch' }], 775 + i); b.slab(m.stone, w / 2 - 0.06, w / 2 + 0.06, 0, 1.45, -0.05, 0.05, stone(i + 11), { bev: 0.01 }); }); polySlab(b, m.stone, q + 0.16, 1.65, 1.8, (i) => stone(i + 20), { under: true }); b.within(frame(v3(0, 1.84, 0)), () => { dome(S, 0.86, 0.9, 8, 780); b.within(frame(v3(0, 0.9, 0)), () => domeLantern(S, 0.2, 0.45, 785)); });
  });
  // Kugelfang als Blendbogenwand mit Balustrade
  butt(k, (L, i) => { facade(S, L + 0.06, 3.0, [], 790 + i); b.within(frame(v3(0, 0, -0.42), Math.PI), () => { facade(S, L + 0.06, 3.0, [], 795 + i); stringCourse(S, L, 2.8, 796 + i, 0.1, 0.14); }); b.slab(m.stone, -L / 2 - 0.05, L / 2 + 0.05, 0, 0.42, -0.02, 0.1, stone(800 + i), { bev: 0.03 }); b.within(frame(v3(0, 0.42, 0.16)), () => { b.quad(m.plaster, v3(-0.62, 0, -0.14), v3(0.62, 0, -0.14), v3(0.62, 2.2, -0.14), v3(-0.62, 2.2, -0.14), tone(i % 2 ? 0x7fa2d4 : 0xf2dca8), 2); arcade(b, r, -L / 2 + 0.02, L / 2 - 0.02, 2.42, 0.14, [{ x: 0, r: 0.6 }], 1.55, 805 + i); }); b.slab(m.stone, -L / 2, L / 2, 3.0, 3.18, -0.56, 0.24, stone(810 + i), { bev: 0.03, under: true }); balustrade(S, v3(-L / 2, 3.18, -0.18), v3(L / 2, 3.18, -0.18), 815 + i, { h: 0.6, ends: [false, false], gap: 0.36 }); });
  posts(k, (i, end) => { b.slab(m.stone, -0.36, 0.36, 0, 3.85, -0.36, 0.42, stone(820 + i), { bev: 0.04 }); b.slab(m.stone, -0.46, 0.46, 3.85, 4.0, -0.46, 0.52, stone(826 + i), { bev: 0.04, under: true }); b.blob(far ? m.wood : r.brass, v3(0, end ? 4.26 : 4.2, 0.02), end ? 0.26 : 0.2, end ? 0.28 : 0.2, end ? 0.26 : 0.2, tone(REN_GOLD), 1, 1, 0, far ? 6 : 14, far ? 4 : 9); });
  gear(k, 6); b.within(frame(MAST), () => popinjay(k, 8.0, 835));
  // Schützenlinie: Balustrade mit Durchgängen
  for (const [z0, z1] of [[-2.55, -0.95], [0.75, 2.1]]) balustrade(S, v3(0.56, 0, z0), v3(0.56, 0, z1), 840 + z0 * 3, { h: 0.78, ends: [true, true], gap: 0.3 });
}

// ── Abläufe ─────────────────────────────────────────
/** Schwingendes Ziel: wird getroffen, pendelt, kommt fast zur Ruhe. */
const disc = (n: number, seed: number) => ({
  name: 'pendel', at: SWING.clone().setY(SACK_Y - 0.05), ry: 0,
  build: (k: Kits) => { for (const s of [-1, 1]) k.t.tube(k.t.m.rope, [v3(s * 0.22, 0.12, 0), v3(s * 0.2, -0.55, 0)], 0.018, v3(0, 0, 1), shade(ROPE, s), { sides: k.far ? 3 : 6 }); k.b.within(frame(v3(0, -0.95, 0)), () => (n === 2 ? target(k.t, 0.44, seed, [[0.1, 0.15], [-0.4, -0.2]]) : face(k, n, 0.46, seed))); },
  move: (o: THREE.Object3D, t: number) => { const c = t % 11, d = Math.exp(-c / 4) * smoothstep(c, 0, 0.15); o.rotation.x = 0.55 * d * Math.sin(c * 2.05) + 0.02 * Math.sin(t * 1.1); o.rotation.z = 0.03 * Math.sin(t * 2.6) * d; },
});
const work = [
  { at: [-0.15, -0.1] as [number, number], face: -Math.PI / 2, job: 'schießt auf die Scheiben', path: [[1.9, 5.1], [1.9, 3.5], [0.1, 3.1], [-0.15, -0.1]] as Array<[number, number]> },
  { at: [2.25, 3.75] as [number, number], face: 2.0, job: 'biegt Pfeilschäfte über dem Feuer gerade', path: [[1.9, 5.2], [2.25, 3.75]] as Array<[number, number]> },
];
const fire = (n: number, seed: number) => openFire(FIRE.clone().setY(HEARTH_Y[n]), 0.33, 0.9, { light: 7, seed });
const lights = (y: number, r: number) => [v3(0.75, y, -2.75), v3(2.05, y, 2.55)].map((at) => ({ at, r, h: 0.44, light: 4 }));
const flag = (y: number, top: number, color: number, L = 1.2) => ({ at: MAST.clone().setY(y), top, len: L, h: 0.6, dir: -1 as const, color });
const roofFlag = (y: number, color: number) => ({ at: v3(TOWER.x, y, TOWER.z), top: 1.5, len: 1.2, h: 0.55, dir: 1 as const, color });
export const SCHIESSHAUS_STUFEN: Stages = {
  2: { key: 'schiesshaus-2', distance: 66, build: lodge, effects: fire(2, 53), moving: [disc(2, 4100)], fires: lights(TORCH_H, 0.08), flags: [flag(0, 4.5, OCHRE)], work },
  3: { key: 'schiesshaus-3', distance: 70, build: painted, effects: fire(3, 54), moving: [disc(3, 4110)], fires: lights(0.84, 0.13), flags: [flag(0, 5.4, B.BLUE)], work },
  4: { key: 'schiesshaus-4', distance: 74, build: stoa, effects: fire(4, 55), moving: [disc(4, 4120)], fires: lights(1.17, 0.12), flags: [flag(0, 6.2, A.RED, 1.4)], work },
  5: { key: 'schiesshaus-5', distance: 78, build: guild, effects: fire(5, 56), moving: [disc(5, 4130)], fires: [-1, 1].map((s) => ({ at: v3(0.66, 2.07, -0.55 + s * 0.78), r: 0.1, h: 0.4, light: 4 })), flags: [roofFlag(TOW5 + 3.2, 0xb5392f)], work },
  6: { key: 'schiesshaus-6', distance: 84, build: clubhouse, effects: fire(6, 57), moving: [disc(6, 4140)], fires: [-1, 1].map((s) => ({ at: v3(2.85 + s * 1.25, 2.12, 2.33), r: 0.1, h: 0.4, light: 4 })), work },
};
