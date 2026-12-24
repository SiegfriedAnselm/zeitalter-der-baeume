// Low-Poly-Modelle aus Grundformen. Keine Dateien, keine Texturen: alles entsteht hier im Code.
// Später lassen sich einzelne Modelle durch geladene Dateien (glTF) ersetzen, ohne die Karte zu ändern.
import * as THREE from 'three';
import type { FillStage, MapModel, WallMaterial } from '../data/map';

export const C = {
  wood: 0x8a5a33, woodDark: 0x5e3d22, woodLight: 0xb98a55,
  plaster: 0xe6d6b8, stone: 0x9a968c, stoneDark: 0x6f6b63,
  thatch: 0xc9a24a, roofRed: 0xa2452f, roofSlate: 0x4f5866, roofGreen: 0x4f6b3a,
  leaf: 0x3f7a3a, leafDark: 0x2f5f30, leafLight: 0x6a9a3e, grass: 0x6f9a48,
  water: 0x3d7fa8, field: 0xc9b04d, soil: 0x7a5a3a, metal: 0x77787a, copper: 0xb8733a,
  gold: 0xe0b03a, fire: 0xff8a2a, cloth: 0xc63d36, white: 0xf2efe8, black: 0x2a2826,
};

export type ColorPalette = typeof C;

const mats = new Map<string, THREE.Material>();
type MatFactory = (color: number, opts: { emissive?: number; transparent?: number }) => THREE.Material;
let customMatFactory: MatFactory | null = null;

/** Stil-Probe (Phase 6.5): tauscht Farbpalette und Material-Stil aus, ohne Modelle umzubauen. */
export function setStyleAppearance(palette: ColorPalette, factory: MatFactory) {
  Object.assign(C, palette);
  WALL_LOOK.palisade.color = C.wood;
  WALL_LOOK.stone.color = C.stone;
  customMatFactory = factory;
  mats.clear();
}

