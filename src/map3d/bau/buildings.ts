// Die 4 Probe-Gebäude aus dem Baukasten (Phase 6.6):
// - Holzfällerplatz (Epoche 1, r_lumber)
// - Schmiede (Epoche 4, s_forge)
// - Dom / Wunder (Epoche 6, r_dome)
// - Rechenzentrum (Epoche 9, r_datacenter)
// Jedes Gebäude ist eine kompakte Komposition aus parametrischen Bauteilen (`kit.ts`),
// modelliert mit Vorderseite Richtung +Z (wird beim Einsetzen auf die Stadtmitte gedreht).
import * as THREE from 'three';
import type { FillStage } from '../../data/map';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import {
  addCirclingDoves,
  addClockTowerHands,
  addFlickeringFire,
  addFlickeringFires,
  addStainedGlassNightLight,
  addSwingingBells,
  addWavingBanner,
  addWavingBanners,
} from './effekte';
import { buildManaquelle } from './manaquelle';
import { buildBibliothek } from './bibliothek';
import { E1_BAU_SPECS } from './e1';
import { buildKraftwerk } from './kraftwerk';
import { applyTriplanarUV, applyWorldBoxUV, BauKit, hash01 } from './kit';
import { buildToepferei } from './toepferei';
import { buildTempel, buildTempelHof } from './tempel';
import { buildFusionsreaktor } from './fusionsreaktor';
import { buildLokwerk } from './lokwerk';
import { buildSternwarte } from './sternwarte';
import { buildWindmuehle } from './windmuehle';

export type BauBuildingId =
  | 'manaquelle'
  | 'holzfaeller'
  | 'kraftwerk'
  | 'bibliothek'
  | 'schmiede'
  | 'tempel'
  | 'dom'
  | 'rechenzentrum'
  | 'halle'
  | 'kathedrale'
  | 'lagerfeuer'
  | 'wohnhaus'
  | 'rathaus'
  | 'kaserne'
  | 'schiesshaus'
  | 'kriegerlager'
  | 'werkzeuglager'
  | 'holzlager'
  | 'vorratsgrube'
  | 'steinlager'
  | 'schilflager'
  | 'waffenkammer'
  | 'werkplatz'
  | 'jagdgrund'
  | 'sammelplatz'
  | 'steinsammler'
  | 'schilfsammler'
  | 'windmuehle'
  | 'toepferei'
  | 'fusionsreaktor'
  | 'lokwerk'
  | 'sternwarte';

export interface BauPlazaContext {
  /** Fußabdruck-Radius des Gebäudes laut map.ts (z. B. 14 m beim Dom). */
  size: number;
  /** Freier Ring laut map.ts (z. B. 8 m beim Dom). */
  free: number;
  /** Tatsächlicher Ziel-Radius des skalierten Gebäudes (`size * levelScale(level)`). */
  buildingRadius: number;
  /** Skalierungsfaktor des Gebäudes von lokalen Einheiten auf Weltmeter. */
  buildingScale: number;
  /** Maximal erlaubter Außenradius (`size + free`). Nichts im Platz darf darüber hinausragen. */
  maxRadius: number;
}

export interface BauProbeSpec {
  id: BauBuildingId;
  slotId: string;
  age: number;
  build: (kit: BauKit, daylight: DaylightState, anims: Anim[], tier?: number, age?: number, fill?: FillStage) => THREE.Group;
  /** True = Lager zeigt seinen Füllstand selbst (`fill`), die Karte stellt keine Kisten davor. */
  ownStock?: boolean;
  /** True = eigener Hof aus Erde (`soil`): Das Gelände der Karte wird rundherum unregelmäßig mit abgetreten. */
  earthYard?: boolean;
  /** Optionaler eigenständiger Platz/Vorhof im freien Ring (`free`), unabhängig vom Gebäude skaliert. */
  buildPlaza?: (kit: BauKit, ctx: BauPlazaContext, daylight: DaylightState, anims: Anim[]) => THREE.Group;
  /** True = Modell wird direkt in echten Weltmetern gebaut (nicht auf `size * levelScale` aufgeblasen, nur auf ≤ `size` gekappt). */
  fixedScale?: boolean;
  /** Nur mit `fixedScale`: so viele Meter dürfen Steg und Boot über den Platz hinaus in den Fluss ragen. */
  waterReach?: number;
  /** False = Vorderseite (+Z) nicht um 180° drehen (für k_hall im Zentrum, wo +Z direkt zur Hauptstraße im Süden zeigt). */
  flipFront?: boolean;
}

// ── 1. Holzfällerplatz (Epoche 1, Urzeit) ────────────────────────────────────
// Vorlage: offener Holzunterstand mit Schindel-/Rinden- & Strohsaum-Dach auf 6 rauen Baumstamm-Pfosten,
// gekreuzte Windlatten am First, niedrige Feldstein-Trockenmauer hinten/rechts, Stamm- & Brennholzstapel darunter,
// Sägebock mit Stamm links, Hackklotz mit steckender Axt rechts, 3 frisch gefällte Stämme vorn,
// 3-Latten-Holzzaun, Kisten, Körbe, Seilrolle & Schleifstein links.

function makeForgeHaloTex(): THREE.CanvasTexture {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255, 240, 175, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 165, 55, 0.82)');
  grad.addColorStop(0.62, 'rgba(255, 92, 18, 0.28)');
  grad.addColorStop(1, 'rgba(255, 60, 8, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let forgeHaloTex: THREE.CanvasTexture | null = null;

function buildHolzfaeller(kit: BauKit): THREE.Group {
  const g = new THREE.Group();
  // Der organische Erdhof wird bei ?bau=1 direkt über die weiche Gelände-Splat-Maske (dirt aus public/models/grund/) gerendert.

  // Unterstand im hinteren rechten Bereich (First entlang X)
  const sh = new THREE.Group();
  sh.position.set(1.15, 0, -1.05);
  g.add(sh);

  const shLen = 4.9; // X
  const shDep = 3.1; // Z
  const postH = 2.35;

  // 6 rauhe Baumstamm-Pfosten (vorn 3, hinten 3) mit Seilbindungen oben
  for (const px of [-shLen * 0.48, 0, shLen * 0.48]) {
    for (const pz of [-shDep * 0.46, shDep * 0.46]) {
      const s = Math.round((px + 10) * 17 + (pz + 10) * 31);
      kit.cyl(sh, 0.145, 0.175, postH, 8, 'bark', {
        x: px,
        y: 0,
        z: pz,
        ry: hash01(s) * Math.PI,
        uv: 1.1,
        baseDark: 0.68,
      });
      // Seilwicklung oben am Pfosten
      const rope = new THREE.TorusGeometry(0.17, 0.032, 6, 10);
      rope.rotateX(Math.PI / 2);
      kit.place(sh, rope, 'rope', { x: px, y: postH - 0.24, z: pz });
    }
  }

  // Längs- und Querbalken (Pfetten + Binder) aus rauen Stämmen
  for (const pz of [-shDep * 0.46, shDep * 0.46]) {
    kit.log(sh, 0.12, shLen + 0.55, { y: postH + 0.04, z: pz, rz: Math.PI / 2, seg: 7 });
  }
  for (const px of [-shLen * 0.48, 0, shLen * 0.48]) {
    kit.log(sh, 0.11, shDep + 0.35, { x: px, y: postH + 0.08, rx: Math.PI / 2, seg: 7 });
    // Kopfbänder an den Giebelseiten
    if (px !== 0) {
      for (const side of [-1, 1] as const) {
        kit.log(sh, 0.075, 0.95, {
          x: px,
          y: postH - 0.36,
          z: side * (shDep * 0.46 - 0.32),
          rx: side * 0.78,
          seg: 6,
        });
      }
      // Vertikaler Firstständer im Giebel
      kit.log(sh, 0.095, 1.55, { x: px, y: postH + 0.85, seg: 6 });
    }
  }

  // Niedrige Feldstein-Trockenmauer hinten und an der rechten Giebelseite (wie in der Vorlage!)
  kit.dryStoneWall(sh, -shLen * 0.52, -shDep * 0.52, shLen * 0.52, -shDep * 0.52, 0.82, 0.46, 3);
  kit.dryStoneWall(sh, shLen * 0.52, -shDep * 0.52, shLen * 0.52, shDep * 0.52, 0.78, 0.44, 9);

  // Satteldach mit Holzschindeln, Stroh-Saum an der Traufe & gekreuzten Windlatten am First
  kit.gableRoof(sh, {
    w: shDep,
    d: shLen,
    h: 1.72,
    y: postH + 0.06,
    ry: Math.PI / 2, // First läuft entlang X
    roofMat: 'shakes',
    trimMat: 'bark',
    ridgeMat: 'bark',
    overhangX: 0.52,
    overhangZ: 0.46,
    thickness: 0.15,
    rafters: 8,
    windBattens: 4,
    thatchEdge: true,
    uv: 1.5,
  });

  // Gestapelte Baumstämme (linke Bucht unter dem Dach) & gespaltenes Brennholz (rechte Bucht)
  kit.logStack(sh, 4, 4, 0.185, 2.35, -1.15, 0, -0.05, 0, 2);
  kit.firewoodStack(sh, 1.65, 0.88, 1.35, 1.12, 0, 0.18, 0.08, 7);

  // Kleine warme Werkplatz-Laterne am vorderen linken Unterstand-Pfosten (nachts dezenter Orientierungspunkt)
  kit.box(sh, 0.28, 0.06, 0.06, 'timberDark', { x: -shLen * 0.48 - 0.16, y: postH - 0.42, z: shDep * 0.46 });
  kit.cyl(sh, 0.09, 0.08, 0.22, 6, 'glassWarm', { x: -shLen * 0.48 - 0.28, y: postH - 0.66, z: shDep * 0.46, shadow: false });
  kit.cyl(sh, 0.03, 0.12, 0.08, 6, 'iron', { x: -shLen * 0.48 - 0.28, y: postH - 0.44, z: shDep * 0.46 });

  // Rustikaler 3-Latten-Holzzaun hinten links
  kit.timberFence(g, -4.15, -0.65, -1.55, -2.55, 5);

  // Kisten, geflochtene Körbe, Seilrolle und Schleifstein links am Zaun
  kit.crate(g, 0.78, -3.15, -0.35, 0.25);
  kit.crate(g, 0.82, -2.35, -0.82, -0.18);
  kit.basket(g, 0.34, 0.52, -3.72, 0.35);
  kit.basket(g, 0.36, 0.58, -1.78, -0.38);
  kit.grindstone(g, -2.18, 0.48, 0.65);

  // Aufgerolltes Hanfseil auf dem Boden
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.TorusGeometry(0.28 - i * 0.055, 0.032, 6, 14);
    coil.rotateX(Math.PI / 2);
    kit.place(g, coil, 'rope', { x: -1.15, y: 0.04 + i * 0.025, z: 0.25 });
  }

  // Sägebock mit aufgelegtem entrindetem Stamm (vorn links)
  kit.sawhorse(g, -2.15, 1.85, 0.58);

  // Großer Hackklotz mit steckender Axt (vorn rechts)
  kit.choppingBlock(g, 1.05, 1.72, -0.45);

  // 3 frisch gefällte Stämme auf Unterlagshölzern im Vordergrund rechts
  for (const sx of [1.45, 2.55]) {
    kit.box(g, 0.14, 0.10, 1.15, 'timber', { x: sx, y: 0, z: 2.88, ry: 0.22, uv: 0.8 });
  }
  kit.log(g, 0.17, 2.35, { x: 2.02, y: 0.24, z: 2.65, ry: -0.22, rz: Math.PI / 2, seg: 8 });
  kit.log(g, 0.16, 2.25, { x: 2.15, y: 0.23, z: 3.05, ry: -0.18, rz: Math.PI / 2, seg: 8 });
  kit.log(g, 0.15, 2.10, { x: 2.08, y: 0.48, z: 2.86, ry: -0.20, rz: Math.PI / 2, seg: 8 });

  // Verstreute Rindenstücke und Holzspäne auf dem Arbeitsplatz (flache Details für Erdung)
  for (let i = 0; i < 14; i++) {
    const a = hash01(i * 23 + 4) * Math.PI * 2;
    const r = 0.5 + hash01(i * 29 + 11) * 2.4;
    const cx = Math.cos(a) * r;
    const cz = 1.65 + Math.sin(a) * r * 0.72;
    const isBark = i % 3 === 0;
    kit.box(g, 0.14 + hash01(i * 7) * 0.24, 0.035, 0.08 + hash01(i * 13) * 0.14, isBark ? 'bark' : 'woodCut', {
      x: cx,
      y: 0.01,
      z: cz,
      ry: hash01(i * 17) * Math.PI,
      shadow: false,
    });
  }

  return g;
}

// ── 2. Schmiede (Epoche 4, Eisenzeit / Antike) ───────────────────────────────
// Vorlage: kompakter Feldstein-Werkstattbau mit Fachwerk-Giebel in hellem Kalkputz,
// steilem rotem Tonziegel-Satteldach, massivem rußigem Feldstein-Schornstein über glühender Esse links,
// offenem Holz-Pultdach über dem Schmiedehof mit Amboss auf Eichenstumpf, Löschwasser-Fass,
// Kohlehaufen, Eisenbarren-Gestell, Schleifstein, Brennholz, Rundbogentür mit Eisenbändern,
// Fenster mit Holzläden, Wassertrog & lehnendem Wagenrad.

