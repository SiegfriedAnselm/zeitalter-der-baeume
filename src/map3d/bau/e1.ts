// Epoche 1 (Urzeit) – Code-Gebäude (Phase 6.6 Rest, Lauf 1: Kern & Militär).
// Materialien & Stil abgestimmt auf Hauptgebäude Stufe 1 (`k_hall`) und Holzfällerplatz (`r_lumber`):
// Rundholz & Äste, Rinde, Birkenstangen, vernähte Hirschhäute, Schilf/Stroh, unbehauene Feldsteine.
// Nichts Gesägtes, kein Metall, keine Ziegel; Feuer, Funken und Rauch ausschließlich als bewegte Effekte.
import * as THREE from 'three';
import type { DaylightState } from '../grund';
import type { Anim } from '../models';
import type { BauProbeSpec } from './buildings';
import { addCampfireFlames, addFireSparks, addRisingSmoke } from './effekte';
import { applyTriplanarUV, BauKit, hash01 } from './kit';

// ── 1. Lagerfeuer (k_fire, size 2.5) ─────────────────────────────────────────
// Vorlage: Steinkreis aus Feldsteinen um eine Glutgrube mit geschichteten Scheiten,
// Holz-Dreibein mit Seilwicklung und Bratspieß, 3 Sitzstämme, 2 Sitzsteine,
// Brennholzstapel, 2 Lederbeutel & kleiner Korb hinten rechts; Flammen, Funken & Rauch nur als Effekt.

function buildLagerfeuer(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  // 1. Steinkreis-Feuerstelle im Zentrum mit gekreuzten Holzscheiten & kompaktem Glutkern
  kit.firePit(g, { x: 0, z: 0.08, radius: 0.86, natural: true, emberScale: 0.44, stoneBright: 1.18 });

  // Bewegliche Feuer-Effekte (schmale mehrstufige Flammenzungen + gedämpftes Nachtlicht + Funken + weicher Rauch)
  addCampfireFlames(g, daylight, anims, {
    x: 0,
    y: 0.14,
    z: 0.08,
    radius: 0.42,
    height: 0.84,
    dayOpacity: 0.78,
    nightOpacity: 0.92,
    seed: 11,
    light: true,
    lightIntensity: 4.2,
    lightRange: 6.0,
    lightDecay: 1.85,
    halo: true,
    haloScale: 0.65,
    haloOpacity: 0.34,
  });
  addFireSparks(g, daylight, anims, {
    x: 0,
    y: 0.44,
    z: 0.08,
    radius: 0.34,
    height: 1.70,
    count: 11,
    seed: 17,
  });
  addRisingSmoke(g, daylight, anims, {
    x: 0,
    y: 0.84,
    z: 0.08,
    height: 2.35,
    radius: 0.28,
    count: 9,
    opacity: 0.30,
    drift: 0.38,
    speed: 0.36,
    seed: 11,
  });

  // 2. Urzeit-Holz-Dreibein mit gekreuzter Spitze, Seilbindungen und Bratspieß über dem Feuer
  kit.cookingTripod(g, { x: 0, z: 0.08, radius: 1.14, height: 2.04, ry: 0.04 });

  // 3. Drei raue Sitz-Baumstämme (ohne Haltepflöcke, gebrochene Enden) & zwei flache Sitzsteine
  kit.sittingLog(g, { x: -1.12, z: 1.38, len: 1.24, r: 0.175, ry: -0.34, pegs: false, seed: 3 });
  kit.sittingLog(g, { x: 1.12, z: 1.34, len: 1.20, r: 0.17, ry: 0.42, pegs: false, seed: 9 });
  kit.sittingLog(g, { x: -1.30, z: -0.82, len: 1.16, r: 0.17, ry: 0.34, pegs: false, seed: 15 });
  kit.sittingStone(g, { x: -1.86, z: 0.28, r: 0.40, h: 0.26, ry: 0.4, seed: 21 });
  kit.sittingStone(g, { x: 1.84, z: 0.22, r: 0.39, h: 0.25, ry: -0.3, seed: 29 });

  // 4. Brennholzstapel, zwei helle Lederbeutel und ein offener geflochtener Korb hinten rechts
  kit.firewoodStack(g, 1.02, 0.50, 0.62, 1.24, 0, -1.06, -0.52, 5);
  kit.leatherPouch(g, { x: 1.48, z: -0.58, scale: 1.08, ry: 0.3, tint: 0xf4e0c2 });
  kit.leatherPouch(g, { x: 1.78, z: -0.82, scale: 0.98, ry: -0.4, tint: 0xe6cda8 });
  kit.openBasket(g, { x: 1.94, z: -0.34, r: 0.24, h: 0.24 });

  // 5. Kleine verstreute Kiesel & Zweigstücke rund um die Feuerstelle für organische Erdung
  for (let i = 0; i < 10; i++) {
    const a = hash01(i * 19 + 3) * Math.PI * 2;
    const rad = 1.05 + hash01(i * 23 + 7) * 0.92;
    const sr = 0.055 + hash01(i * 11 + 5) * 0.045;
    const pebble = new THREE.DodecahedronGeometry(sr, 0);
    pebble.scale(1.15, 0.55, 0.9);
    kit.place(g, pebble, 'fieldstone', {
      x: Math.cos(a) * rad,
      y: sr * 0.32,
      z: Math.sin(a) * rad,
      ry: hash01(i * 7) * Math.PI,
      shadow: false,
      baseDark: 0.70,
    });
  }

  return g;
}

// ── 2. Wohnhaus (k_house1, size 4) ───────────────────────────────────────────
// Vorlage: kleine runde Urzeit-Kuppelhütte aus gebogenen Birkenästen, bedeckt mit
// überlappend vernähten Hirschhäuten, unten mit Feldsteinen beschwert, Rauchloch mit
// gekreuzten Spitzen oben (dünner Rauch als Effekt), Eingang mit gerafftem Fellvorhang (+Z),
// Feuerholz-Haufen und Fell-Trockengestell davor.

function buildWohnhaus(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  // 1. Runde Kuppelhütte aus Birkenästen, vernähten Hirschhäuten & Feldsteinsockel
  kit.hideDomeHut(g, {
    x: -0.08,
    z: -0.26,
    radius: 2.15,
    height: 1.72,
    seed: 11,
  });

  // 2. Dünner aufsteigender Rauch aus dem oberen Rauchloch (rein beweglicher Effekt)
  addRisingSmoke(g, daylight, anims, {
    x: -0.08,
    y: 1.72,
    z: -0.26,
    height: 2.10,
    radius: 0.24,
    count: 7,
    opacity: 0.26,
    drift: 0.34,
    speed: 0.30,
    seed: 23,
  });

  // Nachts sanfter warmer Herdfeuerschein im Inneren (leuchtet warm durch Eingang & Rauchloch)
  if (daylight.nightGlow > 0.12) {
    kit.cyl(g, 0.30, 0.36, 0.06, 7, 'forgeGlow', { x: -0.08, y: 0.02, z: -0.10, shadow: false });
    const pt = new THREE.PointLight(0xff8e32, 0.8 + daylight.nightGlow * 6.5, 7.0, 1.7);
    pt.position.set(-0.08, 0.72, 1.05);
    g.add(pt);
  }

  // 3. Natürlicher Feuerholz-Stapel mittig-vorn vor dem Eingang
  kit.firewoodTeepee(g, { x: -0.18, z: 2.46, radius: 0.56, count: 10, seed: 7 });

  // 4. Rustikales Fell-Trockengestell rechts vorn mit aufgespannter heller Hirschhaut
  kit.hideDryingRack(g, { x: 1.24, z: 2.18, w: 1.22, h: 1.18, ry: -0.44, tint: 0xf4e0be });

  // 5. Kleine Reisigbündel & flache Steine am Vorplatz (wie auf der Vorlage)
  kit.sittingStone(g, { x: 0.65, z: 2.68, r: 0.22, h: 0.10, ry: 0.5, seed: 41 });
  kit.firewoodTeepee(g, { x: -1.96, z: 1.38, radius: 0.34, count: 6, seed: 19 });
  kit.firewoodTeepee(g, { x: 1.48, z: 2.66, radius: 0.32, count: 6, seed: 29 });

  return g;
}

// ── 3. Rathaus (k_townhall, size 7) ──────────────────────────────────────────
// Vorlage: Urzeit-Versammlungshaus des Stammes – größere langgestreckte Hütte aus
// Rundholzpfosten & Feldsteinsockel mit steilem Schilfdach (First entlang Z),
// vorgezogenem Giebel-Vordach auf 4 Pfosten, hängenden Fellen, niedrigem Steinmäuerchen,
// geschnitztem Ältestenpfahl rechts vorn, Sitzstämmen im Kreis um eine kleine Rats-Feuerstelle,
// Brennholzstapel, geflochtenen Körben & Tonkrügen.

