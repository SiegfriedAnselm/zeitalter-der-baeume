// 3D-Karte (Prototyp): eigenes Modul, liest den Spielstand nur – an der Spiellogik ändert sich nichts.
import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import { content } from '../data';
import { mapRings, type MapRingId } from '../data/map';
import { ages } from '../data/ages';
import { loadGame } from '../engine/save';
import { buildModel, buildPlot, buildTower, buildWall, buildWilds, C, mat, type Anim } from './models';
import { layoutFromGame, layoutPreview, polar, type MapLayout } from './layout';
import './map.css';

// ── Grundgerüst ─────────────────────────────────────
const canvas = document.getElementById('map') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const SKY = 0xbcd3dc;
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 220, 420);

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

scene.add(new THREE.HemisphereLight(0xfff4e0, 0x5a6b4a, 1.6));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
sun.position.set(-60, 110, 70);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 10, far: 320 });
sun.shadow.bias = -0.0005;
scene.add(sun);

// ── Boden: drei Ringe, Wege, Umland ─────────────────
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
    // Hügel erst außerhalb der Karte, damit die Plätze flach bleiben
    const hill = d > 118 ? (Math.sin(x * 0.05) * Math.cos(z * 0.04) + 1) * Math.min(1, (d - 118) / 60) * 9 : 0;
    pos.setY(i, hill);
    const base = d < 26 ? 0x8aa65a : d < 58 ? 0x7c9d4e : d < 112 ? 0x6f9a48 : 0x5f8a42;
    col.setHex(base).offsetHSL(0, 0, (Math.sin(x * 0.3) * Math.cos(z * 0.27)) * 0.025);
    colors.push(col.r, col.g, col.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  ground.receiveShadow = true;
  g.add(ground);

  const dirt = mat(0xa58a5c);
  // Ringwege
  for (const r of [23, 54]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 1.1, r + 1.1, 96), dirt);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    ring.receiveShadow = true;
    g.add(ring);
  }
  // Platz um das Hauptgebäude
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(8, 24), mat(0xb5a07a));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.03;
  plaza.receiveShadow = true;
  g.add(plaza);
  // Strahlenwege zu den Zonen und die Straße nach Süden (dort kommen die Wellen her)
  for (const a of [180, 330, 35, 95, 230, 270]) {
    const len = a === 180 ? 130 : 95;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(a === 180 ? 3.4 : 2.2, len), dirt);
    road.rotation.x = -Math.PI / 2;
    road.rotation.z = -(a * Math.PI) / 180;
    const p = polar(a, len / 2 + 6);
    road.position.set(p.x, 0.035, p.z);
    road.receiveShadow = true;
    g.add(road);
  }
  return g;
}
scene.add(buildGround());

/** Freie Flächen, auf denen kein wilder Baum stehen darf (Plätze, Wege). */
const avoid = (x: number, z: number) => {
  const d = Math.hypot(x, z);
  if (d < 112) return true;
  const a = ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360;
  return Math.abs(a - 180) < 4;
};
scene.add(buildWilds(7, 114, 260, 900, avoid));

// ── Ebene für alles, was vom Spielstand abhängt ─────
let world = new THREE.Group();
scene.add(world);
let anims: Anim[] = [];
const pickables: THREE.Object3D[] = [];
let towerTops: Array<{ pos: THREE.Vector3; ring: MapRingId }> = [];

let current: MapLayout | null = null;
function render(layout: MapLayout) {
  current = layout;
  scene.remove(world);
  world.traverse((o) => { if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose(); });
  world = new THREE.Group();
  anims = [];
  pickables.length = 0;
  towerTops = [];
  for (const s of layout.slots) {
    if (s.status === 'hidden') continue;
    const p = polar(s.def.angle, s.def.radius);
    const obj = s.status === 'built' ? buildModel(s.def.model, s.tier, layout.age, anims) : buildPlot(s.def.ring === 'ring' ? 9 : 5, anims);
    obj.position.set(p.x, 0, p.z);
    // Eingang zur Mitte (Zonen: Hütte zur Stadt hin)
    if (s.def.radius > 0) obj.rotation.y = Math.PI - (s.def.angle * Math.PI) / 180 + ((s.def.turn ?? 0) * Math.PI) / 180;
    obj.userData = { slot: s };
    world.add(obj);
    pickables.push(obj);
  }
  for (const w of layout.walls) world.add(buildWall(w.radius, w.stone));
  for (const t of layout.towers) {
    if (!t.built) continue;
    const p = polar(t.angle, t.radius);
    const tower = buildTower(t.ring === 'kern' ? layout.age : Math.max(3, layout.age));
    tower.position.set(p.x, 0, p.z);
    tower.userData = { tower: t };
    world.add(tower);
    pickables.push(tower);
    towerTops.push({ pos: new THREE.Vector3(p.x, 6, p.z), ring: t.ring });
  }
  scene.add(world);
  world.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = m.castShadow !== false; m.receiveShadow = true; } });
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
  if (instant) { camera.position.copy(to); controls.target.copy(tTo); controls.update(); return; }
  tween = { from: camera.position.clone(), to, tFrom: controls.target.clone(), tTo, t: 0 };
  setActiveChip(ring);
}

// ── Oberfläche ──────────────────────────────────────
const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;
const info = $('#info');
const modeSel = $<HTMLSelectElement>('#mode');

