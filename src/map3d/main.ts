// 3D-Karte: eigenes Modul. Seit 0.9.3 läuft hier das Spiel weiter (Wellen-Reiter), die Bebauung zeigt den Stand beim Öffnen.
// Runde 3, Phase 1.5: fester Bebauungsplan, nur der echte Spielstand (keine Vorschau), Versteck, Tipp springt zum Knoten.
import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import { content } from '../data';
import { kiModelId, mapLandscape, mapRings, mapSectors, mapSlots, riverDistance, roadDistance, type MapRingId } from '../data/map';
import { ages } from '../data/ages';
import { Game } from '../engine/game';
import { store } from '../ui/store';
import { mountWaves } from './waves';
import {
  buildBridge, buildForest, buildLeyStone, buildRiver, buildSite, buildSlotModel, buildTower, buildWall, buildWallSite, buildWilds,
  C, mat, setStyleAppearance, type Anim,
} from './models';
import {
  buildStyledForest, buildStyledGround, buildStyledRoads, buildStyledWilds, createStyleMaterialFactory,
  getStylePalette, isLightMode, parseMapStyle, setupStyleAtmosphere, styleGroundY,
} from './styles';
import {
  buildRealForest, buildRealGround, buildRealRoads, buildRealSlotModel, buildRealWall, buildRealWilds,
  computeDaylight, createRealMaterialFactory, isRealStyle, loadRealAssets, parseRealOptions,
  REAL_PALETTE, realGroundY, setupRealAtmosphere, type RealAssetBundle,
} from './real';
import { layoutFromGame, polar, type MapLayout } from './layout';
import { nodeLink } from './link';
import { mergeStatic } from './merge';
import { KiModels } from './ki';
import './map.css';

// ── Grundgerüst ─────────────────────────────────────
const canvas = document.getElementById('map') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, (navigator.hardwareConcurrency ?? 8) <= 4 ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
// Schwache Handys (wenige Kerne oder wenig Speicher): kleinere Schattenkarte
const weak = (navigator.hardwareConcurrency ?? 8) <= 4 || ((navigator as any).deviceMemory ?? 8) <= 3;
const realMode = isRealStyle(location.search);
const realOpts = realMode ? parseRealOptions(location.search, weak) : null;
const realDaylight = realOpts ? computeDaylight(realOpts.hour) : null;
let realAssets: RealAssetBundle | null = null;
const activeStyle = realMode ? null : parseMapStyle(location.search);
const lightMode = isLightMode();
if (realMode && realOpts && realDaylight) {
  if (realOpts.lowPower) renderer.setPixelRatio(1);
  document.body.classList.add('stil-real', realDaylight.uiLight ? 'map-light' : 'map-dark');
  setStyleAppearance(REAL_PALETTE, createRealMaterialFactory(realDaylight));
  setupRealAtmosphere(realDaylight, scene, renderer, realOpts.lowPower);
} else if (activeStyle) {
  document.body.classList.add(`stil-${activeStyle}`, lightMode ? 'map-light' : 'map-dark');
  setStyleAppearance(getStylePalette(activeStyle, lightMode), createStyleMaterialFactory(activeStyle, lightMode));
  setupStyleAtmosphere(activeStyle, lightMode, scene, renderer, weak);
} else {
  const SKY = 0xbcd3dc;
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 220, 420);
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x5a6b4a, 1.6));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
  sun.position.set(-60, 110, 70);
  sun.castShadow = true;
  sun.shadow.mapSize.set(weak ? 1024 : 2048, weak ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 10, far: 320 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);
}

const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 900);
const controls = new MapControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.12;
controls.minDistance = 18;
controls.maxDistance = 300;
controls.maxPolarAngle = Math.PI * 0.42;
controls.minPolarAngle = Math.PI * 0.12;
controls.screenSpacePanning = false;
// Ein Finger verschiebt, zwei Finger zoomen und drehen – wie bei Kartenspielen üblich.
controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };

// ── Boden: drei Ringe, Berge im Osten, Umland ──────
const M = mapLandscape.mountains;
const angleOf = (x: number, z: number) => ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360;
/** Höhe des Bodens: flach auf der Karte, Hügel ringsum, Berge im Osten hinter den Minen. */
function heightAt(x: number, z: number): number {
  const d = Math.hypot(x, z);
  let h = d > 118 ? (Math.sin(x * 0.05) * Math.cos(z * 0.04) + 1) * Math.min(1, (d - 118) / 60) * 9 : 0;
  const a = angleOf(x, z);
  if (d > M.inner && a > M.from - 15 && a < M.to + 15) {
    const edge = Math.min(1, Math.min(a - (M.from - 15), M.to + 15 - a) / 15);
    const rise = Math.min(1, (d - M.inner) / 50);
    h += rise * edge * M.height * (0.65 + 0.35 * Math.abs(Math.sin(x * 0.09 + z * 0.05)));
  }
  return h;
}
function buildGround() {
  const g = new THREE.Group();
  // Gitter statt Kreis: ein Kreis hat Fächer-Dreiecke, die als Strahlen sichtbar würden
  const geo = new THREE.PlaneGeometry(700, 700, 140, 140);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors: number[] = [];
  const col = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const d = Math.hypot(x, z);
    const h = heightAt(x, z);
    pos.setY(i, h);
    const base = h > 12 ? 0x8a8478 : h > 6 ? 0x6f7a5a : d < 26 ? 0x8aa65a : d < 58 ? 0x7c9d4e : d < 112 ? 0x6f9a48 : 0x5f8a42;
    col.setHex(base).offsetHSL(0, 0, (Math.sin(x * 0.3) * Math.cos(z * 0.27)) * 0.025);
    colors.push(col.r, col.g, col.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  ground.receiveShadow = true;
  g.add(ground);
  // Platz um das Hauptgebäude und Ringweg im Kern
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(8, 24), mat(0xb5a07a));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.03;
  plaza.receiveShadow = true;
  g.add(plaza);
  const ring = new THREE.Mesh(new THREE.RingGeometry(22.2, 23.8, 96), mat(0xa58a5c));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  ring.receiveShadow = true;
  g.add(ring);
  // Fluss im Westen
  g.add(buildRiver(mapLandscape.river.points.map(([a, r]) => polar(a, r)), mapLandscape.river.halfWidth, staticAnims));
  return g;
}
const staticAnims: Anim[] = [];
if (!realMode) {
  scene.add(activeStyle ? buildStyledGround(activeStyle, lightMode, staticAnims) : buildGround());
}

/** Straßenachsen: Erdwege, ab Epoche 4 gepflastert, ab Epoche 7 mit Bahn; Brücken, wo sie den Fluss kreuzen. */
function buildRoads(paved: boolean, rail: boolean): THREE.Group {
  const g = new THREE.Group();
  const R = mapLandscape.roads;
  const surface = mat(paved ? 0x9c968a : 0xa58a5c);
  for (const a of R.axes) {
    const gate = a === R.gate;
    const from = gate ? 8 : 26, to = gate ? 136 : 112;
    const len = to - from;
    const road = new THREE.Mesh(new THREE.PlaneGeometry((gate ? R.gateHalfWidth : R.halfWidth) * 2, len), surface);
    road.rotation.x = -Math.PI / 2;
    road.rotation.z = -(a * Math.PI) / 180;
    const p = polar(a, from + len / 2);
    road.position.set(p.x, 0.035, p.z);
    road.receiveShadow = true;
    g.add(road);
    if (rail && R.railAxes.includes(a)) {
      for (const off of [-0.45, 0.45]) {
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, len), mat(0x5a5650));
        const q = polar(a, from + len / 2);
        const n = polar(a + 90, off);
        t.position.set(q.x + n.x, 0.1, q.z + n.z);
        t.rotation.y = -(a * Math.PI) / 180;
        g.add(t);
      }
    }
    // Brücke über den Fluss
    let best = { r: 0, d: Infinity };
    for (let r = from; r < to; r += 0.5) { const p2 = polar(a, r); const d = riverDistance(p2.x, p2.z); if (d < best.d) best = { r, d }; }
    if (best.d < mapLandscape.river.halfWidth) {
      const b = polar(a, best.r);
      g.add(buildBridge(b.x, b.z, a, mapLandscape.river.halfWidth * 2 + 4));
    }
  }
  return g;
}

