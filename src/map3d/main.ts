// 3D-Karte: eigenes Modul. Seit 0.9.3 läuft hier das Spiel weiter (Wellen-Reiter), die Bebauung zeigt den Stand beim Öffnen.
// Runde 3, Phase 1.5 & 6.5: fester Bebauungsplan, realistische PBR-Grundlage als Standard, Tag/Dämmerung/Nacht nach
// echter Uhrzeit (`src/ui/daylight.ts`), priorisiertes Nachladen & LOD für KI-Modelle, Sparmodus (`?spar=1`).
import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import { content } from '../data';
import {
  kiModelId, mapLandscape, mapRings, mapSectors, mapSlots, mapWalls, riverDistance, roadDistance,
  type FillStage, type MapModel, type MapRingId, type MapPlot, plotLocal, plotsAt, slotRadius, slotSize,
} from '../data/map';
import { ages } from '../data/ages';
import { Game } from '../engine/game';
import { store } from '../ui/store';
import { mountWaves } from './waves';
import {
  buildLeyStone, buildSite, buildSlotModel, buildTower, buildWall, buildWallSite,
  C, levelScale, mat, setStyleAppearance, type Anim,
} from './models';
import {
  buildStyledForest, buildStyledGround, buildStyledRoads, buildStyledWilds, createStyleMaterialFactory,
  getStylePalette, isLightMode, parseMapStyle, setupStyleAtmosphere, styleGroundY,
} from './styles';
import {
  buildGrundForest, buildGrundRoadsAndGlows, buildGrundTerrain, buildGrundWall, buildGrundWilds,
  computeDaylight, createGrundMaterialFactory, GRUND_PALETTE, grundGroundY, grundHeightAt,
  loadGrundAssets, parseMapOptions, setupGrundAtmosphere, updateSplatMask,
  type GrundAssets,
} from './grund';
import { loadStages, missingStages } from './bau/stufen-laden';
import { layoutFromGame, polar, type MapLayout } from './layout';
import { nodeLink, wantsNewBuildings } from './link';
import { mergeStatic } from './merge';
import { buildLowPowerLodBatch, KiModels, type KiDetail, type KiRequest } from './ki';
import { digLandHoles } from './boden';
import { BAU_PROBE_SPECS, EARTH_YARDS, MEADOWS, buildBauSlot, hasBauSlot, initBauSystem, type BauSystem } from './bau';
import { buildPlot } from './bau/flur';
import { buildHolzturm } from './bau/holzturm';
import { buildPalisade } from './bau/palisade';
import './map.css';

// ── Grundgerüst & Optionen ──────────────────────────
const canvas = document.getElementById('map') as HTMLCanvasElement;
// Schwache Handys (wenige Kerne oder wenig Speicher): automatisch Sparmodus (per ?spar=0/1 überschreibbar)
const weak = (navigator.hardwareConcurrency ?? 8) <= 4 || ((navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8) <= 3;
const legacyStyle = parseMapStyle(location.search); // optionaler Vergleich (?stil=diorama|atlas|aquarell)
const mapOpts = parseMapOptions(location.search, weak);
const bauMode = wantsNewBuildings(location.search, localStorage.getItem('zeitalter-der-baeume/settings'));
const lowPower = mapOpts.lowPower;
const daylight = computeDaylight(mapOpts.hour);
const lightMode = isLightMode(legacyStyle ? undefined : daylight.uiLight);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(lowPower ? 1 : Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = !lowPower;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.90;

const scene = new THREE.Scene();
let grundAssets: GrundAssets | null = null;
const staticAnims: Anim[] = [];

if (legacyStyle) {
  document.body.classList.add(`stil-${legacyStyle}`, lightMode ? 'map-light' : 'map-dark');
  setStyleAppearance(getStylePalette(legacyStyle, lightMode), createStyleMaterialFactory(legacyStyle, lightMode));
  setupStyleAtmosphere(legacyStyle, lightMode, scene, renderer, lowPower);
  scene.add(buildStyledGround(legacyStyle, lightMode, staticAnims));
} else {
  document.body.classList.add('stil-real', lightMode ? 'map-light' : 'map-dark');
  setupGrundAtmosphere(daylight, scene, renderer, lowPower, bauMode && hasBauSlot('k_fire'));
}

// Phase 6.5.5: Größe der Karte (Außenrand des Rings); seitdem etwa doppelt so groß wie vorher (112 m)
const MAP_R = mapRings[mapRings.length - 1].outer;
const STADT_R = mapRings[1].outer;
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 1400);
const controls = new MapControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.12;
controls.minDistance = bauMode ? 8 : 18;
controls.maxDistance = MAP_R * 2.1;
controls.maxPolarAngle = Math.PI * 0.42;
controls.minPolarAngle = Math.PI * 0.12;
controls.screenSpacePanning = false;
// Ein Finger verschiebt, zwei Finger zoomen und drehen – wie bei Kartenspielen üblich.
controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };

// ── Landschafts-Helfer ──────────────────────────────
const angleOf = (x: number, z: number) => ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360;
/** Äcker, die schon zu sehen sind: Dort und an ihrem Rand wächst kein Wald. */
let clearings: MapPlot[] = [];
const avoidWilds = (x: number, z: number) => {
  const d = Math.hypot(x, z);
  if (d < MAP_R) return true;
  if (clearings.some((p) => { const l = plotLocal(p, x, z); return Math.abs(l.x) < p.w / 2 + 4 && Math.abs(l.z) < p.d / 2 + 4; })) return true;
  if (riverDistance(x, z) < mapLandscape.river.halfWidth + 3.5) return true;
  if (grundHeightAt(x, z) > 17.5) return true;
  return Math.abs(angleOf(x, z) - 180) < 4.5;
};
if (legacyStyle) {
  scene.add(buildStyledWilds(legacyStyle, lightMode, 7, MAP_R + 2, MAP_R + 150, 1300, avoidWilds, (c) => mat(c)));
}

/** Mögliche Baumstandorte im Wald (fest, aus einem Startwert); Plätze, Straßen und Fluss bleiben frei. */
const F = mapLandscape.forest;
/** Bäume im Gürtel um den Förster. */
const FOREST_BELT = 85;
const forestSpots = (() => {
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
  // Der Förster steht mitten im Wald (Spieler, 22.12.): rundherum ein dichter Gürtel, den er stehen lässt; nur sein Weg zur Stadt bleibt frei.
  // Diese Bäume kommen zuerst in der Liste, sie fallen also als letzte.
  const belt: typeof out = [];
  const fo = mapSlots.find((s) => s.node === 'forester');
  if (fo) {
    const c = polar(fo.angle, fo.radius);
    for (let i = 0; belt.length < FOREST_BELT && i < 1500; i++) {
      const a = rand() * 360, r = fo.size + 1.6 + Math.sqrt(rand()) * 15, d = polar(a, r), p = { x: c.x + d.x, z: c.z + d.z };
      const inward = Math.abs(((a - fo.angle - 180 + 900) % 360) - 180); // 0 = Richtung Stadt
      if (inward < 15 || belt.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 2.3)) continue;
      if (holz.some((s) => { const q = polar(s.angle, s.radius); return Math.hypot(q.x - p.x, q.z - p.z) < s.size + 1.6; })) continue;
      const road = roadDistance(p.x, p.z);
      if (road.dist < road.half + 1.5 || Math.hypot(p.x, p.z) < F.inner + 2 || riverDistance(p.x, p.z) < mapLandscape.river.halfWidth + 2) continue;
      belt.push({ ...p, s: 0.85 + rand() * 0.6 });
    }
  }
  // Gefällt wird zuerst nahe am Holzfällerplatz: diese Bäume stehen am Ende der Liste
  const lumber = mapSlots.find((s) => s.node === 'lumberjack');
  const lp = lumber ? polar(lumber.angle, lumber.radius) : { x: 0, z: 0 };
  // Plätze, die mit ihrer Stufe wachsen (`grow`), bleiben schon vorher frei: sonst stünden Bäume und Stümpfe später im Hof
  const clear = (p: { x: number; z: number }) => holz.every((s) => { const q = polar(s.angle, s.radius); return Math.hypot(q.x - p.x, q.z - p.z) >= (s.grow ?? s.size) + 1.2; });
  const rest = out.filter((p) => clear(p) && belt.every((q) => Math.hypot(q.x - p.x, q.z - p.z) >= 2));
  rest.sort((p, q) => Math.hypot(q.x - lp.x, q.z - lp.z) - Math.hypot(p.x - lp.x, p.z - lp.z));
  return { belt: belt.filter(clear), rest };
})();
/** Bäume der Karte für einen Bestand (0–1), die stehenden zuerst: der Gürtel um den Förster bleibt, sobald er gebaut ist. */
function forestFor(layout: MapLayout): { spots: Array<{ x: number; z: number; s: number }>; share: number } {
  const { belt, rest } = forestSpots, share = Math.max(F.minShare, layout.land.forest), n = belt.length + rest.length;
  const kept = layout.slots.some((s) => s.def.node === 'forester' && s.status === 'built') ? belt.length : Math.round(belt.length * share);
  // Ohne Förster schrumpft auch der Gürtel mit
  return { spots: [...belt.slice(0, kept), ...rest, ...belt.slice(kept)], share: (kept + Math.round(rest.length * share)) / n };
}