export function mat(color: number, opts: { emissive?: number; transparent?: number } = {}): THREE.Material {
  const key = `${color}-${opts.emissive ?? 0}-${opts.transparent ?? 1}`;
  let m = mats.get(key);
  if (!m) {
    m = customMatFactory
      ? customMatFactory(color, opts)
      : new THREE.MeshLambertMaterial({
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

/** Bewegte Teile markieren: Sie bleiben eigene Objekte, alles andere fasst die Karte zu wenigen Zeichenaufrufen zusammen. */
export function live(...objs: THREE.Object3D[]) {
  for (const o of objs) o.userData.live = true;
}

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
  live(...puffs); anims.push((t) => {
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

/** Baustoffe je Stufe: Holz und Stroh → Fachwerk → Putz mit Ziegeldach → Stein mit Schiefer. */
export function tierMaterials(tier: number) {
  return {
    early: tier <= 2,
    wall: tier <= 1 ? C.woodLight : tier === 2 ? C.wood : tier <= 4 ? C.plaster : C.stone,
    roof: tier <= 2 ? C.thatch : tier <= 4 ? C.roofRed : C.roofSlate,
  };
}

/**
 * Baut ein Modell in Grundgröße. `tier` (Stufe) wählt Baustoffe und Form (mehr Anbauten);
 * das Hauptgebäude bekommt als Stufe die Epoche. Größe und Details je Level setzt `buildSlotModel`.
 */
export function buildModel(kind: MapModel, tier: number, anims: Anim[], fill?: FillStage): THREE.Group {
  const g = new THREE.Group();
  const { early: stoneAge, wall, roof: roofC } = tierMaterials(tier);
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
      live(flag); anims.push((t) => { flag.rotation.y = Math.sin(t * 2.4) * 0.25; flag.scale.x = 1 + Math.sin(t * 5) * 0.05; });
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
      live(...flames); anims.push((t) => flames.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * 9 + i * 2) * 0.2; }));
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
      live(wheel); anims.push((_t, dt) => { wheel.rotation.x += dt * 1.2; });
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
      // Mit Füllstand zeigen die Kisten davor, wie voll das Lager ist (fillGoods), sonst wie bisher je Stufe
      if (fill === undefined) for (let i = 0; i < tier + 1; i++) g.add(box(1, 0.8, 1, C.woodLight, -2.5 + i * 1.2, 0, 2.8));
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
      live(glow); anims.push((t) => glow.scale.setScalar(1 + Math.sin(t * 7) * 0.08));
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
      live(hub); anims.push((_t, dt) => { hub.rotation.z += dt * 0.8; });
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
    // ── Urzeit und Jungsteinzeit (Runde 3, Phase 1.5) ──
    case 'lumbercamp': {
      // Holzfällerplatz am Waldrand: Stümpfe, Stapel, Hackklotz mit Axt, Unterstand
      for (let i = 0; i < 5 + tier; i++) g.add(cyl(0.45, 0.55, 0.5, C.woodLight, (r() - 0.5) * 9, 0, (r() - 0.5) * 7 - 1, 7));
      for (let row = 0; row < 2 + Math.min(tier, 2); row++) for (let i = 0; i < 4 - (row % 2); i++) {
        const log = cyl(0.32, 0.32, 3.2, C.wood, 2.5 + i * 0.66 + (row % 2) * 0.33, 0, 2.6, 6);
        log.rotation.x = Math.PI / 2;
        log.position.y = 0.32 + row * 0.55;
        g.add(log);
      }
      g.add(cyl(0.5, 0.55, 0.7, C.woodLight, -1.5, 0, 2.5, 7), box(0.08, 0.9, 0.08, C.woodDark, -1.5, 0.7, 2.5), box(0.5, 0.25, 0.08, C.metal, -1.3, 1.5, 2.5));
      for (const [x, z] of [[-4.2, 0.2], [-2.2, 0.2], [-4.2, 2.2], [-2.2, 2.2]]) g.add(box(0.18, 2, 0.18, C.wood, x, 0, z));
      g.add(roof(2.4, 2.4, 0.9, roofC, 2, -3.2, 1.2));
      break;
    }
    case 'forester': {
      // Förster: Hütte mit Setzlingsbeeten
      house(g, 3, 2.6, 2, wall, roofC, 0, -2);
      for (let i = 0; i < 3 + tier; i++) for (let j = 0; j < 3; j++) {
        g.add(box(0.9, 0.12, 0.9, C.soil, -3 + i * 1.3, 0, 1.4 + j * 1.3));
        g.add(cone(0.3, 0.7 + ((i + j) % 3) * 0.2, C.leafLight, -3 + i * 1.3, 0.1, 1.4 + j * 1.3, 5));
      }
      break;
    }
    case 'workbench': {
      // Werkplatz: offenes Dach, Werkbank, Steinblöcke, Speere am Gestell
      for (const [x, z] of [[-2, -1.4], [2, -1.4], [-2, 1.4], [2, 1.4]]) g.add(box(0.2, 2.2, 0.2, C.wood, x, 0, z));
      g.add(roof(4.2, 3, 1, roofC, 2.2));
      g.add(box(2.4, 0.9, 0.9, C.woodLight, 0, 0, -0.3), box(0.5, 0.35, 0.4, C.stoneDark, -0.6, 0.9, -0.3), box(0.6, 0.15, 0.2, C.metal, 0.5, 0.9, -0.3));
      for (let i = 0; i < 3; i++) g.add(rockMini(C.stone).translateX(-1.4 + i * 0.6).translateZ(2.2).translateY(-0.4));
      g.add(box(1.6, 0.12, 0.12, C.woodDark, 2.9, 1.3, 0));
      for (let i = 0; i < 3; i++) { const sp = cyl(0.04, 0.04, 2, C.woodLight, 2.9, 0, -0.6 + i * 0.6, 4); sp.rotation.z = 0.15; g.add(sp); }
      break;
    }
    case 'stonepile': {
      // Steinsammler: Lesesteinhaufen und Tragekorb
      for (let i = 0; i < 8 + tier * 3; i++) rock(g, (r() - 0.5) * 10, (r() - 0.5) * 10, 0.35 + r() * 0.6);
      g.add(cone(1.8, 1.4, C.stone, 2.5, 0, 2.5, 7), cone(1.3, 1, C.stoneDark, -2.8, 0, 1.8, 7));
      g.add(cyl(0.45, 0.35, 0.6, C.thatch, 0, 0, 3.8, 8));
      break;
    }
    case 'armorer': {
      // Rüstmacher: Werkstatt mit Gestell, auf dem Lederrüstungen hängen
      house(g, 4, 3, 2.3, wall, roofC);
      for (let i = 0; i < 2 + Math.min(tier, 2); i++) {
        g.add(box(0.1, 1.6, 0.1, C.woodDark, -1.5 + i * 1.1, 0, 2.6), box(0.7, 0.9, 0.3, 0x7a4a2a, -1.5 + i * 1.1, 0.8, 2.6));
      }
      break;
    }
    case 'dock': {
      // Fischer am Ufer: Steg, Boot, Netz zum Trocknen, Hütte
      const pier = box(1.2, 0.2, 5, C.wood, 0, 0.25, -2.2);
      g.add(pier);
      for (const z of [-4.4, -2.2, 0]) g.add(box(0.2, 0.8, 0.2, C.woodDark, -0.5, -0.3, z), box(0.2, 0.8, 0.2, C.woodDark, 0.5, -0.3, z));
      const boat = new THREE.Group();
      boat.add(box(2, 0.45, 0.85, C.woodDark, 0, 0, 0), cyl(0.05, 0.05, 1.4, C.woodDark, 0, 0.45, 0, 4));
      boat.position.set(1.6, 0.1, -3.8);
      g.add(boat);
      live(boat); anims.push((t) => { boat.position.y = 0.1 + Math.sin(t * 2) * 0.06; boat.rotation.z = Math.sin(t * 1.3) * 0.05; });
      house(g, 2.6, 2.2, 1.8, wall, roofC, -1.8, 2);
      g.add(box(0.08, 1.5, 0.08, C.woodDark, 1.4, 0, 1.2), box(0.08, 1.5, 0.08, C.woodDark, 2.8, 0, 1.2), box(1.4, 0.9, 0.04, 0xd9cfae, 2.1, 0.6, 1.2));
      break;
    }
    case 'well': {
      g.add(cyl(1, 1.1, 0.9, C.stone, 0, 0, 0, 10));
      const water = mesh(new THREE.CircleGeometry(0.8, 10), C.water, 0, 0.92, 0, false);
      water.rotation.x = -Math.PI / 2;
      g.add(water);
      g.add(box(0.15, 1.9, 0.15, C.wood, -1, 0.9, 0), box(0.15, 1.9, 0.15, C.wood, 1, 0.9, 0), box(2.3, 0.15, 0.15, C.woodDark, 0, 2.7, 0));
      g.add(roof(2.4, 1.6, 0.7, roofC, 2.8));
      g.add(cyl(0.25, 0.22, 0.35, C.woodLight, 0.4, 0.9, 1.4, 7));
      if (tier >= 2) g.add(box(2.4, 0.5, 0.6, C.stone, 0, 0, 2.2)); // Tränke
      break;
    }
    case 'claypit': {
      const pit = mesh(new THREE.CylinderGeometry(5, 4, 0.5, 10), 0x9a6a46, 0, -0.2, 0);
      g.add(pit);
      for (let i = 0; i < 4 + tier * 2; i++) g.add(box(0.7, 0.5, 0.7, 0xb87a52, 3.5 + (i % 3) * 0.8, Math.floor(i / 3) * 0.5, 3.5 - Math.floor(i / 3) * 0.2));
      g.add(cyl(0.6, 0.6, 0.5, C.water, -3.5, 0, 3, 10));
      g.add(box(0.1, 1.2, 0.1, C.woodDark, -1, 0, 1.5));
      break;
    }
    case 'charcoal': {
      // Köhlerei: Kohlenmeiler (rauchender Erdhügel), Holzstapel, Köhlerhütte
      g.add(mesh(new THREE.SphereGeometry(2.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x4a3a2c, 0, 0, 0));
      if (tier >= 2) g.add(mesh(new THREE.SphereGeometry(1.6, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0x4a3a2c, 3, 0, -1.5));
      smoke(g, anims, 0, 2.2, 0, true);
      for (let i = 0; i < 3; i++) { const log = cyl(0.25, 0.25, 2.4, C.wood, -3.2, 0.25 + i * 0.45, 2, 6); log.rotation.x = Math.PI / 2; g.add(log); }
      for (const [x, z] of [[2, 2.2], [3.6, 2.2], [2, 3.6], [3.6, 3.6]]) g.add(box(0.15, 1.6, 0.15, C.wood, x, 0, z));
      g.add(roof(2, 2, 0.8, roofC, 1.6, 2.8, 2.9));
      break;
    }
    case 'tannery': {
      // Gerberei: Hütte, Bottiche, Häute auf Rahmen
      house(g, 3.4, 2.6, 2.1, wall, roofC, -1.2, -1.4);
      for (let i = 0; i < 2 + Math.min(tier, 2); i++) g.add(cyl(0.6, 0.55, 0.6, C.woodDark, -2.6 + i * 1.4, 0, 1.6, 9));
      for (let i = 0; i < 2; i++) {
        g.add(box(0.1, 1.8, 0.1, C.wood, 1.6 + i * 1.5, 0, -0.4), box(0.1, 1.8, 0.1, C.wood, 1.6 + i * 1.5, 0, 0.8));
        g.add(box(0.05, 1.1, 1.1, 0xa0784e, 1.6 + i * 1.5, 0.6, 0.2));
      }
      break;
    }
    case 'pottery': {
      // Töpferei: Haus, kleiner Kuppelofen, Krüge
      house(g, 3.6, 2.8, 2.2, wall, roofC, -0.8, -1);
      g.add(mesh(new THREE.SphereGeometry(1.1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0xa0583a, 2.4, 0, 1.2));
      for (let i = 0; i < 3 + tier; i++) g.add(cyl(0.22, 0.3, 0.6, 0xb8683e, -2 + i * 0.6, 0, 1.6, 7));
      break;
    }
    case 'brickkiln': {
      // Brennofen: gemauerter Ofen mit Schlot und Ziegelstapeln
      g.add(box(2.6, 2.2, 2.6, 0x9a4a32), box(0.8, 2, 0.8, 0x8a3e2a, 0.6, 2.2, -0.6));
      const glow = box(0.7, 0.6, 0.1, C.fire, 0, 0.3, 1.32);
      glow.material = mat(C.fire, { emissive: 0xd0501a });
      g.add(glow);
      smoke(g, anims, 0.6, 4.4, -0.6, true);
      for (let i = 0; i < 2 + tier; i++) g.add(box(1.1, 0.5, 0.6, 0xb0563a, -2.8 + (i % 2) * 1.2, Math.floor(i / 2) * 0.5, 2.4));
      break;
    }
    case 'oven': {
      // Steinofen: Kuppel aus Lehm und Steinen, Feuerholz, Tisch mit Fladenbrot
      g.add(mesh(new THREE.SphereGeometry(1.5, 9, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xb08a5a, 0, 0, 0));
      const glow = box(0.7, 0.5, 0.1, C.fire, 0, 0.1, 1.45);
      glow.material = mat(C.fire, { emissive: 0xd0501a });
      g.add(glow);
      smoke(g, anims, 0, 1.6, 0);
      g.add(box(1.8, 0.8, 0.8, C.woodLight, 2.3, 0, 1));
      for (let i = 0; i < 3; i++) g.add(cyl(0.3, 0.3, 0.08, 0xd9b06a, 1.7 + i * 0.6, 0.8, 1, 8));
      for (let i = 0; i < 3; i++) { const log = cyl(0.2, 0.2, 1.6, C.wood, -2.3, 0.2 + i * 0.35, 0.5, 6); log.rotation.x = Math.PI / 2; g.add(log); }
      if (tier >= 2) house(g, 3, 2.4, 2, wall, roofC, -0.5, -3);
      break;
    }
    case 'pen': {
      // Pferch: Zaun aus Ästen, Ziegen, Futterkrippe
      fence(g, 10, 8);
      g.add(box(2, 0.6, 0.6, C.wood, -3, 0, -3));
      for (let i = 0; i < 3 + tier * 2; i++) {
        const goat = new THREE.Group();
        goat.add(box(0.8, 0.45, 0.35, 0xe8e0d0, 0, 0.55, 0), box(0.25, 0.35, 0.25, 0xe8e0d0, 0.45, 0.85, 0));
        for (const [x, z] of [[-0.3, -0.1], [0.3, -0.1], [-0.3, 0.1], [0.3, 0.1]]) goat.add(box(0.08, 0.45, 0.08, C.woodDark, x, 0, z));
        const bx = -3.5 + r() * 7, bz = -2.5 + r() * 5, ph = r() * 6;
        goat.position.set(bx, 0, bz);
        g.add(goat);
        live(goat); anims.push((t) => { goat.position.x = bx + Math.sin(t * 0.25 + ph) * 0.6; goat.rotation.y = Math.sin(t * 0.25 + ph) > 0 ? 0 : Math.PI; });
      }
      break;
    }
    case 'ancestorfire': {
      // Ahnenfeuer: Steinkreis mit Totempfählen um ein hohes Feuer
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.add(box(0.4, 1.6 + (i % 2) * 0.6, 0.3, C.stoneDark, Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6));
      }
      for (const [x, z] of [[-1.4, -1.8], [1.4, -1.8]]) {
        g.add(cyl(0.25, 0.3, 3.2, C.woodDark, x, 0, z, 6));
        g.add(box(0.7, 0.4, 0.5, C.cloth, x, 2.4, z));
      }
      const flame = cone(0.8, 2.2, C.fire, 0, 0, 0, 5);
      flame.material = mat(C.fire, { emissive: 0xd0501a });
      g.add(flame);
      live(flame); anims.push((t) => { flame.scale.y = 1 + Math.sin(t * 8) * 0.18; });
      smoke(g, anims, 0, 2.6, 0);
      break;
    }
    case 'waterwheel': {
      // Wasserrad im Fluss (Platzhalter-Form bis Phase 5): Rad, Achse, Lager auf Pfählen
      const wheel = new THREE.Group();
      const rim = mesh(new THREE.TorusGeometry(1.6, 0.15, 5, 14), C.woodDark);
      wheel.add(rim);
      for (let i = 0; i < 8; i++) { const sp = box(0.3, 1.5, 0.12, C.wood, 0, -0.75, 0); sp.rotation.z = (i / 8) * Math.PI * 2; const arm = new THREE.Group(); arm.add(sp); arm.rotation.z = (i / 8) * Math.PI * 2; wheel.add(arm); }
      wheel.position.set(0, 1.2, 0);
      wheel.rotation.y = Math.PI / 2;
      g.add(wheel);
      g.add(box(0.3, 1.6, 0.3, C.woodDark, 0, 0, 1.1), box(0.3, 1.6, 0.3, C.woodDark, 0, 0, -1.1));
      live(wheel); anims.push((_t, dt) => { wheel.rotation.x += dt * 0.9; });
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
        live(deer); anims.push((t) => {
          deer.position.x = base.x + Math.sin(t * 0.3 + ph) * 2;
          deer.position.z = base.z + Math.cos(t * 0.23 + ph) * 1.5;
          deer.rotation.y = -Math.atan2(Math.cos(t * 0.3 + ph) * 0.6, -Math.sin(t * 0.23 + ph) * 0.35) + Math.PI / 2;
        });
      }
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
        live(sheep); anims.push((t) => { sheep.position.x = bx + Math.sin(t * 0.2 + ph) * 0.8; sheep.rotation.y = Math.sin(t * 0.2 + ph) > 0 ? 0 : Math.PI; });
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
      live(cart); anims.push((t) => { cart.position.set(0, 0, 4 + ((Math.sin(t * 0.5) + 1) / 2) * 4); });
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
  if (fill !== undefined) fillGoods(g, kind, fill);
  return g;
}

/**
 * Füllstand eines Lagers (Spielerwunsch 15.12.2026): leer = nur Paletten, je 25 % ein Viertel der Waren davor.
 * Die Waren stehen immer auf denselben Plätzen (`FILL_EXTENT`), damit das Gebäude beim Füllen nicht schrumpft.
 */
const FILL_SPOTS = 12;
export const FILL_EXTENT: Partial<Record<MapModel, number>> = { store: 3.55, granary: 3.55 };

/** Nur die Waren (Paletten und Stapel) eines Lagers, z. B. vor einem KI-Modell (ki.ts). */
export function buildFillGoods(kind: MapModel, fill: FillStage): THREE.Group {
  const g = new THREE.Group();
  fillGoods(g, kind, fill);
  return g;
}

function fillGoods(g: THREE.Group, kind: MapModel, fill: FillStage) {
  // Vor dem Eingang (−z zeigt zur Stadtmitte), damit man den Füllstand von der Straße aus sieht
  const count = Math.round((fill / 100) * FILL_SPOTS);
  if (kind === 'granary') {
    // Säcke als Haufen auf einer Strohmatte vor dem Speicher: 5 unten, 4 darüber, 3 oben
    g.add(box(5.2, 0.08, 1.3, C.thatch, 0, 0, -2.9));
    const spots: Array<[number, number]> = [];
    [5, 4, 3].forEach((n, layer) => { for (let i = 0; i < n; i++) spots.push([(i - (n - 1) / 2) * 0.98, layer]); });
    for (const [x, layer] of spots.slice(0, count)) {
      const sack = mesh(new THREE.DodecahedronGeometry(0.5, 0), C.plaster, x, 0.08 + 0.32 + layer * 0.58, -2.9);
      sack.scale.set(1, 0.72, 0.95);
      g.add(sack);
    }
    return;
  }
  if (kind !== 'store') return;
  // Kisten auf vier Paletten vor dem Lager, Lage für Lage (3 Lagen)
  for (let i = 0; i < 4; i++) g.add(box(1.2, 0.14, 1.2, C.woodDark, -1.95 + i * 1.3, 0, -2.9));
  for (let k = 0; k < count; k++) {
    const i = k % 4, layer = Math.floor(k / 4);
    g.add(box(1.05, 0.85, 1.05, layer === 1 ? C.wood : C.woodLight, -1.95 + i * 1.3, 0.14 + layer * 0.85, -2.9));
  }
}

function rockMini(color: number) {
  const m = mesh(new THREE.DodecahedronGeometry(0.35, 0), color, 0, 0.7, 0);
  return m;
}

/** Größe je Level: Level 1 = 80 %, Level 5 und mehr = 100 % des Platzes. Ab Stufe 2 fängt es bei 96 % an, damit ein Ausbau nie schrumpft. */
export function levelScale(level: number, tier = 1): number {
  const k = Math.max(1, Math.min(5, level)) - 1;
  return tier > 1 ? 0.96 + 0.01 * k : 0.8 + 0.05 * k;
}

/** Radius eines Objekts um seinen Ursprung (x/z). */
export function footprint(obj: THREE.Object3D): number {
  obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj);
  return Math.max(Math.abs(b.min.x), Math.abs(b.max.x), Math.abs(b.min.z), Math.abs(b.max.z));
}

/** Details je Level: ab Level 3 Kisten und Fässer, ab Level 5 ein Wimpel, ab Level 10 ein zweiter. */
function levelDetails(g: THREE.Group, level: number, radius: number, anims: Anim[]) {
  if (level >= 3) {
    const x = radius * 0.7, z = radius * 0.7;
    g.add(box(0.7, 0.6, 0.7, C.woodLight, x, 0, z), cyl(0.3, 0.3, 0.7, C.woodDark, x - 0.9, 0, z + 0.1, 8));
  }
  for (const [lv, side] of [[5, -1], [10, 1]] as const) {
    if (level < lv) continue;
    const px = side * radius * 0.75, pz = -radius * 0.6;
    g.add(cyl(0.06, 0.06, 3.2, C.woodDark, px, 0, pz, 4));
    const flag = box(0.9, 0.5, 0.04, lv === 5 ? C.cloth : C.gold, px + 0.45, 2.7, pz);
    g.add(flag);
    live(flag); anims.push((t) => { flag.rotation.y = Math.sin(t * 2.2 + px) * 0.3; });
  }
}

/**
 * Modell für einen Platz: Grundmodell (oder Platzhalter), Details je Level, dann auf den Fußabdruck des Platzes eingepasst
 * und mit dem Level skaliert. So überlappt nie etwas, egal wie groß ein Modell gebaut ist.
 */
export function buildSlotModel(
  model: MapModel | undefined, size: number, tier: number, level: number, anims: Anim[], color = 0x8a8478, age = 1, fill?: FillStage,
): THREE.Group {
  const inner = model ? buildModel(model, tier, anims, fill) : buildPlaceholder(color, age, tier);
  // Lager mit Füllstand: fester Platz für die Waren, damit die Größe nicht vom Füllstand abhängt
  const reserved = fill !== undefined && model ? FILL_EXTENT[model] ?? 0 : 0;
  levelDetails(inner, level, Math.max(2, Math.max(reserved, footprint(inner)) * 0.85), anims);
  const fit = Math.min(1, size / Math.max(0.1, reserved, footprint(inner)));
  inner.scale.setScalar(fit * levelScale(level, tier));
  const g = new THREE.Group();
  g.add(inner);
  return g;
}

/** Schlichter Platzhalter für Gebäude, deren Modell erst mit ihrer Phase kommt: Sockel, Block, Flachdach in der Sektor-Farbe. */
export function buildPlaceholder(color: number, age: number, tier: number): THREE.Group {
  const g = new THREE.Group();
  const h = 1.8 + Math.min(age, 10) * 0.25 + (tier - 1) * 0.3;
  g.add(box(4.6, 0.25, 4.6, C.stoneDark));
  g.add(box(3.6, h, 3.2, color, 0, 0.25, 0));
  g.add(box(3.9, 0.25, 3.5, C.black, 0, 0.25 + h, 0));
  g.add(box(0.9, 1.3, 0.1, C.woodDark, 0, 0.25, 1.62));
  return g;
}

/** Baustelle: abgesteckter Platz mit Schnur, Pfählen, Bauholz und einem Gerüst – freigeschaltet, aber noch nicht gebaut. */
export function buildSite(size: number, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();
  const h = size * 0.68;
  const ground = mesh(new THREE.PlaneGeometry(h * 2, h * 2), C.soil, 0, 0.05, 0, false, { transparent: 0.6 });
  ground.rotation.x = -Math.PI / 2;
  g.add(ground);
  for (const [x, z] of [[-h, -h], [h, -h], [-h, h], [h, h]]) g.add(box(0.18, 0.9, 0.18, C.woodLight, x, 0, z));
  for (const [x, z, w, d] of [[0, -h, h * 2, 0.04], [0, h, h * 2, 0.04], [-h, 0, 0.04, h * 2], [h, 0, 0.04, h * 2]]) g.add(box(w, 0.04, d, C.white, x, 0.75, z));
  // Gerüst und Bauholz
  const s = Math.min(1, size / 4);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(box(0.14, 2.4 * s, 0.14, C.wood, x * s, 0, z * s));
  g.add(box(2.3 * s, 0.1, 2.3 * s, C.woodLight, 0, 1.6 * s, 0));
  for (let i = 0; i < 3; i++) { const log = cyl(0.18, 0.18, 2 * s, C.woodLight, h * 0.5, 0.18 + i * 0.32, -h * 0.4, 6); log.rotation.x = Math.PI / 2; g.add(log); }
  // Ein Wimpel zeigt: Hier kann gebaut werden
  const flag = box(0.7, 0.4, 0.04, 0xe0a640, -h + 0.35, 1.25, -h);
  g.add(cyl(0.04, 0.04, 1.7, C.woodDark, -h, 0, -h, 4), flag);
  live(flag); anims.push((t) => { flag.rotation.y = Math.sin(t * 2.6 + size) * 0.35; });
  return g;
}

/** Baustoff eines Turms je Stufe: Holzgerüst, Holz auf Steinsockel, Stein, Stein mit Schieferdach, ab Stufe 7 Stahl und Beton. */
function towerMaterial(tier: number) {
  if (tier <= 1) return { body: C.wood, top: C.thatch, stone: false };
  if (tier === 2) return { body: C.woodDark, top: C.thatch, stone: false };
  if (tier <= 6) return { body: C.stone, top: tier >= 4 ? C.roofSlate : C.stone, stone: true };
  return { body: 0x7d8288, top: 0x50565e, stone: true };
}

/** Kopfteil je Turmtyp – so erkennt man, welcher Turm wo steht. */
function towerHead(g: THREE.Group, node: string | undefined, y: number, anims: Anim[]) {
  switch (node) {
    case 'tw_bow': g.add(box(3, 0.2, 3, C.woodLight, 0, y, 0)); for (let i = 0; i < 4; i++) g.add(box(0.08, 1, 0.08, C.woodDark, -1 + i * 0.66, y + 0.2, 1.3)); break;
    case 'tw_fire': { const f = cone(0.5, 1, C.fire, 0, y, 0, 5); f.material = mat(C.fire, { emissive: 0xd0501a }); g.add(cyl(0.7, 0.5, 0.5, C.black, 0, y - 0.3, 0, 8), f); live(f); anims.push((t) => { f.scale.y = 1 + Math.sin(t * 9) * 0.2; }); break; }
    case 'tw_ballista': g.add(box(0.3, 0.3, 2.6, C.woodDark, 0, y + 0.2, 0.3), box(2.2, 0.15, 0.15, C.wood, 0, y + 0.3, 0.9)); break;
    case 'tw_trebuchet': { const arm = box(0.2, 0.2, 4, C.woodDark, 0, y + 1.2, 0); arm.rotation.x = -0.5; g.add(box(0.2, 1.5, 0.2, C.wood, -0.5, y, 0), box(0.2, 1.5, 0.2, C.wood, 0.5, y, 0), arm); break; }
    case 'tw_cannon': case 'tw_mortar': { const b = cyl(0.3, 0.35, node === 'tw_mortar' ? 1 : 2, C.black, 0, y, 0.5, 8); b.rotation.x = node === 'tw_mortar' ? 0.4 : Math.PI / 2.4; g.add(b); break; }
    case 'tw_tesla': { const s = mesh(new THREE.IcosahedronGeometry(0.6, 0), 0x9ad0ff, 0, y + 1.2, 0, true, { emissive: 0x3a7ad0 }); g.add(cyl(0.15, 0.15, 1.2, C.metal, 0, y, 0, 6), s); live(s); anims.push((t) => { s.scale.setScalar(1 + Math.sin(t * 12) * 0.1); }); break; }
    case 'tw_laser': g.add(cyl(0.4, 0.4, 0.8, C.metal, 0, y, 0, 8), mesh(new THREE.IcosahedronGeometry(0.35, 1), 0xff4a4a, 0, y + 1, 0, true, { emissive: 0xc02020 })); break;
    default: break;
  }
}

/** Einzelner Turm: Stufe = Baustoff/Form, Level = Höhe (und ab Level 5 ein Banner), Typ = Kopfteil. */
export function buildTower(node: string | undefined, tier: number, level: number, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();
  const m = towerMaterial(tier);
  const h = 4 + Math.min(level, 10) * 0.35;
  if (!m.stone) {
    for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) g.add(box(0.25, h, 0.25, m.body, x, 0, z));
    if (tier === 2) g.add(box(2.2, 1, 2.2, C.stoneDark));
    g.add(box(2.4, 0.25, 2.4, C.woodLight, 0, h, 0));
    g.add(box(2.4, 0.7, 0.15, m.body, 0, h + 0.25, 1.15), box(2.4, 0.7, 0.15, m.body, 0, h + 0.25, -1.15));
  } else {
    g.add(cyl(1.4, 1.7, h, m.body, 0, 0, 0, 8));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.add(box(0.5, 0.6, 0.5, m.body, Math.cos(a) * 1.35, h, Math.sin(a) * 1.35));
    }
  }
  towerHead(g, node, h + 0.3, anims);
  if (!node || node === 'tw_wood') {
    const c = cone(1.9, 1.6, m.top, 0, h + 0.6, 0, 4);
    c.rotation.y = Math.PI / 4;
    if (tier >= 4 || !m.stone) g.add(c);
  }
  if (level >= 5) {
    const flag = box(1, 0.6, 0.04, C.cloth, 0.5, h + 2.6, 0);
    g.add(cyl(0.05, 0.05, 2.4, C.woodDark, 0, h + 0.6, 0, 4), flag);
    live(flag); anims.push((t) => { flag.rotation.y = Math.sin(t * 2.4) * 0.3; });
  }
  return g;
}

const WALL_LOOK: Record<WallMaterial, { color: number; height: number; kind: 'stakes' | 'block' | 'field' }> = {
  palisade: { color: C.wood, height: 3, kind: 'stakes' },
  earth: { color: 0x8a6a46, height: 3.2, kind: 'stakes' },
  stone: { color: C.stone, height: 3.4, kind: 'block' },
  castle: { color: 0xa8a294, height: 4.4, kind: 'block' },
  fortress: { color: 0x8f8a80, height: 5, kind: 'block' },
  bastion: { color: 0x7f7a70, height: 5.2, kind: 'block' },
  star: { color: 0x6f7a62, height: 4.6, kind: 'block' },
  bunker: { color: 0x9a9a94, height: 3.6, kind: 'block' },
  forcefield: { color: 0x6ac8ff, height: 7, kind: 'field' },
  ward: { color: 0xc9a2ff, height: 6, kind: 'field' },
};

/**
 * Mauerring mit Tor im Süden: Baustoff je Stufe (Palisade → Erdwall → Stein → Burg → … → Bunker → Kraftfeld → Bannkreis),
 * Höhe je Level, Ausbauten (Zinnen, Wachglocke, Ausbesserung) sichtbar. Alles als InstancedMesh – ein Ring kostet nur wenige Zeichenaufrufe.
 */
export function buildWall(radius: number, material: WallMaterial, level: number, details: string[], anims: Anim[]): THREE.Group {
  const g = new THREE.Group();
  const look = WALL_LOOK[material];
  const hScale = 0.85 + Math.min(level, 10) * 0.03;
  const height = look.height * hScale;
  const gateHalf = 0.09; // Bogenmaß um Süden frei für das Tor
  const mtx = new THREE.Matrix4();
  if (look.kind === 'field') {
    const geo = new THREE.CylinderGeometry(radius, radius, height, 96, 1, true, Math.PI + gateHalf, Math.PI * 2 - gateHalf * 2);
    geo.translate(0, height / 2, 0);
    const field = new THREE.Mesh(geo, mat(look.color, { emissive: look.color, transparent: 0.28 }));
    (field.material as THREE.Material).side = THREE.DoubleSide;
    field.castShadow = false;
    g.add(field);
    live(field); anims.push((t) => { field.scale.y = 1 + Math.sin(t * 1.5) * 0.03; });
    const base = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.35, 4, 96), mat(look.color, { emissive: look.color }));
    base.rotation.x = Math.PI / 2;
    g.add(base);
  } else if (look.kind === 'stakes') {
    const n = Math.round((radius * 2 * Math.PI) / 0.55);
    const geo = new THREE.CylinderGeometry(0.22, 0.25, height, 5);
    geo.translate(0, height / 2, 0);
    const tip = new THREE.ConeGeometry(0.23, 0.6, 5);
    tip.translate(0, height + 0.3, 0);
    const im = new THREE.InstancedMesh(geo, mat(look.color), n);
    const it = new THREE.InstancedMesh(tip, mat(C.woodLight), n);
    let k = 0;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      if (Math.abs(a - Math.PI) < gateHalf) continue;
      mtx.makeScale(1, 0.85 + ((i * 7) % 5) * 0.05, 1);
      mtx.setPosition(Math.sin(a) * radius, 0, -Math.cos(a) * radius);
      im.setMatrixAt(k, mtx); it.setMatrixAt(k, mtx); k++;
    }
    im.count = it.count = k;
    im.castShadow = it.castShadow = true;
    g.add(im, it);
    if (material === 'earth') {
      const mound = new THREE.Mesh(new THREE.TorusGeometry(radius, 1.2, 4, 96, Math.PI * 2 - gateHalf * 2), mat(0x7a5a3a));
      mound.rotation.set(Math.PI / 2, 0, Math.PI / 2 + gateHalf);
      mound.scale.z = 0.6;
      g.add(mound);
    }
  } else {
    const n = Math.round((radius * 2 * Math.PI) / 2.4);
    const body = new THREE.BoxGeometry(2.5, height, 1.1);
    body.translate(0, height / 2, 0);
    const im = new THREE.InstancedMesh(body, mat(look.color), n);
    const crenels = details.includes('crenels') || material !== 'stone';
    const cg = new THREE.BoxGeometry(0.8, 0.6, 1.1);
    cg.translate(0, height + 0.3, 0);
    const ic = new THREE.InstancedMesh(cg, mat(look.color), n * 2);
    let k = 0, kc = 0;
    const e = new THREE.Euler();
    const q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      if (Math.abs(a - Math.PI) < gateHalf) continue;
      q.setFromEuler(e.set(0, -a, 0));
      mtx.compose(new THREE.Vector3(Math.sin(a) * radius, 0, -Math.cos(a) * radius), q, new THREE.Vector3(1, 1, 1));
      im.setMatrixAt(k++, mtx);
      if (!crenels) continue;
      for (const off of [-0.7, 0.7]) {
        const p = new THREE.Vector3(off, 0, 0).applyQuaternion(q).add(new THREE.Vector3(Math.sin(a) * radius, 0, -Math.cos(a) * radius));
        mtx.compose(p, q, new THREE.Vector3(1, 1, 1));
        ic.setMatrixAt(kc++, mtx);
      }
    }
    im.count = k; ic.count = kc;
    im.castShadow = ic.castShadow = true;
    g.add(im, ic);
  }
  if (details.includes('crenels') && look.kind === 'stakes') {
    // Zinnen an der Palisade: Wehrgang mit Brustwehr
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.6, 0.12, 3, 96, Math.PI * 2 - gateHalf * 2), mat(C.woodLight));
    ring.rotation.set(Math.PI / 2, 0, Math.PI / 2 + gateHalf);
    ring.position.y = height * 0.75;
    g.add(ring);
  }
  // Torhaus im Süden
  const solid = look.kind === 'block';
  const gc = solid ? C.stoneDark : look.kind === 'field' ? 0x50565e : C.wood;
  const gate = new THREE.Group();
  gate.add(box(1.2, height + 1.2, 1.4, gc, -2.6, 0, 0), box(1.2, height + 1.2, 1.4, gc, 2.6, 0, 0));
  gate.add(box(6.4, 0.8, 1.4, solid ? C.stoneDark : C.woodDark, 0, height + 1.2, 0));
  if (details.includes('bell')) {
    gate.add(box(0.12, 1.6, 0.12, C.woodDark, -0.8, height + 2, 0), box(0.12, 1.6, 0.12, C.woodDark, 0.8, height + 2, 0), box(1.8, 0.12, 0.3, C.woodDark, 0, height + 3.6, 0));
    const bell = cone(0.45, 0.7, C.copper, 0, height + 2.7, 0, 8);
    gate.add(bell);
    live(bell); anims.push((t) => { bell.rotation.z = Math.sin(t * 1.8) * 0.12; });
  }
  if (details.includes('repair')) {
    // Gerüst an der Mauer: Hier wird ausgebessert
    for (const x of [4, 5.4]) gate.add(box(0.12, height, 0.12, C.woodLight, x, 0, -1.2));
    gate.add(box(1.6, 0.1, 0.6, C.woodLight, 4.7, height * 0.6, -1.2));
  }
  gate.position.set(0, 0, radius);
  g.add(gate);
  return g;
}

