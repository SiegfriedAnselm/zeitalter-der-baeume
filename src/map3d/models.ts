// Low-Poly-Modelle aus Grundformen. Keine Dateien, keine Texturen: alles entsteht hier im Code.
// Später lassen sich einzelne Modelle durch geladene Dateien (glTF) ersetzen, ohne die Karte zu ändern.
import * as THREE from 'three';
import type { MapModel } from '../data/map';

export const C = {
  wood: 0x8a5a33, woodDark: 0x5e3d22, woodLight: 0xb98a55,
  plaster: 0xe6d6b8, stone: 0x9a968c, stoneDark: 0x6f6b63,
  thatch: 0xc9a24a, roofRed: 0xa2452f, roofSlate: 0x4f5866, roofGreen: 0x4f6b3a,
  leaf: 0x3f7a3a, leafDark: 0x2f5f30, leafLight: 0x6a9a3e, grass: 0x6f9a48,
  water: 0x3d7fa8, field: 0xc9b04d, soil: 0x7a5a3a, metal: 0x77787a, copper: 0xb8733a,
  gold: 0xe0b03a, fire: 0xff8a2a, cloth: 0xc63d36, white: 0xf2efe8, black: 0x2a2826,
};

const mats = new Map<string, THREE.Material>();
export function mat(color: number, opts: { emissive?: number; transparent?: number } = {}): THREE.Material {
  const key = `${color}-${opts.emissive ?? 0}-${opts.transparent ?? 1}`;
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshLambertMaterial({
      color, flatShading: true,
      emissive: opts.emissive ?? 0x000000,
      transparent: opts.transparent !== undefined && opts.transparent < 1,
      opacity: opts.transparent ?? 1,
    });
    mats.set(key, m);
  }
  return m;
}

/** Animationen, die die Szene jedes Bild aufruft (t = Sekunden). */
export type Anim = (t: number, dt: number) => void;

function mesh(geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, shadow = true, opts?: { emissive?: number; transparent?: number }) {
  const m = new THREE.Mesh(geo, mat(color, opts));
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}
const box = (w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0) =>
  mesh(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z);
const cyl = (rt: number, rb: number, h: number, color: number, x = 0, y = 0, z = 0, seg = 7) =>
  mesh(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y + h / 2, z);
const cone = (r: number, h: number, color: number, x = 0, y = 0, z = 0, seg = 6) =>
  mesh(new THREE.ConeGeometry(r, h, seg), color, x, y + h / 2, z);

/** Satteldach: Dreiecksprisma über einem Haus mit Breite w (x) und Tiefe d (z). */
function roof(w: number, d: number, h: number, color: number, y: number, x = 0, z = 0) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 - 0.3, 0);
  shape.lineTo(w / 2 + 0.3, 0);
  shape.lineTo(0, h);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d + 0.6, bevelEnabled: false });
  geo.translate(0, 0, -(d + 0.6) / 2);
  return mesh(geo, color, x, y, z);
}

function house(g: THREE.Group, w: number, d: number, h: number, wall: number, roofColor: number, x = 0, z = 0) {
  g.add(box(w, h, d, wall, x, 0, z));
  g.add(roof(w, d, h * 0.8, roofColor, h, x, z));
  g.add(box(0.9, 1.4, 0.1, C.woodDark, x, 0, z + d / 2 + 0.02));
}

/** Rauchwolken aus einem Schornstein. */
function smoke(g: THREE.Group, anims: Anim[], x: number, y: number, z: number, dark = false) {
  const puffs: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const p = mesh(new THREE.IcosahedronGeometry(0.5, 0), dark ? 0x55524d : 0xd9d6cf, x, y, z, false, { transparent: 0.7 });
    g.add(p);
    puffs.push(p);
  }
  const seed = Math.random() * 10;
  anims.push((t) => {
    puffs.forEach((p, i) => {
      const k = ((t * 0.35 + seed + i / puffs.length) % 1);
      p.position.set(x + Math.sin(k * 3 + i) * 0.4 + k * 0.8, y + k * 5, z);
      p.scale.setScalar(0.6 + k * 1.6);
      p.visible = k < 0.95;
    });
  });
}