// ── Ebene für alles, was vom Spielstand abhängt ─────
let world = new THREE.Group();
scene.add(world);
let anims: Anim[] = [];
const pickables: THREE.Object3D[] = [];
let towerTops: Array<{ pos: THREE.Vector3; ring: MapRingId }> = [];

interface KiHolder {
  group: THREE.Group;
  key: string;
  chunk: string;
  pos: THREE.Vector3;
  size: number;
  level: number;
  fill?: FillStage;
  fillKind?: MapModel;
  shown: 'placeholder' | 'lod' | 'hi';
  want: KiDetail;
}
let kiHolders: KiHolder[] = [];
let lowPowerBatch: THREE.Group | null = null;

let current: MapLayout | null = null;
const sectorColor = new Map(mapSectors.map((x) => [x.id, x.color] as const));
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
  if (radius > 0) obj.rotation.y = Math.PI - (angle * Math.PI) / 180;
}

function disposeTree(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.geometry && !o.userData.sharedKi && !o.userData.sharedGeo) {
      m.geometry.dispose();
    }
  });
}

// ── KI-Modelle & Gebäude im Code (?bau=1) ──
let ki: KiModels | null = null;
const kiOff = new URLSearchParams(location.search).get('ki') === '0';
let bauSys: BauSystem | null = null;
const bauGlowSkip = new Set(Object.keys(BAU_PROBE_SPECS));
const frustum = new THREE.Frustum();
const projScreen = new THREE.Matrix4();
const tmpSphere = new THREE.Sphere();
const lastLodCam = new THREE.Vector3(Infinity, Infinity, Infinity);
let lodCheckTimer = 0;

/** Bestimmt das gewünschte KI-Detail nach projizierter Bildschirmgröße (Kern & Stadt komplett LOD0, Ring nah ebenfalls LOD0). */
function desiredKiDetail(pos: THREE.Vector3, size: number, level: number, inView: boolean, curShown: KiHolder['shown']): KiDetail {
  if (lowPower || !inView) return 'lod';
  const dist = Math.max(1, camera.position.distanceTo(pos));
  const halfFovTan = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const effR = Math.max(size, 3.0) * levelScale(level);
  const screenFrac = effR / (dist * halfFovTan);
  if (curShown === 'hi') return screenFrac < 0.041 ? 'lod' : 'hi';
  return screenFrac >= 0.045 ? 'hi' : 'lod';
}

function rebuildLowPowerBatch() {
  if (!lowPower) return;
  if (lowPowerBatch) {
    world.remove(lowPowerBatch);
    disposeTree(lowPowerBatch);
    lowPowerBatch = null;
  }
  lowPowerBatch = buildLowPowerLodBatch(world, kiHolders);
  world.add(lowPowerBatch);
}

/**
 * Aktualisiert alle KI-Platzhalter im Bestand (ohne Neuaufbau der ganzen Szene):
 * - Bestimmt je Platz nach projizierter Bildschirmgröße das gewünschte Detail (`hi` nah/groß, `lod` fern/klein oder Sparmodus).
 * - Fordert fehlende Modelle mit Priorität an (im Sichtfeld + nah zuerst, Rest im Leerlauf).
 * - Tauscht geladene Modelle direkt im Holder aus; im Sparmodus werden alle geladenen LOD1-Gebäude je Chunk zusammengefasst.
 */
