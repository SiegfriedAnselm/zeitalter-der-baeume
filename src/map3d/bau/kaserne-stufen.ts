// Kaserne, Ausbaustufen 2–6 (k_barracks). Immer dasselbe Bild: hinten das lange Haus der Krieger mit Schilden an der Wand und dem Tor in der Mitte, daneben zwei Türme,
// davor der Kampfring, links Strohmann und schwingender Sack, rechts Waffengestell und Feuer, ringsum die Wehr mit zwei Fahnen am Eingang.
// 2 Langhaus mit Lehmwänden und Rundtürmen (Jericho), 3 Palastwache mit achtförmigen Schilden (Mykene, Knossos), 4 Säulenhalle zwischen Marmortürmen,
// 5 Burg mit Bergfried und Fallgatter, 6 Festung mit Torturm und Rondellen (Castello Sforzesco, Mailand). Meter (Platz 7 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import * as A from './antike';
import { BAND, blockRing } from './antike';
import { axes, crown, paving, stoneWall } from './antikhof';
import * as B from './bronze';
import { daubDots, daubSpiral, daubStripe, daubWall, doorFrame, flatWall, log, OCHRE as EARTH_RED, POLE, ridgeRoll, roundWall, thatch } from './jungstein';
import { ballStack, CARRIAGE, gunBarrel, gunCarriage } from './kanone';
import { hash01 } from './kit';
import { EARTH, shield, stakes, torch, TORCH_H, tuskArch } from './krieger';
import { arms, epochShield, figure, hearth, HEARTH_Y, pike, plinth, quintainPart, quintainPost, sackFrame, sackPart, stoneOf } from './krieger-stufen';
import { arcStones, ringBand, roundPaving } from './kultur';
import { battlement, chamber, coneRoof, corbelRing, cornice, cresset, drum as roundTower, OAK, OAK_DARK, onFace, pyramidRoof, QUOIN, quoins, treeShield, wall, type Box } from './mittelalter';
import { ASHLAR_TONES, balustrade, BLUE as REN_BLUE, CORNICE_H, dome, domeLantern, facade, GOLD as REN_GOLD, hipRoof, PAVE_TONES, pilaster, rustica, slimColumn, star, starCornice, stringCourse, tone, type Bay } from './renaissance';
import { SLATE } from './stahl';
import { eachSide, openFire, polySlab, type Kits, type Stages } from './stufen';
import { frame, pick, pol, range, shade, soft, TAU, v3, type V } from './teile';
import { dressYard, OCHRE, paint, ROPE, skull, yard } from './urzeit';

const { lerp, smoothstep } = THREE.MathUtils;

const R = 6.92, RING = v3(0, 0, 3.0), RR = 1.72, FIRE = v3(3.75, 0, 3.0), SACK = v3(-4.2, 0, 0.75), RACK = v3(4.3, 0, 0.6), MAN = v3(-3.75, 0, 2.6);
/** Mitte und halbe Breite der beiden Türme, Pfeiler der Fahnen, Lauf der Wehr dazwischen. */
const TW = { x: 4.55, z: -1.95, h: 1.0 }, GATE = 0.95, PIER = (s: number) => pol(s * GATE, 6.3, 0);
const COURSE = (s: number): V[] => [v3(s * 5.3, 0, -1.7), v3(s * 6.2, 0, 0.1), v3(s * 6.1, 0, 2.0), PIER(s)];
const rim = (a: number) => 6.72 + 0.1 * Math.sin(a * 3 + 1) + (soft(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 211) - 0.5) * 0.5;

const ground = ({ t }: Kits) => {
  yard(t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xecd6a8), 0.6 * Math.exp(-Math.pow(x / 0.75, 2)) * smoothstep(z, -0.8, 0.4) + 0.35 * (1 - smoothstep(Math.hypot(x - RING.x, z - RING.z), 1.6, 3.2))); });
  dressYard(t, R, rim, 60, 90, (x, z) => Math.hypot(x, z) > 6.4 && (Math.abs(x) > 1.6 || z < 0));
};
/** Sand im Kampfring. */
const sand = ({ t, b, far }: Kits, r: number) => b.within(frame(RING), () => b.grid(t.m.soil, range(0, TAU, far ? 16 : 48), range(0.001, 1, far ? 2 : 10), (a, k) => { const x = Math.sin(a) * r * k, z = Math.cos(a) * r * k, w = soft(x * 4 + 9, z * 4 + 9, 217); return { p: v3(x, 0.05, z), uv: [x * 1.4, z * 1.4], c: new THREE.Color(0xf3dfb4).lerp(new THREE.Color(0xd9b985), w * 0.7) }; }, { closed: true, flip: true }));
/** Gepflasterter Hof der Stufen 4–6 bis an die Wehr, der Kampfring bleibt frei. */
function court(k: Kits, n: number) {
  const { mat } = stoneOf(k, n), tones = [A.PAVING, QUOIN, PAVE_TONES][n - 4], a = k.far ? 1 : 0;
  k.b.grid(mat, range(0, TAU, a ? 14 : 40), [0.001, 3, 5.85], (q, e) => ({ p: pol(q, e, 0.036), uv: [(Math.sin(q) * e) / 1.6, (Math.cos(q) * e) / 1.6], c: shade(tones[1], 3, 0.02), s: 0.86 }), { closed: true, flip: true });
  if (!a) paving(k.b, { ...k.a.m, marble: mat }, -5.7, 5.7, -1.5, 5.6, n === 5 ? 0.78 : 0.95, 0.058, 900 + n, (x, z) => Math.hypot(x, z) < 5.3 && Math.hypot(x - RING.x, z - RING.z) > 2.2);
  arcStones(k.b, mat, { r0: 5.68, r1: 6.1, y0: -0.05, y1: 0.085, a0: -0.86, a1: 0.86 }, 0.7, (i) => pick(tones, i), 930 + n, { outer: true, inner: true, bev: 0.02 });
}
/** Halber Öffnungswinkel des Rings vorn und hinten. */
const GAP = 0.34;
const halves = (fn: (a0: number, a1: number, s: number) => void) => { for (const s of [0, 1]) fn(s * Math.PI + GAP, (s + 1) * Math.PI - GAP, s); };
/** Führt `fn` für jedes Stück der Wehr aus; Ursprung = Mitte am Boden, +Z nach außen, `len` = Länge. */
function rampart(k: Kits, fn: (len: number, i: number, s: number) => void) {
  for (const s of [-1, 1]) { const w = COURSE(s); for (let i = 0; i < 3; i++) { const p = w[i], q = w[i + 1], d = q.clone().sub(p), n = v3(d.z * s, 0, -d.x * s); k.b.within(frame(p.clone().lerp(q, 0.5), Math.atan2(n.x, n.z)), () => fn(d.length(), i, s)); } }
}
/** Zwei Seiten eines Mauerstücks der Dicke `T`. */
const both = (k: Kits, T: number, fn: (side: number) => void) => { for (const f of [0, 1]) k.b.within(frame(v3(0, 0, (f ? -1 : 1) * (T / 2)), f * Math.PI), () => fn(f)); };
/** Gerät im Hof, auf jeder Stufe an derselben Stelle. */
function gear(k: Kits, n: number) {
  if (n < 5) k.b.within(frame(SACK, 0.62), () => sackFrame(k, n, 2000 + n)); else k.b.within(frame(SACK.clone().add(v3(-0.1, 0, 0)), 0.7), () => figure(k, n, 2000 + n, 1));
  k.b.within(frame(MAN, 0.95), () => figure(k, n, 2040 + n * 7, n > 4 ? 0 : 1));
  if (n < 5) k.b.within(frame(RING.clone().add(v3(0, 0.03, -0.35)), 0.1), () => figure(k, n, 1750 + n, 0)); else k.b.within(frame(RING.clone().add(v3(0, 0.03, -0.1))), () => quintainPost(k, n, 1750 + n));
  k.b.within(frame(RACK, -0.62), () => arms(k, n, 0.95, 2100 + n * 40)); hearth(k, n, FIRE, 0.46, 2150 + n);
}