function tree(g: THREE.Group, x: number, z: number, s = 1, kind = 0) {
  g.add(cyl(0.18 * s, 0.25 * s, 1.2 * s, C.woodDark, x, 0, z, 5));
  const colors = [C.leaf, C.leafDark, C.leafLight];
  if (kind % 2 === 0) {
    g.add(cone(1.3 * s, 2.6 * s, colors[kind % 3], x, 1 * s, z));
    g.add(cone(1.0 * s, 2.0 * s, colors[kind % 3], x, 2.2 * s, z));
  } else {
    g.add(mesh(new THREE.IcosahedronGeometry(1.3 * s, 0), colors[kind % 3], x, 2.2 * s, z));
  }
}

function rock(g: THREE.Group, x: number, z: number, s: number, color = C.stone) {
  const r = mesh(new THREE.DodecahedronGeometry(s, 0), color, x, s * 0.5, z);
  r.rotation.set(Math.random() * 3, Math.random() * 3, 0);
  g.add(r);
}

function fence(g: THREE.Group, w: number, d: number) {
  const posts: Array<[number, number]> = [];
  for (let i = 0; i <= 6; i++) {
    const f = i / 6;
    posts.push([-w / 2 + f * w, -d / 2], [-w / 2 + f * w, d / 2], [-w / 2, -d / 2 + f * d], [w / 2, -d / 2 + f * d]);
  }
  for (const [x, z] of posts) g.add(box(0.15, 0.9, 0.15, C.woodLight, x, 0, z));
  g.add(box(w, 0.1, 0.08, C.woodLight, 0, 0.6, -d / 2), box(w, 0.1, 0.08, C.woodLight, 0, 0.6, d / 2));
  g.add(box(0.08, 0.1, d, C.woodLight, -w / 2, 0.6, 0), box(0.08, 0.1, d, C.woodLight, w / 2, 0.6, 0));
}