function setActiveChip(ring: MapRingId) {
  document.querySelectorAll<HTMLButtonElement>('[data-ring]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ring === ring)));
}
document.querySelectorAll<HTMLButtonElement>('[data-ring]').forEach((b) => b.addEventListener('click', () => goTo(b.dataset.ring as MapRingId)));

function updateHud(layout: MapLayout) {
  const built = layout.slots.filter((s) => s.status === 'built').length;
  const towers = layout.towers.filter((t) => t.built).length;
  $('#age').textContent = `${ages[layout.age - 1]?.name ?? 'Zeitalter ' + layout.age} · ${built} Gebäude · ${towers} Türme`;
}

const nodeName = (id?: string) => (id ? content.nodes.find((n) => n.id === id)?.name : undefined);
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
function showInfo(obj: THREE.Object3D | null) {
  if (!obj) { info.hidden = true; return; }
  const { slot, tower } = obj.userData;
  let title = '', body = '';
  if (slot) {
    const name = nodeName(slot.def.node) ?? 'Hauptgebäude';
    const ring = mapRings.find((r) => r.id === slot.def.ring)!.name;
    if (slot.status === 'plot') { title = '???'; body = `Ein freier Platz im ${ring}. Was hier entsteht, zeigt der Skilltree.`; }
    else { title = name; body = `${ring} · Stufe ${ROMAN[slot.tier] ?? slot.tier}`; }
    body += `<br><small>Platz-ID ${slot.def.id}</small>`;
  } else if (tower) {
    title = 'Turm';
    body = `${mapRings.find((r) => r.id === tower.ring)!.name} · Turmplatz ${tower.id.split('_').pop()}<br><small>Platz-ID ${tower.id}</small>`;
  }
  info.innerHTML = `<b>${title}</b><span>${body}</span>`;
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
  while (o && !o.userData.slot && !o.userData.tower) o = o.parent;
  showInfo(o);
});

// Modus: eigener Spielstand oder Vorschau je Zeitalter
let game: ReturnType<typeof loadGame> = null;
try { game = loadGame(content, localStorage); } catch { /* ohne Speicher (z. B. eingebettet) nur Vorschau */ }
const opts: string[] = [];
if (game) opts.push(`<option value="save">Mein Spielstand</option>`);
for (const n of [1, 2, 3, 4, 5, 7, 9]) opts.push(`<option value="${n}">Vorschau: ${ages[n - 1]?.name ?? 'Zeitalter ' + n}</option>`);
modeSel.innerHTML = opts.join('');
modeSel.value = game ? 'save' : (new URLSearchParams(location.search).get('age') ?? '3');
const apply = () => render(modeSel.value === 'save' && game ? layoutFromGame(game) : layoutPreview(Number(modeSel.value)));
modeSel.addEventListener('change', () => { apply(); showInfo(null); });
apply();

// ── Probe-Welle: Gegner kommen über die Südstraße, Türme schießen ──
interface Foe { mesh: THREE.Group; hp: number; angle: number; r: number; speed: number }
interface Shot { mesh: THREE.Mesh; from: THREE.Vector3; foe: Foe; t: number }
const foes: Foe[] = [];
const shots: Shot[] = [];
const arrowGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.4, 4);
arrowGeo.rotateX(Math.PI / 2);
function spawnWave() {
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Group();
    m.add(new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 5), mat(0x7a2a24)));
    m.children[0].position.y = 0.8;
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 0), mat(0xc79a76));
    head.position.y = 1.85;
    m.add(head);
    m.traverse((o) => (o.castShadow = true));
    scene.add(m);
    foes.push({ mesh: m, hp: 3, angle: 180 + (Math.random() - 0.5) * 18, r: 95 + i * 3 + Math.random() * 3, speed: 8 + Math.random() * 3 });
  }
  // Blick auf die Südseite, wo die Wellen ankommen
  focus.set(0, 0, 45);
  goTo('stadt');
}
$('#wave').addEventListener('click', spawnWave);
let fireCd = 0;
function stepWave(dt: number) {
  // Mit Mauer bleiben die Gegner davor stehen, ohne laufen sie bis an den Platz.
  const stop = (current?.walls.find((w) => w.ring === 'kern') ? 25 : 8) + 2;
  for (const f of foes) {
    if (f.r > stop) f.r = Math.max(stop, f.r - f.speed * dt);
    // Auf der Straße zusammenlaufen, nahe der Mauer auffächern
    const spread = f.r > 60 ? 0.25 : 1;
    const a = 180 + (f.angle - 180) * spread;
    const p = polar(a, f.r);
    f.mesh.position.set(p.x, Math.abs(Math.sin(performance.now() / 120 + f.r)) * 0.25, p.z);
    f.mesh.lookAt(0, 0, 0);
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
    const to = s.foe.mesh.position.clone().setY(1.2);
    const p = s.from.clone().lerp(to, Math.min(1, s.t));
    p.y += Math.sin(Math.min(1, s.t) * Math.PI) * 4;
    s.mesh.lookAt(p);
    s.mesh.position.copy(p);
    if (s.t >= 1) {
      s.foe.hp--;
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

if (import.meta.env?.DEV) (window as any).__map = { goTo, layoutPreview, render };