// ── Stufe 2: Langhaus mit Lehmwänden ────────────────
const LH = { x: 3.45, z0: -5.05, z1: -1.15, p: 0.24, eave: 2.12, top: 4.95, over: 0.5 };
function longhouse(k: Kits) {
  const { t, x, b, far } = k, { x: X, z0, z1, p: P, eave, top } = LH, m = x.m, zc = (z0 + z1) / 2, hz = (z1 - z0) / 2 + LH.over;
  ground(k); sand(k, RR * 1.02);
  // Sockel aus Feldsteinen
  for (const [p, q] of [[v3(-X - 0.2, 0, z1 + 0.35), v3(X + 0.2, 0, z1 + 0.35)], [v3(X + 0.2, 0, z0 - 0.1), v3(-X - 0.2, 0, z0 - 0.1)]]) { const L = p.distanceTo(q), n = Math.round(L / (far ? 0.95 : 0.48)); for (let i = 0; i < n; i++) { const s = p.clone().lerp(q, (i + 0.5) / n); if (Math.abs(s.x) < 0.9 && s.z > -2) continue; t.pebble(s.setY(0.1), (L / n) * 0.6, 0.18, 0.2, 300 + i + L); } }
  b.quad(m.daub, v3(-X - 0.2, P, z1 + 0.3), v3(X + 0.2, P, z1 + 0.3), v3(X + 0.2, P, z0), v3(-X - 0.2, P, z0), new THREE.Color(0xe6c294), 1);
  b.blob(m.stone, v3(0, 0.09, z1 + 0.62), 0.95, 0.11, 0.3, shade(0xd4b88c, 1), 310, 0.6, 0.03, 18, 6);
  const under = (z: number) => lerp(top, eave, Math.abs(z - zc) / hz) - 0.14, front = flatWall(v3(-X, P, z1), v3(X, P, z1)), back = flatWall(v3(X, P, z0), v3(-X, P, z0));
  const door = { s: X, y: 0.02, w: 1.4, h: 1.95, door: true }, win = (s: number, y = 0.95, w = 0.5) => ({ s, y, w, h: 0.5 }), wallTop = under(z1) - P;
  daubWall(x, front, { s0: 0, s1: X * 2, top: wallTop, seed: 320, tint: 0xfbe2b4, holes: [door], posts: 1.15, dado: [0.4, EARTH_RED], cell: 0.42 });
  daubWall(x, back, { s0: 0, s1: X * 2, top: wallTop, seed: 330, tint: 0xf6d6a2, holes: [win(1.6), win(X), win(X * 2 - 1.6)], posts: 1.6, cell: 0.5, dado: [0.4, EARTH_RED] });
  for (const s of [-1, 1]) { const at = s > 0 ? flatWall(v3(X, P, z1), v3(X, P, z0)) : flatWall(v3(-X, P, z0), v3(-X, P, z1)); daubWall(x, at, { s0: 0, s1: z1 - z0, top: (q) => under(s > 0 ? z1 - q : z0 + q) - P, seed: 340 + s, tint: 0xf9dcaa, posts: 1.3, dado: [0.4, EARTH_RED], cell: 0.4, holes: [win((z1 - z0) / 2, 2.6, 0.45)] }); if (!far) daubStripe(x, at, 0.4, z1 - z0 - 0.4, 2.05, 0.07, 0x9c4a2c, () => false, 0.09, 0.34); }
  doorFrame(x, front, door, 350, 0.13);
  for (let i = 0; i < 6; i++) b.block(m.wood, -0.585 + i * 0.234, P + 0.99, z1 - 0.1, 0.226, 1.94, 0.08, shade(0xdab583, 352 + i, 0.12), 'y', 0.12);
  for (const y of [0.45, 1.55]) b.block(m.wood, 0, P + y, z1 - 0.03, 1.32, 0.15, 0.07, shade(0xc49a6a, y * 9), 'x', 0.15);
  // Bemalte Schilde an der Wand, dazwischen Punkte
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) b.within(frame(v3(s * (1.55 + i * 1.12), P + 1.1, z1 + 0.13), 0, -0.05), () => shield(t, 0.5, [0, 3, 1, 5][(s > 0 ? 2 : 0) + i], 1570 + i * 3 + s));
  // Dach aus Stroh, der First läuft quer; die Enden steigen leicht an
  const Xr = X + 0.42, L = Xr * 2, rise = (px: number) => 0.3 * Math.pow(Math.abs(px) / Xr, 3);
  for (const s of [1, -1]) thatch(x, (u, q) => { const px = s > 0 ? -Xr + u : Xr - u; return v3(px, lerp(eave, top + rise(px), q) - 0.14 * Math.sin(q * Math.PI), zc + s * hz * (1 - q)); }, { S: L, closed: false, courses: 8, run: 3.9, thick: 0.24, seed: 360 + s, density: 0.13, cell: 0.42 });
  ridgeRoll(x, (q) => { const px = lerp(-Xr - 0.05, Xr + 0.05, q); return v3(px, top + 0.12 + rise(px), zc); }, v3(0, 0, 1), 0.24, far ? 4 : 7, 370);
  // Gekreuzte Spieße auf dem First wie am ersten Haus
  for (const px of far ? [-2, 2] : [-2.4, -1.2, 0, 1.2, 2.4]) for (const s of [-1, 1]) t.log(v3(px + s * 0.05, top - 0.25, zc + s * 0.62), v3(px + s * 0.05, top + 0.98, zc - s * 0.62), 0.06, 0.045, { mat: s > 0 ? t.m.wood : t.m.bark, tint: shade(POLE, 380 + px * 3 + s), seed: 380 + px * 3 + s, seg: 9, rings: 4, point: 0.24 });
  // Vordach über dem Tor mit bemalter Stirn, davor der Bogen aus Stoßzähnen
  const Pz = z1 + 1.0, Py = 2.62, W = 1.45, d = Pz + 0.3 - (z1 - 1.0);
  for (const s of [-1, 1]) {
    t.log(v3(s * 1.08, -0.04, Pz), v3(s * 1.08, Py, Pz), 0.16, 0.13, { mat: t.m.wood, tint: shade(0xe6b67c, 390 + s), seed: 390 + s, seg: 16, rings: 12, bend: 0.01, ground: true, stops: far ? [] : [0.7, 0.71, 0.9, 0.91, 1.5, 1.51, 1.7, 1.71], paint: (y) => ((y > 0.705 && y < 0.905) || (y > 1.505 && y < 1.705) ? new THREE.Color(OCHRE) : y > 0.9 && y < 1.51 ? new THREE.Color(0xf6ead0) : null) });
    thatch(x, (u, q) => v3(s * W * (1 - q), lerp(Py - 0.02, Py + 1.12, q) - 0.05 * Math.sin(q * Math.PI), s > 0 ? Pz + 0.3 - u : z1 - 1.0 + u), { S: d, closed: false, courses: 4, run: 1.85, thick: 0.15, seed: 394 + s, density: 0.5, cell: 0.26 });
  }
  log(x, v3(-W + 0.1, Py + 0.02, Pz), v3(W - 0.1, Py + 0.02, Pz), 0.11, 0.1, POLE, 396, 0.01, 'both'); ridgeRoll(x, (q) => v3(0, Py + 1.2, lerp(z1 - 0.7, Pz + 0.36, q)), v3(1, 0, 0), 0.15, 2, 398);
  b.tri(m.daub, v3(-1.12, Py + 0.08, Pz + 0.05), v3(1.12, Py + 0.08, Pz + 0.05), v3(0, Py + 0.96, Pz + 0.05), new THREE.Color(EARTH_RED), 1.3);
  b.within(frame(v3(0, Py + 0.4, Pz + 0.2), 0, 0.1), () => skull(t, 1.25)); b.within(frame(v3(0, 0, Pz + 0.42)), () => tuskArch(t, 1.3, 2.9, 0.2, 1970));
  // Rundtürme aus Feldstein und Lehm mit Wehrgang unter Kegeldach
  for (const s of [-1, 1]) {
    const c = v3(s * TW.x, 0, TW.z), r = 1.0, at = roundWall(c, r), H = 3.7, S = TAU * r;
    daubWall(x, at, { s0: 0, s1: S, closed: true, top: H, seed: 400 + s, tint: 0xf9deae, posts: 0, dado: [1.0, 0xc9a77c], cell: 0.3, holes: [win(0.001 + S * 0.0 + 0.35, 2.25, 0.4), win(S * (s > 0 ? 0.28 : 0.72), 2.25, 0.4)] });
    daubStripe(x, at, 0, S, 1.72, 0.09, EARTH_RED, () => false, 0.12, 0.42); daubStripe(x, at, 0, S, 3.25, 0.1, 0x9c4a2c); if (!far) daubDots(x, at, 0, S, 3.05, 0.045, 0.26, 0x7a4a2e);
    for (let i = 0; i < (far ? 8 : 16); i++) b.within(frame(pol((i / (far ? 8 : 16)) * TAU, r + 0.05, 0.12).add(c), (i / (far ? 8 : 16)) * TAU), () => t.pebble(v3(0, 0, 0), far ? 0.44 : 0.24, 0.17, 0.13, 420 + i));
    b.within(frame(c.clone().setY(H)), () => {
      b.lathe(m.wood, [[0.4, -0.16], [r + 0.26, -0.12], [r + 0.28, 0.02], [0.001, 0.04]], far ? 10 : 26, (a) => shade(0xcfa06c, Math.floor(a * 4), 0.1));
      const N = far ? 6 : 8; for (let i = 0; i < N; i++) t.log(pol((i / N) * TAU, r + 0.12, 0), pol((i / N) * TAU, r + 0.08, 1.5), 0.06, 0.052, { mat: t.m.wood, tint: shade(POLE, 430 + i), seed: 430 + i, seg: 9 });
      // Brüstung aus Flechtwerk, außen verputzt
      b.lathe(m.daub, [[r + 0.18, 0.02], [r + 0.2, 0.62], [r + 0.12, 0.66], [r + 0.08, 0.02]], far ? 10 : 26, (a, i) => (i === 1 || i === 2 ? new THREE.Color(EARTH_RED) : shade(0xf3d09a, Math.floor(a * 3), 0.05)));
      thatch(x, (u, q) => pol(u / (r + 0.62), (r + 0.62) * (1 - q) + 0.02, lerp(1.32, 3.0, Math.pow(Math.max(0, q), 0.92))), { S: TAU * (r + 0.62), closed: true, courses: 5, run: 2.3, thick: 0.18, seed: 440 + s, density: 0.16, cell: 0.3 });
      b.blob(m.straw, v3(0, 3.08, 0), 0.2, 0.22, 0.2, shade(0xf0c878, 1), 1, 1, 0.05, 10, 7); t.log(v3(0, 2.9, 0), v3(0, 3.62, 0), 0.05, 0.03, { mat: t.m.wood, tint: shade(POLE, 3), seed: 445, seg: 8, point: 0.2 });
    });
  }
  // Doppelte Pfahlwehr zwischen Turm und Eingang, hinten der alte Zaun
  for (const s of [-1, 1]) { const w = COURSE(s), at = (q: number) => { const e = Math.min(2.999, q * 3), i = Math.floor(e); return w[i].clone().lerp(w[i + 1], e - i); }; stakes(t, at, (q) => at(q).setY(0).normalize().negate(), far ? 20 : 28, (q) => 2.35 + 0.25 * Math.sin(q * 9), 0.15, 1800 + s * 50); }
  const ang = (q: number) => lerp(2.02, TAU - 2.02, q); stakes(t, (q) => pol(ang(q), 6.55, 0), (q) => pol(ang(q), -1, 0), far ? 28 : 36, () => 1.9, 0.18, 1850);
  for (const s of [-1, 1]) { const p = PIER(s); t.log(p.clone().setY(-0.05), p.clone().setY(3.3), 0.19, 0.15, { mat: t.m.wood, tint: shade(0xe6b67c, 1900 + s), seed: 1900 + s, seg: 16, rings: 14, ground: true, stops: far ? [] : [0.8, 0.81, 1.1, 1.11, 1.4, 1.41], paint: (y) => (y > 0.805 && y < 1.105 ? new THREE.Color(OCHRE) : y > 1.105 && y < 1.405 ? new THREE.Color(0xf6ead0) : null) }); b.within(frame(p.clone().setY(2.75).add(v3(0, 0, 0.22)), 0, 0.1), () => skull(t, 1.1)); }
  // Kampfring: Feldsteine, bemalte Pfosten, doppeltes Seil
  halves((a0, a1, s) => { const N = 5; for (let i = 0; i < N; i++) { const a = lerp(a0, a1, i / (N - 1)), p = pol(a, RR, 0).add(RING); t.log(p.clone().setY(-0.04), p.clone().setY(0.98), 0.085, 0.075, { mat: t.m.wood, tint: shade(POLE, 1700 + i + s * 9), seed: 1700 + i + s * 9, seg: 11, rings: 5, ground: true, stops: far ? [] : [0.7, 0.71, 0.84, 0.85], paint: (y) => (y > 0.845 ? new THREE.Color(i % 2 ? OCHRE : 0xf6ead0) : y > 0.705 ? new THREE.Color(i % 2 ? 0xf6ead0 : OCHRE) : null) }); if (i < N - 1) { const q = pol(lerp(a0, a1, (i + 1) / (N - 1)), RR, 0).add(RING); for (const y of [0.42, 0.72]) t.tube(t.m.rope, range(0, 1, far ? 2 : 8).map((e) => p.clone().lerp(q, e).setY(y - 0.09 * Math.sin(e * Math.PI))), far ? 0.03 : 0.022, v3(0, 1, 0), shade(ROPE, i, 0.08), { sides: far ? 3 : 6 }); } } for (let i = 0; i < (far ? 4 : 12); i++) { const a = lerp(a0, a1, (i + 0.5) / (far ? 4 : 12)), e = 0.12 + hash01(i + s * 40) * 0.05; b.within(frame(pol(a, RR + 0.02, 0.05).add(RING), a), () => t.pebble(v3(0, 0, 0), e * (far ? 3 : 1.5), e * 0.8, e, 1720 + i + s * 30)); } });
  gear(k, 2); for (const s of [-1, 1]) torch(t, v3(s * 1.95, 0, 0.25), 1960 + s * 5);
  // Kriegsmalerei über den Schilden
  for (const [s, mot, col] of [[-1, 'hunter', EARTH], [1, 'aurochs', OCHRE]] as const) paint(t, mot, 0.8, (px, y) => v3(s * 2.12 + px, 1.0 + y + 2.05, zc + hz * (1 - (3.05 + y - eave) / (top - eave)) + 0.2), () => v3(0, 0.6, 0.8), col);
  daubSpiral(x, back, X, 1.75, 0.22, 0x9c4a2c, { dir: 1 });
}

