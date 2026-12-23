// Der Ahnenbaum am Hauptgebäude (Spieler, 22.12.2026): derselbe Baum in jeder Epoche, er wächst mit und wird am Ende gigantisch.
// Jede Stufe des Hauptgebäudes baut um ihn herum. Damit man ihn wiedererkennt, bleibt gleich: Standort (Hausmitte), Richtung der sieben
// großen Äste, rot-weiße Bemalung am Stamm und die Gaben in den Zweigen. Neu je Stufe: mehr Höhe, mehr Äste, ein weiterer Farbring, eigene Gaben.
// Höhenplan bis Stufe 10: `docs/GEBAEUDE-BAU.md`. Eine neue Stufe = eine neue Zeile in `STAGES`.
import * as THREE from 'three';
import { live, type Anim } from '../models';
import { hash01 } from './kit';
import { jung, pot } from './jungstein';
import { PAINT_WHITE, SUN, TEAL } from './krieger';
import { foliage, LEAF, type Lobe } from './natur';
import { frame, pol, range, shade, TAU, v3, type V } from './teile';
import { bark, BONE, OCHRE, ROPE, stroke, type UrzeitBuilder } from './urzeit';

interface TreeStage {
  /** Stammfuß, Gabelung und Dicke des Stamms unten/oben. */
  foot: number; fork: V; trunk: [number, number];
  /** Wipfel: Höhe und Radius der obersten Laubkugel. */
  top: [y: number, r: number];
  /** Kranz der sieben großen Äste: Abstand, Höhe, Höhenspiel, Laubradius, Zufall auf Abstand und Laub. */
  ring: { out: number; y: number; dy: number; r: number; jitter: [number, number] };
  /** Weitere Laubkugeln zwischen Kranz und Wipfel. */
  inner?: { n: number; out: number; y: number; r: number };
  limb: [number, number];
  leaves: [count: number, size: number];
  /** Farbringe am Stamm: Unterkante, Höhe, Farbe. */
  bands: Array<[y: number, h: number, color: number]>;
  /** Wurzeln, die aus dem Haus in den Hof laufen: Richtung, Austritt an der Wand, Ende, Dicke. */
  roots?: Array<{ a: number; from: number; y: number; to: number; r: number; /** Boden, auf dem die Wurzel ausläuft (Hof im Haus liegt höher). */ base?: number }>;
  /** Metallringe um den Stamm: Unterkante und Höhe. */
  rings?: Array<[y: number, h: number]>;
  /** Große Blätter der Fernfassung. */
  farLeaves?: number;
  /** So viel größer ist die oberste Laubkugel der Fernfassung (gleiche Gesamthöhe). */
  farTop?: number;
}

