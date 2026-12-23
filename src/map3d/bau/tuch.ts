// Gemeinsame Teile für alles, was Tuch bewegt (zuerst Walkmühle und Färberei des Mittelalters), gedacht auch für Druckerei und Tuchfabrik:
// eine Tuchbahn, die über Walzen läuft und unterwegs die Farbe wechselt, wachsende Tuchrollen, geknetetes Tuch im Trog, Walzenböcke.
// Webstühle, wehende Tücher und Ballen liegen in `weben.ts`.
import * as THREE from 'three';
import { live } from '../models';
import { IRON_DARK, piece } from './esse';
import { material, ribbon, wayLength } from './fliessen';
import { hash01 } from './kit';
import { OAK, OAK_DARK, type Mittel } from './mittelalter';
import { range, shade, TAU, v3, type V } from './teile';

const { lerp, smoothstep } = THREE.MathUtils;

/** Rohes Wolltuch, gewalktes Tuch. */
export const RAW_CLOTH = 0xc9b48e, FULLED = 0xeedfbd;

export interface ClothRun { mesh: THREE.Mesh; /** Länge des Wegs. */ length: number; /** Zu sehen ist das Tuch zwischen `tail` und `head` (Meter ab Beginn des Wegs). */ set: (head: number, tail: number) => void }
export interface ClothRunOptions {
  from: number; to: number;
  /** Ab hier (Meter) hat das Tuch die neue Farbe und ist nass; Vorgabe: von Anfang an. */
  dip?: number;
  /** Farbe direkt nach dem Bad, die erst an der Luft zur Endfarbe wird (Waid: grün → blau), und wie viele Meter das dauert. */
  via?: number; air?: number;
}
/** Tuchbahn der Breite `w`, die den Weg entlangläuft; Falten, Webkanten und Säume wandern mit dem Tuch. */
export function clothRun(g: THREE.Object3D, path: V[], w: number, o: ClothRunOptions): ClothRun {
  const c = (hex: number) => ({ value: new THREE.Color(hex) }), length = wayLength(path);
  const u = { uTime: { value: 0 }, uHead: { value: 0 }, uTail: { value: 0 }, uDip: { value: o.dip ?? 0 }, uAir: { value: o.air ?? 0.05 }, uHalf: { value: w / 2 }, uFrom: c(o.from), uVia: c(o.via ?? o.to), uTo: c(o.to) };
  const mat = material(0xffffff, u, 'tuch-bahn', 'uniform float uHead, uTail, uDip, uAir, uHalf;\nuniform vec3 uFrom, uVia, uTo;', `
    float way = vFlow.y;
    if (way > uHead || way < uTail) discard;
    float own = uHead - way, rest = way - uTail, edge = uHalf - abs(vFlow.x);
    float soak = smoothstep(uDip - 0.03, uDip + 0.03, way + 0.05 * (flowNoise(vec2(vFlow.x * 12.0, own * 5.0)) - 0.5));
    vec3 c = mix(uFrom, mix(uVia, uTo, smoothstep(uDip + 0.1, uDip + 0.1 + uAir, way)), soak);
    // nass ist es dunkler, unterwegs trocknet es
    c *= 1.0 - 0.24 * soak * (1.0 - smoothstep(uDip + 0.3, uDip + 2.2, way));
    float fold = flowNoise(vec2(vFlow.x * 7.0, own * 0.8)) * 0.6 + flowNoise(vec2(vFlow.x * 17.0 + 4.0, own * 1.7)) * 0.4;
    c *= 0.8 + 0.36 * fold;
    vec2 q = vec2(vFlow.x, own) * 90.0;
    float fine = clamp(1.5 - (fwidth(q.x) + fwidth(q.y)) * 1.2, 0.0, 1.0);
    c *= 1.0 - 0.13 * fine * (0.5 + 0.5 * sin(q.x * 6.2832) * sin(q.y * 6.2832));
    if (edge < 0.03 || own < 0.05 || rest < 0.05) c *= 0.74;
    diffuseColor.rgb = c;`, { roughness: 0.92, envMapIntensity: 0.6 });
  const mesh = ribbon(path, w, mat);
  g.add(mesh);
  return { mesh, length, set: (head, tail) => { u.uHead.value = head; u.uTail.value = tail; mesh.visible = head > 0.01 && tail < length; } };
}