function syncKiHolders(force = false) {
  if (!ki || !kiHolders.length) return;
  if (!force && camera.position.distanceTo(lastLodCam) < 4) return;
  lastLodCam.copy(camera.position);

  camera.updateMatrixWorld();
  projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(projScreen);

  const requests: KiRequest[] = [];
  let changed = false;
  for (const h of kiHolders) {
    const dist = camera.position.distanceTo(h.pos);
    const inView = frustum.intersectsSphere(tmpSphere.set(h.pos, Math.max(h.size * 1.5, 4)));
    const want = desiredKiDetail(h.pos, h.size, h.level, inView, h.shown);
    h.want = want;

    // Sichtbares & Nahes zuerst (<1000), Unsichtbares/Fernes im Leerlauf (≥1000)
    const prio = inView ? Math.round(dist) : 1000 + Math.round(dist);
    if (!ki.isLoaded(h.key, want)) {
      requests.push({ key: h.key, detail: want, priority: prio });
    }

    const best = ki.bestLoaded(h.key, want);
    if (best && best !== h.shown) {
      const inst = ki.instance(h.key, h.size, h.level, h.fill, h.fillKind, best);
      if (inst) {
        for (const child of [...h.group.children]) {
          disposeTree(child);
          h.group.remove(child);
        }
        h.group.add(inst);
        h.shown = best;
        changed = true;
      }
    }
  }
  if (lowPower && (changed || (force && !lowPowerBatch))) rebuildLowPowerBatch();
  if (requests.length) ki.request(requests);
}

/** Braucht die Karte Ausbaustufen, deren Datei noch fehlt, wird sie geladen und danach neu aufgebaut; bis dahin steht das Grundgebäude da. */
let stagesReady: Promise<void> = Promise.resolve();
function fetchStages(layout: MapLayout) {
  const need = bauMode && bauSys ? missingStages(layout.slots, layout.age) : [];
  if (need.length) stagesReady = loadStages(need).then(() => { if (current) render(current); }, () => undefined);
}