function buildSchmiede(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  // Hauptbau (rechts versetzt, damit der Schmiedehof links sauber im Fußabdruck sitzt)
  const bx = 0.88;
  const bz = -0.35;
  const bw = 2.95; // X (Giebelbreite)
  const bd = 3.55; // Z (Firstlänge)
  const wallH = 2.18;
  const roofH = 1.72;

  // Leicht auskragender Feldstein-Sockel (leicht im Boden verankert)
  kit.box(g, bw + 0.18, 0.34, bd + 0.18, 'fieldstone', { x: bx, y: -0.06, z: bz, uv: 1.2, baseDark: 0.62 });
  // Hauptmauern aus verwittertem Feldstein
  kit.box(g, bw, wallH - 0.28, bd, 'fieldstone', { x: bx, y: 0.28, z: bz, uv: 1.25, baseDark: 0.74, topDark: 0.94 });

  // Behauene Eckquader (Quoins) an allen 4 Gebäudeecken
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      for (let q = 0; q < 6; q++) {
        const longX = q % 2 === 0;
        kit.box(g, longX ? 0.34 : 0.22, 0.28, longX ? 0.22 : 0.34, 'limestone', {
          x: bx + sx * (bw * 0.5 - (longX ? 0.14 : 0.08)),
          y: 0.30 + q * 0.31,
          z: bz + sz * (bd * 0.5 - (longX ? 0.08 : 0.14)),
          uv: 1.0,
          baseDark: 0.80,
        });
      }
    }
  }

  // Steiles Tonziegel-Satteldach mit Kalkputz-Giebeldreieck, Dachüberstand & sichtbaren Sparren
  kit.gableRoof(g, {
    w: bw,
    d: bd,
    h: roofH,
    y: wallH,
    x: bx,
    z: bz,
    roofMat: 'terracotta',
    trimMat: 'timberDark',
    ridgeMat: 'terracotta',
    gableFillMat: 'plaster',
    overhangX: 0.38,
    overhangZ: 0.38,
    thickness: 0.16,
    rafters: 7,
    uv: 1.35,
  });

  // Fachwerk-Giebel vorn (+Z) und hinten (-Z) + dekorative Firstspitzen
  kit.halfTimberGable(g, { w: bw, h: roofH, x: bx, y: wallH, z: bz + bd * 0.5, atticShutter: true });
  kit.halfTimberGable(g, { w: bw, h: roofH, x: bx, y: wallH, z: bz - bd * 0.5, ry: Math.PI });
  for (const sz of [-1, 1] as const) {
    kit.box(g, 0.11, 0.55, 0.11, 'timberDark', { x: bx, y: wallH + roofH + 0.02, z: bz + sz * (bd * 0.5 + 0.36) });
  }

  // Vorderfassade (+Z): Rundbogentür aus Eiche + 2 Fenster mit offenen Holzläden
  const frontZ = bz + bd * 0.5;
  kit.archedDoor(g, { w: 0.92, h: 1.68, x: bx, y: 0.14, z: frontZ, surroundMat: 'fieldstone', doorMat: 'timberDark' });
  kit.mullionedWindow(g, { w: 0.56, h: 0.68, x: bx - 0.96, y: 0.96, z: frontZ, shutters: true });
  kit.mullionedWindow(g, { w: 0.56, h: 0.68, x: bx + 0.96, y: 0.96, z: frontZ, shutters: true });

  // Seitenfenster zum Schmiedehof (-X) und rechts (+X)
  kit.mullionedWindow(g, { w: 0.68, h: 0.72, x: bx - bw * 0.5, y: 0.96, z: bz + 0.62, ry: -Math.PI / 2, shutters: true });
  kit.mullionedWindow(g, { w: 0.62, h: 0.68, x: bx + bw * 0.5, y: 0.96, z: bz - 0.25, ry: Math.PI / 2, shutters: true });

  // Massiver verjüngter Feldstein-Schornstein mit offener glühender Esse links hinten
  const chimX = bx - bw * 0.5 - 0.52;
  const chimZ = bz - 0.92;
  kit.forgeChimneyAndHearth(g, chimX, chimZ, 4.75, 0);

  // Flackernde mehrschichtige Flammen-Zungen + heißer Kern + warmer Feuerschein (Tag & Nacht deutlich sichtbar!)
  const emberMat = kit.mats.forgeGlow.clone();
  emberMat.vertexColors = false;
  const coreMat = kit.mats.forgeCore.clone();
  coreMat.vertexColors = false;
  const ember = new THREE.Group();
  const em1 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 6), emberMat);
  em1.position.set(chimX - 0.04, 1.12, chimZ + 0.22);
  const em2 = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.32, 6), emberMat);
  em2.position.set(chimX - 0.17, 1.07, chimZ + 0.27);
  const em3 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.30, 6), emberMat);
  em3.position.set(chimX + 0.09, 1.06, chimZ + 0.26);
  const emCore = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 6), coreMat);
  emCore.position.set(chimX - 0.04, 1.03, chimZ + 0.26);
  em1.castShadow = em2.castShadow = em3.castShadow = emCore.castShadow = false;
  ember.add(em1, em2, em3, emCore);

  // Weicher additiver Feuerschein-Halo direkt in der offenen Gewölbe-Esse
  const glow = daylight.nightGlow;
  if (typeof document !== 'undefined') {
    forgeHaloTex ??= makeForgeHaloTex();
    const haloMat = new THREE.SpriteMaterial({
      map: forgeHaloTex,
      color: 0xff7c1e,
      transparent: true,
      opacity: 0.22 + glow * 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(chimX - 0.04, 1.11, chimZ + 0.38);
    const baseHalo = 0.62 + glow * 0.88;
    halo.scale.set(baseHalo * 1.12, baseHalo * 0.92, 1);
    ember.add(halo);
    // Warmes lokales Punktlicht aus der Esse (ohne Schattenkarte → sehr günstig; beleuchtet Gewölbe, Amboss & Boden!)
    const forgeLight = new THREE.PointLight(0xff741c, 2.2 + glow * 19, 9.5, 1.5);
    forgeLight.position.set(chimX - 0.14, 1.24, chimZ + 0.84);
    ember.add(forgeLight);
    const baseLight = forgeLight.intensity;
    const baseEm = 1.65 + glow * 2.5;
    const baseCore = 2.1 + glow * 3.0;
    anims.push((t) => {
      const f = 0.88 + Math.sin(t * 7.3) * 0.11 + Math.sin(t * 13.7) * 0.07;
      emberMat.emissiveIntensity = baseEm * f;
      coreMat.emissiveIntensity = baseCore * f;
      forgeLight.intensity = baseLight * f;
      halo.scale.set(baseHalo * 1.15 * (0.94 + f * 0.08), baseHalo * 0.95 * (0.94 + f * 0.08), 1);
      em1.scale.y = 0.86 + Math.sin(t * 9.1) * 0.22;
      em2.scale.y = 0.86 + Math.cos(t * 11.3) * 0.22;
      em3.scale.y = 0.86 + Math.sin(t * 10.4 + 1.1) * 0.20;
      emCore.scale.y = 0.88 + Math.cos(t * 12.6) * 0.18;
    });
  } else {
    const baseEm = 2.0 + glow * 2.8;
    anims.push((t) => {
      const f = 0.88 + Math.sin(t * 7.3) * 0.11;
      emberMat.emissiveIntensity = baseEm * f;
    });
  }
  live(ember);
  g.add(ember);

  // Offenes Holz-Pultdach links über der Esse & dem Arbeitsplatz (hoch genug für freien Blick ins Feuer!)
  kit.leanToRoof(g, {
    w: 2.05,
    d: 2.38,
    hBack: 2.54,
    hFront: 2.02,
    x: bx - bw * 0.5 - 0.98,
    z: bz - 0.62,
    roofMat: 'timber',
    trimMat: 'timberDark',
    posts: true,
    braces: true,
    uv: 1.2,
  });

  // Schmiedehof-Requisiten (wie in der Vorlage!)
  kit.anvilOnStump(g, -1.25, 0.85, 0.25);
  kit.barrel(g, 0.32, 0.66, -2.05, -0.68, true);
  kit.coalPile(g, 0.62, 0.42, -2.18, 0.58);
  kit.ingotRack(g, -1.62, 1.78, 0.28);
  kit.grindstone(g, -0.68, 0.82, 0.52);
  kit.firewoodStack(g, 0.92, 0.54, 0.68, -0.32, 0, 1.62, 0.2, 4);

  // Kleiner Holztrog vor der linken Hauswand & angelehntes Wagenrad rechts
  kit.box(g, 0.72, 0.30, 0.32, 'timberDark', { x: bx - 0.82, y: 0, z: frontZ + 0.36, uv: 0.8 });
  kit.box(g, 0.62, 0.04, 0.22, 'water', { x: bx - 0.82, y: 0.27, z: frontZ + 0.36, shadow: false });
  kit.cartWheel(g, 0.46, bx + 1.05, frontZ + 0.24, 0.05);

  // Ein paar flache Kopfstein-Trittplatten im Hof (organisch, ohne harte Platte)
  for (let i = 0; i < 12; i++) {
    const px = -1.7 + (i % 4) * 0.92 + (hash01(i * 11) - 0.5) * 0.35;
    const pz = 1.35 + Math.floor(i / 4) * 0.46 + (hash01(i * 17) - 0.5) * 0.22;
    kit.chamferBox(g, 0.48 + hash01(i * 5) * 0.22, 0.045, 0.36 + hash01(i * 9) * 0.16, 0.08, 'cobblePad', {
      x: px,
      y: 0,
      z: pz,
      ry: hash01(i * 19) * 0.6,
      shadow: false,
      baseDark: 0.86,
    });
  }

  return g;
}

// ── 3. Dom – Wunder (Epoche 6, Renaissance) ──────────────────────────────────
// Vorlage: majestätische Renaissance-Kreuzbasilika (langes lateinisches Kreuz, Ø 28 m Gebäude +
// eigenständiger 44-m-Domplatz im freien Ring) aus hellem Kalk-/Sandstein-Quaderwerk auf
// konturfolgender Steinplatten-Terrasse mit Brüstungsmäuerchen, breiter Freitreppe, Laternen,
// Pollern und zwei symmetrischen Renaissance-Brunnen; klassischer 4-Säulen-Portikus mit Relief-Giebel,
// Kassetten-Hauptportal, 12-speichiges Rosettenfenster, geschwungene Renaissance-Voluten,
// zwei stolze flankierende Glockentürme vorn, 4-jochige Seitenschiffe mit Pultdächern, 5-jochiger
// Obergaden, sauberes Kreuz-Satteldach mit 45°-Kehlen und Dachgauben, 3 halbachteckige Apsiden,
// hoher achteckiger Tambour mit gepaarten Ecksäulen & verkröpftem Gebälk, hohe schlanke
// Spitzbogen-Kuppel aus patiniertem Kupfer (16 Rippen + 2 Ringe plastischer Lukarnen), Laterne & Goldkreuz.

const DOM_TERRACE_H = 0.68;

function buildDom(kit: BauKit): THREE.Group {
  const g = new THREE.Group();

  const terraceH = DOM_TERRACE_H;
  const plinthH = 0.78;
  const wallBaseY = terraceH + plinthH; // 1.46 m

  // Grundmaße des langen lateinischen Kreuzes direkt in echten Metern (Fußabdruck-Radius ≈ 14,0 m → Ø 28 m!)
  const naveW = 6.20;
  const transD = 6.20; // identisch mit naveW → exakte 45°-Kehlen im Kreuzdach
  const crossZ = -3.30;
  const frontZ = 11.65;
  const rearZ = -10.85;
  const transHalfW = 8.40;
  const naveH = 8.45;
  const eavesY = wallBaseY + naveH; // 9.91 m
  const roofH = 2.35;
  const ridgeY = eavesY + roofH; // 12.26 m

  const aisleW = 2.85;
  const aisleH = 4.30;
  const towerBayW = 3.10;
  const towerBayD = 2.65;
  const towerBayH = 5.55; // stolzer Turm-Unterbau bündig an der Hauptfassade
  const towerBayBackZ = frontZ - towerBayD; // 9.00
  const transFrontZ = crossZ + transD * 0.5; // -0.20
  const transBackZ = crossZ - transD * 0.5; // -6.40

  // ── 1. Hauptkörper: Langhaus & Querhaus mit Sockel, Fundament-Schürze & Gesimsen ──
  const naveD = frontZ - rearZ; // 22.50 m
  const naveCenterZ = (frontZ + rearZ) * 0.5; // +0.40 m
  const transW = transHalfW * 2; // 16.80 m
  const midCorniceY = wallBaseY + 5.84; // 7.30 m (sauber über den Seitenschiff-Pultdächern)

  // Fundament-Schürze (y = 0..terraceH) + kräftiger umlaufender Sockel unter Lang- und Querhaus
  kit.box(g, naveW + 0.52, terraceH + plinthH, naveD + 0.52, 'limestoneTrim', { y: 0, z: naveCenterZ, uv: 2.0, baseDark: 0.74 });
  kit.box(g, transW + 0.52, terraceH + plinthH, transD + 0.52, 'limestoneTrim', { y: 0, z: crossZ, uv: 2.0, baseDark: 0.74 });

  // Hauptwände aus hellem Kalkstein-Quaderwerk (ashlar)
  kit.box(g, naveW, naveH, naveD, 'ashlar', { y: wallBaseY, z: naveCenterZ, uv: 2.1, baseDark: 0.86, topDark: 0.99 });
  kit.box(g, transW, naveH, transD, 'ashlar', { y: wallBaseY, z: crossZ, uv: 2.1, baseDark: 0.86, topDark: 0.99 });

  // Mittelgesims (trennt Seitenschiffdach vom Obergaden) & kräftiges Traufgesims oben
  kit.cornice(g, { w: naveW, d: naveD, h: 0.28, overhang: 0.20, y: midCorniceY, z: naveCenterZ, stepped: false, uv: 2.2 });
  kit.cornice(g, { w: transW, d: transD, h: 0.28, overhang: 0.20, y: midCorniceY, z: crossZ, stepped: false, uv: 2.2 });
  kit.cornice(g, { w: naveW, d: naveD, h: 0.38, overhang: 0.28, y: eavesY - 0.34, z: naveCenterZ, stepped: true, uv: 2.2 });
  kit.cornice(g, { w: transW, d: transD, h: 0.38, overhang: 0.28, y: eavesY - 0.34, z: crossZ, stepped: true, uv: 2.2 });

  // ── 2. Lange 4-jochige Seitenschiffe, vordere Eck-Turmpavillons & hintere Seitenkapellen ──
  const mainAisleD = towerBayBackZ - transFrontZ; // 9.20 m → 4 großzügige Bogen-Joche wie in der Vorlage!
  const mainAisleZ = (towerBayBackZ + transFrontZ) * 0.5; // +4.40 m
  const clereY = midCorniceY + 0.28; // 7.58 m

  for (const sx of [-1, 1] as const) {
    const aisleCenterX = sx * (naveW * 0.5 + aisleW * 0.5);
    const aisleOutX = sx * (naveW * 0.5 + aisleW);
    const tbCenterX = sx * (naveW * 0.5 + towerBayW * 0.5);
    const tbOutX = sx * (naveW * 0.5 + towerBayW);
    const ryOut = sx > 0 ? Math.PI / 2 : -Math.PI / 2;

    // Vordere Eck-Turmpavillons (tragen die zwei stolzen Glockentürme bündig zur Hauptfassade)
    const tbCenterZ = (frontZ + towerBayBackZ) * 0.5; // 10.325
    kit.box(g, towerBayW + 0.30, terraceH + plinthH, towerBayD + 0.34, 'limestoneTrim', { x: tbCenterX, y: 0, z: tbCenterZ, uv: 2.0, baseDark: 0.74 });
    kit.box(g, towerBayW, towerBayH, towerBayD, 'ashlar', { x: tbCenterX, y: wallBaseY, z: tbCenterZ, uv: 2.0, baseDark: 0.86, topDark: 0.99 });
    kit.cornice(g, { w: towerBayW, d: towerBayD, h: 0.32, overhang: 0.22, y: wallBaseY + towerBayH - 0.24, x: tbCenterX, z: tbCenterZ, stepped: true, uv: 2.0 });
    // Eckpilaster am Turm-Unterbau (Außenwand) + schlankes hohes Fenster
    kit.pilasterRow(g, { count: 2, span: towerBayD - 0.42, h: towerBayH - 0.24, y: wallBaseY, x: tbOutX, z: tbCenterZ, ry: ryOut, width: 0.30, depth: 0.18 });
    kit.deepArchedWindow(g, { w: 0.68, h: 1.56, x: tbOutX, y: wallBaseY + 1.40, z: tbCenterZ, ry: ryOut, depth: 0.20 });

    // Langes 4-jochiges Seitenschiff zwischen Eckturm und Querhaus
    kit.box(g, aisleW + 0.26, terraceH + plinthH, mainAisleD + 0.18, 'limestoneTrim', { x: aisleCenterX, y: 0, z: mainAisleZ, uv: 2.0, baseDark: 0.74 });
    kit.box(g, aisleW, aisleH, mainAisleD, 'ashlar', { x: aisleCenterX, y: wallBaseY, z: mainAisleZ, uv: 2.0, baseDark: 0.86, topDark: 0.98 });
    kit.cornice(g, { w: aisleW, d: mainAisleD, h: 0.28, overhang: 0.22, y: wallBaseY + aisleH - 0.18, x: aisleCenterX, z: mainAisleZ, stepped: true, uv: 2.0 });

    // Sauberes Terrakotta-Pultdach (Ziegel laufen nach außen die Neigung hinab)
    kit.slopedRoofSlab(g, {
      w: aisleW,
      d: mainAisleD + 0.08,
      hBack: midCorniceY + 0.02,
      hFront: wallBaseY + aisleH + 0.08,
      x: aisleCenterX,
      z: mainAisleZ,
      ry: sx > 0 ? 0 : Math.PI,
      roofMat: 'terracottaTile',
      trimMat: 'limestoneTrim',
      thickness: 0.20,
      overhangFront: 0.28,
      endCaps: false,
      uv: 1.75,
    });

    // 4 hohe Rundbogenfenster + 5 Pilaster entlang der Seitenschiff-Außenwand (Vorlage!)
    const bayCount = 4;
    const bayStep = mainAisleD / bayCount;
    for (let i = 0; i < bayCount; i++) {
      const wz = transFrontZ + (i + 0.5) * bayStep;
      kit.deepArchedWindow(g, { w: 1.02, h: 2.38, x: aisleOutX, y: wallBaseY + 0.96, z: wz, ry: ryOut, depth: 0.24 });
    }
    kit.pilasterRow(g, {
      count: 5,
      span: mainAisleD - 0.28,
      h: aisleH - 0.18,
      y: wallBaseY,
      x: aisleOutX,
      z: mainAisleZ,
      ry: ryOut,
      width: 0.30,
      depth: 0.18,
    });

    // 5 Obergaden-Fenster + 6 Pilaster am hohen Langhaus über dem Seitenschiffdach
    const clereSpan = frontZ - transFrontZ - 0.72;
    const clereCenterZ = (frontZ + transFrontZ) * 0.5;
    for (let i = 0; i < 5; i++) {
      const wz = transFrontZ + 1.05 + i * ((frontZ - transFrontZ - 2.10) / 4);
      kit.deepArchedWindow(g, { w: 0.86, h: 1.52, x: sx * (naveW * 0.5), y: clereY + 0.24, z: wz, ry: ryOut, depth: 0.20 });
    }
    kit.pilasterRow(g, {
      count: 6,
      span: clereSpan,
      h: eavesY - clereY - 0.30,
      y: clereY,
      x: sx * (naveW * 0.5),
      z: clereCenterZ,
      ry: ryOut,
      width: 0.26,
      depth: 0.15,
    });

    // Querhaus-Fenster & Pilaster (Vorder- und Rückseite der Querhausarme)
    const armOutStart = naveW * 0.5;
    const armCenterX = sx * ((armOutStart + transHalfW) * 0.5);
    const armLen = transHalfW - armOutStart; // 5.30 m
    for (const sz of [-1, 1] as const) {
      const wallZ = crossZ + sz * (transD * 0.5);
      const wallRy = sz > 0 ? 0 : Math.PI;
      // 2 Obergaden-Fenster oben
      for (const frac of [0.29, 0.71]) {
        const wx = sx * (armOutStart + armLen * frac);
        kit.deepArchedWindow(g, { w: 0.88, h: 1.52, x: wx, y: clereY + 0.24, z: wallZ, ry: wallRy, depth: 0.20 });
      }
      // 1 großes unteres Fenster nahe dem äußeren Querhaus-Ende (frei neben dem Seitenschiff)
      kit.deepArchedWindow(g, {
        w: 1.08,
        h: 2.50,
        x: sx * (transHalfW - 1.22),
        y: wallBaseY + 1.05,
        z: wallZ,
        ry: wallRy,
        depth: 0.24,
      });
      // Pilaster an den Querhauswänden
      kit.pilasterRow(g, {
        count: 3,
        span: armLen - 0.52,
        h: eavesY - clereY - 0.30,
        y: clereY,
        x: armCenterX,
        z: wallZ,
        ry: wallRy,
        width: 0.26,
        depth: 0.15,
      });
      kit.pilasterRow(g, {
        count: 2,
        span: 2.10,
        h: 5.55,
        y: wallBaseY,
        x: sx * (transHalfW - 1.22),
        z: wallZ,
        ry: wallRy,
        width: 0.30,
        depth: 0.18,
      });
    }

    // Hintere Seitenkapellen in den Winkeln zwischen Querhaus und Chor (Vorlage!)
    const chapW = 2.65;
    const chapD = 2.30;
    const chapX = sx * (naveW * 0.5 + chapW * 0.5);
    const chapZ = transBackZ - chapD * 0.5;
    kit.box(g, chapW + 0.22, terraceH + plinthH, chapD + 0.22, 'limestoneTrim', { x: chapX, y: 0, z: chapZ, uv: 2.0, baseDark: 0.74 });
    kit.box(g, chapW, aisleH, chapD, 'ashlar', { x: chapX, y: wallBaseY, z: chapZ, uv: 2.0, baseDark: 0.86 });
    kit.cornice(g, { w: chapW, d: chapD, h: 0.26, overhang: 0.18, y: wallBaseY + aisleH - 0.16, x: chapX, z: chapZ, uv: 2.0 });
    kit.slopedRoofSlab(g, {
      w: chapW,
      d: chapD + 0.06,
      hBack: midCorniceY + 0.02,
      hFront: wallBaseY + aisleH + 0.08,
      x: chapX,
      z: chapZ,
      ry: sx > 0 ? 0 : Math.PI,
      roofMat: 'terracottaTile',
      trimMat: 'limestoneTrim',
      thickness: 0.20,
      overhangFront: 0.24,
      uv: 1.75,
    });
    kit.deepArchedWindow(g, { w: 0.88, h: 2.15, x: sx * (naveW * 0.5 + chapW), y: wallBaseY + 1.02, z: chapZ, ry: ryOut, depth: 0.22 });
    // Chor-Obergadenfenster darüber
    kit.deepArchedWindow(g, { w: 0.88, h: 1.52, x: sx * (naveW * 0.5), y: clereY + 0.24, z: (transBackZ + rearZ) * 0.5, ry: ryOut, depth: 0.20 });
  }

  // ── 3. Drei halbachteckige Apsiden (Querhaus links/rechts + Chor hinten) mit Facettendach ──
  const apseH = 5.15;
  for (const [ax, az, ary, apseR] of [
    [transHalfW, crossZ, Math.PI / 2, 2.55],
    [-transHalfW, crossZ, -Math.PI / 2, 2.55],
    [0, rearZ, Math.PI, 2.65],
  ] as const) {
    // Apsis-Sockel & exakt senkrechter halbachteckiger Wandkörper
    kit.cyl(g, apseR + 0.18, apseR + 0.24, terraceH + plinthH, 8, 'limestoneTrim', { x: ax, y: 0, z: az, ry: Math.PI / 8, uv: 2.0, baseDark: 0.74 });
    kit.cyl(g, apseR, apseR, apseH, 8, 'ashlar', { x: ax, y: wallBaseY, z: az, ry: Math.PI / 8, uv: 2.0, baseDark: 0.86, topDark: 0.98 });
    // Gestuftes Apsis-Gesims
    kit.cyl(g, apseR + 0.20, apseR + 0.10, 0.18, 8, 'limestoneTrim', { x: ax, y: wallBaseY + apseH - 0.14, z: az, ry: Math.PI / 8, uv: 2.0 });
    kit.cyl(g, apseR + 0.30, apseR + 0.22, 0.20, 8, 'limestoneTrim', { x: ax, y: wallBaseY + apseH + 0.04, z: az, ry: Math.PI / 8, uv: 2.0 });

    // Eck-Pilaster & 3 tiefe Rundbogenfenster an den sichtbaren äußeren Facetten
    const apothem = apseR * Math.cos(Math.PI / 8);
    for (const offA of [-Math.PI / 4, 0, Math.PI / 4]) {
      const wa = ary + offA;
      kit.deepArchedWindow(g, {
        w: 0.94,
        h: 2.52,
        x: ax + Math.sin(wa) * (apothem + 0.01),
        y: wallBaseY + 1.15,
        z: az + Math.cos(wa) * (apothem + 0.01),
        ry: wa,
        depth: 0.24,
      });
    }
    for (const cOff of [-3 * Math.PI / 8, -Math.PI / 8, Math.PI / 8, 3 * Math.PI / 8]) {
      const ca = ary + cOff;
      kit.box(g, 0.28, apseH, 0.24, 'limestoneTrim', {
        x: ax + Math.sin(ca) * (apseR + 0.03),
        y: wallBaseY,
        z: az + Math.cos(ca) * (apseR + 0.03),
        ry: ca,
        uv: 1.8,
      });
    }

    // Sauberes Facetten-Halbkegeldach mit radial abwärts laufenden Ziegeln & Gratziegeln
    kit.hipEnd(g, {
      radius: apseR + 0.36,
      h: 2.05,
      y: wallBaseY + apseH + 0.22,
      x: ax,
      z: az,
      ry: ary,
      facets: 4,
      arc: Math.PI,
      roofMat: 'terracottaTile',
      ridgeMat: 'limestoneTrim',
      uv: 1.70,
    });
  }

  // ── 4. Sauberes Kreuz-Satteldach (exakte 45°-Kehlen, Ziegel abwärts, Giebel, Gauben, Kreuze) ──
  kit.crossGableRoof(g, {
    naveW,
    naveFront: frontZ,
    naveBack: rearZ,
    transLeft: -transHalfW,
    transRight: transHalfW,
    crossZ,
    h: roofH,
    y: eavesY,
    roofMat: 'terracottaTile',
    trimMat: 'limestoneTrim',
    gableMat: 'ashlar',
    ridgeMat: 'limestoneTrim',
    overhang: 0.34,
    thickness: 0.22,
    dormers: true,
    crosses: true,
    finials: true,
    uv: 1.85,
  });

  // ── 5. Hauptfassade vorn (+Z, zur Stadtmitte): Portikus, Portal, Rosette, Voluten & 2 Glockentürme ──
  // 4-Säulen-Portikus mit gepaarten korinthischen Säulen & Relief-Dreiecksgiebel (reicht bis z ≈ 14,0 m)
  kit.portico(g, {
    w: 5.45,
    d: 2.20,
    colH: 3.65,
    pedH: 1.16,
    y: terraceH + 0.16,
    z: frontZ,
    columns: 4,
    paired: true,
    mat: 'limestoneTrim',
    wallMat: 'ashlar',
    roofMat: 'limestoneTrim',
    uv: 2.0,
  });

  // Großes Rundbogen-Kassetten-Hauptportal aus warmem Eichenholz im Schutz des Portikus
  kit.archedDoor(g, {
    w: 2.24,
    h: 3.62,
    x: 0,
    y: wallBaseY,
    z: frontZ,
    surroundMat: 'limestoneTrim',
    doorMat: 'timber',
    coffered: true,
  });

  // Gepaarte Pilaster links & rechts der Hauptfassade + Voluten + Seitentüren + 2 Glockentürme
  for (const sx of [-1, 1] as const) {
    // Gepaarte Fassaden-Pilaster links & rechts der Rosette
    kit.pilasterRow(g, {
      count: 1,
      span: 0,
      h: naveH - 0.32,
      y: wallBaseY,
      x: sx * 2.55,
      z: frontZ,
      width: 0.28,
      depth: 0.22,
      paired: true,
      pairGap: 0.44,
    });

    // Geschwungene Renaissance-Volute zwischen Obergeschoss-Fassade und Glockenturm-Unterbau (Vorlage!)
    kit.volute(g, {
      w: 1.48,
      h: 2.38,
      depth: 0.46,
      x: sx * (naveW * 0.5),
      y: wallBaseY + towerBayH + 0.04,
      z: frontZ - 0.36,
      side: sx,
      mat: 'ashlar',
      trimMat: 'limestoneTrim',
    });

    // Seiteneingang mit kleinem Dreiecksgiebel + rundem Okulus darüber (in den Turm-Unterbauten)
    const sideX = sx * (naveW * 0.5 + towerBayW * 0.5);
    kit.archedDoor(g, {
      w: 1.14,
      h: 2.30,
      x: sideX,
      y: wallBaseY,
      z: frontZ,
      surroundMat: 'limestoneTrim',
      doorMat: 'timber',
      coffered: true,
    });
    // Kleiner Tür-Giebel über dem Seiteneingang
    kit.box(g, 1.72, 0.14, 0.34, 'limestoneTrim', { x: sideX, y: wallBaseY + 2.40, z: frontZ + 0.14 });
    const miniPed = new THREE.Shape();
    miniPed.moveTo(-0.80, 0);
    miniPed.lineTo(0.80, 0);
    miniPed.lineTo(0, 0.44);
    miniPed.closePath();
    const mpGeo = new THREE.ExtrudeGeometry(miniPed, { depth: 0.26, bevelEnabled: false });
    kit.place(g, mpGeo, 'limestoneTrim', { x: sideX, y: wallBaseY + 2.54, z: frontZ + 0.04, baseDark: 0.90 });

    // Kleines rundes Okulus-Fenster über der Seitentür
    const ocuY = wallBaseY + 3.78;
    const ocu = new THREE.TorusGeometry(0.40, 0.085, 6, 14);
    kit.place(g, ocu, 'limestoneTrim', { x: sideX, y: ocuY, z: frontZ + 0.11 });
    kit.place(g, new THREE.CircleGeometry(0.34, 12), 'glassDom', { x: sideX, y: ocuY, z: frontZ + 0.06, shadow: false });

    // Eckpilaster vorn am Turm-Unterbau
    kit.pilasterRow(g, {
      count: 2,
      span: towerBayW - 0.40,
      h: towerBayH - 0.24,
      y: wallBaseY,
      x: sideX,
      z: frontZ,
      width: 0.30,
      depth: 0.18,
    });

    // Zwei stolze flankierende Renaissance-Glockentürme vorn auf den Eck-Pavillons (Vorlage!)
    kit.renaissanceTurret(g, {
      size: 2.38,
      h: 2.95,
      x: sx * (naveW * 0.5 + towerBayW * 0.52),
      y: wallBaseY + towerBayH + 0.04,
      z: frontZ - 1.12,
      wallMat: 'ashlar',
      trimMat: 'limestoneTrim',
      roofMat: 'terracottaTile',
    });
  }

  // Großes detailliertes 12-speichiges Rosettenfenster frei zentriert über dem Portikus-Giebel
  kit.roseWindow(g, 1.22, 0, 8.18, frontZ + 0.08, 0, 6);

  // ── 6. Sauberer Vierungs-Übergang + hoher Tambour + schlanke patinierte Kuppel + Laterne ──
  // 4 schräge Terrakotta-Vierungs-Eckdächer füllen die 4 Winkel unter dem achteckigen Tambour
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      kit.hipEnd(g, {
        radius: 2.65,
        h: 1.56,
        y: eavesY + 0.45,
        x: sx * 2.60,
        z: crossZ + sz * 2.60,
        ry: Math.PI / 4,
        facets: 4,
        arc: Math.PI * 2,
        roofMat: 'terracottaTile',
        ridgeMat: 'limestoneTrim',
        uv: 1.80,
      });
    }
  }
  // Achteckiger Tambour-Unterbau sitzt sauber im Dachkreuz
  kit.cyl(g, 5.10, 5.24, 2.35, 8, 'ashlar', { y: eavesY + 0.25, z: crossZ, ry: Math.PI / 8, uv: 2.0, baseDark: 0.84, topDark: 0.96 });

  // Stattlicher achteckiger Tambour (gepaarte Säulen, verkröpftes Gebälk, hohe Bogenfenster, Attika & Fialen)
  const { topY: domeStartY } = kit.drum(g, {
    radius: 4.78,
    height: 3.70,
    y: ridgeY - 0.34,
    x: 0,
    z: crossZ,
    sides: 8,
    wallMat: 'ashlar',
    trimMat: 'limestoneTrim',
    glassMat: 'glassDom',
    pairedColumns: true,
    withAttic: true,
    withFinials: true,
  });

  // Hohe, schlanke überhöhte Renaissance-Kuppel mit 16 Rippen, Kupfer-Patina, 2 Ringen Lukarnen & Laterne + Goldkreuz
  kit.dome(g, {
    radius: 4.72,
    height: 6.45,
    y: domeStartY - 0.08,
    x: 0,
    z: crossZ,
    profile: 'ogival',
    ribs: 8,
    minorRibs: true,
    oculi: true,
    seg: 32,
    mat: 'copper',
    ribMat: 'copperRib',
    trimMat: 'limestoneTrim',
    glassMat: 'glassDom',
    finialMat: 'gold',
    lantern: true,
    cross: true,
  });

  return g;
}

/**
 * Eigenständiger Domplatz im freien Ring (`size` 14 m → `size + free` 22 m):
 * - konturfolgende erhöhte Steinplatten-Terrasse & umlaufendes Brüstungsmäuerchen mit Eckpfeilern (Vorlage!)
 * - breite monumentale 5-stufige Freitreppe vor dem Portal (zeigt zur Stadtmitte, +Z)
 * - einheitlicher gepflasterter Dom-Vorplatz & breiter Zugangsweg bis knapp an den 22-m-Rand
 * - 6 schlanke klassische Hof-Laternen (leuchten nachts warm), 8 Steinpoller und 2 symmetrisch auf dem
 *   einheitlichen Vorplatz integrierte Renaissance-Brunnen.
 * Alles bleibt strikt innerhalb von `maxRadius` (22 m euklidischer Abstand vom Mittelpunkt).
 */