function buildRathaus(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  // 1. Hauptbau (nach hinten-rechts versetzt, damit der Ratsplatz vorn im Fußabdruck sitzt; First entlang Z!)
  const hx = 0.52;
  const hz = -1.55;
  const bw = 4.65; // Breite (X)
  const bd = 5.20; // Gebäudelänge geschlossen (Z)
  const porchD = 1.68; // vorgezogenes Giebel-Vordach (+Z)
  const plinthH = 0.52;
  const wallH = 1.92;
  const eavesY = plinthH + wallH;
  const roofH = 2.55;
  const hw = bw * 0.5;
  const hd = bd * 0.5;

  // Feldstein-Sockel & Lehmwände (geschlossener Kern)
  kit.box(g, bw + 0.28, plinthH + 0.08, bd + 0.26, 'fieldstone', {
    x: hx, y: -0.08, z: hz, uv: 1.35, baseDark: 0.76, topDark: 1.04, brighten: 1.14,
  });
  kit.box(g, bw, wallH, bd, 'clay', {
    x: hx, y: plinthH, z: hz, uv: 1.65, tint: 0xdcc5a4, baseDark: 0.80, topDark: 1.02,
  });
  // Geschlossene Giebel-Dreiecke NUR über dem geschlossenen Hauskörper (so bleibt der Vordach-Giebel offen!)
  const gTri = new THREE.Shape();
  gTri.moveTo(-hw, 0);
  gTri.lineTo(hw, 0);
  gTri.lineTo(0, roofH - 0.06);
  gTri.closePath();
  const gFill = new THREE.ExtrudeGeometry(gTri, { depth: bd, bevelEnabled: false });
  gFill.translate(hx, eavesY, hz - hd);
  kit.place(g, gFill, 'clay', { tint: 0xd2b996, baseDark: 0.82, topDark: 0.94 });

  // Dunkler Haupt-Eingang mittig in der zurückgesetzten Vorderwand (+Z)
  const frontWallZ = hz + hd;
  kit.box(g, 1.42, wallH * 0.92, 0.16, 'coal', {
    x: hx, y: plinthH * 0.35, z: frontWallZ - 0.02, baseDark: 0.16, shadow: false,
  });
  for (const sx of [-1, 1] as const) {
    kit.cyl(g, 0.11, 0.13, wallH + 0.42, 7, 'woodCut', { x: hx + sx * 0.78, y: 0, z: frontWallZ + 0.06, tint: 0xb69e80, baseDark: 0.82 });
  }
  kit.poleBetween(
    g,
    [hx - 0.94, plinthH + wallH * 0.88, frontWallZ + 0.08],
    [hx + 0.94, plinthH + wallH * 0.88, frontWallZ + 0.08],
    0.09,
    0.09,
    'woodCut',
    { seg: 6, tint: 0xb69e80 },
  );
  // Kleine vergitterte Holz-Öffnung an der rechten Seitenwand (+X)
  kit.box(g, 0.12, 0.58, 0.78, 'coal', { x: hx + hw + 0.02, y: plinthH + 0.72, z: hz + 0.65, baseDark: 0.22, shadow: false });
  for (let b = -2; b <= 2; b++) {
    kit.cyl(g, 0.024, 0.024, 0.62, 5, 'timber', { x: hx + hw + 0.07, y: plinthH + 0.70, z: hz + 0.65 + b * 0.14 });
  }

  // Rundholz-Wandpfosten & Längsriegel an den Seitenwänden
  const zPosts = 5;
  for (let i = 0; i < zPosts; i++) {
    const pz = hz - hd + (i / (zPosts - 1)) * bd;
    for (const sx of [-1, 1] as const) {
      kit.cyl(g, 0.105, 0.125, wallH + 0.14, 6, 'woodCut', { x: hx + sx * (hw + 0.04), y: plinthH - 0.04, z: pz, tint: 0xb49c7e, baseDark: 0.80 });
    }
  }
  for (const sx of [-1, 1] as const) {
    kit.poleBetween(g, [hx + sx * (hw + 0.06), plinthH + wallH - 0.08, hz - hd - 0.12], [hx + sx * (hw + 0.06), plinthH + wallH - 0.08, frontWallZ + porchD + 0.15], 0.09, 0.09, 'woodCut', { seg: 6, tint: 0xb49c7e });
    kit.poleBetween(g, [hx + sx * (hw + 0.06), plinthH + 0.08, hz - hd - 0.05], [hx + sx * (hw + 0.06), plinthH + 0.08, frontWallZ + 0.05], 0.07, 0.07, 'woodCut', { seg: 5, tint: 0xb49c7e });
  }

  // 2. Offenes Giebel-Vordach (+Z) auf 4 kräftigen Rundholzpfosten mit sichtbaren Giebelstreben, Steinmäuerchen & Fellen
  const porchZ = frontWallZ + porchD;
  const porchCols = [-hw, -0.82, 0.82, hw];
  for (const cx of porchCols) {
    kit.cyl(g, 0.115, 0.135, eavesY + 0.06, 7, 'woodCut', {
      x: hx + cx, y: 0, z: porchZ, tint: 0xc0a88a, baseDark: 0.86, topDark: 1.08,
    });
    const knot = new THREE.TorusGeometry(0.14, 0.025, 5, 8);
    knot.rotateX(Math.PI / 2);
    kit.place(g, knot, 'rope', { x: hx + cx, y: eavesY - 0.22, z: porchZ, brighten: 1.15 });
  }
  // Sichtbares offenes Giebel-Balkenwerk (Querbalken, Mittelständer, V-Streben, Kehlbalken)
  kit.poleBetween(g, [hx - hw - 0.35, eavesY - 0.06, porchZ], [hx + hw + 0.35, eavesY - 0.06, porchZ], 0.10, 0.10, 'woodCut', { seg: 6, tint: 0xc4ac8e });
  kit.poleBetween(g, [hx, eavesY - 0.04, porchZ], [hx, eavesY + roofH - 0.12, porchZ], 0.095, 0.085, 'woodCut', { seg: 6, tint: 0xc4ac8e });
  for (const sx of [-1, 1] as const) {
    kit.poleBetween(g, [hx, eavesY + 0.04, porchZ], [hx + sx * (hw * 0.56), eavesY + roofH * 0.56, porchZ], 0.080, 0.074, 'woodCut', { seg: 5, tint: 0xc4ac8e });
  }
  kit.poleBetween(g, [hx - hw * 0.58, eavesY + roofH * 0.54, porchZ], [hx + hw * 0.58, eavesY + roofH * 0.54, porchZ], 0.072, 0.072, 'woodCut', { seg: 5, tint: 0xc4ac8e });
  // Seilbindungen am Giebel-Dreieck
  for (const [bx, by] of [[hx, eavesY + 0.04], [hx, eavesY + roofH * 0.54], [hx - hw * 0.54, eavesY + roofH * 0.54], [hx + hw * 0.54, eavesY + roofH * 0.54]] as const) {
    const k = new THREE.TorusGeometry(0.11, 0.022, 4, 7);
    kit.place(g, k, 'rope', { x: bx, y: by, z: porchZ, brighten: 1.15 });
  }

  // Zwei niedrige Feldstein-Mäuerchen links & rechts unter dem Vordach + zwei helle aufgehängte Hirschfelle!
  kit.box(g, hw - 0.92, 0.52, 0.42, 'fieldstone', { x: hx - (hw + 0.86) * 0.5, y: 0, z: porchZ - 0.18, uv: 0.95, baseDark: 0.78, brighten: 1.14 });
  kit.box(g, hw - 0.92, 0.52, 0.42, 'fieldstone', { x: hx + (hw + 0.86) * 0.5, y: 0, z: porchZ - 0.18, uv: 0.95, baseDark: 0.78, brighten: 1.14 });
  for (const side of [-1, 1] as const) {
    const px = hx + side * 1.56;
    const sh = new THREE.Shape();
    sh.moveTo(-0.62, 0.58);
    sh.quadraticCurveTo(0, 0.48, 0.62, 0.58);
    sh.quadraticCurveTo(0.50, 0, 0.58, -0.56);
    sh.quadraticCurveTo(0, -0.42, -0.58, -0.56);
    sh.quadraticCurveTo(-0.50, 0, -0.62, 0.58);
    const fGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false, curveSegments: 5 });
    kit.place(g, fGeo, 'hide', {
      x: px,
      y: eavesY - 0.72,
      z: porchZ - 0.02,
      tint: side < 0 ? 0xf6e6c8 : 0xe4ba8a,
      baseDark: 0.90,
      topDark: 1.10,
      brighten: 1.10,
    });
  }

  // 3. Steiles, kräftiges Schilfdach (über Hauptbau + offenes Vordach!) ohne geschlossene Giebel-Füllung vorn
  const totalRoofD = bd + porchD + 0.25;
  const roofCenterZ = hz + porchD * 0.5;
  kit.gableRoof(g, {
    w: bw,
    d: totalRoofD,
    h: roofH,
    x: hx,
    y: eavesY,
    z: roofCenterZ,
    ry: 0,
    roofMat: 'thatch',
    trimMat: 'timber',
    ridgeMat: 'timber',
    overhangX: 0.56,
    overhangZ: 0.48,
    thickness: 0.26,
    rafters: 8,
    windBattens: 0,
    thatchEdge: false,
    uv: 2.8,
  });

  // Authentisches First-Windreiter-Gitter + gekreuzte X-Stangen auf beiden Schilfdach-Schrägen (wie vorlage-k_townhall.png!)
  const slopeRun = hw + 0.56;
  const halfLen = totalRoofD * 0.5 + 0.34;
  // 7 Paare deutlich sichtbarer, symmetrisch gekreuzter Windreiter oben AUF dem Schilfdach
  const riders = 7;
  for (let i = 0; i < riders; i++) {
    const rz = roofCenterZ - halfLen + 0.42 + (i / (riders - 1)) * (halfLen * 2 - 0.84);
    for (const side of [-1, 1] as const) {
      kit.poleBetween(
        g,
        [hx + side * (slopeRun * 0.46), eavesY + roofH * 0.54 + 0.36, rz],
        [hx - side * 0.30, eavesY + roofH + 0.60, rz],
        0.048,
        0.040,
        'woodCut',
        { seg: 5, tint: 0xd0ba9c, baseDark: 0.92, topDark: 1.14 },
      );
    }
  }
  for (const side of [-1, 1] as const) {
    // 3 lange waagerechte Dach-Haltestangen oben auf dem Schilfdach (First-Leiter + Traufstange)
    for (const f of [0.22, 0.60, 0.84]) {
      const rx = hx + side * (slopeRun * (1 - f) + 0.16);
      const ry = eavesY + roofH * f + 0.36;
      kit.poleBetween(g, [rx, ry, roofCenterZ - halfLen], [rx, ry, roofCenterZ + halfLen], 0.048, 0.048, 'woodCut', { seg: 5, tint: 0xd2bc9e, baseDark: 0.92, topDark: 1.12 });
    }
    // Gekreuzte Diagonalstangen (X) oben auf der Schräge
    const xLow = hx + side * (slopeRun * 0.78 + 0.18);
    const yLow = eavesY + roofH * 0.22 + 0.38;
    const xHi = hx + side * (slopeRun * 0.34 + 0.18);
    const yHi = eavesY + roofH * 0.66 + 0.38;
    kit.poleBetween(g, [xLow, yLow, roofCenterZ - 1.5], [xHi, yHi, roofCenterZ + 1.5], 0.046, 0.046, 'woodCut', { seg: 5, tint: 0xd2bc9e, baseDark: 0.92 });
    kit.poleBetween(g, [xLow, yLow, roofCenterZ + 1.9], [xHi, yHi, roofCenterZ - 1.1], 0.046, 0.046, 'woodCut', { seg: 5, tint: 0xd2bc9e, baseDark: 0.92 });
  }

  // 4. Großzügiger Rats-Versammlungsplatz vor dem Eingang (+Z): Steinkreis + 5 Sitzstämme im offenen Kreis
  const courtX = -0.65;
  const courtZ = 4.35;
  kit.firePit(g, { x: courtX, z: courtZ, radius: 0.82, natural: true, emberScale: 0.34, stoneBright: 1.22 });
  addCampfireFlames(g, daylight, anims, {
    x: courtX,
    y: 0.14,
    z: courtZ,
    radius: 0.32,
    height: 0.50,
    dayOpacity: 0.72,
    nightOpacity: 0.88,
    seed: 31,
    light: true,
    lightIntensity: 5.2,
    lightRange: 8.2,
    lightDecay: 1.75,
    halo: true,
    haloScale: 0.62,
    haloOpacity: 0.32,
  });
  addRisingSmoke(g, daylight, anims, {
    x: courtX,
    y: 0.64,
    z: courtZ,
    height: 2.0,
    radius: 0.22,
    count: 6,
    opacity: 0.20,
    drift: 0.32,
    speed: 0.34,
    seed: 31,
  });

  const seatAngles = [-2.42, -1.42, -0.42, 0.58, 1.72];
  seatAngles.forEach((a, idx) => {
    const sr = 2.04;
    kit.sittingLog(g, {
      x: courtX + Math.sin(a) * sr,
      z: courtZ + Math.cos(a) * sr,
      len: 1.62,
      r: 0.19,
      ry: a,
      pegs: false,
      seed: 41 + idx * 7,
    });
  });

  // 5. Geschnitzter Ältesten-/Totempfahl rechts vorn am Eingang (schlichter als Hauptgebäude, ohne Flügel)
  kit.totemPole(g, { x: hx + hw + 0.58, z: porchZ + 1.05, h: 2.25, ry: 0.28, wings: false });

  // 6. Requisiten: Brennholzstapel neben dem Vordach, offene Körbe, Tonkrüge & Schilfgarbe an der Wand
  kit.firewoodStack(g, 1.44, 0.66, 0.78, hx + 1.52, 0, porchZ + 0.85, -0.22, 11);
  kit.openBasket(g, { x: hx - hw - 0.36, z: porchZ + 0.45, r: 0.32, h: 0.36 });
  kit.openBasket(g, { x: hx + hw + 0.72, z: porchZ - 0.25, r: 0.29, h: 0.34 });
  kit.openBasket(g, { x: hx + hw + 0.92, z: porchZ - 0.85, r: 0.31, h: 0.38 });
  kit.cyl(g, 0.14, 0.21, 0.38, 8, 'terracotta', { x: hx - 1.55, y: 0, z: porchZ + 0.82, uv: 0.6, baseDark: 0.84 });
  kit.cyl(g, 0.13, 0.19, 0.34, 8, 'terracotta', { x: hx + hw + 0.45, y: 0, z: porchZ + 0.18, uv: 0.6, baseDark: 0.82 });

  // Lehnendes Schilfbündel an der rechten Hauswand
  kit.cyl(g, 0.18, 0.24, 1.38, 8, 'thatch', { x: hx + hw + 0.32, y: 0, z: hz + 1.25, rz: 0.22, baseDark: 0.84 });

  // Nachts warmes Innenlicht aus der Versammlungshalle
  if (daylight.nightGlow > 0.12) {
    const hallPt = new THREE.PointLight(0xff9438, 0.9 + daylight.nightGlow * 6.0, 8.5, 1.7);
    hallPt.position.set(hx, 1.45, frontWallZ + 0.45);
    g.add(hallPt);
  }

  return g;
}

// ── 4. Kaserne (k_barracks, size 7) ──────────────────────────────────────────
// Vorlage: Urzeit-Kriegerunterkunft – zwei Langhütten mit mehrfarbiger Felldeckung
// & Schilf-First im L-Winkel um einen gestampften Übungsplatz, niedrige zugespitzte
// Holzpalisade an der Rückseite, Speer- & Schildgestelle vorn, Feuerstelle & Sitzstämme.

function buildKaserne(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  // 1. Größere Haupt-Langhütte hinten-rechts (+Z zeigt in den Hof) – klar getrennt von der Seitenhütte
  kit.hideLongHut(g, {
    x: 1.50,
    z: -1.75,
    w: 4.55,
    d: 2.35,
    wallH: 1.18,
    roofH: 1.65,
    ry: -0.05,
    smokeVents: true,
    seed: 17,
  });

  // 2. Kleinere Seiten-Langhütte links im Winkel mit ~1,2 m sauberem Durchgang dazwischen
  kit.hideLongHut(g, {
    x: -3.15,
    z: 0.95,
    w: 3.15,
    d: 1.85,
    wallH: 1.00,
    roofH: 1.38,
    ry: Math.PI / 2 - 0.06,
    smokeVents: false,
    seed: 33,
  });

  // 3. Niedrige helle Urzeit-Pfahlpalisade mit Luftabstand hinter beiden Hütten (wie in vorlage-k_barracks.png!)
  kit.stakePalisade(g, -4.95, 2.55, -5.05, -0.55, { h: 1.25, step: 0.40 });
  kit.stakePalisade(g, -2.15, -3.95, 0.85, -4.65, { h: 1.30, step: 0.40 });
  kit.stakePalisade(g, 0.85, -4.45, 4.35, -3.55, { h: 1.30, step: 0.40 });
  kit.stakePalisade(g, 4.35, -3.55, 4.85, -1.45, { h: 1.25, step: 0.40 });

  // 4. Zentraler Übungsplatz: Feuerstelle mit Holzscheiten + 2 Sitzstämme
  const fx = 0.25;
  const fz = 1.45;
  kit.firePit(g, { x: fx, z: fz, radius: 0.72, natural: true, emberScale: 0.34, stoneBright: 1.22 });
  addCampfireFlames(g, daylight, anims, {
    x: fx,
    y: 0.13,
    z: fz,
    radius: 0.28,
    height: 0.46,
    dayOpacity: 0.72,
    nightOpacity: 0.88,
    seed: 43,
    light: true,
    lightIntensity: 4.8,
    lightRange: 7.8,
    lightDecay: 1.75,
    halo: true,
    haloScale: 0.60,
    haloOpacity: 0.30,
  });
  addRisingSmoke(g, daylight, anims, {
    x: fx,
    y: 0.62,
    z: fz,
    height: 1.9,
    radius: 0.20,
    count: 6,
    opacity: 0.20,
    drift: 0.30,
    speed: 0.34,
    seed: 43,
  });
  kit.sittingLog(g, { x: -0.78, z: 0.45, len: 1.24, r: 0.16, ry: -0.35, pegs: false, seed: 51 });
  kit.sittingLog(g, { x: 1.28, z: 0.48, len: 1.26, r: 0.16, ry: 0.42, pegs: false, seed: 57 });

  // 5. Zwei Speer- und Schildgestelle vorn am Übungsplatz + Fell-Trockengestell dazwischen (luftiger Abstand!)
  kit.weaponRack(g, { x: -1.25, z: 3.65, ry: 0.32, w: 1.68, spears: 5, shields: 1, withClub: true });
  kit.weaponRack(g, { x: 3.15, z: 1.85, ry: -0.78, w: 1.68, spears: 5, shields: 1 });
  kit.hideDryingRack(g, { x: 1.25, z: 3.45, w: 1.12, h: 1.14, ry: -0.35, tint: 0xf4e0be });

  // 6. Requisiten: Brennholz & Steinhaufen
  kit.firewoodTeepee(g, { x: 0.05, z: 4.35, radius: 0.56, count: 7, seed: 61 });
  kit.firewoodTeepee(g, { x: -3.25, z: 3.15, radius: 0.46, count: 6, seed: 67 });
  kit.stoneHeap(g, { x: 2.55, z: 2.75, radius: 0.34, count: 7, seed: 71 });
  kit.stoneHeap(g, { x: 4.55, z: -0.35, radius: 0.42, count: 8, seed: 73 });

  return g;
}

// ── 5. Schießhaus (k_range, size 5.5) ────────────────────────────────────────
// Vorlage: Urzeit-Übungsplatz für Speerwurf & Steinschleuder – offener Unterstand aus
// Rundholzpfosten mit schrägem Schilfdach als Wurflinie links, Speerständer, Körbe &
// Haufen runder Schleudersteine in der Mitte, 3 Strohbündel-Ziele mit bemalten Fell-Zielscheiben
// auf Holz-Dreibeinen rechts, dahinter Erd- und Baumstamm-Fangwall.