/** Freie Flächen, auf denen kein wilder Baum stehen darf (Karte, Torstraße, Fluss). */
const avoid = (x: number, z: number) => {
  const d = Math.hypot(x, z);
  if (d < 112) return true;
  if (riverDistance(x, z) < mapLandscape.river.halfWidth + 3) return true;
  if (heightAt(x, z) > 14) return true;
  return Math.abs(angleOf(x, z) - 180) < 4;
};
if (!realMode) {
  scene.add(activeStyle
    ? buildStyledWilds(activeStyle, lightMode, 7, 114, 260, 900, avoid, (c) => mat(c))
    : buildWilds(7, 114, 260, 900, avoid));
}

/** Mögliche Baumstandorte im Wald (fest, aus einem Startwert); Plätze, Straßen und Fluss bleiben frei. */
const F = mapLandscape.forest;
const forestSpots: Array<{ x: number; z: number; s: number }> = (() => {
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out: Array<{ x: number; z: number; s: number }> = [];
  const holz = mapSlots.filter((s) => s.sector === 'holz' && s.ring === 'ring');
  for (let i = 0; out.length < F.maxTrees && i < F.maxTrees * 6; i++) {
    const a = F.from + rand() * (F.to - F.from), r = F.inner + 2 + Math.sqrt(rand()) * (F.outer - F.inner - 4);
    const p = polar(a, r);
    const road = roadDistance(p.x, p.z);
    if (road.dist < road.half + 1.5) continue;
    if (riverDistance(p.x, p.z) < mapLandscape.river.halfWidth + 2) continue;
    if (holz.some((s) => { const q = polar(s.angle, s.radius); return Math.hypot(q.x - p.x, q.z - p.z) < s.size + 1.2; })) continue;
    out.push({ x: p.x, z: p.z, s: 0.8 + rand() * 0.7 });
  }
  // Gefällt wird zuerst nahe am Holzfällerplatz: diese Bäume stehen am Ende der Liste
  const lumber = mapSlots.find((s) => s.node === 'lumberjack');
  const lp = lumber ? polar(lumber.angle, lumber.radius) : { x: 0, z: 0 };
  return out.sort((p, q) => Math.hypot(q.x - lp.x, q.z - lp.z) - Math.hypot(p.x - lp.x, p.z - lp.z));
})();

// ── Ebene für alles, was vom Spielstand abhängt ─────
let world = new THREE.Group();
scene.add(world);
let anims: Anim[] = [];
const pickables: THREE.Object3D[] = [];
let towerTops: Array<{ pos: THREE.Vector3; ring: MapRingId }> = [];

let current: MapLayout | null = null;
const sectorColor = new Map(mapSectors.map((x) => [x.id, x.color] as const));
/** Unsichtbarer Zylinder zum Antippen (die sichtbaren Teile werden zusammengefasst und tragen keine Platz-Daten mehr). */
const pickMat = new THREE.MeshBasicMaterial();
function pick(x: number, z: number, radius: number, height: number, data: Record<string, unknown>) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 8), pickMat);
  m.position.set(x, height / 2, z);
  m.visible = false;
  m.userData = { ...data, pick: true };
  world.add(m);
  pickables.push(m);
  return m;
}
function face(obj: THREE.Object3D, angle: number, radius: number) {
  // Eingang zur Mitte (Zonen: Hütte zur Stadt hin)
  if (radius > 0) obj.rotation.y = Math.PI - (angle * Math.PI) / 180;
}
// KI-Modelle (Phase 6.6): Liste laden, gebaute Plätze bekommen ihr Modell, sobald es geladen ist.
let ki: KiModels | null = null;
const kiOff = new URLSearchParams(location.search).get('ki') === '0';
/** Welche KI-Dateien braucht dieser Stand? (gebaute Plätze und Türme, je Stufe) */
function kiKeys(layout: MapLayout): string[] {
  if (!ki) return [];
  const keys = new Set<string>();
  for (const s of layout.slots) if (s.status === 'built') { const k = ki.variant(kiModelId(s.def), s.tier); if (k) keys.add(k); }
  for (const t of layout.towers) if (t.status === 'built' && t.node) { const k = ki.variant(t.node, t.tier); if (k) keys.add(k); }
  return [...keys];
}
function kiLoadFor(layout: MapLayout) {
  const keys = kiKeys(layout);
  if (!ki || keys.every((k) => ki!.isLoaded(k))) return;
  void ki.preload(keys).then(() => { if (current) render(current); });
}