function rnd(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/**
 * Baut ein Modell. `tier` (Stufe 1–3+) macht Gebäude größer und prächtiger, `age` wählt Baustoffe
 * (Holz in Ur- und Jungsteinzeit, Stein ab der Bronzezeit – Runde 3: 10 Epochen).
 */
export function buildModel(kind: MapModel, tier: number, age: number, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();
  const stoneAge = age <= 2;
  const wall = stoneAge ? C.woodLight : C.plaster;
  const roofC = stoneAge ? C.thatch : C.roofRed;
  const r = rnd(kind.length * 97 + tier * 13);
  switch (kind) {
    case 'hall': {
      // Hauptgebäude: wächst mit dem Zeitalter vom Häuptlingszelt zur Halle mit Turm
      if (stoneAge) {
        g.add(cone(4.5, 6, C.woodLight, 0, 0, 0, 8));
        g.add(cyl(0.15, 0.15, 2, C.woodDark, 0, 5.6, 0, 4));
        g.add(box(1.4, 1.8, 0.3, C.woodDark, 0, 0, 3.4));
      } else {
        g.add(box(8, 4, 6, C.stone));
        g.add(roof(8, 6, 3.5, C.roofSlate, 4));
        g.add(cyl(1.6, 1.8, 9, C.stone, 3.5, 0, -2.5, 8));
        g.add(cone(2.2, 3, C.roofSlate, 3.5, 9, -2.5, 8));
        g.add(box(1.6, 2.4, 0.2, C.woodDark, 0, 0, 3.05));
      }
      const pole = cyl(0.08, 0.08, 4, C.woodDark, stoneAge ? 2 : 3.5, stoneAge ? 1 : 12, stoneAge ? 3 : -2.5, 4);
      const flag = box(1.6, 0.9, 0.05, C.cloth, 0, 0, 0);
      flag.position.set((stoneAge ? 2 : 3.5) + 0.8, (stoneAge ? 1 : 12) + 3, stoneAge ? 3 : -2.5);
      g.add(pole, flag);
      anims.push((t) => { flag.rotation.y = Math.sin(t * 2.4) * 0.25; flag.scale.x = 1 + Math.sin(t * 5) * 0.05; });
      break;
    }
    case 'house': {
      house(g, 4, 3, 2.4, wall, roofC);
      if (tier >= 2) house(g, 3, 2.6, 2, wall, roofC, 4.2, 0.8);
      if (tier >= 3) house(g, 3, 2.6, 2, wall, roofC, -4, 0.6);
      g.add(box(0.5, 1.4, 0.5, C.stoneDark, 1, 2.4, -0.6));
      smoke(g, anims, 1, 4, -0.6);
      break;
    }
    case 'campfire': {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        rock(g, Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0.35, C.stoneDark);
      }
      const flames = [cone(0.6, 1.6, C.fire, 0, 0, 0, 5), cone(0.4, 1.1, 0xffd04a, 0.2, 0, 0.1, 5)];
      flames[0].material = mat(C.fire, { emissive: 0xd0501a });
      flames[1].material = mat(0xffd04a, { emissive: 0xd09a2a });
      g.add(...flames);
      anims.push((t) => flames.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * 9 + i * 2) * 0.2; }));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        g.add(box(1.6, 0.35, 0.4, C.wood, Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6));
        g.children[g.children.length - 1].rotation.y = -a;
      }
      smoke(g, anims, 0, 2, 0);
      break;
    }
    case 'barracks': {
      house(g, 7, 3.5, 2.6, wall, roofC);
      g.add(box(6, 0.1, 4, C.soil, 0, 0, 4.2));
      for (let i = 0; i < 3; i++) g.add(cyl(0.2, 0.2, 1.6, C.woodLight, -2 + i * 2, 0, 4.2, 5));
      break;
    }
    case 'range': {
      g.add(box(8, 0.1, 3, C.soil));
      for (let i = 0; i < 3; i++) {
        const t = cyl(0.7, 0.7, 0.2, C.white, -3 + i * 3, 1.2, -1.2, 12);
        t.rotation.x = Math.PI / 2;
        g.add(t, box(0.15, 1.2, 0.15, C.wood, -3 + i * 3, 0, -1.2));
      }
      g.add(box(8, 1.6, 0.2, C.wood, 0, 0, 1.8));
      break;
    }
    case 'stable': {
      house(g, 6, 3.5, 2.6, C.wood, roofC);
      const pen = new THREE.Group();
      fence(pen, 6, 4);
      pen.position.z = 4.5;
      g.add(pen);
      for (let i = 0; i < 2; i++) g.add(box(1.4, 0.8, 0.5, C.woodDark, -1 + i * 2, 0.5, 4.5));
      break;
    }
    case 'smithy': {
      house(g, 5, 4, 2.6, C.stone, roofC);
      g.add(box(0.8, 3.5, 0.8, C.stoneDark, 1.6, 2, -1.2));
      smoke(g, anims, 1.6, 5.6, -1.2, true);
      g.add(box(1, 0.8, 0.6, C.black, -1, 0, 3));
      break;
    }
    case 'hospital': {
      house(g, 6, 4, 2.6, C.white, roofC);
      g.add(box(0.4, 1.4, 0.1, C.cloth, 0, 2.2, 2.08), box(1.4, 0.4, 0.1, C.cloth, 0, 2.7, 2.08));
      break;
    }
    case 'sawmill': {
      house(g, 5, 3.5, 2.4, C.wood, roofC);
      const wheel = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.4, 10), C.woodDark, 2.9, 1.6, 0);
      wheel.rotation.z = Math.PI / 2;
      g.add(wheel);
      anims.push((_t, dt) => { wheel.rotation.x += dt * 1.2; });
      for (let i = 0; i < 2 + tier; i++) {
        const log = cyl(0.3, 0.3, 3, C.woodLight, -1 + i * 0.7, 0, 3.2, 6);
        log.rotation.z = Math.PI / 2;
        log.position.y = 0.3 + (i % 2) * 0.5;
        g.add(log);
      }
      break;
    }
    case 'store': {
      g.add(box(6, 2.2, 4, stoneAge ? C.wood : C.stone));
      g.add(roof(6, 4, 1.6, roofC, 2.2));
      for (let i = 0; i < tier + 1; i++) g.add(box(1, 0.8, 1, C.woodLight, -2.5 + i * 1.2, 0, 2.8));
      break;
    }
    case 'workshop': {
      g.add(box(4, 0.15, 3, C.woodLight));
      for (const [x, z] of [[-1.9, -1.4], [1.9, -1.4], [-1.9, 1.4], [1.9, 1.4]]) g.add(box(0.2, 2.4, 0.2, C.wood, x, 0, z));
      g.add(roof(4, 3, 1.2, roofC, 2.4));
      g.add(box(1.6, 0.8, 0.8, C.woodDark, 0, 0, 0));
      break;
    }
    case 'mason': {
      g.add(box(4, 0.1, 4, C.stoneDark));
      for (let i = 0; i < 3 + tier; i++) g.add(box(1, 0.6, 0.7, C.stone, -1.5 + (i % 3) * 1.1, Math.floor(i / 3) * 0.6, -1 + (i % 2) * 0.2));
      g.add(box(1.2, 0.9, 0.8, C.wood, 1.2, 0, 1.2));
      house(g, 3, 2.5, 2, wall, roofC, -3.5, 1);
      break;
    }
    case 'granary': {
      g.add(cyl(1.8, 2, 3, wall, 0, 0, 0, 8));
      g.add(cone(2.4, 2, roofC, 0, 3, 0, 8));
      if (tier >= 2) { g.add(cyl(1.4, 1.6, 2.4, wall, 3.2, 0, 0.6, 8)); g.add(cone(1.9, 1.6, roofC, 3.2, 2.4, 0.6, 8)); }
      break;
    }
    case 'weaver': {
      house(g, 4.5, 3, 2.4, wall, roofC);
      for (let i = 0; i < 3; i++) g.add(box(0.1, 1, 1.2, [C.cloth, 0x3a78c6, C.field][i], 2.6, 1, -1 + i * 1));
      g.add(box(0.1, 0.1, 3.6, C.woodDark, 2.6, 2, 0));
      break;
    }
    case 'smelter': {
      g.add(cyl(1.4, 2, 3, C.stoneDark, 0, 0, 0, 8));
      g.add(cyl(0.6, 0.8, 2.5, C.stoneDark, 0, 3, 0, 6));
      const glow = box(0.8, 0.7, 0.1, C.fire, 0, 0.6, 1.9);
      glow.material = mat(C.fire, { emissive: 0xe0601a });
      g.add(glow);
      anims.push((t) => glow.scale.setScalar(1 + Math.sin(t * 7) * 0.08));
      smoke(g, anims, 0, 5.6, 0, true);
      house(g, 3, 2.6, 2, C.stone, roofC, 3.2, 0.5);
      break;
    }
    case 'windmill': {
      g.add(cyl(1.4, 2, 6, wall, 0, 0, 0, 8));
      g.add(cone(1.8, 2, roofC, 0, 6, 0, 8));
      const hub = new THREE.Group();
      hub.position.set(0, 5.2, 1.9);
      for (let i = 0; i < 4; i++) {
        const blade = box(0.6, 4.5, 0.1, C.white, 0, 0.2, 0);
        const arm = new THREE.Group();
        arm.add(blade);
        arm.rotation.z = (i * Math.PI) / 2;
        hub.add(arm);
      }
      g.add(hub);
      anims.push((_t, dt) => { hub.rotation.z += dt * 0.8; });
      break;
    }
    case 'library': {
      g.add(box(6, 3.2, 4, C.plaster));
      g.add(roof(6, 4, 2, C.roofSlate, 3.2));
      for (let i = 0; i < 4; i++) g.add(cyl(0.25, 0.25, 3.2, C.white, -2.2 + i * 1.47, 0, 2.3, 6));
      break;
    }
    case 'temple': {
      g.add(box(6, 0.6, 4.5, C.white));
      for (let i = 0; i < 4; i++) for (const z of [-1.8, 1.8]) g.add(cyl(0.28, 0.3, 3, C.white, -2.4 + i * 1.6, 0.6, z, 8));
      g.add(roof(6, 4.5, 1.4, C.white, 3.6));
      break;
    }
    case 'mint': {
      g.add(box(4.5, 3, 4, C.stone));
      g.add(roof(4.5, 4, 1.5, C.roofSlate, 3));
      for (let i = 0; i < 4; i++) g.add(cyl(0.3, 0.3, 0.15, C.gold, -1 + i * 0.7, 0, 2.6, 10));
      break;
    }
    // ── Zonen ──
    case 'forest': {
      const n = 14 + tier * 8;
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * (8 + tier * 2);
        tree(g, Math.cos(a) * d, Math.sin(a) * d, 0.8 + r() * 0.6, Math.floor(r() * 4));
      }
      house(g, 3, 2.5, 2, C.wood, C.thatch, 0, (8 + tier * 2) + 2);
      for (let i = 0; i < 4; i++) g.add(cyl(0.35, 0.4, 0.5, C.woodLight, -2 + i * 1.3, 0, 7));
      break;
    }
    case 'bushes': {
      for (let i = 0; i < 10 + tier * 4; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 6;
        const b = mesh(new THREE.IcosahedronGeometry(0.8 + r() * 0.5, 0), C.leafLight, Math.cos(a) * d, 0.6, Math.sin(a) * d);
        g.add(b);
        if (r() < 0.5) g.add(mesh(new THREE.IcosahedronGeometry(0.18, 0), C.cloth, Math.cos(a) * d + 0.5, 1.1, Math.sin(a) * d));
      }
      g.add(box(1, 0.6, 0.8, C.woodLight, 0, 0, 7));
      break;
    }
    case 'hunt': {
      for (let i = 0; i < 8 + tier * 3; i++) {
        const a = r() * Math.PI * 2, d = 3 + r() * 6;
        tree(g, Math.cos(a) * d, Math.sin(a) * d, 0.9, 1 + (i % 2) * 2);
      }
      // Hochsitz und ein paar Hirsche
      for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) g.add(box(0.15, 3, 0.15, C.wood, x, 0, z));
      g.add(box(1.6, 0.15, 1.6, C.wood, 0, 3, 0), roof(1.6, 1.6, 0.8, C.thatch, 4));
      for (let i = 0; i < 3; i++) {
        const deer = new THREE.Group();
        deer.add(box(1, 0.55, 0.4, C.woodLight, 0, 0.6, 0), box(0.3, 0.45, 0.3, C.woodLight, 0.55, 1.0, 0));
        for (const [x, z] of [[-0.4, -0.12], [0.4, -0.12], [-0.4, 0.12], [0.4, 0.12]]) deer.add(box(0.1, 0.6, 0.1, C.woodDark, x, 0, z));
        const base = new THREE.Vector3(-4 + i * 3, 0, 4 - i);
        deer.position.copy(base);
        g.add(deer);
        const ph = i * 2.1;
        anims.push((t) => {
          deer.position.x = base.x + Math.sin(t * 0.3 + ph) * 2;
          deer.position.z = base.z + Math.cos(t * 0.23 + ph) * 1.5;
          deer.rotation.y = -Math.atan2(Math.cos(t * 0.3 + ph) * 0.6, -Math.sin(t * 0.23 + ph) * 0.35) + Math.PI / 2;
        });
      }
      break;
    }
    case 'fish': {
      const lake = mesh(new THREE.CircleGeometry(9, 14), C.water, 0, 0.06, 0, false);
      lake.rotation.x = -Math.PI / 2;
      g.add(lake);
      const pier = box(1.2, 0.2, 5, C.wood, 0, 0.25, 6.5);
      g.add(pier);
      const boat = new THREE.Group();
      boat.add(box(2.2, 0.5, 0.9, C.woodDark, 0, 0, 0), cyl(0.05, 0.05, 1.6, C.woodDark, 0, 0.5, 0, 4));
      g.add(boat);
      anims.push((t) => {
        boat.position.set(Math.sin(t * 0.15) * 4, 0.1 + Math.sin(t * 2) * 0.05, Math.cos(t * 0.15) * 3);
        boat.rotation.y = -t * 0.15;
      });
      house(g, 3, 2.5, 2, C.wood, C.thatch, 3, 10);
      break;
    }
    case 'reeds': {
      for (let i = 0; i < 30 + tier * 10; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 5;
        g.add(cyl(0.05, 0.08, 1.4 + r(), C.field, Math.cos(a) * d, 0, Math.sin(a) * d, 4));
      }
      break;
    }
    case 'field': {
      const rows = 3 + tier;
      for (let i = 0; i < rows; i++) {
        g.add(box(10, 0.25, 1.6, i % 2 ? C.field : 0xb79a3a, 0, 0, -rows + i * 2));
      }
      fence(g, 11, rows * 2 + 1);
      break;
    }
    case 'pasture': {
      fence(g, 12, 9);
      for (let i = 0; i < 3 + tier * 2; i++) {
        const sheep = new THREE.Group();
        sheep.add(mesh(new THREE.IcosahedronGeometry(0.55, 0), C.white, 0, 0.7, 0), box(0.3, 0.3, 0.3, C.black, 0.55, 0.8, 0));
        const bx = -4 + r() * 8, bz = -3 + r() * 6, ph = r() * 6;
        sheep.position.set(bx, 0, bz);
        g.add(sheep);
        anims.push((t) => { sheep.position.x = bx + Math.sin(t * 0.2 + ph) * 0.8; sheep.rotation.y = Math.sin(t * 0.2 + ph) > 0 ? 0 : Math.PI; });
      }
      break;
    }
    case 'quarry': {
      const pit = mesh(new THREE.CylinderGeometry(6, 4.5, 0.6, 9), C.stoneDark, 0, -0.25, 0);
      g.add(pit);
      for (let i = 0; i < 6 + tier * 3; i++) rock(g, (r() - 0.5) * 11, (r() - 0.5) * 11, 0.6 + r() * 1.2);
      for (let i = 0; i < tier + 1; i++) g.add(box(1, 0.6, 0.7, C.stone, 5 + i * 1.1, 0, 5));
      break;
    }
    case 'mine': {
      const hill = mesh(new THREE.ConeGeometry(6, 6, 7), C.stoneDark, 0, 3, -1);
      g.add(hill);
      g.add(box(1.8, 2, 0.4, C.black, 0, 0, 3.2));
      g.add(box(0.3, 2.3, 0.3, C.wood, -1, 0, 3.4), box(0.3, 2.3, 0.3, C.wood, 1, 0, 3.4), box(2.4, 0.3, 0.3, C.wood, 0, 2.2, 3.4));
      const cart = new THREE.Group();
      cart.add(box(1, 0.6, 0.7, C.metal, 0, 0.3, 0), rockMini(C.copper));
      g.add(cart);
      anims.push((t) => { cart.position.set(0, 0, 4 + ((Math.sin(t * 0.5) + 1) / 2) * 4); });
      break;
    }
    case 'goldpan': {
      const river = mesh(new THREE.PlaneGeometry(3, 16), C.water, 0, 0.07, 0, false);
      river.rotation.x = -Math.PI / 2;
      g.add(river);
      for (let i = 0; i < 2 + tier; i++) g.add(cyl(0.5, 0.4, 0.3, C.gold, 2.2, 0, -4 + i * 2.5, 8));
      const hut = new THREE.Group();
      house(hut, 3, 2.5, 2, C.wood, C.thatch);
      hut.position.set(-4, 0, 0);
      g.add(hut);
      break;
    }
  }
  return g;
}