function buildSchiesshaus(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  // 1. Offener Wurf-Unterstand links (-X, +Z) mit Rundholzpfosten, Holzbank & schrägem Schilf-Pultdach
  const sh = new THREE.Group();
  sh.position.set(-2.35, 0, 0.35);
  sh.rotation.y = 0.24;
  g.add(sh);

  const shW = 2.05; // Tiefe in Schussrichtung (+X)
  const shD = 3.15; // Breite entlang Wurflinie (Z)
  const hFront = 2.28; // höhere offene Seite zum Ziel (+X)
  const hBack = 1.62; // niedrigere Rückseite (-X)
  const hw = shW * 0.5;
  const hd = shD * 0.5;

  // 6 Rundholz-Pfosten (3 vorn hoch, 3 hinten niedriger) mit Seilbindungen
  for (const pz of [-hd, 0, hd]) {
    kit.cyl(sh, 0.085, 0.10, hFront, 6, 'woodCut', { x: hw, y: 0, z: pz, tint: 0xbca486, baseDark: 0.80 });
    kit.cyl(sh, 0.085, 0.10, hBack, 6, 'woodCut', { x: -hw, y: 0, z: pz, tint: 0xb69e80, baseDark: 0.78 });
    kit.poleBetween(sh, [-hw - 0.34, hBack - 0.06, pz], [hw + 0.38, hFront + 0.06, pz], 0.062, 0.056, 'woodCut', { seg: 5, tint: 0xc4ac8e });
  }
  // Längsbalken & Rückseiten-Geländer + einfache Sitz-/Ablagebank an der Rückwand (-X)
  kit.poleBetween(sh, [hw, hFront - 0.08, -hd - 0.28], [hw, hFront - 0.08, hd + 0.28], 0.075, 0.075, 'woodCut', { seg: 5, tint: 0xc2aa8c });
  kit.poleBetween(sh, [-hw, hBack - 0.08, -hd - 0.28], [-hw, hBack - 0.08, hd + 0.28], 0.075, 0.075, 'woodCut', { seg: 5, tint: 0xc2aa8c });
  for (const ryH of [0.55, 1.08]) {
    kit.poleBetween(sh, [-hw, ryH, -hd], [-hw, ryH, hd], 0.044, 0.044, 'woodCut', { seg: 4, tint: 0xbaa284 });
  }
  // Rustikale Holzbank im Unterstand
  kit.box(sh, 0.44, 0.09, shD - 0.25, 'timber', { x: -hw + 0.34, y: 0.46, uv: 1.1, tint: 0xc6ae90 });
  for (const bz of [-hd * 0.7, hd * 0.7]) {
    kit.cyl(sh, 0.06, 0.07, 0.46, 5, 'woodCut', { x: -hw + 0.34, y: 0, z: bz, tint: 0xb69e80 });
  }

  // Kräftiges gestuftes Schilf-Pultdach + 4 äußere Quer-Haltestangen & Seilbindungen (wie vorlage-k_range.png)
  const roofSpanX = shW + 0.88;
  const roofSpanZ = shD + 0.86;
  const roofRise = hFront - hBack;
  const roofSlopeLen = Math.hypot(roofSpanX, roofRise);
  const roofAng = Math.atan2(roofRise, roofSpanX);
  const roofMidY = (hFront + hBack) * 0.5 + 0.14;

  const rSlab = new THREE.BoxGeometry(roofSlopeLen, 0.20, roofSpanZ);
  kit.place(sh, rSlab, 'thatch', { x: 0.02, y: roofMidY, rz: roofAng, uv: 1.55, baseDark: 0.86, topDark: 1.08 });
  // Zweite leicht überlappende Stroh-Deckschicht oben für organisch gestufte Schilf-Optik
  const rCap = new THREE.BoxGeometry(roofSlopeLen * 0.56, 0.14, roofSpanZ - 0.08);
  kit.place(sh, rCap, 'thatch', {
    x: 0.02 + roofSpanX * 0.18,
    y: roofMidY + roofRise * 0.18 + 0.08,
    rz: roofAng,
    uv: 1.45,
    baseDark: 0.90,
    topDark: 1.12,
  });
  // 4 helle Rundholz-Querstangen oben auf dem Schilfdach + 2 Seiten-Windlatten
  for (const frac of [-0.42, -0.14, 0.14, 0.42]) {
    const lx = frac * roofSpanX;
    const ly = roofMidY + frac * roofRise + (frac > 0 ? 0.20 : 0.14);
    kit.poleBetween(sh, [lx, ly, -roofSpanZ * 0.5 - 0.06], [lx, ly, roofSpanZ * 0.5 + 0.06], 0.044, 0.044, 'woodCut', { seg: 5, tint: 0xd2bc9e });
  }
  for (const sz of [-1, 1] as const) {
    kit.poleBetween(
      sh,
      [-roofSpanX * 0.48, roofMidY - roofRise * 0.48 + 0.18, sz * (roofSpanZ * 0.46)],
      [roofSpanX * 0.48, roofMidY + roofRise * 0.48 + 0.24, sz * (roofSpanZ * 0.46)],
      0.042,
      0.042,
      'woodCut',
      { seg: 5, tint: 0xd2bc9e },
    );
  }

  // Kleines Speergestell direkt im/am Unterstand + Steinhaufen darunter
  kit.weaponRack(sh, { x: 0.15, z: -0.95, ry: Math.PI * 0.45, w: 1.10, spears: 4, shields: 0 });
  kit.stoneHeap(sh, { x: 0.45, z: 0.72, radius: 0.34, count: 7, seed: 81 });

  // 2. Zentrale Wurflinie: Haupt-Speerständer, 3 offene Körbe mit sichtbaren Schleudersteinen & 2 Steinhaufen
  kit.weaponRack(g, { x: -0.32, z: 1.82, ry: 0.36, w: 1.55, spears: 5, shields: 0 });

  for (const [bx, bz] of [[-1.12, 1.05], [-0.95, 1.75], [0.58, 2.38]] as const) {
    kit.openBasket(g, { x: bx, z: bz, r: 0.27, h: 0.30 });
    kit.stoneHeap(g, { x: bx, y: 0.24, z: bz, radius: 0.20, count: 5, seed: Math.round((bx + 5) * 19) });
  }
  kit.stoneHeap(g, { x: -0.38, z: 2.55, radius: 0.38, count: 8, seed: 89 });
  kit.stoneHeap(g, { x: 0.98, z: 2.15, radius: 0.28, count: 6, seed: 97 });

  // Kleine Fackel-Feuerschale auf Holzpfahl am Unterstand-Pfosten (nachts warmes Trainingslicht)
  if (daylight.nightGlow > 0.12) {
    kit.cyl(g, 0.065, 0.08, 1.48, 5, 'woodCut', { x: -1.18, y: 0, z: 1.92, tint: 0xb69e80 });
    kit.cyl(g, 0.16, 0.09, 0.16, 7, 'fieldstone', { x: -1.18, y: 1.44, z: 1.92 });
    addCampfireFlames(g, daylight, anims, {
      x: -1.18,
      y: 1.54,
      z: 1.92,
      radius: 0.16,
      height: 0.34,
      dayOpacity: 0.75,
      nightOpacity: 0.90,
      seed: 61,
      light: true,
      lightIntensity: 4.2,
      lightRange: 7.5,
      lightDecay: 1.8,
      halo: true,
      haloScale: 0.55,
      haloOpacity: 0.28,
    });
  }

  // 3. Drei Strohbündel-Ziele mit bemalten Fell-Zielscheiben (offen zum Wurfstand & Betrachter eingedreht!)
  const targetRow = new THREE.Group();
  targetRow.position.set(1.62, 0, -1.48);
  targetRow.rotation.y = -Math.PI * 0.24;
  g.add(targetRow);

  for (const tx of [-1.42, 0, 1.42]) {
    kit.strawTarget(targetRow, { x: tx, z: 0.55, scale: 1.08 });
  }

  // 4. Strukturierter Erd-, Geröll-, Reisig- & Baumstamm-Fangwall direkt hinter den 3 Zielen
  for (let i = 0; i < 6; i++) {
    const mx = -1.90 + (i / 5) * 3.80;
    const mr = 0.58 + hash01(i * 17 + 3) * 0.18;
    const mound = new THREE.DodecahedronGeometry(mr, 0);
    mound.scale(1.22, 0.64 + hash01(i * 23) * 0.16, 0.88);
    applyTriplanarUV(mound, 0.9);
    kit.place(targetRow, mound, 'fieldstone', {
      x: mx,
      y: mr * 0.34,
      z: -0.92 + (hash01(i * 11) - 0.5) * 0.16,
      ry: hash01(i * 31) * Math.PI,
      tint: 0x867058,
      baseDark: 0.68,
      topDark: 0.96,
    });
  }
  // Reisig-Äste oben auf dem Erdwall (wie in vorlage-k_range.png)
  for (let i = 0; i < 8; i++) {
    const bx = -1.75 + (i / 7) * 3.5;
    kit.poleBetween(
      targetRow,
      [bx - 0.48, 0.62 + (i % 2) * 0.08, -0.70 - (i % 3) * 0.14],
      [bx + 0.52, 0.74 + ((i + 1) % 2) * 0.08, -0.98 + (i % 2) * 0.16],
      0.032,
      0.024,
      'woodCut',
      { seg: 4, tint: 0xb69c7e },
    );
  }
  // 4 geschichtete horizontale Fang-Baumstämme frei vor dem Erdwall + 4 Haltepfähle
  for (let row = 0; row < 4; row++) {
    kit.log(targetRow, 0.135, 4.15, {
      x: 0,
      y: 0.14 + row * 0.23,
      z: -0.14 - row * 0.05,
      rz: Math.PI / 2,
      seg: 6,
    });
  }
  for (const px of [-1.82, -0.60, 0.60, 1.82]) {
    kit.cyl(targetRow, 0.068, 0.080, 1.15, 5, 'woodCut', { x: px, y: 0, z: 0.02, tint: 0xc6ae90 });
  }
  kit.stoneHeap(targetRow, { x: 2.15, z: 0.25, radius: 0.38, count: 6, seed: 103 });
  kit.stoneHeap(targetRow, { x: -2.10, z: -0.25, radius: 0.34, count: 5, seed: 109 });

  return g;
}

// ── 6. Lager der Krieger (k_camp, size 6) ────────────────────────────────────
// Vorlage: Urzeit-Zeltlager – drei kegelförmige Fellzelte (Tipis mit oben gekreuzten
// Stangen und Feldstein-Sockel) im Halbkreis um eine zentrale Feuerstelle (Feuer,
// Funken & Rauch nur als Effekt), Trockengestelle mit Häuten, Vorratsbündel, Körbe & Holzstapel.

function buildKriegerlager(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  // 1. Drei kegelförmige Fellzelte / Tipis im Halbkreis um die zentrale Feuerstelle
  kit.hideTipi(g, { x: 0.0, z: -2.52, radius: 1.54, height: 2.72, ry: 0.02, seed: 13 });
  kit.hideTipi(g, { x: -2.72, z: -0.32, radius: 1.46, height: 2.55, ry: 0.88, seed: 29 });
  kit.hideTipi(g, { x: 2.74, z: -0.22, radius: 1.46, height: 2.58, ry: -0.84, seed: 47 });

  // 2. Zentrale Steinring-Feuerstelle (Feuer, Funken & Rauch ausschließlich als beweglicher Effekt)
  const fx = 0.0;
  const fz = 0.92;
  kit.firePit(g, { x: fx, z: fz, radius: 0.84, natural: true, emberScale: 0.38, stoneBright: 1.22 });
  addCampfireFlames(g, daylight, anims, {
    x: fx,
    y: 0.14,
    z: fz,
    radius: 0.34,
    height: 0.54,
    dayOpacity: 0.72,
    nightOpacity: 0.90,
    seed: 71,
    light: true,
    lightIntensity: 5.4,
    lightRange: 8.4,
    lightDecay: 1.75,
    halo: true,
    haloScale: 0.62,
    haloOpacity: 0.32,
  });
  addFireSparks(g, daylight, anims, {
    x: fx,
    y: 0.42,
    z: fz,
    radius: 0.32,
    height: 1.55,
    count: 9,
    seed: 73,
  });
  addRisingSmoke(g, daylight, anims, {
    x: fx,
    y: 0.74,
    z: fz,
    height: 2.25,
    radius: 0.24,
    count: 7,
    opacity: 0.24,
    drift: 0.35,
    speed: 0.35,
    seed: 71,
  });

  // 3. Drei Fell-Trockengestelle (eines vorn-rechts & zwei kleinere hinten zwischen den Tipis)
  kit.hideDryingRack(g, { x: 1.55, z: 2.88, w: 1.32, h: 1.18, ry: -0.42, tint: 0xf4e0be, double: true });
  kit.hideDryingRack(g, { x: -1.85, z: -2.18, w: 1.05, h: 1.02, ry: 0.48, tint: 0xebd0a6, double: true });
  kit.hideDryingRack(g, { x: 1.88, z: -2.12, w: 1.02, h: 1.00, ry: -0.52, tint: 0xe2ba8c });

  // 4. Vorratsbündel, Lederbeutel, Körbe & Holzstapel (genau wie in vorlage-k_camp.png)
  // Vorn-links: aufgerollte Felle + Lederbeutel + kleiner Arbeitsblock
  kit.supplyBundle(g, { x: -2.75, z: 1.88, len: 0.82, r: 0.22, ry: 0.28, tint: 0xdca878 });
  kit.leatherPouch(g, { x: -2.42, z: 2.38, scale: 0.96, ry: 0.4, tint: 0xf0dac0 });
  kit.box(g, 0.72, 0.14, 0.46, 'woodCut', { x: -2.12, y: 0.32, z: 1.86, ry: -0.25, tint: 0xbaa284 });
  for (const sx of [-0.26, 0.26]) {
    kit.cyl(g, 0.055, 0.065, 0.34, 5, 'woodCut', { x: -2.12 + sx, y: 0, z: 1.86, tint: 0xae9678 });
  }

  // Vorn-mitte-links: niedriges Holz-Gestell mit 2 gebundenen Vorratsbündeln
  kit.supplyBundle(g, { x: -1.02, z: 3.12, len: 0.92, r: 0.24, ry: -0.35, tint: 0xc89262 });
  kit.supplyBundle(g, { x: -0.92, z: 2.86, y: 0.34, len: 0.84, r: 0.18, ry: -0.35, tint: 0xebd4b0 });
  kit.openBasket(g, { x: 0.56, z: 3.06, r: 0.25, h: 0.30 });

  // Hinten neben dem Haupt-Tipi: Korb, Vorratsbündel & Reisighaufen
  kit.openBasket(g, { x: 1.32, z: -1.18, r: 0.24, h: 0.30 });
  kit.supplyBundle(g, { x: 1.72, z: -1.35, len: 0.68, r: 0.20, ry: 0.62, tint: 0xd4a070 });
  kit.firewoodTeepee(g, { x: -1.45, z: -1.25, radius: 0.46, count: 7, seed: 83 });

  // Rechts vorn: gespaltener Brennholzstapel + etwas Anmachholz an der Feuerstelle
  kit.firewoodStack(g, 1.05, 0.46, 0.68, 2.75, 0, 2.02, -0.52, 19);
  kit.firewoodTeepee(g, { x: 0.95, z: 1.62, radius: 0.36, count: 6, seed: 87 });

  return g;
}

// ── Lauf 2: Epoche 1, Lager und Rohstoffe ────────────────────────────────────

// ── 7. Steinlager (s_stonestore, size 5, model: store) ───────────────────────
// Vorlage: U-förmiges Gehege aus trocken geschichteten Feldsteinmauern mit eingezogener
// Toröffnung vorn (+Z), Pultdach aus genähten Hirschhäuten auf 4 gegabelten Rundholzpfosten
// mit Kopfbändern über dem hinteren Bereich, 3 sortierte Haufen (Flusskiesel hinten,
// dunkle Feuersteinknollen links, graue Feldsteine rechts), Tragekorb rechts, Holzhebel links.

