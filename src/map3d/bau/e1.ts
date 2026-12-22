// Epoche 1 (Urzeit) – Code-Gebäude (Phase 6.6 Rest, Lauf 1: Kern & Militär).
// Materialien & Stil abgestimmt auf Hauptgebäude Stufe 1 (`k_hall`) und Holzfällerplatz (`r_lumber`):
// Rundholz & Äste, Rinde, Birkenstangen, vernähte Hirschhäute, Schilf/Stroh, unbehauene Feldsteine.
// Nichts Gesägtes, kein Metall, keine Ziegel; Feuer, Funken und Rauch ausschließlich als bewegte Effekte.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import type { BauProbeSpec } from './buildings';
import { addCampfireFlames, addRisingSmoke } from './effekte';
import { applyTriplanarUV, BauKit, hash01 } from './kit';
import { buildKaserne } from './kaserne';
import { buildKriegerlager } from './kriegerlager';
import { buildHolzlager } from './holzlager';
import { buildLagerfeuer } from './lagerfeuer';
import { buildRathaus } from './rathaus';
import { buildSchiesshaus } from './schiesshaus';
import { buildSchilflager } from './schilflager';
import { buildSteinlager } from './steinlager';
import { buildSteinsammler } from './steinsammler';
import { buildVorratsgrube } from './vorratsgrube';
import { buildWaffenkammer } from './waffenkammer';
import { buildWerkplatz } from './werkplatz';
import { buildWerkzeuglager } from './werkzeuglager';
import { buildWohnhaus } from './wohnhaus';

// Neu gebaut und in eigenen Dateien: `lagerfeuer.ts`, `wohnhaus.ts`, `rathaus.ts`, `kaserne.ts`, `schiesshaus.ts`, `kriegerlager.ts`,
// `werkzeuglager.ts`, `holzlager.ts`, `steinlager.ts`, `schilflager.ts`, `waffenkammer.ts`, `vorratsgrube.ts`,
// `werkplatz.ts`, `steinsammler.ts` (gemeinsame Teile der Lager: `lager.ts`).

// ── 14. Jagdgrund (r_hunt, size 10, model: hunt) ─────────────────────────────
// Vorlage: Waldrand-Lichtung mit halbrundem Jägerunterstand (Fell-Windschirm auf gebogenen
// Ästen mit Feldsteinsockel links hinten), Trockengestell mit Hirschhaut & Fleischstreifen
// rechts hinten, Speerständer vor einem liegenden Stamm links vorn, erlegtem Hirsch auf
// Tannenzweigen & Fell rechts, getarnter Fallgrube vorn links, kleiner Feuerstelle vorn rechts,
// umgefallenen Stämmen sowie Kiefern/Büschen am Waldrand hinten.

