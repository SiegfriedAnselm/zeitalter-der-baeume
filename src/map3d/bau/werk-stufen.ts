// Gemeinsame Teile der Werkhöfe mit laufendem Ablauf in den Ausbaustufen (Spitzenmacher, Rüstmacher, Seilerei, Gerberei):
// Pfosten auf Steinfuß, Schwungräder, Bahnen auf geschlossenen Wegen, Steinbecken. Meter, `n` = Baustil der Stufe (2 bis 6).
import * as THREE from 'three';
import * as A from './antike';
import * as B from './bronze';
import { cycle } from './fliessen';
import { fitting } from './grube-stufen';
import { stoneOf } from './krieger-stufen';
import type { Kits } from './stufen';
import { frame, pol, shade, TAU, v3, type V } from './teile';

/** Holz der Maschinen: rot bemalt, blau bemalt, Eiche, dunkler Nussbaum. */
export const timber = (n: number, s: number) => shade([0, 0, 0xd8a870, B.RED, A.BLUE, 0xa9764a, 0x7d4c36][n], s, 0.06);
/** Pfosten mit Steinfuß und Metallkappe, Oberkante `h`. */
export function post(k: Kits, n: number, x: number, z: number, h: number, seed: number, w = 0.13, cap = true) {
  const { b } = k, { mat, c } = stoneOf(k, n), [met, mc] = fitting(k, n), f = w * 1.15;
  b.slab(mat, x - f, x + f, 0, 0.2, z - f, z + f, c(seed), { bev: 0.03 });
  b.block(k.x.m.wood, x, (h + 0.18) / 2, z, w, h - 0.18, w, timber(n, seed), 'y', 0.12);
  if (cap) b.block(met, x, h + 0.02, z, w + 0.03, 0.05, w + 0.03, mc, 'y', 0.1);
}
/** Balken in der Farbe der Stufe. */
export const bar = (k: Kits, n: number, p: V, q: V, w: number, seed: number, h = w) => k.b.beam(k.x.m.wood, p, q, w, h, timber(n, seed), { bevel: 0.1 });

/** Rad mit Kranz, Speichen, Nabe und Metallreif, Achse X, Mitte im Ursprung; `crank` = Griff an dieser Seite (±1). */
export function flywheel(k: Kits, n: number, r: number, w: number, spokes: number, seed: number, crank = 0) {
  const { b, x, far } = k, [met, mc] = fitting(k, n), seg = far ? 18 : 36, d = Math.max(0.07, r * 0.15), rim = n === 6 ? met : x.m.wood, rc = (s: number) => (n === 6 ? mc : timber(n, seed + s));
  b.within(frame(v3(0, 0, 0), 0, 0, Math.PI / 2), () => {
    b.lathe(rim, [[r - d, -w / 2], [r, -w / 2], [r, w / 2], [r - d, w / 2], [r - d, -w / 2]], seg, (a) => rc(Math.floor(a * 1.3)));
    b.lathe(met, [[r + 0.001, -w * 0.32], [r + 0.016, -w * 0.3], [r + 0.016, w * 0.3], [r + 0.001, w * 0.32]], seg, () => mc);
    b.lathe(x.m.wood, [[0.001, -w * 0.8], [r * 0.18, -w * 0.8], [r * 0.18, w * 0.8], [0.001, w * 0.8]], far ? 12 : 16, () => timber(n, seed + 3)); b.lathe(met, [[0.001, -w * 0.95], [r * 0.08, -w * 0.95], [r * 0.08, w * 0.95], [0.001, w * 0.95]], far ? 9 : 12, () => mc);
    for (let i = 0; i < spokes; i++) { const a = (i / spokes) * TAU; b.beam(x.m.wood, pol(a, r * 0.12, 0), pol(a, r - d * 0.6, 0), w * 0.5, r * 0.11, timber(n, seed + i + 7), { bevel: 0.12 }); }
  });
  if (crank) { const X = crank * (w * 0.5 + 0.02); b.beam(met, v3(X, r * 0.72, 0), v3(X + crank * 0.24, r * 0.72, 0), 0.035, 0.035, mc, { bevel: 0.2 }); b.beam(x.m.wood, v3(X + crank * 0.07, r * 0.72, 0), v3(X + crank * 0.23, r * 0.72, 0), 0.06, 0.06, shade(0xd8b080, 2), { bevel: 0.25 }); }
}