/** Tuchrolle entlang X (Mitte im Ursprung, Halbmesser 1 zum Skalieren über `set`), innen die Holzwalze. */
export interface ClothRoll { group: THREE.Group; /** `r` = Halbmesser der Rolle, `turn` = Drehung. */ set: (at: V, r: number, turn: number) => void }
export function clothRoll(g: THREE.Object3D, w: number, color: number, core = 0.055): ClothRoll {
  const group = new THREE.Group(), cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.6 }), wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  live(group); g.add(group);
  const lay = new THREE.Matrix4().makeRotationZ(-Math.PI / 2);
  const roll = piece(group, (b) => b.within(lay, () => {
    b.lathe(cloth, [[1, -w / 2], [1, w / 2]], 24, (a) => shade(color, Math.floor(a * 3), 0.05));
    // an den Enden sieht man die Lagen
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) b.grid(cloth, range(0, TAU, 24), [k / 6 + 0.001, (k + 1) / 6], (a, q) => ({ p: v3(Math.sin(a) * q, (s * w) / 2, Math.cos(a) * q), uv: [a, q], c: shade(color, k, 0.03).multiplyScalar(k % 2 ? 0.62 : 0.86) }), { closed: true, flip: s > 0 });
    b.beam(cloth, v3(0, -w / 2, 0.985), v3(0, w / 2, 0.985), 0.22, 0.06, shade(color, 3).multiplyScalar(0.8), { up: v3(0, 0, 1), bevel: 0.2 });
  }));
  const axle = piece(group, (b) => b.within(lay, () => b.lathe(wood, [[0.001, -w / 2 - 0.12], [core, -w / 2 - 0.12], [core, w / 2 + 0.12], [0.001, w / 2 + 0.12]], 10, (a) => shade(OAK, Math.floor(a * 2)))));
  return { group, set: (at, r, turn) => { group.position.copy(at); roll.visible = r > core * 1.02; roll.scale.set(1, r, r); roll.rotation.x = axle.rotation.x = turn; } };
}

/** Nasses Tuch, das im Trog geknetet wird: ein Wulst entlang X (Mitte im Ursprung) mit wandernden Falten. */
export interface ClothLump { mesh: THREE.Mesh; /** `size` 0…1, `roll` = Drehung des Wulsts, `press(x)` = Eindruck an der Stelle x (0…1). */ set: (size: number, roll: number, press: (x: number) => number) => void; tint: (k: number) => void }
export function clothLump(g: THREE.Object3D, w: number, r: number, from: number, to: number): ClothLump {
  const NX = 22, NA = 30, pos = new Float32Array((NX + 1) * (NA + 1) * 3), col = new Float32Array(pos.length), index: number[] = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NA; j++) { const k = i * (NA + 1) + j; index.push(k, k + 1, k + NA + 1, k + 1, k + NA + 2, k + NA + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(index);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, envMapIntensity: 0.6 }), mesh = new THREE.Mesh(geo, mat), A = new THREE.Color(from), B = new THREE.Color(to);
  mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; live(mesh); g.add(mesh);
  return {
    mesh,
    tint: (k) => { mat.color.copy(A).lerp(B, k); },
    set: (size, roll, press) => {
      mesh.visible = size > 0.02; if (!mesh.visible) return;
      for (let i = 0; i <= NX; i++) {
        const u = i / NX, x = (u - 0.5) * w * lerp(0.55, 1, size), end = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u))), 0.32), p = press(x);
        for (let j = 0; j <= NA; j++) {
          const a = (j / NA) * TAU, q = a + roll, f = Math.sin(q * 5 + Math.sin(u * 7) * 1.1) * 0.5 + Math.sin(q * 9 - u * 9 + 1.3) * 0.3 + Math.sin(q * 3 + u * 5) * 0.2, R = r * Math.sqrt(size) * end * (1 + 0.16 * f), k = (i * (NA + 1) + j) * 3;
          // der Hammer drückt von hinten oben; das Tuch weicht nach vorn und oben aus
          const y = Math.cos(a) * R, z = Math.sin(a) * R, dent = p * smoothstep(-z + y * 0.4, -0.2 * r, r);
          pos[k] = x; pos[k + 1] = y * (1 - 0.12 * p) + 0.05 * p * r; pos[k + 2] = z + dent * r * 0.55 + p * r * 0.12;
          const s = 0.66 + 0.34 * smoothstep(f, -0.7, 0.5); col[k] = col[k + 1] = col[k + 2] = s;
        }
      }
      geo.getAttribute('position').needsUpdate = geo.getAttribute('color').needsUpdate = true; geo.computeVertexNormals();
    },
  };
}

