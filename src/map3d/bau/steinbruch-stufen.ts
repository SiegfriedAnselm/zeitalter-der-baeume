// Steinbruch, Ausbaustufen 2–5 (r_quarry): dasselbe Bild wie zu Beginn – hinten die Wand in Stufen mit Ammonshorn und Auerochse, davor die Grube –,
// aber mit jeder Stufe weiter und tiefer (Loch 6,5 bis 7,7 m, Sohle −3,4 bis −4,8 m), die Wand höher und glatter gebrochen.
// Der Ablauf ist geschlossen: Ein Block löst sich aus der Wand und rollt vor, der Kran in der Grube hebt ihn auf den Wagen, die Winde zieht den Wagen
// die Bahn hinauf ins Haus; das Tor geht zu, und er kommt leer zurück. Der Stein bleibt immer derselbe Kalkstein, wertvoller werden Bahn, Haus, Kran und Einfassung.
// Meter (Platz 11,5 m Radius, ringsum ist alles belegt), Vorderseite +Z.
import * as THREE from 'three';
import { landHole } from '../boden';
import { live } from '../models';
import * as A from './antike';
import * as B from './bronze';
import { terrace } from './bergwerk';
import { tool } from './esse';
import { ammonite, blockStack, chips, ladder, LIME, relief, rubble, stoneBlock, wedgeRow } from './fels';
import { cycle, pour, track } from './fliessen';
import { fitting, incline, inclineRope, inclineStone, onCart, type Incline } from './grube-stufen';
import { FLOOR, house, light, lightFire, pier, way, type House } from './haus-stufen';
import { hash01 } from './kit';
import { stoneOf } from './krieger-stufen';
import { ringWall, shuttleHouse, shuttleParts, style } from './land-stufen';
import { bush, fern, fir, HAZEL_LEAF, leafTree } from './natur';
import { BLUE as REN_BLUE } from './renaissance';
import { CART } from './stahl';
import { CRANE_REACH, craneFoot, craneHook, craneParts, placed, type CraneMove } from './steinlager-stufen';
import type { Kits, Stages, StageSpec } from './stufen';
import { frame, pol, range, shade, soft, TAU, tuft, v3, type V } from './teile';
import { boulder, dressYard, OCHRE, paint, ROPE, yard } from './urzeit';

const { lerp, clamp, smoothstep } = THREE.MathUtils;

// ── Maße ────────────────────────────────────────────

const R = 11.4, C = v3(0.9, 0, 0.9);
/** Je Stufe: Radius des Lochs, Tiefe, Radius der Sohle, Stufen der Wand unter und über dem Gelände, Gefälle der Bahn, Maßstab des Krans, Block (Breite, Höhe, Länge). */
const Q = [
  { hole: 6.5, D: 3.4, floor: 4.7, low: 2, ups: [1.65, 1.6, 1.5], slope: 0.52, crane: 1.25, block: [0.86, 0.6, 1.2], ammo: 0.8 },
  { hole: 6.9, D: 3.8, floor: 4.8, low: 3, ups: [1.6, 1.5, 1.45, 1.2], slope: 0.55, crane: 1.3, block: [0.9, 0.66, 1.3], ammo: 0.92 },
  { hole: 7.3, D: 4.3, floor: 5.0, low: 3, ups: [1.7, 1.6, 1.55, 1.45], slope: 0.59, crane: 1.35, block: [0.95, 0.72, 1.4], ammo: 1.04 },
  { hole: 7.7, D: 4.8, floor: 5.2, low: 3, ups: [1.75, 1.75, 1.7, 1.6], slope: 0.63, crane: 1.4, block: [1.0, 0.8, 1.5], ammo: 1.18 },
] as const;
const q = (T: number) => Q[T - 2];
const TONES = [0xcfc6b2, 0xe6d3aa, 0xd9bb84, 0xf0e4c8, 0xdfc594];
const turn = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
/** Winkel zur Vorderseite, nach dem die Wand ansteigt; links beginnt sie später, dort steht das Haus. */
const lean = (a: number) => { const w = Math.atan2(Math.sin(a), Math.cos(a)), g = Math.abs(w); return w < 0 ? g - 0.7 * (Math.PI - g) : g; };
/** Hinten rückt die Wand näher an die Mitte, damit der Hügel dahinter Platz hat. */
const squeeze = (a: number) => 1 - 0.12 * smoothstep(turn(a), 1.2, 1.9);
const at = (a: number, r: number, y = 0) => pol(a, r * squeeze(a), y).add(C);
interface Bench { r: number; y: number; h: number; from: number; tone: number }
const benches = (T: number): Bench[] => {
  const { hole, D, floor, low, ups } = q(T), edge = hole - 0.3, out: Bench[] = [];
  for (let i = 0; i < low; i++) out.push({ r: lerp(floor, edge, i / (low - 1)), y: -D + (i * D) / low, h: D / low, from: 0, tone: TONES[i % 5] });
  let y = 0.02; ups.forEach((h, i) => { out.push({ r: edge + 0.55 * (i + 1), y, h, from: 1.32 + i * 0.32, tone: TONES[(low + i) % 5] }); y += h; });
  return out;
};
/** Der Fels bricht nicht im Kreis; je Stufe des Ausbaus wird er regelmäßiger. */
const bay = (T: number, a: number, j: number) => (1.15 - T * 0.15) * ((j < q(T).low ? 0.2 : 0.3) * Math.sin(a * 3 + 0.6 + j * 0.35) + 0.12 * Math.sin(a * 7 + j * 1.9));
const reach = (a: number) => { const d = pol(a, 1, 0), dot = d.dot(C), max = R - 0.05; return -dot + Math.sqrt(dot * dot + max * max - C.lengthSq()); };
/** Höhe des Hügels; `r` = Abstand ohne die Stauchung hinten. Hinter der letzten Stufe fällt er in Absätzen bis zum Rand ab. */
const topOf = (T: number) => benches(T).at(-1)!.r + 0.95;
function hill(T: number, a: number, r: number): number {
  const g = lean(a), B0 = benches(T), low = q(T).low; let h = 0;
  B0.slice(low).forEach((b, i) => { h += b.h * smoothstep(g, b.from - 0.02, b.from + 0.22) * smoothstep(r - bay(T, a, low + i), b.r + 0.28, b.r + 0.46); });
  const t = topOf(T), k = clamp((r - t) / (13 - t), 0, 1), f = h * (1 - Math.pow(k, 1.25));
  return k > 0 ? Math.max(0, terrace(f, 1.25, 0.75 * smoothstep(k, 0, 0.15))) * (k > 0.985 ? 0 : 1) : h;
}
/** Punkt des Geländes: bis hinter die letzte Stufe wie die Wand, danach bis genau an den Rand des Platzes (r = 13). */
const out = (T: number, a: number, r: number) => { const t = topOf(T), e = t * squeeze(a); return r <= t ? r * squeeze(a) : lerp(e, reach(a), (r - t) / (13 - t)); };
const land = (T: number, a: number, r: number, up = 0) => pol(a, out(T, a, r), hill(T, a, r) + up).add(C);