function buildSteinlager(kit: BauKit): THREE.Group {
  const g = new THREE.Group();

  const encW = 4.20; // X
  const encD = 4.10; // Z (kompakt, damit die vorgesetzten Waren von buildFillGoods frei davor stehen!)
  const zOff = -0.22; // leicht nach hinten versetzt
  const hw = encW * 0.5;
  const hd = encD * 0.5;
  const wallH = 0.96;
  const wallT = 0.48;
  const gateHalfW = 0.86;

  // 0. Heller, sandig-kiesiger Naturboden im Gehege (kontrastiert gut zu den Steinhaufen)
  kit.box(g, encW - 0.24, 0.035, encD - 0.24, 'cobblePad', {
    y: -0.01,
    z: zOff,
    uv: 1.5,
    tint: 0xe6d8be,
    baseDark: 0.96,
    topDark: 1.08,
    brighten: 1.24,
    shadow: false,
  });

  // 1. U-förmige Trockenmauer aus geschichteten unbehauenen Feldsteinen + saubere Ecksteine + Tor-Flügel (+Z)
  kit.dryStoneWall(g, -hw, zOff - hd, hw, zOff - hd, wallH + 0.08, wallT, 11);
  kit.dryStoneWall(g, -hw, zOff - hd, -hw, zOff + hd, wallH, wallT, 17);
  kit.dryStoneWall(g, hw, zOff - hd, hw, zOff + hd, wallH, wallT, 23);
  kit.dryStoneWall(g, -hw, zOff + hd, -gateHalfW, zOff + hd, wallH * 0.92, wallT, 29);
  kit.dryStoneWall(g, gateHalfW, zOff + hd, hw, zOff + hd, wallH * 0.92, wallT, 37);

  // Rundliche Feldstein-Eckpfeiler an den 4 Außen- & 2 Torecken (schließt alle Ecken nahtlos!)
  const corners: Array<[number, number, number]> = [
    [-hw, zOff - hd, wallH + 0.06],
    [hw, zOff - hd, wallH + 0.06],
    [-hw, zOff + hd, wallH],
    [hw, zOff + hd, wallH],
    [-gateHalfW, zOff + hd, wallH * 0.92],
    [gateHalfW, zOff + hd, wallH * 0.92],
  ];
  corners.forEach(([cx, cz, ch], ci) => {
    for (let row = 0; row < 3; row++) {
      const sr = 0.25 + (row === 0 ? 0.04 : 0);
      const st = new THREE.OctahedronGeometry(sr, 0);
      st.scale(1.18, 0.68, 1.12);
      applyTriplanarUV(st, 0.5);
      kit.place(g, st, 'fieldstone', {
        x: cx,
        y: 0.16 + row * (ch * 0.30),
        z: cz,
        ry: ci * 0.7 + row * 0.5,
        baseDark: 0.80,
        topDark: 1.08,
        brighten: 1.16,
      });
    }
  });

  // 2. Vier gegabelte Rundholzpfosten + Kopfbänder + genähtes Fell-Pultdach über der hinteren Hälfte
  const canW = encW - 0.48;
  const canD = 2.25;
  const canZ = zOff - hd + 1.24;
  const hBack = 1.66;
  const hFront = 2.22;
  const pxSpan = canW * 0.48;
  const pzBack = canZ - canD * 0.44;
  const pzFront = canZ + canD * 0.44;

  for (const sx of [-1, 1] as const) {
    kit.forkedPost(g, { x: sx * pxSpan, z: pzBack, h: hBack, r: 0.095 });
    kit.forkedPost(g, { x: sx * pxSpan, z: pzFront, h: hFront, r: 0.098 });
    kit.poleBetween(
      g,
      [sx * pxSpan, hFront - 0.64, pzFront],
      [sx * pxSpan, hFront - 0.04, pzFront - 0.56],
      0.046,
      0.038,
      'woodCut',
      { seg: 4, tint: 0xc6b092 },
    );
    // Sichtbare Seilbindung vom vorderen Pfosten an die Seitenmauer
    kit.poleBetween(
      g,
      [sx * pxSpan, wallH * 0.88, pzFront],
      [sx * (hw + 0.14), wallH * 0.88, pzFront + 0.18],
      0.024,
      0.024,
      'rope',
      { seg: 4, shadow: false },
    );
  }

  kit.hideCanopy(g, {
    w: canW + 0.34,
    d: canD + 0.30,
    hBack,
    hFront,
    z: canZ,
    rafters: 6,
    mat: 'hide',
    seed: 19,
  });

  // 3. Drei klar getrennte, volle Steinhaufen im Gehege (genau wie vorlage-s_stonestore.png!)
  // Hinten mittig unter dem Dach: glatte runde Flusskiesel
  kit.stoneCluster(g, { x: -0.08, z: zOff - 0.56, radius: 0.84, count: 20, kind: 'pebble', seed: 13 });
  // Links vorn: dunkle angeschlagene Feuersteinknollen (mit heller Kreiderinde)
  kit.stoneCluster(g, { x: -1.04, z: zOff + 0.72, radius: 0.66, count: 14, kind: 'flint', seed: 29 });
  // Rechts mittig: große helle graue Feldsteinbrocken
  kit.stoneCluster(g, { x: 0.98, z: zOff + 0.10, radius: 0.72, count: 12, kind: 'boulder', seed: 43 });

  // 4. Geflochtener Tragekorb mit Henkeln rechts + langer Holz-Hebelstab links an der Mauer
  kit.openBasket(g, { x: 0.96, z: zOff + 1.12, r: 0.32, h: 0.36 });
  for (const sx of [-1, 1] as const) {
    const hdl = new THREE.TorusGeometry(0.08, 0.018, 4, 8, Math.PI);
    kit.place(g, hdl, 'rope', { x: 0.96 + sx * 0.30, y: 0.36, z: zOff + 1.12, ry: Math.PI / 2, brighten: 1.12 });
  }
  kit.poleBetween(
    g,
    [-hw + 0.36, 0.04, zOff + 1.28],
    [-hw + 0.24, 1.38, zOff + 0.24],
    0.044,
    0.038,
    'woodCut',
    { seg: 5, tint: 0xcab494 },
  );

  return g;
}

// ── 8. Werkzeuglager (s_toolstore, size 4.5, model: store) ───────────────────
// Vorlage: Offener Urzeit-Unterstand mit steilem Schilf-Satteldach (First entlang X,
// 5 gekreuzte Windreiter-Paare & 2 waagerechte Haltestangen auf den Schrägen),
// gegabelte Rundholzpfosten mit Seilbindungen & Querlatten an den Giebelseiten,
// niedrige Feldstein-Trockenmauer hinten und an den Seiten, innen 2 niedrige Rundholz-Werkzeugbänke
// mit Steinbeilen, Steinhämmern & Faustkeilen, Korb voller Feuersteinklingen & angelehnte Holzschäfte.

function buildWerkzeuglager(kit: BauKit): THREE.Group {
  const g = new THREE.Group();

  const w = 4.35; // X (Firstlänge)
  const d = 3.15; // Z (Tiefe)
  const hw = w * 0.5;
  const hd = d * 0.5;
  const zOff = -0.18;
  const postH = 2.05;
  const roofH = 1.48;
  const wallH = 0.68;

  // 1. Niedrige Feldstein-Trockenmauer hinten (-Z) & an den beiden Giebelseiten (-X, +X)
  kit.dryStoneWall(g, -hw - 0.10, zOff - hd - 0.08, hw + 0.10, zOff - hd - 0.08, wallH, 0.42, 7);
  kit.dryStoneWall(g, -hw - 0.10, zOff - hd - 0.08, -hw - 0.10, zOff + hd + 0.06, wallH * 0.94, 0.42, 13);
  kit.dryStoneWall(g, hw + 0.10, zOff - hd - 0.08, hw + 0.10, zOff + hd + 0.06, wallH * 0.94, 0.42, 19);

  // 2. Gegabelte Rundholzpfosten (vorn 2 an den Ecken → ganze Front frei; hinten 3; seitlich je 1 Mittelpfosten)
  const postCoords: Array<[number, number]> = [
    [-hw, zOff + hd],
    [hw, zOff + hd],
    [-hw, zOff],
    [hw, zOff],
    [-hw, zOff - hd],
    [0, zOff - hd],
    [hw, zOff - hd],
  ];
  for (const [px, pz] of postCoords) {
    kit.forkedPost(g, { x: px, z: pz, h: postH, r: 0.095 });
  }
  // Obere Traufpfetten (vorn & hinten entlang X) + seitliche Querlatten & Kopfbänder
  for (const sz of [-1, 1] as const) {
    kit.poleBetween(g, [-hw - 0.36, postH - 0.02, zOff + sz * hd], [hw + 0.36, postH - 0.02, zOff + sz * hd], 0.082, 0.082, 'woodCut', { seg: 6, tint: 0xc8b294 });
  }
  for (const sx of [-1, 1] as const) {
    // Giebel-Balken + 2 Seitenriegel + Firstständer
    kit.poleBetween(g, [sx * hw, postH - 0.04, zOff - hd - 0.24], [sx * hw, postH - 0.04, zOff + hd + 0.24], 0.072, 0.072, 'woodCut', { seg: 5, tint: 0xc4ae90 });
    kit.poleBetween(g, [sx * hw, 1.32, zOff - hd], [sx * hw, 1.32, zOff + hd], 0.046, 0.046, 'woodCut', { seg: 4, tint: 0xbca486 });
    kit.poleBetween(g, [sx * hw, postH - 0.56, zOff + hd], [sx * (hw - 0.46), postH - 0.04, zOff + hd], 0.044, 0.038, 'woodCut', { seg: 4, tint: 0xbca486 });
    kit.poleBetween(g, [sx * hw, postH, zOff], [sx * hw, postH + roofH - 0.08, zOff], 0.070, 0.062, 'woodCut', { seg: 5, tint: 0xc0a88a });
  }

  // 3. Steiles dickes Schilf-Satteldach (First entlang X) + 5 gekreuzte Windreiter-Paare & Haltestangen!
  kit.gableRoof(g, {
    w: d,
    d: w,
    h: roofH,
    x: 0,
    y: postH + 0.02,
    z: zOff,
    ry: Math.PI / 2,
    roofMat: 'thatch',
    trimMat: 'woodCut',
    ridgeMat: 'woodCut',
    overhangX: 0.46,
    overhangZ: 0.44,
    thickness: 0.22,
    rafters: 6,
    windBattens: 0,
    thatchEdge: false,
    uv: 2.2,
  });

  // 5 gekreuzte Windreiter am First + 2 lange waagerechte Haltestangen auf jeder Dachschräge (wie vorlage-s_toolstore.png!)
  const slopeRun = hd + 0.46;
  const halfLen = hw + 0.34;
  for (let i = 0; i < 5; i++) {
    const rx = -halfLen + 0.36 + (i / 4) * (halfLen * 2 - 0.72);
    for (const sz of [-1, 1] as const) {
      kit.poleBetween(
        g,
        [rx, postH + roofH * 0.48 + 0.28, zOff + sz * (slopeRun * 0.50)],
        [rx, postH + roofH + 0.56, zOff - sz * 0.30],
        0.046,
        0.038,
        'woodCut',
        { seg: 5, tint: 0xd4be9e },
      );
    }
    const knot = new THREE.TorusGeometry(0.088, 0.020, 4, 7);
    kit.place(g, knot, 'rope', { x: rx, y: postH + roofH + 0.28, z: zOff, brighten: 1.18 });
  }
  for (const sz of [-1, 1] as const) {
    for (const f of [0.56, 0.84]) {
      const ly = postH + roofH * f + 0.33;
      const lz = zOff + sz * (slopeRun * (1 - f) + 0.14);
      kit.poleBetween(g, [-halfLen, ly, lz], [halfLen, ly, lz], 0.042, 0.042, 'woodCut', { seg: 5, tint: 0xd6c0a0 });
    }
  }

  // 4. Zwei gut sichtbare Rundholz-Werkzeugbänke im Inneren mit Steinbeilen, Steinhämmern & Faustkeilen!
  const addToolBench = (bx: number, bz: number, bw: number, ry: number, withHammers: boolean) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = ry;
    g.add(bg);
    for (const lx of [-bw * 0.40, bw * 0.40]) {
      for (const lz of [-0.26, 0.26]) {
        kit.cyl(bg, 0.050, 0.058, 0.60, 5, 'woodCut', { x: lx, y: 0, z: lz, tint: 0xc8b292, brighten: 1.12 });
      }
      kit.poleBetween(bg, [lx, 0.58, -0.34], [lx, 0.58, 0.34], 0.046, 0.046, 'woodCut', { seg: 5, tint: 0xd0ba98 });
    }
    for (const lz of [-0.20, 0, 0.20]) {
      kit.poleBetween(bg, [-bw * 0.50, 0.63, lz], [bw * 0.50, 0.63, lz], 0.058, 0.058, 'woodCut', { seg: 5, tint: 0xd6c2a2 });
    }
    for (let i = 0; i < 5; i++) {
      const tx = -bw * 0.38 + (i / 4) * (bw * 0.76);
      kit.poleBetween(bg, [tx, 0.71, -0.30], [tx + 0.04, 0.71, 0.32], 0.026, 0.022, 'woodCut', { seg: 4, tint: 0xe6d2b0 });
      if (withHammers && i % 2 === 0) {
        const hm = new THREE.DodecahedronGeometry(0.105, 0);
        hm.scale(1.3, 0.78, 0.85);
        kit.place(bg, hm, 'fieldstone', { x: tx + 0.03, y: 0.75, z: 0.16, tint: 0xd6d2c8, brighten: 1.28 });
      } else {
        const bl = new THREE.OctahedronGeometry(0.11, 0);
        bl.scale(1.4, 0.44, 0.68);
        kit.place(bg, bl, 'fieldstone', { x: tx + 0.04, y: 0.73, z: 0.18, ry: 0.25, tint: 0x9aa4b0, brighten: 1.25 });
      }
      const bd = new THREE.TorusGeometry(0.044, 0.014, 4, 6);
      kit.place(bg, bd, 'rope', { x: tx + 0.03, y: 0.72, z: 0.16, brighten: 1.15 });
    }
  };

  addToolBench(-1.12, zOff + 0.32, 1.78, Math.PI * 0.45, false);
  addToolBench(0.76, zOff - 0.16, 1.92, -0.22, true);

  // 5. Geflochtener Korb voller heller Feuersteinklingen vorn + stehender Steinhammer & angelehnte Holzschäfte
  kit.openBasket(g, { x: 0.28, z: zOff + 0.96, r: 0.29, h: 0.32 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const blade = new THREE.OctahedronGeometry(0.088, 0);
    blade.scale(0.55, 1.75, 0.38);
    kit.place(g, blade, 'fieldstone', {
      x: 0.28 + Math.cos(a) * 0.10,
      y: 0.34,
      z: zOff + 0.96 + Math.sin(a) * 0.10,
      rx: (i % 2 - 0.5) * 0.35,
      ry: a,
      tint: 0x9fa8b4,
      brighten: 1.28,
    });
  }
  // Stehender Steinhammer neben dem Korb (wie in vorlage-s_toolstore.png)
  kit.poleBetween(g, [0.92, 0.08, zOff + 1.04], [0.84, 0.88, zOff + 0.62], 0.026, 0.022, 'woodCut', { seg: 4, tint: 0xe2cca8 });
  const shHead = new THREE.DodecahedronGeometry(0.11, 0);
  shHead.scale(1.35, 0.78, 0.85);
  kit.place(g, shHead, 'fieldstone', { x: 0.92, y: 0.10, z: zOff + 1.04, tint: 0xd0ccc2, brighten: 1.24 });

  // 3 blanke Holzschäfte rechts am Pfosten gelehnt
  for (let i = 0; i < 3; i++) {
    kit.poleBetween(g, [hw - 0.28 + i * 0.09, 0.02, zOff + hd - 0.24], [hw - 0.06 + i * 0.04, 1.24, zOff + hd - 0.06], 0.028, 0.024, 'woodCut', { seg: 4, tint: 0xe0caa6 });
  }
  // 2 fertige Steinbeile links am Vorderpfosten gelehnt
  for (let i = 0; i < 2; i++) {
    kit.poleBetween(g, [-hw + 0.18 + i * 0.14, 0.04, zOff + hd + 0.16], [-hw + 0.04 + i * 0.08, 0.94, zOff + hd - 0.04], 0.026, 0.022, 'woodCut', { seg: 4, tint: 0xe0caa6 });
    const bl = new THREE.OctahedronGeometry(0.10, 0);
    bl.scale(1.35, 0.45, 0.62);
    kit.place(g, bl, 'fieldstone', { x: -hw + 0.16 + i * 0.14, y: 0.09, z: zOff + hd + 0.16, tint: 0xb6bcc6, brighten: 1.26 });
  }

  return g;
}