// ── Stufe 3: Palastwache ────────────────────────────
const PAL: B.Body = { x0: -3.6, x1: 3.6, z0: -5.35, z1: -1.3, top: 3.55 }, UP: B.Body = { x0: -2.25, x1: 2.25, z0: -5.15, z1: -2.75, top: 6.0 }, PP = 0.42, TOW3 = 6.95;
function palace(k: Kits) {
  const { a, b, far } = k, m = a.bronze, h = (px: number, y = 1.0, w = 0.75, hh = 0.95): B.Hole => ({ x: px, y, w, h: hh });
  ground(k); sand(k, RR + 0.02);
  for (const s of ['front', 'back', 'left', 'right'] as const) B.onSide(b, { ...PAL, x0: PAL.x0 - 0.12, x1: PAL.x1 + 0.12, z0: PAL.z0 - 0.12, z1: PAL.z1 + 1.55, top: PP }, s, (w) => { const n = Math.round(w / (far ? 1.9 : 0.85)); for (let i = 0; i < n; i++) b.block(m.stone, -w / 2 + ((i + 0.5) * w) / n, PP / 2, -0.15, w / n - 0.012, PP, 0.32, pick(B.STONE_TONES, i * 5 + w * 9), 'x', 0.1); }, 0);
  b.quad(m.stone, v3(PAL.x0, PP - 0.004, PAL.z1 + 1.4), v3(PAL.x1, PP - 0.004, PAL.z1 + 1.4), v3(PAL.x1, PP - 0.004, PAL.z1 - 0.9), v3(PAL.x0, PP - 0.004, PAL.z1 - 0.9), shade(0xe0c396, 3), 1.2);
  b.within(frame(v3(0, 0, PAL.z1 + 1.55)), () => B.steps(b, m, 2.6, PP, 2, 700, 0.3));
  B.wing(b, m, PAL, PP, 0.34, 710, { front: { doors: [{ x: 0, y: 0.02, w: 1.45, h: 2.15, open: 0 }] }, back: { windows: [h(-2.4), h(0), h(2.4)] } });
  B.wing(b, m, UP, PAL.top, 0.3, 730, { front: { windows: [h(-1.5, 0.55), h(0, 0.55), h(1.5, 0.55)], plain: true }, left: { windows: [h(0, 0.55)], plain: true }, right: { windows: [h(0, 0.55)], plain: true }, back: { windows: [h(-1.2, 0.55), h(1.2, 0.55)], plain: true } }, B.OCHRE, B.BLUE);
  B.onSide(b, UP, 'front', (w) => b.within(frame(v3(0, UP.top - PAL.top - 0.42, 0.02)), () => B.entablature(b, m, w, 733, false)), PAL.top);
  for (const s of [-1, 1]) { B.horns(b, m, v3(s * 1.75, UP.top + 0.34, UP.z1 - 0.1), 0.72); B.horns(b, m, v3(s * 2.75, PAL.top + 0.38, PAL.z1 - 0.1), 0.62); }
  B.horns(b, m, v3(0, UP.top + 0.34, UP.z1 - 0.1), 1.0); B.doubleAxe(b, m, v3(0, UP.top + 0.4, UP.z1 - 0.25), 0.7, 0.8);
  // Vorhalle mit vier roten Säulen, dahinter große Schilde aus Rinderhaut an der Wand
  const eave = 2.95, z = PAL.z1 + 1.12, X = 2.75; for (const [i, px] of [-X, -1.0, 1.0, X].entries()) B.column(b, m, px, z, PP, eave, 0.95, 740 + i);
  b.block(m.wood, 0, eave + 0.09, z, X * 2 + 0.8, 0.19, 0.34, shade(B.WOOD, 3), 'x', 0.06); b.within(frame(v3(0, eave + 0.18, z + 0.18)), () => B.entablature(b, m, X * 2 + 0.94, 9));
  const roof: B.Body = { x0: -X - 0.45, x1: X + 0.45, z0: PAL.z1, z1: z + 0.18, top: eave + 1.0 };
  for (const s of ['left', 'right'] as const) B.onSide(b, roof, s, (w) => b.block(m.plaster, 0, 0.5, -0.06, w, 0.94, 0.12, new THREE.Color(B.PLASTER), 'x', 0.03), eave + 0.12);
  b.quad(m.wood, v3(roof.x0, eave + 0.2, roof.z0), v3(roof.x1, eave + 0.2, roof.z0), v3(roof.x1, eave + 0.2, roof.z1), v3(roof.x0, eave + 0.2, roof.z1), new THREE.Color(0xd9b57c), 0.9); B.clayRoof(b, m, roof, roof.top + 0.05, 12); B.horns(b, m, v3(0, roof.top + 0.05, z + 0.08), 0.9);
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) b.within(frame(v3(s * (1.42 + i * 1.22), PP + 1.48, PAL.z1 + 0.05)), () => epochShield(k, 3, 0.62, i + (s > 0 ? 1 : 0), 750 + i * 3 + s));
  for (const s of [-1, 1]) B.brazier(b, m, v3(s * 2.0, PP, PAL.z1 + 1.12));
  for (const s of [-1, 1]) B.courtWall(b, m, (q) => v3(s * lerp(3.4, 4.7, q), 0, -3.05), 1.3, 3.2, 758 + s, 0.4);
  // Türme: Sockel aus großen Blöcken, roter und blauer Streifen, Hörner auf der Krone
  for (const s of [-1, 1]) {
    const q: B.Body = { x0: s * TW.x - TW.h, x1: s * TW.x + TW.h, z0: TW.z - TW.h, z1: TW.z + TW.h, top: TOW3 }, w = h(0, 3.9, 0.7, 0.9);
    for (const f of ['front', 'back', 'left', 'right'] as const) B.onSide(b, q, f, (W) => { for (let j = 0; j < (far ? 1 : 4); j++) { const H = far ? 1.6 : 0.4, n = far ? 1 : 3 + (j % 2); for (let i = 0; i < n; i++) b.block(m.stone, -W / 2 + ((i + 0.5) * W) / n, j * 0.4 + H / 2, 0.02, W / n - 0.012, H - 0.012, 0.22, pick(B.STONE_TONES, 760 + i * 7 + j * 3 + s), 'x', 0.12); } }, 0);
    B.wing(b, m, q, 1.6, 0.34, 770 + s, { front: { windows: [{ ...w, y: 2.3 }], plain: true }, left: { windows: s < 0 ? [{ ...w, y: 2.3 }] : [], plain: true }, right: { windows: s > 0 ? [{ ...w, y: 2.3 }] : [], plain: true }, back: { plain: true } });
    for (const f of ['front', s > 0 ? 'right' : 'left'] as const) B.onSide(b, q, f, (W) => { B.stripe(b, m, W, 0.12, 0.2, B.RED); B.stripe(b, m, W, 3.42, 0.16, B.BLUE); }, 1.6);
    b.within(frame(v3(s * TW.x, 2.75, q.z1 + 0.05)), () => epochShield(k, 3, 0.6, 1, 780 + s));
    for (const [px, pz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) B.horns(b, m, v3(s * TW.x + px * 0.68, TOW3 + 0.38, TW.z + pz * 0.86), 0.55);
  }
  // Hofmauer mit rotem Fuß, bemalte Pfeiler am Eingang
  for (const s of [-1, 1]) { const w = COURSE(s); for (let i = 0; i < 3; i++) { const L = w[i].distanceTo(w[i + 1]); B.courtWall(b, m, (q) => w[i].clone().lerp(w[i + 1], q), L, 2.35, 790 + i + s * 5, 0.42); } for (const i of [1, 2]) b.block(m.stone, w[i].x, 1.24, w[i].z, 0.62, 2.48, 0.62, shade(B.LIMESTONE, i + s, 0.04), 'y', 0.05); const p = PIER(s); b.block(m.stone, p.x, 0.25, p.z, 1.0, 0.5, 1.0, shade(B.LIMESTONE, s), 'x', 0.08); b.block(m.plaster, p.x, 1.7, p.z, 0.76, 2.4, 0.76, new THREE.Color(B.RED), 'y', 0.03); b.block(m.plaster, p.x, 2.2, p.z, 0.79, 0.34, 0.79, new THREE.Color(B.CREAM), 'x', 0.03); b.block(m.stone, p.x, 2.98, p.z, 1.02, 0.18, 1.02, shade(B.LIMESTONE, 4 + s), 'x', 0.12); B.horns(b, m, v3(p.x, 3.06, p.z + 0.3), 0.7); }
  // Kampfring aus rot und blau bemalten Blöcken
  b.within(frame(RING), () => { halves((a0, a1, s) => arcStones(b, m.stone, { r0: RR - 0.02, r1: RR + 0.24, y0: 0, y1: 0.34, a0, a1 }, 0.5, (i) => (far ? new THREE.Color(B.RED) : new THREE.Color([B.RED, B.CREAM, B.BLUE, B.CREAM][i % 4])), 800 + s * 40, { outer: true, inner: true })); for (const s of [-1, 1]) for (const e of [0, Math.PI]) { const p = pol(e + s * GAP, RR + 0.11, 0); b.block(m.stone, p.x, 0.32, p.z, 0.36, 0.64, 0.36, shade(B.LIMESTONE, e + s), 'y', 0.08); B.horns(b, m, v3(p.x, 0.62, p.z), 0.4); } });
  gear(k, 3); B.jar(b, m, v3(-3.2, PP, PAL.z1 + 0.55), 0.8, 805); B.jar(b, m, v3(3.2, PP, PAL.z1 + 0.55), 0.8, 806);
}