// ── Bahn, Haus, Kran: der Ablauf ────────────────────

const HA = -1.25, RY = HA + Math.PI, HOME = pol(HA, 9.4, 0), DIR = pol(RY, 1, 0), SIDE = v3(DIR.z, 0, -DIR.x), CYCLE = 46;
/** Lage zur Bahn: Abstand vom Haus entlang der Bahn, Abstand quer. */
const lane = (x: number, z: number): [number, number] => { const p = v3(x, 0, z).sub(HOME); return [p.dot(DIR), p.dot(SIDE)]; };
const track1 = (T: number): Incline => {
  const n = style(T), { D, slope } = q(T);
  return incline({ n, at: HOME, ry: RY, T: CYCLE, o: { w: 2.7, d: 3.0, H: [3.3, 3.75, 3.4, 3.25][T - 2], bays: 1, up: [0, 0, 0.9, 1.3][T - 2] || undefined, seed: 6000 + T * 40 }, gate: [[0, 2, 5.6, 7.8], [31.6, 34, 38.2, 40.4]] }, D, slope, [1.15, 1.2, 1.0, 1.0][T - 2], [2.2, 13.5, 24.4, 37.6]);
};
const stopAt = (T: number) => { const { s } = track1(T); return v3(0, 0, s.stops[1][1]).applyMatrix4(frame(s.at, s.ry)); };
/** Der Block liegt vor der Wand auf einer Rollenbank in Höhe der Ladefläche. */
const PA = 1.74, SILL = CART.bed + 0.02;
const rockFace = (T: number) => at(PA, q(T).floor + bay(T, PA, 0));
const pick0 = (T: number) => { const [, , L] = q(T).block; return at(PA, 0).lerp(rockFace(T), 1).addScaledVector(pol(PA, 1, 0), -L / 2 - 0.32); };
/** Fuß des Krans: gleich weit von Block und Wagen, auf der Seite zum Betrachter. */
const foot = (T: number) => {
  const p = pick0(T), d = stopAt(T), r = CRANE_REACH * q(T).crane, m = p.clone().lerp(d, 0.5), h = p.distanceTo(d) / 2, n = v3(-(p.z - d.z), 0, p.x - d.x).normalize(); if (n.z < 0) n.negate();
  return m.addScaledVector(n, Math.sqrt(Math.max(0.01, r * r - h * h)));
};
const DROP = 0.62;
const crane = (T: number): CraneMove => {
  const F = foot(T), p = pick0(T).sub(F), d = stopAt(T).sub(F), a0 = Math.atan2(p.x, p.z); let a1 = Math.atan2(d.x, d.z); while (a1 - a0 > Math.PI) a1 -= TAU; while (a0 - a1 > Math.PI) a1 += TAU;
  return {
    low: (SILL + q(T).block[1] + DROP) / q(T).crane, load: hookOnly(T),
    lift: (t) => track(cycle(t, CYCLE), [[7.4, 1], [9.6, 0], [10.6, 0], [13.2, 1], [18.4, 1], [21.2, 0], [22.4, 0], [24.4, 1]]), turn: (t) => lerp(a0, a1, track(cycle(t, CYCLE), [[13, 0], [18.2, 1], [25.5, 1], [31, 0]])),
  };
};
/** Eiserner oder bronzener Haken mit Kette. */
const hookOnly = (T: number) => (k: Kits) => { const [m, c] = fitting(k, style(T)); k.b.block(m, 0, 0.12, 0, 0.12, 0.22, 0.12, c, 'y', 0.2); k.b.tube(m, [v3(0, 0.03, 0), v3(0, -0.02, 0.055), v3(0, -0.09, 0.035), v3(0, -0.1, -0.03), v3(0, -0.04, -0.06)], [0.032], c, 6); };
/** Mitte der Unterseite des Blocks, Drehung und Neigung; `null` = hinter dem Tor. */
function blockAt(T: number, t: number): { p: V; yaw: number; pitch: number; held: boolean } | null {
  const u = cycle(t, CYCLE), F = q(T), s = F.crane, P = pick0(T), back = pol(PA, 1, 0), y0 = -F.D, yaw0 = PA, L = F.block[2];
  if (u < 10.1) return { p: P.clone().addScaledVector(back, (L + 1.05) * (1 - track(u, [[0.6, 0], [7, 1]]))).setY(y0 + SILL), yaw: yaw0, pitch: 0, held: u > 9.7 };
  if (u < 21.8) {
    const mv = crane(T), h = craneHook(style(T), mv, u).multiplyScalar(s).add(foot(T)), e = track(u, [[13, 0], [18.2, 1]]); let y1 = RY; while (y1 - yaw0 > Math.PI / 2) y1 -= Math.PI; while (yaw0 - y1 > Math.PI / 2) y1 += Math.PI;
    return { p: h.setY(h.y + y0 - DROP - F.block[1]), yaw: lerp(yaw0, y1, e), pitch: 0, held: true };
  }
  if (u < 40.6) { const c = onCart(track1(T).s, u); let y1 = c.yaw; while (y1 - yaw0 > Math.PI / 2) y1 -= Math.PI; while (yaw0 - y1 > Math.PI / 2) y1 += Math.PI; return { p: c.p, yaw: y1, pitch: Math.cos(y1 - c.yaw) > 0 ? c.pitch : -c.pitch, held: u < 22.2 }; }
  return null;
}
function moving(T: number): NonNullable<StageSpec['moving']> {
  const n = style(T), I = track1(T), F = foot(T), { D, crane: s, block } = q(T), o0 = v3(0, 0, 0);
  const put = (o: THREE.Object3D, t: number, only = false) => { const e = blockAt(T, t); o.visible = !!e && (!only || e.held); if (e) { o.position.copy(e.p); o.rotation.order = 'YXZ'; o.rotation.set(e.pitch, e.yaw, 0); } };
  return [
    ...shuttleParts(I.s, 'stein'), ...inclineRope(I, 'zug'), ...placed(craneParts(n, crane(T)), F.clone().setY(-D), s),
    { name: 'block', at: o0, move: (o, t) => put(o, t), build: (k) => stoneBlock(k.t, frame(v3(0, block[1] / 2, 0)), block[0], block[1], block[2], new THREE.Color(0xf2e6cc), 63000 + T, { rough: 0.05 - T * 0.008, cell: 0.5 }) },
    { name: 'schlingen', at: o0, move: (o, t) => put(o, t, true), build: ({ b, t, far }) => {
      const [w, h, L] = block, c = new THREE.Color(ROPE), r = far ? 0.034 : 0.022;
      for (const e of [-1, 1]) { const z = e * L * 0.27; for (const f of [-1, 1]) b.tube(t.m.rope, [v3(0, h + DROP - 0.08, 0), v3((f * w) / 2 + f * 0.03, h + 0.02, z), v3((f * w) / 2 + f * 0.03, -0.02, z)], [r], c, 6); b.tube(t.m.rope, [v3(-w / 2 - 0.03, -0.02, z), v3(w / 2 + 0.03, -0.02, z)], [r], c, 6); }
    } },
  ];
}