function buildDomPlaza(kit: BauKit, ctx: BauPlazaContext): THREE.Group {
  const g = new THREE.Group();
  const s = ctx.buildingScale;
  const tH = DOM_TERRACE_H * s; // exakte Höhe der Dom-Terrasse passend zum Gebäude-Sockel
  const pH = 0.14; // Höhe des äußeren gepflasterten Vorplatzes über dem Rasen
  const crossZ = -3.30 * s;

  // 1. Konturfolgende erhöhte Dom-Terrasse (exakt wie in der Nano-Banana-Vorlage!)
  const frontEdgeZ = 15.60 * s;
  const frontHalfW = 8.15 * s;
  const transHalfW = 12.60 * s;
  const transFrontZ = 1.75 * s;
  const transBackZ = -8.35 * s;
  const rearEdgeZ = -15.50 * s;
  const rearHalfW = 5.10 * s;

  // Langhaus- & Vorplatz-Terrasse
  const frontSlabD = frontEdgeZ - (-0.60 * s);
  kit.plazaSlab(g, {
    w: frontHalfW * 2,
    d: frontSlabD,
    h: tH + 0.24,
    bevel: 0.45 * s,
    y: -0.24,
    z: (frontEdgeZ + -0.60 * s) * 0.5,
    uv: 2.8,
  });
  // Querhaus- & Seitenapsiden-Terrasse
  kit.plazaSlab(g, {
    w: transHalfW * 2,
    d: transFrontZ - transBackZ,
    h: tH + 0.24,
    bevel: 1.65 * s,
    y: -0.24,
    z: crossZ,
    uv: 2.8,
  });
  // Chor-Apsis-Terrasse hinten
  const rearSlabD = (-7.60 * s) - rearEdgeZ;
  kit.plazaSlab(g, {
    w: rearHalfW * 2,
    d: rearSlabD,
    h: tH + 0.24,
    bevel: 1.35 * s,
    y: -0.24,
    z: (rearEdgeZ + -7.60 * s) * 0.5,
    uv: 2.8,
  });

  // 2. Umlaufendes niedriges Brüstungsmäuerchen mit Deckplatten & Eckpfeilern (links & rechts der Freitreppe)
  const stairHalfW = 3.75 * s;
  const paraH = 0.56 * s;
  const paraTh = 0.34 * s;
  for (const sx of [-1, 1] as const) {
    const pts: Array<[number, number]> = [
      [sx * (stairHalfW + 0.18), frontEdgeZ - 0.16],
      [sx * (frontHalfW - 0.18), frontEdgeZ - 0.16],
      [sx * (frontHalfW - 0.18), transFrontZ - 0.16],
      [sx * (transHalfW - 1.55 * s), transFrontZ - 0.16],
      [sx * (transHalfW - 0.18), transFrontZ - 1.55 * s],
      [sx * (transHalfW - 0.18), transBackZ + 1.55 * s],
      [sx * (transHalfW - 1.55 * s), transBackZ + 0.16],
      [sx * (rearHalfW - 0.18), transBackZ + 0.16],
      [sx * (rearHalfW - 0.18), rearEdgeZ + 1.25 * s],
      [sx * (rearHalfW - 1.25 * s), rearEdgeZ + 0.18],
    ];
    kit.plazaParapet(g, pts, {
      y: tH,
      h: paraH,
      thickness: paraTh,
      piers: true,
      pierHeight: paraH + 0.14 * s,
      pierWidth: paraTh + 0.22 * s,
    });
  }
  // Hinteres Brüstungsstück hinter der Chor-Apsis
  kit.plazaParapet(
    g,
    [
      [-(rearHalfW - 1.25 * s), rearEdgeZ + 0.18],
      [rearHalfW - 1.25 * s, rearEdgeZ + 0.18],
    ],
    { y: tH, h: paraH, thickness: paraTh, piers: false },
  );

  // 3. Breite monumentale 5-stufige Freitreppe vorn zur Stadtmitte (+Z) mit Treppenwangen
  const stairDepth = 1.95;
  kit.grandStairs(g, {
    w: stairHalfW * 2,
    h: Math.max(0.28, tH - pH + 0.04),
    depth: stairDepth,
    count: 5,
    y: pH - 0.04,
    z: frontEdgeZ - 0.14,
    cheeks: true,
  });

  // 4. Einheitlicher, repräsentativer Dom-Vorplatz vor der Freitreppe (mit integrierten Brunnenflügeln, r ≤ 21,5 m < 22 m!)
  const stairFootZ = frontEdgeZ - 0.14 + stairDepth;
  const foreBackZ = frontEdgeZ - 1.05;
  const foreFrontZ = Math.min(ctx.maxRadius - 2.75, Math.max(stairFootZ + 1.85, 19.05));
  const foreW = 19.6; // mit Fase 2,6 m liegen alle Ecken bei r ≤ 20,7 m < 22 m!
  kit.plazaSlab(g, {
    w: foreW,
    d: foreFrontZ - foreBackZ,
    h: pH + 0.16,
    bevel: 2.55,
    y: -0.16,
    z: (foreFrontZ + foreBackZ) * 0.5,
    curb: true,
    uv: 2.7,
    shadow: false,
  });

  // Breiter gepflasterter Zugangsweg vorn am Domplatz (reicht bis z = 21,25 m → r_Ecke = 21,58 m < 22 m!)
  const pathEndZ = Math.min(ctx.maxRadius - 0.72, 21.25);
  const pathStartZ = foreFrontZ - 0.55;
  const pathW = 7.4;
  kit.plazaSlab(g, {
    w: pathW,
    d: Math.max(1.2, pathEndZ - pathStartZ),
    h: pH + 0.12,
    bevel: 0.22,
    y: -0.12,
    z: (pathEndZ + pathStartZ) * 0.5,
    curb: true,
    uv: 2.4,
    shadow: false,
  });

  // 5. Schlanke klassische Hof-Laternen (6 Stück, leuchten nachts warm), Steinpoller (8 Stück) & 2 Brunnen auf dem Vorplatz
  for (const sx of [-1, 1] as const) {
    // 2 Laternen oben auf den Treppen-Eingangspfeilern
    kit.plazaLantern(g, {
      x: sx * (stairHalfW + 0.28),
      y: tH + 0.34,
      z: frontEdgeZ + 0.16,
      h: 2.05,
      withPedestal: false,
    });
    // 2 Laternen am Übergang Vorplatz → Zugangsweg
    kit.plazaLantern(g, {
      x: sx * (pathW * 0.5 + 0.48),
      y: pH,
      z: foreFrontZ - 0.35,
      h: 2.45,
    });
    // 2 Laternen am Eingang des gepflasterten Zugangswegs
    kit.plazaLantern(g, {
      x: sx * (pathW * 0.5 + 0.42),
      y: pH,
      z: pathEndZ - 0.45,
      h: 2.45,
    });

    // Steinpoller entlang der Vorderkante des Vorplatzes & des Zugangswegs
    kit.plazaBollard(g, sx * (pathW * 0.5 + 0.42), pH, (foreFrontZ + pathEndZ) * 0.5);
    kit.plazaBollard(g, sx * (pathW * 0.5 + 1.85), pH, foreFrontZ - 0.35);
    kit.plazaBollard(g, sx * (foreW * 0.5 - 2.65), pH, foreFrontZ - 0.35);
    kit.plazaBollard(g, sx * (foreW * 0.5 - 0.48), pH, (foreBackZ + foreFrontZ) * 0.5);

    // 2 klassische achteckige Renaissance-Brunnen sauber auf den beiden Flügeln des einheitlichen Dom-Vorplatzes
    // Position: (±7.25, 16.45) → r = 17.98 m (komplett auf der Vorplatz-Platte, ohne abgetrennte Seiteninseln!)
    kit.plazaFountain(g, {
      x: sx * 7.25,
      y: pH,
      z: (foreBackZ + foreFrontZ) * 0.5 + 0.35,
      radius: 1.28,
    });
  }

  return g;
}

// ── 4. Rechenzentrum (Epoche 9, Zukunft) ─────────────────────────────────────
// Vorlage: realistisches High-Tech-Rechenzentrum im Anno-2205-Stil auf abgefastem dunklem
// Beton-Vorplatz mit Pollern, massive abgefaste Sichtbeton-Eckpfeiler, dunkle gebürstete
// Metall-Spangen mit Kühllamellen, 3+2 vertiefte Glas-Vorhangfassaden mit sichtbaren
// Serverschränken & dezenten Cyan-LEDs, auskragendes Vordach mit Cyan-Leuchtlinie,
// zurückgesetztes Technik-Obergeschoss mit Kühlrohr-Bündeln, Solar-Lamellenfeld,
// 4 runden Industrie-Dachlüftern, Kälteanlagen, Satellitenschüssel & Funkmast.

function buildRechenzentrum(kit: BauKit, _daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  const apronH = 0.22;
  const hallW = 6.9;
  const hallD = 5.4;
  const hallH = 3.05;

  // 1. Abgefaster dunkler Beton-Vorplatz mit Bordstein & Sicherheits-Pollern
  kit.chamferBox(g, 8.6, apronH, 7.2, 0.72, 'concreteDark', { y: 0, uv: 2.2, baseDark: 0.76 });
  // Eingangstreppe vorn (+Z)
  kit.steps(g, 2.6, apronH + 0.14, 0.62, 3, 'concrete', 0, 0, 2.75);

  // Sicherheits-Poller am Rand des Vorplatzes
  for (const bx of [-3.7, -2.5, 2.5, 3.7]) {
    kit.cyl(g, 0.055, 0.065, 0.42, 6, 'metalDark', { x: bx, y: apronH, z: 3.25 });
  }
  for (const bz of [-2.4, -0.8, 0.8, 2.2]) {
    for (const sx of [-4.02, 4.02]) {
      kit.cyl(g, 0.055, 0.065, 0.42, 6, 'metalDark', { x: sx, y: apronH, z: bz });
    }
  }

  // 2. Haupt-Serverhalle (zurückgesetzter Betonkern, damit die Glas-Vorhangfassaden frei davor liegen!)
  kit.box(g, hallW - 0.72, hallH, hallD - 0.72, 'concreteDark', { y: apronH, uv: 2.0, baseDark: 0.75, topDark: 0.90 });
  // Dunkle Dachfläche + umlaufende Beton-Attika (sauber gestuft ohne Z-Fighting)
  kit.box(g, hallW + 0.12, 0.32, hallD + 0.12, 'concrete', { y: apronH + hallH - 0.16, uv: 2.2, baseDark: 0.86 });
  kit.box(g, hallW - 0.42, 0.08, hallD - 0.42, 'concreteDark', { y: apronH + hallH + 0.17, uv: 2.0 });

  // 4 wuchtige abgefaste Sichtbeton-Eckpfeiler (Signatur-Silhouette aus der Vorlage!)
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      kit.chamferBox(g, 1.24, hallH + 0.24, 1.18, 0.24, 'concrete', {
        x: sx * (hallW * 0.5 - 0.32),
        y: apronH,
        z: sz * (hallD * 0.5 - 0.30),
        uv: 1.8,
        baseDark: 0.78,
        topDark: 0.98,
      });
    }
  }

  // 4 dunkle gebürstete Metall-Spangen mit Kühllamellen, die an den Wänden hoch und übers Dach laufen
  for (const sx of [-1, 1] as const) {
    // Vorn & hinten links/rechts der Mitte
    for (const sz of [-1, 1] as const) {
      const px = sx * (hallW * 0.5 - 1.18);
      const pz = sz * (hallD * 0.5 - 0.04);
      kit.chamferBox(g, 0.74, hallH + 0.32, 0.42, 0.08, 'metalDark', { x: px, y: apronH, z: pz, uv: 1.4, baseDark: 0.78 });
      // Dach-Übergriff der Metallspange
      kit.box(g, 0.74, 0.26, 0.92, 'metalDark', { x: px, y: apronH + hallH + 0.06, z: sz * (hallD * 0.5 - 0.42), uv: 1.4 });
      kit.louverPanel(g, 0.44, hallH * 0.72, 12, px, apronH + 0.36, sz * (hallD * 0.5 + 0.18), sz < 0 ? Math.PI : 0);
    }
    // Seitliche Mittelspange (±X)
    const mx = sx * (hallW * 0.5 - 0.04);
    kit.chamferBox(g, 0.42, hallH + 0.32, 0.82, 0.08, 'metalDark', { x: mx, y: apronH, z: 0, uv: 1.4 });
    kit.box(g, 0.92, 0.26, 0.82, 'metalDark', { x: sx * (hallW * 0.5 - 0.42), y: apronH + hallH + 0.06, z: 0, uv: 1.4 });
    kit.louverPanel(g, 0.48, hallH * 0.72, 12, sx * (hallW * 0.5 + 0.18), apronH + 0.36, 0, sx > 0 ? Math.PI / 2 : -Math.PI / 2);
  }

  // 3. Glas-Vorhangfassaden mit Serverschränken + Cyan-LEDs (sauber vor dem Betonkern, hinter den Eckpfeilern!)
  const frontZ = hallD * 0.5 - 0.28;
  // Vorn: Mitte (breit) + links & rechts
  kit.curtainWallBay(g, { w: 2.05, h: hallH - 0.34, x: 0, y: apronH + 0.06, z: frontZ, cols: 4, rows: 3 });
  for (const sx of [-1, 1] as const) {
    kit.curtainWallBay(g, { w: 1.08, h: hallH - 0.34, x: sx * 1.62, y: apronH + 0.06, z: frontZ, cols: 2, rows: 3 });
    // Hinten
    kit.curtainWallBay(g, { w: 1.08, h: hallH - 0.34, x: sx * 1.62, y: apronH + 0.06, z: -frontZ, ry: Math.PI, cols: 2, rows: 3 });
    // Seiten (±X): je 2 Felder
    for (const sz of [-1.22, 1.22]) {
      kit.curtainWallBay(g, {
        w: 1.38,
        h: hallH - 0.34,
        x: sx * (hallW * 0.5 - 0.28),
        y: apronH + 0.06,
        z: sz,
        ry: sx > 0 ? Math.PI / 2 : -Math.PI / 2,
        cols: 3,
        rows: 3,
      });
    }
  }
  kit.curtainWallBay(g, { w: 2.05, h: hallH - 0.34, x: 0, y: apronH + 0.06, z: -frontZ, ry: Math.PI, cols: 4, rows: 3 });

  // Auskragendes Eingangs-Vordach mit gebürstetem Rahmen, getönter Glas-Oberfläche & dezenter Cyan-LED-Leiste
  const canY = apronH + 1.18;
  kit.box(g, 2.38, 0.11, 0.96, 'metalDark', { y: canY, z: frontZ + 0.48, uv: 1.2 });
  kit.box(g, 2.18, 0.03, 0.78, 'metalLight', { y: canY + 0.11, z: frontZ + 0.48, shadow: false, baseDark: 0.62 });
  kit.box(g, 2.40, 0.042, 0.04, 'cyanLed', { y: canY + 0.03, z: frontZ + 0.97, shadow: false });
  kit.box(g, 0.04, 0.042, 0.96, 'cyanLed', { x: -1.19, y: canY + 0.03, z: frontZ + 0.49, shadow: false });
  kit.box(g, 0.04, 0.042, 0.96, 'cyanLed', { x: 1.19, y: canY + 0.03, z: frontZ + 0.49, shadow: false });

  // 4. Zurückgesetztes Technik-Obergeschoss (Penthouse) – sauber gestufte Dachfläche ohne Z-Fighting!
  const pentY = apronH + hallH + 0.24;
  const pentW = 4.95;
  const pentD = 3.25;
  const pentH = 1.62;
  const pentZ = -0.58;

  kit.box(g, pentW, pentH, pentD, 'concrete', { y: pentY, z: pentZ, uv: 2.0, baseDark: 0.82, topDark: 0.96 });
  // Dunkles Technik-Band + schmales Lichtband an der Penthouse-Front
  kit.box(g, pentW + 0.06, 0.62, 0.10, 'metalDark', { y: pentY + pentH - 0.72, z: pentZ + pentD * 0.5 + 0.02, uv: 1.4 });
  kit.box(g, pentW * 0.68, 0.18, 0.06, 'serverGlass', { x: 0.35, y: pentY + pentH - 0.50, z: pentZ + pentD * 0.5 + 0.06, shadow: false });
  kit.louverPanel(g, 0.52, pentH - 0.25, 9, -1.55, pentY + 0.12, pentZ + pentD * 0.5 + 0.05);
  // Umlaufende Attika-Brüstung + klar abgehobene dunkle Dachfläche (kein Z-Fighting!)
  for (const sz of [-1, 1] as const) {
    kit.box(g, pentW + 0.18, 0.22, 0.16, 'concrete', { y: pentY + pentH - 0.02, z: pentZ + sz * (pentD * 0.5 + 0.01), uv: 2.0 });
  }
  for (const sx of [-1, 1] as const) {
    kit.box(g, 0.16, 0.22, pentD + 0.18, 'concrete', { x: sx * (pentW * 0.5 + 0.01), y: pentY + pentH - 0.02, z: pentZ, uv: 2.0 });
  }
  kit.box(g, pentW - 0.16, 0.08, pentD - 0.16, 'concreteDark', { y: pentY + pentH + 0.02, z: pentZ, uv: 2.0 });

  // Geschwungene gebürstete Edelstahl-Kühlrohre vom Penthouse aufs Unterdach (wie in der Vorlage!)
  kit.coolantPipe(g, [
    [-0.15, pentY + 0.95, pentZ + pentD * 0.5],
    [-0.15, pentY + 0.95, pentZ + pentD * 0.5 + 0.35],
    [-0.15, pentY + 0.22, pentZ + pentD * 0.5 + 0.55],
    [-1.45, pentY + 0.22, pentZ + pentD * 0.5 + 0.55],
    [-1.45, pentY + 0.08, pentZ + pentD * 0.5 + 0.85],
  ], 0.075);
  kit.coolantPipe(g, [
    [0.10, pentY + 0.95, pentZ + pentD * 0.5],
    [0.10, pentY + 0.95, pentZ + pentD * 0.5 + 0.48],
    [0.10, pentY + 0.22, pentZ + pentD * 0.5 + 0.72],
    [-1.25, pentY + 0.22, pentZ + pentD * 0.5 + 0.72],
    [-1.25, pentY + 0.08, pentZ + pentD * 0.5 + 1.02],
  ], 0.075);
  // Über-Dach-Kühlrohr an der linken und rechten Penthouse-Flanke
  kit.coolantPipe(g, [
    [-pentW * 0.5 + 0.35, pentY + pentH + 0.14, pentZ + 0.55],
    [-pentW * 0.5 - 0.15, pentY + pentH + 0.14, pentZ + 0.55],
    [-pentW * 0.5 - 0.15, pentY + 0.20, pentZ + 0.55],
    [-pentW * 0.5 - 0.45, pentY + 0.20, pentZ + 0.55],
  ], 0.08);
  kit.coolantPipe(g, [
    [pentW * 0.5 - 0.35, pentY + pentH + 0.14, pentZ + 0.75],
    [pentW * 0.5 + 0.15, pentY + pentH + 0.14, pentZ + 0.75],
    [pentW * 0.5 + 0.15, pentY + 0.20, pentZ + 0.75],
    [pentW * 0.5 + 0.15, pentY + 0.20, pentZ + 1.65],
  ], 0.08);

  // 5. Unterdach-Kälteaggregate & Seiten-Technik
  // 3-Lüfter-Kältemodul vorn rechts auf dem Unterdach
  const chX = 1.65;
  const chZ = 1.62;
  kit.box(g, 1.55, 0.74, 0.84, 'metalLight', { x: chX, y: pentY, z: chZ, uv: 1.2, baseDark: 0.80 });
  kit.louverPanel(g, 1.38, 0.54, 6, chX, pentY + 0.10, chZ + 0.42);
  for (const fx of [-0.46, 0, 0.46]) {
    kit.cyl(g, 0.18, 0.18, 0.08, 12, 'iron', { x: chX + fx, y: pentY + 0.74, z: chZ });
  }
  // Zwei Split-Klima-Kästen links am Penthouse
  for (const kz of [-0.15, 0.45]) {
    kit.box(g, 0.46, 0.56, 0.44, 'metalLight', { x: -pentW * 0.5 - 0.28, y: pentY, z: kz, uv: 1.0 });
    kit.cyl(g, 0.16, 0.16, 0.04, 10, 'iron', { x: -pentW * 0.5 - 0.51, y: pentY + 0.28, z: kz, rz: Math.PI / 2 });
  }
  // Boden-Trafokasten + Schaltkästen seitlich auf dem Beton-Vorplatz
  kit.box(g, 0.65, 0.78, 0.52, 'metalLight', { x: -hallW * 0.5 - 0.34, y: apronH, z: 1.78, uv: 1.0 });
  kit.box(g, 0.58, 0.62, 0.56, 'metalDark', { x: -hallW * 0.5 + 0.35, y: apronH, z: 2.86, uv: 1.0 });
  for (const ix of [-0.16, 0, 0.16]) {
    kit.cyl(g, 0.03, 0.035, 0.18, 6, 'metalLight', { x: -hallW * 0.5 + 0.35 + ix, y: apronH + 0.62, z: 2.86 });
  }
  kit.box(g, 0.55, 0.68, 0.46, 'metalLight', { x: hallW * 0.5 + 0.30, y: apronH, z: 1.65, uv: 1.0 });

  // 6. Oberdach-Ausstattung (Penthouse-Dach): Solarfeld + 4 große runde Dachlüfter + Satellit & Funkmast
  const topY = pentY + pentH + 0.12;
  // 3×4 Photovoltaik-Solarfeld (links)
  kit.solarArray(g, 4, 3, 0.46, 0.58, -1.05, topY, pentZ + 0.15);

  // 2×2 Bank aus 4 großen runden Industrie-Dachlüftern (rechts)
  for (const fx of [0.68, 1.72]) {
    for (const fz of [pentZ - 0.58, pentZ + 0.48]) {
      kit.hvacFanUnit(g, 0.88, 0.44, fx, topY, fz);
    }
  }
  // 3 kleine Abluft-Aggregate hinten links
  for (let i = 0; i < 3; i++) {
    kit.box(g, 0.44, 0.42, 0.42, 'metalLight', { x: -1.95 + i * 0.54, y: topY, z: pentZ - 1.22, uv: 1.0 });
  }
  // Satellitenschüssel & Kommunikationsmast hinten rechts
  kit.satDish(g, 0.42, 1.15, topY, pentZ - 1.35, 0.35);
  const mastX = 1.98;
  const mastZ = pentZ - 1.32;
  kit.cyl(g, 0.045, 0.095, 1.95, 6, 'metalDark', { x: mastX, y: topY, z: mastZ });
  for (const my of [0.75, 1.28]) {
    kit.box(g, 0.18, 0.42, 0.10, 'metalLight', { x: mastX + 0.12, y: topY + my, z: mastZ });
  }
  // Dezent pulsierende Status-Leuchte an der Mastspitze (nachts sichtbar)
  const beaconMat = kit.mats.cyanLed.clone();
  beaconMat.vertexColors = false;
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), beaconMat);
  beacon.position.set(mastX, topY + 2.0, mastZ);
  beacon.castShadow = false;
  live(beacon);
  g.add(beacon);
  anims.push((t) => {
    const pulse = 0.55 + 0.45 * Math.sin(t * 2.4);
    (beacon.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.45 + pulse * 1.8;
  });

  return g;
}

// ── 5. Hauptgebäude `k_hall` (Epoche 1–6, Platz 12 m; Stufe 1–4 nutzen ~9 m, ab Stufe 5 die volle Fläche) ─────
// Ausrichtung: +Z = Süden (Hauptstraße 180°), -Z = Norden (0°), +X = Osten (90°), -X = Westen (270°).
// Direkt in echten Weltmetern gebaut (`fixedScale: true`, `flipFront: false`): jede Stufe wächst sichtbar
// in Größe, Höhe und Pracht, und die vorige Stufe bleibt als architektonischer Kern erkennbar erhalten.

/** Hilfsfunktion: 8 Eckpunkte eines regulären Achtecks mit flachen Seiten an N/S/O/W (Apothem = `apothem`). */
function flatOctagonCorners(apothem: number): Array<[number, number]> {
  const s = apothem * Math.tan(Math.PI / 8); // halbe Kantenlänge
  // Uhrzeigersinn beginnend rechts der Südkante (+Z)
  return [
    [s, apothem],     // 0: S-O-Ecke
    [apothem, s],     // 1: O-S-Ecke
    [apothem, -s],    // 2: O-N-Ecke
    [s, -apothem],    // 3: N-O-Ecke
    [-s, -apothem],   // 4: N-W-Ecke
    [-apothem, -s],   // 5: W-N-Ecke
    [-apothem, s],    // 6: W-S-Ecke
    [-s, apothem],    // 7: S-W-Ecke
  ];
}

/** Zeichnet eine achteckige Umfriedung (Zaun / Palisade / Wehrgang) mit 4 Tor-Lücken in S/O/N/W. */
function buildOctagonEnclosure(
  apothem: number,
  mainGap: number,
  sideGap: number,
  drawSegment: (x1: number, z1: number, x2: number, z2: number, edgeIdx: number) => void,
) {
  const pts = flatOctagonCorners(apothem);
  // Kante 7→0 = Süd (+Z, Haupttor), Kante 1→2 = Ost (+X), Kante 3→4 = Nord (-Z), Kante 5→6 = West (-X)
  for (let i = 0; i < 8; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[(i + 1) % 8];
    const isMain = i === 7;
    const isSide = i === 1 || i === 3 || i === 5;
    if (isMain || isSide) {
      const gap = isMain ? mainGap : sideGap;
      const len = Math.hypot(x2 - x1, z2 - z1);
      const frac = Math.max(0.06, (len - gap) * 0.5 / len);
      const mx1 = x1 + (x2 - x1) * frac;
      const mz1 = z1 + (z2 - z1) * frac;
      const mx2 = x2 - (x2 - x1) * frac;
      const mz2 = z2 - (z2 - z1) * frac;
      if (len - gap > 0.35) {
        drawSegment(x1, z1, mx1, mz1, i);
        drawSegment(mx2, mz2, x2, z2, i);
      }
    } else {
      drawSegment(x1, z1, x2, z2, i);
    }
  }
}

/** Stufe 1 (Urzeit): Häuptlingshütte / Langhaus aus Stämmen mit Fellvorhang, Feuerstelle & Totempfählen. */
function buildHalleStage1(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  // 1. Kern-Langhaus aus rauen Baumstämmen, Rinden-/Schindel- & Fell-Dach, Fellvorhang-Portal (+Z) + Nebeneingänge
  kit.longhouse(g, {
    w: 5.65,
    d: 3.70,
    wallH: 1.80,
    roofH: 2.30,
    z: -1.15,
    plinthH: 0.38,
    plinthMat: 'fieldstone',
    wallMat: 'bark',
    postMat: 'bark',
    roofMat: 'shakes',
    thatchEdge: false,
    furPatches: true,
    windBattens: 4,
    sideDoors: true,
    porch: {
      w: 2.20,
      d: 1.10,
      h: 1.72,
      furCurtain: true,
      antlers: true,
    },
  });

  // 2. Steinring-Feuerstelle direkt vor dem Eingang + flackerndes Lagerfeuer + 2 Stamm-Bänke
  kit.firePit(g, { x: 0, z: 2.65, radius: 0.90 });
  addFlickeringFire(g, daylight, anims, { x: 0, y: 0.14, z: 2.65, radius: 0.44, height: 0.96, seed: 1, light: true, halo: true });
  for (const sx of [-1, 1] as const) {
    kit.box(g, 1.35, 0.34, 0.36, 'timber', { x: sx * 1.72, y: 0, z: 2.65, ry: sx * 0.28, uv: 0.9, baseDark: 0.72 });
  }

  // 3. Zwei geschnitzte Totempfähle mit Flügeln links & rechts der Feuerstelle
  kit.totemPole(g, { x: -3.25, z: 2.25, h: 2.45, ry: 0.32, wings: true });
  kit.totemPole(g, { x: 3.25, z: 2.25, h: 2.45, ry: -0.32, wings: true });

  // 4. Stammes-Bannermast links mit wehendem rotem Fell-/Stoffbanner + Fell-Spannrahmen
  kit.bannerPole(g, { x: -3.55, z: 0.45, h: 3.45, crossbarW: 1.02, mat: 'bark', finialMat: 'woodCut' });
  addWavingBanner(g, kit, anims, {
    x: -3.55,
    y: 3.30,
    z: 0.47,
    ry: 0.18,
    w: 0.76,
    h: 1.48,
    mode: 'hanging',
    color: 0x8e3428,
    goldTrim: false,
    seed: 1,
  });
  // Fell-Spannrahmen neben dem Eingang
  for (const fx of [-2.42, -1.62]) kit.cyl(g, 0.045, 0.055, 1.28, 6, 'bark', { x: fx, z: 1.25 });
  kit.box(g, 0.92, 0.06, 0.06, 'bark', { x: -2.02, y: 1.12, z: 1.25 });
  kit.box(g, 0.72, 0.78, 0.05, 'fur', { x: -2.02, y: 0.28, z: 1.26, uv: 0.8 });

  // 5. Urzeit-Requisiten: Brennholzstapel, Hackklotz, Körbe & Tonkrüge
  kit.firewoodStack(g, 1.35, 0.72, 0.76, 2.25, 0, 1.25, -0.18, 3);
  kit.choppingBlock(g, 2.65, 3.05, -0.4);
  kit.basket(g, 0.30, 0.48, 3.22, 0.88);
  kit.basket(g, 0.28, 0.44, 3.38, -0.75);
  kit.cyl(g, 0.14, 0.20, 0.38, 9, 'terracotta', { x: -1.52, y: 0, z: 1.45, uv: 0.6, baseDark: 0.76 });

  return g;
}