// ── Stufe 4: Säulenhalle zwischen Marmortürmen ──────
const ST = { hx: 3.5, z0: -5.35, z1: -0.35, wall: -1.95, p: 0.54, H: 3.7, k: 0.8 }, TOW4 = 7.25;
function stoa(k: Kits) {
  const { a, b, far } = k, m = a.m, { hx, z0, z1, p: P, H } = ST, zc = (z0 + z1) / 2, hz = (z1 - z0) / 2;
  ground(k); court(k, 4); sand(k, RR + 0.02);
  for (let i = 0; i < 2; i++) b.within(frame(v3(0, 0, zc + 0.12)), () => blockRing(b, m.marble, hx + 0.3 - i * 0.22, hz + 0.42 - i * 0.26, 0.6, (i * P) / 2, ((i + 1) * P) / 2, 0.95, 40 + i * 9, A.marble));
  b.quad(m.marble, v3(-hx, P - 0.045, z1 + 0.1), v3(hx, P - 0.045, z1 + 0.1), v3(hx, P - 0.045, ST.wall - 0.3), v3(-hx, P - 0.045, ST.wall - 0.3), new THREE.Color(0xd8c8a8), 1.6); if (!far) paving(b, m, -hx, hx, ST.wall, z1 + 0.05, 0.7, P + 0.016, 50);
  const win = (px: number) => ({ x: px, y: 1.45, w: 0.66, h: 1.05 });
  b.within(frame(v3(0, P, ST.wall)), () => stoneWall(a, hx * 2, H, [{ x: 0, y: 0.02, w: 1.5, h: 2.6, door: true }], 61)); b.within(frame(v3(0, P, z0), Math.PI), () => stoneWall(a, hx * 2, H, [win(-2.2), win(0), win(2.2)], 63));
  for (const s of [-1, 1]) b.within(frame(v3(s * hx, P, (z0 + ST.wall) / 2), (s * Math.PI) / 2), () => stoneWall(a, ST.wall - z0, H, [], 65 + s));
  const cx = axes(hx - 0.2, 6); for (const [i, px] of cx.entries()) A.column(b, m, px, z1 - 0.28, P, H, 0.3, 80 + i);
  // Dach mit dem First quer, davor am Gebälk goldene Schilde
  b.within(frame(v3(0, 0, zc), Math.PI / 2), () => crown(b, m, { x: 0, z: 0, hx: hz, hz: hx, y: P + H, k: ST.k, axesX: axes(hz - 0.12, 7), axesZ: axes(hx - 0.12, 9), sparse: ['right'], slope: 0.4, seed: 95, tile: 0.55 }));
  for (let i = 0; i < 5; i++) b.within(frame(v3((cx[i] + cx[i + 1]) / 2, P + 1.75, ST.wall + 0.06)), () => { if (i !== 2) epochShield(k, 4, 0.5, i, 100 + i); });
  if (!far) for (let i = 0; i < 5; i++) A.garland(b, m, v3(cx[i], P + H - 0.3, z1 - 0.02), v3(cx[i + 1], P + H - 0.3, z1 - 0.02), 0.24, v3(0, 0, 1), 120 + i);
  for (const s of [-1, 1]) A.lampStand(b, m, v3(s * 2.05, 0, z1 + 0.85), 1.2);
  // Türme aus Marmorquadern mit Kranz, Schießfenstern und Ziegeldach
  for (const s of [-1, 1]) {
    const c = v3(s * TW.x, 0, TW.z), h = TW.h; b.within(frame(c), () => {
      blockRing(b, m.marble, h + 0.14, h + 0.14, 0.5, 0, 0.5, 0.8, 140 + s, A.marble);
      for (let f = 0; f < 4; f++) b.within(frame(v3(0, 0, 0), (f * Math.PI) / 2), () => b.within(frame(v3(0, 0.5, h)), () => {
        const seen = f === 0 || f === (s > 0 ? 1 : 3); stoneWall(a, h * 2, TOW4 - 0.5, seen ? [{ x: 0, y: 3.0, w: 0.42, h: 0.95 }, { x: 0, y: 4.95, w: 0.85, h: 1.1 }] : [{ x: 0, y: 4.95, w: 0.85, h: 1.1 }], 150 + f);
        for (const y of [2.35, 4.35]) b.slab(m.marble, -h - 0.07, h + 0.07, y, y + 0.16, -0.05, 0.08, A.marble(160 + f + y), { bev: 0.02, under: true });
        for (const e of [-1, 1]) b.slab(m.marble, e * (h - 0.13) - 0.13, e * (h - 0.13) + 0.13, 0, TOW4 - 0.5, -0.02, 0.055, A.marble(165 + f + e), { bev: 0.012 });
        if (f === 0) b.within(frame(v3(0, 1.45, 0.06)), () => epochShield(k, 4, 0.6, 2, 168 + s));
      }));
      blockRing(b, m.marble, h + 0.22, h + 0.22, 0.6, TOW4, TOW4 + 0.2, 0.9, 170 + s, A.marble); for (let f = 0; f < 4; f++) b.within(frame(v3(0, 0, 0), (f * Math.PI) / 2), () => b.band(m.paint, v3(-h, TOW4 - 0.34, h + 0.062), v3(h, TOW4 - 0.34, h + 0.062), v3(h, TOW4 - 0.06, h + 0.062), v3(-h, TOW4 - 0.06, h + 0.062), BAND.meander, 7));
      b.within(frame(v3(0, TOW4 + 0.2, 0)), () => { pyramidRoof(k.M, h + 0.34, 1.15, 180 + s, { w: 0.3, e: 0.34 }); b.lathe(m.gold, [[0.12, 1.1], [0.14, 1.2], [0.06, 1.28], [0.14, 1.42], [0.1, 1.56], [0.001, 1.68]], far ? 7 : 16, () => new THREE.Color(A.GOLD)); });
    });
  }
  // Quadermauer mit Deckplatten, Pfeiler mit Schild
  rampart(k, (L, i, s) => { both(k, 0.46, () => stoneWall(a, L, 2.5, [], 190 + i + s * 5)); b.slab(m.marble, -L / 2 - 0.1, L / 2 + 0.1, 2.5, 2.66, -0.34, 0.34, A.marble(200 + i), { bev: 0.03, under: true }); });
  for (const s of [-1, 1]) { const w = COURSE(s); for (const i of [1, 2]) b.within(frame(w[i], s * 1.4), () => { b.slab(m.marble, -0.36, 0.36, 0, 2.78, -0.36, 0.36, A.marble(204 + i), { bev: 0.03 }); b.slab(m.marble, -0.44, 0.44, 2.78, 2.92, -0.44, 0.44, A.marble(206 + i), { bev: 0.03, under: true }); }); b.within(frame(PIER(s), s * 0.5), () => { plinth(k, 4, 1.15, 0.7, 210 + s); b.slab(m.marble, -0.42, 0.42, 0.7, 3.1, -0.42, 0.42, A.marble(212 + s), { bev: 0.03 }); b.slab(m.marble, -0.54, 0.54, 3.1, 3.3, -0.54, 0.54, A.marble(214 + s), { bev: 0.03, under: true }); b.within(frame(v3(0, 2.1, 0.43)), () => epochShield(k, 4, 0.44, s > 0 ? 0 : 1, 216 + s)); }); }
  // Zwei Hopliten aus Bronze bewachen die Treppe
  for (const s of [-1, 1]) b.within(frame(v3(s * 2.95, 0, 0.55), s * 0.1), () => { plinth(k, 4, 0.85, 0.75, 220 + s); b.within(frame(v3(0, 0.75, 0)), () => { A.figure(b, new THREE.Matrix4(), 1.75, 7 + s, { skin: new THREE.Color(0xd09050), robe: new THREE.Color(0xf0c070), cloak: new THREE.Color(0xe0a860), hair: new THREE.Color(0x8a5a34), skinMat: far ? m.wood : m.bronze, robeMat: far ? m.wood : m.bronze, pose: 'staff' }); b.within(frame(v3(-0.42, 0.95, 0.25)), () => epochShield(k, 4, 0.36, 2, 224)); }); });
  // Kampfring aus Marmor mit Mäander
  b.within(frame(RING), () => { halves((a0, a1, s) => { arcStones(b, m.marble, { r0: RR - 0.02, r1: RR + 0.3, y0: 0, y1: 0.4, a0, a1 }, 0.75, A.marble, 230 + s * 40, { outer: true, inner: true, bev: 0.02 }); ringBand(b, m, RR + 0.304, 0.08, 0.3, BAND.meander, 13, a0, a1); }); for (const s of [-1, 1]) for (const e of [0, Math.PI]) { const p = pol(e + s * GAP, RR + 0.14, 0); b.block(m.marble, p.x, 0.33, p.z, 0.42, 0.66, 0.42, A.marble(e + s), 'y', 0.06); b.blob(m.gold, v3(p.x, 0.8, p.z), 0.14, 0.14, 0.14, new THREE.Color(A.GOLD), 1, 1, 0, far ? 7 : 14, far ? 4 : 9); } });
  gear(k, 4);
}

