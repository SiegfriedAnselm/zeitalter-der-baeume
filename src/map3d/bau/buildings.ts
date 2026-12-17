// Die 4 Probe-Gebäude aus dem Baukasten (Phase 6.6):
// - Holzfällerplatz (Epoche 1, r_lumber)
// - Schmiede (Epoche 4, s_forge)
// - Dom / Wunder (Epoche 6, r_dome)
// - Rechenzentrum (Epoche 9, r_datacenter)
// Jedes Gebäude ist eine kompakte Komposition aus parametrischen Bauteilen (`kit.ts`),
// modelliert mit Vorderseite Richtung +Z (wird beim Einsetzen auf die Stadtmitte gedreht).
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { BauKit, hash01 } from './kit';

export type BauBuildingId = 'holzfaeller' | 'schmiede' | 'dom' | 'rechenzentrum';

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
  build: (kit: BauKit, daylight: DaylightState, anims: Anim[]) => THREE.Group;
  /** Optionaler eigenständiger Platz/Vorhof im freien Ring (`free`), unabhängig vom Gebäude skaliert. */
  buildPlaza?: (kit: BauKit, ctx: BauPlazaContext, daylight: DaylightState, anims: Anim[]) => THREE.Group;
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

export const BAU_PROBE_SPECS: Record<string, BauProbeSpec> = {
  r_lumber: { id: 'holzfaeller', slotId: 'r_lumber', age: 1, build: buildHolzfaeller },
  s_forge: { id: 'schmiede', slotId: 's_forge', age: 4, build: buildSchmiede },
  r_dome: { id: 'dom', slotId: 'r_dome', age: 6, build: buildDom, buildPlaza: buildDomPlaza },
  r_datacenter: { id: 'rechenzentrum', slotId: 'r_datacenter', age: 9, build: buildRechenzentrum },
};