/** Stufe 2 (Jungsteinzeit): größeres Flechtwerk-/Lehm-Langhaus mit Strohdach, Vorratsgruben & eingezäuntem Hof. */
function buildHalleStage2(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  // 1. Größeres Langhaus aus Lehmputz/Flechtwerk & dickem Strohdach über dem Kern der Stufe 1
  kit.longhouse(g, {
    w: 6.4,
    d: 4.1,
    wallH: 2.05,
    roofH: 2.55,
    z: -1.35,
    plinthH: 0.48,
    plinthMat: 'fieldstone',
    wallMat: 'clay',
    postMat: 'bark',
    roofMat: 'thatch',
    gableFillMat: 'clay',
    thatchEdge: true,
    windBattens: 5,
    sideDoors: true,
    windows: true,
    porch: {
      w: 2.35,
      d: 1.18,
      h: 1.92,
      furCurtain: true,
      antlers: true,
    },
  });

  // 2. Bewahrte Feuerstelle + Bänke + Totempfähle + höheres Stammesbanner aus Stufe 1
  kit.firePit(g, { x: 0, z: 2.65, radius: 0.94 });
  addFlickeringFire(g, daylight, anims, { x: 0, y: 0.14, z: 2.65, radius: 0.46, height: 1.02, seed: 2, light: true, halo: true });
  for (const sx of [-1, 1] as const) {
    kit.box(g, 1.45, 0.34, 0.38, 'timber', { x: sx * 1.82, y: 0, z: 2.65, ry: sx * 0.25, uv: 0.9, baseDark: 0.72 });
  }
  kit.totemPole(g, { x: -3.72, z: 2.45, h: 2.58, ry: 0.28, wings: true });
  kit.totemPole(g, { x: 3.72, z: 2.45, h: 2.58, ry: -0.28, wings: true });

  kit.bannerPole(g, { x: -4.15, z: 0.55, h: 3.95, crossbarW: 1.12, mat: 'timberDark', finialMat: 'woodCut' });
  addWavingBanner(g, kit, anims, {
    x: -4.15,
    y: 3.78,
    z: 0.57,
    ry: 0.15,
    w: 0.82,
    h: 1.62,
    mode: 'hanging',
    color: 0xa62a20,
    goldTrim: false,
    seed: 2,
  });

  // 3. Drei Vorratsgruben mit Steinrand, geflochtenen Deckeln & Tonkrügen rechts im Hof
  kit.storagePit(g, { x: 3.92, z: 1.25, radius: 0.58, covered: true, jars: true });
  kit.storagePit(g, { x: 4.65, z: 0.18, radius: 0.54, covered: false });
  kit.storagePit(g, { x: 4.48, z: -0.98, radius: 0.56, covered: true });
  kit.firewoodStack(g, 1.40, 0.76, 0.78, 2.55, 0, 1.25, -0.15, 4);
  kit.basket(g, 0.32, 0.50, 3.32, 0.72);
  kit.crate(g, 0.68, -3.15, 1.05, 0.22);

  // 4. Eingezäunter achteckiger Hof (Flechtwerk-Zaun mit Haupttor Süd + 3 Nebentoren N/O/W)
  const apothem = 6.08; // Ecken bei r = 6,58 m < 9 m
  buildOctagonEnclosure(apothem, 2.55, 1.65, (x1, z1, x2, z2) => {
    kit.wickerFence(g, x1, z1, x2, z2, { h: 0.94 });
  });
  // Haupttor-Rahmen im Süden (+Z)
  for (const sx of [-1, 1] as const) {
    kit.cyl(g, 0.13, 0.15, 2.15, 7, 'bark', { x: sx * 1.28, y: 0, z: apothem, baseDark: 0.68 });
  }
  kit.log(g, 0.125, 3.15, { y: 2.08, z: apothem, rz: Math.PI / 2, seg: 7 });
  // 3 schlichtere Tor-Pfosten an Ost, West & Nord
  for (const [gx, gz, ry] of [
    [apothem, 0, Math.PI / 2],
    [-apothem, 0, -Math.PI / 2],
    [0, -apothem, Math.PI],
  ] as const) {
    const sg = new THREE.Group();
    sg.position.set(gx, 0, gz);
    sg.rotation.y = ry;
    g.add(sg);
    for (const sx of [-1, 1] as const) {
      kit.cyl(sg, 0.10, 0.115, 1.55, 6, 'bark', { x: sx * 0.84, y: 0, baseDark: 0.70 });
    }
    kit.log(sg, 0.085, 2.05, { y: 1.48, rz: Math.PI / 2, seg: 6 });
  }

  return g;
}

/** Stufe 3 (Bronzezeit): Herrenhaus auf Steinsockel mit Holzsäulen-Vorhalle & Bronzebeschlägen, Palisade mit Torhaus. */
function buildHalleStage3(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  // 1. Herrenhaus auf massivem behauenem Steinsockel (Stufe-2-Langhauskern hochgesetzt & veredelt, sauber nach hinten gesetzt für freien Hof)
  const hz = -1.65;
  kit.longhouse(g, {
    w: 7.2,
    d: 4.5,
    wallH: 2.48,
    roofH: 2.85,
    z: hz,
    plinthH: 0.88,
    plinthMat: 'fieldstone',
    wallMat: 'clay',
    postMat: 'timberDark',
    roofMat: 'shakes',
    gableFillMat: 'clay',
    windBattens: 0,
    bronzeFinials: true,
    sideDoors: true,
    windows: true,
    porch: {
      w: 3.35,
      d: 1.55,
      h: 2.38,
      columns: 4,
      doorMat: 'timberDark',
      bronzeStuds: true,
    },
  });

  // Breite Steintreppen bündig zum Haupt- und den Nebeneingängen (Feldstein passend zum Sockel & der Vorlage)
  kit.steps(g, 3.45, 0.88, 1.15, 4, 'fieldstone', 0, 0, hz + 2.25 + 1.55);
  for (const sx of [-1, 1] as const) {
    kit.steps(g, 1.45, 0.88, 0.78, 3, 'fieldstone', sx * 3.62, 0, hz, sx > 0 ? Math.PI / 2 : -Math.PI / 2);
  }
  kit.steps(g, 1.45, 0.88, 0.78, 3, 'fieldstone', 0, 0, hz - 2.27, Math.PI);

  // 2. Aufgewerteter Feueraltar im freien Hof + 2 bronzene Feuerschalen (alle 3 Feuer in 1 InstancedMesh!) + 2 Wappenbanner
  kit.firePit(g, { x: 0, z: 4.25, radius: 0.90, raised: true });
  for (const sx of [-1, 1] as const) {
    kit.brazier(g, { x: sx * 1.72, z: 4.18, scale: 0.92, style: 'pedestal', ember: false });
    kit.bannerPole(g, { x: sx * 4.15, z: 1.45, h: 4.25, crossbarW: 1.15, mat: 'timberDark', finialMat: 'bronze' });
  }
  addFlickeringFires(g, daylight, anims, [
    { x: 0, y: 0.30, z: 4.25, radius: 0.44, height: 0.96, seed: 3, light: true, halo: true },
    { x: -1.72, y: 0.68, z: 4.18, radius: 0.24, height: 0.56, seed: 25 },
    { x: 1.72, y: 0.68, z: 4.18, radius: 0.24, height: 0.56, seed: 35 },
  ]);
  addWavingBanners(g, kit, anims, [-1, 1].map((sx) => ({
    x: sx * 4.15,
    y: 4.08,
    z: 1.48,
    ry: -sx * 0.14,
    w: 0.86,
    h: 1.75,
    mode: 'hanging' as const,
    goldTrim: true,
    seed: 10 + sx,
  })));
  // Hof-Requisiten (Brennholz, Kisten, Krüge)
  kit.firewoodStack(g, 1.50, 0.76, 0.80, 2.75, 0, 1.25, -0.06, 6);
  kit.crate(g, 0.68, 3.65, 0.35, 0.18);
  kit.cyl(g, 0.16, 0.24, 0.44, 9, 'terracotta', { x: -3.45, y: 0, z: 1.10, uv: 0.6 });
  kit.cyl(g, 0.14, 0.20, 0.38, 9, 'terracotta', { x: -3.05, y: 0, z: 1.32, uv: 0.6 });

  // 3. Achteckige Holz-Palisade mit INNEREM Laufgang (`innerSign: 1` zeigt bei Uhrzeigersinn stets ins Innere!) + Torhaus Süd
  const apothem = 6.95; // Ecken bei r = 7,52 m; Torhaus-Ecke bei r = 7,88 m < 9 m
  buildOctagonEnclosure(apothem, 3.05, 1.85, (x1, z1, x2, z2) => {
    kit.palisadeSegment(g, x1, z1, x2, z2, { h: 1.90, walkway: true, innerSign: 1 });
  });
  kit.palisadeGatehouse(g, { x: 0, z: apothem + 0.05, w: 3.25, d: 1.52, h: 2.12 });

  // 3 Nebentore an Ost, West & Nord (Holzrahmen + halb geöffnete Torflügel)
  for (const [gx, gz, ry] of [
    [apothem, 0, Math.PI / 2],
    [-apothem, 0, -Math.PI / 2],
    [0, -apothem, Math.PI],
  ] as const) {
    const sg = new THREE.Group();
    sg.position.set(gx, 0, gz);
    sg.rotation.y = ry;
    g.add(sg);
    for (const sx of [-1, 1] as const) {
      kit.box(sg, 0.26, 2.35, 0.26, 'timberDark', { x: sx * 0.96, y: 0, uv: 1.0 });
    }
    kit.box(sg, 2.35, 0.24, 0.28, 'timberDark', { y: 2.25, uv: 1.0 });
    kit.box(sg, 0.84, 1.88, 0.10, 'timber', { x: -0.52, y: 0.06, z: -0.32, ry: 0.75, uv: 0.9 });
  }

  return g;
}

/** Stufe 4 (Eisenzeit / Antike): klassische Steinhalle mit Säulenportikus, Giebel, Ziegeldach, Statuen, Feuerschalen & Vorplatz. */
function buildHalleStage4(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  // 1. Gepflasterter achteckiger Vorplatz mit Bordstein & 4 Zufahrts-Schwellen (r_max ≈ 8,48 m < 9 m, wächst klar von Stufe 3 → 4 → 5 → 6!)
  const plazaH = 0.24;
  kit.plazaSlab(g, { w: 15.0, d: 15.0, h: plazaH + 0.14, bevel: 4.38, y: -0.14, curb: true, uv: 2.5 });
  // 4 kurze gepflasterte Straßenanschlüsse zu den 4 Toren
  for (const [ax, az, aw, ad] of [
    [0, 7.82, 3.2, 1.20],
    [0, -7.82, 2.2, 1.20],
    [7.82, 0, 1.20, 2.2],
    [-7.82, 0, 1.20, 2.2],
  ] as const) {
    kit.plazaSlab(g, { w: aw, d: ad, h: plazaH + 0.08, bevel: 0.12, y: -0.08, x: ax, z: az, curb: true, uv: 2.2 });
  }

  // 2. Klassische Quaderstein-Halle auf hohem Stufenpodium (Kern der Stufe 3 in monumentaler Antike)
  const hx = 0;
  const hz = -1.55;
  const hw = 8.2;
  const hd = 5.1;
  const podH = 1.08;
  const wallH = 3.55;
  const roofH = 2.25;
  const wallBaseY = plazaH + podH;

  kit.box(g, hw + 0.72, podH, hd + 0.72, 'limestoneTrim', { x: hx, y: plazaH, z: hz, uv: 1.9, baseDark: 0.74 });
  kit.box(g, hw, wallH, hd, 'ashlar', { x: hx, y: wallBaseY, z: hz, uv: 2.0, baseDark: 0.85, topDark: 0.99 });
  kit.cornice(g, { w: hw, d: hd, h: 0.34, overhang: 0.24, y: wallBaseY + wallH - 0.24, x: hx, z: hz, stepped: true, uv: 2.0 });

  // Klassische Pilaster an allen 4 Fassaden + vergitterte/gerahmte Fenster (leuchten nachts warm!)
  for (const sx of [-1, 1] as const) {
    const outX = hx + sx * (hw * 0.5);
    const ryOut = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    kit.pilasterRow(g, { count: 4, span: hd - 0.55, h: wallH - 0.24, y: wallBaseY, x: outX, z: hz, ry: ryOut, width: 0.30, depth: 0.18 });
    // Nebeneingänge Ost & West mit Dreiecksgiebel & Treppe
    kit.archedDoor(g, { w: 1.24, h: 2.38, x: outX, y: wallBaseY, z: hz, ry: ryOut, surroundMat: 'limestoneTrim', doorMat: 'timberDark', coffered: true });
    kit.steps(g, 1.85, podH, 0.96, 4, 'limestoneTrim', hx + sx * (hw * 0.5 + 0.84), plazaH, hz, ryOut);
    // Seitenfenster vorn/hinten neben dem Portikus
    kit.deepArchedWindow(g, { w: 0.84, h: 1.48, x: sx * 3.35, y: wallBaseY + 1.05, z: hz + hd * 0.5, depth: 0.20, glassMat: 'glassWarm', mullionMat: 'limestoneTrim', mullionTint: 0x26292e, mullionShadow: true });
    kit.deepArchedWindow(g, { w: 0.84, h: 1.48, x: sx * 2.55, y: wallBaseY + 1.05, z: hz - hd * 0.5, ry: Math.PI, depth: 0.20, glassMat: 'glassWarm', mullionMat: 'limestoneTrim', mullionTint: 0x26292e, mullionShadow: true });
  }
  // Nord-Nebeneingang (-Z)
  kit.pilasterRow(g, { count: 5, span: hw - 0.55, h: wallH - 0.24, y: wallBaseY, x: hx, z: hz - hd * 0.5, ry: Math.PI, width: 0.30, depth: 0.18 });
  kit.archedDoor(g, { w: 1.32, h: 2.42, x: hx, y: wallBaseY, z: hz - hd * 0.5, ry: Math.PI, surroundMat: 'limestoneTrim', doorMat: 'timberDark', coffered: true });
  kit.steps(g, 1.95, podH, 0.96, 4, 'limestoneTrim', hx, plazaH, hz - hd * 0.5 - 0.84, Math.PI);

  // Terrakotta-Ziegeldach (First entlang X) mit steinernen First-Akroterien
  kit.gableRoof(g, {
    w: hd,
    d: hw,
    h: roofH,
    y: wallBaseY + wallH + 0.04,
    x: hx,
    z: hz,
    ry: Math.PI / 2,
    roofMat: 'terracottaTile',
    trimMat: 'limestoneTrim',
    ridgeMat: 'limestoneTrim',
    gableFillMat: 'ashlar',
    overhangX: 0.38,
    overhangZ: 0.36,
    thickness: 0.20,
    rafters: 0,
    uv: 1.65,
  });
  // Antike First-Akroterien entlang Hauptdach-First (Vorlage!)
  for (const sx of [-1, 1] as const) {
    kit.cyl(g, 0.11, 0.22, 0.56, 8, 'limestoneTrim', { x: sx * (hw * 0.5 + 0.18), y: wallBaseY + wallH + roofH + 0.04, z: hz });
  }
  for (let i = -4; i <= 4; i++) {
    kit.box(g, 0.16, 0.24, 0.12, 'limestoneTrim', { x: i * (hw * 0.10), y: wallBaseY + wallH + roofH + 0.06, z: hz });
  }

  // 3. Monumentaler 6-Säulen-Portikus mit Relief-Dreiecksgiebel & bronzebeschlagenem Portal (+Z)
  const portZ = hz + hd * 0.5;
  kit.portico(g, {
    w: 5.95,
    d: 2.35,
    colH: 3.15,
    pedH: 1.28,
    y: plazaH + podH - 0.26,
    z: portZ,
    columns: 6,
    paired: false,
    mat: 'limestoneTrim',
    wallMat: 'ashlar',
    roofMat: 'terracottaTile',
    uv: 1.9,
  });
  kit.archedDoor(g, {
    w: 1.92,
    h: 2.82,
    x: 0,
    y: wallBaseY,
    z: portZ,
    surroundMat: 'limestoneTrim',
    doorMat: 'timberDark',
    coffered: true,
  });
  // Warmer Lichtschein über dem Portal bei Nacht
  kit.box(g, 1.55, 0.24, 0.08, 'glassWarm', { y: wallBaseY + 2.48, z: portZ + 0.12, shadow: false });

  // 4. Breite Freitreppe, 2 klassische Stein-Statuen & 2 flackernde Bronze-Feuerschalen
  kit.grandStairs(g, {
    w: 4.15,
    h: podH,
    depth: 1.68,
    count: 5,
    y: plazaH,
    z: portZ + 2.32,
    cheeks: true,
  });
  for (const sx of [-1, 1] as const) {
    // Klassische Heldenstatuen auf den Treppenwangen
    kit.statuePedestal(g, { x: sx * 2.42, y: plazaH, z: portZ + 2.75, ry: -sx * 0.12, scale: 0.94 });
    // Ornate Bronze-Dreibein-Feuerschalen frei sichtbar vor den Statuen (wie in der Vorlage!)
    kit.brazier(g, { x: sx * 2.46, y: plazaH, z: portZ + 3.75, scale: 1.08, style: 'tripod', ember: false });
    // Römisch-antike Vexillum-Banner (Wappenrot mit Goldsaum)
    kit.bannerPole(g, { x: sx * 4.45, y: plazaH, z: portZ + 1.45, h: 3.95, crossbarW: 1.10, mat: 'bronze', finialMat: 'gold' });
  }
  addFlickeringFires(g, daylight, anims, [
    { x: -2.46, y: plazaH + 0.92, z: portZ + 3.75, radius: 0.28, height: 0.66, seed: 33, light: true, lightPos: [0, plazaH + 1.85, portZ + 3.65] },
    { x: 2.46, y: plazaH + 0.92, z: portZ + 3.75, radius: 0.28, height: 0.66, seed: 47 },
  ]);
  addWavingBanners(g, kit, anims, [-1, 1].map((sx) => ({
    x: sx * 4.45,
    y: plazaH + 3.78,
    z: portZ + 1.48,
    ry: -sx * 0.18,
    w: 0.84,
    h: 1.65,
    mode: 'hanging' as const,
    goldTrim: true,
    seed: 45 + sx,
  })));

  // 5. Klassische Stein-Balustrade ringsum den Vorplatz + 4 offene steinerne Torbögen zu den 4 Straßen
  const apothem = 7.12;
  buildOctagonEnclosure(apothem, 3.25, 2.25, (x1, z1, x2, z2) => {
    kit.plazaParapet(g, [[x1, z1], [x2, z2]], {
      y: plazaH,
      h: 0.88,
      thickness: 0.34,
      piers: true,
      pierHeight: 1.02,
      pierWidth: 0.50,
    });
  });
  for (const [gx, gz, ry, gw] of [
    [0, apothem, 0, 3.25],
    [0, -apothem, Math.PI, 2.25],
    [apothem, 0, Math.PI / 2, 2.25],
    [-apothem, 0, -Math.PI / 2, 2.25],
  ] as const) {
    const pg = new THREE.Group();
    pg.position.set(gx, plazaH, gz);
    pg.rotation.y = ry;
    g.add(pg);
    const gh = gw > 2.8 ? 2.65 : 2.35;
    for (const sx of [-1, 1] as const) {
      kit.box(pg, 0.56, gh, 0.56, 'ashlar', { x: sx * (gw * 0.5 - 0.16), y: 0, uv: 1.5, baseDark: 0.80 });
      kit.box(pg, 0.68, 0.18, 0.68, 'limestoneTrim', { x: sx * (gw * 0.5 - 0.16), y: gh - 0.16 });
    }
    kit.box(pg, gw + 0.42, 0.36, 0.68, 'limestoneTrim', { y: gh, uv: 1.6 });
    kit.cornice(pg, { w: gw + 0.42, d: 0.68, h: 0.18, overhang: 0.12, y: gh + 0.30, stepped: false, uv: 1.6 });
  }

  return g;
}