function render(rawLayout: MapLayout) {
  // Probe ?bau=1: Gebäude im Code, deren Knoten es im Spiel noch nicht gibt (`planned`), ab ihrer Epoche auf ihrem Platz zeigen
  const layout: MapLayout = bauMode
    ? {
        ...rawLayout,
        slots: rawLayout.slots.map((s) =>
          s.def.planned && s.def.age && rawLayout.age >= s.def.age && hasBauSlot(s.def.id) && s.status === 'hidden'
            ? { ...s, status: 'built' as const, tier: 1, level: 3 }
            : s,
        ),
      }
    : rawLayout;
  current = layout;
  fetchStages(layout);
  scene.remove(world);
  disposeTree(world);
  world = new THREE.Group();
  anims = [...staticAnims];
  pickables.length = 0;
  towerTops = [];
  kiHolders = [];
  lowPowerBatch = null;

  const groundY = (x: number, z: number) => (legacyStyle ? styleGroundY(legacyStyle, x, z) : grundGroundY(x, z));
  const useGrund = Boolean(!legacyStyle && grundAssets);

  if (useGrund) {
    updateSplatMask(grundAssets!, layout, bauMode ? bauGlowSkip : undefined, EARTH_YARDS, MEADOWS);
    world.add(buildGrundRoadsAndGlows(grundAssets!, daylight, layout, anims, bauMode ? bauGlowSkip : undefined));
    const wood = forestFor(layout);
    world.add(buildGrundForest(grundAssets!, wood.spots, wood.share));
  } else if (legacyStyle) {
    world.add(buildStyledRoads(legacyStyle, lightMode, layout.land.paved, layout.land.rail));
    const wood = forestFor(layout);
    world.add(buildStyledForest(legacyStyle, lightMode, wood.spots, wood.share, (c) => mat(c)));
  }

  for (const s of layout.slots) {
    if (s.status === 'hidden') continue;
    const p = polar(s.def.angle, slotRadius(s.def, s.tier));
    const y = s.def.model === 'waterwheel' ? -0.32 : groundY(p.x, p.z);

    // Phase 6.6 Probe (?bau=1): Gebäude im Code auf ihren Plätzen statt KI-Modell
    if (s.status === 'built' && bauMode && bauSys && hasBauSlot(s.def.id)) {
      const size = slotSize(s.def, s.tier), obj = buildBauSlot(
        bauSys, s.def.id, size, s.level, daylight, anims,
        s.def.free ?? 0, s.tier, layout.age, s.fill, s.def.model,
      );
      if (obj) {
        // Über dem Hauptgebäude steht die Krone des Ahnenbaums: das warme Nachtlicht des Kerns rückt davor
        if (s.def.id === 'k_hall') scene.getObjectByName('kernlicht')?.position.set(0, 7, 11 + Math.min(6, Math.max(2, s.tier)));
        obj.position.set(p.x, y, p.z);
        face(obj, s.def.angle, s.def.radius);
        world.add(obj);
        pick(p.x, p.z, size, 6, { slot: s });
        continue;
      }
    }

    const kiKey = s.status === 'built' && ki
      ? (ki.variant(kiModelId(s.def), s.tier) ?? ki.variant(s.def.id.replace(/^[ksr]_/, ''), s.tier))
      : undefined;

    if (s.status === 'built' && kiKey && ki) {
      const holder = new THREE.Group();
      holder.userData.live = true;
      holder.position.set(p.x, y, p.z);
      face(holder, s.def.angle, s.def.radius);
      const want = desiredKiDetail(holder.position, s.def.size, s.level, true, 'placeholder');
      const best = ki.bestLoaded(kiKey, want);
      let shown: KiHolder['shown'] = 'placeholder';
      if (best) {
        const inst = ki.instance(kiKey, s.def.size, s.level, s.fill, s.def.model, best);
        if (inst) { holder.add(inst); shown = best; }
      }
      if (shown === 'placeholder') {
        holder.add(buildSlotModel(s.def.model, s.def.size, s.tier, s.level, anims, sectorColor.get(s.def.sector), s.def.age, s.fill));
      }
      world.add(holder);
      kiHolders.push({
        group: holder, key: kiKey,
        chunk: s.def.ring === 'kern' ? 'kern' : `${s.def.ring}:${s.def.sector}`,
        pos: holder.position.clone(),
        size: s.def.size, level: s.level, fill: s.fill, fillKind: s.def.model,
        shown, want,
      });
    } else {
      const obj = s.status === 'built'
        ? buildSlotModel(s.def.model, s.def.size, s.tier, s.level, anims, sectorColor.get(s.def.sector), s.def.age, s.fill)
        : buildSite(s.def.size, anims);
      obj.position.set(p.x, y, p.z);
      face(obj, s.def.angle, s.def.radius);
      world.add(obj);
    }
    pick(p.x, p.z, s.def.size, 6, { slot: s });
  }

  // Äcker und Koppeln, die mit den Epochen zu Feld und Pferch dazukommen (nach den Plätzen: `focusSlot` nimmt den ersten Treffer, das Gebäude)
  if (bauMode && bauSys) for (const plot of plotsAt(layout.age)) {
    const s = layout.slots.find((q) => q.def.id === plot.slot);
    if (s?.status !== 'built') continue;
    const p = polar(plot.angle, plot.radius), obj = buildPlot(bauSys.kit, daylight, anims, plot);
    obj.position.set(p.x, groundY(p.x, p.z), p.z);
    obj.rotation.y = (-plot.angle * Math.PI) / 180; // Vorderseite zur Stadt
    world.add(obj);
    const area = pick(p.x, p.z, Math.SQRT1_2, 1.5, { slot: s });
    area.rotation.y = obj.rotation.y;
    area.scale.set(plot.w * 0.72, 1, plot.d * 0.72);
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
      ? bauMode && bauSys && (w.material === 'palisade' || w.material === 'earth')
        // Palisadenwall im Code (?bau=1), passend zum Holzturm
        ? buildPalisade(bauSys.kit, daylight, anims, {
            radius: w.radius, gates: w.gates, level: w.level, earth: w.material === 'earth',
            bell: w.details.includes('bell'), repair: w.details.includes('repair'),
          })
        : (useGrund ? buildGrundWall(grundAssets!, w.radius, w.material, w.level, w.details, anims, w.gates) : buildWall(w.radius, w.material, w.level, w.details, anims))
      : buildWallSite(w.radius);
    obj.position.y = groundY(0, w.radius);
    world.add(obj);
    for (const a of w.gates) {
      const gate = polar(a, w.radius);
      pick(gate.x, gate.z, 3.4, 6, { wall: w });
    }
  }

  for (const t of layout.towers) {
    if (t.status === 'hidden') continue;
    const p = polar(t.angle, t.radius);
    const y = groundY(p.x, p.z);
    // Holzturm im Code (?bau=1): einfache Fassung von weitem, volle Fassung beim Heranzoomen
    const bauTower = t.status === 'built' && bauMode && bauSys && t.node === 'tw_wood' && t.tier === 1;
    const kiTower = !bauTower && t.status === 'built' && ki && t.node ? ki.variant(t.node, t.tier) : undefined;

    if (bauTower) {
      const tower = buildHolzturm(bauSys!.kit, t.level, anims);
      tower.position.set(p.x, y, p.z);
      face(tower, t.angle, t.radius);
      tower.rotation.y += Math.PI; // Leiter zur Stadt, Speere nach außen
      world.add(tower);
    } else if (t.status === 'built' && kiTower && ki) {
      const holder = new THREE.Group();
      holder.userData.live = true;
      holder.position.set(p.x, y, p.z);
      const want = desiredKiDetail(holder.position, 1.8, t.level, true, 'placeholder');
      const best = ki.bestLoaded(kiTower, want);
      let shown: KiHolder['shown'] = 'placeholder';
      if (best) {
        const inst = ki.instance(kiTower, 1.8, t.level, undefined, undefined, best);
        if (inst) { holder.add(inst); shown = best; }
      }
      if (shown === 'placeholder') {
        holder.add(buildTower(t.node, t.tier, t.level, anims));
      }
      world.add(holder);
      kiHolders.push({
        group: holder, key: kiTower,
        chunk: `${t.ring}:q${Math.floor((((t.angle % 360) + 360) % 360) / 90)}`,
        pos: holder.position.clone(),
        size: 1.8, level: t.level, shown, want,
      });
    } else {
      const tower = t.status === 'built' ? buildTower(t.node, t.tier, t.level, anims) : buildSite(1.8, anims);
      tower.position.set(p.x, y, p.z);
      world.add(tower);
    }
    pick(p.x, p.z, 1.9, 9, { tower: t });
    if (t.status === 'built') towerTops.push({ pos: new THREE.Vector3(p.x, 6 + y, p.z), ring: t.ring });
  }

  scene.add(world);
  world.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = !lowPower && m.castShadow !== false;
      m.receiveShadow = true;
    }
  });
  digLandHoles(world);
  mergeStatic(world);
  updateHud(layout);
  syncKiHolders(true);
}