const STAGES: Record<number, TreeStage> = {
  1: {
    foot: 0.42, fork: v3(0.1, 8.05, -0.05), trunk: [0.66, 0.44], top: [10.35, 1.32], ring: { out: 1.95, y: 9.35, dy: 0.9, r: 0.98, jitter: [0.35, 0.3] },
    limb: [0.2, 0.07], leaves: [3300, 0.33], bands: [[7.285, 0.14, OCHRE], [7.425, 0.14, PAINT_WHITE]],
  },
  2: {
    foot: 0.42, fork: v3(0.14, 10.35, -0.07), trunk: [1.02, 0.7], top: [13.55, 1.75], ring: { out: 3.15, y: 12.0, dy: 1.4, r: 1.5, jitter: [0.55, 0.4] },
    inner: { n: 5, out: 1.7, y: 13.0, r: 1.2 }, limb: [0.33, 0.11], leaves: [4900, 0.44],
    bands: [[9.0, 0.17, OCHRE], [9.17, 0.5, PAINT_WHITE], [9.67, 0.17, OCHRE]],
    roots: [{ a: 0.74, from: 4.3, y: 1.0, to: 7.7, r: 0.34 }, { a: -0.7, from: 4.3, y: 1.2, to: 7.9, r: 0.38 }, { a: 2.46, from: 4.3, y: 1.1, to: 7.6, r: 0.36 }, { a: -2.5, from: 4.3, y: 0.9, to: 7.5, r: 0.32 }],
  },
  3: {
    foot: 0.6, fork: v3(0.18, 11.9, -0.09), trunk: [1.46, 1.0], top: [16.85, 2.2], ring: { out: 4.1, y: 14.5, dy: 2.2, r: 1.6, jitter: [0.9, 0.5] },
    inner: { n: 5, out: 2.2, y: 16.0, r: 1.35 }, limb: [0.48, 0.15], leaves: [6200, 0.54], farLeaves: 620,
    bands: [[7.2, 0.2, OCHRE], [7.4, 0.62, PAINT_WHITE], [8.02, 0.2, OCHRE], [9.6, 0.34, 0x4a869e]],
    rings: [[3.3, 0.3], [6.55, 0.34], [8.75, 0.3], [10.6, 0.4]],
    roots: [
      ...[0.55, 1.5, 2.55, 3.6, 4.7, 5.75].map((a, i) => ({ a, from: 1.2, y: 1.6 + (i % 3) * 0.2, to: 3.0 + (i % 2) * 0.35, r: 0.4, base: 0.6 })),
      { a: 0.66, from: 8.75, y: 0.62, to: 10.5, r: 0.36 }, { a: -0.64, from: 8.65, y: 0.7, to: 10.6, r: 0.4 },
    ],
  },
  4: {
    foot: 1.3, fork: v3(0.22, 14.6, -0.11), trunk: [1.9, 1.32], top: [20.4, 2.75], ring: { out: 4.8, y: 17.9, dy: 2.8, r: 2.0, jitter: [1.0, 0.6] },
    inner: { n: 5, out: 2.7, y: 19.5, r: 1.7 }, limb: [0.64, 0.2], leaves: [5100, 0.76], farLeaves: 480, farTop: 0.75,
    bands: [[9.7, 0.24, OCHRE], [9.94, 0.78, PAINT_WHITE], [10.72, 0.24, OCHRE], [12.1, 0.4, 0x4a869e], [13.35, 0.4, 0x9c4470]],
    rings: [[4.3, 0.36], [8.7, 0.4], [11.4, 0.36], [12.75, 0.34], [14.0, 0.42]],
    roots: [
      ...[0.3, 1.2, 2.1, 3.05, 4.0, 4.95, 5.85].map((a, i) => ({ a, from: 1.6, y: 1.9 + (i % 3) * 0.25, to: 2.75 + (i % 2) * 0.2, r: 0.5, base: 1.3 })),
      { a: 1.0, from: 8.9, y: 0.9, to: 10.9, r: 0.42 }, { a: -1.04, from: 8.8, y: 1.0, to: 10.9, r: 0.45 },
    ],
  },
  // Mittelalter: Der helle Ring sitzt über der Plattform am Stamm (11,6 m), neu ist der grüne Ring
  5: {
    foot: 0.5, fork: v3(0.27, 18.9, -0.14), trunk: [2.4, 1.62], top: [26.2, 3.1], ring: { out: 5.42, y: 22.9, dy: 3.4, r: 2.4, jitter: [1.1, 0.6] },
    inner: { n: 6, out: 3.3, y: 25.0, r: 2.0 }, limb: [0.8, 0.25], leaves: [6200, 0.86], farLeaves: 600, farTop: 0.45,
    bands: [[13.5, 0.28, OCHRE], [13.78, 0.95, PAINT_WHITE], [14.73, 0.28, OCHRE], [15.85, 0.46, 0x4a869e], [16.85, 0.46, 0x9c4470], [17.85, 0.46, 0x4f8f5a]],
    rings: [[4.6, 0.42], [9.2, 0.42], [15.25, 0.38], [16.4, 0.36], [17.4, 0.36], [18.4, 0.42]],
    roots: [
      ...[0.25, 2.2, 3.0, 3.8, 4.6, 5.4].map((a, i) => ({ a, from: 2.0, y: 1.7 + (i % 3) * 0.25, to: 3.1 + (i % 2) * 0.25, r: 0.6, base: 0.5 })),
    ],
  },
  // Renaissance: Treppe und Plattform bleiben auf ihrer Höhe, neu ist der sonnengelbe Ring; Laternen hängt `palazzo.ts` in die Äste
  6: {
    foot: 0.5, fork: v3(0.33, 20.6, -0.17), trunk: [2.85, 2.05], top: [31.9, 3.7], ring: { out: 5.6, y: 25.3, dy: 4.4, r: 2.7, jitter: [0.75, 0.4] },
    inner: { n: 6, out: 3.9, y: 29.0, r: 2.8 }, limb: [1.0, 0.32], leaves: [5250, 0.97], farLeaves: 600, farTop: 0.5,
    bands: [[14.2, 0.3, OCHRE], [14.5, 1.0, PAINT_WHITE], [15.5, 0.3, OCHRE], [16.6, 0.42, 0x4a869e], [17.5, 0.42, 0x9c4470], [18.4, 0.42, 0x4f8f5a], [19.3, 0.42, 0xe8b03c]],
    rings: [[4.8, 0.46], [9.3, 0.46], [16.05, 0.36], [17.12, 0.3], [18.02, 0.3], [18.92, 0.3], [19.85, 0.4]],
    roots: [
      ...[0.25, 2.2, 3.0, 3.8, 4.6, 5.4].map((a, i) => ({ a, from: 2.4, y: 1.8 + (i % 3) * 0.25, to: 3.45 + (i % 2) * 0.2, r: 0.68, base: 0.5 })),
    ],
  },
};