function buildJagdgrund(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  // 1. Halbrund gebogener Fell-Windschirm / Jägerunterstand hinten links (offen zur Lichtung!)
  const sh = new THREE.Group();
  sh.position.set(-2.35, 0, -1.65);
  sh.rotation.y = 0.48;
  g.add(sh);

  const shW = 3.15;
  const shD = 2.15;
  const shH = 1.62;
  const hw = shW * 0.5;

  // 5 gebogene Ast-Rippen (vorn hoch als Öffnungsbogen, nach hinten abfallend zur Rückwand)
  const archCount = 5;
  for (let i = 0; i < archCount; i++) {
    const f = i / (archCount - 1); // 0 = vorn, 1 = ganz hinten
    const az = (0.5 - f) * shD;
    const wCur = hw * (1 - f * 0.22);
    const hCur = shH * (1 - f * 0.42);
    kit.bentPole(
      sh,
      [
        [-wCur, 0.02, az],
        [-wCur * 0.80, hCur * 0.72, az],
        [0, hCur, az],
        [wCur * 0.80, hCur * 0.72, az],
        [wCur, 0.02, az],
      ],
      i === 0 ? 0.068 : 0.050,
      'woodCut',
      { tubularSeg: 10, radialSeg: 5, tint: 0xbba284 },
    );
  }
  // 4 Längs-Bindestangen über das gewölbte Dachgerüst + Rückwand-Rippen
  for (const ang of [-1.05, -0.45, 0.45, 1.05]) {
    const pts: Array<[number, number, number]> = [];
    for (let i = 0; i < 4; i++) {
      const f = i / 3;
      const az = (0.5 - f) * shD;
      const wCur = hw * (1 - f * 0.22);
      const hCur = shH * (1 - f * 0.42);
      pts.push([Math.sin(ang) * wCur, Math.cos(ang) * hCur + 0.05, az]);
    }
    kit.bentPole(sh, pts, 0.036, 'woodCut', { tubularSeg: 6, radialSeg: 4, tint: 0xc8b292 });
  }
  // Genähte Hirschhaut-Hülle über dem Bogen-Windschirm (beidseitig sichtbar!)
  {
    const segU = 8; // quer über den Bogen
    const segV = 5; // von vorn (+Z) nach hinten (-Z) bis auf den Boden
    const verts: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    for (let side = 0; side < 2; side++) {
      const dr = side === 0 ? 0.055 : 0.015;
      for (let iv = 0; iv <= segV; iv++) {
        const fv = iv / segV;
        const isBackCap = fv > 0.84;
        const zBase = (0.5 - Math.min(1, fv / 0.84)) * shD;
        const wCur = hw * (1 - Math.min(1, fv / 0.84) * 0.22) + dr;
        const hCur = shH * (1 - Math.min(1, fv / 0.84) * 0.42) + dr;
        for (let iu = 0; iu <= segU; iu++) {
          const fu = iu / segU;
          const a = (fu - 0.5) * Math.PI;
          let lx = Math.sin(a) * wCur;
          let ly = Math.max(0.02, Math.cos(a) * hCur);
          let lz = zBase;
          if (isBackCap) {
            const bf = (fv - 0.84) / 0.16;
            ly *= 1 - bf;
            lz -= bf * 0.48;
            lx *= 1 - bf * 0.14;
          }
          const wob = (hash01(iu * 17 + iv * 29 + 7) - 0.5) * 0.045;
          verts.push(lx + wob * 0.4, Math.max(0.02, ly + wob * 0.5), lz);
          uvs.push(fu * 2.2, fv * 1.8);
        }
      }
    }
    const st = segU + 1;
    const layer = st * (segV + 1);
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const p00 = iv * st + iu;
        idx.push(p00, p00 + 1, p00 + st + 1, p00, p00 + st + 1, p00 + st);
        const b00 = layer + p00;
        idx.push(b00, b00 + st + 1, b00 + 1, b00, b00 + st, b00 + st + 1);
      }
    }
    const hGeo = new THREE.BufferGeometry();
    hGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    hGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    hGeo.setIndex(idx);
    hGeo.computeVertexNormals();
    kit.place(sh, hGeo, 'hide', { tint: 0xdab88e, baseDark: 0.78, topDark: 1.08, brighten: 1.06 });
  }
  // Beschwerungs-Feldsteine rund um Seiten & Rückwand des Windschirms + Korb innen
  for (let i = 0; i < 15; i++) {
    const f = i / 14;
    const ang = -Math.PI * 0.52 + f * Math.PI * 1.04;
    const sx = Math.sin(ang) * (hw + 0.06);
    const sz = -shD * 0.54 - Math.cos(ang) * 0.65 + (1 - Math.abs(Math.cos(ang))) * (shD * 0.96);
    const sr = 0.19 + hash01(i * 19) * 0.07;
    const rock = new THREE.DodecahedronGeometry(sr, 0);
    rock.scale(1.18, 0.72, 1.02);
    applyTriplanarUV(rock, 0.5);
    kit.place(sh, rock, 'fieldstone', { x: sx, y: sr * 0.42, z: sz, ry: i * 0.7, tint: 0xd6d0c4, brighten: 1.18 });
  }
  kit.openBasket(sh, { x: 0.68, z: 0.25, r: 0.28, h: 0.30 });
  kit.openBasket(sh, { x: 0.14, z: 0.08, r: 0.22, h: 0.18 });
  // Kleiner Brennholzstapel & Knochen neben dem Windschirm
  kit.firewoodStack(g, 1.05, 0.52, 0.68, -0.05, 0, -2.65, -0.45, 19);
  for (let i = 0; i < 3; i++) {
    kit.poleBetween(g, [-0.55 + i * 0.24, 0.04, -1.10 + i * 0.14], [-0.22 + i * 0.20, 0.04, -1.26 + i * 0.18], 0.028, 0.022, 'bone', { seg: 4 });
  }

  // 2. Trockengestell mit aufgespannter Hirschhaut & hängenden Fleischstreifen hinten rechts!
  kit.meatDryingRack(g, { x: 2.85, z: -1.65, w: 2.35, h: 1.95, ry: -0.42 });
  kit.supplyBundle(g, { x: 3.15, z: -0.78, len: 0.95, r: 0.24, ry: 0.32, tint: 0xcfa478 });
  kit.openBasket(g, { x: 4.35, z: -0.62, r: 0.32, h: 0.36 });
  kit.firewoodTeepee(g, { x: 2.05, z: -1.18, radius: 0.46, count: 6, seed: 37 });

  // 3. Speerständer vor einem liegenden Stamm links-mitte + flacher Zerlege-/Schlagstein!
  kit.sittingLog(g, { x: -1.65, z: 1.05, len: 2.05, r: 0.22, ry: 0.56, pegs: false, seed: 29 });
  kit.weaponRack(g, { x: -1.42, z: 1.24, ry: 0.56, w: 1.48, spears: 6, shields: 0 });
  kit.sittingStone(g, { x: -0.46, z: 2.15, r: 0.44, h: 0.14, ry: 0.3, seed: 41 });
  kit.poleBetween(g, [-1.52, 0.04, 2.52], [-1.14, 0.04, 2.66], 0.028, 0.022, 'bone', { seg: 4 });

  // 4. Erlegter Hirsch rechts-mitte auf grünem Tannenzweig-Bett & heller Fellunterlage (Vorlage!)
  // Grünes Nadelzweig-Bett aus flachen `pineBough`-Karten
  {
    const pos: number[] = [];
    const norm: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    let base = 0;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const cx = 2.35 + Math.cos(a) * 0.72;
      const cz = 1.38 + Math.sin(a) * 0.54;
      const r = 0.78;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const corners = [
        [-r, -r],
        [r, -r],
        [r, r],
        [-r, r],
      ];
      for (const [lx, lz] of corners) {
        pos.push(cx + lx * ca - lz * sa, 0.03 + (i % 2) * 0.015, cz + lx * sa + lz * ca);
        norm.push(0, 1, 0);
      }
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      base += 4;
    }
    const bedGeo = new THREE.BufferGeometry();
    bedGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bedGeo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    bedGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    bedGeo.setIndex(idx);
    kit.place(g, bedGeo, 'pineBough', { tint: 0x749666, shadow: false });
  }
  // Helle Fell-Unterlage unter dem Hirsch
  const matSh = new THREE.Shape();
  matSh.moveTo(-1.12, 0.56);
  matSh.quadraticCurveTo(0, 0.72, 1.12, 0.52);
  matSh.quadraticCurveTo(0.95, 0, 1.08, -0.56);
  matSh.quadraticCurveTo(0, -0.68, -1.08, -0.52);
  matSh.quadraticCurveTo(-0.92, 0, -1.12, 0.56);
  const matGeo = new THREE.ExtrudeGeometry(matSh, { depth: 0.03, bevelEnabled: false, curveSegments: 5 });
  matGeo.rotateX(Math.PI / 2);
  applyTriplanarUV(matGeo, 0.8);
  kit.place(g, matGeo, 'hide', { x: 2.38, y: 0.06, z: 1.42, ry: -0.22, tint: 0xead4b2, shadow: false });
  kit.fallenDeer(g, { x: 2.40, y: 0.05, z: 1.38, ry: -0.18, scale: 1.38 });

  // 5. Getarnte Fallgrube mit gekreuzten Zweigen vorn links!
  kit.pitfallTrap(g, { x: -3.15, z: 3.45, r: 1.25, ry: 0.35 });

  // 6. Steinkreis-Feuerstelle vorn rechts (mit ruhigem, bewegtem Glut- & Rauch-Effekt – kein festes Feuer!)
  const fx = 1.28;
  const fz = 3.65;
  kit.firePit(g, { x: fx, z: fz, radius: 0.92, natural: true, emberScale: 0.30, stoneBright: 1.22 });
  addCampfireFlames(g, daylight, anims, {
    x: fx,
    y: 0.14,
    z: fz,
    radius: 0.28,
    height: 0.44,
    dayOpacity: 0.58,
    nightOpacity: 0.88,
    seed: 83,
    light: true,
    lightIntensity: 4.5,
    lightRange: 8.0,
    lightDecay: 1.75,
    halo: true,
    haloScale: 0.58,
    haloOpacity: 0.28,
  });
  addRisingSmoke(g, daylight, anims, {
    x: fx,
    y: 0.58,
    z: fz,
    height: 2.10,
    radius: 0.22,
    count: 6,
    opacity: 0.22,
    drift: 0.34,
    speed: 0.32,
    seed: 83,
  });

  // 7. Waldrand-Rahmung: 2 umgestürzte Stämme hinten, 3 sparsame Kiefern/Eichen & 5 wilde Büsche am Rand!
  kit.log(g, 0.25, 4.2, { x: -2.25, y: 0.22, z: -4.45, ry: 0.24, rz: Math.PI / 2, seg: 6 });
  kit.log(g, 0.26, 4.4, { x: 2.35, y: 0.24, z: -4.25, ry: -0.26, rz: Math.PI / 2, seg: 6 });
  kit.edgeTree(g, { x: -4.25, z: -4.05, kind: 'pine', scale: 1.32, seed: 13 });
  kit.edgeTree(g, { x: 4.35, z: -3.75, kind: 'pine', scale: 1.26, seed: 29 });
  kit.edgeTree(g, { x: 0.45, z: -4.95, kind: 'oak', scale: 1.04, seed: 41 });

  kit.bushCluster(g, { x: -4.95, z: 1.45, scale: 1.12, tint: 0x9ab878, seed: 11 });
  kit.bushCluster(g, { x: -4.15, z: 4.25, scale: 1.00, tint: 0x8eae70, seed: 17 });
  kit.bushCluster(g, { x: 4.75, z: 1.65, scale: 1.08, tint: 0x98b876, seed: 23 });
  kit.bushCluster(g, { x: 3.95, z: 4.05, scale: 0.92, tint: 0x8cac6e, seed: 31 });
  kit.bushCluster(g, { x: -2.05, z: -4.85, scale: 1.12, tint: 0x8ca86c, seed: 37 });

  return g;
}