// ── Fels ────────────────────────────────────────────

function rock(k: Kits, T: number) {
  const { t, b, far } = k, { m } = t, { D, hole, low } = q(T), hi = !far, L = benches(T), chalk = new THREE.Color(0xd8c7a2), dust = new THREE.Color(0xeadbb8), deep = new THREE.Color(0x9c8a6c);
  // Sohle und Kern der Wand hinter den Blöcken
  const prof: Array<[number, number, number]> = [[0.001, -D, -1], [2, -D, -1], [4, -D, -1]]; L.slice(0, low).forEach((e, j) => prof.push([e.r + 0.3, e.y, j], [e.r + (j === low - 1 ? 0.33 : 0.36), e.y + e.h + (j === low - 1 ? 0.012 : -0.04), j]));
  b.grid(m.stone, range(0, TAU, hi ? 72 : 28), range(0, prof.length - 1, prof.length - 1), (a, i) => {
    const [r0, y, j] = prof[i], p = at(a, r0 + (j >= 0 ? bay(T, a, j) : 0)), e = soft(p.x * 1.3 + 40, p.z * 1.3 + 40, 602);
    return { p: p.setY(y + (i < 4 && hi ? (e - 0.5) * 0.05 : 0)), uv: [p.x * 0.6, p.z * 0.6 + y * 0.6], c: i < 4 ? chalk.clone().lerp(dust, e) : deep.clone().lerp(chalk, 0.4 * e) };
  }, { closed: true, flip: true });
  // Gelände vom Rand der Grube bis zum Rand des Platzes, hinten der Hügel mit seinen Absätzen
  const grass = new THREE.Color(0x7d9a48), lush = new THREE.Color(0x93ac52), earth = new THREE.Color(0xbd9a6a), pale = new THREE.Color(0xe0cfa6), cliff = new THREE.Color(0xd9c49a), r0 = L[low - 1].r + 0.33, tp = topOf(T);
  const rs = [r0, ...(hi ? L.slice(low).flatMap((e) => [e.r + 0.02, e.r + 0.25, e.r + 0.48]) : L.slice(low).flatMap((e) => [e.r + 0.1, e.r + 0.48])), tp, ...range(tp, 13, hi ? 17 : 6).slice(1)];
  b.grid(m.parts.mound, range(0, TAU, hi ? 120 : 36), rs, (a, r) => {
    const s = r === r0 ? r0 + bay(T, a, low - 1) : r, p = land(T, a, s), h = p.y, e = soft(p.x * 1.1 + 40, p.z * 1.1 + 40, 603), f = soft(p.x * 4 + 40, p.z * 4 + 40, 604), drop = r > tp ? Math.abs(hill(T, a, r + 0.12) - hill(T, a, r - 0.12)) * 2.4 : 0;
    const c = earth.clone().lerp(pale, 0.5 * f * (1 - smoothstep(r, hole, hole + 1.6))).lerp(e > 0.5 ? lush : grass, smoothstep(h, 0.3, 1.2) * (0.6 + 0.4 * f)).lerp(cliff, smoothstep(drop, 0.9, 1.7) * (0.8 + 0.2 * f));
    // Vorn liegt es knapp unter dem Hof, der bis an die Grube reicht
    const flat = 0.012 - 0.09 * smoothstep(r, hole + 0.35, hole + 1.1), wild = r > tp && r < 12.9 && hi ? (f - 0.5) * 0.35 * smoothstep(h, 0.4, 1.5) : 0;
    if (r > tp + 0.2) p.addScaledVector(pol(a, 1, 0), -Math.abs(wild) - 0.45 * smoothstep(h, 0.05, 0.4) * smoothstep(hill(T, a, tp + 0.1), 0.9, 2));
    return { p: p.setY(h < 0.03 ? flat : h + wild), uv: [p.x * 0.7, p.z * 0.7 + h * 0.5], c };
  }, { closed: true, flip: true });
  // Rückseite: gebrochener Fels in Bänken über dem Erdkern, auf den Absätzen Gras
  const crag = (a: number, y: number, s: number) => { const row = Math.floor(y / 0.62), w = (a * 11) / 1.05 + row * 0.5, i = Math.floor(w); return hash01(row * 131 + i * 17 + s) * (1 - 0.7 * smoothstep(Math.abs(w - i - 0.5), 0.38, 0.5)); };
  b.grid(m.stone, range(1.45, 4.62, hi ? 130 : 26), range(0, 1, hi ? 40 : 8), (a, u) => {
    const r = lerp(tp + 0.25, 12.96, u), p = land(T, a, r), h = p.y, big = smoothstep(h, 0.25, 0.9), up = smoothstep(hill(T, a, tp + 0.1), 0.9, 2) * smoothstep(u, 0, 0.12), d = Math.abs(hill(T, a, r + 0.06) - hill(T, a, r - 0.06)) / 0.12, steep = smoothstep(d, 0.7, 1.7), e = soft(p.x * 1.4 + 40, p.y * 1.4 + p.z + 40, 607), j = Math.floor(p.y / 0.62);
    p.addScaledVector(pol(a, 1, 0), Math.min(reach(a) - out(T, a, r), (hi ? crag(a, p.y, 11) * 0.34 : 0.16) * big * up)); p.y += 0.05 * up - 0.45 * (1 - up * smoothstep(h, 0.02, 0.3));
    const g = shade(TONES[(j + 9) % 5], j * 7 + Math.floor(a * 9), 0.07).multiplyScalar(1.04).lerp(new THREE.Color(0xb39c74), 0.35 * e);
    return { p, uv: [a * 6, p.y * 0.6 + r * 0.4], c: g.lerp(e > 0.5 ? lush : grass, (1 - steep) * 0.9 * up) };
  }, { flip: true });
}
/** Blöcke der Wand; an der Bahn, der Nische und den Schautafeln bleibt Platz. */
function wall(k: Kits, T: number) {
  const { t, b, far } = k, { low, D, block } = q(T), I = track1(T), step = 1.15 + T * 0.1;
  benches(T).forEach((e, j) => {
    const N = Math.round((TAU * e.r) / step);
    for (let i = 0; i < N; i++) {
      const s = 600000 + j * 1000 + i * 13, a = ((i + (j % 2) * 0.5 + (hash01(s) - 0.5) * 0.2) / N) * TAU, w = ((TAU * e.r * squeeze(a)) / N) * (1.05 + hash01(s + 1) * 0.1), p = at(a, e.r), [z, x] = lane(p.x, p.z);
      if ((j >= low && lean(a) < e.from) || (j < low && z > 0 && z < I.bottom && Math.abs(x) < 1.0 + w * 0.42 && e.y + e.h > I.s.ground!(z) - 0.35)) continue;
      if (j === 0 && Math.abs(a - PA) * e.r * squeeze(a) < block[0] / 2 + 0.24 + w / 2) continue;
      const front = j === low - 1, two = hash01(s + 3) > 0.45, cut = two ? 0.4 + hash01(s + 4) * 0.2 : 1, end = j >= low && lean(a) < e.from + 0.18 ? 0.55 + hash01(s + 9) * 0.25 : 1, back = (hash01(s + 2) * 0.36 - 0.18) * (1.2 - T * 0.12);
      let y = e.y;
      for (const [f, part] of (two ? [cut, 1 - cut] : [1]).entries()) {
        const last = f || !two, h = e.h * part * end * (last && !front ? 0.86 + hash01(s + 5) * 0.24 : last ? 0.97 : 1), d = front ? 0.6 : 1.0, off = back + bay(T, a, j) + (f ? hash01(s + 6) * 0.14 : 0);
        const c = shade(e.tone, s + f, 0.07).lerp(new THREE.Color(LIME[Math.floor(hash01(s + 7 + f) * 4)]), 0.4);
        stoneBlock(t, frame(at(a, e.r + off, 0).addScaledVector(pol(a, 1, 0), d / 2).setY(y + h / 2), a + Math.PI + (hash01(s + 8 + f) - 0.5) * 0.08), w, h + 0.02, d, c, s + f, {
          rough: 0.075 - T * 0.011, round: 0.06, open: j < low || (j < low + q(T).ups.length - 1 && lean(a) > e.from + 0.4), cell: 0.62, paint: far ? undefined : (v, c1) => { c1.multiplyScalar(0.95 + 0.07 * Math.sin((v.y + y) * 9)); if (j >= low && v.y > h * 0.4 && last) c1.lerp(new THREE.Color(0x93a557), 0.45 * soft(v.x * 3 + 40, v.z * 3 + 40 + s, 606)); },
        });
        y += h - 0.01;
      }
    }
  });
  // Nische: Hier löst sich der nächste Block; Rollen führen ihn bis vor die Wand
  const face = rockFace(T), [w, , L] = block, n = style(T), { mat, c } = stoneOf(k, n), H = D / low;
  b.within(frame(face.setY(-D), PA + Math.PI), () => {
    stoneBlock(t, frame(v3(0, H / 2, -1.0 - 0.6)), w + 1.0, H, 1.2, new THREE.Color(0xe9dab4), 630, { rough: 0.03, cell: 0.6 });
    for (const e of [-1, 1]) stoneBlock(t, frame(v3(e * (w / 2 + 0.42), H / 2, -0.5)), 0.62, H, 1.1, shade(0xdfd0ac, e), 632 + e, { rough: 0.04, cell: 0.6 });
    const zf = 0.32 + L + 0.12; b.slab(mat, -w / 2 - 0.08, w / 2 + 0.08, 0, SILL - 0.12, -1.0, zf, c(5), { bev: 0.03 }); for (const e of [-1, 1]) b.slab(mat, e * (w / 2 + 0.02) - 0.07, e * (w / 2 + 0.02) + 0.07, SILL - 0.12, SILL - 0.04, 0.05, zf, c(6 + e), { bev: 0.02 });
    const m = far ? 3 : 8; for (let i = 0; i < m; i++) b.within(frame(v3(0, SILL - 0.06, lerp(-0.85, zf - 0.12, i / (m - 1))), 0, 0, Math.PI / 2), () => b.lathe(k.x.m.wood, [[0.001, -w / 2 + 0.06], [0.058, -w / 2 + 0.06], [0.058, w / 2 - 0.06], [0.001, w / 2 - 0.06]], far ? 6 : 12, () => shade(0xcfa06c, i)));
  });
  // Ammonshorn und Auerochse: große Tafeln, mit jeder Stufe größer und reicher gefasst
  const plate = (a: number, j: number, W: number, Hp: number, tint: number, seed: number, fn: () => void) => { const e = benches(T)[j]; b.within(frame(at(a, e.r + bay(T, a, j), e.y).addScaledVector(pol(a, 1, 0), -0.18), a + Math.PI), () => {
    stoneBlock(t, frame(v3(0, Hp / 2, -0.4)), W, Hp, 0.9, new THREE.Color(tint), seed, { rough: 0.02, round: 0.08, cell: 0.6 }); b.within(frame(v3(0, Hp / 2, 0.07)), fn); rim(k, n, W, Hp, seed);
  }); };
  const A0 = q(T).ammo, S = 1.75 + T * 0.18; plate(Math.PI + 0.34, low, A0 * 2.75, A0 * 2.5, 0xe6d0a0, 610, () => { ammonite(t, A0, 611); });
  plate(Math.PI - 0.5, low + 1, S * 1.5, S * 1.05, 0xf4ead2, 612, () => { if (T === 2) paint(t, 'aurochs', S, (x, y) => v3(x, y + 0.02, 0.014), () => v3(0, 0, 1), OCHRE); else relief(t, 'aurochs', S, (x, y) => v3(x, y + 0.02, 0.012), v3(0, 0, 1), new THREE.Color([0xb5482c, 0xc4703c, 0xb8863a][T - 3]), 0.62); });
}
/** Fassung einer Tafel: Balken aus dem Stein der Zeit, ab der Antike mit Giebel, zuletzt mit Messingrand. */
function rim(k: Kits, n: number, W: number, H: number, seed: number) {
  const { b, far } = k, { mat, c } = stoneOf(k, n), e = 0.16, z = 0.17, [mm, mc] = fitting(k, n), red = n === 3 ? new THREE.Color(B.RED) : null;
  for (const s of [-1, 1]) b.slab(mat, s > 0 ? W / 2 - e : -W / 2, s > 0 ? W / 2 : -W / 2 + e, 0, H, -0.1, z, red ?? c(seed + s), { bev: 0.03 });
  b.slab(mat, -W / 2 - 0.14, W / 2 + 0.14, H, H + 0.2, -0.3, z + 0.1, c(seed + 5), { bev: 0.03, under: true }); b.slab(mat, -W / 2 - 0.1, W / 2 + 0.1, 0, 0.14, -0.1, z + 0.08, c(seed + 6), { bev: 0.03 });
  if (n > 3) { const h = W * 0.2; b.tri(mat, v3(-W / 2 - 0.1, H + 0.2, z), v3(W / 2 + 0.1, H + 0.2, z), v3(0, H + 0.2 + h, z), c(seed + 7), 1.2); for (const s of [-1, 1]) b.beam(mat, v3(s * (W / 2 + 0.14), H + 0.24, -0.06), v3(0, H + 0.3 + h, -0.06), 0.5, 0.14, c(seed + 8 + s), { bevel: 0.1 }); }
  if (n === 6 || n === 4) b.blob(mm, v3(0, H + 0.2 + W * 0.2 + 0.2, 0), 0.16, 0.16, 0.16, mc, 1, 1, 0, far ? 6 : 14, far ? 4 : 9);
  if (n === 6) for (const s of [-1, 1]) b.block(mm, s * (W / 2 - e - 0.03), H / 2, z - 0.05, 0.05, H - 0.2, 0.06, mc, 'y', 0.1);
}