/** Abgesteckte Mauer-Baustelle: Pflöcke im Abstand, Tor als Gerüst. */
export function buildWallSite(radius: number): THREE.Group {
  const g = new THREE.Group();
  const n = Math.round((radius * 2 * Math.PI) / 4);
  const geo = new THREE.BoxGeometry(0.18, 0.9, 0.18);
  geo.translate(0, 0.45, 0);
  const im = new THREE.InstancedMesh(geo, mat(C.woodLight), n);
  const mtx = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    mtx.makeTranslation(Math.sin(a) * radius, 0, -Math.cos(a) * radius);
    im.setMatrixAt(i, mtx);
  }
  g.add(im);
  const gate = new THREE.Group();
  for (const x of [-2.6, 2.6]) gate.add(box(0.2, 3, 0.2, C.woodLight, x, 0, 0));
  gate.position.set(0, 0, radius);
  g.add(gate);
  return g;
}

/** Fluss als Band entlang der Linie aus den Daten, mit leichtem Wellenschimmer. */
export function buildRiver(points: Array<{ x: number; z: number }>, halfWidth: number, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();
  // Linie fein unterteilen (Catmull-Rom), damit das Band weich wirkt
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p.x, 0, p.z)));
  const pts = curve.getSpacedPoints(120);
  const pos: number[] = [];
  const idx: number[] = [];
  pts.forEach((p, i) => {
    const t = curve.getTangentAt(i / (pts.length - 1));
    const nx = -t.z, nz = t.x;
    for (const [side, w] of [[-1, halfWidth + 1.4], [-1, halfWidth], [1, halfWidth], [1, halfWidth + 1.4]] as const) pos.push(p.x + nx * side * w, 0, p.z + nz * side * w);
    if (i > 0) {
      const a = (i - 1) * 4, b = i * 4;
      for (let k = 0; k < 3; k++) idx.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // Ufer (Sand) als eigenes Band darunter, Wasser darüber
  const bank = new THREE.Mesh(geo, mat(0xb9a57a));
  bank.position.y = 0.04;
  bank.receiveShadow = true;
  const wpos: number[] = [];
  pts.forEach((p, i) => {
    const t = curve.getTangentAt(i / (pts.length - 1));
    const nx = -t.z, nz = t.x;
    wpos.push(p.x - nx * halfWidth, 0, p.z - nz * halfWidth, p.x + nx * halfWidth, 0, p.z + nz * halfWidth);
  });
  const widx: number[] = [];
  for (let i = 1; i < pts.length; i++) { const a = (i - 1) * 2, b = i * 2; widx.push(a, b, a + 1, a + 1, b, b + 1); }
  const wgeo = new THREE.BufferGeometry();
  wgeo.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3));
  wgeo.setIndex(widx);
  wgeo.computeVertexNormals();
  const water = new THREE.Mesh(wgeo, new THREE.MeshLambertMaterial({ color: C.water, emissive: 0x0a2a40 }));
  water.position.y = 0.09;
  g.add(bank, water);
  live(water); anims.push((t) => { (water.material as THREE.MeshLambertMaterial).emissive.setHex(Math.sin(t * 1.2) > 0.6 ? 0x103550 : 0x0a2a40); });
  return g;
}

