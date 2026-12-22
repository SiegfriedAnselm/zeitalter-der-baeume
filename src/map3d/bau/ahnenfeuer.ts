// Ahnenfeuer (Epoche 2, k_ancestor): kleiner Steinkreis auf einem flachen Rasenhügel. In der Mitte brennt das hohe Feuer der Ahnen,
// ringsum stehen bemalte Steine, hinten ein Steintor mit Opfertisch und Schädeln, vorn zwei geschnitzte Ahnenpfähle.
// Nachts glimmen die Spiralen auf den Steinen. Alles in Metern (Platz 3 m Radius), Vorderseite +Z.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { DetailModel } from './detail';
import { ancestor } from './haeuptlingshalle';
import { daubSpiral, jung, pot, type WallSurface } from './jungstein';
import { hash01, type BauKit } from './kit';
import { menhir } from './langhaus';
import { frame, PartBin, pol, range, shade, soft, TAU, v3 } from './teile';
import { boulder, dressYard, firewood, fireEffects, fireplace, flatStone, OCHRE, skull, UrzeitBuilder, urzeitMaterials, yard } from './urzeit';

const { smoothstep } = THREE.MathUtils;

const R = 2.92, FIRE_R = 0.6, HILL = 0.24;
const FIRE = v3(0, HILL - 0.02, 0.1);
/** Steine im Kreis: Winkel (0 = vorn), Höhe, Breite. */
const RING = [[0.98, 1.2, 0.33], [1.62, 1.65, 0.37], [2.28, 1.95, 0.38], [-0.98, 1.3, 0.34], [-1.62, 1.55, 0.36], [-2.28, 2.05, 0.4]] as const;
const RING_R = 2.2;
const rim = (a: number) => R - 0.2 + 0.08 * Math.sin(a * 4 + 1);
/** Hügel: in der Mitte eben, zum Rand hin weich auslaufend. */
const hill = (r: number) => HILL * (1 - smoothstep(r, 1.0, 2.55));

function stones(t: UrzeitBuilder): WallSurface[] {
  const x = jung(t);
  return RING.map(([a, h, w], i) => menhir(t, x, pol(a, RING_R, hill(RING_R) - 0.04), h, w, 2100 + i * 13, a + Math.PI, h > 1.5 ? 3 : 2));
}

function buildCircle(t: UrzeitBuilder) {
  const { b, m, hi } = t, x = jung(t);
  yard(t, R, rim, (px, z, c) => { c.lerp(new THREE.Color(0xe2c794), 0.4 * Math.exp(-Math.pow(px / 0.5, 2)) * smoothstep(z, 1, 2)); });
  // Rasenhügel, um das Feuer herum blank getreten
  const grass = new THREE.Color(0x8b9a4c), earth = new THREE.Color(0xc4a070), ash = new THREE.Color(0xb9aa98);
  b.grid(m.parts.mound, range(0, TAU, hi ? 60 : 16), hi ? range(0.001, 1, 18) : [0.001, 0.4, 0.7, 1], (a, k) => {
    const r = k * 2.6, px = Math.sin(a) * r, z = Math.cos(a) * r, n = soft(px * 2.2 + 20, z * 2.2 + 20, 401);
    const c = earth.clone().lerp(ash, 0.6 * Math.exp(-Math.pow((r - 0.65) / 0.3, 2))).lerp(grass, smoothstep(r + (n - 0.5) * 0.9, 1.25, 1.8) * (Math.abs(px) < 0.45 && z > 0 ? 0.1 : 0.75));
    return { p: v3(px, hill(r) + 0.02 * (hi ? n : 0.5) * (1 - k) + 0.012, z), uv: [px * 0.8, z * 0.8], c };
  }, { closed: true, flip: true });
  fireplace(t, FIRE, FIRE_R, 2000, 90);
  const faces = stones(t);
  // Steintor: zwei Pfeiler mit Deckstein, dazwischen der Opfertisch
  const door = (s: number) => v3(s * 0.62, 0.02, -2.12);
  for (const s of [-1, 1]) menhir(t, x, door(s), 2.1, 0.33, 2204 + s * 7, 0, 3);
  const lintel = boulder(t, v3(0, 2.13, -2.12), 1.12, 0.24, 0.36, 2221, { tint: 0xd4c4aa, moss: 0.7 });
  const front: WallSurface = (s, y, off = 0) => lintel(v3(s / 1.12, y / 0.24, 0.9), off - 0.045);
  for (const [i, s] of [-0.66, 0.66].entries()) daubSpiral(x, front, s, 0, 0.13, OCHRE, { dir: i ? -1 : 1, turns: 2 });
  b.within(frame(v3(0, 2.2, -1.79), 0, 0.12), () => skull(t, 1.35));
  for (const s of [-1, 1]) boulder(t, v3(s * 0.3, 0.2, -1.82), 0.15, 0.22, 0.2, 2230 + s);
  b.within(frame(v3(0, 0.38, -1.8)), () => flatStone(t, 0.6, 0.12, 0.34, shade(0xdccab0, 5), 2240));
  pot(x, 'bowl', 'red', v3(-0.34, 0.5, -1.72), 0.11, 2241); pot(x, 'jug', 'cream', v3(0.38, 0.5, -1.84), 0.3, 2242, { handles: 1 }); pot(x, 'kumpf', 'wave', v3(0.12, 0.5, -1.68), 0.13, 2243);
  // Ahnenpfähle am Zugang
  for (const s of [-1, 1]) b.within(frame(v3(s * 1.12, 0.02, 2.24)).multiply(new THREE.Matrix4().makeScale(0.48, 0.48, 0.48)), () => ancestor(t, v3(0, 0, 0), s * -0.2, s > 0 ? 1 : 0));
  // Trittsteine herauf, Feuerholz, Steinkranz am Fuß des Hügels
  for (const [i, z] of [2.62, 2.12, 1.62, 1.14].entries()) b.within(frame(v3((hash01(i + 5) - 0.5) * 0.16, hill(z) + 0.01, z), i), () => flatStone(t, 0.3, 0.07, 0.2, shade(0xdccab0, i), 2320 + i));
  firewood(t, pol(1.28, 1.42, hill(1.42)), 1.28, 5, 3, 0.55, 2330);
  const n = hi ? 34 : 12;
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 0.32) t.pebble(pol(a, 2.58 + hash01(i + 2340) * 0.08, 0.05), 0.13, 0.09, 0.11, 2350 + i); }
  return faces;
}