function crown(k: Kits, T: number) {
  const { t, b, far } = k, tp = topOf(T), g = 1 + (T - 2) * 0.05, up = (a: number, r: number) => land(T, a, r, -0.12);
  fir(t, up(Math.PI - 0.62, tp + 0.15), 4.6 * g, 1.35, 62000); fir(t, up(Math.PI + 0.5, tp + 0.15), 3.9 * g, 1.15, 62100); fir(t, up(-1.98, 12.2), 3.4 * g, 1.0, 62200);
  leafTree(t, up(Math.PI + 0.02, tp + 0.15), 3.9 * g, 1.45, 62300, { leaves: 1000, farLeaves: 120, tones: HAZEL_LEAF });
  for (const [i, [a, r, w, h]] of ([[1.95, 11.3, 0.6, 0.75], [2.3, 10.6, 0.7, 0.8], [2.75, 11.9, 0.7, 0.8], [-2.9, 11.4, 0.7, 0.8], [-2.35, 11.6, 0.6, 0.75], [1.62, 11.8, 0.55, 0.7]] as const).entries()) bush(t, up(a, Math.max(r, tp + 0.2)), w, h, 62400 + i * 50, { leaves: far ? 0 : 240, fruit: i % 3 === 1 ? [0xd0303a] : undefined, fruits: 10 });
  for (const [i, [a, r, s]] of ([[-1.86, 11.6, 0.5], [1.42, 12.0, 0.5]] as const).entries()) boulder(t, land(T, a, r, s * 0.2), s, s * 0.7, s * 0.85, 62700 + i, { moss: 1 });
  for (let i = 0; i < 210; i += far ? 7 : 1) {
    const s = 62800 + i * 3, a = 1.5 + hash01(s) * 3.0, l = Math.max(0, benches(T).slice(q(T).low).filter((e) => lean(a) > e.from + 0.2).length), r = lerp(q(T).hole - 0.3 + 0.55 * l + 0.5, 12.8, Math.pow(hash01(s + 1), 1.4)), p = land(T, a, r, -0.04), f = hash01(s + 2);
    if (l) b.within(frame(v3(0, p.y, 0)), () => tuft(b, t.m.parts, p.x, p.z, 0.2 + hash01(s + 1) * 0.18, i * 9, f > 0.92 ? 0xe0503a : f > 0.8 ? 0xfaf4e4 : f > 0.74 ? 0x8a8ce8 : undefined));
  }
  benches(T).slice(q(T).low).forEach((e, j) => { for (let i = 0; i < 2; i++) { const a = Math.PI + (i ? -1 : 0.75) * (Math.PI - e.from - 0.35) * (0.55 + hash01(j * 3 + i) * 0.4); fern(t, at(a, e.r + 0.42, e.y + e.h), 0.36, 62900 + j * 9 + i); } });
}