// ── Stufe 5: Burg ───────────────────────────────────
const BG: Box = { x0: -3.6, x1: 3.6, z0: -5.35, z1: -1.55 }, BH = 5.3, KP: Box = { x0: -1.75, x1: 1.75, z0: -5.2, z1: -2.6 }, KH = 8.7, GT: Box = { x0: -1.35, x1: 1.35, z0: -1.7, z1: -0.45 }, GH = 5.0, TOW5 = 7.3;
/** Zinnenkranz um einen Kasten. */
function crownOf(k: Kits, q: Box, y: number, seed: number, faces: Array<'front' | 'back' | 'left' | 'right'> = ['front', 'back', 'left', 'right']) { for (const f of faces) onFace(k.b, q, f, y, (w) => { cornice(k.M, w + 0.2, -0.1, seed, true, 0.16); battlement(k.M, v3(-w / 2 - 0.02, 0.1, 0.0), v3(w / 2 + 0.02, 0.1, 0.0), seed + 3, 0.32, 0.4, 1.0); }); }
function castle(k: Kits) {
  const { M, b, far } = k, { m } = M, stone = (s: number) => pick(QUOIN, 520 + s), slab = (q: Box, y: number) => b.quad(m.stone, v3(q.x0, y, q.z1), v3(q.x1, y, q.z1), v3(q.x1, y, q.z0), v3(q.x0, y, q.z0), stone(3), 1.4);
  ground(k); court(k, 5); sand(k, RR + 0.02);
  const twin = (x: number, y: number, w = 0.85, h = 1.45) => ({ x, y, w, h, arch: 'point' as const, kind: 'twin' as const }), slit = (x: number, y: number) => ({ x, y, w: 0.16, h: 0.95, kind: 'slit' as const });
  // Palas mit hohen Fenstern, darüber Zinnen
  for (const s of [-1, 1]) b.within(frame(v3(s * 2.45, 0, BG.z1)), () => wall(M, 2.3, BH, [twin(0, 2.75)], 540 + s * 4)); b.within(frame(v3(0, GH - 0.3, BG.z1)), () => wall(M, 2.7, BH - GH + 0.3, [], 549)); onFace(b, BG, 'back', 0, (w) => wall(M, w, BH, [twin(-2.4, 2.75), twin(2.4, 2.75), slit(0, 1.4)], 541)); for (const f of ['left', 'right'] as const) onFace(b, BG, f, 0, (w) => wall(M, w, BH, [twin(f === 'left' ? -0.7 : 0.7, 2.75)], 542));
  for (const s of [-1, 1]) quoins(M, s * BG.x1, BG.z0, s, -1, 0, BH, 545 + s); slab(BG, BH + 0.02); crownOf(k, BG, BH, 550, ['front', 'back', 'left', 'right']);
  for (const s of [-1, 1]) b.within(frame(v3(s * 2.45, 1.55, BG.z1 + 0.1)), () => epochShield(k, 5, 0.55, s > 0 ? 1 : 0, 552 + s));
  // Bergfried mit steilem Schieferdach
  onFace(b, KP, 'front', BH, (w) => wall(M, w, KH - BH, [twin(-0.75, 1.1, 0.7, 1.3), twin(0.75, 1.1, 0.7, 1.3)], 560)); onFace(b, KP, 'back', 0, (w) => wall(M, w, KH, [slit(0, 3.4), twin(0, BH + 1.1, 0.8, 1.3)], 561)); for (const f of ['left', 'right'] as const) onFace(b, KP, f, BH, (w) => wall(M, w, KH - BH, [twin(0, 1.1, 0.7, 1.3)], 562));
  for (const s of [-1, 1]) for (const e of [-1, 1]) quoins(M, s * KP.x1, e > 0 ? KP.z1 : KP.z0, s, e, e > 0 ? BH : 0, KH, 565 + s + e * 3); slab(KP, KH + 0.02); crownOf(k, KP, KH, 570);
  const hip: Box = { x0: KP.x0 + 0.42, x1: KP.x1 - 0.42, z0: KP.z0 + 0.42, z1: KP.z1 - 0.42 };
  b.within(frame(v3(0, KH + 0.55, (hip.z0 + hip.z1) / 2)).multiply(new THREE.Matrix4().makeScale((hip.x1 - hip.x0) / (hip.z1 - hip.z0), 1, 1)), () => { pyramidRoof(M, (hip.z1 - hip.z0) / 2, 1.75, 572, { tones: SLATE, w: 0.2, e: 0.24, mat: m.stone }); });
  for (const f of ['front', 'back', 'left', 'right'] as const) onFace(b, hip, f, KH, (w) => b.quad(m.plaster, v3(-w / 2 + 0.04, 0, -0.04), v3(w / 2 - 0.04, 0, -0.04), v3(w / 2 - 0.04, 0.6, -0.04), v3(-w / 2 + 0.04, 0.6, -0.04), new THREE.Color(0xf2e2c0), 2.4));
  // Torhaus: Spitzbogen, Fallgatter halb oben, dahinter die Wachstube
  const door = { x: 0, y: 0.05, w: 1.5, h: 2.75, arch: 'point' as const, kind: 'open' as const, T: 0.6 };
  onFace(b, GT, 'front', 0, (w) => { wall(M, w, GH, [door, { x: -0.55, y: 3.45, w: 0.16, h: 0.8, kind: 'slit' }, { x: 0.55, y: 3.45, w: 0.16, h: 0.8, kind: 'slit' }], 580); b.within(frame(v3(0, 3.92, 0.1)), () => treeShield(M, 0.72, 0xb5392f, 582)); });
  for (const f of ['left', 'right'] as const) onFace(b, GT, f, 0, (w) => wall(M, w, GH, [], 584)); for (const s of [-1, 1]) quoins(M, s * GT.x1, GT.z1, s, 1, 0, GH, 586 + s); crownOf(k, GT, GH, 590, ['front', 'left', 'right']); slab({ ...GT, z0: GT.z0 - 0.2 }, GH + 0.03);
  if (!far) {
    chamber(M, -1.15, 1.15, 0.06, 3.0, GT.z1 - 0.6, 2.4, 592, { mat: m.stone, tint: 0xd8c4a0 }); const iron = new THREE.Color(0x77726e);
    for (let i = 0; i < 6; i++) b.beam(m.iron, v3(-0.62 + i * 0.25, 1.75, GT.z1 - 0.3), v3(-0.62 + i * 0.25, 2.9, GT.z1 - 0.3), 0.06, 0.06, iron, { bevel: 0 }); for (const y of [1.98, 2.25, 2.52]) b.beam(m.iron, v3(-0.75, y, GT.z1 - 0.28), v3(0.75, y, GT.z1 - 0.28), 0.05, 0.05, iron, { bevel: 0 }); for (let i = 0; i < 6; i++) b.beam(m.iron, v3(-0.62 + i * 0.25, 1.77, GT.z1 - 0.3), v3(-0.62 + i * 0.25, 1.6, GT.z1 - 0.3), 0.07, 0.07, iron, { w1: 0.01, h1: 0.01, bevel: 0 });
    // Wachstube: Tisch mit Kerze, Schild und Spieße an der Rückwand
    b.within(frame(v3(0.0, 0.07, GT.z1 - 2.45)), () => { b.slab(m.wood, -0.5, 0.5, 0.72, 0.8, -0.28, 0.28, shade(OAK, 594), { bev: 0.015, under: true }); for (const s of [-1, 1]) b.block(m.wood, s * 0.38, 0.36, 0, 0.09, 0.72, 0.44, shade(OAK_DARK, 595 + s), 'y', 0.05); b.block(m.plaster, 0.1, 0.92, 0, 0.06, 0.22, 0.06, new THREE.Color(0xfff2d0), 'y', 0.1); b.blob(m.glow, v3(0.1, 1.08, 0), 0.035, 0.06, 0.035, new THREE.Color(0xffffff), 1, 1, 0, 7, 5); });
    b.within(frame(v3(0, 1.75, GT.z1 - 2.94)), () => epochShield(k, 5, 0.34, 1, 596)); for (const s of [-1, 1]) b.within(frame(v3(s * 0.8, 0.07, GT.z1 - 2.8), 0, -0.05), () => pike(k, 5, 1.8, 597 + s));
  } else b.quad(m.wood, v3(-0.75, 0.05, GT.z1 - 0.3), v3(0.75, 0.05, GT.z1 - 0.3), v3(0.75, 2.6, GT.z1 - 0.3), v3(-0.75, 2.6, GT.z1 - 0.3), new THREE.Color(0x5a4030));
  for (const s of [-1, 1]) b.within(frame(v3(s * 1.08, 2.2, GT.z1 + 0.02)), () => cresset(M));
  // Zwei Rundtürme mit Zinnen und Kegeldach
  for (const s of [-1, 1]) b.within(frame(v3(s * TW.x, 0, TW.z)), () => {
    const r = (y: number) => 1.12 - 0.08 * smoothstep(y, 0, 1.6), rr = r(9);
    roundTower(M, r, 0, TOW5, [{ a: s * 0.3, y: 2.2, w: 0.16, h: 0.95 }, { a: s * 1.5, y: 3.6, w: 0.16, h: 0.95 }, { a: s * 0.35, y: 5.0, w: 0.5, h: 1.05 }], 600 + s * 7); corbelRing(M, rr, 0.24, TOW5 - 0.42, 0.42, 605);
    const N = far ? 7 : 9, R1 = rr + 0.24; b.lathe(m.rubble, [[R1, TOW5 + 0.1], [R1, TOW5 + 0.55], [R1 - 0.26, TOW5 + 0.55], [R1 - 0.26, TOW5 + 0.02], [0.001, TOW5 + 0.02]], far ? 12 : 30, () => new THREE.Color(0xffffff), 2.7);
    for (let i = 0; i < N; i++) b.within(frame(pol(((i + 0.5) / N) * TAU, R1 - 0.13, TOW5 + 0.55), ((i + 0.5) / N) * TAU), () => { b.slab(m.stone, -0.24, 0.24, 0, 0.5, -0.13, 0.13, stone(i), { bev: 0.02 }); b.slab(m.stone, -0.29, 0.29, 0.5, 0.6, -0.18, 0.18, stone(i + 20), { bev: 0.03, under: true }); });
    b.lathe(m.plaster, [[0.82, TOW5 + 0.02], [0.82, TOW5 + 1.25]], far ? 10 : 24, () => new THREE.Color(0xf2e2c0), 2.4); b.within(frame(v3(0, TOW5 + 1.2, 0)), () => { coneRoof(M, 1.05, 2.0, 610 + s, SLATE, m.stone); b.lathe(far ? m.wood : m.gold, [[0.05, 1.95], [0.035, 2.2], [0.11, 2.28], [0.11, 2.36], [0.001, 2.5]], far ? 6 : 12, () => new THREE.Color(0xffcf5a)); });
  });
  // Ringmauer mit Zinnen, Torpfeiler
  rampart(k, (L, i, s) => { both(k, 0.5, (f) => wall(M, L + 0.1, 2.35, i === 1 ? [slit(0, 0.95)] : [], 620 + i + s * 5 + f)); cornice(M, L, 2.24, 625 + i, false, 0.31); battlement(M, v3(-L / 2, 2.4, 0), v3(L / 2, 2.4, 0), 627 + i, 0.42, 0.25, 0.8); });
  for (const s of [-1, 1]) { const w = COURSE(s); for (const i of [1, 2]) b.within(frame(w[i], s * 1.45), () => { b.slab(m.stone, -0.42, 0.42, 0, 3.35, -0.42, 0.42, stone(630 + i), { bev: 0.04 }); b.within(frame(v3(0, 3.35, 0)), () => pyramidRoof(M, 0.52, 0.55, 632 + i, { tones: SLATE, w: 0.16, e: 0.2, mat: m.stone })); }); b.within(frame(PIER(s), s * 0.5), () => { plinth(k, 5, 1.25, 0.8, 640 + s); b.slab(m.stone, -0.46, 0.46, 0.8, 3.4, -0.46, 0.46, stone(642 + s), { bev: 0.04 }); b.slab(m.stone, -0.6, 0.6, 3.4, 3.62, -0.6, 0.6, stone(644 + s), { bev: 0.04, under: true }); b.within(frame(v3(0, 2.35, 0.47)), () => epochShield(k, 5, 0.5, s > 0 ? 1 : 0, 646)); }); }
  // Turnierschranken um den Ring
  b.within(frame(RING), () => halves((a0, a1, s) => { const N = 5; for (let i = 0; i < N; i++) { const p = pol(lerp(a0, a1, i / (N - 1)), RR + 0.12, 0); b.slab(m.stone, p.x - 0.17, p.x + 0.17, 0, 0.26, p.z - 0.17, p.z + 0.17, stone(650 + i), { bev: 0.03 }); b.block(m.wood, p.x, 0.66, p.z, 0.14, 0.86, 0.14, shade(OAK_DARK, 652 + i), 'y', 0.12); b.blob(far ? m.wood : m.gold, v3(p.x, 1.14, p.z), 0.09, 0.09, 0.09, new THREE.Color(0xf0c050), 1, 1, 0, 9, 6); if (i === N - 1) continue; const q = pol(lerp(a0, a1, (i + 1) / (N - 1)), RR + 0.12, 0); for (const [y, c] of [[0.92, 0xb5392f], [0.55, 0xf0e2c0]] as const) b.beam(m.wood, p.clone().setY(y), q.clone().setY(y), 0.09, 0.2, shade(c, i + s * 5, 0.05), { bevel: 0.08 }); } }));
  gear(k, 5);
}