// ── 9. Holzlager (s_woodstore, size 5, model: store) ─────────────────────────
// Vorlage: Langer offener Pultdach-Unterstand auf 6 gegabelten Rundholzpfosten mit Kopfbändern,
// Feldstein-Sockel hinten & seitlich, waagerecht geschichtete Rundholz-Rück- und Seitenwände,
// Rinden-/Fell-Pultdach mit gebundenen Stangen & 6 Beschwerungs-Feldsteinen oben drauf,
// innen Brennholzstapel links, langer Rundholzstapel hinten & vorn-rechts, 3 helle Birkenrinden-Rollen.

function buildHolzlager(kit: BauKit): THREE.Group {
  const g = new THREE.Group();

  const w = 5.10; // X (lange Front)
  const d = 2.65; // Z (Tiefe)
  const hw = w * 0.5;
  const hd = d * 0.5;
  const zOff = -0.22;
  const hFront = 2.18;
  const hBack = 1.46;
  const stoneH = 0.52;

  // 1. Niedriger Feldstein-Sockel hinten & an den beiden kurzen Seiten
  kit.dryStoneWall(g, -hw - 0.06, zOff - hd - 0.06, hw + 0.06, zOff - hd - 0.06, stoneH, 0.38, 13);
  kit.dryStoneWall(g, -hw - 0.06, zOff - hd - 0.06, -hw - 0.06, zOff + hd, stoneH, 0.38, 19);
  kit.dryStoneWall(g, hw + 0.06, zOff - hd - 0.06, hw + 0.06, zOff + hd, stoneH, 0.38, 29);

  // 2. Rück- und Seitenwände aus waagerecht gestapelten Rundhölzern zwischen Haltepfählen
  for (let row = 0; row < 5; row++) {
    const ryH = stoneH + 0.08 + row * 0.175;
    if (ryH < hBack - 0.04) {
      kit.log(g, 0.082, w + 0.16, { x: 0, y: ryH, z: zOff - hd - 0.04, rz: Math.PI / 2, seg: 6 });
    }
    for (const sx of [-1, 1] as const) {
      const sideH = stoneH + 0.08 + row * 0.18;
      if (sideH < hBack + 0.15) {
        kit.log(g, 0.080, d - 0.12, { x: sx * (hw + 0.02), y: sideH, z: zOff - 0.04, rx: Math.PI / 2, seg: 6 });
      }
    }
  }
  // Kleine Doppel-Haltepfähle außen an den Seitenwänden
  for (const sx of [-1, 1] as const) {
    kit.cyl(g, 0.048, 0.056, hBack + 0.12, 5, 'woodCut', { x: sx * (hw + 0.14), y: 0, z: zOff + 0.22, tint: 0xbca486 });
    kit.cyl(g, 0.048, 0.056, hBack + 0.12, 5, 'woodCut', { x: sx * (hw - 0.12), y: 0, z: zOff + 0.22, tint: 0xbca486 });
  }

  // 3. 6 gegabelte Rundholzpfosten (3 vorn hoch, 3 hinten tief) + schräge Kopfbänder
  for (const px of [-hw, 0, hw]) {
    kit.forkedPost(g, { x: px, z: zOff + hd, h: hFront, r: 0.095 });
    kit.forkedPost(g, { x: px, z: zOff - hd, h: hBack, r: 0.088 });
    // Kopfbänder an den vorderen Pfosten
    for (const dir of px === 0 ? [-1, 1] : [px < 0 ? 1 : -1]) {
      kit.poleBetween(
        g,
        [px, hFront - 0.58, zOff + hd],
        [px + dir * 0.52, hFront - 0.04, zOff + hd],
        0.042,
        0.036,
        'woodCut',
        { seg: 4, tint: 0xc4ae90 },
      );
    }
  }

  // 4. Warm-verwittertes Rinden-/Holz- & Fell-Pultdach mit gebundenen Haltestangen & 6 runden Feldsteinen als Beschwerung
  kit.hideCanopy(g, {
    w: w + 0.52,
    d: d + 0.52,
    hBack,
    hFront,
    z: zOff,
    rafters: 7,
    mat: 'woodCut',
    seed: 23,
  });
  // Zusätzliche waagerechte Beschwerungs-Stangen oben auf dem Rindendach (genau wie vorlage-s_woodstore.png)
  const rise = hFront - hBack;
  const tiltX = -Math.atan2(rise, d + 0.52);
  const midY = (hFront + hBack) * 0.5 + 0.16;
  const topPoleGrp = new THREE.Group();
  topPoleGrp.position.set(0, midY + 0.04, zOff);
  topPoleGrp.rotation.x = tiltX;
  g.add(topPoleGrp);
  for (const fz of [-0.36, -0.04, 0.28]) {
    kit.poleBetween(
      topPoleGrp,
      [-hw - 0.36, 0.07, fz * (d + 0.52)],
      [hw + 0.36, 0.07, fz * (d + 0.52)],
      0.036,
      0.034,
      'woodCut',
      { seg: 5, tint: 0xd8c4a4 },
    );
  }
  for (const fx of [-1.05, 1.25]) {
    const fSh = new THREE.Shape();
    fSh.moveTo(-0.56, 0.44);
    fSh.quadraticCurveTo(0, 0.34, 0.56, 0.44);
    fSh.quadraticCurveTo(0.48, 0, 0.58, -0.50);
    fSh.quadraticCurveTo(0, -0.34, -0.58, -0.50);
    fSh.quadraticCurveTo(-0.48, 0, -0.56, 0.44);
    const fGeo = new THREE.ExtrudeGeometry(fSh, { depth: 0.03, bevelEnabled: false, curveSegments: 4 });
    fGeo.rotateX(Math.PI / 2 + tiltX);
    kit.place(g, fGeo, 'hide', {
      x: fx,
      y: midY + rise * 0.46,
      z: zOff + (d + 0.52) * 0.45,
      tint: fx < 0 ? 0xf2dec0 : 0xe4c69a,
      baseDark: 0.92,
      topDark: 1.10,
      brighten: 1.06,
    });
  }
  // 6 runde Beschwerungs-Feldsteine oben auf dem Pultdach
  for (let i = 0; i < 6; i++) {
    const sx = -hw + 0.35 + (i / 5) * (w - 0.70);
    const fz = i % 2 === 0 ? 0.24 : -0.18;
    const sy = midY + fz * rise + 0.11;
    const sz = zOff + fz * (d + 0.52);
    const rock = new THREE.OctahedronGeometry(0.145, 0);
    rock.scale(1.18, 0.72, 0.95);
    applyTriplanarUV(rock, 0.45);
    kit.place(g, rock, 'fieldstone', { x: sx, y: sy, z: sz, ry: i * 0.9, tint: 0xd8d4ca, brighten: 1.26 });
  }

  // 5. Lager-Inhalt: Brennholzstapel links, Rundholzstapel hinten & vorn-rechts, 3 helle Birkenrinden-Rollen!
  kit.firewoodStack(g, 1.14, 0.68, 0.92, -1.62, 0, zOff + 0.34, 0.16, 11);
  kit.logStack(g, 4, 3, 0.125, 2.35, -0.45, 0, zOff - 0.48, 0, 5);
  kit.logStack(g, 3, 3, 0.125, 1.44, 0.62, 0, zOff + 0.52, 0.22, 9);

  // 3 aufgerollte Birkenrinden-Rollen rechts unter dem Dach (helles markantes Detail aus der Vorlage!)
  const barkRolls: Array<[number, number, number, number]> = [
    [1.66, 0.20, zOff + 0.60, 0.22],
    [1.96, 0.19, zOff + 0.90, 0.18],
    [1.58, 0.21, zOff - 0.36, -0.10],
  ];
  for (const [rx, ry, rz, rotY] of barkRolls) {
    const cyl = new THREE.CylinderGeometry(0.19, 0.20, 0.96, 8);
    cyl.rotateZ(Math.PI / 2);
    applyTriplanarUV(cyl, 0.7);
    kit.place(g, cyl, 'birchBark', { x: rx, y: ry, z: rz, ry: rotY, baseDark: 0.88, topDark: 1.14, brighten: 1.12 });
    const rope = new THREE.TorusGeometry(0.20, 0.018, 4, 8);
    rope.rotateY(Math.PI / 2);
    kit.place(g, rope, 'rope', { x: rx, y: ry, z: rz, ry: rotY, brighten: 1.16 });
  }

  return g;
}

// ── 10. Schilflager (s_reedstore, size 4.5, model: store) ────────────────────
// Vorlage: Offenes Trockengestell aus 6 gegabelten Rundholzpfosten mit flach geneigtem
// Schilf-Bündeldach samt gebundenen Querstangen, lockerem Feldstein-Kranz am Boden,
// 11 aufrecht stehenden gebundenen Schilfgarben an den Querlatten, liegenden Schilfbündeln
// & aufgerollten Faserseilen.

function buildSchilflager(kit: BauKit): THREE.Group {
  const g = new THREE.Group();

  const w = 4.65; // X
  const d = 2.65; // Z
  const hw = w * 0.5;
  const hd = d * 0.5;
  const zOff = -0.20;
  const hFront = 2.02;
  const hBack = 1.68;

  // 1. Lockerer Feldstein-Kranz rund um links, hinten & rechts (vorn breite Mitte frei!)
  const stonePositions: Array<[number, number]> = [];
  for (let i = 0; i < 7; i++) stonePositions.push([-hw + (i / 6) * w, zOff - hd - 0.12]);
  for (let i = 1; i <= 4; i++) {
    stonePositions.push([-hw - 0.14, zOff - hd + (i / 4) * d]);
    stonePositions.push([hw + 0.14, zOff - hd + (i / 4) * d]);
  }
  // Je 3 Randsteine vorn links & rechts außen (Mitte breit offen)
  for (const ox of [-hw + 0.22, -hw + 0.65, -hw + 1.08, hw - 1.08, hw - 0.65, hw - 0.22]) {
    stonePositions.push([ox, zOff + hd + 0.14]);
  }
  stonePositions.forEach(([sx, sz], i) => {
    const sr = 0.24 + hash01(i * 17 + 3) * 0.06;
    const rock = new THREE.OctahedronGeometry(sr, 0);
    rock.scale(1.18, 0.72, 0.96);
    applyTriplanarUV(rock, 0.5);
    kit.place(g, rock, 'fieldstone', {
      x: sx,
      y: sr * 0.44,
      z: sz,
      ry: hash01(i * 23) * Math.PI,
      tint: 0xdad4c8,
      baseDark: 0.84,
      brighten: 1.24,
    });
  });

  // 2. 6 gegabelte Rundholzpfosten + doppelte umlaufende Trocken-Querstangen mit Seilbindungen
  const frontPosts = [-hw, -0.58, 0.62, hw];
  for (const px of [-hw, 0, hw]) {
    kit.forkedPost(g, { x: px, z: zOff - hd, h: hBack, r: 0.088 });
  }
  for (const px of frontPosts) {
    // Vorn: zwei äußere Eckpfosten + ein mittlerer Teilungspfosten rechts der Öffnung (wie vorlage-s_reedstore.png)
    if (px === -0.58) continue;
    kit.forkedPost(g, { x: px, z: zOff + hd, h: hFront, r: 0.092 });
  }
  // Dach-Längsbalken vorn & hinten + Seiten- & Trocken-Querstangen
  kit.poleBetween(g, [-hw - 0.34, hFront - 0.04, zOff + hd], [hw + 0.34, hFront - 0.04, zOff + hd], 0.072, 0.072, 'woodCut', { seg: 5, tint: 0xcab494 });
  kit.poleBetween(g, [-hw - 0.34, hBack - 0.04, zOff - hd], [hw + 0.34, hBack - 0.04, zOff - hd], 0.072, 0.072, 'woodCut', { seg: 5, tint: 0xc4ae8e });
  for (const yBar of [0.68, 1.30]) {
    kit.poleBetween(g, [-hw, yBar, zOff - hd], [hw, yBar, zOff - hd], 0.044, 0.044, 'woodCut', { seg: 4, tint: 0xc2aa8c });
    for (const sx of [-1, 1] as const) {
      kit.poleBetween(g, [sx * hw, yBar, zOff - hd], [sx * hw, yBar, zOff + hd], 0.044, 0.044, 'woodCut', { seg: 4, tint: 0xc2aa8c });
    }
    // Kurzer Front-Riegel rechts neben der Öffnung
    kit.poleBetween(g, [0.62, yBar, zOff + hd], [hw, yBar, zOff + hd], 0.042, 0.042, 'woodCut', { seg: 4, tint: 0xc2aa8c });
  }

  // 3. Flaches leicht geneigtes Schilf-Bündeldach mit 3 langen Haltestangen & 2 Querstangen oben drauf!
  const roofW = w + 0.72;
  const roofD = d + 0.72;
  const rise = hFront - hBack;
  const slopeLen = Math.hypot(roofD, rise);
  const tiltX = -Math.atan2(rise, roofD);
  const midY = (hFront + hBack) * 0.5 + 0.14;

  const rSlab = new THREE.BoxGeometry(roofW, 0.22, slopeLen);
  kit.place(g, rSlab, 'thatch', { x: 0, y: midY, z: zOff, rx: tiltX, uv: 1.65, tint: 0xdcc896, baseDark: 0.88, topDark: 1.12 });
  // 3 Längs-Haltestangen + 3 Quer-Bindestangen oben auf dem Schilfdach
  const rGrp = new THREE.Group();
  rGrp.position.set(0, midY, zOff);
  rGrp.rotation.x = tiltX;
  g.add(rGrp);
  for (const fz of [-0.34, 0, 0.34]) {
    kit.poleBetween(rGrp, [-roofW * 0.5 - 0.06, 0.14, fz * slopeLen], [roofW * 0.5 + 0.06, 0.14, fz * slopeLen], 0.042, 0.040, 'woodCut', { seg: 5, tint: 0xd2bc9c });
  }
  for (const fx of [-0.36, 0, 0.36]) {
    kit.poleBetween(rGrp, [fx * roofW, 0.17, -slopeLen * 0.48], [fx * roofW, 0.17, slopeLen * 0.48], 0.036, 0.036, 'woodCut', { seg: 4, tint: 0xd0ba9a });
  }

  // 4. 11 volle aufrecht stehende gebundene Schilfgarben (links 3, hinten 4, rechts 4) in warmem Gold-Oliv!
  const tints = [0xe4dc98, 0xd6ce88, 0xece4a4, 0xcec682];
  for (let i = 0; i < 3; i++) {
    kit.reedSheaf(g, { x: -hw + 0.34, z: zOff - 0.72 + i * 0.70, h: 1.44, r: 0.25, rz: -0.08, tint: tints[i % 4] });
  }
  for (let i = 0; i < 4; i++) {
    kit.reedSheaf(g, { x: -1.16 + i * 0.80, z: zOff - hd + 0.36, h: 1.46, r: 0.25, rx: 0.08, tint: tints[(i + 1) % 4] });
  }
  for (let i = 0; i < 4; i++) {
    kit.reedSheaf(g, { x: 0.92 + (i % 2) * 0.62, z: zOff - 0.36 + Math.floor(i / 2) * 0.76, h: 1.42, r: 0.24, rz: 0.08, tint: tints[(i + 2) % 4] });
  }

  // 5. Liegende Schilfbündel sauber im Inneren + 2 aufgerollte Faserseile (kein Kontakt zu vorgesetzten Waren!)
  kit.reedSheaf(g, { x: -1.42, y: 0.21, z: zOff + hd - 0.68, h: 1.14, r: 0.21, rx: Math.PI / 2, rz: -0.32, tint: 0xe6de9a });
  kit.reedSheaf(g, { x: 1.30, y: 0.21, z: zOff + hd - 0.64, h: 1.18, r: 0.21, rx: Math.PI / 2, rz: 0.28, tint: 0xdcd490 });
  kit.ropeCoil(g, { x: -0.72, z: zOff + 0.32, r: 0.27, turns: 3 });
  kit.ropeCoil(g, { x: 0.34, z: zOff + 0.14, r: 0.25, turns: 3 });

  return g;
}