/** Stufe 5 (Mittelalter): Kaiserpfalz mit Bergfried, zweistöckigem Saalbau mit Rundbogenfenstern, Wehrgang & Wappenbannern. */
function buildHalleStage5(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  // 1. Gepflasterter achteckiger Burghof (Spielerwunsch 18.12.: mehr Grundfläche bei gleicher Höhe, r_Ecke < 12 m)
  const plazaH = 0.22;
  const apothem = 9.85; // Ringmauer: Ecken bei r ≈ 10,7 m; Haupttor-Außenkante bei r ≈ 10,9 m < 12 m
  const yard = (apothem + 0.45) * 2;
  kit.plazaSlab(g, { w: yard, d: yard, h: plazaH + 0.14, bevel: yard * (4.74 / 16.2), y: -0.14, curb: true, uv: 2.5 });

  // 2. Zweistöckiger romanischer Saalbau (Kreuz-Grundriss über dem Kern der Stufe 4) mit Rundbogenfenstern
  const crossZ = -0.75;
  const naveW = 6.40;
  const frontZ = 3.65;
  const rearZ = -5.05;
  const transHalfW = 6.00;
  const transD = 6.40; // identisch mit naveW → exakte 45°-Kehlen im Kreuzdach!
  const podH = 0.78;
  const wallH = 4.45;
  const wallBaseY = plazaH + podH;
  const eavesY = wallBaseY + wallH;
  const roofH = 2.15;

  const naveD = frontZ - rearZ;
  const naveCenterZ = (frontZ + rearZ) * 0.5;
  const transW = transHalfW * 2;

  // Sockel, Quaderwände, Geschossgesims & Traufgesims
  kit.box(g, naveW + 0.48, podH, naveD + 0.48, 'limestoneTrim', { y: plazaH, z: naveCenterZ, uv: 1.9, baseDark: 0.72 });
  kit.box(g, transW + 0.48, podH, transD + 0.48, 'limestoneTrim', { y: plazaH, z: crossZ, uv: 1.9, baseDark: 0.72 });
  kit.box(g, naveW, wallH, naveD, 'ashlar', { y: wallBaseY, z: naveCenterZ, uv: 1.95, baseDark: 0.82, topDark: 0.98 });
  kit.box(g, transW, wallH, transD, 'ashlar', { y: wallBaseY, z: crossZ, uv: 1.95, baseDark: 0.82, topDark: 0.98 });

  const midY = wallBaseY + 2.18;
  kit.cornice(g, { w: naveW, d: naveD, h: 0.22, overhang: 0.14, y: midY, z: naveCenterZ, stepped: false, uv: 1.8 });
  kit.cornice(g, { w: transW, d: transD, h: 0.22, overhang: 0.14, y: midY, z: crossZ, stepped: false, uv: 1.8 });
  kit.cornice(g, { w: naveW, d: naveD, h: 0.30, overhang: 0.22, y: eavesY - 0.26, z: naveCenterZ, stepped: true, uv: 1.8 });
  kit.cornice(g, { w: transW, d: transD, h: 0.30, overhang: 0.22, y: eavesY - 0.26, z: crossZ, stepped: true, uv: 1.8 });

  // Sauberes Kreuz-Satteldach mit Gauben & Zier-Firstspitzen
  kit.crossGableRoof(g, {
    naveW,
    naveFront: frontZ,
    naveBack: rearZ,
    transLeft: -transHalfW,
    transRight: transHalfW,
    crossZ,
    h: roofH,
    y: eavesY,
    roofMat: 'terracottaTile',
    trimMat: 'limestoneTrim',
    gableMat: 'ashlar',
    ridgeMat: 'limestoneTrim',
    overhang: 0.28,
    thickness: 0.18,
    dormers: true,
    crosses: false,
    finials: true,
    uv: 1.7,
  });

  // Romanische Rundbogenfenster (2 Stockwerke an allen 4 Fassaden, leuchten nachts warm!)
  const mul = { mullionMat: 'limestoneTrim' as const, mullionTint: 0x26292e, mullionShadow: true };
  // Südfassade (+Z): 3 obere Rundbogenfenster + gewölbte Eingangs-Vorhalle + Freitreppe
  for (const wx of [-2.45, 0, 2.45]) {
    kit.deepArchedWindow(g, { w: 0.88, h: 1.48, x: wx, y: midY + 0.36, z: frontZ, depth: 0.20, glassMat: 'glassWarm', ...mul });
  }
  kit.box(g, 2.25, 2.38, 0.92, 'ashlar', { y: wallBaseY, z: frontZ + 0.44, uv: 1.6, baseDark: 0.82 });
  kit.gableRoof(g, {
    w: 2.25,
    d: 1.02,
    h: 0.82,
    y: wallBaseY + 2.38,
    z: frontZ + 0.46,
    roofMat: 'terracottaTile',
    trimMat: 'limestoneTrim',
    ridgeMat: 'limestoneTrim',
    gableFillMat: 'ashlar',
    overhangX: 0.16,
    overhangZ: 0.16,
    thickness: 0.12,
    rafters: 0,
    uv: 1.4,
  });
  kit.archedDoor(g, { w: 1.42, h: 2.15, x: 0, y: wallBaseY, z: frontZ + 0.90, surroundMat: 'limestoneTrim', doorMat: 'timberDark' });
  kit.grandStairs(g, { w: 2.65, h: podH, depth: 1.12, count: 4, y: plazaH, z: frontZ + 0.92, cheeks: true });

  // Ost- & West-Querhausfassaden: je 3 obere + 2 untere Rundbogenfenster + Nebeneingang & Treppe
  for (const sx of [-1, 1] as const) {
    const outX = sx * transHalfW;
    const ryOut = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    for (const wz of [crossZ - 2.0, crossZ, crossZ + 2.0]) {
      kit.deepArchedWindow(g, { w: 0.84, h: 1.42, x: outX, y: midY + 0.36, z: wz, ry: ryOut, depth: 0.18, glassMat: 'glassWarm', ...mul });
    }
    for (const wz of [crossZ - 1.95, crossZ + 1.95]) {
      kit.deepArchedWindow(g, { w: 0.78, h: 1.32, x: outX, y: wallBaseY + 0.46, z: wz, ry: ryOut, depth: 0.18, glassMat: 'glassWarm', ...mul });
    }
    kit.archedDoor(g, { w: 1.18, h: 2.02, x: outX, y: wallBaseY, z: crossZ, ry: ryOut, surroundMat: 'limestoneTrim', doorMat: 'timberDark' });
    kit.steps(g, 1.68, podH, 0.82, 3, 'limestoneTrim', sx * (transHalfW + 0.72), plazaH, crossZ, ryOut);

    // Flanken-Fenster an den vorderen Langhaus-Wangen
    kit.deepArchedWindow(g, { w: 0.76, h: 1.32, x: sx * (naveW * 0.5), y: midY + 0.38, z: (frontZ + (crossZ + transD * 0.5)) * 0.5, ry: ryOut, depth: 0.16, glassMat: 'glassWarm', ...mul });
    // Querhaus-Vorderseiten-Fenster
    kit.deepArchedWindow(g, { w: 0.82, h: 1.38, x: sx * (naveW * 0.5 + transHalfW) * 0.5, y: midY + 0.38, z: crossZ + transD * 0.5, depth: 0.18, glassMat: 'glassWarm', ...mul });
    kit.deepArchedWindow(g, { w: 0.82, h: 1.38, x: sx * (naveW * 0.5 + transHalfW) * 0.5, y: midY + 0.38, z: crossZ - transD * 0.5, ry: Math.PI, depth: 0.18, glassMat: 'glassWarm', ...mul });
  }
  // Nordfassade (-Z)
  for (const wx of [-2.2, 0, 2.2]) {
    kit.deepArchedWindow(g, { w: 0.84, h: 1.42, x: wx, y: midY + 0.36, z: rearZ, ry: Math.PI, depth: 0.18, glassMat: 'glassWarm', ...mul });
  }
  kit.archedDoor(g, { w: 1.24, h: 2.05, x: 0, y: wallBaseY, z: rearZ, ry: Math.PI, surroundMat: 'limestoneTrim', doorMat: 'timberDark' });
  kit.steps(g, 1.75, podH, 0.82, 3, 'limestoneTrim', 0, plazaH, rearZ - 0.72, Math.PI);

  // 3. Mächtiger Bergfried aus der Mitte/Rückseite des Saalbaus mit Zinnen, Ecktürmchen & wehender Fahne
  const keepZ = -1.95;
  const { spireTipY } = kit.keepTower(g, {
    w: 3.48,
    h: 9.85,
    x: 0,
    y: plazaH,
    z: keepZ,
    wallMat: 'ashlar',
    trimMat: 'limestoneTrim',
    roofMat: 'terracottaTile',
    glassMat: 'glassWarm',
    ...mul,
    crenels: true,
    bartizans: true,
    spireH: 2.95,
  });
  // Fahnenmast & alle 6 wehenden Wappenbanner (Bergfried-Spitze, Bergfried-Front, 2× Saalbau, 2× Torhaus) in 1 animierten Mesh
  kit.bannerPole(g, { x: 0, y: spireTipY - 0.05, z: keepZ, h: 1.85, mat: 'iron', finialMat: 'gold' });
  addWavingBanners(g, kit, anims, [
    { x: 0, y: spireTipY + 1.32, z: keepZ, ry: 0.22, w: 1.55, h: 0.72, mode: 'flag', goldTrim: true, seed: 50 },
    { x: 0, y: 9.25, z: keepZ + 1.80, w: 0.68, h: 1.95, mode: 'hanging', goldTrim: true, seed: 51 },
    { x: -1.55, y: wallBaseY + 2.08, z: frontZ + 0.14, w: 0.58, h: 1.65, mode: 'hanging', goldTrim: true, seed: 54 },
    { x: 1.55, y: wallBaseY + 2.08, z: frontZ + 0.14, w: 0.58, h: 1.65, mode: 'hanging', goldTrim: true, seed: 56 },
    { x: -1.24, y: plazaH + 2.28, z: apothem + 0.90, w: 0.44, h: 1.30, mode: 'hanging', goldTrim: true, seed: 58 },
    { x: 1.24, y: plazaH + 2.28, z: apothem + 0.90, w: 0.44, h: 1.30, mode: 'hanging', goldTrim: true, seed: 59 },
  ]);
  for (const sx of [-1, 1] as const) {
    // Flackernde Hof-Feuerschalen neben der Saalbau-Treppe
    kit.brazier(g, { x: sx * 2.4, y: plazaH, z: frontZ + 1.45, scale: 1.02, style: 'tripod', ember: false });
  }
  addFlickeringFires(g, daylight, anims, [
    { x: -2.4, y: plazaH + 0.88, z: frontZ + 1.45, radius: 0.26, height: 0.62, seed: 54, light: true, lightPos: [0, plazaH + 1.75, frontZ + 1.55] },
    { x: 2.4, y: plazaH + 0.88, z: frontZ + 1.45, radius: 0.26, height: 0.62, seed: 62 },
  ]);

  // 4. Achteckige Ringmauer mit überdachtem Holz-Wehrgang (`outwardSign: -1` fällt bei Uhrzeigersinn nach AUSSEN ab!) + Torhäuser
  buildOctagonEnclosure(apothem, 3.48, 2.38, (x1, z1, x2, z2) => {
    kit.battlementWalkway(g, x1, z1, x2, z2, { wallH: 1.48, thickness: 0.62, y: plazaH, outwardSign: -1 });
  });
  // Befestigtes Haupttorhaus Süd (+Z) mit Fallgatter & Zinnen
  kit.gatehouse(g, { x: 0, y: plazaH, z: apothem + 0.04, w: 3.58, d: 1.62, h: 4.05, fortified: true, ...mul });
  // 3 steinerne Nebentore an Nord, Ost & West
  kit.gatehouse(g, { x: 0, y: plazaH, z: -apothem, ry: Math.PI, w: 2.50, d: 1.10, h: 2.80, fortified: false });
  kit.gatehouse(g, { x: apothem, y: plazaH, z: 0, ry: Math.PI / 2, w: 2.50, d: 1.10, h: 2.80, fortified: false });
  kit.gatehouse(g, { x: -apothem, y: plazaH, z: 0, ry: -Math.PI / 2, w: 2.50, d: 1.10, h: 2.80, fortified: false });

  return g;
}

/** Stufe 6 (Renaissance, gilt auch für Stufe > 6): Palazzo mit Arkadenhof, Uhrturm mit Glockengeschoss & Laterne, Pilastern, Gesimsen & Balkon. */
function buildHalleStage6(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();
  const mul = { mullionMat: 'limestoneTrim' as const, mullionTint: 0x26292e, mullionShadow: true };

  // 1. Sauberer Renaissance-Steinsockel bündig unter dem Palazzo + gepflasterte Zufahrts-Podeste zu allen 4 Straßen
  // Spielerwunsch (18.12.): mehr Grundfläche bei gleicher Höhe, näher an der Vorlage (lange Fassaden mit vielen Achsen)
  const outerHalf = 7.90; // 15,8 × 15,8 m (Traufecke bei 8,10 → r = 11,46 m; Südtreppe bis r ≈ 11,9 m < 12 m)
  const courtHalf = 5.60; // Weiter Arkadenhof (11,2 × 11,2 m)
  const wingD = outerHalf - courtHalf; // 1,90 m elegante Flügeltiefe (wie in der Vorlage!)
  const gfH = 2.24; // Erdgeschoss (stately horizontale Renaissance-Proportionen)
  const pfH = 2.26; // Piano Nobile (Obergeschoss)
  const totalH = gfH + pfH; // 4,50 m einheitliche Renaissance-Traufhöhe rundum
  const plazaH = 0.26;
  const y0 = plazaH;
  const midCornY = y0 + gfH;
  const eavesY = y0 + totalH;

  // Grundsockel (unter Palazzo + Innenhofboden)
  kit.plazaSlab(g, {
    w: outerHalf * 2 + 0.28,
    d: outerHalf * 2 + 0.28,
    h: plazaH + 0.16,
    bevel: 0.14,
    y: -0.16,
    mat: 'ashlar',
    curb: true,
    uv: 2.1,
  });
  // 4 saubere Eingangs-Podeste bündig zu den 4 Straßenachsen
  for (const [ax, az, aw, ad] of [
    [0, outerHalf + 1.32, 5.10, 2.38],
    [0, -(outerHalf + 0.88), 2.70, 1.50],
    [outerHalf + 0.88, 0, 1.50, 2.70],
    [-(outerHalf + 0.88), 0, 1.50, 2.70],
  ] as const) {
    kit.plazaSlab(g, { w: aw, d: ad, h: plazaH + 0.10, bevel: 0.10, y: -0.10, x: ax, z: az, mat: 'ashlar', curb: false, uv: 2.0 });
  }

  // 2. Weiter, sonniger Arkadenhof (offene Rundbogen-Arkaden im EG + dunkler Kreuzgang + Brunnen)
  const courtSpan = courtHalf * 2; // 8,36 m
  const towerW = 3.04;
  const towerZ = -(outerHalf - towerW * 0.5 - 0.10); // bündig im Nordflügel, ragt etwas in den Hof
  /** n gleich breite Achsen zwischen `from` und `to` (Mitten). */
  const axes = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => from + ((i + 0.5) / n) * (to - from));
  /** Grenzen zwischen diesen Achsen (n + 1 Pilaster). */
  const bounds = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + (i / n) * (to - from));
  const mirror = (xs: number[]) => [...xs.map((x) => -x).reverse(), ...xs];
  const towerFrontZ = towerZ + towerW * 0.5; // -3,00 m

  // Süd-, Ost- & West-Arkade mit je 5 schlanken Rundbögen + tief schattigem Kreuzgang dahinter
  const fullArcadeSides: Array<[number, number, number]> = [
    [0, courtHalf - 0.18, Math.PI],      // Süd-Arkade (schaut nach -Z in den Hof)
    [-courtHalf + 0.18, 0, Math.PI / 2], // West-Arkade (schaut nach +X in den Hof)
    [courtHalf - 0.18, 0, -Math.PI / 2], // Ost-Arkade (schaut nach -X in den Hof)
  ];
  for (const [ax, az, ry] of fullArcadeSides) {
    kit.arcadeRow(g, {
      w: courtSpan,
      h: gfH,
      depth: 0.36,
      bays: 7,
      x: ax,
      y: y0,
      z: az,
      ry,
      wallMat: 'ashlar',
      trimMat: 'limestoneTrim',
      uv: 1.8,
    });
    // Schattige Rückwand des Arkadengangs (0,78 m zurückgesetzt → plastische Tiefe am Tag!)
    const bx = ax - Math.sin(ry) * 0.78;
    const bz = az - Math.cos(ry) * 0.78;
    kit.box(g, courtSpan - 0.40, gfH - 0.10, 0.18, 'ashlar', {
      x: bx,
      y: y0,
      z: bz,
      ry,
      tint: 0x332c24,
      baseDark: 0.55,
      topDark: 0.68,
    });
    // Dezente warm beleuchtete Kreuzgang-Türöffnungen im Hintergrund (nachts warmes Licht aus dem Hof!)
    for (const off of [-3.6, 0, 3.6]) {
      const tx = Math.cos(ry) * off;
      const tz = -Math.sin(ry) * off;
      kit.box(g, 0.68, 1.28, 0.06, 'glassWarm', {
        x: bx + Math.sin(ry) * 0.10 + tx,
        y: y0 + 0.14,
        z: bz + Math.cos(ry) * 0.10 + tz,
        ry,
        shadow: false,
      });
    }
  }
  // Nord-Arkade links & rechts neben dem in den Hof vortretenden Uhrturm (je 2 schlanke Bögen)
  const northSideSpan = courtHalf - towerW * 0.5 + 0.08; // 4,16 m je Seite
  for (const sx of [-1, 1] as const) {
    const cx = sx * (towerW * 0.5 + northSideSpan * 0.5 - 0.04);
    kit.arcadeRow(g, {
      w: northSideSpan,
      h: gfH,
      depth: 0.34,
      bays: 3,
      x: cx,
      y: y0,
      z: -courtHalf + 0.17,
      ry: 0,
      wallMat: 'ashlar',
      trimMat: 'limestoneTrim',
      uv: 1.8,
    });
    kit.box(g, northSideSpan - 0.20, gfH - 0.10, 0.18, 'ashlar', {
      x: cx,
      y: y0,
      z: -courtHalf - 0.62,
      tint: 0x332c24,
      baseDark: 0.55,
      topDark: 0.68,
    });
    kit.box(g, 0.68, 1.24, 0.06, 'glassWarm', {
      x: cx,
      y: y0 + 0.14,
      z: -courtHalf - 0.51,
      shadow: false,
    });
  }

  // Sonniger achteckiger Renaissance-Hofbrunnen (100 % frei im Blickfeld mitten im weiten Arkadenhof!)
  const ftnX = 0;
  const ftnZ = 0.45;
  kit.cyl(g, 1.48, 1.58, 0.14, 8, 'limestoneTrim', { x: ftnX, y: y0, z: ftnZ, ry: Math.PI / 8, uv: 1.8, baseDark: 0.88 });
  kit.plazaFountain(g, {
    x: ftnX,
    y: y0 + 0.14,
    z: ftnZ,
    radius: 1.18,
    baseMat: 'ashlar',
    waterMat: 'copper',
    waterTint: 0x46a2be,
    waterShadow: true,
    finialShadow: true,
  });

  // 3. Vier Palazzo-Flügel (einheitliche 2-geschossige Renaissance-Proportionen + umlaufendes 45°-Gehrungs-Walmdach)
  const wingCenter = courtHalf + wingD * 0.5; // 5,13 m
  const solidBackD = wingD - 0.90; // Äußerer Mauerwerks-Kern im EG hinter dem offenen Arkadengang
  const solidCenter = outerHalf - solidBackD * 0.5;

  // EG-Außenmauern aller 4 Flügel (lassen die Arkadengänge zum Hof & die Südloggia frei)
  // Nordflügel EG
  kit.box(g, outerHalf * 2, gfH, solidBackD, 'ashlar', { y: y0, z: -solidCenter, uv: 2.0, baseDark: 0.82 });
  // Südflügel EG (links & rechts der breiten zentralen Eingangshalle)
  const risalitW = 5.40;
  const southFlankW = (outerHalf * 2 - risalitW) * 0.5;
  for (const sx of [-1, 1] as const) {
    kit.box(g, southFlankW, gfH, solidBackD, 'ashlar', {
      x: sx * (risalitW * 0.5 + southFlankW * 0.5),
      y: y0,
      z: solidCenter,
      uv: 2.0,
      baseDark: 0.82,
    });
  }
  // Mittlere Eingangswand im Südflügel (etwas hinter der vorgelagerten 3-Bogen-Loggia)
  kit.box(g, risalitW + 0.12, gfH, solidBackD, 'ashlar', { y: y0, z: solidCenter, uv: 2.0, baseDark: 0.78 });
  // Ost- & Westflügel EG
  for (const sx of [-1, 1] as const) {
    kit.box(g, solidBackD, gfH, courtSpan + 0.16, 'ashlar', { x: sx * solidCenter, y: y0, z: 0, uv: 2.0, baseDark: 0.82 });
  }

  // Piano Nobile (durchgehendes Obergeschoss über allen 4 Flügeln)
  kit.box(g, outerHalf * 2, pfH, wingD, 'ashlar', { y: midCornY, z: -wingCenter, uv: 2.0, baseDark: 0.86, topDark: 0.99 });
  kit.box(g, outerHalf * 2, pfH, wingD, 'ashlar', { y: midCornY, z: wingCenter, uv: 2.0, baseDark: 0.86, topDark: 0.99 });
  for (const sx of [-1, 1] as const) {
    kit.box(g, wingD, pfH, courtSpan + 0.08, 'ashlar', { x: sx * wingCenter, y: midCornY, z: 0, uv: 2.0, baseDark: 0.86, topDark: 0.99 });
  }

  // Durchlaufende horizontale Renaissance-Gesimse NUR an den 4 einzelnen Flügeln (lässt den gesamten Arkadenhof 100 % offen!)
  const wingCorniceSpecs: Array<[number, number, number, number]> = [
    [0, -wingCenter, outerHalf * 2, wingD],   // Nordflügel
    [0, wingCenter, outerHalf * 2, wingD],    // Südflügel
    [-wingCenter, 0, wingD, courtSpan + 0.16], // Westflügel
    [wingCenter, 0, wingD, courtSpan + 0.16],  // Ostflügel
  ];
  for (const [cx, cz, cw, cd] of wingCorniceSpecs) {
    // Gurtgesims zwischen Erdgeschoss & Piano Nobile
    kit.cornice(g, { w: cw, d: cd, h: 0.24, overhang: 0.15, y: midCornY - 0.10, x: cx, z: cz, stepped: false, uv: 2.0 });
    // Kräftiges gestuftes Kranzgesims unter der Traufe (außen & zum Hof)
    kit.cornice(g, { w: cw, d: cd, h: 0.34, overhang: 0.21, y: eavesY - 0.26, x: cx, z: cz, stepped: true, uv: 2.0 });
  }
  // Geerdete Sockel-Leiste rund um die 4 Außenwände des Erdgeschosses
  kit.box(g, outerHalf * 2 + 0.12, 0.32, 0.14, 'limestoneTrim', { y: y0, z: outerHalf + 0.02, uv: 1.8, baseDark: 0.78 });
  kit.box(g, outerHalf * 2 + 0.12, 0.32, 0.14, 'limestoneTrim', { y: y0, z: -(outerHalf + 0.02), uv: 1.8, baseDark: 0.78 });
  kit.box(g, 0.14, 0.32, outerHalf * 2 + 0.12, 'limestoneTrim', { x: outerHalf + 0.02, y: y0, uv: 1.8, baseDark: 0.78 });
  kit.box(g, 0.14, 0.32, outerHalf * 2 + 0.12, 'limestoneTrim', { x: -(outerHalf + 0.02), y: y0, uv: 1.8, baseDark: 0.78 });

  // Umlaufendes 45°-Gehrungs-Walmdach aus Terrakotta-Ziegeln (mit Terrakotta-First- & Gratziegeln wie in der Vorlage!)
  kit.quadCourtyardRoof(g, {
    outerHalf,
    innerHalf: courtHalf,
    h: 1.10,
    y: eavesY + 0.02,
    overhangOut: 0.20,
    overhangIn: 0.16,
    thickness: 0.13,
    roofMat: 'terracottaTile',
    ridgeMat: 'terracottaTile',
    uv: 1.55,
  });

  // 4. Hofseitige Piano-Nobile-Fenster (Zwillingsbogen-Biforen + Pilaster über allen Arkaden!)
  for (const pos of [-4.62, -3.08, -1.54, 0, 1.54, 3.08, 4.62]) {
    // Süd-Hofwand (-Z)
    kit.biforaWindow(g, { w: 1.00, h: 1.26, x: pos, y: midCornY + 0.44, z: courtHalf, ry: Math.PI, depth: 0.14, glassMat: 'glassWarm', ...mul });
    // West-Hofwand (+X)
    kit.biforaWindow(g, { w: 1.00, h: 1.26, x: -courtHalf, y: midCornY + 0.44, z: pos, ry: Math.PI / 2, depth: 0.14, glassMat: 'glassWarm', ...mul });
    // Ost-Hofwand (-X)
    kit.biforaWindow(g, { w: 1.00, h: 1.26, x: courtHalf, y: midCornY + 0.44, z: pos, ry: -Math.PI / 2, depth: 0.14, glassMat: 'glassWarm', ...mul });
  }
  for (const pos of mirror(axes(towerW * 0.5 + 0.2, courtHalf - 0.25, 3))) {
    // Nord-Hofwand (+Z, je 2 Biforen links & rechts des Turms)
    kit.biforaWindow(g, { w: 0.90, h: 1.24, x: pos, y: midCornY + 0.44, z: -courtHalf, ry: 0, depth: 0.14, glassMat: 'glassWarm', ...mul });
  }
  // Pilaster im Hof-Obergeschoss
  kit.pilasterRow(g, { count: 8, span: courtSpan - 0.52, h: pfH - 0.22, y: midCornY, x: 0, z: courtHalf, ry: Math.PI, width: 0.18, depth: 0.11 });
  kit.pilasterRow(g, { count: 8, span: courtSpan - 0.52, h: pfH - 0.22, y: midCornY, x: -courtHalf, z: 0, ry: Math.PI / 2, width: 0.18, depth: 0.11 });
  kit.pilasterRow(g, { count: 8, span: courtSpan - 0.52, h: pfH - 0.22, y: midCornY, x: courtHalf, z: 0, ry: -Math.PI / 2, width: 0.18, depth: 0.11 });

  // 5. Hauptfassade Süd (+Z zum Hauptplatz): Mittelrisalit mit vorgelagerter 3-Bogen-Loggia, Balkon, Bannern & Dreiecksgiebel!
  const loggiaProj = 1.12; // Loggia kragt +1,12 m vor die Südfassade → bildet die echte Balkon-Terrasse!
  const loggiaFrontZ = outerHalf + loggiaProj; // 7,18 m

  // 5a. Vorgelagerte 3-Bogen-Eingangsloggia im EG (+ 2 offene Seitenbögen links/rechts + schattiger Portikus-Innenraum)
  kit.arcadeRow(g, {
    w: risalitW,
    h: gfH,
    depth: 0.42,
    bays: 3,
    x: 0,
    y: y0,
    z: loggiaFrontZ - 0.20,
    wallMat: 'ashlar',
    trimMat: 'limestoneTrim',
    uv: 1.75,
  });
  for (const sx of [-1, 1] as const) {
    kit.arcadeRow(g, {
      w: loggiaProj + 0.12,
      h: gfH,
      depth: 0.34,
      bays: 1,
      x: sx * (risalitW * 0.5 - 0.17),
      y: y0,
      z: outerHalf + loggiaProj * 0.5,
      ry: sx > 0 ? Math.PI / 2 : -Math.PI / 2,
      wallMat: 'ashlar',
      trimMat: 'limestoneTrim',
      uv: 1.75,
    });
  }
  // Schattige Decke & Boden der Loggia + repräsentatives kassettiertes Rundbogen-Hauptportal dahinter
  kit.box(g, risalitW - 0.10, 0.22, loggiaProj + 0.14, 'limestoneTrim', { y: midCornY - 0.14, z: outerHalf + loggiaProj * 0.5, uv: 1.6 });
  kit.archedDoor(g, {
    w: 1.58,
    h: 1.98,
    x: 0,
    y: y0,
    z: outerHalf + 0.02,
    surroundMat: 'limestoneTrim',
    doorMat: 'timber',
    coffered: true,
  });

  // 5b. Balkon-Balustrade direkt auf der 3-Bogen-Loggia + hohes Balkonportal + 2 Seitenfenster + 2 Wappenbanner!
  const balBaseY = midCornY + 0.08;
  const railH = 0.70;
  const balW = risalitW + 0.10;
  // Eck- & Zwischenpfeiler der Balkon-Balustrade
  for (const sx of [-1, 1] as const) {
    kit.box(g, 0.24, railH + 0.06, 0.24, 'limestoneTrim', { x: sx * (balW * 0.5 - 0.10), y: balBaseY, z: loggiaFrontZ - 0.10, uv: 1.2 });
    kit.box(g, 0.20, railH + 0.04, 0.20, 'limestoneTrim', { x: sx * (balW * 0.5 - 0.10), y: balBaseY, z: outerHalf + 0.12, uv: 1.2 });
    // Seiten-Handlauf + Docken
    kit.box(g, 0.14, 0.09, loggiaProj, 'limestoneTrim', { x: sx * (balW * 0.5 - 0.10), y: balBaseY + railH - 0.05, z: outerHalf + loggiaProj * 0.5 });
    for (let j = 1; j <= 3; j++) {
      kit.cyl(g, 0.042, 0.052, railH - 0.10, 6, 'limestoneTrim', {
        x: sx * (balW * 0.5 - 0.10),
        y: balBaseY + 0.03,
        z: outerHalf + (j / 4) * (loggiaProj - 0.10),
      });
    }
  }
  // Front-Handlauf + Zwischenpfeiler über den Loggia-Säulen + Docken
  kit.box(g, balW + 0.08, 0.10, 0.16, 'limestoneTrim', { y: balBaseY + railH - 0.05, z: loggiaFrontZ - 0.10 });
  for (const px of [-risalitW / 6, risalitW / 6]) {
    kit.box(g, 0.22, railH + 0.04, 0.22, 'limestoneTrim', { x: px, y: balBaseY, z: loggiaFrontZ - 0.10, uv: 1.2 });
  }
  for (let i = 0; i < 12; i++) {
    const bx = -(balW * 0.5 - 0.34) + (i / 11) * (balW - 0.68);
    if (Math.abs(Math.abs(bx) - risalitW / 6) < 0.14) continue;
    kit.cyl(g, 0.040, 0.052, railH - 0.10, 6, 'limestoneTrim', { x: bx, y: balBaseY + 0.03, z: loggiaFrontZ - 0.10 });
  }
  // Leicht vortretender Mittelrisalit-Wandrahmen im Piano Nobile + hohes Balkonportal + 2 schmale Seitenfenster
  kit.box(g, risalitW + 0.16, pfH, 0.18, 'ashlar', { y: midCornY, z: outerHalf + 0.06, uv: 1.9, baseDark: 0.88, topDark: 0.99 });
  kit.deepArchedWindow(g, {
    w: 1.12,
    h: 1.76,
    x: 0,
    y: midCornY + 0.14,
    z: outerHalf + 0.14,
    depth: 0.20,
    glassMat: 'glassWarm',
    ...mul,
  });
  for (const sx of [-1, 1] as const) {
    kit.deepArchedWindow(g, {
      w: 0.64,
      h: 1.26,
      x: sx * 1.98,
      y: midCornY + 0.46,
      z: outerHalf + 0.14,
      depth: 0.16,
      glassMat: 'glassWarm',
      ...mul,
    });
  }

  // 5c. Krönender klassischer Dreiecksgiebel (Mittelrisalit-Pediment) über dem Hauptbalkon (wie in der Vorlage!)
  const pedW = risalitW + 0.36;
  const pedH = 1.06;
  const pedY = eavesY + 0.05;
  const pedZ = outerHalf + 0.14;
  // Klassisches Gebälk unter dem Giebeldreieck
  kit.box(g, pedW + 0.22, 0.22, 0.36, 'limestoneTrim', { y: pedY - 0.20, z: pedZ + 0.06, uv: 1.6, baseDark: 0.88 });
  // Zurückgesetztes Giebel-Tympanon + dreieckiges Relief-Medaillon in der Mitte
  const tymp = new THREE.Shape();
  tymp.moveTo(-pedW * 0.5, 0);
  tymp.lineTo(pedW * 0.5, 0);
  tymp.lineTo(0, pedH);
  tymp.closePath();
  const tympGeo = new THREE.ExtrudeGeometry(tymp, { depth: 0.22, bevelEnabled: false });
  applyTriplanarUV(tympGeo, 1.8);
  kit.place(g, tympGeo, 'ashlar', { y: pedY, z: pedZ - 0.10, baseDark: 0.86, topDark: 0.96 });
  // Dezentes Wappen-/Medaillon-Relief im Giebelfeld
  const crestGeo = new THREE.CylinderGeometry(0.30, 0.32, 0.10, 10);
  crestGeo.rotateX(Math.PI / 2);
  kit.place(g, crestGeo, 'limestoneTrim', { y: pedY + pedH * 0.38, z: pedZ + 0.12, baseDark: 0.92 });
  // Schräge profilierte Giebel-Gesimsschenkel links & rechts
  const rakeLen = Math.hypot(pedW * 0.5 + 0.18, pedH + 0.08);
  const rakeAng = Math.atan2(pedH + 0.08, pedW * 0.5 + 0.18);
  for (const sx of [-1, 1] as const) {
    kit.box(g, rakeLen, 0.18, 0.34, 'limestoneTrim', {
      x: sx * (pedW * 0.25 + 0.04),
      y: pedY + pedH * 0.5 + 0.02,
      z: pedZ + 0.08,
      rz: -sx * rakeAng,
      uv: 1.5,
      baseDark: 0.92,
    });
  }
  // Kurzes Ziegel-Anschlussdach hinter dem Dreiecksgiebel (sauber bündig im vorderen Walmdach, nicht höher als der First!)
  kit.gableRoof(g, {
    w: pedW - 0.18,
    d: 1.10,
    h: pedH - 0.04,
    y: pedY - 0.04,
    z: outerHalf - 0.44,
    roofMat: 'terracottaTile',
    trimMat: 'limestoneTrim',
    ridgeMat: 'terracottaTile',
    overhangX: 0.08,
    overhangZ: 0.02,
    thickness: 0.12,
    rafters: 0,
    uv: 1.55,
  });

  // 5d. Breite Zeremonial-Freitreppe + 2 kräftige Wangen-Postamente mit flackernden Bronze-Feuerschalen (exakt wie Vorlage!)
  kit.grandStairs(g, { w: 4.30, h: plazaH + 0.08, depth: 1.24, count: 4, y: -0.08, z: loggiaFrontZ + 1.24, cheeks: true });
  for (const sx of [-1, 1] as const) {
    const px = sx * 2.55;
    const pz = loggiaFrontZ + 0.58;
    // Kräftiger Sockel-Pfeiler neben der Treppe
    kit.box(g, 0.78, 0.52, 0.78, 'ashlar', { x: px, y: 0, z: pz, uv: 1.5, baseDark: 0.80 });
    kit.box(g, 0.88, 0.11, 0.88, 'limestoneTrim', { x: px, y: 0.52, z: pz, uv: 1.5, baseDark: 0.92 });
    // Warm glänzende Bronze-Dreibein-Feuerschale direkt auf dem Treppen-Postament!
    kit.brazier(g, { x: px, y: 0.63, z: pz, scale: 0.94, style: 'tripod', mat: 'gold', tint: 0xdca954, ember: false });
  }
  addFlickeringFires(g, daylight, anims, [
    {
      x: -2.55,
      y: 0.63 + 0.78,
      z: loggiaFrontZ + 0.58,
      radius: 0.27,
      height: 0.62,
      seed: 59,
      light: true,
      lightRange: 8.8,
      lightPos: [0, plazaH + 2.05, loggiaFrontZ + 0.95],
    },
    { x: 2.55, y: 0.63 + 0.78, z: loggiaFrontZ + 0.58, radius: 0.27, height: 0.62, seed: 69 },
  ]);

  // 5e. Flankierende Süd-Fassadenachsen (je 3 Fensterachsen links & rechts des Mittelrisalits + rhythmische Pilaster)
  const southFrom = risalitW * 0.5 + 0.05;
  const southTo = outerHalf - 0.22;
  for (const px of mirror(bounds(southFrom, southTo, 5))) {
    kit.box(g, 0.22, totalH - 0.24, 0.15, 'limestoneTrim', { x: px, y: y0, z: outerHalf + 0.04, uv: 1.6, baseDark: 0.84, topDark: 0.98 });
  }
  for (const wx of mirror(axes(southFrom, southTo, 5))) {
    kit.deepArchedWindow(g, { w: 0.66, h: 1.14, x: wx, y: y0 + 0.46, z: outerHalf, depth: 0.16, glassMat: 'glassWarm', ...mul });
    kit.biforaWindow(g, { w: 0.86, h: 1.24, x: wx, y: midCornY + 0.44, z: outerHalf, depth: 0.16, glassMat: 'glassWarm', ...mul });
  }

  // 6. Ost- (+X), West- (-X) & Nordfassade (-Z): je 3+1+3 Achsen, vorspringendes Portal mit kleinem Balkon & Freitreppe!
  const sideFacades: Array<{ ry: number; withBalcony: boolean }> = [
    { ry: Math.PI / 2, withBalcony: true },   // Ost (+X, im Foto rechts voll sichtbar!)
    { ry: -Math.PI / 2, withBalcony: true },  // West (-X)
    { ry: Math.PI, withBalcony: false },      // Nord (-Z, zur Nordstraße)
  ];
  for (const { ry, withBalcony } of sideFacades) {
    const fg = new THREE.Group();
    fg.rotation.y = ry;
    g.add(fg);

    // Leicht vorspringender zentraler Portal-Risalit (w = 2,26 m, Vorsprung 0,38 m)
    kit.box(fg, 2.26, totalH - 0.10, 0.38, 'ashlar', { y: y0, z: outerHalf + 0.18, uv: 1.9, baseDark: 0.83, topDark: 0.98 });
    kit.cornice(fg, { w: 2.30, d: 0.42, h: 0.22, overhang: 0.14, y: midCornY - 0.09, z: outerHalf + 0.18, stepped: false, uv: 1.8 });
    kit.cornice(fg, { w: 2.30, d: 0.42, h: 0.30, overhang: 0.18, y: eavesY - 0.24, z: outerHalf + 0.18, stepped: true, uv: 1.8 });
    // Kassettiertes Rundbogen-Seitenportal + Freitreppe zur Straße
    kit.archedDoor(fg, {
      w: 1.32,
      h: 1.92,
      x: 0,
      y: y0,
      z: outerHalf + 0.38,
      surroundMat: 'limestoneTrim',
      doorMat: 'timber',
      coffered: true,
    });
    kit.grandStairs(fg, { w: 2.15, h: plazaH + 0.06, depth: 0.96, count: 3, y: -0.06, z: outerHalf + 1.34, cheeks: true });

    if (withBalcony) {
      // Kleiner repräsentativer Renaissance-Balkon mit sauberem hohem Bogenportal (wie an der Ostseite der Vorlage!)
      kit.balcony(fg, {
        w: 2.04,
        d: 0.56,
        x: 0,
        y: midCornY + 0.06,
        z: outerHalf + 0.36,
        withDoor: false,
      });
      kit.deepArchedWindow(fg, {
        w: 0.98,
        h: 1.56,
        x: 0,
        y: midCornY + 0.22,
        z: outerHalf + 0.38,
        depth: 0.18,
        glassMat: 'glassWarm',
        ...mul,
      });
    } else {
      kit.biforaWindow(fg, { w: 1.02, h: 1.28, x: 0, y: midCornY + 0.44, z: outerHalf + 0.38, depth: 0.16, glassMat: 'glassWarm', ...mul });
    }

    // Pilaster & je 3 symmetrische Fensterachsen links & rechts (3 + 1 + 3 = 7 Achsen, genau wie in der Vorlage!)
    for (const px of mirror(bounds(1.24, outerHalf - 0.22, 5))) {
      kit.box(fg, 0.22, totalH - 0.24, 0.15, 'limestoneTrim', { x: px, y: y0, z: outerHalf + 0.04, uv: 1.6, baseDark: 0.84, topDark: 0.98 });
    }
    for (const wx of mirror(axes(1.24, outerHalf - 0.22, 5))) {
      kit.deepArchedWindow(fg, { w: 0.70, h: 1.14, x: wx, y: y0 + 0.46, z: outerHalf, depth: 0.16, glassMat: 'glassWarm', ...mul });
      kit.biforaWindow(fg, { w: 0.92, h: 1.24, x: wx, y: midCornY + 0.44, z: outerHalf, depth: 0.16, glassMat: 'glassWarm', ...mul });
    }
  }

  // 7. Majestätischer Renaissance-Uhrturm im Nordflügel (weiterentwickelter Bergfried aus Stufe 5!)
  // Schaft (EG-Hofportal + OG-Bifora) → Uhrgeschoss (4 römische Zifferblätter) → Offenes Doppelbogen-Glockengeschoss → Balustrade → Kupfer-Laterne!
  const shaftTopY = eavesY + 1.24; // 6,00 m – bündig knapp über dem Dachfirst
  kit.box(g, towerW, shaftTopY - y0, towerW, 'ashlar', { y: y0, z: towerZ, uv: 2.0, baseDark: 0.84, topDark: 0.98 });
  // Eckpilaster am Turmschaft (Hofseite voll sichtbar)
  for (let side = 0; side < 4; side++) {
    const ry = side * (Math.PI / 2);
    const nx = Math.sin(ry);
    const nz = Math.cos(ry);
    kit.pilasterRow(g, {
      count: 2,
      span: towerW - 0.34,
      h: shaftTopY - y0 - 0.22,
      y: y0,
      x: nx * (towerW * 0.5),
      z: towerZ + nz * (towerW * 0.5),
      ry,
      width: 0.26,
      depth: 0.14,
    });
  }
  // Hofseitiges Erdgeschoss-Rundbogenportal am Turmfuß (Eingang zum alten Pfalz-Kern!) + Gurtgesims + Bifora im OG
  kit.archedDoor(g, {
    w: 1.24,
    h: 1.84,
    x: 0,
    y: y0,
    z: towerFrontZ,
    surroundMat: 'limestoneTrim',
    doorMat: 'timber',
    coffered: true,
  });
  kit.cornice(g, { w: towerW, d: towerW, h: 0.20, overhang: 0.14, y: midCornY - 0.08, z: towerZ, stepped: false, uv: 1.8 });
  kit.biforaWindow(g, {
    w: 1.08,
    h: 1.28,
    x: 0,
    y: midCornY + 0.44,
    z: towerFrontZ,
    depth: 0.16,
    glassMat: 'glassWarm',
    ...mul,
  });
  // Kräftiges Übergangs-Gesims zum Uhrgeschoss (knapp über dem Dachfirst)
  kit.cornice(g, { w: towerW, d: towerW, h: 0.28, overhang: 0.22, y: shaftTopY - 0.20, z: towerZ, stepped: true, uv: 1.8 });

  // Uhrgeschoss (4 laufende Zifferblätter) + offenes Doppelbogen-Glockengeschoss darüber + Balustrade + Kupfer-Kuppel-Laterne!
  const { clockFaces, finialY } = kit.clockTowerCrown(g, {
    w: towerW - 0.06,
    stageH: 2.75,
    withBelfry: true,
    belfryH: 2.26,
    x: 0,
    y: shaftTopY + 0.06,
    z: towerZ,
    wallMat: 'ashlar',
    trimMat: 'limestoneTrim',
    glassMat: 'glassWarm',
    ribMat: 'copper',
  });
  addClockTowerHands(g, kit, daylight, anims, clockFaces);

  // Alle 3 wehenden Renaissance-Banner (Uhrturm-Spitze + 2× Balkon links/rechts der Balkontür) gemeinsam in EINEM Mesh!
  addWavingBanners(g, kit, anims, [
    { x: 0, y: finialY - 0.36, z: towerZ, ry: 0.22, w: 1.56, h: 0.70, mode: 'flag', goldTrim: true, seed: 60 },
    { x: -0.96, y: midCornY + 1.94, z: outerHalf + 0.24, w: 0.48, h: 1.44, mode: 'hanging', goldTrim: true, seed: 65 },
    { x: 0.96, y: midCornY + 1.94, z: outerHalf + 0.24, w: 0.48, h: 1.44, mode: 'hanging', goldTrim: true, seed: 67 },
  ]);

  return g;
}