// ── 15. Sammelplatz (r_bushes, size 8, model: bushes) ────────────────────────
// Vorlage: Urzeit-Sammellichtung mit Beerensträuchern & Haselbüschen ringsum, kleinem
// Rinden- & Ast-Unterstand rechts-mitte, 10 geflochtenen Sammelkörben (rote Beeren,
// dunkle Blaubeeren, Haselnüsse), kleinem Kräuter-/Faser-Trockengestell vorn rechts,
// Fasergarben & Trampelpfad-Spuren.

function buildSammelplatz(kit: BauKit): THREE.Group {
  const g = new THREE.Group();

  // 1. Kleiner Rinden- & Ast-Unterstand (rechts-mitte, leicht zur Lichtung eingedreht)
  const sh = new THREE.Group();
  sh.position.set(1.05, 0, -0.55);
  sh.rotation.y = -0.44;
  g.add(sh);

  const shW = 2.65;
  const shD = 1.65;
  const hw = shW * 0.5;
  const hd = shD * 0.5;
  const hFront = 1.48;
  const hBack = 0.88;

  // 2 gegabelte Vorderpfosten + 2 kürzere Hinterpfosten + Querbalken + Seilbindungen
  for (const sx of [-1, 1] as const) {
    kit.forkedPost(sh, { x: sx * hw, z: hd, h: hFront, r: 0.068 });
    kit.forkedPost(sh, { x: sx * hw, z: -hd, h: hBack, r: 0.060 });
    kit.poleBetween(sh, [sx * hw, hBack - 0.04, -hd - 0.16], [sx * hw, hFront + 0.02, hd + 0.16], 0.048, 0.044, 'woodCut', { seg: 5, tint: 0xc2aa8c });
    // Schräg angelehnte Ast-Seitenwände (markantes Merkmal in vorlage-r_bushes.png!)
    for (let i = 0; i < 6; i++) {
      const f = i / 5;
      const sz = -hd + f * shD;
      const topY = THREE.MathUtils.lerp(hBack, hFront, f) - 0.06;
      kit.poleBetween(sh, [sx * (hw + 0.44), 0, sz], [sx * (hw + 0.02), topY, sz], 0.056, 0.044, 'woodCut', { seg: 4, tint: 0xbba488 });
    }
    // Waagerechte Seiten-Bindestange + Eck-Feldsteine
    kit.poleBetween(sh, [sx * (hw + 0.24), 0.58, -hd], [sx * (hw + 0.24), 0.72, hd], 0.032, 0.032, 'woodCut', { seg: 4, tint: 0xbba284 });
    kit.sittingStone(sh, { x: sx * (hw + 0.26), z: hd + 0.18, r: 0.22, h: 0.15, seed: sx < 0 ? 11 : 19 });
  }
  kit.poleBetween(sh, [-hw - 0.24, hFront - 0.02, hd], [hw + 0.24, hFront - 0.02, hd], 0.056, 0.056, 'woodCut', { seg: 5, tint: 0xc8b292 });
  kit.poleBetween(sh, [-hw - 0.22, hBack - 0.02, -hd], [hw + 0.22, hBack - 0.02, -hd], 0.052, 0.052, 'woodCut', { seg: 5, tint: 0xbca486 });

  // Schräg gelehnte Ast-Rückwand (-Z)
  for (let i = 0; i < 8; i++) {
    const lx = -hw + (i / 7) * shW;
    kit.poleBetween(sh, [lx, 0, -hd - 0.34], [lx, hBack, -hd + 0.02], 0.054, 0.044, 'woodCut', { seg: 4, tint: 0xb69e82 });
  }

  // Rindendach: schräge überlappende Rindenplatten + 3 helle Haltestangen oben drauf (wie vorlage-r_bushes.png!)
  const rise = hFront - hBack;
  const slopeLen = Math.hypot(shD + 0.48, rise);
  const tiltX = -Math.atan2(rise, shD + 0.48);
  const midY = (hFront + hBack) * 0.5 + 0.08;
  const roofG = new THREE.Group();
  roofG.position.set(0, midY, 0);
  roofG.rotation.x = tiltX;
  sh.add(roofG);

  const barkPieces = 7;
  for (let i = 0; i < barkPieces; i++) {
    const px = -hw - 0.12 + ((i + 0.5) / barkPieces) * (shW + 0.24);
    const slab = new THREE.BoxGeometry((shW + 0.38) / barkPieces * 1.12, 0.055, slopeLen);
    kit.place(roofG, slab, 'bark', {
      x: px,
      y: (i % 2) * 0.028,
      z: (hash01(i * 17 + 5) - 0.5) * 0.10,
      ry: (hash01(i * 23) - 0.5) * 0.04,
      tint: [0xc4a482, 0xb49270, 0xd0b08e][i % 3],
      baseDark: 0.84,
      topDark: 1.12,
      brighten: 1.18,
    });
  }
  for (const fz of [-0.36, 0, 0.36]) {
    kit.poleBetween(roofG, [-hw - 0.30, 0.08, fz * slopeLen], [hw + 0.30, 0.08, fz * slopeLen], 0.036, 0.034, 'woodCut', { seg: 4, tint: 0xd4be9e });
  }

  // Körbe & Faserbündel im und vor dem Rindenunterstand (5 markante Körbe, dreiecksparend!)
  kit.berryBasket(sh, { x: -0.78, z: 0.22, r: 0.28, h: 0.28, berryTint: 0x9a2630, seed: 13 }); // rote Beeren
  kit.berryBasket(sh, { x: -0.92, z: 0.84, r: 0.24, h: 0.18, berryTint: 0x3a3e64, seed: 23 }); // Blaubeeren
  kit.berryBasket(sh, { x: 0.62, z: 0.56, r: 0.28, h: 0.28, berryTint: 0xa27c4c, seed: 29 }); // Haselnüsse
  kit.berryBasket(sh, { x: 0.50, z: 0.02, r: 0.24, h: 0.18, berryTint: 0x383c62, seed: 31 }); // Blaubeeren
  kit.berryBasket(sh, { x: 0.16, z: 1.24, r: 0.29, h: 0.16, berryTint: 0xa22830, seed: 41 }); // flache Beerenschale
  // Gebundene Pflanzenfaser-Garben im Unterstand
  kit.reedSheaf(sh, { x: 0.10, y: 0.10, z: 0.42, h: 0.62, r: 0.11, rx: Math.PI / 2, rz: 0.45, tint: 0xa6b272 });
  kit.reedSheaf(sh, { x: 0.72, y: 0.11, z: -0.22, h: 0.68, r: 0.12, rx: Math.PI / 2, rz: -0.35, tint: 0xb2bc7c });

  // 2. Drei volle Sammelkörbe links am Pfad (rote Beeren, Blaubeeren, Nüsse – wie in vorlage-r_bushes.png!)
  kit.berryBasket(g, { x: -2.08, z: 0.96, r: 0.32, h: 0.34, berryTint: 0xa42832, seed: 43 });
  kit.berryBasket(g, { x: -1.56, z: 1.36, r: 0.26, h: 0.28, berryTint: 0x36385e, seed: 47 });
  kit.berryBasket(g, { x: -2.14, z: 1.66, r: 0.22, h: 0.22, berryTint: 0xa0784a, seed: 53 });

  // 3. Kleines Kräuter-/Faser-Trockengestell vorn rechts + 2 volle Sammelkörbe daneben!
  const rk = new THREE.Group();
  rk.position.set(1.26, 0, 2.38);
  rk.rotation.y = 0.42;
  g.add(rk);
  const rw = 1.56;
  const rh = 0.96;
  for (const sx of [-1, 1] as const) {
    kit.poleBetween(rk, [sx * rw * 0.48, 0, 0.30], [sx * rw * 0.48, rh + 0.14, -0.04], 0.036, 0.028, 'woodCut', { seg: 4, tint: 0xc2aa8c });
    kit.poleBetween(rk, [sx * rw * 0.48, 0, -0.30], [sx * rw * 0.48, rh + 0.10, 0.04], 0.036, 0.028, 'woodCut', { seg: 4, tint: 0xb8a082 });
    kit.poleBetween(rk, [sx * rw * 0.48, 0.16, -0.26], [sx * rw * 0.48, 0.16, 0.26], 0.024, 0.024, 'woodCut', { seg: 4, tint: 0xb8a082 });
  }
  kit.poleBetween(rk, [-rw * 0.56, rh, 0], [rw * 0.56, rh, 0], 0.036, 0.034, 'woodCut', { seg: 5, tint: 0xccb696 });
  // 3 hängende getrocknete Kräuter-/Faserbündel an der Stange (hellgrün/oliv wie in vorlage-r_bushes.png)
  const herbTints = [0x92b262, 0xc4c47e, 0x86a858];
  for (let i = 0; i < 3; i++) {
    const hx = -0.36 + i * 0.36;
    const hGeo = new THREE.CylinderGeometry(0.045, 0.145, 0.54, 6);
    kit.place(rk, hGeo, 'thatch', { x: hx, y: rh - 0.31, z: 0, tint: herbTints[i], baseDark: 0.88, topDark: 1.14, brighten: 1.24 });
    const tie = new THREE.TorusGeometry(0.055, 0.014, 4, 6);
    tie.rotateX(Math.PI / 2);
    kit.place(rk, tie, 'rope', { x: hx, y: rh - 0.06, z: 0 });
  }
  kit.berryBasket(g, { x: 0.16, z: 2.58, r: 0.27, h: 0.28, berryTint: 0xa47c4c, seed: 59 });
  kit.berryBasket(g, { x: -0.44, z: 2.74, r: 0.24, h: 0.24, berryTint: 0x9e2832, seed: 61 });

  // 4. Üppige Beerensträucher & Haselbüsche rund um die Lichtung (sparsam mit `bushCluster`, 0 KB neue Texturen!)
  const bushes: Array<[number, number, number, boolean, number, number, number]> = [
    // Links (rote Beeren, Blaubeeren, grüner Hasel)
    [-3.45, -0.55, 1.38, true, 0xa82630, 0xa4c47a, 11],
    [-2.75, -1.65, 1.15, true, 0x3c4472, 0x96b672, 17],
    [-3.55, 0.85, 1.32, true, 0xa4242e, 0xa8c87e, 23],
    [-3.25, 2.25, 1.24, false, 0, 0x9cbe76, 29],
    // Hinten hinter dem Unterstand (dichte Hecke aus Beeren- & Haselsträuchern)
    [-0.15, -2.55, 1.32, true, 0xa62630, 0xa6c67c, 31],
    [1.25, -2.85, 1.42, true, 0x3a406c, 0x96b870, 37],
    [2.65, -2.55, 1.36, false, 0, 0xa2c278, 41],
    // Rechts & vorn-rechts (Haselstrauch + Beerenbusch)
    [3.65, -1.25, 1.48, false, 0, 0xb0d084, 43],
    [3.65, 0.55, 1.34, true, 0xa82630, 0xa2c078, 47],
    [3.05, 2.85, 1.18, false, 0, 0x98b872, 53],
  ];
  for (const [bx, bz, sc, berries, bTint, lTint, seed] of bushes) {
    kit.bushCluster(g, { x: bx, z: bz, scale: sc, berries, berryTint: bTint || undefined, tint: lTint, seed });
  }

  // 5. Kleine Kiesel & Zweigstücke entlang des Trampelpfads durch die Lichtung (weicher Boden kommt aus Gelände-Splat)
  const pathPts: Array<[number, number]> = [
    [-1.45, -2.45],
    [-1.58, -1.25],
    [-1.18, -0.05],
    [-0.88, 1.25],
    [-1.12, 2.55],
    [0.18, 1.18],
  ];
  pathPts.forEach(([px, pz], i) => {
    const sr = 0.08 + hash01(i * 19 + 3) * 0.05;
    const p = new THREE.OctahedronGeometry(sr, 0);
    p.scale(1.3, 0.35, 1.1);
    kit.place(g, p, 'fieldstone', { x: px + 0.20, y: 0.018, z: pz, ry: i * 1.1, tint: 0xd0c8ba, shadow: false });
  });

  return g;
}