// ── 11. Waffenkammer (s_armorystore, size 5, model: store) ───────────────────
// Vorlage: Geschlossene/verschließbare Urzeit-Blockhütte auf Feldsteinsockel aus dicken
// gestapelten Rundhölzern, steiles Satteldach aus genähten Hirschhäuten mit Längsstangen &
// vorgezogenem Vordach auf gegabelten Eckpfosten, aufgerollter Fellvorhang über dem Eingang (+Z),
// 2 Speer-/Bogen-Gestelle vorn links & rechts, 3 runde Fellschild-Scheiben an der linken Seitenwand.

function buildWaffenkammer(kit: BauKit): THREE.Group {
  const g = new THREE.Group();

  const bw = 3.70; // X
  const bd = 3.30; // Z (geschlossener Körper)
  const porchD = 0.92; // vorgezogenes Vordach vorn (+Z)
  const zOff = -0.36;
  const hw = bw * 0.5;
  const hd = bd * 0.5;
  const stoneH = 0.62;
  const wallH = 1.82; // Oberkante Blockwand
  const roofH = 1.62;

  // 1. Kräftiger Feldstein-Sockel mit Lücke für den Eingang vorn (+Z)
  kit.dryStoneWall(g, -hw, zOff - hd, hw, zOff - hd, stoneH, 0.44, 11);
  kit.dryStoneWall(g, -hw, zOff - hd, -hw, zOff + hd, stoneH, 0.44, 17);
  kit.dryStoneWall(g, hw, zOff - hd, hw, zOff + hd, stoneH, 0.44, 23);
  kit.dryStoneWall(g, -hw, zOff + hd, -0.62, zOff + hd, stoneH, 0.44, 29);
  kit.dryStoneWall(g, 0.62, zOff + hd, hw, zOff + hd, stoneH, 0.44, 31);

  // 2. Dunkler Innenkern + waagerecht geschichtete dicke Rundholz-Wände (Blockbauweise!)
  kit.box(g, bw - 0.24, wallH - 0.08, bd - 0.24, 'coal', { y: 0.02, z: zOff, baseDark: 0.16, topDark: 0.22, shadow: false });
  const logRows = 6;
  const logR = 0.105;
  for (let r = 0; r < logRows; r++) {
    const ly = stoneH + 0.06 + r * 0.195;
    // Rückwand (-Z)
    kit.log(g, logR, bw + 0.36, { x: 0, y: ly, z: zOff - hd, rz: Math.PI / 2, seg: 6 });
    // Seitenwände (-X, +X) leicht versetzt für echte Eck-Überkämmung
    for (const sx of [-1, 1] as const) {
      kit.log(g, logR, bd + 0.36, { x: sx * hw, y: ly + 0.09, z: zOff, rx: Math.PI / 2, seg: 6 });
    }
    // Vorderwand (+Z): links & rechts der Türöffnung (ab Reihe 5 durchgehend über die Tür!)
    if (r < 5) {
      const segW = hw - 0.56;
      kit.log(g, logR, segW + 0.18, { x: -(0.56 + segW * 0.5), y: ly, z: zOff + hd, rz: Math.PI / 2, seg: 6 });
      kit.log(g, logR, segW + 0.18, { x: 0.56 + segW * 0.5, y: ly, z: zOff + hd, rz: Math.PI / 2, seg: 6 });
    } else {
      kit.log(g, logR, bw + 0.36, { x: 0, y: ly, z: zOff + hd, rz: Math.PI / 2, seg: 6 });
    }
  }
  // Türpfosten + aufgerollter Fell-Türvorhang direkt über dem Eingang (+Z)!
  for (const sx of [-1, 1] as const) {
    kit.cyl(g, 0.095, 0.11, wallH, 6, 'woodCut', { x: sx * 0.58, y: 0, z: zOff + hd + 0.06, tint: 0xbba284 });
  }
  const doorRoll = new THREE.CylinderGeometry(0.145, 0.145, 1.32, 9);
  doorRoll.rotateZ(Math.PI / 2);
  applyTriplanarUV(doorRoll, 0.65);
  kit.place(g, doorRoll, 'hide', { x: 0, y: wallH - 0.22, z: zOff + hd + 0.18, tint: 0xd8a878, baseDark: 0.86, topDark: 1.08 });
  for (const rx of [-0.40, 0.40]) {
    const tie = new THREE.TorusGeometry(0.155, 0.022, 4, 9);
    tie.rotateY(Math.PI / 2);
    kit.place(g, tie, 'rope', { x: rx, y: wallH - 0.22, z: zOff + hd + 0.18, brighten: 1.15 });
  }

  // 3. Vorgezogenes Vordach auf 2 gegabelten Eckpfosten + Giebel-Fellfüllung
  const porchZ = zOff + hd + porchD;
  for (const sx of [-1, 1] as const) {
    kit.forkedPost(g, { x: sx * (hw + 0.14), z: porchZ, h: wallH + 0.06, r: 0.105 });
    kit.poleBetween(g, [sx * (hw + 0.14), wallH + 0.04, zOff - hd - 0.30], [sx * (hw + 0.14), wallH + 0.04, porchZ + 0.28], 0.085, 0.085, 'woodCut', { seg: 5, tint: 0xc8b294 });
  }
  // Giebel-Dreiecke aus genähtem Fell (hinten & an der Vorderwand) + Mittelständer
  const gSh = new THREE.Shape();
  gSh.moveTo(-hw - 0.04, 0);
  gSh.lineTo(hw + 0.04, 0);
  gSh.lineTo(0, roofH - 0.04);
  gSh.closePath();
  for (const gz of [zOff - hd, zOff + hd]) {
    const gGeo = new THREE.ExtrudeGeometry(gSh, { depth: 0.08, bevelEnabled: false });
    applyTriplanarUV(gGeo, 1.1);
    kit.place(g, gGeo, 'hide', { y: wallH, z: gz - 0.04, tint: 0xcfa478, baseDark: 0.84, topDark: 1.04 });
  }
  kit.poleBetween(g, [0, wallH, zOff + hd + 0.08], [0, wallH + roofH, zOff + hd + 0.08], 0.080, 0.072, 'woodCut', { seg: 5, tint: 0xc2aa8c });

  // 4. Steiles Satteldach aus genähten mehrfarbigen Hirschhäuten (First entlang Z!) mit Längs-Haltestangen
  const totalD = bd + porchD + 0.56;
  const roofCenterZ = zOff + porchD * 0.5;
  const halfSpan = hw + 0.56;
  const slopeLen = Math.hypot(halfSpan, roofH);
  const slopeAng = Math.atan2(roofH, halfSpan);

  // Solider Dach-Unterbau + organisch versetzte, weich abgestufte Hirschhaut-Bahnen mit welligem Traufsaum!
  const hidePalette = [0xdec096, 0xcfa87e, 0xd8b68c, 0xc69e74, 0xe2c69e, 0xcc9f76];
  for (const sx of [-1, 1] as const) {
    const sideGrp = new THREE.Group();
    sideGrp.position.set(sx * halfSpan * 0.5, wallH + roofH * 0.5 + 0.08, roofCenterZ);
    sideGrp.rotation.z = -sx * slopeAng;
    g.add(sideGrp);
    const base = new THREE.BoxGeometry(slopeLen, 0.08, totalD);
    kit.place(sideGrp, base, 'hide', { tint: 0xb88c62, baseDark: 0.82, topDark: 0.98 });
    for (let iz = 0; iz < 3; iz++) {
      for (let ix = 0; ix < 2; ix++) {
        const px = (ix - 0.5) * (slopeLen * 0.47);
        const pz = (iz - 1) * (totalD * 0.31) + (ix === 1 ? 0.14 : -0.10);
        const pGeo = new THREE.BoxGeometry(slopeLen * 0.54, 0.042, totalD * 0.38);
        kit.place(sideGrp, pGeo, 'hide', {
          x: px,
          y: 0.052 + ix * 0.015,
          z: pz,
          ry: (iz - 1) * 0.04,
          tint: hidePalette[(iz * 2 + ix + (sx > 0 ? 2 : 0)) % hidePalette.length],
          baseDark: 0.90,
          topDark: 1.08,
          brighten: 1.04,
        });
      }
      // Leicht über die Traufe hängende, abgerundete Fell-Zipfel
      const eaveX = sx * (slopeLen * 0.48);
      const flap = new THREE.BoxGeometry(0.28, 0.035, totalD * 0.28);
      kit.place(sideGrp, flap, 'hide', {
        x: eaveX,
        y: 0.02,
        z: (iz - 1) * (totalD * 0.32),
        rz: -sx * 0.42,
        tint: hidePalette[(iz + (sx > 0 ? 1 : 3)) % hidePalette.length],
        baseDark: 0.88,
        topDark: 1.06,
      });
    }
    // 2 kräftige Längs-Haltestangen außen auf den Fellen (genau wie in vorlage-s_armorystore.png!)
    for (const fx of [-0.30, 0.24]) {
      kit.poleBetween(
        sideGrp,
        [fx * slopeLen, 0.125, -totalD * 0.5 - 0.14],
        [fx * slopeLen, 0.125, totalD * 0.5 + 0.14],
        0.048,
        0.046,
        'woodCut',
        { seg: 5, tint: 0xd2bc9c },
      );
    }
  }
  // Firstbalken + gekreuzte Giebel-Ortgangstangen vorn & hinten
  kit.poleBetween(g, [0, wallH + roofH + 0.14, roofCenterZ - totalD * 0.5 - 0.24], [0, wallH + roofH + 0.14, roofCenterZ + totalD * 0.5 + 0.24], 0.075, 0.075, 'woodCut', { seg: 6, tint: 0xd0ba9a });
  for (const gz of [roofCenterZ - totalD * 0.48, roofCenterZ + totalD * 0.48]) {
    for (const sx of [-1, 1] as const) {
      kit.poleBetween(g, [sx * (halfSpan + 0.08), wallH - 0.04, gz], [-sx * 0.26, wallH + roofH + 0.38, gz], 0.056, 0.046, 'woodCut', { seg: 5, tint: 0xd2bc9e });
    }
  }

  // 5. Zwei Speer- & Bogen-Gestelle sicher unter dem Vordach links & rechts + runde Fellschilde an beiden Seitenwänden!
  kit.weaponRack(g, { x: -1.36, z: porchZ - 0.10, ry: 0.12, w: 1.18, spears: 5, shields: 0, withClub: true });
  kit.weaponRack(g, { x: 1.36, z: porchZ - 0.10, ry: -0.12, w: 1.18, spears: 4, shields: 0 });
  // Zwei gebogene Holzbögen mit Sehne am rechten Gestell!
  for (let b = 0; b < 2; b++) {
    const bx = 1.02 + b * 0.26;
    const bz = porchZ - 0.04;
    kit.bentPole(g, [[bx, 0.06, bz], [bx + 0.04, 0.62, bz + 0.18], [bx, 1.18, bz - 0.02]], 0.024, 'woodCut', { tubularSeg: 6, radialSeg: 4, tint: 0xd8c29e });
    kit.poleBetween(g, [bx, 0.08, bz], [bx, 1.16, bz - 0.02], 0.008, 0.008, 'rope', { seg: 4, shadow: false });
  }

  // Runde Fellschild-Scheiben an beiden Seitenwänden (damit aus jedem Blickwinkel klar als Waffenkammer lesbar!)
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 3; i++) {
      const sz = zOff + hd - 0.18 - i * 0.80;
      const rSh = 0.34;
      const disk = new THREE.CylinderGeometry(rSh, rSh, 0.058, 10);
      disk.rotateZ(Math.PI / 2);
      applyTriplanarUV(disk, 0.6);
      kit.place(g, disk, i === 2 ? 'wicker' : 'hide', {
        x: side * (hw + 0.28),
        y: rSh + 0.02,
        z: sz,
        rz: -side * 0.26,
        tint: i === 0 ? 0xd8aa7c : 0xe8cca2,
        baseDark: 0.88,
        brighten: 1.10,
      });
      const rim = new THREE.TorusGeometry(rSh, 0.026, 4, 10);
      rim.rotateY(Math.PI / 2);
      kit.place(g, rim, 'timber', { x: side * (hw + 0.28), y: rSh + 0.02, z: sz, rz: -side * 0.26 });
      const boss = new THREE.OctahedronGeometry(0.065, 0);
      boss.scale(0.55, 1, 1);
      kit.place(g, boss, 'woodCut', { x: side * (hw + 0.32), y: rSh + 0.03, z: sz, tint: 0xc8b292 });
    }
  }
  kit.openBasket(g, { x: -hw - 0.42, z: zOff + 0.42, r: 0.22, h: 0.22 });

  return g;
}

// ── 12. Vorratsgrube (s_granary, size 4.5, model: granary) ───────────────────
// Vorlage: Runde in den Boden eingelassene Vorratsgrube, mit unbehauenen Feldsteinen
// umrandet und innen mit geflochtenem Schilf/Weide ausgekleidet; darüber ein kegelförmiges
// Schilfdach auf 4 gegabelten Rundholzpfosten mit gekreuzten Spitzen und offenem Einblick-Dreieck
// vorn (+Z); ringsum Körbe mit getrockneten Beeren/Nüssen, Lederbeutel & flache Decksteine.