// ── Kamera: drei Zoomstufen ─────────────────────────
const VIEWS: Record<MapRingId, { dist: number; polar: number }> = {
  kern: { dist: mapRings[0].outer * 2.4, polar: 0.3 },
  stadt: { dist: STADT_R * 2.2, polar: 0.3 },
  ring: { dist: MAP_R * 1.92, polar: 0.27 },
};
const focus = new THREE.Vector3();
let tween: { from: THREE.Vector3; to: THREE.Vector3; tFrom: THREE.Vector3; tTo: THREE.Vector3; t: number } | null = null;
function goTo(ring: MapRingId, instant = false) {
  const v = VIEWS[ring];
  const az = Math.PI * 0.12;
  const phi = Math.PI * v.polar;
  const to = new THREE.Vector3(Math.sin(phi) * Math.sin(az) * v.dist, Math.cos(phi) * v.dist, Math.sin(phi) * Math.cos(az) * v.dist);
  const tTo = new THREE.Vector3(0, 0, ring === 'kern' ? 2 : 0).add(focus);
  focus.set(0, 0, 0);
  if (instant) {
    camera.position.copy(to);
    controls.target.copy(tTo);
    controls.update();
    setActiveChip(ring);
    syncKiHolders(true);
    return;
  }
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

// ── Spielstand, Grundlage & KI-Modelle laden ────────
const game: Game | null = store.hasSave ? store.game : null;
$('#empty').hidden = !!game;
const initialLayout = layoutFromGame(game ?? new Game(content));

if (bauMode) clearings = plotsAt(initialLayout.age).filter((p) => initialLayout.slots.some((s) => s.def.id === p.slot && s.status === 'built'));

const grundReady: Promise<void> = legacyStyle
  ? Promise.resolve()
  : loadGrundAssets(renderer, lowPower).then((assets) => {
      grundAssets = assets;
      setStyleAppearance(GRUND_PALETTE, createGrundMaterialFactory(assets, daylight));
      scene.add(buildGrundTerrain(assets, daylight, staticAnims));
      scene.add(buildGrundWilds(assets, 7, MAP_R + 2, MAP_R + 155, 1300, avoidWilds));
      render(current ?? initialLayout);
    });

const bauReady: Promise<void> = !bauMode
  ? Promise.resolve()
  : Promise.all([
      initBauSystem(renderer, daylight, lowPower, initialLayout.age),
      loadStages(missingStages(initialLayout.slots, initialLayout.age)).catch(() => undefined),
    ]).then(([sys]) => { bauSys = sys; });

const kiReady: Promise<void> = kiOff
  ? Promise.resolve()
  : KiModels.open().then((k) => {
      k.setCastShadow(!lowPower);
      ki = k;
      k.onUpdate(() => syncKiHolders(true));
      if (import.meta.env?.DEV) (window as unknown as { __map: Record<string, unknown> }).__map.ki = k;
    });

// Gebäude im Code und KI-Modelle gemeinsam einsetzen: ein Neuaufbau statt zwei. Sind beide vor dem Gelände da,
// stecken sie schon in dessen erstem Aufbau.
void Promise.allSettled([bauReady, kiReady]).then(() => {
  if (current && (bauSys || ki?.count)) render(current);
});

if (legacyStyle) render(initialLayout);

// Füllstände der Lager: ändert sich eine Füllstufe, Karte neu aufbauen (höchstens alle 5 s)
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

// ── Echte Welle (Wellen-Tafel): Gegner aus dem laufenden Kampf, Türme schießen ──
interface Foe { mesh: THREE.Group; idx: number; hp: number; angle: number; r: number; jitter: number }
interface Shot { mesh: THREE.Mesh; from: THREE.Vector3; foe: Foe; t: number }
const foes: Foe[] = [];
const shots: Shot[] = [];
const arrowGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.4, 4);
arrowGeo.rotateX(Math.PI / 2);
const FOE_MAX = 24;
const DIST_SCALE = 0.45 * (MAP_R / 112);
function makeFoe(idx: number, flying: boolean, boss: boolean): Foe {
  const m = new THREE.Group();
  m.add(new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 5), mat(boss ? 0x3a1410 : 0x7a2a24)));
  m.children[0].position.y = 0.8;
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 0), mat(0xc79a76));
  head.position.y = 1.85;
  m.add(head);
  if (boss) m.scale.setScalar(1.6);
  m.userData.fly = flying ? 6 : 0;
  m.traverse((o) => (o.castShadow = !lowPower));
  scene.add(m);
  return { mesh: m, idx, hp: 1, angle: 180, r: MAP_R, jitter: ((idx * 37) % 23) - 11 };
}
function syncFoes() {
  const b = store.game.state.waves.battle;
  if (!b) return;
  const walls = b.walls ?? [];
  // Kampf rechnet mit festen Abständen (balance.fort.rowRadius); gezeigt wird an der Mauer dieser Reihe auf der Karte
  const front = walls[b.front ?? 0];
  const frontR = mapWalls.find((w) => w.ring === front?.row)?.radius ?? mapWalls[0].radius;
  const shown = new Set(foes.map((f) => f.idx));
  for (const f of foes) {
    const e = b.enemies[f.idx];
    if (!e || e.hp <= 0) { f.hp = 0; continue; }
    f.angle = (e.dir ?? 180) + f.jitter * (e.dist > 40 ? 0.3 : 1);
    f.r = Math.min(MAP_R + 8, frontR + 2 + Math.max(0, e.dist) * DIST_SCALE);
  }
  let alive = foes.filter((f) => f.hp > 0).length;
  for (let i = 0; i < b.enemies.length && alive < FOE_MAX; i++) {
    const e = b.enemies[i];
    if (shown.has(i) || e.hp <= 0 || e.spawnAt > b.t) continue;
    const f = makeFoe(i, e.flying, e.boss);
    f.angle = (e.dir ?? 180) + f.jitter * 0.3;
    f.r = Math.min(MAP_R + 8, frontR + 2 + Math.max(0, e.dist) * DIST_SCALE);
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
  } else for (const f of foes) f.hp = 0;
});
let fireCd = 0;
function stepWave(dt: number) {
  syncFoes();
  if (foes.length && !focused) {
    focused = true;
    const a = foes[0].angle;
    const p = polar(a, (mapRings[0].outer + STADT_R) / 2);
    focus.set(p.x, 0, p.z);
    goTo('stadt');
  }
  for (const f of foes) {
    const p = polar(f.angle, f.r);
    f.mesh.position.x += (p.x - f.mesh.position.x) * Math.min(1, dt * 4);
    f.mesh.position.z += (p.z - f.mesh.position.z) * Math.min(1, dt * 4);
    f.mesh.position.y = (f.mesh.userData.fly ?? 0) + Math.abs(Math.sin(performance.now() / 120 + f.idx)) * 0.25;
    f.mesh.lookAt(0, f.mesh.position.y, 0);
  }
  fireCd -= dt;
  if (fireCd <= 0 && foes.length && towerTops.length) {
    fireCd = 0.35;
    for (const tw of towerTops) {
      const target = foes.find((f) => f.hp > 0 && f.mesh.position.distanceTo(tw.pos) < 45 * (MAP_R / 112));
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
if (wanted) {
  void Promise.all([grundReady, bauReady, kiReady]).then(() => focusSlot(wanted));
}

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
  if (controls.target.length() > MAP_R + 10) controls.target.setLength(MAP_R + 10);
  lodCheckTimer += dt;
  if (lodCheckTimer >= 0.18) {
    lodCheckTimer = 0;
    syncKiHolders(false);
  }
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
  syncKiHolders(true);
}
async function waitReady() {
  await Promise.all([grundReady, bauReady, kiReady]);
  await stagesReady;
  syncKiHolders(true);
  if (ki) await ki.waitForIdle();
  syncKiHolders(true);
}
function measureBauSlot(slotId: string, size: number, level = 3, free = 0, tier = 1, age?: number) {
  if (!bauSys || !hasBauSlot(slotId)) return null;
  const obj = buildBauSlot(bauSys, slotId, size, level, daylight, [], free, tier, age);
  if (!obj) return null;
  let meshes = 0;
  let triangles = 0;
  let maxR2 = 0;
  const v = new THREE.Vector3();
  obj.updateMatrixWorld(true);
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry) return;
    meshes++;
    const idx = m.geometry.index;
    const pos = m.geometry.getAttribute('position');
    const count = (m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1;
    triangles += (idx ? idx.count / 3 : (pos ? pos.count / 3 : 0)) * count;
    if (pos && !(m as THREE.InstancedMesh).isInstancedMesh) {
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        const r2 = v.x * v.x + v.z * v.z;
        if (r2 > maxR2) maxR2 = r2;
      }
    }
  });
  disposeTree(obj);
  return { meshes, triangles: Math.round(triangles), maxRadius: +Math.sqrt(maxR2).toFixed(2) };
}
if (import.meta.env?.DEV) {
  (window as unknown as { __map: Record<string, unknown> }).__map = {
    goTo, setCamera, render, renderer, layoutFromGame, focusSlot, screenOf, Game, content,
    ready: Promise.all([grundReady, bauReady, kiReady]),
    waitReady,
    daylight,
    lowPower,
    bauMode,
    measureBauSlot,
    polar,
    groundY: (x: number, z: number) => (legacyStyle ? styleGroundY(legacyStyle, x, z) : grundGroundY(x, z)),
    mapSlots,
  };
}