// ── Stufe 6: Festung mit Torturm ────────────────────
const FZ: Box = { x0: -3.6, x1: 3.6, z0: -5.35, z1: -1.5 }, G6 = 2.9, U6 = 5.7, E6 = U6 + CORNICE_H, GX = 1.6, GZ: Box = { x0: -GX, x1: GX, z0: -3.55, z1: -0.55 }, T6 = 8.9, TOW6 = 8.6, T2 = 1.22;
/** Rohr und Lafette von weitem: gleiche Umrisse, wenige Flächen. */
const farBarrel = ({ b, S }: Kits, c: number) => b.lathe(S.m.wood, [[0.001, -0.62], [0.17, -0.55], [0.11, 0.8], [0.14, 0.95], [0.001, 0.93]], 6, () => tone(c));
const farCarriage = ({ b, S }: Kits) => { for (const s of [-1, 1]) b.within(frame(v3(s * 0.42, 0.56, 0), 0, 0, Math.PI / 2), () => b.lathe(S.m.wood, [[0.001, -0.04], [0.54, -0.04], [0.54, 0.04], [0.001, 0.04]], 9, () => tone(0x8a5a3a))); b.beam(S.m.wood, v3(0, 0.75, 0.3), v3(0, 0.14, -1.5), 0.36, 0.2, tone(0x8a5a3a), { bevel: 0 }); };
function fortress(k: Kits) {
  const { S, b, a, far } = k, { m, r } = S, stone = (s: number) => pick(ASHLAR_TONES, 700 + s), gc = (GZ.z0 + GZ.z1) / 2;
  ground(k); court(k, 6);
  const cross = (x: number, y = 0.7): Bay => ({ x, y, w: 0.85, h: 1.3, kind: 'cross', top: 'tri' }), low = (x: number): Bay => ({ x, y: 1.1, w: 0.62, h: 0.75, kind: 'grille' }), face = (f: 'front' | 'back' | 'left' | 'right', xs: number[]) => (f === 'front' ? (_b: unknown, _q: unknown, _f: unknown, _y: number, fn: (w: number) => void) => { for (const s of [-1, 1]) b.within(frame(v3(s * 2.55, 0, FZ.z1)), () => fn(2.1)); } : onFace)(b, FZ, f, 0, (w) => {
    const bays = xs.map(low); facade(S, w, G6, bays, 710, { mat: 'stone', tint: 0xecd09a }); rustica(S, w, 0, G6 - 0.1, bays, 712); b.within(frame(v3(0, G6, 0)), () => { facade(S, w, U6 - G6, xs.map((x) => cross(x)), 715); stringCourse(S, w, -0.1, 717, 0.16); starCornice(S, w, U6 - G6, 720, { corner: 0.28 }); });
  });
  face('front', [0]); face('back', [-2.4, 0, 2.4]); face('left', [0]); face('right', [0]); for (const s of [-1, 1]) quoins({ b, m }, s * FZ.x1, FZ.z0, s, -1, G6, U6, 722 + s, 0.8);
  hipRoof(S, FZ, E6 + 0.02, 1.5, 725, 0.24);
  // Torturm: Rustika, Säulentor, Prunkfenster, Wappen, darüber achteckiges Geschoss mit Kuppel
  const gate: Bay = { x: 0, y: 0.02, w: 1.5, h: 2.7, kind: 'open', T: 0.6 };
  onFace(b, GZ, 'front', 0, (w) => {
    facade(S, w, G6 + 0.5, [gate], 730, { mat: 'stone', tint: 0xf0d8a8 }); rustica(S, w, 0, G6 + 0.45, [gate], 732, 0.06);
    for (const s of [-1, 1]) { b.slab(m.stone, s * 1.24 - 0.2, s * 1.24 + 0.2, 0, 0.5, 0, 0.52, stone(s), { bev: 0.03 }); slimColumn(S, v3(s * 1.24, 0.5, 0.28), 2.45, 0.14, 734 + s); }
    b.slab(m.stone, -1.6, 1.6, 2.95, 3.2, 0, 0.55, stone(5), { bev: 0.03, under: true }); b.quad(m.stone, v3(-1.5, 3.0, 0.556), v3(1.5, 3.0, 0.556), v3(1.5, 3.15, 0.556), v3(-1.5, 3.15, 0.556), tone(REN_BLUE), 1.4);
    b.tri(m.stone, v3(-1.55, 3.2, 0.42), v3(1.55, 3.2, 0.42), v3(0, 4.0, 0.42), stone(6), 1.4); for (const s of [-1, 1]) b.beam(m.stone, v3(s * 1.72, 3.22, 0.28), v3(0, 4.1, 0.28), 0.52, 0.13, stone(7 + s), { up: v3(0, 0, 1), bevel: 0.1 }); b.slab(m.stone, -0.2, 0.2, 3.98, 4.24, 0.0, 0.56, stone(8), { bev: 0.03, under: true }); b.blob(far ? m.wood : r.brass, v3(0, 4.38, 0.28), 0.15, 0.15, 0.15, tone(REN_GOLD), 1, 1, 0, far ? 6 : 14, far ? 4 : 9); b.within(frame(v3(0, 3.52, 0.43)), () => treeShield(S, 0.42, 0xa63a30, 736));
  });
  onFace(b, GZ, 'front', G6 + 0.5, (w) => { facade(S, w, T6 - G6 - 0.5, [{ x: 0, y: 1.35, w: 1.15, h: 1.75, kind: 'cross', top: 'seg' }], 740); for (const s of [-1, 1]) pilaster(S, s * (w / 2 - 0.18), 0, T6 - G6 - 0.5, 0.28, 742 + s); });
  for (const f of ['left', 'right', 'back'] as const) onFace(b, GZ, f, f === 'back' ? E6 - 0.6 : 0, (w) => facade(S, w, T6 - (f === 'back' ? E6 - 0.6 : 0), [], 744)); for (const f of ['front', 'left', 'right', 'back'] as const) onFace(b, GZ, f, T6, (w) => starCornice(S, w, 0, 748, { corner: 0.28 })); 
  if (!far) {
    chamber(S, -1.2, 1.2, 0.03, 2.95, GZ.z1 - 0.6, 2.3, 750, { mat: m.stone, tint: 0xf0dcb0 }); for (const s of [-1, 1]) b.within(frame(v3(s * 0.55, 0.04, GZ.z1 - 2.72), 0, -0.06), () => { for (let i = 0; i < 3; i++) b.within(frame(v3((i - 1) * 0.24, 0, 0)), () => pike(k, 5, 1.75, 752 + i + s)); });
    b.within(frame(v3(0, 1.75, GZ.z1 - 2.86)), () => epochShield(k, 6, 0.42, 0, 755)); b.within(frame(v3(0, 0.04, GZ.z1 - 1.95)), () => ballStack(S, 3, 0.11, 757));
    for (const s of [-1, 1]) b.within(frame(v3(s * 0.75, 0.03, GZ.z1 - 0.62), s * -1.25 + (s > 0 ? Math.PI : 0)), () => b.slab(m.wood, s > 0 ? -0.72 : 0, s > 0 ? 0 : 0.72, 0, 1.95, -0.05, 0.05, tone(0x4a6fa8), { bev: 0.01 }));
  } else b.quad(m.wood, v3(-0.75, 0, GZ.z1 - 0.3), v3(0.75, 0, GZ.z1 - 0.3), v3(0.75, 2.5, GZ.z1 - 0.3), v3(-0.75, 2.5, GZ.z1 - 0.3), tone(0x6a5040));
  const y1 = T6 + CORNICE_H; b.slab(m.stone, GZ.x0 - 0.28, GZ.x1 + 0.28, y1 - 0.02, y1 + 0.05, GZ.z0 - 0.28, GZ.z1 + 0.28, stone(9), { bev: 0.02 });
  b.within(frame(v3(0, y1 + 0.05, gc)), () => {
    const e = GX + 0.1, C = [v3(-e, 0, e), v3(e, 0, e), v3(e, 0, -e), v3(-e, 0, -e)]; for (let i = 0; i < 4; i++) balustrade(S, C[i], C[(i + 1) % 4], 760 + i, { h: 0.62, ends: [true, false] });
    const q = 1.22, h = 1.9; polySlab(b, m.stone, q + 0.12, 0, 0.18, (i) => stone(i)); eachSide(b, q, 0.18, (i, w) => { facade(S, w, h, i % 2 ? [] : [{ x: 0, y: 0.35, w: 0.42, h: 1.05, kind: 'arch' }], 765 + i); b.slab(m.stone, w / 2 - 0.07, w / 2 + 0.07, 0, h, -0.06, 0.06, stone(i + 11), { bev: 0.01 }); });
    polySlab(b, m.stone, q + 0.2, h + 0.18, h + 0.36, (i) => stone(i + 20), { under: true }); polySlab(b, m.stone, q + 0.06, h + 0.36, h + 0.44, () => tone(REN_BLUE)); b.within(frame(v3(0, h + 0.5, 0)), () => { dome(S, 1.24, 1.35, 8, 770); b.within(frame(v3(0, 1.35, 0)), () => domeLantern(S, 0.3, 0.7, 775)); });
  });
  // Rondelle aus Quadern mit Kanonen und Kupferkuppeln
  for (const s of [-1, 1]) b.within(frame(v3(s * TW.x, 0, TW.z)), () => {
    const rows = far ? 4 : 17, H = TOW6 - 0.6, hy = H / rows; for (let j = 0; j < rows; j++) { const y0 = j * hy, e = T2 + 0.16 * (1 - smoothstep(y0, 0, 2.2)); b.within(frame(v3(0, 0, 0), (j % 2) * 0.28), () => arcStones(b, m.stone, { r0: e - 0.3, r1: e, y0: y0 + 0.008, y1: y0 + hy - 0.008, a0: 0, a1: TAU }, far ? 1.1 : 0.62, (i) => stone(i + j * 13), 780 + j * 11 + s, { outer: true, bev: 0.045 })); }
    b.lathe(m.stone, [[T2 - 0.03, 0], [T2 - 0.03, H]], far ? 10 : 24, () => stone(30)); b.lathe(m.stone, [[T2 + 0.02, H - 0.05], [T2 + 0.26, H + 0.12], [T2 + 0.26, H + 0.24], [T2 + 0.12, H + 0.26]], far ? 12 : 32, () => stone(31));
    b.lathe(m.stone, [[T2 + 0.12, H + 0.26], [T2 + 0.12, H + 0.62]], far ? 12 : 32, () => tone(REN_BLUE)); if (!far) for (let i = 0; i < 14; i++) b.within(frame(pol((i / 14) * TAU, T2 + 0.125, H + 0.44), (i / 14) * TAU), () => star(b, r.brass, i % 2 ? 0.07 : 0.11, 8, tone(REN_GOLD), 0.42, 0.2));
    b.lathe(m.stone, [[T2 + 0.12, H + 0.62], [T2 + 0.32, H + 0.7], [T2 + 0.32, H + 0.82], [1.0, H + 0.84]], far ? 12 : 32, () => stone(33));
    for (const [e, y] of [[s * 0.25, 2.35], [s * 1.35, 2.35], [s * 0.25, 4.6]]) b.within(frame(pol(e, T2 - 0.02, y), e), () => { const R0 = T2 + 0.04 - T2; b.within(frame(v3(0, 0, R0), 0, Math.PI / 2), () => b.lathe(m.stone, [[0.4, 0], [0.4, 0.05], [0.3, 0.09], [0.25, 0.04], [0.001, 0.0]], far ? 10 : 24, (_q, i) => (i > 2 ? tone(0x5c4a3e) : stone(i + 40)))); if (y < 4) b.within(frame(v3(0, 0.02, 0.0), 0, Math.PI / 2), () => b.within(new THREE.Matrix4().makeScale(0.85, 0.85, 0.85), () => (far ? farBarrel(k, 0xd9a452) : gunBarrel(b, r.brass, 0xd9a452)))); else b.quad(m.glow, v3(-0.17, -0.17, 0.06), v3(0.17, -0.17, 0.06), v3(0.17, 0.17, 0.06), v3(-0.17, 0.17, 0.06), new THREE.Color(0xffffff)); });
    b.within(frame(v3(0, H + 0.94, 0)), () => { dome(S, 1.22, 1.3, 8, 800 + s); b.within(frame(v3(0, 1.3, 0)), () => domeLantern(S, 0.24, 0.5, 805 + s)); });
  });
  // Mauer aus Backstein mit Balustrade
  rampart(k, (L, i, s) => { both(k, 0.5, () => { facade(S, L + 0.1, 2.5, [], 810 + i + s * 5); b.slab(m.stone, -L / 2 - 0.05, L / 2 + 0.05, 0, 0.42, -0.02, 0.09, stone(812 + i), { bev: 0.03 }); stringCourse(S, L, 1.95, 814 + i, 0.09, 0.14); }); b.slab(m.stone, -L / 2, L / 2, 2.5, 2.66, -0.38, 0.38, stone(816 + i), { bev: 0.03, under: true }); balustrade(S, v3(-L / 2, 2.66, 0), v3(L / 2, 2.66, 0), 818 + i, { h: 0.7, ends: [false, false], gap: 0.4 }); });
  for (const s of [-1, 1]) { const w = COURSE(s); for (const i of [1, 2]) b.within(frame(w[i], s * 1.45), () => { b.slab(m.stone, -0.4, 0.4, 0, 3.4, -0.4, 0.4, stone(820 + i), { bev: 0.04 }); b.slab(m.stone, -0.5, 0.5, 3.4, 3.54, -0.5, 0.5, stone(822 + i), { bev: 0.04, under: true }); b.blob(far ? m.wood : r.brass, v3(0, 3.76, 0), 0.23, 0.23, 0.23, tone(REN_GOLD), 1, 1, 0, far ? 7 : 16, far ? 5 : 10); }); b.within(frame(PIER(s), s * 0.5), () => { plinth(k, 6, 1.3, 0.85, 830 + s); b.slab(m.stone, -0.48, 0.48, 0.85, 3.55, -0.48, 0.48, stone(832 + s), { bev: 0.04 }); b.slab(m.stone, -0.64, 0.64, 3.55, 3.8, -0.64, 0.64, stone(834 + s), { bev: 0.04, under: true }); b.within(frame(v3(0, 2.4, 0.49)), () => epochShield(k, 6, 0.42, s > 0 ? 0 : 1, 836)); }); }
  // Fechtkreis: Pflaster mit Kreis und Stern, wie in den Fechtbüchern von Agrippa und Thibault, ringsum Balustraden
  b.within(frame(RING), () => { b.grid(m.stone, range(0, TAU, far ? 16 : 40), [0.001, 1.9], (q, e) => ({ p: pol(q, e, 0.02), uv: [Math.sin(q) * e, Math.cos(q) * e], c: shade(PAVE_TONES[3], 1) }), { closed: true, flip: true }); roundPaving(b, { ...a.m, marble: m.stone }, 0.5, RR, 0.05, 0.42, 840, (e, s) => (e > 1.35 || (e > 0.7 && e < 1.0 && s % 2) ? shade(0x5d86b8, s, 0.06) : pick(PAVE_TONES, s))); });
  b.within(frame(RING), () => halves((a0, a1) => { const N = 4; for (let i = 0; i < N; i++) balustrade(S, pol(lerp(a0, a1, i / N), RR + 0.14, 0), pol(lerp(a0, a1, (i + 1) / N), RR + 0.14, 0), 850 + i, { h: 0.74, ends: [true, i === N - 1], gap: 0.3 }); }));
  gear(k, 6);
  for (const s of [-1, 1]) b.within(frame(v3(s * 2.2, 2.05, FZ.z1 + 0.06)), () => cresset(S));
  // Zwei Kanonen vor dem Tor, Kugeln daneben
  for (const s of [-1, 1]) { b.within(frame(v3(s * 2.7, 0, 0.65), s * 0.18), () => { if (far) farCarriage(k); else gunCarriage(S, 860 + s, 0x8a5a3a); b.within(frame(v3(0, CARRIAGE.y, 0), 0, Math.PI / 2 - 0.16), () => (far ? farBarrel(k, 0xe0ac58) : gunBarrel(b, r.brass, 0xe0ac58, { band: r.brass }))); }); }
}