// ── In der Grube und am Rand ────────────────────────

/** Säule, die auf Rollen auf ihren Abtransport wartet, mit jeder Stufe länger: Pfosten, Säule mit Kapitell, Bündelpfeiler, Obelisk. */
function column(k: Kits, T: number) {
  const { b, t, x, far } = k, L = 2.7 + (T - 2) * 0.4, r = 0.36 + T * 0.03, c = (s: number) => shade(LIME[s % 4], s, 0.05), y = 0.2 + r;
  for (let i = 0; i < 5; i++) b.within(frame(v3(lerp(-L / 2 + 0.3, L / 2 - 0.3, i / 4), 0.1, 0), 0, Math.PI / 2), () => b.lathe(x.m.wood, [[0.001, -0.75], [0.1, -0.75], [0.1, 0.75], [0.001, 0.75]], far ? 6 : 12, () => shade(0xc49a6a, i)));
  if (T === 2) { stoneBlock(t, frame(v3(0, y, 0)), L, r * 2, r * 1.9, c(2), 63200, { rough: 0.02, cell: 0.6 }); if (!far) paint(t, 'spiral', 0.62, (px, z) => v3(px, y + r + 0.02, -z), () => v3(0, 1, 0), OCHRE); return; }
  if (T === 5) { b.beam(t.m.stone, v3(-L / 2, y, 0), v3(L / 2 - 0.5, y, 0), r * 2, r * 2, c(2), { w1: r * 1.4, h1: r * 1.4, bevel: 0.03 }); b.beam(t.m.stone, v3(L / 2 - 0.5, y, 0), v3(L / 2, y, 0), r * 1.4, r * 1.4, c(3), { w1: 0.02, h1: 0.02, bevel: 0 }); return; }
  b.within(frame(v3(0, y, 0), 0, 0, -Math.PI / 2), () => {
    b.lathe(t.m.stone, [[0.001, -L / 2], [r * 0.98, -L / 2], [r, -L / 2 + 0.1], [r * 0.9, -L / 2 + 0.2], [r * 0.78, L / 2 - 0.45], [r * 0.86, L / 2 - 0.36], [r * 1.02, L / 2 - 0.12], [r * 1.02, L / 2], [0.001, L / 2]], far ? 9 : 24, (a, i) => c(i > 5 ? 2 : Math.floor(a) % 2));
    if (T === 4 && !far) for (let i = 0; i < 4; i++) { const p = pol((i / 4) * TAU + 0.78, r * 0.86, 0); b.tube(t.m.stone, [p.clone().setY(-L / 2 + 0.16), p.clone().multiplyScalar(0.92).setY(L / 2 - 0.36)], [r * 0.26, r * 0.23], c(i), 8); }
  });
}
function pit(k: Kits, T: number) {
  const { b, t, x, far } = k, n = style(T), { D, floor, low } = q(T), F = -D, Fk = foot(T), gap = (p: V, r: number) => { const [z, s] = lane(p.x, p.z); return !(z > 0 && z < track1(T).s.stops[1][1] + 1.6 && Math.abs(s) < 1.15 + r); };
  inclineStone(k, track1(T), 6400, track1(T).s.stops[1][1] + CART.L / 2 + 0.25);
  b.within(frame(Fk.clone().setY(F), 0).multiply(new THREE.Matrix4().makeScale(q(T).crane, q(T).crane, q(T).crane)), () => craneFoot(k, n));
  b.within(frame(at(T === 4 ? -0.74 : -0.42, floor * 0.66, F), T === 4 ? -0.1 : 0.18), () => column(k, T));
  // Gespaltener Block mit einer Reihe Keile, hinter der Bahn
  b.within(frame(at(-2.55, floor * 0.68, F), 0.3), () => wedgeRow(k.t, 1.25 + T * 0.08, 1.0 + T * 0.12, 1.3 + T * 0.1, 63100));
  rubble(t, at(2.7, floor * 0.82, F), 0.75, 0.6, far ? 24 : 34, 63300); rubble(t, at(0.9, floor * 0.84, F), 0.65, 0.45, 20, 63350);
  chips(t, 130, (i) => { const p = at(hash01(i + 635) * TAU, Math.sqrt(hash01(i + 835)) * (floor - 0.4), F); return gap(p, 0) ? p : null; }, 63500, 0.06);
  // Leitern von Stufe zu Stufe, vorn rechts
  const L = benches(T); for (let j = 0; j < low; j++) { const a = 0.42 + j * 0.2, r0 = (j ? L[j].r : floor) - 0.72 + bay(T, a, j), r1 = L[j].r + bay(T, a, j) - 0.06; ladder(t, x, at(a, r0 + (j ? 0.18 : 0), L[j].y), at(a, r1, L[j].y + L[j].h + 0.45), v3(Math.cos(a), 0, -Math.sin(a)), 63600 + j * 20); }
}
/** Hütte der Steinhauer vorn links: offene Halle mit Werkzeug und einem Kapitell in Arbeit. */
const HUT_A = -0.6, HUT: House[] = [{ w: 3.5, d: 1.8, H: 2.2, bays: 3, seed: 6500 }, { w: 3.8, d: 1.8, H: 2.75, rise: 0.4, bays: 3, seed: 6600 }, { w: 4.0, d: 1.75, H: 2.8, rise: 1.2, bays: 3, seed: 6700 }, { w: 4.2, d: 1.75, H: 2.9, bays: 3, seed: 6800 }];
const hutAt = (T: number) => pol(HUT_A, [9.35, 9.45, 9.6, 9.6][T - 2], 0);
function hut(k: Kits, T: number) {
  const n = style(T), o = HUT[T - 2], { b, x, a, far } = k, y = FLOOR[n], z = -o.d / 2 + 0.32, wood = x.m.wood;
  b.within(frame(hutAt(T), HUT_A), () => {
    house(k, n, { ...o, porch: o.d - 0.16, blind: true, doors: [] });
    b.block(wood, 0, y + 1.42, z - 0.08, o.w - 0.8, 0.12, 0.1, shade(0x9a6f48, 1), 'x', 0.1);
    const N = far ? 3 : 5 + T; for (let i = 0; i < N; i++) tool(b, a.m, frame(v3(lerp(-o.w / 2 + 0.55, o.w / 2 - 0.55, i / (N - 1)), y + 0.1, z + 0.06), 0, -0.12), (['pick', 'hammer', 'saw'] as const)[i % 3], 0.85, 6520 + i, T === 2 ? B.BRONZE : undefined);
    const { mat, c } = stoneOf(k, n); b.slab(mat, -0.34, 0.34, y, y + 0.42, 0.0, 0.62, c(3), { bev: 0.03 }); b.within(frame(v3(0, y + 0.42, 0.31)), () => b.lathe(x.m.stone, [[0.18, 0], [0.18, 0.12], [0.22, 0.16], [0.32, 0.36], [0.34, 0.4], [0.34, 0.5], [0.001, 0.5]], far ? 8 : 20, (q0) => shade(0xf2e6cc, Math.floor(q0 * 2), 0.05)));
  });
}
const PIERS = [0.02, 0.32].map((a) => pol(a, 10.75, 0)), LAMPS = [-0.24, 1.36].map((a) => pol(a, 10.55, 0));
function rimGround(k: Kits, T: number) {
  const { b, t, x } = k, n = style(T), { hole } = q(T);
  hut(k, T); b.within(frame(C), () => ringWall(k, n, hole + 0.28, -0.98, 1.24, 4 + T, 6900, 0.5));
  // Fertige Quader am Rand, jede Stufe mehr
  const rows = [[3, 2], [3, 3, 2], [3, 3, 3], [4, 4, 3, 2]][T - 2], size: [number, number, number] = [0.72, 0.44, 0.6];
  blockStack(t, x, pol(0.72, 10.35, 0), 0.72, rows, size, 64100); blockStack(t, x, pol(1.05, 10.3, 0), 1.05, rows.slice(T > 3 ? 0 : 1), size, 64150);
  if (T > 2) blockStack(t, x, pol(1.62, 10.45, 0), 1.62, [2, 2], size, 64180);
  for (const [i, p] of PIERS.entries()) { pier(k, n, p, 1.9 + T * 0.18, 0.42 + T * 0.03, 6950 + i, true); b.within(frame(p.clone().setY(1.9 + T * 0.18 - (n === 3 ? 0 : 0)), 0.3 + i), () => stoneBlock(t, frame(v3(0, 0.2, 0)), 0.42, 0.4, 0.42, new THREE.Color(0xf2e6cc), 6960 + i, { rough: 0.01, cell: 0.6 })); }
  for (const [i, p] of LAMPS.entries()) light(k, n, p, 6970 + i);
  rubble(t, pol(-1.72, 10.1, 0), 0.8, 0.6, 26, 64410);
  if (T > 2) b.within(frame(pol(0.17, 10.75, 0), 0.17), () => way(k, n, -1.1, 1.1, -10.75 + hole + 1.6, 0.1, 6980));
}
function ground(k: Kits, T: number) {
  const { hole } = q(T), rim = (a: number) => 11.05 + 0.16 * Math.sin(a * 5 + 1) + (soft(Math.cos(a) * 6 + 10, Math.sin(a) * 6 + 10, 601) - 0.5) * 0.5, d = (x: number, z: number) => Math.hypot(x - C.x, z - C.z);
  yard(k.t, R, rim, (x, z, c) => { c.lerp(new THREE.Color(0xe6d4ac), 0.55 * (1 - smoothstep(d(x, z), hole, hole + 2.6))); }, 0.6, (x, z) => smoothstep(d(x, z), hole + 0.02, hole + 0.3) * 2);
  dressYard(k.t, R, rim, 110, 110, (x, z) => { const [s, e] = lane(x, z); return d(x, z) > hole + 0.5 && lean(Math.atan2(x - C.x, z - C.z)) < 1.3 && !(s > -1.7 && Math.abs(e) < 1.6) && hutAt(T).distanceTo(v3(x, 0, z)) > 2.3; });
}