/** Hauptgebäude `k_hall`: wählt anhand der Epoche (`tier`) die passende Ausbaustufe 1–6 (Stufen 7–10 zeigen Stufe 6). */
function buildHalle(kit: BauKit, daylight: DaylightState, anims: Anim[], tier = 1): THREE.Group {
  const stage = Math.max(1, Math.min(6, Math.round(tier)));
  switch (stage) {
    case 1: return buildHalleStage1(kit, daylight, anims);
    case 2: return buildHalleStage2(kit, daylight, anims);
    case 3: return buildHalleStage3(kit, daylight, anims);
    case 4: return buildHalleStage4(kit, daylight, anims);
    case 5: return buildHalleStage5(kit, daylight, anims);
    default: return buildHalleStage6(kit, daylight, anims);
  }
}

// ── 6. Kathedrale (Wunder, Epoche 5, `r_cathedral`, Knoten `w_cathedral`) ────
// Stufen lesen das Zeitalter (`age`), nicht Knoten-tier: Stufe 1 ab E5 (derzeit auch für E7+/E10),
// modular aufgebaut (Körper, Strebewerk, Fenster/Buntglas, Dachreiter, Turmhelme, Westfassade getrennt & austauschbar).
// Abschnitt A: Grundkörper, steiles Schieferdach + Dachreiter, Westfassade mit 2 Türmen.
// Abschnitt B: Strebewerk (Strebepfeiler, Fialen mit Kreuzblumen, doppelte Strebebögen, Wasserspeier),
//              hohe Lanzettfenster mit Maßwerk, farbiges Buntglas nachts (Innenlicht), Kalkstein-Verwitterung.

export const CATHEDRAL_DIMS = {
  terraceH: 0.62,
  plinthH: 0.68,
  wallBaseY: 1.30,
  // Spielerwunsch (18.12.): Länge und Höhe bleiben, Breite ≈ +30 % (wirkte seitlich zusammengedrückt)
  naveW: 4.70,
  aisleW: 2.70,
  aisleH: 4.50,
  aisleRoofTopY: 8.15,
  naveH: 9.90,
  eavesY: 11.20,
  roofH: 3.60,
  ridgeY: 14.80,
  naveBays: 7,
  frontZ: 12.75,
  crossZ: -4.35,
  transD: 3.60,
  transHalfW: 7.40,
  choirEndZ: -9.45,
  towerW: 3.30,
  towerD: 3.05,
  towerCenterX: 3.60,
  towerTopY: 16.80,
} as const;

type CathedralDims = typeof CATHEDRAL_DIMS;

const CATHEDRAL_STONE = 'gothicStone' as const;
const CATHEDRAL_TRIM = 'gothicTrim' as const;

type CathedralGlassSet = {
  lancet: 'stainedGlass' | 'glassDom';
  rose: 'stainedRose' | 'glassDom';
};

/** Fensterglas-Material je Epochenstufe (Stufe 1: prozedurales Buntglas; erweiterbar in E10 für Leucht-Maßwerk). */
function kathedraleGlassMats(_stage: number): CathedralGlassSet {
  return { lancet: 'stainedGlass', rose: 'stainedRose' };
}

/** Austauschbarer gotischer Turmhelm (Stufe 1: langer schlanker durchbrochener Maßwerkhelm, ca. so hoch wie der Turmschaft). */
function buildKathedraleSpire(kit: BauKit, parent: THREE.Group, x: number, y: number, z: number, towerW: number, _stage: number) {
  kit.tracerySpire(parent, {
    baseSize: towerW,
    drumH: 2.65,
    spireH: 11.40,
    x,
    y,
    z,
    tiers: 5,
    cornerPinnacles: true,
    wallMat: CATHEDRAL_STONE,
    trimMat: CATHEDRAL_TRIM,
  });
}

/** Austauschbarer Vierungs-Dachreiter über dem Dachkreuz (Stufe 1: hoher nadelschlanker Blei-/Schiefer-Dachreiter). */
function buildKathedraleFleche(kit: BauKit, parent: THREE.Group, d: CathedralDims, _stage: number) {
  kit.fleche(parent, {
    radius: 0.74,
    baseH: 1.45,
    lanternH: 2.85,
    spireH: 8.95,
    x: 0,
    y: d.ridgeY - 0.15,
    z: d.crossZ,
    mat: 'slateLead',
    roofMat: 'slate',
    crossMat: 'slateLead',
  });
}