// ── Abläufe ─────────────────────────────────────────
const flag = (s: number, y: number, top: number, color: number, L = 1.3) => { const p = PIER(s); return { at: v3(p.x, y, p.z), top, len: L, h: 0.62, dir: s as 1 | -1, color }; };
const flags = (y: number, top: number, c0: number, c1: number) => [flag(-1, y, top, c0), flag(1, y, top, c1)];
const fighter = { at: [0, 4.05] as [number, number], face: Math.PI, job: 'übt im Kampfring', path: [[0, 6.9], [0, 4.05]] as Array<[number, number]> };
const armourer = { at: [3.45, 1.5] as [number, number], face: 2.4, job: 'hält die Waffen in Ordnung', path: [[2.5, 6.4], [2.6, 3.6], [2.75, 2.1], [3.45, 1.5]] as Array<[number, number]> };
const work = [fighter, armourer], fire = (n: number, seed: number) => openFire(FIRE.clone().setY(HEARTH_Y[n]), 0.42, 1.05, { light: 9, seed });
export const KASERNE_STUFEN: Stages = {
  2: { key: 'kaserne-2', distance: 72, build: longhouse, effects: fire(2, 47), moving: [sackPart(2, SACK, 0.62, 2010)], fires: [-1, 1].map((s) => ({ at: v3(s * 1.95, TORCH_H, 0.25), r: 0.08, h: 0.42, light: 4 })), flags: flags(3.2, 1.5, EARTH_RED, 0xe6a63c), work },
  3: { key: 'kaserne-3', distance: 76, build: palace, effects: fire(3, 48), moving: [sackPart(3, SACK, 0.62, 2011)], fires: [-1, 1].map((s) => ({ at: v3(s * 2.0, PP + 0.84, PAL.z1 + 1.12), r: 0.13, h: 0.5, light: 4 })), flags: flags(3.06, 2.0, B.RED, B.BLUE), work },
  4: { key: 'kaserne-4', distance: 80, build: stoa, effects: fire(4, 49), moving: [sackPart(4, SACK, 0.62, 2012)], fires: [-1, 1].map((s) => ({ at: v3(s * 2.05, 1.17, ST.z1 + 0.85), r: 0.12, h: 0.45, light: 4 })), flags: flags(3.3, 2.2, A.RED, A.BLUE), work },
  5: { key: 'kaserne-5', distance: 84, build: castle, effects: fire(5, 50), moving: [quintainPart(5, RING.clone().add(v3(0, 0, -0.1)), 2020)], fires: [-1, 1].map((s) => ({ at: v3(s * 1.08, 2.32, GT.z1 + 0.44), r: 0.1, h: 0.4, light: 4 })), flags: [...flags(3.62, 2.3, 0xb5392f, 0x2f5f9e), { at: v3(0, KH + 2.2, (KP.z0 + KP.z1) / 2), top: 2.3, len: 1.5, h: 0.7, dir: 1, color: 0xb5392f }], work },
  6: { key: 'kaserne-6', distance: 90, build: fortress, effects: fire(6, 51), moving: [quintainPart(6, RING.clone().add(v3(0, 0, -0.1)), 2021)], fires: [-1, 1].map((s) => ({ at: v3(s * 2.2, 2.17, FZ.z1 + 0.48), r: 0.1, h: 0.4, light: 4 })), flags: flags(3.8, 2.6, REN_BLUE, 0xc4442e), work },
};
