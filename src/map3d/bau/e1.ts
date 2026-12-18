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

export const E1_BAU_SPECS: Record<string, BauProbeSpec> = {
  k_fire: { id: 'lagerfeuer', slotId: 'k_fire', age: 1, build: buildLagerfeuer },
  k_house1: { id: 'wohnhaus', slotId: 'k_house1', age: 1, build: buildWohnhaus },
  k_townhall: { id: 'rathaus', slotId: 'k_townhall', age: 1, build: buildRathaus },
  k_barracks: { id: 'kaserne', slotId: 'k_barracks', age: 1, build: buildKaserne },
  k_range: { id: 'schiesshaus', slotId: 'k_range', age: 1, build: buildSchiesshaus },
  k_camp: { id: 'kriegerlager', slotId: 'k_camp', age: 1, build: buildKriegerlager },
};