function rockMini(color: number) {
  const m = mesh(new THREE.DodecahedronGeometry(0.35, 0), color, 0, 0.7, 0);
  return m;
}

/** Baustelle: Pflöcke, Schnur und ein schwebendes „?“ – ein entdeckter, aber noch nicht gebauter Platz. */
export function buildPlot(size: number, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();
  const ground = mesh(new THREE.PlaneGeometry(size, size), C.soil, 0, 0.05, 0, false, { transparent: 0.55 });
  ground.rotation.x = -Math.PI / 2;
  g.add(ground);
  const h = size / 2;
  for (const [x, z] of [[-h, -h], [h, -h], [-h, h], [h, h]]) g.add(box(0.2, 1, 0.2, C.woodLight, x, 0, z));
  const q = questionSprite();
  q.position.y = 3;
  g.add(q);
  const seed = Math.random() * 6;
  anims.push((t) => { q.position.y = 3 + Math.sin(t * 1.5 + seed) * 0.3; });
  return g;
}

let qTex: THREE.Texture | null = null;
function questionSprite() {
  if (!qTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d')!;
    x.fillStyle = 'rgba(28,27,25,0.85)';
    x.beginPath(); x.arc(64, 64, 56, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#e0a640'; x.lineWidth = 6; x.stroke();
    x.fillStyle = '#e0a640';
    x.font = 'bold 76px Georgia, serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('?', 64, 70);
    qTex = new THREE.CanvasTexture(c);
    qTex.colorSpace = THREE.SRGBColorSpace;
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: qTex, depthTest: true }));
  s.scale.set(2.2, 2.2, 1);
  return s;
}