/** Stamm der Stufe `stage` in Höhe `y`: Mitte und Radius, für Treppen und Plattformen am Baum. */
export function trunkAt(stage: number, y: number): { x: number; z: number; r: number } {
  const S = STAGES[stage], k = (y - S.foot) / (S.fork.y - S.foot);
  return { x: S.fork.x * k, z: S.fork.z * k, r: S.trunk[0] + (S.trunk[1] - S.trunk[0]) * k };
}

/** Der Ahnenbaum in der Größe von Stufe `stage`; Ursprung = Hausmitte am Boden. */
export function ancestorTree(t: UrzeitBuilder, stage: number, metal: THREE.Material = t.m.stone) {
  const { m, hi } = t, S = STAGES[stage], { fork, foot, ring, bands } = S, x = jung(t), e = 0.005;
  t.log(v3(0, foot, 0), fork, S.trunk[0], S.trunk[1], {
    tint: shade(0xc8a07a, 3), seed: 310, seg: stage > 1 ? 24 : 16, rings: 14, bend: 0.06, knots: stage > 2 ? 0 : 3,
    stops: hi ? [...new Set(bands.flatMap(([y, h]) => [y, y + h]).map((y) => +(y - foot).toFixed(3)))].flatMap((y) => [y - e, y + e]) : [],
    paint: (y) => { const q = bands.find(([y0, h]) => y + foot > y0 && y + foot < y0 + h); return q ? new THREE.Color(q[2]) : null; },
  });
  if (!hi && stage > 2) for (const [y, h, c] of bands) {
    // Von weitem tragen schmale Reifen die Bemalung
    const k = (y - foot) / (fork.y - foot), R = (S.trunk[0] + (S.trunk[1] - S.trunk[0]) * k) * 1.04;
    t.b.within(frame(fork.clone().multiplyScalar(k).setY(y)), () => t.b.lathe(m.stone, [[R, 0], [R * 0.99, h]], 24, () => new THREE.Color(c)));
  }
  const lobes: Lobe[] = [{ p: v3(0, S.top[0], 0), r: S.top[1] + (hi || stage < 2 ? 0 : S.farTop ?? (stage > 2 ? 0.4 : 0.14)) }];
  for (let i = 0; i < 7; i++) lobes.push({ p: pol((i / 7) * TAU + 0.4, ring.out + hash01(i + 330) * ring.jitter[0], ring.y + (hash01(i + 340) - 0.4) * ring.dy), r: ring.r + hash01(i + 320) * ring.jitter[1] });
  for (let i = 1; i < 8; i++) t.log(fork.clone().add(v3(0, -0.25, 0)), lobes[i].p.clone().add(v3(0, 0.1, 0)), S.limb[0], S.limb[1], { tint: bark(350 + i), seed: 350 + i, seg: stage > 1 ? 11 : 8, rings: stage > 1 ? 6 : 4, bend: 0.12 * (stage > 1 ? 1.6 : 1) });
  t.log(fork.clone().add(v3(0, -0.2, 0)), v3(0, S.top[0] + 0.05, 0), S.limb[0] * 1.2, S.limb[1] * 1.15, { tint: bark(360), seed: 360, seg: 8, rings: 4, bend: 0.1 });
  const q = S.inner;
  if (q) for (let i = 0; i < q.n; i++) lobes.push({ p: pol((i / q.n) * TAU + 1.1, q.out + hash01(i + 345) * 0.3, q.y + (hash01(i + 346) - 0.5) * 0.7), r: q.r + hash01(i + 347) * 0.25 });
  foliage(t, lobes, S.leaves[0], S.leaves[1], LEAF, 370, S.farLeaves ?? (stage > 1 ? 640 : 0));
  S.roots?.forEach((r, i) => t.b.within(frame(v3(0, r.base ?? 0, 0)), () => root(t, r, 420 + i * 9)));
  for (const [y, h] of S.rings ?? []) {
    // Getriebenes Bronzeband mit Wülsten und Nieten
    const k = (y - foot) / (fork.y - foot), R = (S.trunk[0] + (S.trunk[1] - S.trunk[0]) * k) * 1.05, C = fork.clone().multiplyScalar(k).setY(y), bronze = new THREE.Color(0xe0a860);
    t.b.within(frame(C), () => {
      t.b.lathe(metal, [[R - 0.2, 0], [R + 0.05, 0], [R + 0.08, 0.04], [R + 0.03, 0.08], [R + 0.03, h - 0.08], [R + 0.08, h - 0.04], [R + 0.05, h], [R - 0.2, h]], 28, () => bronze);
      if (hi) for (let i = 0; i < 12; i++) t.b.blob(metal, pol((i / 12) * TAU, R + 0.035, h / 2), 0.05, 0.05, 0.05, new THREE.Color(0xf0c070), i, 1, 0, 7, 4);
    });
  }
  if (!hi) return;
  // Gaben an den Ästen: Knochen, Muscheln und Stoffstreifen, ab der Jungsteinzeit auch kleine bemalte Gefäße
  const k = stage > 1 ? 1.35 : 1;
  for (let i = 0; i < (stage > 1 ? 28 : 16); i++) {
    const L = lobes[1 + (i % 7)], a = Math.atan2(L.p.x, L.p.z) + (hash01(i + 380) - 0.5) * 0.7, p = pol(a, (1.5 + hash01(i + 390) * 0.9) * (ring.out / 1.95), L.p.y - L.r * 0.72), len = (0.3 + hash01(i + 400) * 0.45) * k, end = p.clone().add(v3(0, -len, 0));
    t.tube(m.rope, [p, end], 0.009 * k, v3(1, 0, 0), shade(ROPE, i), { sides: 3 });
    if (stage > 1 && i % 6 === 1) pot(x, i % 12 === 1 ? 'jar' : 'kumpf', (['cream', 'red', 'wave'] as const)[i % 3], end.clone().add(v3(0, -0.24, 0)), 0.26, 410 + i);
    else if (stage > 2 && i % 3 === 0) t.b.within(frame(end, i, Math.PI / 2), () => t.b.lathe(metal, [[0.001, -0.012], [0.17, -0.012], [0.18, 0], [0.15, 0.016], [0.06, 0.012], [0.05, 0.035], [0.001, 0.04]], 14, () => new THREE.Color(0xf0bc68)));
    else if (i % 2) t.b.blob(m.stone, end.clone().add(v3(0, -0.05, 0)), 0.045 * k, 0.06 * k, 0.045 * k, shade(i % 3 ? BONE : SUN, i, 0.08), i, 1, 0.05, 8, 6);
    else for (const s of [-1, 1]) t.blade(m.hide, end, v3(s * 0.12, -1, 0).normalize(), 0.42 * k, 0.07 * k, v3(0.4, 0.2, 1), new THREE.Color([OCHRE, PAINT_WHITE, TEAL][i % 3]), 1, 1);
  }
  // Spiralen auf dem breiten weißen Ring
  if (stage > 1) { const [y0, h] = bands[1], R = S.trunk[1] * 1.17; for (let i = 0; i < 9; i++) stroke(t, range(0, 1, 30).map((f) => { const w = f * TAU * 1.9, r = 0.19 * (1 - f * 0.9); return pol((i / 9) * TAU + (Math.cos(w) * r) / R, R, y0 + h / 2 + Math.sin(w) * r); }), (p) => v3(p.x, 0, p.z).normalize(), 0.045, OCHRE); }
}