/** Grundkörper: langes 7-jochiges Langhaus, schlanke Seitenschiffe, Querhaus mit Rosetten & Portalen, Chor mit Kapellenkranz, steiles Schieferdach. */
function buildKathedraleBody(kit: BauKit, parent: THREE.Group, d: CathedralDims, glass: CathedralGlassSet) {
  const { terraceH, plinthH, wallBaseY, naveW, aisleW, aisleH, aisleRoofTopY, naveH, eavesY, roofH, ridgeY, naveBays } = d;
  const { frontZ, crossZ, transD, transHalfW, choirEndZ, towerD } = d;

  const transFrontZ = crossZ + transD * 0.5; // -2.55
  const transBackZ = crossZ - transD * 0.5; // -6.15
  const towerBackZ = frontZ - towerD; // +10.20
  const naveD = frontZ - choirEndZ; // 22.20
  const naveCenterZ = (frontZ + choirEndZ) * 0.5; // +1.65
  const transW = transHalfW * 2; // 11.10

  // 1. Sockel, Fundament-Schürze & hohe verwitterte Kalkstein-Hauptwände (Regenspuren unter dem Traufgesims!)
  kit.box(parent, naveW + 0.48, terraceH + plinthH, naveD + 0.40, CATHEDRAL_TRIM, { y: 0, z: naveCenterZ, uv: 2.0, baseDark: 0.72 });
  kit.box(parent, transW + 0.48, terraceH + plinthH, transD + 0.48, CATHEDRAL_TRIM, { y: 0, z: crossZ, uv: 2.0, baseDark: 0.72 });

  kit.weatheredBox(parent, naveW, naveH, naveD, CATHEDRAL_STONE, { y: wallBaseY, z: naveCenterZ, uv: 2.2, baseDark: 0.70, midBright: 0.97, underEaveDark: 0.54 });
  kit.weatheredBox(parent, transW, naveH, transD, CATHEDRAL_STONE, { y: wallBaseY, z: crossZ, uv: 2.2, baseDark: 0.70, midBright: 0.97, underEaveDark: 0.54 });

  // Kräftiges Triforium-/Mittelgesims & Traufgesims mit Maßwerk-Balustrade
  kit.cornice(parent, { w: naveW, d: naveD, h: 0.22, overhang: 0.16, y: aisleRoofTopY, z: naveCenterZ, mat: CATHEDRAL_TRIM, stepped: false, uv: 2.1 });
  kit.cornice(parent, { w: transW, d: transD, h: 0.22, overhang: 0.16, y: aisleRoofTopY, z: crossZ, mat: CATHEDRAL_TRIM, stepped: false, uv: 2.1 });
  kit.cornice(parent, { w: naveW, d: naveD, h: 0.30, overhang: 0.22, y: eavesY - 0.26, z: naveCenterZ, mat: CATHEDRAL_TRIM, stepped: true, uv: 2.1 });
  kit.cornice(parent, { w: transW, d: transD, h: 0.30, overhang: 0.22, y: eavesY - 0.26, z: crossZ, mat: CATHEDRAL_TRIM, stepped: true, uv: 2.1 });

  // 2. Langes 7-jochiges Langhaus-Seitenschiff (12,75 m zwischen Westtürmen und Querhaus) + Chor-Seitenschiffe
  const mainAisleD = towerBackZ - transFrontZ; // 12.75 m → 7 Joche à ~1,82 m!
  const mainAisleZ = (towerBackZ + transFrontZ) * 0.5;
  const bayD = mainAisleD / naveBays;
  const choirAisleD = transBackZ - choirEndZ; // 3.30 m → 2 Chorjoche
  const choirAisleZ = (transBackZ + choirEndZ) * 0.5;

  for (const sx of [-1, 1] as const) {
    const aisleCenterX = sx * (naveW * 0.5 + aisleW * 0.5);
    const aisleOutX = sx * (naveW * 0.5 + aisleW);
    const ryOut = sx > 0 ? Math.PI / 2 : -Math.PI / 2;

    // Langhaus-Seitenschiff (mit verwitterter Kalksteinwand unter dem Seitenschiff-Gesims)
    kit.box(parent, aisleW + 0.22, terraceH + plinthH, mainAisleD + 0.16, CATHEDRAL_TRIM, { x: aisleCenterX, y: 0, z: mainAisleZ, uv: 2.0, baseDark: 0.70 });
    kit.weatheredBox(parent, aisleW, aisleH, mainAisleD, CATHEDRAL_STONE, { x: aisleCenterX, y: wallBaseY, z: mainAisleZ, uv: 2.1, baseDark: 0.72, midBright: 0.96, underEaveDark: 0.62 });
    kit.cornice(parent, { w: aisleW, d: mainAisleD, h: 0.22, overhang: 0.16, y: wallBaseY + aisleH - 0.14, x: aisleCenterX, z: mainAisleZ, mat: CATHEDRAL_TRIM, stepped: true, uv: 2.0 });
    kit.gothicBalustrade(parent, { w: mainAisleD - 0.12, h: 0.42, x: aisleOutX + sx * 0.04, y: wallBaseY + aisleH + 0.06, z: mainAisleZ, ry: ryOut, step: 0.88, trimMat: CATHEDRAL_TRIM });
    // Steiles Schiefer-Pultdach auf dem Seitenschiff
    kit.slopedRoofSlab(parent, {
      w: aisleW,
      d: mainAisleD + 0.08,
      hBack: aisleRoofTopY + 0.04,
      hFront: wallBaseY + aisleH + 0.08,
      x: aisleCenterX,
      z: mainAisleZ,
      ry: sx > 0 ? 0 : Math.PI,
      roofMat: 'slate',
      trimMat: CATHEDRAL_TRIM,
      thickness: 0.16,
      overhangFront: 0.20,
      endCaps: false,
      uv: 1.75,
    });

    // Obere Trauf-Balustrade entlang des Hochschiffs (zwischen Turm und Querhaus)
    kit.gothicBalustrade(parent, { w: mainAisleD - 0.10, h: 0.44, x: sx * (naveW * 0.5 + 0.06), y: eavesY + 0.02, z: mainAisleZ, ry: ryOut, step: 0.88, trimMat: CATHEDRAL_TRIM });

    // Chor-Seitenschiff (verbindet Querhaus nahtlos mit dem Chorumgang)
    kit.box(parent, aisleW + 0.18, terraceH + plinthH, choirAisleD + 0.22, CATHEDRAL_TRIM, { x: aisleCenterX, y: 0, z: choirAisleZ, uv: 2.0, baseDark: 0.70 });
    kit.weatheredBox(parent, aisleW, aisleH, choirAisleD + 0.16, CATHEDRAL_STONE, { x: aisleCenterX, y: wallBaseY, z: choirAisleZ, uv: 2.1, baseDark: 0.72, midBright: 0.96, underEaveDark: 0.62 });
    kit.cornice(parent, { w: aisleW, d: choirAisleD, h: 0.20, overhang: 0.14, y: wallBaseY + aisleH - 0.12, x: aisleCenterX, z: choirAisleZ, mat: CATHEDRAL_TRIM, uv: 2.0 });
    kit.slopedRoofSlab(parent, {
      w: aisleW,
      d: choirAisleD + 0.16,
      hBack: aisleRoofTopY + 0.04,
      hFront: wallBaseY + aisleH + 0.08,
      x: aisleCenterX,
      z: choirAisleZ,
      ry: sx > 0 ? 0 : Math.PI,
      roofMat: 'slate',
      trimMat: CATHEDRAL_TRIM,
      thickness: 0.16,
      overhangFront: 0.18,
      endCaps: false,
      uv: 1.75,
    });

    // 3. Querhaus-Stirnfassaden (links & rechts): Eckpfeiler mit Fialen & Wasserspeiern, Portal, große Rosette, Giebel-Okulus
    const tx = sx * transHalfW;
    for (const sz of [-1, 1] as const) {
      const bz = crossZ + sz * (transD * 0.5 + 0.05);
      kit.box(parent, 0.58, naveH + 0.58, 0.58, CATHEDRAL_TRIM, { x: tx + sx * 0.10, y: wallBaseY, z: bz, uv: 1.8, baseDark: 0.74, topDark: 0.94 });
      kit.pinnacle(parent, {
        x: tx + sx * 0.10,
        y: eavesY + 0.56,
        z: bz,
        w: 0.42,
        shaftH: 1.40,
        spireH: 2.15,
        crockets: false,
        mat: CATHEDRAL_TRIM,
        shaftMat: CATHEDRAL_STONE,
      });
      // Gotischer Wasserspeier an jeder der 4 äußeren Querhaus-Ecken
      kit.gargoyle(parent, {
        x: tx + sx * 0.34,
        y: eavesY - 0.05,
        z: bz + sz * 0.14,
        ry: ryOut - sx * sz * 0.45,
        scale: 0.72,
        mat: CATHEDRAL_TRIM,
      });
    }
    kit.pointedPortal(parent, {
      w: 1.86,
      h: 3.15,
      x: tx,
      y: wallBaseY,
      z: crossZ,
      ry: ryOut,
      depth: 0.62,
      orders: 2,
      doubleDoor: false,
      jambStatues: 2,
      gableH: 1.32,
      trimMat: CATHEDRAL_TRIM,
      wallMat: CATHEDRAL_STONE,
    });
    kit.gothicRoseWindow(parent, {
      radius: 1.18,
      x: tx + sx * 0.06,
      y: wallBaseY + 7.15,
      z: crossZ,
      ry: ryOut,
      spokes: 12,
      pointedHood: true,
      trimMat: CATHEDRAL_TRIM,
      glassMat: glass.rose,
    });
    // Kleines leuchtendes Buntglas-Okulus im Querhaus-Giebel über der Rosette (wie in der Vorlage!)
    kit.place(parent, new THREE.TorusGeometry(0.38, 0.055, 4, 12), CATHEDRAL_TRIM, {
      x: tx + sx * 0.08,
      y: eavesY + roofH * 0.42,
      z: crossZ,
      ry: ryOut,
      baseDark: 0.92,
    });
    kit.place(parent, new THREE.CircleGeometry(0.34, 12), glass.rose, {
      x: tx + sx * 0.06,
      y: eavesY + roofH * 0.42,
      z: crossZ,
      ry: ryOut,
      shadow: false,
    });
    kit.gothicBalustrade(parent, { w: transD - 0.44, h: 0.42, x: tx + sx * 0.12, y: eavesY + 0.04, z: crossZ, ry: ryOut, step: 0.62, trimMat: CATHEDRAL_TRIM });
  }

  // 4. Steiles gotisches Kreuz-Satteldach aus gedecktem Schiefer (endet bündig an der Turm-Rückwand)
  kit.crossGableRoof(parent, {
    naveW,
    naveFront: towerBackZ + 0.16,
    naveBack: choirEndZ,
    transLeft: -transHalfW,
    transRight: transHalfW,
    crossZ,
    h: roofH,
    y: eavesY,
    roofMat: 'slate',
    trimMat: CATHEDRAL_TRIM,
    gableMat: CATHEDRAL_STONE,
    ridgeMat: 'slateLead',
    overhang: 0.20,
    thickness: 0.18,
    dormers: false,
    crosses: true,
    finials: false,
    frontGable: false,
    backGable: false,
    ridgeCrest: true,
    uv: 1.75,
  });

  // 5. Polygonaler Chorabschluss mit Chorumgang und 5-teiligem Kapellenkranz (`chevet`)
  kit.chevet(parent, {
    choirW: naveW,
    choirEndZ,
    terraceH,
    plinthH,
    eavesY,
    ridgeY,
    aisleH,
    aisleRoofTopY,
    chapelCount: 5,
    ambW: 1.05,
    chapelR: 0.88,
    chapelRoofH: 1.85,
    wallMat: CATHEDRAL_STONE,
    trimMat: CATHEDRAL_TRIM,
    roofMat: 'slate',
    ridgeMat: 'slateLead',
  });

  // 6. Abschnitt B – Gotisches Strebewerk (Strebepfeiler, Fialen mit Kreuzblumen, doppelte offene Strebebögen, Wasserspeier)
  //    & hohe Lanzettfenster mit Maßwerk rund um Langhaus, Querhaus, Chor & Kapellenkranz!
  buildKathedraleButtressesAndWindows(kit, parent, d, glass, {
    towerBackZ,
    transFrontZ,
    transBackZ,
    bayD,
  });
}

/**
 * Abschnitt B (getrennt & modular):
 * - Zweistufiges Strebewerk mit abgetreppten Strebepfeilern, hohen Fialen + Kreuzblumen, doppelten offenen Strebebögen
 *   zum Obergaden und Wasserspeiern an Langhaus, Chor-Seitenschiffen & polygonalem Chor.
 * - Hohe Lanzettfenster mit gotischem Maßwerk & farbigem Buntglas (Langhaus-Obergaden, Seitenschiffe, Querhaus, Chor & Kapellenkranz).
 */
function buildKathedraleButtressesAndWindows(
  kit: BauKit,
  parent: THREE.Group,
  d: CathedralDims,
  glass: CathedralGlassSet,
  geom: { towerBackZ: number; transFrontZ: number; transBackZ: number; bayD: number },
) {
  const { wallBaseY, naveW, aisleW, aisleH, aisleRoofTopY, naveBays, crossZ, transD, transHalfW, choirEndZ } = d;
  const { towerBackZ, transBackZ, bayD } = geom;
  const naveHalfW = naveW * 0.5; // 1.80 m
  const aisleOutAbsX = naveHalfW + aisleW; // 3.85 m

  // A. Langhaus-Strebewerk & -Lanzettfenster (beide Flanken: 6 doppelte Strebebogen-Joche + 7+7 Lanzettfenster je Seite)
  for (const sx of [-1, 1] as const) {
    const ryOut = sx > 0 ? Math.PI / 2 : -Math.PI / 2;

    // 6 freistehende Hochgotik-Strebewerks-Joche zwischen den 7 Langhaus-Jochen
    for (let b = 1; b < naveBays; b++) {
      const bz = towerBackZ - b * bayD;
      kit.flyingButtress(parent, {
        x: sx * naveHalfW,
        y: wallBaseY,
        z: bz,
        ry: ryOut,
        span: aisleW,
        pierW: 0.52,
        pierD: 1.08,
        pierH: 8.15,
        archLowY: 7.45,
        archHighY: 9.25,
        doubleTier: true,
        tierDrop: 1.48,
        pinnacle: true,
        pinnacleShaftH: 1.38,
        pinnacleSpireH: 2.30,
        gargoyle: true,
        wallMat: CATHEDRAL_STONE,
        trimMat: CATHEDRAL_TRIM,
      });
    }

    // 7 hohe Obergaden-Maßwerkfenster & 7 Seitenschiff-Lanzettfenster je Langhaus-Flanke
    for (let b = 0; b < naveBays; b++) {
      const wz = towerBackZ - (b + 0.5) * bayD;
      // Großes Obergaden-Zweibahnfenster mit Maßwerk-Okulus (direkt zwischen den Strebebögen auf dem Gesims)
      kit.lancetWindow(parent, {
        w: 1.16,
        h: 2.40,
        x: sx * (naveHalfW - 0.01),
        y: aisleRoofTopY + 0.30,
        z: wz,
        ry: ryOut,
        depth: 0.20,
        bays: 2,
        hood: true,
        sill: false,
        trimMat: CATHEDRAL_TRIM,
        glassMat: glass.lancet,
      });
      // Hohes schlankes Seitenschiff-Lanzettfenster zwischen den Strebepfeilern
      kit.lancetWindow(parent, {
        w: 0.94,
        h: 3.35,
        x: sx * (aisleOutAbsX - 0.01),
        y: wallBaseY + 0.55,
        z: wz,
        ry: ryOut,
        depth: 0.20,
        bays: 2,
        hood: true,
        trimMat: CATHEDRAL_TRIM,
        glassMat: glass.lancet,
      });
    }

    // B. Chor-Seitenschiffe (2 Joche zwischen Querhaus-Rückwand und Apsis): Strebewerk + Fenster
    const choirMidZ = (transBackZ + choirEndZ) * 0.5; // -7.80
    for (const cz of [choirMidZ, choirEndZ + 0.10]) {
      kit.flyingButtress(parent, {
        x: sx * naveHalfW,
        y: wallBaseY,
        z: cz,
        ry: ryOut,
        span: aisleW,
        pierW: 0.48,
        pierD: 0.96,
        pierH: 7.95,
        archLowY: 7.35,
        archHighY: 9.15,
        doubleTier: true,
        tierDrop: 1.45,
        pinnacle: true,
        pinnacleShaftH: 1.32,
        pinnacleSpireH: 2.15,
        gargoyle: true,
        wallMat: CATHEDRAL_STONE,
        trimMat: CATHEDRAL_TRIM,
      });
    }
    for (const wz of [(transBackZ + choirMidZ) * 0.5, (choirMidZ + choirEndZ) * 0.5]) {
      kit.lancetWindow(parent, {
        w: 1.06,
        h: 2.40,
        x: sx * (naveHalfW - 0.01),
        y: aisleRoofTopY + 0.30,
        z: wz,
        ry: ryOut,
        depth: 0.18,
        bays: 2,
        hood: true,
        sill: false,
        trimMat: CATHEDRAL_TRIM,
        glassMat: glass.lancet,
      });
      kit.lancetWindow(parent, {
        w: 0.88,
        h: 3.25,
        x: sx * (aisleOutAbsX - 0.01),
        y: wallBaseY + 0.55,
        z: wz,
        ry: ryOut,
        depth: 0.18,
        bays: 2,
        hood: true,
        trimMat: CATHEDRAL_TRIM,
        glassMat: glass.lancet,
      });
    }

    // C. Querhaus-Seitenflanken (außerhalb des Langhaus-Seitenschiffs: Obergaden- + Erdgeschoss-Lanzetten vorn & hinten)
    const transSideX = sx * ((aisleOutAbsX + transHalfW) * 0.5); // ±4.70 m
    for (const sz of [-1, 1] as const) {
      const fz = crossZ + sz * (transD * 0.5 - 0.01);
      const ryFace = sz > 0 ? 0 : Math.PI;
      kit.lancetWindow(parent, {
        w: 1.08,
        h: 2.40,
        x: transSideX,
        y: aisleRoofTopY + 0.30,
        z: fz,
        ry: ryFace,
        depth: 0.20,
        bays: 2,
        hood: true,
        trimMat: CATHEDRAL_TRIM,
        glassMat: glass.lancet,
      });
      kit.lancetWindow(parent, {
        w: 0.92,
        h: 3.35,
        x: transSideX,
        y: wallBaseY + 0.55,
        z: fz,
        ry: ryFace,
        depth: 0.20,
        bays: 2,
        hood: true,
        trimMat: CATHEDRAL_TRIM,
        glassMat: glass.lancet,
      });
    }
  }

  // D. Polygonaler Chorabschluss (Apsis) & Kapellenkranz: radiale Strebebögen mit Fialen + Buntglas-Lanzetten
  const apseR = naveHalfW / Math.cos(Math.PI / 8); // ~1.95 m
  const ambW = 1.05;
  const ambR = apseR + ambW; // ~3.00 m
  const chapelR = 0.88;
  const ringR = ambR + chapelR * 0.42;

  // 4 radiale Chor-Strebebögen mit schlanken hohen Fialen auf dem Chorumgangs-Rand (erhöhen maxRadius nicht!)
  for (const cOff of [-3 * Math.PI / 8, -Math.PI / 8, Math.PI / 8, 3 * Math.PI / 8]) {
    const ca = Math.PI + cOff;
    kit.flyingButtress(parent, {
      x: Math.sin(ca) * apseR,
      y: wallBaseY,
      z: choirEndZ + Math.cos(ca) * apseR,
      ry: ca,
      span: ambW + 0.04,
      pierW: 0.40,
      pierD: 0.68,
      pierH: 7.75,
      archLowY: 7.25,
      archHighY: 9.10,
      doubleTier: false,
      pinnacle: true,
      pinnacleShaftH: 1.25,
      pinnacleSpireH: 2.05,
      gargoyle: true,
      wallMat: CATHEDRAL_STONE,
      trimMat: CATHEDRAL_TRIM,
    });
  }

  // 3 hohe Obergaden-Lanzettfenster an den rückwärtigen Facetten der Chorapsis
  const apseFlatR = apseR * Math.cos(Math.PI / 8);
  for (const aOff of [-Math.PI / 4, 0, Math.PI / 4]) {
    const aa = Math.PI + aOff;
    kit.lancetWindow(parent, {
      w: 0.96,
      h: 2.38,
      x: Math.sin(aa) * (apseFlatR - 0.01),
      y: aisleRoofTopY + 0.30,
      z: choirEndZ + Math.cos(aa) * (apseFlatR - 0.01),
      ry: aa,
      depth: 0.18,
      bays: 2,
      hood: true,
      sill: false,
      trimMat: CATHEDRAL_TRIM,
      glassMat: glass.lancet,
    });
  }

  // 5 hohe schlanke Buntglas-Lanzetten an den Außenfacetten der 5 Kranzkapellen
  const chapelH = aisleH * 0.86;
  const chapelFlatR = chapelR * Math.cos(Math.PI / 6);
  for (let i = 0; i < 5; i++) {
    const frac = i / 4 - 0.5;
    const ang = Math.PI + frac * (Math.PI * 0.86);
    const cx = Math.sin(ang) * ringR;
    const czPos = choirEndZ + Math.cos(ang) * ringR;
    kit.lancetWindow(parent, {
      w: 0.64,
      h: Math.min(2.62, chapelH - 0.95),
      x: cx + Math.sin(ang) * (chapelFlatR - 0.01),
      y: wallBaseY + 0.48,
      z: czPos + Math.cos(ang) * (chapelFlatR - 0.01),
      ry: ang,
      depth: 0.15,
      bays: 1,
      hood: false,
      trimMat: CATHEDRAL_TRIM,
      glassMat: glass.lancet,
    });
  }
}

/** Monumentale gotische Westfassade: 3 Portale mit Figurengewände, Rosette, Königsgalerie, 2 hohe Türme & lange Maßwerkhelme. */
function buildKathedraleWestFacade(kit: BauKit, parent: THREE.Group, d: CathedralDims, glass: CathedralGlassSet, stage: number) {
  const { terraceH, plinthH, wallBaseY, frontZ, towerW, towerD, towerCenterX, towerTopY, ridgeY } = d;
  const towerBackZ = frontZ - towerD; // +10.20
  const towerMidZ = (frontZ + towerBackZ) * 0.5; // +11.475
  const centerBayW = (towerCenterX - towerW * 0.5) * 2; // 2.70 m
  const totalFacadeW = towerCenterX * 2 + towerW; // 8.00 m

  // 1. Sockel & Mittelbau der Westfassade (reicht bis hinter die Königsgalerie & trägt den Westgiebel)
  const centerTopY = 12.35;
  kit.box(parent, totalFacadeW + 0.50, terraceH + plinthH, towerD + 0.48, CATHEDRAL_TRIM, { y: 0, z: towerMidZ, uv: 2.0, baseDark: 0.70 });
  kit.weatheredBox(parent, centerBayW + 0.34, centerTopY - wallBaseY, towerD - 0.08, CATHEDRAL_STONE, { y: wallBaseY, z: towerMidZ - 0.04, uv: 2.1, baseDark: 0.74, midBright: 0.96, underEaveDark: 0.62 });

  // 2. Zwei schlanke, hoch aufragende quadratische Westtürme (geschichtet mit Regenspuren unter jedem Turmgesims!)
  const towerH = towerTopY - wallBaseY; // 15.50 m
  const towerTiers: Array<[number, number]> = [
    [wallBaseY, 5.65],
    [5.65, 10.15],
    [10.15, 12.15],
    [12.15, towerTopY],
  ];
  for (const sx of [-1, 1] as const) {
    const tx = sx * towerCenterX;
    for (const [y0, y1] of towerTiers) {
      kit.weatheredBox(parent, towerW, y1 - y0, towerD, CATHEDRAL_STONE, {
        x: tx,
        y: y0,
        z: towerMidZ,
        uv: 2.1,
        baseDark: y0 === wallBaseY ? 0.70 : 0.84,
        midBright: 0.97,
        underEaveDark: 0.56,
      });
    }

    // Kräftige horizontale Turmgesimse gliedern die Geschosse (Portal-, Rosetten-, Königsgalerie- & Schallarkaden-Zone)
    for (const gy of [5.65, 10.15, 12.15]) {
      kit.cornice(parent, { w: towerW + 0.08, d: towerD + 0.08, h: 0.22, overhang: 0.15, x: tx, y: gy, z: towerMidZ, mat: CATHEDRAL_TRIM, stepped: false, uv: 2.0 });
    }
    // Auskragendes oberes Turm-Kranzgesims + umlaufende durchbrochene Maßwerk-Balustrade
    kit.cornice(parent, { w: towerW + 0.12, d: towerD + 0.12, h: 0.32, overhang: 0.24, x: tx, y: towerTopY - 0.28, z: towerMidZ, mat: CATHEDRAL_TRIM, stepped: true, uv: 2.0 });
    for (let side = 0; side < 4; side++) {
      const ry = side * (Math.PI / 2);
      const isZFace = side === 0 || side === 2;
      const dist = (isZFace ? towerD : towerW) * 0.5 + 0.12;
      const span = (isZFace ? towerW : towerD) + 0.10;
      kit.gothicBalustrade(parent, {
        w: span,
        h: 0.50,
        x: tx + Math.sin(ry) * dist,
        y: towerTopY + 0.02,
        z: towerMidZ + Math.cos(ry) * dist,
        ry,
        step: 0.74,
        trimMat: CATHEDRAL_TRIM,
      });
    }

    // 4 abgestufte Eck-Strebepfeiler an jedem Westturm (mit Zwischen-Fialen & Wasserspeiern an den äußeren Turmecken)
    const bxOff = towerW * 0.5 - 0.04;
    const bzOff = towerD * 0.5 - 0.04;
    for (const cx of [-1, 1] as const) {
      for (const cz of [-1, 1] as const) {
        const px = tx + cx * bxOff;
        const pz = towerMidZ + cz * bzOff;
        kit.box(parent, 0.52, 8.95, 0.52, CATHEDRAL_TRIM, { x: px + cx * 0.11, y: wallBaseY, z: pz + cz * 0.11, uv: 1.8, baseDark: 0.74, topDark: 0.94 });
        kit.box(parent, 0.38, towerH - 8.80, 0.38, CATHEDRAL_TRIM, { x: px + cx * 0.08, y: wallBaseY + 8.80, z: pz + cz * 0.08, uv: 1.8, baseDark: 0.80, topDark: 0.96 });
        if (cz > 0) {
          kit.pinnacle(parent, {
            x: px + cx * 0.16,
            y: 5.80,
            z: pz + 0.24,
            w: 0.26,
            shaftH: 0.65,
            spireH: 0.95,
            crockets: false,
            mat: CATHEDRAL_TRIM,
            shaftMat: CATHEDRAL_STONE,
          });
        }
        // Wasserspeier an den 2 äußeren Ecken jedes Westturms direkt unter dem Kranzgesims
        if (cx === sx) {
          kit.gargoyle(parent, {
            x: px + cx * 0.20,
            y: towerTopY - 0.24,
            z: pz + cz * 0.20,
            ry: Math.atan2(cx, cz),
            scale: 0.66,
            mat: CATHEDRAL_TRIM,
          });
        }
      }
    }

    // Seitliches Spitzbogenportal (unter jedem Westturm) mit tiefem Trichter, Figurengewände & Wimperg
    kit.pointedPortal(parent, {
      w: 1.72,
      h: 3.32,
      x: tx,
      y: wallBaseY,
      z: frontZ,
      depth: 0.74,
      orders: 2,
      doubleDoor: false,
      jambStatues: 2,
      gableH: 1.48,
      trimMat: CATHEDRAL_TRIM,
      wallMat: CATHEDRAL_STONE,
    });

    // Mittleres Turmgeschoss (Rosetten-Ebene): gotisches Zweibahn-Spitzbogenfenster vorn & seitlich (mit Buntglas!)
    kit.pointedArch(parent, {
      w: 1.48,
      h: 2.95,
      x: tx,
      y: 6.45,
      z: frontZ - 0.02,
      depth: 0.26,
      orders: 1,
      fill: 'glass',
      tracery: 'double',
      gable: true,
      gableH: 0.85,
      crockets: false,
      trimMat: CATHEDRAL_TRIM,
      glassMat: glass.lancet,
    });
    kit.pointedArch(parent, {
      w: 1.42,
      h: 2.90,
      x: tx + sx * (towerW * 0.5 - 0.02),
      y: 6.45,
      z: towerMidZ,
      ry: sx > 0 ? Math.PI / 2 : -Math.PI / 2,
      depth: 0.24,
      orders: 1,
      fill: 'glass',
      tracery: 'double',
      gable: false,
      trimMat: CATHEDRAL_TRIM,
      glassMat: glass.lancet,
    });

    // Seitliches Spitzbogenfenster im unteren Turmgeschoss (außen, mit Buntglas!)
    kit.pointedArch(parent, {
      w: 1.24,
      h: 2.95,
      x: tx + sx * (towerW * 0.5 - 0.02),
      y: wallBaseY + 0.65,
      z: towerMidZ,
      ry: sx > 0 ? Math.PI / 2 : -Math.PI / 2,
      depth: 0.22,
      orders: 1,
      fill: 'glass',
      tracery: 'lancet',
      gable: false,
      trimMat: CATHEDRAL_TRIM,
      glassMat: glass.lancet,
    });

    // Königsgalerie-Fortsetzung auf Turmvorderseite & äußerer Turmseite (wie in der Vorlage!)
    kit.kingGallery(parent, {
      w: towerW - 0.52,
      h: 1.68,
      count: 4,
      x: tx,
      y: 10.32,
      z: frontZ + 0.04,
      depth: 0.26,
      withBalustrade: false,
      trimMat: CATHEDRAL_TRIM,
      backMat: CATHEDRAL_STONE,
    });
    kit.kingGallery(parent, {
      w: towerD - 0.50,
      h: 1.68,
      count: 3,
      x: tx + sx * (towerW * 0.5 + 0.02),
      y: 10.32,
      z: towerMidZ,
      ry: sx > 0 ? Math.PI / 2 : -Math.PI / 2,
      depth: 0.24,
      withBalustrade: false,
      trimMat: CATHEDRAL_TRIM,
      backMat: CATHEDRAL_STONE,
    });

    // Hohes Glockengeschoss (`Schallarkaden`): je 2 hohe schlanke gepaarte Spitzbogen-Schallöffnungen an ALLEN 4 Turmseiten
    for (let side = 0; side < 4; side++) {
      const ry = side * (Math.PI / 2);
      const isZFace = side === 0 || side === 2;
      const nx = Math.sin(ry);
      const nz = Math.cos(ry);
      const txDir = Math.cos(ry);
      const tzDir = -Math.sin(ry);
      const faceDist = (isZFace ? towerD : towerW) * 0.5 - 0.02;
      const pairSep = isZFace ? 0.50 : 0.47;
      const archW = isZFace ? 0.78 : 0.74;
      kit.box(parent, 0.18, 3.85, 0.22, CATHEDRAL_TRIM, {
        x: tx + nx * (faceDist + 0.04),
        y: 12.50,
        z: towerMidZ + nz * (faceDist + 0.04),
        ry,
        baseDark: 0.84,
      });
      const isInnerOrBack = side === 2 || (sx > 0 && side === 3) || (sx < 0 && side === 1);
      for (const pairOff of [-pairSep, pairSep] as const) {
        const isFrontOuterFlankBell = !isZFace && !isInnerOrBack && tzDir * pairOff > 0;
        const hasBellOpening = side === 0 || isFrontOuterFlankBell;
        kit.pointedArch(parent, {
          w: archW,
          h: 3.75,
          archH: 0.78,
          x: tx + nx * faceDist + txDir * pairOff,
          y: 12.50,
          z: towerMidZ + nz * faceDist + tzDir * pairOff,
          ry,
          depth: 0.24,
          orders: 1,
          fill: 'louver',
          slats: hasBellOpening ? 3 : isInnerOrBack ? 3 : 5,
          louverMaxFrac: hasBellOpening ? 0.44 : 1.0,
          tracery: 'none',
          gable: false,
          trimMat: CATHEDRAL_TRIM,
          louverMat: 'slateLead',
        });
      }
    }

    // Hoher, schlanker durchbrochener Maßwerkhelm auf jedem Westturm (getrennt & austauschbar!)
    buildKathedraleSpire(kit, parent, tx, towerTopY, towerMidZ, Math.min(towerW, towerD) + 0.08, stage);
  }

  // 3. Mittelbau der Westfassade: Großes Hauptportal, Rosette, Königsgalerie & steiler Westgiebel
  kit.pointedPortal(parent, {
    w: 2.38,
    h: 3.92,
    x: 0,
    y: wallBaseY,
    z: frontZ,
    depth: 0.92,
    orders: 3,
    doubleDoor: true,
    jambStatues: 3,
    gableH: 1.82,
    trimMat: CATHEDRAL_TRIM,
    wallMat: CATHEDRAL_STONE,
  });

  // Gesimsband über der Portalzone
  kit.cornice(parent, { w: centerBayW + 0.20, d: 0.48, h: 0.22, overhang: 0.14, y: 5.65, z: frontZ + 0.04, mat: CATHEDRAL_TRIM, stepped: false, uv: 2.0 });

  // Große zentrale gotische Maßwerk-Rosette mit Spitzbogen-Überfangbogen (radiales Buntglas!)
  kit.gothicRoseWindow(parent, {
    radius: 1.24,
    x: 0,
    y: 8.15,
    z: frontZ + 0.04,
    spokes: 12,
    pointedHood: true,
    trimMat: CATHEDRAL_TRIM,
    glassMat: glass.rose,
  });

  // Zentrale Königsgalerie (7 Königsstatuen in Spitzbogennischen + durchbrochene Balustrade)
  kit.kingGallery(parent, {
    w: centerBayW - 0.10,
    h: 1.72,
    count: 7,
    x: 0,
    y: 10.32,
    z: frontZ + 0.04,
    depth: 0.30,
    withBalustrade: true,
    trimMat: CATHEDRAL_TRIM,
    backMat: CATHEDRAL_STONE,
  });

  // Steiler gotischer Westgiebel über der Königsgalerie + sauber dahinter zurückgesetztes Schiefer-Verbindungsdach
  const gableBaseY = 12.22;
  const gableH = ridgeY - gableBaseY + 0.24; // ~2.82 m
  const gableHalfW = centerBayW * 0.5 + 0.08;
  const gShape = new THREE.Shape();
  gShape.moveTo(-gableHalfW, 0);
  gShape.lineTo(gableHalfW, 0);
  gShape.lineTo(0, gableH);
  gShape.closePath();
  const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: 0.38, bevelEnabled: false });
  applyTriplanarUV(gGeo, 1.8);
  kit.place(parent, gGeo, CATHEDRAL_STONE, { y: gableBaseY, z: frontZ - 0.34, baseDark: 0.86, topDark: 0.98 });

  // Schiefer-Verbindungsdach exakt hinter dem Westgiebel (null Überstand vor oder über dem Giebel!)
  const saddleFrontZ = frontZ - 0.38;
  const saddleBackZ = towerBackZ + 0.08;
  const saddleD = saddleFrontZ - saddleBackZ;
  const saddleZ = (saddleFrontZ + saddleBackZ) * 0.5;
  for (const sx of [-1, 1] as const) {
    kit.slopedRoofSlab(parent, {
      w: gableHalfW - 0.05,
      d: saddleD,
      hBack: ridgeY - 0.12,
      hFront: gableBaseY - 0.16,
      x: sx * ((gableHalfW - 0.05) * 0.5),
      z: saddleZ,
      ry: sx > 0 ? 0 : Math.PI,
      roofMat: 'slate',
      trimMat: CATHEDRAL_TRIM,
      thickness: 0.15,
      overhangFront: 0.02,
      endCaps: false,
      uv: 1.75,
    });
  }
  kit.box(parent, 0.20, 0.16, saddleD + 0.14, 'slateLead', { y: ridgeY - 0.02, z: saddleZ, uv: 1.6 });

  const slopeLen = Math.hypot(gableHalfW + 0.10, gableH + 0.10);
  const slopeAng = Math.atan2(gableH, gableHalfW);
  for (const sx of [-1, 1] as const) {
    const rake = new THREE.BoxGeometry(slopeLen, 0.20, 0.30);
    applyWorldBoxUV(rake, slopeLen, 0.20, 0.30, 1.6);
    kit.place(parent, rake, CATHEDRAL_TRIM, {
      x: sx * (gableHalfW * 0.5),
      y: gableBaseY + gableH * 0.5 + 0.05,
      z: frontZ - 0.04,
      rz: -sx * slopeAng,
      baseDark: 0.92,
    });
    for (let c = 1; c <= 4; c++) {
      const frac = c / 5;
      kit.box(parent, 0.10, 0.12, 0.10, CATHEDRAL_TRIM, {
        x: sx * (gableHalfW * (1 - frac)),
        y: gableBaseY + gableH * frac + 0.16,
        z: frontZ - 0.02,
        rz: -sx * 0.36,
        baseDark: 0.96,
      });
    }
  }
  kit.place(parent, new THREE.TorusGeometry(0.34, 0.055, 5, 12), CATHEDRAL_TRIM, { y: gableBaseY + gableH * 0.40, z: frontZ + 0.08, baseDark: 0.94 });
  kit.place(parent, new THREE.CircleGeometry(0.29, 10), glass.rose, { y: gableBaseY + gableH * 0.40, z: frontZ + 0.05, shadow: false });
  kit.cyl(parent, 0.032, 0.075, 0.65, 5, CATHEDRAL_TRIM, { y: gableBaseY + gableH + 0.04, z: frontZ - 0.04, baseDark: 0.96 });
  kit.box(parent, 0.34, 0.075, 0.075, CATHEDRAL_TRIM, { y: gableBaseY + gableH + 0.46, z: frontZ - 0.04, baseDark: 0.98 });
}