// ── 17. Schilfsammler (r_reeds, size 6, model: reeds) ────────────────────────
// Vorlage: Uferstück mit flachem Wasser links, dichtem Schilfgürtel mit braunen
// Rohrkolben (Typha), ans Ufer gezogenem Urzeit-Einbaum mit Paddel, kleinen
// Prügelsteg-Bündeln im seichten Wasser, 2 A-Rahmen-Trockengestellen mit hängenden
// frischen Schilfbündeln, 3 hohen stehenden Schilfgarben-Kegeln rechts, liegenden
// gebundenen Bündeln, 2 Körben, kleiner Feuerstelle & Sitzbänken.

function buildSchilfsammler(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  // 1. Natürliche flache Uferbucht hinten-links (-Z / -X), fließt nahtlos in den echten Fluss der Karte (-Z)!
  // Hinweis: ShapeGeometry liegt in XY; nach rotateX(-PI/2) gilt Welt-Z = -Shape-Y!
  const coveSh = new THREE.Shape();
  coveSh.moveTo(-2.85, 2.75); // hinten-links direkt am Fluss (z = -2.75)
  coveSh.quadraticCurveTo(-1.10, 2.95, 0.35, 2.45); // hinten-mitte am Fluss (z = -2.45)
  coveSh.quadraticCurveTo(-0.78, 1.65, -1.35, 0.65); // sanfte Uferkurve beim Einbaum (z = -0.65)
  coveSh.quadraticCurveTo(-1.85, -0.35, -1.92, -1.22); // flache Bucht bis zum Prügelsteg (z = +1.22)
  coveSh.quadraticCurveTo(-2.55, -1.45, -2.92, -0.45); // runder Schilf-Rand links (z = +0.45)
  coveSh.quadraticCurveTo(-3.12, 1.15, -2.85, 2.75); // zurück zum Fluss (z = -2.75)
  const wGeo = new THREE.ShapeGeometry(coveSh, 10);
  wGeo.rotateX(-Math.PI / 2);
  kit.place(g, wGeo, 'water', { y: 0.022, tint: 0x9ec4d0, shadow: false });

  // Nasse Uferkiesel, kleine Steine & verwittertes Treibholz entlang der gesamten Buchtkante
  const shoreStones: Array<[number, number, number]> = [
    [-2.78, 0.85, 0.17],
    [-2.42, 1.24, 0.18],
    [-1.98, 1.32, 0.16],
    [-1.68, 0.78, 0.15],
    [-1.58, 0.15, 0.13],
    [-1.25, -0.82, 0.15],
    [-0.65, -1.52, 0.16],
    [-0.12, -2.02, 0.15],
    [-2.85, -0.25, 0.16],
    [-2.20, 0.42, 0.13],
  ];
  shoreStones.forEach(([sx, sz, sr], i) => {
    const st = new THREE.DodecahedronGeometry(sr, 0);
    st.scale(1.25, 0.52, 1.02);
    applyTriplanarUV(st, 0.45);
    kit.place(g, st, 'fieldstone', { x: sx, y: sr * 0.32, z: sz, ry: i * 0.9, tint: 0xc2beb2, shadow: false });
  });
  // Zwei Stücke verwittertes Treibholz am Ufer
  kit.poleBetween(g, [-1.75, 0.06, -0.88], [-0.88, 0.07, -1.24], 0.062, 0.038, 'woodCut', { seg: 5, tint: 0xbfa88e });
  kit.poleBetween(g, [-2.52, 0.05, 1.62], [-1.92, 0.07, 1.38], 0.058, 0.034, 'woodCut', { seg: 5, tint: 0xb49f86 });

  // 2. Dichter Schilfgürtel mit braunen Rohrkolben (Typha) rund um die Uferbucht & den Flussrand!
  const clumps: Array<[number, number, number, number, number, number]> = [
    // Hinten entlang des Flussufers (dichter hoher Schilfgürtel)
    [-2.45, -1.85, 1.18, 1.56, 4, 0xc2d08e],
    [-1.65, -2.10, 1.25, 1.68, 5, 0xb8c884],
    [-0.78, -2.25, 1.25, 1.62, 5, 0xc6d492],
    [0.08, -2.22, 1.12, 1.48, 4, 0xbec888],
    [-2.78, -0.95, 1.10, 1.44, 4, 0xb6c682],
    // Linke & vordere Uferkante (rahmt das flache Wasser natürlich ein)
    [-2.72, 0.08, 1.05, 1.38, 4, 0xbec988],
    [-2.58, 1.02, 1.12, 1.46, 4, 0xc4d090],
    [-2.02, 1.48, 0.95, 1.25, 3, 0xb8c884],
  ];
  clumps.forEach(([cx, cz, cw, ch, cats, tint], i) => {
    kit.reedClump(g, { x: cx, z: cz, w: cw, h: ch, ry: i * 0.72, cattails: cats, tint });
  });

  // 3. Ausgehöhlter Urzeit-Einbaum mit Holzpaddel halb aus der Bucht ans Ufer gezogen!
  kit.dugoutCanoe(g, { x: -1.32, y: 0.02, z: -0.08, len: 2.48, w: 0.66, ry: 1.12 });

  // Zwei kleine gebundene Prügelsteg-Bündel am seichten Ufer vorn links (wie vorlage-r_reeds.png!)
  for (const [bx, bz, ry] of [[-1.68, 1.18, 0.34], [-1.98, 1.62, 0.28]] as const) {
    const padG = new THREE.Group();
    padG.position.set(bx, 0.04, bz);
    padG.rotation.y = ry;
    g.add(padG);
    for (let l = 0; l < 3; l++) {
      kit.log(padG, 0.066, 0.84, { x: 0, y: 0.04, z: (l - 1) * 0.155, rz: Math.PI / 2, seg: 5 });
    }
    for (const sx of [-0.26, 0.26]) {
      kit.poleBetween(padG, [sx, 0.08, -0.21], [sx, 0.08, 0.21], 0.016, 0.016, 'rope', { seg: 4, shadow: false });
    }
  }

  // 4. Zwei A-Rahmen-Trockengestelle mit hängenden frisch geschnittenen grünen Schilfbündeln (hinten & vorn rechts!)
  const addReedRack = (rx: number, rz: number, ry: number, w = 1.56, h = 1.10) => {
    const rg = new THREE.Group();
    rg.position.set(rx, 0, rz);
    rg.rotation.y = ry;
    g.add(rg);
    const hw = w * 0.48;
    for (const sx of [-1, 1] as const) {
      kit.poleBetween(rg, [sx * hw, 0, 0.34], [sx * hw, h + 0.16, -0.05], 0.038, 0.030, 'woodCut', { seg: 4, tint: 0xc4ac8c });
      kit.poleBetween(rg, [sx * hw, 0, -0.34], [sx * hw, h + 0.12, 0.05], 0.038, 0.030, 'woodCut', { seg: 4, tint: 0xbba282 });
      kit.poleBetween(rg, [sx * hw, 0.20, -0.30], [sx * hw, 0.20, 0.30], 0.024, 0.024, 'woodCut', { seg: 4, tint: 0xb8a080 });
    }
    kit.poleBetween(rg, [-hw - 0.18, h, 0], [hw + 0.18, h, 0], 0.038, 0.036, 'woodCut', { seg: 5, tint: 0xceb898 });
    // 4 hängende grüne frische Schilfbüschel über der Stange
    const rTints = [0x8ea858, 0x9cb462, 0x86a052, 0xa2b868];
    for (let i = 0; i < 4; i++) {
      const bx = -hw * 0.66 + (i / 3) * (hw * 1.32);
      const bGeo = new THREE.CylinderGeometry(0.055, 0.155, 0.66, 6);
      kit.place(rg, bGeo, 'thatch', { x: bx, y: h - 0.37, z: 0, tint: rTints[i], baseDark: 0.86, topDark: 1.14, brighten: 1.20 });
      const tie = new THREE.TorusGeometry(0.065, 0.015, 4, 6);
      tie.rotateX(Math.PI / 2);
      kit.place(rg, tie, 'rope', { x: bx, y: h - 0.06, z: 0 });
    }
  };
  addReedRack(0.84, -1.28, 0.20, 1.52, 1.10);
  addReedRack(1.92, 1.98, -0.68, 1.56, 1.12);

  // 5. Drei hohe kegelförmige Schilfgarben-Hocken (breiter Fuß, oben gebunden, spitz zulaufend wie vorlage-r_reeds.png!)
  const addReedStook = (sx: number, sz: number, h: number, r: number, tint: number) => {
    const pts = [
      new THREE.Vector2(r * 1.18, 0),
      new THREE.Vector2(r * 0.86, h * 0.32),
      new THREE.Vector2(r * 0.42, h * 0.66),
      new THREE.Vector2(r * 0.36, h * 0.74),
      new THREE.Vector2(r * 0.48, h * 0.88),
      new THREE.Vector2(r * 0.06, h),
    ];
    const geo = new THREE.LatheGeometry(pts, 8);
    applyTriplanarUV(geo, 0.7);
    kit.place(g, geo, 'thatch', { x: sx, y: 0, z: sz, tint, baseDark: 0.76, topDark: 1.14, brighten: 1.08 });
    const tie = new THREE.TorusGeometry(r * 0.40, 0.024, 4, 8);
    tie.rotateX(Math.PI / 2);
    kit.place(g, tie, 'rope', { x: sx, y: h * 0.70, z: sz, brighten: 1.16 });
  };
  addReedStook(2.12, -1.12, 1.62, 0.42, 0xe6d896);
  addReedStook(2.58, -0.56, 1.54, 0.39, 0xdcc886);
  addReedStook(2.18, -0.14, 1.68, 0.43, 0xecdca0);

  // 6. Liegende gebundene Schilfbündel, 2 geflochtene Körbe, 2 Sitzhölzer & kleine Ufer-Feuerstelle!
  kit.reedSheaf(g, { x: 0.48, y: 0.14, z: 0.24, h: 0.90, r: 0.14, rx: Math.PI / 2, rz: 0.72, tint: 0xe2d492 });
  kit.reedSheaf(g, { x: 0.56, y: 0.16, z: 1.64, h: 1.02, r: 0.17, rx: Math.PI / 2, rz: -0.64, tint: 0xdcc88a });
  kit.reedSheaf(g, { x: 0.30, y: 0.16, z: 1.94, h: 0.96, r: 0.16, rx: Math.PI / 2, rz: -0.62, tint: 0xe8da9a });
  kit.openBasket(g, { x: 0.84, z: 1.16, r: 0.23, h: 0.25 });
  kit.openBasket(g, { x: 1.18, z: 1.40, r: 0.21, h: 0.23 });

  // Kleine Steinring-Feuerstelle + 2 flache Sitzhölzer rechts-mitte
  const fx = 1.48;
  const fz = 0.58;
  kit.firePit(g, { x: fx, z: fz, radius: 0.52, natural: true, emberScale: 0.24, stoneBright: 1.22 });
  addRisingSmoke(g, daylight, anims, {
    x: fx,
    y: 0.34,
    z: fz,
    height: 1.60,
    radius: 0.18,
    count: 5,
    opacity: 0.20,
    drift: 0.28,
    speed: 0.30,
    seed: 91,
  });
  kit.sittingLog(g, { x: 0.86, z: 0.54, len: 0.84, r: 0.115, ry: 0.75, pegs: false, seed: 51 });
  kit.sittingLog(g, { x: 2.18, z: 0.62, len: 0.80, r: 0.115, ry: -0.65, pegs: false, seed: 59 });

  return g;
}