/** Holzsteg über den Fluss, wo eine Straße ihn kreuzt. */
export function buildBridge(x: number, z: number, angle: number, length: number): THREE.Group {
  const g = new THREE.Group();
  g.add(box(3, 0.3, length, C.wood, 0, 0.25, 0));
  for (const s of [-1, 1]) g.add(box(0.12, 0.6, length, C.woodDark, s * 1.4, 0.55, 0));
  g.position.set(x, 0, z);
  g.rotation.y = Math.PI - (angle * Math.PI) / 180;
  return g;
}

/** Ley-Stein: leuchtender Monolith auf einem Ley-Knoten (ab Epoche 10). */
export function buildLeyStone(anims: Anim[]): THREE.Group {
  const g = new THREE.Group();
  const s = mesh(new THREE.OctahedronGeometry(0.9, 0), 0xb08aff, 0, 2.2, 0, true, { emissive: 0x6a3ad0 });
  s.scale.y = 2;
  g.add(s, mesh(new THREE.CircleGeometry(2.4, 16), 0x8a6ad0, 0, 0.06, 0, false, { emissive: 0x3a1a80, transparent: 0.5 }));
  g.children[1].rotation.x = -Math.PI / 2;
  live(s); anims.push((t) => { s.rotation.y = t * 0.6; s.position.y = 2.2 + Math.sin(t * 1.4) * 0.2; });
  return g;
}

