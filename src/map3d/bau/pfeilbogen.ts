// Gemeinsame Teile für Bögen und Pfeile ab der Bronzezeit (zuerst Bogenbauer und Pfeilmacher), gedacht auch für Bogner und Schützen:
// Bogenstäbe, Pfeile mit Bronzespitze, ein Bogen, der sich beim Spannen wirklich biegt, und Teile, die viele Male zugleich unterwegs sind.
import * as THREE from 'three';
import { live, type Anim } from '../models';
import { BRONZE, RED, type BronzeMaterials } from './bronze';
import { hash01 } from './kit';
import { frame, range, shade, TAU, v3, type V } from './teile';
import type { UrzeitBuilder } from './urzeit';

const X = v3(1, 0, 0), Y = v3(0, 1, 0);
export const YEW = [0xe0a062, 0xd08c50, 0xecb476];
export const FLETCH = [0xc4472e, 0xfaf2e2, 0x4f9490, 0xeaa93a];
export const TIP = 0xffc868;

/** Schaft entlang Z, Mitte im Ursprung; Spitze bei +`len`/2. */
export function shaft(t: UrzeitBuilder, len: number, r: number, seed: number) {
  t.tube(t.m.wood, [v3(0, 0, -len / 2), v3(0, 0, len / 2)], r, X, shade(0xf0c890, seed, 0.07), { sides: t.hi ? 6 : 3, vScale: 1.1 });
}
/** Bronzespitze mit zwei Schneiden am Ende eines Schafts (Tülle bei z). */
export function bronzeTip(t: UrzeitBuilder, m: BronzeMaterials, z: number, k = 1) {
  const c = new THREE.Color(TIP);
  if (t.hi) t.tube(m.bronze, [v3(0, 0, z - 0.03 * k), v3(0, 0, z + 0.04 * k)], (q) => (0.021 - 0.006 * q) * k, X, new THREE.Color(BRONZE), { sides: 6 });
  t.b.within(frame(v3(0, 0, z + 0.02 * k)), () => { const p = [v3(0, 0, 0), v3(0.045 * k, 0, 0.012 * k), v3(0, 0, 0.13 * k), v3(-0.045 * k, 0, 0.012 * k)], r = 0.014 * k; for (const s of [-1, 1]) for (const [a, b] of [[p[1], p[2]], [p[2], p[3]], [p[3], p[0]], [p[0], p[1]]]) { const mid = v3(0, s * r, 0.04 * k), n = b.clone().sub(a).cross(mid.clone().sub(a)).normalize(); const up = n.y * s > 0; for (const e of up ? [a, b, mid] : [b, a, mid]) t.b.vertex(m.bronze, e, up ? n : n.clone().negate(), 0, 0, c); } });
}
/** Drei Federn rund um den Schaft, zwischen `z0` (Ende) und `z1`. */
export function fletching(t: UrzeitBuilder, z0: number, z1: number, r: number, color: number, h = 0.05) {
  const { b, m, hi } = t, n = hi ? 5 : 1;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5, o = v3(Math.sin(a), Math.cos(a), 0), nrm = v3(o.y, -o.x, 0), c = shade(i ? color : 0xfff6e6, i, 0.05), at = (k: number, e: number) => o.clone().multiplyScalar(r + e * h * Math.pow(Math.sin(Math.PI * (0.12 + k * 0.8)), 0.6) * (1 - k * 0.5)).setZ(z0 + (z1 - z0) * k);
    for (let k = 0; k < n; k++) { const q = [at(k / n, 0), at((k + 1) / n, 0), at((k + 1) / n, 1), at(k / n, 1)]; for (const e of [0, 1, 2, 0, 2, 3]) b.vertex(m.plant, q[e], nrm, 0, 0, c, 0.92 + 0.12 * (k % 2)); }
  }
}
/** Garnwicklung, die die Federn hält. */
export function binding(t: UrzeitBuilder, z0: number, z1: number, r: number, color: number) {
  if (!t.hi) return;
  const n = 7 * 8;
  t.tube(t.m.rope, range(0, n, n).map((i) => { const a = (i / 8) * TAU; return v3(Math.sin(a) * (r + 0.004), Math.cos(a) * (r + 0.004), z0 + ((z1 - z0) * i) / n); }), 0.0055, v3(0, 0, 1), new THREE.Color(color), { sides: 3 });
}
/** Fertiger Pfeil entlang Z, Mitte im Ursprung, Spitze nach +Z. */
export function fineArrow(t: UrzeitBuilder, m: BronzeMaterials, local: THREE.Matrix4, len: number, seed: number, r = 0.012) {
  t.b.within(local, () => { shaft(t, len, t.hi ? r : r * 1.8, seed); if (t.hi) bronzeTip(t, m, len / 2); fletching(t, -len / 2 + 0.03, -len / 2 + 0.25, r, FLETCH[Math.floor(hash01(seed) * 4)], t.hi ? 0.05 : 0.07); binding(t, -len / 2 + 0.24, -len / 2 + 0.3, r, RED); });
}
/** Bund Pfeile, stehend, Federn nach oben; Ursprung = Boden. */
export function arrowBundle(t: UrzeitBuilder, m: BronzeMaterials, at: V, n: number, len: number, R: number, seed: number) {
  const k = t.hi ? n : Math.ceil(n / 4);
  for (let i = 0; i < k; i++) { const a = i * 2.4 + seed, q = Math.sqrt((i + 0.3) / k) * R, foot = at.clone().add(v3(Math.sin(a) * q * 0.7, 0.02, Math.cos(a) * q * 0.7)), top = foot.clone().add(v3(Math.sin(a) * q * 0.7, len * (0.96 + hash01(seed + i) * 0.06), Math.cos(a) * q * 0.7)), d = foot.clone().sub(top).normalize(), [x, z] = t.axes(d); fineArrow(t, m, new THREE.Matrix4().makeBasis(x, z, d).setPosition(foot.clone().lerp(top, 0.5)), len, seed + i * 3); }
}
/** Roher Bogenstab von `p` nach `q`: in der Mitte dick, zu den Enden schlank. */
export function stave(t: UrzeitBuilder, p: V, q: V, r: number, seed: number, bend = 0.03) {
  const L = p.distanceTo(q), [x] = t.axes(q.clone().sub(p).normalize());
  t.tube(t.m.wood, range(0, 1, t.hi ? 7 : 1).map((k) => p.clone().lerp(q, k).addScaledVector(x, Math.sin(k * Math.PI) * bend * L * (hash01(seed) - 0.3))), (k) => r * (0.62 + 0.38 * Math.sin(k * Math.PI)), x, shade(YEW[seed % 3], seed, 0.09), { sides: t.hi ? 7 : 3, vScale: 1.1 });
}