function render(layout: MapLayout) {
  current = layout;
  kiLoadFor(layout);
  scene.remove(world);
  world.traverse((o) => { if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose(); });
  world = new THREE.Group();
  anims = [...staticAnims];
  pickables.length = 0;
  towerTops = [];
  const groundY = (x: number, z: number) => (realMode ? realGroundY(x, z) : activeStyle ? styleGroundY(activeStyle, x, z) : 0);
  const useReal = Boolean(realMode && realAssets && realDaylight && realOpts);
  world.add(useReal
    ? buildRealRoads(realAssets!, realDaylight!, layout.land.paved, layout.land.rail, realOpts!.lowPower)
    : activeStyle
      ? buildStyledRoads(activeStyle, lightMode, layout.land.paved, layout.land.rail)
      : buildRoads(layout.land.paved, layout.land.rail));
  world.add(useReal
    ? buildRealForest(realAssets!, forestSpots, Math.max(F.minShare, layout.land.forest), realOpts!.lowPower)
    : activeStyle
      ? buildStyledForest(activeStyle, lightMode, forestSpots, Math.max(F.minShare, layout.land.forest), (c) => mat(c))
      : buildForest(forestSpots, Math.max(F.minShare, layout.land.forest)));
  for (const s of layout.slots) {
    if (s.status === 'hidden') continue;
    const p = polar(s.def.angle, s.def.radius);
    const kiKey = s.status === 'built' && ki ? ki.variant(kiModelId(s.def), s.tier) : undefined;
    const obj = s.status === 'built'
      ? (kiKey && ki!.instance(kiKey, s.def.size, s.level, s.fill, s.def.model))
        || (useReal && buildRealSlotModel(realAssets!, s.def.id, s.def.model, s.def.size, s.level, realDaylight!, anims))
        || buildSlotModel(s.def.model, s.def.size, s.tier, s.level, anims, sectorColor.get(s.def.sector), s.def.age, s.fill)
      : buildSite(s.def.size, anims);
    const y = s.def.model === 'waterwheel' && (activeStyle === 'diorama' || realMode) ? -0.35 : groundY(p.x, p.z);
    obj.position.set(p.x, y, p.z);
    face(obj, s.def.angle, s.def.radius);
    world.add(obj);
    pick(p.x, p.z, s.def.size, 6, { slot: s });
  }
  if (layout.land.ley) {
    for (const id of mapLandscape.ley.slots) {
      const def = mapSlots.find((x) => x.id === id);
      if (!def || layout.slots.find((x) => x.def.id === id)?.status !== 'hidden') continue;
      const stone = buildLeyStone(anims);
      const p = polar(def.angle, def.radius);
      stone.position.set(p.x, groundY(p.x, p.z), p.z);
      world.add(stone);
    }
  }
  for (const w of layout.walls) {
    if (w.status === 'hidden') continue;
    const obj = w.status === 'built'
      ? (useReal ? buildRealWall(realAssets!, w.radius, w.material, w.level, realOpts!.lowPower) : buildWall(w.radius, w.material, w.level, w.details, anims))
      : buildWallSite(w.radius);
    obj.position.y = groundY(0, w.radius);
    world.add(obj);
    const gate = polar(180, w.radius); // das Tor ist antippbar
    pick(gate.x, gate.z, 3.4, 6, { wall: w });
  }
  for (const t of layout.towers) {
    if (t.status === 'hidden') continue;
    const p = polar(t.angle, t.radius);
    const kiTower = t.status === 'built' && ki && t.node ? ki.variant(t.node, t.tier) : undefined;
    const tower = t.status === 'built'
      ? (kiTower && ki!.instance(kiTower, 1.8, t.level)) || buildTower(t.node, t.tier, t.level, anims)
      : buildSite(1.8, anims);
    tower.position.set(p.x, groundY(p.x, p.z), p.z);
    world.add(tower);
    pick(p.x, p.z, 1.9, 9, { tower: t });
    if (t.status === 'built') towerTops.push({ pos: new THREE.Vector3(p.x, 6 + groundY(p.x, p.z), p.z), ring: t.ring });
  }
  scene.add(world);
  world.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = m.castShadow !== false; m.receiveShadow = true; } });
  mergeStatic(world);
  updateHud(layout);
}