/**
 * Wald als InstancedMesh: `share` (0–1) bestimmt, wie viele der möglichen Bäume stehen.
 * Die Bäume fallen von außen nach innen weg – der Wald schrumpft sichtbar, wenn der Förster fehlt.
 */
export function buildForest(spots: Array<{ x: number; z: number; s: number }>, share: number): THREE.Group {
  const g = new THREE.Group();
  const n = Math.round(spots.length * Math.max(0, Math.min(1, share)));
  const trunk = new THREE.CylinderGeometry(0.2, 0.28, 1.4, 5); trunk.translate(0, 0.7, 0);
  const crown = new THREE.ConeGeometry(1.5, 3.8, 6); crown.translate(0, 2.9, 0);
  const tr = new THREE.InstancedMesh(trunk, mat(C.woodDark), Math.max(1, n));
  const cr = new THREE.InstancedMesh(crown, mat(C.leaf), Math.max(1, n));
  const m = new THREE.Matrix4();
  const col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const p = spots[i];
    m.makeScale(p.s, p.s, p.s);
    m.setPosition(p.x, 0, p.z);
    tr.setMatrixAt(i, m); cr.setMatrixAt(i, m);
    cr.setColorAt(i, col.setHex([C.leafDark, C.leaf, 0x35663a][i % 3]));
  }
  tr.count = cr.count = n;
  cr.castShadow = true;
  g.add(tr, cr);
  // Stümpfe, wo Bäume fehlen
  const stumps = spots.length - n;
  if (stumps > 0) {
    const sg = new THREE.CylinderGeometry(0.3, 0.38, 0.35, 6); sg.translate(0, 0.17, 0);
    const st = new THREE.InstancedMesh(sg, mat(0x6a4a2c), Math.min(stumps, 70));
    for (let i = 0; i < st.count; i++) { const p = spots[spots.length - 1 - i]; m.makeTranslation(p.x, 0, p.z); st.setMatrixAt(i, m); }
    g.add(st);
  }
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