/** Eine Fassung des Ahnenfeuers. */
export function ahnenfeuerModel(kit: BauKit, far = false): THREE.Group {
  const m = urzeitMaterials(kit, far), t = new UrzeitBuilder(m, !far, far);
  buildCircle(t);
  dressYard(t, R - 0.04, rim, 40, 60, (x, z) => Math.hypot(x, z) > 2.5 && Math.abs(x) > 0.5);
  return t.b.build([m.soil, m.ember]);
}

/** Nachts: glimmende Spiralen über der Malerei der Steine. */
function nightSpirals(kit: BauKit, glow: number): THREE.Group {
  const m = urzeitMaterials(kit, false), b = new PartBin(), faces = stones(new UrzeitBuilder(urzeitMaterials(kit, true), false, true));
  faces.forEach((face, i) => {
    const [, h, w] = RING[i], n = h > 1.5 ? 3 : 2;
    for (let q = 0; q < n; q++) {
      const s0 = (q % 2 ? 0.16 : -0.14) * w, y0 = h * (0.3 + (q / n) * 0.52), r0 = w * (0.36 - q * 0.05), dir = q % 2 ? -1 : 1;
      const at = (k: number, side: number) => { const a = Math.PI / 2 + dir * k * TAU * 2.6, r = r0 * (1 - k * 0.92) + side * r0 * 0.13; return face(s0 + Math.cos(a) * r, y0 + Math.sin(a) * r, 0.1); };
      b.grid(m.flame, [-1, 1], range(0, 1, 44), (side, k) => ({ p: at(k, side), uv: [0, 0], c: new THREE.Color(0xffa050), a: 0.75 * glow }));
    }
  });
  const g = b.build([m.flame]);
  g.traverse((o) => { o.receiveShadow = false; });
  return g;
}

/** Ahnenfeuer fürs Spiel: Steinkreis in zwei Fassungen, dazu hohes Feuer, Funken und nachts leuchtende Zeichen. */
export function buildAhnenfeuer(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group(), model = new DetailModel(kit, 'ahnenfeuer-2', (far) => ahnenfeuerModel(kit, far), 48);
  live(model);
  g.add(model);
  fireEffects(g, daylight, anims, FIRE, FIRE_R * 1.45, 2000, { intensity: 10, range: 9 });
  if (daylight.nightGlow > 0.12) { const s = nightSpirals(kit, daylight.nightGlow); live(s); g.add(s); }
  return g;
}