// ── Kamera: drei Zoomstufen ─────────────────────────
const VIEWS: Record<MapRingId, { dist: number; polar: number }> = {
  kern: { dist: 62, polar: 0.3 },
  stadt: { dist: 130, polar: 0.3 },
  ring: { dist: 215, polar: 0.27 },
};
const focus = new THREE.Vector3();
let tween: { from: THREE.Vector3; to: THREE.Vector3; tFrom: THREE.Vector3; tTo: THREE.Vector3; t: number } | null = null;
function goTo(ring: MapRingId, instant = false) {
  const v = VIEWS[ring];
  const az = Math.PI * 0.12; // leicht von Südwesten, damit die Häuser Tiefe haben
  const phi = Math.PI * v.polar;
  const to = new THREE.Vector3(Math.sin(phi) * Math.sin(az) * v.dist, Math.cos(phi) * v.dist, Math.sin(phi) * Math.cos(az) * v.dist);
  const tTo = new THREE.Vector3(0, 0, ring === 'kern' ? 2 : 0).add(focus);
  focus.set(0, 0, 0);
  if (instant) { camera.position.copy(to); controls.target.copy(tTo); controls.update(); setActiveChip(ring); return; }
  tween = { from: camera.position.clone(), to, tFrom: controls.target.clone(), tTo, t: 0 };
  setActiveChip(ring);
}

// ── Oberfläche ──────────────────────────────────────
const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;
const info = $('#info');