/**
 * Gotische Kathedrale (`r_cathedral`, Wunder Epoche 5):
 * Liest das Zeitalter (`age`, Standard 5). Derzeit Stufe 1 für Epoche ≥ 5 (spätere Ausbauten E7/E10 setzen modular auf).
 */
function buildKathedrale(kit: BauKit, daylight: DaylightState, anims: Anim[], _tier = 1, age = 5): THREE.Group {
  const g = new THREE.Group();
  // Stufe nach Epoche (vorerst überall Stufe 1; ab E7/E10 erweiterbar über stage = age >= 10 ? 3 : age >= 7 ? 2 : 1)
  const stage = age >= 5 ? 1 : 1;
  const glass = kathedraleGlassMats(stage);

  buildKathedraleBody(kit, g, CATHEDRAL_DIMS, glass);
  buildKathedraleFleche(kit, g, CATHEDRAL_DIMS, stage);
  buildKathedraleWestFacade(kit, g, CATHEDRAL_DIMS, glass, stage);

  // Warmes Innenlicht durch die Buntglasfenster bei Nacht (weich über Strebewerk & Westfassade ohne harte Hotspots)
  addStainedGlassNightLight(g, kit, daylight, anims, {
    lights: [
      { x: 0, y: 8.2, z: CATHEDRAL_DIMS.frontZ + 3.8, color: 0xffc070, intensity: 3.2, range: 18 },
      { x: 7.2, y: 7.8, z: 3.6, color: 0xffb45c, intensity: 2.5, range: 18 },
      { x: -7.2, y: 7.8, z: 3.6, color: 0xffb45c, intensity: 2.5, range: 18 },
    ],
    seed: 5,
  });

  // Abschnitt C – Bewegliche Bronzeglocken in den offenen oberen Schallarkaden beider Westtürme (läuten ab und zu!)
  const { frontZ, towerD, towerW, towerCenterX } = CATHEDRAL_DIMS;
  const towerMidZ = frontZ - towerD * 0.5;
  const bellY = 15.62;
  addSwingingBells(g, kit, anims, [
    // 4 Glocken in den vorderen Westturm-Schallarkaden (gut sichtbar & schwingen aus den Spitzbögen)
    { x: -towerCenterX - 0.50, y: bellY, z: frontZ + 0.14, ry: 0, scale: 1.18, phase: 0.25, freq: 3.45 },
    { x: -towerCenterX + 0.50, y: bellY, z: frontZ + 0.14, ry: 0, scale: 1.06, phase: 1.35, freq: 3.85 },
    { x: towerCenterX - 0.50, y: bellY, z: frontZ + 0.14, ry: 0, scale: 1.06, phase: 2.15, freq: 3.85 },
    { x: towerCenterX + 0.50, y: bellY, z: frontZ + 0.14, ry: 0, scale: 1.18, phase: 0.85, freq: 3.45 },
    // 2 Glocken in den vorderen äußeren Turmflanken-Schallarkaden (seitlich gut sichtbar!)
    { x: -(towerCenterX + towerW * 0.5 + 0.12), y: bellY, z: towerMidZ + 0.47, ry: -Math.PI / 2, scale: 1.12, phase: 1.7, freq: 3.65 },
    { x: towerCenterX + towerW * 0.5 + 0.12, y: bellY, z: towerMidZ + 0.47, ry: Math.PI / 2, scale: 1.12, phase: 2.8, freq: 3.65 },
  ]);

  // Abschnitt C – Optional kreisende Tauben rund um die gotischen Westtürme & den Dachreiter (nur bei Tag aktiv)
  addCirclingDoves(g, daylight, anims, {
    centerX: 0,
    centerY: 22.8,
    centerZ: 5.2,
    radiusX: 7.2,
    radiusZ: 9.6,
    count: 7,
    seed: 5,
  });

  return g;
}

/**
 * Austauschbare Ausstattung des Kathedralplatzes (Stufe 1: gotisches Marktkreuz & schmiedeeiserne Laternen;
 * ab E7/E10 gezielt um Gaslaternen oder magische Leuchtstelen erweiterbar).
 */
function buildKathedralePlazaProps(
  kit: BauKit,
  parent: THREE.Group,
  daylight: DaylightState,
  opts: { pH: number; stairCheekTopY: number; stairHalfW: number; stairCheekZ: number; foreFrontZ: number },
  _stage = 1,
) {
  const { pH, stairCheekTopY, stairHalfW, stairCheekZ, foreFrontZ } = opts;

  // Gotisches Marktkreuz / Tabernakel-Hochkreuz auf der Mittelachse des Vorplatzes (wie in vorlage-kathedrale.png!)
  kit.gothicMarketCross(parent, {
    x: 0,
    y: pH,
    z: Math.min(foreFrontZ - 1.55, 19.35),
    scale: 0.98,
    wallMat: CATHEDRAL_STONE,
    trimMat: CATHEDRAL_TRIM,
  });

  // 4 schlanke gotische Platzlaternen (wiederverwenden slateLead + gothicTrim + glassDom → minimalste Drawcalls!)
  for (const sx of [-1, 1] as const) {
    // 2 Laternen flankieren die breite West-Freitreppe direkt auf den Wangenpfeilern
    kit.plazaLantern(parent, {
      x: sx * (stairHalfW + 0.24),
      y: stairCheekTopY,
      z: stairCheekZ,
      h: 2.22,
      withPedestal: false,
      pedMat: CATHEDRAL_TRIM,
      poleMat: 'slateLead',
      capMat: 'slateLead',
      finialMat: 'slateLead',
      glassMat: 'glassDom',
    });
    // 2 Laternen in einer Flucht am vorderen Rand des Kathedral-Vorplatzes
    kit.plazaLantern(parent, {
      x: sx * (stairHalfW + 0.24),
      y: pH,
      z: foreFrontZ - 1.05,
      h: 2.52,
      withPedestal: true,
      pedMat: CATHEDRAL_TRIM,
      poleMat: 'slateLead',
      capMat: 'slateLead',
      finialMat: 'slateLead',
      glassMat: 'glassDom',
    });
  }

  // Sanftes warmes Laternenlicht über Freitreppe & Marktkreuz bei Nacht (0 Mesh-Drawcalls)
  if (daylight.nightGlow > 0.12) {
    const lg = new THREE.Group();
    live(lg);
    const pt = new THREE.PointLight(0xffb662, 3.6 * daylight.nightGlow, 17, 1.5);
    pt.position.set(0, 3.4, 18.2);
    lg.add(pt);
    parent.add(lg);
  }
}

/**
 * Abschnitt C – Gotischer Kathedralplatz im freien Ring (`size: 14, free: 8` → streng `r ≤ 22 m`):
 * - Konturfolgende erhöhte Kalkstein-Plattenterrasse um Westfassade, Strebewerk, Querhaus & Chor-Kapellenkranz
 * - Umlaufende niedrige gotische Brüstungsmauer mit Deckplatten & Eckpfeilern
 * - Breite 5-stufige West-Freitreppe + 2 Seiten-Freitreppen an den Querhausportalen + Portal-Antrittsstufen
 * - Großzügiger gepflasterter Vorplatz mit gotischem Marktkreuz und 4 schmiedeeisernen Platzlaternen.
 */
function buildKathedralePlaza(kit: BauKit, ctx: BauPlazaContext, daylight: DaylightState): THREE.Group {
  const g = new THREE.Group();
  const s = ctx.buildingScale;
  const d = CATHEDRAL_DIMS;
  const tH = 0.94 * s; // Terrasse bettet alle Strebepfeiler-Fundamente (y=0.88) sauber ein & lässt 0,36 m Wandsockel sichtbar
  const pH = 0.16; // Gepflasterter unterer Vorplatz über dem Rasen

  // Breiten folgen CATHEDRAL_DIMS (Westfassade, Querhaus, Kapellenkranz), damit die Terrasse mit dem Bau mitwächst
  const facadeHalfW = d.towerCenterX + d.towerW * 0.5;
  const chevetR = (d.naveW * 0.5) / Math.cos(Math.PI / 8) + 1.05 + 0.88 * 1.42;
  const frontEdgeZ = 15.55 * s;
  const frontHalfW = (facadeHalfW + 2.25) * s;
  const transFrontZ = (d.crossZ + d.transD * 0.5 + 0.85) * s;
  const transBackZ = (d.crossZ - d.transD * 0.5 - 1.30) * s;
  const transTerraceHalfW = (d.transHalfW + 2.40) * s;
  const rearEdgeZ = (d.choirEndZ - chevetR - 1.60) * s;
  const rearHalfW = (chevetR + 1.65) * s;

  // 1. Konturfolgende erhöhte Kalksteinplatten-Terrasse (3 sich sauber überschneidende Platten)
  // Westfront + Langhaus-Strebewerk
  const naveSlabBackZ = -2.20 * s;
  kit.plazaSlab(g, {
    w: frontHalfW * 2,
    d: frontEdgeZ - naveSlabBackZ,
    h: tH + 0.24,
    bevel: 0.22 * s,
    y: -0.24,
    z: (frontEdgeZ + naveSlabBackZ) * 0.5,
    mat: 'gothicPlaza',
    uv: 2.15,
  });
  // Querhaus-Terrasse
  kit.plazaSlab(g, {
    w: transTerraceHalfW * 2,
    d: transFrontZ - transBackZ,
    h: tH + 0.24,
    bevel: 0.28 * s,
    y: -0.24,
    z: d.crossZ * s,
    mat: 'gothicPlaza',
    uv: 2.15,
  });
  // Chor- & Kapellenkranz-Terrasse hinten (abgefast entsprechend dem polygonalen Chorumgang)
  const rearSlabFrontZ = transBackZ + 0.65 * s;
  kit.plazaSlab(g, {
    w: rearHalfW * 2,
    d: rearSlabFrontZ - rearEdgeZ,
    h: tH + 0.24,
    bevel: 2.05 * s,
    y: -0.24,
    z: (rearSlabFrontZ + rearEdgeZ) * 0.5,
    mat: 'gothicPlaza',
    uv: 2.15,
  });

  // 2. Saubere 2-stufige Portal-Antritte von der Terrasse (tH = 0.94 m) nahtlos an die Portalschwellen (wallBaseY = 1.30 m)
  const portalStepH = Math.max(0.18, d.wallBaseY * s - tH);
  kit.grandStairs(g, {
    w: (facadeHalfW * 2 - 0.05) * s,
    h: portalStepH,
    depth: 0.96 * s,
    count: 2,
    y: tH,
    z: (d.frontZ + 0.52) * s,
    stepMat: CATHEDRAL_TRIM,
    cheeks: false,
    spread: 0.12,
  });
  for (const sx of [-1, 1] as const) {
    kit.grandStairs(g, {
      w: 2.40 * s,
      h: portalStepH,
      depth: 0.68 * s,
      count: 2,
      x: sx * (d.transHalfW + 0.40) * s,
      y: tH,
      z: d.crossZ * s,
      ry: sx > 0 ? Math.PI / 2 : -Math.PI / 2,
      stepMat: CATHEDRAL_TRIM,
      cheeks: false,
      spread: 0.08,
    });
  }

  // 3. Umlaufende niedrige gotische Brüstungsmauer mit Deckplatten & Eckpfeilern
  const stairHalfW = (facadeHalfW - 0.05) * s;
  const paraH = 0.48 * s;
  const paraTh = 0.30 * s;
  const sideGapHalf = 1.55 * s;
  for (const sx of [-1, 1] as const) {
    // Westfront-Flanke entlang Langhaus-Strebewerk bis vor die Querhaus-Seitentreppe
    kit.plazaParapet(
      g,
      [
        [sx * (stairHalfW + 0.48), frontEdgeZ - 0.16],
        [sx * (frontHalfW - 0.16), frontEdgeZ - 0.16],
        [sx * (frontHalfW - 0.16), transFrontZ - 0.16],
        [sx * (transTerraceHalfW - 0.16), transFrontZ - 0.16],
        [sx * (transTerraceHalfW - 0.16), d.crossZ * s + sideGapHalf],
      ],
      {
        y: tH,
        h: paraH,
        thickness: paraTh,
        wallMat: CATHEDRAL_STONE,
        capMat: CATHEDRAL_TRIM,
        piers: true,
        pierHeight: paraH + 0.12 * s,
        pierWidth: paraTh + 0.16 * s,
      },
    );
    // Ab hinter der Querhaus-Seitentreppe um Chor & Kapellenkranz
    kit.plazaParapet(
      g,
      [
        [sx * (transTerraceHalfW - 0.16), d.crossZ * s - sideGapHalf],
        [sx * (transTerraceHalfW - 0.16), transBackZ + 0.16],
        [sx * (rearHalfW - 0.16), transBackZ + 0.16],
        [sx * (rearHalfW - 0.16), rearEdgeZ + 1.98 * s],
        [sx * (rearHalfW - 1.98 * s), rearEdgeZ + 0.16],
      ],
      {
        y: tH,
        h: paraH,
        thickness: paraTh,
        wallMat: CATHEDRAL_STONE,
        capMat: CATHEDRAL_TRIM,
        piers: true,
        pierHeight: paraH + 0.12 * s,
        pierWidth: paraTh + 0.16 * s,
      },
    );
  }
  // Hinteres Brüstungsstück hinter der Chorapsis
  kit.plazaParapet(
    g,
    [
      [-(rearHalfW - 1.98 * s), rearEdgeZ + 0.16],
      [rearHalfW - 1.98 * s, rearEdgeZ + 0.16],
    ],
    {
      y: tH,
      h: paraH,
      thickness: paraTh,
      wallMat: CATHEDRAL_STONE,
      capMat: CATHEDRAL_TRIM,
      piers: false,
    },
  );

  // 4. Breite monumentale 5-stufige West-Freitreppe vor allen 3 Portalen + 2 Querhaus-Seitentreppen
  const stairDepth = 1.82;
  const stairH = Math.max(0.32, tH - pH + 0.04);
  const stairStartZ = frontEdgeZ - 0.14;
  kit.grandStairs(g, {
    w: stairHalfW * 2,
    h: stairH,
    depth: stairDepth,
    count: 5,
    y: pH - 0.04,
    z: stairStartZ,
    stepMat: CATHEDRAL_TRIM,
    cheekMat: CATHEDRAL_TRIM,
    cheeks: true,
  });

  // 2 schlanke 4-stufige Seitentreppen bündig an der Querhaus-Brüstung mit schmalem Stein-Antritt (wie in der Vorlage!)
  for (const sx of [-1, 1] as const) {
    kit.grandStairs(g, {
      w: sideGapHalf * 2 - 0.18,
      h: tH - 0.04,
      depth: 1.08,
      count: 4,
      x: sx * (transTerraceHalfW - 0.10),
      y: 0.04,
      z: d.crossZ * s,
      ry: sx > 0 ? Math.PI / 2 : -Math.PI / 2,
      stepMat: CATHEDRAL_TRIM,
      cheeks: false,
      spread: 0.06,
    });
    kit.plazaSlab(g, {
      w: 0.85,
      d: sideGapHalf * 2 + 0.45,
      h: 0.18,
      bevel: 0.14,
      x: sx * (transTerraceHalfW + 1.05),
      y: -0.10,
      z: d.crossZ * s,
      mat: 'gothicPlaza',
      curb: false,
      uv: 2.15,
      shadow: false,
    });
  }

  // 5. Großzügiger gepflasterter unterer Kathedral-Vorplatz (r_max ≈ 21,7 m < 22 m!)
  const foreBackZ = frontEdgeZ - 0.85;
  const foreFrontZ = Math.min(ctx.maxRadius - 0.90, 21.05);
  const foreW = facadeHalfW * 2 * s + 4.60;
  kit.plazaSlab(g, {
    w: foreW,
    d: foreFrontZ - foreBackZ,
    h: pH + 0.16,
    bevel: 1.65,
    y: -0.16,
    z: (foreFrontZ + foreBackZ) * 0.5,
    mat: 'gothicPlaza',
    curb: true,
    curbMat: CATHEDRAL_TRIM,
    uv: 2.15,
    shadow: false,
  });

  // 6. Platz-Ausstattung (Marktkreuz & 4 gotische Laternen, getrennt & austauschbar für spätere Epochenstufen)
  const stairCheekTopY = (pH - 0.04) + stairH * 0.55 + 0.30 + 0.12;
  buildKathedralePlazaProps(
    kit,
    g,
    daylight,
    {
      pH,
      stairCheekTopY,
      stairHalfW,
      stairCheekZ: stairStartZ + stairDepth - 0.16,
      foreFrontZ,
    },
    1,
  );

  return g;
}

export const BAU_PROBE_SPECS: Record<string, BauProbeSpec> = {
  k_hall: { id: 'halle', slotId: 'k_hall', age: 1, build: buildHalle, fixedScale: true, flipFront: false },
  r_lumber: { id: 'holzfaeller', slotId: 'r_lumber', age: 1, build: buildHolzfaeller },
  r_powerplant: { id: 'kraftwerk', slotId: 'r_powerplant', age: 8, build: buildKraftwerk, earthYard: true },
  k_library: { id: 'bibliothek', slotId: 'k_library', age: 3, build: buildBibliothek, earthYard: true },
  s_forge: { id: 'schmiede', slotId: 's_forge', age: 4, build: buildSchmiede },
  s_pottery: { id: 'toepferei', slotId: 's_pottery', age: 2, build: buildToepferei, earthYard: true },
  k_temple: { id: 'tempel', slotId: 'k_temple', age: 4, build: buildTempel, buildPlaza: buildTempelHof, fixedScale: true, earthYard: true },
  s_windmill: { id: 'windmuehle', slotId: 's_windmill', age: 5, build: buildWindmuehle, earthYard: true },
  r_locoworks: { id: 'lokwerk', slotId: 'r_locoworks', age: 7, build: buildLokwerk, earthYard: true },
  r_cathedral: { id: 'kathedrale', slotId: 'r_cathedral', age: 5, build: buildKathedrale, buildPlaza: buildKathedralePlaza, fixedScale: true },
  r_dome: { id: 'dom', slotId: 'r_dome', age: 6, build: buildDom, buildPlaza: buildDomPlaza },
  r_fusion: { id: 'fusionsreaktor', slotId: 'r_fusion', age: 9, build: buildFusionsreaktor },
  k_observatory: { id: 'sternwarte', slotId: 'k_observatory', age: 6, build: buildSternwarte, earthYard: true },
  r_datacenter: { id: 'rechenzentrum', slotId: 'r_datacenter', age: 9, build: buildRechenzentrum },
  r_mana: { id: 'manaquelle', slotId: 'r_mana', age: 10, build: buildManaquelle, fixedScale: true, earthYard: true },
  ...E1_BAU_SPECS,
};

/** Plätze, deren Gebäude einen Hof aus Erde mitbringen. */
export const EARTH_YARDS: ReadonlySet<string> = new Set(Object.keys(BAU_PROBE_SPECS).filter((id) => BAU_PROBE_SPECS[id].earthYard));