/** Endloses Band um zwei Rollen entlang X; `s` läuft auf der Oberseite von x0 nach x1 und unten zurück. */
export interface Belt { x0: number; x1: number; y: number; z: number; r: number; w: number }
export const beltLoop = (q: Belt) => 2 * (q.x1 - q.x0) + TAU * q.r;
/** Ort auf der Bandmitte und Neigung (Drehung um Z). */
export function beltAt(q: Belt, s0: number): { p: V; rz: number } {
  const L = q.x1 - q.x0, c = Math.PI * q.r, s = cycle(s0, beltLoop(q));
  if (s <= L) return { p: v3(q.x0 + s, q.y, q.z), rz: 0 };
  if (s <= L + c) { const a = (s - L) / q.r; return { p: v3(q.x1 + Math.sin(a) * q.r, q.y - q.r + Math.cos(a) * q.r, q.z), rz: -a }; }
  if (s <= 2 * L + c) return { p: v3(q.x1 - (s - L - c), q.y - 2 * q.r, q.z), rz: -Math.PI };
  const a = Math.PI + (s - 2 * L - c) / q.r; return { p: v3(q.x0 + Math.sin(a) * q.r, q.y - q.r + Math.cos(a) * q.r, q.z), rz: -a };
}
/** Gestell des Bands: Wangen, Beine auf Steinfüßen, Lederbahn. Rollen und Latten bewegen sich eigens. */
export function beltFrame(k: Kits, n: number, q: Belt, seed: number, legs: number) {
  const { b, t, far } = k, { mat, c } = stoneOf(k, n), [met, mc] = fitting(k, n), Z = q.w / 2 + 0.07, y = q.y - q.r;
  const N = far ? 3 : 8, L = q.x1 - q.x0, cuts = [0, L, ...Array.from({ length: N }, (_, i) => L + ((i + 1) / N) * Math.PI * q.r), 2 * L + Math.PI * q.r, ...Array.from({ length: N }, (_, i) => 2 * L + Math.PI * q.r + ((i + 1) / N) * Math.PI * q.r)];
  // Lederbahn: überall 2,5 cm weiter innen, damit die Latten darauf liegen
  const skin = (s: number) => { const o = beltAt(q, Math.min(s, beltLoop(q) - 1e-4)); return o.p.add(v3(-Math.sin(-o.rz) * 0.025, -Math.cos(o.rz) * 0.025, 0)); };
  for (let i = 0; i < cuts.length - 1; i++) { const p = skin(cuts[i]), r = skin(cuts[i + 1]), e = v3(0, 0, q.w / 2); b.quad(t.m.hide, p.clone().add(e), r.clone().add(e), r.clone().sub(e), p.clone().sub(e), new THREE.Color(0xb9784a), 1); }
  for (const s of [-1, 1]) {
    b.slab(k.x.m.wood, q.x0 - 0.1, q.x1 + 0.1, y - 0.07, y + 0.07, q.z + s * Z - 0.04, q.z + s * Z + 0.04, timber(n, seed + s), { bev: 0.015, under: true });
    for (const x of [q.x0, q.x1]) b.within(frame(v3(x, y, q.z + s * (Z + 0.045)), 0, Math.PI / 2), () => b.lathe(met, [[0.06, -0.01], [0.06, 0.02], [0.03, 0.045], [0.001, 0.05]], far ? 9 : 14, () => mc));
    for (let i = 0; i < legs; i++) { const x = q.x0 + ((i + 0.5) / legs) * L; b.slab(mat, x - 0.1, x + 0.1, 0, 0.16, q.z + s * Z - 0.1, q.z + s * Z + 0.1, c(seed + i + s), { bev: 0.03 }); b.block(k.x.m.wood, x, (y + 0.1) / 2, q.z + s * Z, 0.09, y - 0.2, 0.09, timber(n, seed + i), 'y', 0.1); }
  }
}
/** Rolle des Bands, Achse Z, Mitte im Ursprung. */
export function beltRoller(k: Kits, n: number, q: Belt, seed: number) {
  const { b, x, far } = k, [met, mc] = fitting(k, n), r = q.r - 0.045;
  b.within(frame(v3(0, 0, 0), 0, Math.PI / 2), () => { b.lathe(x.m.wood, [[0.001, -q.w / 2], [r, -q.w / 2], [r, q.w / 2], [0.001, q.w / 2]], far ? 12 : 20, (a) => shade(0xc99a62, seed + Math.floor(a * 1.6), 0.14)); b.lathe(met, [[0.035, -q.w / 2 - 0.08], [0.035, q.w / 2 + 0.08]], far ? 9 : 10, () => mc); });
}