function setActiveChip(ring: MapRingId) {
  document.querySelectorAll<HTMLButtonElement>('[data-ring]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ring === ring)));
}
document.querySelectorAll<HTMLButtonElement>('[data-ring]').forEach((b) => b.addEventListener('click', () => goTo(b.dataset.ring as MapRingId)));

function updateHud(layout: MapLayout) {
  const built = layout.slots.filter((s) => s.status === 'built').length;
  const towers = layout.towers.filter((t) => t.status === 'built').length;
  $('#age').textContent = `${ages[layout.age - 1]?.name ?? 'Epoche ' + layout.age} · ${built} Gebäude · ${towers} Türme`;
}

const nodeDef = (id?: string) => (id ? content.nodes.find((n) => n.id === id) : undefined);
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const ringName = (id: MapRingId) => mapRings.find((r) => r.id === id)!.name;
function showInfo(obj: THREE.Object3D | null) {
  if (!obj) { info.hidden = true; return; }
  const { slot, tower, wall } = obj.userData;
  let title = '', body = '', node: string | undefined, place = '';
  const stage = (n: ReturnType<typeof nodeDef>, tier: number, level: number) =>
    `Stufe ${ROMAN[tier] ?? tier}${n?.tierNames?.[tier - 1] ? ` (${n.tierNames[tier - 1]})` : ''} · Level ${level}`;
  if (slot) {
    const n = nodeDef(slot.def.node);
    node = slot.def.node;
    place = slot.def.id;
    title = n?.name ?? slot.def.name;
    const where = `${ringName(slot.def.ring)}${slot.def.sector !== 'kern' ? ' · ' + (mapSectors.find((x) => x.id === slot.def.sector)?.name ?? '') : ''}`;
    if (slot.status === 'site') body = `Baustelle im ${where}. Freigeschaltet, aber noch nicht gebaut.`;
    else body = node ? `${where} · ${stage(n, slot.tier, slot.level)}` : `${where} · ${ages[slot.tier - 1]?.name ?? ''}`;
  } else if (tower) {
    // Runde 3, Phase 8: Der Tipp springt zum Turmplatz (Typ steht im Namen)
    const n = nodeDef(tower.slot ?? tower.node);
    node = tower.slot ?? tower.node;
    place = tower.id;
    const type = tower.node ? nodeDef(tower.node)?.name : undefined;
    title = `${n?.name ?? 'Turm'}${type && tower.status === 'built' ? ' – ' + type : ''}`;
    body = `${ringName(tower.ring)} · Turmplatz ${tower.index}` + (tower.status === 'site' ? ' · Baustelle' : ` · Level ${tower.level}`) +
      (tower.dmg && tower.dmg > 0 ? ` · ${tower.dmg >= 1 ? 'zerstört' : `beschädigt ${Math.round(tower.dmg * 100)} %`}` : '');
  } else if (wall) {
    const n = nodeDef(wall.node);
    node = wall.node;
    place = wall.id;
    title = n?.name ?? 'Mauer';
    body = `${ringName(wall.ring)} · ` + (wall.status === 'site' ? 'Baustelle' : stage(n, wall.tier, wall.level));
  }
  const go = node && nodeDef(node) ? `<a class="map-go" href="${nodeLink(node, place)}">Im Skillbaum zeigen</a>` : '';
  info.innerHTML = `<b>${title}</b><span>${body}</span>${go}`;
  info.hidden = false;
}

// Antippen (nur wenn der Finger kaum gewandert ist – sonst war es Verschieben)
const ray = new THREE.Raycaster();
let down: { x: number; y: number } | null = null;
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const hit = ray.intersectObjects(pickables, true)[0];
  let o: THREE.Object3D | null = hit?.object ?? null;
  while (o && !o.userData.slot && !o.userData.tower && !o.userData.wall) o = o.parent;
  showInfo(o);
});

// Nur der eigene Spielstand (Runde 3, Phase 1.5: keine Vorschau-Modi mehr). Ohne Spielstand: Hauptgebäude und Landschaft.
// Spielerwunsch 0.9.3: Der Store lädt den Stand (samt Migration) und lässt ihn auf der Karte weiterlaufen.
const game: Game | null = store.hasSave ? store.game : null;
$('#empty').hidden = !!game;
const initialLayout = layoutFromGame(game ?? new Game(content));
let realReady: Promise<void> = Promise.resolve();
if (realMode && realOpts && realDaylight) {
  realReady = loadRealAssets(renderer, realDaylight, realOpts.lowPower).then((bundle) => {
    realAssets = bundle;
    scene.add(buildRealGround(bundle, realDaylight, staticAnims, realOpts.lowPower));
    scene.add(buildRealWilds(bundle, 7, 114, 260, 900, avoid, realOpts.lowPower));
    render(current ?? initialLayout);
    if (import.meta.env?.DEV) (window as any).__map.realBytes = bundle.loadedBytes;
  });
} else {
  render(initialLayout);
}
if (!kiOff) {
  void KiModels.open().then((k) => {
    ki = k;
    if (k.count) kiLoadFor(current ?? initialLayout);
    if (import.meta.env?.DEV) (window as any).__map.ki = k;
  });
}