/** Einzelne Blätter lösen sich aus der Krone, trudeln zu Boden und verschwinden; Ursprung wie beim Baum. */
export function fallingLeaves(g: THREE.Object3D, anims: Anim[], o: { r: number; from: number; to: number; n: number; size: number }) {
  const S = o.size, geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -S, S * 0.42, 0.04 * S, 0, 0, 0, S, 0, 0, -S, 0, 0, S, -S * 0.42, 0.04 * S, 0], 3)); geo.computeVertexNormals();
  const inst = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9, envMapIntensity: 0.7 }), o.n), m = new THREE.Object3D();
  for (let i = 0; i < o.n; i++) inst.setColorAt(i, shade([0x93b552, 0xc9b04a, 0x7fa545, 0xd99a45][i % 4], i, 0.1));
  inst.frustumCulled = false; live(inst); g.add(inst);
  const step = (t: number) => {
    for (let i = 0; i < o.n; i++) {
      const T = 11 + hash01(i + 5) * 6, q = t / T + hash01(i + 9), run = Math.floor(q), k = q - run, id = i * 17 + (run % 97) * 5, a = hash01(id) * TAU, r = o.r * (0.35 + 0.65 * Math.sqrt(hash01(id + 1))), w = t * (1.1 + hash01(i) * 0.7) + i;
      m.position.set(Math.sin(a) * r + Math.sin(w) * 0.55, o.from + (o.to - o.from) * k, Math.cos(a) * r + Math.cos(w * 0.8) * 0.45);
      m.rotation.set(0.7 * Math.sin(w * 1.3), w * 0.6, 0.7 * Math.cos(w));
      m.scale.setScalar(Math.min(1, k * 12, (1 - k) * 12)); m.updateMatrix(); inst.setMatrixAt(i, m.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  };
  step(0);
  anims.push(step);
}

/** Mächtige Wurzel: tritt aus der Hauswand, läuft im Bogen in den Hof und taucht in die Erde. */
function root(t: UrzeitBuilder, r: NonNullable<TreeStage['roots']>[number], seed: number) {
  const { m, hi } = t, tone = shade(0xc99a6c, seed), arm = (a1: number, to: number, r0: number, k0: number, s: number) => {
    const at = (k: number) => pol(r.a + (a1 - r.a) * k + 0.07 * Math.sin(k * 5 + s), r.from - 0.5 + (to - r.from + 0.5) * k, r.y * Math.pow(1 - k, 1.7) + 0.12 * Math.sin(k * 7 + s) * (1 - k) - 0.1 * k);
    t.tube(m.wood, range(k0, 1, hi ? 10 : 4).map(at), (k) => r0 * (1 - 0.78 * k) * (1 + 0.1 * Math.sin(k * 13 + s)), v3(0, 1, 0), tone, { sides: hi ? 9 : 4, vScale: 1.1, uScale: 3 });
  };
  arm(r.a + 0.05, r.to, r.r, 0, seed);
  arm(r.a + 0.3, r.to - 0.5, r.r * 0.6, 0.32, seed);
  if (hi) arm(r.a - 0.26, r.to - 0.9, r.r * 0.55, 0.28, seed);
}