/** Umlenkwalze entlang X mit zwei Eisenzapfen, Mitte im Ursprung. */
export function roller({ b, m }: Mittel, w: number, r: number, seed: number) {
  b.within(new THREE.Matrix4().makeRotationZ(-Math.PI / 2), () => {
    b.lathe(m.wood, [[0.001, -w / 2], [r, -w / 2], [r, w / 2], [0.001, w / 2]], b.far ? 15 : 14, (a) => shade(OAK, seed + Math.floor(a * 2.3), 0.12));
    if (b.far) return;
    b.lathe(m.iron, [[0.001, -w / 2 - 0.12], [0.028, -w / 2 - 0.12], [0.028, w / 2 + 0.12], [0.001, w / 2 + 0.12]], 8, () => new THREE.Color(IRON_DARK));
    for (const s of [-1, 1]) b.lathe(m.iron, [[r, s * (w / 2 - 0.07) - 0.02], [r + 0.008, s * (w / 2 - 0.07)], [r, s * (w / 2 - 0.07) + 0.02]], 14, () => new THREE.Color(IRON_DARK));
  });
}
/** Spannhaken entlang einer Leiste von p nach q, abstehend nach `up`. */
export function tenterhooks({ b, m }: Mittel, p: V, q: V, up: V, n: number) {
  if (!b.far) for (let i = 0; i <= n; i++) { const e = p.clone().lerp(q, i / n), t = e.clone().addScaledVector(up, 0.05); b.beam(m.iron, e, t, 0.014, 0.014, new THREE.Color(IRON_DARK), { bevel: 0 }); }
}
/** Spannrahmen entlang X (Mitte am Boden): Pfosten, zwei Leisten mit Haken; das Tuch dazwischen spannt der Aufrufer (`clothLine`). */
export function tenterFrame(M: Mittel, L: number, lo: number, hi: number, seed: number) {
  const { b, m } = M, n = Math.max(1, Math.round(L / 1.3));
  for (let i = 0; i <= n; i++) { const x = lerp(-L / 2, L / 2, i / n); b.block(m.wood, x, (hi + 0.12) / 2, 0, 0.1, hi + 0.12, 0.1, shade(OAK_DARK, seed + i), 'y', 0.15); for (const f of [-1, 1]) b.beam(m.wood, v3(x, hi * 0.52, 0), v3(x, 0, f * 0.42), 0.07, 0.07, shade(OAK, seed + i * 3 + f), { bevel: 0.1 }); }
  for (const [k, y] of [lo, hi].entries()) { b.block(m.wood, 0, y, 0.055, L + 0.16, 0.08, 0.06, shade(OAK, seed + 20 + k), 'x', 0.12); tenterhooks(M, v3(-L / 2 + 0.08, y, 0.085), v3(L / 2 - 0.08, y, 0.085), v3(0, k ? -0.4 : 0.4, 1), Math.round(L * 9)); }
}
/** Zufall je Stück. */
export const jitter = (s: number, k = 1) => (hash01(s) - 0.5) * k;