// Füllstände der Lager (Spielerwunsch 15.12.2026): Das Spiel läuft auf der Karte weiter; ändert sich eine Füllstufe,
// wird die Karte neu aufgebaut (höchstens alle 5 Sekunden, nur bei echter Änderung).
const fillSig = (l: MapLayout) => l.slots.map((s) => s.fill ?? '').join(',');
if (game) {
  setInterval(() => {
    if (!current) return;
    const next = layoutFromGame(game);
    if (fillSig(next) !== fillSig(current)) render(next);
  }, 5000);
}

/** Von außen (Rückweg aus dem Skillbaum): Platz in den Blick nehmen und seine Infos zeigen. */
function focusSlot(id: string) {
  const obj = pickables.find((o) => (o.userData.slot?.def.id ?? o.userData.tower?.id ?? o.userData.wall?.id) === id) ?? null;
  const def = mapSlots.find((x) => x.id === id);
  const ring: MapRingId = def?.ring ?? (id.startsWith('t_') ? (id.split('_')[1] as MapRingId) : 'kern');
  if (obj) focus.copy(obj.position).setY(0);
  goTo(ring);
  if (obj) showInfo(obj);
}

// ── Echte Welle (Wellen-Tafel): Gegner aus dem laufenden Kampf, aus ihrer Richtung, Türme schießen ──
// Runde 3, Phase 8: Jeder Gegner auf der Karte folgt einem Gegner des echten Kampfes (Richtung, Abstand zur vordersten
// stehenden Mauer, Leben). Höchstens 24 werden gezeigt, die übrigen kommen nach, wenn vordere fallen.
interface Foe { mesh: THREE.Group; idx: number; hp: number; angle: number; r: number; jitter: number }
interface Shot { mesh: THREE.Mesh; from: THREE.Vector3; foe: Foe; t: number }
const foes: Foe[] = [];
const shots: Shot[] = [];
const arrowGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.4, 4);
arrowGeo.rotateX(Math.PI / 2);
const FOE_MAX = 24;
/** Meter im Kampf → Karteneinheiten (die Kampfstrecke ist länger als der Platz vor der Mauer). */
const DIST_SCALE = 0.45;
function makeFoe(idx: number, flying: boolean, boss: boolean): Foe {
  const m = new THREE.Group();
  m.add(new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 5), mat(boss ? 0x3a1410 : 0x7a2a24)));
  m.children[0].position.y = 0.8;
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 0), mat(0xc79a76));
  head.position.y = 1.85;
  m.add(head);
  if (boss) m.scale.setScalar(1.6);
  m.userData.fly = flying ? 6 : 0;
  m.traverse((o) => (o.castShadow = true));
  scene.add(m);
  // feste Streuung je Gegner (kein Zufall nötig: nur Optik)
  return { mesh: m, idx, hp: 1, angle: 180, r: 110, jitter: ((idx * 37) % 23) - 11 };
}
function syncFoes() {
  const b = store.game.state.waves.battle;
  if (!b) return;
  const walls = b.walls ?? [];
  const frontR = walls[b.front ?? 0]?.r ?? 25;
  const shown = new Set(foes.map((f) => f.idx));
  for (const f of foes) {
    const e = b.enemies[f.idx];
    if (!e || e.hp <= 0) { f.hp = 0; continue; }
    f.angle = (e.dir ?? 180) + f.jitter * (e.dist > 40 ? 0.3 : 1);
    f.r = Math.min(120, frontR + 2 + Math.max(0, e.dist) * DIST_SCALE);
  }
  let alive = foes.filter((f) => f.hp > 0).length;
  for (let i = 0; i < b.enemies.length && alive < FOE_MAX; i++) {
    const e = b.enemies[i];
    if (shown.has(i) || e.hp <= 0 || e.spawnAt > b.t) continue;
    const f = makeFoe(i, e.flying, e.boss);
    f.angle = (e.dir ?? 180) + f.jitter * 0.3;
    f.r = Math.min(120, frontR + 2 + Math.max(0, e.dist) * DIST_SCALE);
    const p = polar(f.angle, f.r);
    f.mesh.position.set(p.x, 0, p.z);
    foes.push(f);
    alive++;
  }
}
let focused = false;
mountWaves($('#waves'), (start) => {
  if (start) {
    focused = false;
    syncFoes();
  } else for (const f of foes) f.hp = 0; // Kampf vorbei: übrige Gegner verschwinden
});
let fireCd = 0;
function stepWave(dt: number) {
  syncFoes();
  if (foes.length && !focused) {
    // Blick auf die Seite, von der die meisten Gegner kommen
    focused = true;
    const a = foes[0].angle;
    const p = polar(a, 45);
    focus.set(p.x, 0, p.z);
    goTo('stadt');
  }
  for (const f of foes) {
    const p = polar(f.angle, f.r);
    // weich zur echten Lage gleiten
    f.mesh.position.x += (p.x - f.mesh.position.x) * Math.min(1, dt * 4);
    f.mesh.position.z += (p.z - f.mesh.position.z) * Math.min(1, dt * 4);
    f.mesh.position.y = (f.mesh.userData.fly ?? 0) + Math.abs(Math.sin(performance.now() / 120 + f.idx)) * 0.25;
    f.mesh.lookAt(0, f.mesh.position.y, 0);
  }
  fireCd -= dt;
  if (fireCd <= 0 && foes.length && towerTops.length) {
    fireCd = 0.35;
    for (const tw of towerTops) {
      const target = foes.find((f) => f.hp > 0 && f.mesh.position.distanceTo(tw.pos) < 45);
      if (!target) continue;
      const m = new THREE.Mesh(arrowGeo, mat(C.woodDark));
      scene.add(m);
      shots.push({ mesh: m, from: tw.pos.clone(), foe: target, t: 0 });
    }
  }
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    s.t += dt * 2.2;
    const to = s.foe.mesh.position.clone().setY(s.foe.mesh.position.y + 1.2);
    const p = s.from.clone().lerp(to, Math.min(1, s.t));
    p.y += Math.sin(Math.min(1, s.t) * Math.PI) * 4;
    s.mesh.lookAt(p);
    s.mesh.position.copy(p);
    if (s.t >= 1) {
      scene.remove(s.mesh);
      shots.splice(i, 1);
    }
  }
  for (let i = foes.length - 1; i >= 0; i--) {
    const f = foes[i];
    if (f.hp > 0) continue;
    f.mesh.scale.multiplyScalar(0.85);
    if (f.mesh.scale.x < 0.1) { scene.remove(f.mesh); foes.splice(i, 1); }
  }
}