function buildVorratsgrube(kit: BauKit): THREE.Group {
  const g = new THREE.Group();

  const zOff = -0.18;
  const pitR = 1.44;
  const curbH = 0.44;

  // 1. Optisch tiefe Vorratsgrube: dunkler Grubenboden + geflochtene Schilf-Innenwand + Feldstein-Ringkranz
  const floor = new THREE.CircleGeometry(pitR * 0.96, 14);
  floor.rotateX(-Math.PI / 2);
  kit.place(g, floor, 'coal', { y: 0.02, z: zOff, baseDark: 0.18, topDark: 0.22, shadow: false });
  // Geflochtene Gruben-Innenwand (leicht nach innen verjüngter Korbzylinder mit kräftigem Tiefen-AO)
  const liner = new THREE.CylinderGeometry(pitR * 0.96, pitR * 0.80, curbH * 0.96, 14, 2, true);
  liner.translate(0, curbH * 0.48, 0);
  // Normale nach innen für sichtbare Innenseite → DoubleSide über dünne 2-Schicht oder Ring-Bänder
  const linerOut = new THREE.CylinderGeometry(pitR * 1.00, pitR * 0.94, curbH * 0.92, 14, 1, true);
  linerOut.translate(0, curbH * 0.46, 0);
  kit.place(g, linerOut, 'wicker', { z: zOff, baseDark: 0.42, topDark: 0.92, shadow: false });
  // 5 horizontale Flecht-Ringe innen in der Grube (geben sofort die markante geflochtene Korbstruktur aus der Vorlage!)
  for (let r = 0; r < 5; r++) {
    const f = r / 4;
    const rr = THREE.MathUtils.lerp(pitR * 0.78, pitR * 0.95, f);
    const ry = 0.06 + f * (curbH - 0.08);
    const ring = new THREE.TorusGeometry(rr, 0.044, 5, 16);
    ring.rotateX(Math.PI / 2);
    kit.place(g, ring, 'wicker', {
      y: ry,
      z: zOff,
      tint: r % 2 === 0 ? 0xd2a874 : 0xb88c58,
      baseDark: 0.45 + f * 0.55,
      topDark: 0.55 + f * 0.55,
      shadow: false,
    });
  }
  // Vertikale Flechtstaken innen an der Grubenwand
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    kit.cyl(g, 0.025, 0.025, curbH * 0.92, 4, 'woodCut', {
      x: Math.sin(a) * (pitR * 0.92),
      y: 0.02,
      z: zOff + Math.cos(a) * (pitR * 0.92),
      tint: 0xb69c7a,
      shadow: false,
    });
  }

  // Kranz aus 16 kräftigen unbehauenen Feldsteinen rund um den Grubenrand (vorn 2 flachere Trittsteine)
  const curbStones = 16;
  for (let i = 0; i < curbStones; i++) {
    const a = -Math.PI + (i / curbStones) * Math.PI * 2;
    const isFront = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.36;
    const sr = isFront ? 0.25 : 0.28 + hash01(i * 19 + 5) * 0.06;
    const rock = new THREE.DodecahedronGeometry(sr, 0);
    rock.scale(1.18, isFront ? 0.42 : 0.86, 1.04);
    applyTriplanarUV(rock, 0.55);
    kit.place(g, rock, 'fieldstone', {
      x: Math.sin(a) * (pitR + 0.16),
      y: isFront ? sr * 0.22 : sr * 0.54,
      z: zOff + Math.cos(a) * (pitR + 0.16),
      ry: a + hash01(i * 11) * 0.4,
      tint: 0xd6d0c4,
      baseDark: 0.82,
      topDark: 1.12,
      brighten: 1.20,
    });
  }

  // 2. 4 kräftige gegabelte Rundholzpfosten um die Grube + obere Ringstangen
  const postR = 1.98;
  const postH = 1.66;
  const postAngles = [-0.52, 0.52, -2.28, 2.28]; // vorn breit offen (+Z = 0)
  for (const a of postAngles) {
    kit.forkedPost(g, { x: Math.sin(a) * postR, z: zOff + Math.cos(a) * postR, h: postH, r: 0.092 });
  }
  // Waagerechte Ringbalken zwischen den 4 Pfosten
  const ringOrder = [0, 1, 3, 2, 0];
  for (let i = 0; i < 4; i++) {
    const a0 = postAngles[ringOrder[i]];
    const a1 = postAngles[ringOrder[i + 1]];
    kit.poleBetween(
      g,
      [Math.sin(a0) * postR, postH - 0.04, zOff + Math.cos(a0) * postR],
      [Math.sin(a1) * postR, postH - 0.04, zOff + Math.cos(a1) * postR],
      0.062,
      0.062,
      'woodCut',
      { seg: 5, tint: 0xc8b292 },
    );
  }

  // 3. Kegelförmiges Schilfdach über der Grube (mit offenem Einblick-Dreieck vorn +Z & gekreuzten Spitzen oben!)
  const coneR = 2.48;
  const coneH = 1.48;
  const roofBaseY = postH - 0.06;
  const openHalfAng = 0.52; // offenes Dreieck vorn (+Z), genau wie in vorlage-s_granary.png!
  const segs = 12;
  for (let i = 0; i < segs; i++) {
    const a0 = -Math.PI + (i / segs) * Math.PI * 2;
    const a1 = -Math.PI + ((i + 1) / segs) * Math.PI * 2;
    const am = (a0 + a1) * 0.5;
    if (Math.abs(Math.atan2(Math.sin(am), Math.cos(am))) < openHalfAng) continue;
    // Sektor-Keil aus dickem Schilf (Ober- & Unterseite + Traufkante)
    const verts = [
      // Spitze (leichter Ring bei r=0.14)
      Math.sin(a0) * 0.14, roofBaseY + coneH, zOff + Math.cos(a0) * 0.14,
      Math.sin(a1) * 0.14, roofBaseY + coneH, zOff + Math.cos(a1) * 0.14,
      Math.sin(a1) * coneR, roofBaseY - 0.12, zOff + Math.cos(a1) * coneR,
      Math.sin(a0) * coneR, roofBaseY - 0.12, zOff + Math.cos(a0) * coneR,
      // Unterseite (0.16 m tiefer)
      Math.sin(a0) * 0.14, roofBaseY + coneH - 0.14, zOff + Math.cos(a0) * 0.14,
      Math.sin(a1) * 0.14, roofBaseY + coneH - 0.14, zOff + Math.cos(a1) * 0.14,
      Math.sin(a1) * coneR, roofBaseY - 0.28, zOff + Math.cos(a1) * coneR,
      Math.sin(a0) * coneR, roofBaseY - 0.28, zOff + Math.cos(a0) * coneR,
    ];
    const uvs = [
      0.35, 1, 0.65, 1, 1, 0, 0, 0,
      0.35, 1, 0.65, 1, 1, 0, 0, 0,
    ];
    const idx = [
      0, 3, 2, 0, 2, 1, // Oberseite
      4, 5, 6, 4, 6, 7, // Unterseite
      3, 7, 6, 3, 6, 2, // dicke Traufkante
    ];
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    sGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    sGeo.setIndex(idx);
    sGeo.computeVertexNormals();
    kit.place(g, sGeo, 'thatch', { tint: 0xe0cc9a, baseDark: 0.86, topDark: 1.12, brighten: 1.06 });
  }

  // 8 radiale Sparren-Stangen (2 rahmen das offene Front-Dreieck sauber ein, KEINE Stange mitten im Fenster!) + 2 Querringe
  const conePoleAngles = [
    -openHalfAng,
    openHalfAng,
    1.18,
    1.84,
    2.50,
    Math.PI,
    -2.50,
    -1.84,
    -1.18,
  ];
  for (const a of conePoleAngles) {
    const isFrontFrame = Math.abs(Math.abs(a) - openHalfAng) < 0.05;
    kit.poleBetween(
      g,
      [Math.sin(a) * (coneR + 0.18), roofBaseY - 0.16, zOff + Math.cos(a) * (coneR + 0.18)],
      [-Math.sin(a) * 0.34, roofBaseY + coneH + 0.42, zOff - Math.cos(a) * 0.34],
      isFrontFrame ? 0.058 : 0.044,
      isFrontFrame ? 0.044 : 0.034,
      'woodCut',
      { seg: 5, tint: 0xd2bc9a },
    );
  }
  // Zwei umlaufende Halte-Ringe auf dem Kegeldach + gerade Querstangen im offenen Front-Dreieck
  for (const frac of [0.34, 0.68]) {
    const rr = THREE.MathUtils.lerp(coneR, 0.14, frac) + 0.06;
    const ry = THREE.MathUtils.lerp(roofBaseY - 0.12, roofBaseY + coneH, frac) + 0.04;
    const ring = new THREE.TorusGeometry(rr, 0.032, 4, 14);
    ring.rotateX(Math.PI / 2);
    kit.place(g, ring, 'woodCut', { y: ry, z: zOff, tint: 0xc8b292 });
  }
  // Seilwicklung an der Kegelspitze
  const apexRope = new THREE.TorusGeometry(0.14, 0.032, 4, 8);
  apexRope.rotateX(Math.PI / 2);
  kit.place(g, apexRope, 'rope', { y: roofBaseY + coneH + 0.06, z: zOff, brighten: 1.18 });

  // 4. Geflochtene Körbe mit getrockneten Beeren & Nüssen links/rechts, Lederbeutel & 2 flache Decksteine rechts hinten!
  kit.berryBasket(g, { x: -2.02, z: zOff + 0.62, r: 0.30, h: 0.30, berryTint: 0x3e3552, seed: 11 }); // getrocknete Blaubeeren
  kit.berryBasket(g, { x: -1.82, z: zOff + 1.16, r: 0.26, h: 0.26, berryTint: 0x94663c, seed: 17 }); // Nüsse
  kit.berryBasket(g, { x: -1.38, z: zOff + 1.56, r: 0.25, h: 0.25, berryTint: 0x863638, seed: 23 }); // getrocknete rote Beeren
  kit.berryBasket(g, { x: -1.78, z: zOff - 0.28, r: 0.26, h: 0.28, berryTint: 0x5c343e, seed: 29 });
  kit.berryBasket(g, { x: 1.98, z: zOff + 0.84, r: 0.30, h: 0.34, berryTint: 0xa88254, seed: 37 }); // Wurzeln/Nüsse
  kit.berryBasket(g, { x: 1.48, z: zOff + 1.54, r: 0.24, h: 0.25, berryTint: 0x865c38, seed: 41 });
  kit.leatherPouch(g, { x: 1.78, z: zOff + 1.24, scale: 1.15, ry: -0.4, tint: 0xc98a56 });
  // Zwei große flache Decksteine rechts zum Abdecken der Grube
  kit.sittingStone(g, { x: 2.18, z: zOff - 0.14, r: 0.44, h: 0.14, ry: 0.3, seed: 53 });
  kit.sittingStone(g, { x: 1.98, z: zOff - 0.78, r: 0.40, h: 0.14, ry: -0.4, seed: 61 });

  return g;
}

// ── 13. Werkplatz (s_workbench, size 3, model: workbench) ────────────────────
// Vorlage: Urzeit-Freiluft-Werkplatz zum Feuersteinschlagen – schräges Sonnendach aus
// genähten Hirschhäuten auf 2 gekreuzten Ast-Stützen vorn (hinten bis zum Boden abfallend,
// mit Feldsteinen beschwert), großer flacher Amboss-Stein vorn-mitte mit Feuersteinsplittern,
// Sitzstamm darunter, Hirschgeweihe & Knochenwerkzeuge, halbfertige Steinbeile,
// 2 aufgerollte Faserseile & Korb voller roher Feuersteinknollen.