/** Turm je Zeitalter: Holzgerüst, Steinturm, später mit Dach und Banner. */
export function buildTower(age: number): THREE.Group {
  const g = new THREE.Group();
  if (age <= 2) {
    for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) g.add(box(0.25, 5, 0.25, C.wood, x, 0, z));
    g.add(box(2.4, 0.25, 2.4, C.woodLight, 0, 5, 0));
    g.add(box(2.4, 0.7, 0.15, C.wood, 0, 5.25, 1.15), box(2.4, 0.7, 0.15, C.wood, 0, 5.25, -1.15));
    g.add(cone(1.9, 1.6, C.thatch, 0, 6.3, 0, 4));
    g.children[g.children.length - 1].rotation.y = Math.PI / 4;
  } else {
    g.add(cyl(1.4, 1.7, 6.5, C.stone, 0, 0, 0, 8));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.add(box(0.5, 0.6, 0.5, C.stone, Math.cos(a) * 1.35, 6.5, Math.sin(a) * 1.35));
    }
    if (age >= 4) g.add(cone(1.9, 2.4, C.roofSlate, 0, 7.1, 0, 8));
  }
  return g;
}

/** Mauerring: Palisade (Holz) oder Steinmauer, mit Tor im Süden. */
export function buildWall(radius: number, stone: boolean): THREE.Group {
  const g = new THREE.Group();
  const gateHalf = 0.09; // Bogenmaß um Süden frei für das Tor
  if (!stone) {
    const n = Math.round(radius * 2 * Math.PI / 0.55);
    const geo = new THREE.CylinderGeometry(0.22, 0.25, 3, 5);
    geo.translate(0, 1.5, 0);
    const tip = new THREE.ConeGeometry(0.23, 0.6, 5);
    tip.translate(0, 3.3, 0);
    const im = new THREE.InstancedMesh(geo, mat(C.wood), n);
    const it = new THREE.InstancedMesh(tip, mat(C.woodLight), n);
    const m = new THREE.Matrix4();
    let k = 0;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      if (Math.abs(a - Math.PI) < gateHalf) continue;
      m.makeScale(1, 0.85 + ((i * 7) % 5) * 0.05, 1);
      m.setPosition(Math.sin(a) * radius, 0, -Math.cos(a) * radius);
      im.setMatrixAt(k, m); it.setMatrixAt(k, m); k++;
    }
    im.count = it.count = k;
    im.castShadow = it.castShadow = true;
    g.add(im, it);
  } else {
    const n = Math.round(radius * 2 * Math.PI / 2.4);
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      if (Math.abs(a - Math.PI) < gateHalf) continue;
      const seg = new THREE.Group();
      seg.add(box(2.5, 3.4, 1.1, C.stone));
      seg.add(box(0.8, 0.6, 1.1, C.stone, -0.7, 3.4, 0), box(0.8, 0.6, 1.1, C.stone, 0.7, 3.4, 0));
      seg.position.set(Math.sin(a) * radius, 0, -Math.cos(a) * radius);
      seg.rotation.y = -a;
      g.add(seg);
    }
  }
  // Torhaus im Süden
  const gate = new THREE.Group();
  gate.add(box(1.2, 4.6, 1.4, stone ? C.stoneDark : C.wood, -2.6, 0, 0), box(1.2, 4.6, 1.4, stone ? C.stoneDark : C.wood, 2.6, 0, 0));
  gate.add(box(6.4, 0.8, 1.4, stone ? C.stoneDark : C.woodDark, 0, 4.6, 0));
  gate.position.set(0, 0, radius);
  g.add(gate);
  return g;
}