/** Becken aus Stein, innen `w` × `d`, Rand bei `h`; Ursprung = Mitte am Boden. Der Boden innen liegt bei 6 cm. */
export function basin(k: Kits, n: number, w: number, d: number, h: number, seed: number, wall = 0.18, inner = 0x9a8468) {
  const { b, far } = k, { mat, c } = stoneOf(k, n), X = w / 2, Z = d / 2, rows = far ? 1 : Math.max(2, Math.round(h / 0.26));
  for (const [ry, L, D] of [[0, w, Z], [Math.PI / 2, d, X], [Math.PI, w, Z], [-Math.PI / 2, d, X]] as const) b.within(frame(v3(0, 0, 0), ry), () => {
    const e = L / 2 + (ry === 0 || ry === Math.PI ? wall : 0), m = Math.max(1, Math.round((e * 2) / (far ? 1.6 : 0.62)));
    for (let j = 0; j < rows; j++) for (let i = 0; i < m; i++) { const o = j % 2 ? 0.5 / m : 0, a = Math.max(0, i / m - o), z = Math.min(1, (i + 1) / m - (i === m - 1 ? 0 : o)); b.slab(mat, -e + a * e * 2 + 0.004, -e + z * e * 2 - 0.004, (j / rows) * (h - 0.08), ((j + 1) / rows) * (h - 0.08) - 0.006, D, D + wall, c(seed + j * 7 + i), { bev: 0.02 }); }
    b.slab(mat, -e - 0.03, e + 0.03, h - 0.08, h, D - 0.02, D + wall + 0.03, c(seed + 40 + L), { bev: 0.025, under: true });
    b.quad(mat, v3(L / 2, 0.06, D - 0.001), v3(-L / 2, 0.06, D - 0.001), v3(-L / 2, h - 0.08, D - 0.001), v3(L / 2, h - 0.08, D - 0.001), new THREE.Color(inner), 1.2);
  });
  b.quad(mat, v3(-X, 0.06, Z), v3(X, 0.06, Z), v3(X, 0.06, -Z), v3(-X, 0.06, -Z), new THREE.Color(inner), 1.2);
}
/** Körper aus Flüssigkeit im rechteckigen Becken: Spiegel und Seiten bis zum Boden. */
export function liquid(w: number, d: number, y: number, depth: number, mat: THREE.Material): THREE.Mesh {
  const g = new THREE.BoxGeometry(w - 0.004, depth, d - 0.004, 6, 1, 6), o = new THREE.Mesh(g, mat), p = g.getAttribute('position'), uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + p.getY(i), p.getZ(i));
  o.position.y = y - depth / 2; o.userData.live = true; o.receiveShadow = true; return o;
}