export const E1_BAU_SPECS: Record<string, BauProbeSpec> = {
  k_fire: { id: 'lagerfeuer', slotId: 'k_fire', age: 1, build: buildLagerfeuer, earthYard: true },
  k_house1: { id: 'wohnhaus', slotId: 'k_house1', age: 1, build: buildWohnhaus, earthYard: true },
  k_townhall: { id: 'rathaus', slotId: 'k_townhall', age: 1, build: buildRathaus, earthYard: true },
  k_barracks: { id: 'kaserne', slotId: 'k_barracks', age: 1, build: buildKaserne, earthYard: true },
  k_range: { id: 'schiesshaus', slotId: 'k_range', age: 1, build: buildSchiesshaus, earthYard: true },
  k_camp: { id: 'kriegerlager', slotId: 'k_camp', age: 1, build: buildKriegerlager, earthYard: true },
  s_stonestore: { id: 'steinlager', slotId: 's_stonestore', age: 1, build: buildSteinlager, ownStock: true, earthYard: true },
  s_toolstore: { id: 'werkzeuglager', slotId: 's_toolstore', age: 1, build: buildWerkzeuglager, ownStock: true, earthYard: true },
  s_woodstore: { id: 'holzlager', slotId: 's_woodstore', age: 1, build: buildHolzlager, ownStock: true, earthYard: true },
  s_reedstore: { id: 'schilflager', slotId: 's_reedstore', age: 1, build: buildSchilflager, ownStock: true, earthYard: true },
  s_armorystore: { id: 'waffenkammer', slotId: 's_armorystore', age: 1, build: buildWaffenkammer, ownStock: true, earthYard: true },
  s_granary: { id: 'vorratsgrube', slotId: 's_granary', age: 1, build: buildVorratsgrube, ownStock: true, earthYard: true },
  s_workbench: { id: 'werkplatz', slotId: 's_workbench', age: 1, build: buildWerkplatz, earthYard: true },
  r_hunt: { id: 'jagdgrund', slotId: 'r_hunt', age: 1, build: buildJagdgrund },
  r_bushes: { id: 'sammelplatz', slotId: 'r_bushes', age: 1, build: buildSammelplatz },
  r_stones: { id: 'steinsammler', slotId: 'r_stones', age: 1, build: buildSteinsammler, earthYard: true },
  r_reeds: { id: 'schilfsammler', slotId: 'r_reeds', age: 1, build: buildSchilfsammler },
};