/** Wilder Wald außerhalb der Karte und Streubäume: ein InstancedMesh pro Teil, damit es auf dem Handy flüssig bleibt. */
export function buildWilds(seed: number, inner: number, outer: number, count: number, avoid: (x: number, z: number) => boolean): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.CylinderGeometry(0.2, 0.28, 1.4, 5); trunk.translate(0, 0.7, 0);
  const crown = new THREE.ConeGeometry(1.4, 3.6, 6); crown.translate(0, 2.8, 0);
  const tr = new THREE.InstancedMesh(trunk, mat(C.woodDark), count);
  const cr = new THREE.InstancedMesh(crown, mat(C.leafDark), count);
  const r = rnd(seed);
  const m = new THREE.Matrix4();
  const col = new THREE.Color();
  let k = 0;
  for (let i = 0; i < count * 3 && k < count; i++) {
    const a = r() * Math.PI * 2, d = inner + Math.sqrt(r()) * (outer - inner);
    const x = Math.sin(a) * d, z = -Math.cos(a) * d;
    if (avoid(x, z)) continue;
    const s = 0.8 + r() * 0.9;
    m.makeScale(s, s * (0.8 + r() * 0.5), s);
    m.setPosition(x, 0, z);
    tr.setMatrixAt(k, m); cr.setMatrixAt(k, m);
    cr.setColorAt(k, col.setHex([C.leafDark, C.leaf, 0x35663a][Math.floor(r() * 3)]));
    k++;
  }
  tr.count = cr.count = k;
  cr.castShadow = true;
  g.add(tr, cr);
  return g;
}