// ── Bogen, der sich biegt ───────────────────────────

/** Biegung eines Bogens: Wurfarme als Kreisbögen vom Griff aus, die Sehne bleibt gleich lang. `q` 0 = aufgespannt, 1 = voll ausgezogen. */
export function drawn(half: number, q: number) {
  const bend = 0.62 + q * 0.95, at = (k: number) => { const a = bend * k; return { x: (half * Math.sin(a)) / bend, y: (-half * (1 - Math.cos(a))) / bend }; };
  const a0 = 0.62, rest = (half * Math.sin(a0)) / a0, tip = at(1);
  return { at, tip, hook: tip.y - Math.sqrt(Math.max(0, rest * rest - tip.x * tip.x)) };
}
/** Bogen mit Sehne in der Ebene XY, Griff im Ursprung, Rücken nach +Y; `pull(t)` = Auszug, `tint` = Farbe der Wurfarme. */
export function bendingBow(g: THREE.Object3D, anims: Anim[], half: number, r: number, pull: (t: number) => number, tint = YEW[0]) {
  const N = 28, S = 8, geo = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * (S + 1) * 3), nor = new Float32Array(pos.length), col: number[] = [], index: number[] = [], c = new THREE.Color(tint), grip = new THREE.Color(0xa8442c), horn = new THREE.Color(TIP);
  for (let i = 0; i <= N; i++) for (let j = 0; j <= S; j++) { const e = Math.abs(i / N - 0.5) * 2, q = e < 0.12 ? grip : e > 0.93 ? horn : c; col.push(q.r, q.g, q.b); if (i && j) { const k = i * (S + 1) + j; index.push(k - S - 2, k - 1, k - S - 1, k - S - 1, k - 1, k); } }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(index);
  const wood = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })), cord = [0, 1].map(() => new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 1, 5), new THREE.MeshStandardMaterial({ color: 0xfff0d2, roughness: 0.9 })));
  for (const o of [wood, ...cord]) { o.castShadow = true; o.frustumCulled = false; live(o); g.add(o); }
  live(g);
  const a = v3(0, 0, 0), b = v3(0, 0, 0);
  anims.push((t) => {
    const d = drawn(half, pull(t));
    for (let i = 0; i <= N; i++) {
      const k = (i / N - 0.5) * 2, e = Math.abs(k), p = d.at(e), p1 = d.at(e + 0.01), tx = (p1.x - p.x), ty = p1.y - p.y, l = Math.hypot(tx, ty), nx = (-ty / l) * Math.sign(k || 1), ny = tx / l, w = r * (1.12 - 0.62 * e * e) * (e < 0.12 ? 1.18 : 1);
      for (let j = 0; j <= S; j++) { const q = (j / S) * TAU, s = Math.sin(q), z = Math.cos(q), n = (i * (S + 1) + j) * 3; pos[n] = p.x * Math.sign(k) + nx * s * w * 0.8; pos[n + 1] = p.y + ny * s * w * 0.8; pos[n + 2] = z * w * 1.15; nor[n] = nx * s; nor[n + 1] = ny * s; nor[n + 2] = z; }
    }
    geo.getAttribute('position').needsUpdate = geo.getAttribute('normal').needsUpdate = true;
    cord.forEach((o, i) => { a.set((i ? 1 : -1) * d.tip.x, d.tip.y, 0); b.set(0, d.hook, 0); o.position.copy(a).lerp(b, 0.5); o.scale.y = a.distanceTo(b); o.quaternion.setFromUnitVectors(Y, b.sub(a).normalize()); });
  });
}

/** Macht aus einem fertigen Teil `n` gleiche, die sich einzeln bewegen; `put(i, t, o)` setzt Lage und Größe von Stück `i`. */
export function swarm(g: THREE.Object3D, anims: Anim[], part: THREE.Group, n: number, put: (i: number, t: number, o: THREE.Object3D) => void) {
  const all = part.children.map((c) => { const q = c as THREE.Mesh, m = new THREE.InstancedMesh(q.geometry, q.material, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; live(m); g.add(m); return m; }), o = new THREE.Object3D();
  const step = (t: number) => { for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); put(i, t, o); o.updateMatrix(); for (const m of all) m.setMatrixAt(i, o.matrix); } for (const m of all) m.instanceMatrix.needsUpdate = true; };
  step(0);
  anims.push(step);
}