// ── Schleife ────────────────────────────────────────
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();
goTo('kern', true);
setActiveChip('kern');
const wanted = new URLSearchParams(location.search).get('slot');
if (wanted) focusSlot(wanted);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  if (tween) {
    tween.t = Math.min(1, tween.t + dt * 1.4);
    const k = 1 - Math.pow(1 - tween.t, 3);
    camera.position.lerpVectors(tween.from, tween.to, k);
    controls.target.lerpVectors(tween.tFrom, tween.tTo, k);
    if (tween.t >= 1) tween = null;
  }
  controls.update();
  // Karte nicht aus dem Blick schieben
  if (controls.target.length() > 120) controls.target.setLength(120);
  for (const a of anims) a(t, dt);
  stepWave(dt);
  renderer.render(scene, camera);
});

/** Bildschirmposition eines Platzes (für den Rauchtest: echtes Antippen). */
function screenOf(id: string) {
  const o = pickables.find((x) => (x.userData.slot?.def.id ?? x.userData.tower?.id) === id);
  if (!o) return null;
  const v = o.position.clone().setY(1).project(camera);
  const r = canvas.getBoundingClientRect();
  return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
}
function setCamera(pos: [number, number, number], target: [number, number, number]) {
  tween = null;
  camera.position.set(pos[0], pos[1], pos[2]);
  controls.target.set(target[0], target[1], target[2]);
  controls.update();
}
if (import.meta.env?.DEV) (window as any).__map = { goTo, setCamera, render, renderer, layoutFromGame, focusSlot, screenOf, Game, content, ready: realReady, realBytes: 0 };