function buildWerkplatz(kit: BauKit): THREE.Group {
  const g = new THREE.Group();

  // 1. Steiles Schrägdach aus genähten Hirschhäuten hinten (-Z → Boden, +Z → hoch auf 2 gekreuzten Ast-Stützen)
  // Winkel ~50°, damit die genähten Häute + Sparren wie in vorlage-s_workbench.png groß sichtbar sind!
  const canW = 2.95;
  const hw = canW * 0.5;
  const frontZ = -0.58;
  const backZ = -1.96;
  const hFront = 1.82;
  const hBack = 0.18;

  // Zwei gekreuzte A-Stützen links & rechts an der vorderen Dachkante (wie in vorlage-s_workbench.png!)
  for (const sx of [-1, 1] as const) {
    const px = sx * hw;
    // Haupt-Gabelpfosten
    kit.poleBetween(g, [px, -0.02, frontZ + 0.14], [px + sx * 0.10, hFront + 0.36, frontZ - 0.06], 0.062, 0.044, 'woodCut', { seg: 5, tint: 0xc2aa8c });
    // Schräge Außen-Gegenstütze (bildet das markante X oben an der Querstange!)
    kit.poleBetween(g, [px + sx * 0.62, -0.02, frontZ + 0.24], [px - sx * 0.18, hFront + 0.30, frontZ - 0.04], 0.052, 0.038, 'woodCut', { seg: 5, tint: 0xb8a082 });
    const knot = new THREE.TorusGeometry(0.082, 0.020, 4, 8);
    kit.place(g, knot, 'rope', { x: px, y: hFront - 0.02, z: frontZ, brighten: 1.18 });
    // Beschwerungs-Feldsteine am Fuß der Stützen & an der hinteren Dachkante
    kit.sittingStone(g, { x: px + sx * 0.12, z: frontZ + 0.24, r: 0.22, h: 0.15, seed: sx < 0 ? 11 : 19 });
    kit.sittingStone(g, { x: px + sx * 0.14, z: backZ - 0.08, r: 0.24, h: 0.16, seed: sx < 0 ? 29 : 37 });
  }
  kit.sittingStone(g, { x: 0, z: backZ - 0.14, r: 0.22, h: 0.14, seed: 43 });

  kit.hideCanopy(g, {
    w: canW,
    d: frontZ - backZ,
    hBack,
    hFront,
    z: (frontZ + backZ) * 0.5,
    rafters: 4,
    mat: 'hide',
    seed: 31,
  });
  // Vorn über die Querstange herabhängender welliger Fell-Saum (markantes Merkmal in vorlage-s_workbench.png!)
  for (let i = 0; i < 3; i++) {
    const fx = -hw * 0.64 + i * (hw * 0.64);
    const flSh = new THREE.Shape();
    flSh.moveTo(-0.50, 0.06);
    flSh.lineTo(0.50, 0.06);
    flSh.quadraticCurveTo(0.44, -0.20, 0.48, -0.34 - (i % 2) * 0.08);
    flSh.quadraticCurveTo(0, -0.24, -0.48, -0.36 + (i % 2) * 0.06);
    flSh.closePath();
    const flGeo = new THREE.ExtrudeGeometry(flSh, { depth: 0.032, bevelEnabled: false, curveSegments: 4 });
    applyTriplanarUV(flGeo, 0.7);
    kit.place(g, flGeo, 'hide', {
      x: fx,
      y: hFront + 0.08,
      z: frontZ + 0.20,
      rx: -0.28,
      tint: i === 1 ? 0xead4b2 : 0xd6b48c,
      baseDark: 0.88,
      topDark: 1.08,
    });
  }

  // 2. Großer flacher Amboss-Stein zentral vorn + Sitz-Baumstamm dahinter im Schatten des Dachs
  kit.flintAnvil(g, { x: -0.14, z: 0.62, r: 0.62, h: 0.44, seed: 19 });
  kit.sittingLog(g, { x: 0.34, z: -0.26, len: 1.24, r: 0.175, ry: -0.34, pegs: false, seed: 13 });

  // 3. Feuerstein-Rohknollen & Splitter-Feld links vom Amboss
  kit.stoneCluster(g, { x: -1.12, z: 0.96, radius: 0.46, count: 9, kind: 'flint', seed: 51 });

  // 4. Knochenwerkzeuge & gebogene Hirschgeweihe (`bone`) links hinten & vorn
  const addAntler = (ax: number, az: number, ry: number, sc = 1) => {
    const ag = new THREE.Group();
    ag.position.set(ax, 0.04, az);
    ag.rotation.y = ry;
    g.add(ag);
    kit.poleBetween(ag, [0, 0, 0], [0.46 * sc, 0.05 * sc, 0.14 * sc], 0.032 * sc, 0.014 * sc, 'bone', { seg: 4 });
    kit.poleBetween(ag, [0.16 * sc, 0.02 * sc, 0.05 * sc], [0.28 * sc, 0.12 * sc, -0.18 * sc], 0.022 * sc, 0.010 * sc, 'bone', { seg: 4 });
    kit.poleBetween(ag, [0.30 * sc, 0.03 * sc, 0.10 * sc], [0.44 * sc, 0.16 * sc, -0.06 * sc], 0.018 * sc, 0.008 * sc, 'bone', { seg: 4 });
  };
  addAntler(-1.42, 0.46, 0.35, 1.05);
  addAntler(-0.92, -0.56, -0.45, 1.15);
  // 3 Knochen-Schlägel & Pfrieme vorn vor dem Amboss
  for (let i = 0; i < 3; i++) {
    const bx = -0.46 + i * 0.38;
    const bz = 1.46 + (i % 2) * 0.14;
    kit.poleBetween(g, [bx, 0.04, bz], [bx + 0.34, 0.04, bz - 0.12 + i * 0.10], 0.030, 0.024, 'bone', { seg: 5 });
  }

  // 5. Halbfertiges Steinbeil, Feuerstein-Dolch/Speerspitze, 2 aufgerollte Faserseile & Korb voller Feuersteinknollen!
  // Geschäftetes Steinbeil & Speerspitze vorn-rechts am Boden
  kit.poleBetween(g, [-0.14, 0.035, 1.88], [0.54, 0.04, 1.56], 0.028, 0.024, 'woodCut', { seg: 4, tint: 0xd8c09c });
  const axeB = new THREE.OctahedronGeometry(0.11, 0);
  axeB.scale(1.3, 0.45, 0.65);
  kit.place(g, axeB, 'flint', { x: 0.46, y: 0.06, z: 1.60, ry: -0.4, brighten: 1.32 });
  kit.poleBetween(g, [0.24, 0.035, 1.94], [0.84, 0.04, 1.56], 0.024, 0.020, 'woodCut', { seg: 4, tint: 0xd0b894 });
  const spTip = new THREE.ConeGeometry(0.068, 0.24, 4);
  spTip.scale(1, 1, 0.42);
  spTip.rotateZ(Math.PI / 2);
  kit.place(g, spTip, 'flint', { x: 0.18, y: 0.045, z: 1.98, ry: -0.55, brighten: 1.32 });

  // Zwei aufgerollte Faserseile (links & vorn rechts)
  kit.ropeCoil(g, { x: -1.52, z: -0.02, r: 0.24, turns: 3 });
  kit.ropeCoil(g, { x: 0.72, z: 1.92, r: 0.24, turns: 3 });

  // Geflochtener Korb gefüllt mit rohen Feuersteinknollen rechts vorn
  kit.openBasket(g, { x: 1.24, z: 1.48, r: 0.34, h: 0.34 });
  kit.stoneCluster(g, { x: 1.24, y: 0.28, z: 1.48, radius: 0.29, count: 9, kind: 'flint', seed: 67 });

  return g;
}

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

// ── 16. Steinsammler (r_stones, size 6, model: stonepile) ────────────────────
// Vorlage: Urzeit-Geröllfeld am flachen Hang mit großem zentralem Felsbrocken,
// eingebetteten Feuersteinknollen & Geröllstreuung hinten, 3 sortierten Haufen
// (Feldsteine links-mitte, glatte Flusskiesel rechts-mitte, Feuersteinknollen vorn-mitte),
// Schlagplatz mit flachem Amboss-Stein, Splittern & gekreuzten Grabstöcken vorn links,
// vollem Tragekorb mit Henkeln rechts & beladenem Rundholz-Schlitten vorn rechts.

function buildSteinsammler(kit: BauKit): THREE.Group {
  const g = new THREE.Group();

  // 1. Organischer sandig-lehmiger Geröllhang im hinteren Bereich (-Z, unregelmäßig facettenreich statt glatter Kugeln!)
  const bankNodes: Array<[number, number, number, number, number]> = [
    [-2.42, -1.62, 1.08, 0.56, 1.02],
    [-1.42, -2.22, 1.28, 0.72, 1.14],
    [-0.12, -2.42, 1.46, 0.80, 1.22],
    [1.24, -2.22, 1.32, 0.70, 1.14],
    [2.36, -1.62, 1.10, 0.56, 1.02],
  ];
  bankNodes.forEach(([bx, bz, rx, ryH, rz], i) => {
    const mound = new THREE.IcosahedronGeometry(1, 1);
    const pos = mound.getAttribute('position');
    for (let k = 0; k < pos.count; k++) {
      const vx = pos.getX(k);
      const vy = pos.getY(k);
      const vz = pos.getZ(k);
      const n = 0.86 + hash01(i * 47 + k * 13) * 0.28;
      pos.setXYZ(k, vx * rx * n, Math.max(-0.08, vy) * ryH * n, vz * rz * n);
    }
    mound.computeVertexNormals();
    applyTriplanarUV(mound, 0.95);
    kit.place(g, mound, 'cobblePad', {
      x: bx,
      y: -0.02,
      z: bz,
      ry: hash01(i * 17) * Math.PI,
      tint: [0xb2a692, 0xa49884, 0xbcb09c][i % 3],
      baseDark: 0.76,
      topDark: 1.06,
      brighten: 1.08,
    });
  });

  // Großer zentraler Feldstein-Felsbrocken (mehrteilige zerklüftete Felskante!) + flankierende Brocken links & rechts
  const crags: Array<[number, number, number, number, number, number, number]> = [
    [-0.18, 0.52, -2.02, 0.86, 1.35, 0.92, 1.04],
    [-0.86, 0.34, -1.78, 0.54, 1.24, 0.78, 1.10],
    [0.54, 0.32, -1.86, 0.48, 1.20, 0.74, 1.02],
    [-2.58, 0.28, -1.06, 0.54, 1.22, 0.74, 1.04],
    [2.62, 0.26, -0.96, 0.52, 1.20, 0.72, 1.04],
    [1.48, 0.40, -1.72, 0.40, 1.18, 0.76, 0.98],
    [-1.78, 0.36, -1.84, 0.42, 1.24, 0.70, 0.96],
  ];
  crags.forEach(([fx, fy, fz, fr, sx, sy, sz], i) => {
    const rGeo = new THREE.DodecahedronGeometry(fr, 0);
    rGeo.scale(sx, sy, sz);
    applyTriplanarUV(rGeo, 0.62);
    kit.place(g, rGeo, 'fieldstone', {
      x: fx,
      y: fy,
      z: fz,
      ry: i * 0.72,
      tint: [0xd8d8d0, 0xcacbc4, 0xe0e0d8][i % 3],
      baseDark: 0.80,
      topDark: 1.15,
      brighten: 1.20,
    });
  });

  // Eingebettete Feuersteinknollen im Hang & herabgerolltes Geröll am Hangfuß (24 Steine wie vorlage-r_stones.png!)
  const bankFlints: Array<[number, number, number]> = [
    [-2.05, 0.42, -1.42],
    [0.82, 0.68, -1.96],
    [2.12, 0.52, -1.48],
    [0.95, 0.16, -1.22],
  ];
  for (const [fx, fy, fz] of bankFlints) {
    const fl = new THREE.OctahedronGeometry(0.22, 0);
    fl.scale(1.25, 0.76, 0.92);
    kit.place(g, fl, 'flint', { x: fx, y: fy, z: fz, ry: fx * 1.3, tint: 0x626a76, brighten: 1.22 });
  }
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    const gx = -2.25 + t * 4.50 + (hash01(i * 19) - 0.5) * 0.48;
    const gz = -1.70 + (hash01(i * 23) - 0.5) * 0.86 + Math.abs(t - 0.5) * 0.55;
    const sr = 0.11 + hash01(i * 11) * 0.14;
    const st = new THREE.OctahedronGeometry(sr, 0);
    st.scale(1.22, 0.68, 0.96);
    kit.place(g, st, i % 5 === 0 ? 'flint' : 'fieldstone', {
      x: gx,
      y: sr * 0.44,
      z: gz,
      ry: hash01(i * 31) * Math.PI,
      tint: i % 5 === 0 ? 0x606874 : [0xdad6cc, 0xc8c6be, 0xe2dfd6][i % 3],
      brighten: 1.20,
      shadow: false,
    });
  }

  // 2. Drei klar getrennte sortierte Steinhaufen auf dem Sammelplatz (genau wie vorlage-r_stones.png!)
  // Links-mitte: eckige helle Feldsteine
  kit.stoneCluster(g, { x: -1.18, z: -0.22, radius: 0.64, count: 12, kind: 'boulder', seed: 17 });
  // Rechts-mitte: glatte runde Flusskiesel
  kit.stoneCluster(g, { x: 0.64, z: -0.26, radius: 0.62, count: 16, kind: 'pebble', seed: 29 });
  // Vorn-mitte: dunkle Feuersteinknollen mit hellen Schlagkanten
  kit.stoneCluster(g, { x: 0.56, z: 0.96, radius: 0.58, count: 12, kind: 'flint', seed: 43 });

  // 3. Schlagplatz vorn links: flacher Amboss-Stein + Schlagstein + Feuersteinsplitter + 3 gekreuzte Holz-Grabstöcke!
  kit.flintAnvil(g, { x: -1.68, z: 1.18, r: 0.58, h: 0.34, seed: 37 });
  // Zweiter abgerundeter Schlag-/Klopfstein links neben dem Amboss
  const cob = new THREE.IcosahedronGeometry(0.24, 0);
  cob.scale(1.28, 0.68, 1.02);
  applyTriplanarUV(cob, 0.5);
  kit.place(g, cob, 'fieldstone', { x: -2.42, y: 0.14, z: 0.88, ry: 0.4, tint: 0xd8cdb8, brighten: 1.18 });
  // 3 gekreuzte urzeitliche Grab- & Hebelstöcke links vorn vor dem Amboss
  kit.poleBetween(g, [-2.78, 0.035, 1.56], [-1.96, 0.045, 2.02], 0.038, 0.032, 'woodCut', { seg: 4, tint: 0xc4aa8a });
  kit.poleBetween(g, [-2.54, 0.06, 2.18], [-2.10, 0.07, 1.18], 0.038, 0.030, 'woodCut', { seg: 4, tint: 0xbba080 });
  kit.poleBetween(g, [-2.68, 0.09, 1.34], [-1.84, 0.05, 1.88], 0.034, 0.028, 'woodCut', { seg: 4, tint: 0xccb494 });

  // 4. Geflochtener Tragekorb mit Henkeln gefüllt mit Feldsteinen rechts!
  kit.openBasket(g, { x: 1.98, z: 0.02, r: 0.42, h: 0.46 });
  for (const sx of [-1, 1] as const) {
    const hdl = new THREE.TorusGeometry(0.10, 0.020, 4, 8, Math.PI);
    kit.place(g, hdl, 'rope', { x: 1.98 + sx * 0.38, y: 0.46, z: 0.02, ry: Math.PI / 2, brighten: 1.14 });
  }
  kit.stoneCluster(g, { x: 1.98, y: 0.34, z: 0.02, radius: 0.34, count: 7, kind: 'boulder', seed: 61 });

  // 5. Beladener Rundholz-Schlitten vorn rechts (schräg zum Ausgang gerichtet, wie vorlage-r_stones.png!)
  kit.woodSledge(g, { x: 1.55, z: 1.95, ry: -0.78, loaded: true, scale: 1.22 });

  // 6. Dezente Waldrand-Büsche ganz hinten hinter der Böschung
  kit.bushCluster(g, { x: -2.95, z: -2.35, scale: 0.84, tint: 0x94b26e, seed: 71 });
  kit.bushCluster(g, { x: 2.85, z: -2.35, scale: 0.88, tint: 0x9ab874, seed: 79 });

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
  k_fire: { id: 'lagerfeuer', slotId: 'k_fire', age: 1, build: buildLagerfeuer },
  k_house1: { id: 'wohnhaus', slotId: 'k_house1', age: 1, build: buildWohnhaus },
  k_townhall: { id: 'rathaus', slotId: 'k_townhall', age: 1, build: buildRathaus },
  k_barracks: { id: 'kaserne', slotId: 'k_barracks', age: 1, build: buildKaserne },
  k_range: { id: 'schiesshaus', slotId: 'k_range', age: 1, build: buildSchiesshaus },
  k_camp: { id: 'kriegerlager', slotId: 'k_camp', age: 1, build: buildKriegerlager },
  s_stonestore: { id: 'steinlager', slotId: 's_stonestore', age: 1, build: buildSteinlager },
  s_toolstore: { id: 'werkzeuglager', slotId: 's_toolstore', age: 1, build: buildWerkzeuglager },
  s_woodstore: { id: 'holzlager', slotId: 's_woodstore', age: 1, build: buildHolzlager },
  s_reedstore: { id: 'schilflager', slotId: 's_reedstore', age: 1, build: buildSchilflager },
  s_armorystore: { id: 'waffenkammer', slotId: 's_armorystore', age: 1, build: buildWaffenkammer },
  s_granary: { id: 'vorratsgrube', slotId: 's_granary', age: 1, build: buildVorratsgrube },
  s_workbench: { id: 'werkplatz', slotId: 's_workbench', age: 1, build: buildWerkplatz },
  r_hunt: { id: 'jagdgrund', slotId: 'r_hunt', age: 1, build: buildJagdgrund },
  r_bushes: { id: 'sammelplatz', slotId: 'r_bushes', age: 1, build: buildSammelplatz },
  r_stones: { id: 'steinsammler', slotId: 'r_stones', age: 1, build: buildSteinsammler },
  r_reeds: { id: 'schilfsammler', slotId: 'r_reeds', age: 1, build: buildSchilfsammler },
};