// ── Stufen ──────────────────────────────────────────

const build = (T: number) => (k: Kits) => { ground(k, T); rock(k, T); wall(k, T); crown(k, T); pit(k, T); rimGround(k, T); shuttleHouse(k, track1(T).s); };
const spots = (): StageSpec['work'] => {
  const h = pol(HUT_A, 10.95, 0), g = pol(0.17, 11.0, 0), e = pol(0.45, 10.7, 0), f = pol(-0.2, 11.0, 0);
  return [{ at: [e.x, e.z], face: 0.72 + 0.6, job: 'behaut die Quader am Stapel', path: [[g.x, g.z], [e.x, e.z]] }, { at: [h.x, h.z], face: HUT_A + Math.PI, job: 'holt Werkzeug aus der Hütte', path: [[g.x, g.z], [f.x, f.z], [h.x, h.z]] }];
};
const stage = (T: number, colors: [number, number]): StageSpec => ({
  key: `steinbruch-${T}`, distance: 78 + T * 3, build: build(T), moving: moving(T), work: spots(),
  fires: LAMPS.map((p) => lightFire(style(T), p)),
  flags: PIERS.map((p, i) => ({ at: p.clone().add(pol(0.17, 0, 0)).add(v3(i ? 0.42 : -0.42, 0, 0)), top: 3.4 + T * 0.25, len: 1.2, h: 0.6, dir: (i ? 1 : -1) as 1 | -1, color: colors[i] })),
  effects: (g, _d, anims) => {
    const hole = landHole(C, q(T).hole); live(hole); g.add(hole);
    // Beim Lösen des Blocks rieseln Splitter aus der Nische
    const f = rockFace(T), d = pol(PA, -1, 0), y = -q(T).D; pour(g, anims, [f.clone().setY(y + q(T).block[1] + 0.75), f.clone().addScaledVector(d, 0.25).setY(y + 0.75), f.clone().addScaledVector(d, 0.5).add(v3(0, 0, 0.75)).setY(y + 0.06)], { n: 16, size: 0.06, tones: LIME, time: 0.9, during: 4.5, width: 0.9, seed: 6990, age: (t) => cycle(t, CYCLE) - 1.4 });
  },
});
export const STEINBRUCH_STUFEN: Stages = { 2: stage(2, [B.RED, B.BLUE]), 3: stage(3, [A.RED, A.BLUE]), 4: stage(4, [0x3f7a45, 0xb5392f]), 5: stage(5, [0xb5392f, REN_BLUE]) };
